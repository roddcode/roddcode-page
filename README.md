# roddcode.com

The personal site of Alejandro Alvarado, Backend & AI Engineer in Lima. Work, articles and three case studies you can operate, in Spanish and English.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-night.jpg">
  <img src="docs/images/home-day.jpg" alt="Home page: a short introduction next to a dotted Earth by day, or a dotted black hole by night">
</picture>

It is live at [roddcode.com](https://www.roddcode.com).

## If you are reviewing the engineer

| Question                                           | Where to look                                                                        |
| -------------------------------------------------- | ------------------------------------------------------------------------------------ |
| How do two people not get the same appointment?    | [The booking race](experiments/booking-race): five ways, measured on PostgreSQL      |
| Where do the agent's evaluation figures come from? | [`evidence.ts`](src/data/evidence.ts), copied from the private product's own reports |
| What is checked before anything goes live?         | [Browser tests](tests/browser/system.spec.mjs) and [CI](.github/workflows/ci.yml)    |
| How does one matrix draw the whole site?           | [`dither.js`](src/scripts/dither.js)                                                 |

The products behind the case studies belong to the companies that paid for them, so their code is not here. The demos reproduce the problem with invented data. The tests check that the published figures match the source files; they do not run the agent again.

## Run it

You need Node 24 and pnpm 11.1.3.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:4321/` for Spanish, `/en` for English and `/system` for every token, control and drawing. `/system` exists only while developing.

## What is worth opening

- **Sixteen numbers draw everything.** One 4 x 4 matrix in [`dither.js`](src/scripts/dither.js) paints the sky, the icons of each article, the sliders and the change from day to night.
- **The demos show the actual problem.** Two patients ask for the same hour, a fee blocks a payment, an outage loses messages. They run in the page, with invented data.
- **Every page has a plain copy.** Add `.md` to any article or case. Interactive pieces become text, and the build fails if one has none.

## Check a change

```sh
pnpm format
pnpm verify
node --test "tests/*.test.mjs"
pnpm test:browser
```

| Command                          | What it protects                                                     |
| -------------------------------- | -------------------------------------------------------------------- |
| `pnpm verify`                    | Lint, design tokens, format, types and build                         |
| `node --test "tests/*.test.mjs"` | Both languages, links, figures and documents against the build       |
| `pnpm test:browser`              | Accessibility, reading, keyboard, overlaps and page weight in Chrome |

The browser tests need Google Chrome and use port 4399.

## Find your way

| Question                                          | Document                           |
| ------------------------------------------------- | ---------------------------------- |
| How should it look, move and sound?               | [DESIGN.md](DESIGN.md)             |
| Where does each thing live, and why this library? | [ARCHITECTURE.md](ARCHITECTURE.md) |
| How is a component built, and which ones exist?   | [Components](docs/components.md)   |

## Credits

Set in Host Grotesk and Departure Mono, both under the SIL Open Font License 1.1. Sequences use GSAP under its [standard license](https://gsap.com/standard-license). The code is MIT; the texts, resumes and pictures are reserved. See [LICENSE](LICENSE).
