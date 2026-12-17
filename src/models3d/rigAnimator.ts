import * as THREE from 'three';
import type { ActiveColorEvent, FadingStage } from '../types/game';
import { SUMI_HEX, type SumiPalette } from './sumiMaterials';
import type { BuiltInkModel, ModelAnimState, ModelRenderMode } from './types';

export function applyFadingStageToModel(
  model: BuiltInkModel,
  palette: SumiPalette,
  stage: FadingStage,
  renderMode: ModelRenderMode,
  colorEvent: ActiveColorEvent = 'none'
): void {
  const { sockets } = model;

  const showFaces = stage === 'vivid' || stage === 'pale';
  const showEyes = stage !== 'missing' && stage !== 'white';
  const isHollowOutline = stage === 'outline' || stage === 'white';
  const isGhostWhite = stage === 'white';

  model.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;

    if (mesh.userData.isOutline) {
      mesh.visible = renderMode === 'sumi_npr' && !isGhostWhite;
      return;
    }

    if (renderMode === 'wireframe') {
      mesh.visible = !isGhostWhite;
      mesh.material = palette.wireframe;
      return;
    }

    if (renderMode === 'clay') {
      mesh.visible = !isGhostWhite;
      mesh.material = palette.clay;
      return;
    }

    const baseMat = (mesh.userData.baseMaterial as THREE.Material | undefined) ?? mesh.material;
    if (isGhostWhite) {
      mesh.visible = false;
      return;
    }

    mesh.visible = true;
    if (isHollowOutline && sockets.inkMassMeshes.includes(mesh)) {
      mesh.material = palette.paperFace;
    } else {
      mesh.material = baseMat;
    }
  });

  if (isGhostWhite && renderMode === 'sumi_npr') {
    for (const outline of sockets.outlineMeshes) {
      if (outline.parent) outline.parent.visible = true;
      outline.visible = true;
    }
  }

  for (const feat of sockets.facialFeatures) {
    feat.visible = showFaces && !isGhostWhite;
  }

  for (const eye of sockets.eyeMeshes) {
    eye.visible = showEyes;
  }

  for (const sacred of sockets.sacredMeshes) {
    if (renderMode !== 'sumi_npr' || isHollowOutline || isGhostWhite) continue;
    const mat = sacred.mesh.material as THREE.MeshToonMaterial;
    if (!mat || !('color' in mat)) continue;
    if (sacred.event === 'gold_return') {
      const lit = colorEvent === 'gold_return';
      mat.color.setHex(lit ? SUMI_HEX.sacredGold : SUMI_HEX.inkDeep);
      mat.emissive.setHex(lit ? SUMI_HEX.sacredGoldGlow : 0x000000);
      mat.emissiveIntensity = lit ? 0.42 : 0;
    } else if (sacred.event === 'green_sprout') {
      const lit = colorEvent === 'green_sprout';
      mat.color.setHex(lit ? SUMI_HEX.sacredGreen : SUMI_HEX.inkCharcoal);
      mat.emissive.setHex(lit ? SUMI_HEX.sacredGreenGlow : 0x000000);
      mat.emissiveIntensity = lit ? 0.36 : 0;
    }
  }
}

export function animateInkModel(
  model: BuiltInkModel,
  anim: ModelAnimState,
  stage: FadingStage,
  timeSec: number,
  phaseOffset = 0,
  reducedMotion = false
): void {
  const { sockets } = model;
  const t = timeSec + phaseOffset;

  if (reducedMotion) {
    sockets.bodyPivot.position.set(0, 0, 0);
    sockets.bodyPivot.rotation.set(0, 0, 0);
    sockets.headPivot.rotation.set(0, 0, 0);
    if (sockets.propPivot) sockets.propPivot.rotation.set(0, 0, 0);
    if (sockets.tailPivot) sockets.tailPivot.rotation.set(0, 0, 0);
    if (sockets.cloakPivot) sockets.cloakPivot.rotation.set(0, 0, 0);
    return;
  }

  let bodyY = 0;
  let bodyZ = 0;
  let bodyRotX = 0;
  let bodyRotZ = 0;
  let headRotX = 0;
  let headRotY = 0;
  let headRotZ = 0;
  let propRotX = 0;
  let propRotZ = 0;
  let tailRotY = 0;
  let cloakRotX = 0;

  if (anim === 'idle') {
    bodyY = Math.sin(t * 2.1) * 0.022;
    headRotZ = Math.sin(t * 1.35) * 0.035;
    headRotY = Math.sin(t * 0.85) * 0.05;
    propRotZ = Math.sin(t * 2.1 + 0.6) * 0.025;
    tailRotY = Math.sin(t * 2.6) * 0.16;
    cloakRotX = Math.sin(t * 1.9) * 0.02;
  } else if (anim === 'walk') {
    const stride = t * 6.2;
    bodyY = Math.abs(Math.sin(stride)) * 0.065;
    bodyRotZ = Math.sin(stride) * 0.06;
    bodyRotX = 0.06;
    headRotX = -0.04 + Math.sin(stride * 2) * 0.03;
    propRotX = Math.sin(stride) * 0.24;
    tailRotY = Math.sin(stride) * 0.28;
    cloakRotX = 0.07 + Math.abs(Math.sin(stride)) * 0.05;
  } else if (anim === 'cast') {
    const cycle = (t * 2.4) % (Math.PI * 2);
    const lift = Math.max(0, Math.sin(cycle));
    bodyY = lift * 0.075;
    bodyZ = lift * 0.09;
    bodyRotX = -0.08 * lift;
    headRotX = -0.14 * lift;
    propRotX = -0.52 * lift;
    propRotZ = Math.sin(t * 14) * 0.05 * lift;
    tailRotY = Math.sin(t * 7) * 0.25;
    cloakRotX = 0.12 * lift;
  } else if (anim === 'hurt') {
    const decay = 0.5 + 0.5 * Math.sin(t * 4.5);
    bodyZ = -0.08 * decay;
    bodyRotX = 0.14 * decay;
    bodyRotZ = Math.sin(t * 24) * 0.06 * decay;
    headRotX = 0.18 * decay;
    propRotZ = 0.2 * decay;
  } else if (anim === 'pacify') {
    const bow = 0.5 + 0.5 * Math.sin(t * 1.8);
    bodyY = -0.02 * bow;
    bodyRotX = 0.18 * bow;
    headRotX = 0.22 * bow;
    propRotX = 0.14 * bow;
    tailRotY = Math.sin(t * 1.5) * 0.08;
  }

  if (stage === 'outline') {
    bodyRotZ += Math.sin(t * 31) * 0.014;
    headRotY += Math.cos(t * 27) * 0.014;
  }

  sockets.bodyPivot.position.set(0, bodyY, bodyZ);
  sockets.bodyPivot.rotation.set(bodyRotX, 0, bodyRotZ);
  sockets.headPivot.rotation.set(headRotX, headRotY, headRotZ);

  if (sockets.propPivot) {
    sockets.propPivot.rotation.x = propRotX;
    sockets.propPivot.rotation.z = propRotZ;
  }
  if (sockets.tailPivot) {
    sockets.tailPivot.rotation.y = tailRotY;
  }
  if (sockets.cloakPivot) {
    sockets.cloakPivot.rotation.x = cloakRotX;
  }
  if (sockets.orbitPivot) {
    sockets.orbitPivot.rotation.y = t * 0.75;
  }
}
