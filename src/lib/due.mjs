import { readdirSync, readFileSync } from "node:fs";

// An article comes out on its date at 10:00 in Lima, which is 15:00 in UTC all
// year. Until then no page, feed or list knows about it.
const HOUR = 15 * 3600000;

/** SITE_DATE=2027-02-01 pnpm build makes the site of that day. */
const built = process.env.SITE_DATE
  ? new Date(`${process.env.SITE_DATE}T23:59:59Z`)
  : new Date();
// One clock for the whole build: an article is out on every page or on none.
const today = () => built;

export const isOut = (date, now = today()) =>
  new Date(date).getTime() + HOUR <= now.getTime();

/** Milliseconds until the next article, if it comes out within the hour. */
export const soon = (articles, now = today()) =>
  articles
    .map(({ date }) => new Date(date).getTime() + HOUR - now.getTime())
    .filter((wait) => wait > 0 && wait < 3600000)
    .sort((a, b) => a - b)[0] ?? 0;

/** Every article on disk, with its date, for scripts and tests. */
export const written = (dir) =>
  readdirSync(dir)
    .filter((name) => name.endsWith(".mdx"))
    .map((name) => ({
      slug: name.slice(0, -4),
      date: readFileSync(new URL(name, dir), "utf8").match(
        /^date: *["']?(\d{4}-\d\d-\d\d)/m,
      )?.[1],
    }));

/** Slugs that should be out and whose page does not answer yet. */
export async function late(articles, answers, now = today()) {
  const missing = [];
  for (const { slug, date } of articles)
    if (isOut(date, now) && !(await answers(slug))) missing.push(slug);
  return missing;
}

/**
 * GitHub turns a schedule off after 60 days without a commit. While an article
 * waits for its day, the repository needs one before that.
 */
export const drowsy = (articles, lastCommit, now = today()) =>
  articles.some(({ date }) => !isOut(date, now)) &&
  now.getTime() - new Date(lastCommit).getTime() > 40 * 86400000;
