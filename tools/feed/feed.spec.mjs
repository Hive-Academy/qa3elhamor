import { describe, expect, it } from 'vitest';
import {
  decodeXml,
  parseRepos,
  parseVideos,
  sameFeed,
  youtubeFeedUrls,
} from './feed.mjs';

const entry = (id, title, published, path = 'watch?v=') => `
 <entry>
  <id>yt:video:${id}</id>
  <yt:videoId>${id}</yt:videoId>
  <title>${title}</title>
  <link rel="alternate" href="https://www.youtube.com/${path}${id}"/>
  <published>${published}T17:00:00+00:00</published>
  <media:group><media:title>${title}</media:title></media:group>
 </entry>`;
const feed = (...entries) =>
  `<feed><title>Channel</title><published>2020-01-01T00:00:00+00:00</published>${entries.join('')}</feed>`;

const repo = (name, stars, pushed, extra = {}) => ({
  name,
  html_url: `https://github.com/o/${name}`,
  description: null,
  language: 'TypeScript',
  stargazers_count: stars,
  pushed_at: `${pushed}T00:00:00Z`,
  ...extra,
});

describe('the YouTube feed', () => {
  it('reads the long videos first, then the whole channel', () => {
    expect(youtubeFeedUrls('UCabc')).toEqual([
      'https://www.youtube.com/feeds/videos.xml?playlist_id=UULFabc',
      'https://www.youtube.com/feeds/videos.xml?channel_id=UCabc',
    ]);
  });

  it('gives the newest videos, decodes titles and leaves Shorts out', () => {
    const videos = parseVideos(
      feed(
        entry('aaaaaaaaaaa', 'قديم', '2026-01-01'),
        entry('bbbbbbbbbbb', 'Q&amp;A &#39;live&#39;', '2026-02-01'),
        entry('ccccccccccc', 'a short', '2026-03-01', 'shorts/'),
      ),
    );
    expect(videos).toEqual([
      { id: 'bbbbbbbbbbb', title: "Q&A 'live'", published: '2026-02-01' },
      { id: 'aaaaaaaaaaa', title: 'قديم', published: '2026-01-01' },
    ]);
  });

  it('refuses an id that is not one, and an empty feed', () => {
    expect(() =>
      parseVideos(feed(entry('../../../etc', 'x', '2026-01-01'))),
    ).toThrow(/no videos/);
    expect(() => parseVideos('<html>sorry</html>')).toThrow(/no videos/);
  });

  it('decodes entities once', () => {
    expect(decodeXml('&amp;lt; &#x41; &nope;')).toBe('&lt; A &nope;');
  });
});

describe('the GitHub list', () => {
  it('sorts by stars, keeps the newest, and drops forks, archives and private ones', () => {
    const { repos, count, stars } = parseRepos(
      [
        repo('old-star', 9, '2020-01-01'),
        repo('mid-star', 5, '2021-01-01'),
        repo('new-a', 0, '2026-03-01'),
        repo('new-b', 0, '2026-02-01'),
        repo('new-c', 0, '2026-01-01'),
        repo('a-fork', 99, '2026-04-01', { fork: true }),
        repo('archived', 99, '2026-04-01', { archived: true }),
        repo('secret', 99, '2026-04-01', { private: true }),
      ],
      4,
    );
    expect(repos.map((r) => r.name)).toEqual([
      'old-star',
      'new-a',
      'new-b',
      'new-c',
    ]);
    expect(repos[0]).toMatchObject({ description: '', updated: '2020-01' });
    expect({ count, stars }).toEqual({ count: 5, stars: 14 });
  });

  it('never returns an empty list', () => {
    expect(() => parseRepos([])).toThrow(/no public projects/);
  });
});

describe('sameFeed', () => {
  it('ignores the commit and sees a new video', () => {
    const a = { commit: '1', videos: [{ id: 'a' }], github: { stars: 1 } };
    expect(sameFeed(a, { ...a, commit: '2' })).toBe(true);
    expect(sameFeed(a, { ...a, videos: [{ id: 'b' }] })).toBe(false);
    expect(sameFeed(a, undefined)).toBe(false);
  });
});
