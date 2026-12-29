import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import expressiveCode from "astro-expressive-code";
import { defineConfig } from "astro/config";
import { existsSync, readFileSync } from "node:fs";
import { lockScripts } from "./src/lib/lock-scripts.mjs";

/** Only articles carry a date, so only they tell when they changed. */
const written = (url) => {
  const slug = url.match(/\/writing\/([^/]+)$/)?.[1];
  const file = `src/content/writing/${slug}.mdx`;
  if (!slug || !existsSync(file)) return;
  return readFileSync(file, "utf8").match(/^date: *["']?([\d-]+)/m)?.[1];
};

export default defineConfig({
  site: "https://www.roddcode.com",
  output: "static",
  trailingSlash: "never",
  // Styles weigh about 10 KB compressed: sending them with the page saves a trip.
  build: { format: "file", inlineStylesheets: "always" },
  i18n: {
    locales: ["es", "en"],
    defaultLocale: "es",
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    {
      // The design system, the drafts and the share pictures exist only while developing.
      name: "system",
      hooks: {
        "astro:config:setup": ({ command, injectRoute }) => {
          if (command !== "dev") return;
          injectRoute({
            pattern: "/system",
            entrypoint: "./src/system/System.astro",
          });
          injectRoute({
            pattern: "/drafts/[...slug]",
            entrypoint: "./src/system/Drafts.astro",
          });
          injectRoute({
            pattern: "/social/[...page]",
            entrypoint: "./src/system/Social.astro",
          });
        },
      },
    },
    expressiveCode({
      themes: ["github-dark-dimmed", "github-light"],
      useDarkModeMediaQuery: false,
      themeCssSelector: (theme) =>
        theme.type === "light" ? ".light" : ":root:not(.light)",
      styleOverrides: {
        borderRadius: "var(--r-3)",
        codeFontSize: "var(--small)",
        codeBackground: "var(--lift)",
        borderColor: "var(--line)",
        frames: { frameBoxShadowCssValue: "none" },
      },
    }),
    mdx(),
    lockScripts(),
    sitemap({
      serialize(item) {
        const date = written(item.url);
        return date ? { ...item, lastmod: new Date(date).toISOString() } : item;
      },
      i18n: {
        defaultLocale: "es",
        locales: {
          es: "es",
          en: "en",
        },
      },
    }),
  ],
});
