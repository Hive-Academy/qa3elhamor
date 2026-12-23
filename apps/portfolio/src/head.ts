/**
 * What search engines, AI assistants and link previews read: titles, the two languages' addresses,
 * the sharing card, and one connected JSON-LD graph (the site, this page, him, Ptah, and the
 * questions the page answers). Pure, like render.ts. Nothing here says what the page doesn't show.
 */
import { LOCALES, localize, type Content } from '@qa3elhamor/content-domain';
import type { Feed } from './feed.js';
import { LOCALE_PATHS, type PortfolioConfig } from './portfolio.config.js';
import { esc } from './render.js';

const OG_LOCALES = { en: 'en_US', ar: 'ar_EG' } as const;

/** The full address of the page in one language. */
export const pageUrl = (
  { siteUrl }: PortfolioConfig,
  locale: PortfolioConfig['locale'],
): string => new URL(LOCALE_PATHS[locale], siteUrl).toString();

/** عبدالله is written with and without the space; people search for both. */
const nameSpellings = (names: Content['profile']['name']): readonly string[] =>
  names.ar === undefined
    ? []
    : [...new Set([names.ar, names.ar.replace(/^عبدالله/, 'عبد الله')])];

const structuredData = (
  content: Content,
  config: PortfolioConfig,
  feed: Feed,
): unknown => {
  const { locale, siteUrl, meta } = config;
  const { profile } = content;
  const url = pageUrl(config, locale);
  // Shared by both pages, so the two languages describe one person and one site.
  const site = `${siteUrl}#website`;
  const person = `${siteUrl}#person`;
  const spellings = nameSpellings(profile.name);
  const email = profile.links.find((link) => link.kind === 'email')?.url;
  const current = content.resume.find(
    (entry) => entry.period.end === undefined,
  );
  const ptah = config.products.find((product) => product.id === 'ptah');
  const repo = feed.github.repos.find((item) => item.name === ptah?.repo);
  const newest = feed.videos[0]?.published;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': site,
        url: siteUrl,
        name: profile.name.en,
        alternateName: spellings,
        inLanguage: LOCALES,
        publisher: { '@id': person },
      },
      {
        '@type': 'ProfilePage',
        '@id': `${url}#page`,
        url,
        name: meta.title,
        description: meta.description,
        inLanguage: locale,
        isPartOf: { '@id': site },
        mainEntity: { '@id': person },
        ...(newest === undefined ? {} : { dateModified: newest }),
      },
      {
        '@type': 'Person',
        '@id': person,
        name: localize(profile.name, locale),
        alternateName: [profile.name.en, ...spellings].filter(
          (name) => name !== localize(profile.name, locale),
        ),
        url: siteUrl,
        image: new URL(meta.image, siteUrl).toString(),
        jobTitle: meta.jobTitle,
        description: config.questions.items[0]?.answer ?? meta.description,
        ...(email === undefined ? {} : { email }),
        ...(profile.location === undefined
          ? {}
          : {
              address: {
                '@type': 'PostalAddress',
                addressLocality: localize(profile.location, locale)
                  .split(/[,،]/)[0]
                  ?.trim(),
                addressCountry: 'EG',
              },
            }),
        ...(current === undefined
          ? {}
          : {
              worksFor: {
                '@type': 'Organization',
                name: localize(current.company, locale),
              },
            }),
        knowsLanguage: ['ar', 'en'],
        knowsAbout: profile.skills
          .flatMap((group) => group.skills)
          .slice(0, 24),
        sameAs: config.socials.map((social) => social.href),
      },
      ...(ptah === undefined
        ? []
        : [
            {
              '@type': 'SoftwareApplication',
              '@id': 'https://ptah.live/#software',
              name: 'Ptah',
              alternateName: ['بتاح', 'PtahCode'],
              url: 'https://ptah.live/',
              downloadUrl: ptah.actions[0].href,
              description: ptah.lead,
              applicationCategory: 'DeveloperApplication',
              operatingSystem: 'Windows, macOS, Linux',
              isAccessibleForFree: true,
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
              license: 'https://opensource.org/license/mit',
              author: { '@id': person },
              ...(repo === undefined ? {} : { sameAs: repo.url }),
            },
          ]),
      {
        '@type': 'FAQPage',
        '@id': `${url}#questions`,
        inLanguage: locale,
        isPartOf: { '@id': site },
        mainEntity: config.questions.items.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
    ],
  };
};

/** `<head>`: title, description, languages, sharing card, verification codes and JSON-LD. */
export const renderHead = (
  content: Content,
  config: PortfolioConfig,
  feed: Feed,
): string => {
  const { locale, meta, verification } = config;
  const name = localize(content.profile.name, locale);
  const url = pageUrl(config, locale);
  const image = new URL(meta.image, config.siteUrl).toString();
  const x = config.socials.find((social) => social.kind === 'x')?.handle;
  const others = LOCALES.filter((other) => other !== locale);

  const named = (key: string, value: string): string =>
    `<meta name="${key}" content="${esc(value)}" />`;
  const property = (key: string, value: string): string =>
    `<meta property="${key}" content="${esc(value)}" />`;
  const alternate = (language: string, href: string): string =>
    `<link rel="alternate" hreflang="${language}" href="${esc(href)}" />`;
  // `<` is escaped so content can never close the script element.
  const jsonLd = JSON.stringify(structuredData(content, config, feed)).replace(
    /</g,
    '\\u003c',
  );

  return [
    `<title>${esc(meta.title)}</title>`,
    named('description', meta.description),
    named('author', name),
    named('robots', 'index, follow, max-image-preview:large, max-snippet:-1'),
    named('theme-color', meta.themeColor),
    named('color-scheme', 'light dark'),
    ...(verification.google === undefined
      ? []
      : [named('google-site-verification', verification.google)]),
    ...(verification.bing === undefined
      ? []
      : [named('msvalidate.01', verification.bing)]),
    `<link rel="canonical" href="${esc(url)}" />`,
    ...LOCALES.map((other) => alternate(other, pageUrl(config, other))),
    alternate('x-default', config.siteUrl),
    property('og:type', 'profile'),
    property('og:site_name', name),
    property('og:title', meta.socialTitle),
    property('og:description', meta.description),
    property('og:url', url),
    property('og:image', image),
    property('og:image:type', 'image/jpeg'),
    property('og:image:width', '1200'),
    property('og:image:height', '630'),
    property('og:image:alt', meta.imageAlt),
    property('og:locale', OG_LOCALES[locale]),
    ...others.map((other) =>
      property('og:locale:alternate', OG_LOCALES[other]),
    ),
    named('twitter:card', 'summary_large_image'),
    ...(x === undefined
      ? []
      : [named('twitter:site', x), named('twitter:creator', x)]),
    named('twitter:title', meta.socialTitle),
    named('twitter:description', meta.description),
    named('twitter:image', image),
    named('twitter:image:alt', meta.imageAlt),
    `<script type="application/ld+json">${jsonLd}</script>`,
  ].join('\n    ');
};
