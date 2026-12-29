# Design

How the site looks, moves and speaks. Tokens live in `src/styles/tokens.css`; this file explains the choices behind them. Run `pnpm dev` and open `/system` to see every token, control, piece and drawing with the real code. That page is never built. If this file and the CSS disagree, the CSS is what ships, so fix one of them.

## Idea

This is a personal page. A visitor should know who Alejandro is, what he built and how to reach him in one screen of plain text and three projects. Everything else is a reward for staying.

One rule draws everything: a 4 x 4 ordered-dither matrix. The sky, the SoffIA slot, the fare bar, the reveal of each replica and the horizon all read the same 16 numbers from `src/scripts/dither.js`. At night the site is a black hole. By day it is the Earth.

The illustration must explain something or mark an arrival. If a dithered effect does neither, remove it.

## Priorities

1. Someone who hires can find role, companies, CV and contact without scrolling far.
2. The three projects make sense without touching anything.
3. Demos and hidden details reward people who stay. They never hold required information.

## Tokens

| Token         | Night     | Day       | Use                                        |
| ------------- | --------- | --------- | ------------------------------------------ |
| `--bg`        | `#131118` | `#f4f8fb` | Page                                       |
| `--fg`        | `#f3f2ed` | `#101a21` | Text                                       |
| `--dim`       | `#b3aeb9` | `#52616b` | Secondary text                             |
| `--line`      | `#3d3847` | `#d5dfe6` | Rules and frames                           |
| `--card`      | `#1a1720` | `#f4f8fb` | Demos and glances                          |
| `--lift`      | `#221f2a` | `#e8eff4` | Raised surfaces                            |
| `--accent`    | `#f591ca` | `#0b6a99` | One primary action per view, current state |
| `--on-accent` | `#1c0c22` | `#fbfdff` | Text on the accent                         |
| `--dot`       | `#7d7686` | `#7c8a93` | Unlit pixels of a control                  |

Contrast: text and secondary text pass 4.5:1 on the page. `--dot` passes 3:1 and is only for parts of a control.

**Why pink and blue.** The accent is the light of the sky you are under. At night it is the disk of the black hole; by day, the ocean. Disks are usually painted orange, so pink keeps this one its own. The Moon keeps the only pink of the day.

**The page is not the darkest thing.** The night used to sit on `#0b0a0e`. Text was easy to read, but raised surfaces were at 1.05:1 against the page and frames at 1.33:1, so everything looked like one black sheet. Now there are three steps, page, card and raised, and frames reach 1.6:1. Only the inside of the black hole is darker, `#08070b`, and that is why it reads as a hole.

**The last screen closes around the words.** At night they stand inside the ring. By day the Earth goes on at both sides of their column and thins out before it reaches them. The words always have a plain ground.

**Air instead of paper.** The day used to sit on warm cream, with violet text left over from an older accent. Three unrelated hues, on the background most generated sites share. Measured in OKLCH, the neutrals now follow one hue per sky: near 300 at night and 239 by day, the hue of the ocean accent. Only the night text stays slightly warm, like starlight. Screens with the P3 gamut get a richer accent of the same hue.

Canvas inks are separate: pink at night, ocean blue by day, plus land, cloud, sun and moon tones for the Earth.

| Group   | Tokens                                                  | Rule                                                                                      |
| ------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Shape   | `--r-1` `--r-2` `--r-3` `--cell`                        | 4px for marks, 8px for buttons and rows, 12px for frames, 4px pixels                      |
| Space   | `--s-0` to `--s-9`, `--gutter`, `--column`, `--chapter` | 2, 4, 8, 12, 16, 24, 32, 48, 64 and 96px. Page sides, columns and sections have their own |
| Measure | `--measure` `--measure-read`                            | 34 times the text size, near 70 letters per line                                          |
| Motion  | `--ease` `--fast` `--calm`                              | One curve, 0.18s for feedback, 0.3s for something that opens                              |
| Layers  | `--z-rail` `--z-header` `--z-skip`                      | Only for things above the page. Content never needs a z-index                             |

**Round or square.** Surfaces that hold content are round. Anything drawn with pixels is square: ranges, meters, marks, bullets. A round browser control next to a dotted drawing is a bug. The product replicas are the exception, because they copy another interface.

## Type

- **Host Grotesk** for everything that is read. `--t-1` page title (50px at most), `--t-2` section or project, `--t-3` item, 17px body. `--small` is 15px and is the floor outside product replicas.
- **Departure Mono** only for values a machine would print: times, amounts, commands, operation names.
- Two-line titles at most on desktop. Body text stays under `--measure`.
- Six sizes: `--t-1`, `--t-2`, `--t-3`, `--read`, `--body` and `--small`. If a text seems to need another, change its role.

## Layout

- 1080px column, `--gutter` at the sides, `--chapter` between sections. On the home page a project is one row: text on the left, one small demo on the right.
- The header stays visible while reading. Keep anchor targets and keyboard focus below it. The first link bypasses navigation.
- In a case, each title sits on the left third and its text on the right. Wide pieces use both. Nothing sticky lives inside those columns, so nothing can end up on top of a piece.
- Frames only around things you can operate.

## Components

[docs/components.md](docs/components.md) is the standard for building one and the reference for each. This table only sums up the shared controls.

| Component           | Use it for                                | States                                                   |
| ------------------- | ----------------------------------------- | -------------------------------------------------------- |
| `Rail.astro`        | Sections of a page with three or more     | unread, read, current with progress, open, closed by Esc |
| `Range.astro`       | Any continuous value                      | rest, hover, drag, focus, forced colors                  |
| `PixelIcon.astro`   | Icons, drawn as rows of characters        | none                                                     |
| `.btn` `.btn.solid` | An action; one solid per view             | rest, hover, press, focus, disabled                      |
| `.go`               | A link that stands alone                  | rest, hover, focus                                       |
| `.modes`            | Two to four versions of the same piece    | pressed or not                                           |
| `.trail` `.edge`    | The hover light, for lists and for frames | see Microinteractions                                    |
| `Glyph.astro`       | The drawing of a case or article          | plays once, or follows its link                          |
| `Note.astro`        | An aside in an article                    | margin on wide screens, under the line on narrow ones    |

**Rail.** Five pixels per section in the page margin. It opens the names on hover or keyboard focus and closes when one is chosen. It lives in the gutter, from 901px up. An earlier version stayed in the text column and covered the demos; do not bring it back.

**Range.** A native `input`, so keyboard, touch and screen readers work as usual. Only its track is a canvas: dots get denser to the right, and those under the value light up.

## Reading

Three kinds of writing, set in the front matter as `kind`:

- **Essay:** thinks aloud about one idea. It may end in a question.
- **Story:** something that happened, told in order, with what it left behind.
- **Technical:** one mechanism, with code, and a measurement when there is one. In the front matter it is still `note`.

What makes a piece worth keeping:

1. It opens inside a scene. The index shows its first two sentences, so they have to stand alone.
2. It says something its author could be wrong about. If it only lists good practices, it is documentation.
3. It teaches one thing by letting the reader touch it: a light, an outage, three endings. One per piece at most.
4. Facts, feelings and memories come from Alejandro. Never invent one to make a paragraph work.

The form follows the pieces studied for it: a 646px column at 19px, notes in the right margin (Tufte, Gwern), interaction where the mechanism lives (Sam Rose, Ciechanowski), and a single next piece instead of a grid. The next piece follows one path through the whole archive, written by hand in `src/lib/writing.ts`. Choosing it by subject sent readers back and forth between two essays.

Each piece has a drawing in `src/scripts/glyph.js`, keyed by its file name, that shows its idea at 96px. To publish one: add the English file in `writing`, the Spanish one in `escritos` and the drawing.

## Motion

- Motion shows cause and effect. Nothing takes over the scroll, and a demo starts when the visitor asks.
- One easing, `--ease`. Interface feedback stays under 0.45s.
- Canvas loops run only while visible. `prefers-reduced-motion` gets the final state at once.
- Click the dotted sky or press Enter to cycle through three orbits. Keep the effect still when motion is reduced. The sky has a separate pause button, which also stops the daytime horizon.
- Each main case has one dotted drawing that shows its own fact: two requests and one slot, seven operations, 169 minutes and the 79 that stayed. It answers to the pointer on Work, plays once when the case opens, and travels between both with a view transition.
- Drawn light always runs out before its canvas does, following the curve it belongs to. A straight edge is only for surfaces.
- By day the footer is the Earth from low orbit. By night it is the edge of the black hole: a ring of light as the horizon, matter that runs faster closer in, and the text inside the dark. In both, the brightest side marks the hour in Lima.

## Microinteractions

One light answers to the pointer everywhere. `src/scripts/glow.js` draws it in lists; `.edge` and `.btn` in `src/styles/site.css` draw it on cards and buttons.

| Moment        | Behavior                                                         | Value                                 |
| ------------- | ---------------------------------------------------------------- | ------------------------------------- |
| Enter a list  | Plate appears in place, dots wake up from the entry point        | 1500px/s, each dot with its own delay |
| Move inside   | Light follows with inertia                                       | time constant 75ms                    |
| Change row    | Plate glides as a spring                                         | stiffness 420, damping 36             |
| Leave         | Fades slower than it arrived                                     | 70ms in, 200ms out                    |
| Read one row  | The others step back                                             | opacity 0.55                          |
| Section rail  | Names open from the margin, pixels fill while you read           | 0.3s, five steps per section          |
| Range         | Handle takes the accent, dots light up under it                  | 0.18s, no delay on the value          |
| Day and night | The new sky arrives in 16 steps, one per number                  | 0.52s                                 |
| Writing list  | The drawing beside it dissolves into the hovered piece           | 0.28s, in matrix order                |
| Tabs          | One mark travels to the chosen version                           | 0.3s                                  |
| Copy          | Two sheets come apart in matrix order, then the check is written | 0.38s, stays 1.6s                     |
| Name in text  | Its card opens 6px above and glides to the next name             | 0.22s wait, 0.18s to reach it         |
| Card          | Accent light on the border near the pointer                      | 220px, 150ms in, 450ms out            |
| Screenshot    | Border light follows pointer, cue unfolds, picture stays still   | 220px edge, cue 0.3s                  |
| Open picture  | Grows from the text, returns to it                               | 0.38s in, 0.28s out                   |
| Inside it     | Zooms where you click, drag, wheel, pinch or keys                | up to 400%, 0.3s                      |
| Button        | Dots under the pointer, press to 0.97                            | 70px                                  |

Rules:

- Rows of a list share the same space above and below. To align a list with its title, move the list, never one row.
- Only what can be opened or operated reacts. A plain list, such as the jobs, stays still.
- Dots are 2px on a 6px grid and at most 42% opaque, so text always wins. They thin out through the matrix before they fade.
- Keyboard focus gets the same plate as the pointer. Touch does not get hover.
- Loops stop when nothing moves. With reduced motion the plate appears without dots or glide.

## Replicas and screenshots

The home page and cases use working replicas with made-up data. SoffIA and METEOR also have redacted screenshots. They sit still in a plain bezel with border light and open in the viewer, never on another page: the picture grows from its place and returns to it. Escape, the back button, a click outside or pulling it down closes it. A picture earns its place when it proves something the text claims, and its caption says what to look at. Real customers' names and data never appear; made-up data is said to be made up. In the Air Europa demo the web fee is a block you click or drag out before paying. A demo needs no caption: if it has to be explained, change the demo.

## Copy

Two registers, an idea taken from [Sentry's guidelines](https://github.com/getsentry/skills/blob/main/skills/brand-guidelines/SKILL.md). The voice is Alejandro's, not theirs.

| Register | Where                                        | How                                                        | Example                                      |
| -------- | -------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------- |
| Plain    | Navigation, buttons, forms, results, dates   | Fewest words, a verb, what happened and what to do         | "Ningún pedido coincide. Prueba con Lince."  |
| With wit | 404, the clock in the footer, hidden details | Dry. Laughs at software or at himself, never at the reader | "El agujero negro del inicio lo niega todo." |

Admit the problem first, then say what was built. "Dos pacientes piden la misma hora" says more than "gestión inteligente de citas". In a case, at most one dry line per section. Never about a patient, a client or a person, and never next to a figure or a contact link.

- Write as a person who was there. Start from what happened: a message, a price, an outage.
- Spanish uses Peruvian _tú_. English is written, not translated.
- Every number and claim needs a source in `src/content`, `src/data` or the public CV. Do not soften a true claim and do not round it up.
- This is one person's site. No service categories, project counters, featured cards or sales closings.
- A page opens with what is at stake, never with where the story began or what the page contains. The first line of Work is "Una cita, un vuelo, un pedido. Cuando estos sistemas fallan, alguien se queda esperando."
- Say it as a person with a verb, "I fixed what broke", not as a report, "maintenance and issue handling".
- Do not excuse a demo or a figure before showing it. The only note that stays is the one that protects someone: covered data, invented patients.
- No slogans, no lists of adjectives, no em dashes, no numbered eyebrows, no accent-colored words inside headings.
- Never name the works that inspired the site.

## Shared links

Each page has its own picture: the title, its drawing at twice the usual pixel and the address. Always at night, because feeds are mostly white. The home page shows the black hole and the name. Nothing else fits at the size a feed shows it.

## Hidden details

| Secret          | How it is found                             | What it gives                                                               |
| --------------- | ------------------------------------------- | --------------------------------------------------------------------------- |
| Orbits          | Click the sky, or press Enter on it         | Three orbits of the Moon, or three tilts of the disk                        |
| Five stars      | Look for the small stars down the page      | Cassiopeia as Lima sees it, and the sixteen numbers explained               |
| The appointment | Be on the site at 10:30 or 22:30, Lima time | An eclipse that lasts the minute, and the 10:30 that Lucía and Marco wanted |
| The console     | Open the browser's developer tools          | The square of numbers and an email address                                  |

A secret has to come from an idea the page already tells, cost nothing to whoever misses it, and never hold information someone needs. Turned down for failing that: key sequences, confetti, a cursor that leaves a trail, a hidden game and sounds.

**The minute of 10:30.** Everything on the page that gives light is covered at once, by the clock and not by the visit, so whoever arrives at second 25 sees totality like everyone else.

| Seconds  | First sky                                                                    | Last sky                                  |
| -------- | ---------------------------------------------------------------------------- | ----------------------------------------- |
| 0 to 12  | The Moon leaves its orbit, wanes and aligns. On the Earth the cities turn on | At 10:30 it crosses the Sun               |
| 12       | One last bead of light on the edge                                           | The ground under it goes dark             |
| 12 to 48 | Corona, and the stars that only show then                                    | At 22:30 the Moon turns to copper instead |
| 48 to 60 | The bead comes back on the other side and the Moon returns to its orbit      | The light returns                         |

By day a round night opens around the Moon, and the corona is pearl and cream. At night it takes the ink of the disk. In SoffIA the reader is the third patient: the hour is already theirs when they look, and both messages are turned down. The introduction gives its place to a clock with seconds and keeps its height, so nothing moves. With reduced motion, or paused, the minute is one still picture of totality. The drawing is a separate file that is only requested then. To rehearse it, run `pnpm dev` and open `/#10:30` in a new tab.

A star still missing is four pixels around an empty center; a found one has rays as long as it is bright. Keep all of them out of the interface.

## How this is checked

| Layer | Command             | What it catches                                                                                               |
| ----- | ------------------- | ------------------------------------------------------------------------------------------------------------- |
| Rule  | `pnpm lint`         | A space, text size, radius or color that is not a token                                                       |
| Page  | `pnpm test:browser` | Accessibility by day and night, text sizes, line length, sideways scroll, covered text, uneven rows, keyboard |
| Eye   | `/system`           | Rhythm, tone and whether it is any good. No test answers that                                                 |

Product replicas in `replicas.css` are the only exemption.
