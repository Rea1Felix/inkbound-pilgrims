import * as THREE from 'three';
import type { MapNodeType } from '../types/game';
import {
  computeObjectMeshStats,
  createDeterministicRng,
  createEmptyRigSockets,
  createHoodGeometry,
  createSculptedHeadGeometry,
  createTaperedTubeGeometry,
  createTatteredCloakGeometry,
  registerInkMesh,
} from './primitives';
import { SUMI_HEX, type SumiPalette } from './sumiMaterials';
import type {
  BuildModelOptions,
  BuiltInkModel,
  RigSockets,
  WorldLandmarkModelSpec,
} from './types';

export const WORLD_LANDMARK_SPECS: Record<MapNodeType, WorldLandmarkModelSpec> = {
  station: {
    id: 'station',
    kind: 'landmark',
    name: '起點驛站',
    subtitle: '信使落腳處・掛滿未送達之信',
    sacredRole: 'none',
    seed: 4101,
  },
  wasteland: {
    id: 'wasteland',
    kind: 'landmark',
    name: '白境荒原',
    subtitle: '風蝕殘碑・枯墨荒途',
    sacredRole: 'none',
    seed: 4203,
  },
  ruined_village: {
    id: 'ruined_village',
    kind: 'landmark',
    name: '廢村「淡水村」',
    subtitle: '乾涸古橋・褪色殘屋與新芽',
    sacredRole: 'green_sprout',
    seed: 4307,
  },
  market: {
    id: 'market',
    kind: 'landmark',
    name: '行商市集',
    subtitle: '補丁商帳・墨瓶名卷與算盤秤台',
    sacredRole: 'none',
    seed: 4409,
  },
  cult_territory: {
    id: 'cult_territory',
    kind: 'landmark',
    name: '教團領地「骸原」',
    subtitle: '裂石祭壇・五杖獸骨與冥火盆',
    sacredRole: 'none',
    seed: 4513,
  },
  unwritten: {
    id: 'unwritten',
    kind: 'landmark',
    name: '未寫之處',
    subtitle: '懸空斷階・浮紙墨框與引路鐵燈',
    sacredRole: 'none',
    seed: 4621,
  },
  camp: {
    id: 'camp',
    kind: 'landmark',
    name: '營地燈火',
    subtitle: '河石紙爐・原木長凳與縫補斗篷架',
    sacredRole: 'none',
    seed: 4729,
  },
  well: {
    id: 'well',
    kind: 'landmark',
    name: '源頭之井',
    subtitle: '八角石壇・反光黑水與歸還金波',
    sacredRole: 'gold_well',
    seed: 4831,
  },
};

interface LandmarkBuildContext {
  spec: WorldLandmarkModelSpec;
  palette: SumiPalette;
  sockets: RigSockets;
  staticGroup: THREE.Group;
  orbitPivot: THREE.Group;
  propPivot: THREE.Group;
  cloakPivot: THREE.Group;
  rng: () => number;
  options?: BuildModelOptions;
  sacredGoldMat: THREE.MeshToonMaterial;
  sacredGreenMat: THREE.MeshToonMaterial;
}

interface PartRegistrationConfig {
  name: string;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  parent: THREE.Object3D;
  role: 'ink' | 'paper';
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  outlineThickness?: number;
  outlineJitter?: number;
  seed?: number;
  sacredEvent?: 'gold_return' | 'green_sprout';
}

function addPart(ctx: LandmarkBuildContext, config: PartRegistrationConfig): THREE.Mesh {
  const mesh = new THREE.Mesh(config.geometry, config.material);
  mesh.name = config.name;
  if (config.position) {
    mesh.position.set(config.position[0], config.position[1], config.position[2]);
  }
  if (config.rotation) {
    mesh.rotation.set(config.rotation[0], config.rotation[1], config.rotation[2]);
  }
  if (config.scale) {
    mesh.scale.set(config.scale[0], config.scale[1], config.scale[2]);
  }
  config.geometry.normalizeNormals();
  const derivedSeed = config.seed ?? Math.floor(ctx.rng() * 9000) + 19;
  registerInkMesh(mesh, ctx.sockets, ctx.palette, {
    role: config.role,
    outlineThickness: config.outlineThickness ?? 0.017,
    outlineJitter: config.outlineJitter ?? 0.0032,
    seed: derivedSeed,
    sacredEvent: config.sacredEvent,
  });
  config.parent.add(mesh);
  return mesh;
}

function createXuanPlinthGeometry(
  radiusX: number,
  radiusZ: number,
  height: number,
  radialSegments: number,
  waveAmp: number,
  seed: number
): THREE.BufferGeometry {
  const geom = new THREE.CylinderGeometry(1, 1.03, height, radialSegments, 2, false);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i);
    const z0 = pos.getZ(i);
    const r0 = Math.hypot(x0, z0);
    if (r0 > 0.001) {
      const angle = Math.atan2(z0, x0);
      const wave =
        1 +
        waveAmp * Math.sin(angle * 5 + seed * 0.13) +
        waveAmp * 0.55 * Math.cos(angle * 8 - seed * 0.07);
      const topBevel = y0 > height * 0.2 ? 0.985 : 1;
      pos.setX(i, x0 * radiusX * wave * topBevel);
      pos.setZ(i, z0 * radiusZ * wave * topBevel);
    }
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createIrregularStoneGeometry(
  rx: number,
  ry: number,
  rz: number,
  seed: number,
  flatTop = false
): THREE.BufferGeometry {
  const geom = new THREE.IcosahedronGeometry(1, 1);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i);
    const z0 = pos.getZ(i);
    const n1 = Math.sin(x0 * 3.4 + y0 * 2.7 + seed * 0.31);
    const n2 = Math.cos(z0 * 3.9 - x0 * 2.2 + seed * 0.19);
    const disp = 1 + 0.14 * n1 + 0.09 * n2;
    let x = x0 * rx * disp;
    let y = y0 * ry * disp;
    let z = z0 * rz * disp;
    if (flatTop && y > ry * 0.28) {
      y = ry * 0.28 + (y - ry * 0.28) * 0.22;
    }
    if (y < -ry * 0.55) {
      y = -ry * 0.55 + (y + ry * 0.55) * 0.2;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createCurvedGableRoofGeometry(
  width: number,
  depth: number,
  rise: number,
  eaveLift: number,
  sag: number,
  thickness = 0.052
): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(width, thickness, depth, 16, 2, 12);
  const pos = geom.attributes.position;
  const halfW = Math.max(0.01, width * 0.5);
  const halfD = Math.max(0.01, depth * 0.5);

  for (let i = 0; i < pos.count; i += 1) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i);
    const z0 = pos.getZ(i);
    const nx = Math.min(1, Math.abs(x0) / halfW);
    const nz = Math.min(1, Math.abs(z0) / halfD);
    const slopeY = rise * (1 - Math.pow(nz, 0.82)) - sag * Math.sin(nz * Math.PI);
    const cornerFlare = eaveLift * Math.pow(nx, 2.1) * (0.35 + 0.65 * Math.pow(nz, 1.7));
    const eaveSpreadZ = z0 * (1 + 0.05 * Math.pow(nx, 2) * Math.pow(nz, 1.5));
    const eaveSpreadX = x0 * (1 + 0.03 * Math.pow(nz, 2));
    pos.setXYZ(i, eaveSpreadX, y0 + slopeY + cornerFlare, eaveSpreadZ);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createDrapedCanopyGeometry(
  width: number,
  depth: number,
  thickness: number,
  ridgeLift: number,
  sag: number
): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(width, thickness, depth, 14, 1, 12);
  const pos = geom.attributes.position;
  const halfW = Math.max(0.01, width * 0.5);
  const halfD = Math.max(0.01, depth * 0.5);

  for (let i = 0; i < pos.count; i += 1) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i);
    const z0 = pos.getZ(i);
    const nx = Math.min(1, Math.abs(x0) / halfW);
    const nz = Math.min(1, Math.abs(z0) / halfD);
    const tentPitch = ridgeLift * (1 - Math.pow(nz, 0.92));
    const clothSag = -sag * Math.cos(nx * Math.PI * 0.5) * Math.sin(nz * Math.PI);
    const scallop = nz > 0.88 ? -0.028 * Math.abs(Math.sin(x0 * 11)) * ((nz - 0.88) / 0.12) : 0;
    pos.setXYZ(i, x0, y0 + tentPitch + clothSag + scallop, z0);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createCurvedSheetGeometry(
  width: number,
  height: number,
  thickness: number,
  bendZ: number,
  twistZ: number
): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(width, height, thickness, 6, 6, 1);
  const pos = geom.attributes.position;
  const halfW = Math.max(0.005, width * 0.5);
  const halfH = Math.max(0.005, height * 0.5);

  for (let i = 0; i < pos.count; i += 1) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i);
    const z0 = pos.getZ(i);
    const nx = x0 / halfW;
    const ny = y0 / halfH;
    const offsetZ = bendZ * (nx * nx - 0.3) + twistZ * nx * ny;
    pos.setZ(i, z0 + offsetZ);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createLeafBladeGeometry(
  length: number,
  maxWidth: number,
  thicknessScale: number,
  curlDrop: number,
  archHeight: number
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(length * 0.34, archHeight * 0.78, 0.006),
    new THREE.Vector3(length * 0.72, archHeight, -0.004),
    new THREE.Vector3(length, archHeight - curlDrop, 0),
  ];
  const geom = createTaperedTubeGeometry(
    pts,
    (t) => Math.max(0.004, maxWidth * Math.sin(Math.pow(t, 0.76) * Math.PI) * (1 - 0.14 * t)),
    14,
    8
  );
  geom.scale(1, thicknessScale, 1);
  geom.computeVertexNormals();
  return geom;
}

function createUndulatingRingGeometry(
  radius: number,
  tubeRadius: number,
  waveAmp: number,
  waveCount: number,
  phase: number
): THREE.BufferGeometry {
  const geom = new THREE.TorusGeometry(radius, tubeRadius, 8, 32);
  geom.rotateX(Math.PI * 0.5);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i);
    const z0 = pos.getZ(i);
    const angle = Math.atan2(z0, x0);
    pos.setY(i, y0 + Math.sin(angle * waveCount + phase) * waveAmp);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function buildDioramaPlinth(
  ctx: LandmarkBuildContext,
  options: {
    radiusX: number;
    radiusZ: number;
    waveAmp?: number;
    arcCount?: number;
    radialSegments?: number;
  }
): void {
  const plinthGeom = createXuanPlinthGeometry(
    options.radiusX,
    options.radiusZ,
    0.086,
    options.radialSegments ?? 36,
    options.waveAmp ?? 0.032,
    ctx.spec.seed
  );
  addPart(ctx, {
    name: `${ctx.spec.id}_xuanPlinth`,
    geometry: plinthGeom,
    material: ctx.palette.paperFace,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [0, -0.043, 0],
    outlineThickness: 0.022,
  });

  const underBaseGeom = createXuanPlinthGeometry(
    options.radiusX * 0.94,
    options.radiusZ * 0.94,
    0.035,
    28,
    0.02,
    ctx.spec.seed + 17
  );
  addPart(ctx, {
    name: `${ctx.spec.id}_inkUnderBase`,
    geometry: underBaseGeom,
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, -0.092, 0],
    outlineThickness: 0.012,
  });

  const arcCount = options.arcCount ?? 4;
  for (let a = 0; a < arcCount; a += 1) {
    const startAngle = (a / arcCount) * Math.PI * 2 + ctx.rng() * 0.35;
    const span = 0.72 + ctx.rng() * 0.45;
    const rScale = 0.89 + (a % 2) * 0.06;
    const pts: THREE.Vector3[] = [];
    const steps = 6;
    for (let s = 0; s <= steps; s += 1) {
      const ang = startAngle + (s / steps) * span;
      pts.push(
        new THREE.Vector3(
          Math.cos(ang) * options.radiusX * rScale,
          0.008,
          Math.sin(ang) * options.radiusZ * rScale
        )
      );
    }
    const strokeGeom = createTaperedTubeGeometry(
      pts,
      (t) => 0.018 * Math.sin(t * Math.PI) + 0.003,
      14,
      6
    );
    addPart(ctx, {
      name: `${ctx.spec.id}_rimBrushArc_${a}`,
      geometry: strokeGeom,
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      outlineThickness: 0,
    });
  }
}

function addDryGrassCluster(
  ctx: LandmarkBuildContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  bladeCount: number,
  heightScale: number,
  windLeanX: number,
  tag: string
): void {
  for (let b = 0; b < bladeCount; b += 1) {
    const h = (0.13 + ctx.rng() * 0.12) * heightScale;
    const spreadX = (b - (bladeCount - 1) * 0.5) * 0.045 + windLeanX;
    const spreadZ = (ctx.rng() - 0.5) * 0.08;
    const bladeGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(spreadX * 0.42, h * 0.55, spreadZ * 0.4),
        new THREE.Vector3(spreadX, h, spreadZ),
      ],
      (t) => 0.017 * (1 - t * 0.86),
      7,
      5
    );
    addPart(ctx, {
      name: `${tag}_blade_${b}`,
      geometry: bladeGeom,
      material: ctx.palette.inkDark,
      parent,
      role: 'ink',
      position: [x + (b - 1) * 0.018, y, z + (ctx.rng() - 0.5) * 0.02],
      outlineThickness: 0.005,
    });
  }
}

function addRegisteredStitchedPatch(
  ctx: LandmarkBuildContext,
  parent: THREE.Object3D,
  size: number,
  position: [number, number, number],
  rotation: [number, number, number],
  tag: string
): THREE.Group {
  const group = new THREE.Group();
  group.name = tag;
  group.position.set(position[0], position[1], position[2]);
  group.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(group);

  addPart(ctx, {
    name: `${tag}_cloth`,
    geometry: createCurvedSheetGeometry(size, size * 0.88, 0.016, 0.008, 0.004),
    material: ctx.palette.paperCloth,
    parent: group,
    role: 'paper',
    outlineThickness: 0.009,
  });

  const stitchGeom = new THREE.BoxGeometry(0.012, 0.03, 0.02);
  const halfX = size * 0.48;
  const halfY = size * 0.42;
  for (let s = -1; s <= 1; s += 1) {
    addPart(ctx, {
      name: `${tag}_stitchTop_${s + 1}`,
      geometry: stitchGeom,
      material: ctx.palette.inkDark,
      parent: group,
      role: 'ink',
      position: [s * size * 0.28, halfY, 0.006],
      outlineThickness: 0,
    });
    addPart(ctx, {
      name: `${tag}_stitchBot_${s + 1}`,
      geometry: stitchGeom.clone(),
      material: ctx.palette.inkDark,
      parent: group,
      role: 'ink',
      position: [s * size * 0.28, -halfY, 0.006],
      outlineThickness: 0,
    });
  }

  ctx.sockets.patchMeshes.push(group);
  return group;
}

function addHollowGeometricInkFrame(
  ctx: LandmarkBuildContext,
  parent: THREE.Object3D,
  sizeX: number,
  sizeY: number,
  sizeZ: number,
  barThickness: number,
  position: [number, number, number],
  rotation: [number, number, number],
  tag: string
): THREE.Group {
  const frame = new THREE.Group();
  frame.name = tag;
  frame.position.set(position[0], position[1], position[2]);
  frame.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(frame);

  const hx = sizeX * 0.5;
  const hy = sizeY * 0.5;
  const hz = sizeZ * 0.5;

  const xBar = new THREE.BoxGeometry(sizeX, barThickness, barThickness);
  const yBar = new THREE.BoxGeometry(barThickness, sizeY, barThickness);
  const zBar = new THREE.BoxGeometry(barThickness, barThickness, sizeZ);

  const signs: Array<[-1 | 1, -1 | 1]> = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];

  signs.forEach(([s1, s2], idx) => {
    addPart(ctx, {
      name: `${tag}_x_${idx}`,
      geometry: xBar.clone(),
      material: ctx.palette.inkDark,
      parent: frame,
      role: 'ink',
      position: [0, s1 * hy, s2 * hz],
      outlineThickness: 0.005,
    });
    addPart(ctx, {
      name: `${tag}_y_${idx}`,
      geometry: yBar.clone(),
      material: ctx.palette.inkDark,
      parent: frame,
      role: 'ink',
      position: [s1 * hx, 0, s2 * hz],
      outlineThickness: 0.005,
    });
    addPart(ctx, {
      name: `${tag}_z_${idx}`,
      geometry: zBar.clone(),
      material: ctx.palette.inkDark,
      parent: frame,
      role: 'ink',
      position: [s1 * hx, s2 * hy, 0],
      outlineThickness: 0.005,
    });
  });

  return frame;
}

function addGnarledDeadTree(
  ctx: LandmarkBuildContext,
  parent: THREE.Object3D,
  config: {
    x: number;
    z: number;
    height: number;
    trunkRadius: number;
    leanX: number;
    leanZ: number;
    branchCount: number;
    tag: string;
  }
): void {
  const treeGroup = new THREE.Group();
  treeGroup.name = config.tag;
  treeGroup.position.set(config.x, 0, config.z);
  parent.add(treeGroup);

  const h = config.height;
  const trunkPts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(config.leanX * 0.22, h * 0.28, config.leanZ * 0.2),
    new THREE.Vector3(-config.leanX * 0.1 + 0.05, h * 0.58, config.leanZ * 0.55),
    new THREE.Vector3(config.leanX * 0.68, h * 0.84, config.leanZ * 0.8),
    new THREE.Vector3(config.leanX, h, config.leanZ),
  ];
  const trunkGeom = createTaperedTubeGeometry(
    trunkPts,
    (t) => config.trunkRadius * (1 - Math.pow(t, 0.85) * 0.82),
    18,
    9
  );
  addPart(ctx, {
    name: `${config.tag}_trunk`,
    geometry: trunkGeom,
    material: ctx.palette.inkDark,
    parent: treeGroup,
    role: 'ink',
    outlineThickness: 0.016,
  });

  for (let r = 0; r < 3; r += 1) {
    const ang = (r / 3) * Math.PI * 2 + 0.4;
    const rootLen = 0.22 + ctx.rng() * 0.1;
    const rootGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(Math.cos(ang) * 0.04, 0.11, Math.sin(ang) * 0.04),
        new THREE.Vector3(Math.cos(ang) * rootLen * 0.55, 0.045, Math.sin(ang) * rootLen * 0.55),
        new THREE.Vector3(Math.cos(ang) * rootLen, 0.008, Math.sin(ang) * rootLen),
      ],
      (t) => config.trunkRadius * 0.48 * (1 - t * 0.82),
      8,
      6
    );
    addPart(ctx, {
      name: `${config.tag}_root_${r}`,
      geometry: rootGeom,
      material: ctx.palette.inkDark,
      parent: treeGroup,
      role: 'ink',
      outlineThickness: 0.01,
    });
  }

  const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
  for (let b = 0; b < config.branchCount; b += 1) {
    const attachT = 0.45 + (b / Math.max(1, config.branchCount - 1)) * 0.46;
    const origin = trunkCurve.getPointAt(Math.min(0.95, attachT));
    const side = b % 2 === 0 ? 1 : -1;
    const reachX = config.leanX * 0.55 + side * (0.24 + ctx.rng() * 0.18);
    const reachY = 0.18 + ctx.rng() * 0.24;
    const reachZ = (ctx.rng() - 0.5) * 0.36;
    const bPts = [
      origin,
      new THREE.Vector3(origin.x + reachX * 0.45, origin.y + reachY * 0.62, origin.z + reachZ * 0.45),
      new THREE.Vector3(origin.x + reachX * 0.82, origin.y + reachY * 0.88, origin.z + reachZ * 0.85),
      new THREE.Vector3(origin.x + reachX, origin.y + reachY + 0.05, origin.z + reachZ),
    ];
    const branchGeom = createTaperedTubeGeometry(
      bPts,
      (t) => config.trunkRadius * 0.42 * (1 - t * 0.86),
      10,
      6
    );
    addPart(ctx, {
      name: `${config.tag}_branch_${b}`,
      geometry: branchGeom,
      material: ctx.palette.inkDark,
      parent: treeGroup,
      role: 'ink',
      outlineThickness: 0.011,
    });

    const twigStart = bPts[2];
    const twigGeom = createTaperedTubeGeometry(
      [
        twigStart,
        new THREE.Vector3(twigStart.x + side * 0.08, twigStart.y + 0.09, twigStart.z + 0.05),
        new THREE.Vector3(twigStart.x + side * 0.14, twigStart.y + 0.17, twigStart.z + 0.09),
      ],
      (t) => config.trunkRadius * 0.2 * (1 - t * 0.85),
      6,
      5
    );
    addPart(ctx, {
      name: `${config.tag}_twig_${b}`,
      geometry: twigGeom,
      material: ctx.palette.inkDark,
      parent: treeGroup,
      role: 'ink',
      outlineThickness: 0.007,
    });
  }
}

function buildStationLandmark(ctx: LandmarkBuildContext): void {
  buildDioramaPlinth(ctx, { radiusX: 1.22, radiusZ: 1.1, arcCount: 4 });

  const baseZ = -0.14;
  addPart(ctx, {
    name: 'station_stepBaseLower',
    geometry: new THREE.BoxGeometry(1.56, 0.1, 1.14),
    material: ctx.palette.paperBone,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [0, 0.05, baseZ],
    outlineThickness: 0.02,
  });

  addPart(ctx, {
    name: 'station_stepBaseKerb',
    geometry: new THREE.BoxGeometry(1.6, 0.026, 1.18),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 0.102, baseZ],
    outlineThickness: 0.012,
  });

  addPart(ctx, {
    name: 'station_stepBaseUpper',
    geometry: new THREE.BoxGeometry(1.34, 0.1, 0.94),
    material: ctx.palette.paperBone,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [0, 0.155, baseZ],
    outlineThickness: 0.019,
  });

  for (let s = 0; s < 3; s += 1) {
    addPart(ctx, {
      name: `station_frontStep_${s}`,
      geometry: new THREE.BoxGeometry(0.52, 0.055, 0.13),
      material: ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [0, 0.16 - s * 0.052, 0.38 + s * 0.12],
      outlineThickness: 0.014,
    });
  }

  for (let f = 0; f < 4; f += 1) {
    addPart(ctx, {
      name: `station_pathStone_${f}`,
      geometry: createIrregularStoneGeometry(0.16, 0.03, 0.11, ctx.spec.seed + f * 13, true),
      material: f % 2 === 0 ? ctx.palette.dryBrushWood : ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: f % 2 === 0 ? 'ink' : 'paper',
      position: [(f - 1.5) * 0.16, 0.016, 0.74 + (f % 2) * 0.14],
      rotation: [0, (f - 1) * 0.25, 0],
      outlineThickness: 0.012,
    });
  }

  const pillarCoords: Array<[number, number]> = [
    [-0.54, baseZ - 0.36],
    [0.54, baseZ - 0.36],
    [-0.54, baseZ + 0.36],
    [0.54, baseZ + 0.36],
  ];

  pillarCoords.forEach(([px, pz], idx) => {
    addPart(ctx, {
      name: `station_pillarPlinth_${idx}`,
      geometry: new THREE.CylinderGeometry(0.078, 0.092, 0.06, 12),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [px, 0.235, pz],
      outlineThickness: 0.012,
    });
    addPart(ctx, {
      name: `station_pillar_${idx}`,
      geometry: new THREE.CylinderGeometry(0.05, 0.056, 0.94, 12),
      material: ctx.palette.dryBrushWood,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [px, 0.73, pz],
      outlineThickness: 0.016,
    });
    addPart(ctx, {
      name: `station_bracketBlock_${idx}`,
      geometry: new THREE.BoxGeometry(0.16, 0.075, 0.16),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [px, 1.21, pz],
      outlineThickness: 0.012,
    });
  });

  addPart(ctx, {
    name: 'station_beamFront',
    geometry: new THREE.BoxGeometry(1.22, 0.065, 0.065),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 1.16, baseZ + 0.36],
    outlineThickness: 0.013,
  });
  addPart(ctx, {
    name: 'station_beamRear',
    geometry: new THREE.BoxGeometry(1.22, 0.065, 0.065),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 1.16, baseZ - 0.36],
    outlineThickness: 0.013,
  });
  addPart(ctx, {
    name: 'station_beamLeft',
    geometry: new THREE.BoxGeometry(0.065, 0.065, 0.82),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [-0.54, 1.16, baseZ],
    outlineThickness: 0.013,
  });
  addPart(ctx, {
    name: 'station_beamRight',
    geometry: new THREE.BoxGeometry(0.065, 0.065, 0.82),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0.54, 1.16, baseZ],
    outlineThickness: 0.013,
  });

  addPart(ctx, {
    name: 'station_curvedRoof',
    geometry: createCurvedGableRoofGeometry(1.76, 1.36, 0.44, 0.16, 0.055, 0.054),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 1.24, baseZ],
    outlineThickness: 0.022,
  });

  [-0.58, 0.58].forEach((gx, idx) => {
    const gableGeom = new THREE.ConeGeometry(0.42, 0.34, 3);
    gableGeom.rotateY(Math.PI * 0.5);
    gableGeom.scale(0.14, 1, 1.25);
    gableGeom.computeVertexNormals();
    addPart(ctx, {
      name: `station_gableWall_${idx}`,
      geometry: gableGeom,
      material: ctx.palette.paperCloth,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [gx, 1.38, baseZ],
      outlineThickness: 0.014,
    });
  });

  addPart(ctx, {
    name: 'station_ridgeBeam',
    geometry: new THREE.BoxGeometry(1.78, 0.075, 0.078),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 1.7, baseZ],
    outlineThickness: 0.016,
  });

  [-1, 1].forEach((side, idx) => {
    const finialGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(side * 0.84, 1.69, baseZ),
        new THREE.Vector3(side * 0.93, 1.76, baseZ),
        new THREE.Vector3(side * 0.98, 1.88, baseZ),
      ],
      (t) => 0.046 * (1 - t * 0.72),
      8,
      7
    );
    addPart(ctx, {
      name: `station_ridgeFinial_${idx}`,
      geometry: finialGeom,
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      outlineThickness: 0.012,
    });
  });

  const rackZ = baseZ - 0.34;
  addPart(ctx, {
    name: 'station_mailRackBacking',
    geometry: new THREE.BoxGeometry(0.98, 0.74, 0.03),
    material: ctx.palette.paperCloth,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [0, 0.68, rackZ - 0.02],
    outlineThickness: 0.014,
  });

  for (let row = 0; row < 3; row += 1) {
    const railY = 0.5 + row * 0.22;
    addPart(ctx, {
      name: `station_mailRackRail_${row}`,
      geometry: new THREE.BoxGeometry(1.02, 0.028, 0.045),
      material: ctx.palette.dryBrushWood,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [0, railY, rackZ],
      outlineThickness: 0.008,
    });

    for (let col = 0; col < 5; col += 1) {
      const itemX = (col - 2) * 0.19;
      if ((row + col) % 2 === 0) {
        addPart(ctx, {
          name: `station_envelope_${row}_${col}`,
          geometry: createCurvedSheetGeometry(0.12, 0.086, 0.018, 0.006, 0.003),
          material: ctx.palette.paperFace,
          parent: ctx.staticGroup,
          role: 'paper',
          position: [itemX, railY - 0.055, rackZ + 0.022],
          rotation: [0.04, 0, (ctx.rng() - 0.5) * 0.16],
          outlineThickness: 0.008,
        });
        addPart(ctx, {
          name: `station_envelopeSeal_${row}_${col}`,
          geometry: new THREE.BoxGeometry(0.024, 0.024, 0.022),
          material: ctx.palette.inkDark,
          parent: ctx.staticGroup,
          role: 'ink',
          position: [itemX, railY - 0.052, rackZ + 0.026],
          outlineThickness: 0,
        });
      } else {
        addPart(ctx, {
          name: `station_scroll_${row}_${col}`,
          geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.125, 10),
          material: ctx.palette.paperCloth,
          parent: ctx.staticGroup,
          role: 'paper',
          position: [itemX, railY - 0.062, rackZ + 0.022],
          rotation: [0, 0, (ctx.rng() - 0.5) * 0.14],
          outlineThickness: 0.008,
        });
        addPart(ctx, {
          name: `station_scrollRibbon_${row}_${col}`,
          geometry: new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10),
          material: ctx.palette.inkDark,
          parent: ctx.staticGroup,
          role: 'ink',
          position: [itemX, railY - 0.062, rackZ + 0.022],
          outlineThickness: 0,
        });
      }
    }
  }

  addPart(ctx, {
    name: 'station_sortingDesk',
    geometry: new THREE.BoxGeometry(0.46, 0.22, 0.24),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [-0.2, 0.31, baseZ + 0.02],
    outlineThickness: 0.013,
  });
  addPart(ctx, {
    name: 'station_deskLetterStack',
    geometry: new THREE.BoxGeometry(0.16, 0.06, 0.12),
    material: ctx.palette.paperFace,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [-0.2, 0.45, baseZ + 0.02],
    rotation: [0, 0.2, 0],
    outlineThickness: 0.009,
  });

  const signX = -0.88;
  const signZ = 0.44;
  addPart(ctx, {
    name: 'station_signpostPole',
    geometry: new THREE.CylinderGeometry(0.036, 0.045, 0.84, 10),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [signX, 0.42, signZ],
    outlineThickness: 0.014,
  });
  addPart(ctx, {
    name: 'station_signBoardUpper',
    geometry: new THREE.BoxGeometry(0.38, 0.1, 0.026),
    material: ctx.palette.paperBone,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [signX + 0.11, 0.72, signZ],
    rotation: [0, 0.28, 0.04],
    outlineThickness: 0.011,
  });
  addPart(ctx, {
    name: 'station_signStrokeUpper',
    geometry: new THREE.BoxGeometry(0.24, 0.022, 0.032),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [signX + 0.11, 0.72, signZ],
    rotation: [0, 0.28, 0.04],
    outlineThickness: 0,
  });
  addPart(ctx, {
    name: 'station_signBoardLower',
    geometry: new THREE.BoxGeometry(0.34, 0.09, 0.026),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [signX - 0.09, 0.56, signZ],
    rotation: [0, -0.35, -0.05],
    outlineThickness: 0.011,
  });

  const postX = 0.86;
  const postZ = 0.4;
  addPart(ctx, {
    name: 'station_bellPost',
    geometry: new THREE.CylinderGeometry(0.038, 0.05, 1.28, 10),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [postX, 0.64, postZ],
    outlineThickness: 0.015,
  });
  addPart(ctx, {
    name: 'station_bellPostArm',
    geometry: new THREE.BoxGeometry(0.42, 0.045, 0.045),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [postX - 0.16, 1.22, postZ],
    outlineThickness: 0.012,
  });

  ctx.propPivot.position.set(postX - 0.28, 1.2, postZ);
  addPart(ctx, {
    name: 'station_lanternCord',
    geometry: new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6),
    material: ctx.palette.inkDark,
    parent: ctx.propPivot,
    role: 'ink',
    position: [0, -0.06, 0],
    outlineThickness: 0,
  });
  addPart(ctx, {
    name: 'station_lanternCore',
    geometry: new THREE.CylinderGeometry(0.075, 0.068, 0.18, 6),
    material: ctx.palette.paperFace,
    parent: ctx.propPivot,
    role: 'paper',
    position: [0, -0.2, 0],
    outlineThickness: 0.012,
  });
  addPart(ctx, {
    name: 'station_lanternCap',
    geometry: new THREE.ConeGeometry(0.105, 0.07, 6),
    material: ctx.palette.inkDark,
    parent: ctx.propPivot,
    role: 'ink',
    position: [0, -0.09, 0],
    outlineThickness: 0.01,
  });
  addPart(ctx, {
    name: 'station_courierBell',
    geometry: new THREE.ConeGeometry(0.058, 0.095, 12),
    material: ctx.palette.inkDark,
    parent: ctx.propPivot,
    role: 'ink',
    position: [0.14, -0.11, 0],
    outlineThickness: 0.01,
  });
  addPart(ctx, {
    name: 'station_courierBellClapper',
    geometry: new THREE.SphereGeometry(0.02, 8, 8),
    material: ctx.palette.paperBone,
    parent: ctx.propPivot,
    role: 'paper',
    position: [0.14, -0.17, 0],
    outlineThickness: 0.006,
  });

  for (let m = 0; m < 5; m += 1) {
    const ang = (m / 5) * Math.PI * 2;
    const rad = 0.92 + (m % 2) * 0.12;
    addPart(ctx, {
      name: `station_driftingLetter_${m}`,
      geometry: createCurvedSheetGeometry(0.11, 0.078, 0.012, 0.016, 0.01),
      material: ctx.palette.paperFace,
      parent: ctx.orbitPivot,
      role: 'paper',
      position: [Math.cos(ang) * rad, 0.95 + (m % 3) * 0.24, Math.sin(ang) * rad - 0.1],
      rotation: [0.35 + m * 0.2, ang, 0.22],
      outlineThickness: 0.008,
    });
  }
}

function buildWastelandLandmark(ctx: LandmarkBuildContext): void {
  buildDioramaPlinth(ctx, { radiusX: 1.18, radiusZ: 1.06, waveAmp: 0.04, arcCount: 5 });

  for (let d = 0; d < 2; d += 1) {
    const side = d === 0 ? -1 : 1;
    addPart(ctx, {
      name: `wasteland_windRidge_${d}`,
      geometry: createIrregularStoneGeometry(0.55, 0.06, 0.22, ctx.spec.seed + d * 29, true),
      material: ctx.palette.paperCloth,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [side * 0.56, 0.02, -0.45 + d * 0.85],
      rotation: [0, side * 0.35, 0],
      outlineThickness: 0.014,
    });
  }

  for (let s = 0; s < 9; s += 1) {
    const t = s / 8;
    const sx = -0.9 + t * 1.68 + Math.sin(t * Math.PI * 2) * 0.16;
    const sz = 0.68 - t * 1.34;
    const halfSplit = s % 2 === 0;
    addPart(ctx, {
      name: `wasteland_roadSlabA_${s}`,
      geometry: createIrregularStoneGeometry(0.18, 0.036, 0.13, ctx.spec.seed + s * 17, true),
      material: s % 3 === 0 ? ctx.palette.dryBrushWood : ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: s % 3 === 0 ? 'ink' : 'paper',
      position: [sx - (halfSplit ? 0.05 : 0), 0.02, sz],
      rotation: [0, t * 0.8, 0],
      outlineThickness: 0.013,
    });
    if (halfSplit) {
      addPart(ctx, {
        name: `wasteland_roadSlabB_${s}`,
        geometry: createIrregularStoneGeometry(0.12, 0.034, 0.11, ctx.spec.seed + s * 23, true),
        material: ctx.palette.dryBrushWood,
        parent: ctx.staticGroup,
        role: 'ink',
        position: [sx + 0.14, 0.018, sz + 0.05],
        rotation: [0, -0.35 + t * 0.5, 0.04],
        outlineThickness: 0.012,
      });
      addPart(ctx, {
        name: `wasteland_roadCrack_${s}`,
        geometry: new THREE.BoxGeometry(0.22, 0.015, 0.022),
        material: ctx.palette.inkDark,
        parent: ctx.staticGroup,
        role: 'ink',
        position: [sx + 0.04, 0.036, sz + 0.02],
        rotation: [0, 0.65 + s * 0.2, 0],
        outlineThickness: 0,
      });
    }
  }

  const stelePivot = new THREE.Group();
  stelePivot.name = 'wasteland_steleGroup';
  stelePivot.position.set(0.22, 0.06, -0.08);
  stelePivot.rotation.set(0.06, -0.24, -0.14);
  ctx.staticGroup.add(stelePivot);

  addPart(ctx, {
    name: 'wasteland_stelePedestal',
    geometry: createIrregularStoneGeometry(0.32, 0.11, 0.22, ctx.spec.seed + 91, true),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0.22, 0.05, -0.08],
    outlineThickness: 0.016,
  });

  const steleGeom = new THREE.BoxGeometry(0.38, 1.06, 0.14, 4, 8, 2);
  const sPos = steleGeom.attributes.position;
  for (let i = 0; i < sPos.count; i += 1) {
    const x0 = sPos.getX(i);
    const y0 = sPos.getY(i);
    const z0 = sPos.getZ(i);
    const hNorm = (y0 + 0.53) / 1.06;
    const taper = 1 - hNorm * 0.16;
    const chip = hNorm > 0.78 && x0 > 0 ? -0.11 * ((hNorm - 0.78) / 0.22) * (x0 / 0.19) : 0;
    const wave = 0.012 * Math.sin(y0 * 7.5 + x0 * 5.1);
    sPos.setXYZ(i, x0 * taper + wave, y0 + chip, z0 * (1 - hNorm * 0.1));
  }
  sPos.needsUpdate = true;
  steleGeom.computeVertexNormals();

  addPart(ctx, {
    name: 'wasteland_boundaryStele',
    geometry: steleGeom,
    material: ctx.palette.paperBone,
    parent: stelePivot,
    role: 'paper',
    position: [0, 0.54, 0],
    outlineThickness: 0.02,
  });

  const grooveOffsets: Array<[number, number, number, number]> = [
    [-0.06, 0.72, 0.026, 0.28],
    [0.05, 0.68, 0.024, 0.22],
    [-0.05, 0.42, 0.024, 0.19],
    [0.04, 0.48, 0.11, 0.024],
    [-0.02, 0.84, 0.14, 0.024],
  ];
  grooveOffsets.forEach(([gx, gy, gw, gh], idx) => {
    addPart(ctx, {
      name: `wasteland_steleGroove_${idx}`,
      geometry: new THREE.BoxGeometry(gw, gh, 0.145),
      material: ctx.palette.inkDark,
      parent: stelePivot,
      role: 'ink',
      position: [gx, gy, 0],
      outlineThickness: 0,
    });
  });

  addGnarledDeadTree(ctx, ctx.staticGroup, {
    x: -0.72,
    z: -0.22,
    height: 1.62,
    trunkRadius: 0.095,
    leanX: 0.3,
    leanZ: 0.08,
    branchCount: 5,
    tag: 'wasteland_deadTreeTall',
  });

  addGnarledDeadTree(ctx, ctx.staticGroup, {
    x: 0.78,
    z: 0.24,
    height: 1.12,
    trunkRadius: 0.072,
    leanX: 0.16,
    leanZ: -0.06,
    branchCount: 4,
    tag: 'wasteland_deadTreeLow',
  });

  const grassSpots: Array<[number, number, number]> = [
    [-0.98, 0.24, 4],
    [-0.56, -0.58, 3],
    [-0.18, 0.62, 4],
    [0.44, -0.46, 3],
    [0.92, -0.18, 4],
    [0.58, 0.62, 3],
    [0.06, -0.14, 4],
  ];
  grassSpots.forEach(([gx, gz, cnt], idx) => {
    addDryGrassCluster(ctx, ctx.staticGroup, gx, 0, gz, cnt, 1.1, 0.13, `wasteland_grass_${idx}`);
  });

  for (let m = 0; m < 7; m += 1) {
    const ang = (m / 7) * Math.PI * 2;
    const rad = 0.58 + (m % 3) * 0.22;
    addPart(ctx, {
      name: `wasteland_windDust_${m}`,
      geometry: createCurvedSheetGeometry(0.075, 0.032, 0.01, 0.012, 0.008),
      material: m % 2 === 0 ? ctx.palette.inkDark : ctx.palette.paperBone,
      parent: ctx.orbitPivot,
      role: m % 2 === 0 ? 'ink' : 'paper',
      position: [Math.cos(ang) * rad, 0.34 + (m % 4) * 0.26, Math.sin(ang) * rad],
      rotation: [0.4 * m, ang, 0.3],
      outlineThickness: 0.005,
    });
  }
}

function buildRuinedVillageLandmark(ctx: LandmarkBuildContext): void {
  buildDioramaPlinth(ctx, { radiusX: 1.2, radiusZ: 1.08, waveAmp: 0.034, arcCount: 4 });

  const riverPts = [
    new THREE.Vector3(-0.96, 0.01, 0.5),
    new THREE.Vector3(-0.38, 0.01, 0.4),
    new THREE.Vector3(0.24, 0.01, 0.25),
    new THREE.Vector3(0.68, 0.01, 0.02),
    new THREE.Vector3(0.96, 0.01, -0.24),
  ];
  const riverBedGeom = createTaperedTubeGeometry(
    riverPts,
    (t) => 0.19 + 0.04 * Math.sin(t * Math.PI * 2),
    24,
    8
  );
  riverBedGeom.scale(1, 0.08, 1);
  riverBedGeom.computeVertexNormals();
  addPart(ctx, {
    name: 'village_dryRiverbed',
    geometry: riverBedGeom,
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    outlineThickness: 0.012,
  });

  const riverCurve = new THREE.CatmullRomCurve3(riverPts);
  for (let p = 0; p < 14; p += 1) {
    const pt = riverCurve.getPointAt((p + 0.5) / 14);
    const side = p % 2 === 0 ? 1 : -1;
    addPart(ctx, {
      name: `village_riverPebble_${p}`,
      geometry: createIrregularStoneGeometry(0.065, 0.032, 0.055, ctx.spec.seed + p * 11, true),
      material: p % 3 === 0 ? ctx.palette.inkDark : ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: p % 3 === 0 ? 'ink' : 'paper',
      position: [pt.x + (ctx.rng() - 0.5) * 0.08, 0.02, pt.z + side * (0.17 + ctx.rng() * 0.06)],
      outlineThickness: 0.009,
    });
  }

  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = 'village_archedBridge';
  bridgeGroup.position.set(0.38, 0, 0.23);
  bridgeGroup.rotation.y = 1.18;
  ctx.staticGroup.add(bridgeGroup);

  [-0.36, 0.36].forEach((bx, idx) => {
    addPart(ctx, {
      name: `village_bridgeAbutment_${idx}`,
      geometry: new THREE.BoxGeometry(0.14, 0.12, 0.36),
      material: ctx.palette.paperBone,
      parent: bridgeGroup,
      role: 'paper',
      position: [bx, 0.06, 0],
      outlineThickness: 0.013,
    });
  });

  const archStones = 7;
  for (let a = 0; a < archStones; a += 1) {
    const u = (a / (archStones - 1)) * 2 - 1;
    const ang = u * 0.92;
    const ax = Math.sin(ang) * 0.38;
    const ay = 0.05 + Math.cos(ang) * 0.22;
    addPart(ctx, {
      name: `village_bridgeArchStone_${a}`,
      geometry: new THREE.BoxGeometry(0.13, 0.065, 0.34),
      material: a % 2 === 0 ? ctx.palette.paperBone : ctx.palette.dryBrushWood,
      parent: bridgeGroup,
      role: a % 2 === 0 ? 'paper' : 'ink',
      position: [ax, ay, 0],
      rotation: [0, 0, -ang * 0.72],
      outlineThickness: 0.013,
    });
  }

  [-0.15, 0.15].forEach((pz, sideIdx) => {
    for (let k = -1; k <= 1; k += 1) {
      if (sideIdx === 1 && k === 1) continue;
      addPart(ctx, {
        name: `village_bridgeParapet_${sideIdx}_${k + 1}`,
        geometry: new THREE.BoxGeometry(0.16, 0.085, 0.045),
        material: ctx.palette.paperBone,
        parent: bridgeGroup,
        role: 'paper',
        position: [k * 0.19, 0.31 - Math.abs(k) * 0.045, pz],
        rotation: [0, 0, -k * 0.32],
        outlineThickness: 0.01,
      });
    }
  });

  const ruinGroup = new THREE.Group();
  ruinGroup.name = 'village_brokenHouse';
  ruinGroup.position.set(-0.62, 0, -0.44);
  ruinGroup.rotation.y = 0.22;
  ctx.staticGroup.add(ruinGroup);

  addPart(ctx, {
    name: 'village_houseFoundation',
    geometry: new THREE.BoxGeometry(0.84, 0.09, 0.68),
    material: ctx.palette.paperBone,
    parent: ruinGroup,
    role: 'paper',
    position: [0, 0.045, 0],
    outlineThickness: 0.016,
  });

  for (let f = 0; f < 3; f += 1) {
    const fz = (f - 1) * 0.26;
    const tilt = f === 2 ? 0.24 : f === 1 ? -0.08 : 0.02;
    addPart(ctx, {
      name: `village_aFrameLeft_${f}`,
      geometry: new THREE.BoxGeometry(0.055, 0.96, 0.055),
      material: ctx.palette.dryBrushWood,
      parent: ruinGroup,
      role: 'ink',
      position: [-0.21, 0.48, fz],
      rotation: [tilt * 0.4, 0, -0.42 + tilt],
      outlineThickness: 0.014,
    });
    const brokenLen = f === 1 ? 0.56 : 0.94;
    addPart(ctx, {
      name: `village_aFrameRight_${f}`,
      geometry: new THREE.BoxGeometry(0.055, brokenLen, 0.055),
      material: ctx.palette.dryBrushWood,
      parent: ruinGroup,
      role: 'ink',
      position: [0.22, 0.08 + brokenLen * 0.42, fz],
      rotation: [tilt * 0.3, 0, 0.42 + tilt],
      outlineThickness: 0.014,
    });
    addPart(ctx, {
      name: `village_aFrameTie_${f}`,
      geometry: new THREE.BoxGeometry(0.56, 0.045, 0.045),
      material: ctx.palette.dryBrushWood,
      parent: ruinGroup,
      role: 'ink',
      position: [0, 0.46 - f * 0.04, fz],
      rotation: [0, 0, tilt * 0.6],
      outlineThickness: 0.011,
    });
  }

  addPart(ctx, {
    name: 'village_brokenRidgePurlin',
    geometry: new THREE.BoxGeometry(0.05, 0.05, 0.46),
    material: ctx.palette.inkDark,
    parent: ruinGroup,
    role: 'ink',
    position: [0, 0.89, -0.11],
    rotation: [0.16, 0, 0.05],
    outlineThickness: 0.011,
  });

  addPart(ctx, {
    name: 'village_tornWallRemnant',
    geometry: createCurvedSheetGeometry(0.38, 0.44, 0.022, 0.025, 0.015),
    material: ctx.palette.paperCloth,
    parent: ruinGroup,
    role: 'paper',
    position: [-0.28, 0.32, -0.02],
    rotation: [0, Math.PI * 0.5, 0.34],
    outlineThickness: 0.012,
  });

  const doorGroup = new THREE.Group();
  doorGroup.name = 'village_emptyDoorway';
  doorGroup.position.set(0.54, 0, -0.5);
  doorGroup.rotation.y = -0.28;
  ctx.staticGroup.add(doorGroup);

  addPart(ctx, {
    name: 'village_doorThreshold',
    geometry: new THREE.BoxGeometry(0.58, 0.07, 0.16),
    material: ctx.palette.paperBone,
    parent: doorGroup,
    role: 'paper',
    position: [0, 0.035, 0],
    outlineThickness: 0.013,
  });
  [-0.22, 0.22].forEach((dx, idx) => {
    addPart(ctx, {
      name: `village_doorJamb_${idx}`,
      geometry: new THREE.BoxGeometry(0.065, 0.96, 0.075),
      material: ctx.palette.dryBrushWood,
      parent: doorGroup,
      role: 'ink',
      position: [dx, 0.52, 0],
      rotation: [0, 0, idx === 0 ? 0.03 : -0.04],
      outlineThickness: 0.015,
    });
  });
  addPart(ctx, {
    name: 'village_doorLintel',
    geometry: new THREE.BoxGeometry(0.62, 0.075, 0.095),
    material: ctx.palette.dryBrushWood,
    parent: doorGroup,
    role: 'ink',
    position: [0, 1.0, 0],
    rotation: [0, 0, -0.05],
    outlineThickness: 0.015,
  });
  addPart(ctx, {
    name: 'village_ajarDoorLeaf',
    geometry: new THREE.BoxGeometry(0.2, 0.84, 0.03),
    material: ctx.palette.paperCloth,
    parent: doorGroup,
    role: 'paper',
    position: [-0.13, 0.48, 0.08],
    rotation: [0.04, 0.72, 0.06],
    outlineThickness: 0.012,
  });

  const tabletGroup = new THREE.Group();
  tabletGroup.name = 'village_nameTablet';
  tabletGroup.position.set(-0.44, 0, 0.48);
  tabletGroup.rotation.set(-0.08, 0.34, 0.11);
  ctx.staticGroup.add(tabletGroup);

  addPart(ctx, {
    name: 'village_tabletPost',
    geometry: new THREE.BoxGeometry(0.055, 0.56, 0.055),
    material: ctx.palette.dryBrushWood,
    parent: tabletGroup,
    role: 'ink',
    position: [0, 0.28, -0.02],
    outlineThickness: 0.012,
  });
  addPart(ctx, {
    name: 'village_tabletBoard',
    geometry: createCurvedSheetGeometry(0.22, 0.38, 0.026, 0.008, 0.004),
    material: ctx.palette.paperCloth,
    parent: tabletGroup,
    role: 'paper',
    position: [0, 0.42, 0.015],
    outlineThickness: 0.013,
  });
  [0.54, 0.47, 0.41].forEach((sy, idx) => {
    addPart(ctx, {
      name: `village_fadedNameStroke_${idx}`,
      geometry: new THREE.BoxGeometry(0.11 - idx * 0.03, 0.02, 0.03),
      material: ctx.palette.inkDark,
      parent: tabletGroup,
      role: 'ink',
      position: [(idx - 1) * 0.018, sy, 0.018],
      outlineThickness: 0,
    });
  });

  const moundX = -0.04;
  const moundZ = -0.03;
  addPart(ctx, {
    name: 'village_centerEarthMound',
    geometry: createIrregularStoneGeometry(0.24, 0.1, 0.22, ctx.spec.seed + 77, false),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [moundX, 0.035, moundZ],
    outlineThickness: 0.016,
  });

  for (let c = 0; c < 5; c += 1) {
    const ang = (c / 5) * Math.PI * 2;
    addPart(ctx, {
      name: `village_moundRingStone_${c}`,
      geometry: createIrregularStoneGeometry(0.05, 0.032, 0.045, ctx.spec.seed + 120 + c, true),
      material: ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [moundX + Math.cos(ang) * 0.23, 0.02, moundZ + Math.sin(ang) * 0.21],
      outlineThickness: 0.008,
    });
  }

  const seedlingStemGeom = createTaperedTubeGeometry(
    [
      new THREE.Vector3(moundX, 0.08, moundZ),
      new THREE.Vector3(moundX - 0.02, 0.22, moundZ + 0.01),
      new THREE.Vector3(moundX + 0.015, 0.36, moundZ),
      new THREE.Vector3(moundX + 0.008, 0.44, moundZ - 0.006),
    ],
    (t) => 0.024 * (1 - t * 0.58),
    12,
    8
  );
  addPart(ctx, {
    name: 'village_sacredSeedlingStem',
    geometry: seedlingStemGeom,
    material: ctx.sacredGreenMat,
    parent: ctx.staticGroup,
    role: 'ink',
    sacredEvent: 'green_sprout',
    outlineThickness: 0.011,
  });

  addPart(ctx, {
    name: 'village_sacredSeedlingLeafLeft',
    geometry: createLeafBladeGeometry(0.25, 0.082, 0.34, 0.05, 0.085),
    material: ctx.sacredGreenMat,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [moundX - 0.005, 0.29, moundZ + 0.005],
    rotation: [0.15, Math.PI * 0.92, 0.16],
    sacredEvent: 'green_sprout',
    outlineThickness: 0.011,
  });

  addPart(ctx, {
    name: 'village_sacredSeedlingLeafRight',
    geometry: createLeafBladeGeometry(0.28, 0.09, 0.34, 0.055, 0.095),
    material: ctx.sacredGreenMat,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [moundX + 0.012, 0.36, moundZ],
    rotation: [-0.12, -0.18, 0.18],
    sacredEvent: 'green_sprout',
    outlineThickness: 0.011,
  });

  const seedlingBudGeom = new THREE.SphereGeometry(0.026, 10, 8);
  seedlingBudGeom.scale(0.8, 1.35, 0.8);
  seedlingBudGeom.computeVertexNormals();
  addPart(ctx, {
    name: 'village_sacredSeedlingBud',
    geometry: seedlingBudGeom,
    material: ctx.sacredGreenMat,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [moundX + 0.008, 0.45, moundZ - 0.006],
    sacredEvent: 'green_sprout',
    outlineThickness: 0.008,
  });

  for (let m = 0; m < 6; m += 1) {
    const ang = (m / 6) * Math.PI * 2;
    const isSproutMote = m % 2 === 0;
    const rad = isSproutMote ? 0.32 + m * 0.04 : 0.82 + (m % 3) * 0.1;
    addPart(ctx, {
      name: `village_memoryMote_${m}`,
      geometry: new THREE.SphereGeometry(isSproutMote ? 0.022 : 0.026, 8, 8),
      material: isSproutMote ? ctx.sacredGreenMat : ctx.palette.paperFace,
      parent: ctx.orbitPivot,
      role: isSproutMote ? 'ink' : 'paper',
      position: [Math.cos(ang) * rad, 0.38 + m * 0.15, Math.sin(ang) * rad],
      sacredEvent: isSproutMote ? 'green_sprout' : undefined,
      outlineThickness: 0.006,
    });
  }
}

function buildMarketLandmark(ctx: LandmarkBuildContext): void {
  buildDioramaPlinth(ctx, { radiusX: 1.22, radiusZ: 1.1, arcCount: 4 });

  addPart(ctx, {
    name: 'market_wovenFloorMat',
    geometry: createCurvedSheetGeometry(1.62, 1.16, 0.022, 0.006, 0.004),
    material: ctx.palette.paperCloth,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [-0.04, 0.012, -0.05],
    rotation: [Math.PI * 0.5, 0.04, 0],
    outlineThickness: 0.014,
  });

  const tentX = -0.06;
  const tentZ = -0.2;
  const cornerPoles: Array<[number, number]> = [
    [tentX - 0.76, tentZ - 0.52],
    [tentX + 0.76, tentZ - 0.52],
    [tentX - 0.76, tentZ + 0.52],
    [tentX + 0.76, tentZ + 0.52],
  ];
  cornerPoles.forEach(([px, pz], idx) => {
    addPart(ctx, {
      name: `market_tentCornerPole_${idx}`,
      geometry: new THREE.CylinderGeometry(0.032, 0.04, 1.28, 10),
      material: ctx.palette.dryBrushWood,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [px, 0.64, pz],
      rotation: [pz > tentZ ? 0.04 : -0.04, 0, px > tentX ? -0.04 : 0.04],
      outlineThickness: 0.014,
    });
  });

  [-0.78, 0.78].forEach((gx, idx) => {
    addPart(ctx, {
      name: `market_tentGablePole_${idx}`,
      geometry: new THREE.CylinderGeometry(0.036, 0.045, 1.64, 10),
      material: ctx.palette.dryBrushWood,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [tentX + gx, 0.82, tentZ],
      outlineThickness: 0.015,
    });
  });

  addPart(ctx, {
    name: 'market_tentRidgePole',
    geometry: new THREE.CylinderGeometry(0.034, 0.034, 1.74, 10),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [tentX, 1.64, tentZ],
    rotation: [0, 0, Math.PI * 0.5],
    outlineThickness: 0.014,
  });

  addPart(ctx, {
    name: 'market_canvasCanopy',
    geometry: createDrapedCanopyGeometry(1.72, 1.26, 0.042, 0.36, 0.055),
    material: ctx.palette.paperCloth,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [tentX, 1.28, tentZ],
    outlineThickness: 0.02,
  });

  [-0.63, 0.63].forEach((vz, idx) => {
    addPart(ctx, {
      name: `market_canopyValance_${idx}`,
      geometry: new THREE.BoxGeometry(1.7, 0.09, 0.025),
      material: ctx.palette.inkCloth,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [tentX, 1.24, tentZ + vz],
      outlineThickness: 0.011,
    });
  });

  addRegisteredStitchedPatch(
    ctx,
    ctx.staticGroup,
    0.22,
    [tentX - 0.38, 1.5, tentZ + 0.26],
    [-0.98, 0, 0.08],
    'market_tentPatch_0'
  );
  addRegisteredStitchedPatch(
    ctx,
    ctx.staticGroup,
    0.19,
    [tentX + 0.34, 1.44, tentZ + 0.34],
    [-1.02, 0, -0.12],
    'market_tentPatch_1'
  );
  addRegisteredStitchedPatch(
    ctx,
    ctx.staticGroup,
    0.21,
    [tentX + 0.12, 1.52, tentZ - 0.24],
    [0.98, 0, 0.1],
    'market_tentPatch_2'
  );

  const crateSpecs: Array<{ pos: [number, number, number]; size: [number, number, number]; rotY: number }> = [
    { pos: [-0.74, 0.17, -0.16], size: [0.4, 0.34, 0.36], rotY: 0.18 },
    { pos: [-0.82, 0.14, 0.24], size: [0.32, 0.28, 0.3], rotY: -0.26 },
    { pos: [-0.72, 0.47, -0.14], size: [0.28, 0.26, 0.26], rotY: 0.48 },
  ];
  crateSpecs.forEach((crate, idx) => {
    addPart(ctx, {
      name: `market_cargoCrate_${idx}`,
      geometry: new THREE.BoxGeometry(crate.size[0], crate.size[1], crate.size[2]),
      material: idx === 1 ? ctx.palette.paperBone : ctx.palette.dryBrushWood,
      parent: ctx.staticGroup,
      role: idx === 1 ? 'paper' : 'ink',
      position: crate.pos,
      rotation: [0, crate.rotY, 0],
      outlineThickness: 0.015,
    });
    addPart(ctx, {
      name: `market_crateBand_${idx}`,
      geometry: new THREE.BoxGeometry(crate.size[0] * 1.03, 0.035, crate.size[2] * 1.03),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [crate.pos[0], crate.pos[1], crate.pos[2]],
      rotation: [0, crate.rotY, 0],
      outlineThickness: 0,
    });
  });

  const carpetSpecs: Array<{ pos: [number, number, number]; rot: [number, number, number]; dark: boolean }> = [
    { pos: [-0.46, 0.075, -0.34], rot: [0, 0.22, Math.PI * 0.5], dark: false },
    { pos: [-0.45, 0.2, -0.32], rot: [0, 0.15, Math.PI * 0.5], dark: true },
    { pos: [-0.98, 0.28, -0.02], rot: [0.16, 0.1, -0.22], dark: false },
  ];
  carpetSpecs.forEach((rug, idx) => {
    addPart(ctx, {
      name: `market_rolledCarpet_${idx}`,
      geometry: new THREE.CylinderGeometry(0.072, 0.072, 0.54, 14),
      material: rug.dark ? ctx.palette.inkCloth : ctx.palette.paperCloth,
      parent: ctx.staticGroup,
      role: rug.dark ? 'ink' : 'paper',
      position: rug.pos,
      rotation: rug.rot,
      outlineThickness: 0.013,
    });
    addPart(ctx, {
      name: `market_carpetStrap_${idx}`,
      geometry: new THREE.CylinderGeometry(0.078, 0.078, 0.045, 14),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: rug.pos,
      rotation: rug.rot,
      outlineThickness: 0,
    });
  });

  const rackX = 0.78;
  const rackZ = 0.04;
  const rackGroup = new THREE.Group();
  rackGroup.name = 'market_displayRack';
  rackGroup.position.set(rackX, 0, rackZ);
  rackGroup.rotation.y = -0.34;
  ctx.staticGroup.add(rackGroup);

  [-0.28, 0.28].forEach((rx, idx) => {
    addPart(ctx, {
      name: `market_rackPost_${idx}`,
      geometry: new THREE.CylinderGeometry(0.03, 0.036, 1.18, 10),
      material: ctx.palette.dryBrushWood,
      parent: rackGroup,
      role: 'ink',
      position: [rx, 0.59, 0],
      outlineThickness: 0.013,
    });
    addPart(ctx, {
      name: `market_rackFoot_${idx}`,
      geometry: new THREE.BoxGeometry(0.08, 0.05, 0.28),
      material: ctx.palette.dryBrushWood,
      parent: rackGroup,
      role: 'ink',
      position: [rx, 0.025, 0],
      outlineThickness: 0.01,
    });
  });

  [1.1, 0.7].forEach((ry, idx) => {
    addPart(ctx, {
      name: `market_rackCrossbar_${idx}`,
      geometry: new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8),
      material: ctx.palette.dryBrushWood,
      parent: rackGroup,
      role: 'ink',
      position: [0, ry, 0],
      rotation: [0, 0, Math.PI * 0.5],
      outlineThickness: 0.01,
    });
  });

  ctx.propPivot.position.set(rackX, 1.1, rackZ);
  const vialHolder = new THREE.Group();
  vialHolder.rotation.y = -0.34;
  ctx.propPivot.add(vialHolder);

  for (let v = 0; v < 4; v += 1) {
    const vx = (v - 1.5) * 0.14;
    addPart(ctx, {
      name: `market_inkVialBody_${v}`,
      geometry: new THREE.SphereGeometry(0.052, 12, 10),
      material: ctx.palette.inkDark,
      parent: vialHolder,
      role: 'ink',
      position: [vx, -0.13, 0],
      outlineThickness: 0.009,
    });
    addPart(ctx, {
      name: `market_inkVialNeck_${v}`,
      geometry: new THREE.CylinderGeometry(0.018, 0.024, 0.055, 8),
      material: ctx.palette.paperBone,
      parent: vialHolder,
      role: 'paper',
      position: [vx, -0.068, 0],
      outlineThickness: 0.006,
    });
  }

  for (let sc = 0; sc < 4; sc += 1) {
    const sx = (sc - 1.5) * 0.14;
    addPart(ctx, {
      name: `market_nameScrollSheet_${sc}`,
      geometry: createCurvedSheetGeometry(0.088, 0.26, 0.014, 0.008, 0.004),
      material: ctx.palette.paperFace,
      parent: vialHolder,
      role: 'paper',
      position: [sx, -0.56, 0.01],
      outlineThickness: 0.008,
    });
    addPart(ctx, {
      name: `market_nameScrollRoller_${sc}`,
      geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.105, 8),
      material: ctx.palette.inkDark,
      parent: vialHolder,
      role: 'ink',
      position: [sx, -0.425, 0.01],
      rotation: [0, 0, Math.PI * 0.5],
      outlineThickness: 0,
    });
    addPart(ctx, {
      name: `market_nameScrollGlyph_${sc}`,
      geometry: new THREE.BoxGeometry(0.018, 0.16, 0.018),
      material: ctx.palette.inkDark,
      parent: vialHolder,
      role: 'ink',
      position: [sx, -0.56, 0.012],
      outlineThickness: 0,
    });
  }

  const counterX = 0.02;
  const counterZ = 0.4;
  addPart(ctx, {
    name: 'market_counterDesk',
    geometry: new THREE.BoxGeometry(0.92, 0.42, 0.4),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [counterX, 0.21, counterZ],
    outlineThickness: 0.017,
  });
  addPart(ctx, {
    name: 'market_counterRunnerCloth',
    geometry: new THREE.BoxGeometry(0.42, 0.43, 0.42),
    material: ctx.palette.paperCloth,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [counterX, 0.215, counterZ],
    outlineThickness: 0.012,
  });

  const scaleX = counterX - 0.22;
  addPart(ctx, {
    name: 'market_scaleBase',
    geometry: new THREE.CylinderGeometry(0.055, 0.072, 0.04, 12),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [scaleX, 0.44, counterZ],
    outlineThickness: 0.008,
  });
  addPart(ctx, {
    name: 'market_scalePillar',
    geometry: new THREE.CylinderGeometry(0.014, 0.018, 0.26, 8),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [scaleX, 0.58, counterZ],
    outlineThickness: 0.007,
  });
  addPart(ctx, {
    name: 'market_scaleBeam',
    geometry: new THREE.BoxGeometry(0.28, 0.018, 0.02),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [scaleX, 0.7, counterZ],
    rotation: [0, 0, -0.09],
    outlineThickness: 0.006,
  });
  [-0.12, 0.12].forEach((px, idx) => {
    addPart(ctx, {
      name: `market_scalePan_${idx}`,
      geometry: new THREE.CylinderGeometry(0.055, 0.036, 0.024, 12),
      material: ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [scaleX + px, idx === 0 ? 0.58 : 0.56, counterZ],
      outlineThickness: 0.007,
    });
  });

  const abacusX = counterX + 0.22;
  addPart(ctx, {
    name: 'market_abacusFrame',
    geometry: new THREE.BoxGeometry(0.26, 0.032, 0.17),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [abacusX, 0.44, counterZ + 0.02],
    rotation: [0, -0.18, 0],
    outlineThickness: 0.009,
  });
  addPart(ctx, {
    name: 'market_abacusBed',
    geometry: new THREE.BoxGeometry(0.22, 0.036, 0.13),
    material: ctx.palette.paperBone,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [abacusX, 0.442, counterZ + 0.02],
    rotation: [0, -0.18, 0],
    outlineThickness: 0,
  });
  for (let r = -2; r <= 2; r += 1) {
    addPart(ctx, {
      name: `market_abacusBeadRow_${r + 2}`,
      geometry: new THREE.CylinderGeometry(0.013, 0.013, 0.11, 8),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [abacusX + r * 0.038, 0.463, counterZ + 0.02],
      rotation: [Math.PI * 0.5, 0, 0.18],
      outlineThickness: 0,
    });
  }

  for (let m = 0; m < 5; m += 1) {
    const ang = (m / 5) * Math.PI * 2;
    const rad = 0.86 + (m % 2) * 0.14;
    addPart(ctx, {
      name: `market_floatingPriceSlip_${m}`,
      geometry: createCurvedSheetGeometry(0.07, 0.14, 0.012, 0.01, 0.006),
      material: ctx.palette.paperFace,
      parent: ctx.orbitPivot,
      role: 'paper',
      position: [Math.cos(ang) * rad, 0.96 + (m % 3) * 0.22, Math.sin(ang) * rad - 0.1],
      rotation: [0.22, ang, 0.18],
      outlineThickness: 0.007,
    });
  }
}

function buildCultTerritoryLandmark(ctx: LandmarkBuildContext): void {
  buildDioramaPlinth(ctx, { radiusX: 1.2, radiusZ: 1.16, waveAmp: 0.034, arcCount: 5 });

  addPart(ctx, {
    name: 'cult_altarLowerPlinth',
    geometry: createXuanPlinthGeometry(0.96, 0.94, 0.12, 24, 0.024, ctx.spec.seed + 31),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 0.06, 0],
    outlineThickness: 0.019,
  });

  addPart(ctx, {
    name: 'cult_altarUpperDisc',
    geometry: createXuanPlinthGeometry(0.76, 0.76, 0.12, 24, 0.022, ctx.spec.seed + 47),
    material: ctx.palette.paperBone,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [0, 0.17, 0],
    outlineThickness: 0.019,
  });

  addPart(ctx, {
    name: 'cult_altarRuneRingOuter',
    geometry: createUndulatingRingGeometry(0.62, 0.016, 0.004, 6, 0.2),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 0.235, 0],
    outlineThickness: 0,
  });
  addPart(ctx, {
    name: 'cult_altarRuneRingInner',
    geometry: createUndulatingRingGeometry(0.42, 0.014, 0.003, 5, 1.1),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 0.236, 0],
    outlineThickness: 0,
  });

  for (let c = 0; c < 6; c += 1) {
    const ang = (c / 6) * Math.PI * 2 + 0.35;
    addPart(ctx, {
      name: `cult_altarCrack_${c}`,
      geometry: new THREE.BoxGeometry(0.44, 0.022, 0.024),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [Math.cos(ang) * 0.64, 0.18, Math.sin(ang) * 0.64],
      rotation: [0, -ang, 0],
      outlineThickness: 0,
    });
  }

  for (let s = 0; s < 5; s += 1) {
    const ang = -0.35 + (s / 5) * Math.PI * 2;
    const rad = 0.86 + (s % 2) * 0.04;
    const sx = Math.cos(ang) * rad;
    const sz = Math.sin(ang) * rad;
    const staffH = 1.52 + (s % 3) * 0.11;

    const staffGroup = new THREE.Group();
    staffGroup.name = `cult_skullStaff_${s}`;
    staffGroup.position.set(sx, 0, sz);
    staffGroup.rotation.set(
      Math.sin(ang) * 0.13,
      -ang - Math.PI * 0.5,
      -Math.cos(ang) * 0.11
    );
    ctx.staticGroup.add(staffGroup);

    const shaftGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.03, staffH * 0.36, -0.02),
        new THREE.Vector3(-0.025, staffH * 0.72, 0.02),
        new THREE.Vector3(0.01, staffH, 0.03),
      ],
      (t) => 0.044 * (1 - t * 0.36),
      14,
      8
    );
    addPart(ctx, {
      name: `cult_staffShaft_${s}`,
      geometry: shaftGeom,
      material: ctx.palette.dryBrushWood,
      parent: staffGroup,
      role: 'ink',
      outlineThickness: 0.014,
    });

    addPart(ctx, {
      name: `cult_staffPennant_${s}`,
      geometry: createCurvedSheetGeometry(0.11, 0.34, 0.016, 0.022, 0.015),
      material: ctx.palette.inkCloth,
      parent: staffGroup,
      role: 'ink',
      position: [0.02, staffH - 0.24, -0.04],
      rotation: [0.16, 0.2, 0.14],
      outlineThickness: 0.009,
    });

    const skullGroup = new THREE.Group();
    skullGroup.name = `cult_hornedSkull_${s}`;
    skullGroup.position.set(0.01, staffH + 0.06, 0.05);
    skullGroup.rotation.x = 0.16;
    staffGroup.add(skullGroup);

    const skullGeom = createSculptedHeadGeometry({
      rx: 0.13,
      ry: 0.12,
      rz: 0.15,
      snoutLength: 0.14,
      snoutRadius: 0.34,
      snoutDrop: -0.22,
      cheekPuff: 0.14,
    });
    addPart(ctx, {
      name: `cult_skullCranium_${s}`,
      geometry: skullGeom,
      material: ctx.palette.paperBone,
      parent: skullGroup,
      role: 'paper',
      outlineThickness: 0.015,
    });

    [-1, 1].forEach((side, eyeIdx) => {
      addPart(ctx, {
        name: `cult_skullSocket_${s}_${eyeIdx}`,
        geometry: new THREE.SphereGeometry(0.036, 8, 8),
        material: ctx.palette.inkDark,
        parent: skullGroup,
        role: 'ink',
        position: [side * 0.075, 0.015, 0.085],
        outlineThickness: 0,
      });

      const hornGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.08, 0.07, -0.01),
          new THREE.Vector3(side * 0.22, 0.16, -0.07),
          new THREE.Vector3(side * 0.28, 0.08, 0.06),
          new THREE.Vector3(side * 0.21, 0.02, 0.17),
        ],
        (t) => 0.038 * (1 - t * 0.84),
        12,
        7
      );
      addPart(ctx, {
        name: `cult_skullHorn_${s}_${eyeIdx}`,
        geometry: hornGeom,
        material: ctx.palette.inkDark,
        parent: skullGroup,
        role: 'ink',
        outlineThickness: 0.01,
      });
    });
  }

  addPart(ctx, {
    name: 'cult_brazierMonolithCore',
    geometry: new THREE.CylinderGeometry(0.2, 0.28, 0.62, 6),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 0.54, 0],
    outlineThickness: 0.018,
  });

  for (let r = 0; r < 6; r += 1) {
    const ang = (r / 6) * Math.PI * 2;
    const ribGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(Math.cos(ang) * 0.3, 0.24, Math.sin(ang) * 0.3),
        new THREE.Vector3(Math.cos(ang) * 0.27, 0.55, Math.sin(ang) * 0.27),
        new THREE.Vector3(Math.cos(ang) * 0.35, 0.92, Math.sin(ang) * 0.35),
        new THREE.Vector3(Math.cos(ang) * 0.31, 1.08, Math.sin(ang) * 0.31),
      ],
      (t) => 0.042 * (1 - t * 0.65),
      10,
      7
    );
    addPart(ctx, {
      name: `cult_brazierBoneRib_${r}`,
      geometry: ribGeom,
      material: ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: 'paper',
      outlineThickness: 0.012,
    });
  }

  addPart(ctx, {
    name: 'cult_brazierBasin',
    geometry: new THREE.CylinderGeometry(0.35, 0.21, 0.2, 12),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 0.9, 0],
    outlineThickness: 0.017,
  });

  for (let f = 0; f < 4; f += 1) {
    const ang = (f / 4) * Math.PI * 2 + 0.4;
    const flameGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(Math.cos(ang) * 0.08, 0.98, Math.sin(ang) * 0.08),
        new THREE.Vector3(Math.cos(ang + 0.6) * 0.13, 1.2, Math.sin(ang + 0.6) * 0.13),
        new THREE.Vector3(Math.cos(ang - 0.3) * 0.05, 1.42 + (f % 2) * 0.12, Math.sin(ang - 0.3) * 0.05),
      ],
      (t) => 0.058 * Math.sin((1 - t * 0.85) * Math.PI * 0.5) + 0.004,
      10,
      7
    );
    addPart(ctx, {
      name: `cult_ritualInkFlame_${f}`,
      geometry: flameGeom,
      material: f === 1 ? ctx.palette.paperBone : ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: f === 1 ? 'paper' : 'ink',
      outlineThickness: 0.01,
    });
  }

  for (let a = 0; a < 14; a += 1) {
    const ang = (a / 14) * Math.PI * 2;
    const rad = 0.32 + (a % 4) * 0.18;
    const y = 0.48 + a * 0.1;
    const isAshNote = a % 3 === 0;
    addPart(ctx, {
      name: `cult_ritualAshMote_${a}`,
      geometry: isAshNote
        ? createCurvedSheetGeometry(0.08, 0.05, 0.012, 0.014, 0.01)
        : new THREE.OctahedronGeometry(0.028, 0),
      material: a % 2 === 0 ? ctx.palette.inkDark : ctx.palette.paperBone,
      parent: ctx.orbitPivot,
      role: a % 2 === 0 ? 'ink' : 'paper',
      position: [Math.cos(ang) * rad, y, Math.sin(ang) * rad],
      rotation: [a * 0.4, ang, a * 0.25],
      outlineThickness: 0.006,
    });
  }
}

function buildUnwrittenLandmark(ctx: LandmarkBuildContext): void {
  buildDioramaPlinth(ctx, { radiusX: 1.18, radiusZ: 1.08, waveAmp: 0.04, arcCount: 3 });

  for (let sh = 0; sh < 4; sh += 1) {
    const ang = sh * Math.PI * 0.5 + 0.45;
    addPart(ctx, {
      name: `unwritten_edgeVoidShard_${sh}`,
      geometry: createCurvedSheetGeometry(0.26, 0.18, 0.036, 0.01, 0.006),
      material: ctx.palette.paperFace,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [Math.cos(ang) * 1.06, 0.06 + (sh % 2) * 0.05, Math.sin(ang) * 0.96],
      rotation: [Math.PI * 0.5 + 0.08, ang, 0.06],
      outlineThickness: 0.013,
    });
  }

  for (let r = 0; r < 10; r += 1) {
    const t = r / 9;
    const rx = 0.24 - t * 0.42 + Math.sin(t * Math.PI * 2) * 0.18;
    const rz = 0.68 - t * 1.28;
    addPart(ctx, {
      name: `unwritten_hiddenRoadDash_${r}`,
      geometry: new THREE.BoxGeometry(0.065, 0.016, 0.11),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [rx, 0.01, rz],
      rotation: [0, Math.cos(t * Math.PI * 2) * 0.35, 0],
      outlineThickness: 0,
    });
  }

  addPart(ctx, {
    name: 'unwritten_beaconCompassRing',
    geometry: createUndulatingRingGeometry(0.36, 0.012, 0.002, 4, 0),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0.1, 0.012, 0.18],
    outlineThickness: 0,
  });

  for (let s = 0; s < 7; s += 1) {
    const ang = 2.35 - s * 0.24;
    const rad = 0.84 - s * 0.04;
    const isInkStep = s % 3 === 1;
    addPart(ctx, {
      name: `unwritten_escherFlightA_${s}`,
      geometry: new THREE.BoxGeometry(0.34, 0.075, 0.2),
      material: isInkStep ? ctx.palette.inkDark : ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: isInkStep ? 'ink' : 'paper',
      position: [Math.cos(ang) * rad, 0.07 + s * 0.095, Math.sin(ang) * rad],
      rotation: [0, -ang, 0.03 * s],
      outlineThickness: 0.015,
    });
  }

  const flightB = new THREE.Group();
  flightB.name = 'unwritten_escherFlightB';
  flightB.position.set(-0.22, 0.76, -0.44);
  flightB.rotation.set(0.18, 0.22, 0.38);
  ctx.staticGroup.add(flightB);

  for (let s = 0; s < 6; s += 1) {
    const isPaper = s % 2 === 0;
    addPart(ctx, {
      name: `unwritten_escherStepB_${s}`,
      geometry: new THREE.BoxGeometry(0.24, 0.07, 0.32),
      material: isPaper ? ctx.palette.paperFace : ctx.palette.dryBrushWood,
      parent: flightB,
      role: isPaper ? 'paper' : 'ink',
      position: [s * 0.16, s * 0.085, s * 0.04],
      outlineThickness: 0.014,
    });
  }

  for (let s = 0; s < 5; s += 1) {
    addPart(ctx, {
      name: `unwritten_floatingAscentStep_${s}`,
      geometry: createCurvedSheetGeometry(0.3 - s * 0.025, 0.18, 0.045 - s * 0.005, 0.008, 0.005),
      material: s % 2 === 0 ? ctx.palette.paperFace : ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: s % 2 === 0 ? 'paper' : 'ink',
      position: [0.58 - s * 0.11, 1.24 + s * 0.14, -0.14 + s * 0.12],
      rotation: [Math.PI * 0.5 + s * 0.06, -0.35 + s * 0.24, -0.12],
      outlineThickness: 0.013,
    });
  }

  const crookGeom = createTaperedTubeGeometry(
    [
      new THREE.Vector3(0.38, 1.38, -0.12),
      new THREE.Vector3(0.38, 1.78, 0.02),
      new THREE.Vector3(0.24, 1.9, 0.14),
      new THREE.Vector3(0.1, 1.78, 0.18),
    ],
    (t) => 0.028 * (1 - t * 0.32),
    14,
    7
  );
  addPart(ctx, {
    name: 'unwritten_floatingIronHook',
    geometry: crookGeom,
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    outlineThickness: 0.011,
  });

  ctx.propPivot.position.set(0.1, 1.76, 0.18);
  addPart(ctx, {
    name: 'unwritten_beaconChain',
    geometry: new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6),
    material: ctx.palette.inkDark,
    parent: ctx.propPivot,
    role: 'ink',
    position: [0, -0.07, 0],
    outlineThickness: 0,
  });
  addPart(ctx, {
    name: 'unwritten_beaconCap',
    geometry: new THREE.ConeGeometry(0.14, 0.1, 6),
    material: ctx.palette.inkDark,
    parent: ctx.propPivot,
    role: 'ink',
    position: [0, -0.16, 0],
    outlineThickness: 0.012,
  });
  addPart(ctx, {
    name: 'unwritten_beaconCore',
    geometry: new THREE.CylinderGeometry(0.088, 0.074, 0.22, 6),
    material: ctx.palette.paperFace,
    parent: ctx.propPivot,
    role: 'paper',
    position: [0, -0.31, 0],
    outlineThickness: 0.012,
  });
  for (let rib = 0; rib < 6; rib += 1) {
    const ang = (rib / 6) * Math.PI * 2;
    addPart(ctx, {
      name: `unwritten_beaconIronRib_${rib}`,
      geometry: new THREE.BoxGeometry(0.018, 0.24, 0.018),
      material: ctx.palette.inkDark,
      parent: ctx.propPivot,
      role: 'ink',
      position: [Math.cos(ang) * 0.095, -0.31, Math.sin(ang) * 0.095],
      outlineThickness: 0,
    });
  }
  addPart(ctx, {
    name: 'unwritten_beaconFinial',
    geometry: new THREE.ConeGeometry(0.065, 0.09, 6),
    material: ctx.palette.inkDark,
    parent: ctx.propPivot,
    role: 'ink',
    position: [0, -0.46, 0],
    rotation: [Math.PI, 0, 0],
    outlineThickness: 0.01,
  });

  for (let p = 0; p < 6; p += 1) {
    const ang = (p / 6) * Math.PI * 2;
    const rad = 0.72 + (p % 3) * 0.14;
    const py = 0.48 + p * 0.22;
    addPart(ctx, {
      name: `unwritten_floatingBlankSlab_${p}`,
      geometry: createCurvedSheetGeometry(
        0.24 + (p % 2) * 0.06,
        0.34 + (p % 3) * 0.04,
        0.02,
        0.024,
        0.014
      ),
      material: p % 2 === 0 ? ctx.palette.paperFace : ctx.palette.paperCloth,
      parent: ctx.orbitPivot,
      role: 'paper',
      position: [Math.cos(ang) * rad, py, Math.sin(ang) * rad],
      rotation: [0.35 + p * 0.18, -ang + 0.5, 0.22 - p * 0.09],
      outlineThickness: 0.012,
    });
  }

  for (let f = 0; f < 4; f += 1) {
    const ang = (f / 4) * Math.PI * 2 + 0.42;
    const rad = 0.66 + (f % 2) * 0.22;
    const fy = 0.62 + f * 0.28;
    addHollowGeometricInkFrame(
      ctx,
      ctx.orbitPivot,
      0.24 + (f % 2) * 0.06,
      0.3 - (f % 2) * 0.05,
      0.22,
      0.016,
      [Math.cos(ang) * rad, fy, Math.sin(ang) * rad],
      [0.4 + f * 0.3, ang, 0.35],
      `unwritten_inkGeoFrame_${f}`
    );
  }
}

function buildCampLandmark(ctx: LandmarkBuildContext): void {
  buildDioramaPlinth(ctx, { radiusX: 1.18, radiusZ: 1.08, arcCount: 4 });

  const hearthX = 0.02;
  const hearthZ = 0.06;
  const stoneCount = 11;
  for (let s = 0; s < stoneCount; s += 1) {
    const ang = (s / stoneCount) * Math.PI * 2;
    const r = 0.33 + (s % 2) * 0.02;
    addPart(ctx, {
      name: `camp_riverStone_${s}`,
      geometry: createIrregularStoneGeometry(0.082, 0.055, 0.068, ctx.spec.seed + s * 19, true),
      material: s % 3 === 0 ? ctx.palette.paperBone : ctx.palette.dryBrushWood,
      parent: ctx.staticGroup,
      role: s % 3 === 0 ? 'paper' : 'ink',
      position: [hearthX + Math.cos(ang) * r, 0.04, hearthZ + Math.sin(ang) * r],
      rotation: [0, -ang + 0.3, 0],
      outlineThickness: 0.012,
    });
  }

  for (let w = 0; w < 4; w += 1) {
    const ang = (w / 4) * Math.PI + 0.25;
    addPart(ctx, {
      name: `camp_hearthFirewood_${w}`,
      geometry: new THREE.CylinderGeometry(0.028, 0.032, 0.44, 8),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [hearthX, 0.055 + (w % 2) * 0.025, hearthZ],
      rotation: [Math.PI * 0.5, 0, ang],
      outlineThickness: 0.009,
    });
  }

  addPart(ctx, {
    name: 'camp_lanternHearthBase',
    geometry: new THREE.CylinderGeometry(0.14, 0.16, 0.05, 8),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [hearthX, 0.08, hearthZ],
    outlineThickness: 0.011,
  });

  const lanternCoreGeom = new THREE.SphereGeometry(0.135, 14, 12);
  lanternCoreGeom.scale(0.92, 1.24, 0.92);
  lanternCoreGeom.computeVertexNormals();
  addPart(ctx, {
    name: 'camp_warmPaperLanternCore',
    geometry: lanternCoreGeom,
    material: ctx.palette.paperFace,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [hearthX, 0.22, hearthZ],
    outlineThickness: 0.015,
  });

  for (let rib = 0; rib < 4; rib += 1) {
    const ang = (rib / 4) * Math.PI * 2 + 0.35;
    const ribGeom = createTaperedTubeGeometry(
      [
        new THREE.Vector3(hearthX + Math.cos(ang) * 0.13, 0.09, hearthZ + Math.sin(ang) * 0.13),
        new THREE.Vector3(hearthX + Math.cos(ang) * 0.15, 0.23, hearthZ + Math.sin(ang) * 0.15),
        new THREE.Vector3(hearthX + Math.cos(ang) * 0.07, 0.38, hearthZ + Math.sin(ang) * 0.07),
      ],
      () => 0.013,
      8,
      6
    );
    addPart(ctx, {
      name: `camp_hearthCageRib_${rib}`,
      geometry: ribGeom,
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      outlineThickness: 0,
    });
  }

  addPart(ctx, {
    name: 'camp_hearthCapRing',
    geometry: new THREE.ConeGeometry(0.11, 0.07, 8),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [hearthX, 0.4, hearthZ],
    outlineThickness: 0.01,
  });

  const benches: Array<{ pos: [number, number, number]; rotY: number; cup: boolean }> = [
    { pos: [-0.66, 0, 0.34], rotY: 0.55, cup: false },
    { pos: [0.68, 0, 0.28], rotY: -0.58, cup: true },
  ];
  benches.forEach((bench, idx) => {
    const benchGroup = new THREE.Group();
    benchGroup.name = `camp_hewnLogBench_${idx}`;
    benchGroup.position.set(bench.pos[0], bench.pos[1], bench.pos[2]);
    benchGroup.rotation.y = bench.rotY;
    ctx.staticGroup.add(benchGroup);

    [-0.26, 0.26].forEach((fx, fIdx) => {
      addPart(ctx, {
        name: `camp_benchChock_${idx}_${fIdx}`,
        geometry: new THREE.BoxGeometry(0.11, 0.1, 0.26),
        material: ctx.palette.inkDark,
        parent: benchGroup,
        role: 'ink',
        position: [fx, 0.05, 0],
        outlineThickness: 0.011,
      });
    });

    const logBodyGeom = new THREE.CylinderGeometry(0.125, 0.13, 0.82, 12);
    logBodyGeom.scale(0.82, 1, 1.05);
    logBodyGeom.computeVertexNormals();
    addPart(ctx, {
      name: `camp_benchLogBody_${idx}`,
      geometry: logBodyGeom,
      material: ctx.palette.dryBrushWood,
      parent: benchGroup,
      role: 'ink',
      position: [0, 0.16, 0],
      rotation: [0, 0, Math.PI * 0.5],
      outlineThickness: 0.016,
    });

    addPart(ctx, {
      name: `camp_benchHewnTop_${idx}`,
      geometry: new THREE.BoxGeometry(0.8, 0.036, 0.21),
      material: ctx.palette.paperBone,
      parent: benchGroup,
      role: 'paper',
      position: [0, 0.255, 0],
      outlineThickness: 0.012,
    });

    if (bench.cup) {
      addPart(ctx, {
        name: `camp_teaCup_${idx}`,
        geometry: new THREE.CylinderGeometry(0.036, 0.028, 0.058, 10),
        material: ctx.palette.paperFace,
        parent: benchGroup,
        role: 'paper',
        position: [-0.22, 0.3, 0.02],
        outlineThickness: 0.008,
      });
    } else {
      addPart(ctx, {
        name: `camp_bedroll_${idx}`,
        geometry: new THREE.CylinderGeometry(0.068, 0.068, 0.26, 12),
        material: ctx.palette.paperCloth,
        parent: benchGroup,
        role: 'paper',
        position: [-0.24, 0.33, 0],
        rotation: [Math.PI * 0.5, 0.2, 0],
        outlineThickness: 0.011,
      });
    }
  });

  const rackX = -0.22;
  const rackZ = -0.56;
  const rackGroup = new THREE.Group();
  rackGroup.name = 'camp_aFrameRack';
  rackGroup.position.set(rackX, 0, rackZ);
  rackGroup.rotation.y = 0.14;
  ctx.staticGroup.add(rackGroup);

  [-0.38, 0.38].forEach((lx, sideIdx) => {
    [-1, 1].forEach((zSign, legIdx) => {
      addPart(ctx, {
        name: `camp_aFrameLeg_${sideIdx}_${legIdx}`,
        geometry: new THREE.CylinderGeometry(0.026, 0.034, 1.24, 8),
        material: ctx.palette.dryBrushWood,
        parent: rackGroup,
        role: 'ink',
        position: [lx, 0.58, zSign * 0.19],
        rotation: [-zSign * 0.22, 0, 0],
        outlineThickness: 0.013,
      });
    });
  });

  addPart(ctx, {
    name: 'camp_aFrameTopBar',
    geometry: new THREE.CylinderGeometry(0.03, 0.03, 1.02, 10),
    material: ctx.palette.dryBrushWood,
    parent: rackGroup,
    role: 'ink',
    position: [0, 1.12, 0],
    rotation: [0, 0, Math.PI * 0.5],
    outlineThickness: 0.014,
  });

  ctx.cloakPivot.position.set(rackX - 0.06, 1.12, rackZ);
  const cloakHolder = new THREE.Group();
  cloakHolder.rotation.y = 0.14;
  ctx.cloakPivot.add(cloakHolder);

  addPart(ctx, {
    name: 'camp_pilgrimCloakBody',
    geometry: createTatteredCloakGeometry({
      topRadius: 0.13,
      bottomRadius: 0.33,
      height: 0.78,
      tearDepth: 0.085,
      flareBackZ: -0.08,
      seed: ctx.spec.seed + 51,
    }),
    material: ctx.palette.inkCloth,
    parent: cloakHolder,
    role: 'ink',
    position: [0, -0.44, 0],
    outlineThickness: 0.016,
  });

  addPart(ctx, {
    name: 'camp_pilgrimCloakHood',
    geometry: createHoodGeometry({
      radius: 0.17,
      pointBack: -0.18,
      pointUp: 0.08,
      seed: ctx.spec.seed + 63,
    }),
    material: ctx.palette.inkCloth,
    parent: cloakHolder,
    role: 'ink',
    position: [0, -0.02, -0.02],
    outlineThickness: 0.014,
  });

  const patchCount = Math.max(2, Math.min(5, ctx.options?.cloakPatchCount ?? 3));
  const patchSlots: Array<[[number, number, number], [number, number, number]]> = [
    [[0.08, -0.42, 0.22], [-0.22, 0.28, 0.08]],
    [[-0.12, -0.58, 0.24], [-0.24, -0.35, -0.12]],
    [[0.04, -0.52, -0.26], [0.24, Math.PI, 0.1]],
    [[-0.18, -0.36, -0.18], [0.2, Math.PI + 0.5, -0.08]],
    [[0.2, -0.62, 0.12], [-0.18, 0.95, 0.14]],
  ];
  for (let p = 0; p < patchCount; p += 1) {
    const [pPos, pRot] = patchSlots[p];
    addRegisteredStitchedPatch(
      ctx,
      cloakHolder,
      0.115,
      pPos,
      pRot,
      `camp_cloakPatch_${p}`
    );
  }

  const staffPts = [
    new THREE.Vector3(0.28, 0.02, 0.24),
    new THREE.Vector3(0.25, 0.58, 0.12),
    new THREE.Vector3(0.22, 1.14, 0.01),
    new THREE.Vector3(0.27, 1.28, -0.04),
    new THREE.Vector3(0.35, 1.24, -0.06),
  ];
  addPart(ctx, {
    name: 'camp_restingPilgrimStaff',
    geometry: createTaperedTubeGeometry(staffPts, (t) => 0.026 * (1 - t * 0.35), 14, 7),
    material: ctx.palette.dryBrushWood,
    parent: rackGroup,
    role: 'ink',
    outlineThickness: 0.012,
  });
  addPart(ctx, {
    name: 'camp_restingStaffBell',
    geometry: new THREE.ConeGeometry(0.04, 0.065, 10),
    material: ctx.palette.paperBone,
    parent: rackGroup,
    role: 'paper',
    position: [0.35, 1.18, -0.06],
    outlineThickness: 0.008,
  });

  for (let g = 0; g < 4; g += 1) {
    const ang = (g / 4) * Math.PI * 2 + 0.8;
    addDryGrassCluster(
      ctx,
      ctx.staticGroup,
      Math.cos(ang) * 1.0,
      0,
      Math.sin(ang) * 0.88,
      3,
      0.9,
      0.04,
      `camp_grass_${g}`
    );
  }

  ctx.orbitPivot.position.set(hearthX, 0, hearthZ);
  for (let c = 0; c < 5; c += 1) {
    const baseAng = (c / 5) * Math.PI * 2;
    const yStart = 0.44 + c * 0.16;
    const curlPts = [
      new THREE.Vector3(Math.cos(baseAng) * 0.08, yStart, Math.sin(baseAng) * 0.08),
      new THREE.Vector3(Math.cos(baseAng + 0.9) * 0.16, yStart + 0.22, Math.sin(baseAng + 0.9) * 0.16),
      new THREE.Vector3(Math.cos(baseAng + 1.8) * 0.22, yStart + 0.44, Math.sin(baseAng + 1.8) * 0.22),
      new THREE.Vector3(Math.cos(baseAng + 2.6) * 0.15, yStart + 0.66, Math.sin(baseAng + 2.6) * 0.15),
    ];
    const curlGeom = createTaperedTubeGeometry(
      curlPts,
      (t) => 0.026 * Math.sin(t * Math.PI) + 0.003,
      14,
      6
    );
    addPart(ctx, {
      name: `camp_risingInkSmokeCurl_${c}`,
      geometry: curlGeom,
      material: c % 2 === 0 ? ctx.palette.inkDark : ctx.palette.paperCloth,
      parent: ctx.orbitPivot,
      role: c % 2 === 0 ? 'ink' : 'paper',
      outlineThickness: 0.006,
    });
  }
}

function buildWellLandmark(ctx: LandmarkBuildContext): void {
  buildDioramaPlinth(ctx, { radiusX: 1.15, radiusZ: 1.15, arcCount: 5 });

  addPart(ctx, {
    name: 'well_octagonalDaisLower',
    geometry: new THREE.CylinderGeometry(1.02, 1.06, 0.1, 8),
    material: ctx.palette.paperBone,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [0, 0.05, 0],
    rotation: [0, Math.PI / 8, 0],
    outlineThickness: 0.02,
  });

  addPart(ctx, {
    name: 'well_octagonalDaisKerb',
    geometry: new THREE.CylinderGeometry(1.04, 1.04, 0.024, 8),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 0.102, 0],
    rotation: [0, Math.PI / 8, 0],
    outlineThickness: 0.011,
  });

  addPart(ctx, {
    name: 'well_octagonalDaisUpper',
    geometry: new THREE.CylinderGeometry(0.8, 0.84, 0.1, 8),
    material: ctx.palette.paperBone,
    parent: ctx.staticGroup,
    role: 'paper',
    position: [0, 0.155, 0],
    rotation: [0, Math.PI / 8, 0],
    outlineThickness: 0.019,
  });

  for (let d = 0; d < 4; d += 1) {
    const ang = d * Math.PI * 0.5;
    addPart(ctx, {
      name: `well_cardinalStep_${d}`,
      geometry: new THREE.BoxGeometry(0.36, 0.075, 0.16),
      material: ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [Math.sin(ang) * 0.88, 0.12, Math.cos(ang) * 0.88],
      rotation: [0, ang, 0],
      outlineThickness: 0.013,
    });
  }

  addPart(ctx, {
    name: 'well_circularStoneApron',
    geometry: new THREE.CylinderGeometry(0.68, 0.72, 0.07, 24),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 0.235, 0],
    outlineThickness: 0.016,
  });

  const wallBlocks = 14;
  for (let b = 0; b < wallBlocks; b += 1) {
    const ang = (b / wallBlocks) * Math.PI * 2;
    const bx = Math.cos(ang) * 0.47;
    const bz = Math.sin(ang) * 0.47;
    addPart(ctx, {
      name: `well_carvedWallStone_${b}`,
      geometry: new THREE.BoxGeometry(0.11, 0.46, 0.23),
      material: b % 2 === 0 ? ctx.palette.paperBone : ctx.palette.dryBrushWood,
      parent: ctx.staticGroup,
      role: b % 2 === 0 ? 'paper' : 'ink',
      position: [bx, 0.5, bz],
      rotation: [0, -ang, 0],
      outlineThickness: 0.014,
    });
  }

  [0.36, 0.62].forEach((by, idx) => {
    addPart(ctx, {
      name: `well_carvedReliefBand_${idx}`,
      geometry: createUndulatingRingGeometry(0.525, 0.024, 0.003, 8, idx),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [0, by, 0],
      outlineThickness: 0.008,
    });
  });

  const rimStones = 12;
  for (let r = 0; r < rimStones; r += 1) {
    const ang = (r / rimStones) * Math.PI * 2;
    addPart(ctx, {
      name: `well_copingRimStone_${r}`,
      geometry: new THREE.BoxGeometry(0.14, 0.075, 0.27),
      material: ctx.palette.paperBone,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [Math.cos(ang) * 0.48, 0.755, Math.sin(ang) * 0.48],
      rotation: [0, -ang, 0],
      outlineThickness: 0.014,
    });
  }

  addPart(ctx, {
    name: 'well_mirrorInkWaterDisc',
    geometry: new THREE.CylinderGeometry(0.415, 0.415, 0.05, 32),
    material: ctx.sacredGoldMat,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 0.53, 0],
    sacredEvent: 'gold_return',
    outlineThickness: 0,
  });

  [-0.58, 0.58].forEach((px, idx) => {
    addPart(ctx, {
      name: `well_archPostShoe_${idx}`,
      geometry: new THREE.BoxGeometry(0.15, 0.12, 0.15),
      material: ctx.palette.inkDark,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [px, 0.31, 0],
      outlineThickness: 0.012,
    });
    addPart(ctx, {
      name: `well_archTimberPost_${idx}`,
      geometry: new THREE.BoxGeometry(0.095, 1.44, 0.095),
      material: ctx.palette.dryBrushWood,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [px, 1.06, 0],
      outlineThickness: 0.016,
    });
    addPart(ctx, {
      name: `well_archKneeBrace_${idx}`,
      geometry: new THREE.BoxGeometry(0.24, 0.055, 0.055),
      material: ctx.palette.dryBrushWood,
      parent: ctx.staticGroup,
      role: 'ink',
      position: [px - Math.sign(px) * 0.11, 1.56, 0],
      rotation: [0, 0, Math.sign(px) * 0.65],
      outlineThickness: 0.011,
    });
  });

  addPart(ctx, {
    name: 'well_archCrossbeamLower',
    geometry: new THREE.BoxGeometry(1.42, 0.085, 0.11),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 1.66, 0],
    outlineThickness: 0.015,
  });

  addPart(ctx, {
    name: 'well_archCrossbeamUpper',
    geometry: new THREE.BoxGeometry(1.58, 0.075, 0.12),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 1.79, 0],
    outlineThickness: 0.015,
  });

  addPart(ctx, {
    name: 'well_archCanopyRoof',
    geometry: createCurvedGableRoofGeometry(1.68, 0.48, 0.18, 0.08, 0.022, 0.044),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 1.84, 0],
    outlineThickness: 0.018,
  });

  addPart(ctx, {
    name: 'well_windlassRoller',
    geometry: new THREE.CylinderGeometry(0.052, 0.052, 1.1, 12),
    material: ctx.palette.dryBrushWood,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0, 1.42, 0],
    rotation: [0, 0, Math.PI * 0.5],
    outlineThickness: 0.012,
  });

  for (let c = -3; c <= 3; c += 1) {
    const coilGeom = new THREE.TorusGeometry(0.064, 0.015, 6, 16);
    coilGeom.rotateY(Math.PI * 0.5);
    addPart(ctx, {
      name: `well_windlassRopeCoil_${c + 3}`,
      geometry: coilGeom,
      material: ctx.palette.paperCloth,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [c * 0.03, 1.42, 0],
      outlineThickness: 0.006,
    });
  }

  addPart(ctx, {
    name: 'well_windlassCrankArm',
    geometry: new THREE.BoxGeometry(0.032, 0.22, 0.032),
    material: ctx.palette.inkDark,
    parent: ctx.staticGroup,
    role: 'ink',
    position: [0.66, 1.34, 0],
    rotation: [0.4, 0, 0],
    outlineThickness: 0.008,
  });

  for (let rc = 0; rc < 3; rc += 1) {
    addPart(ctx, {
      name: `well_daisSpareRopeCoil_${rc}`,
      geometry: createUndulatingRingGeometry(0.13 - rc * 0.018, 0.018, 0.002, 3, rc),
      material: ctx.palette.paperCloth,
      parent: ctx.staticGroup,
      role: 'paper',
      position: [-0.74, 0.22 + rc * 0.028, 0.34],
      outlineThickness: 0.007,
    });
  }

  ctx.propPivot.position.set(0, 1.42, 0);
  addPart(ctx, {
    name: 'well_hangingRope',
    geometry: new THREE.CylinderGeometry(0.013, 0.013, 0.44, 8),
    material: ctx.palette.paperCloth,
    parent: ctx.propPivot,
    role: 'paper',
    position: [0, -0.22, 0],
    outlineThickness: 0.005,
  });

  addPart(ctx, {
    name: 'well_woodenBucket',
    geometry: new THREE.CylinderGeometry(0.11, 0.088, 0.19, 14),
    material: ctx.palette.dryBrushWood,
    parent: ctx.propPivot,
    role: 'ink',
    position: [0, -0.54, 0],
    outlineThickness: 0.013,
  });

  [-0.48, -0.6].forEach((hy, idx) => {
    addPart(ctx, {
      name: `well_bucketHoop_${idx}`,
      geometry: createUndulatingRingGeometry(idx === 0 ? 0.108 : 0.095, 0.012, 0, 1, 0),
      material: ctx.palette.inkDark,
      parent: ctx.propPivot,
      role: 'ink',
      position: [0, hy, 0],
      outlineThickness: 0,
    });
  });

  addPart(ctx, {
    name: 'well_bucketSacredWater',
    geometry: new THREE.CylinderGeometry(0.096, 0.096, 0.024, 14),
    material: ctx.sacredGoldMat,
    parent: ctx.propPivot,
    role: 'ink',
    position: [0, -0.455, 0],
    sacredEvent: 'gold_return',
    outlineThickness: 0,
  });

  const rippleLevels: Array<{ y: number; r: number }> = [
    { y: 0.58, r: 0.15 },
    { y: 0.78, r: 0.25 },
    { y: 1.0, r: 0.34 },
    { y: 1.24, r: 0.42 },
  ];
  rippleLevels.forEach((rip, idx) => {
    addPart(ctx, {
      name: `well_ascendingRippleRing_${idx}`,
      geometry: createUndulatingRingGeometry(rip.r, 0.013, 0.012, 3 + (idx % 2), idx * 0.9),
      material: ctx.sacredGoldMat,
      parent: ctx.orbitPivot,
      role: 'ink',
      position: [0, rip.y, 0],
      sacredEvent: 'gold_return',
      outlineThickness: 0.006,
    });
  });

  for (let m = 0; m < 12; m += 1) {
    const ang = (m / 12) * Math.PI * 2;
    const rad = 0.18 + (m % 4) * 0.12;
    const my = 0.64 + m * 0.11;
    const isScrollMote = m % 3 === 0;
    const moteGeom = isScrollMote
      ? createCurvedSheetGeometry(0.075, 0.052, 0.012, 0.014, 0.008)
      : (() => {
          const g = new THREE.SphereGeometry(0.025, 10, 8);
          g.scale(0.85, 1.35, 0.85);
          g.computeVertexNormals();
          return g;
        })();
    addPart(ctx, {
      name: `well_sacredMemoryMote_${m}`,
      geometry: moteGeom,
      material: ctx.sacredGoldMat,
      parent: ctx.orbitPivot,
      role: 'ink',
      position: [Math.cos(ang) * rad, my, Math.sin(ang) * rad],
      rotation: isScrollMote ? [0.3 * m, ang, 0.2] : [0, 0, 0],
      sacredEvent: 'gold_return',
      outlineThickness: 0.006,
    });
  }
}

const LANDMARK_BUILDERS: Record<MapNodeType, (ctx: LandmarkBuildContext) => void> = {
  station: buildStationLandmark,
  wasteland: buildWastelandLandmark,
  ruined_village: buildRuinedVillageLandmark,
  market: buildMarketLandmark,
  cult_territory: buildCultTerritoryLandmark,
  unwritten: buildUnwrittenLandmark,
  camp: buildCampLandmark,
  well: buildWellLandmark,
};

export function buildWorldLandmarkModel(
  nodeType: MapNodeType,
  palette: SumiPalette,
  options?: BuildModelOptions
): BuiltInkModel {
  const spec = WORLD_LANDMARK_SPECS[nodeType];
  const root = new THREE.Group();
  root.name = `landmark_${spec.id}`;

  const sockets = createEmptyRigSockets(root);

  const staticGroup = new THREE.Group();
  staticGroup.name = 'landmarkStatic';
  root.add(staticGroup);

  const orbitPivot = new THREE.Group();
  orbitPivot.name = 'orbitPivot';
  root.add(orbitPivot);
  sockets.orbitPivot = orbitPivot;

  const propPivot = new THREE.Group();
  propPivot.name = 'propPivot';
  root.add(propPivot);
  sockets.propPivot = propPivot;

  const cloakPivot = new THREE.Group();
  cloakPivot.name = 'cloakPivot';
  root.add(cloakPivot);
  sockets.cloakPivot = cloakPivot;

  let sacredGoldMat = palette.sacredGold;
  if (options?.colorEvent !== undefined && spec.sacredRole === 'gold_well') {
    sacredGoldMat = palette.sacredGold.clone();
    const isGold = options.colorEvent === 'gold_return';
    sacredGoldMat.color.setHex(isGold ? SUMI_HEX.sacredGold : SUMI_HEX.inkDeep);
    sacredGoldMat.emissive.setHex(isGold ? SUMI_HEX.sacredGoldGlow : 0x000000);
    sacredGoldMat.emissiveIntensity = isGold ? 0.38 : 0;
  }

  let sacredGreenMat = palette.sacredGreen;
  if (options?.colorEvent !== undefined && spec.sacredRole === 'green_sprout') {
    sacredGreenMat = palette.sacredGreen.clone();
    const isGreen = options.colorEvent === 'green_sprout';
    sacredGreenMat.color.setHex(isGreen ? SUMI_HEX.sacredGreen : SUMI_HEX.inkCharcoal);
    sacredGreenMat.emissive.setHex(isGreen ? SUMI_HEX.sacredGreenGlow : 0x000000);
    sacredGreenMat.emissiveIntensity = isGreen ? 0.34 : 0;
  }

  const ctx: LandmarkBuildContext = {
    spec,
    palette,
    sockets,
    staticGroup,
    orbitPivot,
    propPivot,
    cloakPivot,
    rng: createDeterministicRng(spec.seed),
    options,
    sacredGoldMat,
    sacredGreenMat,
  };

  LANDMARK_BUILDERS[nodeType](ctx);

  const stats = computeObjectMeshStats(root);

  return {
    id: spec.id,
    kind: 'landmark',
    name: spec.name,
    subtitle: spec.subtitle,
    root,
    sockets,
    stats,
  };
}
