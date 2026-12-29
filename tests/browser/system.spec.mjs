import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { isOut, written } from "../../src/lib/due.mjs";

// What DESIGN.md promises, measured on the built pages.
const slugs = written(new URL("../../src/content/writing/", import.meta.url))
  .filter((a) => isOut(a.date))
  .map((a) => a.slug);
const PAGES = [
  "/",
  "/work",
  "/writing",
  "/work/soffia",
  "/work/ndc",
  "/work/meteor",
  "/writing/sixteen-numbers",
  "/writing/network-asymmetry",
  "/404",
  "/privacy",
  "/security",
];
const ALL = [...PAGES, ...slugs.map((s) => `/writing/${s}`)];
const english = (path) => (path === "/" ? "/en" : `/en${path}`);

const visit = async (page, path, { width = 1204, mode = "noche" } = {}) => {
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript((m) => localStorage.setItem("modo", m), mode);
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
};

test.describe("reading", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  for (const path of PAGES)
    for (const mode of ["noche", "dia"])
      test(`${path} passes the accessibility rules, ${mode}`, async ({
        page,
      }) => {
        await visit(page, path, { mode });
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(" "))]),
        ).toEqual([]);
      });

  test("text only uses the seven sizes and lines stay readable", async ({
    page,
  }) => {
    const wrong = [];
    for (const width of [390, 1440])
      for (const path of PAGES) {
        await visit(page, path, { width });
        wrong.push(
          ...(await page.evaluate(() => {
            const px = (name) => {
              const probe = document.createElement("i");
              probe.style.fontSize = `var(--${name})`;
              document.body.append(probe);
              const size = getComputedStyle(probe).fontSize;
              probe.remove();
              return size;
            };
            const sizes = "t-1 t-2 t-3 read body small".split(" ").map(px);
            const out = [];
            // Product replicas copy other interfaces.
            for (const el of document.querySelectorAll("body *")) {
              if (el.closest(".ui, svg, script, style, [hidden]")) continue;
              const text = [...el.childNodes].some(
                (n) => n.nodeType === 3 && n.data.trim(),
              );
              if (!text || !el.offsetWidth) continue;
              const css = getComputedStyle(el),
                name = `${location.pathname} ${el.tagName}.${el.className} "${el.textContent.trim().slice(0, 20)}"`;
              if (!sizes.includes(css.fontSize))
                out.push(`${name} ${css.fontSize}`);
              if (el.tagName !== "P") continue;
              const lines = Math.round(
                el.offsetHeight / parseFloat(css.lineHeight),
              );
              // Margin notes sit inside the paragraph but not on its lines.
              const own = el.cloneNode(true);
              own.querySelectorAll(".side").forEach((n) => n.remove());
              const each =
                own.textContent.replace(/\s+/g, " ").length / (lines - 0.5);
              if (lines > 3 && each > 82)
                out.push(`${name} ${Math.round(each)} letters per line`);
            }
            return out;
          })),
        );
      }
    expect(wrong).toEqual([]);
  });

  test("nothing scrolls sideways, from a small phone to a wide screen", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const wide = [];
    for (const path of ALL.flatMap((p) => [p, english(p)])) {
      await visit(page, path);
      for (const width of [320, 390, 768, 901, 1204, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const real = await page.evaluate(
          () => document.documentElement.scrollWidth,
        );
        if (real > width) wide.push([path, width, real]);
      }
    }
    expect(wide).toEqual([]);
  });

  test("nothing covers the text after using the section index", async ({
    page,
  }) => {
    for (const path of ["/work/soffia", "/work/ndc", "/work/meteor"]) {
      await visit(page, path);
      await page.locator(".rail i").nth(1).click();
      const covered = await page.evaluate(async () => {
        const out = [];
        const parts = document.querySelectorAll(".prose > *");
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise(requestAnimationFrame);
          for (const el of parts) {
            const box = el.getBoundingClientRect();
            for (const x of [box.left + 8, box.left + box.width / 2]) {
              const at = Math.min(innerHeight - 8, box.top + box.height / 2);
              if (at < 80 || at < box.top || at > box.bottom) continue;
              const top = document.elementFromPoint(x, at);
              if (top && !el.contains(top) && !top.contains(el))
                out.push(`${el.tagName} under ${top.className}`);
            }
          }
        }
        return out;
      });
      expect(covered, path).toEqual([]);
    }
  });

  test("every row of a list has the same space above and below", async ({
    page,
  }) => {
    for (const path of ["/", "/writing", "/work"]) {
      await visit(page, path);
      const uneven = await page.evaluate(() =>
        [...document.querySelectorAll("[data-row], .jobs li, .works .rest li")]
          .map((el) => [
            el.textContent.trim().slice(0, 24),
            getComputedStyle(el),
          ])
          .filter(([, css]) => css.paddingTop !== css.paddingBottom)
          .map(([name]) => name),
      );
      expect(uneven, path).toEqual([]);
    }
  });
});

test("the section index opens with the keyboard and closes with Escape", async ({
  page,
}) => {
  await visit(page, "/work/ndc");
  const shape = () =>
    page.locator(".rail > div").evaluate((el) => getComputedStyle(el).clipPath);
  await expect(async () => {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => !!document.activeElement.closest(".rail")),
    ).toBe(true);
  }).toPass();
  await expect.poll(shape).toBe("inset(0px)");
  await page.keyboard.press("Escape");
  await expect.poll(shape).toContain("100%");
});

test("the range keeps its native keyboard", async ({ page }) => {
  await visit(page, "/writing/sixteen-numbers");
  const range = page.locator("#sixteen input");
  await range.focus();
  await page.keyboard.press("End");
  await expect(page.locator("#sixteen output")).toHaveText("16");
  await page.keyboard.press("Home");
  await expect(page.locator("#sixteen output")).toHaveText("0");
});

test("day and night change through the matrix and are remembered", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".mode").click();
  const mask = () =>
    page.evaluate(() =>
      document
        .getAnimations()
        .some((a) => a.effect.pseudoElement === "::view-transition-new(root)"),
    );
  await expect.poll(mask).toBe(true);
  await expect(page.locator("html")).toHaveClass("light");
  await page.reload();
  await expect(page.locator("html")).toHaveClass("light");
});

test("the writing list shows the drawing of the row under the pointer", async ({
  page,
}) => {
  await visit(page, "/");
  const picture = () => page.locator(".preview").evaluate((c) => c.toDataURL());
  await page.locator(".posts [data-row]").nth(1).hover();
  await page.waitForTimeout(1500);
  const one = await picture();
  await page.locator(".posts [data-row]").nth(5).hover();
  await page.waitForTimeout(1500);
  expect(await picture()).not.toBe(one);
});

test("a missing address answers in its own language", async ({ page }) => {
  const response = await page.goto("/en/nothing-here");
  expect(response.status()).toBe(404);
  await expect(page.locator("h1:visible")).toHaveText("This page isn't here.");
  await expect(page.locator("header.wrap nav")).toContainText("Writing");
  await expect(page.locator("header.wrap .lang")).toHaveAttribute("href", "/");
  await page.goto("/nada");
  await expect(page.locator("h1:visible")).toHaveText("Esta página no está.");
});

test("finding the five stars draws the constellation and opens the secret", async ({
  page,
}) => {
  await visit(page, "/");
  const painted = () =>
    page.locator("canvas.sky").evaluate((c) => {
      const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
      return data.filter((v, i) => i % 4 === 3 && v).length;
    });
  // The last sky loads once the page is quiet.
  await expect(page.locator(".star").first()).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.locator("canvas.sky").scrollIntoViewIfNeeded();
  await expect.poll(painted).toBe(20);
  for (const star of await page.locator(".star").all()) await star.click();
  await expect(page.locator(".secret")).toBeVisible();
  await page.locator("canvas.sky").scrollIntoViewIfNeeded();
  await expect.poll(painted).toBeGreaterThan(200);
});

test("the CV button is on the first screen of a phone", async ({ page }) => {
  for (const path of ["/", "/en"]) {
    // An iPhone's page area once Safari shows its bars.
    await page.setViewportSize({ width: 390, height: 664 });
    await page.goto(path);
    const box = await page.locator(".acts .solid").first().boundingBox();
    expect(box.y + box.height, path).toBeLessThan(664);
  }
});

test("pages stay light", async ({ page }) => {
  for (const [path, limit] of [
    ["/", 150],
    ["/work/soffia", 140],
    ["/writing/musashi-plants-rice", 80],
  ]) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    let bytes = 0;
    cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
    await page.goto(path, { waitUntil: "networkidle" });
    expect(bytes / 1024, path).toBeLessThan(limit);
    await cdp.detach();
  }
});

test("choosing a language by hand is remembered", async ({ page }) => {
  await visit(page, "/en");
  await page.locator("header .lang").click();
  await expect(page).toHaveURL("/");
  const cookies = await page.context().cookies();
  expect(cookies.find((c) => c.name === "lang")?.value).toBe("es");
});

test("the duel shows who keeps the hour under each strategy", async ({
  page,
}) => {
  await visit(page, "/en/writing/two-patients-one-slot");
  const score = page.locator("#duel .score"),
    pick = (n) => page.locator("#duel .modes button").nth(n).click();
  await expect(score).toHaveText("They both have 10:30.");
  await pick(1);
  await expect(score).toHaveText("They both have 10:30.");
  await pick(2);
  await expect(score).toHaveText("Marco waited 6 s. A single booking.");
  await pick(3);
  await expect(score).toHaveText(/turned Marco away/);
  await page.locator("#duel input").focus();
  await page.keyboard.press("End");
  await expect(score).toHaveText(/saw the hour taken/);
});

test("margin notes stay in the margin", async ({ page }) => {
  for (const slug of slugs) {
    await visit(page, `/writing/${slug}`, { width: 1280 });
    const over = await page.evaluate(() => {
      const edge = document
        .querySelector(".reader .prose")
        .getBoundingClientRect().right;
      const notes = [...document.querySelectorAll(".side")].map((n) =>
        n.getBoundingClientRect(),
      );
      return notes.filter(
        (n, i) =>
          n.left < edge + 16 ||
          n.right > innerWidth ||
          (i > 0 && n.top < notes[i - 1].bottom),
      ).length;
    });
    expect(over, slug).toBe(0);
  }
});

test("nothing comes from another domain and no script breaks the policy", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const every = ALL.filter((p) => p !== "/404").flatMap((p) => [p, english(p)]);
  const outside = [],
    refused = [];
  page.on("request", (r) => {
    const { protocol, host } = new URL(r.url());
    if (/^http/.test(protocol) && !host.startsWith("localhost"))
      outside.push(r.url());
  });
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) refused.push(m.text());
  });
  for (const path of every) {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      const intruder = document.createElement("script");
      intruder.textContent = "window.intruder = true";
      document.body.append(intruder);
    });
    expect(await page.evaluate(() => window.intruder), path).toBeUndefined();
  }
  expect(outside).toEqual([]);
  // One refusal per page: the script this test tried to add.
  expect(refused.length).toBe(every.length);
});

test("the browser only keeps what the privacy page lists", async ({ page }) => {
  await visit(page, "/");
  await page.locator(".mode").click();
  await page.locator(".star").first().click();
  await page.locator("header .lang").click();
  await page.waitForURL("/en");
  const kept = [
    ...(await page.evaluate(() => Object.keys(localStorage))),
    ...(await page.context().cookies()).map((c) => c.name),
  ].sort();
  expect(kept).toEqual(["cielo", "lang", "modo"]);
});

test("the glance at a project opens beside its name and can be entered", async ({
  page,
}) => {
  await visit(page, "/", { width: 1280 });
  const card = page.locator(".peek");
  for (const name of await page.locator("[data-peek]").all()) {
    await name.hover();
    await expect(card).toHaveAttribute("data-open", "");
    const gap = () =>
      name.evaluate((a) => {
        const n = a.getClientRects()[0],
          c = document.querySelector(".peek").getBoundingClientRect();
        if (c.right < n.left || c.left > n.right || c.top < 60) return -1;
        return Math.round(Math.max(n.top - c.bottom, c.top - n.bottom));
      });
    // It glides from the last name, so wait for it to arrive.
    // Text rarely sits on a whole pixel, hence the one of tolerance.
    await expect.poll(async () => Math.abs((await gap()) - 6)).toBeLessThan(2);
  }
  // From the name up to the card, crossing the gap as a hand would.
  await page.waitForTimeout(400);
  const place = await card.boundingBox();
  await page.mouse.move(place.x + 30, place.y + place.height - 10, {
    steps: 6,
  });
  await page.waitForTimeout(400);
  await expect(card).toHaveAttribute("data-open", "");
  await page.keyboard.press("Escape");
  await expect(card).not.toHaveAttribute("data-open");
  await page.mouse.move(5, 5);
  await page.waitForTimeout(500);
  await page.locator("[data-peek=soffia]").hover();
  await expect(card).toHaveAttribute("data-open", "");
  await page.waitForTimeout(400);
  const next = await card.boundingBox();
  await page.mouse.click(next.x + 40, next.y + next.height - 10);
  await page.waitForURL("/work/soffia");
});

test("the email can be copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await visit(page, "/");
  await page.locator("[data-copy]").click();
  // The sheets give way to the check, then come back.
  const shown = (part) =>
    page
      .locator(`[data-copy] .${part} rect`)
      .last()
      .evaluate((el) => getComputedStyle(el).opacity);
  await expect.poll(() => shown("check")).toBe("1");
  expect(await shown("sheets")).toBe("0");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "roddcode.dev@gmail.com",
  );
  await expect(page.locator("#said")).toHaveText("copiado");
  await expect.poll(() => shown("sheets")).toBe("1");
  expect(await shown("check")).toBe("0");
});

for (const mode of ["noche", "dia"])
  for (const width of [390, 1905])
    test(`the drawn light fades before its canvas ends, ${mode} at ${width}`, async ({
      page,
    }) => {
      await visit(page, "/", { width, mode });
      await page.locator("#lima").scrollIntoViewIfNeeded();
      const lit = (selector) =>
        page.evaluate((s) => {
          const c = document.querySelector(s);
          const { data } = c
            .getContext("2d")
            .getImageData(0, 0, c.width, c.height);
          const rows = [];
          for (let y = 0; y < c.height; y++) {
            const row = [];
            for (let x = 0; x < c.width; x++)
              if (data[(y * c.width + x) * 4 + 3]) row.push(x);
            rows.push(row);
          }
          return { width: c.width, rows };
        }, selector);
      await expect
        .poll(async () => (await lit("footer > canvas")).rows.flat().length)
        .toBeGreaterThan(500);
      await page.waitForTimeout(900);
      // Only a few stars may touch the first rows of the last sky.
      const sky = await lit("footer > canvas");
      expect(sky.rows.slice(0, 2).flat().length).toBeLessThan(sky.width * 0.04);
      // The light around the hour closes in a circle, not along a line.
      const hour = await lit(".stage canvas");
      const last = hour.rows.findLast((row) => row.length);
      expect(last.at(-1) - last[0]).toBeLessThan(hour.width * 0.75);
    });

test("every demo on the first page is ready to use", async ({ page }) => {
  await visit(page, "/");
  await expect(page.locator(".rows tbody tr")).toHaveCount(7);
  for (const id of ["#find", "#send", "#fee", "#play"])
    await expect(page.locator(id)).toBeEnabled();
});

test("a picture opens over the page, zooms and gives everything back", async ({
  page,
}) => {
  await visit(page, "/work/soffia");
  const link = page.locator(".shot .zoom").first(),
    box = page.locator(".viewer"),
    image = box.locator(".view img");
  const scale = () =>
    image.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  await link.click();
  await expect(box).toHaveAttribute("open", "");
  expect(page.url()).toMatch(/\/work\/soffia$/);
  await expect(box.locator("[data-do=close]")).toBeFocused();
  await expect.poll(scale).toBeCloseTo(1, 2);
  await image.click();
  await expect.poll(scale).toBeCloseTo(2.5, 1);
  await page.keyboard.press("0");
  await expect.poll(scale).toBeCloseTo(1, 2);
  await page.keyboard.press("+");
  await expect.poll(scale).toBeGreaterThan(1.5);
  await page.keyboard.press("Escape");
  await expect(box).not.toHaveAttribute("open");
  await expect(link).toBeFocused();
  await expect(link.locator(".print")).toBeVisible();

  // The back button closes the picture and stays on the page.
  await link.click();
  await expect(box).toHaveAttribute("open", "");
  await page.goBack();
  await expect(box).not.toHaveAttribute("open");
  expect(page.url()).toMatch(/\/work\/soffia$/);

  // Outside the picture is a way out too.
  await link.click();
  await expect.poll(scale).toBeCloseTo(1, 2);
  await page.mouse.click(8, 450);
  await expect(box).not.toHaveAttribute("open");
});

test("the open viewer passes the accessibility rules", async ({ page }) => {
  await visit(page, "/work/soffia");
  await page.locator(".shot .zoom").first().click();
  await expect(page.locator(".viewer .view img")).toBeVisible();
  await page.waitForTimeout(500);
  const { violations } = await new AxeBuilder({ page })
    .include(".viewer")
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test("each click of the agency sends its own message to the airline", async ({
  page,
}) => {
  await visit(page, "/work/ndc", { width: 390 });
  const demo = page.locator(".flight"),
    screen = demo.locator(".screen[data-on]"),
    message = demo.locator(".message[data-on]"),
    height = async () => (await demo.boundingBox()).height;
  const before = await height();
  for (const [name, sends] of [
    ["AirShopping", "<IATA_AirShoppingRQ>"],
    ["OfferPrice", "<IATA_OfferPriceRQ>"],
    ["OrderCreate", "<IATA_OrderCreateRQ>"],
    ["OrderChange", "<IATA_OrderChangeRQ>"],
  ]) {
    await expect(demo.locator("[aria-current=step]")).toHaveText(name);
    await expect(message).toContainText(sends);
    await screen.locator("button").click();
    await expect(demo.locator(".reply")).toContainText("Air Europa responde");
    await expect(demo.locator(".reply")).toBeInViewport();
    await expect(demo).not.toHaveAttribute("data-sent", { timeout: 4000 });
  }
  await expect(screen).toContainText("Elena ya tiene billete");
  expect(Math.abs((await height()) - before)).toBeLessThan(2);

  // Every field of the screen has its line in the message beside it.
  const loose = await demo.evaluate((el) =>
    [...el.querySelectorAll(".message")].flatMap((m, i) =>
      [...el.querySelectorAll(".screen")[i].querySelectorAll("[data-tie]")]
        .map((f) => f.dataset.tie)
        .filter((tie) => !m.querySelector(`[data-tie="${tie}"]`)),
    ),
  );
  expect(loose).toEqual([]);
});

test("the tab shows the same sky as the page", async ({ page }) => {
  // Not visit(): it chooses the mode again on every page.
  await page.goto("/work");
  const icon = page.locator("#tab-icon"),
    bar = page.locator("[name=theme-color]");
  await expect(icon).toHaveAttribute("href", "/icon-night.svg");
  await page.locator(".mode").click();
  await expect(icon).toHaveAttribute("href", "/icon-day.svg");
  await expect(bar).toHaveAttribute("content", "#f4f8fb");
  // The next page starts by day too.
  await page.goto("/writing");
  await expect(icon).toHaveAttribute("href", "/icon-day.svg");
  await expect(bar).toHaveAttribute("content", "#f4f8fb");
});

test.describe("10:30 in Lima", () => {
  // 15:30 and 03:30 in UTC, every day of the year.
  const arrive = async (page, when, path = "/", options) => {
    await page.clock.install({ time: new Date(when) });
    await visit(page, path, options);
  };
  const asked = (page) => {
    const files = [];
    page.on("request", (r) => /eclipse/.test(r.url()) && files.push(r.url()));
    return files;
  };
  const shown = (page) =>
    page.locator(".starfield canvas").evaluate((c) => {
      const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += data[i] * data[i + 3];
      return sum;
    });

  test("any other minute never asks for the eclipse", async ({ page }) => {
    const files = asked(page);
    await arrive(page, "2026-06-10T15:31:00Z");
    const hello = await page.locator(".hello").innerHTML();
    await page.clock.runFor(4000);
    expect(files).toEqual([]);
    expect(await page.locator(".hello").innerHTML()).toBe(hello);
    await expect(page.locator(".chat.y")).toBeHidden();
  });

  for (const [path, hour, when, says, text] of [
    ["/", "10:30:0", "2026-06-10T15:29:50Z", "Ya volví.", "Son las 10:30"],
    ["/en", "22:30:0", "2026-06-11T03:29:50Z", "I'm back.", "It's 10:30"],
  ])
    test(`the minute begins and ends by itself, ${path}`, async ({ page }) => {
      const files = asked(page);
      await arrive(page, when, path);
      const hello = page.locator(".hello");
      const before = await hello.innerHTML();
      const cv = page.locator(".acts .solid").first();
      const place = await cv.boundingBox();
      await page.clock.runFor(12000);
      await expect(hello).toContainText(hour);
      await expect(hello).toContainText(text);
      expect(files.length).toBe(1);
      // The words change and nothing under them moves.
      expect(await cv.boundingBox()).toEqual(place);

      await page.locator(".stage").scrollIntoViewIfNeeded();
      await expect(page.locator(".chat.y")).toBeVisible();
      await expect(page.locator(".chat.y")).toContainText(says);

      // Whatever is still moving finishes, and stays four seconds to be read.
      await page.clock.fastForward(60000);
      await expect(page.locator(".chat.y")).toBeHidden({ timeout: 15000 });
      expect(await hello.innerHTML()).toBe(before);
      expect(await cv.evaluate((el) => el.isConnected)).toBe(true);
    });

  for (const mode of ["noche", "dia"])
    test(`still, it is one picture for the whole minute, ${mode}`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ reducedMotion: "reduce" });
      const page = await context.newPage();
      await arrive(page, "2026-06-10T15:29:20Z", "/", { mode });
      await page.clock.runFor(500);
      // Reading a canvas moves it from the graphics card to memory, which rounds
      // differently, so the first picture read is never the one compared.
      await shown(page);
      await page.locator(".starfield").press("Enter");
      await page.locator(".starfield").press("Enter");
      await page.locator(".starfield").press("Enter");
      const usual = await shown(page);
      await page.clock.runFor(45000);
      await expect(page.locator(".starfield")).toHaveClass(/covered/);
      await page.clock.runFor(200);
      const covered = await shown(page);
      expect(covered).not.toBe(usual);
      await page.clock.runFor(20000);
      expect(await shown(page)).toBe(covered);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
      await page.clock.runFor(45000);
      expect(await shown(page)).toBe(usual);
      await context.close();
    });

  test("the reader keeps the hour and both patients are turned down", async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await arrive(page, "2026-06-10T15:30:05Z", "/work/soffia");
    await page.clock.runFor(3000);
    await page.locator(".stage").scrollIntoViewIfNeeded();
    await expect(page.locator(".slot small")).toHaveText("tuya");
    await expect(page.locator("#bookings")).toHaveText("3");
    await page.locator("#play").click();
    for (const side of ["l", "r"])
      await expect(page.locator(`.chat.${side} .re`)).toHaveText(
        "Esa hora ya se ocupó. Tengo 11:00 y 11:30.",
      );
    await expect(page.locator("#bookings")).toHaveText("3");
    await page.clock.runFor(60000);
    await expect(page.locator(".slot small")).toHaveText("libre");
    await expect(page.locator("#bookings")).toHaveText("2");
    await page.locator("#play").click();
    await expect(page.locator(".chat.l .re")).toHaveText(
      "Listo, te espero a las 10:30.",
    );
    await context.close();
  });
});
