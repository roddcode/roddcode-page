// Everything drawn on this site passes through one 4x4 ordered-dither matrix.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Strings the scripts write at runtime, serialized by the page in its language. */
export const live = JSON.parse($("#live")?.textContent ?? "{}");
export const fill = (text, values) =>
  text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const NIGHT = [
  "#131118",
  "#441e3e",
  "#aa4779",
  "#f591ca",
  "#ffcedc",
  "#fffbeb",
];
const DAY = ["#f4f8fb", "#cde5e4", "#8ecad0", "#3d86a4", "#1f4c69", "#12233a"];
export const isLight = () =>
  document.documentElement.classList.contains("light");
export const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (255 << 24) | ((n & 255) << 16) | (n & 65280) | (n >> 16);
};
const inks = { night: NIGHT.map(rgb), day: DAY.map(rgb) };
/** Inside the horizon: the only thing darker than the night page. */
export const HOLE = rgb("#08070b");
export const ink = () => (isLight() ? inks.day : inks.night);

/** Redraw when the visitor switches between night and day. */
export const onSky = (draw) => document.addEventListener("sky", () => draw());
export const mix = (a, b, t) => a + (b - a) * t;

/** A grid of square cells painted through the shared matrix. */
export function board(canvas, unit) {
  const ctx = canvas.getContext("2d");
  const b = { canvas, ctx, cols: 0, rows: 0, unit };
  b.fit = () => {
    b.cols = Math.ceil(canvas.clientWidth / unit);
    b.rows = Math.ceil(canvas.clientHeight / unit);
    if (!b.cols || !b.rows) return false;
    canvas.width = b.cols;
    canvas.height = b.rows;
    canvas.style.imageRendering = "pixelated";
    b.img = ctx.createImageData(b.cols, b.rows);
    b.px = new Uint32Array(b.img.data.buffer);
    return true;
  };
  b.flush = () => ctx.putImageData(b.img, 0, 0);
  return b;
}

/** Run a frame loop only while the element is on screen. */
export function running(el, step) {
  if (still) return;
  let visible = false;
  const loop = (now) => {
    if (!visible) return;
    step(now);
    requestAnimationFrame(loop);
  };
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !visible) requestAnimationFrame(loop);
    visible = entry.isIntersecting;
  }).observe(el);
}
