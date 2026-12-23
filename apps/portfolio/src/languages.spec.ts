import { siteContent } from '@qa3elhamor/content-data-access';
import { existsSync, readFileSync } from 'node:fs';
import { renderLlms, renderRobots, renderSitemap } from './discovery.js';
import type { Feed } from './feed.js';
import { renderHead } from './head.js';
import { PORTFOLIO_AR } from './portfolio.ar.js';
import { PORTFOLIO } from './portfolio.config.js';
import { esc, renderBody } from './render.js';

const read = (path: string): string =>
  readFileSync(new URL(path, import.meta.url), 'utf8');
const FEED = JSON.parse(read('../public/feed/feed.json')) as Feed;

const EN = 'https://abdallah-khalil.github.io/';
const AR = `${EN}ar/`;

const pages = [
  { config: PORTFOLIO, url: EN, file: '../index.html' },
  { config: PORTFOLIO_AR, url: AR, file: '../ar/index.html' },
].map((page) => ({
  ...page,
  locale: page.config.locale,
  head: renderHead(siteContent, page.config, FEED),
  body: renderBody(siteContent, page.config, FEED),
}));
const [english, arabic] = pages;

const hrefs = (html: string): string[] =>
  [...html.matchAll(/ href="([^"]+)"/g)].map((match) => match[1] ?? '');

interface Node {
  readonly '@type': string;
  readonly '@id'?: string;
  readonly [key: string]: unknown;
}
const graphOf = (head: string): readonly Node[] =>
  JSON.parse(
    /<script type="application\/ld\+json">(.*?)<\/script>/.exec(head)?.[1] ??
      '{}',
  )['@graph'];
const nodeOf = (head: string, type: string): Node | undefined =>
  graphOf(head).find((node) => node['@type'] === type);

describe('the two languages', () => {
  it('have the same sections and lead to the same places', () => {
    const ids = (html: string): string[] =>
      [...html.matchAll(/<section[^>]* id="([^"]+)"/g)].map(
        (match) => match[1] ?? '',
      );
    expect(ids(arabic.body)).toEqual(ids(english.body));
    const others = (html: string): string[] =>
      hrefs(html).filter((href) => href !== '/' && href !== '/ar/');
    expect(others(arabic.body)).toEqual(others(english.body));
  });

  it('link to each other', () => {
    expect(english.body).toMatch(/href="\/ar\/" hreflang="ar" lang="ar"/);
    expect(arabic.body).toMatch(/href="\/" hreflang="en" lang="en"/);
  });

  it('keep each other’s address under another base path', () => {
    const siteUrl = 'https://someone.github.io/site/';
    expect(
      renderBody(siteContent, { ...PORTFOLIO_AR, siteUrl }, FEED),
    ).toContain('href="/site/" hreflang="en"');
  });

  it('declare the right language and direction', () => {
    expect(read(english.file)).toContain('<html lang="en">');
    expect(read(arabic.file)).toContain('<html lang="ar" dir="rtl">');
  });

  it('leave no English sentence on the Arabic page', () => {
    const text = arabic.body
      .replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '')
      .replace(/<div class="marquee"[\s\S]*?<\/section>/, '')
      .split(/<[^>]+>/)
      .map((part) => part.trim())
      .filter((part) => /[A-Za-z]/.test(part) && !/[\u0600-\u06ff]/.test(part));
    // Names of tools, projects and accounts stay as they are; prose would run longer.
    const prose = text.filter(
      (part) =>
        part.split(/\s+/).length > 3 &&
        !FEED.videos.some((v) => v.title === part),
    );
    expect(prose).toEqual(
      ['Model Context Protocol (MCP)'].filter((p) => prose.includes(p)),
    );
  });

  it('answer the same number of questions, each on the page', () => {
    expect(PORTFOLIO_AR.questions.items).toHaveLength(
      PORTFOLIO.questions.items.length,
    );
    for (const { config, body } of pages)
      for (const { question, answer } of config.questions.items) {
        expect(body).toContain(esc(question));
        expect(body).toContain(esc(answer));
      }
  });

  it('say nothing of Pro-Estate, which became Dar', () => {
    for (const { head, body } of pages)
      expect(head + body).not.toMatch(/pro.?estate|برو ?إستيت/i);
  });
});

describe.each(pages)(
  'what search engines read ($locale)',
  ({ config, url, head }) => {
    it('names itself and the other language', () => {
      expect(head).toContain(`<link rel="canonical" href="${url}" />`);
      for (const [language, href] of [
        ['en', EN],
        ['ar', AR],
        ['x-default', EN],
      ])
        expect(head).toContain(
          `<link rel="alternate" hreflang="${language}" href="${href}" />`,
        );
    });

    it('has a title and description that fit in a result', () => {
      expect(config.meta.title.length).toBeLessThanOrEqual(60);
      expect(config.meta.description.length).toBeGreaterThanOrEqual(110);
      expect(config.meta.description.length).toBeLessThanOrEqual(160);
      const name =
        config.locale === 'ar'
          ? (siteContent.profile.name.ar ?? '')
          : siteContent.profile.name.en;
      expect(config.meta.title.startsWith(name)).toBe(true);
    });

    it('has a sharing card of its own that exists', () => {
      expect(head).toContain(
        `property="og:image" content="${EN}${config.meta.image}"`,
      );
      const file = new URL(`../public/${config.meta.image}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      // Chat apps skip heavy previews.
      expect(readFileSync(file).byteLength).toBeLessThan(300_000);
    });

    it('describes one person, one site, Ptah and the questions', () => {
      const person = nodeOf(head, 'Person');
      expect(person?.['@id']).toBe(`${EN}#person`);
      expect([
        person?.['name'],
        ...(person?.['alternateName'] as string[]),
      ]).toEqual(
        expect.arrayContaining([
          'Abdallah Khalil',
          'عبدالله خليل',
          'عبد الله خليل',
        ]),
      );
      expect(person?.['sameAs']).toEqual(config.socials.map((s) => s.href));
      expect(nodeOf(head, 'WebSite')?.['url']).toBe(EN);
      expect(nodeOf(head, 'ProfilePage')).toMatchObject({
        url,
        inLanguage: config.locale,
        mainEntity: { '@id': `${EN}#person` },
      });
      expect(nodeOf(head, 'SoftwareApplication')).toMatchObject({
        name: 'Ptah',
        author: { '@id': `${EN}#person` },
        offers: { price: '0' },
      });
      expect(nodeOf(head, 'FAQPage')?.['mainEntity']).toHaveLength(
        config.questions.items.length,
      );
    });

    it('carries the verification codes only once there are any', () => {
      const without = renderHead(
        siteContent,
        { ...config, verification: {} },
        FEED,
      );
      expect(without).not.toContain('google-site-verification');
      expect(without).not.toContain('msvalidate.01');
      const verified = renderHead(
        siteContent,
        { ...config, verification: { google: 'abc', bing: 'def' } },
        FEED,
      );
      expect(verified).toContain(
        'name="google-site-verification" content="abc"',
      );
      expect(verified).toContain('name="msvalidate.01" content="def"');
    });
  },
);

describe('the files at the root', () => {
  it('sitemap.xml lists both pages, each with both languages', () => {
    const sitemap = renderSitemap(PORTFOLIO, '2026-12-23');
    expect(
      [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]),
    ).toEqual([EN, AR]);
    expect(sitemap.match(/hreflang="ar" href="[^"]+\/ar\/"/g)).toHaveLength(2);
    expect(sitemap).toContain('<lastmod>2026-12-23</lastmod>');
  });

  it('robots.txt lets everyone in and points at the sitemap', () => {
    const robots = renderRobots(PORTFOLIO);
    expect(robots).not.toContain('Disallow');
    expect(robots).toContain(`Sitemap: ${EN}sitemap.xml`);
  });

  it('llms.txt has him, his work, the newest videos and both sets of answers', () => {
    const llms = renderLlms(siteContent, PORTFOLIO, PORTFOLIO_AR, FEED);
    expect(llms).toMatch(/^# Abdallah Khalil \(عبدالله خليل\)\n\n> /);
    expect(llms).toContain('(https://ptah.live/download)');
    for (const video of FEED.videos) expect(llms).toContain(video.id);
    for (const { config } of pages)
      for (const { answer } of config.questions.items)
        expect(llms).toContain(answer);
    expect(llms).not.toContain('undefined');
  });
});
