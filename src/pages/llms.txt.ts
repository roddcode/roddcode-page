import type { APIRoute } from "astro";
import { getPages } from "../data/pages";
import { getProjects } from "../data/portfolio/projects";
import { cvFor, SITE } from "../data/site";
import { canonicalUrl } from "../lib/i18n";
import { articles } from "../lib/writing";

/** A short index for assistants that visit on someone's behalf. */
export const GET: APIRoute = async () => {
  const t = getPages("en");
  const link = (path: string, title: string, about: string) =>
    `- [${title}](${canonicalUrl("en", path)}.md): ${about}`;
  return new Response(
    `# ${SITE.author}

> Backend & AI Engineer in Lima, Peru. ${t.end.body}

Contact: ${SITE.email}. Resume: ${SITE.url}${cvFor("en")}. Code: ${SITE.github}.

Every page below also exists in Spanish: remove \`/en\` from its address.

## Work

${getProjects("en")
  .map((p) => link(`/work/${p.slug}`, t.titles[p.slug] ?? p.title, p.summary))
  .join("\n")}

## Experience

${t.jobs.list.map(([where, role, when]) => `- ${where}: ${role}, ${when}`).join("\n")}

## Writing

${(await articles("en"))
  .map((p) =>
    link(`/writing/${p.entry.id}`, p.entry.data.title, p.entry.data.summary),
  )
  .join("\n")}
`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
};
