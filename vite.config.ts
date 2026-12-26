import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// No @types/node in this project; only env access is needed here.
declare const process: { env: Record<string, string | undefined> };

export default defineConfig({
  plugins: [react()],
  // Relative base by default. The dedicated Pages preview build sets
  // ROBOTTINO_BASE=/robottino-adult/gemini-modulare/ so every emitted asset
  // URL is rooted in that subfolder and cannot collide with the root PWA.
  base: process.env.ROBOTTINO_BASE || './',
  // Gallery backgrounds live with the app sources and are copied to dist/backgrounds.
  publicDir: 'app/public',
});
