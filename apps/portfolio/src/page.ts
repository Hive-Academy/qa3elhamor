/**
 * Build-time entry: the validated site content rendered with each language's config. Loaded by
 * vite.config.mts through tsx, because the content libraries use TypeScript's `.js` import
 * specifiers, which plain Node (where Nx and Vite evaluate the config) cannot resolve.
 */
import { siteContent } from '@qa3elhamor/content-data-access';
import type { Locale } from '@qa3elhamor/content-domain';
import { readFileSync } from 'node:fs';
import { renderLlms, renderRobots, renderSitemap } from './discovery.js';
import type { Feed } from './feed.js';
import { renderHead } from './head.js';
import { PORTFOLIO_AR } from './portfolio.ar.js';
import { PORTFOLIO, type PortfolioConfig } from './portfolio.config.js';
import { renderBody } from './render.js';

const configs = (
  siteUrl?: string,
): Readonly<Record<Locale, PortfolioConfig>> => {
  const url = siteUrl?.trim();
  if (url === undefined || url === '')
    return { en: PORTFOLIO, ar: PORTFOLIO_AR };
  const address = { siteUrl: url.endsWith('/') ? url : `${url}/` };
  return {
    en: { ...PORTFOLIO, ...address },
    ar: { ...PORTFOLIO_AR, ...address },
  };
};

// Read per render: tools/feed/refresh.mjs may have just written it.
const readFeed = (): Feed =>
  JSON.parse(
    readFileSync(new URL('../public/feed/feed.json', import.meta.url), 'utf8'),
  ) as Feed;

export const renderPage = (
  locale: Locale,
  siteUrl?: string,
): { readonly head: string; readonly body: string } => {
  const config = configs(siteUrl)[locale];
  const feed = readFeed();
  return {
    head: renderHead(siteContent, config, feed),
    body: renderBody(siteContent, config, feed),
  };
};

/** File name → text, for the root of the site. */
export const renderRootFiles = (
  day: string,
  siteUrl?: string,
): Readonly<Record<string, string>> => {
  const { en, ar } = configs(siteUrl);
  return {
    'robots.txt': renderRobots(en),
    'sitemap.xml': renderSitemap(en, day),
    'llms.txt': renderLlms(siteContent, en, ar, readFeed()),
  };
};
