/**
 * Build-time entry: the validated site content rendered with the portfolio config. Loaded by
 * vite.config.mts through tsx, because the content libraries use TypeScript's `.js` import
 * specifiers, which plain Node (where Nx and Vite evaluate the config) cannot resolve.
 */
import { siteContent } from '@qa3elhamor/content-data-access';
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
  return {
    head: renderHead(siteContent, config),
    body: renderBody(siteContent, config),
  };
};
