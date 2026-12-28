// Draws the icons of the browser tab, the phone and the search results from
// the two grids below. Run `pnpm icons` after changing one.
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";

const INK = {
  // The hole
  K: "#08070b",
  M: "#aa4779",
  P: "#f591ca",
  L: "#ffb9dc",
  W: "#fffbeb",
  // The Earth
  a: "#79bcc9",
  b: "#3d86a4",
  c: "#285f7e",
  d: "#1b3d58",
  g: "#6c9b52",
  h: "#487a45",
  i: "#a9b46f",
  w: "#fffdf3",
};
// Sixteen squares a side: one per pixel of a tab, so nothing blurs. Both have
// to be told apart on a white tab and on a black one.
const NIGHT = [
  "................",
  ".....PPPPPM.....",
  "...LLPPPPPMMM...",
  "..LLLPPPPPPMMM..",
  "..LWLLKKKKPPMM..",
  ".LWLLKKKKKKPPMM.",
  ".LWLKKKKKKKKPMM.",
  ".LWWKKKKKKKKPPM.",
  ".LWWKKKKKKKKPPM.",
  ".LWWKKKKKKKKPPP.",
  ".LWWLKKKKKKLPPP.",
  "..LWWLKKKKLLPP..",
  "..LLWWWLLLLLPP..",
  "...LLLWWWLLPP...",
  ".....LLLLLP.....",
  "................",
];
const DAY = [
  "................",
  "......aaaa......",
  "....aawwbbbb....",
  "...aagggwbbbc...",
  "..aaigggggbbbc..",
  "..abiggggbbbcc..",
  ".aabbgghbbbbbcc.",
  ".awwbbhbbbwwbcc.",
  ".abwwwbgbbbwwcd.",
  ".abbbbgggbbbccd.",
  "..bbbbggghbbcd..",
  "..bbbbgghbbccd..",
  "...bbbghbbccd...",
  "....bbhbbccd....",
  "......ccdd......",
  "................",
];
const paths = (rows) =>
  rows
    .flatMap((row, y) =>
      [...row.matchAll(/([^.])\1*/g)].map(
        ({ 0: run, 1: ink, index: x }) =>
          `<path fill="${INK[ink]}" d="M${x} ${y}h${run.length}v1h-${run.length}z"/>`,
      ),
    )
    .join("");
const svg = (rows, box = "0 0 16 16", back = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" shape-rendering="crispEdges">${back}${paths(rows)}</svg>`;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
const png = async (drawing, size) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${drawing}`,
  );
  return page.screenshot({ omitBackground: true });
};
/** An .ico is a list of PNG files behind a short index. */
const ico = (images) => {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(([size, data], i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map(([, data]) => data)]);
};

writeFileSync("public/icon-night.svg", svg(NIGHT));
writeFileSync("public/icon-day.svg", svg(DAY));
const sizes = [];
for (const size of [16, 32, 48])
  sizes.push([size, await png(svg(NIGHT), size)]);
writeFileSync("public/favicon.ico", ico(sizes));
// Phones cut their own corners and paint what is transparent, so this one has
// its own ground: 9px per square and two squares of air.
writeFileSync(
  "public/apple-touch-icon.png",
  await png(
    svg(NIGHT, "-2 -2 20 20", '<path fill="#131118" d="M-2-2h20v20h-20z"/>'),
    180,
  ),
);
await browser.close();
