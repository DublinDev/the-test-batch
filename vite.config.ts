import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In development the front end runs on 5173 and passes API calls to the Node server on 8787.
// The payment service is on 8788.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:8787', ws: true } },
  },
  build: { outDir: 'dist', emptyOutDir: true },
});
