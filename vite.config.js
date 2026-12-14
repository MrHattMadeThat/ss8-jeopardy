import { defineConfig } from 'vite';

// Relative paths so dist/ works on GitHub Pages, a local file server, or a USB stick.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
  },
});
