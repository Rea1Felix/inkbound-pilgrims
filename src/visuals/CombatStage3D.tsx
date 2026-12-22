import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { inkAudio } from '../audio/inkAudio';
import { TRAVELERS } from '../data';
import { getFadingStage } from '../engine';
import { buildTravelerModel } from '../models3d/characterModels';
import {
  CombatArenaDirector,
  type ArenaCalloutState,
  type ArenaFighterRegistration,
} from '../models3d/combatVfx3d';
import { buildEnemyModel } from '../models3d/enemyModels';
import { animateInkModel, applyFadingStageToModel } from '../models3d/rigAnimator';
import {
  SUMI_HEX,
  createSumiPalette,
  disposeInkModel,
  disposeSumiPalette,
} from '../models3d/sumiMaterials';
import type { BuiltInkModel } from '../models3d/types';
import { buildWorldLandmarkModel } from '../models3d/worldModels';
import type {
  ActiveColorEvent,
  CombatActionBeat,
  CombatChoreographyKind,
  CombatState,
  FadingStage,
  GameState,
  MapNodeType,
  TravelerId,
} from '../types/game';

export interface CombatStage3DProps {
  state: GameState;
  combat: CombatState;
  activeTravelerId: TravelerId | null;
  selectedEnemyId: string | null;
  onSelectEnemy?: (enemyInstanceId: string) => void;
}

function createInkRingMesh(innerR: number, outerR: number, dashed = false): THREE.Mesh {
  const geom = new THREE.RingGeometry(innerR, outerR, dashed ? 18 : 36);
  geom.rotateX(-Math.PI * 0.5);
  const mat = new THREE.MeshBasicMaterial({
    color: SUMI_HEX.inkDeep,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geom, mat);
}

function pickDemoChoreography(travelerId: TravelerId): CombatChoreographyKind {
  if (travelerId === 'ling') return 'bell_wave';
  if (travelerId === 'deng') return 'lantern_flare';
  if (travelerId === 'yuan') return 'ranged_orb';
  if (travelerId === 'zhou' || travelerId === 'haiweng') return 'curse_siphon';
  return 'melee_slash';
}

export const CombatStage3D: React.FC<CombatStage3DProps> = ({
  state,
  combat,
  activeTravelerId,
  selectedEnemyId,
  onSelectEnemy,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [expandedStage, setExpandedStage] = useState(false);
  const [callout, setCallout] = useState<ArenaCalloutState>(null);
  const directorRef = useRef<CombatArenaDirector | null>(null);
  const demoSeqRef = useRef(900_000);

  const currentNodeType: MapNodeType = useMemo(() => {
    const node = state.mapNodes.find((n) => n.id === state.currentNodeId);
    if (node) return node.type;
    if (combat.isBoss && state.act === 3) return 'well';
    if (state.act === 2) return 'cult_territory';
    return 'wasteland';
  }, [state.mapNodes, state.currentNodeId, state.act, combat.isBoss]);

  const enemyRosterKey = useMemo(
    () =>
      combat.enemies
        .map((e) => `${e.instanceId}:${e.artId}:${e.sourceTravelerId ?? ''}`)
        .join('|'),
    [combat.enemies]
  );

  const partyRosterKey = useMemo(() => {
    return state.activePartyIds
      .map((id) => `${id}:${state.travelers[id]?.cloakPatches.length ?? 0}`)
      .join('|');
  }, [state.activePartyIds, state.travelers]);

  const liveRef = useRef({
    state,
    combat,
    activeTravelerId,
    selectedEnemyId,
    onSelectEnemy,
  });
  liveRef.current = {
    state,
    combat,
    activeTravelerId,
    selectedEnemyId,
    onSelectEnemy,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    setWebglUnavailable(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(SUMI_HEX.xuanPaper, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const defaultCamPos = new THREE.Vector3(0, 1.92, 6.28);
    const defaultLookAt = new THREE.Vector3(0, 0.86, -0.22);
    const camera = new THREE.PerspectiveCamera(27, 3, 0.1, 60);
    camera.position.copy(defaultCamPos);
    camera.lookAt(defaultLookAt);

    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.35);
    keyLight.position.set(3.5, 5.8, 4.5);
    scene.add(keyLight);

    const backLight = new THREE.DirectionalLight(0xf3efe4, 0.5);
    backLight.position.set(-4.0, 2.8, -3.5);
    scene.add(backLight);

    const palette = createSumiPalette(liveRef.current.state.activeColorEvent);

    const backdrop = buildWorldLandmarkModel(currentNodeType, palette, {
      colorEvent: liveRef.current.state.activeColorEvent,
    });
    backdrop.root.position.set(0, -0.04, -2.58);
    backdrop.root.scale.setScalar(1.22);
    scene.add(backdrop.root);
    let lastBackdropColorEvent: ActiveColorEvent | null = null;

    const vfxGroup = new THREE.Group();
    scene.add(vfxGroup);
    const director = new CombatArenaDirector(vfxGroup, palette);
    directorRef.current = director;

    const allySlots: Array<[number, number]> = [
      [-1.92, 0.52],
      [-3.12, -0.16],
      [-4.22, 0.44],
    ];

    const fighterRegs: ArenaFighterRegistration[] = [];

    const allyActors: Array<{
      id: TravelerId;
      key: string;
      model: BuiltInkModel;
      ring: THREE.Mesh;
      lastStage: FadingStage | null;
      lastColorEvent: ActiveColorEvent | null;
    }> = [];

    liveRef.current.state.activePartyIds.forEach((id, idx) => {
      const patches = liveRef.current.state.travelers[id]?.cloakPatches.length;
      const model = buildTravelerModel(id, palette, { cloakPatchCount: patches });
      const [sx, sz] = allySlots[idx] ?? [-2.2 - idx * 0.6, 0.2 * idx];
      const homeYaw = Math.PI * 0.38;
      model.root.position.set(sx, 0, sz);
      model.root.rotation.y = homeYaw;
      scene.add(model.root);

      const ring = createInkRingMesh(0.46, 0.54);
      ring.position.set(sx, 0.02, sz);
      scene.add(ring);

      const key = `ally:${id}`;
      allyActors.push({
        id,
        key,
        model,
        ring,
        lastStage: null,
        lastColorEvent: null,
      });
      fighterRegs.push({
        key,
        side: 'ally',
        id,
        homePos: new THREE.Vector3(sx, 0, sz),
        homeYaw,
      });
    });

    const enemySlots: Array<[number, number]> = [
      [1.96, 0.48],
      [3.18, -0.18],
      [4.26, 0.42],
    ];

    const enemyActors: Array<{
      instanceId: string;
      key: string;
      model: BuiltInkModel;
      ring: THREE.Mesh;
      lastStage: FadingStage | null;
      lastColorEvent: ActiveColorEvent | null;
    }> = [];

    liveRef.current.combat.enemies.forEach((enemy, idx) => {
      const model = buildEnemyModel(enemy.artId, palette, {
        sourceTravelerId: enemy.sourceTravelerId,
      });
      const isSingleBoss = enemy.isBoss && liveRef.current.combat.enemies.length === 1;
      const [sx, sz] = isSingleBoss
        ? [1.95, 0.12]
        : enemySlots[idx] ?? [2.1 + idx * 0.65, 0.2 * idx];
      const homeYaw = -Math.PI * 0.38;
      model.root.position.set(sx, 0, sz);
      model.root.rotation.y = homeYaw;
      model.root.userData.enemyInstanceId = enemy.instanceId;
      scene.add(model.root);

      const ringR = enemy.isBoss ? 0.76 : 0.52;
      const ring = createInkRingMesh(ringR, ringR + 0.08, true);
      ring.position.set(sx, 0.02, sz);
      scene.add(ring);

      const key = `enemy:${enemy.instanceId}`;
      enemyActors.push({
        instanceId: enemy.instanceId,
        key,
        model,
        ring,
        lastStage: null,
        lastColorEvent: null,
      });
      fighterRegs.push({
        key,
        side: 'enemy',
        id: enemy.instanceId,
        homePos: new THREE.Vector3(sx, 0, sz),
        homeYaw,
        isBoss: enemy.isBoss,
      });
    });

    director.setFighters(fighterRegs);
    director.syncBeats(liveRef.current.combat.actionBeats, true);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onCanvasClick = (ev: MouseEvent) => {
      if (!liveRef.current.onSelectEnemy) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      for (const actor of enemyActors) {
        const enemyState = liveRef.current.combat.enemies.find(
          (e) => e.instanceId === actor.instanceId
        );
        if (!enemyState || enemyState.defeated || enemyState.pacified) continue;
        const hits = raycaster.intersectObject(actor.model.root, true);
        if (hits.length > 0) {
          liveRef.current.onSelectEnemy(actor.instanceId);
          break;
        }
      }
    };
    renderer.domElement.addEventListener('click', onCanvasClick);

    const syncSize = () => {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(130, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    syncSize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    resizeObserver?.observe(container);

    let rafId = 0;
    const startMs = performance.now();
    let prevMs = startMs;
    let lastCalloutKey = '';

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - prevMs) / 1000);
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;
      const {
        state: curState,
        combat: curCombat,
        activeTravelerId: curActiveAlly,
        selectedEnemyId: curTargetEnemy,
      } = liveRef.current;
      const reduced = Boolean(curState.settings?.reducedMotion);

      const goneKeys = new Set<string>();
      for (const e of curCombat.enemies) {
        if (e.defeated || e.pacified) {
          goneKeys.add(`enemy:${e.instanceId}`);
        }
      }
      for (const id of curState.activePartyIds) {
        if ((curState.travelers[id]?.ink ?? 0) <= 0) {
          goneKeys.add(`ally:${id}`);
        }
      }

      director.syncBeats(curCombat.actionBeats, false);
      director.markExternallyGone(goneKeys);
      const frame = director.step(dt, defaultCamPos, defaultLookAt, reduced);

      camera.position.copy(frame.camera.position);
      camera.lookAt(frame.camera.lookAt);

      const nextCalloutKey = frame.callout
        ? `${frame.callout.actorSide}:${frame.callout.label}:${frame.callout.impactText ?? ''}`
        : '';
      if (nextCalloutKey !== lastCalloutKey) {
        lastCalloutKey = nextCalloutKey;
        setCallout(frame.callout);
      }

      if (lastBackdropColorEvent !== curState.activeColorEvent) {
        applyFadingStageToModel(
          backdrop,
          palette,
          'vivid',
          'sumi_npr',
          curState.activeColorEvent
        );
        lastBackdropColorEvent = curState.activeColorEvent;
      }
      animateInkModel(backdrop, 'idle', 'vivid', elapsed, 0, reduced);

      allyActors.forEach((actor, idx) => {
        const pose = frame.actors.get(actor.key);
        const tState = curState.travelers[actor.id];
        const stage: FadingStage = tState
          ? getFadingStage(tState.ink, tState.maxInk)
          : 'vivid';

        if (pose) {
          actor.model.root.visible = pose.visible;
          actor.model.root.position.copy(pose.position);
          actor.model.root.rotation.y = pose.yaw;
          actor.model.root.scale.setScalar(pose.scale);
          if (actor.lastStage !== stage || actor.lastColorEvent !== curState.activeColorEvent) {
            applyFadingStageToModel(
              actor.model,
              palette,
              stage,
              'sumi_npr',
              curState.activeColorEvent
            );
            actor.lastStage = stage;
            actor.lastColorEvent = curState.activeColorEvent;
          }
          animateInkModel(
            actor.model,
            pose.anim,
            stage,
            elapsed,
            idx * 0.7,
            reduced,
            pose.animProgress
          );
          actor.ring.position.set(pose.position.x, 0.02, pose.position.z);
        }

        actor.ring.visible =
          actor.model.root.visible &&
          actor.id === curActiveAlly &&
          curCombat.phase === 'player_turn';
        if (actor.ring.visible && !reduced) {
          const pulse = 1 + Math.sin(elapsed * 4.2) * 0.06;
          actor.ring.scale.set(pulse, 1, pulse);
        }
      });

      enemyActors.forEach((actor, idx) => {
        const pose = frame.actors.get(actor.key);
        const eState = curCombat.enemies.find((e) => e.instanceId === actor.instanceId);
        if (!eState) return;

        const enemyStage: FadingStage = eState.concealed
          ? 'outline'
          : eState.ink <= 0
            ? 'outline'
            : getFadingStage(eState.ink, eState.maxInk);

        if (pose) {
          actor.model.root.visible = pose.visible;
          actor.model.root.position.copy(pose.position);
          actor.model.root.rotation.y = pose.yaw;
          actor.model.root.scale.setScalar(pose.scale);
          if (
            actor.lastStage !== enemyStage ||
            actor.lastColorEvent !== curState.activeColorEvent
          ) {
            applyFadingStageToModel(
              actor.model,
              palette,
              enemyStage,
              'sumi_npr',
              curState.activeColorEvent
            );
            actor.lastStage = enemyStage;
            actor.lastColorEvent = curState.activeColorEvent;
          }
          animateInkModel(
            actor.model,
            eState.staggered && pose.anim === 'idle' ? 'hurt' : pose.anim,
            enemyStage,
            elapsed,
            idx * 0.9 + 0.4,
            reduced,
            pose.animProgress
          );
          actor.ring.position.set(pose.position.x, 0.02, pose.position.z);
        }

        const isGoneNow = eState.defeated || eState.pacified;
        actor.ring.visible =
          actor.model.root.visible && !isGoneNow && eState.instanceId === curTargetEnemy;
        if (actor.ring.visible && !reduced) {
          actor.ring.rotation.y = elapsed * 0.8;
        }
      });

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('click', onCanvasClick);
      directorRef.current = null;
      director.dispose();
      disposeInkModel(backdrop.root, palette);
      allyActors.forEach((a) => {
        disposeInkModel(a.model.root, palette);
        a.ring.geometry.dispose();
        (a.ring.material as THREE.Material).dispose();
      });
      enemyActors.forEach((e) => {
        disposeInkModel(e.model.root, palette);
        e.ring.geometry.dispose();
        (e.ring.material as THREE.Material).dispose();
      });
      disposeSumiPalette(palette);
      renderer.dispose();
      renderer.forceContextLoss();
      container.innerHTML = '';
    };
  }, [currentNodeType, partyRosterKey, enemyRosterKey]);

  const handleReplayOrDemoFight = useCallback(() => {
    const dir = directorRef.current;
    if (!dir) return;
    inkAudio.unlock();
    inkAudio.play('brush');

    const beats = combat.actionBeats ?? [];
    if (beats.length > 0) {
      const last = beats[beats.length - 1];
      demoSeqRef.current += 1;
      dir.enqueueBeat({
        ...last,
        id: `replay_${demoSeqRef.current}`,
        seq: demoSeqRef.current,
        defeatedTargetIds: undefined,
        pacifiedTargetIds: undefined,
        timestamp: Date.now(),
      });
      return;
    }

    const actorId = activeTravelerId ?? state.activePartyIds[0] ?? 'ling';
    const targetEnemy =
      combat.enemies.find((e) => !e.defeated && !e.pacified && e.instanceId === selectedEnemyId) ??
      combat.enemies.find((e) => !e.defeated && !e.pacified);
    if (!targetEnemy) return;

    const def = TRAVELERS[actorId];
    demoSeqRef.current += 1;
    const demoBeat: CombatActionBeat = {
      id: `demo_${demoSeqRef.current}`,
      seq: demoSeqRef.current,
      actorSide: 'ally',
      actorId,
      targetSide: 'enemy',
      targetIds: [targetEnemy.instanceId],
      choreography: pickDemoChoreography(actorId),
      label: `${def?.skills[0]?.name ?? '試招突進'}（演武）`,
      timestamp: Date.now(),
    };
    dir.enqueueBeat(demoBeat);
  }, [combat.actionBeats, combat.enemies, activeTravelerId, state.activePartyIds, selectedEnemyId]);

  if (webglUnavailable) return null;

  return (
    <div
      className={`combat-3d-diorama-wrap ${
        expandedStage ? 'combat-3d-diorama-wrap--expanded' : ''
      }`}
    >
      <div
        ref={containerRef}
        className="combat-3d-diorama-canvas"
        role="img"
        aria-label="3D 水墨立體打鬥戰場舞台"
      />

      {callout && (
        <div
          className={`combat-3d-callout ${
            callout.actorSide === 'enemy' ? 'combat-3d-callout--enemy' : ''
          }`}
          aria-live="polite"
        >
          <strong>{callout.label}</strong>
          {callout.impactText && <span>{callout.impactText}</span>}
        </div>
      )}

      <div className="combat-3d-toolbar">
        <button
          type="button"
          className="ink-btn ink-btn--sm"
          onClick={handleReplayOrDemoFight}
          title="重播上一式 3D 武戲或發動試招演武"
        >
          <span>{(combat.actionBeats?.length ?? 0) > 0 ? '重播上招' : '演武試招'}</span>
        </button>
        <button
          type="button"
          className="ink-btn ink-btn--ghost ink-btn--sm"
          onClick={() => setExpandedStage((v) => !v)}
        >
          <span>{expandedStage ? '標準景深' : '劇場大景'}</span>
        </button>
      </div>

      <div className="combat-3d-diorama-caption">
        <span>3D 武戲戰場 · 出招即跨場衝刺揮斬 · 點選敵影鎖定目標</span>
      </div>
    </div>
  );
};
