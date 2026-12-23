/**
 * Refreshes the portfolio's feed before a build: apps/portfolio/public/feed/feed.json and the
 * video pictures beside it. Plain Node, no packages, no keys.
 *
 *   node tools/feed/refresh.mjs                       fetch, or keep the committed copy
 *   node tools/feed/refresh.mjs --live <feed.json>    also compare with the published feed
 *
 * Each source stands alone. When one can't be reached, its last good copy is used: the published
 * one with `--live`, otherwise the committed one. A run never empties a section and never fails
 * the build. In GitHub Actions it writes `changed=true|false` (against the published feed).
 */
import { appendFileSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  GITHUB_ORG,
  YOUTUBE_CHANNEL_ID,
  githubReposUrl,
  parseRepos,
  parseVideos,
  sameFeed,
  youtubeFeedUrls,
} from './feed.mjs';

const OUT = new URL('../../apps/portfolio/public/feed/', import.meta.url);
const FEED = new URL('feed.json', OUT);
const liveUrl = process.argv.includes('--live')
  ? process.argv[process.argv.indexOf('--live') + 1]
  : undefined;

const get = async (url, headers = {}) => {
  let problem;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) await new Promise((done) => setTimeout(done, 2000));
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': 'portfolio-feed', ...headers },
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) return response;
      problem = new Error(`${url} answered ${response.status}`);
      if (response.status === 404) break;
    } catch (error) {
      problem = error;
    }
  }
  throw problem;
};

/** The first address that answers with something `read` accepts. */
const firstOf = async (urls, read) => {
  let problem;
  for (const url of urls) {
    try {
      return await read(await get(url));
    } catch (error) {
      problem = error;
    }
  }
  throw problem;
};

const readPicture = async (response) => {
  const bytes = Buffer.from(await response.arrayBuffer());
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  if (!isJpeg) throw new Error(`${response.url} is not a JPEG`);
  return bytes;
};

const youtubePictures = (id, large) =>
  [...(large ? ['maxresdefault'] : []), 'hq720', 'sddefault', 'hqdefault'].map(
    (size) => `https://i.ytimg.com/vi/${id}/${size}.jpg`,
  );

const warn = (message) => console.log(`::warning title=Feed::${message}`);

const committed = JSON.parse(await readFile(FEED, 'utf8'));
let live;
if (liveUrl !== undefined) {
  try {
    live = await (await get(liveUrl)).json();
  } catch (error) {
    warn(`the published feed could not be read (${error.message})`);
  }
}
const last = live ?? committed;

let videos = last.videos;
let pictures;
try {
  videos = await firstOf(
    youtubeFeedUrls(YOUTUBE_CHANNEL_ID),
    async (response) => parseVideos(await response.text()),
  );
  pictures = await Promise.all(
    videos.map((video, index) =>
      firstOf(youtubePictures(video.id, index === 0), readPicture),
    ),
  );
  console.log(
    `YouTube: ${videos.length} videos, newest ${videos[0].published}`,
  );
} catch (error) {
  warn(`YouTube was not reachable, keeping the last videos (${error.message})`);
  videos = last.videos;
  pictures = undefined;
  if (live !== undefined) {
    // The published pictures belong to the published list.
    try {
      pictures = await Promise.all(
        videos.map((video) =>
          firstOf([new URL(`${video.id}.jpg`, liveUrl).href], readPicture),
        ),
      );
    } catch {
      videos = committed.videos;
    }
  }
}

let github = last.github;
try {
  const token = process.env.GITHUB_TOKEN;
  const response = await get(
    githubReposUrl(GITHUB_ORG),
    token ? { authorization: `Bearer ${token}` } : {},
  );
  github = parseRepos(await response.json());
  console.log(`GitHub: ${github.count} projects, ${github.stars} stars`);
} catch (error) {
  warn(
    `GitHub was not reachable, keeping the last projects (${error.message})`,
  );
}

const feed = {
  // The commit this page is built from. The scheduled refresh rebuilds the same one.
  commit: process.env.SITE_COMMIT ?? committed.commit ?? '',
  videos,
  github,
};
const changed = live === undefined || !sameFeed(feed, live);

await mkdir(OUT, { recursive: true });
if (pictures !== undefined) {
  for (const file of await readdir(OUT)) {
    if (file.endsWith('.jpg')) await rm(new URL(file, OUT));
  }
  await Promise.all(
    videos.map((video, index) =>
      writeFile(new URL(`${video.id}.jpg`, OUT), pictures[index]),
    ),
  );
}
await writeFile(FEED, `${JSON.stringify(feed, null, 2)}\n`);

console.log(`${fileURLToPath(FEED)} written, changed: ${changed}`);
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
}
