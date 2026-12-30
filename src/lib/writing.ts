import { getCollection, getEntry } from "astro:content";
import { isOut } from "./due.mjs";
import type { Locale } from "./i18n";
/** The first two sentences of an article, as plain text. */
function opening(body = "") {
  const first = body
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block && !/^(import |<|#|```)/.test(block));
  return (first ?? "")
    .replace(/<Note>.*?<\/Note>/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*]/g, "")
    .replace(/(^|[\s(«“])_([^_]+)_/g, "$1$2")
    .split(/(?<=[.!?]["»”]?)\s+(?=[\p{Lu}¿«"“])/u)
    .slice(0, 2)
    .join(" ");
}
export const KINDS = {
  essay: { es: "Ensayo", en: "Essay" },
  story: { es: "Historia", en: "Story" },
  note: { es: "Técnico", en: "Technical" },
};
/**
 * The order in which "read next" walks the archive. It is one loop through
 * every piece, so nobody bounces between two of them.
 */
export const PATH = [
  "two-patients-one-slot",
  "a-payment-notification-is-not-a-payment",
  "postgres-commit-rollback",
  "network-asymmetry",
  "four-queries-are-not-one-moment",
  "db-fat-llm-light",
  "two-agents-one-tool-call",
  "gemini-prompt-cache-cancelled-turn",
  "my-simulator-was-green-and-proved-nothing",
  "fourth-time-fsm-library",
  "sixteen-numbers",
  "ai-answers-too-well",
  "main-character",
  "who-writes-for-humanity",
  "musashi-plants-rice",
  "the-question-was-backwards",
  "code-was-the-easy-part",
  "unique-because-i-set-the-other-one-aside",
  "domain-context-before-production-access",
  "server-centric-state",
  "compiling-is-not-evidence",
  "ndc-payment-and-cancellation",
];
/** What a reader can see today. While developing, the scheduled ones too. */
const published = () =>
  getCollection(
    "writing",
    ({ data }) => import.meta.env.DEV || isOut(data.date),
  );
export const paths = async () =>
  (await published()).map(({ id }) => ({ params: { slug: id } }));
/** The next piece of the path that is already out. */
export const following = <T extends { entry: { id: string } }>(
  slug: string,
  posts: T[],
) => {
  const start = PATH.indexOf(slug);
  if (start < 0) throw new Error(`${slug} has no place in PATH`);
  const order = [...PATH.slice(start + 1), ...PATH.slice(0, start)];
  const next = order
    .map((id) => posts.find((p) => p.entry.id === id))
    .find((post) => post);
  if (!next) throw new Error(`Nothing to read after ${slug}`);
  return next;
};
export async function articles(locale: Locale) {
  const originals = await published();
  return Promise.all(
    originals
      .sort(
        (a, b) =>
          b.data.date.getTime() - a.data.date.getTime() ||
          a.id.localeCompare(b.id),
      )
      .map(async (original) => {
        const entry =
          locale === "en" ? original : await getEntry("escritos", original.id);
        if (!entry) throw new Error(`Missing Spanish edition: ${original.id}`);
        const { date, themes, kind } = original.data;
        const lead = opening(entry.body);
        return {
          entry,
          date,
          themes,
          kind,
          // A piece that opens with code has no scene to show, so use its summary.
          opening: lead.length > 60 ? lead : entry.data.summary,
          minutes: Math.max(
            1,
            Math.round((entry.body ?? "").trim().split(/\s+/).length / 220),
          ),
          displayDate: date.toLocaleDateString(
            locale === "es" ? "es-PE" : "en-US",
            {
              timeZone: "UTC",
              day: "numeric",
              month: "short",
              year: "numeric",
            },
          ),
        };
      }),
  );
}
