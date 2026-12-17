import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ALL_ENEMY_SPECS,
  ALL_INK_MODEL_SPECS,
  ALL_TRAVELER_SPECS,
  ALL_WORLD_LANDMARK_SPECS,
  SUMI_HEX,
  animateInkModel,
  applyFadingStageToModel,
  buildEnemyModel,
  buildInkModel,
  buildTravelerModel,
  buildWorldLandmarkModel,
  createSumiPalette,
  exportObjectToGlbBytes,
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

describe('3D Sumi-Ink Character, Enemy, and World Modeling Pipeline', () => {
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

  it('transitions 3D rigs across all 5 fading stages and 5 animation states without NaNs', () => {
    const palette = createSumiPalette('none');
    const ling = buildTravelerModel('ling', palette);
    expect(ling.sockets.facialFeatures.length).toBeGreaterThan(0);
    expect(ling.sockets.eyeMeshes.length).toBeGreaterThan(0);

    applyFadingStageToModel(ling, palette, 'missing', 'sumi_npr', 'none');
    expect(ling.sockets.facialFeatures.every((f) => !f.visible)).toBe(true);
    expect(ling.sockets.eyeMeshes.every((e) => !e.visible)).toBe(true);

    applyFadingStageToModel(ling, palette, 'outline', 'sumi_npr', 'none');
    expect(ling.sockets.eyeMeshes.every((e) => e.visible)).toBe(true);
    expect(
      ling.sockets.inkMassMeshes.every((m) => m.material === palette.paperFace)
    ).toBe(true);

    for (const anim of ['idle', 'walk', 'cast', 'hurt', 'pacify'] as const) {
      animateInkModel(ling, anim, 'vivid', 1.25, 0.3, false);
      expect(Number.isFinite(ling.sockets.bodyPivot.position.y)).toBe(true);
      expect(Number.isFinite(ling.sockets.headPivot.rotation.x)).toBe(true);
    }
  });

  it('enforces strict monochrome sumi ink unless gold_return or green_sprout is active', () => {
    const palette = createSumiPalette('none');
    const well = buildWorldLandmarkModel('well', palette);
    const village = buildWorldLandmarkModel('ruined_village', palette);
    const jiao = buildTravelerModel('jiao', palette);

    expect(well.sockets.sacredMeshes.length).toBeGreaterThan(0);
    expect(village.sockets.sacredMeshes.length).toBeGreaterThan(0);
    expect(jiao.sockets.sacredMeshes.length).toBeGreaterThan(0);

    applyFadingStageToModel(well, palette, 'vivid', 'sumi_npr', 'none');
    const wellMatMono = well.sockets.sacredMeshes[0].mesh.material as THREE.MeshToonMaterial;
    expect(wellMatMono.color.getHex()).toBe(SUMI_HEX.inkDeep);

    applyFadingStageToModel(well, palette, 'vivid', 'sumi_npr', 'gold_return');
    expect(wellMatMono.color.getHex()).toBe(SUMI_HEX.sacredGold);

    applyFadingStageToModel(village, palette, 'vivid', 'sumi_npr', 'green_sprout');
    const sproutMat = village.sockets.sacredMeshes[0].mesh.material as THREE.MeshToonMaterial;
    expect(sproutMat.color.getHex()).toBe(SUMI_HEX.sacredGreen);
  });

  it('exports standards-compliant glTF 2.0 binary (.glb) buffers across characters, bosses, and landmarks', async () => {
    const palette = createSumiPalette('none');
    const samples = [
      buildTravelerModel('ling', palette),
      buildEnemyModel('unnamed_titan', palette),
      buildWorldLandmarkModel('well', palette),
    ];

    for (const sample of samples) {
      const bytes = await exportObjectToGlbBytes(sample.root);
      expect(isValidGlbHeader(bytes)).toBe(true);
      expect(bytes.byteLength).toBeGreaterThan(50_000);
    }
  });
});
