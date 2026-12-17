import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base: works on GitHub Pages project sites and local preview alike.
  base: './',
});
