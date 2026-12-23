/**
 * Renders the whole professional site to static HTML at build time. Pure: takes the validated
 * content and the portfolio config, returns strings. Nothing here runs in the browser, so the
 * page is complete (and crawlable) without JavaScript.
 *
 * Every value that comes from content is escaped with `esc`; only markup written in this file
 * is emitted raw.
 */
import {
  LOCALES,
  localize,
  sortProjects,
  type Content,
  type Locale,
  type LocalizedText,
  type ProjectItem,
  type ResumeEntry,
  type SkillGroup,
} from '@qa3elhamor/content-domain';
import type { ShapeName } from './code-shapes.js';
import { videoUrl, type Feed, type Repo, type Video } from './feed.js';
import {
  LOCALE_PATHS,
  type Action,
  type PortfolioConfig,
  type Product,
  type SocialKind,
  type UiText,
} from './portfolio.config.js';

type Translate = (text: LocalizedText) => string;
const translator =
  ({ locale }: PortfolioConfig): Translate =>
  (text) =>
    localize(text, locale);

/** HTML-escapes text for element content and double-quoted attributes. */
export const esc = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

type Dates = Pick<UiText, 'months' | 'present'>;

/** `2019-01` → `Jan 2019`. */
export const formatYearMonth = (value: string, ui: Dates): string => {
  const [year, month] = value.split('-');
  const name = ui.months[Number(month) - 1];
  return name !== undefined ? `${name} ${year}` : value;
};

export const formatPeriod = (
  period: ResumeEntry['period'],
  ui: Dates,
): string =>
  `${formatYearMonth(period.start, ui)} – ${period.end === undefined ? ui.present : formatYearMonth(period.end, ui)}`;

/** `2026-12-22` → `22 Dec 2026`. */
export const formatDay = (value: string, ui: Dates): string => {
  const [year, month, day] = value.split('-');
  return `${Number(day)} ${formatYearMonth(`${year}-${month}`, ui)}`;
};

const isExternal = (href: string): boolean => /^https?:\/\//.test(href);
const linkAttrs = (href: string): string =>
  isExternal(href) ? ' target="_blank" rel="noopener noreferrer"' : '';

/** `I build *great* things` → `I build <em>great</em> things` (text escaped first). */
export const emphasise = (value: string): string =>
  esc(value).replace(/\*([^*]+)\*/g, '<em>$1</em>');

/**
 * Like `emphasise`, but wraps every word in two spans so the hero title can rise in word by
 * word. The text, its order and its emphasis are unchanged; the spans only carry styling.
 */
export const splitWords = (value: string): string =>
  value
    .split(/(\*[^*]+\*)/)
    .flatMap((part) => {
      const emphasised = part.startsWith('*') && part.endsWith('*');
      return (
        (emphasised ? part.slice(1, -1) : part)
          // A no-break space keeps two words in one box, so they stay on one line.
          .split(/[ \t\n]+/)
          .filter(Boolean)
          .map((word) => (emphasised ? `<em>${esc(word)}</em>` : esc(word)))
      );
    })
    .map((word) => `<span class="word"><span>${word}</span></span>`)
    .join(' ');

export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

const ARROW =
  '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 11.5l7-7M6 4.5h5.5V10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const ICONS: Record<SocialKind | 'email', string> = {
  youtube:
    '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M15.7 4.7a2 2 0 0 0-1.4-1.4C13 3 8 3 8 3s-5 0-6.3.3A2 2 0 0 0 .3 4.7 21 21 0 0 0 0 8.5c0 1.3.1 2.6.3 3.8a2 2 0 0 0 1.4 1.4C3 14 8 14 8 14s5 0 6.3-.3a2 2 0 0 0 1.4-1.4c.2-1.2.3-2.5.3-3.8s-.1-2.6-.3-3.8zM6.4 10.9V6.1l4.2 2.4-4.2 2.4z"/></svg>',
  x: '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12.2 1.5h2.3L9.5 7.2l5.9 7.3h-4.6L7.2 10l-4.1 4.5H.8l5.3-6L.5 1.5h4.7l3.2 4.2 3.8-4.2zm-.8 11.7h1.3L4.6 2.8H3.2l8.2 10.4z"/></svg>',
  instagram:
    '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1.3" y="1.3" width="13.4" height="13.4" rx="3.9"/><circle cx="8" cy="8" r="3.1"/></g><circle cx="11.9" cy="4.1" r=".95" fill="currentColor"/></svg>',
  tiktok:
    '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8.4.5h2.5c.1 1.9 1.4 3.3 3.3 3.5v2.5c-1.2 0-2.3-.4-3.2-1v5.1a4.9 4.9 0 1 1-5.6-4.9v2.6a2.3 2.3 0 1 0 3 2.2V.5z"/></svg>',
  github:
    '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.82 1.23.82.71 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
  linkedin:
    '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M13.63 13.63h-2.37V9.92c0-.89-.02-2.03-1.24-2.03-1.24 0-1.43.97-1.43 1.97v3.77H6.22V6h2.28v1.04h.03c.32-.6 1.09-1.23 2.24-1.23 2.4 0 2.85 1.58 2.85 3.63v4.19zM3.56 4.96a1.37 1.37 0 1 1 0-2.75 1.37 1.37 0 0 1 0 2.75zM4.74 13.63H2.37V6h2.37v7.63zM14.81 0H1.18C.53 0 0 .52 0 1.15v13.7C0 15.48.53 16 1.18 16h13.63c.65 0 1.19-.52 1.19-1.15V1.15C16 .52 15.46 0 14.81 0z"/></svg>',
  email:
    '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 3.5h12v9H2z M2.5 4l5.5 4.5L13.5 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
};

const STAR =
  '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.7l1.9 4 4.4.6-3.2 3 .8 4.4L8 11.6l-3.9 2.1.8-4.4-3.2-3 4.4-.6z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';

const tags = (items: readonly string[], className = 'tags'): string =>
  `<ul class="${className}" role="list">${items.map((item) => `<li dir="auto">${esc(item)}</li>`).join('')}</ul>`;

const sectionHead = (
  id: string,
  title: string,
  lead?: string,
  index?: number,
): string => `
      <header class="section-head">
        <h2 id="${id}-title">${
          index === undefined
            ? ''
            : `<span class="section-index" aria-hidden="true">${String(index).padStart(2, '0')}</span>`
        }${esc(title)}</h2>
        ${lead === undefined ? '' : `<p class="section-lead">${esc(lead)}</p>`}
      </header>`;

const button = (
  action: Action,
  variant: 'primary' | 'ghost',
  where: string,
  stars?: { readonly label: string; readonly count: number },
): string =>
  `<a class="btn btn-${variant}" href="${esc(action.href)}"${linkAttrs(action.href)} data-cta="${esc(where)}">${esc(action.label)}${
    stars === undefined
      ? variant === 'primary'
        ? ARROW
        : ''
      : `<span class="btn-stars">${STAR}<span class="visually-hidden">${esc(stars.label)}</span>${stars.count}</span>`
  }</a>`;

const buttons = (
  actions: readonly Action[],
  where: string,
  starred?: { readonly repo?: Repo; readonly label: string },
): string =>
  `<div class="actions">
          ${actions
            .map((action, index) =>
              button(
                action,
                index === 0 ? 'primary' : 'ghost',
                where,
                starred?.repo !== undefined && action.href === starred.repo.url
                  ? { label: starred.label, count: starred.repo.stars }
                  : undefined,
              ),
            )
            .join('\n          ')}
        </div>`;

/** An empty place on the page where the code symbols gather into a shape (code-field.ts). */
const stage = (shape: ShapeName, className = ''): string =>
  `<div class="stage${className === '' ? '' : ` ${className}`}" data-stage="${shape}" aria-hidden="true"></div>`;

/** The address of a page inside the site, whatever folder the site is served from. */
const pagePath = (config: PortfolioConfig, locale: Locale): string =>
  new URL(LOCALE_PATHS[locale], config.siteUrl).pathname;

/** The other language, in its own words. A plain link: nobody is sent there unasked. */
const LANGUAGE_NAMES: Readonly<Record<Locale, string>> = {
  en: 'English',
  ar: 'عربي',
};
const renderLanguages = (config: PortfolioConfig): string =>
  LOCALES.filter((locale) => locale !== config.locale)
    .map(
      (locale) =>
        `<a class="lang-switch" href="${esc(pagePath(config, locale))}" hreflang="${locale}" lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}">${LANGUAGE_NAMES[locale]}</a>`,
    )
    .join('');

const renderHeader = (
  { name: names }: Content['profile'],
  config: PortfolioConfig,
): string => {
  const { ui } = config;
  const name = localize(names, config.locale);
  const nameEn = names.en;
  const nameAr = names.ar;
  return `
  <a class="skip-link" href="#main">${esc(config.ui.skip)}</a>
  <canvas class="code-field" aria-hidden="true" data-code-field data-name="${esc(nameAr ?? name)}"></canvas>
  <div class="scroll-progress" aria-hidden="true" data-progress></div>
  <header class="site-header" data-header>
    <div class="container header-inner">
      <a class="brand" href="#top" aria-label="${esc(name)}, ${esc(config.ui.backToTop)}">
        ${
          nameAr === undefined
            ? `<span class="brand-mark" aria-hidden="true">${esc(initials(name))}</span>`
            : `<span class="brand-ar" lang="ar" dir="rtl" aria-hidden="true">${esc(nameAr)}</span>`
        }
        <span class="brand-name" lang="en" dir="ltr">${esc(nameEn)}</span>
      </a>
      <nav class="site-nav" aria-label="${esc(ui.primaryNav)}">
        <ul role="list" id="nav-list" data-nav>
          ${ui.nav.map(([id, label]) => `<li><a href="#${esc(id)}">${esc(label)}</a></li>`).join('\n          ')}
        </ul>
      </nav>
      <div class="header-actions">
        ${renderLanguages(config)}
        ${button({ label: ui.subscribe, href: config.channel.subscribeUrl }, 'primary', 'header')}
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-list" data-nav-toggle>
          <span class="visually-hidden">${esc(ui.menu)}</span>
          <span class="nav-toggle-bars" aria-hidden="true"></span>
        </button>
      </div>
    </div>
  </header>`;
};

const renderSocialIcons = (config: PortfolioConfig): string => `
        <ul class="social-row" role="list" aria-label="${esc(config.ui.socialAccounts)}">
          ${config.socials
            .map(
              (social) =>
                `<li><a href="${esc(social.href)}"${linkAttrs(social.href)}>${ICONS[social.kind]}<span class="visually-hidden">${esc(social.label)}</span></a></li>`,
            )
            .join('\n          ')}
        </ul>`;

const renderHero = (config: PortfolioConfig, feed: Feed): string => {
  const latest = feed.videos[0];
  return `
    <section class="hero" aria-labelledby="hero-title">
      ${stage('sphere', 'hero-stage')}
      <div class="container">
        ${
          latest === undefined
            ? ''
            : `<a class="latest" href="${esc(videoUrl(latest))}"${linkAttrs(videoUrl(latest))} data-cta="latest"><span class="pulse" aria-hidden="true"></span><span class="latest-label">${esc(config.ui.newVideo)}</span><bdi class="latest-title" dir="auto">${esc(latest.title)}</bdi></a>`
        }
        <p class="eyebrow">${esc(config.hero.eyebrow)}</p>
        <h1 id="hero-title">${splitWords(config.hero.title)}</h1>
        <p class="hero-lead">${esc(config.hero.lead)}</p>
        ${buttons(config.hero.actions, 'hero')}${renderSocialIcons(config)}
      </div>
    </section>`;
};

/**
 * A slow band of toolbox names between the hero and services. It repeats skills that the About
 * section lists in full, so it is hidden from assistive technology.
 */
const renderMarquee = (groups: readonly SkillGroup[]): string => {
  // The first few skills of each group, so the band shows the range of the toolbox.
  const skills = [
    ...new Set(groups.flatMap((group) => group.skills.slice(0, 3))),
  ].slice(0, 16);
  if (skills.length === 0) return '';
  const run = skills
    .map((skill) => `<span>${esc(skill)}</span>`)
    .join('<i class="marquee-dot"></i>');
  return `
    <div class="marquee" aria-hidden="true" dir="ltr">
      <div class="marquee-track"><div class="marquee-run">${run}<i class="marquee-dot"></i></div><div class="marquee-run">${run}<i class="marquee-dot"></i></div></div>
    </div>`;
};

const renderVideo = (video: Video, index: number, ui: UiText): string => {
  const [w, h] = index === 0 ? [1280, 720] : [640, 360];
  // The first letter decides, so the title and its date sit on the same side.
  const dir = /^[^A-Za-z]*[\u0590-\u08ff]/.test(video.title) ? 'rtl' : 'ltr';
  return `<li class="video${index === 0 ? ' video-lead' : ''}">
            <a dir="${dir}" href="${esc(videoUrl(video))}"${linkAttrs(videoUrl(video))}>
              <span class="video-frame"><img src="/feed/${esc(video.id)}.jpg" alt="" width="${w}" height="${h}" loading="lazy" decoding="async" /><span class="video-play" aria-hidden="true"></span></span>
              <h3>${esc(video.title)}</h3>
              <p><time dir="auto" datetime="${esc(video.published)}">${esc(formatDay(video.published, ui))}</time></p>
            </a>
          </li>`;
};

const renderChannel = (config: PortfolioConfig, feed: Feed): string => `
    <section class="section section-channel" id="videos" aria-labelledby="videos-title">
      <div class="container">
        <div class="split">
          <div>
            ${sectionHead('videos', config.channel.title, config.channel.lead, 1)}
            ${buttons(
              [
                {
                  label: config.ui.subscribe,
                  href: config.channel.subscribeUrl,
                },
                {
                  label: config.ui.allVideos,
                  href: `${config.channel.url}/videos`,
                },
              ],
              'videos',
            )}
          </div>
          ${stage('play')}
        </div>
        ${
          feed.videos.length === 0
            ? ''
            : `<ul class="videos" role="list">
          ${feed.videos.map((video, index) => renderVideo(video, index, config.ui)).join('\n          ')}
        </ul>`
        }
      </div>
    </section>`;

const renderProduct = (
  product: Product,
  index: number,
  config: PortfolioConfig,
  feed: Feed,
): string => {
  const otherLocale = config.locale === 'ar' ? 'en' : 'ar';
  const repo = feed.github.repos.find((item) => item.name === product.repo);
  return `
    <section class="section product product-${esc(product.id)}" id="${esc(product.id)}" aria-labelledby="${esc(product.id)}-title">
      <div class="container split${index % 2 === 0 ? ' split-flip' : ''}">
        <div class="product-text">
          <p class="product-name">${esc(product.name)}${
            product.otherName === undefined
              ? ''
              : ` <span class="product-other" lang="${otherLocale}" dir="${otherLocale === 'ar' ? 'rtl' : 'ltr'}">${esc(product.otherName)}</span>`
          }<span class="badge">${esc(product.badge)}</span></p>
          <h2 id="${esc(product.id)}-title">${esc(product.title)}</h2>
          ${product.lineAr === undefined ? '' : `<p class="product-line" lang="ar" dir="rtl">${esc(product.lineAr)}</p>`}
          <p class="product-lead">${esc(product.lead)}</p>
          ${
            product.facts.length === 0
              ? ''
              : `<ul class="highlights" role="list">
            ${product.facts.map((fact) => `<li>${esc(fact)}</li>`).join('\n            ')}
          </ul>`
          }
          ${buttons(product.actions, product.id, { repo, label: config.ui.stars })}
        </div>
        ${stage(product.shape)}
      </div>
    </section>`;
};

const renderRepo = (
  repo: Repo,
  { locale, openSource: { notes }, ui }: PortfolioConfig,
): string => {
  const note = notes[repo.name];
  const about =
    locale === 'en'
      ? repo.description || note
      : (note ?? (repo.description || undefined));
  return `<li class="repo">
            <a href="${esc(repo.url)}"${linkAttrs(repo.url)}>
              <h3><bdi>${esc(repo.name)}</bdi></h3>
              ${about === undefined ? '' : `<p class="repo-about" dir="auto">${esc(about)}</p>`}
              <p class="repo-meta">${repo.language === '' ? '' : `<span>${esc(repo.language)}</span>`}${
                repo.stars === 0
                  ? ''
                  : `<span class="repo-stars">${STAR}<span class="visually-hidden">${esc(ui.stars)}</span>${repo.stars}</span>`
              }<span>${esc(ui.updated)} ${esc(formatYearMonth(repo.updated, ui))}</span></p>
            </a>
          </li>`;
};

const renderOpenSource = (config: PortfolioConfig, feed: Feed): string => `
    <section class="section section-alt" id="open-source" aria-labelledby="open-source-title">
      <div class="container">
        <div class="split">
          <div>
            ${sectionHead('open-source', config.openSource.title, config.openSource.lead, 2)}
            ${
              feed.github.stars === 0
                ? ''
                : `<dl class="proof">
              <div class="proof-item"><dt>${esc(config.ui.publicProjects)}</dt><dd data-count>${feed.github.count}</dd></div>
              <div class="proof-item"><dt>${esc(config.ui.totalStars)}</dt><dd data-count>${feed.github.stars}</dd></div>
            </dl>`
            }
            ${buttons(config.openSource.actions, 'open-source')}
          </div>
          ${stage('branch')}
        </div>
        <ul class="repos" role="list">
          ${feed.github.repos.map((repo) => renderRepo(repo, config)).join('\n          ')}
        </ul>
      </div>
    </section>`;

const hostOf = (url: string): string => {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const renderProject = (
  project: ProjectItem,
  index: number,
  all: readonly ProjectItem[],
  config: PortfolioConfig,
): string => {
  const t = translator(config);
  const { ui } = config;
  const title = t(project.title);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `<article class="project" aria-labelledby="project-${esc(project.id)}">
          <div class="project-aside">
            ${all.length < 2 ? '' : `<p class="project-index" aria-hidden="true">${pad(index + 1)}<span> / ${pad(all.length)}</span></p>`}
            ${project.role === undefined ? '' : `<p class="project-role">${esc(t(project.role))}</p>`}
            <ul class="project-links" role="list">
              ${project.links
                .map(
                  (link) =>
                    `<li><a href="${esc(link.url)}"${linkAttrs(link.url)}>${esc(
                      link.label === undefined
                        ? ui.projectLinks[link.kind]
                        : t(link.label),
                    )}<span class="visually-hidden"> ${esc(ui.linkFor)} ${esc(title)}</span><span class="link-host">${esc(hostOf(link.url))}</span>${ARROW}</a></li>`,
                )
                .join('')}
            </ul>
          </div>
          <div class="project-body">
            <h3 id="project-${esc(project.id)}">${esc(title)}</h3>
            <p class="project-summary">${esc(t(project.summary))}</p>
            ${project.description === undefined ? '' : `<p>${esc(t(project.description))}</p>`}
            <ul class="highlights" role="list">
              ${project.highlights.map((item) => `<li>${esc(t(item))}</li>`).join('\n              ')}
            </ul>
            ${tags(project.tech)}
          </div>
        </article>`;
};

const renderWork = (
  projects: readonly ProjectItem[],
  config: PortfolioConfig,
): string => `
    <section class="section" id="work" aria-labelledby="work-title">
      <div class="container">
        ${sectionHead('work', config.work.title, config.work.lead, 3)}
        <div class="projects">
        ${projects
          .filter((project) => !config.work.except.includes(project.id))
          .map((project, index, all) =>
            renderProject(project, index, all, config),
          )
          .join('\n        ')}
        </div>
      </div>
    </section>`;

const renderRole = (entry: ResumeEntry, config: PortfolioConfig): string => {
  const t = translator(config);
  const company = esc(t(entry.company));
  const companyHtml =
    entry.companyUrl === undefined
      ? company
      : `<a href="${esc(entry.companyUrl)}"${linkAttrs(entry.companyUrl)}>${company}</a>`;
  return `<li class="role">
            <div class="role-when">
              <p class="role-period">${esc(formatPeriod(entry.period, config.ui))}</p>
              ${entry.location === undefined ? '' : `<p class="role-location">${esc(t(entry.location))}</p>`}
            </div>
            <div class="role-body">
              <h3>${esc(t(entry.role))} <span class="role-at">· <bdi>${companyHtml}</bdi></span></h3>
              ${entry.summary === undefined ? '' : `<p>${esc(t(entry.summary))}</p>`}
              <ul class="highlights" role="list">
                ${entry.highlights.map((item) => `<li>${esc(t(item))}</li>`).join('\n                ')}
              </ul>
              ${tags(entry.tech, 'tags tags-quiet')}
            </div>
          </li>`;
};

const renderExperience = (
  resume: readonly ResumeEntry[],
  config: PortfolioConfig,
): string => `
    <section class="section" id="experience" aria-labelledby="experience-title">
      <div class="container">
        ${sectionHead('experience', config.experience.title, config.experience.lead, 4)}
        <ol class="timeline" role="list">
          ${resume.map((entry) => renderRole(entry, config)).join('\n          ')}
        </ol>
      </div>
    </section>`;

const renderSkillGroup = (
  group: SkillGroup,
  config: PortfolioConfig,
): string => `<div class="skill-group">
              <h4>${esc(translator(config)(group.label))}</h4>
              <p>${group.skills.map((skill) => `<bdi>${esc(config.terms?.[skill] ?? skill)}</bdi>`).join(' · ')}</p>
            </div>`;

const renderAbout = (content: Content, config: PortfolioConfig): string => {
  const { profile } = content;
  const t = translator(config);
  // The first bio paragraph is the professional one; later paragraphs belong to the 3D site's
  // playful persona and are left out here.
  const bio = profile.bio[0];
  return `
    <section class="section section-alt" id="about" aria-labelledby="about-title">
      <div class="container about">
        <div class="about-text">
          ${sectionHead('about', config.about.title, undefined, 5)}
          ${bio === undefined ? '' : `<p class="about-bio">${esc(t(bio))}</p>`}
        </div>
        <div class="stack" aria-labelledby="stack-title">
          <h3 id="stack-title">${esc(config.stack.title)}</h3>
          <div class="skill-groups">
            ${profile.skills.map((group) => renderSkillGroup(group, config)).join('\n            ')}
          </div>
        </div>
      </div>
    </section>`;
};

const renderQuestions = (config: PortfolioConfig): string => `
    <section class="section" id="questions" aria-labelledby="questions-title">
      <div class="container about">
        ${sectionHead('questions', config.questions.title, undefined, 6)}
        <div class="questions">
          ${config.questions.items
            .map(
              ({ question, answer }) => `<div class="question">
            <h3>${esc(question)}</h3>
            <p>${esc(answer)}</p>
          </div>`,
            )
            .join('\n          ')}
        </div>
      </div>
    </section>`;

const emailOf = (content: Content): string | undefined =>
  content.profile.links
    .find((link) => link.kind === 'email')
    ?.url.replace(/^mailto:/, '');

const renderFind = (content: Content, config: PortfolioConfig): string => {
  const email = emailOf(content);
  return `
    <section class="cta" id="contact" aria-labelledby="contact-title">
      <div class="container cta-inner">
        ${stage('name', 'name-stage')}
        <h2 id="contact-title">${emphasise(config.find.title)}</h2>
        <p>${esc(config.find.lead)}</p>
        <ul class="social-grid" role="list">
          ${config.socials
            .map(
              (social) =>
                `<li><a href="${esc(social.href)}"${linkAttrs(social.href)} data-cta="social-${social.kind}">${ICONS[social.kind]}<span><strong>${esc(social.label)}</strong><span class="social-handle"><bdi>${esc(social.handle)}</bdi></span></span>${ARROW}</a></li>`,
            )
            .join('\n          ')}
        </ul>
        ${
          email === undefined
            ? ''
            : `<p class="cta-note">${esc(config.ui.writeToMe)} <a dir="ltr" href="mailto:${esc(email)}">${esc(email)}</a></p>`
        }
      </div>
    </section>`;
};

const renderFooter = (content: Content, config: PortfolioConfig): string => {
  const name = localize(content.profile.name, config.locale);
  return `
  <footer class="site-footer">
    <div class="container footer-inner">
      <p>© <span data-year>${new Date().getFullYear()}</span> ${esc(name)}</p>
      <ul class="footer-links" role="list">
        ${config.socials
          .map(
            (social) =>
              `<li><a href="${esc(social.href)}"${linkAttrs(social.href)}>${esc(social.label)}</a></li>`,
          )
          .join('\n        ')}
      </ul>
    </div>
  </footer>`;
};

const COPY_ICON =
  '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="5.25" y="5.25" width="8" height="8" rx="1.75" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.75 3.25v-.5a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';

/**
 * A small bar that stays at the bottom of the screen between the hero and the last section, with
 * the newest video. It ships `hidden`: the script shows it, so without JavaScript nothing changes.
 */
const renderDock = (
  content: Content,
  config: PortfolioConfig,
  feed: Feed,
): string => {
  const { ui } = config;
  const name = localize(content.profile.name, config.locale);
  const email = emailOf(content);
  const latest = feed.videos[0];
  const watch = latest === undefined ? config.channel.url : videoUrl(latest);
  return `
  <aside class="contact-dock" aria-label="${esc(ui.dock)}" data-dock hidden>
    <span class="dock-avatar" aria-hidden="true">${esc(initials(content.profile.name.en))}</span>
    <span class="dock-text">
      <span class="dock-note"><span class="pulse" aria-hidden="true"></span>${esc(latest === undefined ? ui.onYouTube : ui.newVideo)}</span>
      <bdi class="dock-title" dir="auto">${esc(latest?.title ?? name)}</bdi>
    </span>
    <a class="dock-book" href="${esc(watch)}"${linkAttrs(watch)} data-cta="dock">${esc(ui.watch)}${ARROW}</a>${
      email === undefined
        ? ''
        : `
    <button class="dock-copy" type="button" data-copy-email="${esc(email)}" data-copied="${esc(ui.emailCopied)}">${COPY_ICON}<span class="visually-hidden">${esc(ui.copyEmail)}</span></button>
    <span class="dock-status" role="status" data-dock-status></span>`
    }
  </aside>`;
};

/** The full `<body>` contents. */
export const renderBody = (
  content: Content,
  config: PortfolioConfig,
  feed: Feed,
): string => `${renderHeader(content.profile, config)}
  <main id="main" tabindex="-1">
    <span id="top" class="anchor-top"></span>${renderHero(config, feed)}${renderMarquee(
      content.profile.skills,
    )}${renderChannel(config, feed)}${config.products
      .map((product, index) => renderProduct(product, index, config, feed))
      .join('')}${renderOpenSource(config, feed)}${renderWork(
      sortProjects(content.projects),
      config,
    )}${renderExperience(content.resume, config)}${renderAbout(content, config)}${renderQuestions(config)}${renderFind(content, config)}
  </main>${renderFooter(content, config)}${renderDock(content, config, feed)}`;
