/**
 * Build-time entry: the validated site content rendered with the portfolio config. Loaded by
 * vite.config.mts through tsx, because the content libraries use TypeScript's `.js` import
 * specifiers, which plain Node (where Nx and Vite evaluate the config) cannot resolve.
 */
import { siteContent } from '@qa3elhamor/content-data-access';
import { readFileSync } from 'node:fs';
import type { Feed } from './feed.js';
import { PORTFOLIO, type PortfolioConfig } from './portfolio.config.js';
import { renderBody, renderHead } from './render.js';

export const renderPage = (
  siteUrl?: string,
): { readonly head: string; readonly body: string } => {
  const url = siteUrl?.trim();
  const config: PortfolioConfig =
    url === undefined || url === ''
      ? PORTFOLIO
      : { ...PORTFOLIO, siteUrl: url.endsWith('/') ? url : `${url}/` };
  // Read per render: tools/feed/refresh.mjs may have just written it.
  const feed = JSON.parse(
    readFileSync(new URL('../public/feed/feed.json', import.meta.url), 'utf8'),
  ) as Feed;
  return {
    head: renderHead(siteContent, config),
    body: renderBody(siteContent, config, feed),
  };
};
