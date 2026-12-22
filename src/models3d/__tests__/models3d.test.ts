import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ENCOUNTERS, ENEMIES, TRAVELER_LIST, TRAVELERS } from '../../data';
import {
  createCombatState,
  createInitialMetaProgress,
  executeEnemyTurn,
  executePlayerSkill,
} from '../../engine';
import type { CombatActionBeat, TravelerId, TravelerState } from '../../types/game';
import {
  ALL_ENEMY_SPECS,
  ALL_INK_MODEL_SPECS,
  ALL_MODEL_ANIM_STATES,
  ALL_TRAVELER_SPECS,
  ALL_WORLD_LANDMARK_SPECS,
  CombatArenaDirector,
  SUMI_HEX,
  TOTAL_INK_MODEL_COUNT,
  animateInkModel,
  applyFadingStageToModel,
  buildEnemyModel,
  buildInkModel,
  buildTravelerModel,
  buildWorldLandmarkModel,
  createSumiPalette,
  disposeInkModel,
  disposeSumiPalette,
  exportInkModelToGlbBytes,
  isOffensiveBeat,
  isValidGlbHeader,
} from '../index';

function hasFinitePositions(root: THREE.Object3D): boolean {
  let ok = true;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const pos = mesh.geometry.attributes.position;
    if (!pos || pos.count === 0) {
      ok = false;
      return;
    }
    for (let i = 0; i < pos.count; i += 1) {
      if (
        !Number.isFinite(pos.getX(i)) ||
        !Number.isFinite(pos.getY(i)) ||
        !Number.isFinite(pos.getZ(i))
      ) {
        ok = false;
        return;
      }
    }
  });
  return ok;
}

function buildTestTravelers(): Record<TravelerId, TravelerState> {
  const rec = {} as Record<TravelerId, TravelerState>;
  for (const def of TRAVELER_LIST) {
    rec[def.id] = {
      id: def.id,
      ink: def.startingInk,
      maxInk: def.maxInk,
      shield: 0,
      evadeTurns: 0,
      inspiredBonus: 0,
      cursedTurns: 0,
      recruited: true,
      inParty: ['ling', 'ying', 'yuan'].includes(def.id),
      cloakPatches: [],
      personalQuestStage: 0,
      fadedCount: 0,
    };
  }
  return rec;
}

describe('3D Sumi-Ink Character, Enemy, World Modeling & Fighting Choreography Pipeline', () => {
  it('registers all 28 canonical game models (11 pilgrims, 9 enemies, 8 world landmarks)', () => {
    expect(ALL_TRAVELER_SPECS).toHaveLength(11);
    expect(ALL_ENEMY_SPECS).toHaveLength(9);
    expect(ALL_WORLD_LANDMARK_SPECS).toHaveLength(8);
    expect(ALL_INK_MODEL_SPECS).toHaveLength(28);
  });

  it('builds every pilgrim, enemy, and world landmark with finite vertices and grounded bounds', () => {
    const palette = createSumiPalette('none');
    for (const spec of ALL_INK_MODEL_SPECS) {
      const built = buildInkModel(spec.kind, spec.id, palette, {
        sourceTravelerId: 'yuan',
      });
      expect(built.stats.vertices).toBeGreaterThan(500);
      expect(built.stats.triangles).toBeGreaterThan(400);
      expect(built.stats.parts).toBeGreaterThan(10);
      expect(built.sockets.outlineMeshes.length).toBeGreaterThan(0);
      expect(hasFinitePositions(built.root)).toBe(true);

      built.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(built.root);
      const size = new THREE.Vector3();
      box.getSize(size);
      expect(size.x).toBeGreaterThan(0.35);
      expect(size.y).toBeGreaterThan(0.2);
      expect(size.z).toBeGreaterThan(0.35);
    }
  });

  it('reflects dynamic cloak patch counts and Haiweng unpatched oath', () => {
    const palette = createSumiPalette('none');
    const haiweng = buildTravelerModel('haiweng', palette);
    expect(haiweng.sockets.patchMeshes).toHaveLength(0);

    const lingZero = buildTravelerModel('ling', palette, { cloakPatchCount: 0 });
    const lingFive = buildTravelerModel('ling', palette, { cloakPatchCount: 5 });
    expect(lingZero.sockets.patchMeshes).toHaveLength(0);
    expect(lingFive.sockets.patchMeshes).toHaveLength(5);
  });

  it('transitions 3D rigs across all 5 fading stages and all 9 fighting/action states without NaNs', () => {
    const palette = createSumiPalette('none');
    const ying = buildTravelerModel('ying', palette);
    expect(ying.sockets.facialFeatures.length).toBeGreaterThan(0);
    expect(ying.sockets.eyeMeshes.length).toBeGreaterThan(0);

    applyFadingStageToModel(ying, palette, 'missing', 'sumi_npr', 'none');
    expect(ying.sockets.facialFeatures.every((f) => !f.visible)).toBe(true);
    expect(ying.sockets.eyeMeshes.every((e) => !e.visible)).toBe(true);

    applyFadingStageToModel(ying, palette, 'outline', 'sumi_npr', 'none');
    expect(ying.sockets.eyeMeshes.every((e) => e.visible)).toBe(true);
    expect(ying.sockets.inkMassMeshes.every((m) => m.material === palette.paperFace)).toBe(true);

    for (const anim of ALL_MODEL_ANIM_STATES) {
      for (const p of [0, 0.25, 0.5, 0.75, 1]) {
        animateInkModel(ying, anim, 'vivid', 1.2, 0.2, false, p);
        expect(Number.isFinite(ying.sockets.bodyPivot.position.y)).toBe(true);
        expect(Number.isFinite(ying.sockets.headPivot.rotation.x)).toBe(true);
      }
    }
  });

  it('enforces strict monochrome sumi ink unless gold_return or green_sprout is active', () => {
    const palette = createSumiPalette('none');
    const well = buildWorldLandmarkModel('well', palette);
    const village = buildWorldLandmarkModel('ruined_village', palette);
    const jiao = buildTravelerModel('jiao', palette);

    applyFadingStageToModel(well, palette, 'vivid', 'sumi_npr', 'none');
    const wellMatMono = well.sockets.sacredMeshes[0].mesh.material as THREE.MeshToonMaterial;
    expect(wellMatMono.color.getHex()).toBe(SUMI_HEX.inkDeep);

    applyFadingStageToModel(well, palette, 'vivid', 'sumi_npr', 'gold_return');
    expect(wellMatMono.color.getHex()).toBe(SUMI_HEX.sacredGold);

    applyFadingStageToModel(village, palette, 'vivid', 'sumi_npr', 'green_sprout');
    const sproutMat = village.sockets.sacredMeshes[0].mesh.material as THREE.MeshToonMaterial;
    expect(sproutMat.color.getHex()).toBe(SUMI_HEX.sacredGreen);
    expect(jiao.sockets.sacredMeshes.length).toBeGreaterThan(0);
  });

  it('exports standards-compliant glTF 2.0 binary (.glb) buffers embedding all 9 fighting/action clips', async () => {
    const palette = createSumiPalette('none');
    const samples = [
      buildTravelerModel('ying', palette),
      buildEnemyModel('unnamed_titan', palette),
      buildWorldLandmarkModel('well', palette),
    ];

    for (const sample of samples) {
      const bytes = await exportInkModelToGlbBytes(sample);
      expect(isValidGlbHeader(bytes)).toBe(true);
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const jsonLen = view.getUint32(12, true);
      const gltfJson = JSON.parse(
        new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen))
      ) as { animations?: Array<{ name: string }> };
      expect(gltfJson.animations).toHaveLength(ALL_MODEL_ANIM_STATES.length);
    }
  });

  it('emits CombatActionBeats from combatEngine and drives cross-arena 3D dashes, VFX, and defeat holds', () => {
    const party: TravelerId[] = ['ling', 'ying', 'yuan'];
    const travelers = buildTestTravelers();
    const encounter = Object.values(ENCOUNTERS)[0];
    const initial = createCombatState(
      encounter,
      ENEMIES,
      party,
      createInitialMetaProgress(),
      1
    );

    const yingSlash = TRAVELERS.ying.skills[0];
    const targetId = initial.enemies[0].instanceId;
    const afterYing = executePlayerSkill(
      { ...initial, activeTravelerIndex: 1 },
      travelers,
      party,
      'ying',
      yingSlash,
      targetId
    );
    expect(afterYing.combat.actionBeats?.length).toBe(1);
    const beat = afterYing.combat.actionBeats![0];
    expect(beat.actorSide).toBe('ally');
    expect(beat.actorId).toBe('ying');
    expect(beat.choreography).toBe('melee_slash');

    const enemyPhase = {
      ...afterYing.combat,
      phase: 'enemy_turn' as const,
    };
    const afterEnemy = executeEnemyTurn(enemyPhase, afterYing.travelers, party);
    expect((afterEnemy.combat.actionBeats?.length ?? 0)).toBeGreaterThan(1);

    const vfxGroup = new THREE.Group();
    const palette = createSumiPalette('none');
    const director = new CombatArenaDirector(vfxGroup, palette);
    director.setFighters([
      {
        key: 'ally:ying',
        side: 'ally',
        id: 'ying',
        homePos: new THREE.Vector3(-1.92, 0, 0.2),
        homeYaw: Math.PI * 0.38,
      },
      {
        key: `enemy:${targetId}`,
        side: 'enemy',
        id: targetId,
        homePos: new THREE.Vector3(1.96, 0, 0.2),
        homeYaw: -Math.PI * 0.38,
      },
    ]);

    director.markExternallyGone(new Set([`enemy:${targetId}`]));
    director.enqueueBeat({
      ...beat,
      defeatedTargetIds: [targetId],
    });

    const defCam = new THREE.Vector3(0, 1.92, 6.28);
    const defLook = new THREE.Vector3(0, 0.86, -0.22);

    const earlyFrame = director.step(0.05, defCam, defLook, false);
    expect(earlyFrame.actors.get(`enemy:${targetId}`)?.visible).toBe(true);

    let peakX = -1.92;
    let peakVfx = 0;
    let minCamZ = defCam.z;
    for (let i = 0; i < 65; i += 1) {
      const f = director.step(0.03, defCam, defLook, false);
      const ax = f.actors.get('ally:ying')!.position.x;
      if (ax > peakX) peakX = ax;
      if (vfxGroup.children.length > peakVfx) peakVfx = vfxGroup.children.length;
      if (f.camera.position.z < minCamZ) minCamZ = f.camera.position.z;
    }

    expect(peakX).toBeGreaterThan(0.6);
    expect(peakVfx).toBeGreaterThan(1);
    expect(minCamZ).toBeLessThan(defCam.z - 0.5);
    expect(director.step(0.1, defCam, defLook, false).actors.get(`enemy:${targetId}`)?.visible).toBe(
      false
    );

    director.dispose();
    expect(vfxGroup.children).toHaveLength(0);
  });

  it('renders stage="white" as paper-filled outlines and clears stale wireframe/clay materials on mode switch', () => {
    expect(TOTAL_INK_MODEL_COUNT).toBe(ALL_INK_MODEL_SPECS.length);
    const palette = createSumiPalette('none');
    const ying = buildTravelerModel('ying', palette);

    applyFadingStageToModel(ying, palette, 'vivid', 'sumi_npr', 'none');
    applyFadingStageToModel(ying, palette, 'white', 'sumi_npr', 'none');

    expect(ying.sockets.eyeMeshes.every((e) => !e.visible)).toBe(true);
    expect(ying.sockets.facialFeatures.every((f) => !f.visible)).toBe(true);
    expect(ying.sockets.outlineMeshes.every((o) => o.visible)).toBe(true);
    for (const outline of ying.sockets.outlineMeshes) {
      const parent = outline.parent as THREE.Mesh | null;
      expect(parent?.visible).toBe(true);
      expect(parent?.material).toBe(palette.paperFace);
    }

    applyFadingStageToModel(ying, palette, 'white', 'wireframe', 'none');
    applyFadingStageToModel(ying, palette, 'white', 'clay', 'none');
    applyFadingStageToModel(ying, palette, 'white', 'sumi_npr', 'none');

    ying.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.visible) return;
      if (mesh.userData.isOutline) {
        expect(mesh.material).toBe(palette.outline);
      } else {
        expect(mesh.material).toBe(palette.paperFace);
        expect(mesh.material).not.toBe(palette.wireframe);
        expect(mesh.material).not.toBe(palette.clay);
      }
    });

    disposeInkModel(ying.root, palette);
    disposeSumiPalette(palette);
  });

  it('keeps manual replay enqueueBeat isolated from syncBeats sequence watermarks', () => {
    const vfxGroup = new THREE.Group();
    const palette = createSumiPalette('none');
    const director = new CombatArenaDirector(vfxGroup, palette);
    director.setFighters([
      {
        key: 'ally:ying',
        side: 'ally',
        id: 'ying',
        homePos: new THREE.Vector3(-1.92, 0, 0.2),
        homeYaw: Math.PI * 0.38,
      },
      {
        key: 'enemy:e1',
        side: 'enemy',
        id: 'e1',
        homePos: new THREE.Vector3(1.96, 0, 0.2),
        homeYaw: -Math.PI * 0.38,
      },
    ]);

    const defCam = new THREE.Vector3(0, 1.92, 6.28);
    const defLook = new THREE.Vector3(0, 0.86, -0.22);
    const makeBeat = (seq: number, label: string): CombatActionBeat => ({
      id: `beat_${seq}`,
      seq,
      actorSide: 'ally',
      actorId: 'ying',
      targetSide: 'enemy',
      targetIds: ['e1'],
      choreography: 'melee_slash',
      label,
      totalDamage: 6,
      timestamp: 1000 + seq,
    });

    const history = [makeBeat(1, '第一式'), makeBeat(2, '第二式'), makeBeat(3, '第三式')];
    director.syncBeats(history, true);

    director.enqueueBeat({
      ...history[2],
      id: 'replay_900001',
      seq: 900_001,
      label: '重播第三式',
    });

    const duringReplay = director.step(0.05, defCam, defLook, false);
    expect(duringReplay.isPlayingBeat).toBe(true);
    expect(duringReplay.callout?.label).toBe('重播第三式');

    const withNewBeat = [...history, makeBeat(4, '第四式')];
    director.syncBeats(withNewBeat, false);

    const seenLabels = new Set<string>();
    for (let i = 0; i < 120; i += 1) {
      const frame = director.step(0.04, defCam, defLook, false);
      if (frame.callout?.label) seenLabels.add(frame.callout.label);
    }

    expect(seenLabels.has('重播第三式')).toBe(true);
    expect(seenLabels.has('第四式')).toBe(true);
    expect(seenLabels.has('第一式')).toBe(false);
    expect(seenLabels.has('第二式')).toBe(false);

    director.syncBeats(withNewBeat, false);
    const idleAfter = director.step(0.04, defCam, defLook, false);
    expect(idleAfter.isPlayingBeat).toBe(false);
    expect(idleAfter.callout).toBeNull();

    director.dispose();
    disposeSumiPalette(palette);
  });

  it('treats Ling ally-healing bell_wave (ling_warm_chime) as non-offensive without hurt knockback', () => {
    const party: TravelerId[] = ['ling', 'ying', 'yuan'];
    const travelers = buildTestTravelers();
    travelers.ying.ink = Math.max(1, travelers.ying.maxInk - 8);
    const encounter = Object.values(ENCOUNTERS)[0];
    const initial = createCombatState(
      encounter,
      ENEMIES,
      party,
      createInitialMetaProgress(),
      1
    );

    const warmChime = TRAVELERS.ling.skills.find((s) => s.id === 'ling_warm_chime');
    expect(warmChime).toBeDefined();
    const res = executePlayerSkill(
      { ...initial, activeTravelerIndex: 0 },
      travelers,
      party,
      'ling',
      warmChime!
    );
    const healBeat = res.combat.actionBeats![0];
    expect(healBeat.choreography).toBe('bell_wave');
    expect(healBeat.targetSide).toBe('all_allies');
    expect(isOffensiveBeat(healBeat)).toBe(false);

    const bellCall = TRAVELERS.ling.skills.find((s) => s.id === 'ling_bell_call');
    expect(bellCall).toBeDefined();
    const attackRes = executePlayerSkill(
      { ...initial, activeTravelerIndex: 0 },
      travelers,
      party,
      'ling',
      bellCall!,
      initial.enemies[0].instanceId
    );
    expect(isOffensiveBeat(attackRes.combat.actionBeats![0])).toBe(true);

    const vfxGroup = new THREE.Group();
    const palette = createSumiPalette('none');
    const director = new CombatArenaDirector(vfxGroup, palette);
    const yingHome = new THREE.Vector3(-3.12, 0, -0.16);
    const yuanHome = new THREE.Vector3(-4.22, 0, 0.44);
    director.setFighters([
      {
        key: 'ally:ling',
        side: 'ally',
        id: 'ling',
        homePos: new THREE.Vector3(-1.92, 0, 0.52),
        homeYaw: Math.PI * 0.38,
      },
      {
        key: 'ally:ying',
        side: 'ally',
        id: 'ying',
        homePos: yingHome.clone(),
        homeYaw: Math.PI * 0.38,
      },
      {
        key: 'ally:yuan',
        side: 'ally',
        id: 'yuan',
        homePos: yuanHome.clone(),
        homeYaw: Math.PI * 0.38,
      },
    ]);

    director.enqueueBeat(healBeat);
    const defCam = new THREE.Vector3(0, 1.92, 6.28);
    const defLook = new THREE.Vector3(0, 0.86, -0.22);

    for (let i = 0; i < 45; i += 1) {
      const f = director.step(0.03, defCam, defLook, false);
      expect(f.hitStopActive).toBe(false);
      const yingPose = f.actors.get('ally:ying')!;
      const yuanPose = f.actors.get('ally:yuan')!;
      expect(yingPose.anim).not.toBe('hurt');
      expect(yuanPose.anim).not.toBe('hurt');
      expect(yingPose.position.distanceTo(yingHome)).toBeLessThan(0.001);
      expect(yuanPose.position.distanceTo(yuanHome)).toBeLessThan(0.001);
    }

    director.dispose();
    disposeSumiPalette(palette);
  });

  it('dissolves only explicitly pacified targets on pacify_ascend and preserves survivors on replay', () => {
    const vfxGroup = new THREE.Group();
    const palette = createSumiPalette('none');
    const director = new CombatArenaDirector(vfxGroup, palette);
    director.setFighters([
      {
        key: 'ally:deng',
        side: 'ally',
        id: 'deng',
        homePos: new THREE.Vector3(-1.92, 0, 0.2),
        homeYaw: Math.PI * 0.38,
      },
      {
        key: 'enemy:e_alive',
        side: 'enemy',
        id: 'e_alive',
        homePos: new THREE.Vector3(1.96, 0, 0.4),
        homeYaw: -Math.PI * 0.38,
      },
      {
        key: 'enemy:e_pacified',
        side: 'enemy',
        id: 'e_pacified',
        homePos: new THREE.Vector3(3.18, 0, -0.2),
        homeYaw: -Math.PI * 0.38,
      },
    ]);

    const defCam = new THREE.Vector3(0, 1.92, 6.28);
    const defLook = new THREE.Vector3(0, 0.86, -0.22);

    const aoePacifyBeat: CombatActionBeat = {
      id: 'beat_1',
      seq: 1,
      actorSide: 'ally',
      actorId: 'deng',
      targetSide: 'all_enemies',
      targetIds: ['e_alive', 'e_pacified'],
      choreography: 'pacify_ascend',
      label: '微火度化',
      pacifiedTargetIds: ['e_pacified'],
      sacredGold: true,
      timestamp: 2000,
    };

    director.syncBeats([aoePacifyBeat], false);
    director.markExternallyGone(new Set(['enemy:e_pacified']));

    for (let i = 0; i < 80; i += 1) {
      const frame = director.step(0.03, defCam, defLook, false);
      expect(frame.actors.get('enemy:e_alive')?.visible).toBe(true);
    }
    expect(director.step(0.03, defCam, defLook, false).actors.get('enemy:e_pacified')?.visible).toBe(
      false
    );

    director.enqueueBeat({
      ...aoePacifyBeat,
      id: 'replay_900001',
      seq: 900_001,
      pacifiedTargetIds: undefined,
      defeatedTargetIds: undefined,
    });

    for (let i = 0; i < 80; i += 1) {
      const frame = director.step(0.03, defCam, defLook, false);
      expect(frame.actors.get('enemy:e_alive')?.visible).toBe(true);
      expect(frame.actors.get('enemy:e_pacified')?.visible).toBe(false);
    }

    director.dispose();
    disposeSumiPalette(palette);
  });

  it('clones sacred landmark materials only when needed and disposes cloned baseMaterials cleanly', () => {
    const palette = createSumiPalette('none');
    const goldCloneSpy = vi.spyOn(palette.sacredGold, 'clone');
    const greenCloneSpy = vi.spyOn(palette.sacredGreen, 'clone');

    const station = buildWorldLandmarkModel('station', palette, { colorEvent: 'gold_return' });
    expect(goldCloneSpy).not.toHaveBeenCalled();
    expect(greenCloneSpy).not.toHaveBeenCalled();

    const well = buildWorldLandmarkModel('well', palette, { colorEvent: 'gold_return' });
    expect(goldCloneSpy).toHaveBeenCalledTimes(1);
    expect(greenCloneSpy).not.toHaveBeenCalled();

    const clonedSacredMat = well.sockets.sacredMeshes[0].mesh.userData
      .baseMaterial as THREE.Material;
    expect(clonedSacredMat).not.toBe(palette.sacredGold);

    const clonedDisposeSpy = vi.spyOn(clonedSacredMat, 'dispose');
    const paletteGoldDisposeSpy = vi.spyOn(palette.sacredGold, 'dispose');

    applyFadingStageToModel(well, palette, 'vivid', 'wireframe', 'gold_return');
    disposeInkModel(well.root, palette);
    disposeInkModel(station.root, palette);

    expect(clonedDisposeSpy).toHaveBeenCalledTimes(1);
    expect(paletteGoldDisposeSpy).not.toHaveBeenCalled();

    disposeSumiPalette(palette);
    expect(paletteGoldDisposeSpy).toHaveBeenCalledTimes(1);
  });
});
