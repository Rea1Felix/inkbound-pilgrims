import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildModelAnimationClips } from './combatClips';
import type { BuiltInkModel } from './types';

function ensureNodeFileReaderPolyfill(): void {
  const g = globalThis as unknown as {
    FileReader?: unknown;
  };
  if (typeof g.FileReader !== 'undefined') return;

  class MinimalNodeFileReader {
    public result: ArrayBuffer | string | null = null;
    public onloadend: (() => void) | null = null;
    public onload: (() => void) | null = null;
    public onerror: ((err: unknown) => void) | null = null;

    public readAsArrayBuffer(blob: Blob): void {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          if (this.onload) this.onload();
          if (this.onloadend) this.onloadend();
        })
        .catch((err) => {
          if (this.onerror) this.onerror(err);
        });
    }

    public readAsDataURL(blob: Blob): void {
      blob
        .arrayBuffer()
        .then((buf) => {
          const bytes = new Uint8Array(buf);
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i += 1) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${base64}`;
          if (this.onload) this.onload();
          if (this.onloadend) this.onloadend();
        })
        .catch((err) => {
          if (this.onerror) this.onerror(err);
        });
    }
  }

  g.FileReader = MinimalNodeFileReader;
}

function convertMaterialForGltf(mat: THREE.Material): THREE.Material {
  const toon = mat as THREE.MeshToonMaterial;
  if (toon && toon.isMeshToonMaterial) {
    return new THREE.MeshStandardMaterial({
      name: toon.name,
      color: toon.color.clone(),
      emissive: toon.emissive.clone(),
      emissiveIntensity: toon.emissiveIntensity,
      roughness: 0.94,
      metalness: 0.02,
      side: toon.side,
    });
  }
  return mat;
}

export async function exportObjectToGlbBytes(
  root: THREE.Object3D,
  animations: THREE.AnimationClip[] = []
): Promise<Uint8Array> {
  ensureNodeFileReaderPolyfill();
  root.updateMatrixWorld(true);

  const savedMaterials: Array<{ mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }> = [];
  const tempMaterials: THREE.Material[] = [];

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (Array.isArray(mesh.material)) {
      const next = mesh.material.map((m) => {
        const converted = convertMaterialForGltf(m);
        if (converted !== m) tempMaterials.push(converted);
        return converted;
      });
      savedMaterials.push({ mesh, material: mesh.material });
      mesh.material = next;
    } else {
      const converted = convertMaterialForGltf(mesh.material);
      if (converted !== mesh.material) {
        tempMaterials.push(converted);
        savedMaterials.push({ mesh, material: mesh.material });
        mesh.material = converted;
      }
    }
  });

  const exporter = new GLTFExporter();
  try {
    return await new Promise<Uint8Array>((resolve, reject) => {
      exporter.parse(
        root,
        (result) => {
          if (result instanceof ArrayBuffer) {
            resolve(new Uint8Array(result));
          } else {
            const json = JSON.stringify(result);
            resolve(new TextEncoder().encode(json));
          }
        },
        (error) => {
          reject(error);
        },
        { binary: true, onlyVisible: false, animations }
      );
    });
  } finally {
    for (const entry of savedMaterials) {
      entry.mesh.material = entry.material;
    }
    for (const tmp of tempMaterials) {
      tmp.dispose();
    }
  }
}

export async function exportInkModelToGlbBytes(model: BuiltInkModel): Promise<Uint8Array> {
  const animations = buildModelAnimationClips(model);
  return exportObjectToGlbBytes(model.root, animations);
}

export function isValidGlbHeader(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 20) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const totalLength = view.getUint32(8, true);
  return magic === 0x46546c67 && version === 2 && totalLength === bytes.byteLength;
}

export function downloadGlbInBrowser(bytes: Uint8Array, filename: string): void {
  if (typeof document === 'undefined') return;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'model/gltf-binary' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.glb') ? filename : `${filename}.glb`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
