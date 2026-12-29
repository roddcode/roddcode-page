# Components

How a component is built here, and what each one is for. [DESIGN.md](../DESIGN.md) owns colors, sizes and motion; this page owns behavior. Run `pnpm dev` and open `/system` to use them.

## Before you build one

Answer these in order and stop at the first yes.

1. Does HTML already do it? A link, a `button`, an `input`, a `details`. Use it and style it.
2. Does one below do it with other content? Use that.
3. Will it hold information someone needs? Then it has to work without a pointer, without motion and as plain text.
4. Does it only decorate? Leave it out.

React Bits, Kokonut UI and similar catalogs are places to learn behavior. Take the idea, find what causes the reaction, and draw it with the matrix.

## What every component does

| Rule             | In practice                                                                                       | Checked by         |
| ---------------- | ------------------------------------------------------------------------------------------------- | ------------------ |
| One job          | Its first comment says what it is for in one sentence                                             | Reading            |
| Tokens only      | Space, size, radius and color come from `tokens.css`                                              | `pnpm lint`        |
| Native first     | Keyboard, focus and names come from the element, not from scripts                                 | axe, keyboard test |
| Two languages    | Text comes from `src/data` or from `Astro.currentLocale`                                          | Tests              |
| Quiet by default | Nothing moves until it is on screen or someone acts. With reduced motion it shows its final state | Reading            |
| Stops            | A loop runs only while visible, through `running()` in `dither.js`                                | Reading            |
| Plain copy       | A piece used in an article or case has its sentence in `src/lib/markdown.ts`                      | The build          |
| Never in the way | It covers no text and no button. If it floats, it takes no clicks and closes with Escape          | Browser test       |
| Documented       | It has an entry here with every prop                                                              | A test             |

## How to add one

1. Write the `.astro` file. Props are typed in `interface Props`, optional ones have a default.
2. Put behavior in `src/scripts`, found by `id` or class. Read text from `data-*` or the page's `#live` block.
3. Style it with tokens in the stylesheet of the page that uses it.
4. Add it to `/system`, to `markdown.ts` if it goes inside a text, and here.
5. Use it with the keyboard, at 390px, by night and by day. Then run the checks in [DESIGN.md](../DESIGN.md#how-this-is-checked).

An entry says what it is for, when to choose something else, its props, and what happens with keyboard, touch and no motion.

## Shared

### Glyph

The dotted drawing of a case or an article.

- **Use it** to tell one piece from another. **Not** as an ornament: each drawing shows a fact of its text.
- **Props:** `of`, the case slug or article file name. `drive`, `hover` to follow the enclosing link or `play` to run once. `class`, optional. `cell`, optional size of each square, for very large drawings.
- **Script:** a `scene` event with another name dissolves one drawing into the next.
- **Without a pointer** it plays when it crosses the middle of the screen. Hidden from screen readers, because the title says the same.

### Rail

The sections of a long page, as pixels in the margin.

- **Use it** with three sections or more. **Not** below 901px, where it hides.
- **Props:** `label`, its accessible name. `sections`, a list of `slug` and `text`.
- **Keyboard:** names open on focus and close with Escape. Choosing one closes it.
- **Never** place it, or anything sticky, in the columns that hold wide pieces.

### Range

A native range input over a dotted track.

- **Use it** for a value that moves without jumps. **Not** for two or three options: use tabs.
- **Props:** every attribute of a native range `input`. It needs a name, from a `label` or `aria-label`.
- **Keyboard and touch** are the browser's own. In forced colors the system control returns.

### PixelIcon

An icon drawn as rows of characters, one square each.

- **Use it** where the icon stands for a state of the site, such as day and night. **Not** for a mark that needs a brand's exact shape.
- **Props:** `name`, a key of the drawings in the file. `class`, optional.
- It has no name of its own, so the button around it needs one.

### CopyIcon

Two sheets that become a check. Goes inside any button with the class `copy`; `data-done` on the button starts the change.

- **Not** alone: an icon-only button needs an `aria-label` that says what it copies.

### Peek

A glance at a project while the pointer rests on its name.

- **Use it** once, in the introduction. It opens 6px above the name, over lines already read, and below it when there is no room. The pointer can move onto it, and a click opens the case. **Not** in lists: there the drawing beside them already changes.
- **Props:** `list`, the projects of the home page.
- **Keyboard:** opens on focus, closes with Escape. **Touch and narrow screens** never see it, and lose nothing: the same facts are further down.

## Home page and case demos

### SoffiaDemo

Two patients ask for the same hour and only one keeps it.

- **Props:** `explain` lists the three decisions below it. `compact` leaves the chat alone, for the home page.
- Starts with a button and announces each step. The clinic's panel is a copy of the product and keeps its own colors.
- At 10:30 and 22:30 in Lima a third patient appears, the reader, who already has the hour. It goes back to two when the minute ends, after any result still being read.

### FareBar

A payment that fails until the web fee is taken out.

- The fee is a real button: click it, press Enter or drag it away. The result is announced.

### OrdersTable

A working order search, with made-up rows.

- Filters while typing, ignoring accents. The table scrolls on its own on a phone and can be reached with the keyboard.

### Minutes

169 squares, one per minute, of which 79 stay lit.

- Plays once when it is well on screen. Its label says the figures.

### NdcFlow

An agency's screen and, beside it, the NDC message each click sends.

- The messages live in `src/data/flight.ts`. Element names follow NDC 21.3; the trip, the passenger and the ids are a sample.
- A field and its line share a `data-tie` and light up together. Each step can also be opened from its name.

### Parity

Fifty endpoints asked on .NET 6 and .NET 10, as two sets that end up identical.

- Plays once. Shades stand for the bytes returned; the label carries the result.

### BookingRace

Three calendars of 200 hours, with the double-booked ones lit.

- Reads `experiments/booking-race/result.json`. Never type its figures by hand.

### Proof

Three links under a figure of the race: how to repeat it, its schema and its results.

- **Props:** `results`, the JSON file the figures above come from.

### Evals

Seven conversations tried three times each, before and after.

- A real table. The squares are decoration; the fractions beside them carry the result.

### Shot

A real screen that opens in the viewer.

- **Props:** `of`, a name from `src/data/shots.ts`. The caption lives in `pages.ts` and says what to look at.
- Cover personal data in the file itself, not with CSS. Without scripts the link opens the file.

### Viewer

The dialog that `Shot` opens. One per page, after `main`.

- Click, wheel, pinch or `+` and `-` to zoom; drag or arrows to move; `0` to fit. Escape, the back button, a click outside or a vertical pull closes it.
- Focus returns to the picture.

## Inside an article

One interactive piece per text at most. All of them stop being needed if you delete them: the prose still makes sense.

### Note

An aside in the margin, or under its line on a narrow screen.

- **Use it** for a source or a remark that would break the sentence. **Not** for something the reader needs.

### Sixteen

The sixteen numbers and the drawing they make, under a light.

### Outage

Messages crossing a twenty-minute outage, with three ways of handling it.

### CommitFate

The three endings of a transaction: what you hear and what was saved.

### BookingGate

The same message in three states of the conversation.

### Race

Two people, one hour and four strategies, one square per second.

- Move the second person with the range and change the strategy with the tabs. The outcome is announced.

### Answers

Figures of the follow-up experiment, as bars or as a table.

- **Props:** `of`, one of `gaps`, `crowds` or `strategies`. Reads `answers.json`.

## Pages

Each one receives `locale`, chooses its texts and owns no behavior of its own.

### HomePage

- **Props:** `locale`. The articles it shows are picked by hand: three technical and three personal, in turns.

### WorkPage

Projects only: the cases first, laid out as on the home page, then one short list with the rest. Companies and dates belong to Experience on the home page and to the CV.

- **Props:** `locale`. Everything comes from `src/data/work.ts`, newest first.

### CasePage

- **Props:** `locale`, `slug`. Titles on the left third, text on the right, wide pieces across both.

### Archive

- **Props:** `locale`. The piece that opens it is chosen, not computed.

### Reader

- **Props:** `locale`, `slug`. The next article follows `PATH`, in `src/lib/writing.ts`.

### Colophon

Shared sign-off bar tucked directly under the next-piece card on cases and articles.

- **Props:** `locale`. `context`, optional `"case"` or `"writing"` (default `"writing"`) to choose the mail label and links.
- **Keyboard and reduced motion:** native links and buttons; the copy button dissolves its pixel sheets into a check without motion delay when reduced motion is on.

### Legal

- **Props:** `locale`, `page`, which is `privacy` or `security`. It may only promise what the code does.
