import { $, $$ } from "./dither.js";

// Marks the section being read and fills its pixels as it goes by.
const rail = $(".rail"),
  links = $$("a", rail),
  heads = links.map((a) =>
    document.getElementById(decodeURIComponent(a.hash.slice(1))),
  );
let queued = false;
const mark = () => {
  queued = false;
  const line = innerHeight * 0.35,
    tops = heads.map((h) => h.getBoundingClientRect().top);
  tops.push(rail.getBoundingClientRect().bottom);
  const now = tops.findLastIndex((top, i) => i < heads.length && top < line);
  links.forEach((a, i) => {
    a.toggleAttribute("data-read", i < now);
    if (i !== now) return a.removeAttribute("aria-current");
    a.setAttribute("aria-current", "true");
    const part = (line - tops[i]) / Math.max(1, tops[i + 1] - tops[i]);
    a.style.setProperty(
      "--steps",
      Math.min(5, Math.max(1, Math.ceil(part * 5))),
    );
  });
};
const ask = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(mark);
};
addEventListener("scroll", ask, { passive: true });
addEventListener("resize", ask);
mark();

// Once a section is chosen the names get out of the way.
const shut = () => {
    rail.setAttribute("data-shut", "");
    rail.removeAttribute("data-keys");
  },
  reopen = () => rail.removeAttribute("data-shut");
rail.addEventListener("click", shut);
rail.addEventListener("pointerleave", reopen);
rail.addEventListener("focusin", ({ target }) => {
  if (target.matches(":focus-visible")) rail.setAttribute("data-keys", "");
});
rail.addEventListener("focusout", ({ relatedTarget }) => {
  if (!rail.contains(relatedTarget)) rail.removeAttribute("data-keys");
});
addEventListener("keydown", ({ code }) => {
  if (code === "Escape") shut();
});
