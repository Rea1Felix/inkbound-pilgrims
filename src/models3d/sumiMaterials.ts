import * as THREE from 'three';
import type { ActiveColorEvent } from '../types/game';

export const SUMI_HEX = {
  inkDeep: 0x141414,
  inkCharcoal: 0x232323,
  inkOutline: 0x0f0f0f,
  xuanPaper: 0xfaf8f3,
  xuanWarm: 0xf1ede2,
  xuanClay: 0xe9e4d8,
  sacredGold: 0xd4a238,
  sacredGoldGlow: 0xf0c95e,
  sacredGreen: 0x3b7a4c,
  sacredGreenGlow: 0x5ca46a,
} as const;

let cachedToonRamp: THREE.DataTexture | null = null;

export function getSumiToonGradientMap(): THREE.DataTexture {
  if (cachedToonRamp) return cachedToonRamp;
  const stops = new Uint8Array([
    18, 18, 18, 255,
    46, 45, 43, 255,
    218, 213, 202, 255,
    250, 248, 243, 255,
  ]);
  const tex = new THREE.DataTexture(stops, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonRamp = tex;
  return tex;
}

export interface SumiPalette {
  inkDark: THREE.MeshToonMaterial;
  inkCloth: THREE.MeshToonMaterial;
  dryBrushWood: THREE.MeshToonMaterial;
  paperFace: THREE.MeshToonMaterial;
  paperCloth: THREE.MeshToonMaterial;
  paperBone: THREE.MeshToonMaterial;
  outline: THREE.MeshBasicMaterial;
  eyeBlack: THREE.MeshBasicMaterial;
  eyeWhite: THREE.MeshBasicMaterial;
  sacredGold: THREE.MeshToonMaterial;
  sacredGreen: THREE.MeshToonMaterial;
  clay: THREE.MeshStandardMaterial;
  wireframe: THREE.MeshBasicMaterial;
}

export function createSumiPalette(colorEvent: ActiveColorEvent = 'none'): SumiPalette {
  const gradientMap = getSumiToonGradientMap();

  const inkDark = new THREE.MeshToonMaterial({
    name: 'SumiInkDark',
    color: SUMI_HEX.inkDeep,
    gradientMap,
  });

  const inkCloth = new THREE.MeshToonMaterial({
    name: 'SumiInkCloth',
    color: SUMI_HEX.inkDeep,
    gradientMap,
    side: THREE.DoubleSide,
  });

  const dryBrushWood = new THREE.MeshToonMaterial({
    name: 'SumiDryBrush',
    color: SUMI_HEX.inkCharcoal,
    gradientMap,
  });

  const paperFace = new THREE.MeshToonMaterial({
    name: 'XuanPaperFace',
    color: SUMI_HEX.xuanPaper,
    gradientMap,
  });

  const paperCloth = new THREE.MeshToonMaterial({
    name: 'XuanPaperCloth',
    color: SUMI_HEX.xuanWarm,
    gradientMap,
    side: THREE.DoubleSide,
  });

  const paperBone = new THREE.MeshToonMaterial({
    name: 'XuanPaperBone',
    color: SUMI_HEX.xuanPaper,
    gradientMap,
  });

  const outline = new THREE.MeshBasicMaterial({
    name: 'SumiBrushOutline',
    color: SUMI_HEX.inkOutline,
    side: THREE.BackSide,
  });

  const eyeBlack = new THREE.MeshBasicMaterial({
    name: 'SumiEyeBlack',
    color: SUMI_HEX.inkOutline,
  });

  const eyeWhite = new THREE.MeshBasicMaterial({
    name: 'XuanEyeWhite',
    color: SUMI_HEX.xuanPaper,
  });

  const isGold = colorEvent === 'gold_return';
  const sacredGold = new THREE.MeshToonMaterial({
    name: 'SacredGoldWell',
    color: isGold ? SUMI_HEX.sacredGold : SUMI_HEX.inkDeep,
    emissive: isGold ? new THREE.Color(SUMI_HEX.sacredGoldGlow) : new THREE.Color(0x000000),
    emissiveIntensity: isGold ? 0.35 : 0,
    gradientMap,
  });

  const isGreen = colorEvent === 'green_sprout';
  const sacredGreen = new THREE.MeshToonMaterial({
    name: 'SacredGreenSprout',
    color: isGreen ? SUMI_HEX.sacredGreen : SUMI_HEX.inkCharcoal,
    emissive: isGreen ? new THREE.Color(SUMI_HEX.sacredGreenGlow) : new THREE.Color(0x000000),
    emissiveIntensity: isGreen ? 0.3 : 0,
    gradientMap,
    side: THREE.DoubleSide,
  });

  const clay = new THREE.MeshStandardMaterial({
    name: 'SculptClay',
    color: SUMI_HEX.xuanClay,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const wireframe = new THREE.MeshBasicMaterial({
    name: 'SumiWireframe',
    color: SUMI_HEX.inkDeep,
    wireframe: true,
  });

  return {
    inkDark,
    inkCloth,
    dryBrushWood,
    paperFace,
    paperCloth,
    paperBone,
    outline,
    eyeBlack,
    eyeWhite,
    sacredGold,
    sacredGreen,
    clay,
    wireframe,
  };
}

export function buildBrushOutlineMesh(
  sourceMesh: THREE.Mesh,
  outlineMaterial: THREE.MeshBasicMaterial,
  thickness = 0.026,
  jitter = 0.005,
  seed = 17
): THREE.Mesh {
  const geom = sourceMesh.geometry.clone();
  geom.computeVertexNormals();
  const pos = geom.attributes.position;
  const norm = geom.attributes.normal;
  let state = (seed >>> 0) || 1;
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };

  if (pos && norm) {
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const spatialHash = Math.sin(x * 19.7 + y * 23.3 + z * 17.1 + seed) * 0.5 + 0.5;
      const offset = thickness + (spatialHash - 0.5) * 2 * jitter + (nextRand() - 0.5) * jitter * 0.4;
      pos.setXYZ(
        i,
        x + norm.getX(i) * offset,
        y + norm.getY(i) * offset,
        z + norm.getZ(i) * offset
      );
    }
    pos.needsUpdate = true;
  }

  const outlineMesh = new THREE.Mesh(geom, outlineMaterial);
  outlineMesh.name = `${sourceMesh.name || 'part'}_outline`;
  outlineMesh.userData.isOutline = true;
  sourceMesh.add(outlineMesh);
  return outlineMesh;
}

export function disposeSumiPalette(palette: SumiPalette): void {
  Object.values(palette).forEach((mat) => {
    if (mat && typeof mat.dispose === 'function') {
      mat.dispose();
    }
  });
}

export function disposeInkModel(root: THREE.Object3D, palette?: SumiPalette): void {
  const paletteMaterials = new Set<THREE.Material>(
    palette ? (Object.values(palette) as THREE.Material[]) : []
  );
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();

  const maybeDisposeMaterial = (mat: unknown): void => {
    if (!mat) return;
    if (Array.isArray(mat)) {
      for (const item of mat) {
        maybeDisposeMaterial(item);
      }
      return;
    }
    const candidate = mat as THREE.Material;
    if (
      typeof candidate.dispose === 'function' &&
      !paletteMaterials.has(candidate) &&
      !disposedMaterials.has(candidate)
    ) {
      candidate.dispose();
      disposedMaterials.add(candidate);
    }
  };

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry && !disposedGeometries.has(mesh.geometry)) {
      mesh.geometry.dispose();
      disposedGeometries.add(mesh.geometry);
    }
    maybeDisposeMaterial(mesh.material);
    maybeDisposeMaterial(mesh.userData?.baseMaterial);
  });
}
