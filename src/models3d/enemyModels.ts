import * as THREE from 'three';
import type { EnemyArtId, TravelerId } from '../types/game';
import {
  computeObjectMeshStats,
  createDeterministicRng,
  createDryBrushGroundNode,
  createEarGeometry,
  createEmptyRigSockets,
  createHoodGeometry,
  createSculptedHeadGeometry,
  createTaperedTubeGeometry,
  createTatteredCloakGeometry,
  registerInkMesh,
} from './primitives';
import type { SumiPalette } from './sumiMaterials';
import type {
  BuildModelOptions,
  BuiltInkModel,
  EnemyModelSpec,
  RigSockets,
  SignaturePropKind,
  SpeciesEarKind,
  SpeciesHornKind,
  TailKind,
} from './types';

export type EchoTravelerBuilder = (
  id: TravelerId,
  palette: SumiPalette
) => BuiltInkModel;

export const ENEMY_MODEL_SPECS: Record<EnemyArtId, EnemyModelSpec> = {
  faceless_walker: {
    id: 'faceless_walker',
    kind: 'enemy',
    name: '無面行者',
    subtitle: '停在「缺」與「輪」之間的迷途者',
    archetype: 'hunched_walker',
    scale: 1.0,
    isBoss: false,
    seed: 1103,
  },
  ink_leech: {
    id: 'ink_leech',
    kind: 'enemy',
    name: '墨蛭',
    subtitle: '貼著舊墨路蠕動的空白寄生影',
    archetype: 'segmented_leech',
    scale: 1.0,
    isBoss: false,
    seed: 1217,
  },
  torn_whisper: {
    id: 'torn_whisper',
    kind: 'enemy',
    name: '殘頁低語',
    subtitle: '藏在白霧裡的失主書信殘魂',
    archetype: 'paper_vortex',
    scale: 1.0,
    isBoss: false,
    seed: 1329,
  },
  hollow_pilgrim: {
    id: 'hollow_pilgrim',
    kind: 'enemy',
    name: '空殼旅人',
    subtitle: '仍背著空行囊走向未知處的輪廓',
    archetype: 'hollow_cloak',
    scale: 1.0,
    isBoss: false,
    seed: 1451,
  },
  cult_acolyte: {
    id: 'cult_acolyte',
    kind: 'enemy',
    name: '骸教執杖者',
    subtitle: '替教團巡守骸原、攔截信使的抄名徒',
    archetype: 'cult_monolith',
    scale: 1.0,
    isBoss: false,
    seed: 1579,
  },
  skull_elder_haiweng: {
    id: 'skull_elder_haiweng',
    kind: 'enemy',
    name: '骸翁・祭司首領態',
    subtitle: '骷髏教團長老・不歸還之誓的守護者',
    archetype: 'elder_boss',
    scale: 1.25,
    isBoss: true,
    seed: 1693,
  },
  unnamed_titan: {
    id: 'unnamed_titan',
    kind: 'enemy',
    name: '巨大空白獸「未名」',
    subtitle: '吞食數百個名字卻依舊空洞的教團巨獸',
    archetype: 'abyssal_titan',
    scale: 1.45,
    isBoss: true,
    seed: 1811,
  },
  well_keeper_shou: {
    id: 'well_keeper_shou',
    kind: 'enemy',
    name: '守・井畔試煉態',
    subtitle: '守井僧團最後一人・試煉決心者',
    archetype: 'monk_boss',
    scale: 1.25,
    isBoss: true,
    seed: 1931,
  },
  faded_echo: {
    id: 'faded_echo',
    kind: 'enemy',
    name: '前輪殘響',
    subtitle: '往輪旅途中褪成純白的故人輪廓',
    archetype: 'traveler_echo',
    scale: 1.0,
    isBoss: false,
    seed: 2053,
  },
};

interface EchoSpeciesTrait {
  heightScale: number;
  bodyWidth: number;
  hasHood: boolean;
  headRadii: [number, number, number];
  snoutLength: number;
  beak: boolean;
  beard: boolean;
  earKind: SpeciesEarKind;
  hornKind: SpeciesHornKind;
  propKind: SignaturePropKind;
  tailKind: TailKind;
}

const ECHO_SPECIES_TRAITS: Record<TravelerId, EchoSpeciesTrait> = {
  ling: {
    heightScale: 1.0,
    bodyWidth: 1.0,
    hasHood: true,
    headRadii: [0.22, 0.21, 0.23],
    snoutLength: 0.14,
    beak: false,
    beard: false,
    earKind: 'fox_pointed',
    hornKind: 'none',
    propKind: 'bell_staff',
    tailKind: 'fox_bushy',
  },
  yu: {
    heightScale: 0.88,
    bodyWidth: 0.94,
    hasHood: true,
    headRadii: [0.21, 0.21, 0.21],
    snoutLength: 0,
    beak: true,
    beard: false,
    earKind: 'bird_none',
    hornKind: 'none',
    propKind: 'feather_staff',
    tailKind: 'none',
  },
  yuan: {
    heightScale: 0.94,
    bodyWidth: 0.98,
    hasHood: false,
    headRadii: [0.22, 0.21, 0.24],
    snoutLength: 0.12,
    beak: false,
    beard: false,
    earKind: 'dragon_frill',
    hornKind: 'dragon_curved',
    propKind: 'orb_staff',
    tailKind: 'dragon_spiked',
  },
  haiweng: {
    heightScale: 1.1,
    bodyWidth: 1.08,
    hasHood: true,
    headRadii: [0.22, 0.24, 0.25],
    snoutLength: 0.15,
    beak: false,
    beard: true,
    earKind: 'ram_droop',
    hornKind: 'ram_spiral',
    propKind: 'skull_staff',
    tailKind: 'none',
  },
  tuo: {
    heightScale: 1.15,
    bodyWidth: 1.24,
    hasHood: false,
    headRadii: [0.26, 0.24, 0.27],
    snoutLength: 0.16,
    beak: false,
    beard: false,
    earKind: 'yak_side',
    hornKind: 'yak_wide',
    propKind: 'merchant_stick',
    tailKind: 'none',
  },
  ying: {
    heightScale: 1.05,
    bodyWidth: 1.02,
    hasHood: true,
    headRadii: [0.22, 0.21, 0.24],
    snoutLength: 0.17,
    beak: false,
    beard: false,
    earKind: 'wolf_upright',
    hornKind: 'none',
    propKind: 'plain_staff',
    tailKind: 'wolf_brush',
  },
  shou: {
    heightScale: 1.12,
    bodyWidth: 1.2,
    hasHood: false,
    headRadii: [0.27, 0.24, 0.25],
    snoutLength: 0.08,
    beak: false,
    beard: false,
    earKind: 'panda_round',
    hornKind: 'none',
    propKind: 'bamboo_staff',
    tailKind: 'rabbit_puff',
  },
  deng: {
    heightScale: 0.92,
    bodyWidth: 0.94,
    hasHood: true,
    headRadii: [0.21, 0.21, 0.21],
    snoutLength: 0.06,
    beak: false,
    beard: false,
    earKind: 'rabbit_tall',
    hornKind: 'none',
    propKind: 'lantern_staff',
    tailKind: 'rabbit_puff',
  },
  zhou: {
    heightScale: 0.96,
    bodyWidth: 0.95,
    hasHood: true,
    headRadii: [0.22, 0.2, 0.21],
    snoutLength: 0.07,
    beak: false,
    beard: false,
    earKind: 'cat_wide',
    hornKind: 'none',
    propKind: 'crescent_staff',
    tailKind: 'cat_slender',
  },
  jiao: {
    heightScale: 1.02,
    bodyWidth: 0.98,
    hasHood: false,
    headRadii: [0.22, 0.22, 0.22],
    snoutLength: 0.08,
    beak: false,
    beard: false,
    earKind: 'faded_tuft',
    hornKind: 'faded_crescent',
    propKind: 'wrapped_staff',
    tailKind: 'none',
  },
  zhong: {
    heightScale: 1.04,
    bodyWidth: 1.04,
    hasHood: true,
    headRadii: [0.23, 0.22, 0.24],
    snoutLength: 0.16,
    beak: false,
    beard: false,
    earKind: 'dog_pointed',
    hornKind: 'none',
    propKind: 'bell_staff',
    tailKind: 'dog_curved',
  },
};

function attachOptionalPivots(
  sockets: RigSockets,
  config: {
    cloakPos?: [number, number, number];
    propPos?: [number, number, number];
    orbitPos?: [number, number, number];
    tailPos?: [number, number, number];
  }
): void {
  if (config.cloakPos) {
    const cloakPivot = new THREE.Group();
    cloakPivot.name = 'cloakPivot';
    cloakPivot.position.set(...config.cloakPos);
    sockets.bodyPivot.add(cloakPivot);
    sockets.cloakPivot = cloakPivot;
  }
  if (config.propPos) {
    const propPivot = new THREE.Group();
    propPivot.name = 'propPivot';
    propPivot.position.set(...config.propPos);
    sockets.bodyPivot.add(propPivot);
    sockets.propPivot = propPivot;
  }
  if (config.orbitPos) {
    const orbitPivot = new THREE.Group();
    orbitPivot.name = 'orbitPivot';
    orbitPivot.position.set(...config.orbitPos);
    sockets.bodyPivot.add(orbitPivot);
    sockets.orbitPivot = orbitPivot;
  }
  if (config.tailPos) {
    const tailPivot = new THREE.Group();
    tailPivot.name = 'tailPivot';
    tailPivot.position.set(...config.tailPos);
    sockets.bodyPivot.add(tailPivot);
    sockets.tailPivot = tailPivot;
  }
}

function createSafeTatteredCloakGeometry(
  options: Parameters<typeof createTatteredCloakGeometry>[0]
): THREE.BufferGeometry {
  const dyadicHeight = Math.max(0.125, Math.round(options.height * 32) / 32);
  const geom = createTatteredCloakGeometry({
    ...options,
    height: dyadicHeight,
  });
  if (dyadicHeight !== options.height) {
    geom.scale(1, options.height / dyadicHeight, 1);
  }
  return geom;
}

function createCurvedTornSheetGeometry(options: {
  width: number;
  height: number;
  thickness?: number;
  curlZ?: number;
  arcZ?: number;
  twist?: number;
  tearAmp?: number;
  seed?: number;
}): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 18, 16);
  const pos = geom.attributes.position;
  const halfW = options.width * 0.5;
  const halfH = options.height * 0.5;
  const halfT = (options.thickness ?? 0.02) * 0.5;
  const curlZ = options.curlZ ?? 0.06;
  const arcZ = options.arcZ ?? 0.05;
  const twist = options.twist ?? 0.14;
  const tearAmp = options.tearAmp ?? 0.045;
  const seed = options.seed ?? 71;

  for (let i = 0; i < pos.count; i += 1) {
    const sx = pos.getX(i);
    const sy = pos.getY(i);
    const sz = pos.getZ(i);

    let x = Math.sign(sx) * Math.pow(Math.abs(sx), 0.32) * halfW;
    let y = Math.sign(sy) * Math.pow(Math.abs(sy), 0.32) * halfH;
    let z = sz * halfT;

    const u = halfW > 0 ? x / halfW : 0;
    const v = halfH > 0 ? y / halfH : 0;

    if (v < -0.55) {
      const tearWeight = (-0.55 - v) / 0.45;
      const tooth =
        Math.sin(u * Math.PI * 5 + seed) * 0.65 +
        Math.cos(u * Math.PI * 9 + seed * 1.7) * 0.35;
      y += tooth * tearAmp * tearWeight;
    }

    z += Math.sin(v * Math.PI * 1.15) * curlZ + (1 - u * u) * arcZ;
    const rot = v * twist;
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const rx = x * cosR - z * sinR;
    const rz = x * sinR + z * cosR;
    x = rx;
    z = rz;

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createSlabPlateGeometry(
  width: number,
  height: number,
  thickness: number,
  power = 0.36
): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 16, 14);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const sx = pos.getX(i);
    const sy = pos.getY(i);
    const sz = pos.getZ(i);
    const x = Math.sign(sx) * Math.pow(Math.abs(sx), power) * width * 0.5;
    const y = Math.sign(sy) * Math.pow(Math.abs(sy), power) * height * 0.5;
    const z = sz * thickness * 0.5;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createOrigamiWingGeometry(span: number, chord: number, thickness: number, side: number): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 14, 12);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const sx = pos.getX(i);
    const sy = pos.getY(i);
    const sz = pos.getZ(i);

    const u = (sx + 1) * 0.5;
    const taper = Math.max(0.08, 1 - Math.pow(u, 1.15) * 0.92);
    const x = side * u * span;
    const y = sy * thickness * 0.5 * (1 - u * 0.55) + Math.sin(u * Math.PI * 0.82) * 0.075 - Math.max(0, u - 0.72) * 0.11;
    const z = Math.sign(sz) * Math.pow(Math.abs(sz), 0.45) * chord * 0.5 * taper - u * 0.04;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createOrigamiCraneNode(
  palette: SumiPalette,
  sockets: RigSockets,
  seed: number
): THREE.Group {
  const crane = new THREE.Group();
  crane.name = 'origamiPaperCrane';

  const bodyGeom = new THREE.OctahedronGeometry(0.14, 1);
  bodyGeom.scale(0.82, 0.72, 1.28);
  const bodyMesh = new THREE.Mesh(bodyGeom, palette.paperFace);
  bodyMesh.name = 'craneBody';
  registerInkMesh(bodyMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.016,
    seed: seed + 1,
  });
  crane.add(bodyMesh);

  for (const side of [-1, 1]) {
    const wingGeom = createOrigamiWingGeometry(0.36, 0.24, 0.024, side);
    const wingMesh = new THREE.Mesh(wingGeom, palette.paperFace);
    wingMesh.name = side < 0 ? 'craneWingL' : 'craneWingR';
    wingMesh.position.set(side * 0.05, 0.02, 0);
    registerInkMesh(wingMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.015,
      seed: seed + (side < 0 ? 3 : 5),
    });
    crane.add(wingMesh);

    const creaseGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.06, 0.045, 0.01),
        new THREE.Vector3(side * 0.22, 0.095, -0.01),
        new THREE.Vector3(side * 0.36, 0.065, -0.03),
      ],
      (t) => 0.008 * (1 - t * 0.5),
      8,
      6
    );
    const creaseMesh = new THREE.Mesh(creaseGeom, palette.inkDark);
    creaseMesh.name = side < 0 ? 'craneCreaseL' : 'craneCreaseR';
    registerInkMesh(creaseMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: seed + 7,
    });
    crane.add(creaseMesh);
  }

  const neckGeom = createTaperedTubeGeometry(
    [
      new THREE.Vector3(0, 0.02, 0.13),
      new THREE.Vector3(0, 0.16, 0.22),
      new THREE.Vector3(0, 0.27, 0.26),
    ],
    (t) => 0.038 * (1 - t * 0.52),
    10,
    6
  );
  neckGeom.scale(0.55, 1, 1);
  const neckMesh = new THREE.Mesh(neckGeom, palette.paperFace);
  neckMesh.name = 'craneNeck';
  registerInkMesh(neckMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.014,
    seed: seed + 9,
  });
  crane.add(neckMesh);

  const beakGeom = createTaperedTubeGeometry(
    [
      new THREE.Vector3(0, 0.26, 0.25),
      new THREE.Vector3(0, 0.23, 0.33),
      new THREE.Vector3(0, 0.18, 0.39),
    ],
    (t) => 0.026 * (1 - t * 0.86),
    8,
    6
  );
  beakGeom.scale(0.55, 1, 1);
  const beakMesh = new THREE.Mesh(beakGeom, palette.paperFace);
  beakMesh.name = 'craneHead';
  registerInkMesh(beakMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.013,
    seed: seed + 11,
  });
  crane.add(beakMesh);

  const tailGeom = createTaperedTubeGeometry(
    [
      new THREE.Vector3(0, 0.02, -0.14),
      new THREE.Vector3(0, 0.15, -0.24),
      new THREE.Vector3(0, 0.26, -0.32),
    ],
    (t) => 0.034 * (1 - t * 0.84),
    10,
    6
  );
  tailGeom.scale(0.5, 1, 1);
  const tailMesh = new THREE.Mesh(tailGeom, palette.paperFace);
  tailMesh.name = 'craneTail';
  registerInkMesh(tailMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.014,
    seed: seed + 13,
  });
  crane.add(tailMesh);

  return crane;
}

function addCalligraphySheetNode(
  parent: THREE.Object3D,
  palette: SumiPalette,
  sockets: RigSockets,
  config: {
    name: string;
    width: number;
    height: number;
    curlZ: number;
    arcZ: number;
    twist: number;
    strokeLines: number;
    seed: number;
  }
): THREE.Group {
  const rng = createDeterministicRng(config.seed);
  const sheetGroup = new THREE.Group();
  sheetGroup.name = config.name;

  const sheetGeom = createCurvedTornSheetGeometry({
    width: config.width,
    height: config.height,
    thickness: 0.02,
    curlZ: config.curlZ,
    arcZ: config.arcZ,
    twist: config.twist,
    tearAmp: 0.045,
    seed: config.seed,
  });
  const sheetMesh = new THREE.Mesh(sheetGeom, palette.paperCloth);
  sheetMesh.name = `${config.name}_paper`;
  registerInkMesh(sheetMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.017,
    seed: config.seed + 2,
  });
  sheetGroup.add(sheetMesh);

  const cols = Math.max(2, config.strokeLines);
  for (let c = 0; c < cols; c += 1) {
    const u = cols === 1 ? 0 : (c / (cols - 1) - 0.5) * 0.62;
    const xPos = u * config.width;
    const segCount = 2 + (c % 2);
    for (let s = 0; s < segCount; s += 1) {
      const vCenter = 0.28 - s * 0.28 + (rng() - 0.5) * 0.05;
      const barH = config.height * (0.12 + rng() * 0.09);
      const zCurve =
        Math.sin((vCenter / 0.5) * Math.PI * 1.15) * config.curlZ +
        (1 - (u * 2) * (u * 2)) * config.arcZ;

      for (const faceSign of [1, -1]) {
        const barGeom = new THREE.BoxGeometry(0.016, barH, 0.008);
        const barMesh = new THREE.Mesh(barGeom, palette.inkDark);
        barMesh.name = `${config.name}_stroke_${c}_${s}_${faceSign > 0 ? 'f' : 'b'}`;
        barMesh.position.set(xPos, vCenter * config.height, zCurve + faceSign * 0.014);
        barMesh.rotation.y = -(vCenter / 0.5) * config.twist;
        registerInkMesh(barMesh, sockets, palette, {
          role: s === segCount - 1 ? 'facial' : 'ink',
          outlineThickness: 0,
          seed: config.seed + c * 7 + s,
        });
        sheetGroup.add(barMesh);
      }
    }
  }

  parent.add(sheetGroup);
  return sheetGroup;
}

function createBellArchMonolithGeometry(options: {
  height: number;
  radiusX: number;
  radiusZ: number;
  hemY: number;
  foldCount: number;
  seed: number;
}): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 36, 26);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i += 1) {
    const sx = pos.getX(i);
    const sy = pos.getY(i);
    const sz = pos.getZ(i);

    const u = (sy + 1) * 0.5;
    const angle = Math.atan2(sz, sx);
    const hemWave =
      Math.cos(angle * 5 + options.seed) * 0.022 +
      Math.sin(angle * 3) * 0.015;

    if (u < 0.09) {
      const capScale = u / 0.09;
      const x = sx * options.radiusX * 0.92 * capScale;
      const z = sz * options.radiusZ * 0.92 * capScale;
      const y = options.hemY + 0.03 * (1 - capScale) + hemWave * capScale;
      pos.setXYZ(i, x, y, z);
    } else {
      const t = (u - 0.09) / 0.91;
      const bellWidth =
        t < 0.72
          ? 1.0 - t * 0.34
          : Math.pow(Math.max(0, 1 - (t - 0.72) / 0.28), 0.58) * 0.755;
      const drape = 1 + Math.cos(angle * options.foldCount) * 0.028 * (1 - t);
      const radialNorm = Math.max(0.0001, Math.hypot(sx, sz));
      const dirX = sx / radialNorm;
      const dirZ = sz / radialNorm;
      const x = dirX * options.radiusX * bellWidth * drape;
      const z = dirZ * options.radiusZ * bellWidth * drape - Math.pow(t, 2.1) * 0.04;
      const y = options.hemY + t * options.height + hemWave * (1 - t);
      pos.setXYZ(i, x, y, z);
    }
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createAbyssalTitanDomeGeometry(seed: number): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 40, 28);
  const pos = geom.attributes.position;
  const hemBaseY = 0.24;
  const bodyHeight = 1.44;
  const radiusX = 0.66;
  const radiusZ = 0.56;

  for (let i = 0; i < pos.count; i += 1) {
    const sx = pos.getX(i);
    const sy = pos.getY(i);
    const sz = pos.getZ(i);

    const u = (sy + 1) * 0.5;
    const angle = Math.atan2(sz, sx);
    const peakWave = Math.pow(0.5 + 0.5 * Math.cos(angle * 9 + 0.35), 1.55);
    const secondaryWave = 0.5 + 0.5 * Math.sin(angle * 5 + seed * 0.1);
    const skirtDrop = (peakWave * 0.16 + secondaryWave * 0.035);

    if (u < 0.1) {
      const cap = u / 0.1;
      const x = sx * radiusX * 0.88 * cap;
      const z = sz * radiusZ * 0.88 * cap;
      const y = hemBaseY - skirtDrop * cap + (1 - cap) * 0.08;
      pos.setXYZ(i, x, y, z);
    } else {
      const t = (u - 0.1) / 0.9;
      const radialNorm = Math.max(0.0001, Math.hypot(sx, sz));
      const dirX = sx / radialNorm;
      const dirZ = sz / radialNorm;

      let profile: number;
      if (t < 0.22) {
        const flare = 1 - t / 0.22;
        profile = 0.96 + flare * (0.1 + peakWave * 0.09);
      } else if (t < 0.68) {
        const mid = (t - 0.22) / 0.46;
        profile = 0.96 - mid * 0.1;
      } else {
        const domeT = (t - 0.68) / 0.32;
        profile = 0.86 * Math.pow(Math.max(0, 1 - domeT * domeT), 0.54);
      }

      const ribSwell = 1 + Math.cos(angle * 7) * 0.024 * Math.sin(t * Math.PI);
      const x = dirX * radiusX * profile * ribSwell;
      const z = dirZ * radiusZ * profile * ribSwell + Math.sin(t * Math.PI) * 0.04;
      const skirtWeight = Math.max(0, 1 - t / 0.28);
      const y = hemBaseY + t * bodyHeight - skirtDrop * Math.pow(skirtWeight, 1.35);
      pos.setXYZ(i, x, y, z);
    }
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function buildFacelessWalker(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets
): void {
  attachOptionalPivots(sockets, {
    cloakPos: [0, 1.42, 0.06],
    propPos: [0, 1.32, 0.12],
  });
  sockets.headPivot.position.set(0, 1.48, 0.2);

  sockets.root.add(createDryBrushGroundNode(palette, sockets, 0.74, 3, spec.seed));

  for (const side of [-1, 1]) {
    const legGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.11, 0.56, -0.02),
        new THREE.Vector3(side * 0.13, 0.27, 0.04),
        new THREE.Vector3(side * 0.12, 0.01, 0.01),
      ],
      (t) => 0.042 * (1 - t * 0.42),
      10,
      8
    );
    const legMesh = new THREE.Mesh(legGeom, palette.inkDark);
    legMesh.name = side < 0 ? 'walkerLegL' : 'walkerLegR';
    registerInkMesh(legMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.018,
      seed: spec.seed + (side < 0 ? 1 : 2),
    });
    sockets.bodyPivot.add(legMesh);
  }

  const spineGeom = createTaperedTubeGeometry(
    [
      new THREE.Vector3(0, 0.26, -0.04),
      new THREE.Vector3(0, 0.82, -0.06),
      new THREE.Vector3(0, 1.28, 0.04),
      new THREE.Vector3(0, 1.48, 0.16),
    ],
    (t) => 0.26 * (1 - t * 0.36),
    16,
    12
  );
  const spineMesh = new THREE.Mesh(spineGeom, palette.inkDark);
  spineMesh.name = 'walkerSpineCore';
  registerInkMesh(spineMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.022,
    seed: spec.seed + 3,
  });
  sockets.bodyPivot.add(spineMesh);

  if (sockets.cloakPivot) {
    const outerShroudGeom = createSafeTatteredCloakGeometry({
      topRadius: 0.23,
      bottomRadius: 0.52,
      height: 1.28,
      radialSegments: 30,
      heightSegments: 12,
      tearDepth: 0.18,
      flareBackZ: -0.22,
      seed: spec.seed + 5,
    });
    const outerShroud = new THREE.Mesh(outerShroudGeom, palette.inkCloth);
    outerShroud.name = 'walkerTornShroud';
    outerShroud.position.set(0, -0.58, -0.05);
    outerShroud.rotation.x = 0.12;
    registerInkMesh(outerShroud, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.024,
      seed: spec.seed + 7,
    });
    sockets.cloakPivot.add(outerShroud);

    const mantleGeom = createSafeTatteredCloakGeometry({
      topRadius: 0.2,
      bottomRadius: 0.42,
      height: 0.56,
      radialSegments: 24,
      heightSegments: 8,
      tearDepth: 0.13,
      flareBackZ: -0.14,
      seed: spec.seed + 9,
    });
    const mantleMesh = new THREE.Mesh(mantleGeom, palette.inkCloth);
    mantleMesh.name = 'walkerShoulderMantle';
    mantleMesh.position.set(0, -0.18, 0.01);
    mantleMesh.rotation.x = 0.16;
    registerInkMesh(mantleMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.022,
      seed: spec.seed + 11,
    });
    sockets.cloakPivot.add(mantleMesh);

    for (let tIdx = 0; tIdx < 6; tIdx += 1) {
      const angle = (tIdx / 6) * Math.PI * 2 + 0.35;
      const rx = Math.cos(angle) * 0.44;
      const rz = Math.sin(angle) * 0.44 - 0.08;
      const tatterGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(rx * 0.78, -0.88, rz * 0.78),
          new THREE.Vector3(rx * 0.96, -1.12, rz * 0.96 - 0.04),
          new THREE.Vector3(rx * 1.12, -1.32, rz * 1.1 - 0.09),
        ],
        (t) => 0.036 * (1 - t * 0.85),
        8,
        6
      );
      const tatterMesh = new THREE.Mesh(tatterGeom, palette.inkDark);
      tatterMesh.name = `walkerHemTatter_${tIdx}`;
      registerInkMesh(tatterMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.012,
        seed: spec.seed + 20 + tIdx,
      });
      sockets.cloakPivot.add(tatterMesh);
    }

    for (const streakSide of [-1, 1]) {
      const streakGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(streakSide * 0.16, -0.44, 0.25),
          new THREE.Vector3(streakSide * 0.2, -0.78, 0.31),
          new THREE.Vector3(streakSide * 0.23, -1.06, 0.34),
        ],
        (t) => 0.013 * (1 - t * 0.65),
        8,
        6
      );
      const streakMesh = new THREE.Mesh(streakGeom, palette.paperCloth);
      streakMesh.name = streakSide < 0 ? 'walkerPaperTearL' : 'walkerPaperTearR';
      registerInkMesh(streakMesh, sockets, palette, {
        role: 'paper',
        outlineThickness: 0,
        seed: spec.seed + 31,
      });
      sockets.cloakPivot.add(streakMesh);
    }
  }

  const hoodGeom = createHoodGeometry({
    radius: 0.29,
    pointBack: -0.32,
    pointUp: 0.1,
    seed: spec.seed + 33,
  });
  const hoodMesh = new THREE.Mesh(hoodGeom, palette.inkDark);
  hoodMesh.name = 'walkerHood';
  hoodMesh.rotation.x = 0.22;
  registerInkMesh(hoodMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.025,
    seed: spec.seed + 35,
  });
  sockets.headPivot.add(hoodMesh);

  const hoodRecessGeom = new THREE.SphereGeometry(0.22, 18, 14);
  hoodRecessGeom.scale(0.88, 1.04, 0.82);
  const hoodRecess = new THREE.Mesh(hoodRecessGeom, palette.inkDark);
  hoodRecess.name = 'walkerHoodCavity';
  hoodRecess.position.set(0, -0.02, 0.03);
  registerInkMesh(hoodRecess, sockets, palette, {
    role: 'ink',
    outlineThickness: 0,
    seed: spec.seed + 37,
  });
  sockets.headPivot.add(hoodRecess);

  const blankFaceGeom = createSculptedHeadGeometry({
    rx: 0.16,
    ry: 0.21,
    rz: 0.11,
    cheekPuff: 0.03,
  });
  const blankFaceMesh = new THREE.Mesh(blankFaceGeom, palette.paperFace);
  blankFaceMesh.name = 'walkerBlankFaceVoid';
  blankFaceMesh.position.set(0, -0.03, 0.13);
  blankFaceMesh.rotation.x = 0.1;
  registerInkMesh(blankFaceMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.02,
    seed: spec.seed + 39,
  });
  sockets.headPivot.add(blankFaceMesh);

  for (let w = -1; w <= 1; w += 1) {
    const wispGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(w * 0.11, 0.22, -0.02),
        new THREE.Vector3(w * 0.15, 0.4, -0.06),
        new THREE.Vector3(w * 0.12, 0.56, -0.01),
      ],
      (t) => 0.014 * (1 - t * 0.82),
      8,
      6
    );
    const wispMesh = new THREE.Mesh(wispGeom, palette.inkDark);
    wispMesh.name = `walkerMemoryThread_${w + 1}`;
    registerInkMesh(wispMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.008,
      seed: spec.seed + 45 + w,
    });
    sockets.headPivot.add(wispMesh);
  }

  if (sockets.propPivot) {
    for (const side of [-1, 1]) {
      const yLift = side < 0 ? 0.04 : -0.03;
      const wristPos = new THREE.Vector3(side * 0.28, -0.14 + yLift, 0.52);
      const armGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.2, 0.02, -0.02),
          new THREE.Vector3(side * 0.36, -0.1 + yLift * 0.5, 0.24),
          wristPos,
        ],
        (t) => 0.056 * (1 - t * 0.48),
        14,
        8
      );
      const armMesh = new THREE.Mesh(armGeom, palette.inkDark);
      armMesh.name = side < 0 ? 'walkerReachingArmL' : 'walkerReachingArmR';
      registerInkMesh(armMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.018,
        seed: spec.seed + (side < 0 ? 51 : 53),
      });
      sockets.propPivot.add(armMesh);

      for (let f = 0; f < 4; f += 1) {
        const spread = (f - 1.5) * 0.042;
        const fingerGeom = createTaperedTubeGeometry(
          [
            wristPos.clone(),
            new THREE.Vector3(
              wristPos.x + spread + side * 0.02,
              wristPos.y + 0.015 - Math.abs(f - 1.5) * 0.012,
              wristPos.z + 0.11
            ),
            new THREE.Vector3(
              wristPos.x + spread * 0.85 - side * 0.01,
              wristPos.y - 0.055,
              wristPos.z + 0.2
            ),
          ],
          (t) => 0.018 * (1 - t * 0.82),
          8,
          6
        );
        const fingerMesh = new THREE.Mesh(fingerGeom, palette.inkDark);
        fingerMesh.name = `walkerFinger_${side < 0 ? 'L' : 'R'}_${f}`;
        registerInkMesh(fingerMesh, sockets, palette, {
          role: 'ink',
          outlineThickness: 0.009,
          seed: spec.seed + 60 + f,
        });
        sockets.propPivot.add(fingerMesh);
      }

      const thumbGeom = createTaperedTubeGeometry(
        [
          wristPos.clone(),
          new THREE.Vector3(wristPos.x - side * 0.05, wristPos.y - 0.03, wristPos.z + 0.08),
          new THREE.Vector3(wristPos.x - side * 0.03, wristPos.y - 0.08, wristPos.z + 0.14),
        ],
        (t) => 0.017 * (1 - t * 0.8),
        7,
        6
      );
      const thumbMesh = new THREE.Mesh(thumbGeom, palette.inkDark);
      thumbMesh.name = `walkerThumb_${side < 0 ? 'L' : 'R'}`;
      registerInkMesh(thumbMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.009,
        seed: spec.seed + 69,
      });
      sockets.propPivot.add(thumbMesh);
    }
  }
}

function buildInkLeech(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets
): void {
  const rng = createDeterministicRng(spec.seed);
  sockets.headPivot.position.set(0.06, 1.14, 0.34);

  sockets.root.add(createDryBrushGroundNode(palette, sockets, 0.82, 3, spec.seed));

  const bodyPoints = [
    new THREE.Vector3(-0.44, 0.09, -0.34),
    new THREE.Vector3(-0.22, 0.21, -0.26),
    new THREE.Vector3(0.18, 0.28, -0.14),
    new THREE.Vector3(0.32, 0.45, 0.02),
    new THREE.Vector3(-0.14, 0.69, 0.08),
    new THREE.Vector3(-0.16, 0.93, 0.2),
    new THREE.Vector3(0.06, 1.14, 0.34),
  ];

  const leechCurve = new THREE.CatmullRomCurve3(bodyPoints);
  const bodyGeom = createTaperedTubeGeometry(
    bodyPoints,
    (t) => {
      const envelope = 0.05 + Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92) * 0.19;
      const segmentRipple = 1 + 0.09 * Math.sin(t * Math.PI * 20);
      return envelope * segmentRipple;
    },
    44,
    16
  );
  const bodyMesh = new THREE.Mesh(bodyGeom, palette.inkDark);
  bodyMesh.name = 'leechSegmentedBody';
  registerInkMesh(bodyMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.026,
    seed: spec.seed + 1,
  });
  sockets.bodyPivot.add(bodyMesh);

  for (let seg = 1; seg <= 9; seg += 1) {
    const t = seg / 10.5;
    const pt = leechCurve.getPointAt(t);
    const tangent = leechCurve.getTangentAt(t);
    const rad = 0.052 + Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92) * 0.185;
    const ringGeom = new THREE.TorusGeometry(rad * 0.97, 0.02, 8, 18);
    const ringMesh = new THREE.Mesh(ringGeom, palette.inkDark);
    ringMesh.name = `leechSegmentCollar_${seg}`;
    ringMesh.position.copy(pt);
    ringMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    registerInkMesh(ringMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.012,
      seed: spec.seed + 10 + seg,
    });
    sockets.bodyPivot.add(ringMesh);
  }

  for (let sp = 0; sp < 8; sp += 1) {
    const t = 0.18 + sp * 0.095;
    const pt = leechCurve.getPointAt(t);
    const tangent = leechCurve.getTangentAt(t);
    const upDir = new THREE.Vector3(0, 1, -0.25)
      .addScaledVector(tangent, -0.35)
      .normalize();
    const rad = 0.05 + Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92) * 0.18;
    const base = pt.clone().addScaledVector(upDir, rad * 0.85);
    const spineLen = 0.12 + Math.sin((sp / 7) * Math.PI) * 0.1;
    const spineGeom = createTaperedTubeGeometry(
      [
        base,
        base.clone().addScaledVector(upDir, spineLen * 0.55).add(new THREE.Vector3(0, 0, -0.03)),
        base.clone().addScaledVector(upDir, spineLen).add(new THREE.Vector3(0, -0.01, -0.07)),
      ],
      (u) => 0.025 * (1 - u * 0.88),
      8,
      6
    );
    const spineMesh = new THREE.Mesh(spineGeom, palette.inkDark);
    spineMesh.name = `leechDorsalSpine_${sp}`;
    registerInkMesh(spineMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.012,
      seed: spec.seed + 30 + sp,
    });
    sockets.bodyPivot.add(spineMesh);
  }

  for (let d = 0; d < 8; d += 1) {
    const angle = (d / 8) * Math.PI * 2 + rng() * 0.35;
    const dist = 0.22 + rng() * 0.42;
    const r = 0.028 + rng() * 0.036;
    const dropGeom = new THREE.SphereGeometry(r, 12, 10);
    dropGeom.scale(1.15, 0.55 + (d % 2) * 0.4, 1.1);
    const dropMesh = new THREE.Mesh(dropGeom, palette.inkDark);
    dropMesh.name = `leechWetDroplet_${d}`;
    dropMesh.position.set(
      Math.cos(angle) * dist,
      r * 0.72 + (d % 3 === 0 ? 0.14 + rng() * 0.16 : 0.01),
      Math.sin(angle) * dist
    );
    registerInkMesh(dropMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.01,
      seed: spec.seed + 50 + d,
    });
    sockets.bodyPivot.add(dropMesh);
  }

  const hoodGroup = new THREE.Group();
  hoodGroup.name = 'leechMawCluster';
  hoodGroup.rotation.x = 0.16;
  sockets.headPivot.add(hoodGroup);

  const hoodBellGeom = createSculptedHeadGeometry({
    rx: 0.25,
    ry: 0.27,
    rz: 0.24,
    cheekPuff: 0.14,
  });
  const hoodBellMesh = new THREE.Mesh(hoodBellGeom, palette.inkDark);
  hoodBellMesh.name = 'leechFrontHood';
  hoodBellMesh.position.set(0, 0, -0.03);
  registerInkMesh(hoodBellMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.025,
    seed: spec.seed + 61,
  });
  hoodGroup.add(hoodBellMesh);

  const suckerRimGeom = new THREE.TorusGeometry(0.18, 0.046, 14, 24);
  const suckerRimMesh = new THREE.Mesh(suckerRimGeom, palette.paperBone);
  suckerRimMesh.name = 'leechMawOuterRing';
  suckerRimMesh.position.set(0, -0.01, 0.17);
  registerInkMesh(suckerRimMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.018,
    seed: spec.seed + 63,
  });
  hoodGroup.add(suckerRimMesh);

  const throatGeom = new THREE.SphereGeometry(0.15, 16, 12);
  throatGeom.scale(1, 1.05, 0.55);
  const throatMesh = new THREE.Mesh(throatGeom, palette.inkDark);
  throatMesh.name = 'leechMawCavity';
  throatMesh.position.set(0, -0.01, 0.15);
  registerInkMesh(throatMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0,
    seed: spec.seed + 65,
  });
  hoodGroup.add(throatMesh);

  const toothCount = 12;
  for (let tIdx = 0; tIdx < toothCount; tIdx += 1) {
    const theta = (tIdx / toothCount) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const toothGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(cosT * 0.17, -0.01 + sinT * 0.17, 0.19),
        new THREE.Vector3(cosT * 0.115, -0.01 + sinT * 0.115, 0.225),
        new THREE.Vector3(cosT * 0.055, -0.01 + sinT * 0.055, 0.195),
      ],
      (u) => 0.024 * (1 - u * 0.88),
      7,
      6
    );
    const toothMesh = new THREE.Mesh(toothGeom, palette.paperBone);
    toothMesh.name = `leechPaperTooth_${tIdx}`;
    registerInkMesh(toothMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.008,
      seed: spec.seed + 70 + tIdx,
    });
    hoodGroup.add(toothMesh);
  }

  const eyeOffsets: Array<[number, number, number, number]> = [
    [-0.19, 0.09, 0.09, 0.026],
    [0.19, 0.09, 0.09, 0.026],
    [-0.15, 0.17, 0.02, 0.019],
    [0.15, 0.17, 0.02, 0.019],
  ];
  eyeOffsets.forEach(([ex, ey, ez, er], idx) => {
    const eyeGeom = new THREE.SphereGeometry(er, 10, 10);
    const eyeMesh = new THREE.Mesh(eyeGeom, palette.eyeWhite);
    eyeMesh.name = `leechPinprickEye_${idx}`;
    eyeMesh.position.set(ex, ey, ez);
    registerInkMesh(eyeMesh, sockets, palette, {
      role: 'eye',
      outlineThickness: 0.007,
      seed: spec.seed + 90 + idx,
    });
    hoodGroup.add(eyeMesh);
  });
}

function buildTornWhisper(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets
): void {
  attachOptionalPivots(sockets, {
    orbitPos: [0, 1.08, 0],
  });
  sockets.headPivot.position.set(0, 1.08, 0);

  sockets.root.add(createDryBrushGroundNode(palette, sockets, 0.78, 3, spec.seed));

  const mistRings: Array<{ y: number; r: number; tube: number; tiltX: number; tiltZ: number; isPaper: boolean }> = [
    { y: 0.18, r: 0.56, tube: 0.018, tiltX: -0.07, tiltZ: 0.09, isPaper: true },
    { y: 0.36, r: 0.44, tube: 0.015, tiltX: 0.08, tiltZ: -0.1, isPaper: true },
    { y: 0.52, r: 0.35, tube: 0.012, tiltX: -0.09, tiltZ: 0.11, isPaper: false },
  ];
  mistRings.forEach((ring, idx) => {
    const ringGeom = new THREE.TorusGeometry(ring.r, ring.tube, 10, 34, Math.PI * 1.65);
    ringGeom.rotateX(Math.PI * 0.5);
    const ringMesh = new THREE.Mesh(
      ringGeom,
      ring.isPaper ? palette.paperCloth : palette.inkDark
    );
    ringMesh.name = `whisperMistRing_${idx}`;
    ringMesh.position.set(0, ring.y, 0);
    ringMesh.rotation.set(ring.tiltX, idx * 1.1, ring.tiltZ);
    registerInkMesh(ringMesh, sockets, palette, {
      role: ring.isPaper ? 'paper' : 'ink',
      outlineThickness: ring.isPaper ? 0.012 : 0.006,
      seed: spec.seed + 10 + idx,
    });
    sockets.bodyPivot.add(ringMesh);
  });

  const coreHeartGeom = new THREE.SphereGeometry(0.11, 14, 12);
  coreHeartGeom.scale(0.85, 1.25, 0.55);
  const coreHeartMesh = new THREE.Mesh(coreHeartGeom, palette.inkDark);
  coreHeartMesh.name = 'whisperInkHeart';
  coreHeartMesh.position.set(0, -0.18, 0);
  registerInkMesh(coreHeartMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.012,
    seed: spec.seed + 21,
  });
  sockets.headPivot.add(coreHeartMesh);

  for (const side of [-1, 1]) {
    const eyeGeom = new THREE.SphereGeometry(0.022, 10, 10);
    const eyeMesh = new THREE.Mesh(eyeGeom, palette.eyeWhite);
    eyeMesh.name = side < 0 ? 'whisperCoreEyeL' : 'whisperCoreEyeR';
    eyeMesh.position.set(side * 0.042, -0.16, 0.06);
    registerInkMesh(eyeMesh, sockets, palette, {
      role: 'eye',
      outlineThickness: 0.005,
      seed: spec.seed + 24 + side,
    });
    sockets.headPivot.add(eyeMesh);
  }

  if (sockets.orbitPivot) {
    const crane = createOrigamiCraneNode(palette, sockets, spec.seed + 30);
    crane.position.set(0, 0.06, 0);
    crane.rotation.x = -0.12;
    sockets.orbitPivot.add(crane);

    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const orbitRadius = 0.44 + (i % 2) * 0.1;
      const yOffset = (i % 3 - 1) * 0.22 + (i % 2 === 0 ? 0.05 : -0.05);
      const sheetW = 0.25 + (i % 2) * 0.04;
      const sheetH = 0.48 + (i % 3) * 0.06;

      const sheet = addCalligraphySheetNode(sockets.orbitPivot, palette, sockets, {
        name: `tornWhisperSheet_${i}`,
        width: sheetW,
        height: sheetH,
        curlZ: (i % 2 === 0 ? 1 : -1) * 0.055,
        arcZ: 0.045,
        twist: (i % 2 === 0 ? 1 : -1) * 0.22,
        strokeLines: 2 + (i % 2),
        seed: spec.seed + 50 + i * 11,
      });

      sheet.position.set(
        Math.cos(angle) * orbitRadius,
        yOffset,
        Math.sin(angle) * orbitRadius
      );
      sheet.rotation.set(
        0.16 * Math.sin(angle * 2),
        -angle + Math.PI * 0.5,
        (i % 2 === 0 ? 1 : -1) * 0.18
      );
    }

    const ribbonPoints: THREE.Vector3[] = [];
    for (let r = 0; r <= 16; r += 1) {
      const u = r / 16;
      const theta = u * Math.PI * 2.5;
      const rad = 0.36 + Math.sin(u * Math.PI) * 0.18;
      ribbonPoints.push(
        new THREE.Vector3(
          Math.cos(theta) * rad,
          -0.34 + u * 0.68,
          Math.sin(theta) * rad
        )
      );
    }
    const ribbonGeom = createTaperedTubeGeometry(
      ribbonPoints,
      (t) => 0.011 * Math.sin(Math.max(0.08, t * Math.PI)),
      32,
      6
    );
    const ribbonMesh = new THREE.Mesh(ribbonGeom, palette.inkDark);
    ribbonMesh.name = 'whisperSwirlRibbon';
    registerInkMesh(ribbonMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: spec.seed + 99,
    });
    sockets.orbitPivot.add(ribbonMesh);
  }
}

function buildHollowPilgrim(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets
): void {
  attachOptionalPivots(sockets, {
    cloakPos: [0, 1.24, 0],
    propPos: [-0.48, 0.96, 0.08],
  });
  sockets.headPivot.position.set(0, 1.34, 0.04);

  sockets.root.add(createDryBrushGroundNode(palette, sockets, 0.72, 3, spec.seed));

  const outerCloakGeom = createSafeTatteredCloakGeometry({
    topRadius: 0.22,
    bottomRadius: 0.48,
    height: 1.04,
    radialSegments: 28,
    heightSegments: 10,
    tearDepth: 0.15,
    flareBackZ: -0.18,
    seed: spec.seed + 3,
  });
  const outerCloakMesh = new THREE.Mesh(outerCloakGeom, palette.paperCloth);
  outerCloakMesh.name = 'hollowOuterCloakShell';
  outerCloakMesh.position.set(0, -0.5, 0);
  registerInkMesh(outerCloakMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.026,
    seed: spec.seed + 5,
  });

  const innerAbyssGeom = createSafeTatteredCloakGeometry({
    topRadius: 0.195,
    bottomRadius: 0.44,
    height: 0.98,
    radialSegments: 24,
    heightSegments: 8,
    tearDepth: 0.11,
    flareBackZ: -0.15,
    seed: spec.seed + 3,
  });
  const innerAbyssMesh = new THREE.Mesh(innerAbyssGeom, palette.inkDark);
  innerAbyssMesh.name = 'hollowCloakDarkInterior';
  innerAbyssMesh.position.set(0, -0.49, -0.01);
  registerInkMesh(innerAbyssMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0,
    seed: spec.seed + 7,
  });

  const bottomVoidCapGeom = new THREE.ConeGeometry(0.41, 0.56, 22);
  const bottomVoidCap = new THREE.Mesh(bottomVoidCapGeom, palette.inkDark);
  bottomVoidCap.name = 'hollowInteriorVoidCore';
  bottomVoidCap.position.set(0, -0.58, -0.02);
  registerInkMesh(bottomVoidCap, sockets, palette, {
    role: 'ink',
    outlineThickness: 0,
    seed: spec.seed + 9,
  });

  const collarRingGeom = new THREE.TorusGeometry(0.22, 0.022, 10, 22);
  const collarRing = new THREE.Mesh(collarRingGeom, palette.inkDark);
  collarRing.name = 'hollowCollarSeam';
  collarRing.position.set(0, -0.01, 0.01);
  collarRing.rotation.x = Math.PI * 0.5 + 0.12;
  registerInkMesh(collarRing, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.008,
    seed: spec.seed + 11,
  });

  const slackPackGeom = createSculptedHeadGeometry({
    rx: 0.18,
    ry: 0.22,
    rz: 0.11,
    cheekPuff: -0.06,
  });
  const slackPack = new THREE.Mesh(slackPackGeom, palette.paperCloth);
  slackPack.name = 'hollowEmptyPack';
  slackPack.position.set(0, -0.32, -0.29);
  slackPack.rotation.x = -0.18;
  registerInkMesh(slackPack, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.02,
    seed: spec.seed + 13,
  });

  const missingPatchSide = 0.13;
  const patchFrameOffsets: Array<[number, number, number]> = [
    [0, missingPatchSide * 0.5, 0],
    [0, -missingPatchSide * 0.5, 0],
    [-missingPatchSide * 0.5, 0, Math.PI * 0.5],
    [missingPatchSide * 0.5, 0, Math.PI * 0.5],
  ];
  patchFrameOffsets.forEach(([ox, oy, rotZ], idx) => {
    const stitchBarGeom = new THREE.BoxGeometry(missingPatchSide, 0.014, 0.014);
    const stitchBar = new THREE.Mesh(stitchBarGeom, palette.inkDark);
    stitchBar.name = `hollowFadedPatchOutline_${idx}`;
    stitchBar.position.set(0.08 + ox, -0.48 + oy, 0.35);
    stitchBar.rotation.set(-0.22, 0.18, rotZ);
    registerInkMesh(stitchBar, sockets, palette, {
      role: 'facial',
      outlineThickness: 0,
      seed: spec.seed + 15 + idx,
    });
    if (sockets.cloakPivot) sockets.cloakPivot.add(stitchBar);
  });

  if (sockets.cloakPivot) {
    sockets.cloakPivot.add(outerCloakMesh);
    sockets.cloakPivot.add(innerAbyssMesh);
    sockets.cloakPivot.add(bottomVoidCap);
    sockets.cloakPivot.add(collarRing);
    sockets.cloakPivot.add(slackPack);
  }

  const hoodShellGeom = createHoodGeometry({
    radius: 0.28,
    pointBack: -0.28,
    pointUp: 0.12,
    seed: spec.seed + 21,
  });
  const hoodShell = new THREE.Mesh(hoodShellGeom, palette.paperCloth);
  hoodShell.name = 'hollowHoodShell';
  registerInkMesh(hoodShell, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.025,
    seed: spec.seed + 23,
  });
  sockets.headPivot.add(hoodShell);

  for (const side of [-1, 1]) {
    const earShellGeom = createEarGeometry({
      length: 0.19,
      width: 0.065,
      thickness: 0.036,
      curve: -0.02,
    });
    const earShell = new THREE.Mesh(earShellGeom, palette.paperCloth);
    earShell.name = side < 0 ? 'hollowEarContourL' : 'hollowEarContourR';
    earShell.position.set(side * 0.15, 0.21, 0.01);
    earShell.rotation.z = -side * 0.24;
    registerInkMesh(earShell, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: spec.seed + 25 + side,
    });
    sockets.headPivot.add(earShell);
  }

  const hoodVoidGeom = new THREE.SphereGeometry(0.215, 18, 14);
  hoodVoidGeom.scale(0.92, 1.02, 0.88);
  const hoodVoidMesh = new THREE.Mesh(hoodVoidGeom, palette.inkDark);
  hoodVoidMesh.name = 'hollowHoodDarkVoid';
  hoodVoidMesh.position.set(0, -0.01, 0.03);
  registerInkMesh(hoodVoidMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0,
    seed: spec.seed + 29,
  });
  sockets.headPivot.add(hoodVoidMesh);

  for (const side of [-1, 1]) {
    const eyeGeom = new THREE.SphereGeometry(0.026, 12, 10);
    const eyeMesh = new THREE.Mesh(eyeGeom, palette.eyeWhite);
    eyeMesh.name = side < 0 ? 'hollowPinprickEyeL' : 'hollowPinprickEyeR';
    eyeMesh.position.set(side * 0.072, -0.01, 0.19);
    registerInkMesh(eyeMesh, sockets, palette, {
      role: 'eye',
      outlineThickness: 0.006,
      seed: spec.seed + 31 + side,
    });
    sockets.headPivot.add(eyeMesh);
  }

  if (sockets.propPivot) {
    const lowerStaffGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0.02, -0.82, -0.02),
        new THREE.Vector3(-0.01, -0.44, 0.01),
        new THREE.Vector3(0.01, -0.08, 0.0),
      ],
      (t) => 0.03 * (1 - t * 0.18),
      12,
      8
    );
    const lowerStaff = new THREE.Mesh(lowerStaffGeom, palette.dryBrushWood);
    lowerStaff.name = 'hollowBrokenStaffLower';
    registerInkMesh(lowerStaff, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: spec.seed + 41,
    });
    sockets.propPivot.add(lowerStaff);

    const upperStaffGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.02, 0.05, 0.01),
        new THREE.Vector3(0.02, 0.34, -0.01),
        new THREE.Vector3(-0.01, 0.56, 0.02),
      ],
      (t) => 0.031 * (1 - t * 0.25),
      12,
      8
    );
    const upperStaff = new THREE.Mesh(upperStaffGeom, palette.dryBrushWood);
    upperStaff.name = 'hollowBrokenStaffUpper';
    registerInkMesh(upperStaff, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: spec.seed + 43,
    });
    sockets.propPivot.add(upperStaff);

    const splinters: Array<[number, number, number]> = [
      [-0.08, 0.72, 0.03],
      [0.01, 0.75, -0.03],
      [0.08, 0.69, 0.04],
      [-0.05, -0.01, 0.02],
      [0.05, 0.01, -0.02],
    ];
    for (let idx = 0; idx < splinters.length; idx += 1) {
      const [sx, sy, sz] = splinters[idx];
      const baseY = idx < 3 ? 0.54 : idx === 3 ? -0.08 : 0.06;
      const splinterGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, baseY, 0),
          new THREE.Vector3(sx * 0.5, (baseY + sy) * 0.5, sz * 0.5),
          new THREE.Vector3(sx, sy, sz),
        ],
        (t) => 0.016 * (1 - t * 0.88),
        6,
        5
      );
      const splinterMesh = new THREE.Mesh(splinterGeom, palette.dryBrushWood);
      splinterMesh.name = `hollowStaffSplinter_${idx}`;
      registerInkMesh(splinterMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.008,
        seed: spec.seed + 45 + idx,
      });
      sockets.propPivot.add(splinterMesh);
    }
  }
}

function buildCultAcolyte(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets
): void {
  attachOptionalPivots(sockets, {
    cloakPos: [0, 1.38, 0],
    propPos: [-0.52, 0.96, 0.06],
  });
  sockets.headPivot.position.set(0, 1.36, 0.25);

  sockets.root.add(createDryBrushGroundNode(palette, sockets, 0.76, 3, spec.seed));

  for (const side of [-1, 1]) {
    const legGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.1, 0.36, 0),
        new THREE.Vector3(side * 0.135, 0.18, 0.01),
        new THREE.Vector3(side * 0.17, 0.008, 0.02),
      ],
      (t) => 0.034 * (1 - t * 0.32),
      10,
      8
    );
    const legMesh = new THREE.Mesh(legGeom, palette.inkDark);
    legMesh.name = side < 0 ? 'acolyteSplayedLegL' : 'acolyteSplayedLegR';
    registerInkMesh(legMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.015,
      seed: spec.seed + (side < 0 ? 1 : 2),
    });
    sockets.bodyPivot.add(legMesh);
  }

  const monolithGeom = createBellArchMonolithGeometry({
    height: 1.54,
    radiusX: 0.45,
    radiusZ: 0.37,
    hemY: 0.24,
    foldCount: 6,
    seed: spec.seed + 5,
  });
  const monolithMesh = new THREE.Mesh(monolithGeom, palette.inkDark);
  monolithMesh.name = 'acolyteBellArchRobe';
  registerInkMesh(monolithMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.026,
    seed: spec.seed + 7,
  });
  sockets.bodyPivot.add(monolithMesh);

  if (sockets.cloakPivot) {
    const backCowlGeom = createSafeTatteredCloakGeometry({
      topRadius: 0.24,
      bottomRadius: 0.47,
      height: 1.02,
      radialSegments: 24,
      heightSegments: 8,
      tearDepth: 0.04,
      flareBackZ: -0.14,
      seed: spec.seed + 9,
    });
    const backCowl = new THREE.Mesh(backCowlGeom, palette.inkCloth);
    backCowl.name = 'acolyteOuterMantle';
    backCowl.position.set(0, -0.56, -0.03);
    registerInkMesh(backCowl, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.018,
      seed: spec.seed + 11,
    });
    sockets.cloakPivot.add(backCowl);
  }

  const stoleGeom = createTaperedTubeGeometry(
    [
      new THREE.Vector3(0, 0.72, 0.375),
      new THREE.Vector3(0, 0.48, 0.415),
      new THREE.Vector3(0, 0.25, 0.44),
    ],
    (t) => 0.015 * (1 - t * 0.25),
    10,
    6
  );
  const stoleMesh = new THREE.Mesh(stoleGeom, palette.paperCloth);
  stoleMesh.name = 'acolyteCeremonialSeam';
  registerInkMesh(stoleMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0,
    seed: spec.seed + 13,
  });
  sockets.bodyPivot.add(stoleMesh);

  const maskGroup = new THREE.Group();
  maskGroup.name = 'acolyteMaskCluster';
  maskGroup.rotation.set(-0.1, 0, -0.18);
  sockets.headPivot.add(maskGroup);

  const maskGeom = createSlabPlateGeometry(0.24, 0.26, 0.06, 0.45);
  const maskPos = maskGeom.attributes.position;
  for (let i = 0; i < maskPos.count; i += 1) {
    const mx = maskPos.getX(i);
    let my = maskPos.getY(i);
    const mz = maskPos.getZ(i);
    const topNarrow = my > 0 ? 1 - (my / 0.13) * 0.35 : 1 + (-my / 0.13) * 0.08;
    if (my < -0.06) {
      my += Math.cos((mx / 0.12) * Math.PI * 2) * 0.018;
    }
    maskPos.setXYZ(i, mx * topNarrow, my, mz + (0.018 - mx * mx * 0.8));
  }
  maskPos.needsUpdate = true;
  maskGeom.computeVertexNormals();

  const maskMesh = new THREE.Mesh(maskGeom, palette.paperBone);
  maskMesh.name = 'acolyteWhiteSkullMask';
  maskMesh.position.set(0, 0.02, 0.05);
  registerInkMesh(maskMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.018,
    seed: spec.seed + 17,
  });
  maskGroup.add(maskMesh);

  const singleEyeGeom = new THREE.SphereGeometry(0.036, 14, 12);
  singleEyeGeom.scale(1, 1, 0.55);
  const singleEye = new THREE.Mesh(singleEyeGeom, palette.eyeBlack);
  singleEye.name = 'acolyteSingleEyeDot';
  singleEye.position.set(0.015, 0.03, 0.095);
  registerInkMesh(singleEye, sockets, palette, {
    role: 'eye',
    outlineThickness: 0,
    seed: spec.seed + 19,
  });
  maskGroup.add(singleEye);

  if (sockets.propPivot) {
    const shaftGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0.02, -0.955, 0),
        new THREE.Vector3(-0.02, -0.32, 0.01),
        new THREE.Vector3(0.01, 0.22, -0.01),
        new THREE.Vector3(0, 0.62, 0),
      ],
      (t) => 0.028 * (1 - t * 0.16),
      18,
      8
    );
    const shaftMesh = new THREE.Mesh(shaftGeom, palette.inkDark);
    shaftMesh.name = 'acolyteRitualStaffShaft';
    registerInkMesh(shaftMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: spec.seed + 23,
    });
    sockets.propPivot.add(shaftMesh);

    const cradleGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(-0.14, 0.67, 0),
        new THREE.Vector3(0, 0.61, 0),
        new THREE.Vector3(0.14, 0.67, 0),
      ],
      () => 0.024,
      12,
      8
    );
    const cradleMesh = new THREE.Mesh(cradleGeom, palette.paperBone);
    cradleMesh.name = 'acolyteStaffBoneCradle';
    registerInkMesh(cradleMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.014,
      seed: spec.seed + 25,
    });
    sockets.propPivot.add(cradleMesh);

    const loopConfigs: Array<{ x: number; y: number; tilt: number }> = [
      { x: -0.11, y: 0.77, tilt: 0.42 },
      { x: 0, y: 0.81, tilt: 0 },
      { x: 0.11, y: 0.77, tilt: -0.42 },
    ];
    for (let idx = 0; idx < loopConfigs.length; idx += 1) {
      const cfg = loopConfigs[idx];
      const loopGeom = new THREE.TorusGeometry(0.056, 0.019, 10, 20);
      loopGeom.scale(0.82, 1.38, 0.88);
      const loopMesh = new THREE.Mesh(loopGeom, palette.paperBone);
      loopMesh.name = `acolyteBoneFingerLoop_${idx}`;
      loopMesh.position.set(cfg.x, cfg.y, 0);
      loopMesh.rotation.z = cfg.tilt;
      registerInkMesh(loopMesh, sockets, palette, {
        role: 'paper',
        outlineThickness: 0.014,
        seed: spec.seed + 30 + idx,
      });
      sockets.propPivot.add(loopMesh);
    }

    const ribbonGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0.56, 0),
        new THREE.Vector3(-0.11, 0.36, 0.03),
        new THREE.Vector3(-0.08, 0.14, -0.02),
      ],
      (t) => 0.018 * (1 - t * 0.72),
      10,
      6
    );
    const ribbonMesh = new THREE.Mesh(ribbonGeom, palette.inkCloth);
    ribbonMesh.name = 'acolyteStaffRibbon';
    registerInkMesh(ribbonMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.008,
      seed: spec.seed + 37,
    });
    sockets.propPivot.add(ribbonMesh);
  }
}

function buildSkullElderHaiweng(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets
): void {
  attachOptionalPivots(sockets, {
    cloakPos: [0, 1.34, 0],
    propPos: [-0.56, 1.0, 0.1],
    orbitPos: [0, 1.06, 0],
  });
  sockets.headPivot.position.set(0, 1.44, 0.08);

  sockets.root.add(createDryBrushGroundNode(palette, sockets, 0.86, 4, spec.seed));

  for (const side of [-1, 1]) {
    const legGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.14, 0.42, 0),
        new THREE.Vector3(side * 0.16, 0.2, 0.02),
        new THREE.Vector3(side * 0.17, 0.01, 0.03),
      ],
      (t) => 0.052 * (1 - t * 0.25),
      10,
      8
    );
    const legMesh = new THREE.Mesh(legGeom, palette.inkDark);
    legMesh.name = side < 0 ? 'haiwengLegL' : 'haiwengLegR';
    registerInkMesh(legMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.018,
      seed: spec.seed + (side < 0 ? 1 : 2),
    });
    sockets.bodyPivot.add(legMesh);
  }

  const underRobeGeom = createSafeTatteredCloakGeometry({
    topRadius: 0.26,
    bottomRadius: 0.58,
    height: 1.28,
    radialSegments: 30,
    heightSegments: 12,
    tearDepth: 0.13,
    flareBackZ: -0.2,
    seed: spec.seed + 3,
  });
  const underRobe = new THREE.Mesh(underRobeGeom, palette.inkDark);
  underRobe.name = 'haiwengInnerVestment';
  underRobe.position.set(0, 0.7, 0);
  registerInkMesh(underRobe, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.024,
    seed: spec.seed + 5,
  });
  sockets.bodyPivot.add(underRobe);

  const coreTorsoGeom = new THREE.CylinderGeometry(0.22, 0.46, 1.18, 20);
  const coreTorso = new THREE.Mesh(coreTorsoGeom, palette.inkDark);
  coreTorso.name = 'haiwengTorsoCore';
  coreTorso.position.set(0, 0.68, -0.02);
  registerInkMesh(coreTorso, sockets, palette, {
    role: 'ink',
    outlineThickness: 0,
    seed: spec.seed + 6,
  });
  sockets.bodyPivot.add(coreTorso);

  if (sockets.cloakPivot) {
    const outerMantleGeom = createSafeTatteredCloakGeometry({
      topRadius: 0.32,
      bottomRadius: 0.66,
      height: 0.92,
      radialSegments: 30,
      heightSegments: 10,
      tearDepth: 0.19,
      flareBackZ: -0.25,
      seed: spec.seed + 7,
    });
    const outerMantle = new THREE.Mesh(outerMantleGeom, palette.inkCloth);
    outerMantle.name = 'haiwengOuterVestment';
    outerMantle.position.set(0, -0.44, -0.02);
    registerInkMesh(outerMantle, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.025,
      seed: spec.seed + 9,
    });
    sockets.cloakPivot.add(outerMantle);

    const yokeGeom = new THREE.TorusGeometry(0.31, 0.055, 12, 26);
    yokeGeom.scale(1.08, 0.95, 0.62);
    const yokeMesh = new THREE.Mesh(yokeGeom, palette.paperBone);
    yokeMesh.name = 'haiwengCeremonialYoke';
    yokeMesh.position.set(0, -0.04, 0.02);
    yokeMesh.rotation.x = Math.PI * 0.5 + 0.18;
    registerInkMesh(yokeMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: spec.seed + 11,
    });
    sockets.cloakPivot.add(yokeMesh);

    for (const side of [-1, 1]) {
      const stoleStripGeom = createCurvedTornSheetGeometry({
        width: 0.11,
        height: 0.78,
        thickness: 0.022,
        curlZ: 0.03,
        arcZ: 0.02,
        twist: side * 0.06,
        tearAmp: 0.04,
        seed: spec.seed + 13 + side,
      });
      const stoleStrip = new THREE.Mesh(stoleStripGeom, palette.paperCloth);
      stoleStrip.name = side < 0 ? 'haiwengStoleL' : 'haiwengStoleR';
      stoleStrip.position.set(side * 0.13, -0.52, 0.36);
      stoleStrip.rotation.x = -0.22;
      registerInkMesh(stoleStrip, sockets, palette, {
        role: 'paper',
        outlineThickness: 0.015,
        seed: spec.seed + 15 + side,
      });
      sockets.cloakPivot.add(stoleStrip);
    }
  }

  const cowlGeom = createHoodGeometry({
    radius: 0.32,
    pointBack: -0.34,
    pointUp: 0.14,
    seed: spec.seed + 21,
  });
  const cowlMesh = new THREE.Mesh(cowlGeom, palette.inkDark);
  cowlMesh.name = 'haiwengElderCowl';
  cowlMesh.position.set(0, 0.02, -0.04);
  registerInkMesh(cowlMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.024,
    seed: spec.seed + 23,
  });
  sockets.headPivot.add(cowlMesh);

  const ramHeadGeom = createSculptedHeadGeometry({
    rx: 0.22,
    ry: 0.25,
    rz: 0.25,
    snoutLength: 0.16,
    snoutRadius: 0.38,
    snoutDrop: -0.18,
    cheekPuff: 0.06,
  });
  const ramHead = new THREE.Mesh(ramHeadGeom, palette.paperFace);
  ramHead.name = 'haiwengRamHead';
  ramHead.position.set(0, -0.01, 0.05);
  registerInkMesh(ramHead, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.024,
    seed: spec.seed + 25,
  });
  sockets.headPivot.add(ramHead);

  for (const side of [-1, 1]) {
    const earGeom = createEarGeometry({
      length: 0.22,
      width: 0.068,
      thickness: 0.034,
      curve: -0.05,
    });
    const earMesh = new THREE.Mesh(earGeom, palette.paperFace);
    earMesh.name = side < 0 ? 'haiwengDroopEarL' : 'haiwengDroopEarR';
    earMesh.position.set(side * 0.21, 0.02, 0.02);
    earMesh.rotation.set(0.15, 0, side * 1.92);
    registerInkMesh(earMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: spec.seed + 27 + side,
    });
    sockets.headPivot.add(earMesh);

    const hornPts: THREE.Vector3[] = [];
    const steps = 16;
    for (let s = 0; s <= steps; s += 1) {
      const u = s / steps;
      const theta = u * Math.PI * 2.15;
      const spiralR = 0.24 - u * 0.085;
      const hx = side * (0.16 + u * 0.36 + Math.sin(theta * 0.5) * 0.08);
      const hy = 0.14 + Math.sin(theta + 0.35) * spiralR;
      const hz = -0.02 - Math.cos(theta + 0.35) * spiralR + u * 0.12;
      hornPts.push(new THREE.Vector3(hx, hy, hz));
    }
    const hornCurve = new THREE.CatmullRomCurve3(hornPts);
    const hornGeom = createTaperedTubeGeometry(
      hornPts,
      (t) => 0.078 * (1 - Math.pow(t, 1.15) * 0.84),
      28,
      12
    );
    const hornMesh = new THREE.Mesh(hornGeom, palette.inkDark);
    hornMesh.name = side < 0 ? 'haiwengSpiralHornL' : 'haiwengSpiralHornR';
    registerInkMesh(hornMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.022,
      seed: spec.seed + 31 + side,
    });
    sockets.headPivot.add(hornMesh);

    for (let rIdx = 1; rIdx <= 5; rIdx += 1) {
      const u = rIdx / 6.5;
      const pt = hornCurve.getPointAt(u);
      const tan = hornCurve.getTangentAt(u);
      const rad = 0.078 * (1 - Math.pow(u, 1.15) * 0.84);
      const ribGeom = new THREE.TorusGeometry(rad * 1.02, 0.011, 8, 14);
      const ribMesh = new THREE.Mesh(ribGeom, palette.paperBone);
      ribMesh.name = `haiwengHornRib_${side < 0 ? 'L' : 'R'}_${rIdx}`;
      ribMesh.position.copy(pt);
      ribMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      registerInkMesh(ribMesh, sockets, palette, {
        role: 'paper',
        outlineThickness: 0.006,
        seed: spec.seed + 40 + rIdx,
      });
      sockets.headPivot.add(ribMesh);
    }

    const eyeGeom = new THREE.SphereGeometry(0.032, 12, 10);
    const eyeMesh = new THREE.Mesh(eyeGeom, palette.eyeBlack);
    eyeMesh.name = side < 0 ? 'haiwengEyeL' : 'haiwengEyeR';
    eyeMesh.position.set(side * 0.095, 0.03, 0.27);
    registerInkMesh(eyeMesh, sockets, palette, {
      role: 'eye',
      outlineThickness: 0,
      seed: spec.seed + 51 + side,
    });
    sockets.headPivot.add(eyeMesh);
  }

  for (let b = -1; b <= 1; b += 1) {
    const len = b === 0 ? 0.36 : 0.27;
    const beardGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(b * 0.055, -0.17, 0.28),
        new THREE.Vector3(b * 0.075, -0.17 - len * 0.55, 0.3),
        new THREE.Vector3(b * 0.06, -0.17 - len, 0.26),
      ],
      (t) => (b === 0 ? 0.048 : 0.034) * (1 - t * 0.85),
      10,
      8
    );
    const beardMesh = new THREE.Mesh(beardGeom, palette.paperFace);
    beardMesh.name = `haiwengBeardLock_${b + 1}`;
    registerInkMesh(beardMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.015,
      seed: spec.seed + 56 + b,
    });
    sockets.headPivot.add(beardMesh);
  }

  if (sockets.orbitPivot) {
    const talismanCount = 5;
    for (let i = 0; i < talismanCount; i += 1) {
      const angle = (i / talismanCount) * Math.PI * 2;
      const rad = 0.72;
      const talismanGroup = new THREE.Group();
      talismanGroup.name = `haiwengBoneTalisman_${i}`;
      talismanGroup.position.set(
        Math.cos(angle) * rad,
        Math.sin(angle * 2) * 0.12,
        Math.sin(angle) * rad
      );
      talismanGroup.rotation.y = -angle + Math.PI * 0.5;

      const plaqueGeom = createSlabPlateGeometry(0.12, 0.28, 0.026, 0.38);
      const plaqueMesh = new THREE.Mesh(plaqueGeom, palette.paperBone);
      plaqueMesh.name = `haiwengTalismanBone_${i}`;
      registerInkMesh(plaqueMesh, sockets, palette, {
        role: 'paper',
        outlineThickness: 0.016,
        seed: spec.seed + 60 + i,
      });
      talismanGroup.add(plaqueMesh);

      const loopGeom = new THREE.TorusGeometry(0.028, 0.009, 8, 14);
      const loopMesh = new THREE.Mesh(loopGeom, palette.inkDark);
      loopMesh.name = `haiwengTalismanRing_${i}`;
      loopMesh.position.set(0, 0.16, 0);
      registerInkMesh(loopMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.006,
        seed: spec.seed + 70 + i,
      });
      talismanGroup.add(loopMesh);

      for (const faceSign of [1, -1]) {
        const runeGeom = new THREE.BoxGeometry(0.02, 0.15, 0.008);
        const runeMesh = new THREE.Mesh(runeGeom, palette.inkDark);
        runeMesh.name = `haiwengTalismanRune_${i}_${faceSign > 0 ? 'f' : 'b'}`;
        runeMesh.position.set(0, -0.01, faceSign * 0.016);
        registerInkMesh(runeMesh, sockets, palette, {
          role: 'ink',
          outlineThickness: 0,
          seed: spec.seed + 75 + i,
        });
        talismanGroup.add(runeMesh);
      }

      sockets.orbitPivot.add(talismanGroup);
    }
  }

  if (sockets.propPivot) {
    const staffGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0.02, -0.99, 0),
        new THREE.Vector3(-0.02, -0.25, 0.02),
        new THREE.Vector3(0.01, 0.45, -0.01),
        new THREE.Vector3(0, 0.88, 0),
      ],
      (t) => 0.038 * (1 - t * 0.15),
      20,
      10
    );
    const staffMesh = new THREE.Mesh(staffGeom, palette.inkDark);
    staffMesh.name = 'haiwengSkullStaffShaft';
    registerInkMesh(staffMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.02,
      seed: spec.seed + 81,
    });
    sockets.propPivot.add(staffMesh);

    const skullGeom = createSculptedHeadGeometry({
      rx: 0.12,
      ry: 0.15,
      rz: 0.14,
      snoutLength: 0.1,
      snoutRadius: 0.35,
      snoutDrop: -0.22,
      cheekPuff: -0.04,
    });
    const skullMesh = new THREE.Mesh(skullGeom, palette.paperBone);
    skullMesh.name = 'haiwengStaffHornedSkull';
    skullMesh.position.set(0, 0.96, 0.03);
    registerInkMesh(skullMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: spec.seed + 83,
    });
    sockets.propPivot.add(skullMesh);

    for (const side of [-1, 1]) {
      const socketGeom = new THREE.SphereGeometry(0.026, 10, 10);
      const socketMesh = new THREE.Mesh(socketGeom, palette.eyeBlack);
      socketMesh.name = side < 0 ? 'haiwengStaffSkullSocketL' : 'haiwengStaffSkullSocketR';
      socketMesh.position.set(side * 0.055, 0.97, 0.15);
      registerInkMesh(socketMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: spec.seed + 85 + side,
      });
      sockets.propPivot.add(socketMesh);

      const staffHornGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.08, 1.04, 0.01),
          new THREE.Vector3(side * 0.24, 1.15, -0.04),
          new THREE.Vector3(side * 0.3, 1.01, -0.02),
          new THREE.Vector3(side * 0.21, 0.95, 0.06),
        ],
        (t) => 0.036 * (1 - t * 0.85),
        14,
        8
      );
      const staffHornMesh = new THREE.Mesh(staffHornGeom, palette.inkDark);
      staffHornMesh.name = side < 0 ? 'haiwengStaffHornL' : 'haiwengStaffHornR';
      registerInkMesh(staffHornMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.015,
        seed: spec.seed + 89 + side,
      });
      sockets.propPivot.add(staffHornMesh);

      const pennantGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.03, 0.8, 0),
          new THREE.Vector3(side * 0.16, 0.56, 0.04 * side),
          new THREE.Vector3(side * 0.12, 0.26, -0.03 * side),
        ],
        (t) => 0.024 * (1 - t * 0.78),
        10,
        6
      );
      const pennantMesh = new THREE.Mesh(pennantGeom, palette.inkCloth);
      pennantMesh.name = side < 0 ? 'haiwengStaffRibbonL' : 'haiwengStaffRibbonR';
      registerInkMesh(pennantMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.01,
        seed: spec.seed + 93 + side,
      });
      sockets.propPivot.add(pennantMesh);
    }
  }
}

function buildUnnamedTitan(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets
): void {
  attachOptionalPivots(sockets, {
    cloakPos: [0, 0.96, 0],
    orbitPos: [0, 1.08, 0],
  });
  sockets.headPivot.position.set(0, 1.44, 0.02);

  sockets.root.add(createDryBrushGroundNode(palette, sockets, 0.94, 4, spec.seed));

  const titanBodyGeom = createAbyssalTitanDomeGeometry(spec.seed);
  const titanBodyMesh = new THREE.Mesh(titanBodyGeom, palette.inkDark);
  titanBodyMesh.name = 'titanAbyssalDomeMass';
  registerInkMesh(titanBodyMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.028,
    seed: spec.seed + 1,
  });
  sockets.bodyPivot.add(titanBodyMesh);

  for (let dIdx = 0; dIdx < 5; dIdx += 1) {
    const yPos = 0.48 + dIdx * 0.22;
    const ridgeLen = 0.14 + Math.sin((dIdx / 4) * Math.PI) * 0.09;
    const dorsalGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, yPos, -0.46),
        new THREE.Vector3(0, yPos + 0.06, -0.46 - ridgeLen * 0.6),
        new THREE.Vector3(0, yPos + 0.12, -0.46 - ridgeLen),
      ],
      (t) => 0.045 * (1 - t * 0.88),
      8,
      6
    );
    const dorsalMesh = new THREE.Mesh(dorsalGeom, palette.inkDark);
    dorsalMesh.name = `titanDorsalSpine_${dIdx}`;
    registerInkMesh(dorsalMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.014,
      seed: spec.seed + 5 + dIdx,
    });
    sockets.bodyPivot.add(dorsalMesh);
  }

  if (sockets.cloakPivot) {
    for (let p = 0; p < 8; p += 1) {
      const angle = (p / 8) * Math.PI * 2 + 0.22;
      const rx = Math.cos(angle) * 0.62;
      const rz = Math.sin(angle) * 0.52;
      const finGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(rx * 0.88, -0.5, rz * 0.88),
          new THREE.Vector3(rx * 1.04, -0.72, rz * 1.04),
          new THREE.Vector3(rx * 1.14, -0.9, rz * 1.14),
        ],
        (t) => 0.062 * (1 - t * 0.88),
        8,
        6
      );
      const finMesh = new THREE.Mesh(finGeom, palette.inkDark);
      finMesh.name = `titanJaggedSkirtPeak_${p}`;
      registerInkMesh(finMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.016,
        seed: spec.seed + 15 + p,
      });
      sockets.cloakPivot.add(finMesh);
    }
  }

  const bellyMawGeom = createSlabPlateGeometry(0.48, 0.64, 0.18, 0.48);
  const bellyPos = bellyMawGeom.attributes.position;
  for (let i = 0; i < bellyPos.count; i += 1) {
    const bx = bellyPos.getX(i);
    const by = bellyPos.getY(i);
    const bz = bellyPos.getZ(i);
    const archNarrow = by > 0 ? 1 - Math.pow(by / 0.32, 1.8) * 0.24 : 1;
    bellyPos.setXYZ(i, bx * archNarrow, by, bz - bx * bx * 0.55);
  }
  bellyPos.needsUpdate = true;
  bellyMawGeom.computeVertexNormals();

  const bellyMawMesh = new THREE.Mesh(bellyMawGeom, palette.paperFace);
  bellyMawMesh.name = 'titanBellyWhiteMaw';
  bellyMawMesh.position.set(0, 0.74, 0.49);
  registerInkMesh(bellyMawMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.022,
    seed: spec.seed + 29,
  });
  sockets.bodyPivot.add(bellyMawMesh);

  for (let r = 0; r < 4; r += 1) {
    const ribY = 0.54 + r * 0.135;
    for (const side of [-1, 1]) {
      const ribGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.27, ribY, 0.5),
          new THREE.Vector3(side * 0.16, ribY - 0.015, 0.585),
          new THREE.Vector3(side * 0.045, ribY - 0.025, 0.605),
        ],
        (t) => 0.032 * (1 - t * 0.72),
        8,
        6
      );
      const ribMesh = new THREE.Mesh(ribGeom, palette.inkDark);
      ribMesh.name = `titanBellyRibTooth_${r}_${side < 0 ? 'L' : 'R'}`;
      registerInkMesh(ribMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.008,
        seed: spec.seed + 35 + r * 2 + (side < 0 ? 0 : 1),
      });
      sockets.bodyPivot.add(ribMesh);
    }
  }

  for (let col = -1; col <= 1; col += 1) {
    for (let seg = 0; seg < 3; seg += 1) {
      const glyphGeom = new THREE.BoxGeometry(0.018, 0.075, 0.014);
      const glyphMesh = new THREE.Mesh(glyphGeom, palette.inkDark);
      glyphMesh.name = `titanTrappedNameGlyph_${col + 1}_${seg}`;
      glyphMesh.position.set(col * 0.075, 0.56 + seg * 0.16, 0.585);
      registerInkMesh(glyphMesh, sockets, palette, {
        role: 'facial',
        outlineThickness: 0,
        seed: spec.seed + 50 + col * 3 + seg,
      });
      sockets.bodyPivot.add(glyphMesh);
    }
  }

  for (const side of [-1, 1]) {
    const mainBeamGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.28, 0.12, 0),
        new THREE.Vector3(side * 0.48, 0.3, -0.02),
        new THREE.Vector3(side * 0.58, 0.52, -0.03),
        new THREE.Vector3(side * 0.49, 0.72, 0.01),
      ],
      (t) => 0.042 * (1 - t * 0.76),
      18,
      8
    );
    const mainBeamMesh = new THREE.Mesh(mainBeamGeom, palette.inkDark);
    mainBeamMesh.name = side < 0 ? 'titanAntlerBeamL' : 'titanAntlerBeamR';
    registerInkMesh(mainBeamMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.016,
      seed: spec.seed + 61 + side,
    });
    sockets.headPivot.add(mainBeamMesh);

    const browTineGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.41, 0.24, -0.01),
        new THREE.Vector3(side * 0.34, 0.41, 0.03),
        new THREE.Vector3(side * 0.29, 0.52, 0.05),
      ],
      (t) => 0.026 * (1 - t * 0.82),
      10,
      6
    );
    const browTineMesh = new THREE.Mesh(browTineGeom, palette.inkDark);
    browTineMesh.name = side < 0 ? 'titanAntlerBrowTineL' : 'titanAntlerBrowTineR';
    registerInkMesh(browTineMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.012,
      seed: spec.seed + 65 + side,
    });
    sockets.headPivot.add(browTineMesh);

    const outerTineGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.54, 0.43, -0.02),
        new THREE.Vector3(side * 0.69, 0.51, -0.04),
        new THREE.Vector3(side * 0.77, 0.62, -0.02),
      ],
      (t) => 0.025 * (1 - t * 0.84),
      10,
      6
    );
    const outerTineMesh = new THREE.Mesh(outerTineGeom, palette.inkDark);
    outerTineMesh.name = side < 0 ? 'titanAntlerOuterTineL' : 'titanAntlerOuterTineR';
    registerInkMesh(outerTineMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.012,
      seed: spec.seed + 69 + side,
    });
    sockets.headPivot.add(outerTineMesh);

    const crownForkGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.55, 0.58, -0.02),
        new THREE.Vector3(side * 0.63, 0.71, 0),
        new THREE.Vector3(side * 0.62, 0.81, 0.03),
      ],
      (t) => 0.022 * (1 - t * 0.85),
      8,
      6
    );
    const crownForkMesh = new THREE.Mesh(crownForkGeom, palette.inkDark);
    crownForkMesh.name = side < 0 ? 'titanAntlerCrownForkL' : 'titanAntlerCrownForkR';
    registerInkMesh(crownForkMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.011,
      seed: spec.seed + 73 + side,
    });
    sockets.headPivot.add(crownForkMesh);

    const eyeGeom = new THREE.SphereGeometry(0.082, 16, 14);
    eyeGeom.scale(1.06, 1.06, 0.46);
    const eyeMesh = new THREE.Mesh(eyeGeom, palette.eyeWhite);
    eyeMesh.name = side < 0 ? 'titanWideStaringEyeL' : 'titanWideStaringEyeR';
    eyeMesh.position.set(side * 0.21, -0.15, 0.47);
    eyeMesh.rotation.y = side * 0.24;
    registerInkMesh(eyeMesh, sockets, palette, {
      role: 'eye',
      outlineThickness: 0.012,
      seed: spec.seed + 77 + side,
    });
    sockets.headPivot.add(eyeMesh);
  }

  if (sockets.orbitPivot) {
    const tabletCount = 6;
    for (let i = 0; i < tabletCount; i += 1) {
      const angle = (i / tabletCount) * Math.PI * 2;
      const rad = 0.86 + (i % 2) * 0.08;
      const yOffset = (i % 3 - 1) * 0.24;
      const tablet = addCalligraphySheetNode(sockets.orbitPivot, palette, sockets, {
        name: `titanStolenNameTablet_${i}`,
        width: 0.16,
        height: 0.34,
        curlZ: 0.025,
        arcZ: 0.02,
        twist: (i % 2 === 0 ? 1 : -1) * 0.1,
        strokeLines: 2,
        seed: spec.seed + 90 + i * 7,
      });
      tablet.position.set(
        Math.cos(angle) * rad,
        yOffset,
        Math.sin(angle) * rad
      );
      tablet.rotation.set(
        0.12 * Math.cos(angle),
        -angle + Math.PI * 0.5,
        (i % 2 === 0 ? 1 : -1) * 0.12
      );
    }

    for (let d = 0; d < 8; d += 1) {
      const angle = (d / 8) * Math.PI * 2 + 0.38;
      const isCrownDrop = d % 2 === 0;
      const rad = isCrownDrop ? 0.54 + (d % 3) * 0.08 : 0.94;
      const yPos = isCrownDrop ? 0.62 + (d % 3) * 0.14 : -0.25 + (d % 4) * 0.18;
      const dropGeom = new THREE.SphereGeometry(isCrownDrop ? 0.044 : 0.052, 12, 10);
      dropGeom.scale(1, 1.28, 1);
      const dropMesh = new THREE.Mesh(dropGeom, palette.inkDark);
      dropMesh.name = `titanOrbitInkDroplet_${d}`;
      dropMesh.position.set(Math.cos(angle) * rad, yPos, Math.sin(angle) * rad);
      registerInkMesh(dropMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.01,
        seed: spec.seed + 130 + d,
      });
      sockets.orbitPivot.add(dropMesh);
    }
  }
}

function buildWellKeeperShou(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets
): void {
  attachOptionalPivots(sockets, {
    cloakPos: [0, 1.18, 0],
    propPos: [0.04, 0.92, 0.34],
    orbitPos: [0, 1.14, 0],
  });
  sockets.headPivot.position.set(0, 1.38, 0.05);

  sockets.root.add(createDryBrushGroundNode(palette, sockets, 0.88, 3, spec.seed));

  const outerRippleGeom = new THREE.TorusGeometry(0.68, 0.015, 10, 42);
  const outerRipple = new THREE.Mesh(outerRippleGeom, palette.inkDark);
  outerRipple.name = 'shouWellMirrorOuterRipple';
  outerRipple.position.set(0, 0.016, 0);
  outerRipple.rotation.x = Math.PI * 0.5;
  registerInkMesh(outerRipple, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.006,
    seed: spec.seed + 1,
  });
  sockets.root.add(outerRipple);

  const sacredHaloGeom = new THREE.TorusGeometry(0.5, 0.022, 12, 42);
  const sacredHalo = new THREE.Mesh(sacredHaloGeom, palette.sacredGold);
  sacredHalo.name = 'shouSacredGoldWellHalo';
  sacredHalo.position.set(0, 0.024, 0);
  sacredHalo.rotation.x = Math.PI * 0.5;
  registerInkMesh(sacredHalo, sockets, palette, {
    role: 'ink',
    sacredEvent: 'gold_return',
    outlineThickness: 0.01,
    seed: spec.seed + 3,
  });
  sockets.root.add(sacredHalo);

  for (const side of [-1, 1]) {
    const bootGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.2, 0.42, 0),
        new THREE.Vector3(side * 0.23, 0.18, 0.03),
        new THREE.Vector3(side * 0.24, 0.01, 0.05),
      ],
      (t) => 0.088 * (1 - t * 0.16),
      10,
      10
    );
    const bootMesh = new THREE.Mesh(bootGeom, palette.inkDark);
    bootMesh.name = side < 0 ? 'shouMartialStanceLegL' : 'shouMartialStanceLegR';
    registerInkMesh(bootMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.02,
      seed: spec.seed + 5 + side,
    });
    sockets.bodyPivot.add(bootMesh);
  }

  const torsoCoreGeom = createSculptedHeadGeometry({
    rx: 0.36,
    ry: 0.48,
    rz: 0.32,
    cheekPuff: 0.12,
  });
  const torsoCore = new THREE.Mesh(torsoCoreGeom, palette.paperCloth);
  torsoCore.name = 'shouMonkTorsoCore';
  torsoCore.position.set(0, 0.82, 0);
  registerInkMesh(torsoCore, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.024,
    seed: spec.seed + 9,
  });
  sockets.bodyPivot.add(torsoCore);

  if (sockets.cloakPivot) {
    const monkSkirtGeom = createSafeTatteredCloakGeometry({
      topRadius: 0.34,
      bottomRadius: 0.55,
      height: 0.96,
      radialSegments: 30,
      heightSegments: 10,
      tearDepth: 0.035,
      flareBackZ: -0.14,
      seed: spec.seed + 11,
    });
    const monkSkirt = new THREE.Mesh(monkSkirtGeom, palette.paperCloth);
    monkSkirt.name = 'shouMonasticRobe';
    monkSkirt.position.set(0, -0.56, 0);
    registerInkMesh(monkSkirt, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.025,
      seed: spec.seed + 13,
    });
    sockets.cloakPivot.add(monkSkirt);
  }

  for (const side of [-1, 1]) {
    const lapelGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.18, 1.24, 0.2),
        new THREE.Vector3(side * 0.06, 0.98, 0.32),
        new THREE.Vector3(-side * 0.08, 0.74, 0.35),
      ],
      () => 0.028,
      10,
      8
    );
    const lapelMesh = new THREE.Mesh(lapelGeom, palette.inkDark);
    lapelMesh.name = side < 0 ? 'shouCrossLapelL' : 'shouCrossLapelR';
    registerInkMesh(lapelMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.008,
      seed: spec.seed + 17 + side,
    });
    sockets.bodyPivot.add(lapelMesh);

    const armGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.32, 1.12, 0.02),
        new THREE.Vector3(side * 0.38, 0.94, 0.18),
        new THREE.Vector3(side * 0.22, 0.88 + side * 0.08, 0.33),
      ],
      (t) => 0.11 * (1 - t * 0.26),
      12,
      10
    );
    const armMesh = new THREE.Mesh(armGeom, palette.inkDark);
    armMesh.name = side < 0 ? 'shouPandaArmL' : 'shouPandaArmR';
    registerInkMesh(armMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.022,
      seed: spec.seed + 21 + side,
    });
    sockets.bodyPivot.add(armMesh);
  }

  const sashGeom = new THREE.TorusGeometry(0.36, 0.048, 12, 28);
  sashGeom.scale(1.06, 0.92, 0.95);
  const sashMesh = new THREE.Mesh(sashGeom, palette.inkDark);
  sashMesh.name = 'shouMartialSash';
  sashMesh.position.set(0, 0.72, 0.01);
  sashMesh.rotation.x = Math.PI * 0.5;
  registerInkMesh(sashMesh, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.016,
    seed: spec.seed + 25,
  });
  sockets.bodyPivot.add(sashMesh);

  const pandaTailGeom = new THREE.SphereGeometry(0.085, 12, 10);
  const pandaTail = new THREE.Mesh(pandaTailGeom, palette.inkDark);
  pandaTail.name = 'shouPandaTail';
  pandaTail.position.set(0, 0.52, -0.38);
  registerInkMesh(pandaTail, sockets, palette, {
    role: 'ink',
    outlineThickness: 0.016,
    seed: spec.seed + 27,
  });
  sockets.bodyPivot.add(pandaTail);

  const pandaHeadGeom = createSculptedHeadGeometry({
    rx: 0.31,
    ry: 0.27,
    rz: 0.28,
    snoutLength: 0.09,
    snoutRadius: 0.42,
    snoutDrop: -0.14,
    cheekPuff: 0.14,
  });
  const pandaHead = new THREE.Mesh(pandaHeadGeom, palette.paperFace);
  pandaHead.name = 'shouPandaHead';
  registerInkMesh(pandaHead, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.026,
    seed: spec.seed + 31,
  });
  sockets.headPivot.add(pandaHead);

  for (const side of [-1, 1]) {
    const earGeom = createEarGeometry({
      length: 0.15,
      width: 0.115,
      thickness: 0.075,
      roundTip: true,
    });
    const earMesh = new THREE.Mesh(earGeom, palette.inkDark);
    earMesh.name = side < 0 ? 'shouPandaEarL' : 'shouPandaEarR';
    earMesh.position.set(side * 0.23, 0.18, -0.02);
    earMesh.rotation.z = -side * 0.38;
    registerInkMesh(earMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.02,
      seed: spec.seed + 33 + side,
    });
    sockets.headPivot.add(earMesh);

    const patchGeom = new THREE.SphereGeometry(0.088, 14, 12);
    patchGeom.scale(1.06, 0.82, 0.42);
    const patchMesh = new THREE.Mesh(patchGeom, palette.inkDark);
    patchMesh.name = side < 0 ? 'shouPandaEyePatchL' : 'shouPandaEyePatchR';
    patchMesh.position.set(side * 0.125, 0.01, 0.245);
    patchMesh.rotation.set(-0.08, side * 0.24, side * 0.28);
    registerInkMesh(patchMesh, sockets, palette, {
      role: 'facial',
      outlineThickness: 0.008,
      seed: spec.seed + 37 + side,
    });
    sockets.headPivot.add(patchMesh);

    const eyeGeom = new THREE.SphereGeometry(0.024, 10, 10);
    const eyeMesh = new THREE.Mesh(eyeGeom, palette.eyeWhite);
    eyeMesh.name = side < 0 ? 'shouPandaEyeL' : 'shouPandaEyeR';
    eyeMesh.position.set(side * 0.12, 0.02, 0.285);
    registerInkMesh(eyeMesh, sockets, palette, {
      role: 'eye',
      outlineThickness: 0,
      seed: spec.seed + 41 + side,
    });
    sockets.headPivot.add(eyeMesh);
  }

  const noseGeom = new THREE.SphereGeometry(0.038, 12, 10);
  noseGeom.scale(1.25, 0.85, 0.8);
  const noseMesh = new THREE.Mesh(noseGeom, palette.inkDark);
  noseMesh.name = 'shouPandaNose';
  noseMesh.position.set(0, -0.055, 0.345);
  registerInkMesh(noseMesh, sockets, palette, {
    role: 'facial',
    outlineThickness: 0,
    seed: spec.seed + 45,
  });
  sockets.headPivot.add(noseMesh);

  if (sockets.orbitPivot) {
    const beadRing = new THREE.Group();
    beadRing.name = 'shouPrayerBeadHalo';
    beadRing.rotation.set(0.32, 0, -0.22);
    sockets.orbitPivot.add(beadRing);

    const beadCount = 12;
    const ringRadius = 0.68;
    for (let i = 0; i < beadCount; i += 1) {
      const angle = (i / beadCount) * Math.PI * 2;
      const isMaster = i % 4 === 0;
      const beadRadius = isMaster ? 0.084 : 0.068;
      const beadGeom = new THREE.SphereGeometry(beadRadius, 16, 14);
      const isSacredGuru = i === 0;
      const beadMat = isSacredGuru
        ? palette.sacredGold
        : isMaster
        ? palette.inkDark
        : palette.paperBone;
      const beadMesh = new THREE.Mesh(beadGeom, beadMat);
      beadMesh.name = `shouGiantPrayerBead_${i}`;
      beadMesh.position.set(
        Math.cos(angle) * ringRadius,
        Math.sin(angle * 2) * 0.04,
        Math.sin(angle) * ringRadius
      );
      registerInkMesh(beadMesh, sockets, palette, {
        role: isMaster ? 'ink' : 'paper',
        sacredEvent: isSacredGuru ? 'gold_return' : undefined,
        outlineThickness: 0.017,
        seed: spec.seed + 50 + i,
      });
      beadRing.add(beadMesh);
    }
  }

  if (sockets.propPivot) {
    const staffHolder = new THREE.Group();
    staffHolder.name = 'shouTwoHandedBambooStaff';
    staffHolder.rotation.set(0.14, 0.22, -1.04);
    sockets.propPivot.add(staffHolder);

    const bambooLen = 1.98;
    const bambooGeom = new THREE.CylinderGeometry(0.036, 0.04, bambooLen, 14, 6);
    const bambooMesh = new THREE.Mesh(bambooGeom, palette.dryBrushWood);
    bambooMesh.name = 'shouBambooPole';
    registerInkMesh(bambooMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.02,
      seed: spec.seed + 71,
    });
    staffHolder.add(bambooMesh);

    const nodePositions = [-0.78, -0.46, -0.14, 0.18, 0.5, 0.82];
    nodePositions.forEach((ny, idx) => {
      const nodeGeom = new THREE.TorusGeometry(0.044, 0.013, 8, 18);
      const nodeMesh = new THREE.Mesh(nodeGeom, palette.inkDark);
      nodeMesh.name = `shouBambooNode_${idx}`;
      nodeMesh.position.set(0, ny, 0);
      nodeMesh.rotation.x = Math.PI * 0.5;
      registerInkMesh(nodeMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.008,
        seed: spec.seed + 75 + idx,
      });
      staffHolder.add(nodeMesh);
    });

    for (let leaf = 0; leaf < 2; leaf += 1) {
      const side = leaf === 0 ? 1 : -1;
      const leafGeom = createEarGeometry({
        length: 0.2,
        width: 0.038,
        thickness: 0.012,
        curve: 0.04,
      });
      const leafMesh = new THREE.Mesh(leafGeom, palette.inkDark);
      leafMesh.name = `shouBambooLeaf_${leaf}`;
      leafMesh.position.set(0.03, 0.84, 0);
      leafMesh.rotation.set(0.2 * side, 0, -0.9 - leaf * 0.35);
      registerInkMesh(leafMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.008,
        seed: spec.seed + 85 + leaf,
      });
      staffHolder.add(leafMesh);
    }

    const tasselGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0.78, 0),
        new THREE.Vector3(0.14, 0.68, 0.04),
        new THREE.Vector3(0.26, 0.56, 0.02),
      ],
      (t) => 0.02 * (1 - t * 0.45),
      10,
      6
    );
    const tasselMesh = new THREE.Mesh(tasselGeom, palette.inkDark);
    tasselMesh.name = 'shouBambooTassel';
    registerInkMesh(tasselMesh, sockets, palette, {
      role: 'ink',
      outlineThickness: 0.008,
      seed: spec.seed + 91,
    });
    staffHolder.add(tasselMesh);
  }
}

function addEchoSpeciesEars(
  headPivot: THREE.Group,
  earKind: SpeciesEarKind,
  palette: SumiPalette,
  sockets: RigSockets,
  seed: number
): void {
  if (earKind === 'bird_none') return;

  for (const side of [-1, 1]) {
    if (earKind === 'panda_round') {
      const earGeom = createEarGeometry({
        length: 0.13,
        width: 0.1,
        thickness: 0.065,
        roundTip: true,
      });
      const earMesh = new THREE.Mesh(earGeom, palette.paperFace);
      earMesh.name = side < 0 ? 'echoEarL' : 'echoEarR';
      earMesh.position.set(side * 0.2, 0.16, -0.02);
      earMesh.rotation.z = -side * 0.35;
      registerInkMesh(earMesh, sockets, palette, {
        role: 'paper',
        outlineThickness: 0.022,
        seed: seed + side,
      });
      headPivot.add(earMesh);
      continue;
    }

    const isRabbit = earKind === 'rabbit_tall';
    const isDroop = earKind === 'ram_droop' || earKind === 'yak_side';
    const length = isRabbit
      ? 0.42
      : earKind === 'fox_pointed' || earKind === 'wolf_upright'
      ? 0.27
      : earKind === 'cat_wide'
      ? 0.22
      : 0.19;
    const width = earKind === 'cat_wide' || earKind === 'fox_pointed' ? 0.088 : 0.068;

    const earGeom = createEarGeometry({
      length,
      width,
      thickness: 0.036,
      curve: isRabbit ? -0.05 : 0.03,
    });
    const earMesh = new THREE.Mesh(earGeom, palette.paperFace);
    earMesh.name = side < 0 ? 'echoEarL' : 'echoEarR';

    if (isDroop) {
      earMesh.position.set(side * 0.21, 0.03, 0.01);
      earMesh.rotation.set(0.1, 0, side * 1.72);
    } else if (earKind === 'dragon_frill') {
      earMesh.position.set(side * 0.2, 0.06, -0.02);
      earMesh.rotation.set(-0.2, -side * 0.3, -side * 1.05);
    } else {
      earMesh.position.set(side * (isRabbit ? 0.11 : 0.15), 0.18, 0);
      earMesh.rotation.z = -side * (isRabbit ? 0.14 : 0.28);
    }

    registerInkMesh(earMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.022,
      seed: seed + 3 + side,
    });
    headPivot.add(earMesh);
  }
}

function addEchoSpeciesHorns(
  headPivot: THREE.Group,
  hornKind: SpeciesHornKind,
  palette: SumiPalette,
  sockets: RigSockets,
  seed: number
): void {
  if (hornKind === 'none') return;

  for (const side of [-1, 1]) {
    let pts: THREE.Vector3[];
    if (hornKind === 'ram_spiral') {
      pts = [
        new THREE.Vector3(side * 0.15, 0.16, 0),
        new THREE.Vector3(side * 0.34, 0.27, -0.09),
        new THREE.Vector3(side * 0.42, 0.08, -0.14),
        new THREE.Vector3(side * 0.33, -0.05, 0.03),
      ];
    } else if (hornKind === 'yak_wide') {
      pts = [
        new THREE.Vector3(side * 0.2, 0.14, 0.02),
        new THREE.Vector3(side * 0.44, 0.15, 0.04),
        new THREE.Vector3(side * 0.54, 0.32, 0.08),
      ];
    } else if (hornKind === 'faded_crescent') {
      const topY = side < 0 ? 0.44 : 0.3;
      pts = [
        new THREE.Vector3(side * 0.13, 0.18, 0.01),
        new THREE.Vector3(side * 0.24, 0.31, -0.02),
        new THREE.Vector3(side * 0.17, topY, 0.03),
      ];
    } else {
      pts = [
        new THREE.Vector3(side * 0.12, 0.18, 0),
        new THREE.Vector3(side * 0.22, 0.33, -0.09),
        new THREE.Vector3(side * 0.25, 0.46, -0.16),
      ];
    }

    const hornGeom = createTaperedTubeGeometry(
      pts,
      (t) => 0.052 * (1 - t * 0.84),
      16,
      8
    );
    const hornMesh = new THREE.Mesh(hornGeom, palette.paperBone);
    hornMesh.name = side < 0 ? 'echoHornL' : 'echoHornR';
    registerInkMesh(hornMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: seed + 11 + side,
    });
    headPivot.add(hornMesh);
  }
}

function addEchoSpeciesTail(
  tailPivot: THREE.Group,
  tailKind: TailKind,
  palette: SumiPalette,
  sockets: RigSockets,
  seed: number
): void {
  if (tailKind === 'none') return;

  if (tailKind === 'rabbit_puff') {
    const puffGeom = new THREE.SphereGeometry(0.095, 12, 10);
    const puffMesh = new THREE.Mesh(puffGeom, palette.paperCloth);
    puffMesh.name = 'echoTailPuff';
    puffMesh.position.set(0, 0.02, -0.06);
    registerInkMesh(puffMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: seed + 21,
    });
    tailPivot.add(puffMesh);
    return;
  }

  const isBushy = tailKind === 'fox_bushy' || tailKind === 'wolf_brush';
  const pts =
    tailKind === 'cat_slender'
      ? [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.04, 0.14, -0.18),
          new THREE.Vector3(-0.04, 0.34, -0.28),
          new THREE.Vector3(0.05, 0.48, -0.22),
        ]
      : [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0.09, -0.22),
          new THREE.Vector3(0, 0.24, -0.38),
          new THREE.Vector3(0, 0.36, -0.44),
        ];

  const tailGeom = createTaperedTubeGeometry(
    pts,
    (t) =>
      isBushy
        ? (0.045 + Math.sin(t * Math.PI) * 0.095) * (1 - t * 0.35)
        : 0.042 * (1 - t * 0.72),
    16,
    10
  );
  const tailMesh = new THREE.Mesh(tailGeom, palette.paperCloth);
  tailMesh.name = 'echoSpeciesTail';
  registerInkMesh(tailMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.022,
    seed: seed + 23,
  });
  tailPivot.add(tailMesh);
}

function addEchoSignatureProp(
  propPivot: THREE.Group,
  propKind: SignaturePropKind,
  palette: SumiPalette,
  sockets: RigSockets,
  seed: number
): void {
  if (propKind === 'none') return;

  const shaftGeom = createTaperedTubeGeometry(
    [
      new THREE.Vector3(0.01, -0.92, 0),
      new THREE.Vector3(-0.01, -0.24, 0.01),
      new THREE.Vector3(0.01, 0.36, 0),
      new THREE.Vector3(0, 0.74, 0.02),
    ],
    (t) => 0.028 * (1 - t * 0.16),
    18,
    8
  );
  const shaftMesh = new THREE.Mesh(shaftGeom, palette.paperBone);
  shaftMesh.name = 'echoStaffShaft';
  registerInkMesh(shaftMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.018,
    seed: seed + 31,
  });
  propPivot.add(shaftMesh);

  if (propKind === 'bell_staff' || propKind === 'lantern_staff') {
    const crookGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0.72, 0.02),
        new THREE.Vector3(0.09, 0.86, 0.06),
        new THREE.Vector3(0.18, 0.78, 0.1),
      ],
      (t) => 0.024 * (1 - t * 0.35),
      12,
      8
    );
    const crookMesh = new THREE.Mesh(crookGeom, palette.paperBone);
    crookMesh.name = 'echoStaffCrook';
    registerInkMesh(crookMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: seed + 33,
    });
    propPivot.add(crookMesh);

    if (propKind === 'bell_staff') {
      const bellGeom = new THREE.ConeGeometry(0.065, 0.11, 14);
      const bellMesh = new THREE.Mesh(bellGeom, palette.paperFace);
      bellMesh.name = 'echoHollowBell';
      bellMesh.position.set(0.18, 0.69, 0.1);
      registerInkMesh(bellMesh, sockets, palette, {
        role: 'paper',
        outlineThickness: 0.016,
        seed: seed + 35,
      });
      propPivot.add(bellMesh);
    } else {
      const lanternGeom = new THREE.OctahedronGeometry(0.095, 1);
      lanternGeom.scale(0.85, 1.25, 0.85);
      const lanternMesh = new THREE.Mesh(lanternGeom, palette.paperFace);
      lanternMesh.name = 'echoHollowLantern';
      lanternMesh.position.set(0.18, 0.64, 0.1);
      registerInkMesh(lanternMesh, sockets, palette, {
        role: 'paper',
        outlineThickness: 0.018,
        seed: seed + 35,
      });
      propPivot.add(lanternMesh);
    }
  } else if (propKind === 'crescent_staff') {
    const crescentGeom = new THREE.TorusGeometry(0.095, 0.022, 10, 20, Math.PI * 1.45);
    const crescentMesh = new THREE.Mesh(crescentGeom, palette.paperFace);
    crescentMesh.name = 'echoStaffCrescent';
    crescentMesh.position.set(0, 0.84, 0.02);
    crescentMesh.rotation.z = 0.8;
    registerInkMesh(crescentMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: seed + 37,
    });
    propPivot.add(crescentMesh);
  } else if (propKind === 'orb_staff' || propKind === 'skull_staff') {
    const topGeom = new THREE.SphereGeometry(0.085, 14, 12);
    const topMesh = new THREE.Mesh(topGeom, palette.paperFace);
    topMesh.name = 'echoStaffCrownRelic';
    topMesh.position.set(0, 0.84, 0.02);
    registerInkMesh(topMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.018,
      seed: seed + 39,
    });
    propPivot.add(topMesh);
  } else if (propKind === 'bamboo_staff') {
    for (let n = 0; n < 4; n += 1) {
      const nodeGeom = new THREE.TorusGeometry(0.036, 0.01, 8, 14);
      const nodeMesh = new THREE.Mesh(nodeGeom, palette.inkDark);
      nodeMesh.name = `echoBambooNode_${n}`;
      nodeMesh.position.set(0, -0.6 + n * 0.42, 0.01);
      nodeMesh.rotation.x = Math.PI * 0.5;
      registerInkMesh(nodeMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0.006,
        seed: seed + 41 + n,
      });
      propPivot.add(nodeMesh);
    }
  } else if (propKind === 'feather_staff') {
    const featherGeom = createEarGeometry({
      length: 0.22,
      width: 0.045,
      thickness: 0.016,
      curve: 0.05,
    });
    const featherMesh = new THREE.Mesh(featherGeom, palette.paperFace);
    featherMesh.name = 'echoStaffFeather';
    featherMesh.position.set(0.02, 0.72, 0.02);
    featherMesh.rotation.z = -0.35;
    registerInkMesh(featherMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.014,
      seed: seed + 47,
    });
    propPivot.add(featherMesh);
  }
}

function buildFadedEcho(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets,
  sourceTravelerId: TravelerId
): void {
  const trait = ECHO_SPECIES_TRAITS[sourceTravelerId] ?? ECHO_SPECIES_TRAITS.ling;
  const hScale = trait.heightScale;
  const wScale = trait.bodyWidth;

  attachOptionalPivots(sockets, {
    cloakPos: [0, 1.2 * hScale, 0],
    propPos: [-0.46 * wScale, 0.94 * hScale, 0.08],
    orbitPos: [0, 0.95 * hScale, 0],
    tailPos: [0, 0.42 * hScale, -0.26 * wScale],
  });
  sockets.headPivot.position.set(0, 1.32 * hScale, 0.04);

  sockets.root.add(createDryBrushGroundNode(palette, sockets, 0.76, 3, spec.seed));

  for (const side of [-1, 1]) {
    const legGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.11 * wScale, 0.34 * hScale, 0),
        new THREE.Vector3(side * 0.12 * wScale, 0.16 * hScale, 0.01),
        new THREE.Vector3(side * 0.13 * wScale, 0.01, 0.02),
      ],
      (t) => 0.04 * (1 - t * 0.3),
      10,
      8
    );
    const legMesh = new THREE.Mesh(legGeom, palette.paperBone);
    legMesh.name = side < 0 ? 'echoLegL' : 'echoLegR';
    registerInkMesh(legMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.02,
      seed: spec.seed + (side < 0 ? 1 : 2),
    });
    sockets.bodyPivot.add(legMesh);
  }

  const innerCoreGeom = new THREE.ConeGeometry(0.36 * wScale, 0.96 * hScale, 20);
  const innerCore = new THREE.Mesh(innerCoreGeom, palette.paperCloth);
  innerCore.name = 'echoHollowBodyCore';
  innerCore.position.set(0, 0.68 * hScale, 0);
  registerInkMesh(innerCore, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.018,
    seed: spec.seed + 3,
  });
  sockets.bodyPivot.add(innerCore);

  if (sockets.cloakPivot) {
    const cloakGeom = createSafeTatteredCloakGeometry({
      topRadius: 0.22 * wScale,
      bottomRadius: 0.48 * wScale,
      height: 1.02 * hScale,
      radialSegments: 28,
      heightSegments: 10,
      tearDepth: 0.14,
      flareBackZ: -0.18,
      seed: spec.seed + 5,
    });
    const cloakMesh = new THREE.Mesh(cloakGeom, palette.paperCloth);
    cloakMesh.name = 'echoWhiteHollowCloak';
    cloakMesh.position.set(0, -0.5 * hScale, 0);
    registerInkMesh(cloakMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.026,
      seed: spec.seed + 7,
    });
    sockets.cloakPivot.add(cloakMesh);

    const collarSeamGeom = new THREE.TorusGeometry(0.22 * wScale, 0.018, 10, 22);
    const collarSeam = new THREE.Mesh(collarSeamGeom, palette.inkDark);
    collarSeam.name = 'echoCollarBrushSeam';
    collarSeam.position.set(0, -0.02, 0.01);
    collarSeam.rotation.x = Math.PI * 0.5 + 0.14;
    registerInkMesh(collarSeam, sockets, palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: spec.seed + 9,
    });
    sockets.cloakPivot.add(collarSeam);
  }

  if (trait.hasHood) {
    const hoodGeom = createHoodGeometry({
      radius: 0.28,
      pointBack: -0.26,
      pointUp: 0.1,
      seed: spec.seed + 11,
    });
    const hoodMesh = new THREE.Mesh(hoodGeom, palette.paperCloth);
    hoodMesh.name = 'echoHollowHood';
    hoodMesh.position.set(0, 0.02, -0.02);
    registerInkMesh(hoodMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.025,
      seed: spec.seed + 13,
    });
    sockets.headPivot.add(hoodMesh);
  }

  const [rx, ry, rz] = trait.headRadii;
  const headGeom = createSculptedHeadGeometry({
    rx,
    ry,
    rz,
    snoutLength: trait.snoutLength,
    snoutRadius: 0.38,
    snoutDrop: -0.15,
    cheekPuff: 0.08,
  });
  const headMesh = new THREE.Mesh(headGeom, palette.paperFace);
  headMesh.name = 'echoHollowHead';
  headMesh.position.set(0, 0, 0.03);
  registerInkMesh(headMesh, sockets, palette, {
    role: 'paper',
    outlineThickness: 0.025,
    seed: spec.seed + 15,
  });
  sockets.headPivot.add(headMesh);

  if (trait.beak) {
    const beakGeom = new THREE.ConeGeometry(0.055, 0.14, 10);
    beakGeom.rotateX(Math.PI * 0.5);
    const beakMesh = new THREE.Mesh(beakGeom, palette.paperBone);
    beakMesh.name = 'echoHollowBeak';
    beakMesh.position.set(0, -0.03, rz + 0.08);
    registerInkMesh(beakMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.016,
      seed: spec.seed + 17,
    });
    sockets.headPivot.add(beakMesh);
  }

  if (trait.beard) {
    const beardGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, -0.15, rz + 0.05),
        new THREE.Vector3(0, -0.32, rz + 0.07),
        new THREE.Vector3(0, -0.46, rz + 0.03),
      ],
      (t) => 0.048 * (1 - t * 0.85),
      10,
      8
    );
    const beardMesh = new THREE.Mesh(beardGeom, palette.paperFace);
    beardMesh.name = 'echoHollowBeard';
    registerInkMesh(beardMesh, sockets, palette, {
      role: 'paper',
      outlineThickness: 0.015,
      seed: spec.seed + 19,
    });
    sockets.headPivot.add(beardMesh);
  }

  addEchoSpeciesEars(sockets.headPivot, trait.earKind, palette, sockets, spec.seed + 20);
  addEchoSpeciesHorns(sockets.headPivot, trait.hornKind, palette, sockets, spec.seed + 30);

  for (const side of [-1, 1]) {
    const eyeSocketGeom = new THREE.SphereGeometry(0.044, 12, 10);
    eyeSocketGeom.scale(1, 1, 0.45);
    const eyeSocket = new THREE.Mesh(eyeSocketGeom, palette.inkDark);
    eyeSocket.name = side < 0 ? 'echoEyeAuraL' : 'echoEyeAuraR';
    eyeSocket.position.set(side * (rx * 0.44), 0.02, rz + 0.025);
    registerInkMesh(eyeSocket, sockets, palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: spec.seed + 41 + side,
    });
    sockets.headPivot.add(eyeSocket);

    const glowEyeGeom = new THREE.SphereGeometry(0.025, 12, 10);
    const glowEye = new THREE.Mesh(glowEyeGeom, palette.eyeWhite);
    glowEye.name = side < 0 ? 'echoGlowingEyeL' : 'echoGlowingEyeR';
    glowEye.position.set(side * (rx * 0.44), 0.02, rz + 0.046);
    registerInkMesh(glowEye, sockets, palette, {
      role: 'eye',
      outlineThickness: 0.006,
      seed: spec.seed + 45 + side,
    });
    sockets.headPivot.add(glowEye);
  }

  if (sockets.tailPivot) {
    addEchoSpeciesTail(sockets.tailPivot, trait.tailKind, palette, sockets, spec.seed + 50);
  }

  if (sockets.propPivot) {
    addEchoSignatureProp(sockets.propPivot, trait.propKind, palette, sockets, spec.seed + 60);
  }

  if (sockets.orbitPivot) {
    for (let w = 0; w < 3; w += 1) {
      const angle = (w / 3) * Math.PI * 2;
      const wispPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 10; s += 1) {
        const u = s / 10;
        const theta = angle + u * 1.35;
        const rad = 0.46 + Math.sin(u * Math.PI) * 0.12;
        wispPts.push(
          new THREE.Vector3(
            Math.cos(theta) * rad,
            -0.38 + u * 0.86,
            Math.sin(theta) * rad
          )
        );
      }
      const wispGeom = createTaperedTubeGeometry(
        wispPts,
        (t) => 0.015 * Math.sin(Math.max(0.08, t * Math.PI)),
        18,
        6
      );
      const wispMesh = new THREE.Mesh(wispGeom, palette.inkDark);
      wispMesh.name = `echoUnravelingWisp_${w}`;
      registerInkMesh(wispMesh, sockets, palette, {
        role: 'ink',
        outlineThickness: 0,
        seed: spec.seed + 80 + w,
      });
      sockets.orbitPivot.add(wispMesh);
    }
  }
}

function convertTravelerModelToHollowEcho(
  spec: EnemyModelSpec,
  base: BuiltInkModel,
  palette: SumiPalette
): BuiltInkModel {
  for (const feat of base.sockets.facialFeatures) {
    feat.visible = false;
  }

  for (const inkMesh of base.sockets.inkMassMeshes) {
    if (inkMesh.parent?.name === 'dryBrushGround') continue;
    inkMesh.material = palette.paperCloth;
    inkMesh.userData.baseMaterial = palette.paperCloth;
    inkMesh.userData.role = 'paper';
    base.sockets.paperFillMeshes.push(inkMesh);
  }

  for (const eyeMesh of base.sockets.eyeMeshes) {
    eyeMesh.material = palette.eyeWhite;
    eyeMesh.userData.baseMaterial = palette.eyeWhite;
    eyeMesh.visible = true;
  }

  if (!base.sockets.orbitPivot) {
    const orbitPivot = new THREE.Group();
    orbitPivot.name = 'orbitPivot';
    orbitPivot.position.set(0, 0.95, 0);
    base.sockets.bodyPivot.add(orbitPivot);
    base.sockets.orbitPivot = orbitPivot;
  }

  for (let w = 0; w < 3; w += 1) {
    const angle = (w / 3) * Math.PI * 2;
    const wispGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(Math.cos(angle) * 0.46, -0.34, Math.sin(angle) * 0.46),
        new THREE.Vector3(Math.cos(angle + 0.65) * 0.54, 0.08, Math.sin(angle + 0.65) * 0.54),
        new THREE.Vector3(Math.cos(angle + 1.3) * 0.44, 0.48, Math.sin(angle + 1.3) * 0.44),
      ],
      (t) => 0.014 * Math.sin(Math.max(0.08, t * Math.PI)),
      16,
      6
    );
    const wispMesh = new THREE.Mesh(wispGeom, palette.inkDark);
    wispMesh.name = `echoInjectedWisp_${w}`;
    registerInkMesh(wispMesh, base.sockets, palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: spec.seed + 90 + w,
    });
    base.sockets.orbitPivot.add(wispMesh);
  }

  base.root.name = `enemy_${spec.id}`;
  base.root.scale.setScalar(spec.scale);
  base.root.updateMatrixWorld(true);

  return {
    id: spec.id,
    kind: 'enemy',
    name: spec.name,
    subtitle: spec.subtitle,
    root: base.root,
    sockets: base.sockets,
    stats: computeObjectMeshStats(base.root),
  };
}

function applyOptionalCombatStateOverlays(
  spec: EnemyModelSpec,
  palette: SumiPalette,
  sockets: RigSockets,
  options?: BuildModelOptions
): void {
  if (!options?.concealed && !options?.pacified) return;

  if (!sockets.orbitPivot) {
    attachOptionalPivots(sockets, { orbitPos: [0, 0.92, 0] });
  }

  if (options.concealed && sockets.orbitPivot) {
    for (let i = 0; i < 3; i += 1) {
      const fogGeom = new THREE.TorusGeometry(0.56 + i * 0.07, 0.022, 8, 28, Math.PI * 1.15);
      fogGeom.rotateX(Math.PI * 0.5);
      const fogMesh = new THREE.Mesh(fogGeom, palette.paperCloth);
      fogMesh.name = `concealedWhiteMistBand_${i}`;
      fogMesh.position.set(0, (i - 1) * 0.28, 0);
      fogMesh.rotation.set((i - 1) * 0.1, i * 2.1, 0);
      registerInkMesh(fogMesh, sockets, palette, {
        role: 'paper',
        outlineThickness: 0.01,
        seed: spec.seed + 210 + i,
      });
      sockets.orbitPivot.add(fogMesh);
    }
  }

  if (options.pacified) {
    const pacifyHaloGeom = new THREE.TorusGeometry(0.62, 0.015, 8, 36);
    const pacifyHalo = new THREE.Mesh(pacifyHaloGeom, palette.inkDark);
    pacifyHalo.name = 'pacifiedPeaceHalo';
    pacifyHalo.position.set(0, 0.02, 0);
    pacifyHalo.rotation.x = Math.PI * 0.5;
    registerInkMesh(pacifyHalo, sockets, palette, {
      role: 'ink',
      outlineThickness: 0,
      seed: spec.seed + 220,
    });
    sockets.root.add(pacifyHalo);

    if (sockets.orbitPivot) {
      for (let p = 0; p < 5; p += 1) {
        const angle = (p / 5) * Math.PI * 2;
        const petalGeom = new THREE.SphereGeometry(0.03, 10, 8);
        petalGeom.scale(0.8, 1.35, 0.8);
        const petalMesh = new THREE.Mesh(petalGeom, palette.inkDark);
        petalMesh.name = `pacifiedAscendingPetal_${p}`;
        petalMesh.position.set(
          Math.cos(angle) * 0.48,
          -0.2 + p * 0.15,
          Math.sin(angle) * 0.48
        );
        registerInkMesh(petalMesh, sockets, palette, {
          role: 'ink',
          outlineThickness: 0.006,
          seed: spec.seed + 230 + p,
        });
        sockets.orbitPivot.add(petalMesh);
      }
    }
  }
}

export function buildEnemyModel(
  artId: EnemyArtId,
  palette: SumiPalette,
  options?: BuildModelOptions,
  echoTravelerBuilder?: EchoTravelerBuilder
): BuiltInkModel {
  const spec = ENEMY_MODEL_SPECS[artId] ?? ENEMY_MODEL_SPECS.faceless_walker;

  if (artId === 'faded_echo' && echoTravelerBuilder) {
    const sourceId = options?.sourceTravelerId ?? 'ling';
    const baseTraveler = echoTravelerBuilder(sourceId, palette);
    return convertTravelerModelToHollowEcho(spec, baseTraveler, palette);
  }

  const root = new THREE.Group();
  root.name = `enemy_${spec.id}`;
  const sockets = createEmptyRigSockets(root);

  switch (spec.id) {
    case 'faceless_walker':
      buildFacelessWalker(spec, palette, sockets);
      break;
    case 'ink_leech':
      buildInkLeech(spec, palette, sockets);
      break;
    case 'torn_whisper':
      buildTornWhisper(spec, palette, sockets);
      break;
    case 'hollow_pilgrim':
      buildHollowPilgrim(spec, palette, sockets);
      break;
    case 'cult_acolyte':
      buildCultAcolyte(spec, palette, sockets);
      break;
    case 'skull_elder_haiweng':
      buildSkullElderHaiweng(spec, palette, sockets);
      break;
    case 'unnamed_titan':
      buildUnnamedTitan(spec, palette, sockets);
      break;
    case 'well_keeper_shou':
      buildWellKeeperShou(spec, palette, sockets);
      break;
    case 'faded_echo':
      buildFadedEcho(spec, palette, sockets, options?.sourceTravelerId ?? 'ling');
      break;
  }

  applyOptionalCombatStateOverlays(spec, palette, sockets, options);

  root.scale.setScalar(spec.scale);
  root.updateMatrixWorld(true);

  return {
    id: spec.id,
    kind: 'enemy',
    name: spec.name,
    subtitle: spec.subtitle,
    root,
    sockets,
    stats: computeObjectMeshStats(root),
  };
}
