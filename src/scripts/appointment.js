import gsap from "gsap";
import {
  $,
  $$,
  BAYER,
  board,
  fill,
  ink,
  live,
  mix,
  onSky,
  running,
  still,
} from "./dither.js";
import { onHour } from "./hour.js";

/* The appointment: two requests fall toward one slot. */
const stage = $(".stage"),
  chats = { l: $(".chat.l"), r: $(".chat.r") },
  told = $(".told p"),
  play = $("#play"),
  slot = $(".slot small"),
  feed = $("#feed");
const s = { l: 0, r: 0, y: 0, shut: 0, fling: 0, again: 0 };
let winner = "l";
const names = { l: "Lucía", r: "Marco", y: live.you.who };
// Once in each half of the day the reader is the third patient, and wins.
const yours = () => winner === "y";
const guest = [$(".chat.y"), $(".people .you")];
const other = () => (winner === "l" ? "r" : "l");
const log = (text, kind, when = live.now) => {
  const li = document.createElement("li");
  li.className = kind;
  const small = document.createElement("small");
  small.textContent = when;
  li.append(text, small);
  feed.prepend(li);
  while (feed.children.length > 8) feed.lastChild.remove();
  if (!still && when === live.now)
    gsap.from(li, { opacity: 0, y: -10, duration: 0.35, ease: "power3.out" });
};
const tag = (side, text, ok) => {
  const el = $(`[data-tag=${side}]`);
  el.textContent = text;
  el.classList.toggle("ok", !!ok);
};
function clear() {
  feed.replaceChildren();
  for (const [text, kind, when] of live.feed) log(text, kind, when);
  $("#bookings").textContent = yours() ? "3" : "2";
  slot.textContent = yours() ? live.you.saved : live.free;
  if (yours()) log(fill(live.created, { who: names.y }), "ok");
  for (const side of ["l", "r"]) tag(side, live.typing);
}
clear();
for (const b of $$(".bot"))
  b.onclick = () => {
    const on = b.getAttribute("aria-checked") !== "true";
    b.setAttribute("aria-checked", on);
    log(
      fill(on ? live.botOn : live.botOff, { who: b.dataset.who }),
      on ? "" : "man",
    );
  };

const ring = board($("canvas", stage), 4);
let geo;
function measure() {
  if (!ring.fit()) return;
  const { cols, rows } = ring;
  const cx = cols / 2,
    cy = rows * 0.395,
    R = Math.min(cols * 0.29, rows * 0.19);
  // The light around the hour is gone before the canvas ends, in a circle.
  const last = (rows * 0.84 - cy) / R;
  const dist = new Float32Array(cols * rows),
    ang = new Float32Array(cols * rows);
  // Everything that does not move is worked out once per size.
  const still4 = ["halo", "edge", "lock", "heat"].map(
    () => new Float32Array(cols * rows),
  );
  for (let y = 0, k = 0; y < rows; y++)
    for (let x = 0; x < cols; x++, k++) {
      dist[k] = Math.hypot(x - cx, y - cy) / R;
      ang[k] = Math.atan2(y - cy, x - cx);
      const out = dist[k] - 1;
      const left = Math.max(0, Math.min(1, (last - dist[k]) / (last - 1.1)));
      still4[0][k] = out > 0 ? 0.3 * Math.exp(-out * 1.5) * left : 0;
      still4[1][k] = 0.34 * Math.exp(-out * out * 900);
      still4[2][k] = 1.15 * Math.exp(-out * out * 420);
      still4[3][k] = out > 0 ? 0.42 * Math.exp(-out * 3.4) * left : 0;
    }
  geo = {
    dist,
    ang,
    cx,
    cy,
    R,
    still4,
    far: (rows * 0.36) / R,
  };
}
function path(side, t, fling = 0) {
  const from = { l: -Math.PI / 2, r: Math.PI / 2, y: 0.1 }[side] - 0.5;
  const wins = side === winner;
  const e = t * t;
  let r = mix(geo.far, wins ? 1 : 1.32, e),
    a = from + 2.1 * e;
  if (!wins && fling) {
    r = mix(1.32, geo.far * 1.7, fling * fling);
    a = from + 2.1 + 1.7 * Math.sqrt(fling);
  }
  return [
    geo.cx + Math.cos(a) * r * geo.R,
    geo.cy + Math.sin(a) * r * geo.R,
    a,
  ];
}
function paint(now = 0) {
  if (!geo) return;
  const { cols, rows, px } = ring,
    { dist, ang, still4 } = geo,
    [halo, edge, lock, heat] = still4,
    pal = ink(),
    spin = still ? 0 : now / 1000;
  const hit = path(winner, 1)[2];
  const blobs = [];
  const trail = (side, t, power) => {
    for (let i = 0; i < 16; i++) {
      const f = side !== winner && s.fling > 0;
      const q = f ? 1 : t - i * 0.014;
      if (q <= 0) break;
      const [x, y] = path(
        side,
        q,
        f ? Math.max(0.0001, s.fling - i * 0.012) : 0,
      );
      blobs.push([x, y, power * (1 - i / 16), 2.1 - i * 0.07]);
    }
  };
  if (s[winner] > 0 && s.shut < 0.12) trail(winner, s[winner], 1.5);
  for (const late of ["l", "r"])
    if (late !== winner && s[late] > 0 && s.fling < 1)
      trail(late, s[late], 1.4);
  if (s.again > 0 && s.again < 1) trail(winner, s.again, 1.1);
  const echo = s.again > 0.96 ? 1 : 0;
  for (let y = 0, k = 0; y < rows; y++)
    for (let x = 0; x < cols; x++, k++) {
      const d = dist[k];
      let v = 0;
      if (d > 0.8 && d < 4.4) {
        const a = ang[k];
        const swirl =
          d > 1
            ? 0.62 +
              0.24 * Math.sin(3 * a + 7 * d - spin * 1.5) +
              0.2 * Math.sin(7 * a - 11 * d - spin * 2.3)
            : 0;
        v = halo[k] * swirl + edge[k];
        if (s.shut > 0) {
          let da = Math.abs(a - hit) % 6.28318;
          if (da > Math.PI) da = 6.28318 - da;
          const lit = Math.max(0, Math.min(1, (s.shut * 3.6 - da) * 2.4));
          v += lit * (lock[k] + heat[k] * swirl);
        }
        if (echo) v += 0.2 * lock[k];
      }
      field[k] = v;
    }
  for (const [bx, by, p, rad] of blobs) {
    const reach = 9;
    for (
      let y = Math.max(0, (by - reach) | 0);
      y < Math.min(rows, by + reach);
      y++
    )
      for (
        let x = Math.max(0, (bx - reach) | 0);
        x < Math.min(cols, bx + reach);
        x++
      ) {
        const q = (x - bx) ** 2 + (y - by) ** 2;
        field[y * cols + x] += p * Math.exp(-q / (rad * rad * 1.6));
      }
  }
  for (let y = 0, k = 0; y < rows; y++) {
    const calm = Math.max(0, Math.min(1, (rows * 0.86 - y) / (rows * 0.13)));
    for (let x = 0; x < cols; x++, k++) {
      if (field[k] < 0.004) {
        px[k] = 0;
        continue;
      }
      const v = (1 - Math.exp(-field[k] * 1.25)) * calm;
      const l = Math.min(
        5,
        (v * 5 + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16) | 0,
      );
      px[k] = l ? pal[l] : 0;
    }
  }
  ring.flush();
}
let field = new Float32Array(1);
function resize() {
  measure();
  field = new Float32Array(ring.cols * ring.rows);
  paint(performance.now());
}
resize();
new ResizeObserver(resize).observe(stage);
onSky(() => paint(performance.now()));

const say = (text) => (told.textContent = text);
const steps = $$("#decisions li");
function highlight(current) {
  steps.forEach((step, i) => {
    if (i === current) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  });
}
let playback;
const show = (reply) =>
  gsap.fromTo(
    reply,
    { autoAlpha: 0, y: 10 },
    { autoAlpha: 1, y: 0, duration: 0.35, ease: "power3.out" },
  );
function run() {
  if (playback && playback.progress() < 1) {
    playback.progress(1);
    paint();
    return;
  }
  if (yours()) return bounce();
  const w = winner,
    o = other(),
    yes = $(".re", chats[w]),
    no = $(".re", chats[o]);
  clear();
  Object.assign(s, { l: 0, r: 0, shut: 0, fling: 0, again: 0 });
  gsap.set($$(".re"), { autoAlpha: 0 });
  yes.textContent = live.yes;
  no.textContent = live.no;
  yes.classList.add("yes");
  no.classList.remove("yes");
  play.textContent =
    document.documentElement.lang === "es" ? "Ver resultado" : "Show result";
  highlight(0);
  const tl = gsap.timeline({
    defaults: { ease: "none" },
    onComplete() {
      winner = o;
      highlight(2);
      play.textContent = fill(live.again, { who: names[o] });
    },
  });
  playback = tl;
  tl.call(say, [live.told[0]], 0)
    .to(s, { [w]: 1, duration: 1.5 }, 0)
    .to(s, { [o]: 1, duration: 1.65 }, 0.05)
    .to(s, { shut: 1, duration: 0.7, ease: "power2.out" }, 1.45)
    .to(s, { fling: 1, duration: 1.1 }, 1.7)
    .call(
      () => {
        say(fill(live.told[1], { who: names[w] }));
        highlight(1);
        slot.textContent = live.saved;
        $("#bookings").textContent = "3";
        log(fill(live.created, { who: names[w] }), "ok");
        tag(w, live.confirmed, true);
      },
      [],
      1.5,
    )
    .fromTo(
      yes,
      { autoAlpha: 0, y: 10 },
      { autoAlpha: 1, y: 0, duration: 0.35, ease: "power3.out" },
      2,
    )
    .fromTo(
      no,
      { autoAlpha: 0, y: 10 },
      { autoAlpha: 1, y: 0, duration: 0.35, ease: "power3.out" },
      3,
    )
    .call(
      () => {
        tag(o, live.choosing);
        log(fill(live.offered, { who: names[o] }), "");
      },
      [],
      3,
    )
    .call(() => say(fill(live.told[2], { who: names[w] })), [], 5)
    .to(s, { again: 1, duration: 1.1 }, 5)
    .call(
      () => {
        say(live.told[3]);
        log(fill(live.repeated, { who: names[w] }), "");
      },
      [],
      6.1,
    )
    .to({}, { duration: 0.6 });
  if (still) {
    tl.progress(1);
    paint();
  }
}
/* The hour is the reader's: both messages arrive and neither gets in. */
function bounce() {
  const replies = ["l", "r"].map((side) => $(".re", chats[side]));
  clear();
  Object.assign(s, { l: 0, r: 0, y: 1, shut: 1, fling: 0, again: 0 });
  gsap.set(replies, { autoAlpha: 0 });
  for (const reply of replies) {
    reply.textContent = live.no;
    reply.classList.remove("yes");
  }
  const send = play.textContent;
  play.textContent =
    document.documentElement.lang === "es" ? "Ver resultado" : "Show result";
  highlight(0);
  const offer = (side) => () => {
    tag(side, live.choosing);
    log(fill(live.offered, { who: names[side] }), "");
  };
  playback = gsap
    .timeline({
      defaults: { ease: "none" },
      onComplete() {
        highlight(2);
        play.textContent = send;
      },
    })
    .call(say, [live.you.told[0]], 0)
    .to(s, { l: 1, duration: 1.5 }, 0)
    .to(s, { r: 1, duration: 1.5 }, 0.05)
    .to(s, { fling: 1, duration: 1.1 }, 1.55)
    .call(
      () => {
        say(live.you.told[1]);
        highlight(1);
      },
      [],
      1.6,
    )
    .add(show(replies[0]), 2)
    .call(offer("l"), [], 2)
    .add(show(replies[1]), 2.5)
    .call(offer("r"), [], 2.5)
    .call(say, [live.you.told[2]], 5)
    .to(s, { again: 1, duration: 1.1 }, 5)
    .call(
      () => {
        say(live.told[3]);
        log(fill(live.repeated, { who: names.y }), "");
      },
      [],
      6.1,
    )
    .to({}, { duration: 0.6 });
  if (still) {
    playback.progress(1);
    paint();
  }
}

/* Whoever is here at 10:30 already has it. Their message falls into the slot
   the first time they look, and the two patients come later. */
const start = [told.textContent, play.textContent];
const fresh = (who, [text, button]) => {
  winner = who;
  clear();
  gsap.set($$(".re"), { autoAlpha: 0 });
  Object.assign(s, { l: 0, r: 0, y: 0, shut: 0, fling: 0, again: 0 });
  steps.forEach((step) => step.removeAttribute("aria-current"));
  for (const el of guest) el.hidden = !yours();
  say(text);
  play.textContent = button;
  paint(performance.now());
};
let open = false,
  seen;
onHour(
  () => {
    open = true;
    seen = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        await playback?.then();
        if (!open) return;
        fresh("y", [live.you.start, start[1]]);
        if (still) {
          Object.assign(s, { y: 1, shut: 1 });
          return paint();
        }
        playback = gsap
          .timeline({ defaults: { ease: "none" } })
          .from(guest[0], { autoAlpha: 0, y: 10, duration: 0.35 }, 0)
          .to(s, { y: 1, duration: 1.5 }, 0.2)
          .to(s, { shut: 1, duration: 0.7, ease: "power2.out" }, 1.65);
      },
      { threshold: 0.5 },
    );
    seen.observe(stage);
  },
  async () => {
    open = false;
    seen.disconnect();
    // Nobody loses a result they are still reading.
    // Whoever plays it again in the meantime gets the same courtesy.
    while (playback?.progress() < 1) {
      await playback.then();
      await new Promise((done) => setTimeout(done, 4000));
    }
    if (yours() && !open) fresh("l", start);
  },
);
play.onclick = run;
play.disabled = false;
for (const bot of $$(".bot")) bot.disabled = false;
running(stage, paint);
