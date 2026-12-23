/**
 * Tells Bing, Yandex and the other IndexNow engines that the site's pages changed, right after a
 * publish (https://www.indexnow.org). Google doesn't take part; it reads the sitemap.
 *
 *   node tools/seo/indexnow.mjs https://abdallah-khalil.github.io/ [commit]
 *
 * With a commit it first waits until the published feed names it, so the engines never fetch the
 * old page. The key is the file `apps/portfolio/public/<key>.txt`: public by design, it only
 * proves that whoever sends the list can write to the site. Plain Node, no packages.
 */
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const PUBLIC = new URL('../../apps/portfolio/public/', import.meta.url);

/** The one key file in a list of file names. */
export const keyIn = (names) => {
  const keys = names
    .map((name) => /^([a-f0-9]{32})\.txt$/.exec(name)?.[1])
    .filter((key) => key !== undefined);
  if (keys.length !== 1)
    throw new Error(`Expected one IndexNow key file, found ${keys.length}`);
  return keys[0];
};

/** The page addresses in a sitemap, only those under `site`. */
export const pagesIn = (sitemap, site) =>
  [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => match[1].replace(/&amp;/g, '&'))
    .filter((url) => url.startsWith(site));

export const payload = (site, key, urlList) => ({
  host: new URL(site).host,
  key,
  keyLocation: new URL(`${key}.txt`, site).href,
  urlList,
});

const get = (url) =>
  fetch(url, {
    cache: 'no-store',
    headers: { 'user-agent': 'portfolio-indexnow' },
    signal: AbortSignal.timeout(20_000),
  });

const isLive = async (site, commit) => {
  try {
    const response = await get(
      new URL(`feed/feed.json?at=${Date.now()}`, site),
    );
    return response.ok && (await response.json()).commit === commit;
  } catch {
    return false;
  }
};

const main = async ([site, commit]) => {
  if (!site?.startsWith('https://') || !site.endsWith('/'))
    throw new Error(
      'Usage: node tools/seo/indexnow.mjs https://<site>/ [commit]',
    );
  if (commit) {
    const until = Date.now() + 5 * 60_000;
    while (!(await isLive(site, commit))) {
      if (Date.now() > until)
        throw new Error(`${site} did not show ${commit} within 5 minutes`);
      await new Promise((done) => setTimeout(done, 10_000));
    }
  }
  const sitemap = await get(new URL('sitemap.xml', site));
  if (!sitemap.ok) throw new Error(`sitemap.xml answered ${sitemap.status}`);
  const pages = pagesIn(await sitemap.text(), site);
  if (pages.length === 0) throw new Error('sitemap.xml lists no pages');
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload(site, keyIn(readdirSync(PUBLIC)), pages)),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`IndexNow answered ${response.status}`);
  console.log(`IndexNow took ${pages.length} pages (${response.status}).`);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv.slice(2)).catch((error) => {
    console.log(`::warning title=IndexNow::${error.message}`);
    process.exitCode = 1;
  });
}
