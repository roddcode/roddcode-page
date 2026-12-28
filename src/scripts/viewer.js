import { $, $$, still } from "./dither.js";

// The picture grows out of its place in the text and goes back to it. Inside,
// it answers like a map: click to get closer, drag, wheel, pinch or keys.
const box = $(".viewer"),
  view = $(".view", box),
  shade = $(".shade", box),
  caption = $(".caption", box),
  level = $("output", box),
  tools = Object.fromEntries(
    $$("[data-do]", box).map((b) => [b.dataset.do, b]),
  );
const EASE = "cubic-bezier(.2,.7,.1,1)";
const touch = new Map();
let media = null,
  from = null,
  closing = false,
  size = [0, 0],
  most = 4;
const at = { x: 0, y: 0, s: 1 };
const place = ({ x, y, s }) =>
  `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${s})`;
const paint = (ease = false) => {
  view.classList.toggle("ease", ease && !still);
  media.style.transform = place(at);
  level.textContent = `${Math.round(at.s * 100)}%`;
  tools.out.disabled = at.s <= 1;
  tools.in.disabled = at.s >= most;
  box.toggleAttribute("data-close-up", at.s > 1);
};
/** The picture may travel until its edge reaches the edge of the screen. */
const hold = () => {
  for (const [axis, side, room] of [
    ["x", size[0], innerWidth],
    ["y", size[1], innerHeight - 140],
  ]) {
    const far = Math.max(0, (side * at.s - room) / 2);
    at[axis] = Math.min(far, Math.max(-far, at[axis]));
  }
};
const zoom = (s, cx = innerWidth / 2, cy = innerHeight / 2, ease = true) => {
  const next = Math.min(most, Math.max(1, s)),
    grow = next / at.s - 1;
  // Whatever is under the pointer stays under the pointer.
  at.x -= (cx - innerWidth / 2 - at.x) * grow;
  at.y -= (cy - innerHeight / 2 - at.y) * grow;
  at.s = next;
  hold();
  paint(ease);
};
const fit = () => {
  const { width, height } = from.dataset,
    narrow = innerWidth < 700,
    room = Math.min(
      (innerWidth - (narrow ? 24 : 96)) / width,
      (innerHeight - (narrow ? 200 : 168)) / height,
      1.25,
    );
  size = [width * room, height * room];
  media.style.width = `${size[0]}px`;
  media.style.height = `${size[1]}px`;
  // Close enough to read a phone-sized picture at twice its real size.
  most = Math.max(4, 2 / room);
};
/** Where the picture sits in the text, in the viewer's own terms. */
const home = () => {
  const r = $(".print", from).getBoundingClientRect();
  return {
    x: r.x + r.width / 2 - innerWidth / 2,
    y: r.y + r.height / 2 - innerHeight / 2,
    s: r.width / size[0],
  };
};
const fly = (a, b, duration) => {
  view.classList.remove("ease");
  return media.animate([{ transform: place(a) }, { transform: place(b) }], {
    duration: still ? 0 : duration,
    easing: EASE,
    fill: "backwards",
  });
};
function open(link) {
  from = link;
  closing = false;
  const picture = $("img", link);
  media = Object.assign(document.createElement("img"), {
    src: picture.src,
    alt: picture.alt,
  });
  media.draggable = false;
  view.replaceChildren(media);
  caption.textContent = $("figcaption", link.parentElement).textContent;
  Object.assign(at, { x: 0, y: 0, s: 1 });
  fit();
  paint();
  box.showModal();
  // The phone's back button closes the picture, not the page.
  history.pushState({ viewer: true }, "");
  shade.style.opacity = "";
  $(".print", from).style.visibility = "hidden";
  fly(home(), at, 380);
  if (!still)
    for (const el of [shade, caption, $(".tools", box)])
      el.animate([{ opacity: 0 }, {}], { duration: 260, easing: "ease-out" });
}
async function close() {
  if (closing || !box.open) return;
  closing = true;
  if (history.state?.viewer) history.back();
  const back = home(),
    seen = Math.abs(back.y) < innerHeight;
  const end = seen ? back : { ...at, y: at.y + 40 };
  const flight = fly({ ...at }, end, 280);
  media.style.transform = place(end);
  if (!still)
    for (const el of [shade, caption, $(".tools", box)])
      el.animate([{}, { opacity: 0 }], { duration: 240, fill: "forwards" });
  await flight.finished.catch(() => {});
  box.close();
}
box.addEventListener("close", () => {
  if (!from) return;
  $(".print", from).style.visibility = "";
  // An Escape the browser handled by itself still leaves its mark behind.
  if (!closing && history.state?.viewer) history.back();
  for (const el of [shade, caption, $(".tools", box)])
    el.getAnimations().forEach((a) => a.cancel());
  view.replaceChildren();
  touch.clear();
  from = null;
});
box.addEventListener("cancel", (e) => {
  e.preventDefault();
  close();
});
addEventListener("popstate", close);
addEventListener("resize", () => {
  if (!from) return;
  fit();
  hold();
  paint();
});

for (const link of $$(".shot .zoom")) {
  const mat = document.createElement("span");
  mat.className = "mat";
  link.prepend(mat);
  link.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open(link);
  });
  link.addEventListener("pointermove", (e) => {
    const r = link.getBoundingClientRect();
    link.style.setProperty("--px", (e.clientX - r.x) / r.width);
    link.style.setProperty("--py", (e.clientY - r.y) / r.height);
  });
}

tools.close.onclick = close;
tools.in.onclick = () => zoom(at.s * 1.6);
tools.out.onclick = () => zoom(at.s / 1.6);

let start = null;
const spread = () => {
  const [a, b] = [...touch.values()];
  return {
    gap: Math.hypot(a.x - b.x, a.y - b.y),
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
};
const begin = () =>
  (start = {
    ...at,
    moved: start?.moved ?? false,
    pinch: touch.size === 2 ? spread() : null,
    p: { ...touch.values().next().value },
  });
view.addEventListener("pointerdown", (e) => {
  if (e.button || closing) return;
  view.setPointerCapture(e.pointerId);
  if (!touch.size) start = null;
  touch.set(e.pointerId, { x: e.clientX, y: e.clientY, on: e.target });
  if (touch.size < 3) begin();
});
view.addEventListener("pointermove", (e) => {
  const p = touch.get(e.pointerId);
  if (!p || closing) return;
  Object.assign(p, { x: e.clientX, y: e.clientY });
  if (start.pinch && touch.size === 2) {
    const now = spread();
    start.moved = true;
    zoom((start.s * now.gap) / start.pinch.gap, now.x, now.y, false);
    return;
  }
  const dx = p.x - start.p.x,
    dy = p.y - start.p.y;
  if (!start.moved && Math.hypot(dx, dy) < 6) return;
  start.moved = true;
  if (at.s > 1) {
    Object.assign(at, { x: start.x + dx, y: start.y + dy });
    hold();
  } else {
    // At its full view, pulling the picture away puts it back in the text.
    at.y = dy;
    shade.style.opacity = Math.max(0.3, 1 - Math.abs(dy) / 500);
  }
  paint();
});
const release = (e) => {
  const p = touch.get(e.pointerId);
  if (!p) return;
  touch.delete(e.pointerId);
  if (touch.size) return void begin();
  if (closing) return;
  if (!start.moved && e.type === "pointerup") {
    if (p.on !== media) close();
    else zoom(at.s > 1 ? 1 : 2.5, p.x, p.y);
  } else if (at.s === 1) {
    if (Math.abs(at.y) > 90) return void close();
    at.y = 0;
    shade.style.opacity = "";
    paint(true);
  }
};
view.addEventListener("pointerup", release);
view.addEventListener("pointercancel", release);
box.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (closing) return;
    // A trackpad pinch arrives as a wheel with Ctrl, in smaller steps.
    const step = e.deltaMode ? e.deltaY * 16 : e.deltaY;
    zoom(
      at.s * Math.exp(-step * (e.ctrlKey ? 0.012 : 0.0022)),
      e.clientX,
      e.clientY,
      Math.abs(step) > 60,
    );
  },
  { passive: false },
);
box.addEventListener("keydown", (e) => {
  if (closing) return;
  const { key } = e,
    step = 90;
  const move = {
    ArrowLeft: [step, 0],
    ArrowRight: [-step, 0],
    ArrowUp: [0, step],
    ArrowDown: [0, -step],
  }[key];
  if (move) {
    at.x += move[0];
    at.y += move[1];
    hold();
    paint(true);
  } else if (key === "+" || key === "=") zoom(at.s * 1.6);
  else if (key === "-") zoom(at.s / 1.6);
  else if (key === "0") zoom(1);
  else return;
  e.preventDefault();
});
