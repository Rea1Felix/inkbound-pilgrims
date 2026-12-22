import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [react()],
  server: {
    port: 5173,
    host: '0.0.0.0',
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('three/examples/jsm/exporters/') ||
            id.includes('/src/models3d/glbExporter')
          ) {
            return 'glb-exporter';
          }
          if (id.includes('node_modules/three/')) {
            return 'three-vendor';
          }
          if (id.includes('node_modules')) {
            return 'vendor';
          }
          if (id.includes('/src/data/')) {
            return 'narrative-data';
          }
          if (
            id.includes('/src/visuals/InkModelViewer3D') ||
            id.includes('/src/visuals/CombatStage3D')
          ) {
            return undefined;
          }
          if (id.includes('/src/visuals/') || id.includes('/src/audio/')) {
            return 'ink-visuals-audio';
          }
        },
      },
    },
  },
});
