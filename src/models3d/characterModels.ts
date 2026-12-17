import * as THREE from 'three';
import type { TravelerId } from '../types/game';
import {
  computeObjectMeshStats,
  createDeterministicRng,
  createDryBrushGroundNode,
  createEarGeometry,
  createEmptyRigSockets,
  createHoodGeometry,
  createSculptedHeadGeometry,
  createStitchedPatchNode,
  createTaperedTubeGeometry,
  createTatteredCloakGeometry,
  registerInkMesh as registerRawInkMesh,
} from './primitives';
import type { SumiPalette } from './sumiMaterials';
import type {
  BackGearKind,
  BuildModelOptions,
  BuiltInkModel,
  EyeRenderKind,
  RigSockets,
  SignaturePropKind,
  SpeciesEarKind,
  SpeciesHornKind,
  TailKind,
  TravelerModelSpec,
} from './types';

export const TRAVELER_MODEL_SPECS: Record<TravelerId, TravelerModelSpec> = {
  ling: {
    id: 'ling',
    kind: 'traveler',
    name: '鈴',
    subtitle: '狐狸／信使',
    heightScale: 1.0,
    bodyWidth: 1.0,
    hasHood: true,
    darkBody: false,
    lightCloak: false,
    headRadii: [0.35, 0.31, 0.32],
    snout: { length: 0.13, radius: 0.34, drop: -0.14 },
    beak: false,
    beard: false,
    shaggyBangs: false,
    earKind: 'fox_pointed',
    hornKind: 'none',
    eyeKind: 'solid_dots',
    propKind: 'bell_staff',
    backGear: 'none',
    tailKind: 'fox_bushy',
    starClasp: false,
    defaultPatchCount: 3,
    facingYaw: 0.12,
    seed: 101,
  },
  yu: {
    id: 'yu',
    kind: 'traveler',
    name: '羽',
    subtitle: '小鳥／斥候',
    heightScale: 0.95,
    bodyWidth: 0.96,
    hasHood: true,
    darkBody: false,
    lightCloak: false,
    headRadii: [0.34, 0.32, 0.32],
    snout: null,
    beak: true,
    beard: false,
    shaggyBangs: false,
    earKind: 'bird_none',
    hornKind: 'none',
    eyeKind: 'solid_dots',
    propKind: 'feather_staff',
    backGear: 'bedroll_pack',
    tailKind: 'none',
    starClasp: false,
    defaultPatchCount: 2,
    facingYaw: -0.1,
    seed: 202,
  },
  yuan: {
    id: 'yuan',
    kind: 'traveler',
    name: '圓',
    subtitle: '小龍／法師',
    heightScale: 0.98,
    bodyWidth: 1.02,
    hasHood: false,
    darkBody: false,
    lightCloak: false,
    headRadii: [0.34, 0.3, 0.34],
    snout: { length: 0.17, radius: 0.44, drop: -0.1 },
    beak: false,
    beard: false,
    shaggyBangs: false,
    earKind: 'dragon_frill',
    hornKind: 'dragon_curved',
    eyeKind: 'solid_dots',
    propKind: 'orb_staff',
    backGear: 'crossbody_satchel',
    tailKind: 'dragon_spiked',
    starClasp: false,
    defaultPatchCount: 1,
    facingYaw: -0.14,
    seed: 303,
  },
  haiweng: {
    id: 'haiweng',
    kind: 'traveler',
    name: '骸翁',
    subtitle: '公羊／祭司',
    heightScale: 1.02,
    bodyWidth: 1.08,
    hasHood: false,
    darkBody: false,
    lightCloak: false,
    headRadii: [0.33, 0.3, 0.31],
    snout: { length: 0.1, radius: 0.36, drop: -0.14 },
    beak: false,
    beard: true,
    shaggyBangs: false,
    earKind: 'ram_droop',
    hornKind: 'ram_spiral',
    eyeKind: 'solid_dots',
    propKind: 'skull_staff',
    backGear: 'none',
    tailKind: 'none',
    starClasp: false,
    defaultPatchCount: 0,
    facingYaw: -0.06,
    seed: 404,
  },
  tuo: {
    id: 'tuo',
    kind: 'traveler',
    name: '馱',
    subtitle: '氂牛／行商',
    heightScale: 1.03,
    bodyWidth: 1.2,
    hasHood: false,
    darkBody: false,
    lightCloak: true,
    headRadii: [0.36, 0.32, 0.34],
    snout: { length: 0.14, radius: 0.5, drop: -0.16 },
    beak: false,
    beard: false,
    shaggyBangs: true,
    earKind: 'yak_side',
    hornKind: 'yak_wide',
    eyeKind: 'solid_dots',
    propKind: 'merchant_stick',
    backGear: 'merchant_packs',
    tailKind: 'none',
    starClasp: false,
    defaultPatchCount: 2,
    facingYaw: -0.08,
    seed: 505,
  },
  ying: {
    id: 'ying',
    kind: 'traveler',
    name: '影',
    subtitle: '狼／遊俠',
    heightScale: 1.02,
    bodyWidth: 0.98,
    hasHood: true,
    darkBody: false,
    lightCloak: false,
    headRadii: [0.33, 0.3, 0.33],
    snout: { length: 0.22, radius: 0.36, drop: -0.09 },
    beak: false,
    beard: false,
    shaggyBangs: false,
    earKind: 'wolf_upright',
    hornKind: 'none',
    eyeKind: 'solid_dots',
    propKind: 'plain_staff',
    backGear: 'none',
    tailKind: 'wolf_brush',
    starClasp: false,
    defaultPatchCount: 2,
    facingYaw: 0.2,
    seed: 606,
  },
  shou: {
    id: 'shou',
    kind: 'traveler',
    name: '守',
    subtitle: '熊貓／武僧',
    heightScale: 1.0,
    bodyWidth: 1.12,
    hasHood: false,
    darkBody: false,
    lightCloak: true,
    headRadii: [0.38, 0.34, 0.35],
    snout: { length: 0.06, radius: 0.32, drop: -0.16 },
    beak: false,
    beard: false,
    shaggyBangs: false,
    earKind: 'panda_round',
    hornKind: 'none',
    eyeKind: 'panda_patches',
    propKind: 'bamboo_staff',
    backGear: 'prayer_beads',
    tailKind: 'none',
    starClasp: false,
    defaultPatchCount: 2,
    facingYaw: 0.06,
    seed: 707,
  },
  deng: {
    id: 'deng',
    kind: 'traveler',
    name: '燈',
    subtitle: '兔子／持燈人',
    heightScale: 0.96,
    bodyWidth: 0.96,
    hasHood: false,
    darkBody: false,
    lightCloak: true,
    headRadii: [0.33, 0.31, 0.32],
    snout: { length: 0.07, radius: 0.3, drop: -0.14 },
    beak: false,
    beard: false,
    shaggyBangs: false,
    earKind: 'rabbit_tall',
    hornKind: 'none',
    eyeKind: 'solid_dots',
    propKind: 'lantern_staff',
    backGear: 'bedroll_pack',
    tailKind: 'rabbit_puff',
    starClasp: false,
    defaultPatchCount: 2,
    facingYaw: 0.16,
    seed: 808,
  },
  zhou: {
    id: 'zhou',
    kind: 'traveler',
    name: '咒',
    subtitle: '貓／咒術師',
    heightScale: 0.99,
    bodyWidth: 1.0,
    hasHood: true,
    darkBody: false,
    lightCloak: false,
    headRadii: [0.36, 0.31, 0.31],
    snout: { length: 0.05, radius: 0.28, drop: -0.15 },
    beak: false,
    beard: false,
    shaggyBangs: false,
    earKind: 'cat_wide',
    hornKind: 'none',
    eyeKind: 'half_closed',
    propKind: 'crescent_staff',
    backGear: 'none',
    tailKind: 'cat_slender',
    starClasp: true,
    defaultPatchCount: 2,
    facingYaw: -0.08,
    seed: 909,
  },
  jiao: {
    id: 'jiao',
    kind: 'traveler',
    name: '角',
    subtitle: '角獸／褪色者',
    heightScale: 1.03,
    bodyWidth: 1.16,
    hasHood: false,
    darkBody: true,
    lightCloak: false,
    headRadii: [0.35, 0.33, 0.34],
    snout: null,
    beak: false,
    beard: false,
    shaggyBangs: false,
    earKind: 'faded_tuft',
    hornKind: 'faded_crescent',
    eyeKind: 'white_in_dark',
    propKind: 'wrapped_staff',
    backGear: 'crossbody_satchel',
    tailKind: 'none',
    starClasp: false,
    defaultPatchCount: 0,
    facingYaw: 0.05,
    seed: 1010,
  },
  zhong: {
    id: 'zhong',
    kind: 'traveler',
    name: '忠',
    subtitle: '狗／退役信使',
    heightScale: 0.99,
    bodyWidth: 1.0,
    hasHood: false,
    darkBody: false,
    lightCloak: false,
    headRadii: [0.33, 0.3, 0.33],
    snout: { length: 0.22, radius: 0.38, drop: -0.09 },
    beak: false,
    beard: false,
    shaggyBangs: false,
    earKind: 'dog_pointed',
    hornKind: 'none',
    eyeKind: 'solid_dots',
    propKind: 'none',
    backGear: 'mail_satchel',
    tailKind: 'dog_curved',
    starClasp: false,
    defaultPatchCount: 2,
    facingYaw: -0.24,
    seed: 1111,
  },
};

type FootwearKind =
  | 'wrapped_boots'
  | 'bird_talons'
  | 'dragon_claws'
  | 'cloven_hooves'
  | 'yak_shaggy_hooves'
  | 'ranger_boots'
  | 'panda_paws'
  | 'rabbit_paws'
  | 'faded_claws'
  | 'dog_paws';

type GarmentStyleKind =
  | 'tattered_cloak'
  | 'priest_vestment'
  | 'merchant_coat'
  | 'ranger_tunic'
  | 'monk_gi'
  | 'layered_light_cloak'
  | 'shaggy_fur_body'
  | 'windswept_veteran';

type CollarStyleKind =
  | 'dark_scarf'
  | 'scarf_with_tail'
  | 'light_thick_scarf'
  | 'priest_talisman'
  | 'open_collar'
  | 'none';

type NoseStyleKind =
  | 'none'
  | 'tiny_dot'
  | 'canine_tip'
  | 'nostril_pair'
  | 'ovine_y'
  | 'feline_t';

type CheekTuftKind = 'none' | 'paper_fluff' | 'ink_shaggy';

type GripPawKind = 'ink_paw' | 'paper_paw' | 'panda_paw' | 'shaggy_paw';

interface TravelerAnatomyProfile {
  footwear: FootwearKind;
  garmentStyle: GarmentStyleKind;
  collarStyle: CollarStyleKind;
  noseStyle: NoseStyleKind;
  cheekTufts: CheekTuftKind;
  whiskers: boolean;
  crownTufts: boolean;
  cloakFlareBackZ: number;
  cloakTearDepth: number;
  propAnchor: [number, number, number];
  gripPaw: GripPawKind;
  satchelRole: 'ink' | 'paper';
  hasSacredSprout: boolean;
}

const TRAVELER_ANATOMY_PROFILES: Record<TravelerId, TravelerAnatomyProfile> = {
  ling: {
    footwear: 'wrapped_boots',
    garmentStyle: 'tattered_cloak',
    collarStyle: 'dark_scarf',
    noseStyle: 'tiny_dot',
    cheekTufts: 'paper_fluff',
    whiskers: false,
    crownTufts: false,
    cloakFlareBackZ: -0.18,
    cloakTearDepth: 0.14,
    propAnchor: [-0.28, 0.54, 0.14],
    gripPaw: 'ink_paw',
    satchelRole: 'ink',
    hasSacredSprout: false,
  },
  yu: {
    footwear: 'bird_talons',
    garmentStyle: 'tattered_cloak',
    collarStyle: 'dark_scarf',
    noseStyle: 'none',
    cheekTufts: 'paper_fluff',
    whiskers: false,
    crownTufts: false,
    cloakFlareBackZ: -0.22,
    cloakTearDepth: 0.13,
    propAnchor: [-0.29, 0.5, 0.12],
    gripPaw: 'ink_paw',
    satchelRole: 'paper',
    hasSacredSprout: false,
  },
  yuan: {
    footwear: 'dragon_claws',
    garmentStyle: 'tattered_cloak',
    collarStyle: 'scarf_with_tail',
    noseStyle: 'nostril_pair',
    cheekTufts: 'none',
    whiskers: false,
    crownTufts: false,
    cloakFlareBackZ: -0.2,
    cloakTearDepth: 0.12,
    propAnchor: [-0.31, 0.52, 0.13],
    gripPaw: 'paper_paw',
    satchelRole: 'ink',
    hasSacredSprout: false,
  },
  haiweng: {
    footwear: 'cloven_hooves',
    garmentStyle: 'priest_vestment',
    collarStyle: 'priest_talisman',
    noseStyle: 'ovine_y',
    cheekTufts: 'paper_fluff',
    whiskers: false,
    crownTufts: true,
    cloakFlareBackZ: -0.14,
    cloakTearDepth: 0.15,
    propAnchor: [-0.34, 0.54, 0.12],
    gripPaw: 'paper_paw',
    satchelRole: 'paper',
    hasSacredSprout: false,
  },
  tuo: {
    footwear: 'yak_shaggy_hooves',
    garmentStyle: 'merchant_coat',
    collarStyle: 'open_collar',
    noseStyle: 'nostril_pair',
    cheekTufts: 'paper_fluff',
    whiskers: false,
    crownTufts: true,
    cloakFlareBackZ: -0.12,
    cloakTearDepth: 0.11,
    propAnchor: [0.44, 0.48, 0.08],
    gripPaw: 'ink_paw',
    satchelRole: 'paper',
    hasSacredSprout: false,
  },
  ying: {
    footwear: 'ranger_boots',
    garmentStyle: 'ranger_tunic',
    collarStyle: 'dark_scarf',
    noseStyle: 'canine_tip',
    cheekTufts: 'paper_fluff',
    whiskers: false,
    crownTufts: false,
    cloakFlareBackZ: -0.28,
    cloakTearDepth: 0.15,
    propAnchor: [0.28, 0.53, 0.16],
    gripPaw: 'paper_paw',
    satchelRole: 'ink',
    hasSacredSprout: false,
  },
  shou: {
    footwear: 'panda_paws',
    garmentStyle: 'monk_gi',
    collarStyle: 'open_collar',
    noseStyle: 'tiny_dot',
    cheekTufts: 'none',
    whiskers: false,
    crownTufts: false,
    cloakFlareBackZ: -0.1,
    cloakTearDepth: 0.08,
    propAnchor: [0.33, 0.53, 0.12],
    gripPaw: 'panda_paw',
    satchelRole: 'paper',
    hasSacredSprout: false,
  },
  deng: {
    footwear: 'rabbit_paws',
    garmentStyle: 'layered_light_cloak',
    collarStyle: 'light_thick_scarf',
    noseStyle: 'tiny_dot',
    cheekTufts: 'paper_fluff',
    whiskers: true,
    crownTufts: false,
    cloakFlareBackZ: -0.22,
    cloakTearDepth: 0.14,
    propAnchor: [-0.18, 0.54, -0.14],
    gripPaw: 'paper_paw',
    satchelRole: 'paper',
    hasSacredSprout: false,
  },
  zhou: {
    footwear: 'wrapped_boots',
    garmentStyle: 'tattered_cloak',
    collarStyle: 'dark_scarf',
    noseStyle: 'feline_t',
    cheekTufts: 'paper_fluff',
    whiskers: true,
    crownTufts: false,
    cloakFlareBackZ: -0.22,
    cloakTearDepth: 0.16,
    propAnchor: [-0.28, 0.53, 0.13],
    gripPaw: 'paper_paw',
    satchelRole: 'ink',
    hasSacredSprout: false,
  },
  jiao: {
    footwear: 'faded_claws',
    garmentStyle: 'shaggy_fur_body',
    collarStyle: 'none',
    noseStyle: 'none',
    cheekTufts: 'ink_shaggy',
    whiskers: false,
    crownTufts: true,
    cloakFlareBackZ: -0.14,
    cloakTearDepth: 0.16,
    propAnchor: [0.36, 0.51, 0.1],
    gripPaw: 'shaggy_paw',
    satchelRole: 'paper',
    hasSacredSprout: true,
  },
  zhong: {
    footwear: 'dog_paws',
    garmentStyle: 'windswept_veteran',
    collarStyle: 'dark_scarf',
    noseStyle: 'canine_tip',
    cheekTufts: 'paper_fluff',
    whiskers: false,
    crownTufts: true,
    cloakFlareBackZ: -0.34,
    cloakTearDepth: 0.15,
    propAnchor: [0.24, 0.48, 0.08],
    gripPaw: 'paper_paw',
    satchelRole: 'paper',
    hasSacredSprout: false,
  },
};

interface BuildContext {
  spec: TravelerModelSpec;
  profile: TravelerAnatomyProfile;
  palette: SumiPalette;
  sockets: RigSockets;
  options?: BuildModelOptions;
  rng: () => number;
  s: number;
  bw: number;
  headCenterY: number;
  shoulderY: number;
}

function sampleHeadSurfaceZ(spec: TravelerModelSpec, x: number, relY: number): number {
  const [rx, ry, rz] = spec.headRadii;
  const nx = Math.max(-0.94, Math.min(0.94, x / rx));
  const ny = Math.max(-0.94, Math.min(0.94, relY / ry));
  const nz = Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny));
  let z = nz * rz;
  if (spec.snout && spec.snout.length > 0) {
    const dist = Math.hypot(nx, ny - spec.snout.drop);
    const cone = Math.max(0, 1 - dist / Math.max(0.15, spec.snout.radius * 1.55));
    const smooth = cone * cone * (3 - 2 * cone);
    z += spec.snout.length * smooth * Math.pow(nz, 1.15);
  }
  return z;
}

function registerInkMesh(
  mesh: THREE.Mesh,
  sockets: RigSockets,
  palette: SumiPalette,
  options: {
    role: 'ink' | 'paper' | 'eye' | 'facial';
    outlineThickness?: number;
    outlineJitter?: number;
    seed?: number;
    sacredEvent?: 'gold_return' | 'green_sprout';
  }
): THREE.Mesh {
  if (mesh.geometry.attributes.normal) {
    mesh.geometry.normalizeNormals();
  }
  return registerRawInkMesh(mesh, sockets, palette, options);
}

function buildSafeTatteredCloakGeometry(options: {
  topRadius: number;
  bottomRadius: number;
  height: number;
  radialSegments?: number;
  heightSegments?: number;
  tearDepth?: number;
  flareBackZ?: number;
  seed?: number;
}): THREE.BufferGeometry {
  const exactHalf = Math.max(16, Math.round(options.height * 0.5 * 512)) / 512;
  return createTatteredCloakGeometry({
    ...options,
    height: exactHalf * 2,
  });
}

function addCurveRibRings(
  parent: THREE.Object3D,
  curve: THREE.CatmullRomCurve3,
  radiusAt: (t: number) => number,
  ringCount: number,
  tStart: number,
  tEnd: number,
  tubeThickness: number,
  ctx: BuildContext
): void {
  const zAxis = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < ringCount; i += 1) {
    const frac = ringCount === 1 ? 0.5 : i / (ringCount - 1);
    const t = tStart + (tEnd - tStart) * frac;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const r = radiusAt(t) * 1.03;
    const torusGeom = new THREE.TorusGeometry(r, tubeThickness, 6, 12);
    const ring = new THREE.Mesh(torusGeom, ctx.palette.inkDark);
    ring.position.copy(pt);
    ring.quaternion.setFromUnitVectors(zAxis, tangent);
    registerInkMesh(ring, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + i * 13,
    });
    parent.add(ring);
  }
}

function createFivePointStarGroup(
  outerRadius: number,
  thickness: number,
  material: THREE.Material,
  role: 'ink' | 'paper',
  outlineThickness: number,
  ctx: BuildContext
): THREE.Group {
  const star = new THREE.Group();
  const pointGeom = new THREE.ConeGeometry(outerRadius * 0.36, outerRadius, 4);
  pointGeom.scale(1, 1, thickness / Math.max(0.01, outerRadius * 0.36));
  pointGeom.translate(0, outerRadius * 0.45, 0);

  for (let p = 0; p < 5; p += 1) {
    const angle = (p / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(pointGeom, material);
    spike.rotation.z = angle;
    registerInkMesh(spike, ctx.sockets, ctx.palette, {
      role,
      outlineThickness,
      seed: ctx.spec.seed + 71 + p,
    });
    star.add(spike);
  }

  const coreGeom = new THREE.CylinderGeometry(
    outerRadius * 0.34,
    outerRadius * 0.34,
    thickness * 1.15,
    10
  );
  coreGeom.rotateX(Math.PI * 0.5);
  const core = new THREE.Mesh(coreGeom, material);
  registerInkMesh(core, ctx.sockets, ctx.palette, {
    role,
    outlineThickness: 0,
    seed: ctx.spec.seed + 79,
  });
  star.add(core);

  return star;
}

const FOOTWEAR_BUILDERS: Record<FootwearKind, (parent: THREE.Object3D, ctx: BuildContext) => void> = {
  wrapped_boots: (parent, ctx) => {
    const footX = 0.12 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * footX, 0, 0.01);

      const shinGeom = new THREE.CylinderGeometry(0.048, 0.042, 0.19 * ctx.s, 10);
      const shin = new THREE.Mesh(shinGeom, ctx.palette.inkDark);
      shin.position.y = 0.12 * ctx.s;
      registerInkMesh(shin, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.016,
        seed: ctx.spec.seed + side + 10,
      });
      group.add(shin);

      const footGeom = new THREE.SphereGeometry(0.062, 12, 10);
      footGeom.scale(0.88, 0.58, 1.38);
      const foot = new THREE.Mesh(footGeom, ctx.palette.inkDark);
      foot.position.set(0, 0.036, 0.03);
      registerInkMesh(foot, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.016,
        seed: ctx.spec.seed + side + 12,
      });
      group.add(foot);

      for (let w = 0; w < 2; w += 1) {
        const wrapGeom = new THREE.TorusGeometry(0.047, 0.009, 5, 10);
        wrapGeom.rotateX(Math.PI * 0.5 + (w === 0 ? 0.15 : -0.15));
        const wrap = new THREE.Mesh(wrapGeom, ctx.palette.paperCloth);
        wrap.position.y = 0.075 + w * 0.032;
        registerInkMesh(wrap, ctx.sockets, ctx.palette, {
          role: 'paper',
          outlineThickness: 0,
          seed: ctx.spec.seed + w,
        });
        group.add(wrap);
      }

      parent.add(group);
    }
  },

  bird_talons: (parent, ctx) => {
    const footX = 0.11 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * footX, 0, 0);

      const legGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0.24 * ctx.s, -0.01),
          new THREE.Vector3(0, 0.12 * ctx.s, -0.015),
          new THREE.Vector3(0, 0.018, 0),
        ],
        (t) => 0.022 - t * 0.006,
        8,
        6
      );
      const leg = new THREE.Mesh(legGeom, ctx.palette.inkDark);
      registerInkMesh(leg, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.01,
        seed: ctx.spec.seed + side + 20,
      });
      legGroup.add(leg);

      const toeAngles = [-0.46, 0, 0.46];
      for (const ang of toeAngles) {
        const toeGeom = createTaperedTubeGeometry(
          [
            new THREE.Vector3(0, 0.018, 0),
            new THREE.Vector3(Math.sin(ang) * 0.045, 0.012, Math.cos(ang) * 0.048),
            new THREE.Vector3(Math.sin(ang) * 0.085, 0.005, Math.cos(ang) * 0.092),
          ],
          (t) => 0.014 * (1 - t * 0.65),
          6,
          5
        );
        const toe = new THREE.Mesh(toeGeom, ctx.palette.inkDark);
        registerInkMesh(toe, ctx.sockets, ctx.palette, {
          role: 'ink',
          outlineThickness: 0.006,
          seed: ctx.spec.seed + Math.round(ang * 10),
        });
        legGroup.add(toe);
      }

      const backToeGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0.018, 0),
          new THREE.Vector3(0, 0.006, -0.058),
        ],
        (t) => 0.012 * (1 - t * 0.65),
        5,
        5
      );
      const backToe = new THREE.Mesh(backToeGeom, ctx.palette.inkDark);
      registerInkMesh(backToe, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.006,
        seed: ctx.spec.seed + 29,
      });
      legGroup.add(backToe);

      parent.add(legGroup);
    }
  },

  dragon_claws: (parent, ctx) => {
    const footX = 0.13 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * footX, 0, 0.01);

      const ankleGeom = new THREE.CylinderGeometry(0.05, 0.056, 0.16 * ctx.s, 10);
      const ankle = new THREE.Mesh(ankleGeom, ctx.palette.inkDark);
      ankle.position.y = 0.1 * ctx.s;
      registerInkMesh(ankle, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.016,
        seed: ctx.spec.seed + side + 31,
      });
      group.add(ankle);

      const footBaseGeom = new THREE.SphereGeometry(0.058, 12, 10);
      footBaseGeom.scale(1.0, 0.55, 1.25);
      const footBase = new THREE.Mesh(footBaseGeom, ctx.palette.paperBone);
      footBase.position.set(0, 0.032, 0.025);
      registerInkMesh(footBase, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.016,
        seed: ctx.spec.seed + side + 32,
      });
      group.add(footBase);

      for (const tIdx of [-1, 0, 1] as const) {
        const clawGeom = createTaperedTubeGeometry(
          [
            new THREE.Vector3(tIdx * 0.024, 0.026, 0.055),
            new THREE.Vector3(tIdx * 0.034, 0.012, 0.105),
          ],
          (t) => 0.015 * (1 - t * 0.75),
          5,
          5
        );
        const claw = new THREE.Mesh(clawGeom, ctx.palette.inkDark);
        registerInkMesh(claw, ctx.sockets, ctx.palette, {
          role: 'ink',
          outlineThickness: 0.006,
          seed: ctx.spec.seed + tIdx + 35,
        });
        group.add(claw);
      }

      parent.add(group);
    }
  },

  cloven_hooves: (parent, ctx) => {
    const footX = 0.12 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * footX, 0, 0);

      const legGeom = new THREE.CylinderGeometry(0.042, 0.034, 0.18 * ctx.s, 10);
      const leg = new THREE.Mesh(legGeom, ctx.palette.inkDark);
      leg.position.y = 0.11 * ctx.s;
      registerInkMesh(leg, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.014,
        seed: ctx.spec.seed + side + 41,
      });
      group.add(leg);

      for (const toeSide of [-1, 1] as const) {
        const hoofGeom = new THREE.CylinderGeometry(0.018, 0.024, 0.052, 8);
        const hoof = new THREE.Mesh(hoofGeom, ctx.palette.inkDark);
        hoof.position.set(toeSide * 0.016, 0.026, 0.018);
        hoof.rotation.x = -0.14;
        registerInkMesh(hoof, ctx.sockets, ctx.palette, {
          role: 'ink',
          outlineThickness: 0.012,
          seed: ctx.spec.seed + toeSide + 44,
        });
        group.add(hoof);
      }

      parent.add(group);
    }
  },

  yak_shaggy_hooves: (parent, ctx) => {
    const footX = 0.15 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * footX, 0, 0.01);

      const fetlockGeom = new THREE.ConeGeometry(0.078, 0.19 * ctx.s, 10);
      const fetlock = new THREE.Mesh(fetlockGeom, ctx.palette.inkDark);
      fetlock.position.y = 0.12 * ctx.s;
      registerInkMesh(fetlock, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 51,
      });
      group.add(fetlock);

      for (const toeSide of [-1, 1] as const) {
        const hoofGeom = new THREE.CylinderGeometry(0.024, 0.032, 0.06, 8);
        const hoof = new THREE.Mesh(hoofGeom, ctx.palette.inkDark);
        hoof.position.set(toeSide * 0.022, 0.03, 0.024);
        registerInkMesh(hoof, ctx.sockets, ctx.palette, {
          role: 'ink',
          outlineThickness: 0.014,
          seed: ctx.spec.seed + toeSide + 54,
        });
        group.add(hoof);
      }

      parent.add(group);
    }
  },

  ranger_boots: (parent, ctx) => {
    const footX = 0.12 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * footX, 0, 0.02);

      const bootShaftGeom = new THREE.CylinderGeometry(0.056, 0.048, 0.2 * ctx.s, 12);
      const shaft = new THREE.Mesh(bootShaftGeom, ctx.palette.inkDark);
      shaft.position.y = 0.12 * ctx.s;
      registerInkMesh(shaft, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 61,
      });
      group.add(shaft);

      const cuffGeom = new THREE.TorusGeometry(0.058, 0.014, 6, 12);
      cuffGeom.rotateX(Math.PI * 0.5);
      const cuff = new THREE.Mesh(cuffGeom, ctx.palette.paperCloth);
      cuff.position.y = 0.19 * ctx.s;
      registerInkMesh(cuff, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.012,
        seed: ctx.spec.seed + side + 62,
      });
      group.add(cuff);

      const bootFootGeom = new THREE.SphereGeometry(0.068, 12, 10);
      bootFootGeom.scale(0.92, 0.6, 1.45);
      const bootFoot = new THREE.Mesh(bootFootGeom, ctx.palette.inkDark);
      bootFoot.position.set(0, 0.04, 0.036);
      registerInkMesh(bootFoot, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 63,
      });
      group.add(bootFoot);

      parent.add(group);
    }
  },

  panda_paws: (parent, ctx) => {
    const footX = 0.14 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * footX, 0, 0.02);

      const legGeom = new THREE.CylinderGeometry(0.064, 0.068, 0.15 * ctx.s, 12);
      const leg = new THREE.Mesh(legGeom, ctx.palette.inkDark);
      leg.position.y = 0.095 * ctx.s;
      registerInkMesh(leg, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 71,
      });
      group.add(leg);

      const pawGeom = new THREE.SphereGeometry(0.075, 14, 10);
      pawGeom.scale(1.05, 0.55, 1.28);
      const paw = new THREE.Mesh(pawGeom, ctx.palette.inkDark);
      paw.position.set(0, 0.038, 0.028);
      registerInkMesh(paw, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 72,
      });
      group.add(paw);

      parent.add(group);
    }
  },

  rabbit_paws: (parent, ctx) => {
    const footX = 0.11 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * footX, 0, 0.03);
      group.rotation.y = side * 0.12;

      const ankleGeom = new THREE.CylinderGeometry(0.042, 0.046, 0.14 * ctx.s, 10);
      const ankle = new THREE.Mesh(ankleGeom, ctx.palette.paperFace);
      ankle.position.y = 0.09 * ctx.s;
      registerInkMesh(ankle, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.016,
        seed: ctx.spec.seed + side + 81,
      });
      group.add(ankle);

      const pawGeom = new THREE.SphereGeometry(0.064, 14, 10);
      pawGeom.scale(0.82, 0.46, 1.75);
      const paw = new THREE.Mesh(pawGeom, ctx.palette.paperFace);
      paw.position.set(0, 0.029, 0.048);
      registerInkMesh(paw, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 82,
      });
      group.add(paw);

      parent.add(group);
    }
  },

  faded_claws: (parent, ctx) => {
    const footX = 0.14 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * footX, 0, 0.01);

      const legGeom = new THREE.ConeGeometry(0.068, 0.2 * ctx.s, 10);
      const leg = new THREE.Mesh(legGeom, ctx.palette.inkDark);
      leg.position.y = 0.11 * ctx.s;
      registerInkMesh(leg, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 91,
      });
      group.add(leg);

      for (const tIdx of [-1, 0, 1] as const) {
        const toeGeom = createTaperedTubeGeometry(
          [
            new THREE.Vector3(tIdx * 0.022, 0.025, 0.01),
            new THREE.Vector3(tIdx * 0.032, 0.008, 0.082),
          ],
          (t) => 0.018 * (1 - t * 0.72),
          5,
          5
        );
        const toe = new THREE.Mesh(toeGeom, ctx.palette.inkDark);
        registerInkMesh(toe, ctx.sockets, ctx.palette, {
          role: 'ink',
          outlineThickness: 0.008,
          seed: ctx.spec.seed + tIdx + 93,
        });
        group.add(toe);
      }

      parent.add(group);
    }
  },

  dog_paws: (parent, ctx) => {
    const footX = 0.11 * ctx.bw;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * footX, 0, side === 1 ? 0.04 : -0.03);

      const legGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0.26 * ctx.s, -0.01),
          new THREE.Vector3(0, 0.13 * ctx.s, -0.02),
          new THREE.Vector3(0, 0.032, 0.01),
        ],
        (t) => 0.052 - t * 0.014,
        8,
        8
      );
      const legMat = side === 1 ? ctx.palette.paperFace : ctx.palette.inkDark;
      const legRole = side === 1 ? 'paper' : 'ink';
      const leg = new THREE.Mesh(legGeom, legMat);
      registerInkMesh(leg, ctx.sockets, ctx.palette, {
        role: legRole,
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 101,
      });
      group.add(leg);

      const pawGeom = new THREE.SphereGeometry(0.056, 12, 10);
      pawGeom.scale(0.92, 0.56, 1.32);
      const paw = new THREE.Mesh(pawGeom, legMat);
      paw.position.set(0, 0.03, 0.032);
      registerInkMesh(paw, ctx.sockets, ctx.palette, {
        role: legRole,
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 102,
      });
      group.add(paw);

      parent.add(group);
    }
  },
};

function buildInnerTorsoCore(
  parent: THREE.Object3D,
  material: THREE.Material,
  role: 'ink' | 'paper',
  ctx: BuildContext
): void {
  const coreHeight = 0.58 * ctx.s;
  const coreGeom = new THREE.CylinderGeometry(
    0.16 * ctx.bw,
    0.24 * ctx.bw,
    coreHeight,
    14
  );
  const core = new THREE.Mesh(coreGeom, material);
  core.position.y = -coreHeight * 0.5 - 0.02;
  registerInkMesh(core, ctx.sockets, ctx.palette, {
    role,
    outlineThickness: 0.018,
    seed: ctx.spec.seed + 111,
  });
  parent.add(core);
}

function attachDynamicCloakPatches(
  cloakGroup: THREE.Object3D,
  topRadius: number,
  bottomRadius: number,
  cloakHeight: number,
  cloakCenterY: number,
  ctx: BuildContext
): void {
  const count = Math.max(
    0,
    Math.floor(ctx.options?.cloakPatchCount ?? ctx.spec.defaultPatchCount)
  );
  if (count === 0) return;

  const presetSlots: Array<{ angle: number; tDown: number; size: number }> = [
    { angle: 0.48, tDown: 0.56, size: 0.135 },
    { angle: -0.62, tDown: 0.34, size: 0.12 },
    { angle: 0.12, tDown: 0.72, size: 0.145 },
    { angle: -1.35, tDown: 0.52, size: 0.13 },
    { angle: 1.42, tDown: 0.46, size: 0.125 },
    { angle: 2.45, tDown: 0.58, size: 0.135 },
  ];

  const slopeAngle = Math.atan2(bottomRadius - topRadius, cloakHeight);
  const outwardNormal = new THREE.Vector3();

  for (let i = 0; i < count; i += 1) {
    const slot =
      i < presetSlots.length
        ? presetSlots[i]
        : {
            angle: ((i * 2.39996) % (Math.PI * 2)) - Math.PI,
            tDown: 0.32 + ((i * 0.19) % 0.44),
            size: 0.12,
          };

    const yInCloak = (0.5 - slot.tDown) * cloakHeight;
    const baseR = topRadius + (bottomRadius - topRadius) * slot.tDown;
    const fold =
      Math.sin(slot.angle * 7 + ctx.spec.seed) * 0.035 * Math.pow(slot.tDown, 1.2);
    let rSurface = baseR * (1 + fold) + 0.022;

    const patchNode = createStitchedPatchNode(
      ctx.palette,
      slot.size,
      ctx.spec.seed + 300 + i * 29
    );

    let px = Math.sin(slot.angle) * rSurface;
    let pz = Math.cos(slot.angle) * rSurface;
    if (pz < 0) {
      pz +=
        ctx.profile.cloakFlareBackZ *
        Math.pow(slot.tDown, 1.5) *
        (-pz / Math.max(0.05, bottomRadius));
      rSurface = Math.hypot(px, pz);
      px = Math.sin(slot.angle) * rSurface;
    }

    patchNode.group.position.set(px, cloakCenterY + yInCloak, pz);
    outwardNormal.set(
      Math.sin(slot.angle) * Math.cos(slopeAngle),
      Math.sin(slopeAngle),
      Math.cos(slot.angle) * Math.cos(slopeAngle)
    );
    patchNode.group.lookAt(
      px + outwardNormal.x,
      cloakCenterY + yInCloak + outwardNormal.y,
      pz + outwardNormal.z
    );
    patchNode.group.rotateZ((ctx.rng() - 0.5) * 0.34);

    patchNode.group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const isFill = mesh === patchNode.fillMesh;
      registerInkMesh(mesh, ctx.sockets, ctx.palette, {
        role: isFill ? 'paper' : 'ink',
        outlineThickness: 0,
        seed: ctx.spec.seed + 350 + i,
      });
    });

    cloakGroup.add(patchNode.group);
    ctx.sockets.patchMeshes.push(patchNode.group);
  }
}

const GARMENT_BUILDERS: Record<
  GarmentStyleKind,
  (cloakPivot: THREE.Group, ctx: BuildContext) => void
> = {
  tattered_cloak: (cloakPivot, ctx) => {
    buildInnerTorsoCore(cloakPivot, ctx.palette.inkDark, 'ink', ctx);

    const cloakHeight = 0.66 * ctx.s;
    const topRadius = 0.21 * ctx.bw;
    const bottomRadius = 0.42 * ctx.bw;
    const cloakCenterY = -cloakHeight * 0.5 + 0.02;

    const cloakGeom = buildSafeTatteredCloakGeometry({
      topRadius,
      bottomRadius,
      height: cloakHeight,
      radialSegments: 28,
      heightSegments: 10,
      tearDepth: ctx.profile.cloakTearDepth,
      flareBackZ: ctx.profile.cloakFlareBackZ,
      seed: ctx.spec.seed,
    });
    const cloak = new THREE.Mesh(cloakGeom, ctx.palette.inkCloth);
    cloak.name = 'tatteredCloak';
    cloak.position.y = cloakCenterY;
    registerInkMesh(cloak, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.024,
      seed: ctx.spec.seed + 120,
    });
    cloakPivot.add(cloak);

    const mantleGeom = buildSafeTatteredCloakGeometry({
      topRadius: topRadius * 0.96,
      bottomRadius: topRadius * 1.48,
      height: 0.24 * ctx.s,
      radialSegments: 22,
      heightSegments: 6,
      tearDepth: 0.07,
      flareBackZ: -0.08,
      seed: ctx.spec.seed + 17,
    });
    const mantle = new THREE.Mesh(mantleGeom, ctx.palette.inkCloth);
    mantle.position.y = -0.1 * ctx.s;
    registerInkMesh(mantle, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 121,
    });
    cloakPivot.add(mantle);

    attachDynamicCloakPatches(
      cloakPivot,
      topRadius,
      bottomRadius,
      cloakHeight,
      cloakCenterY,
      ctx
    );
  },

  priest_vestment: (cloakPivot, ctx) => {
    buildInnerTorsoCore(cloakPivot, ctx.palette.inkDark, 'ink', ctx);

    const cloakHeight = 0.68 * ctx.s;
    const topRadius = 0.22 * ctx.bw;
    const bottomRadius = 0.44 * ctx.bw;
    const cloakCenterY = -cloakHeight * 0.5 + 0.02;

    const robeGeom = buildSafeTatteredCloakGeometry({
      topRadius,
      bottomRadius,
      height: cloakHeight,
      radialSegments: 30,
      heightSegments: 10,
      tearDepth: ctx.profile.cloakTearDepth,
      flareBackZ: ctx.profile.cloakFlareBackZ,
      seed: ctx.spec.seed,
    });
    const robe = new THREE.Mesh(robeGeom, ctx.palette.inkCloth);
    robe.position.y = cloakCenterY;
    registerInkMesh(robe, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.024,
      seed: ctx.spec.seed + 130,
    });
    cloakPivot.add(robe);

    const stoleGeom = new THREE.CylinderGeometry(
      topRadius * 1.03,
      bottomRadius * 1.01,
      cloakHeight * 0.88,
      16,
      6,
      true,
      -0.25,
      1.25
    );
    const stole = new THREE.Mesh(stoleGeom, ctx.palette.paperCloth);
    stole.position.y = cloakCenterY + 0.01;
    registerInkMesh(stole, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 132,
    });
    cloakPivot.add(stole);

    for (const side of [-1, 1] as const) {
      const sleeveGeom = buildSafeTatteredCloakGeometry({
        topRadius: 0.09,
        bottomRadius: 0.16,
        height: 0.42 * ctx.s,
        radialSegments: 14,
        heightSegments: 6,
        tearDepth: 0.09,
        flareBackZ: -0.05,
        seed: ctx.spec.seed + side + 40,
      });
      const sleeve = new THREE.Mesh(sleeveGeom, side === 1 ? ctx.palette.paperCloth : ctx.palette.inkCloth);
      sleeve.position.set(side * 0.25 * ctx.bw, -0.22 * ctx.s, 0.02);
      sleeve.rotation.z = -side * 0.24;
      registerInkMesh(sleeve, ctx.sockets, ctx.palette, {
        role: side === 1 ? 'paper' : 'ink',
        outlineThickness: 0.02,
        seed: ctx.spec.seed + side + 134,
      });
      cloakPivot.add(sleeve);
    }

    attachDynamicCloakPatches(
      cloakPivot,
      topRadius,
      bottomRadius,
      cloakHeight,
      cloakCenterY,
      ctx
    );
  },

  merchant_coat: (cloakPivot, ctx) => {
    const furHeight = 0.66 * ctx.s;
    const furUnderGeom = buildSafeTatteredCloakGeometry({
      topRadius: 0.22 * ctx.bw,
      bottomRadius: 0.41 * ctx.bw,
      height: furHeight,
      radialSegments: 26,
      heightSegments: 9,
      tearDepth: 0.13,
      flareBackZ: -0.08,
      seed: ctx.spec.seed + 7,
    });
    const furUnder = new THREE.Mesh(furUnderGeom, ctx.palette.inkDark);
    furUnder.position.y = -furHeight * 0.5 + 0.01;
    registerInkMesh(furUnder, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.022,
      seed: ctx.spec.seed + 140,
    });
    cloakPivot.add(furUnder);

    buildInnerTorsoCore(cloakPivot, ctx.palette.inkDark, 'ink', ctx);

    const coatHeight = 0.58 * ctx.s;
    const topRadius = 0.24 * ctx.bw;
    const bottomRadius = 0.45 * ctx.bw;
    const coatCenterY = -coatHeight * 0.5 + 0.02;

    const coatGeom = buildSafeTatteredCloakGeometry({
      topRadius,
      bottomRadius,
      height: coatHeight,
      radialSegments: 28,
      heightSegments: 9,
      tearDepth: ctx.profile.cloakTearDepth,
      flareBackZ: ctx.profile.cloakFlareBackZ,
      seed: ctx.spec.seed,
    });
    const coat = new THREE.Mesh(coatGeom, ctx.palette.paperCloth);
    coat.position.y = coatCenterY;
    registerInkMesh(coat, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.026,
      seed: ctx.spec.seed + 141,
    });
    cloakPivot.add(coat);

    const frontGapGeom = new THREE.BoxGeometry(0.11 * ctx.bw, coatHeight * 0.88, 0.09);
    const frontGap = new THREE.Mesh(frontGapGeom, ctx.palette.inkDark);
    frontGap.position.set(0, coatCenterY, 0.25 * ctx.bw);
    frontGap.rotation.x = -0.26;
    registerInkMesh(frontGap, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.014,
      seed: ctx.spec.seed + 142,
    });
    cloakPivot.add(frontGap);

    for (const side of [-1, 1] as const) {
      const sleeveGeom = new THREE.CylinderGeometry(0.085, 0.125, 0.34 * ctx.s, 12);
      const sleeve = new THREE.Mesh(sleeveGeom, ctx.palette.paperCloth);
      sleeve.position.set(side * 0.28 * ctx.bw, -0.2 * ctx.s, 0.03);
      sleeve.rotation.z = -side * 0.28;
      registerInkMesh(sleeve, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.022,
        seed: ctx.spec.seed + side + 143,
      });
      cloakPivot.add(sleeve);

      const pawGeom = new THREE.SphereGeometry(0.055, 10, 8);
      pawGeom.scale(0.9, 1.1, 0.9);
      const paw = new THREE.Mesh(pawGeom, ctx.palette.inkDark);
      paw.position.set(side * 0.34 * ctx.bw, -0.37 * ctx.s, 0.04);
      registerInkMesh(paw, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.014,
        seed: ctx.spec.seed + side + 145,
      });
      cloakPivot.add(paw);
    }

    const sashGeom = new THREE.TorusGeometry(0.31 * ctx.bw, 0.028, 7, 20);
    sashGeom.rotateX(Math.PI * 0.5);
    const sash = new THREE.Mesh(sashGeom, ctx.palette.inkDark);
    sash.position.y = -0.31 * ctx.s;
    registerInkMesh(sash, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.012,
      seed: ctx.spec.seed + 147,
    });
    cloakPivot.add(sash);

    attachDynamicCloakPatches(
      cloakPivot,
      topRadius,
      bottomRadius,
      coatHeight,
      coatCenterY,
      ctx
    );
  },

  ranger_tunic: (cloakPivot, ctx) => {
    const tunicHeight = 0.58 * ctx.s;
    const tunicGeom = new THREE.CylinderGeometry(
      0.19 * ctx.bw,
      0.28 * ctx.bw,
      tunicHeight,
      16
    );
    const tunic = new THREE.Mesh(tunicGeom, ctx.palette.paperCloth);
    tunic.position.y = -tunicHeight * 0.5 - 0.01;
    registerInkMesh(tunic, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.022,
      seed: ctx.spec.seed + 150,
    });
    cloakPivot.add(tunic);

    const beltGeom = new THREE.TorusGeometry(0.24 * ctx.bw, 0.026, 7, 18);
    beltGeom.rotateX(Math.PI * 0.5);
    const belt = new THREE.Mesh(beltGeom, ctx.palette.inkDark);
    belt.position.y = -0.33 * ctx.s;
    registerInkMesh(belt, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.012,
      seed: ctx.spec.seed + 151,
    });
    cloakPivot.add(belt);

    const cloakHeight = 0.65 * ctx.s;
    const topRadius = 0.22 * ctx.bw;
    const bottomRadius = 0.44 * ctx.bw;
    const cloakCenterY = -cloakHeight * 0.5 + 0.02;

    const capeGeom = buildSafeTatteredCloakGeometry({
      topRadius,
      bottomRadius,
      height: cloakHeight,
      radialSegments: 28,
      heightSegments: 10,
      tearDepth: ctx.profile.cloakTearDepth,
      flareBackZ: ctx.profile.cloakFlareBackZ,
      seed: ctx.spec.seed,
    });
    const cPos = capeGeom.attributes.position;
    for (let i = 0; i < cPos.count; i += 1) {
      const cx = cPos.getX(i);
      const cz = cPos.getZ(i);
      if (cz > 0.08 && cx > -0.05) {
        cPos.setZ(i, cz * 0.58);
        cPos.setX(i, cx + 0.08);
      }
    }
    cPos.needsUpdate = true;
    capeGeom.computeVertexNormals();

    const cape = new THREE.Mesh(capeGeom, ctx.palette.inkCloth);
    cape.position.y = cloakCenterY;
    registerInkMesh(cape, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.024,
      seed: ctx.spec.seed + 152,
    });
    cloakPivot.add(cape);

    attachDynamicCloakPatches(
      cloakPivot,
      topRadius,
      bottomRadius,
      cloakHeight,
      cloakCenterY,
      ctx
    );
  },

  monk_gi: (cloakPivot, ctx) => {
    buildInnerTorsoCore(cloakPivot, ctx.palette.inkDark, 'ink', ctx);

    const giHeight = 0.63 * ctx.s;
    const topRadius = 0.23 * ctx.bw;
    const bottomRadius = 0.42 * ctx.bw;
    const giCenterY = -giHeight * 0.5 + 0.02;

    const giGeom = buildSafeTatteredCloakGeometry({
      topRadius,
      bottomRadius,
      height: giHeight,
      radialSegments: 28,
      heightSegments: 9,
      tearDepth: ctx.profile.cloakTearDepth,
      flareBackZ: ctx.profile.cloakFlareBackZ,
      seed: ctx.spec.seed,
    });
    const gi = new THREE.Mesh(giGeom, ctx.palette.paperCloth);
    gi.position.y = giCenterY;
    registerInkMesh(gi, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.026,
      seed: ctx.spec.seed + 160,
    });
    cloakPivot.add(gi);

    const innerVGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.12 * ctx.bw, 0.02, 0.19 * ctx.bw),
        new THREE.Vector3(0, -0.17 * ctx.s, 0.26 * ctx.bw),
        new THREE.Vector3(0.12 * ctx.bw, 0.02, 0.19 * ctx.bw),
      ],
      () => 0.028,
      12,
      7
    );
    const innerV = new THREE.Mesh(innerVGeom, ctx.palette.inkDark);
    registerInkMesh(innerV, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.01,
      seed: ctx.spec.seed + 161,
    });
    cloakPivot.add(innerV);

    const lapelGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.14 * ctx.bw, 0.02, 0.21 * ctx.bw),
        new THREE.Vector3(0.02 * ctx.bw, -0.18 * ctx.s, 0.29 * ctx.bw),
        new THREE.Vector3(0.14 * ctx.bw, -0.32 * ctx.s, 0.31 * ctx.bw),
      ],
      () => 0.032,
      10,
      7
    );
    const lapel = new THREE.Mesh(lapelGeom, ctx.palette.paperCloth);
    registerInkMesh(lapel, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 162,
    });
    cloakPivot.add(lapel);

    const sashGeom = new THREE.TorusGeometry(0.3 * ctx.bw, 0.034, 8, 22);
    sashGeom.rotateX(Math.PI * 0.5);
    const sash = new THREE.Mesh(sashGeom, ctx.palette.paperCloth);
    sash.position.y = -0.32 * ctx.s;
    registerInkMesh(sash, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 163,
    });
    cloakPivot.add(sash);

    const tasselKnotGeom = new THREE.SphereGeometry(0.038, 10, 8);
    const tasselKnot = new THREE.Mesh(tasselKnotGeom, ctx.palette.inkDark);
    tasselKnot.position.set(-0.04, -0.34 * ctx.s, 0.33 * ctx.bw);
    registerInkMesh(tasselKnot, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.01,
      seed: ctx.spec.seed + 164,
    });
    cloakPivot.add(tasselKnot);

    const tasselGeom = new THREE.ConeGeometry(0.038, 0.16 * ctx.s, 10);
    const tassel = new THREE.Mesh(tasselGeom, ctx.palette.paperCloth);
    tassel.position.set(-0.04, -0.45 * ctx.s, 0.34 * ctx.bw);
    registerInkMesh(tassel, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 165,
    });
    cloakPivot.add(tassel);

    for (const side of [-1, 1] as const) {
      const sleeveGeom = new THREE.CylinderGeometry(0.088, 0.145, 0.32 * ctx.s, 12);
      const sleeve = new THREE.Mesh(sleeveGeom, ctx.palette.paperCloth);
      sleeve.position.set(side * 0.25 * ctx.bw, -0.18 * ctx.s, 0.04);
      sleeve.rotation.z = -side * 0.34;
      registerInkMesh(sleeve, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.022,
        seed: ctx.spec.seed + side + 166,
      });
      cloakPivot.add(sleeve);

      const pandaArmGeom = new THREE.SphereGeometry(0.072, 12, 10);
      pandaArmGeom.scale(0.88, 1.25, 0.92);
      const pandaArm = new THREE.Mesh(pandaArmGeom, ctx.palette.inkDark);
      pandaArm.position.set(
        side * 0.28 * ctx.bw,
        -0.31 * ctx.s,
        side === -1 ? 0.14 : 0.08
      );
      registerInkMesh(pandaArm, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + side + 168,
      });
      cloakPivot.add(pandaArm);
    }

    attachDynamicCloakPatches(
      cloakPivot,
      topRadius,
      bottomRadius,
      giHeight,
      giCenterY,
      ctx
    );
  },

  layered_light_cloak: (cloakPivot, ctx) => {
    const innerHeight = 0.66 * ctx.s;
    const innerCloakGeom = buildSafeTatteredCloakGeometry({
      topRadius: 0.2 * ctx.bw,
      bottomRadius: 0.42 * ctx.bw,
      height: innerHeight,
      radialSegments: 24,
      heightSegments: 8,
      tearDepth: 0.15,
      flareBackZ: ctx.profile.cloakFlareBackZ * 1.15,
      seed: ctx.spec.seed + 19,
    });
    const innerCloak = new THREE.Mesh(innerCloakGeom, ctx.palette.inkCloth);
    innerCloak.position.set(0, -innerHeight * 0.5 + 0.01, -0.02);
    registerInkMesh(innerCloak, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 170,
    });
    cloakPivot.add(innerCloak);

    const cloakHeight = 0.61 * ctx.s;
    const topRadius = 0.22 * ctx.bw;
    const bottomRadius = 0.42 * ctx.bw;
    const cloakCenterY = -cloakHeight * 0.5 + 0.025;

    const outerCloakGeom = buildSafeTatteredCloakGeometry({
      topRadius,
      bottomRadius,
      height: cloakHeight,
      radialSegments: 28,
      heightSegments: 10,
      tearDepth: ctx.profile.cloakTearDepth,
      flareBackZ: ctx.profile.cloakFlareBackZ * 0.85,
      seed: ctx.spec.seed,
    });
    const outerCloak = new THREE.Mesh(outerCloakGeom, ctx.palette.paperCloth);
    outerCloak.position.set(0, cloakCenterY, 0.015);
    registerInkMesh(outerCloak, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.026,
      seed: ctx.spec.seed + 171,
    });
    cloakPivot.add(outerCloak);

    for (let d = 0; d < 2; d += 1) {
      const cordGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0.18 * ctx.bw, -0.32 * ctx.s, 0.18 + d * 0.04),
          new THREE.Vector3(0.24 * ctx.bw, -0.46 * ctx.s - d * 0.07, 0.22 + d * 0.03),
        ],
        () => 0.008,
        6,
        5
      );
      const cord = new THREE.Mesh(cordGeom, ctx.palette.inkDark);
      registerInkMesh(cord, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: ctx.spec.seed + 172 + d,
      });
      cloakPivot.add(cord);

      const beadGeom = new THREE.SphereGeometry(0.02, 8, 6);
      const bead = new THREE.Mesh(beadGeom, ctx.palette.inkDark);
      bead.position.set(0.24 * ctx.bw, -0.47 * ctx.s - d * 0.07, 0.22 + d * 0.03);
      registerInkMesh(bead, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: ctx.spec.seed + 174 + d,
      });
      cloakPivot.add(bead);
    }

    attachDynamicCloakPatches(
      cloakPivot,
      topRadius,
      bottomRadius,
      cloakHeight,
      cloakCenterY,
      ctx
    );
  },

  shaggy_fur_body: (cloakPivot, ctx) => {
    const bodyHeight = 0.68 * ctx.s;
    const topRadius = 0.25 * ctx.bw;
    const bottomRadius = 0.45 * ctx.bw;
    const centerY = -bodyHeight * 0.5 + 0.04;

    const furCoreGeom = buildSafeTatteredCloakGeometry({
      topRadius,
      bottomRadius,
      height: bodyHeight,
      radialSegments: 30,
      heightSegments: 10,
      tearDepth: 0.16,
      flareBackZ: -0.1,
      seed: ctx.spec.seed,
    });
    const furCore = new THREE.Mesh(furCoreGeom, ctx.palette.inkDark);
    furCore.position.y = centerY;
    registerInkMesh(furCore, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.024,
      seed: ctx.spec.seed + 180,
    });
    cloakPivot.add(furCore);

    buildInnerTorsoCore(cloakPivot, ctx.palette.inkDark, 'ink', ctx);

    const tiers = [
      { count: 10, yStart: -0.02 * ctx.s, rBase: 0.26 * ctx.bw, len: 0.28 * ctx.s, flare: 0.16 },
      { count: 12, yStart: -0.22 * ctx.s, rBase: 0.34 * ctx.bw, len: 0.3 * ctx.s, flare: 0.18 },
      { count: 12, yStart: -0.4 * ctx.s, rBase: 0.4 * ctx.bw, len: 0.25 * ctx.s, flare: 0.14 },
    ];

    let tuftIdx = 0;
    for (const tier of tiers) {
      for (let i = 0; i < tier.count; i += 1) {
        tuftIdx += 1;
        const ang = (i / tier.count) * Math.PI * 2 + tier.yStart * 2.1;
        const sinA = Math.sin(ang);
        const cosA = Math.cos(ang);
        const sweep = (ctx.rng() - 0.5) * 0.09;
        const lockGeom = createTaperedTubeGeometry(
          [
            new THREE.Vector3(sinA * tier.rBase * 0.88, tier.yStart, cosA * tier.rBase * 0.88),
            new THREE.Vector3(
              sinA * (tier.rBase + tier.flare * 0.55) + cosA * sweep,
              tier.yStart - tier.len * 0.52,
              cosA * (tier.rBase + tier.flare * 0.55) - sinA * sweep
            ),
            new THREE.Vector3(
              sinA * (tier.rBase + tier.flare) + cosA * sweep * 1.6,
              tier.yStart - tier.len,
              cosA * (tier.rBase + tier.flare) - sinA * sweep * 1.6
            ),
          ],
          (t) => 0.052 * (1 - Math.pow(t, 1.15) * 0.9),
          7,
          6
        );
        const lock = new THREE.Mesh(lockGeom, ctx.palette.inkDark);
        registerInkMesh(lock, ctx.sockets, ctx.palette, {
          role: 'ink',
          outlineThickness: 0.014,
          seed: ctx.spec.seed + 190 + tuftIdx,
        });
        cloakPivot.add(lock);
      }
    }

    const armGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0.2 * ctx.bw, -0.14 * ctx.s, 0.04),
        new THREE.Vector3(0.3 * ctx.bw, -0.23 * ctx.s, 0.08),
        new THREE.Vector3(0.36 * ctx.bw, -0.27 * ctx.s, 0.1),
      ],
      (t) => 0.068 * (1 - t * 0.35),
      7,
      7
    );
    const arm = new THREE.Mesh(armGeom, ctx.palette.inkDark);
    registerInkMesh(arm, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 230,
    });
    cloakPivot.add(arm);

    attachDynamicCloakPatches(
      cloakPivot,
      topRadius,
      bottomRadius,
      bodyHeight,
      centerY,
      ctx
    );
  },

  windswept_veteran: (cloakPivot, ctx) => {
    buildInnerTorsoCore(cloakPivot, ctx.palette.inkDark, 'ink', ctx);

    const cloakHeight = 0.58 * ctx.s;
    const topRadius = 0.21 * ctx.bw;
    const bottomRadius = 0.42 * ctx.bw;
    const cloakCenterY = -cloakHeight * 0.5 + 0.02;

    const cloakGeom = buildSafeTatteredCloakGeometry({
      topRadius,
      bottomRadius,
      height: cloakHeight,
      radialSegments: 28,
      heightSegments: 10,
      tearDepth: ctx.profile.cloakTearDepth,
      flareBackZ: ctx.profile.cloakFlareBackZ,
      seed: ctx.spec.seed,
    });
    const pos = cloakGeom.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (z > 0 && y < 0) {
        pos.setY(i, y + 0.07 * (z / Math.max(0.1, bottomRadius)));
      }
    }
    pos.needsUpdate = true;
    cloakGeom.computeVertexNormals();

    const cloak = new THREE.Mesh(cloakGeom, ctx.palette.inkCloth);
    cloak.position.y = cloakCenterY;
    registerInkMesh(cloak, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.024,
      seed: ctx.spec.seed + 240,
    });
    cloakPivot.add(cloak);

    const cowlGeom = new THREE.TorusGeometry(0.22 * ctx.bw, 0.055, 8, 18);
    cowlGeom.rotateX(Math.PI * 0.5 + 0.16);
    const cowl = new THREE.Mesh(cowlGeom, ctx.palette.inkCloth);
    cowl.position.set(0, 0.02, -0.03);
    registerInkMesh(cowl, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.018,
      seed: ctx.spec.seed + 241,
    });
    cloakPivot.add(cowl);

    attachDynamicCloakPatches(
      cloakPivot,
      topRadius,
      bottomRadius,
      cloakHeight,
      cloakCenterY,
      ctx
    );
  },
};

const COLLAR_BUILDERS: Record<
  CollarStyleKind,
  (parent: THREE.Object3D, ctx: BuildContext) => void
> = {
  dark_scarf: (parent, ctx) => {
    for (let r = 0; r < 2; r += 1) {
      const scarfGeom = new THREE.TorusGeometry(
        (0.2 + r * 0.018) * ctx.bw,
        0.044 - r * 0.006,
        8,
        20
      );
      scarfGeom.rotateX(Math.PI * 0.5 + (r === 0 ? 0.08 : -0.06));
      const scarf = new THREE.Mesh(scarfGeom, ctx.palette.inkCloth);
      scarf.position.set(0, ctx.shoulderY - r * 0.045, 0.01);
      registerInkMesh(scarf, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + 250 + r,
      });
      parent.add(scarf);
    }
  },

  scarf_with_tail: (parent, ctx) => {
    COLLAR_BUILDERS.dark_scarf(parent, ctx);

    const tailGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.04, ctx.shoulderY - 0.03, 0.21 * ctx.bw),
        new THREE.Vector3(-0.07, ctx.shoulderY - 0.16 * ctx.s, 0.25 * ctx.bw),
        new THREE.Vector3(-0.05, ctx.shoulderY - 0.3 * ctx.s, 0.26 * ctx.bw),
      ],
      (t) => 0.052 * (1 - t * 0.35),
      8,
      7
    );
    tailGeom.scale(1.3, 1, 0.45);
    const scarfTail = new THREE.Mesh(tailGeom, ctx.palette.inkCloth);
    registerInkMesh(scarfTail, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 255,
    });
    parent.add(scarfTail);
  },

  light_thick_scarf: (parent, ctx) => {
    for (let r = 0; r < 3; r += 1) {
      const loopGeom = new THREE.TorusGeometry(
        (0.19 + r * 0.018) * ctx.bw,
        0.046 - r * 0.005,
        8,
        20
      );
      loopGeom.rotateX(Math.PI * 0.5 + (r - 1) * 0.08);
      const loop = new THREE.Mesh(loopGeom, ctx.palette.paperCloth);
      loop.position.set(0, ctx.shoulderY + 0.02 - r * 0.042, 0.015);
      registerInkMesh(loop, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.02,
        seed: ctx.spec.seed + 260 + r,
      });
      parent.add(loop);
    }
  },

  priest_talisman: (parent, ctx) => {
    const cordGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.17 * ctx.bw, ctx.shoulderY + 0.01, 0.14 * ctx.bw),
        new THREE.Vector3(0.02 * ctx.bw, ctx.shoulderY - 0.24 * ctx.s, 0.29 * ctx.bw),
        new THREE.Vector3(0.17 * ctx.bw, ctx.shoulderY + 0.01, 0.14 * ctx.bw),
      ],
      () => 0.011,
      14,
      6
    );
    const cord = new THREE.Mesh(cordGeom, ctx.palette.inkDark);
    registerInkMesh(cord, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 270,
    });
    parent.add(cord);

    const mainBeadGeom = new THREE.SphereGeometry(0.032, 10, 8);
    const mainBead = new THREE.Mesh(mainBeadGeom, ctx.palette.inkDark);
    mainBead.position.set(0.02 * ctx.bw, ctx.shoulderY - 0.24 * ctx.s, 0.3 * ctx.bw);
    registerInkMesh(mainBead, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.008,
      seed: ctx.spec.seed + 271,
    });
    parent.add(mainBead);

    const dropGeom = new THREE.OctahedronGeometry(0.03, 0);
    dropGeom.scale(0.65, 1.45, 0.45);
    const drop = new THREE.Mesh(dropGeom, ctx.palette.paperBone);
    drop.position.set(0.03 * ctx.bw, ctx.shoulderY - 0.34 * ctx.s, 0.31 * ctx.bw);
    registerInkMesh(drop, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.012,
      seed: ctx.spec.seed + 272,
    });
    parent.add(drop);
  },

  open_collar: () => {},
  none: () => {},
};

function buildStarClasp(parent: THREE.Object3D, ctx: BuildContext): void {
  const claspGroup = new THREE.Group();
  claspGroup.position.set(0, ctx.shoulderY - 0.07 * ctx.s, 0.24 * ctx.bw);
  claspGroup.rotation.x = -0.18;

  const star = createFivePointStarGroup(
    0.078,
    0.022,
    ctx.palette.paperBone,
    'paper',
    0.012,
    ctx
  );
  claspGroup.add(star);

  const eyeGemGeom = new THREE.SphereGeometry(0.018, 8, 6);
  const eyeGem = new THREE.Mesh(eyeGemGeom, ctx.palette.inkDark);
  eyeGem.position.z = 0.014;
  registerInkMesh(eyeGem, ctx.sockets, ctx.palette, {
    role: 'ink',
    outlineThickness: 0,
    seed: ctx.spec.seed + 281,
  });
  claspGroup.add(eyeGem);

  for (let b = 0; b < 3; b += 1) {
    const dropBeadGeom = new THREE.SphereGeometry(0.012 - b * 0.002, 8, 6);
    const dropBead = new THREE.Mesh(dropBeadGeom, ctx.palette.paperBone);
    dropBead.position.set(0, -0.075 - b * 0.032, 0.006);
    registerInkMesh(dropBead, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.008,
      seed: ctx.spec.seed + 282 + b,
    });
    claspGroup.add(dropBead);
  }

  parent.add(claspGroup);
}

function buildBedrollCylinder(
  parent: THREE.Object3D,
  width: number,
  radius: number,
  ctx: BuildContext
): THREE.Group {
  const rollGroup = new THREE.Group();

  const cylGeom = new THREE.CylinderGeometry(radius, radius, width, 16);
  cylGeom.rotateZ(Math.PI * 0.5);
  const cyl = new THREE.Mesh(cylGeom, ctx.palette.paperCloth);
  registerInkMesh(cyl, ctx.sockets, ctx.palette, {
    role: 'paper',
    outlineThickness: 0.02,
    seed: ctx.spec.seed + 400,
  });
  rollGroup.add(cyl);

  for (const side of [-1, 1] as const) {
    const swirlGeom = new THREE.TorusGeometry(radius * 0.52, 0.01, 5, 12);
    swirlGeom.rotateY(Math.PI * 0.5);
    const swirl = new THREE.Mesh(swirlGeom, ctx.palette.inkDark);
    swirl.position.x = side * (width * 0.5 + 0.004);
    registerInkMesh(swirl, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 402 + side,
    });
    rollGroup.add(swirl);

    const strapGeom = new THREE.TorusGeometry(radius * 1.03, 0.013, 6, 14);
    strapGeom.rotateY(Math.PI * 0.5);
    const strap = new THREE.Mesh(strapGeom, ctx.palette.inkDark);
    strap.position.x = side * width * 0.28;
    registerInkMesh(strap, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 405 + side,
    });
    rollGroup.add(strap);
  }

  parent.add(rollGroup);
  return rollGroup;
}

const BACK_GEAR_BUILDERS: Record<
  BackGearKind,
  (parent: THREE.Object3D, ctx: BuildContext) => void
> = {
  none: () => {},

  bedroll_pack: (parent, ctx) => {
    const packGroup = new THREE.Group();
    packGroup.position.set(0.03 * ctx.bw, 0.55 * ctx.s, -0.25 * ctx.bw);
    packGroup.rotation.x = 0.16;

    const bagGeom = new THREE.SphereGeometry(0.16, 14, 12);
    bagGeom.scale(1.12, 1.18, 0.78);
    const bag = new THREE.Mesh(bagGeom, ctx.palette.paperCloth);
    registerInkMesh(bag, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 410,
    });
    packGroup.add(bag);

    const flapGeom = new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
    flapGeom.scale(1.14, 0.9, 0.82);
    const flap = new THREE.Mesh(flapGeom, ctx.palette.inkCloth);
    flap.position.y = 0.04;
    registerInkMesh(flap, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 411,
    });
    packGroup.add(flap);

    const roll = buildBedrollCylinder(packGroup, 0.34 * ctx.bw, 0.082, ctx);
    roll.position.set(0, 0.18, 0.02);

    const chestStrapGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.18 * ctx.bw, ctx.shoulderY - 0.01, 0.16 * ctx.bw),
        new THREE.Vector3(0.03 * ctx.bw, ctx.shoulderY - 0.19 * ctx.s, 0.28 * ctx.bw),
        new THREE.Vector3(0.22 * ctx.bw, ctx.shoulderY - 0.32 * ctx.s, 0.16 * ctx.bw),
      ],
      () => 0.022,
      10,
      6
    );
    const chestStrap = new THREE.Mesh(chestStrapGeom, ctx.palette.paperCloth);
    registerInkMesh(chestStrap, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.012,
      seed: ctx.spec.seed + 412,
    });
    parent.add(chestStrap);

    parent.add(packGroup);
  },

  crossbody_satchel: (parent, ctx) => {
    const isPaperBag = ctx.profile.satchelRole === 'paper';
    const bagMat = isPaperBag ? ctx.palette.paperCloth : ctx.palette.inkCloth;
    const bagRole = isPaperBag ? 'paper' : 'ink';
    const side = isPaperBag ? -1 : 1;

    const strapGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-side * 0.17 * ctx.bw, ctx.shoulderY - 0.02, 0.18 * ctx.bw),
        new THREE.Vector3(0, ctx.shoulderY - 0.2 * ctx.s, 0.32 * ctx.bw),
        new THREE.Vector3(side * 0.28 * ctx.bw, 0.38 * ctx.s, 0.22 * ctx.bw),
        new THREE.Vector3(side * 0.18 * ctx.bw, 0.52 * ctx.s, -0.24 * ctx.bw),
        new THREE.Vector3(-side * 0.17 * ctx.bw, ctx.shoulderY - 0.02, -0.18 * ctx.bw),
      ],
      () => 0.024,
      18,
      6
    );
    const strap = new THREE.Mesh(strapGeom, bagMat);
    registerInkMesh(strap, ctx.sockets, ctx.palette, {
      role: bagRole,
      outlineThickness: 0.014,
      seed: ctx.spec.seed + 420,
    });
    parent.add(strap);

    const bagGroup = new THREE.Group();
    bagGroup.position.set(side * 0.26 * ctx.bw, 0.35 * ctx.s, 0.2 * ctx.bw);
    bagGroup.rotation.y = side * 0.55;
    bagGroup.rotation.z = -side * 0.14;

    const pouchGeom = new THREE.SphereGeometry(0.145, 14, 12);
    pouchGeom.scale(1.18, 0.96, 0.68);
    const pouch = new THREE.Mesh(pouchGeom, bagMat);
    registerInkMesh(pouch, ctx.sockets, ctx.palette, {
      role: bagRole,
      outlineThickness: 0.022,
      seed: ctx.spec.seed + 421,
    });
    bagGroup.add(pouch);

    const flapMat = isPaperBag ? ctx.palette.paperCloth : ctx.palette.paperCloth;
    const flapGeom = new THREE.BoxGeometry(0.28, 0.14, 0.04);
    const flap = new THREE.Mesh(flapGeom, flapMat);
    flap.position.set(0, 0.055, 0.075);
    flap.rotation.x = 0.22;
    registerInkMesh(flap, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 422,
    });
    bagGroup.add(flap);

    const buckleGeom = new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10);
    buckleGeom.rotateX(Math.PI * 0.5);
    const buckle = new THREE.Mesh(buckleGeom, ctx.palette.inkDark);
    buckle.position.set(0, -0.01, 0.105);
    registerInkMesh(buckle, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 423,
    });
    bagGroup.add(buckle);

    if (ctx.profile.hasSacredSprout) {
      const sproutGroup = new THREE.Group();
      sproutGroup.position.set(0.11, 0.12, 0.05);
      sproutGroup.rotation.z = -0.25;

      const stemGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, -0.02, 0),
          new THREE.Vector3(0.01, 0.045, 0.01),
          new THREE.Vector3(0.02, 0.095, 0.015),
        ],
        (t) => 0.012 * (1 - t * 0.45),
        7,
        6
      );
      const stem = new THREE.Mesh(stemGeom, ctx.palette.sacredGreen);
      registerInkMesh(stem, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.008,
        sacredEvent: 'green_sprout',
        seed: ctx.spec.seed + 426,
      });
      sproutGroup.add(stem);

      for (const leafSide of [-1, 1] as const) {
        const leafGeom = new THREE.SphereGeometry(0.036, 10, 8);
        leafGeom.scale(1.35, 0.35, 0.68);
        const leaf = new THREE.Mesh(leafGeom, ctx.palette.sacredGreen);
        leaf.position.set(0.02 + leafSide * 0.038, 0.098, 0.015);
        leaf.rotation.z = leafSide * 0.42;
        registerInkMesh(leaf, ctx.sockets, ctx.palette, {
          role: 'ink',
          outlineThickness: 0.008,
          sacredEvent: 'green_sprout',
          seed: ctx.spec.seed + 427 + leafSide,
        });
        sproutGroup.add(leaf);
      }

      bagGroup.add(sproutGroup);
    }

    parent.add(bagGroup);
  },

  merchant_packs: (parent, ctx) => {
    const strapGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0.2 * ctx.bw, ctx.shoulderY, 0.16 * ctx.bw),
        new THREE.Vector3(-0.04 * ctx.bw, ctx.shoulderY - 0.18 * ctx.s, 0.34 * ctx.bw),
        new THREE.Vector3(-0.3 * ctx.bw, 0.39 * ctx.s, 0.24 * ctx.bw),
      ],
      () => 0.03,
      12,
      7
    );
    const strap = new THREE.Mesh(strapGeom, ctx.palette.paperCloth);
    registerInkMesh(strap, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 430,
    });
    parent.add(strap);

    const frontBag = new THREE.Group();
    frontBag.position.set(-0.27 * ctx.bw, 0.38 * ctx.s, 0.25 * ctx.bw);
    frontBag.rotation.y = -0.45;
    frontBag.rotation.z = 0.16;

    const mainBagGeom = new THREE.SphereGeometry(0.175, 14, 12);
    mainBagGeom.scale(1.22, 1.05, 0.78);
    const mainBag = new THREE.Mesh(mainBagGeom, ctx.palette.paperCloth);
    registerInkMesh(mainBag, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.024,
      seed: ctx.spec.seed + 431,
    });
    frontBag.add(mainBag);

    const flapGeom = new THREE.BoxGeometry(0.34, 0.16, 0.045);
    const flap = new THREE.Mesh(flapGeom, ctx.palette.paperCloth);
    flap.position.set(0, 0.065, 0.09);
    flap.rotation.x = 0.25;
    registerInkMesh(flap, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: ctx.spec.seed + 432,
    });
    frontBag.add(flap);

    for (const sSide of [-1, 1] as const) {
      const tieGeom = new THREE.BoxGeometry(0.028, 0.16, 0.024);
      const tie = new THREE.Mesh(tieGeom, ctx.palette.inkDark);
      tie.position.set(sSide * 0.09, -0.02, 0.12);
      registerInkMesh(tie, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: ctx.spec.seed + 433 + sSide,
      });
      frontBag.add(tie);
    }

    parent.add(frontBag);

    const backRig = new THREE.Group();
    backRig.position.set(0.08 * ctx.bw, 0.62 * ctx.s, -0.26 * ctx.bw);

    const roll = buildBedrollCylinder(backRig, 0.46 * ctx.bw, 0.105, ctx);
    roll.position.set(0.04, 0.12, 0);
    roll.rotation.z = -0.14;

    const pouchOffsets: Array<[number, number, number, number]> = [
      [0.2, -0.05, 0.04, 0.095],
      [0.24, -0.21, -0.02, 0.11],
      [0.08, -0.18, -0.06, 0.09],
    ];
    for (let p = 0; p < pouchOffsets.length; p += 1) {
      const [px, py, pz, pr] = pouchOffsets[p];
      const pouchGeom = new THREE.SphereGeometry(pr, 12, 10);
      pouchGeom.scale(1, 1.18, 0.92);
      const pouch = new THREE.Mesh(pouchGeom, ctx.palette.paperCloth);
      pouch.position.set(px, py, pz);
      registerInkMesh(pouch, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + 440 + p,
      });
      backRig.add(pouch);

      const neckRingGeom = new THREE.TorusGeometry(pr * 0.45, 0.012, 5, 10);
      neckRingGeom.rotateX(Math.PI * 0.5);
      const neckRing = new THREE.Mesh(neckRingGeom, ctx.palette.inkDark);
      neckRing.position.set(px, py + pr * 0.95, pz);
      registerInkMesh(neckRing, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: ctx.spec.seed + 444 + p,
      });
      backRig.add(neckRing);
    }

    parent.add(backRig);
  },

  mail_satchel: (parent, ctx) => {
    const strapGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.16 * ctx.bw, ctx.shoulderY - 0.02, 0.17 * ctx.bw),
        new THREE.Vector3(-0.04 * ctx.bw, 0.54 * ctx.s, 0.27 * ctx.bw),
        new THREE.Vector3(0.18 * ctx.bw, 0.39 * ctx.s, 0.24 * ctx.bw),
      ],
      () => 0.02,
      10,
      6
    );
    const strap = new THREE.Mesh(strapGeom, ctx.palette.paperCloth);
    registerInkMesh(strap, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.012,
      seed: ctx.spec.seed + 450,
    });
    parent.add(strap);

    const mailGroup = new THREE.Group();
    mailGroup.position.set(0.16 * ctx.bw, 0.37 * ctx.s, 0.24 * ctx.bw);
    mailGroup.rotation.y = 0.42;

    const bagBodyGeom = new THREE.BoxGeometry(0.25, 0.19, 0.09);
    const bagBody = new THREE.Mesh(bagBodyGeom, ctx.palette.paperCloth);
    registerInkMesh(bagBody, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 451,
    });
    mailGroup.add(bagBody);

    const envFlapGeom = new THREE.ConeGeometry(0.16, 0.14, 4);
    envFlapGeom.rotateY(Math.PI * 0.25);
    envFlapGeom.rotateX(Math.PI);
    envFlapGeom.scale(1.12, 1, 0.28);
    const envFlap = new THREE.Mesh(envFlapGeom, ctx.palette.paperCloth);
    envFlap.position.set(0, 0.035, 0.042);
    registerInkMesh(envFlap, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 452,
    });
    mailGroup.add(envFlap);

    const sealGeom = new THREE.CylinderGeometry(0.024, 0.024, 0.018, 10);
    sealGeom.rotateX(Math.PI * 0.5);
    const seal = new THREE.Mesh(sealGeom, ctx.palette.inkDark);
    seal.position.set(0, -0.02, 0.056);
    registerInkMesh(seal, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 453,
    });
    mailGroup.add(seal);

    parent.add(mailGroup);
  },

  prayer_beads: (parent, ctx) => {
    const beadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14 * ctx.bw, ctx.shoulderY + 0.02, -0.14 * ctx.bw),
      new THREE.Vector3(-0.19 * ctx.bw, ctx.shoulderY - 0.04, 0.12 * ctx.bw),
      new THREE.Vector3(-0.12 * ctx.bw, ctx.shoulderY - 0.16 * ctx.s, 0.29 * ctx.bw),
      new THREE.Vector3(-0.02 * ctx.bw, ctx.shoulderY - 0.26 * ctx.s, 0.34 * ctx.bw),
      new THREE.Vector3(0.1 * ctx.bw, ctx.shoulderY - 0.15 * ctx.s, 0.29 * ctx.bw),
      new THREE.Vector3(0.19 * ctx.bw, ctx.shoulderY - 0.03, 0.12 * ctx.bw),
      new THREE.Vector3(0.14 * ctx.bw, ctx.shoulderY + 0.02, -0.14 * ctx.bw),
    ]);

    const beadCount = 19;
    const beadGeom = new THREE.SphereGeometry(0.025, 10, 8);
    const guruGeom = new THREE.SphereGeometry(0.035, 12, 10);

    for (let i = 0; i < beadCount; i += 1) {
      const t = i / (beadCount - 1);
      const pt = beadCurve.getPointAt(t);
      const isGuru = i === Math.floor(beadCount * 0.5);
      const bead = new THREE.Mesh(
        isGuru ? guruGeom : beadGeom,
        ctx.palette.paperBone
      );
      bead.position.copy(pt);
      registerInkMesh(bead, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.012,
        seed: ctx.spec.seed + 460 + i,
      });
      parent.add(bead);
    }
  },
};

const TAIL_BUILDERS: Record<TailKind, (tailPivot: THREE.Group, ctx: BuildContext) => void> = {
  none: () => {},

  fox_bushy: (tailPivot, ctx) => {
    const darkTailGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.16, -0.05, -0.16),
        new THREE.Vector3(-0.34, 0.04, -0.26),
        new THREE.Vector3(-0.44, 0.18, -0.28),
      ],
      (t) => 0.055 + Math.sin(t * Math.PI * 0.85) * 0.115,
      14,
      10
    );
    const darkTail = new THREE.Mesh(darkTailGeom, ctx.palette.inkDark);
    registerInkMesh(darkTail, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 500,
    });
    tailPivot.add(darkTail);

    for (let sIdx = 0; sIdx < 4; sIdx += 1) {
      const tuftGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(-0.22 - sIdx * 0.05, 0.01 + sIdx * 0.03, -0.22),
          new THREE.Vector3(-0.32 - sIdx * 0.06, -0.06 + sIdx * 0.04, -0.32),
        ],
        (t) => 0.038 * (1 - t * 0.85),
        6,
        6
      );
      const tuft = new THREE.Mesh(tuftGeom, ctx.palette.inkDark);
      registerInkMesh(tuft, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.012,
        seed: ctx.spec.seed + 502 + sIdx,
      });
      tailPivot.add(tuft);
    }

    const whiteTipGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.4, 0.14, -0.27),
        new THREE.Vector3(-0.5, 0.28, -0.28),
        new THREE.Vector3(-0.53, 0.4, -0.25),
      ],
      (t) => 0.125 * (1 - Math.pow(t, 1.2) * 0.92),
      10,
      9
    );
    const whiteTip = new THREE.Mesh(whiteTipGeom, ctx.palette.paperFace);
    registerInkMesh(whiteTip, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 508,
    });
    tailPivot.add(whiteTip);
  },

  dragon_spiked: (tailPivot, ctx) => {
    const tailPoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.14, -0.08, -0.16),
      new THREE.Vector3(0.32, -0.05, -0.26),
      new THREE.Vector3(0.48, 0.08, -0.28),
      new THREE.Vector3(0.56, 0.22, -0.24),
    ];
    const curve = new THREE.CatmullRomCurve3(tailPoints);
    const tailGeom = createTaperedTubeGeometry(
      tailPoints,
      (t) => 0.095 * (1 - t * 0.86),
      16,
      9
    );
    const tail = new THREE.Mesh(tailGeom, ctx.palette.paperBone);
    registerInkMesh(tail, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 510,
    });
    tailPivot.add(tail);

    const spikeGeom = new THREE.ConeGeometry(0.024, 0.075, 4);
    for (let k = 0; k < 5; k += 1) {
      const t = 0.22 + k * 0.15;
      const pt = curve.getPointAt(t);
      const spike = new THREE.Mesh(spikeGeom, ctx.palette.inkDark);
      spike.position.set(pt.x, pt.y + 0.055 * (1 - t * 0.5), pt.z);
      spike.rotation.z = -0.35;
      registerInkMesh(spike, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.008,
        seed: ctx.spec.seed + 512 + k,
      });
      tailPivot.add(spike);
    }
  },

  wolf_brush: (tailPivot, ctx) => {
    const wolfBaseGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.12, -0.08, -0.18),
        new THREE.Vector3(-0.24, -0.13, -0.34),
      ],
      (t) => 0.065 + Math.sin(t * Math.PI) * 0.055,
      10,
      8
    );
    const wolfBase = new THREE.Mesh(wolfBaseGeom, ctx.palette.inkDark);
    registerInkMesh(wolfBase, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.018,
      seed: ctx.spec.seed + 520,
    });
    tailPivot.add(wolfBase);

    const wolfTipGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.2, -0.11, -0.3),
        new THREE.Vector3(-0.34, -0.14, -0.44),
      ],
      (t) => 0.085 * (1 - t * 0.88),
      8,
      8
    );
    const wolfTip = new THREE.Mesh(wolfTipGeom, ctx.palette.paperFace);
    registerInkMesh(wolfTip, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: ctx.spec.seed + 521,
    });
    tailPivot.add(wolfTip);
  },

  cat_slender: (tailPivot, ctx) => {
    const catTailGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.14, -0.14, -0.14),
        new THREE.Vector3(-0.3, -0.2, -0.18),
        new THREE.Vector3(-0.44, -0.16, -0.12),
        new THREE.Vector3(-0.5, -0.08, -0.06),
      ],
      (t) => 0.036 * (1 - t * 0.55),
      16,
      7
    );
    const catTail = new THREE.Mesh(catTailGeom, ctx.palette.inkDark);
    registerInkMesh(catTail, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.014,
      seed: ctx.spec.seed + 530,
    });
    tailPivot.add(catTail);
  },

  rabbit_puff: (tailPivot, ctx) => {
    const puffGeom = new THREE.SphereGeometry(0.085, 12, 10);
    const puff = new THREE.Mesh(puffGeom, ctx.palette.paperFace);
    puff.position.set(0, -0.02, -0.14);
    registerInkMesh(puff, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: ctx.spec.seed + 540,
    });
    tailPivot.add(puff);
  },

  dog_curved: (tailPivot, ctx) => {
    const dogTailGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.06, -0.06, -0.18),
        new THREE.Vector3(0.1, -0.02, -0.34),
        new THREE.Vector3(0.12, 0.08, -0.42),
      ],
      (t) => 0.055 * (1 - t * 0.72),
      12,
      8
    );
    const dogTail = new THREE.Mesh(dogTailGeom, ctx.palette.inkDark);
    registerInkMesh(dogTail, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 550,
    });
    tailPivot.add(dogTail);
  },
};

const EAR_BUILDERS: Record<
  SpeciesEarKind,
  (headPivot: THREE.Group, ctx: BuildContext) => void
> = {
  fox_pointed: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * rx * 0.56, ctx.headCenterY + ry * 0.72, 0.02);
      earGroup.rotation.z = -side * 0.24;
      earGroup.rotation.x = 0.06;

      const outerGeom = createEarGeometry({
        length: 0.34,
        width: 0.135,
        thickness: 0.065,
        curve: -0.03,
      });
      const outer = new THREE.Mesh(outerGeom, ctx.palette.inkDark);
      registerInkMesh(outer, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.02,
        seed: ctx.spec.seed + 600 + side,
      });
      earGroup.add(outer);

      const innerGeom = createEarGeometry({
        length: 0.23,
        width: 0.078,
        thickness: 0.032,
        curve: -0.02,
      });
      const inner = new THREE.Mesh(innerGeom, ctx.palette.paperFace);
      inner.position.set(0, 0.02, 0.03);
      registerInkMesh(inner, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0,
        seed: ctx.spec.seed + 603 + side,
      });
      earGroup.add(inner);

      headPivot.add(earGroup);
    }
  },

  bird_none: (headPivot, ctx) => {
    const [, ry, rz] = ctx.spec.headRadii;
    for (let t = 0; t < 3; t += 1) {
      const wispGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3((t - 1) * 0.03, ctx.headCenterY + ry * 0.75, -rz * 0.95),
          new THREE.Vector3((t - 1) * 0.06, ctx.headCenterY + ry * (0.92 + t * 0.06), -rz * 1.38),
        ],
        (u) => 0.024 * (1 - u * 0.85),
        6,
        5
      );
      const wisp = new THREE.Mesh(wispGeom, ctx.palette.inkDark);
      registerInkMesh(wisp, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.008,
        seed: ctx.spec.seed + 610 + t,
      });
      headPivot.add(wisp);
    }
  },

  dragon_frill: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const frillGroup = new THREE.Group();
      frillGroup.position.set(side * rx * 0.86, ctx.headCenterY + ry * 0.08, -0.04);

      for (let f = 0; f < 3; f += 1) {
        const yOff = (1 - f) * 0.085;
        const len = 0.22 - f * 0.03;
        const spineGeom = createTaperedTubeGeometry(
          [
            new THREE.Vector3(0, yOff * 0.3, 0),
            new THREE.Vector3(side * len * 0.65, yOff * 0.8 + 0.04, -0.06),
            new THREE.Vector3(side * len, yOff * 1.15 + 0.07, -0.12),
          ],
          (t) => 0.036 * (1 - t * 0.86),
          7,
          6
        );
        spineGeom.scale(1, 1, 0.55);
        const spine = new THREE.Mesh(spineGeom, ctx.palette.paperFace);
        registerInkMesh(spine, ctx.sockets, ctx.palette, {
          role: 'paper',
          outlineThickness: 0.016,
          seed: ctx.spec.seed + 620 + side * 4 + f,
        });
        frillGroup.add(spine);
      }

      headPivot.add(frillGroup);
    }
  },

  ram_droop: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const earGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * rx * 0.86, ctx.headCenterY + ry * 0.15, -0.02),
          new THREE.Vector3(side * (rx + 0.12), ctx.headCenterY + ry * 0.06, 0.01),
          new THREE.Vector3(side * (rx + 0.22), ctx.headCenterY - ry * 0.14, 0.03),
        ],
        (t) => 0.062 * Math.sin(t * Math.PI * 0.85 + 0.25) * (1 - t * 0.55),
        8,
        7
      );
      earGeom.scale(1, 0.6, 1);
      const ear = new THREE.Mesh(earGeom, ctx.palette.paperFace);
      registerInkMesh(ear, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + 630 + side,
      });
      headPivot.add(ear);
    }
  },

  yak_side: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const earGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * rx * 0.9, ctx.headCenterY + ry * 0.12, -0.03),
          new THREE.Vector3(side * (rx + 0.17), ctx.headCenterY - ry * 0.06, -0.02),
        ],
        (t) => 0.058 * (1 - t * 0.65),
        7,
        7
      );
      const ear = new THREE.Mesh(earGeom, ctx.palette.inkDark);
      registerInkMesh(ear, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.016,
        seed: ctx.spec.seed + 640 + side,
      });
      headPivot.add(ear);
    }
  },

  wolf_upright: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * rx * 0.48, ctx.headCenterY + ry * 0.78, 0.02);
      earGroup.rotation.z = -side * 0.14;
      earGroup.rotation.x = 0.08;

      const outerGeom = createEarGeometry({
        length: 0.25,
        width: 0.105,
        thickness: 0.055,
        curve: 0.02,
      });
      const outer = new THREE.Mesh(outerGeom, ctx.palette.inkDark);
      registerInkMesh(outer, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + 650 + side,
      });
      earGroup.add(outer);

      const innerGeom = createEarGeometry({
        length: 0.17,
        width: 0.062,
        thickness: 0.026,
        curve: 0.02,
      });
      const inner = new THREE.Mesh(innerGeom, ctx.palette.paperFace);
      inner.position.set(0, 0.02, 0.026);
      registerInkMesh(inner, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0,
        seed: ctx.spec.seed + 653 + side,
      });
      earGroup.add(inner);

      headPivot.add(earGroup);
    }
  },

  panda_round: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * rx * 0.74, ctx.headCenterY + ry * 0.68, -0.02);
      earGroup.rotation.z = -side * 0.46;

      const roundEarGeom = createEarGeometry({
        length: 0.14,
        width: 0.135,
        thickness: 0.08,
        roundTip: true,
      });
      const ear = new THREE.Mesh(roundEarGeom, ctx.palette.inkDark);
      registerInkMesh(ear, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.02,
        seed: ctx.spec.seed + 660 + side,
      });
      earGroup.add(ear);

      headPivot.add(earGroup);
    }
  },

  rabbit_tall: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * rx * 0.34, ctx.headCenterY + ry * 0.82, -0.01);
      earGroup.rotation.z = side === -1 ? 0.08 : -0.34;
      earGroup.rotation.x = side === -1 ? -0.04 : -0.14;

      const whiteLowerGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0.14, -0.01),
          new THREE.Vector3(0, 0.28, -0.025),
        ],
        (t) => 0.068 * (0.78 + 0.35 * Math.sin(t * Math.PI * 0.85)),
        10,
        8
      );
      whiteLowerGeom.scale(1, 1, 0.56);
      const whiteLower = new THREE.Mesh(whiteLowerGeom, ctx.palette.paperFace);
      registerInkMesh(whiteLower, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.02,
        seed: ctx.spec.seed + 670 + side,
      });
      earGroup.add(whiteLower);

      const blackTipGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0.26, -0.022),
          new THREE.Vector3(0, 0.34, -0.035),
          new THREE.Vector3(0, 0.41, -0.046),
        ],
        (t) => 0.062 * (1 - Math.pow(t, 1.15) * 0.92),
        8,
        8
      );
      blackTipGeom.scale(1, 1, 0.56);
      const blackTip = new THREE.Mesh(blackTipGeom, ctx.palette.inkDark);
      registerInkMesh(blackTip, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.016,
        seed: ctx.spec.seed + 673 + side,
      });
      earGroup.add(blackTip);

      const grooveGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0.04, 0.024),
          new THREE.Vector3(0, 0.22, 0.012),
        ],
        (t) => 0.022 * (1 - t * 0.35),
        6,
        6
      );
      grooveGeom.scale(1, 1, 0.35);
      const groove = new THREE.Mesh(grooveGeom, ctx.palette.inkDark);
      registerInkMesh(groove, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: ctx.spec.seed + 676 + side,
      });
      earGroup.add(groove);

      headPivot.add(earGroup);
    }
  },

  cat_wide: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * rx * 0.62, ctx.headCenterY + ry * 0.68, 0.02);
      earGroup.rotation.z = -side * 0.42;

      const outerGeom = createEarGeometry({
        length: 0.27,
        width: 0.13,
        thickness: 0.06,
        curve: -0.02,
      });
      const outer = new THREE.Mesh(outerGeom, ctx.palette.inkDark);
      registerInkMesh(outer, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + 680 + side,
      });
      earGroup.add(outer);

      const innerGeom = createEarGeometry({
        length: 0.18,
        width: 0.075,
        thickness: 0.028,
        curve: -0.01,
      });
      const inner = new THREE.Mesh(innerGeom, ctx.palette.paperFace);
      inner.position.set(0, 0.02, 0.028);
      registerInkMesh(inner, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0,
        seed: ctx.spec.seed + 683 + side,
      });
      earGroup.add(inner);

      headPivot.add(earGroup);
    }
  },

  faded_tuft: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (let i = 0; i < 7; i += 1) {
      const frac = i / 6 - 0.5;
      const tuftGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(frac * rx * 1.1, ctx.headCenterY + ry * 0.72, -0.02),
          new THREE.Vector3(frac * rx * 1.55, ctx.headCenterY + ry * (1.12 - Math.abs(frac) * 0.3), -0.06),
        ],
        (t) => 0.044 * (1 - t * 0.88),
        6,
        5
      );
      const tuft = new THREE.Mesh(tuftGeom, ctx.palette.inkDark);
      registerInkMesh(tuft, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.01,
        seed: ctx.spec.seed + 690 + i,
      });
      headPivot.add(tuft);
    }
  },

  dog_pointed: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * rx * 0.42, ctx.headCenterY + ry * 0.78, -0.02);
      earGroup.rotation.z = -side * 0.16;
      earGroup.rotation.x = 0.12;

      const outerGeom = createEarGeometry({
        length: 0.27,
        width: 0.105,
        thickness: 0.055,
        curve: 0.03,
      });
      const outer = new THREE.Mesh(outerGeom, ctx.palette.inkDark);
      registerInkMesh(outer, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + 695 + side,
      });
      earGroup.add(outer);

      const innerGeom = createEarGeometry({
        length: 0.19,
        width: 0.062,
        thickness: 0.026,
        curve: 0.03,
      });
      const inner = new THREE.Mesh(innerGeom, ctx.palette.paperFace);
      inner.position.set(0, 0.02, 0.026);
      registerInkMesh(inner, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0,
        seed: ctx.spec.seed + 698 + side,
      });
      earGroup.add(inner);

      headPivot.add(earGroup);
    }
  },
};

const HORN_BUILDERS: Record<
  SpeciesHornKind,
  (headPivot: THREE.Group, ctx: BuildContext) => void
> = {
  none: () => {},

  dragon_curved: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const pts = [
        new THREE.Vector3(side * rx * 0.42, ctx.headCenterY + ry * 0.72, 0.03),
        new THREE.Vector3(side * rx * 0.68, ctx.headCenterY + ry * 1.08, -0.03),
        new THREE.Vector3(side * rx * 0.82, ctx.headCenterY + ry * 1.38, -0.1),
        new THREE.Vector3(side * rx * 0.75, ctx.headCenterY + ry * 1.62, -0.08),
      ];
      const radiusAt = (t: number) => 0.058 * (1 - Math.pow(t, 1.15) * 0.86);
      const curve = new THREE.CatmullRomCurve3(pts);
      const hornGeom = createTaperedTubeGeometry(pts, radiusAt, 14, 8);
      const horn = new THREE.Mesh(hornGeom, ctx.palette.paperBone);
      registerInkMesh(horn, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + 710 + side,
      });
      headPivot.add(horn);
      addCurveRibRings(headPivot, curve, radiusAt, 4, 0.16, 0.72, 0.008, ctx);
    }
  },

  ram_spiral: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const pts = [
        new THREE.Vector3(side * rx * 0.34, ctx.headCenterY + ry * 0.76, 0.02),
        new THREE.Vector3(side * 0.27, ctx.headCenterY + ry * 1.14, -0.02),
        new THREE.Vector3(side * 0.47, ctx.headCenterY + ry * 0.96, -0.08),
        new THREE.Vector3(side * 0.58, ctx.headCenterY + ry * 0.38, -0.1),
        new THREE.Vector3(side * 0.54, ctx.headCenterY - ry * 0.28, -0.02),
        new THREE.Vector3(side * 0.42, ctx.headCenterY - ry * 0.5, 0.1),
        new THREE.Vector3(side * 0.32, ctx.headCenterY - ry * 0.34, 0.18),
      ];
      const radiusAt = (t: number) => 0.106 * (1 - Math.pow(t, 1.12) * 0.86);
      const curve = new THREE.CatmullRomCurve3(pts);
      const hornGeom = createTaperedTubeGeometry(pts, radiusAt, 26, 10);
      const horn = new THREE.Mesh(hornGeom, ctx.palette.paperBone);
      registerInkMesh(horn, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.022,
        seed: ctx.spec.seed + 720 + side,
      });
      headPivot.add(horn);
      addCurveRibRings(headPivot, curve, radiusAt, 9, 0.1, 0.88, 0.012, ctx);
    }
  },

  yak_wide: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const pts = [
        new THREE.Vector3(side * rx * 0.72, ctx.headCenterY + ry * 0.38, -0.01),
        new THREE.Vector3(side * 0.48, ctx.headCenterY + ry * 0.46, 0.01),
        new THREE.Vector3(side * 0.58, ctx.headCenterY + ry * 0.88, 0.03),
        new THREE.Vector3(side * 0.46, ctx.headCenterY + ry * 1.38, 0.04),
        new THREE.Vector3(side * 0.28, ctx.headCenterY + ry * 1.54, 0.04),
      ];
      const radiusAt = (t: number) => 0.088 * (1 - Math.pow(t, 1.15) * 0.86);
      const curve = new THREE.CatmullRomCurve3(pts);
      const hornGeom = createTaperedTubeGeometry(pts, radiusAt, 20, 9);
      const horn = new THREE.Mesh(hornGeom, ctx.palette.paperBone);
      registerInkMesh(horn, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.02,
        seed: ctx.spec.seed + 730 + side,
      });
      headPivot.add(horn);
      addCurveRibRings(headPivot, curve, radiusAt, 4, 0.1, 0.52, 0.01, ctx);
    }
  },

  faded_crescent: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    for (const side of [-1, 1] as const) {
      const pts = [
        new THREE.Vector3(side * rx * 0.62, ctx.headCenterY + ry * 0.48, 0),
        new THREE.Vector3(side * 0.43, ctx.headCenterY + ry * 0.72, 0.01),
        new THREE.Vector3(side * 0.46, ctx.headCenterY + ry * 1.12, 0.02),
        new THREE.Vector3(side * 0.33, ctx.headCenterY + ry * 1.44, 0.03),
        new THREE.Vector3(side * 0.2, ctx.headCenterY + ry * 1.56, 0.04),
      ];
      const radiusAt = (t: number) => 0.092 * (1 - Math.pow(t, 1.12) * 0.88);
      const curve = new THREE.CatmullRomCurve3(pts);
      const hornGeom = createTaperedTubeGeometry(pts, radiusAt, 20, 9);
      const horn = new THREE.Mesh(hornGeom, ctx.palette.paperBone);
      registerInkMesh(horn, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.022,
        seed: ctx.spec.seed + 740 + side,
      });
      headPivot.add(horn);
      addCurveRibRings(headPivot, curve, radiusAt, 6, 0.12, 0.76, 0.011, ctx);
    }
  },
};

const EYE_BUILDERS: Record<
  EyeRenderKind,
  (headPivot: THREE.Group, ctx: BuildContext) => void
> = {
  solid_dots: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    const eyeSpread = ctx.spec.snout && ctx.spec.snout.length > 0.15 ? 0.46 : 0.39;
    const relY = -ry * 0.06;
    const eyeGeom = new THREE.SphereGeometry(0.032, 10, 8);
    eyeGeom.scale(0.92, 1.14, 0.68);

    for (const side of [-1, 1] as const) {
      const ex = side * rx * eyeSpread;
      const ez = sampleHeadSurfaceZ(ctx.spec, ex, relY) + 0.008;
      const eye = new THREE.Mesh(eyeGeom, ctx.palette.eyeBlack);
      eye.position.set(ex, ctx.headCenterY + relY, ez);
      eye.rotation.y = side * 0.32;
      registerInkMesh(eye, ctx.sockets, ctx.palette, {
        role: 'eye',
        outlineThickness: 0,
        seed: ctx.spec.seed + 800 + side,
      });
      headPivot.add(eye);
    }
  },

  half_closed: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    const relY = -ry * 0.05;
    const pupilGeom = new THREE.SphereGeometry(0.036, 12, 8);
    pupilGeom.scale(1.28, 0.76, 0.65);

    const lidGeom = new THREE.BoxGeometry(0.115, 0.032, 0.038);
    const browGeom = new THREE.BoxGeometry(0.075, 0.011, 0.018);

    for (const side of [-1, 1] as const) {
      const ex = side * rx * 0.42;
      const ez = sampleHeadSurfaceZ(ctx.spec, ex, relY) + 0.01;

      const pupil = new THREE.Mesh(pupilGeom, ctx.palette.eyeBlack);
      pupil.position.set(ex, ctx.headCenterY + relY, ez);
      pupil.rotation.y = side * 0.28;
      pupil.rotation.z = -side * 0.1;
      registerInkMesh(pupil, ctx.sockets, ctx.palette, {
        role: 'eye',
        outlineThickness: 0,
        seed: ctx.spec.seed + 810 + side,
      });
      headPivot.add(pupil);

      const lid = new THREE.Mesh(lidGeom, ctx.palette.inkDark);
      lid.position.set(ex, ctx.headCenterY + relY + 0.018, ez + 0.008);
      lid.rotation.y = side * 0.28;
      lid.rotation.z = -side * 0.14;
      registerInkMesh(lid, ctx.sockets, ctx.palette, {
        role: 'facial',
        outlineThickness: 0,
        seed: ctx.spec.seed + 813 + side,
      });
      headPivot.add(lid);

      const brow = new THREE.Mesh(browGeom, ctx.palette.inkDark);
      brow.position.set(ex * 0.78, ctx.headCenterY + relY + 0.078, ez + 0.004);
      brow.rotation.y = side * 0.22;
      brow.rotation.z = side * 0.24;
      registerInkMesh(brow, ctx.sockets, ctx.palette, {
        role: 'facial',
        outlineThickness: 0,
        seed: ctx.spec.seed + 816 + side,
      });
      headPivot.add(brow);
    }
  },

  white_in_dark: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    const relY = -ry * 0.04;
    const eyeGeom = new THREE.SphereGeometry(0.028, 10, 8);

    for (const side of [-1, 1] as const) {
      const ex = side * rx * 0.36;
      const ez = sampleHeadSurfaceZ(ctx.spec, ex, relY) + 0.024;
      const eye = new THREE.Mesh(eyeGeom, ctx.palette.eyeWhite);
      eye.position.set(ex, ctx.headCenterY + relY, ez);
      registerInkMesh(eye, ctx.sockets, ctx.palette, {
        role: 'eye',
        outlineThickness: 0,
        seed: ctx.spec.seed + 820 + side,
      });
      headPivot.add(eye);
    }
  },

  panda_patches: (headPivot, ctx) => {
    const [rx, ry] = ctx.spec.headRadii;
    const relY = -ry * 0.12;

    const patchGeom = new THREE.SphereGeometry(0.082, 14, 10);
    patchGeom.scale(1.18, 0.84, 0.42);
    const glintRingGeom = new THREE.SphereGeometry(0.029, 10, 8);
    glintRingGeom.scale(1, 1, 0.5);
    const pupilGeom = new THREE.SphereGeometry(0.022, 10, 8);

    for (const side of [-1, 1] as const) {
      const ex = side * rx * 0.38;
      const ez = sampleHeadSurfaceZ(ctx.spec, ex, relY);

      const patch = new THREE.Mesh(patchGeom, ctx.palette.inkDark);
      patch.position.set(ex, ctx.headCenterY + relY, ez - 0.004);
      patch.rotation.y = side * 0.34;
      patch.rotation.z = -side * 0.38;
      registerInkMesh(patch, ctx.sockets, ctx.palette, {
        role: 'facial',
        outlineThickness: 0,
        seed: ctx.spec.seed + 830 + side,
      });
      headPivot.add(patch);

      const glint = new THREE.Mesh(glintRingGeom, ctx.palette.eyeWhite);
      glint.position.set(ex * 0.96, ctx.headCenterY + relY + 0.004, ez + 0.024);
      glint.rotation.y = side * 0.34;
      registerInkMesh(glint, ctx.sockets, ctx.palette, {
        role: 'facial',
        outlineThickness: 0,
        seed: ctx.spec.seed + 833 + side,
      });
      headPivot.add(glint);

      const pupil = new THREE.Mesh(pupilGeom, ctx.palette.eyeBlack);
      pupil.position.set(ex * 0.96, ctx.headCenterY + relY + 0.004, ez + 0.032);
      registerInkMesh(pupil, ctx.sockets, ctx.palette, {
        role: 'eye',
        outlineThickness: 0,
        seed: ctx.spec.seed + 836 + side,
      });
      headPivot.add(pupil);
    }
  },
};

const NOSE_BUILDERS: Record<
  NoseStyleKind,
  (headPivot: THREE.Group, ctx: BuildContext) => void
> = {
  none: () => {},

  tiny_dot: (headPivot, ctx) => {
    const [, ry] = ctx.spec.headRadii;
    const relY = (ctx.spec.snout?.drop ?? -0.15) * ry * 1.15;
    const nz = sampleHeadSurfaceZ(ctx.spec, 0, relY) + 0.008;
    const noseGeom = new THREE.SphereGeometry(0.02, 8, 6);
    noseGeom.scale(1.25, 0.85, 0.9);
    const nose = new THREE.Mesh(noseGeom, ctx.palette.inkDark);
    nose.position.set(0, ctx.headCenterY + relY, nz);
    registerInkMesh(nose, ctx.sockets, ctx.palette, {
      role: 'facial',
      outlineThickness: 0,
      seed: ctx.spec.seed + 840,
    });
    headPivot.add(nose);
  },

  canine_tip: (headPivot, ctx) => {
    const [, ry] = ctx.spec.headRadii;
    const relY = (ctx.spec.snout?.drop ?? -0.09) * ry * 1.05;
    const nz = sampleHeadSurfaceZ(ctx.spec, 0, relY) + 0.006;
    const noseGeom = new THREE.SphereGeometry(0.036, 10, 8);
    noseGeom.scale(1.12, 0.88, 1.05);
    const nose = new THREE.Mesh(noseGeom, ctx.palette.inkDark);
    nose.position.set(0, ctx.headCenterY + relY, nz);
    registerInkMesh(nose, ctx.sockets, ctx.palette, {
      role: 'facial',
      outlineThickness: 0,
      seed: ctx.spec.seed + 842,
    });
    headPivot.add(nose);
  },

  nostril_pair: (headPivot, ctx) => {
    const [, ry] = ctx.spec.headRadii;
    const relY = (ctx.spec.snout?.drop ?? -0.14) * ry * 1.1;
    const nostrilGeom = new THREE.SphereGeometry(0.015, 8, 6);
    nostrilGeom.scale(0.75, 1.3, 0.7);
    for (const side of [-1, 1] as const) {
      const nx = side * 0.052;
      const nz = sampleHeadSurfaceZ(ctx.spec, nx, relY) + 0.006;
      const nostril = new THREE.Mesh(nostrilGeom, ctx.palette.inkDark);
      nostril.position.set(nx, ctx.headCenterY + relY, nz);
      nostril.rotation.z = -side * 0.45;
      registerInkMesh(nostril, ctx.sockets, ctx.palette, {
        role: 'facial',
        outlineThickness: 0,
        seed: ctx.spec.seed + 844 + side,
      });
      headPivot.add(nostril);
    }
  },

  ovine_y: (headPivot, ctx) => {
    const [, ry] = ctx.spec.headRadii;
    const relY = -ry * 0.22;
    const nz = sampleHeadSurfaceZ(ctx.spec, 0, relY) + 0.008;
    const barGeom = new THREE.BoxGeometry(0.036, 0.009, 0.012);

    for (const side of [-1, 1] as const) {
      const wing = new THREE.Mesh(barGeom, ctx.palette.inkDark);
      wing.position.set(side * 0.014, ctx.headCenterY + relY + 0.012, nz);
      wing.rotation.z = side * 0.52;
      registerInkMesh(wing, ctx.sockets, ctx.palette, {
        role: 'facial',
        outlineThickness: 0,
        seed: ctx.spec.seed + 847 + side,
      });
      headPivot.add(wing);
    }

    const stemGeom = new THREE.BoxGeometry(0.009, 0.032, 0.012);
    const stem = new THREE.Mesh(stemGeom, ctx.palette.inkDark);
    stem.position.set(0, ctx.headCenterY + relY - 0.01, nz - 0.002);
    registerInkMesh(stem, ctx.sockets, ctx.palette, {
      role: 'facial',
      outlineThickness: 0,
      seed: ctx.spec.seed + 849,
    });
    headPivot.add(stem);
  },

  feline_t: (headPivot, ctx) => {
    NOSE_BUILDERS.tiny_dot(headPivot, ctx);
    const [, ry] = ctx.spec.headRadii;
    const relY = -ry * 0.28;
    const nz = sampleHeadSurfaceZ(ctx.spec, 0, relY) + 0.007;
    const mouthGeom = new THREE.BoxGeometry(0.009, 0.036, 0.012);
    const mouth = new THREE.Mesh(mouthGeom, ctx.palette.inkDark);
    mouth.position.set(0, ctx.headCenterY + relY, nz);
    registerInkMesh(mouth, ctx.sockets, ctx.palette, {
      role: 'facial',
      outlineThickness: 0,
      seed: ctx.spec.seed + 851,
    });
    headPivot.add(mouth);
  },
};

function buildHeadAssembly(ctx: BuildContext): void {
  const { headPivot } = ctx.sockets;
  const [rx, ry, rz] = ctx.spec.headRadii;
  const neckY = 0.78 * ctx.s;
  headPivot.position.set(0, neckY, 0.02 * ctx.s);

  const headGeom = createSculptedHeadGeometry({
    rx,
    ry,
    rz,
    snoutLength: ctx.spec.snout?.length ?? 0,
    snoutRadius: ctx.spec.snout?.radius ?? 0.38,
    snoutDrop: ctx.spec.snout?.drop ?? -0.12,
    cheekPuff: ctx.spec.darkBody ? 0.14 : 0.1,
  });

  const headMat = ctx.spec.darkBody ? ctx.palette.inkDark : ctx.palette.paperFace;
  const headRole = ctx.spec.darkBody ? 'ink' : 'paper';
  const headMesh = new THREE.Mesh(headGeom, headMat);
  headMesh.name = 'sculptedHead';
  headMesh.position.y = ctx.headCenterY;
  registerInkMesh(headMesh, ctx.sockets, ctx.palette, {
    role: headRole,
    outlineThickness: 0.024,
    seed: ctx.spec.seed + 1,
  });
  headPivot.add(headMesh);

  if (ctx.profile.cheekTufts === 'paper_fluff') {
    for (const side of [-1, 1] as const) {
      for (let t = 0; t < 2; t += 1) {
        const yOff = -ry * (0.14 + t * 0.22);
        const tuftGeom = createTaperedTubeGeometry(
          [
            new THREE.Vector3(side * rx * 0.85, ctx.headCenterY + yOff, 0.04),
            new THREE.Vector3(side * (rx + 0.09 - t * 0.02), ctx.headCenterY + yOff - 0.03, -0.02),
          ],
          (u) => 0.042 * (1 - u * 0.88),
          6,
          6
        );
        const tuft = new THREE.Mesh(tuftGeom, ctx.palette.paperFace);
        registerInkMesh(tuft, ctx.sockets, ctx.palette, {
          role: 'paper',
          outlineThickness: 0.014,
          seed: ctx.spec.seed + 860 + side * 3 + t,
        });
        headPivot.add(tuft);
      }
    }
  } else if (ctx.profile.cheekTufts === 'ink_shaggy') {
    for (let i = 0; i < 12; i += 1) {
      const ang = (i / 12) * Math.PI * 2;
      const sx = Math.sin(ang);
      const cz = Math.cos(ang);
      const lockGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(sx * rx * 0.88, ctx.headCenterY + ry * 0.1, cz * rz * 0.88),
          new THREE.Vector3(sx * (rx + 0.14), ctx.headCenterY - ry * 0.42, cz * (rz + 0.11)),
        ],
        (u) => 0.048 * (1 - u * 0.9),
        6,
        6
      );
      const lock = new THREE.Mesh(lockGeom, ctx.palette.inkDark);
      registerInkMesh(lock, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.012,
        seed: ctx.spec.seed + 870 + i,
      });
      headPivot.add(lock);
    }
  }

  if (ctx.profile.crownTufts && !ctx.spec.darkBody) {
    for (let c = -1; c <= 1; c += 1) {
      const crownGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(c * 0.06, ctx.headCenterY + ry * 0.86, 0.04),
          new THREE.Vector3(c * 0.1, ctx.headCenterY + ry * 1.08, -0.04),
        ],
        (u) => 0.038 * (1 - u * 0.86),
        6,
        6
      );
      const crown = new THREE.Mesh(crownGeom, ctx.palette.paperFace);
      registerInkMesh(crown, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.014,
        seed: ctx.spec.seed + 885 + c,
      });
      headPivot.add(crown);
    }
  }

  if (ctx.spec.shaggyBangs) {
    const bangOffsets = [-0.24, -0.16, -0.07, 0, 0.08, 0.17, 0.25];
    for (let b = 0; b < bangOffsets.length; b += 1) {
      const bx = bangOffsets[b];
      const isCenter = Math.abs(bx) < 0.18;
      const len = isCenter ? 0.34 + (b % 2) * 0.05 : 0.26;
      const sway = (b % 2 === 0 ? -1 : 1) * 0.035;
      const bangGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(bx * 0.72, ctx.headCenterY + ry * 0.86, rz * 0.32),
          new THREE.Vector3(bx + sway * 0.5, ctx.headCenterY + ry * 0.44, rz * 0.96),
          new THREE.Vector3(bx + sway, ctx.headCenterY + ry * 0.86 - len, rz * 1.04),
        ],
        (t) => 0.046 * (1 - Math.pow(t, 1.2) * 0.88),
        8,
        6
      );
      const isDarkUnder = b === 1 || b === 5;
      const bang = new THREE.Mesh(
        bangGeom,
        isDarkUnder ? ctx.palette.inkDark : ctx.palette.paperFace
      );
      registerInkMesh(bang, ctx.sockets, ctx.palette, {
        role: isDarkUnder ? 'ink' : 'paper',
        outlineThickness: 0.014,
        seed: ctx.spec.seed + 890 + b,
      });
      headPivot.add(bang);
    }
  }

  if (ctx.spec.beard) {
    const mainBeardGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, ctx.headCenterY - ry * 0.58, rz * 0.54),
        new THREE.Vector3(0, ctx.headCenterY - ry * 1.15, rz * 0.62),
        new THREE.Vector3(0.01, ctx.headCenterY - ry * 1.78, rz * 0.52),
      ],
      (t) => 0.115 * (1 - Math.pow(t, 1.1) * 0.9),
      10,
      8
    );
    const mainBeard = new THREE.Mesh(mainBeardGeom, ctx.palette.paperFace);
    registerInkMesh(mainBeard, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: ctx.spec.seed + 905,
    });
    headPivot.add(mainBeard);

    for (const side of [-1, 1] as const) {
      const sideBeardGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.08, ctx.headCenterY - ry * 0.55, rz * 0.48),
          new THREE.Vector3(side * 0.1, ctx.headCenterY - ry * 1.32, rz * 0.46),
        ],
        (t) => 0.052 * (1 - t * 0.88),
        7,
        6
      );
      const sideBeard = new THREE.Mesh(sideBeardGeom, ctx.palette.paperFace);
      registerInkMesh(sideBeard, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.014,
        seed: ctx.spec.seed + 907 + side,
      });
      headPivot.add(sideBeard);
    }
  }

  if (ctx.spec.hasHood) {
    const hoodRadius = Math.max(rx, ry, rz) * 1.12;
    const hoodGeom = createHoodGeometry({
      radius: hoodRadius,
      pointBack: -0.32,
      pointUp: 0.13,
      seed: ctx.spec.seed,
    });
    const hood = new THREE.Mesh(hoodGeom, ctx.palette.inkCloth);
    hood.name = 'hood';
    hood.position.set(0, ctx.headCenterY + 0.01, -0.025);
    registerInkMesh(hood, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.024,
      seed: ctx.spec.seed + 910,
    });
    headPivot.add(hood);
  }

  if (ctx.spec.beak) {
    const relY = -ry * 0.12;
    const bz = sampleHeadSurfaceZ(ctx.spec, 0, relY);
    const upperBeakGeom = new THREE.ConeGeometry(0.044, 0.088, 4);
    upperBeakGeom.rotateY(Math.PI * 0.25);
    upperBeakGeom.rotateX(Math.PI * 0.5);
    upperBeakGeom.scale(1.15, 0.72, 1);
    const upperBeak = new THREE.Mesh(upperBeakGeom, ctx.palette.inkDark);
    upperBeak.position.set(0, ctx.headCenterY + relY, bz + 0.028);
    registerInkMesh(upperBeak, ctx.sockets, ctx.palette, {
      role: 'facial',
      outlineThickness: 0.006,
      seed: ctx.spec.seed + 915,
    });
    headPivot.add(upperBeak);
  }

  EYE_BUILDERS[ctx.spec.eyeKind](headPivot, ctx);
  NOSE_BUILDERS[ctx.profile.noseStyle](headPivot, ctx);

  if (ctx.profile.whiskers) {
    for (const side of [-1, 1] as const) {
      for (let w = 0; w < 2; w += 1) {
        const wy = -ry * (0.16 + w * 0.1);
        const whiskerGeom = createTaperedTubeGeometry(
          [
            new THREE.Vector3(side * rx * 0.72, ctx.headCenterY + wy, rz * 0.52),
            new THREE.Vector3(side * (rx + 0.13), ctx.headCenterY + wy - 0.015 * (w + 1), rz * 0.36),
          ],
          (t) => 0.008 * (1 - t * 0.75),
          5,
          4
        );
        const whisker = new THREE.Mesh(whiskerGeom, ctx.palette.inkDark);
        registerInkMesh(whisker, ctx.sockets, ctx.palette, {
          role: 'facial',
          outlineThickness: 0,
          seed: ctx.spec.seed + 920 + side * 2 + w,
        });
        headPivot.add(whisker);
      }
    }
  }

  EAR_BUILDERS[ctx.spec.earKind](headPivot, ctx);
  HORN_BUILDERS[ctx.spec.hornKind](headPivot, ctx);
}

function buildGripPaw(propPivot: THREE.Group, ctx: BuildContext): void {
  const mat =
    ctx.profile.gripPaw === 'paper_paw' ? ctx.palette.paperFace : ctx.palette.inkDark;
  const role = ctx.profile.gripPaw === 'paper_paw' ? 'paper' : 'ink';
  const pawGeom = new THREE.SphereGeometry(0.052, 10, 8);
  pawGeom.scale(1.05, 0.88, 1.15);
  const paw = new THREE.Mesh(pawGeom, mat);
  registerInkMesh(paw, ctx.sockets, ctx.palette, {
    role,
    outlineThickness: 0.016,
    seed: ctx.spec.seed + 930,
  });
  propPivot.add(paw);
}

function buildGnarledStaffShaft(
  parent: THREE.Object3D,
  bottomY: number,
  topY: number,
  baseRadius: number,
  crookAmount: number,
  ctx: BuildContext
): THREE.CatmullRomCurve3 {
  const span = topY - bottomY;
  const pts = [
    new THREE.Vector3(0, bottomY, 0),
    new THREE.Vector3(crookAmount * 0.4, bottomY + span * 0.28, crookAmount * 0.2),
    new THREE.Vector3(-crookAmount * 0.55, bottomY + span * 0.58, 0.01),
    new THREE.Vector3(crookAmount * 0.65, bottomY + span * 0.84, -0.01),
    new THREE.Vector3(0, topY, 0),
  ];
  const shaftGeom = createTaperedTubeGeometry(
    pts,
    (t) => baseRadius * (0.78 + t * 0.36 + Math.sin(t * Math.PI * 3) * 0.08),
    20,
    8
  );
  const shaft = new THREE.Mesh(shaftGeom, ctx.palette.dryBrushWood);
  registerInkMesh(shaft, ctx.sockets, ctx.palette, {
    role: 'ink',
    outlineThickness: 0.018,
    seed: ctx.spec.seed + 940,
  });
  parent.add(shaft);
  return new THREE.CatmullRomCurve3(pts);
}

function addCordWrapSleeve(
  parent: THREE.Object3D,
  centerY: number,
  radius: number,
  turns: number,
  ctx: BuildContext
): void {
  for (let i = 0; i < turns; i += 1) {
    const wrapGeom = new THREE.TorusGeometry(radius, 0.011, 5, 12);
    wrapGeom.rotateX(Math.PI * 0.5 + (i % 2 === 0 ? 0.14 : -0.14));
    const wrap = new THREE.Mesh(wrapGeom, ctx.palette.inkDark);
    wrap.position.y = centerY + (i - (turns - 1) * 0.5) * 0.022;
    registerInkMesh(wrap, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 950 + i,
    });
    parent.add(wrap);
  }
}

const PROP_BUILDERS: Record<
  SignaturePropKind,
  (propPivot: THREE.Group, bottomY: number, ctx: BuildContext) => void
> = {
  none: () => {},

  bell_staff: (propPivot, bottomY, ctx) => {
    buildGripPaw(propPivot, ctx);
    const staffGroup = new THREE.Group();
    staffGroup.rotation.z = 0.07;

    const topY = 1.12 * ctx.s;
    buildGnarledStaffShaft(staffGroup, bottomY, topY, 0.026, 0.032, ctx);

    const knobGeom = new THREE.SphereGeometry(0.048, 12, 10);
    knobGeom.scale(0.85, 1.45, 0.85);
    const knob = new THREE.Mesh(knobGeom, ctx.palette.dryBrushWood);
    knob.position.set(-0.01, topY + 0.03, 0);
    registerInkMesh(knob, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 1001,
    });
    staffGroup.add(knob);

    const tieY = topY - 0.14;
    addCordWrapSleeve(staffGroup, tieY, 0.034, 4, ctx);

    const cordArmGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, tieY, 0),
        new THREE.Vector3(-0.08, tieY - 0.03, 0.03),
        new THREE.Vector3(-0.12, tieY - 0.1, 0.04),
      ],
      () => 0.011,
      8,
      5
    );
    const cordArm = new THREE.Mesh(cordArmGeom, ctx.palette.inkDark);
    registerInkMesh(cordArm, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1002,
    });
    staffGroup.add(cordArm);

    const bellGroup = new THREE.Group();
    bellGroup.position.set(-0.12, tieY - 0.22, 0.04);

    const bellProfile = [
      new THREE.Vector2(0.002, 0.115),
      new THREE.Vector2(0.028, 0.108),
      new THREE.Vector2(0.046, 0.078),
      new THREE.Vector2(0.054, 0.032),
      new THREE.Vector2(0.08, 0.004),
      new THREE.Vector2(0.078, 0),
      new THREE.Vector2(0.002, 0.004),
    ];
    const bellGeom = new THREE.LatheGeometry(bellProfile, 16);
    const bell = new THREE.Mesh(bellGeom, ctx.palette.inkDark);
    registerInkMesh(bell, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.014,
      seed: ctx.spec.seed + 1003,
    });
    bellGroup.add(bell);

    const rimBandGeom = new THREE.TorusGeometry(0.074, 0.007, 6, 16);
    rimBandGeom.rotateX(Math.PI * 0.5);
    const rimBand = new THREE.Mesh(rimBandGeom, ctx.palette.paperBone);
    rimBand.position.y = 0.012;
    registerInkMesh(rimBand, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1004,
    });
    bellGroup.add(rimBand);

    const clapperGeom = new THREE.SphereGeometry(0.02, 10, 8);
    const clapper = new THREE.Mesh(clapperGeom, ctx.palette.inkDark);
    clapper.position.y = -0.012;
    registerInkMesh(clapper, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1005,
    });
    bellGroup.add(clapper);

    const threadGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, -0.02, 0),
        new THREE.Vector3(-0.012, -0.095, 0.01),
      ],
      () => 0.005,
      5,
      4
    );
    const thread = new THREE.Mesh(threadGeom, ctx.palette.inkDark);
    registerInkMesh(thread, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1006,
    });
    bellGroup.add(thread);

    staffGroup.add(bellGroup);
    propPivot.add(staffGroup);
  },

  feather_staff: (propPivot, bottomY, ctx) => {
    buildGripPaw(propPivot, ctx);
    const staffGroup = new THREE.Group();
    staffGroup.rotation.z = 0.06;

    const topY = 0.96 * ctx.s;
    buildGnarledStaffShaft(staffGroup, bottomY, topY, 0.024, 0.028, ctx);
    addCordWrapSleeve(staffGroup, topY - 0.06, 0.032, 5, ctx);

    const stoneGeom = new THREE.OctahedronGeometry(0.072, 1);
    stoneGeom.scale(0.82, 1.38, 0.72);
    const stone = new THREE.Mesh(stoneGeom, ctx.palette.paperBone);
    stone.position.set(-0.015, topY + 0.06, 0.01);
    stone.rotation.z = 0.18;
    registerInkMesh(stone, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: ctx.spec.seed + 1010,
    });
    staffGroup.add(stone);

    const featherGroup = new THREE.Group();
    featherGroup.position.set(0.01, topY - 0.04, 0);
    featherGroup.rotation.z = -0.78;

    const quillPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.02, 0.22, 0.01),
      new THREE.Vector3(0.06, 0.46, 0.02),
    ];
    const quillGeom = createTaperedTubeGeometry(
      quillPts,
      (t) => 0.013 * (1 - t * 0.75),
      10,
      6
    );
    const quill = new THREE.Mesh(quillGeom, ctx.palette.inkDark);
    registerInkMesh(quill, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1011,
    });
    featherGroup.add(quill);

    for (let b = 0; b < 7; b += 1) {
      const frac = b / 6;
      const yBase = 0.09 + frac * 0.32;
      const barbLen = 0.13 * Math.sin(frac * Math.PI * 0.85 + 0.3);
      for (const bSide of [-1, 1] as const) {
        const barbGeom = createTaperedTubeGeometry(
          [
            new THREE.Vector3(frac * 0.045, yBase, 0),
            new THREE.Vector3(frac * 0.055 + bSide * barbLen, yBase + 0.085, 0.01),
          ],
          (t) => 0.024 * (1 - t * 0.85),
          5,
          5
        );
        barbGeom.scale(1, 1, 0.35);
        const isLightVane = b < 3 && bSide === 1;
        const barb = new THREE.Mesh(
          barbGeom,
          isLightVane ? ctx.palette.paperCloth : ctx.palette.inkDark
        );
        registerInkMesh(barb, ctx.sockets, ctx.palette, {
          role: isLightVane ? 'paper' : 'ink',
          outlineThickness: 0.008,
          seed: ctx.spec.seed + 1013 + b * 2 + bSide,
        });
        featherGroup.add(barb);
      }
    }

    staffGroup.add(featherGroup);
    propPivot.add(staffGroup);
  },

  orb_staff: (propPivot, bottomY, ctx) => {
    buildGripPaw(propPivot, ctx);
    const staffGroup = new THREE.Group();
    staffGroup.rotation.z = 0.05;

    const topY = 0.94 * ctx.s;
    buildGnarledStaffShaft(staffGroup, bottomY, topY, 0.025, 0.022, ctx);
    addCordWrapSleeve(staffGroup, topY - 0.04, 0.034, 4, ctx);

    const orbCenterY = topY + 0.135;
    for (const side of [-1, 1] as const) {
      const prongGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, topY, 0),
          new THREE.Vector3(side * 0.105, orbCenterY - 0.04, 0),
          new THREE.Vector3(side * 0.118, orbCenterY + 0.055, 0),
          new THREE.Vector3(side * 0.065, orbCenterY + 0.115, 0),
        ],
        (t) => 0.022 * (1 - t * 0.65),
        10,
        6
      );
      const prong = new THREE.Mesh(prongGeom, ctx.palette.dryBrushWood);
      registerInkMesh(prong, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.012,
        seed: ctx.spec.seed + 1030 + side,
      });
      staffGroup.add(prong);
    }

    const orbGeom = new THREE.SphereGeometry(0.102, 20, 16);
    const orb = new THREE.Mesh(orbGeom, ctx.palette.paperBone);
    orb.position.set(0, orbCenterY, 0);
    registerInkMesh(orb, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.024,
      seed: ctx.spec.seed + 1033,
    });
    staffGroup.add(orb);

    propPivot.add(staffGroup);
  },

  skull_staff: (propPivot, bottomY, ctx) => {
    buildGripPaw(propPivot, ctx);
    const staffGroup = new THREE.Group();
    staffGroup.rotation.z = 0.05;

    const topY = 0.98 * ctx.s;
    buildGnarledStaffShaft(staffGroup, bottomY, topY, 0.027, 0.03, ctx);
    addCordWrapSleeve(staffGroup, topY - 0.06, 0.038, 5, ctx);

    const charmCordGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.03, topY - 0.09, 0.01),
        new THREE.Vector3(-0.07, topY - 0.28, 0.02),
      ],
      () => 0.007,
      6,
      5
    );
    const charmCord = new THREE.Mesh(charmCordGeom, ctx.palette.inkDark);
    registerInkMesh(charmCord, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1040,
    });
    staffGroup.add(charmCord);

    const featherTagGeom = new THREE.ConeGeometry(0.02, 0.09, 5);
    featherTagGeom.rotateX(Math.PI);
    const featherTag = new THREE.Mesh(featherTagGeom, ctx.palette.paperBone);
    featherTag.position.set(-0.07, topY - 0.31, 0.02);
    registerInkMesh(featherTag, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.01,
      seed: ctx.spec.seed + 1041,
    });
    staffGroup.add(featherTag);

    const skullGroup = new THREE.Group();
    skullGroup.position.set(0, topY + 0.11, 0.02);
    skullGroup.rotation.x = 0.14;

    const craniumGeom = new THREE.SphereGeometry(0.096, 16, 12);
    craniumGeom.scale(0.96, 0.88, 1.05);
    const cranium = new THREE.Mesh(craniumGeom, ctx.palette.paperBone);
    registerInkMesh(cranium, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 1042,
    });
    skullGroup.add(cranium);

    const snoutGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0.01, 0.03),
        new THREE.Vector3(0, -0.055, 0.09),
        new THREE.Vector3(0, -0.135, 0.125),
      ],
      (t) => 0.068 * (1 - t * 0.64),
      8,
      8
    );
    const snout = new THREE.Mesh(snoutGeom, ctx.palette.paperBone);
    registerInkMesh(snout, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: ctx.spec.seed + 1043,
    });
    skullGroup.add(snout);

    const socketGeom = new THREE.SphereGeometry(0.028, 10, 8);
    socketGeom.scale(0.85, 1.1, 0.65);
    for (const side of [-1, 1] as const) {
      const eyeSocket = new THREE.Mesh(socketGeom, ctx.palette.inkDark);
      eyeSocket.position.set(side * 0.058, 0.004, 0.068);
      eyeSocket.rotation.y = side * 0.42;
      registerInkMesh(eyeSocket, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: ctx.spec.seed + 1044 + side,
      });
      skullGroup.add(eyeSocket);

      const miniHornGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.06, 0.065, -0.01),
          new THREE.Vector3(side * 0.135, 0.05, -0.04),
          new THREE.Vector3(side * 0.155, -0.02, -0.03),
        ],
        (t) => 0.028 * (1 - t * 0.85),
        8,
        6
      );
      const miniHorn = new THREE.Mesh(miniHornGeom, ctx.palette.paperBone);
      registerInkMesh(miniHorn, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.014,
        seed: ctx.spec.seed + 1047 + side,
      });
      skullGroup.add(miniHorn);
    }

    const nasalSlitGeom = new THREE.BoxGeometry(0.014, 0.038, 0.018);
    const nasalSlit = new THREE.Mesh(nasalSlitGeom, ctx.palette.inkDark);
    nasalSlit.position.set(0, -0.095, 0.122);
    nasalSlit.rotation.x = -0.35;
    registerInkMesh(nasalSlit, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1050,
    });
    skullGroup.add(nasalSlit);

    staffGroup.add(skullGroup);
    propPivot.add(staffGroup);
  },

  merchant_stick: (propPivot, bottomY, ctx) => {
    const stickGroup = new THREE.Group();
    stickGroup.rotation.z = -0.05;

    const topY = 0.56 * ctx.s;
    buildGnarledStaffShaft(stickGroup, bottomY, topY, 0.024, 0.022, ctx);
    addCordWrapSleeve(stickGroup, topY - 0.03, 0.032, 3, ctx);

    for (const side of [-1, 1] as const) {
      const forkGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, topY - 0.01, 0),
          new THREE.Vector3(side * 0.048, topY + 0.085, side * 0.01),
        ],
        (t) => 0.02 * (1 - t * 0.45),
        6,
        6
      );
      const fork = new THREE.Mesh(forkGeom, ctx.palette.dryBrushWood);
      registerInkMesh(fork, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0.014,
        seed: ctx.spec.seed + 1060 + side,
      });
      stickGroup.add(fork);
    }

    const cordGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0.02, topY - 0.04, 0),
        new THREE.Vector3(0.065, topY - 0.14, 0.02),
      ],
      () => 0.008,
      5,
      5
    );
    const cord = new THREE.Mesh(cordGeom, ctx.palette.inkDark);
    registerInkMesh(cord, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1063,
    });
    stickGroup.add(cord);

    const baubleGeom = new THREE.SphereGeometry(0.038, 12, 10);
    const bauble = new THREE.Mesh(baubleGeom, ctx.palette.paperBone);
    bauble.position.set(0.068, topY - 0.17, 0.02);
    registerInkMesh(bauble, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 1064,
    });
    stickGroup.add(bauble);

    const seamGeom = new THREE.TorusGeometry(0.038, 0.006, 5, 12);
    seamGeom.rotateX(Math.PI * 0.4);
    const seam = new THREE.Mesh(seamGeom, ctx.palette.inkDark);
    seam.position.copy(bauble.position);
    registerInkMesh(seam, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1065,
    });
    stickGroup.add(seam);

    propPivot.add(stickGroup);
  },

  plain_staff: (propPivot, bottomY, ctx) => {
    buildGripPaw(propPivot, ctx);
    const staffGroup = new THREE.Group();
    staffGroup.rotation.z = -0.04;

    const topY = 1.08 * ctx.s;
    buildGnarledStaffShaft(staffGroup, bottomY, topY, 0.026, 0.018, ctx);

    const tipGeom = new THREE.ConeGeometry(0.034, 0.095, 7);
    const tip = new THREE.Mesh(tipGeom, ctx.palette.dryBrushWood);
    tip.position.y = topY + 0.04;
    registerInkMesh(tip, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 1070,
    });
    staffGroup.add(tip);

    addCordWrapSleeve(staffGroup, 0.02, 0.032, 4, ctx);
    propPivot.add(staffGroup);
  },

  bamboo_staff: (propPivot, bottomY, ctx) => {
    buildGripPaw(propPivot, ctx);
    const staffGroup = new THREE.Group();
    staffGroup.rotation.z = -0.02;

    const topY = 1.08 * ctx.s;
    const totalLen = topY - bottomY;
    const segments = 6;
    const segLen = totalLen / segments;

    for (let i = 0; i < segments; i += 1) {
      const segY = bottomY + (i + 0.5) * segLen;
      const r = 0.028 + i * 0.0012;
      const segGeom = new THREE.CylinderGeometry(r * 0.96, r, segLen * 0.94, 12);
      const seg = new THREE.Mesh(segGeom, ctx.palette.paperBone);
      seg.position.y = segY;
      registerInkMesh(seg, ctx.sockets, ctx.palette, {
        role: 'paper',
        outlineThickness: 0.018,
        seed: ctx.spec.seed + 1080 + i,
      });
      staffGroup.add(seg);

      if (i > 0) {
        const jointY = bottomY + i * segLen;
        for (const offset of [-0.009, 0.009]) {
          const nodeGeom = new THREE.TorusGeometry(r * 1.16, 0.008, 6, 14);
          nodeGeom.rotateX(Math.PI * 0.5);
          const node = new THREE.Mesh(nodeGeom, ctx.palette.inkDark);
          node.position.y = jointY + offset;
          registerInkMesh(node, ctx.sockets, ctx.palette, {
            role: 'ink',
            outlineThickness: 0,
            seed: ctx.spec.seed + 1090 + i * 2 + Math.sign(offset),
          });
          staffGroup.add(node);
        }
      }
    }

    const wrapY = topY - segLen * 1.15;
    addCordWrapSleeve(staffGroup, wrapY, 0.038, 5, ctx);

    const cordGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0.03, wrapY, 0),
        new THREE.Vector3(0.085, wrapY - 0.14, 0.02),
      ],
      () => 0.008,
      6,
      5
    );
    const cord = new THREE.Mesh(cordGeom, ctx.palette.inkDark);
    registerInkMesh(cord, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1102,
    });
    staffGroup.add(cord);

    const beadGeom = new THREE.SphereGeometry(0.024, 10, 8);
    const bead = new THREE.Mesh(beadGeom, ctx.palette.paperBone);
    bead.position.set(0.086, wrapY - 0.15, 0.02);
    registerInkMesh(bead, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.012,
      seed: ctx.spec.seed + 1103,
    });
    staffGroup.add(bead);

    const tasselGeom = new THREE.ConeGeometry(0.028, 0.12, 10);
    const tassel = new THREE.Mesh(tasselGeom, ctx.palette.paperCloth);
    tassel.position.set(0.088, wrapY - 0.22, 0.02);
    registerInkMesh(tassel, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.014,
      seed: ctx.spec.seed + 1104,
    });
    staffGroup.add(tassel);

    propPivot.add(staffGroup);
  },

  lantern_staff: (propPivot, bottomY, ctx) => {
    const staffGroup = new THREE.Group();
    staffGroup.rotation.z = 0.08;
    staffGroup.rotation.x = -0.06;

    const forkY = 0.78 * ctx.s;
    buildGnarledStaffShaft(staffGroup, bottomY, forkY, 0.025, 0.03, ctx);

    const shortProngGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, forkY - 0.02, 0),
        new THREE.Vector3(0.06, forkY + 0.14, 0.01),
      ],
      (t) => 0.02 * (1 - t * 0.45),
      6,
      6
    );
    const shortProng = new THREE.Mesh(shortProngGeom, ctx.palette.dryBrushWood);
    registerInkMesh(shortProng, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.014,
      seed: ctx.spec.seed + 1110,
    });
    staffGroup.add(shortProng);

    const lanternHookX = -0.17;
    const lanternHookY = forkY + 0.18;
    const longArmGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, forkY - 0.02, 0),
        new THREE.Vector3(-0.09, forkY + 0.12, -0.02),
        new THREE.Vector3(lanternHookX - 0.03, lanternHookY + 0.04, -0.03),
      ],
      (t) => 0.023 * (1 - t * 0.42),
      9,
      6
    );
    const longArm = new THREE.Mesh(longArmGeom, ctx.palette.dryBrushWood);
    registerInkMesh(longArm, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: ctx.spec.seed + 1111,
    });
    staffGroup.add(longArm);

    for (let c = 0; c < 2; c += 1) {
      const linkGeom = new THREE.TorusGeometry(0.018, 0.005, 5, 10);
      if (c === 1) linkGeom.rotateY(Math.PI * 0.5);
      const link = new THREE.Mesh(linkGeom, ctx.palette.inkDark);
      link.position.set(lanternHookX, lanternHookY - 0.025 - c * 0.028, -0.025);
      registerInkMesh(link, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: ctx.spec.seed + 1112 + c,
      });
      staffGroup.add(link);
    }

    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(lanternHookX, lanternHookY - 0.18, -0.025);

    const roofGeom = new THREE.ConeGeometry(0.115, 0.068, 6);
    const roof = new THREE.Mesh(roofGeom, ctx.palette.inkDark);
    roof.position.y = 0.095;
    registerInkMesh(roof, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.012,
      seed: ctx.spec.seed + 1115,
    });
    lanternGroup.add(roof);

    const baseTrayGeom = new THREE.CylinderGeometry(0.086, 0.072, 0.026, 6);
    const baseTray = new THREE.Mesh(baseTrayGeom, ctx.palette.inkDark);
    baseTray.position.y = -0.082;
    registerInkMesh(baseTray, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0.012,
      seed: ctx.spec.seed + 1116,
    });
    lanternGroup.add(baseTray);

    const paperCoreGeom = new THREE.CylinderGeometry(0.066, 0.062, 0.145, 6);
    const paperCore = new THREE.Mesh(paperCoreGeom, ctx.palette.paperFace);
    registerInkMesh(paperCore, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1117,
    });
    lanternGroup.add(paperCore);

    const strutGeom = new THREE.CylinderGeometry(0.007, 0.007, 0.155, 5);
    for (let k = 0; k < 6; k += 1) {
      const ang = (k / 6) * Math.PI * 2;
      const strut = new THREE.Mesh(strutGeom, ctx.palette.inkDark);
      strut.position.set(Math.cos(ang) * 0.08, 0, Math.sin(ang) * 0.08);
      registerInkMesh(strut, ctx.sockets, ctx.palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: ctx.spec.seed + 1118 + k,
      });
      lanternGroup.add(strut);
    }

    staffGroup.add(lanternGroup);
    propPivot.add(staffGroup);
  },

  crescent_staff: (propPivot, bottomY, ctx) => {
    buildGripPaw(propPivot, ctx);
    const staffGroup = new THREE.Group();
    staffGroup.rotation.z = 0.08;

    const topY = 0.96 * ctx.s;
    buildGnarledStaffShaft(staffGroup, bottomY, topY, 0.024, 0.022, ctx);
    addCordWrapSleeve(staffGroup, topY - 0.07, 0.033, 7, ctx);

    const crescentPts: THREE.Vector3[] = [];
    const arcSteps = 10;
    const moonR = 0.105;
    const moonCenterY = topY + 0.115;
    for (let i = 0; i <= arcSteps; i += 1) {
      const frac = i / arcSteps;
      const ang = Math.PI * 0.42 + frac * Math.PI * 1.44;
      crescentPts.push(
        new THREE.Vector3(
          Math.cos(ang) * moonR,
          moonCenterY + Math.sin(ang) * moonR,
          0
        )
      );
    }
    const crescentGeom = createTaperedTubeGeometry(
      crescentPts,
      (t) => 0.004 + 0.036 * Math.pow(Math.sin(t * Math.PI), 0.72),
      18,
      8
    );
    const crescent = new THREE.Mesh(crescentGeom, ctx.palette.paperBone);
    registerInkMesh(crescent, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: ctx.spec.seed + 1130,
    });
    staffGroup.add(crescent);

    const topTip = crescentPts[0];
    const finialStar = createFivePointStarGroup(
      0.032,
      0.012,
      ctx.palette.inkDark,
      'ink',
      0,
      ctx
    );
    finialStar.position.set(topTip.x - 0.008, topTip.y + 0.032, 0);
    staffGroup.add(finialStar);

    const dangleCordGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.07, moonCenterY - 0.08, 0),
        new THREE.Vector3(-0.075, moonCenterY - 0.34, 0.01),
      ],
      () => 0.006,
      5,
      4
    );
    const dangleCord = new THREE.Mesh(dangleCordGeom, ctx.palette.inkDark);
    registerInkMesh(dangleCord, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1132,
    });
    staffGroup.add(dangleCord);

    const dangleStar = createFivePointStarGroup(
      0.036,
      0.014,
      ctx.palette.paperBone,
      'paper',
      0.008,
      ctx
    );
    dangleStar.position.set(-0.075, moonCenterY - 0.36, 0.01);
    staffGroup.add(dangleStar);

    propPivot.add(staffGroup);
  },

  wrapped_staff: (propPivot, bottomY, ctx) => {
    buildGripPaw(propPivot, ctx);
    const staffGroup = new THREE.Group();
    staffGroup.rotation.z = -0.04;

    const topY = 0.98 * ctx.s;
    buildGnarledStaffShaft(staffGroup, bottomY, topY, 0.026, 0.028, ctx);
    addCordWrapSleeve(staffGroup, topY - 0.04, 0.035, 5, ctx);

    const bulbGeom = new THREE.SphereGeometry(0.064, 14, 12);
    bulbGeom.scale(0.88, 1.32, 0.88);
    const bulb = new THREE.Mesh(bulbGeom, ctx.palette.paperCloth);
    bulb.position.y = topY + 0.075;
    registerInkMesh(bulb, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: ctx.spec.seed + 1140,
    });
    staffGroup.add(bulb);

    const tagCordGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0.03, topY - 0.04, 0),
        new THREE.Vector3(0.11, topY - 0.13, 0.02),
      ],
      () => 0.007,
      5,
      4
    );
    const tagCord = new THREE.Mesh(tagCordGeom, ctx.palette.inkDark);
    registerInkMesh(tagCord, ctx.sockets, ctx.palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: ctx.spec.seed + 1141,
    });
    staffGroup.add(tagCord);

    const tagGeom = new THREE.OctahedronGeometry(0.034, 0);
    tagGeom.scale(0.75, 1.25, 0.22);
    const tag = new THREE.Mesh(tagGeom, ctx.palette.paperFace);
    tag.position.set(0.125, topY - 0.16, 0.02);
    tag.rotation.z = -0.25;
    registerInkMesh(tag, ctx.sockets, ctx.palette, {
      role: 'paper',
      outlineThickness: 0.012,
      seed: ctx.spec.seed + 1142,
    });
    staffGroup.add(tag);

    propPivot.add(staffGroup);
  },
};

export function buildTravelerModel(
  travelerId: TravelerId,
  palette: SumiPalette,
  options?: BuildModelOptions
): BuiltInkModel {
  const spec = TRAVELER_MODEL_SPECS[travelerId];
  const profile = TRAVELER_ANATOMY_PROFILES[travelerId];
  const rng = createDeterministicRng(spec.seed);

  const root = new THREE.Group();
  root.name = `traveler_${spec.id}`;

  const sockets = createEmptyRigSockets(root);

  const ground = createDryBrushGroundNode(palette, sockets, 0.72, 3, spec.seed + 19);
  root.add(ground);

  const yawPivot = new THREE.Group();
  yawPivot.name = 'yawPivot';
  yawPivot.rotation.y = spec.facingYaw;
  root.add(yawPivot);
  yawPivot.add(sockets.bodyPivot);

  const s = spec.heightScale;
  const bw = spec.bodyWidth;
  const shoulderY = 0.76 * s;
  const headCenterY = spec.headRadii[1] * 0.82;

  const ctx: BuildContext = {
    spec,
    profile,
    palette,
    sockets,
    options,
    rng,
    s,
    bw,
    headCenterY,
    shoulderY,
  };

  FOOTWEAR_BUILDERS[profile.footwear](sockets.bodyPivot, ctx);

  const cloakPivot = new THREE.Group();
  cloakPivot.name = 'cloakPivot';
  cloakPivot.position.set(0, shoulderY, 0);
  sockets.bodyPivot.add(cloakPivot);
  sockets.cloakPivot = cloakPivot;
  GARMENT_BUILDERS[profile.garmentStyle](cloakPivot, ctx);

  COLLAR_BUILDERS[profile.collarStyle](sockets.bodyPivot, ctx);
  if (spec.starClasp) {
    buildStarClasp(sockets.bodyPivot, ctx);
  }

  BACK_GEAR_BUILDERS[spec.backGear](sockets.bodyPivot, ctx);

  const tailPivot = new THREE.Group();
  tailPivot.name = 'tailPivot';
  tailPivot.position.set(0, 0.28 * s, -0.18 * bw);
  sockets.bodyPivot.add(tailPivot);
  sockets.tailPivot = tailPivot;
  TAIL_BUILDERS[spec.tailKind](tailPivot, ctx);

  buildHeadAssembly(ctx);

  const [anchorX, anchorY, anchorZ] = profile.propAnchor;
  const propPivot = new THREE.Group();
  propPivot.name = 'propPivot';
  propPivot.position.set(anchorX * bw, anchorY * s, anchorZ);
  sockets.bodyPivot.add(propPivot);
  sockets.propPivot = propPivot;

  const bottomLocalY = -anchorY * s + 0.025;
  PROP_BUILDERS[spec.propKind](propPivot, bottomLocalY, ctx);

  root.updateMatrixWorld(true);
  const stats = computeObjectMeshStats(root);

  return {
    id: spec.id,
    kind: spec.kind,
    name: spec.name,
    subtitle: spec.subtitle,
    root,
    sockets,
    stats,
  };
}
