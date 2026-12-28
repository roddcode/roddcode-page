import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const artifact = (path) => read(`dist/${path}`);

// Capture the public legacy mappings independently of the Vercel config.
test("Vercel serves clean URLs and keeps every address the previous site published", () => {
  const config = JSON.parse(read("vercel.json"));
  assert.equal(config.cleanUrls, true);
  assert.equal(config.trailingSlash, false);
  assert.deepEqual(
    config.redirects.filter((r) => r.statusCode === 301),
    [
      ["/open-source", "/#open-source"],
      ["/es/open-source", "/#open-source"],
      ["/en/open-source", "/en#open-source"],
      ["/captura-crm-soffia.webp", "/work/soffia-panel-redacted.webp"],
      ["/meteor-crm-dark.webp", "/work/meteor-crm-redacted.webp"],
      ["/services/:path*", "/"],
      ["/dossier/:path*", "/"],
      ["/cv", "/cv-alejandro-alvarado-roddcode.pdf"],
      ["/cv-alejandro-alvarado.pdf", "/cv-alejandro-alvarado-roddcode.pdf"],
      [
        "/cv-alejandro-alvarado-fullstack.pdf",
        "/cv-alejandro-alvarado-roddcode.pdf",
      ],
      ["/about", "/#experience"],
      ["/en/about", "/en#experience"],
      ["/es", "/"],
      ["/es/:path*", "/:path*"],
      ["/writing/deterministic-ai", "/writing/db-fat-llm-light"],
      ["/en/writing/deterministic-ai", "/en/writing/db-fat-llm-light"],
      ["/privacidad", "/privacy"],
      ["/seguridad", "/security"],
    ].map(([source, destination]) => ({
      source,
      destination,
      statusCode: 301,
    })),
  );
});

test("articles compile their code blocks and appear in the feed and the sitemap with their date", () => {
  for (const path of ["", "en/"])
    assert.match(
      artifact(`${path}writing/db-fat-llm-light.html`),
      /class="expressive-code"/,
    );
  assert.match(
    artifact("feed.xml"),
    /<item>.*?<link>https:\/\/www\.roddcode\.com\/en\/writing\/db-fat-llm-light<\/link>/s,
  );
  assert.match(
    artifact("sitemap-index.xml"),
    /https:\/\/www\.roddcode\.com\/sitemap-0\.xml/,
  );
  const entries = artifact("sitemap-0.xml").match(/<url>.*?<\/url>/gs);
  for (const entry of entries) {
    const article = /<loc>[^<]*\/writing\/[^<]+<\/loc>/.test(entry);
    assert.equal(/<lastmod>\d{4}-/.test(entry), article, entry);
    // Nothing internal gets out.
    assert.doesNotMatch(entry, /phase-0|\/system|\/social/);
  }
});

test("every page has icons, a preview and facts that point to the same person", () => {
  for (const file of [
    "favicon.ico",
    "icon-night.svg",
    "icon-day.svg",
    "apple-touch-icon.png",
  ])
    assert.ok(readFileSync(new URL(`dist/${file}`, root)).length > 100, file);
  const facts = (path) =>
    JSON.parse(
      artifact(path).match(
        /<script type="application\/ld\+json">(.*?)<\/script>/s,
      )[1],
    )["@graph"];
  const ids = new Set();
  for (const path of ["", "en/"]) {
    const [site, profile] = facts(path ? "en.html" : "index.html");
    assert.equal(site.name, "roddcode");
    assert.equal(profile["@type"], "ProfilePage");
    ids.add(profile.mainEntity["@id"]);
    for (const [page, type] of [
      ["work/soffia", "Article"],
      ["writing/db-fat-llm-light", "BlogPosting"],
    ]) {
      const [piece, trail] = facts(`${path}${page}.html`);
      assert.equal(piece["@type"], type);
      assert.ok(!piece.headline.includes("·"));
      assert.equal(Boolean(piece.datePublished), type === "BlogPosting");
      ids.add(piece.author["@id"]);
      assert.equal(trail.itemListElement.length, 2);
      // The way back is a page that exists.
      const up = new URL(trail.itemListElement[0].item).pathname.slice(1);
      assert.ok(artifact(`${up}.html`));
    }
  }
  assert.equal(ids.size, 1);
});

test("a browser in another language opens the home page in English, once", () => {
  const { redirects } = JSON.parse(read("vercel.json"));
  const home = redirects.filter((r) => r.source === "/");
  assert.equal(home.length, 1);
  assert.equal(home[0].destination, "/en");
  assert.equal(home[0].statusCode, 307);
  const match = new RegExp(`^${home[0].has[0].value}$`);
  assert.ok(match.test("en-US,en;q=0.9") && match.test("de-DE,de;q=0.9"));
  assert.ok(!match.test("es-PE,es;q=0.9,en;q=0.8"));
  // Whoever picks a language by hand keeps it.
  assert.deepEqual(home[0].missing, [{ type: "cookie", key: "lang" }]);
});
