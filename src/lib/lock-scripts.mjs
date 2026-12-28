import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * After the build, each page lists the fingerprints of its own inline scripts.
 * The browser refuses any other, even though the general header allows them.
 */
export const lockScripts = () => ({
  name: "lock-scripts",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const root = fileURLToPath(dir);
      const files = (await readdir(root, { recursive: true })).filter((f) =>
        f.endsWith(".html"),
      );
      for (const file of files) {
        const path = join(root, file);
        const html = await readFile(path, "utf8");
        const prints = [
          ...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g),
        ]
          .filter(
            ([, attributes, code]) =>
              code && !/\bsrc=|type="application\//.test(attributes),
          )
          .map(
            ([, , code]) =>
              `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
          );
        const policy = ["script-src 'self'", ...new Set(prints)].join(" ");
        const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}; object-src 'none'">`;
        if (!/<meta charset="utf-8"\s*\/?>/.test(html))
          throw new Error(`No place for the policy in ${file}`);
        await writeFile(
          path,
          html.replace(/<meta charset="utf-8"\s*\/?>/, (m) => m + meta),
        );
      }
    },
  },
});
