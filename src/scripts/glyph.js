import { $$, BAYER, board, ink, mix, onSky, running, still } from "./dither.js";

// One drawing per case, each showing its own fact. `p` goes from the problem
// (0) to what changed (1), driven by the pointer on lists and by reading on
// the case page. Without a pointer or a side column, it plays in view.
const TAU = Math.PI * 2;
const soft = (x) => x * x * (3 - 2 * x);
const clamp = (x) => Math.min(1, Math.max(0, x));
const spot = (x, y, cx, cy, r) =>
  Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));

/** Two requests circle one slot. Only one of them gets in. */
function soffia({ cols, rows }, p, t) {
  const cx = cols / 2,
    cy = rows / 2,
    r = Math.min(cols, rows) * 0.27,
    q = soft(p),
    a = t * 0.7;
  const near = mix(r * 1.5, 0, q),
    // Any farther and its light would be cut by the edge.
    far = r * 1.5;
  const ax = cx + Math.cos(a) * near,
    ay = cy + Math.sin(a) * near,
    bx = cx + Math.cos(a + Math.PI) * far,
    by = cy + Math.sin(a + Math.PI) * far;
  return (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    const ring = Math.exp(-(((d - r) / (r * 0.16)) ** 2)) * 4;
    const edge = clamp((Math.min(cols, rows) * 0.5 - d) / (r * 0.8));
    const halo = d > r ? Math.exp((r - d) / (r * 0.62)) * 1.7 * edge : 0;
    const full = d < r ? q * 4.4 * clamp(1.25 - d / r) : 0;
    return (
      Math.max(ring, halo, full) +
      spot(x, y, ax, ay, r * 0.26) * 5 +
      spot(x, y, bx, by, r * 0.26) * 5 * (1 - q * 0.65)
    );
  };
}

/** Seven operations along one route. They light up in order. */
function ndc({ cols, rows }, p, t) {
  const left = cols * 0.08,
    width = cols * 0.84,
    top = rows * 0.24,
    drop = rows * 0.46;
  const curve = (x) => top + drop * ((x - left) / (width / 2) - 1) ** 2;
  const nodes = Array.from({ length: 7 }, (_, i) => {
    const x = left + (width * i) / 6;
    return [x, curve(x), clamp(p * 7.4 - i)];
  });
  const lead = left + width * p;
  const small = Math.min(cols, rows) * 0.035;
  return (x, y) => {
    const h = y - curve(x);
    let v = 0;
    if (x >= left && x <= left + width) {
      v = Math.exp(-((h / 0.9) ** 2)) * (x < lead ? 3.6 : 1.5);
      if (h > 0 && x < lead)
        v +=
          Math.exp(-h / (rows * 0.13)) * (1.5 + 0.35 * Math.sin(t + x * 0.09));
    }
    for (const [nx, ny, on] of nodes)
      v += spot(x, y, nx, ny, small * (1.1 + on * 0.9)) * (2.6 + on * 3);
    return v;
  };
}

/** 169 minutes, one block each. 90 fall away and 79 stay. */
const ORDER = Array.from({ length: 169 }, (_, i) => (i * 61) % 169);
function meteor({ cols, rows }, p) {
  const step = Math.floor(Math.min(cols, rows) / 14),
    size = step - 1,
    x0 = Math.floor((cols - step * 13) / 2),
    y0 = Math.floor((rows - step * 13) / 2);
  const cells = new Float32Array(cols * rows);
  for (let i = 0; i < 169; i++) {
    const turn = ORDER[i],
      leaving = turn < 90,
      go = leaving ? clamp((p - (turn / 90) * 0.62) / 0.38) : 0;
    if (go >= 1) continue;
    const bx = x0 + (i % 13) * step,
      by = y0 + Math.floor(i / 13) * step + Math.round(go * go * rows * 0.6);
    const light = leaving
      ? mix(1.9, 4.6, clamp(go * 5)) * (1 - go)
      : mix(1.9, 4, p);
    const tail = Math.round(go * step * 3);
    for (let y = -tail; y < size; y++)
      for (let x = 0; x < size; x++) {
        const px = bx + x,
          py = by + y;
        if (py < 0 || py >= rows || px < 0 || px >= cols) continue;
        const v = y < 0 ? light * (1 + y / (tail + 1)) * 0.6 : light;
        const k = py * cols + px;
        if (v > cells[k]) cells[k] = v;
      }
  }
  return (x, y) => cells[y * cols + x];
}

/* Writing. Each drawing is the idea of its article, small enough for a list. */
const cell = ({ cols, rows }, nx, ny) => {
  const s = Math.floor(Math.min(cols / nx, rows / ny)),
    x0 = Math.floor((cols - s * nx) / 2),
    y0 = Math.floor((rows - s * ny) / 2);
  return (x, y) => {
    const i = Math.floor((x - x0) / s),
      j = Math.floor((y - y0) / s);
    const u = (x - x0) / s - i,
      w = (y - y0) / s - j;
    const inside = i >= 0 && j >= 0 && i < nx && j < ny;
    return { i, j, u, w, s, inside, gap: u > 1 - 1.4 / s || w > 1 - 1.4 / s };
  };
};

/** The 4 x 4 square itself; the light climbs through its numbers. */
function sixteen(b, p, t) {
  const at = cell(b, 4, 4);
  const lamp = 5 + p * 11 + Math.sin(t * 0.9) * 1.5;
  return (x, y) => {
    const c = at(x, y);
    if (!c.inside || c.gap) return 0;
    const n = BAYER[c.j * 4 + c.i];
    return n < lamp ? 2.2 + (n / 15) * 2.6 : 0.5;
  };
}

/** A wall of mailboxes. One disappears. */
function mailbox(b, p) {
  const at = cell(b, 7, 5);
  return (x, y) => {
    const c = at(x, y);
    if (!c.inside || c.gap) return 0;
    const gone = c.i === 4 && c.j === 2;
    const flap =
      Math.abs(c.w - Math.abs(c.u - 0.5) * -1 - 0.55) < 0.11 ? 1.6 : 0;
    return gone ? 5 * (1 - p) + flap * (1 - p) : 1.7 + flap;
  };
}

/** Messages leave on time; an outage in the middle holds them back. */
function outage({ cols, rows }, p, t) {
  const cy = rows / 2,
    wall = cols * 0.55;
  return (x, y) => {
    let v = Math.abs(y - cy) < 0.6 ? 0.9 : 0;
    const shut = Math.exp(-(((x - wall) / 1.6) ** 2)) * (1 - p) * 5;
    if (Math.abs(y - cy) < rows * 0.36) v = Math.max(v, shut);
    for (let i = 0; i < 7; i++) {
      const run = ((i / 7 + t * 0.09) % 1) * cols * 1.1;
      const stuck = wall - 3 - i * 2.4;
      v += spot(x, y, mix(Math.min(run, stuck), run, p), cy, rows * 0.09) * 5;
    }
    return v;
  };
}

/** Words arrive as a wave; the database answers with a block. */
function decide({ cols, rows }, p, t) {
  const cy = rows / 2,
    wall = cols * 0.62;
  return (x, y) => {
    if (x < wall - 2) {
      const amp = rows * 0.24 * Math.min(1, x / (cols * 0.12));
      const w =
        cy +
        Math.sin(x * 0.42 - t * 2.4) * amp * (0.55 + 0.45 * Math.sin(x * 0.13));
      return Math.exp(-(((y - w) / (rows * 0.075)) ** 2)) * 3.4;
    }
    const on = x > wall && x < cols * 0.9 && Math.abs(y - cy) < rows * 0.3;
    return on ? 1.6 + p * 3.2 : 0;
  };
}

/** The same shape drawn four times, until it is clean. */
function fourth({ cols, rows }, p) {
  const r = Math.min(cols / 9.5, rows * 0.3);
  return (x, y) => {
    let v = 0;
    for (let i = 0; i < 4; i++) {
      const cx = cols * (0.14 + i * 0.24),
        a = Math.atan2(y - rows / 2, x - cx);
      const rough =
        (3 - i) * r * 0.13 * Math.sin(a * (3 + i * 2) + i) * (1 - p * 0.5);
      const d = Math.abs(Math.hypot(x - cx, y - rows / 2) - r - rough);
      v +=
        Math.exp(-((d / (r * 0.17)) ** 2)) *
        (1.8 + i * 0.6 + (i === 3 ? p * 1.6 : 0));
    }
    return v;
  };
}

/** One envelope that turns out to be two. */
function envelopes({ cols, rows }, p) {
  const w = cols * 0.2,
    h = rows * 0.27,
    split = p * cols * 0.24;
  const face = (x, y, cx) => {
    const u = (x - cx) / w,
      k = (y - rows / 2) / h;
    if (Math.abs(u) > 1 || Math.abs(k) > 1) return 0;
    if (Math.abs(u) > 0.93 || Math.abs(k) > 0.86) return 4.2;
    return Math.abs(k - (0.25 - Math.abs(u) * 1.1)) < 0.15 ? 4.2 : 1.3;
  };
  return (x, y) =>
    Math.max(face(x, y, cols / 2 - split), face(x, y, cols / 2 + split));
}

/** You ask to save, and the answer comes back undone. */
function commit({ cols, rows }, p) {
  const r = Math.min(cols, rows) * 0.33;
  return (x, y) => {
    const dx = x - cols / 2,
      dy = y - rows / 2,
      a = (Math.atan2(dy, dx) / TAU + 1.25) % 1,
      d = Math.abs(Math.hypot(dx, dy) - r);
    const drawn = a < 0.86 ? Math.exp(-((d / (r * 0.17)) ** 2)) : 0;
    const head = 0.86 * (1 - p) + 0.02,
      tip = (head - 0.25) * TAU;
    return (
      drawn * (a > head ? 1.3 : 3.6) +
      spot(
        x,
        y,
        cols / 2 + Math.cos(tip) * r,
        rows / 2 + Math.sin(tip) * r,
        r * 0.34,
      ) *
        5
    );
  };
}

/** One key and sixteen strangers looking at it. */
function strangers({ cols, rows }, p, t) {
  const R = Math.min(cols * 0.42, rows * 0.42);
  return (x, y) => {
    let v = spot(x, y, cols / 2, rows / 2, R * 0.26) * 5 * (1 - p * 0.85);
    const d = Math.hypot(x - cols / 2, y - rows / 2);
    v += Math.exp(-(((d - R * 0.42) / 1.1) ** 2)) * 4 * p;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + t * 0.12;
      v +=
        spot(
          x,
          y,
          cols / 2 + Math.cos(a) * R * 1.35,
          rows / 2 + Math.sin(a) * R,
          R * 0.1,
        ) * 3;
    }
    return v;
  };
}

/** One seedling comes up from a ploughed field. */
function rice({ cols, rows }, p, t) {
  const ground = rows * 0.72,
    cx = cols / 2,
    tall = rows * (0.1 + 0.46 * soft(p)),
    sway = Math.sin(t * 1.3) * cols * 0.012;
  return (x, y) => {
    if (y > ground) {
      const depth = (y - ground) / (rows - ground);
      const row = Math.sin((x - cx) * (0.75 - depth * 0.45));
      return (row > 0.1 ? 2.3 : 1) * (1 - depth * 0.75);
    }
    const up = (ground - y) / tall;
    if (up > 1.02) return 0;
    let v = 0;
    // Blades fan out from one root and bend under their own weight.
    for (let i = -3; i <= 3; i++) {
      const top = 1 - Math.abs(i) * 0.13;
      if (up > top) continue;
      const u = up / top;
      const blade =
        cx +
        (i * cols * 0.055 * u ** 1.9 + sway * u * u * 2) * (0.45 + p * 0.55);
      v = Math.max(
        v,
        Math.exp(-(((x - blade) / 0.85) ** 2)) * (4.6 - Math.abs(i) * 0.5),
      );
    }
    return v;
  };
}

/** A room full of people around a very small piece of code. */
function room({ cols, rows }, p, t) {
  const R = Math.min(cols * 0.36, rows * 0.36),
    code = R * 0.2;
  return (x, y) => {
    const dx = x - cols / 2,
      dy = y - rows / 2;
    let v = Math.abs(dx) < code && Math.abs(dy) < code ? 1.4 + p * 3.4 : 0;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU - TAU / 4;
      const talking = Math.floor(t * 1.4) % 6 === i;
      const px = Math.cos(a) * R * 1.12,
        py = Math.sin(a) * R;
      v += spot(dx, dy, px, py, R * 0.23) * (talking ? 5 : 2.7);
      const along = (dx * px + dy * py) / (px * px + py * py);
      if (
        along > 0.28 &&
        along < 0.75 &&
        Math.hypot(dx - px * along, dy - py * along) < 0.7
      )
        v = Math.max(v, 1 + p * 2);
    }
    return v;
  };
}

/** The straight answer, and every path you no longer take. */
function detour({ cols, rows }, p) {
  const cy = rows / 2,
    from = cols * 0.08,
    to = cols * 0.92;
  return (x, y) => {
    if (x < from || x > to) return 0;
    const k = (x - from) / (to - from);
    let v = Math.exp(-(((y - cy) / 0.9) ** 2)) * (4 - p * 2.4);
    for (let i = 0; i < 4; i++) {
      const start = 0.12 + i * 0.17;
      if (k < start) continue;
      const u = (k - start) / (1 - start);
      const way =
        cy +
        (i % 2 ? 1 : -1) *
          rows *
          0.42 *
          Math.sin(u * (2 + i * 0.7)) *
          Math.sqrt(u);
      const seen = soft(
        p * 1.9 - u * 0.9 > 0 ? Math.min(1, p * 1.9 - u * 0.9) : 0,
      );
      v = Math.max(
        v,
        Math.exp(-(((y - way) / 0.95) ** 2)) * (0.5 + seen * 3.6),
      );
    }
    return v + spot(x, y, to, cy, 2.2) * 5 * (1 - p * 0.6);
  };
}

/** A huge balloon around a small brain. It lets the air out. */
function ego({ cols, rows }, p, t) {
  const big =
      Math.min(cols, rows) *
      mix(0.46, 0.13, soft(p)) *
      (1 + 0.02 * Math.sin(t * 2)),
    core = Math.min(cols, rows) * 0.06;
  return (x, y) => {
    const d = Math.hypot(x - cols / 2, y - rows / 2);
    const skin = Math.exp(-(((d - big) / 1.3) ** 2)) * 4;
    const air = d < big ? 1.5 - (d / big) * 0.5 : 0;
    return Math.max(skin, air, d < core ? 5 : 0);
  };
}

/** One light, and the ones it reaches. */
function candles(b, p, t) {
  const at = cell(b, 9, 5);
  return (x, y) => {
    const c = at(x, y);
    if (!c.inside) return 0;
    const far = Math.hypot(c.i - 4, c.j - 2);
    const lit = soft(clamp(p * 6.4 + 0.9 - far));
    const flick = 0.85 + 0.15 * Math.sin(t * 3 + c.i * 2.3 + c.j * 4.1);
    const d = Math.hypot(c.u - 0.5, c.w - 0.5);
    return (
      Math.exp(-((d / (0.15 + lit * 0.17)) ** 2)) * (1.5 + lit * 4 * flick)
    );
  };
}

/** An agenda where some hours turn out to have two owners. */
function doubles({ cols, rows }, p) {
  const n = 7,
    m = 5,
    size = Math.floor(Math.min(cols / n, rows / m)),
    left = (cols - n * size) / 2,
    top = (rows - m * size) / 2,
    owned = [8, 17, 26, 30],
    apart = Math.round(soft(p) * size * 0.3);
  return (x, y) => {
    const cx = Math.floor((x - left) / size),
      cy = Math.floor((y - top) / size);
    let light = 0;
    // A doubled hour spills over its neighbors, so look around the cell.
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const a = cx + i,
          b = cy + j;
        if (a < 0 || b < 0 || a >= n || b >= m) continue;
        const u = Math.round(x - left - a * size),
          v = Math.round(y - top - b * size),
          inside = (s) =>
            u + s >= 0 && v + s >= 0 && u + s < size - 2 && v + s < size - 2;
        if (!owned.includes(b * n + a)) {
          if (inside(0)) light = Math.max(light, 1.25);
        } else if (inside(-apart)) light = Math.max(light, 4.6);
        else if (inside(apart)) light = Math.max(light, 3 - p * 0.4);
      }
    return light;
  };
}

/** A form goes to the window and comes back for the box nobody filled in. */
function returned({ cols, rows }, p, t) {
  const glass = Math.round(cols * 0.72),
    w = Math.round(rows * 0.56),
    h = Math.round(rows * 0.74),
    // There and back: it touches the glass halfway.
    go = 1 - Math.abs(soft(p) * 2 - 1),
    left = Math.round(mix(cols * 0.16, glass - w - 2, go)),
    top = Math.round((rows - h) / 2),
    line = h / 5,
    seen = clamp(p * 2.4 - 1.2);
  return (x, y) => {
    if (Math.abs(x - glass) < 1)
      return y > top + h - 4 && y < top + h ? 0 : 2.6 + go * 1.6;
    const u = x - left,
      v = y - top;
    if (u < 0 || v < 0 || u >= w || v >= h) return 0;
    if (!u || !v || u === w - 1 || v === h - 1) return 3.4;
    const row = Math.floor(v / line),
      inside = v - row * line;
    if (row === 3 && u > w * 0.16 && u < w * 0.84) {
      const rim = u < w * 0.16 + 1.5 || u > w * 0.84 - 1.5;
      if (inside < 1 || inside > line - 1.6 || rim)
        return 1.6 + seen * (3.2 + 0.4 * Math.sin(t * 3));
      return 0;
    }
    const long = [0.7, 0.5, 0.78, 0, 0.4][row] * w;
    return Math.abs(inside - line / 2) < 0.8 && u > w * 0.16 && u < long + 2
      ? 2.4 - seen
      : 0.4;
  };
}

/** Two notices, two movements, and no way to tell which is whose. */
function pairs({ cols, rows }, p, t) {
  const r = rows * 0.15,
    from = cols * 0.2,
    to = cols * 0.8,
    up = rows * 0.27,
    down = rows * 0.73,
    // It leans to one answer and then to the other, and never settles.
    lean = 0.5 + 0.5 * Math.sin(t * 1.5);
  const thread = (x, y, a, b) => {
    const k = (x - from) / (to - from);
    if (k < 0.16 || k > 0.84) return 0;
    return Math.exp(-(((y - mix(a, b, soft(k))) / 0.8) ** 2));
  };
  return (x, y) => {
    let v = 0;
    for (const cx of [from, to])
      for (const cy of [up, down]) {
        const d = Math.hypot(x - cx, y - cy);
        v = Math.max(
          v,
          Math.exp(-(((d - r) / 1.1) ** 2)) * 4.2,
          d < r ? 1.5 + p : 0,
        );
      }
    const straight = Math.max(thread(x, y, up, up), thread(x, y, down, down)),
      crossed = Math.max(thread(x, y, up, down), thread(x, y, down, up));
    return Math.max(
      v,
      straight * p * (0.9 + 3 * lean),
      crossed * p * (0.9 + 3 * (1 - lean)),
    );
  };
}

/** A panorama of five. The first one runs behind and is also the last. */
function panorama({ cols, rows }, p, t) {
  const gap = cols * 0.19,
    first = cols / 2 - gap * 2,
    size = Math.min(gap * 0.3, rows * 0.13),
    ground = rows * 0.8,
    run = soft(p),
    hop = Math.abs(Math.sin(run * 14)) * rows * 0.05 * (run < 1 ? 1 : 0);
  const person = (x, y, cx, base) => {
    const d = Math.hypot(x - cx, y - (base - size * 3.1));
    if (d < size) return 1;
    const u = Math.abs(x - cx) / (size * 1.45),
      v = (base - y) / (size * 1.9);
    return v > 0 && v < 1 && u < 1 && v < 1 - u ** 4 * 0.7 ? 1 : 0;
  };
  return (x, y) => {
    // The camera has already passed over what is lit.
    const seen = clamp((run * 1.25 * cols - x) / 6 + 1);
    for (let i = 0; i < 4; i++)
      if (person(x, y, first + gap * i, ground))
        return i ? 1.5 + seen * 0.7 : 4.6;
    if (
      person(
        x,
        y,
        first + gap * 4 * run,
        ground - hop - rows * 0.02 * (1 - run),
      )
    )
      return run > 0.02 ? 3.2 + run * 1.4 + 0.2 * Math.sin(t * 2) : 0;
    const frame =
      Math.abs(y - rows * 0.08) < 0.6 || Math.abs(y - rows * 0.92) < 0.6;
    return frame && x > cols * 0.04 && x < cols * 0.96 ? 1 + seen : 0;
  };
}

/** The window of the hut: one branch of a chestnut tree and two blossoms. */
function chestnut({ cols, rows }, p, t) {
  const h = rows * 0.86,
    w = h * 1.02,
    left = Math.round((cols - w) / 2),
    top = Math.round((rows - h) / 2),
    sway = Math.sin(t * 0.8) * 0.012;
  // The branch comes in low from the right and rises, all in window units.
  const bough = (u) =>
      0.44 + 0.42 * Math.max(0, (u - 0.28) / 0.72) ** 1.25 + sway * (1 - u) * 4,
    twig = (u) => bough(0.7) - (0.7 - u) * 2.3;
  const flowers = [
    [0.28, bough(0.28) - 0.03, clamp(p * 1.7)],
    [0.58, twig(0.58) - 0.05, clamp(p * 1.7 - 0.7)],
  ];
  return (x, y) => {
    const u = (x - left) / w,
      v = (y - top) / h;
    if (u < 0 || v < 0 || u > 1 || v > 1) return 0;
    const px = 1 / h;
    if (u < 1.6 * px || v < 1.6 * px || u > 1 - 1.6 * px || v > 1 - 1.6 * px)
      return 2.6;
    // Light gathers around each open blossom.
    let light = 0;
    for (const [fx, fy, open] of flowers) {
      const dx = u - fx,
        dy = v - fy,
        d = Math.hypot(dx, dy),
        petals =
          0.05 +
          soft(open) *
            0.085 *
            (1 + 0.28 * Math.cos(5 * Math.atan2(dy, dx) + 0.6));
      if (d < petals) return d < 0.032 && open > 0.6 ? 2.4 : 2 + soft(open) * 3;
      light += Math.exp(-((d / 0.17) ** 2)) * soft(open) * 1.5;
    }
    let wood = 0;
    if (u > 0.28)
      wood = Math.exp(-(((v - bough(u)) / (0.014 + u * 0.03)) ** 2)) * 3.4;
    if (u > 0.57 && u < 0.7)
      wood = Math.max(wood, Math.exp(-(((v - twig(u)) / 0.04) ** 2)) * 3);
    return Math.max(wood, light);
  };
}

/** Four turns. Once the first one is let finish, the rest are mostly known. */
function remembered({ cols, rows }, p, t) {
  const left = Math.round(cols * 0.1),
    width = Math.round(cols * 0.8),
    step = rows * 0.225,
    thick = Math.round(rows * 0.13),
    top = Math.round((rows - step * 3 - thick) / 2);
  return (x, y) => {
    const u = (x - left) / width;
    if (u < 0 || u > 1) return 0;
    for (let i = 0; i < 4; i++) {
      const v = y - Math.round(top + step * i);
      if (v < 0 || v >= thick) continue;
      const long = 0.7 + i * 0.1;
      if (u > long) return 0;
      // What still has to be read again retreats to the end of the bar.
      const known = i ? soft(clamp(p * 2.2 - i * 0.35)) * (long - 0.09) : 0;
      if (u < known) return v && v < thick - 1 ? 0.7 : 1.7;
      return 4.3 + 0.4 * Math.sin(t * 2 - u * 9);
    }
    return 0;
  };
}

/** Somebody calls the knight's move and somebody else makes it. */
function knight(b, p, t) {
  const at = cell(b, 6, 4),
    one = clamp(p * 1.8),
    two = clamp(p * 1.8 - 0.8);
  const px = 1 + soft(two),
    py = 3 - 2 * soft(one),
    s = Math.floor(Math.min(b.cols / 6, b.rows / 4)),
    x0 = Math.floor((b.cols - s * 6) / 2),
    y0 = Math.floor((b.rows - s * 4) / 2),
    cx = x0 + (px + 0.5) * s,
    cy = y0 + (py + 0.5) * s;
  return (x, y) => {
    const c = at(x, y);
    if (!c.inside) return 0;
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    if (d < s * 0.34) return 5;
    // The square that was named waits for the piece.
    if (c.i === 2 && c.j === 1)
      return 2.6 + 0.9 * Math.sin(t * 2.4) * (1 - two);
    return (c.i + c.j) % 2 ? 1.6 : 0.35;
  };
}

/** One drop falls in the soup, and the soup is never the same again. */
function soup({ cols, rows }, p, t) {
  const cx = cols / 2,
    top = rows * 0.52,
    r = Math.min(cols * 0.34, rows * 0.62),
    flat = 0.2,
    fall = clamp(p * 2.4),
    spread = soft(clamp(p * 1.7 - 0.7));
  return (x, y) => {
    const u = (x - cx) / r,
      v = (y - top) / (r * flat),
      d = Math.hypot(u, v);
    if (d < 1) {
      if (d > 0.88) return 4.4 - u;
      const ripple = Math.sin(d * 17 - t * 2.6);
      const stained = d < spread * 0.95;
      return stained ? 3.9 + 0.9 * ripple : 1.25 + 0.3 * ripple * p;
    }
    const w = (y - top) / (r * 0.68);
    if (w > 0 && u * u + w * w < 1) return 2.7 - 1.5 * u - 1.3 * w;
    if (w > 0.94 && w < 1.12 && Math.abs(u) < 0.36) return 2;
    if (fall > 0 && fall < 1)
      return (
        5.5 * spot(x, y, cx, mix(rows * 0.04, top, fall * fall), rows * 0.045)
      );
    return 0;
  };
}

/** A class of desks. One raised hand is lit, and its twin has left the room. */
function classroom(b, p, t) {
  const nx = 7,
    ny = 4,
    at = cell(b, nx, ny),
    s = Math.floor(Math.min(b.cols / nx, b.rows / ny)),
    x0 = Math.floor((b.cols - s * nx) / 2),
    y0 = Math.floor((b.rows - s * ny) / 2),
    // Out through the right edge, and back when the piece is over.
    out = soft(clamp(p * 1.6)) * s * 2.2;
  const head = (x, y, i, j, dx = 0) =>
    Math.hypot(
      x + 0.5 - (x0 + (i + 0.5) * s + dx),
      y + 0.5 - (y0 + (j + 0.5) * s),
    ) /
    (s * 0.33);
  const alone = clamp(p * 2 - 0.9);
  return (x, y) => {
    const twin = head(x, y, 5, 2, out);
    if (twin < 1) return 4.8 * (1 - 0.72 * clamp(p * 1.6));
    const here = head(x, y, 2, 1);
    if (here < 1) return 4.8;
    if (here < 1.9)
      return alone * (1.9 - here) * (3.4 + 0.5 * Math.sin(t * 2.2));
    const empty = head(x, y, 5, 2);
    if (empty < 1) return empty > 0.8 ? 1.6 : 0;
    const c = at(x, y);
    if (!c.inside) return 0;
    return head(x, y, c.i, c.j) < 1 ? 1.35 : 0;
  };
}

const scenes = {
  "unique-because-i-set-the-other-one-aside": classroom,
  "my-simulator-was-green-and-proved-nothing": soup,
  "gemini-prompt-cache-cancelled-turn": remembered,
  "two-agents-one-tool-call": knight,
  "compiling-is-not-evidence": returned,
  "a-payment-notification-is-not-a-payment": pairs,
  "four-queries-are-not-one-moment": panorama,
  "the-question-was-backwards": chestnut,
  "who-writes-for-humanity": candles,
  "musashi-plants-rice": rice,
  "code-was-the-easy-part": room,
  "ai-answers-too-well": detour,
  "main-character": ego,
  soffia,
  ndc,
  meteor,
  "sixteen-numbers": sixteen,
  "domain-context-before-production-access": mailbox,
  "network-asymmetry": outage,
  "db-fat-llm-light": decide,
  "fourth-time-fsm-library": fourth,
  "ndc-payment-and-cancellation": envelopes,
  "postgres-commit-rollback": commit,
  "server-centric-state": strangers,
  "two-patients-one-slot": doubles,
};

for (const canvas of $$(".glyph")) {
  const b = board(
    canvas,
    +canvas.dataset.cell || (canvas.clientHeight < 130 ? 3 : 4),
  );
  let scene = scenes[canvas.dataset.glyph],
    before = null,
    cut = 1,
    p = still ? 1 : 0,
    goal = p,
    time = 0,
    last = 0;
  const draw = () => {
    if (!b.px && !b.fit()) return;
    const inks = ink(),
      at = scene(b, p, time),
      was = cut < 1 && before(b, 1, time);
    for (let y = 0; y < b.rows; y++)
      for (let x = 0; x < b.cols; x++) {
        const threshold = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        const level = Math.min(
          5,
          Math.floor((threshold < cut ? at : was)(x, y) + threshold),
        );
        b.px[y * b.cols + x] = level > 0 ? inks[level] : 0;
      }
    b.flush();
  };
  new ResizeObserver(() => {
    if (b.fit()) draw();
  }).observe(canvas);
  onSky(draw);
  // Another drawing takes over dot by dot, in the order of the matrix.
  canvas.addEventListener("scene", ({ detail }) => {
    if (scenes[detail] === scene) return;
    before = scene;
    scene = scenes[detail];
    cut = p = still ? 1 : 0;
    goal = 1;
    if (still) draw();
  });

  if (canvas.dataset.drive === "play") {
    goal = 1;
  } else if (!still) {
    const link = canvas.closest("a");
    const set = (to) => () => (goal = to);
    if (link && matchMedia("(hover: hover)").matches) {
      link.addEventListener("pointerenter", set(1));
      link.addEventListener("pointerleave", set(0));
    } else
      new IntersectionObserver(([e]) => (goal = e.isIntersecting ? 1 : 0), {
        rootMargin: "-30% 0px -30% 0px",
      }).observe(canvas);
    link?.addEventListener("focus", set(1));
    link?.addEventListener("blur", set(0));
  }

  running(canvas, (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    cut = Math.min(1, cut + dt * 3.6);
    p += (goal - p) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(goal - p) < 0.002) p = goal;
    draw();
  });
}
