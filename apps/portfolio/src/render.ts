/**
 * Renders the whole professional site to static HTML at build time. Pure: takes the validated
 * content and the portfolio config, returns strings. Nothing here runs in the browser, so the
 * page is complete (and crawlable) without JavaScript.
 *
 * Every value that comes from content is escaped with `esc`; only markup written in this file
 * is emitted raw.
 */
import {
  localize,
  sortProjects,
  type Content,
  type ContactLink,
  type ProjectItem,
  type ResumeEntry,
  type ServiceItem,
  type SkillGroup,
} from '@qa3elhamor/content-domain';
import type { PortfolioConfig } from './portfolio.config.js';

const t = (text: { readonly en: string; readonly ar?: string }): string =>
  localize(text, 'en');

/** HTML-escapes text for element content and double-quoted attributes. */
export const esc = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** `2019-01` → `Jan 2019`. */
export const formatYearMonth = (value: string): string => {
  const [year, month] = value.split('-');
  const index = Number(month) - 1;
  return MONTHS[index] !== undefined ? `${MONTHS[index]} ${year}` : value;
};

export const formatPeriod = (period: ResumeEntry['period']): string =>
  `${formatYearMonth(period.start)} – ${period.end === undefined ? 'Present' : formatYearMonth(period.end)}`;

/** The booking target: the scheduling link when set, otherwise a prefilled email. */
export const bookingHref = (
  config: PortfolioConfig,
  links: readonly ContactLink[],
): string => {
  if (config.bookingUrl !== null) return config.bookingUrl;
  const email = links.find((link) => link.kind === 'email')?.url;
  if (email === undefined) {
    throw new Error(
      'Portfolio: set PORTFOLIO.bookingUrl or add an email link to content/site.json.',
    );
  }
  const subject = `subject=${encodeURIComponent(config.bookingEmailSubject)}`;
  const [address, query] = email.split('?', 2);
  const kept = (query ?? '')
    .split('&')
    .filter((part) => part !== '' && !/^subject=/i.test(part));
  return `${address}?${[...kept, subject].join('&')}`;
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
      return (emphasised ? part.slice(1, -1) : part)
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => (emphasised ? `<em>${esc(word)}</em>` : esc(word)));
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

const ICONS: Partial<Record<ContactLink['kind'], string>> = {
  github:
    '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.82 1.23.82.71 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
  linkedin:
    '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M13.63 13.63h-2.37V9.92c0-.89-.02-2.03-1.24-2.03-1.24 0-1.43.97-1.43 1.97v3.77H6.22V6h2.28v1.04h.03c.32-.6 1.09-1.23 2.24-1.23 2.4 0 2.85 1.58 2.85 3.63v4.19zM3.56 4.96a1.37 1.37 0 1 1 0-2.75 1.37 1.37 0 0 1 0 2.75zM4.74 13.63H2.37V6h2.37v7.63zM14.81 0H1.18C.53 0 0 .52 0 1.15v13.7C0 15.48.53 16 1.18 16h13.63c.65 0 1.19-.52 1.19-1.15V1.15C16 .52 15.46 0 14.81 0z"/></svg>',
  email:
    '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 3.5h12v9H2z M2.5 4l5.5 4.5L13.5 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
};

const tags = (items: readonly string[], className = 'tags'): string =>
  `<ul class="${className}" role="list">${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;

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
  href: string,
  label: string,
  variant: 'primary' | 'ghost',
  extra = '',
): string =>
  `<a class="btn btn-${variant}" href="${esc(href)}"${linkAttrs(href)}${extra}>${esc(label)}${
    variant === 'primary' ? ARROW : ''
  }</a>`;

const NAV = [
  ['services', 'Services'],
  ['work', 'Work'],
  ['experience', 'Experience'],
  ['about', 'About'],
] as const;

const renderHeader = (
  name: string,
  nameAr: string | undefined,
  booking: string,
): string => `
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="scroll-progress" aria-hidden="true" data-progress></div>
  <header class="site-header" data-header>
    <div class="container header-inner">
      <a class="brand" href="#top" aria-label="${esc(name)}, back to top">
        ${
          nameAr === undefined
            ? `<span class="brand-mark" aria-hidden="true">${esc(initials(name))}</span>`
            : `<span class="brand-ar" lang="ar" dir="rtl" aria-hidden="true">${esc(nameAr)}</span>`
        }
        <span class="brand-name">${esc(name)}</span>
      </a>
      <nav class="site-nav" aria-label="Primary">
        <ul role="list" id="nav-list" data-nav>
          ${NAV.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join('\n          ')}
        </ul>
      </nav>
      <div class="header-actions">
        ${button(booking, 'Book a call', 'primary', ' data-cta="header"')}
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-list" data-nav-toggle>
          <span class="visually-hidden">Menu</span>
          <span class="nav-toggle-bars" aria-hidden="true"></span>
        </button>
      </div>
    </div>
  </header>`;

const renderHero = (
  content: Content,
  config: PortfolioConfig,
  booking: string,
): string => `
    <section class="hero" aria-labelledby="hero-title">
      <canvas class="hero-orb" aria-hidden="true" data-hero-orb></canvas>
      <div class="container">
        <p class="availability"><span class="pulse" aria-hidden="true"></span>${esc(config.availability)}</p>
        <p class="eyebrow">${esc(config.hero.eyebrow)}</p>
        <h1 id="hero-title">${splitWords(config.hero.title)}</h1>
        <p class="hero-lead">${esc(config.hero.lead)}</p>
        <div class="hero-actions">
          ${button(booking, config.hero.primaryCta, 'primary', ' data-cta="hero"')}
          ${button('#work', config.hero.secondaryCta, 'ghost')}
        </div>
        <p class="hero-meta">${esc(t(content.profile.name))}${
          content.profile.location === undefined
            ? ''
            : ` · ${esc(t(content.profile.location))}`
        } · Remote worldwide</p>
        <dl class="proof">
          ${config.proof
            .map(
              (item) =>
                `<div class="proof-item"><dt>${esc(item.label)}</dt><dd data-count>${esc(item.value)}</dd></div>`,
            )
            .join('\n          ')}
        </dl>
      </div>
    </section>`;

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
    <div class="marquee" aria-hidden="true">
      <div class="marquee-track"><div class="marquee-run">${run}<i class="marquee-dot"></i></div><div class="marquee-run">${run}<i class="marquee-dot"></i></div></div>
    </div>`;
};

const renderServices = (
  services: readonly ServiceItem[],
  config: PortfolioConfig,
): string => `
    <section class="section" id="services" aria-labelledby="services-title">
      <div class="container">
        ${sectionHead('services', config.services.title, config.services.lead, 1)}
        <ol class="service-grid" role="list">
          ${services
            .map(
              (service) => `<li class="service-card">
            <h3>${esc(t(service.title))}</h3>
            <p>${esc(t(service.description))}</p>
            ${tags(service.tags)}
          </li>`,
            )
            .join('\n          ')}
        </ol>
        <div class="engagements">
          <div class="engagements-intro">
            <h3>${esc(config.engagements.title)}</h3>
            <p>${esc(config.engagements.lead)}</p>
          </div>
          <ul class="engagement-list" role="list">
            ${config.engagements.items
              .map(
                (item) => `<li class="engagement">
              <h4>${esc(item.name)}</h4>
              <p>${esc(item.description)}</p>
              <p class="best-for"><span>Best for</span> ${esc(item.bestFor)}</p>
            </li>`,
              )
              .join('\n            ')}
          </ul>
        </div>
      </div>
    </section>`;

const projectLinkLabel = (kind: string): string =>
  kind === 'repo'
    ? 'Source on GitHub'
    : kind === 'case-study'
      ? 'Read the case study'
      : 'Visit the site';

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
): string => {
  const title = t(project.title);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `<article class="project" aria-labelledby="project-${esc(project.id)}">
          <div class="project-aside">
            <p class="project-index" aria-hidden="true">${pad(index + 1)}<span> / ${pad(all.length)}</span></p>
            ${project.role === undefined ? '' : `<p class="project-role">${esc(t(project.role))}</p>`}
            <ul class="project-links" role="list">
              ${project.links
                .map(
                  (link) =>
                    `<li><a href="${esc(link.url)}"${linkAttrs(link.url)}>${esc(
                      link.label === undefined
                        ? projectLinkLabel(link.kind)
                        : t(link.label),
                    )}<span class="visually-hidden"> for ${esc(title)}</span><span class="link-host">${esc(hostOf(link.url))}</span>${ARROW}</a></li>`,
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
    <section class="section section-alt" id="work" aria-labelledby="work-title">
      <div class="container">
        ${sectionHead('work', config.work.title, config.work.lead, 2)}
        <div class="projects">
        ${projects.map(renderProject).join('\n        ')}
        </div>
      </div>
    </section>`;

const renderProcess = (config: PortfolioConfig): string => `
    <section class="section section-tight" aria-labelledby="process-title">
      <div class="container">
        <h2 class="process-title" id="process-title">${esc(config.process.title)}</h2>
        <ol class="process" role="list">
          ${config.process.steps
            .map(
              (step, index) => `<li>
            <span class="process-step" aria-hidden="true">${index + 1}</span>
            <h3>${esc(step.title)}</h3>
            <p>${esc(step.description)}</p>
          </li>`,
            )
            .join('\n          ')}
        </ol>
      </div>
    </section>`;

const renderRole = (entry: ResumeEntry): string => {
  const company = esc(t(entry.company));
  const companyHtml =
    entry.companyUrl === undefined
      ? company
      : `<a href="${esc(entry.companyUrl)}"${linkAttrs(entry.companyUrl)}>${company}</a>`;
  return `<li class="role">
            <div class="role-when">
              <p class="role-period">${esc(formatPeriod(entry.period))}</p>
              ${entry.location === undefined ? '' : `<p class="role-location">${esc(t(entry.location))}</p>`}
            </div>
            <div class="role-body">
              <h3>${esc(t(entry.role))} <span class="role-at">· ${companyHtml}</span></h3>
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
        ${sectionHead('experience', config.experience.title, config.experience.lead, 3)}
        <ol class="timeline" role="list">
          ${resume.map(renderRole).join('\n          ')}
        </ol>
      </div>
    </section>`;

const renderSkillGroup = (
  group: SkillGroup,
): string => `<div class="skill-group">
              <h4>${esc(t(group.label))}</h4>
              <p>${group.skills.map(esc).join(' · ')}</p>
            </div>`;

const renderAbout = (content: Content, config: PortfolioConfig): string => {
  const { profile } = content;
  // The first bio paragraph is the professional one; later paragraphs belong to the 3D site's
  // playful persona and are left out here.
  const bio = profile.bio[0];
  return `
    <section class="section section-alt" id="about" aria-labelledby="about-title">
      <div class="container about">
        <div class="about-text">
          ${sectionHead('about', config.about.title, undefined, 4)}
          ${bio === undefined ? '' : `<p class="about-bio">${esc(t(bio))}</p>`}
          <ul class="contact-links" role="list">
            ${profile.links
              .map(
                (link) =>
                  `<li><a href="${esc(link.url)}"${linkAttrs(link.url)}>${ICONS[link.kind] ?? ''}${esc(t(link.label))}</a></li>`,
              )
              .join('\n            ')}
          </ul>
        </div>
        <div class="stack" aria-labelledby="stack-title">
          <h3 id="stack-title">${esc(config.stack.title)}</h3>
          <div class="skill-groups">
            ${profile.skills.map(renderSkillGroup).join('\n            ')}
          </div>
        </div>
      </div>
    </section>`;
};

const renderContact = (
  content: Content,
  config: PortfolioConfig,
  booking: string,
): string => {
  const email = content.profile.links.find((link) => link.kind === 'email');
  return `
    <section class="cta" id="contact" aria-labelledby="contact-title">
      <div class="container cta-inner">
        <h2 id="contact-title">${esc(config.contact.title)}</h2>
        <p>${esc(config.contact.lead)}</p>
        <div class="hero-actions">
          ${button(booking, config.contact.primaryCta, 'primary', ' data-cta="contact"')}
        </div>
        ${
          email === undefined
            ? ''
            : `<p class="cta-note">${esc(config.contact.note)} <a href="${esc(email.url)}">${esc(
                email.url.replace(/^mailto:/, ''),
              )}</a></p>`
        }
      </div>
    </section>`;
};

const renderFooter = (content: Content): string => `
  <footer class="site-footer">
    <div class="container footer-inner">
      <p>© <span data-year>${new Date().getFullYear()}</span> ${esc(t(content.profile.name))}</p>
      <ul class="footer-links" role="list">
        ${content.profile.links
          .map(
            (link) =>
              `<li><a href="${esc(link.url)}"${linkAttrs(link.url)}>${esc(t(link.label))}</a></li>`,
          )
          .join('\n        ')}
      </ul>
    </div>
  </footer>`;

const COPY_ICON =
  '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="5.25" y="5.25" width="8" height="8" rx="1.75" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.75 3.25v-.5a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';

/**
 * A small contact bar that stays at the bottom of the screen between the hero and the contact
 * section. It ships `hidden`: the script shows it, so without JavaScript nothing changes.
 */
const renderDock = (
  content: Content,
  config: PortfolioConfig,
  booking: string,
): string => {
  const name = t(content.profile.name);
  const email = content.profile.links
    .find((link) => link.kind === 'email')
    ?.url.replace(/^mailto:/, '');
  return `
  <aside class="contact-dock" aria-label="Quick contact" data-dock hidden>
    <span class="dock-avatar" aria-hidden="true">${esc(initials(name))}</span>
    <span class="dock-text">
      <span class="dock-title">${esc(config.contact.title)}</span>
      <span class="dock-note"><span class="pulse" aria-hidden="true"></span>${esc(config.availability)}</span>
    </span>
    <a class="dock-book" href="${esc(booking)}"${linkAttrs(booking)} data-cta="dock">Book a call${ARROW}</a>${
      email === undefined
        ? ''
        : `
    <button class="dock-copy" type="button" data-copy-email="${esc(email)}">${COPY_ICON}<span class="visually-hidden">Copy email address</span></button>
    <span class="dock-status" role="status" data-dock-status></span>`
    }
  </aside>`;
};

/** The full `<body>` contents. */
export const renderBody = (
  content: Content,
  config: PortfolioConfig,
): string => {
  const booking = bookingHref(config, content.profile.links);
  const name = t(content.profile.name);
  return `${renderHeader(name, content.profile.name.ar, booking)}
  <main id="main" tabindex="-1">
    <span id="top" class="anchor-top"></span>${renderHero(content, config, booking)}${renderMarquee(
      content.profile.skills,
    )}${renderServices(
      content.services,
      config,
    )}${renderWork(sortProjects(content.projects), config)}${renderProcess(config)}${renderExperience(
      content.resume,
      config,
    )}${renderAbout(content, config)}${renderContact(content, config, booking)}
  </main>${renderFooter(content)}${renderDock(content, config, booking)}`;
};

/** `<head>` metadata: title, description, canonical, Open Graph, Twitter and JSON-LD. */
export const renderHead = (
  content: Content,
  config: PortfolioConfig,
): string => {
  const name = t(content.profile.name);
  const url = config.siteUrl;
  const image = new URL('og-image.png', url).toString();
  const sameAs = content.profile.links
    .filter((link) => isExternal(link.url))
    .map((link) => link.url);
  const email = content.profile.links.find(
    (link) => link.kind === 'email',
  )?.url;
  const current = content.resume.find(
    (entry) => entry.period.end === undefined,
  );

  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    url,
    image,
    jobTitle: 'AI Solutions Architect',
    description: config.meta.description,
    ...(email === undefined ? {} : { email }),
    ...(content.profile.location === undefined
      ? {}
      : {
          address: {
            '@type': 'PostalAddress',
            addressLocality: t(content.profile.location).split(',')[0]?.trim(),
            addressCountry: 'EG',
          },
        }),
    ...(current === undefined
      ? {}
      : { worksFor: { '@type': 'Organization', name: t(current.company) } }),
    knowsAbout: content.profile.skills
      .flatMap((group) => group.skills)
      .slice(0, 24),
    sameAs,
  };
  const website = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: `${name}, consulting`,
    url,
    image,
    founder: { '@type': 'Person', name },
    areaServed: 'Worldwide',
    serviceType: content.services.map((service) => t(service.title)),
  };
  // `<` is escaped so content can never close the script element.
  const jsonLd = (data: unknown): string =>
    `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

  return `<title>${esc(config.meta.title)}</title>
    <meta name="description" content="${esc(config.meta.description)}" />
    <meta name="author" content="${esc(name)}" />
    <meta name="theme-color" content="${esc(config.meta.themeColor)}" />
    <meta name="color-scheme" content="light dark" />
    <link rel="canonical" href="${esc(url)}" />
    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="${esc(name)}" />
    <meta property="og:title" content="${esc(config.meta.title)}" />
    <meta property="og:description" content="${esc(config.meta.description)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(`${name}, ${config.hero.eyebrow}`)}" />
    <meta property="og:locale" content="en_US" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(config.meta.title)}" />
    <meta name="twitter:description" content="${esc(config.meta.description)}" />
    <meta name="twitter:image" content="${esc(image)}" />
    ${jsonLd(person)}
    ${jsonLd(website)}`;
};
