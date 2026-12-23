import { siteContent } from '@qa3elhamor/content-data-access';
import { positionBetween } from './code-field.js';
import { videoUrl, type Feed } from './feed.js';
import { PORTFOLIO } from './portfolio.config.js';
import {
  emphasise,
  esc,
  formatDay,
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

  it('formats a day', () => {
    expect(formatDay('2026-12-05')).toBe('5 Dec 2026');
  });
});

const FEED: Feed = {
  videos: [
    { id: 'aaaaaaaaaaa', title: 'أول <b> فيديو', published: '2026-12-22' },
    { id: 'bbbbbbbbbbb', title: 'Second video', published: '2026-12-21' },
  ],
  github: {
    count: 2,
    stars: 40,
    repos: [
      {
        name: 'PtahCode',
        url: 'https://github.com/Hive-Academy/PtahCode',
        description: 'Agents & tools',
        language: 'TypeScript',
        stars: 37,
        updated: '2026-12',
      },
      {
        name: 'Anubis-MCP',
        url: 'https://github.com/Hive-Academy/Anubis-MCP',
        description: '',
        language: '',
        stars: 0,
        updated: '2025-10',
      },
    ],
  },
};

describe('the rendered page', () => {
  const body = renderBody(siteContent, PORTFOLIO, FEED);
  const head = renderHead(siteContent, PORTFOLIO);

  it('has one h1 and every main section', () => {
    expect(body.match(/<h1[\s>]/g)).toHaveLength(1);
    for (const id of [
      'videos',
      'ptah',
      '2hwa',
      'dar',
      'open-source',
      'work',
      'experience',
      'about',
      'contact',
    ]) {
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

  it('renders every project and role from content', () => {
    for (const project of siteContent.projects)
      expect(body).toContain(esc(project.title.en));
    for (const entry of siteContent.resume)
      expect(body).toContain(esc(entry.company.en));
  });

  it('sells nothing: no consulting, booking or services', () => {
    expect(body + head).not.toMatch(
      /consult|book a|hire|engagement|ProfessionalService/i,
    );
    for (const service of siteContent.services)
      expect(body).not.toContain(esc(service.title.en));
  });

  it('leads to every account, to Ptah and to the videos', () => {
    for (const social of PORTFOLIO.socials)
      expect(body).toContain(`href="${esc(social.href)}"`);
    for (const video of FEED.videos)
      expect(body).toContain(`href="${videoUrl(video)}"`);
    expect(body).toContain('href="https://ptah.live/download"');
  });

  it('links neither 2hwa nor Dar to an address, since neither is public yet', () => {
    for (const id of ['2hwa', 'dar']) {
      const section =
        body.match(
          new RegExp(`<section[^>]*id="${id}"[\\s\\S]*?</section>`),
        )?.[0] ?? '';
      const hosts = [...section.matchAll(/href="https:\/\/([^/"]+)/g)].map(
        (match) => match[1],
      );
      expect(hosts.length).toBeGreaterThan(0);
      for (const host of hosts)
        expect(['www.youtube.com', 'x.com']).toContain(host);
    }
  });

  it('shows the synced videos and projects, escaped', () => {
    expect(body).toContain('أول &lt;b&gt; فيديو');
    expect(body).toContain(
      '<a dir="rtl" href="https://www.youtube.com/watch?v=aaaaaaaaaaa"',
    );
    expect(body).toContain(
      '<a dir="ltr" href="https://www.youtube.com/watch?v=bbbbbbbbbbb"',
    );
    expect(body).toContain('src="/feed/aaaaaaaaaaa.jpg"');
    expect(body).toContain('Agents &amp; tools');
    // No description on GitHub: the note stands in.
    expect(body).toContain(esc(PORTFOLIO.openSource.notes['Anubis-MCP']));
  });

  it('still makes a whole page when there is nothing synced', () => {
    const empty = renderBody(siteContent, PORTFOLIO, {
      videos: [],
      github: { repos: [], count: 0, stars: 0 },
    });
    expect(empty).not.toContain('undefined');
    expect(empty).toContain('id="videos"');
    expect(empty).toContain(PORTFOLIO.channel.url);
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

  it('ships the bottom bar hidden, with the newest video and a copy-email button', () => {
    const dock =
      body.match(/<aside class="contact-dock"[\s\S]*?<\/aside>/)?.[0] ?? '';
    expect(dock).toMatch(/aria-label="[^"]+"[^>]* hidden>/);
    expect(dock).toContain(`href="${videoUrl(FEED.videos[0])}"`);
    expect(dock).toMatch(/data-copy-email="[^"@]+@[^"]+"/);
    expect(dock).toContain('Copy email address');
    expect(dock).toContain('role="status"');
  });

  it('keeps a decorative canvas and an empty place for every shape', () => {
    expect(body).toMatch(/<canvas class="code-field" aria-hidden="true"/);
    const stages = [
      ...body.matchAll(/data-stage="(\w+)" aria-hidden="true"><\/div>/g),
    ].map((match) => match[1]);
    expect(stages).toEqual([
      'sphere',
      'play',
      'ankh',
      'cup',
      'house',
      'branch',
      'name',
    ]);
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
    expect(blocks).toHaveLength(1);
    const person = JSON.parse(blocks[0]?.[1] ?? '{}');
    expect(person['@type']).toBe('Person');
    expect(person.name).toBe('Abdallah Khalil');
    expect(person.sameAs).toEqual(PORTFOLIO.socials.map((s) => s.href));
  });
});

describe('where the code symbols are between two shapes', () => {
  const centres = [500, 1500, 6000];
  const at = (middle: number): number => positionBetween(centres, middle, 900);

  it('rests on a shape while it is in the middle of the screen', () => {
    expect(at(0)).toBe(0);
    expect(at(500)).toBe(0);
    expect(at(1500)).toBe(1);
    expect(at(6000)).toBe(2);
    expect(at(9000)).toBe(2);
  });

  it('moves on without going back, and waits loose in a long section', () => {
    let last = 0;
    for (let y = 0; y <= 6000; y += 25) {
      expect(at(y)).toBeGreaterThanOrEqual(last);
      last = at(y);
    }
    expect(at(3700)).toBe(1.5);
  });
});
