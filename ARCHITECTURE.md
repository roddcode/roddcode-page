# Architecture

A static Astro site in two languages. No framework runtime, no server code. [DESIGN.md](DESIGN.md) covers how it looks.

## Routes

| Spanish                 | English                         | Component                                           |
| ----------------------- | ------------------------------- | --------------------------------------------------- |
| `/`                     | `/en`                           | `HomePage.astro`                                    |
| `/work`                 | `/en/work`                      | `WorkPage.astro`                                    |
| `/work/<slug>`          | `/en/work/<slug>`               | `CasePage.astro`                                    |
| `/writing`              | `/en/writing`                   | `Archive.astro`                                     |
| `/writing/<slug>`       | `/en/writing/<slug>`            | `Reader.astro`                                      |
| `/privacy`, `/security` | `/en/privacy`, `/en/security`   | `Legal.astro`, with the text in `src/data/legal.ts` |
| `/404`                  | any missing address under `/en` | `src/pages/404.astro`, one file with both languages |

Page files only choose a locale. `layouts/Site.astro` owns the head, header, language switch and day or night mode. `src/lib/writing.ts` pairs English MDX in `src/content/writing` with full Spanish editions in `src/content/escritos` by filename. Add both files together. English frontmatter owns dates and themes. Both editions supply a title and summary. There are two feeds with complete articles: `/feed.xml` in English, the address readers already follow, and `/feed-es.xml`. `/system` shows the design system and exists only in `pnpm dev`; `astro.config.mjs` injects it.

## Where things live

| Need                                            | Place                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------ |
| Interface text, both languages                  | `src/data/pages.ts`                                                            |
| Entries on the work page                        | `src/data/work.ts`                                                             |
| Role, scope and stack of each case              | `src/data/portfolio/projects.ts`                                               |
| The story of each case                          | `src/content/work/<locale>/<slug>.mdx`                                         |
| Contact links and localized PDF paths (`cvFor`) | `src/data/site.ts`                                                             |
| Interactive pieces                              | `src/components/work/`                                                         |
| Tokens, then controls                           | `src/styles/tokens.css`, `src/styles/controls.css`                             |
| Pictures shown when a link is shared            | `src/system/Social.astro`, photographed by `pnpm social` into `public/social/` |
| Markdown copies and what each piece says there  | `src/lib/markdown.ts`                                                          |
| Canvas and motion                               | `src/scripts/`                                                                 |
| Things to touch inside articles                 | `src/scripts/plays.js` and their components                                    |
| Follow-up measurements of the race              | `experiments/booking-race/answers.mjs`                                         |
| Booking race and eval figures                   | `experiments/booking-race/`, `src/data/evidence.ts`                            |
| Text of both resumes                            | `scripts/cv.mjs`, which writes the PDFs in `public/`                           |

## Scripts

`dither.js` holds the shared matrix, inks and frame loop. `sky.js`, `appointment.js`, `replicas.js` and `horizon.js` each own one part of the page, and `home.js` composes them. `hour.js` knows when it is 10:30 in Lima and tells each of them; `eclipse.js` draws that minute and is only requested during it. `demos.js` loads the demos and GSAP once the page is quiet, because they sit below the first screen. Case pages load only the pieces they show. Scripts read their strings from the `#live` JSON block that `Site.astro` prints, so no visible text is written in a script. `theme.js` announces a mode change with a `sky` event, and each canvas redraws.

GSAP handles the sequences. Layout, hover and focus are plain CSS.

## Libraries

Versions live in `package.json`. Before adding one, check that the platform or an entry here does not already do it.

| Library                                    | What it does here                                                   | If it went away                                   |
| ------------------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------- |
| `astro`                                    | Routes, content collections, images, static build                   | The site                                          |
| `@astrojs/mdx`                             | Articles and cases with interactive pieces inside                   | Rewrite 18 texts in two languages                 |
| `@astrojs/sitemap`                         | Sitemap with both languages                                         | A short script                                    |
| `@astrojs/rss`                             | `/feed.xml`                                                         | A short script                                    |
| `astro-expressive-code`                    | Code blocks for night and day                                       | Astro's own Shiki, without the frames             |
| `gsap`                                     | Sequences in `home`, `appointment`, `replicas`, `horizon`           | Web Animations, with more code to interrupt them  |
| `@fontsource*`                             | Host Grotesk and Departure Mono from our own origin                 | Font files in `public/`                           |
| `marked`                                   | Turns the Markdown copies into the HTML of the feeds, at build time | Feeds with summaries only                         |
| `stylelint`                                | Spacing, type, radii and colors come from tokens                    | The system drifts again: 36 spacings had piled up |
| `@playwright/test`, `@axe-core/playwright` | Browser tests and accessibility rules                               | Overlaps reach the reader, as one did             |
| `oxlint`, `prettier`, `@astrojs/check`     | Lint, format and types in `pnpm verify`                             | Development only                                  |

Tailwind was removed on 27 Dec 2026: only the image fixture used it. React Bits, Kokonut UI and similar catalogs are references for behavior. Their components need React, so their ideas are rebuilt here in canvas and CSS.

## Security and data

- No server code, accounts, forms, analytics or third-party requests. A browser test fails if a page asks another domain for anything.
- `src/lib/lock-scripts.mjs` runs after the build and writes, in each page, the fingerprints of its own inline scripts. The general policy and the other headers are in `vercel.json`.
- The browser keeps three things: the `lang` cookie and `modo` and `cielo` in local storage. Adding a fourth breaks a test until the privacy page names it.
- `public/.well-known/security.txt` expires once a year. A test fails a month before.
- The live site used Umami. It was left out on 27 Dec 2026 to expose as little as possible. The cost is not knowing how many people visit.

## Speed

Measured on 27 Dec 2026 against the local build. Numbers from a real phone and the public address are still missing.

| Page     | Weight | Lighthouse, phone                        | Lighthouse, desktop               |
| -------- | ------ | ---------------------------------------- | --------------------------------- |
| Home     | 109 KB | 84 to 97 in speed; 100 in the other four | 74 to 99, same machine under load |
| A case   | 105 KB | 100 in all five                          | 100 in all five                   |
| An essay | 51 KB  | 100 in all five                          | 100 in all five                   |

The home page varies because it computes its sky when it opens. A single Lighthouse run on a busy machine says little, so compare two builds taking turns. That is how the last change was measured, with the median of nine visits and a processor slowed four times:

| Blocked time on a phone | Before  | After  |
| ----------------------- | ------- | ------ |
| Night, the default      | 1271 ms | 545 ms |
| Day                     | 672 ms  | 179 ms |

What keeps it light: styles travel inside each page, the footer sky loads when the page is quiet, phones compute fewer samples behind the same dots, and the night table is not built by day. `pnpm test:browser` fails if a page passes its weight limit. Next candidate: build the night sky in steps, so no single task passes 50 ms.

## Readers that are not people

| Choice                                               | Status             | Why                                                                                                                                                                           |
| ---------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Static HTML with real headings, tables and text      | Yes                | It serves everyone, and [Google asks for nothing else](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)                                          |
| `.md` copy of each article and case                  | Yes, at build time | Interactive pieces become text. One source, so it cannot drift                                                                                                                |
| Visible "Markdown" link next to the date             | Yes                | Useful to paste a text in an assistant. One word, no script                                                                                                                   |
| `/llms.txt`                                          | Yes, generated     | Costs nothing to keep. [Agents read it, crawlers mostly do not](https://www.bydefault.so/blog/llms-txt), and [97% of files go unread](https://ahrefs.com/blog/llmstxt-study/) |
| A switch that turns the whole site into an "AI view" | No                 | A second interface to maintain for visitors who never press buttons                                                                                                           |
| "Open in ChatGPT" buttons                            | No                 | Ties a personal page to products and adds noise                                                                                                                               |
| Markdown by `Accept` header at the same address      | Later              | [Vercel documents it](https://vercel.com/blog/making-agent-friendly-pages-with-content-negotiation), but it needs a preview deployment to test                                |
| Structured data, `src/lib/facts.ts`                  | Yes                | Names the person, the articles and where each page belongs. Google uses it to understand a page, not to rank it, so it only repeats what the page shows                       |
| Web app manifest                                     | No                 | Nobody installs a portfolio. The phone icon works without it                                                                                                                  |
| Extra crawler rules in `robots.txt`                  | No, all allowed    | The goal is to be found and quoted                                                                                                                                            |

A new interactive piece needs its sentence in `src/lib/markdown.ts`; the build fails without it. `vercel.json` marks `.md` files as `noindex` so they do not compete with their page.

## Common changes

- **Add an article:** write the English file in `writing`, the Spanish one in `escritos`, its drawing in `glyph.js` and its place in `PATH`, in `src/lib/writing.ts`. Then run `pnpm social`. Tests fail if one is missing.
- **Schedule an article:** give it a future `date`. It comes out that day at 10:00 in Lima: until then no page, feed or list names it, and `.github/workflows/publish.yml` asks for a new build when its hour comes. `pnpm dev` shows it already, and `SITE_DATE=2027-02-01 pnpm build` makes the site of that day. The file itself is readable in this public repository from the moment it is pushed.
- **Add a project:** add one entry to `src/data/work.ts`. Use `note` for a line, `link` for an external source, `case` for a full page. A case also needs a drawing in `src/scripts/glyph.js`.
- **Turn it into a case:** add it to `projects.ts` as `published`, write both MDX files with the same slug, and add its title in `CasePage.astro`.
- **Change the icon:** edit a grid in `scripts/icons.mjs` and run `pnpm icons`. It writes both tab icons, the `.ico` that search results use and the one for phones.
- **Refresh the share pictures:** with `pnpm dev` open, run `pnpm social`. Do it after adding a page or changing a title or a drawing. A test fails when a page has no picture; it cannot tell when one is out of date.
- **Change a text:** edit both locales in `pages.ts`. The English object is typed against the Spanish one, so a missing key fails the build.

## Checks

`pnpm verify` lints, checks formatting and types, and builds. `node --test "tests/*.test.mjs"` then reads `dist/`: translations, canonicals, internal links and anchors, redirects, content inventory and the asset pipeline. `pnpm test:browser` opens the same build in Chrome and measures what DESIGN.md promises. It needs Chrome installed and reuses a running `pnpm preview`. CI runs all three.
