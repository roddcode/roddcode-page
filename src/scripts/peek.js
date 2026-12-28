import { $, $$ } from "./dither.js";

// One card for every name in the introduction. It opens right above the name,
// over lines already read, and stays while the pointer is on it.
const card = $(".peek"),
  hero = card.parentElement,
  text = $(".hello"),
  drawing = $("canvas", card),
  notes = $$("[data-of]", card),
  GAP = 6,
  // The header covers the first 60px of the page.
  HEAD = 68;
let timer, link;
const close = () => {
  clearTimeout(timer);
  card.removeAttribute("data-open");
};
const leave = () => {
  clearTimeout(timer);
  timer = setTimeout(close, 180);
};
const show = (x) => {
  const slug = link.dataset.peek;
  notes.forEach((p) => (p.hidden = p.dataset.of !== slug));
  drawing.dispatchEvent(new CustomEvent("scene", { detail: slug }));
  // A name can break in two lines: the card belongs to the piece pointed at.
  const box = hero.getBoundingClientRect(),
    column = text.getBoundingClientRect(),
    pieces = [...link.getClientRects()],
    name = pieces.find((r) => x >= r.left && x <= r.right) ?? pieces[0],
    above = name.top - GAP - card.offsetHeight >= HEAD,
    left = name.left + name.width / 2 - card.offsetWidth / 2,
    furthest = column.right - card.offsetWidth;
  card.dataset.side = above ? "top" : "bottom";
  card.style.left = `${Math.max(column.left, Math.min(furthest, left)) - box.left}px`;
  card.style.top = `${(above ? name.top - GAP - card.offsetHeight : name.bottom + GAP) - box.top}px`;
  // Settle the place first, so the card only glides between two names.
  card.getBoundingClientRect();
  card.setAttribute("data-open", "");
};
const open = (next, x) => {
  clearTimeout(timer);
  timer = setTimeout(
    () => {
      link = next;
      show(x);
    },
    card.hasAttribute("data-open") ? 60 : 220,
  );
};
if (matchMedia("(hover: hover) and (min-width: 901px)").matches) {
  for (const name of $$("[data-peek]")) {
    name.addEventListener("pointerenter", (e) => open(name, e.clientX));
    name.addEventListener("pointerleave", leave);
    name.addEventListener("focus", () => {
      if (name.matches(":focus-visible")) open(name);
    });
    name.addEventListener("blur", leave);
  }
  card.addEventListener("pointerenter", () => clearTimeout(timer));
  card.addEventListener("pointerleave", leave);
  card.addEventListener("click", () => link.click());
}
addEventListener("keydown", ({ code }) => {
  if (code === "Escape") close();
});
addEventListener("scroll", close, { passive: true });
