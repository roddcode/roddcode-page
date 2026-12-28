import "./sky.js";
import "./peek.js";
import "./demos.js";
import { $, $$, BAYER, live } from "./dither.js";

// The last sky is five screens away, so it is built once the page is quiet.
const quiet = window.requestIdleCallback ?? ((run) => setTimeout(run, 300));
quiet(() => import("./horizon.js"), { timeout: 2000 });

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

/* Copy */
const said = $("#said");
for (const b of $$(".copy")) {
  const text = b.dataset.copy ?? b.textContent.trim();
  // A button that already says what it copies keeps its own name.
  if (!b.dataset.copy) b.setAttribute("aria-label", `${live.copy} ${text}`);
  b.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      b.setAttribute("data-done", "");
      said.textContent = live.copied;
    } catch {
      getSelection().selectAllChildren(b);
      return;
    }
    setTimeout(() => {
      b.removeAttribute("data-done");
      said.textContent = "";
    }, 1600);
  };
}

/* For whoever opens the console: the square that draws the page. */
console.log(
  `%c${BAYER.map((n, i) => String(n).padStart(3) + (i % 4 === 3 ? "\n" : "")).join("")}%c${live.console}`,
  "font: 16px/1.5 monospace; color: #f591ca",
  "font: 14px/1.5 sans-serif",
);
