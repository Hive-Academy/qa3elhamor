import { defineConfig } from 'vitest/config';

// Specs for the feed reader. Run with:
//   npx vitest run --config tools/feed/vitest.config.mts
export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'feed-tools',
    watch: false,
    environment: 'node',
    include: ['*.spec.mjs'],
  },
});
