import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'node20',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  splitting: false,
  noExternal: ['@campus/shared'],
  // Dev-only in-memory fallback; bundling its CJS internals into ESM breaks.
  external: ['mongodb-memory-server'],
});
