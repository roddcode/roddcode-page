import { getCollection, getEntry } from "astro:content";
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
  "postgres-commit-rollback",
  "network-asymmetry",
  "db-fat-llm-light",
  "fourth-time-fsm-library",
  "sixteen-numbers",
  "ai-answers-too-well",
  "main-character",
  "who-writes-for-humanity",
  "musashi-plants-rice",
  "code-was-the-easy-part",
  "domain-context-before-production-access",
  "server-centric-state",
  "ndc-payment-and-cancellation",
];
export async function articles(locale: Locale) {
  const originals = await getCollection("writing");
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
