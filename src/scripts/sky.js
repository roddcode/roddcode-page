import { BAYER, HOLE, isLight, live } from "./dither.js";
import { onHour, seconds } from "./hour.js";

// Stylized accretion disk (NASA Goddard 13326 as artistic reference, not a
// physical simulation) and a dithered Earth with an orbiting Moon. Both
// scenes precompute their heavy light field; only local highlights move.
const field = document.querySelector(".starfield"),
  canvas = field.querySelector("canvas"),
  ctx = canvas.getContext("2d"),
  pauseBtn = document.querySelector("#pause");
let light = isLight(),
  orbit = 0,
  time = 0,
  paused = false,
  rafId = 0,
  redrawId = 0,
  resizeId = 0,
  lastNow = 0,
  fieldVisible = true;
const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reduceMotion = reduceQuery.matches;

// Beside the introduction on wide screens, above it on narrow ones.
const side = () => (innerWidth > 900 ? 0.76 : 0.5);
// The page header covers the first 60px of the sky, so on narrow screens the
// drawing sits in the middle of what is left.
const HEAD = 60;
const middle = (H, wide) => {
  if (innerWidth > 900) return H * wide;
  const h = field.clientHeight;
  return (H * (HEAD + (h - HEAD) * 0.48)) / h;
};
const TAU = Math.PI * 2;
const DARK_COLORS = [
  "#131118",
  "#441e3e",
  "#aa4779",
  "#f591ca",
  "#ffcedc",
  "#fffbeb",
];
const EARTH_PALETTES = {
  ocean: ["#12233a", "#1b3d58", "#285f7e", "#3d86a4", "#79bcc9"],
  land: ["#1f3a2d", "#2e5a3a", "#487a45", "#6c9b52", "#a9b46f"],
  ice: ["#7c8d98", "#a9b8bc", "#d2d8cf", "#f3efe2", "#fffdf6"],
  cloud: ["#314a5e", "#607b8a", "#9eb2b4", "#d8ddd0", "#fffdf3"],
  moon: ["#1d172b", "#3a3048", "#70566b", "#b28294", "#f1d6d6"],
  halo: ["#6fb6c2", "#8ecad0", "#b4dcde"],
};
function pack(hexColor) {
  const n = parseInt(hexColor.slice(1), 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
const DARK_PACKED = DARK_COLORS.map(pack);
const CITY = pack("#ffd36b");
const EARTH_PACKED = {};
for (const key in EARTH_PALETTES)
  EARTH_PACKED[key] = EARTH_PALETTES[key].map(pack);

// Analytic lane field: radial shear moves inner bands faster than outer ones.
const BANDS = 24,
  ANGLES = 1024;
// Only the night needs it, so the day never pays for it.
let laneField;
const lanes = () => (laneField ??= buildLanes());
function buildLanes() {
  let seed = 4291;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const stripes = [
    { m: 3, k: 2.2, p: rnd() * TAU, a: 0.16 },
    { m: 5, k: -3.1, p: rnd() * TAU, a: 0.14 },
    { m: 8, k: 5.3, p: rnd() * TAU, a: 0.11 },
    { m: 13, k: -7.7, p: rnd() * TAU, a: 0.09 },
    { m: 21, k: 11.1, p: rnd() * TAU, a: 0.07 },
    { m: 34, k: -14.3, p: rnd() * TAU, a: 0.05 },
  ];
  const knots = [];
  for (let i = 0; i < 20; i++)
    knots.push({
      phi: rnd() * TAU,
      r: 0.06 + rnd() * 0.88,
      wPhi: 0.035 + rnd() * 0.07,
      wR: 0.035 + rnd() * 0.075,
      amp: 0.3 + rnd() * 0.5,
    });
  const out = new Float32Array(BANDS * ANGLES);
  for (let b = 0; b < BANDS; b++) {
    const rn = (b + 0.5) / BANDS;
    const row = new Float32Array(ANGLES);
    let sum = 0;
    for (let a = 0; a < ANGLES; a++) {
      const phi = (a / ANGLES) * TAU;
      let v = 0.5;
      for (const s of stripes)
        v += s.a * Math.cos(s.m * phi + s.k * rn * TAU + s.p);
      for (const k of knots) {
        const dr = (rn - k.r) / k.wR;
        if (dr * dr > 16) continue;
        let dphi = phi - k.phi;
        if (dphi > Math.PI) dphi -= TAU;
        else if (dphi < -Math.PI) dphi += TAU;
        v += k.amp * Math.exp(-(dphi * dphi) / (k.wPhi * k.wPhi) - dr * dr);
      }
      row[a] = v;
      sum += v;
    }
    const mean = sum / ANGLES;
    let sq = 0;
    for (let a = 0; a < ANGLES; a++) {
      const d = row[a] - mean;
      sq += d * d;
    }
    const std = Math.sqrt(sq / ANGLES) || 1;
    const scale = 0.195 / std;
    for (let a = 0; a < ANGLES; a++)
      out[b * ANGLES + a] = 0.5 + (row[a] - mean) * scale;
  }
  return out;
}

let darkField = null;
function getDarkField(...size) {
  const steps = fillDarkField(...size);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
function* fillDarkField(W, H, rad, cx, cy, orbitIndex) {
  const key = W + "x" + H + ":" + orbitIndex;
  if (darkField && darkField.key === key) return darkField;
  let seed = 5003;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const angle = [-0.18, 0.19, 0.035][orbitIndex],
    si = Math.sin(angle),
    co = Math.cos(angle),
    incline = [0.135, 0.24, 0.075][orbitIndex];
  const energy = new Float32Array(W * H);
  function emit(x, y, amount) {
    const u = Math.round(cx + rad * (x * co - y * si)),
      v = Math.round(cy + rad * (x * si + y * co));
    if (u >= 0 && u < W && v >= 0 && v < H) energy[v * W + u] += amount;
  }
  const tau = TAU;
  const count = Math.floor(rad * rad * 26);
  for (let i = 0; i < count; i++) {
    if (i % 9000 === 8999) yield;
    const a = tau * random(),
      r = 1.23 + Math.pow(random(), 1.65) * 5.8;
    const x = r * Math.cos(a),
      z = r * Math.sin(a),
      dist = Math.abs(x),
      back = z < 0;
    const grain = (random() + random() + random() - 1.5) * (0.035 + 0.022 * r);
    const streams =
      0.85 +
      0.22 * Math.sin(25 * r + 3 * a) +
      0.32 * Math.sin(69 * r - 7 * a + 0.9 * Math.sin(7 * a)) +
      0.18 * Math.cos(180 * r - 13 * a);
    const flux =
      streams *
      (1 - (0.68 * x) / r) *
      Math.min(1, (r - 1.23) * 9) *
      Math.exp(-0.58 * (r - 1.23));
    const bend = Math.exp((-dist * dist) / (1.8 + r * 0.45));
    const y =
      incline * z +
      (back ? -0.98 : 0.72) * bend * Math.min(1, Math.abs(z)) +
      grain;
    if (x * x + y * y > 0.945) emit(x, y, flux);
    if (back) {
      const fold = 0.97 + 0.084 * Math.abs(z) + grain * 0.45;
      if (dist < 1.95) emit(x * 0.77, fold - 0.29 * x * x, flux * 0.32);
    }
  }
  for (let i = 0; i < rad * 300; i++) {
    const a = tau * random(),
      r = 1 + Math.pow(random(), 3) * 0.2;
    emit(r * Math.cos(a), r * Math.sin(a), 0.38 * (1 - 0.48 * Math.cos(a)));
  }
  yield;
  function blur(src, r) {
    const tmp = new Float32Array(W * H),
      out = new Float32Array(W * H),
      n = 2 * r + 1;
    for (let y = 0; y < H; y++) {
      let total = 0;
      for (let x = -r; x < W; x++) {
        const k = y * W + x;
        if (x + r < W) total += src[k + r];
        if (x > r) total -= src[k - r - 1];
        if (x >= 0) tmp[k] = total / n;
      }
    }
    for (let x = 0; x < W; x++) {
      let total = 0;
      for (let y = -r; y < H; y++) {
        const k = y * W + x;
        if (y + r < H) total += tmp[k + r * W];
        if (y > r) total -= tmp[k - (r + 1) * W];
        if (y >= 0) out[k] = total / n;
      }
    }
    return out;
  }
  const fine = blur(energy, 1),
    mist = blur(blur(energy, Math.round(rad * 0.14)), Math.round(rad * 0.16));
  darkField = { key, energy, fine, mist };
  return darkField;
}

// Original, hand-simplified continent silhouettes drawn into an equirect map.
let textures = null;
function getTextures() {
  if (textures) return textures;
  const TW = 256,
    TH = 128;
  const lc = document.createElement("canvas");
  lc.width = TW;
  lc.height = TH;
  const lx = lc.getContext("2d");
  lx.fillStyle = "#000";
  lx.fillRect(0, 0, TW, TH);
  lx.fillStyle = "#fff";
  const poly = (pts) => {
    lx.beginPath();
    pts.forEach((p, i) => {
      const x = ((p[0] + 180) / 360) * TW,
        y = ((90 - p[1]) / 180) * TH;
      if (i) lx.lineTo(x, y);
      else lx.moveTo(x, y);
    });
    lx.closePath();
    lx.fill();
  };
  poly([
    [-168, 65],
    [-158, 71],
    [-130, 70],
    [-105, 73],
    [-85, 73],
    [-68, 70],
    [-58, 60],
    [-55, 52],
    [-66, 45],
    [-73, 42],
    [-76, 35],
    [-81, 25],
    [-84, 30],
    [-90, 29],
    [-97, 26],
    [-105, 20],
    [-96, 16],
    [-88, 15],
    [-83, 10],
    [-78, 8],
    [-84, 8],
    [-92, 14],
    [-102, 17],
    [-110, 23],
    [-117, 31],
    [-124, 40],
    [-124, 48],
    [-130, 55],
    [-140, 60],
    [-152, 59],
    [-163, 55],
    [-165, 60],
  ]);
  poly([
    [-78, 10],
    [-70, 12],
    [-60, 10],
    [-51, 4],
    [-49, -1],
    [-41, -3],
    [-35, -7],
    [-39, -16],
    [-48, -24],
    [-54, -34],
    [-62, -40],
    [-66, -47],
    [-70, -55],
    [-74, -50],
    [-72, -38],
    [-71, -25],
    [-76, -15],
    [-81, -5],
    [-80, 4],
  ]);
  poly([
    [-17, 21],
    [-15, 29],
    [-8, 34],
    [-1, 34],
    [8, 35],
    [20, 32],
    [32, 30],
    [36, 23],
    [43, 12],
    [51, 11],
    [49, 2],
    [42, -10],
    [40, -18],
    [35, -24],
    [31, -30],
    [25, -34],
    [18, -35],
    [12, -28],
    [11, -16],
    [12, -5],
    [8, 4],
    [-2, 5],
    [-10, 7],
    [-15, 12],
  ]);
  poly([
    [-9, 37],
    [-9, 43],
    [-4, 48],
    [1, 51],
    [5, 58],
    [11, 58],
    [16, 55],
    [22, 55],
    [28, 60],
    [36, 60],
    [41, 56],
    [37, 49],
    [30, 46],
    [27, 41],
    [20, 40],
    [15, 42],
    [12, 39],
    [5, 44],
    [-1, 39],
  ]);
  poly([
    [30, 60],
    [50, 68],
    [75, 72],
    [100, 76],
    [125, 75],
    [150, 70],
    [172, 66],
    [170, 58],
    [155, 55],
    [155, 48],
    [140, 44],
    [133, 35],
    [122, 30],
    [120, 22],
    [110, 12],
    [103, 2],
    [98, 8],
    [95, 20],
    [87, 22],
    [80, 8],
    [72, 16],
    [65, 24],
    [56, 27],
    [48, 30],
    [44, 38],
    [48, 45],
    [40, 50],
    [35, 55],
  ]);
  poly([
    [113, -22],
    [114, -15],
    [122, -13],
    [130, -11],
    [142, -11],
    [153, -25],
    [151, -36],
    [143, -39],
    [132, -32],
    [118, -35],
  ]);
  poly([
    [-45, 60],
    [-25, 70],
    [-20, 80],
    [-40, 83],
    [-58, 80],
    [-55, 70],
  ]);
  poly([
    [-179.5, -72],
    [-150, -70],
    [-120, -73],
    [-90, -70],
    [-60, -68],
    [-30, -70],
    [0, -69],
    [30, -68],
    [60, -67],
    [90, -67],
    [120, -68],
    [150, -70],
    [179.5, -72],
    [179.5, -89.5],
    [-179.5, -89.5],
  ]);
  poly([
    [43, -13],
    [50, -17],
    [48, -25],
    [44, -22],
  ]);
  poly([
    [-10, 51],
    [-2, 58],
    [-5, 59],
    [-8, 54],
  ]);
  poly([
    [130, 32],
    [137, 36],
    [143, 43],
    [145, 44],
    [141, 38],
    [134, 32],
  ]);
  poly([
    [95, 5],
    [110, 0],
    [125, -3],
    [140, -6],
    [150, -8],
    [147, -12],
    [135, -8],
    [120, -9],
    [105, -7],
  ]);
  poly([
    [170, -35],
    [177, -38],
    [174, -45],
    [167, -46],
  ]);
  const landData = lx.getImageData(0, 0, TW, TH).data;
  const land = new Uint8Array(TW * TH);
  for (let i = 0; i < TW * TH; i++) land[i] = landData[i * 4];
  function hash(ix, iy, seed) {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function vnoise(x, y, period, seed) {
    const x0 = Math.floor(x),
      y0 = Math.floor(y);
    let fx = x - x0,
      fy = y - y0;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const xa = ((x0 % period) + period) % period,
      xb = (xa + 1) % period;
    const a = hash(xa, y0, seed),
      b = hash(xb, y0, seed),
      c = hash(xa, y0 + 1, seed),
      d = hash(xb, y0 + 1, seed);
    const top = a + (b - a) * fx,
      bot = c + (d - c) * fx;
    return top + (bot - top) * fy;
  }
  const cloud = new Uint8Array(TW * TH);
  for (let y = 0; y < TH; y++) {
    const v = y / TH;
    const lat = (0.5 - v) * Math.PI;
    for (let x = 0; x < TW; x++) {
      const u = x / TW;
      const swirl =
        0.022 * Math.sin(v * 14 + 0.6) + 0.012 * Math.sin(v * 31 - 0.4);
      const uu = u + swirl;
      let n = 0;
      n += 0.46 * vnoise(uu * 7, v * 5, 7, 11);
      n += 0.27 * vnoise(uu * 15 + 2.3, v * 11 + 1.7, 15, 23);
      n += 0.17 * vnoise(uu * 31 + 5.1, v * 23 + 3.1, 31, 37);
      n += 0.1 * vnoise(uu * 63 + 9.7, v * 47 + 7.3, 63, 51);
      const bands =
        (0.78 + 0.22 * Math.cos(lat)) *
        (0.88 + 0.12 * Math.cos(lat * 4.6 + 0.7));
      let cov = (n - 0.56) * 3.0 * bands + 0.34;
      if (cov < 0) cov = 0;
      if (cov > 1) cov = 1;
      cloud[y * TW + x] = cov * 255;
    }
  }
  textures = { TW, TH, land, cloud };
  return textures;
}

function lightGeometry(W, H, orbitIndex) {
  const room = 1 - HEAD / field.clientHeight;
  const R = innerWidth > 900 ? Math.min(H * 0.34, W * 0.23) : H * room * 0.44;
  const cx = W * side(),
    cy = middle(H, 0.52);
  const moons = [
    {
      tilt: -0.36,
      flat: 0.31,
      radius: 1.85,
      period: 15,
      phase: 1.15,
      axis: -0.34,
    },
    {
      tilt: 0.22,
      flat: 0.26,
      radius: 1.78,
      period: 18,
      phase: 2.05,
      axis: -0.2,
    },
    {
      tilt: -0.58,
      flat: 0.38,
      radius: 1.95,
      period: 13,
      phase: 0.55,
      axis: -0.46,
    },
  ];
  const temps = [-0.64, -0.35, 0.55];
  const len = Math.hypot(temps[0], temps[1], temps[2]);
  const Lx = temps[0] / len,
    Ly = temps[1] / len,
    Lz = temps[2] / len;
  return {
    cx,
    cy,
    R,
    moon: moons[orbitIndex],
    Lx,
    Ly,
    Lz,
    lxy: Math.hypot(Lx, Ly),
  };
}

const bgCache = new Map();
function getBackground(W, H, scale, cols, rows, lightMode, orbitIndex) {
  const key =
    W +
    "x" +
    H +
    ":" +
    scale.toFixed(3) +
    ":" +
    (lightMode ? "L" + orbitIndex : "D");
  if (bgCache.has(key)) return bgCache.get(key);
  const bg = document.createElement("canvas");
  bg.width = W;
  bg.height = H;
  const bgx = bg.getContext("2d");
  let seed = 7331;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const geo = lightMode ? lightGeometry(W, H, orbitIndex) : null;
  const cx = W * side(),
    cy = lightMode ? geo.cy : middle(H, 0.51),
    rad = Math.min(H * 0.225, W * 0.103);
  const exclR = lightMode ? geo.R * 1.06 : rad * 1.2;
  bgx.fillStyle = lightMode ? "#7d8084" : DARK_COLORS[5];
  const starCount = Math.floor(W * 0.24);
  for (let i = 0; i < starCount; i++) {
    const x = random() * W,
      y = random() * H;
    if (Math.hypot(x - cx, y - cy) < exclR) continue;
    const s = random() ** 6 * scale;
    bgx.globalAlpha = (0.15 + random() * 0.75) * Math.sin((y / H) * Math.PI);
    bgx.fillRect(x, y, s + 1, s + 1);
    if (s > scale * 0.89) {
      bgx.fillRect(x - 3 * s, y, 7 * s, 1);
      bgx.fillRect(x, y - 3 * s, 1, 7 * s);
    }
  }
  bgx.globalAlpha = 1;
  if (lightMode) {
    const { cx: gcx, cy: gcy, R, moon } = geo;
    const rx = R * moon.radius;
    const ct = Math.cos(moon.tilt),
      st = Math.sin(moon.tilt);
    bgx.fillStyle = "#b5aea4";
    bgx.globalAlpha = 0.55;
    const dot = Math.max(1, Math.round(scale * 0.85));
    const samples = 420;
    for (let i = 0; i < samples; i++) {
      if (i % 3 === 2) continue;
      const a = (i / samples) * TAU;
      const u = Math.cos(a) * rx,
        w = Math.sin(a) * rx * moon.flat;
      const x = gcx + ct * u - st * w,
        y = gcy + st * u + ct * w;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (Math.hypot(x - gcx, y - gcy) < R * 1.025) continue;
      bgx.fillRect(x, y, dot, dot);
    }
    bgx.globalAlpha = 1;
  }
  if (bgCache.size > 4) bgCache.delete(bgCache.keys().next().value);
  bgCache.set(key, bg);
  return bg;
}

function buildDarkScene(W, H, scale, unit, cols, rows, bayer, bg, orbitIndex) {
  const rad = Math.min(H * 0.225, W * 0.103),
    cx = W * side(),
    cy = middle(H, 0.51);
  const f = getDarkField(W, H, rad, cx, cy, orbitIndex);
  const fine = f.fine,
    energy = f.energy,
    mist = f.mist;
  const angle = [-0.18, 0.19, 0.035][orbitIndex],
    si = Math.sin(angle),
    co = Math.cos(angle),
    incline = [0.135, 0.24, 0.075][orbitIndex];
  const cap = cols * rows;
  const cells = new Int32Array(cap),
    bases = new Float32Array(cap),
    thrs = new Float32Array(cap),
    dws = new Float32Array(cap),
    aws = new Float32Array(cap),
    angD = new Uint16Array(cap),
    bandD = new Uint8Array(cap),
    angA = new Uint16Array(cap),
    bandA = new Uint8Array(cap);
  let n = 0;
  const hole = [];
  for (let row = 0, y = 0; row < rows; row++, y += unit) {
    for (let col = 0, x = 0; col < cols; col++, x += unit) {
      const k = y * W + x;
      const dx = x - cx,
        dy = y - cy;
      const d = Math.hypot(dx, dy) / rad;
      if (d < 0.98) hole.push(row * cols + col);
      const edge = Math.min(
        1,
        y / (H * 0.15),
        (H - y) / (H * 0.18),
        x / (W * 0.16),
        (W - x) / (W * 0.16),
      );
      const haze = 0.13 * Math.exp(-Math.abs(d - 1.08) * 1.95);
      const power = 0.34 * fine[k] + 0.09 * energy[k] + 0.24 * mist[k] + haze;
      const u = (dx * co + dy * si) / rad;
      const v = (dy * co - dx * si) / rad;
      const offset = (v - 0.06 - 0.2 * Math.exp(-u * u * 0.42)) / incline;
      const streaks =
        0.65 +
        0.24 * Math.cos(offset * 31 + u) +
        0.11 * Math.sin(offset * 68 - u);
      const ex = Math.exp(-Math.abs(u + 0.8) * 0.32);
      const stream =
        (Math.exp(-offset * offset * 1.15) * streaks * 2.5 +
          1.7 * Math.exp(-Math.abs(offset) * 12)) *
        ex;
      const maskedPower = d < 0.978 ? 0 : power;
      const exposure = (1 - Math.exp(-stream - maskedPower)) * edge;
      const baseInten = exposure * 5;
      if (baseInten <= 0.015) continue;
      const total = stream + maskedPower + 0.0001;
      const rd = Math.hypot(u, offset);
      const bd = Math.min(
        BANDS - 1,
        Math.max(0, Math.floor(((rd - 1.08) / 5.5) * BANDS)),
      );
      const ba = Math.min(
        BANDS - 1,
        Math.max(0, Math.floor(((d - 0.95) / 2.6) * BANDS)),
      );
      cells[n] = row * cols + col;
      bases[n] = baseInten;
      thrs[n] = (BAYER[((row & 3) << 2) | (col & 3)] + 0.5) / 16;
      dws[n] = stream / total;
      aws[n] = maskedPower / total;
      angD[n] = ((Math.atan2(offset, u) / TAU + 0.5) * ANGLES) & (ANGLES - 1);
      bandD[n] = bd;
      angA[n] = ((Math.atan2(dy, dx) / TAU + 0.5) * ANGLES) & (ANGLES - 1);
      bandA[n] = ba;
      n++;
    }
  }
  const scene = {
    light: false,
    hole,
    W,
    H,
    unit,
    cols,
    rows,
    bg,
    bayer,
    count: n,
    cell: cells.subarray(0, n),
    base: bases.subarray(0, n),
    thr: thrs.subarray(0, n),
    dw: dws.subarray(0, n),
    aw: aws.subarray(0, n),
    angD: angD.subarray(0, n),
    bandD: bandD.subarray(0, n),
    angA: angA.subarray(0, n),
    bandA: bandA.subarray(0, n),
    diskShift: new Float32Array(BANDS),
    archShift: new Float32Array(BANDS),
    diskSpeed: new Float32Array(BANDS),
    archSpeed: new Float32Array(BANDS),
  };
  for (let b = 0; b < BANDS; b++) {
    const rDisk = 1.15 + ((b + 0.5) / BANDS) * 5.4;
    scene.diskSpeed[b] = 0.64 * Math.pow(1.15 / rDisk, 1.5) * (ANGLES / TAU);
    const rArch = 0.98 + ((b + 0.5) / BANDS) * 2.6;
    scene.archSpeed[b] = 0.54 * Math.pow(0.98 / rArch, 1.5) * (ANGLES / TAU);
  }
  const small = document.createElement("canvas");
  small.width = cols;
  small.height = rows;
  const sctx = small.getContext("2d");
  const imageData = sctx.createImageData(cols, rows);
  scene.small = small;
  scene.smallCtx = sctx;
  scene.imageData = imageData;
  scene.pix = new Uint32Array(imageData.data.buffer);
  return scene;
}

function buildLightScene(W, H, scale, unit, cols, rows, bayer, bg, orbitIndex) {
  const geo = lightGeometry(W, H, orbitIndex);
  const { cx, cy, R, moon, Lx, Ly, Lz, lxy } = geo;
  const tex = getTextures();
  const { TW, TH } = tex;
  const gCell = [],
    gLat = [],
    gLon = [],
    gDiff = [],
    gRim = [];
  const hCell = [],
    hGlow = [];
  const ctAxis = Math.cos(moon.axis),
    stAxis = Math.sin(moon.axis);
  const maxR2 = 1.13 * 1.13;
  for (let row = 0; row < rows; row++) {
    const py = row * unit + unit * 0.5;
    for (let col = 0; col < cols; col++) {
      const px = col * unit + unit * 0.5;
      const dx = (px - cx) / R,
        dy = (py - cy) / R;
      const r2 = dx * dx + dy * dy;
      if (r2 > maxR2) continue;
      const cell = row * cols + col;
      if (r2 <= 1) {
        const nz = Math.sqrt(1 - r2);
        const pxp = dx * ctAxis + dy * stAxis;
        const pyp = dx * stAxis - dy * ctAxis;
        const lat = Math.asin(Math.max(-1, Math.min(1, pyp)));
        const latRow = Math.max(
          0,
          Math.min(TH - 1, Math.floor((0.5 - lat / Math.PI) * TH)),
        );
        const lon = Math.atan2(pxp, nz);
        const lonCol = ((lon + Math.PI) / TAU) * TW;
        const diff = Math.max(0, dx * Lx + dy * Ly + nz * Lz);
        const edgeLit = Math.max(0, (dx * Lx + dy * Ly) / lxy);
        const rim = Math.pow(1 - nz, 2.8) * (0.18 + 0.82 * edgeLit);
        gCell.push(cell);
        gLat.push(latRow);
        gLon.push(lonCol);
        gDiff.push(diff);
        gRim.push(rim);
      } else {
        const r = Math.sqrt(r2);
        const nxn = dx / r,
          nyn = dy / r;
        const lit = Math.max(0, (nxn * Lx + nyn * Ly) / lxy);
        const glow =
          Math.exp(-(r - 1) * 24) * (0.08 + 0.92 * Math.pow(lit, 1.25));
        if (glow > 0.06) {
          hCell.push(cell);
          hGlow.push(glow);
        }
      }
    }
  }
  const scene = {
    light: true,
    W,
    H,
    unit,
    cols,
    rows,
    bg,
    bayer,
    tex,
    cx,
    cy,
    R,
    moon,
    Lx,
    Ly,
    Lz,
    gCell: Int32Array.from(gCell),
    gLat: Uint16Array.from(gLat),
    gLon: Float32Array.from(gLon),
    gDiff: Float32Array.from(gDiff),
    gRim: Float32Array.from(gRim),
    hCell: Int32Array.from(hCell),
    hGlow: Float32Array.from(hGlow),
  };
  const small = document.createElement("canvas");
  small.width = cols;
  small.height = rows;
  const sctx = small.getContext("2d");
  const imageData = sctx.createImageData(cols, rows);
  scene.small = small;
  scene.smallCtx = sctx;
  scene.imageData = imageData;
  scene.pix = new Uint32Array(imageData.data.buffer);
  return scene;
}

function buildScene(W, H, scale, unit, cols, rows, lightMode, orbitIndex) {
  const bg = getBackground(W, H, scale, cols, rows, lightMode, orbitIndex);
  const bayer = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      bayer[r * cols + c] = BAYER[((r & 3) << 2) | (c & 3)];
  return lightMode
    ? buildLightScene(W, H, scale, unit, cols, rows, bayer, bg, orbitIndex)
    : buildDarkScene(W, H, scale, unit, cols, rows, bayer, bg, orbitIndex);
}

// Once in each half of the day, the Moon covers the light. See hour.js.
let eclipse = null;
onHour(
  async () => {
    const { at, eclipse: open } = await import("./eclipse.js");
    if (seconds() < 0) return;
    eclipse = { at, draw: open(EARTH_PACKED.moon, canvas) };
    field.classList.add("covered");
    requestRender();
  },
  () => {
    eclipse = null;
    field.classList.remove("covered");
    requestRender();
  },
);
// Paused, or with reduced motion, the whole minute is one still picture.
const moment = () => {
  if (!eclipse) return null;
  const s = seconds();
  return eclipse.at(paused || reduceMotion ? 30 : s < 0 ? 60 : s);
};

function renderDark(scene, t) {
  const now = moment(),
    sun = now ? now.sun : 1;
  const { count, cell, base, thr, dw, aw, angD, bandD, angA, bandA } = scene;
  for (let b = 0; b < BANDS; b++) {
    scene.diskShift[b] = scene.diskSpeed[b] * t;
    scene.archShift[b] = scene.archSpeed[b] * t;
  }
  const shiftD = scene.diskShift,
    shiftA = scene.archShift;
  const pix = scene.pix,
    lane = lanes();
  pix.fill(0);
  for (const k of scene.hole) pix[k] = HOLE;
  for (let k = 0; k < count; k++) {
    const bD = bandD[k],
      bA = bandA[k];
    const vD = lane[(bD << 10) + ((angD[k] + shiftD[bD]) & 1023)];
    const vA = lane[(bA << 10) + ((angA[k] + shiftA[bA]) & 1023)];
    const inten =
      sun *
      base[k] *
      (1 + 0.84 * (vD - 0.5) * dw[k] + 0.72 * (vA - 0.5) * aw[k]);
    let lvl = (inten + thr[k]) | 0;
    if (lvl > 5) lvl = 5;
    if (lvl > 0) pix[cell[k]] = DARK_PACKED[lvl];
  }
  if (now) {
    const { W, H } = scene;
    const rad = Math.min(H * 0.225, W * 0.103);
    eclipse.draw(scene, t, now, W * side(), middle(H, 0.51), rad);
  }
  scene.smallCtx.putImageData(scene.imageData, 0, 0);
  ctx.clearRect(0, 0, scene.W, scene.H);
  ctx.drawImage(scene.bg, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    scene.small,
    0,
    0,
    scene.cols * scene.unit,
    scene.rows * scene.unit,
  );
}

function renderLight(scene, t) {
  const { W, H, cols, rows, unit, bayer, cx, cy } = scene;
  const { TW, land, cloud } = scene.tex;
  const spinMod = (((t * (TW / 42)) % TW) + TW) % TW;
  const cloudMod = (((t * (TW / 28) + 97) % TW) + TW) % TW;
  const now = moment(),
    sun = now ? now.sun : 1;
  scene.pix.fill(0);
  // Fully covered, there is no Earth to draw.
  const gCount = now?.covered ? 0 : scene.gCell.length;
  for (let k = 0; k < gCount; k++) {
    const cell = scene.gCell[k],
      row = scene.gLat[k];
    const th = (bayer[cell] + 0.5) / 16;
    let colf = scene.gLon[k] - spinMod;
    if (colf < 0) colf += TW;
    if (colf >= TW) colf -= TW;
    const c0 = colf | 0,
      f = colf - c0,
      c1 = (c0 + 1) & (TW - 1);
    const lv = (land[row * TW + c0] * (1 - f) + land[row * TW + c1] * f) / 255;
    let ccf = scene.gLon[k] - cloudMod;
    if (ccf < 0) ccf += TW;
    if (ccf >= TW) ccf -= TW;
    const cc0 = ccf | 0,
      cf = ccf - cc0,
      cc1 = (cc0 + 1) & (TW - 1);
    const cv =
      (cloud[row * TW + cc0] * (1 - cf) + cloud[row * TW + cc1] * cf) / 255;
    const day = scene.gDiff[k] * sun,
      rim = scene.gRim[k];
    const cloudOn = cv > 0.47 + (th - 0.5) * 0.26;
    const landOn = lv > 0.5 + (th - 0.5) * 0.16;
    let mat, s;
    if (cloudOn) {
      mat = "cloud";
      s = 0.22 + 0.76 * day + 0.42 * rim;
    } else if (landOn) {
      if (row < 16 || row > 110) {
        mat = "ice";
        s = 0.3 + 0.68 * day + 0.38 * rim;
      } else {
        mat = "land";
        s = 0.08 + 0.9 * day + 0.42 * rim;
      }
    } else {
      mat = "ocean";
      s = 0.06 + 0.9 * day + 0.68 * rim;
    }
    if (s > 1) s = 1;
    let idx = (s * 4 + th) | 0;
    if (idx > 4) idx = 4;
    scene.pix[cell] = EARTH_PACKED[mat][idx];
    // Without the Sun, the cities are left.
    if (
      mat === "land" &&
      sun < 0.7 &&
      scene.gDiff[k] > 0.2 &&
      Math.imul(row * TW + c0, 2654435761) >>> 0 < 3e8 * (0.7 - sun)
    )
      scene.pix[cell] = CITY;
  }
  const hCount = now?.covered ? 0 : scene.hCell.length;
  for (let k = 0; k < hCount; k++) {
    const cell = scene.hCell[k],
      th = (bayer[cell] + 0.5) / 16,
      glow = scene.hGlow[k];
    if (glow > 0.075 + th * 0.38) {
      const ci = glow > 0.45 ? 0 : glow > 0.24 ? 1 : 2;
      scene.pix[cell] = EARTH_PACKED.halo[ci];
    }
  }
  if (now) eclipse.draw(scene, t, now, cx, cy);
  else drawMoon(scene, t);
  scene.smallCtx.putImageData(scene.imageData, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(scene.bg, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scene.small, 0, 0, cols * unit, rows * unit);
}

function drawMoon(scene, t) {
  const { cols, rows, unit, bayer, cx, cy, R, moon, Lx, Ly, Lz } = scene;
  const a = t * (TAU / moon.period) + moon.phase;
  const rx = R * moon.radius;
  const ct = Math.cos(moon.tilt),
    st = Math.sin(moon.tilt);
  const u = Math.cos(a) * rx,
    w = Math.sin(a) * rx * moon.flat;
  const mx = cx + ct * u - st * w,
    my = cy + st * u + ct * w;
  const front = Math.sin(a) >= 0;
  const moonR = R * 0.25;
  const c0 = Math.max(0, Math.floor((mx - moonR - unit) / unit));
  const c1 = Math.min(cols - 1, Math.ceil((mx + moonR + unit) / unit));
  const r0 = Math.max(0, Math.floor((my - moonR - unit) / unit));
  const r1 = Math.min(rows - 1, Math.ceil((my + moonR + unit) / unit));
  for (let row = r0; row <= r1; row++) {
    const py = row * unit + unit * 0.5;
    for (let col = c0; col <= c1; col++) {
      const cell = row * cols + col;
      const px = col * unit + unit * 0.5;
      const nx = (px - mx) / moonR,
        ny = (py - my) / moonR;
      const rr = nx * nx + ny * ny;
      if (rr > 1) continue;
      if (!front && Math.hypot(px - cx, py - cy) <= R * 1.02) continue;
      const nz = Math.sqrt(1 - rr);
      const diff = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
      const g1 = Math.exp(
        -(((nx + 0.26) ** 2 + (ny + 0.1) ** 2) / (0.42 * 0.42)),
      );
      const g2 = Math.exp(
        -(((nx - 0.28) ** 2 + (ny - 0.06) ** 2) / (0.3 * 0.3)),
      );
      const g3 = Math.exp(
        -(((nx + 0.02) ** 2 + (ny - 0.36) ** 2) / (0.22 * 0.22)),
      );
      const albedo = Math.max(0.55, 1 - 0.2 * g1 - 0.22 * g2 - 0.16 * g3);
      const s = Math.min(1, Math.max(0, 0.03 + 0.95 * diff * albedo));
      const th = (bayer[cell] + 0.5) / 16;
      let idx = (s * 4 + th) | 0;
      if (idx > 4) idx = 4;
      scene.pix[cell] = EARTH_PACKED.moon[idx];
    }
  }
}

const sceneCache = new Map();
function measure() {
  const w = field.clientWidth,
    h = field.clientHeight;
  if (!w || !h) return null;
  // Cells stay 1.65px wide. A phone needs fewer samples behind each one.
  const scale = Math.min(w > 900 ? 2 : 1.2, 1500 / w);
  const W = Math.round(w * scale),
    H = Math.round(h * scale);
  const unit = Math.max(2, Math.round(scale * 1.65));
  const cols = Math.ceil(W / unit),
    rows = Math.ceil(H / unit);
  return { W, H, scale, unit, cols, rows };
}
// The first night is worked out over a few frames, so the page can answer to
// the visitor in between. Each step is kept, and render() finds it done.
function* prepare() {
  const size = measure();
  if (!size || light) return;
  const { W, H, scale, cols, rows } = size;
  lanes();
  yield;
  const rad = Math.min(H * 0.225, W * 0.103);
  yield* fillDarkField(W, H, rad, W * side(), middle(H, 0.51), orbit);
  yield;
  getBackground(W, H, scale, cols, rows, false, orbit);
  yield;
}
let preparing = prepare();
function render(t) {
  const size = measure();
  if (!size) return;
  const { W, H, scale, unit, cols, rows } = size;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const key = `${W}x${H}:${unit}:${light ? 1 : 0}:${orbit}`;
  let scene = sceneCache.get(key);
  if (!scene) {
    scene = buildScene(W, H, scale, unit, cols, rows, light, orbit);
    if (sceneCache.size > 6) sceneCache.delete(sceneCache.keys().next().value);
  } else {
    sceneCache.delete(key);
  }
  sceneCache.set(key, scene);

  if (light) renderLight(scene, t);
  else renderDark(scene, t);
}

function canPlay() {
  return !paused && !reduceMotion && fieldVisible && !document.hidden;
}
function tick(now) {
  rafId = 0;
  if (!canPlay()) return;
  if (preparing) {
    if (preparing.next().done) preparing = null;
    rafId = requestAnimationFrame(tick);
    return;
  }
  if (!lastNow) lastNow = now;
  // The disk turns slowly and a phone's cells are coarse: 30 pictures a second
  // look the same there and cost half. The wide Earth keeps 60 for its Moon.
  else if (now - lastNow < (light && !eclipse && innerWidth > 900 ? 12 : 28)) {
    rafId = requestAnimationFrame(tick);
    return;
  }
  const dt = (now - lastNow) / 1000;
  lastNow = now;
  if (dt > 0) time += Math.min(0.05, dt);
  render(time);
  if (canPlay()) rafId = requestAnimationFrame(tick);
}
function syncLoop() {
  if (canPlay()) {
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  } else if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
    lastNow = 0;
  }
}
function requestRender() {
  if (rafId || redrawId) return;
  redrawId = requestAnimationFrame(() => {
    redrawId = 0;
    if (!rafId) render(time);
  });
}
function syncControls() {
  field.setAttribute("aria-label", light ? live.sky.day : live.sky.night);
  if (reduceMotion) {
    pauseBtn.disabled = true;
    pauseBtn.setAttribute("aria-pressed", "true");
    pauseBtn.setAttribute("aria-label", live.sky.reduced);
    pauseBtn.title = live.sky.reduced;
  } else {
    pauseBtn.disabled = false;
    pauseBtn.setAttribute("aria-pressed", paused ? "true" : "false");
    pauseBtn.setAttribute(
      "aria-label",
      paused ? live.sky.resumeLong : live.sky.pauseLong,
    );
    pauseBtn.title = paused ? live.sky.resumeLong : live.sky.pauseLong;
  }
}
let pulse;
field.onclick = () => {
  pulse?.cancel();
  if (!reduceMotion && !paused) {
    pulse = canvas.animate(
      [
        { transform: "scale(.96)", opacity: 0.65 },
        { transform: "scale(1.015)", offset: 0.6 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 410, easing: "cubic-bezier(.2,.7,.1,1)" },
    );
  }
  orbit = (orbit + 1) % 3;
  render(time);
};
document.addEventListener("sky", () => {
  light = isLight();
  syncControls();
  render(time);
});
pauseBtn.onclick = () => {
  if (reduceMotion) return;
  paused = !paused;
  syncControls();
  syncLoop();
  if (!canPlay()) render(time);
};
const onReduceChange = () => {
  reduceMotion = reduceQuery.matches;
  syncControls();
  syncLoop();
  render(time);
};
if (reduceQuery.addEventListener)
  reduceQuery.addEventListener("change", onReduceChange);
else if (reduceQuery.addListener) reduceQuery.addListener(onReduceChange);
document.addEventListener("visibilitychange", () => {
  syncLoop();
  if (!rafId) render(time);
});
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      const next = entries.some((entry) => entry.isIntersecting);
      if (next !== fieldVisible) {
        fieldVisible = next;
        syncLoop();
        if (!rafId) render(time);
      } else if (fieldVisible) {
        syncLoop();
      }
    },
    { rootMargin: "0px", threshold: 0 },
  );
  io.observe(field);
}
new ResizeObserver(() => {
  if (rafId) return;
  cancelAnimationFrame(resizeId);
  resizeId = requestAnimationFrame(() => {
    resizeId = 0;
    if (!rafId) render(time);
  });
}).observe(field);
syncControls();
if (canPlay()) syncLoop();
else requestRender();
