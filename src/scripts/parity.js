import { $$, still } from "./dither.js";

// The second set fills in, in matrix order, once it is well on screen.
if (!still)
  for (const el of $$(".parity")) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.setAttribute("data-wait", "");
    new IntersectionObserver(
      ([entry], watch) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        el.removeAttribute("data-wait");
      },
      { rootMargin: "0px 0px -25% 0px" },
    ).observe(el);
  }
