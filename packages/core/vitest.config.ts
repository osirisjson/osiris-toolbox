import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'tests/unit/**/*.test.ts',
      'tests/integration/**/*.test.ts',
    ],

    // Fixture files are not tests. Cloned from OSIRIS JSON repository https://github.com/osirisjson/osiris/tree/main/examples/v1.0
    exclude: ['tests/fixtures/**'],
    coverage: {
      provider: 'v8',
      include:  ['src/**/*.ts'],
      exclude:  ['src/**/*.d.ts'],
    },
  },
  resolve: {
    // Allow TypeScript path resolution in tests without building first
    conditions: ['import', 'node'],
  },
});