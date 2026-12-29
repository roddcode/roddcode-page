import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { drowsy, isOut, late, soon, written } from "../src/lib/due.mjs";

const root = new URL("../", import.meta.url);
const artifact = (path) => readFileSync(new URL(`dist/${path}`, root), "utf8");
const ARTICLES = written(new URL("src/content/writing/", root));
const OUT = ARTICLES.filter((a) => isOut(a.date)).length;
const ORIGIN = "https://www.roddcode.com";
const ROUTES = ["/", "/work", "/work/soffia", "/work/ndc", "/work/meteor"];
const english = (route) => (route === "/" ? "/en" : `/en${route}`);
const file = (route) =>
  route === "/" ? "index.html" : `${route.slice(1)}.html`;
const hrefs = (html) =>
  [...html.matchAll(/<a\b[^>]*?\bhref="([^"]+)"/g)].map((match) => match[1]);

test("every portfolio page ships in both languages and links to its translation", () => {
  const sitemap = artifact("sitemap-0.xml");
  for (const route of ROUTES)
    for (const [lang, path, other] of [
      ["es", route, english(route)],
      ["en", english(route), route],
    ]) {
      const html = artifact(file(path));
      assert.match(html, new RegExp(`<html lang="${lang}">`), path);
      assert.ok(html.includes(`rel="canonical" href="${ORIGIN}${path}"`), path);
      assert.ok(html.includes(`hreflang="es" href="${ORIGIN}${route}"`), path);
      assert.ok(
        html.includes(`hreflang="en" href="${ORIGIN}${english(route)}"`),
        path,
      );
      assert.ok(
        html.includes(`hreflang="x-default" href="${ORIGIN}${english(route)}"`),
        path,
      );
      const switcher = html.match(/<a class="lang"[^>]*>/)?.[0] ?? "";
      assert.ok(switcher.includes(`href="${other}"`), `${path} -> ${other}`);
      assert.match(html, /<meta name="description" content="[^"]{40,}"/, path);
      assert.equal(html.match(/<h1\b/g)?.length, 1, path);
      assert.ok(sitemap.includes(`<loc>${ORIGIN}${path}</loc>`), path);
    }
});

test("internal links resolve to built files and existing anchors", () => {
  for (const route of ROUTES.flatMap((r) => [r, english(r)]))
    for (const href of hrefs(artifact(file(route))).filter((h) =>
      /^[/#]/.test(h),
    )) {
      const [path, anchor] = href.split("#");
      const target = path === "" ? route : path;
      const asset = /\.\w+$/.test(target) ? target.slice(1) : file(target);
      assert.ok(
        existsSync(new URL(`dist/${asset}`, root)),
        `${route} -> ${href}`,
      );
      if (anchor)
        assert.ok(
          artifact(asset).includes(`id="${anchor}"`),
          `${route} -> ${href}`,
        );
    }
});

test("the legacy open source redirect still lands on a section", () => {
  assert.match(artifact("index.html"), /id="open-source"/);
  assert.match(artifact("en.html"), /id="open-source"/);
});

test("English pages carry no Spanish interface text", () => {
  for (const route of ROUTES) {
    const html = artifact(file(english(route)))
      .replace(/<a class="lang"[^>]*>/, "")
      .replace(/<script[\s\S]*?<\/script>/g, "");
    assert.doesNotMatch(
      html,
      /\b(Trabajo|Escritos|Leer|Panel de|Pedidos|Siguiente|citas?|Buscar)\b/,
      route,
    );
  }
});

test("the SoffIA case explains who decides and shows its evidence", () => {
  for (const [path, question] of [
    ["work/soffia.html", "¿El horario sigue libre?"],
    ["en/work/soffia.html", "Is the slot still free?"],
  ]) {
    const html = artifact(path);
    assert.ok(html.includes(question), path);
    assert.match(html, /class="expressive-code"/);
    assert.match(html, /soffia-panel-redacted\.webp/);
    assert.match(html, /id="play"/);
  }
  assert.match(artifact("work/ndc.html"), /id="fare"/);
  assert.match(artifact("work/meteor.html"), /id="find"/);
});

test("localized CV, keyboard bypass and confirmed work history", () => {
  for (const [path, suffix, period] of [
    ["/", "", "ene a dic 2026"],
    ["/en", "-en", "Jan to Dec 2026"],
  ]) {
    const html = artifact(file(path)),
      pdf = `/cv-alejandro-alvarado-roddcode${suffix}.pdf`;
    assert.ok(
      html.includes(`href="#content"`) && html.includes(`id="content"`),
      path,
    );
    assert.deepEqual(
      hrefs(html).filter((x) => x.endsWith(".pdf")),
      [pdf, pdf, pdf],
    );
    assert.ok(existsSync(new URL(`dist${pdf}`, root)));
    for (const fact of [
      period,
      ".NET 10",
      "Full Stack Engineer",
      "roddcode.dev@gmail.com",
    ])
      assert.ok(html.includes(fact), fact);
  }
});

test("SoffIA exposes the simulation decisions without playback in both languages", () => {
  for (const [path, decision] of [
    ["work/soffia.html", "Mensaje repetido"],
    ["en/work/soffia.html", "Duplicate message"],
  ]) {
    const html = artifact(path);
    assert.ok(html.includes('id="decisions"'), path);
    assert.ok(html.includes(decision), path);
  }
});

test("every article is reachable locally from both archives, cases and the feed", () => {
  const feed = artifact("feed.xml");
  for (const prefix of ["", "/en"]) {
    const archive = artifact(file(prefix + "/writing"));
    const links = new Set(
      hrefs(archive).filter((h) => h.startsWith(prefix + "/writing/")),
    );
    assert.equal(links.size, OUT);
    for (const path of [
      ...links,
      ...ROUTES.map((r) => (prefix && r === "/" ? prefix : prefix + r)),
    ]) {
      const html = artifact(file(path));
      assert.ok(hrefs(html).includes(prefix + "/writing"), path);
      assert.ok(
        !hrefs(html).some((h) => h.startsWith(ORIGIN + "/writing")),
        path,
      );
      if (!links.has(path)) continue;
      assert.ok(
        html.includes('id="content"') && html.includes("<article"),
        path,
      );
      assert.ok(
        hrefs(html).includes(prefix ? path.slice(3) : "/en" + path),
        path,
      );
      assert.ok(
        feed.includes(`<link>${ORIGIN}/en${path.slice(prefix.length)}</link>`),
        path,
      );
      if (path.endsWith("/db-fat-llm-light"))
        assert.ok(html.includes('id="gate-state"'), path);
    }
  }
  assert.equal(feed.match(/<item>/g)?.length, OUT);
});

test("the fare demo separates the airline fare from the web fee", () => {
  for (const path of ["index.html", "en.html", "work/ndc.html"]) {
    const html = artifact(path).match(/id="fare"[\s\S]*?id="verdict"/)[0];
    assert.match(html, /<output[^>]*id="amount"[^>]*>\$332</, path);
    assert.match(html, /id="fee"[^>]*aria-pressed="true"/, path);
    assert.equal(html.match(/>\$320</g)?.length, 2, path);
  }
});

test("copy carries no disclaimers about the demos", () => {
  for (const path of [
    "index.html",
    "en.html",
    ...["", "en/"].flatMap((l) =>
      ["soffia", "ndc", "meteor"].map((s) => `${l}work/${s}.html`),
    ),
  ])
    assert.doesNotMatch(
      artifact(path),
      /datos ficticios|fictional data|Simulación:|Simulation:|No sumo|no significa que|doesn't mean/,
      path,
    );
});
test("METEOR distinguishes the time of a report from the whole process in both languages", () => {
  for (const [prefix, lookup, total] of [
    ["", "tomaba 30 minutos", "169 a 79"],
    ["en/", "took each agent 30 minutes", "169 to 79"],
  ]) {
    const html = artifact(prefix + "work/meteor.html");
    assert.ok(
      html.includes(lookup) &&
        html.includes(total) &&
        html.includes('id="lookup-time"'),
      prefix,
    );
  }
});

test("case screenshots open at their original size using a keyboard link", () => {
  for (const lang of ["", "en/"])
    for (const slug of ["meteor", "soffia"]) {
      const html = artifact(`${lang}work/${slug}.html`);
      const image = html.match(/src="(\/work\/[^ "]+-redacted.webp)"/)?.[1];
      assert.ok(image && hrefs(html).includes(image), slug);
    }
});

test("only the sky changes orbit and contact links match the CV", () => {
  for (const path of ["index.html", "en.html"]) {
    const html = artifact(path);
    assert.ok(/<button[^>]+class="starfield"/.test(html));
    assert.equal(/id="(?:ascii|tilt)"|class="controls"/.test(html), false);
    assert.deepEqual(
      hrefs(html).filter((x) => x.startsWith("mailto:")),
      Array(2).fill("mailto:roddcode.dev@gmail.com"),
    );
  }
});

test("the booking race and the evals show their failures, cases and cost", () => {
  const race = JSON.parse(
    readFileSync(new URL("experiments/booking-race/result.json", root), "utf8"),
  );
  const twice = Object.fromEntries(
    race.results.map((r) => [r.name, r.twice.length]),
  );
  assert.ok(twice["check-then-insert"] > 0 && twice["lock-conversation"] > 0);
  assert.equal(twice["exclusion-constraint"], 0);
  for (const path of ["work/soffia.html", "en/work/soffia.html"]) {
    const html = artifact(path);
    assert.equal(
      html.match(/<rect[^>]*class="twice"/g)?.length,
      twice["check-then-insert"] + twice["lock-conversation"],
      path,
    );
    for (const value of ["11/21", "52%", "0/21", "0%", "$0.0069", "17"])
      assert.ok(html.includes(value), `${path}: ${value}`);
  }
});

test("work shows the three cases first and everything else in one dated list", () => {
  for (const path of ["work.html", "en/work.html"]) {
    const html = artifact(path);
    assert.equal(html.match(/data-drive="hover"/g)?.length, 3, path);
    const [cases, rest] = html.split('class="rest"');
    for (const slug of ["soffia", "ndc", "meteor"])
      assert.ok(cases.includes(`/work/${slug}"`), `${path}: ${slug}`);
    const years = [...rest.matchAll(/<time[^>]*>(\d{4})<\/time>/g)].map(
      (m) => m[1],
    );
    assert.deepEqual(years, ["2026", "2025", "2025", "2024", "2024", "2023"]);
  }
});

test("every article has its drawing, its kind and a full Spanish edition", () => {
  const glyphs = readFileSync(new URL("src/scripts/glyph.js", root), "utf8");
  const feed = artifact("feed.xml");
  const slugs = [
    ...feed.matchAll(/<link>[^<]*\/writing\/([^<]+)<\/link>/g),
  ].map((m) => m[1]);
  assert.equal(slugs.length, OUT);
  for (const slug of slugs) {
    assert.ok(glyphs.includes(`"${slug}":`), slug);
    const html = artifact(`writing/${slug}.html`);
    assert.match(html, />(Ensayo|Historia|Técnico) ·/, slug);
    assert.equal(html.includes("Edición breve"), false, slug);
  }
});

test("margin notes stay apart from the sentence they follow", () => {
  const html = artifact("writing/musashi-plants-rice.html");
  assert.equal(html.match(/class="side"/g)?.length, 2);
  assert.doesNotMatch(html, /class="note-mark"[^>]*><\/span><span/);
});

test("both editions of every article carry the same structure", () => {
  const read = (dir, slug) =>
    readFileSync(new URL(`src/content/${dir}/${slug}.mdx`, root), "utf8");
  const shape = (text) => ({
    sections: text.match(/^## /gm)?.length ?? 0,
    scenes: text.match(/^---$/gm).length,
    notes: text.match(/<Note>/g)?.length ?? 0,
    code: text.match(/^```\w/gm)?.length ?? 0,
    pieces: text.match(/^<[A-Z]\w+ \/>$/gm) ?? [],
    paragraphs: text.split(/\n\s*\n/).length,
  });
  const slugs = [
    ...artifact("feed.xml").matchAll(/\/writing\/([^<]+)<\/link>/g),
  ].map((m) => m[1]);
  for (const slug of slugs) {
    const [es, en] = [read("escritos", slug), read("writing", slug)];
    assert.deepEqual(shape(es), shape(en), slug);
    assert.doesNotMatch(es, /\]\(\/en\//, slug);
    assert.doesNotMatch(en, /\]\(\/(writing|work)\//, slug);
  }
});

test("every article and case has a plain Markdown copy without leftovers", () => {
  const paths = [
    ...ROUTES.filter((r) => r.startsWith("/work/")),
    ...[...artifact("feed.xml").matchAll(/(\/writing\/[^<]+)<\/link>/g)].map(
      (m) => m[1],
    ),
  ].flatMap((r) => [r, english(r)]);
  assert.equal(paths.length, 2 * (OUT + 3));
  for (const path of paths) {
    const html = artifact(file(path)),
      text = artifact(`${path.slice(1)}.md`);
    assert.ok(
      html.includes(`type="text/markdown" href="${ORIGIN}${path}.md"`),
      path,
    );
    assert.ok(hrefs(html).includes(`${path}.md`), path);
    assert.match(text, /^# .+\n/, path);
    assert.ok(text.includes(ORIGIN + path), path);
    const prose = text.replace(/```[\s\S]*?```|`[^`]*`/g, "");
    assert.doesNotMatch(prose, /<\/?[A-Za-z]|\]\(\//, path);
    for (const [, n] of text.matchAll(/\[\^(\d+)\](?!:)/g))
      assert.ok(text.includes(`[^${n}]: `), `${path} note ${n}`);
  }
});

test("llms.txt and robots.txt only point to files that exist", () => {
  const links = [...artifact("llms.txt").matchAll(/\]\(([^)]+)\)/g)].map(
    (m) => m[1],
  );
  assert.equal(links.length, OUT + 3);
  for (const link of links)
    assert.ok(
      existsSync(new URL(`dist${link.replace(ORIGIN, "")}`, root)),
      link,
    );
  assert.match(artifact("robots.txt"), /sitemap-index\.xml/);
  assert.ok(existsSync(new URL("dist/sitemap-index.xml", root)));
});

test("the margin rail names every section of a case, and the system page stays local", () => {
  for (const path of ["work/soffia.html", "en/work/ndc.html"]) {
    const html = artifact(path),
      rail = html.match(/<nav class="rail"[\s\S]*?<\/nav>/)?.[0] ?? "";
    assert.deepEqual(
      hrefs(rail).map((h) => h.slice(1)),
      [...html.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]),
      path,
    );
    assert.doesNotMatch(html, /<main[^>]*tabindex/, path);
  }
  assert.equal(existsSync(new URL("dist/system.html", root)), false);
});

test("DESIGN.md lists the same colors the site ships", () => {
  const [night, day] = readFileSync(
    new URL("src/styles/tokens.css", root),
    "utf8",
  )
    .split(".light {")
    .map(
      (css) =>
        new Map(
          [...css.matchAll(/(--[\w-]+): (#\w+);/g)].map((m) => [m[1], m[2]]),
        ),
    );
  const doc = readFileSync(new URL("DESIGN.md", root), "utf8");
  const rows = [
    ...doc.matchAll(/^\| `(--[\w-]+)`\s*\| `(#\w+)` \| `(#\w+)`/gm),
  ].map((m) => m.slice(1));
  assert.deepEqual(
    rows,
    [...night].map(([name, value]) => [name, value, day.get(name)]),
  );
});

test("every page shows its own picture when it is shared", () => {
  const paths = [
    ...ROUTES,
    "/writing",
    "/privacy",
    "/security",
    ...[...artifact("feed.xml").matchAll(/(\/writing\/[^<]+)<\/link>/g)].map(
      (m) => m[1],
    ),
  ].flatMap((r) => [r, english(r)]);
  const seen = new Set();
  for (const path of paths) {
    const url = artifact(file(path)).match(
      /property="og:image" content="([^"]+)"/,
    )?.[1];
    assert.ok(url?.startsWith(ORIGIN + "/social/"), path);
    seen.add(url);
    const png = readFileSync(new URL(`dist${url.slice(ORIGIN.length)}`, root));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
    assert.ok(png.length < 350_000, `${path}: ${png.length} bytes`);
  }
  assert.equal(seen.size, 2 * (OUT + 8));
  assert.equal(existsSync(new URL("dist/social/index.html", root)), false);
});

test("reading next goes through every article before repeating one", () => {
  for (const prefix of ["", "/en"]) {
    const seen = [];
    let path = `${prefix}/writing/two-patients-one-slot`;
    while (!seen.includes(path)) {
      seen.push(path);
      path = artifact(file(path)).match(
        /<a class="onward" href="([^"]+)"/,
      )?.[1];
    }
    assert.equal(seen.length, OUT, prefix);
    assert.equal(path, seen[0], prefix);
  }
});

test("both feeds carry whole articles in the language they link to", () => {
  for (const [name, lang, prefix, words] of [
    ["feed.xml", "en", "/en", "He has never been so savage"],
    ["feed-es.xml", "es-PE", "", "Nunca fue tan salvaje"],
  ]) {
    const xml = artifact(name);
    assert.ok(xml.includes(`<language>${lang}</language>`), name);
    assert.ok(xml.includes(`href="${ORIGIN}/${name}" rel="self"`), name);
    assert.ok(xml.includes(words), name);
    assert.equal(xml.match(/<content:encoded>/g)?.length, OUT, name);
    for (const [, link] of xml.matchAll(/<item>.*?<link>([^<]+)</gs)) {
      assert.ok(link.startsWith(`${ORIGIN}${prefix}/writing/`), link);
      assert.ok(
        artifact(`${link.slice(ORIGIN.length + 1)}.html`).includes("<article"),
      );
    }
    // Front matter is plain text: an asterisk would show up as an asterisk.
    assert.doesNotMatch(xml, /<(title|description)>[^<]*[*_`]/, name);
  }
});

test("article openings show no Markdown marks", () => {
  for (const path of ["writing.html", "en/writing.html"])
    for (const [, text] of artifact(path).matchAll(
      /<span class="open"[^>]*>([^<]*)</g,
    ))
      assert.doesNotMatch(text, /(^|\s)[_*`]|\]\(/, text);
});

test("retired packages are no longer offered, only told as history", () => {
  for (const path of [
    "index",
    "work",
    "work/soffia",
    "en",
    "en/work",
    "en/work/soffia",
  ])
    assert.doesNotMatch(artifact(`${path}.html`), /reactive-fsm|exactly-once/);
  for (const path of ["index", "en"])
    assert.ok(artifact(`${path}.html`).includes("pi-antigravity-native"));
});

test("privacy and security ship in both languages with a live security.txt", () => {
  for (const page of ["privacy", "security"])
    for (const prefix of ["", "/en"]) {
      assert.ok(existsSync(new URL(`dist${prefix}/${page}.html`, root)));
      assert.ok(
        hrefs(artifact(prefix ? "en.html" : "index.html")).includes(
          `${prefix}/${page}`,
        ),
      );
    }
  const expires = artifact(".well-known/security.txt").match(
    /Expires: (.+)/,
  )[1];
  // Renew it once a year; this fails a month before it lapses.
  assert.ok(new Date(expires) - Date.now() > 30 * 864e5, expires);
});

test("no public page or resume carries a phone number", () => {
  assert.doesNotMatch(
    readFileSync(new URL("scripts/cv.mjs", root), "utf8"),
    /\+51/,
  );
  for (const path of ["index.html", "en.html", "privacy.html"])
    assert.doesNotMatch(artifact(path), /\+51/);
});

test("every component is documented with all its props, and nothing else is", () => {
  const doc = readFileSync(new URL("docs/components.md", root), "utf8");
  const entries = new Map(
    [...doc.matchAll(/^### (\w+)\n([\s\S]*?)(?=^##|$(?![\s\S]))/gm)].map(
      (m) => [m[1], m[2]],
    ),
  );
  const files = ["src/components/", "src/components/work/"].flatMap((dir) =>
    readdirSync(new URL(dir, root))
      .filter((f) => f.endsWith(".astro"))
      .map((f) => [f.slice(0, -6), new URL(dir + f, root)]),
  );
  assert.deepEqual([...entries.keys()].sort(), files.map(([n]) => n).sort());
  for (const [name, url] of files) {
    const props =
      readFileSync(url, "utf8").match(
        /interface Props \{\n([\s\S]*?)\n\}/,
      )?.[1] ?? "";
    for (const [, prop] of props.matchAll(/^ {2}(\w+)\??:/gm))
      assert.ok(entries.get(name).includes(`\`${prop}\``), `${name}: ${prop}`);
  }
});

test("both resumes agree with the site on the METEOR figures", () => {
  const cv = readFileSync(new URL("scripts/cv.mjs", root), "utf8");
  assert.match(cv, /reportes complejos bajó de 30 a 5 minutos/);
  assert.match(cv, /complex report generation from 30 to 5 minutes/);
  assert.match(artifact("work/meteor.html"), /generar un reporte complejo/);
  assert.match(artifact("en/work/meteor.html"), /build a complex report/);
});

test("a scheduled article waits for its date at 10:00 in Lima", async () => {
  assert.equal(isOut("2027-01-12", new Date("2027-01-12T14:59:59Z")), false);
  assert.equal(isOut("2027-01-12", new Date("2027-01-12T15:00:00Z")), true);
  const three = [
    { slug: "old", date: "2026-12-01" },
    { slug: "due", date: "2027-01-12" },
    { slug: "later", date: "2027-02-01" },
  ];
  const now = new Date("2027-01-12T15:33:00Z");
  const seen = async (slug) => slug === "old";
  assert.deepEqual(await late(three, seen, now), ["due"]);
  assert.deepEqual(await late(three, async () => true, now), []);
  assert.equal(soon(three, new Date("2027-01-12T14:30:00Z")), 30 * 60000);
  assert.equal(soon(three, new Date("2027-01-12T13:30:00Z")), 0);
  assert.equal(soon(three, now), 0);
  // GitHub stops the schedule after 60 quiet days; a waiting article prevents it.
  assert.equal(drowsy(three, "2026-12-01T00:00:00Z", now), true);
  assert.equal(drowsy(three, "2027-01-02T00:00:00Z", now), false);
  assert.equal(drowsy(three.slice(0, 2), "2026-10-01T00:00:00Z", now), false);
});

test("a scheduled article is complete before its day and nothing names it", () => {
  const glyphs = readFileSync(new URL("src/scripts/glyph.js", root), "utf8");
  const path = readFileSync(new URL("src/lib/writing.ts", root), "utf8");
  for (const { slug, date } of ARTICLES) {
    assert.ok(date, `${slug} has no date`);
    assert.ok(path.includes(`"${slug}"`), `${slug} has no place in PATH`);
    assert.ok(glyphs.includes(`"${slug}":`), `${slug} has no drawing`);
    for (const file of [
      `src/content/escritos/${slug}.mdx`,
      `public/social/writing/${slug}.png`,
      `public/social/en/writing/${slug}.png`,
    ])
      assert.ok(existsSync(new URL(file, root)), file);
    if (isOut(date)) continue;
    assert.ok(!existsSync(new URL(`dist/writing/${slug}.html`, root)), slug);
    for (const page of [
      "index.html",
      "writing.html",
      "feed.xml",
      "feed-es.xml",
      "sitemap-0.xml",
      "llms.txt",
    ])
      assert.ok(!artifact(page).includes(slug), `${page} names ${slug}`);
  }
});
