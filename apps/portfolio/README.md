# apps/portfolio: Abdallah's own site

The site published at <https://abdallah-khalil.github.io/>: who he is, what he makes and where to
follow him. It sells nothing. Two static pages, English at `/` and Arabic at `/ar/`, rendered at
build time from `content/*.json`, the two config files and the synced feed, with no framework. They
work fully with JavaScript off.

```bash
npx nx serve portfolio      # http://localhost:4300 and http://localhost:4300/ar/
npx nx run portfolio:build  # apps/portfolio/dist
npx nx run-many -t lint typecheck test -p portfolio
```

## What lives where

| File                      | What to edit there                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `src/portfolio.config.ts` | The English words, and every button and link: YouTube, Ptah, 2hwa, Dar, social accounts.   |
| `src/portfolio.ar.ts`     | The Arabic words. The links come from the file above.                                      |
| `content/*.json`          | The facts, in both languages: bio, experience, projects, skills. Shared with `apps/web`.   |
| `public/feed/`            | The last synced videos and projects. Written by `tools/feed/refresh.mjs`, not by hand.     |
| `src/render.ts`           | The markup of both pages. Every content value is escaped.                                  |
| `src/head.ts`             | What search engines, AI assistants and link previews read. See SEO below.                  |
| `src/discovery.ts`        | `robots.txt`, `sitemap.xml` and `llms.txt`, written on every build.                        |
| `src/styles.css`          | The whole design: colours (light and dark), type, layout, and the right-to-left page.      |
| `src/code-field.ts`       | The code symbols behind the page: when they gather, where they wait, how they move.        |
| `src/code-shapes.ts`      | The shapes they gather into. A new one is a short drawing plus `stage('…')` in the markup. |
| `public/og-image*.jpg`    | The cards shown when a link is shared (1200×630), one per language.                        |

A new sentence goes in both config files. The tests check that the two pages have the same sections
and links, and that no English sentence is left on the Arabic one.

Only the first paragraph of `profile.bio` is used. The playful fields (`menuName`, `price`, `quip`,
and the later bio paragraphs) and `services.json` belong to the 3D site and are left out here.

When 2hwa or Dar opens, put its address in that product's `actions` in `src/portfolio.config.ts`
(a test keeps both without an address until then).

## The synced feed

`tools/feed/refresh.mjs` reads the newest six videos from the channel's public RSS feed (no Shorts)
and the public projects of the GitHub organisation, with no key and no account. The pictures are
copied to the site, so visitors load nothing from YouTube.

The deploy workflow runs it before every publish, and every six hours on its own. The scheduled run
rebuilds the commit that is already published, and only when there is something new, so merging to
`main` never publishes by itself. If YouTube or GitHub can't be reached, the last good copy stays.

GitHub switches off scheduled runs in a public repository after 60 days without a commit. It sends
an email first, and one click in the Actions tab turns them back on.

A repository with no description on GitHub shows only its name. Write one there and it appears here
on the next sync, or add a line to `openSource.notes` in `src/portfolio.config.ts`.

## SEO, AI assistants and sharing cards

`src/head.ts` writes, per language: title and description, canonical address, `hreflang` links
between the two pages, Open Graph and X cards, and one JSON-LD graph (the site, the page, the
person with every account and both spellings of the Arabic name, Ptah, and the questions). It never
says anything the page doesn't show.

`robots.txt` lets everyone in, `sitemap.xml` lists both pages with the day of the build, and
`llms.txt` is the site in plain text for AI assistants, with the newest videos.

After each publish, `tools/seo/indexnow.mjs` tells Bing and the other IndexNow engines. Its key is
the 32-character `.txt` file in `public/`; it is public by design and has to stay there.

Google Search Console gives a verification code (choose "HTML tag"). Put the `content` value in
`verification.google` in `src/portfolio.config.ts` and publish; it has to stay there afterwards.
Bing Webmaster Tools can import the site from Search Console, or takes `verification.bing`.

Set `SITE_URL` at build time for another domain.

## Deploy

`.github/workflows/deploy-pages.yml` builds this app and publishes `apps/portfolio/dist`. The
build carries the same Content Security Policy as `apps/web` (`tools/deploy/csp.ts`), and
`npm run deploy:prepare -- --dist apps/portfolio/dist` adds `404.html` and `.nojekyll`.
