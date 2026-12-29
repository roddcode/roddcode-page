import "./sky.js";
import "./peek.js";
import "./demos.js";
import { $, $$, BAYER, live, still } from "./dither.js";
import { onHour, reading } from "./hour.js";

// The last sky is five screens away, so it is built once the page is quiet.
const quiet = window.requestIdleCallback ?? ((run) => setTimeout(run, 300));
quiet(() => import("./horizon.js"), { timeout: 2000 });

/* At 10:30 in Lima the introduction gives up its place, and then takes it back.
   It keeps its height, so nothing below moves. */
const hello = $(".hello"),
  words = [...hello.childNodes];
const speak = (...nodes) => {
  hello.replaceChildren(...nodes);
  if (!still)
    hello.animate(
      { opacity: [0, 1] },
      { duration: 300, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
};
const second = Object.assign(document.createElement("time"), {
  className: "px",
  ariaHidden: "true",
});
let ticking;
onHour(
  () => {
    hello.style.minHeight = `${hello.offsetHeight}px`;
    const tick = () => (second.textContent = reading());
    tick();
    ticking = setInterval(tick, 250);
    speak(second, live.appointment);
    $("#said").textContent = live.appointment;
  },
  () => {
    clearInterval(ticking);
    speak(...words);
    hello.style.minHeight = "";
    $("#said").textContent = "";
  },
);

/* The list shows the drawing of the piece under the pointer. */
const preview = $(".preview");
for (const a of $$(".posts [data-row]")) {
  const show = () =>
    preview.dispatchEvent(
      new CustomEvent("scene", { detail: a.dataset.drawing }),
    );
  a.addEventListener("pointerenter", show);
  a.addEventListener("focus", show);
}

/* For whoever opens the console: the square that draws the page. */
console.log(
  `%c${BAYER.map((n, i) => String(n).padStart(3) + (i % 4 === 3 ? "\n" : "")).join("")}%c${live.console}`,
  "font: 16px/1.5 monospace; color: #f591ca",
  "font: 14px/1.5 sans-serif",
);
