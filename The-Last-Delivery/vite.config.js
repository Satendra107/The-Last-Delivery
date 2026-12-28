import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so dist/ works at a domain root or in a subfolder.
  base: './',
  build: {
    // The Rapier "compat" package inlines its WebAssembly, so one large chunk is expected.
    chunkSizeWarningLimit: 4000,
  },
});
