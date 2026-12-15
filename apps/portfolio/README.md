# apps/portfolio: the professional site

The site published at <https://abdallah-khalil.github.io/>. A single static page, rendered at
build time from `content/*.json`, with no 3D, no framework and about 1 KB of JavaScript (the
mobile menu). It works fully with JavaScript off.

```bash
npx nx serve portfolio      # http://localhost:4300
npx nx run portfolio:build  # apps/portfolio/dist
npx nx run-many -t lint typecheck test -p portfolio
```

## What lives where

| File                      | What to edit there                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------- |
| `content/*.json`          | The facts: bio, experience, projects, services, skills and links. Shared with `apps/web`.           |
| `src/portfolio.config.ts` | Positioning copy, proof figures, ways to work together, the engagement steps, and the booking link. |
| `src/render.ts`           | The page's markup. Every content value is escaped.                                                  |
| `src/styles.css`          | The whole design: colours (light and dark), type, layout.                                           |
| `public/og-image.png`     | The social preview image (1200×630).                                                                |

Only the first paragraph of `profile.bio`, and the services' `title`, `description` and `tags`, are
used. The playful fields (`menuName`, `price`, `quip`, and the later bio paragraphs) belong to the
3D site and are left out here.

## Booking link

`bookingUrl` in `src/portfolio.config.ts` is `null`, so every "Book a consultation" button opens an
email to the owner with the subject "Consultation call". Paste a scheduling link (Cal.com,
Calendly, SavvyCal) there and every booking button uses it instead.

## SEO

`src/render.ts` writes the title, description, canonical URL, Open Graph and Twitter tags, and
two JSON-LD blocks (`Person` and `ProfessionalService`). `public/robots.txt` and
`public/sitemap.xml` point at the live address. Set `SITE_URL` at build time for another domain.

## Deploy

`.github/workflows/deploy-pages.yml` builds this app and publishes `apps/portfolio/dist`. The
build carries the same Content Security Policy as `apps/web` (`tools/deploy/csp.ts`), and
`npm run deploy:prepare -- --dist apps/portfolio/dist` adds `404.html` and `.nojekyll`.
