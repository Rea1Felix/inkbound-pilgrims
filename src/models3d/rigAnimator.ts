import * as THREE from 'three';
import type { ActiveColorEvent, FadingStage } from '../types/game';
import { COMBAT_CLIP_DURATIONS, evaluateCombatRigPose } from './combatClips';
import { SUMI_HEX, type SumiPalette } from './sumiMaterials';
import type { BuiltInkModel, ModelAnimState, ModelRenderMode, RigSockets } from './types';

const inkMassSetCache = new WeakMap<RigSockets, { len: number; set: Set<THREE.Mesh> }>();

function getInkMassMeshSet(sockets: RigSockets): Set<THREE.Mesh> {
  const cached = inkMassSetCache.get(sockets);
  if (cached && cached.len === sockets.inkMassMeshes.length) {
    return cached.set;
  }
  const set = new Set(sockets.inkMassMeshes);
  inkMassSetCache.set(sockets, { len: sockets.inkMassMeshes.length, set });
  return set;
}

export function applyFadingStageToModel(
  model: BuiltInkModel,
  palette: SumiPalette,
  stage: FadingStage,
  renderMode: ModelRenderMode,
  colorEvent: ActiveColorEvent = 'none'
): void {
  const { sockets } = model;
  const inkMassSet = getInkMassMeshSet(sockets);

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
      mesh.material = palette.paperFace;
      mesh.visible = false;
      return;
    }

    mesh.visible = true;
    if (isHollowOutline && inkMassSet.has(mesh)) {
      mesh.material = palette.paperFace;
    } else {
      mesh.material = baseMat;
    }
  });

  if (isGhostWhite && renderMode === 'sumi_npr') {
    for (const outline of sockets.outlineMeshes) {
      if (outline.parent) {
        const parentMesh = outline.parent as THREE.Mesh;
        if (parentMesh.isMesh) {
          parentMesh.material = palette.paperFace;
        }
        outline.parent.visible = true;
      }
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
  reducedMotion = false,
  explicitProgress01?: number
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

  const duration = COMBAT_CLIP_DURATIONS[anim];
  const cyclic = (((t / duration) % 1) + 1) % 1;
  const phase01 =
    explicitProgress01 !== undefined && Number.isFinite(explicitProgress01)
      ? Math.min(1, Math.max(0, explicitProgress01))
      : cyclic;

  const pose = evaluateCombatRigPose(anim, phase01, t);
  let bodyRotZ = pose.bodyRot[2];
  let headRotY = pose.headRot[1];

  if (stage === 'outline') {
    bodyRotZ += Math.sin(t * 31) * 0.014;
    headRotY += Math.cos(t * 27) * 0.014;
  }

  sockets.bodyPivot.position.set(pose.bodyPos[0], pose.bodyPos[1], pose.bodyPos[2]);
  sockets.bodyPivot.rotation.set(pose.bodyRot[0], pose.bodyRot[1], bodyRotZ);
  sockets.headPivot.rotation.set(pose.headRot[0], headRotY, pose.headRot[2]);

  if (sockets.propPivot) {
    sockets.propPivot.rotation.set(pose.propRot[0], pose.propRot[1], pose.propRot[2]);
  }
  if (sockets.tailPivot) {
    sockets.tailPivot.rotation.set(pose.tailRot[0], pose.tailRot[1], pose.tailRot[2]);
  }
  if (sockets.cloakPivot) {
    sockets.cloakPivot.rotation.set(pose.cloakRot[0], pose.cloakRot[1], pose.cloakRot[2]);
  }
  if (sockets.orbitPivot) {
    sockets.orbitPivot.rotation.y = t * 0.75;
  }
}
