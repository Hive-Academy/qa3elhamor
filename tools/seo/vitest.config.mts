import { defineConfig } from 'vitest/config';

// Specs for the IndexNow list. Run with:
//   npx vitest run --config tools/seo/vitest.config.mts
export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'seo-tools',
    watch: false,
    environment: 'node',
    include: ['*.spec.mjs'],
  },
});
