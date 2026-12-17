import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  ALL_INK_MODEL_SPECS,
  buildInkModel,
  createSumiPalette,
  exportObjectToGlbBytes,
  isValidGlbHeader,
  type ModelAssetManifest,
  type ModelManifestItem,
} from '../src/models3d';

const currentDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(currentDir, '..');
const writeGlbFiles = process.argv.includes('--export');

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
    const glbBytes = await exportObjectToGlbBytes(built.root);

    if (!isValidGlbHeader(glbBytes)) {
      throw new Error(`Invalid GLB binary header for ${spec.kind}:${spec.id}`);
    }

    const relativeGlbPath = `/assets/models/${spec.kind}/${spec.id}.glb`;
    if (writeGlbFiles) {
      const diskPath = resolve(projectRoot, 'public', relativeGlbPath.slice(1));
      mkdirSync(dirname(diskPath), { recursive: true });
      writeFileSync(diskPath, glbBytes);
    }

    items.push({
      id: spec.id,
      kind: spec.kind,
      name: spec.name,
      subtitle: spec.subtitle,
      glbPath: relativeGlbPath,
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
      ).padStart(6)} | parts=${String(built.stats.parts).padStart(3)} | size=${dims.x.toFixed(
        2
      )}x${dims.y.toFixed(2)}x${dims.z.toFixed(2)} | glb=${(glbBytes.byteLength / 1024).toFixed(
        1
      )} KB`
    );
  }

  const manifest: ModelAssetManifest = {
    version: '1.1.0',
    totalModels: items.length,
    items,
  };

  if (writeGlbFiles) {
    const manifestPath = resolve(projectRoot, 'src/models3d/manifest.json');
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    const publicManifestPath = resolve(projectRoot, 'public/assets/models/manifest.json');
    mkdirSync(dirname(publicManifestPath), { recursive: true });
    writeFileSync(publicManifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  console.log(
    `Verified ${items.length} 3D models (${totalVertices.toLocaleString()} vertices, ${totalTriangles.toLocaleString()} triangles, ${(
      totalBytes /
      (1024 * 1024)
    ).toFixed(2)} MB GLB total).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
