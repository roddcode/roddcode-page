export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";
export const SITE_ORIGIN = "https://www.roddcode.com";

export function localizedPath(locale: Locale, path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (locale === DEFAULT_LOCALE) {
    return normalized;
  }
  return normalized === "/" ? "/en" : `/en${normalized}`;
}

export function canonicalUrl(locale: Locale, path: string): string {
  const rel = localizedPath(locale, path);
  return rel === "/" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${rel}`;
}

export function alternateUrls(
  path: string,
): Record<Locale | "x-default", string> {
  // A visitor in any other language gets English, as the redirect in
  // vercel.json does.
  const es = canonicalUrl("es", path);
  const en = canonicalUrl("en", path);
  return { es, en, "x-default": en };
}
