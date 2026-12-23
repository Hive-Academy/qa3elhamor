# apps/portfolio: Abdallah's own site

The site published at <https://abdallah-khalil.github.io/>: who he is, what he makes and where to
follow him. It sells nothing. A single static page, rendered at build time from `content/*.json`,
`src/portfolio.config.ts` and the synced feed, with no framework. It works fully with JavaScript
off.

```bash
npx nx serve portfolio      # http://localhost:4300
npx nx run portfolio:build  # apps/portfolio/dist
npx nx run-many -t lint typecheck test -p portfolio
```

## What lives where

| File                      | What to edit there                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `src/portfolio.config.ts` | The words, buttons and links: headline, YouTube, Ptah, 2hwa, Dar, social accounts.         |
| `content/*.json`          | The facts: bio, experience, projects and skills. Shared with `apps/web`.                   |
| `public/feed/`            | The last synced videos and projects. Written by `tools/feed/refresh.mjs`, not by hand.     |
| `src/render.ts`           | The page's markup. Every content value is escaped.                                         |
| `src/styles.css`          | The whole design: colours (light and dark), type, layout.                                  |
| `src/code-field.ts`       | The code symbols behind the page: when they gather, where they wait, how they move.        |
| `src/code-shapes.ts`      | The shapes they gather into. A new one is a short drawing plus `stage('…')` in the markup. |
| `public/og-image.png`     | The social preview image (1200×630).                                                       |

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

## SEO

`src/render.ts` writes the title, description, canonical URL, Open Graph and Twitter tags, and
a JSON-LD block (`Person`, with every social account). `public/robots.txt` and
`public/sitemap.xml` point at the live address. Set `SITE_URL` at build time for another domain.

## Deploy

`.github/workflows/deploy-pages.yml` builds this app and publishes `apps/portfolio/dist`. The
build carries the same Content Security Policy as `apps/web` (`tools/deploy/csp.ts`), and
`npm run deploy:prepare -- --dist apps/portfolio/dist` adds `404.html` and `.nojekyll`.
