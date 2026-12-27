import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // The Rapier "compat" package inlines its WebAssembly, so one large chunk is expected.
    chunkSizeWarningLimit: 4000,
  },
});
