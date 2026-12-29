// Prints the message of the commit the Publish workflow has to push, or nothing:
// the articles whose hour has come and are not on the site yet, or a sign of
// life when one waits and the repository has been quiet for too long.
import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { drowsy, late, soon, written } from "../src/lib/due.mjs";

const site = process.argv[2] ?? "https://www.roddcode.com";
const answers = async (slug) => {
  const { status } = await fetch(`${site}/en/writing/${slug}`, {
    method: "HEAD",
    signal: AbortSignal.timeout(15000),
  });
  // Only a clear "not here" counts. If the site is down, rebuilding won't help.
  if (status !== 200 && status !== 404)
    throw new Error(`${slug}: the site answered ${status}`);
  return status === 200;
};
const dir = new URL("../src/content/writing/", import.meta.url);
const articles = written(dir);
// The first run of the day starts early and waits here, because GitHub is late
// more often than not.
await wait(soon(articles));
const last = execFileSync("git", ["log", "-1", "--format=%cI"], {
  encoding: "utf8",
}).trim();
const slugs = await late(articles, answers, new Date());
if (slugs.length) console.log(`publish: ${slugs.join(" ")}`);
else if (drowsy(articles, last)) console.log("chore: keep the schedule awake");
