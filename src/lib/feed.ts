import rss from "@astrojs/rss";
import { marked } from "marked";
import { canonicalUrl, SITE_ORIGIN, type Locale } from "./i18n";
import { toMarkdown } from "./markdown";
import { articles } from "./writing";

/** The complete text, so nobody has to leave their reader to finish it. */
function asHtml(locale: Locale, body: string) {
  const text = toMarkdown(locale, { title: "", lead: [], body }).replace(
    /^# *\n+/,
    "",
  );
  const [main, ...notes] = text.split(/\n+(?=\[\^\d+\]: )/);
  const html = marked.parse(
    main.replace(/\[\^(\d+)\]/g, "<sup>$1</sup>"),
  ) as string;
  if (!notes.length) return html;
  const list = notes
    .map((n) => marked.parseInline(n.replace(/^\[\^\d+\]: /, "")))
    .map((n) => `<li>${n}</li>`);
  return `${html}<hr><ol>${list.join("")}</ol>`;
}

export async function feed(locale: Locale, path: string) {
  const es = locale === "es";
  const posts = await articles(locale);
  return rss({
    title: "roddcode",
    description: es
      ? "Alejandro Alvarado escribe sobre software que falla, IA y lo que lee."
      : "Alejandro Alvarado writes about software that fails, AI and what he reads.",
    site: SITE_ORIGIN,
    trailingSlash: false,
    xmlns: { atom: "http://www.w3.org/2005/Atom" },
    customData: `<language>${es ? "es-PE" : "en"}</language><atom:link href="${SITE_ORIGIN}${path}" rel="self" type="application/rss+xml"/>`,
    items: posts.map(({ entry, date }) => ({
      title: entry.data.title,
      description: entry.data.summary,
      pubDate: date,
      link: canonicalUrl(locale, `/writing/${entry.id}`),
      content: asHtml(locale, entry.body ?? ""),
    })),
  });
}
