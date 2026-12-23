import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { keyIn, pagesIn, payload } from './indexnow.mjs';

const SITE = 'https://example.github.io/';
const KEY = 'a'.repeat(32);

describe('IndexNow', () => {
  it('finds the one key among the public files', () => {
    expect(keyIn(['favicon.svg', `${KEY}.txt`, 'llms.txt'])).toBe(KEY);
    expect(() => keyIn(['llms.txt'])).toThrow('found 0');
    expect(() => keyIn([`${KEY}.txt`, `${'b'.repeat(32)}.txt`])).toThrow(
      'found 2',
    );
  });

  it('has a key file whose text is its name', async () => {
    const folder = new URL('../../apps/portfolio/public/', import.meta.url);
    const key = keyIn(readdirSync(folder));
    const { readFileSync } = await import('node:fs');
    expect(readFileSync(new URL(`${key}.txt`, folder), 'utf8')).toBe(key);
  });

  it('reads the pages of its own site only', () => {
    expect(
      pagesIn(
        `<loc>${SITE}</loc><loc>${SITE}ar/</loc><loc>https://other.example/</loc>`,
        SITE,
      ),
    ).toEqual([SITE, `${SITE}ar/`]);
  });

  it('sends the host, the key and where the key is', () => {
    expect(payload(SITE, KEY, [SITE])).toEqual({
      host: 'example.github.io',
      key: KEY,
      keyLocation: `${SITE}${KEY}.txt`,
      urlList: [SITE],
    });
  });
});
