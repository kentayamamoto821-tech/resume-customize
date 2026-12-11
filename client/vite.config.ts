import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Third-party code changes less often than app code; separate chunks keep it cached across deploys.
const vendorChunks: Record<string, string[]> = {
  react: ['react', 'react-dom', 'react-router', 'scheduler'],
  chakra: ['@chakra-ui', '@emotion', '@ark-ui', '@zag-js', '@pandacss'],
  query: ['@tanstack'],
};

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Schemas and types shared with the server (see tsconfig.json "paths").
    alias: { '@shared': fileURLToPath(new URL('../shared/index.ts', import.meta.url)) },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
  build: {
    // The Express server serves this folder in production (see server/app.ts).
    outDir: '../dist/public',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          for (const [chunk, packages] of Object.entries(vendorChunks)) {
            if (packages.some((p) => id.includes(`/node_modules/${p}/`))) return chunk;
          }
        },
      },
    },
  },
});
