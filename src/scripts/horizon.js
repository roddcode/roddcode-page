import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  $,
  $$,
  BAYER,
  HOLE,
  board,
  ink,
  isLight,
  live,
  mix,
  onSky,
  rgb,
  running,
  still,
} from "./dither.js";
import { onHour, seconds } from "./hour.js";

gsap.registerPlugin(ScrollTrigger);

const clock = $("#clock"),
  mood = $("#mood");
let lima = 12;
const tell = () => {
  const t = new Intl.DateTimeFormat("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "America/Lima",
  }).format(new Date());
  const [h, m] = t.split(":").map(Number);
  lima = h + m / 60;
  clock.textContent = t;
  mood.textContent = live.mood[h < 6 ? 0 : h < 19 ? 1 : 2];
  document.dispatchEvent(new Event("minute"));
};

/* The horizon: the sun stands where it is in Lima right now. By day the
   planet is the Earth of the first screen, seen from low orbit. */
const land = board($("footer > canvas"), 4),
  dawn = { rise: still ? 1 : 0 };
const tones = (list) => list.map(rgb);
const EARTH = {
  sky: tones(["#d9eceb", "#b4dcde", "#8ecad0"]),
  sea: tones(["#8ecad0", "#5aa6bd", "#3d86a4", "#285f7e"]),
  soil: tones(["#c3c88a", "#a9b46f", "#7fa65c", "#4f8049"]),
  cloud: tones(["#ffffff", "#fffdf6", "#eef1ea", "#cfdcdb"]),
  sun: tones(["#fff3c9", "#ffd36b", "#f6ae3c"]),
  moon: tones(["#f1d6d6", "#cfa3ae", "#9a7487"]),
  // The same minute, seen from down here: at 10:30 the Moon covers the Sun, and
  // at 22:30 the Earth covers the Moon, which turns to copper.
  dusk: tones(["#8ecad0", "#3d86a4", "#1f4c69"]),
  copper: tones(["#e3946c", "#b2563f", "#6f2f33"]),
  shadow: rgb("#12233a"),
};
let covering = false;
const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
// Terrain reads its randomness from a table so it can turn every frame.
const GRAIN = Float32Array.from({ length: 65536 }, (_, i) =>
  hash(i & 255, i >> 8),
);
const grain = (x, y) => GRAIN[((y & 255) << 8) | (x & 255)];
const noise = (x, y) => {
  const X = Math.floor(x),
    Y = Math.floor(y),
    f = x - X,
    g = y - Y,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return mix(
    mix(grain(X, Y), grain(X + 1, Y), u),
    mix(grain(X, Y + 1), grain(X + 1, Y + 1), u),
    v,
  );
};
let drift = 0;
function horizon(turning) {
  if (!land.cols && !land.fit()) return;
  const pal = ink(),
    day = isLight(),
    { cols, rows, px } = land,
    words = $("footer .wrap").getBoundingClientRect(),
    pad = parseFloat(getComputedStyle($("footer .wrap")).paddingLeft);
  const R = cols * (cols < 200 ? 1.25 : 0.95),
    cx = cols * 0.5,
    vh = innerHeight / 4,
    top =
      ($("#lima").getBoundingClientRect().top -
        $("footer").getBoundingClientRect().top) /
        4 -
      // A narrow screen bends the ring sooner, so it can sit closer to the text.
      vh * (!day && cols < 200 ? 0.2 : 0.32),
    cy = top + R;
  const turn = ((lima - 6) / 12) * Math.PI,
    night = Math.sin(turn) < 0,
    show = night ? turn - Math.PI * Math.sign(turn) : turn,
    high = Math.sin(show);
  const sx = cols * (0.5 - 0.42 * Math.cos(show)),
    limb = cy - Math.sqrt(Math.max(0, R * R - (sx - cx) ** 2));
  const size = Math.max(9, Math.min(24, cols * 0.022));
  // On a short sky the Sun and the Moon stop before they touch the top.
  const sy = Math.max(
      size + 3,
      limb + vh * 0.1 - vh * (0.1 + 0.27 * high) * dawn.rise,
    ),
    up = Math.max(0, Math.min(1, high * 3 + 0.35)) * dawn.rise,
    crust = vh * 0.21,
    // The planet closes around the words: it goes on beside their column and
    // thins out before it touches them.
    text = top + vh * 0.32 - 3,
    from = (words.left + pad) / 4 - 4,
    to = (words.right - pad) / 4 + 4,
    flow = drift * 9,
    heat = 0.3 + 0.7 * dawn.rise,
    reach = vh * 0.62,
    // Where the glow has to be gone: just short of the top of the canvas, so
    // it ends along the ring and never against a straight edge.
    rim = Math.min(0.62, (top - 4) / vh),
    thin = (s) => {
      const left = Math.max(0, Math.min(1, (rim - s) / (rim * 0.62)));
      return left * left * (3 - 2 * left);
    };
  const s = covering ? (still ? 30 : seconds()) : -1,
    dark = s < 0 ? 0 : smooth(3, 12, s) - smooth(48, 57, s),
    // Where the Moon is over the Sun, from its right side to its left.
    pass = (1 - smooth(0, 12, s) - smooth(48, 60, s)) * size * 2.1;
  for (let y = 0, k = 0; y < rows; y++)
    for (let x = 0; x < cols; x++, k++) {
      const h = R - Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      // While the planet turns, the sky and the ground below stay as they are.
      if (turning && (day ? h <= 0 || h > crust : h > 6 || h < -reach))
        continue;
      const ds = Math.sqrt((x - sx) ** 2 + (y - sy) ** 2),
        m = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16,
        near = Math.exp(-(((x - sx) / (cols * 0.34)) ** 2));
      if (day) {
        px[k] = 0;
        if (h > 0) {
          // Latitude compresses toward the limb, as it does from orbit.
          if (
            Math.min(
              1,
              (1 - h / crust) * 1.9,
              Math.max((text - y) / (vh * 0.07), (from - x) / 9, (x - to) / 9),
            ) <= m
          )
            continue;
          const lon = Math.atan2(x - cx, cy - y) * 11 + drift,
            lat = Math.sqrt(h) * 0.62;
          const c =
              noise(lon * 1.5 + 40 + drift * 0.5, lat * 2.3) * 0.65 +
              noise(lon * 4 + 9, lat * 5) * 0.35,
            g =
              noise(lon * 0.8, lat * 0.75) * 0.72 +
              noise(lon * 3, lat * 2.6) * 0.28;
          const kind =
            c > 0.63 ? EARTH.cloud : g > 0.55 ? EARTH.soil : EARTH.sea;
          const shade =
            (1 - near) * 2.1 +
            Math.exp(-h / 3) * -0.9 +
            0.55 +
            dark * 2.4 * near;
          px[k] = kind[Math.max(0, Math.min(3, Math.floor(shade + m)))];
        } else if (ds < size && up) {
          const lit = night
            ? (x - sx + (y - sy)) / size + 0.7
            : (ds / size) * 2 - 0.4;
          const red = dark * 2.6 - 0.8 - (0.5 * (x - sx)) / size > m;
          px[k] =
            s >= 0 && !night && Math.hypot(x - sx - pass, y - sy) < size * 1.02
              ? EARTH.shadow
              : (night ? (red ? EARTH.copper : EARTH.moon) : EARTH.sun)[
                  Math.max(0, Math.min(2, Math.floor(lit + m)))
                ];
        } else {
          const air = Math.exp(h / (vh * 0.085)) * 2.6 * thin(-h / vh),
            warm = night
              ? 0
              : 0.95 *
                  up *
                  Math.exp(-(ds - size) / (vh * 0.045)) *
                  thin(-h / vh) +
                dark * up * Math.exp((size - ds) / 1.8);
          if (warm > m) px[k] = EARTH.sun[warm > 0.55 + m * 0.4 ? 1 : 0];
          else {
            const l = Math.min(3, Math.floor(air + m));
            if (l) px[k] = (dark * near > m ? EARTH.dusk : EARTH.sky)[l - 1];
          }
        }
        continue;
      }
      // At night you stand at the edge of the hole. The brightest side of the
      // disk is where Lima's hour is, and matter closer in runs faster.
      const beam = 0.42 + 0.78 * near;
      let v = 0;
      if (h > 0) v = Math.exp(-h / 1.4) * 0.5 * beam * heat;
      else {
        const a = -h,
          s = a / vh,
          bend = Math.atan2(x - cx, cy - y);
        v = Math.exp(-((a / 1.7) ** 2)) * (0.62 + 0.5 * near) * heat;
        if (a < reach) {
          const band = Math.log(1 + s * 26) * 7,
            run = flow / (0.55 + s * 5);
          const threads =
            noise(bend * 9 - run, band * 1.9) * 0.62 +
            noise(bend * 26 - run * 1.7 + 31, band * 4.6) * 0.38;
          const body =
            Math.min(1, Math.max(0, (a - 2.5) / 5)) * Math.exp(-s / 0.135);
          v +=
            body *
            (0.14 + 1.75 * threads ** 2.1) *
            beam *
            heat *
            (1 - 0.86 * dark);
          v += 0.1 * Math.exp(-s / 0.24) * beam;
          v *= thin(s);
        }
        const star = hash(x, y);
        if (star > 0.9986 && v < 0.2) v = 0.3 + 0.55 * hash(y, x);
      }
      const l = Math.min(5, (v * 5 + m) | 0);
      px[k] = l ? pal[l] : h > 1 ? HOLE : 0;
    }
  land.flush();
}
new ResizeObserver(() => {
  land.fit();
  horizon();
}).observe($("footer"));
onSky(horizon);
document.addEventListener("minute", () => horizon());
let stamp = 0;
running($("footer"), (now) => {
  if (
    now - stamp < (isLight() ? 80 : 48) ||
    $("#pause").getAttribute("aria-pressed") === "true"
  )
    return;
  drift += Math.min(0.2, (now - stamp) / 1000) * 0.055;
  stamp = now;
  horizon(!covering);
});
onHour(
  () => {
    covering = true;
    horizon();
  },
  () => {
    covering = false;
    horizon();
  },
);
if (!still)
  gsap.to(dawn, {
    rise: 1,
    ease: "none",
    onUpdate: () => horizon(),
    scrollTrigger: {
      trigger: "footer",
      start: "top 70%",
      end: "bottom bottom",
      scrub: 0.5,
    },
  });

/* A comet carries what you found toward the last sky. */
function comet(x0, y0, x1, y1, seconds = 1.5) {
  if (still) return;
  const c = document.createElement("canvas");
  c.className = "comet";
  c.setAttribute("aria-hidden", "true");
  document.body.append(c);
  const b = board(c, 4);
  b.fit();
  const pal = ink(),
    q = { t: 0 };
  gsap.to(q, {
    t: 1.25,
    duration: seconds,
    ease: "power1.in",
    onComplete: () => c.remove(),
    onUpdate() {
      b.px.fill(0);
      for (let i = 0; i < 44; i++) {
        const t = q.t - i * 0.006;
        if (t < 0 || t > 1) continue;
        const x = (x0 + (x1 - x0) * t) / 4,
          y = (y0 + (y1 - y0) * t * t) / 4,
          p = 1 - i / 44,
          n = 1 + 3 * p * p;
        for (let v = -n | 0; v <= n; v++)
          for (let u = -n | 0; u <= n; u++) {
            const X = (x + u) | 0,
              Y = (y + v) | 0;
            if (
              X < 0 ||
              Y < 0 ||
              X >= b.cols ||
              Y >= b.rows ||
              u * u + v * v > n * n
            )
              continue;
            const l = Math.min(
              5,
              (p * 5 + (BAYER[(Y & 3) * 4 + (X & 3)] + 0.5) / 16) | 0,
            );
            if (l) b.px[Y * b.cols + X] = pal[l];
          }
      }
      b.flush();
    },
  });
}
/* Cassiopeia as it rises over Lima: north is down, so the W stands on its head.
   Right ascension in degrees, declination, and how far each star's rays reach. */
const CASSIOPEIA = [
  [2.29, 59.15, 5],
  [10.13, 56.54, 5],
  [14.18, 60.72, 5],
  [21.45, 60.24, 4],
  [28.6, 63.67, 3],
];
const sky = $(".sky"),
  stars = $$(".star"),
  secret = $(".secret");
const chartBoard = board(sky, 4);
// How much of each star and each line has been drawn so far.
const lit = CASSIOPEIA.map(() => 0),
  drawn = CASSIOPEIA.slice(1).map(() => 0);
let found = new Set();
try {
  found = new Set(JSON.parse(localStorage.getItem("cielo") || "[]"));
} catch {}
const chart = () => {
  stars.forEach((b, i) => {
    b.classList.toggle("on", found.has(i));
    b.setAttribute("aria-pressed", found.has(i));
  });
  secret.hidden = found.size < 5;
  if (still) place();
};
stars.forEach(
  (b, i) =>
    (b.onclick = () => {
      const before = found.size;
      const at = b.getBoundingClientRect();
      if (!found.has(i))
        comet(at.x + 22, at.y + 22, innerWidth * 0.72, innerHeight * 1.05);
      found.add(i);
      try {
        localStorage.setItem("cielo", JSON.stringify([...found]));
      } catch {}
      chart();
      if (before < 5 && found.size === 5) {
        ScrollTrigger.refresh();
        secret.scrollIntoView({ block: "center" });
        secret.focus({ preventScroll: true });
      }
    }),
);
const constellation = (time) => {
  const { cols, rows, px } = chartBoard,
    inks = ink(),
    size = (cols - 16) / 13.2;
  px.fill(0);
  const dot = (x, y, level) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows || level < 1) return;
    px[y * cols + x] = inks[Math.min(5, level)];
  };
  // Degrees shrink towards the pole, by half at this height.
  const at = CASSIOPEIA.map(([ra, dec]) => [
    Math.round(8 + (ra - 2.29) * 0.5 * size),
    Math.round(8 + (dec - 56.54) * size),
  ]);
  drawn.forEach((part, i) => {
    const [ax, ay] = at[i],
      [bx, by] = at[i + 1],
      steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    // Every third pixel, clear of both stars.
    for (let s = 7; s < steps - 6 && s < steps * part; s += 3)
      dot(
        Math.round(mix(ax, bx, s / steps)),
        Math.round(mix(ay, by, s / steps)),
        3,
      );
  });
  CASSIOPEIA.forEach(([, , reach], i) => {
    const [cx, cy] = at[i],
      on = lit[i];
    // A place still empty: four pixels around nothing.
    if (on < 0.05) {
      dot(cx, cy - 2, 2);
      dot(cx + 2, cy, 2);
      dot(cx, cy + 2, 2);
      dot(cx - 2, cy, 2);
      return;
    }
    const ray = reach * on * (1 + 0.16 * Math.sin(time * 1.7 + i * 2.1));
    for (let y = -8; y <= 8; y++)
      for (let x = -8; x <= 8; x++) {
        const far = Math.hypot(x, y),
          cross = x && y ? 0 : 1.15 - Math.abs(x + y) / (ray + 1),
          halo = 0.42 * Math.exp(-((far / ray) ** 2)),
          light = Math.max(cross, far < 1.5 ? 0.8 : halo) * on;
        const step = (BAYER[((cy + y) & 3) * 4 + ((cx + x) & 3)] + 0.5) / 16;
        dot(cx + x, cy + y, Math.floor(light * 4.4 + step));
      }
  });
  chartBoard.flush();
};
let since = 0;
const advance = (dt) => {
  lit.forEach((v, i) => {
    lit[i] = Math.min(found.has(i) ? 1 : 0, v + dt * 2.2);
  });
  // A line waits for its two stars, and for the line before it.
  drawn.forEach((v, i) => {
    const ready =
      lit[i] === 1 &&
      lit[i + 1] === 1 &&
      (!i || drawn[i - 1] === 1 || !found.has(i - 1));
    drawn[i] = Math.min(ready ? 1 : v, v + dt * 1.6);
  });
};
const place = () => {
  if (!chartBoard.fit()) return;
  if (still) for (let i = 0; i < 9; i++) advance(1);
  constellation(0);
};
new ResizeObserver(place).observe(sky);
onSky(place);
running(sky, (now) => {
  advance(Math.min(0.05, (now - since) / 1000));
  since = now;
  constellation(now / 1000);
});
const matrix = $(".matrix"),
  lamp = $(".secret input");
BAYER.forEach(
  (n) => (
    matrix.append(document.createElement("span")),
    (matrix.lastChild.textContent = n)
  ),
);
const shine = () =>
  [...matrix.children].forEach((c, i) =>
    c.classList.toggle("on", BAYER[i] < +lamp.value),
  );
lamp.addEventListener("input", shine);
shine();
chart();
tell();
setInterval(tell, 10000);
