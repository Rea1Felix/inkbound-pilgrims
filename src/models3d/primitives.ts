import * as THREE from 'three';
import { buildBrushOutlineMesh, type SumiPalette } from './sumiMaterials';
import type { ModelMeshStats, RigSockets } from './types';

export function createDeterministicRng(seed: number): () => number {
  let state = (seed >>> 0) || 1189221747;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

export function createEmptyRigSockets(root: THREE.Group): RigSockets {
  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'bodyPivot';
  const headPivot = new THREE.Group();
  headPivot.name = 'headPivot';
  root.add(bodyPivot);
  bodyPivot.add(headPivot);

  return {
    root,
    bodyPivot,
    headPivot,
    facialFeatures: [],
    inkMassMeshes: [],
    paperFillMeshes: [],
    outlineMeshes: [],
    eyeMeshes: [],
    patchMeshes: [],
    sacredMeshes: [],
  };
}

export function registerInkMesh(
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
  mesh.userData.baseMaterial = mesh.material;
  mesh.userData.role = options.role;

  if (options.role === 'ink') {
    sockets.inkMassMeshes.push(mesh);
  } else if (options.role === 'paper') {
    sockets.paperFillMeshes.push(mesh);
  } else if (options.role === 'eye') {
    sockets.eyeMeshes.push(mesh);
  } else if (options.role === 'facial') {
    sockets.facialFeatures.push(mesh);
  }

  if (options.sacredEvent) {
    sockets.sacredMeshes.push({ mesh, event: options.sacredEvent });
  }

  const thickness = options.outlineThickness ?? 0.024;
  if (thickness > 0) {
    const outline = buildBrushOutlineMesh(
      mesh,
      palette.outline,
      thickness,
      options.outlineJitter ?? 0.004,
      options.seed ?? 37
    );
    sockets.outlineMeshes.push(outline);
  }

  return mesh;
}

export function createTaperedTubeGeometry(
  points: THREE.Vector3[],
  radiusAt: (t: number) => number,
  tubularSegments = 24,
  radialSegments = 10
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const r = Math.max(0.002, radiusAt(t));
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j += 1) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;
      positions.push(center.x + r * nx, center.y + r * ny, center.z + r * nz);
      uvs.push(t, j / radialSegments);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const startTipIndex = positions.length / 3;
  const startPt = curve.getPointAt(0);
  positions.push(startPt.x, startPt.y, startPt.z);
  uvs.push(0, 0.5);
  for (let j = 0; j < radialSegments; j += 1) {
    indices.push(startTipIndex, j + 1, j);
  }

  const endTipIndex = positions.length / 3;
  const endPt = curve.getPointAt(1);
  positions.push(endPt.x, endPt.y, endPt.z);
  uvs.push(1, 0.5);
  const lastRing = tubularSegments * stride;
  for (let j = 0; j < radialSegments; j += 1) {
    indices.push(endTipIndex, lastRing + j, lastRing + j + 1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export function createSculptedHeadGeometry(options: {
  rx: number;
  ry: number;
  rz: number;
  snoutLength?: number;
  snoutRadius?: number;
  snoutDrop?: number;
  cheekPuff?: number;
}): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 24, 18);
  const pos = geom.attributes.position;
  const snoutLen = options.snoutLength ?? 0;
  const snoutRad = options.snoutRadius ?? 0.42;
  const snoutDrop = options.snoutDrop ?? -0.14;
  const cheek = options.cheekPuff ?? 0.08;

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const lowerFace = Math.max(0, -y + 0.15);
    const cheekFactor = 1 + cheek * Math.exp(-((y + 0.18) * (y + 0.18)) * 5) * (1 - Math.abs(z) * 0.4);
    x *= options.rx * cheekFactor;
    y *= options.ry * (1 - lowerFace * 0.05);
    z *= options.rz;

    if (snoutLen > 0 && z > 0) {
      const distFromSnoutAxis = Math.hypot(x / options.rx, (y / options.ry) - snoutDrop);
      const coneWeight = Math.max(0, 1 - distFromSnoutAxis / Math.max(0.15, snoutRad * 1.55));
      const smooth = coneWeight * coneWeight * (3 - 2 * coneWeight);
      const forward = Math.pow(z / options.rz, 1.15);
      z += snoutLen * smooth * forward;
      y += snoutDrop * 0.18 * smooth * forward;
      x *= 1 - 0.22 * smooth * forward;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

export function createEarGeometry(options: {
  length: number;
  width: number;
  thickness: number;
  curve?: number;
  roundTip?: boolean;
}): THREE.BufferGeometry {
  if (options.roundTip) {
    const g = new THREE.SphereGeometry(options.width, 14, 12);
    g.scale(1, options.length / Math.max(0.05, options.width), options.thickness / Math.max(0.05, options.width));
    g.translate(0, options.length * 0.45, 0);
    g.computeVertexNormals();
    return g;
  }

  const curve = options.curve ?? 0.05;
  const pts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, options.length * 0.38, curve * 0.35),
    new THREE.Vector3(0, options.length * 0.75, curve * 0.8),
    new THREE.Vector3(0, options.length, curve),
  ];
  const g = createTaperedTubeGeometry(
    pts,
    (t) => options.width * (1 - Math.pow(t, 1.35) * 0.88) * (0.85 + 0.25 * Math.sin(t * Math.PI)),
    12,
    8
  );
  g.scale(1, 1, options.thickness / Math.max(0.03, options.width));
  g.computeVertexNormals();
  return g;
}

export function createTatteredCloakGeometry(options: {
  topRadius: number;
  bottomRadius: number;
  height: number;
  radialSegments?: number;
  heightSegments?: number;
  tearDepth?: number;
  flareBackZ?: number;
  seed?: number;
}): THREE.BufferGeometry {
  const radial = options.radialSegments ?? 28;
  const vertical = options.heightSegments ?? 10;
  const tearDepth = options.tearDepth ?? 0.12;
  const flareBackZ = options.flareBackZ ?? -0.14;
  const rng = createDeterministicRng(options.seed ?? 101);

  const geom = new THREE.CylinderGeometry(
    options.topRadius,
    options.bottomRadius,
    options.height,
    radial,
    vertical,
    true
  );

  const ringTeeth: number[] = [];
  for (let r = 0; r <= radial; r += 1) {
    const spike = (r % 2 === 0 ? 1 : -0.6) * (0.45 + rng() * 0.55);
    ringTeeth.push(spike);
  }
  ringTeeth[radial] = ringTeeth[0];

  const pos = geom.attributes.position;
  const halfH = options.height * 0.5;

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const tDown = Math.min(1, Math.max(0, (halfH - y) / Math.max(0.01, options.height)));
    const angle = Math.atan2(z, x);
    const normIdx = Math.min(
      radial,
      Math.max(0, Math.round(((angle + Math.PI) / (Math.PI * 2)) * radial))
    );
    const fold = Math.sin(angle * 7 + (options.seed ?? 1)) * 0.035 * Math.pow(tDown, 1.2);
    const radiusScale = 1 + fold;
    x *= radiusScale;
    z *= radiusScale;

    if (z < 0) {
      z += flareBackZ * Math.pow(tDown, 1.5) * (-z / Math.max(0.05, options.bottomRadius));
    }

    if (tDown > 0.72) {
      const hemWeight = (tDown - 0.72) / 0.28;
      y += ringTeeth[normIdx] * tearDepth * hemWeight;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

export function createHoodGeometry(options: {
  radius: number;
  pointBack?: number;
  pointUp?: number;
  seed?: number;
}): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(
    options.radius,
    20,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.78
  );
  const pos = geom.attributes.position;
  const backPull = options.pointBack ?? -0.26;
  const upPull = options.pointUp ?? 0.1;

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    if (z > options.radius * 0.22 && y < options.radius * 0.38) {
      z = options.radius * 0.22 + (z - options.radius * 0.22) * 0.35;
      y += 0.05;
    }

    if (z < -options.radius * 0.15) {
      const backFactor = Math.min(1, (-z - options.radius * 0.15) / (options.radius * 0.85));
      const peakWeight = Math.pow(backFactor, 1.6) * Math.max(0, 1 - Math.abs(x) / options.radius);
      z += backPull * peakWeight;
      y += upPull * peakWeight;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geom.rotateX(-0.18);
  geom.computeVertexNormals();
  return geom;
}

export function createStitchedPatchNode(
  palette: SumiPalette,
  size = 0.13,
  seed = 7
): { group: THREE.Group; fillMesh: THREE.Mesh } {
  const rng = createDeterministicRng(seed);
  const group = new THREE.Group();
  group.name = 'cloakPatch';

  const patchGeom = new THREE.PlaneGeometry(size, size * (0.88 + rng() * 0.24), 2, 2);
  const pPos = patchGeom.attributes.position;
  for (let i = 0; i < pPos.count; i += 1) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    pPos.setZ(i, 0.008 - (px * px + py * py) * 0.35);
  }
  pPos.needsUpdate = true;
  patchGeom.computeVertexNormals();

  const fillMesh = new THREE.Mesh(patchGeom, palette.paperCloth);
  fillMesh.name = 'patchCloth';
  group.add(fillMesh);

  const borderGeom = new THREE.PlaneGeometry(size * 1.12, size * 1.12);
  borderGeom.translate(0, 0, -0.003);
  const borderMesh = new THREE.Mesh(borderGeom, palette.inkDark);
  group.add(borderMesh);

  const stitchGeom = new THREE.BoxGeometry(0.012, 0.032, 0.012);
  const half = size * 0.52;
  for (let s = -1; s <= 1; s += 1) {
    const offset = s * size * 0.3;
    const topTick = new THREE.Mesh(stitchGeom, palette.inkDark);
    topTick.position.set(offset, half, 0.008);
    group.add(topTick);

    const botTick = new THREE.Mesh(stitchGeom, palette.inkDark);
    botTick.position.set(offset, -half, 0.008);
    group.add(botTick);

    const leftTick = new THREE.Mesh(stitchGeom, palette.inkDark);
    leftTick.rotation.z = Math.PI * 0.5;
    leftTick.position.set(-half, offset, 0.008);
    group.add(leftTick);

    const rightTick = new THREE.Mesh(stitchGeom, palette.inkDark);
    rightTick.rotation.z = Math.PI * 0.5;
    rightTick.position.set(half, offset, 0.008);
    group.add(rightTick);
  }

  return { group, fillMesh };
}

export function createDryBrushGroundNode(
  palette: SumiPalette,
  sockets: RigSockets,
  radius = 0.72,
  tuftClusters = 3,
  seed = 53
): THREE.Group {
  const rng = createDeterministicRng(seed);
  const ground = new THREE.Group();
  ground.name = 'dryBrushGround';

  for (let i = 0; i < 4; i += 1) {
    const len = radius * (1.25 - i * 0.18);
    const strokeGeom = new THREE.BoxGeometry(len, 0.012, 0.028 + rng() * 0.02);
    const stroke = new THREE.Mesh(strokeGeom, palette.inkDark);
    stroke.position.set(
      (rng() - 0.5) * radius * 0.35,
      0.006,
      (i - 1.5) * radius * 0.28
    );
    stroke.rotation.y = (rng() - 0.5) * 0.18;
    sockets.inkMassMeshes.push(stroke);
    stroke.userData.baseMaterial = stroke.material;
    ground.add(stroke);
  }

  for (let c = 0; c < tuftClusters; c += 1) {
    const angle = (c / Math.max(1, tuftClusters)) * Math.PI * 2 + 0.55 + rng() * 0.4;
    const dist = radius * (0.62 + rng() * 0.25);
    const cx = Math.cos(angle) * dist;
    const cz = Math.sin(angle) * dist;

    for (let b = 0; b < 3; b += 1) {
      const h = 0.11 + rng() * 0.1;
      const tiltX = (b - 1) * 0.11 + (rng() - 0.5) * 0.05;
      const bladeGeom = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(tiltX * 0.45, h * 0.55, 0),
          new THREE.Vector3(tiltX, h, (rng() - 0.5) * 0.06),
        ],
        (t) => 0.016 * (1 - t * 0.85),
        6,
        5
      );
      const blade = new THREE.Mesh(bladeGeom, palette.inkDark);
      blade.position.set(cx + (b - 1) * 0.02, 0, cz);
      blade.userData.baseMaterial = blade.material;
      sockets.inkMassMeshes.push(blade);
      ground.add(blade);
    }
  }

  return ground;
}

export function computeObjectMeshStats(root: THREE.Object3D): ModelMeshStats {
  let vertices = 0;
  let triangles = 0;
  let parts = 0;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    parts += 1;
    const pos = mesh.geometry.attributes.position;
    if (pos) {
      vertices += pos.count;
    }
    if (mesh.geometry.index) {
      triangles += Math.floor(mesh.geometry.index.count / 3);
    } else if (pos) {
      triangles += Math.floor(pos.count / 3);
    }
  });

  return { vertices, triangles, parts };
}
