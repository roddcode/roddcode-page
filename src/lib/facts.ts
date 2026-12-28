import { SITE } from "../data/site";
import { canonicalUrl, localizedPath, type Locale } from "./i18n";

// What search engines and assistants read about each page. Only facts the page
// shows; every page points to the same person by the same id.
const ME = `${SITE.url}/#alejandro`;
const person = {
  "@type": "Person",
  "@id": ME,
  name: SITE.author,
  alternateName: "roddcode",
  jobTitle: "Backend & AI Engineer",
  url: `${SITE.url}/`,
  email: `mailto:${SITE.email}`,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Lima",
    addressCountry: "PE",
  },
  alumniOf: { "@type": "EducationalOrganization", name: "SENATI" },
  knowsAbout: [
    "TypeScript",
    "C#",
    ".NET",
    "Python",
    "PostgreSQL",
    "Applied AI",
  ],
  sameAs: [SITE.github, SITE.linkedin],
};
const author = {
  "@type": "Person",
  "@id": ME,
  name: SITE.author,
  url: `${SITE.url}/`,
};

interface Page {
  locale: Locale;
  routePath: string;
  title: string;
  description: string;
  picture: string;
  published?: Date;
  /** Name of the section above this page. */
  section?: string;
}

export function factsFor(page: Page) {
  const { locale, routePath, title, description, picture, published } = page;
  const url = canonicalUrl(locale, routePath);
  const site = {
    "@type": "WebSite",
    "@id": `${SITE.url}/#site`,
    name: "roddcode",
    alternateName: SITE.author,
    url: `${SITE.url}/`,
    inLanguage: ["es", "en"],
    publisher: { "@id": ME },
  };
  const graph = (...nodes: object[]) => ({
    "@context": "https://schema.org",
    "@graph": nodes,
  });
  if (routePath === "/")
    return graph(site, {
      "@type": "ProfilePage",
      url,
      name: title,
      inLanguage: locale,
      isPartOf: { "@id": site["@id"] },
      mainEntity: person,
    });
  const parent = routePath.match(/^\/(work|writing)\/./)?.[1];
  if (!parent) return;
  const headline = title.split(" · ")[0];
  return graph(
    {
      "@type": published ? "BlogPosting" : "Article",
      headline,
      description,
      ...(published && { datePublished: published.toISOString() }),
      inLanguage: locale,
      url,
      mainEntityOfPage: url,
      image: picture,
      author,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: page.section,
          item: `${SITE.url}${localizedPath(locale, `/${parent}`)}`,
        },
        { "@type": "ListItem", position: 2, name: headline, item: url },
      ],
    },
  );
}
