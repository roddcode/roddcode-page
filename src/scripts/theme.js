import { BAYER, still } from "./dither.js";

// Choosing a language by hand wins over the one the browser asks for.
const other = document.querySelector("header .lang");
other?.addEventListener("click", () => {
  document.cookie = `lang=${other.hreflang}; path=/; max-age=31536000; samesite=lax`;
});

// Night is the default. The choice is stored and announced to every canvas.
const root = document.documentElement,
  mode = document.querySelector(".mode");
const tell = () =>
  mode.setAttribute("aria-pressed", String(root.classList.contains("light")));
const turn = () => {
  const light = root.classList.toggle("light");
  tell();
  // The tab and the phone's bar show the same sky as the page.
  document.getElementById("tab-icon").href =
    `/icon-${light ? "day" : "night"}.svg`;
  document.querySelector("[name=theme-color]").content =
    getComputedStyle(root).getPropertyValue("--bg");
  try {
    localStorage.setItem("modo", light ? "dia" : "noche");
  } catch {
    // Private windows may refuse storage; the page still changes.
  }
  document.dispatchEvent(new Event("sky"));
};

// One mask per number: the new sky arrives through the same matrix that draws it.
const masks = () => {
  const tile = Object.assign(document.createElement("canvas"), {
      width: 16,
      height: 16,
    }),
    ctx = tile.getContext("2d");
  return ["linear-gradient(transparent, transparent)"].concat(
    BAYER.map((_, step) => {
      const i = BAYER.indexOf(step);
      ctx.fillRect((i & 3) * 4, (i >> 2) * 4, 4, 4);
      return `url(${tile.toDataURL()})`;
    }),
  );
};
let frames;
tell();
mode.addEventListener("click", async () => {
  if (still || !document.startViewTransition) return turn();
  frames ??= masks();
  root.classList.add("turning");
  const change = document.startViewTransition(turn);
  try {
    await change.ready;
    root.animate(
      { maskImage: frames },
      {
        duration: 520,
        easing: "cubic-bezier(0.4, 0, 0.3, 1)",
        fill: "both",
        pseudoElement: "::view-transition-new(root)",
      },
    );
    await change.finished;
  } catch {
    // A second click skips the first one; the page is already in its new mode.
  } finally {
    root.classList.remove("turning");
  }
});
