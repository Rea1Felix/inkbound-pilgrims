import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  ALL_INK_MODEL_SPECS,
  ALL_MODEL_ANIM_STATES,
  buildInkModel,
  createSumiPalette,
  exportInkModelToGlbBytes,
  isValidGlbHeader,
  type ModelAssetManifest,
  type ModelManifestItem,
} from '../src/models3d';

const currentDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(currentDir, '..');
const writeGlbFiles = process.argv.includes('--export');
const rawBasePath = process.env.VITE_BASE_PATH ?? '/';
const normalizedBasePath = rawBasePath.endsWith('/') ? rawBasePath : `${rawBasePath}/`;

function assertCleanGeometry(root: THREE.Object3D, modelId: string): THREE.Box3 {
  root.updateMatrixWorld(true);
  let meshCount = 0;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    meshCount += 1;
    const pos = mesh.geometry.attributes.position;
    if (!pos || pos.count === 0) {
      throw new Error(`Empty position attribute in ${modelId}/${mesh.name}`);
    }
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        throw new Error(`Non-finite vertex in ${modelId}/${mesh.name} at index ${i}`);
      }
    }
  });

  if (meshCount === 0) {
    throw new Error(`Model ${modelId} contains zero meshes`);
  }

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (!Number.isFinite(size.x) || size.x < 0.2 || size.y < 0.15 || size.z < 0.2) {
    throw new Error(
      `Degenerate bounding box for ${modelId}: ${size.x.toFixed(3)}x${size.y.toFixed(3)}x${size.z.toFixed(3)}`
    );
  }
  return box;
}

function parseEmbeddedGlbAnimationCount(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const jsonChunkLength = view.getUint32(12, true);
  const jsonText = new TextDecoder().decode(bytes.subarray(20, 20 + jsonChunkLength));
  const parsed = JSON.parse(jsonText) as { animations?: unknown[] };
  return Array.isArray(parsed.animations) ? parsed.animations.length : 0;
}

async function main(): Promise<void> {
  const palette = createSumiPalette('none');
  const items: ModelManifestItem[] = [];
  let totalVertices = 0;
  let totalTriangles = 0;
  let totalBytes = 0;

  for (const spec of ALL_INK_MODEL_SPECS) {
    const built = buildInkModel(spec.kind, spec.id, palette, {
      sourceTravelerId: 'ling',
    });
    const box = assertCleanGeometry(built.root, `${spec.kind}:${spec.id}`);
    const glbBytes = await exportInkModelToGlbBytes(built);

    if (!isValidGlbHeader(glbBytes)) {
      throw new Error(`Invalid GLB binary header for ${spec.kind}:${spec.id}`);
    }

    const animCount = parseEmbeddedGlbAnimationCount(glbBytes);
    if (animCount !== ALL_MODEL_ANIM_STATES.length) {
      throw new Error(
        `Expected ${ALL_MODEL_ANIM_STATES.length} embedded animations in ${spec.kind}:${spec.id}, got ${animCount}`
      );
    }

    const diskRelativePath = `assets/models/${spec.kind}/${spec.id}.glb`;
    const publicGlbPath = `${normalizedBasePath}${diskRelativePath}`;
    if (writeGlbFiles) {
      const diskPath = resolve(projectRoot, 'public', diskRelativePath);
      mkdirSync(dirname(diskPath), { recursive: true });
      writeFileSync(diskPath, glbBytes);
    }

    items.push({
      id: spec.id,
      kind: spec.kind,
      name: spec.name,
      subtitle: spec.subtitle,
      glbPath: publicGlbPath,
      byteLength: glbBytes.byteLength,
      vertices: built.stats.vertices,
      triangles: built.stats.triangles,
      parts: built.stats.parts,
    });

    totalVertices += built.stats.vertices;
    totalTriangles += built.stats.triangles;
    totalBytes += glbBytes.byteLength;

    const dims = new THREE.Vector3();
    box.getSize(dims);
    console.log(
      `[${spec.kind.padEnd(8)}] ${spec.id.padEnd(20)} ${spec.name.padEnd(10)} | tris=${String(
        built.stats.triangles
      ).padStart(6)} | anims=${animCount} | size=${dims.x.toFixed(2)}x${dims.y.toFixed(
        2
      )}x${dims.z.toFixed(2)} | glb=${(glbBytes.byteLength / 1024).toFixed(1)} KB`
    );
  }

  const manifest: ModelAssetManifest = {
    version: '1.2.0',
    totalModels: items.length,
    items,
  };

  if (writeGlbFiles) {
    const publicManifestPath = resolve(projectRoot, 'public/assets/models/manifest.json');
    mkdirSync(dirname(publicManifestPath), { recursive: true });
    writeFileSync(publicManifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  console.log(
    `Verified ${items.length} 3D models with ${ALL_MODEL_ANIM_STATES.length} embedded fighting/movement clips each (${totalVertices.toLocaleString()} vertices, ${totalTriangles.toLocaleString()} triangles, ${(
      totalBytes /
      (1024 * 1024)
    ).toFixed(2)} MB GLB total).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
