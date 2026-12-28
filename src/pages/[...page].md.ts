import type { APIRoute } from "astro";
import { getEntry } from "astro:content";
import { getPages } from "../data/pages";
import { getProjects } from "../data/portfolio/projects";
import { SITE } from "../data/site";
import { canonicalUrl, LOCALES, localizedPath } from "../lib/i18n";
import { toMarkdown } from "../lib/markdown";
import { articles, KINDS } from "../lib/writing";

/** Every article and case, at its own address plus ".md". */
export async function getStaticPaths() {
  const pages = await Promise.all(
    LOCALES.map(async (locale) => {
      const from = (path: string) =>
        `${SITE.author}, ${canonicalUrl(locale, path)}`;
      const texts = (await articles(locale)).map((p) => ({
        path: `/writing/${p.entry.id}`,
        title: p.entry.data.title,
        lead: [
          `${KINDS[p.kind][locale]}, ${p.date.toISOString().slice(0, 10)}. ${from(`/writing/${p.entry.id}`)}`,
          `> ${p.entry.data.summary}`,
        ],
        body: p.entry.body ?? "",
      }));
      const cases = await Promise.all(
        getProjects(locale).map(async (p) => ({
          path: `/work/${p.slug}`,
          title: getPages(locale).titles[p.slug] ?? p.title,
          lead: [
            `${p.role}, ${p.period}. ${p.stack.join(", ")}. ${from(`/work/${p.slug}`)}`,
            `> ${p.summary}`,
          ],
          body: (await getEntry("work", `${locale}/${p.slug}`))?.body ?? "",
        })),
      );
      return [...texts, ...cases].map(({ path, ...page }) => ({
        params: { page: localizedPath(locale, path).slice(1) },
        props: { text: toMarkdown(locale, page) },
      }));
    }),
  );
  return pages.flat();
}

export const GET: APIRoute = ({ props }) =>
  new Response(props.text, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
