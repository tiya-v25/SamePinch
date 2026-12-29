import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'client',
  plugins: [react()],
  build: { outDir: '../dist/client', emptyOutDir: true },
  server: {
    host: true, // so phones on the same wifi can open the dev server
    proxy: { '/socket.io': { target: 'http://localhost:3000', ws: true } },
  },
});
