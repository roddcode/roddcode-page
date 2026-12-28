import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// Case facts live in src/data/portfolio/projects.ts; the MDX holds only the story.
const work = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/work" }),
  schema: z.object({}),
});

const article = z.object({ title: z.string(), summary: z.string() });
const writing = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/writing" }),
  schema: article.extend({
    date: z.coerce.date(),
    themes: z.array(z.string()),
    /** An essay thinks aloud, a story tells what happened, a note explains one thing. */
    kind: z.enum(["essay", "story", "note"]),
  }),
});
const escritos = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/escritos" }),
  schema: article,
});
export const collections = { work, writing, escritos };
