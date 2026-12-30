// Photographs every /social page into public/social. Run it with `pnpm dev`
// open, after adding a case or an article or changing a title or a drawing.
import { chromium } from "@playwright/test";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname } from "node:path";

const origin = process.argv[2] ?? "http://localhost:4321";
const slugs = (dir) => readdirSync(dir).map((f) => f.replace(/\.mdx$/, ""));
const pages = [
  "index",
  "work",
  "writing",
  "privacy",
  "security",
  ...slugs("src/content/work/en").map((s) => `work/${s}`),
  ...slugs("src/content/writing").map((s) => `writing/${s}`),
].flatMap((p) => [p, `en/${p}`]);

rmSync("public/social", { recursive: true, force: true });
const browser = await chromium.launch({ channel: "chrome" });
for (const path of pages) {
  // One tab per picture: Chrome crashed when a single one drew them all.
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
  });
  const response = await page.goto(`${origin}/social/${path}`);
  if (!response.ok()) throw new Error(`${path}: ${response.status()}`);
  await page.addStyleTag({
    content: "astro-dev-toolbar { display: none !important }",
  });
  await page.evaluate(() => document.fonts.ready);
  // The drawings settle on their final state.
  await page.waitForTimeout(2200);
  const file = `public/social/${path}.png`;
  mkdirSync(dirname(file), { recursive: true });
  await page.screenshot({ path: file });
  await page.close();
}
await browser.close();
console.log(`${pages.length} pictures in public/social`);
