import { BAYER, HOLE, ink, mix, rgb } from "./dither.js";

// The minute of 10:30 in the first sky. The Moon aligns with whatever is there,
// the Earth or the black hole, and only its corona is left. This file is asked
// for during that minute, so nobody else pays for it.
const TAU = Math.PI * 2;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (s, at) => Math.exp(-(((s - at) / 0.85) ** 2));

/** Second and third contact: between them the light is fully covered. */
const COVERED = 12,
  OPENED = 48;
export const at = (s) => ({
  s,
  covered: s >= COVERED && s <= OPENED,
  // How much direct light is left.
  sun: 1 - smooth(3, COVERED, s) + smooth(OPENED, 57, s),
  corona: smooth(COVERED, 19, s) - smooth(42, OPENED, s),
  // The last bead of light, and the first one to come back.
  bead: bump(s, COVERED) + bump(s, OPENED),
});

const DEEP = rgb("#0a1522"),
  FLAME = rgb("#f591ca");
// By day the corona is pearl and warm against a sky that turned to night.
const WARM = ["#587891", "#b9c8ce", "#fff3c9", "#fffdf6"].map(rgb);

// The face of the Moon as it is always drawn, and the craters that only show
// once it is close.
const FACE = 256;
let face;
function moonFace() {
  let seed = 911;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plain = new Float32Array(FACE * FACE),
    rough = new Float32Array(FACE * FACE);
  const craters = Array.from({ length: 64 }, () => {
    const a = random() * TAU,
      r = Math.sqrt(random()) * 0.94;
    return [Math.cos(a) * r, Math.sin(a) * r, 0.025 + 0.13 * random() ** 3];
  });
  const spot = (x, y, r) => Math.exp(-(x * x + y * y) / (r * r));
  for (let j = 0, k = 0; j < FACE; j++)
    for (let i = 0; i < FACE; i++, k++) {
      const x = (i / FACE) * 2 - 1,
        y = (j / FACE) * 2 - 1;
      plain[k] = Math.max(
        0.55,
        1 -
          0.2 * spot(x + 0.26, y + 0.1, 0.42) -
          0.22 * spot(x - 0.28, y - 0.06, 0.3) -
          0.16 * spot(x + 0.02, y - 0.36, 0.22),
      );
      for (const [u, v, r] of craters) {
        const d = Math.hypot(x - u, y - v) / r;
        if (d < 1) rough[k] -= 0.2;
        else if (d < 1.3) rough[k] += 0.16;
      }
    }
  return { plain, rough };
}

export function eclipse(tones, canvas) {
  face ??= moonFace();
  let path;
  const reach = new Float32Array(1024);
  // Distances and angles around the center are worked out once per size.
  const around = (scene, cx, cy) => {
    if (scene.around) return scene.around;
    const { cols, rows, unit, W, H } = scene,
      // Clear of the header, of the lower edge and, beside it, of the words.
      far = Math.min(
        H - cy,
        cy - 45 * (H / canvas.clientHeight),
        innerWidth > 900 ? W * 0.2 : W,
      ),
      c0 = Math.max(0, Math.floor((cx - far) / unit)),
      c1 = Math.min(cols, Math.ceil((cx + far) / unit)),
      r0 = Math.max(0, Math.floor((cy - far) / unit)),
      r1 = Math.min(rows, Math.ceil((cy + far) / unit));
    const cell = [],
      dist = [],
      turn = [];
    for (let r = r0; r < r1; r++)
      for (let c = c0; c < c1; c++) {
        const x = (c + 0.5) * unit - cx,
          y = (r + 0.5) * unit - cy,
          d = Math.hypot(x, y);
        if (d > far) continue;
        cell.push(r * cols + c);
        dist.push(d);
        turn.push(((Math.atan2(y, x) / TAU + 1) * 1024) & 1023);
      }
    let seed = 1030;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({ length: 160 }, () => {
      const x = random() * W,
        y = random() * H;
      return [
        (x / unit) | 0,
        (y / unit) | 0,
        Math.hypot(x - cx, y - cy),
        random(),
        random(),
      ];
    });
    return (scene.around = {
      far,
      stars,
      cell: Int32Array.from(cell),
      dist: Float32Array.from(dist),
      turn: Uint16Array.from(turn),
    });
  };

  /* By day the Moon leaves its own orbit and later goes back to it. */
  const orbiting = (scene, t, s, r1) => {
    const { cx, cy, R, moon } = scene,
      natural = (t * TAU) / moon.period + moon.phase,
      front = Math.PI / 2;
    path ??= {};
    if (s <= OPENED && path.into === undefined) {
      let into = front + Math.floor(natural / TAU) * TAU;
      while (into - natural < 1.2) into += TAU;
      path.into = into;
    }
    let a = path.into ?? front;
    if (s < COVERED) a = mix(natural, a, smooth(0, COVERED, s));
    if (s > OPENED) {
      if (path.out === undefined) {
        // Where its orbit will have taken it by the end of the minute.
        const end = natural + ((60 - s) * TAU) / moon.period;
        path.out = Math.ceil((a + 1.2 - end) / TAU) * TAU;
      }
      a = mix(a, natural + path.out, smooth(OPENED, 60, s));
    }
    const left = Math.abs(a - (path.into ?? front)),
      near = smooth(1.35, 0, left),
      u = Math.cos(a) * R * moon.radius,
      w = Math.sin(a) * R * moon.radius * moon.flat,
      ct = Math.cos(moon.tilt),
      st = Math.sin(moon.tilt);
    return {
      x: cx + (ct * u - st * w) * (1 - near),
      y: cy + (st * u + ct * w) * (1 - near),
      r: mix(
        mix(R * 0.25, R * 1.02, near),
        r1,
        smooth(COVERED, 20, s) - smooth(41, OPENED, s),
      ),
      near,
      behind: Math.sin(a) < 0,
      whole: 1,
    };
  };
  /* At night there is none, so it comes from outside the picture. */
  const passing = (scene, cx, cy, rad, s) => {
    const into = 1 - smooth(-3, COVERED, s),
      out = smooth(OPENED, 63, s);
    return {
      x: cx + into * (scene.W - cx + rad * 1.4) - out * rad * 2.6,
      y: cy - into * rad * 1.5 + out * rad * 1.3,
      r: rad * (1.03 - 0.28 * into - 0.3 * out),
      near: 1,
      behind: false,
      whole: 1 - smooth(50, 56, s),
    };
  };

  return (scene, t, now, cx, cy, rad) => {
    const { pix, cols, rows, unit, light } = scene,
      { s, sun, corona, bead } = now,
      field = around(scene, cx, cy),
      { cell, dist, turn, far, stars } = field,
      pal = ink(),
      dusk = 1 - sun;
    const moon = light
      ? orbiting(scene, t, s, far / 2.35)
      : passing(scene, cx, cy, rad, s);

    // Long petals over fine threads. They breathe, slower than anyone notices.
    for (let i = 0; i < 1024; i++) {
      const a = (i / 1024) * TAU;
      reach[i] =
        0.46 +
        0.3 * Math.cos(2 * (a + 0.5)) +
        0.24 * Math.sin(3 * a + 1.9 + 0.07 * t) +
        0.2 * Math.sin(7 * a + 0.4 - 0.11 * t) +
        0.08 * Math.sin(23 * a + 0.4 * Math.sin(0.3 * t)) +
        0.05 * Math.sin(47 * a + 2 - 0.2 * t);
      reach[i] = (light ? 1.6 : 2.1) / Math.max(0.15, reach[i]);
    }
    for (let k = 0; k < cell.length; k++) {
      const c = cell[k];
      if (pix[c] && !now.covered) continue;
      const m = (BAYER[(((c / cols) & 3) << 2) | ((c % cols) & 3)] + 0.5) / 16,
        d = dist[k] / moon.r - 1,
        edge = 1 - dist[k] / far;
      let v = 0;
      if (corona > 0 && d > -0.05) {
        const h = d > 0 ? d : 0,
          fade = clamp(light ? (edge - 0.16) / 0.4 : edge / 0.42);
        v =
          corona *
          (0.75 * Math.exp(-h * 11) + 0.95 * Math.exp(-h * reach[turn[k]])) *
          fade *
          (2 - fade);
      }
      if (light) {
        // Night opens around the Moon, and closes in a circle.
        const dark = dusk * smooth(0, 0.4, edge),
          c4 = (v * (0.7 + 0.3 * Math.min(1, v)) * 4 + m) | 0,
          sky = (dark * 5 + m) | 0;
        if (c4) pix[c] = WARM[Math.min(3, c4 - 1)];
        else if (sky) pix[c] = pal[Math.min(5, sky)];
      } else {
        const l = Math.min(5, (v * 5 + m) | 0);
        if (l) pix[c] = pal[l];
      }
    }

    // Stars come out, the brightest first.
    for (const [x, y, d, size, turnOn] of stars) {
      if (d < moon.r * 1.3 || (light && d > far * 0.74)) continue;
      const up =
        clamp((dusk - 0.35 - 0.5 * turnOn) * 5) *
        (0.72 + 0.28 * Math.sin(t * (0.7 + size) + turnOn * 40));
      const l = (up * (1.2 + 3.6 * size * size) + 0.5) | 0;
      if (!l) continue;
      const tone = light ? WARM[Math.min(3, l)] : pal[Math.min(5, l + 1)];
      const dot = (u, v, c) => {
        if (u >= 0 && v >= 0 && u < cols && v < rows) pix[v * cols + u] = c;
      };
      dot(x, y, tone);
      if (l > 3) {
        const ray = light ? WARM[0] : pal[2];
        dot(x - 1, y, ray);
        dot(x + 1, y, ray);
        dot(x, y - 1, ray);
        dot(x, y + 1, ray);
      }
    }

    // The Moon wanes as it aligns: the light it had goes behind it.
    const z = mix(0.55, -1.5, dusk),
      len = Math.hypot(0.64, 0.35, z),
      lx = -0.64 / len,
      ly = -0.35 / len,
      lz = z / len,
      { plain, rough } = face,
      c0 = Math.max(0, Math.floor((moon.x - moon.r) / unit)),
      c1 = Math.min(cols - 1, Math.ceil((moon.x + moon.r) / unit)),
      r0 = Math.max(0, Math.floor((moon.y - moon.r) / unit)),
      r1 = Math.min(rows - 1, Math.ceil((moon.y + moon.r) / unit));
    for (let r = r0; r <= r1; r++) {
      const ny = ((r + 0.5) * unit - moon.y) / moon.r;
      for (let c = c0; c <= c1; c++) {
        const nx = ((c + 0.5) * unit - moon.x) / moon.r,
          q = nx * nx + ny * ny;
        if (q > 1) continue;
        const m = (BAYER[((r & 3) << 2) | (c & 3)] + 0.5) / 16;
        if (moon.whole < 1 && m > moon.whole) continue;
        if (
          moon.behind &&
          Math.hypot((c + 0.5) * unit - cx, (r + 0.5) * unit - cy) <=
            scene.R * 1.02
        )
          continue;
        const f =
            (((ny + 1) * 0.5 * (FACE - 1)) | 0) * FACE +
            (((nx + 1) * 0.5 * (FACE - 1)) | 0),
          stone = plain[f] + rough[f] * moon.near,
          lit = Math.max(0, nx * lx + ny * ly + Math.sqrt(1 - q) * lz),
          l = Math.min(4, ((0.03 + 0.95 * lit * stone) * 4 + m) | 0);
        // Fully covered, a little earthshine still draws its seas.
        pix[r * cols + c] =
          l || (1 - dusk * 0.62) * stone > m ? tones[l] : light ? DEEP : HOLE;
      }
    }

    // Flames on the edge, thinner than the corona and gone with it.
    const wide = Math.max(1, Math.min(4, Math.round(moon.r / unit / 26)));
    if (light && corona > 0.2)
      for (const [a, tall] of [
        [-2.2, 5],
        [-0.55, 3],
        [1.02, 4],
        [2.75, 3],
      ])
        for (let i = -wide; i <= wide; i++) {
          const h =
            ((corona * tall * wide) / 4) * (1 - (i / (wide + 0.5)) ** 2);
          for (let j = -1; j < h; j++) {
            const b = a + (i * unit) / moon.r,
              c = ((moon.x + Math.cos(b) * (moon.r + j * unit)) / unit) | 0,
              r = ((moon.y + Math.sin(b) * (moon.r + j * unit)) / unit) | 0;
            if (c >= 0 && r >= 0 && c < cols && r < rows)
              pix[r * cols + c] = FLAME;
          }
        }

    if (bead > 0.02) {
      // The Moon crosses from the upper right to the lower left.
      const a = s < 30 ? Math.PI - 0.36 : -0.36,
        bx = Math.round((moon.x + Math.cos(a) * moon.r) / unit),
        by = Math.round((moon.y + Math.sin(a) * moon.r) / unit),
        size = Math.max(5, (moon.r / unit) * 0.11),
        n = Math.ceil(size * 6);
      for (let y = -n; y <= n; y++)
        for (let x = -n; x <= n; x++) {
          const c = bx + x,
            r = by + y;
          if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
          const X = Math.abs(x),
            Y = Math.abs(y),
            v =
              bead *
              (2.4 * Math.exp(-(x * x + y * y) / (size * size)) +
                1.1 * Math.exp(-Y / 1.1 - X / (size * 1.7)) +
                1.1 * Math.exp(-X / 1.1 - Y / (size * 1.7)));
          const m = (BAYER[((r & 3) << 2) | (c & 3)] + 0.5) / 16;
          const l = (Math.min(1, v) * 5 + m) | 0;
          if (l > 1)
            pix[r * cols + c] = light
              ? WARM[Math.min(3, l - 2)]
              : pal[Math.min(5, l)];
        }
    }
  };
}
