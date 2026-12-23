/**
 * Reads the public feeds the portfolio shows: the newest videos of a YouTube channel (its RSS
 * feed) and the public repositories of a GitHub organisation (the REST API). No key and no
 * account is needed for either. Pure parsing lives here, so it is tested without a network;
 * `refresh.mjs` does the fetching and writes the files.
 */

export const YOUTUBE_CHANNEL_ID = 'UCtnYsJHYvQASKSBO2vfCdRg';
export const GITHUB_ORG = 'Hive-Academy';
/** Public repositories that are not projects: this site, and the organisation's own settings. */
const NOT_PROJECTS = new Set(['qa3elhamor', '.github']);
export const MAX_VIDEOS = 6;
export const MAX_REPOS = 9;

/**
 * The channel's long videos only (`UULF` + the channel id without `UC`), then the whole channel
 * as the fallback, where Shorts are told apart by their address.
 */
export const youtubeFeedUrls = (channelId) => [
  `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${channelId.slice(2)}`,
  `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
];

export const githubReposUrl = (org) =>
  `https://api.github.com/orgs/${org}/repos?type=public&sort=pushed&per_page=100`;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export const decodeXml = (value) =>
  value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, name) => {
    if (name[0] !== '#') return ENTITIES[name] ?? whole;
    const code =
      name[1].toLowerCase() === 'x'
        ? parseInt(name.slice(2), 16)
        : Number(name.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

const tag = (xml, name) =>
  new RegExp(`<${name}(?:\\s[^>]*)?>([^<]*)</${name}>`).exec(xml)?.[1];

/** The videos in a YouTube RSS feed, newest first, without Shorts. Throws when there are none. */
export const parseVideos = (xml, max = MAX_VIDEOS) => {
  const videos = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, entry]) => ({
      id: tag(entry, 'yt:videoId') ?? '',
      title: decodeXml(tag(entry, 'title') ?? '').trim(),
      published: (tag(entry, 'published') ?? '').slice(0, 10),
      short: /<link[^>]+href="[^"]*\/shorts\//.test(entry),
    }))
    .filter(
      (video) =>
        /^[\w-]{11}$/.test(video.id) &&
        /^\d{4}-\d{2}-\d{2}$/.test(video.published) &&
        video.title !== '' &&
        !video.short,
    )
    .sort((a, b) => b.published.localeCompare(a.published))
    .slice(0, max)
    .map(({ id, title, published }) => ({ id, title, published }));
  if (videos.length === 0) throw new Error('the YouTube feed has no videos');
  return videos;
};

/**
 * The organisation's own public projects: most starred first, with the three most recently
 * updated always kept, so a new project shows up before it has any stars. `updated` is only a
 * month, so a push does not count as a change to the page.
 */
export const parseRepos = (list, max = MAX_REPOS) => {
  const own = list.filter(
    (repo) =>
      !repo.private &&
      !repo.fork &&
      !repo.archived &&
      !repo.disabled &&
      !NOT_PROJECTS.has(repo.name),
  );
  const recent = [...own]
    .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at))
    .slice(0, 3);
  const starred = [...own].sort(
    (a, b) =>
      b.stargazers_count - a.stargazers_count ||
      b.pushed_at.localeCompare(a.pushed_at),
  );
  const picked = new Set([...new Set([...recent, ...starred])].slice(0, max));
  const repos = starred
    .filter((repo) => picked.has(repo))
    .map((repo) => ({
      name: repo.name,
      url: repo.html_url,
      description: (repo.description ?? '').trim(),
      language: repo.language ?? '',
      stars: repo.stargazers_count,
      updated: repo.pushed_at.slice(0, 7),
    }))
    .filter((repo) => repo.url.startsWith('https://github.com/'));
  if (repos.length === 0) throw new Error('GitHub returned no public projects');
  return {
    repos,
    count: own.length,
    stars: own.reduce((sum, repo) => sum + repo.stargazers_count, 0),
  };
};

/** True when both hold the same videos and projects, whatever commit they were built from. */
export const sameFeed = (a, b) =>
  JSON.stringify([a?.videos, a?.github]) ===
  JSON.stringify([b?.videos, b?.github]);
