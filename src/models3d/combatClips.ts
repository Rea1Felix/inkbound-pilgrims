import * as THREE from 'three';
import type { BuiltInkModel, ModelAnimState } from './types';

export interface RigPoseSample {
  bodyPos: [number, number, number];
  bodyRot: [number, number, number];
  headRot: [number, number, number];
  propRot: [number, number, number];
  tailRot: [number, number, number];
  cloakRot: [number, number, number];
}

export const ALL_MODEL_ANIM_STATES: readonly ModelAnimState[] = [
  'idle',
  'walk',
  'cast',
  'attack_melee',
  'attack_skill',
  'combo_flurry',
  'hurt',
  'dodge',
  'pacify',
];

export const COMBAT_CLIP_DURATIONS: Record<ModelAnimState, number> = {
  idle: 2.4,
  walk: 0.9,
  cast: 1.1,
  attack_melee: 0.85,
  attack_skill: 1.0,
  combo_flurry: 1.35,
  hurt: 0.6,
  dodge: 0.55,
  pacify: 1.4,
};

const CLIP_SAMPLE_FPS = 24;

type EasingKind =
  | 'linear'
  | 'smooth'
  | 'easeInQuad'
  | 'easeOutCubic'
  | 'easeOutQuint'
  | 'easeOutExpo'
  | 'easeOutBack'
  | 'easeInOutCubic'
  | 'hold';

interface RigKeyframe {
  at: number;
  ease: EasingKind;
  pose: RigPoseSample;
}

type NonEmptyKeyframeList = readonly [RigKeyframe, RigKeyframe, ...RigKeyframe[]];

const REST_POSE: RigPoseSample = {
  bodyPos: [0, 0, 0],
  bodyRot: [0, 0, 0],
  headRot: [0, 0, 0],
  propRot: [0, 0, 0],
  tailRot: [0, 0, 0],
  cloakRot: [0, 0, 0],
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function applyEasing(kind: EasingKind, t: number): number {
  const u = clamp01(t);
  switch (kind) {
    case 'linear':
      return u;
    case 'smooth':
      return u * u * (3 - 2 * u);
    case 'easeInQuad':
      return u * u;
    case 'easeOutCubic': {
      const inv = 1 - u;
      return 1 - inv * inv * inv;
    }
    case 'easeOutQuint': {
      const inv = 1 - u;
      return 1 - inv * inv * inv * inv * inv;
    }
    case 'easeOutExpo':
      return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u);
    case 'easeOutBack': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const s = u - 1;
      return 1 + c3 * s * s * s + c1 * s * s;
    }
    case 'easeInOutCubic':
      return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    case 'hold':
      return u < 0.85 ? u * 0.15 : 0.1275 + ((u - 0.85) / 0.15) * 0.8725;
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

function lerpVec3(
  a: [number, number, number],
  b: [number, number, number],
  w: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * w,
    a[1] + (b[1] - a[1]) * w,
    a[2] + (b[2] - a[2]) * w,
  ];
}

function lerpPose(a: RigPoseSample, b: RigPoseSample, w: number): RigPoseSample {
  return {
    bodyPos: lerpVec3(a.bodyPos, b.bodyPos, w),
    bodyRot: lerpVec3(a.bodyRot, b.bodyRot, w),
    headRot: lerpVec3(a.headRot, b.headRot, w),
    propRot: lerpVec3(a.propRot, b.propRot, w),
    tailRot: lerpVec3(a.tailRot, b.tailRot, w),
    cloakRot: lerpVec3(a.cloakRot, b.cloakRot, w),
  };
}

function sampleKeyframes(keyframes: NonEmptyKeyframeList, phase01: number): RigPoseSample {
  const p = clamp01(phase01);
  let prev: RigKeyframe = keyframes[0];
  let next: RigKeyframe = keyframes[keyframes.length - 1] ?? prev;

  for (let i = 1; i < keyframes.length; i += 1) {
    const candidate = keyframes[i];
    if (candidate && p <= candidate.at) {
      next = candidate;
      prev = keyframes[i - 1] ?? prev;
      break;
    }
  }

  const span = next.at - prev.at;
  const localT = span > 1e-6 ? clamp01((p - prev.at) / span) : 0;
  const weight = applyEasing(next.ease, localT);
  return lerpPose(prev.pose, next.pose, weight);
}

const CAST_KEYFRAMES: NonEmptyKeyframeList = [
  { at: 0.0, ease: 'linear', pose: REST_POSE },
  {
    at: 0.24,
    ease: 'easeInOutCubic',
    pose: {
      bodyPos: [0, -0.035, -0.04],
      bodyRot: [0.09, -0.22, -0.04],
      headRot: [0.1, 0.16, 0.03],
      propRot: [0.36, -0.24, -0.28],
      tailRot: [0.08, 0.26, 0.05],
      cloakRot: [-0.06, 0, -0.04],
    },
  },
  {
    at: 0.54,
    ease: 'easeOutBack',
    pose: {
      bodyPos: [0, 0.135, 0.09],
      bodyRot: [-0.12, 0.18, 0.05],
      headRot: [-0.18, -0.1, 0.03],
      propRot: [-0.74, 0.2, 0.28],
      tailRot: [-0.14, -0.32, 0.08],
      cloakRot: [0.24, 0, 0.06],
    },
  },
  {
    at: 0.72,
    ease: 'hold',
    pose: {
      bodyPos: [0, 0.11, 0.08],
      bodyRot: [-0.09, 0.15, 0.04],
      headRot: [-0.14, -0.08, 0.02],
      propRot: [-0.68, 0.16, 0.24],
      tailRot: [-0.1, -0.24, 0.06],
      cloakRot: [0.2, 0, 0.05],
    },
  },
  { at: 1.0, ease: 'easeInOutCubic', pose: REST_POSE },
];

const ATTACK_MELEE_KEYFRAMES: NonEmptyKeyframeList = [
  { at: 0.0, ease: 'linear', pose: REST_POSE },
  {
    at: 0.24,
    ease: 'easeInOutCubic',
    pose: {
      bodyPos: [-0.04, -0.07, -0.1],
      bodyRot: [-0.14, -0.55, -0.08],
      headRot: [0.1, 0.42, 0.05],
      propRot: [0.78, -0.18, -0.32],
      tailRot: [0.12, 0.42, 0.08],
      cloakRot: [-0.12, 0, -0.06],
    },
  },
  {
    at: 0.48,
    ease: 'easeOutBack',
    pose: {
      bodyPos: [0.03, 0.2, 0.34],
      bodyRot: [0.26, 0.68, 0.12],
      headRot: [-0.12, -0.34, -0.06],
      propRot: [-1.48, 0.22, 0.38],
      tailRot: [-0.18, -0.52, -0.1],
      cloakRot: [0.44, 0, 0.08],
    },
  },
  {
    at: 0.6,
    ease: 'hold',
    pose: {
      bodyPos: [0.02, 0.05, 0.31],
      bodyRot: [0.28, 0.64, 0.1],
      headRot: [-0.1, -0.3, -0.05],
      propRot: [-1.5, 0.2, 0.36],
      tailRot: [-0.1, -0.38, -0.06],
      cloakRot: [0.34, 0, 0.06],
    },
  },
  { at: 1.0, ease: 'easeInOutCubic', pose: REST_POSE },
];

const ATTACK_SKILL_KEYFRAMES: NonEmptyKeyframeList = [
  { at: 0.0, ease: 'linear', pose: REST_POSE },
  {
    at: 0.18,
    ease: 'easeInOutCubic',
    pose: {
      bodyPos: [0, -0.04, -0.05],
      bodyRot: [0.08, -0.32, -0.06],
      headRot: [0.12, 0.22, 0.04],
      propRot: [0.52, -0.28, -0.42],
      tailRot: [0.08, 0.34, 0.06],
      cloakRot: [0.08, 0, -0.05],
    },
  },
  {
    at: 0.42,
    ease: 'easeOutCubic',
    pose: {
      bodyPos: [0, 0.24, -0.02],
      bodyRot: [-0.14, -0.18, 0.06],
      headRot: [-0.18, 0.12, -0.04],
      propRot: [0.64, 0.24, -0.26],
      tailRot: [-0.14, -0.28, 0.08],
      cloakRot: [0.28, 0, 0.06],
    },
  },
  {
    at: 0.5,
    ease: 'easeOutBack',
    pose: {
      bodyPos: [0, 0.26, 0.12],
      bodyRot: [-0.1, 0.35, 0.08],
      headRot: [-0.12, -0.2, -0.04],
      propRot: [-0.95, 0.18, 0.48],
      tailRot: [-0.2, -0.44, -0.1],
      cloakRot: [0.36, 0, 0.1],
    },
  },
  {
    at: 0.66,
    ease: 'hold',
    pose: {
      bodyPos: [0, 0.22, 0.1],
      bodyRot: [-0.06, 0.3, 0.06],
      headRot: [-0.08, -0.16, -0.03],
      propRot: [-0.88, 0.15, 0.44],
      tailRot: [-0.14, -0.3, -0.06],
      cloakRot: [0.32, 0, 0.08],
    },
  },
  { at: 1.0, ease: 'easeInOutCubic', pose: REST_POSE },
];

const COMBO_FLURRY_KEYFRAMES: NonEmptyKeyframeList = [
  { at: 0.0, ease: 'linear', pose: REST_POSE },
  {
    at: 0.1,
    ease: 'easeInOutCubic',
    pose: {
      bodyPos: [-0.08, -0.05, 0.04],
      bodyRot: [0.1, -0.6, -0.1],
      headRot: [-0.05, 0.44, 0.06],
      propRot: [-0.35, -0.62, -0.78],
      tailRot: [0.08, 0.48, 0.1],
      cloakRot: [0.14, -0.16, -0.08],
    },
  },
  {
    at: 0.25,
    ease: 'easeOutBack',
    pose: {
      bodyPos: [0.1, 0.03, 0.18],
      bodyRot: [0.14, 0.65, 0.12],
      headRot: [-0.06, -0.42, -0.06],
      propRot: [-0.92, 0.68, 0.82],
      tailRot: [-0.08, -0.54, -0.12],
      cloakRot: [0.28, 0.18, 0.1],
    },
  },
  {
    at: 0.33,
    ease: 'easeOutCubic',
    pose: {
      bodyPos: [0.06, -0.06, 0.16],
      bodyRot: [0.16, 0.48, 0.08],
      headRot: [0.06, -0.28, -0.04],
      propRot: [-1.05, 0.42, 0.58],
      tailRot: [0.04, -0.36, -0.08],
      cloakRot: [0.22, 0.12, 0.06],
    },
  },
  {
    at: 0.43,
    ease: 'easeInQuad',
    pose: {
      bodyPos: [-0.05, -0.08, 0.14],
      bodyRot: [0.18, 0.38, -0.14],
      headRot: [0.1, -0.24, 0.08],
      propRot: [-1.18, 0.32, 0.66],
      tailRot: [0.14, -0.32, 0.08],
      cloakRot: [0.12, 0.08, -0.06],
    },
  },
  {
    at: 0.58,
    ease: 'easeOutBack',
    pose: {
      bodyPos: [-0.04, 0.19, 0.26],
      bodyRot: [-0.18, -0.58, -0.16],
      headRot: [-0.14, 0.36, 0.08],
      propRot: [0.68, -0.48, -0.74],
      tailRot: [-0.18, 0.52, 0.12],
      cloakRot: [0.36, -0.16, -0.1],
    },
  },
  {
    at: 0.66,
    ease: 'easeOutCubic',
    pose: {
      bodyPos: [0, 0.14, 0.22],
      bodyRot: [-0.12, -0.3, -0.06],
      headRot: [-0.1, 0.18, 0.04],
      propRot: [0.74, -0.2, -0.36],
      tailRot: [-0.12, 0.34, 0.06],
      cloakRot: [0.28, -0.08, -0.04],
    },
  },
  {
    at: 0.76,
    ease: 'easeOutCubic',
    pose: {
      bodyPos: [0, 0.32, 0.24],
      bodyRot: [-0.22, 0, 0],
      headRot: [-0.18, 0, 0],
      propRot: [0.9, 0, -0.08],
      tailRot: [-0.24, 0.16, 0],
      cloakRot: [0.46, 0, 0],
    },
  },
  {
    at: 0.87,
    ease: 'easeOutExpo',
    pose: {
      bodyPos: [0, -0.06, 0.38],
      bodyRot: [0.34, 0.08, 0.04],
      headRot: [-0.16, -0.06, 0],
      propRot: [-1.55, 0.06, 0.12],
      tailRot: [0.22, -0.24, 0],
      cloakRot: [0.48, 0, 0.04],
    },
  },
  {
    at: 0.93,
    ease: 'hold',
    pose: {
      bodyPos: [0, -0.05, 0.34],
      bodyRot: [0.3, 0.06, 0.03],
      headRot: [-0.12, -0.04, 0],
      propRot: [-1.52, 0.05, 0.1],
      tailRot: [0.16, -0.18, 0],
      cloakRot: [0.34, 0, 0.03],
    },
  },
  { at: 1.0, ease: 'easeInOutCubic', pose: REST_POSE },
];

const HURT_KEYFRAMES: NonEmptyKeyframeList = [
  { at: 0.0, ease: 'linear', pose: REST_POSE },
  {
    at: 0.15,
    ease: 'easeOutExpo',
    pose: {
      bodyPos: [0, 0.04, -0.26],
      bodyRot: [-0.28, -0.16, 0.12],
      headRot: [-0.32, 0.14, -0.1],
      propRot: [0.46, -0.18, 0.34],
      tailRot: [0.24, 0.32, 0.12],
      cloakRot: [-0.26, 0, 0.1],
    },
  },
  {
    at: 0.34,
    ease: 'easeOutCubic',
    pose: {
      bodyPos: [0, -0.04, -0.22],
      bodyRot: [-0.14, -0.1, 0.06],
      headRot: [-0.16, 0.08, -0.05],
      propRot: [0.26, -0.1, 0.22],
      tailRot: [0.12, 0.18, 0.06],
      cloakRot: [-0.12, 0, 0.05],
    },
  },
  {
    at: 0.64,
    ease: 'easeInOutCubic',
    pose: {
      bodyPos: [0, -0.02, -0.08],
      bodyRot: [0.08, -0.03, 0.02],
      headRot: [0.06, 0.02, 0],
      propRot: [-0.1, 0, 0.06],
      tailRot: [-0.04, 0.06, 0],
      cloakRot: [0.08, 0, 0],
    },
  },
  { at: 1.0, ease: 'easeOutCubic', pose: REST_POSE },
];

const DODGE_KEYFRAMES: NonEmptyKeyframeList = [
  { at: 0.0, ease: 'linear', pose: REST_POSE },
  {
    at: 0.1,
    ease: 'easeInQuad',
    pose: {
      bodyPos: [-0.04, -0.05, 0],
      bodyRot: [0.08, -0.08, 0.08],
      headRot: [-0.04, 0.06, -0.04],
      propRot: [0.16, 0, -0.14],
      tailRot: [0.06, 0.18, 0.06],
      cloakRot: [0.06, 0, 0.05],
    },
  },
  {
    at: 0.34,
    ease: 'easeOutBack',
    pose: {
      bodyPos: [0.44, 0.16, -0.08],
      bodyRot: [0.12, -0.24, -0.28],
      headRot: [-0.08, 0.22, 0.18],
      propRot: [-0.38, -0.18, -0.44],
      tailRot: [-0.12, -0.46, 0.22],
      cloakRot: [0.32, -0.14, 0.24],
    },
  },
  {
    at: 0.56,
    ease: 'easeOutCubic',
    pose: {
      bodyPos: [0.38, -0.04, -0.06],
      bodyRot: [0.14, -0.18, -0.16],
      headRot: [-0.08, 0.16, 0.1],
      propRot: [-0.28, -0.12, -0.32],
      tailRot: [0.08, -0.32, 0.14],
      cloakRot: [0.22, -0.1, 0.16],
    },
  },
  {
    at: 0.82,
    ease: 'easeOutQuint',
    pose: {
      bodyPos: [0.02, 0.04, -0.01],
      bodyRot: [0.04, 0.04, 0.05],
      headRot: [-0.02, -0.03, -0.03],
      propRot: [-0.06, 0.04, 0.06],
      tailRot: [-0.04, 0.14, -0.06],
      cloakRot: [0.1, 0.04, -0.06],
    },
  },
  { at: 1.0, ease: 'easeInOutCubic', pose: REST_POSE },
];

const PACIFY_KEYFRAMES: NonEmptyKeyframeList = [
  { at: 0.0, ease: 'linear', pose: REST_POSE },
  {
    at: 0.22,
    ease: 'easeInOutCubic',
    pose: {
      bodyPos: [0, 0.03, -0.02],
      bodyRot: [-0.06, 0, 0],
      headRot: [-0.08, 0, 0],
      propRot: [-0.22, 0.05, -0.06],
      tailRot: [-0.04, 0.12, 0],
      cloakRot: [0.04, 0, 0],
    },
  },
  {
    at: 0.54,
    ease: 'easeInOutCubic',
    pose: {
      bodyPos: [0, -0.035, 0.05],
      bodyRot: [0.26, 0, 0],
      headRot: [0.28, 0, 0],
      propRot: [0.2, 0.06, -0.08],
      tailRot: [0.08, -0.1, 0],
      cloakRot: [0.14, 0, 0],
    },
  },
  {
    at: 0.72,
    ease: 'hold',
    pose: {
      bodyPos: [0, -0.032, 0.045],
      bodyRot: [0.24, 0, 0],
      headRot: [0.26, 0, 0],
      propRot: [0.18, 0.05, -0.07],
      tailRot: [0.06, 0.08, 0],
      cloakRot: [0.12, 0, 0],
    },
  },
  { at: 1.0, ease: 'easeInOutCubic', pose: REST_POSE },
];

export function evaluateCombatRigPose(
  anim: ModelAnimState,
  phase01: number,
  timeSec: number
): RigPoseSample {
  const p = clamp01(phase01);
  const theta = p * Math.PI * 2;
  const edgeWindow = Math.sin(Math.PI * p);
  const microWind = edgeWindow * Math.sin(timeSec * 3.1) * 0.01;

  switch (anim) {
    case 'idle':
      return {
        bodyPos: [
          Math.sin(theta) * 0.012,
          Math.sin(theta * 2) * 0.024,
          Math.sin(theta) * 0.008,
        ],
        bodyRot: [
          Math.sin(theta * 2 - 0.4) * 0.024,
          Math.sin(theta) * 0.048,
          Math.sin(theta + 0.5) * 0.018,
        ],
        headRot: [
          Math.sin(theta * 2 + 0.3) * 0.028,
          Math.sin(theta + 0.7) * 0.064,
          Math.sin(theta * 2) * 0.034,
        ],
        propRot: [
          Math.sin(theta * 2 + 0.5) * 0.036,
          Math.sin(theta) * 0.024,
          Math.sin(theta * 2 + 0.9) * 0.03,
        ],
        tailRot: [
          Math.sin(theta * 2) * 0.06,
          Math.sin(theta * 2 + 0.4) * 0.18,
          Math.sin(theta) * 0.05 + microWind,
        ],
        cloakRot: [
          0.02 + Math.sin(theta * 2 - 0.6) * 0.024,
          0,
          Math.sin(theta) * 0.018 + microWind,
        ],
      };

    case 'walk': {
      const bounce = Math.abs(Math.sin(theta));
      return {
        bodyPos: [
          Math.sin(theta) * 0.034,
          bounce * 0.072,
          Math.sin(theta * 2) * 0.018,
        ],
        bodyRot: [
          0.075 + bounce * 0.035,
          -Math.sin(theta) * 0.14,
          Math.sin(theta) * 0.068,
        ],
        headRot: [
          -0.045 + Math.sin(theta * 2) * 0.032,
          Math.sin(theta) * 0.085,
          -Math.sin(theta) * 0.035,
        ],
        propRot: [
          Math.sin(theta) * 0.28,
          Math.cos(theta) * 0.06,
          Math.sin(theta * 2) * 0.045,
        ],
        tailRot: [
          -0.06 + bounce * 0.08,
          -Math.sin(theta) * 0.3,
          Math.cos(theta) * 0.07 + microWind,
        ],
        cloakRot: [
          0.085 + bounce * 0.075,
          0,
          -Math.sin(theta) * 0.05 + microWind,
        ],
      };
    }

    case 'cast': {
      const pose = sampleKeyframes(CAST_KEYFRAMES, p);
      const shimmer = edgeWindow * Math.sin(theta * 7) * 0.045;
      pose.propRot[2] += shimmer;
      pose.tailRot[1] += edgeWindow * Math.sin(theta * 3) * 0.12;
      pose.cloakRot[2] += microWind;
      return pose;
    }

    case 'attack_melee': {
      const pose = sampleKeyframes(ATTACK_MELEE_KEYFRAMES, p);
      pose.tailRot[2] += microWind;
      pose.cloakRot[2] += microWind;
      return pose;
    }

    case 'attack_skill': {
      const pose = sampleKeyframes(ATTACK_SKILL_KEYFRAMES, p);
      pose.tailRot[2] += microWind;
      pose.cloakRot[2] += microWind;
      return pose;
    }

    case 'combo_flurry': {
      const pose = sampleKeyframes(COMBO_FLURRY_KEYFRAMES, p);
      pose.tailRot[2] += microWind;
      pose.cloakRot[2] += microWind;
      return pose;
    }

    case 'hurt': {
      const pose = sampleKeyframes(HURT_KEYFRAMES, p);
      const vibEnv = edgeWindow * Math.exp(-5.2 * p);
      const shake = Math.sin(theta * 7) * vibEnv;
      pose.bodyPos[0] += shake * 0.048;
      pose.bodyRot[2] += shake * 0.095;
      pose.headRot[1] -= shake * 0.085;
      pose.propRot[2] += shake * 0.11;
      pose.tailRot[2] += microWind;
      return pose;
    }

    case 'dodge': {
      const pose = sampleKeyframes(DODGE_KEYFRAMES, p);
      pose.tailRot[2] += microWind;
      pose.cloakRot[2] += microWind;
      return pose;
    }

    case 'pacify': {
      const pose = sampleKeyframes(PACIFY_KEYFRAMES, p);
      pose.headRot[2] += Math.sin(theta) * 0.022;
      pose.tailRot[1] += Math.sin(theta * 2) * 0.07;
      pose.cloakRot[2] += microWind;
      return pose;
    }

    default: {
      const exhaustive: never = anim;
      return exhaustive;
    }
  }
}

type RigChannelKey = 'bodyPivot' | 'headPivot' | 'propPivot' | 'cloakPivot' | 'tailPivot';

interface BoundSocketChannel {
  key: RigChannelKey;
  pivot: THREE.Group;
  includePosition: boolean;
}

function isCleanTrackNodeName(name: string): boolean {
  if (!name) return false;
  for (let i = 0; i < name.length; i += 1) {
    const code = name.charCodeAt(i);
    const isDigit = code >= 48 && code <= 57;
    const isUpper = code >= 65 && code <= 90;
    const isLower = code >= 97 && code <= 122;
    const isSafePunct = code === 95 || code === 45;
    if (!isDigit && !isUpper && !isLower && !isSafePunct) {
      return false;
    }
  }
  return true;
}

function sanitizeIdentifier(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw.charAt(i);
    out += isCleanTrackNodeName(ch) ? ch : '_';
  }
  return out || 'model';
}

function bindAndNameRigSockets(model: BuiltInkModel): BoundSocketChannel[] {
  const { sockets } = model;
  const candidates: Array<{ key: RigChannelKey; pivot: THREE.Group | undefined; includePosition: boolean }> = [
    { key: 'bodyPivot', pivot: sockets.bodyPivot, includePosition: true },
    { key: 'headPivot', pivot: sockets.headPivot, includePosition: false },
    { key: 'propPivot', pivot: sockets.propPivot, includePosition: false },
    { key: 'cloakPivot', pivot: sockets.cloakPivot, includePosition: false },
    { key: 'tailPivot', pivot: sockets.tailPivot, includePosition: false },
  ];

  const rootNodes = new Set<THREE.Object3D>();
  model.root.traverse((obj) => {
    rootNodes.add(obj);
  });

  const distinctSocketGroups = new Set<THREE.Group>();
  const bound: BoundSocketChannel[] = [];
  for (const item of candidates) {
    if (!item.pivot) continue;
    if (!rootNodes.has(item.pivot)) continue;
    if (distinctSocketGroups.has(item.pivot)) continue;
    distinctSocketGroups.add(item.pivot);
    bound.push({
      key: item.key,
      pivot: item.pivot,
      includePosition: item.includePosition,
    });
  }

  const usedNames = new Set<string>();
  model.root.traverse((obj) => {
    if (!distinctSocketGroups.has(obj as THREE.Group) && obj.name) {
      usedNames.add(obj.name);
    }
  });

  const prefix = sanitizeIdentifier(model.id);
  for (const channel of bound) {
    const existing = channel.pivot.name;
    if (isCleanTrackNodeName(existing) && !usedNames.has(existing)) {
      usedNames.add(existing);
      continue;
    }
    const baseName = `${prefix}_${channel.key}`;
    let candidateName = baseName;
    let suffix = 2;
    while (usedNames.has(candidateName)) {
      candidateName = `${baseName}_${suffix}`;
      suffix += 1;
    }
    channel.pivot.name = candidateName;
    usedNames.add(candidateName);
  }

  return bound;
}

function readPoseRotation(pose: RigPoseSample, key: RigChannelKey): [number, number, number] {
  switch (key) {
    case 'bodyPivot':
      return pose.bodyRot;
    case 'headPivot':
      return pose.headRot;
    case 'propPivot':
      return pose.propRot;
    case 'cloakPivot':
      return pose.cloakRot;
    case 'tailPivot':
      return pose.tailRot;
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

export function resetModelRigToRestPose(model: BuiltInkModel): void {
  const { sockets } = model;
  sockets.bodyPivot.position.set(0, 0, 0);
  sockets.bodyPivot.rotation.set(0, 0, 0);
  sockets.headPivot.rotation.set(0, 0, 0);
  if (sockets.propPivot) sockets.propPivot.rotation.set(0, 0, 0);
  if (sockets.tailPivot) sockets.tailPivot.rotation.set(0, 0, 0);
  if (sockets.cloakPivot) sockets.cloakPivot.rotation.set(0, 0, 0);
  model.root.updateMatrixWorld(true);
}

export function buildModelAnimationClips(model: BuiltInkModel): THREE.AnimationClip[] {
  const boundChannels = bindAndNameRigSockets(model);
  const clips: THREE.AnimationClip[] = [];
  const euler = new THREE.Euler(0, 0, 0, 'XYZ');
  const quat = new THREE.Quaternion();

  for (const anim of ALL_MODEL_ANIM_STATES) {
    const duration = COMBAT_CLIP_DURATIONS[anim];
    const stepCount = Math.max(2, Math.round(duration * CLIP_SAMPLE_FPS));
    const sampleCount = stepCount + 1;
    const times = new Float32Array(sampleCount);
    const sampledPoses: RigPoseSample[] = [];

    for (let i = 0; i < sampleCount; i += 1) {
      const phase01 = i / stepCount;
      const t = phase01 * duration;
      times[i] = t;
      sampledPoses.push(evaluateCombatRigPose(anim, phase01, t));
    }

    const tracks: THREE.KeyframeTrack[] = [];

    for (const channel of boundChannels) {
      if (channel.includePosition) {
        const posValues = new Float32Array(sampleCount * 3);
        for (let i = 0; i < sampleCount; i += 1) {
          const pose = sampledPoses[i] ?? REST_POSE;
          const offset = i * 3;
          posValues[offset] = pose.bodyPos[0];
          posValues[offset + 1] = pose.bodyPos[1];
          posValues[offset + 2] = pose.bodyPos[2];
        }
        tracks.push(new THREE.VectorKeyframeTrack(`${channel.pivot.name}.position`, times, posValues));
      }

      const quatValues = new Float32Array(sampleCount * 4);
      let prevX = 0;
      let prevY = 0;
      let prevZ = 0;
      let prevW = 1;

      for (let i = 0; i < sampleCount; i += 1) {
        const pose = sampledPoses[i] ?? REST_POSE;
        const rot = readPoseRotation(pose, channel.key);
        euler.set(rot[0], rot[1], rot[2], 'XYZ');
        quat.setFromEuler(euler);

        if (i > 0 && prevX * quat.x + prevY * quat.y + prevZ * quat.z + prevW * quat.w < 0) {
          quat.set(-quat.x, -quat.y, -quat.z, -quat.w);
        }

        prevX = quat.x;
        prevY = quat.y;
        prevZ = quat.z;
        prevW = quat.w;

        const offset = i * 4;
        quatValues[offset] = quat.x;
        quatValues[offset + 1] = quat.y;
        quatValues[offset + 2] = quat.z;
        quatValues[offset + 3] = quat.w;
      }

      tracks.push(new THREE.QuaternionKeyframeTrack(`${channel.pivot.name}.quaternion`, times, quatValues));
    }

    clips.push(new THREE.AnimationClip(anim, duration, tracks));
  }

  resetModelRigToRestPose(model);
  return clips;
}
