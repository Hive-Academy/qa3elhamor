/// <reference types='vitest' />
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { tsImport } from 'tsx/esm/api';
// The same build-time Content Security Policy and base-path rule as apps/web
// (tools/deploy/csp.ts, docs/security.md, docs/deploy.md).
import {
  contentSecurityPolicy,
  siteBase,
} from '../../tools/deploy/csp-vite-plugin.mjs';

/**
 * Renders the pages from content/*.json into index.html (English) and ar/index.html (Arabic), so
 * the site is plain static HTML: fast, crawlable, and complete without JavaScript. Also writes
 * robots.txt, sitemap.xml and llms.txt. `SITE_URL` overrides the canonical address.
 */
const renderPortfolio = (): Plugin => {
  // Loaded per render so content edits show up on reload in dev.
  const load = async () =>
    (await tsImport(
      './src/page.ts',
      import.meta.url,
    )) as typeof import('./src/page');
  return {
    name: 'portfolio:render',
    transformIndexHtml: {
      order: 'pre',
      handler: async (html) => {
        const { renderPage } = await load();
        const page = renderPage(
          html.includes('<html lang="ar"') ? 'ar' : 'en',
          process.env['SITE_URL'],
        );
        return html
          .replace('<!-- portfolio:head -->', () => page.head)
          .replace('<!-- portfolio:body -->', () => page.body);
      },
    },
    async generateBundle() {
      const { renderRootFiles } = await load();
      const files = renderRootFiles(
        new Date().toISOString().slice(0, 10),
        process.env['SITE_URL'],
      );
      for (const [fileName, source] of Object.entries(files))
        this.emitFile({ type: 'asset', fileName, source });
    },
  };
};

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
    rolldownOptions: {
      input: ['index.html', 'ar/index.html'].map((page) =>
        resolve(import.meta.dirname, page),
      ),
    },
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
