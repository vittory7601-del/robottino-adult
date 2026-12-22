import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json';

export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // Relative base: works on GitHub Pages project sites and local preview alike.
  base: './',
  // Gallery backgrounds live with the app sources and are copied to dist/backgrounds.
  publicDir: 'app/public',
});
