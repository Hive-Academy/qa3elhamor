/// <reference types='vitest' />
import { defineConfig, type Plugin } from 'vite';
import { tsImport } from 'tsx/esm/api';
// The same build-time Content Security Policy and base-path rule as apps/web
// (tools/deploy/csp.ts, docs/security.md, docs/deploy.md).
import {
  contentSecurityPolicy,
  siteBase,
} from '../../tools/deploy/csp-vite-plugin.mjs';

/**
 * Renders the page from content/*.json into index.html, so the site is plain static HTML:
 * fast, crawlable, and complete without JavaScript. `SITE_URL` overrides the canonical address.
 */
const renderPortfolio = (): Plugin => ({
  name: 'portfolio:render',
  transformIndexHtml: {
    order: 'pre',
    handler: async (html) => {
      // Loaded per render so content edits show up on reload in dev.
      const { renderPage } = (await tsImport(
        './src/page.ts',
        import.meta.url,
      )) as typeof import('./src/page');
      const page = renderPage(process.env['SITE_URL']);
      return html
        .replace('<!-- portfolio:head -->', () => page.head)
        .replace('<!-- portfolio:body -->', () => page.body);
    },
  },
});

export default defineConfig(() => ({
  root: import.meta.dirname,
  base: siteBase(process.env['SITE_BASE']),
  cacheDir: '../../node_modules/.vite/apps/portfolio',
  server: { port: 4300, host: 'localhost' },
  preview: { port: 4300, host: 'localhost' },
  plugins: [renderPortfolio(), contentSecurityPolicy()],
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    // Fonts stay as files (cacheable, and allowed by the CSP's font-src 'self').
    assetsInlineLimit: 0,
  },
  test: {
    name: '@qa3elhamor/portfolio',
    watch: false,
    globals: true,
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    reporters: ['default'],
  },
}));
