import { siteContent } from '@qa3elhamor/content-data-access';
import { PORTFOLIO } from './portfolio.config.js';
import {
  bookingHref,
  emphasise,
  esc,
  formatPeriod,
  initials,
  renderBody,
  renderHead,
  splitWords,
} from './render.js';
import type { ResumeEntry } from '@qa3elhamor/content-domain';

describe('render helpers', () => {
  it('escapes HTML', () => {
    expect(esc(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });

  it('turns *text* into <em> after escaping', () => {
    expect(emphasise('Ship <b> *fast*')).toBe('Ship &lt;b&gt; <em>fast</em>');
  });

  it('splits a title into words without changing its text or emphasis', () => {
    const html = splitWords('Ship <b> *really fast.*');
    expect(html.match(/class="word"/g)).toHaveLength(4);
    expect(html).toContain('<span>&lt;b&gt;</span>');
    expect(html).toContain('<em>really</em>');
    expect(html.replace(/<[^>]+>/g, '')).toBe('Ship &lt;b&gt; really fast.');
  });

  it('formats periods, open-ended as Present', () => {
    const period = {
      start: '2019-01',
      end: '2024-10',
    } as ResumeEntry['period'];
    expect(formatPeriod(period)).toBe('Jan 2019 – Oct 2024');
    expect(formatPeriod({ start: '2020-01' } as ResumeEntry['period'])).toBe(
      'Jan 2020 – Present',
    );
  });

  it('builds initials', () => {
    expect(initials('Abdallah Khalil')).toBe('AK');
  });

  it('books through email until a scheduling link is set', () => {
    const links = siteContent.profile.links;
    expect(bookingHref(PORTFOLIO, links)).toMatch(
      /^mailto:.+\?subject=Consultation%20call$/,
    );
    expect(
      bookingHref(
        { ...PORTFOLIO, bookingUrl: 'https://cal.com/someone' },
        links,
      ),
    ).toBe('https://cal.com/someone');
  });

  it("keeps an email link's own parameters and needs a recipient", () => {
    const withBody = [
      { kind: 'email', label: 'Email', url: 'mailto:a@example.com?body=Hi' },
    ] as unknown as typeof siteContent.profile.links;
    expect(bookingHref(PORTFOLIO, withBody)).toBe(
      'mailto:a@example.com?body=Hi&subject=Consultation%20call',
    );
    expect(() => bookingHref(PORTFOLIO, [])).toThrow(/bookingUrl/);
  });
});

describe('the rendered page', () => {
  const body = renderBody(siteContent, PORTFOLIO);
  const head = renderHead(siteContent, PORTFOLIO);

  it('has one h1 and every main section', () => {
    expect(body.match(/<h1[\s>]/g)).toHaveLength(1);
    for (const id of ['services', 'work', 'experience', 'about', 'contact']) {
      expect(body).toContain(`id="${id}"`);
    }
  });

  it('adds decoration only out of the accessibility tree', () => {
    for (const className of ['marquee', 'scroll-progress', 'section-index']) {
      expect(body).toMatch(
        new RegExp(`class="${className}"[^>]*aria-hidden="true"`),
      );
    }
  });

  it('renders every project, role and service from content', () => {
    for (const project of siteContent.projects)
      expect(body).toContain(esc(project.title.en));
    for (const entry of siteContent.resume)
      expect(body).toContain(esc(entry.company.en));
    for (const service of siteContent.services)
      expect(body).toContain(esc(service.title.en));
  });

  it('leaves out the 3D site’s playful copy', () => {
    for (const service of siteContent.services) {
      expect(body).not.toContain(esc(service.menuName.en));
    }
    for (const entry of siteContent.resume) {
      if (entry.quip !== undefined)
        expect(body).not.toContain(esc(entry.quip.en));
    }
    expect(body).not.toMatch(/Hamour|Sardine|Bureau/);
  });

  it('shows the Arabic name in the logo, marked as Arabic and kept out of the accessibility tree', () => {
    expect(body).toContain(
      `<span class="brand-ar" lang="ar" dir="rtl" aria-hidden="true">${esc(
        siteContent.profile.name.ar ?? '',
      )}</span>`,
    );
  });

  it('ships the contact bar hidden, with a booking link and a copy-email button', () => {
    const dock =
      body.match(/<aside class="contact-dock"[\s\S]*?<\/aside>/)?.[0] ?? '';
    expect(dock).toMatch(/aria-label="Quick contact"[^>]* hidden>/);
    expect(dock).toContain(
      `href="${esc(bookingHref(PORTFOLIO, siteContent.profile.links))}"`,
    );
    expect(dock).toMatch(/data-copy-email="[^"@]+@[^"]+"/);
    expect(dock).toContain('Copy email address');
    expect(dock).toContain('role="status"');
  });

  it('puts a decorative canvas in the hero for the particle shape', () => {
    expect(body).toMatch(
      /<section class="hero"[^>]*>\s*<canvas class="hero-orb" aria-hidden="true" data-hero-orb><\/canvas>/,
    );
  });

  it('opens external links safely', () => {
    for (const tag of body.match(/<a [^>]*href="https?:[^>]*>/g) ?? []) {
      expect(tag).toContain('rel="noopener noreferrer"');
    }
  });

  it('carries SEO metadata and parseable JSON-LD', () => {
    expect(head).toContain(
      '<link rel="canonical" href="https://abdallah-khalil.github.io/" />',
    );
    expect(head).toContain('property="og:image"');
    const blocks = [
      ...head.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g),
    ];
    expect(blocks).toHaveLength(2);
    const person = JSON.parse(blocks[0]?.[1] ?? '{}');
    expect(person['@type']).toBe('Person');
    expect(person.name).toBe('Abdallah Khalil');
    expect(person.sameAs).toContain('https://github.com/Abdallah-khalil');
  });
});
