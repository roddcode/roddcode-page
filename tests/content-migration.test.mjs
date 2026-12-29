import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const at = (path) => new URL(path, root);
const listFiles = (path) =>
  readdirSync(at(path), { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !/\.[cm]?[jt]s$/.test(specifier)
    ) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const aboutModule = await import("../src/data/portfolio/about.ts");
const copyModule = await import("../src/data/portfolio/copy.ts");
const identityModule = await import("../src/data/portfolio/identity.ts");
const portfolioModule = await import("../src/data/portfolio/index.ts");
const packagesModule = await import("../src/data/portfolio/packages.ts");
const projectsModule = await import("../src/data/portfolio/projects.ts");
const siteModule = await import("../src/data/site.ts");

test("site data and CV path expose the exact public values", () => {
  assert.deepEqual(siteModule.SITE, {
    description:
      "Agentes de IA, APIs e integraciones para procesos empresariales.",
    url: "https://www.roddcode.com",
    author: "Alejandro Alvarado",
    location: "Lima, PE",
    email: "roddcode.dev@gmail.com",
    whatsapp: "",
    github: "https://github.com/roddcode",
    linkedin: "https://www.linkedin.com/in/alejandro-alvarado-roddcode/",
  });
  assert.equal(siteModule.CV, "/cv-alejandro-alvarado-roddcode.pdf");
});

test("portfolio serves both locales and keeps the identity line", () => {
  const es = portfolioModule.getPortfolio("es");
  const en = portfolioModule.getPortfolio("en");

  assert.equal(typeof identityModule.getIdentity, "function");
  assert.equal(typeof aboutModule.getAbout, "function");
  assert.equal(typeof projectsModule.getProjects, "function");
  assert.equal(typeof packagesModule.getPackages, "function");
  assert.equal(typeof copyModule.getCopy, "function");

  assert.equal(es.identity.name, siteModule.SITE.author);
  assert.equal(es.identity.identityLine, "Always curious. Usually building.");
  assert.equal(en.identity.identityLine, "Always curious. Usually building.");
  assert.equal(es.identity.location, "Lima, Perú");
  assert.equal(en.identity.location, "Lima, Peru");

  assert.equal(es.projects.length, 3);
  assert.equal(en.projects.length, 3);
  assert.equal(es.packages.length, 1);
  assert.equal(en.packages.length, 1);
  assert.notDeepEqual(es, en);

  assert.equal(copyModule.getCopy("es").home, "Inicio");
  assert.equal(copyModule.getCopy("en").home, "Home");
});

test("published projects and packages keep their key facts in both locales", () => {
  const es = projectsModule.getProjects("es");
  const en = projectsModule.getProjects("en");
  const slugs = ["soffia", "ndc", "meteor"];

  assert.deepEqual(
    es.map((project) => project.slug),
    slugs,
  );
  assert.deepEqual(
    en.map((project) => project.slug),
    slugs,
  );
  assert.ok(es.every((project) => project.status === "published"));
  assert.ok(en.every((project) => project.status === "published"));

  const ndc = es.find((project) => project.slug === "ndc");
  assert.deepEqual(ndc.delivery, {
    ndcOperations: 7,
    migratedRepositories: 4,
  });
  assert.equal(ndc.role, "Software Engineer");
  assert.deepEqual(ndc.relatedPosts, ["ndc-payment-and-cancellation"]);

  const meteor = en.find((project) => project.slug === "meteor");
  assert.equal(meteor.period, "2024–2025");
  assert.equal(meteor.highlights[0].value, "169 to 79 minutes");

  const soffia = es.find((project) => project.slug === "soffia");
  assert.match(soffia.summary, /WhatsApp/);
  assert.equal(soffia.availability, "Usado por clínicas.");
  assert.match(soffia.scope, /CoreOS/);
  assert.equal(
    en.find((project) => project.slug === "soffia").availability,
    "Used by clinics.",
  );
  const aboutEs = portfolioModule.getPortfolio("es").about;
  assert.deepEqual(
    aboutEs.timeline.map((item) => item.period),
    [
      "Nov–Dec 2026",
      "2026",
      "2026",
      "2025",
      "2024–2025",
      "2024",
      "2023–2024",
      "2023",
    ],
  );
  assert.equal(aboutEs.timeline[0].role, "Technical Delivery Lead");
  assert.equal(aboutEs.timeline[0].organization, "ZeroCode · MoliPay");
  assert.match(aboutEs.timeline[0].detail, /QA funcional/);
  assert.equal(aboutEs.timeline[3].organization, "Innotic · Viapase + UNT");
  assert.match(aboutEs.timeline[3].detail, /UNT/);
  assert.match(aboutEs.paragraphs[2], /dos charlas en Tech-House/);

  for (const locale of ["es", "en"]) {
    const packages = packagesModule.getPackages(locale);
    assert.deepEqual(
      packages.map((item) => item.name),
      ["pi-antigravity-native"],
    );
    const byName = Object.fromEntries(
      packages.map((item) => [item.name, item]),
    );
    assert.equal(
      byName["pi-antigravity-native"].repo,
      "https://github.com/roddcode/pi-antigravity-native",
    );
    assert.equal(
      byName["pi-antigravity-native"].npm,
      "https://www.npmjs.com/package/@roddcode/pi-antigravity-native",
    );
  }
});

test("migrated work and writing MDX inventory matches the published files", () => {
  const workEs = listFiles("src/content/work/es");
  const workEn = listFiles("src/content/work/en");
  const writing = listFiles("src/content/writing");

  assert.deepEqual(workEs, ["meteor.mdx", "ndc.mdx", "soffia.mdx"]);
  assert.deepEqual(workEn, ["meteor.mdx", "ndc.mdx", "soffia.mdx"]);
  assert.equal(workEs.length + workEn.length, 6);
  // New pieces are welcome; none of these can go missing.
  for (const name of [
    "ai-answers-too-well.mdx",
    "code-was-the-easy-part.mdx",
    "db-fat-llm-light.mdx",
    "domain-context-before-production-access.mdx",
    "fourth-time-fsm-library.mdx",
    "main-character.mdx",
    "musashi-plants-rice.mdx",
    "ndc-payment-and-cancellation.mdx",
    "network-asymmetry.mdx",
    "postgres-commit-rollback.mdx",
    "server-centric-state.mdx",
    "sixteen-numbers.mdx",
    "two-patients-one-slot.mdx",
    "who-writes-for-humanity.mdx",
  ])
    assert.ok(writing.includes(name), name);
  assert.equal(existsSync(at("src/content/writing/_drafts")), false);
});
