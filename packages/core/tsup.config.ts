import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  target: 'node20',
  dts: true,
  sourcemap: true,
  clean: true,

  // Bundle JSON assets (schema and code registry) directly into the output. This ensures offline-first validation with no runtime file-system reads.
  loader:      { '.json': 'json' },

  // Do NOT split, single-file output keeps the dist predictable for consumers.
  splitting:   false,

  // Tree-shake unused exports.
  treeshake:   true,

  // Keep the public API surface readable.
  minify:      false,
  
  outExtension({ format }) {
    return { js: format === 'cjs' ? '.cjs' : '.js' };
  },
});