/**
 * The files at the root of the site that crawlers and AI assistants ask for: robots.txt,
 * sitemap.xml and llms.txt (https://llmstxt.org). Written on every build, so the newest videos
 * and projects are in them too.
 */
import { LOCALES, localize, type Content } from '@qa3elhamor/content-domain';
import { videoUrl, type Feed } from './feed.js';
import { pageUrl } from './head.js';
import type { PortfolioConfig } from './portfolio.config.js';
import { esc } from './render.js';

/** Everyone is welcome, AI assistants included. */
export const renderRobots = ({ siteUrl }: PortfolioConfig): string =>
  `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', siteUrl)}\n`;

/** `day` is `2026-12-23`, the day of the build: the site is only rebuilt when something is new. */
export const renderSitemap = (config: PortfolioConfig, day: string): string => {
  const alternates = [
    ...LOCALES.map((locale) => [locale, pageUrl(config, locale)]),
    ['x-default', config.siteUrl],
  ]
    .map(
      ([language, href]) =>
        `    <xhtml:link rel="alternate" hreflang="${language}" href="${esc(href ?? '')}"/>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LOCALES.map(
  (locale) => `  <url>
    <loc>${esc(pageUrl(config, locale))}</loc>
    <lastmod>${day}</lastmod>
${alternates}
  </url>`,
).join('\n')}
</urlset>
`;
};

const oneLine = (value: string): string => value.replace(/\s+/g, ' ').trim();
/** Brackets would end a Markdown link's text early. */
const link = (label: string, href: string, about?: string): string =>
  `- [${oneLine(label).replace(/[[\]]/g, '\\$&')}](${href})${about ? `: ${oneLine(about)}` : ''}`;

/** The site in plain Markdown: English first, then the same questions in Arabic. */
export const renderLlms = (
  content: Content,
  english: PortfolioConfig,
  arabic: PortfolioConfig,
  feed: Feed,
): string => {
  const { profile } = content;
  const answers = ({ questions }: PortfolioConfig): string[] =>
    questions.items.flatMap(({ question, answer }) => [
      `### ${question}`,
      '',
      answer,
      '',
    ]);
  return `${[
    `# ${profile.name.en}${profile.name.ar === undefined ? '' : ` (${profile.name.ar})`}`,
    '',
    `> ${english.meta.jobTitle}, ${localize(profile.location ?? { en: '' }, 'en')}. ${english.meta.description}`,
    '',
    localize(profile.bio[0] ?? { en: '' }, 'en'),
    '',
    '## Pages',
    '',
    link('English', pageUrl(english, 'en')),
    link('العربية', pageUrl(english, 'ar')),
    '',
    '## What I make',
    '',
    ...english.products.map((product) => {
      const { href } = product.actions[0];
      const name = `${product.name}${product.otherName === undefined ? '' : ` (${product.otherName})`}`;
      const about = `${product.badge}. ${product.title} ${product.lead}`;
      // 2hwa and Dar have no address of their own yet; their section here is the place to read.
      return link(
        name,
        product.id === 'ptah' ? href : `${english.siteUrl}#${product.id}`,
        about,
      );
    }),
    '',
    '## Newest videos',
    '',
    ...feed.videos.map((video) =>
      link(video.title, videoUrl(video), video.published),
    ),
    '',
    '## Open source',
    '',
    ...feed.github.repos.map((repo) =>
      link(
        repo.name,
        repo.url,
        repo.description || english.openSource.notes[repo.name],
      ),
    ),
    '',
    '## Accounts',
    '',
    ...english.socials.map((social) =>
      link(social.label, social.href, social.handle),
    ),
    '',
    `## ${english.questions.title}`,
    '',
    ...answers(english),
    `## ${arabic.questions.title}`,
    '',
    ...answers(arabic),
  ]
    .join('\n')
    .trim()}\n`;
};
