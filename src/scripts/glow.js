import { $, $$, BAYER, isLight, live, onSky, still } from "./dither.js";

// One light for everything that answers to the pointer. In lists it is a plate
// that glides between rows, with dots that wake up from where you came in. On
// cards and buttons it is the same light on the edge (see `.edge` in site.css).
const GAP = 6;
const DOT = 2;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
// Frame-rate independent approach: `tau` is the time constant in seconds.
const near = (from, to, dt, tau) =>
  from + (to - from) * (1 - Math.exp(-dt / tau));
const noise = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

for (const list of $$(".trail")) {
  const rows = $$("[data-row]", list);
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  list.prepend(canvas);
  const ctx = canvas.getContext("2d");
  let W = 0,
    H = 0,
    color = "",
    plate = "",
    raf = 0,
    last = 0,
    time = 0,
    age = 0,
    row = null;
  // Where the light is, where it goes and where it entered.
  const at = { x: 0, y: 0, top: 0, height: 0, v: 0, on: 0 };
  const to = { x: 0, y: 0, on: 0 };
  const from = { x: 0, y: 0 };

  const theme = () => {
    const css = getComputedStyle(document.documentElement);
    color = css.getPropertyValue("--accent");
    plate = css.getPropertyValue("--lift");
  };
  const fit = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    if (at.on < 0.004) return;
    const { top, height, x: px, y: py } = at;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, top, W, height, 10);
    ctx.globalAlpha = at.on;
    ctx.fillStyle = plate;
    ctx.fill();
    ctx.clip();
    if (!still) {
      ctx.fillStyle = color;
      const reach = age * 1500,
        peak = isLight() ? 0.34 : 0.42;
      for (
        let j = Math.max(0, Math.floor(top / GAP));
        j * GAP < top + height;
        j++
      )
        for (let i = 0; i * GAP < W; i++) {
          const x = i * GAP + 2,
            y = j * GAP + 2,
            grit = noise(i, j);
          const awake = smooth(
            (reach - Math.hypot(x - from.x, y - from.y) - grit * 150) / 130,
          );
          if (!awake) continue;
          const d = ((x - px) ** 2 + ((y - py) * 1.5) ** 2) / 19600;
          const step = (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16;
          const light = Math.exp(-d * 1.6);
          // Far from the pointer the matrix thins the dots out before they fade.
          const lit = smooth((light * 1.5 - step) * 3);
          const breath =
            0.72 + 0.28 * Math.sin(time * (1.6 + grit * 2.4) + grit * 40);
          const alpha = awake * lit * light * breath * peak;
          if (alpha < 0.012) continue;
          const size = DOT * (0.7 + 0.5 * light);
          ctx.globalAlpha = at.on * alpha;
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
        }
    }
    ctx.restore();
  };
  const frame = (now) => {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    time += dt;
    age += dt;
    at.x = near(at.x, to.x, dt, 0.075);
    at.y = near(at.y, to.y, dt, 0.075);
    // Arrives fast, leaves slowly.
    at.on = near(at.on, to.on, dt, to.on > at.on ? 0.07 : 0.2);
    // The plate is a spring with a hint of weight.
    const steps = 3,
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      at.v += (420 * (row.offsetTop - at.top) - 36 * at.v) * h;
      at.top += at.v * h;
    }
    at.height = near(at.height, row.offsetHeight, dt, 0.06);
    draw();
    raf = to.on || at.on > 0.004 ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    if (still) {
      Object.assign(at, {
        on: to.on,
        top: row.offsetTop,
        height: row.offsetHeight,
      });
      draw();
    } else if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const enter = (next, x, y) => {
    const arriving = at.on < 0.05;
    row = next;
    Object.assign(to, { x, y, on: 1 });
    if (arriving) {
      Object.assign(at, {
        x,
        y,
        v: 0,
        top: row.offsetTop,
        height: row.offsetHeight,
      });
      Object.assign(from, { x, y });
      age = 0;
    }
    wake();
  };
  const leave = () => {
    to.on = 0;
    if (row) wake();
  };
  const spot = (e) => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  for (const r of rows) {
    r.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") enter(r, ...spot(e));
    });
    r.addEventListener("focusin", (e) => {
      if (e.target.matches(":focus-visible"))
        enter(r, 60, r.offsetTop + r.offsetHeight / 2);
    });
  }
  list.addEventListener("pointermove", (e) => {
    [to.x, to.y] = spot(e);
  });
  list.addEventListener("pointerleave", leave);
  list.addEventListener("focusout", (e) => {
    if (!list.contains(e.relatedTarget)) leave();
  });
  theme();
  new ResizeObserver(() => {
    fit();
    draw();
  }).observe(canvas);
  onSky(() => {
    theme();
    draw();
  });
}

for (const el of $$(".edge, .btn, .onward"))
  el.addEventListener("pointermove", (e) => {
    const box = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - box.left}px`);
    el.style.setProperty("--my", `${e.clientY - box.top}px`);
  });

/* Copy buttons anywhere on the site share the same matrix dissolve. */
const said = $("#said") ?? $("[data-copy-status]");
for (const b of $$(".copy")) {
  const text = b.dataset.copy ?? b.textContent.trim();
  if (!b.dataset.copy && live.copy)
    b.setAttribute("aria-label", `${live.copy} ${text}`);
  let timer = 0;
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(text);
      b.setAttribute("data-done", "");
      if (said) said.textContent = b.dataset.copied ?? live.copied ?? "";
    } catch {
      getSelection()?.selectAllChildren(b);
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      b.removeAttribute("data-done");
      if (said) said.textContent = "";
    }, 1600);
  });
}
