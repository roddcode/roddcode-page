import { $, $$, BAYER, board, ink, onSky, running, still } from "./dither.js";

// The things you can touch inside an article.
const pick = (root, choose) => {
  const bar = $(".modes", root),
    buttons = $$("button", bar);
  const mark = () => {
    const b = $('[aria-pressed="true"]', bar);
    bar.style.setProperty("--x", `${b.offsetLeft}px`);
    bar.style.setProperty("--y", `${b.offsetTop + b.offsetHeight - 4}px`);
    bar.style.setProperty("--w", `${b.offsetWidth}px`);
  };
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        mark();
        choose(i);
      }),
  );
  new ResizeObserver(mark).observe(bar);
};

/* Sixteen numbers and the drawing they make. */
if ($("#sixteen")) {
  const root = $("#sixteen"),
    lamp = $("input", root),
    out = $("output", root),
    square = $(".square", root),
    b = board($("canvas", root), 4);
  const cells = BAYER.map((n) => {
    const s = document.createElement("span");
    s.textContent = n;
    square.append(s);
    return s;
  });
  const draw = () => {
    if (!b.fit()) return;
    const level = +lamp.value,
      color = ink()[3],
      { cols, rows, px } = b,
      r = Math.min(cols, rows) * 0.27;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const dx = x - cols / 2,
          dy = y - rows / 2,
          d = Math.hypot(dx, dy);
        const ring = Math.exp(-(((d - r * 1.08) / (r * 0.12)) ** 2)) * 1.5;
        const halo = d > r ? Math.exp((r - d) / (r * 0.75)) * 0.95 : 0;
        const tilt = dy - dx * 0.2;
        const disk =
          Math.exp(-((tilt / (r * 0.13)) ** 2)) *
          Math.exp(-Math.abs(dx) / (r * 2.1)) *
          1.5;
        const light = Math.max(d < r ? 0 : Math.max(ring, halo), disk);
        const n = BAYER[(y & 3) * 4 + (x & 3)];
        px[y * cols + x] = light * level > n + 0.5 ? color : 0;
      }
    b.flush();
    cells.forEach((c, i) => c.classList.toggle("on", BAYER[i] < level));
    out.textContent = Math.round(level);
  };
  lamp.addEventListener("input", draw);
  new ResizeObserver(draw).observe(b.canvas);
  onSky(draw);
}

/* Forty messages cross a twenty-minute outage. */
if ($("#outage")) {
  const root = $("#outage"),
    text = JSON.parse(root.dataset.text),
    canvas = $("canvas", root),
    ctx = canvas.getContext("2d"),
    score = $(".score", root);
  const COUNT = 40,
    SPAN = 50,
    DOWN = 10,
    UP = 30;
  let mode = 0,
    clock = still ? SPAN + 6 : 0,
    last = 0;
  const messages = Array.from({ length: COUNT }, (_, i) => {
    const at = (i / COUNT) * SPAN + ((i * 7) % 5) * 0.16;
    const lane = (i * 3) % 5;
    const hit = at >= DOWN && at < UP;
    // Four tries with growing waits only cover the last minutes of the outage.
    const arrives = [
      hit ? null : at,
      hit ? (UP - at < 3 ? UP + (i % 3) * 0.5 : null) : at,
      hit ? UP + 0.6 + (at - DOWN) * 0.32 : at,
    ];
    return { at, lane, hit, arrives };
  });
  const theme = () => {
    const css = getComputedStyle(root);
    return ["--accent", "--dim", "--line", "--fg"].map((v) =>
      css.getPropertyValue(v),
    );
  };
  let [accent, dim, line, fg] = theme();
  const draw = () => {
    const W = canvas.clientWidth,
      H = canvas.clientHeight,
      ratio = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * ratio)) {
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const X = (m) => 8 + ((W - 16) * m) / (SPAN + 2);
    ctx.fillStyle = line;
    for (let y = 26; y < H - 6; y += 6)
      for (let x = X(DOWN); x < X(UP); x += 6) ctx.fillRect(x, y, 2, 2);
    ctx.fillStyle = dim;
    ctx.font = '14px "Host Grotesk Variable", sans-serif';
    ctx.fillText(text.down, X(DOWN), 15);
    let lost = 0,
      late = 0;
    for (const m of messages) {
      if (m.at > clock) continue;
      const y0 = 44 + m.lane * 17,
        end = m.arrives[mode];
      let x = X(m.at),
        y = y0,
        color = fg,
        alpha = 1;
      if (m.hit && end === null) {
        const f = Math.min(1, (clock - m.at) / 3);
        lost += f === 1 ? 1 : 0;
        y = y0 + (H - 12 - y0) * f * f;
        alpha = 1 - f * 0.65;
        color = dim;
      } else if (m.hit) {
        const f = Math.min(
          1,
          Math.max(0, (clock - UP) / Math.max(0.6, end - UP)),
        );
        x = X(m.at) + (X(end) - X(m.at)) * f * f * (3 - 2 * f);
        color = accent;
        alpha = 0.45 + 0.55 * f;
        late += f === 1 ? 1 : 0;
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x) - 4, Math.round(y) - 4, 8, 8);
      ctx.globalAlpha = 1;
    }
    if (clock < SPAN) {
      ctx.fillStyle = accent;
      ctx.fillRect(X(clock), 24, 1, H - 30);
    }
    const say = `${lost} ${text.lost}, ${late} ${text.late}`;
    if (clock >= SPAN && score.textContent !== say) score.textContent = say;
    if (clock < SPAN) score.textContent = text.all;
  };
  pick(root, (i) => {
    mode = i;
    clock = still ? SPAN + 6 : 0;
    draw();
  });
  running(canvas, (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (clock > SPAN + 6) return;
    clock += dt * 11;
    draw();
  });
  new ResizeObserver(draw).observe(canvas);
  onSky(() => {
    [accent, dim, line, fg] = theme();
    draw();
  });
}

/* What you hear and what was saved are two different things. */
if ($("#commit-fate")) {
  const root = $("#commit-fate"),
    fates = $$(".fates > div", root);
  pick(root, (i) => fates.forEach((f, j) => (f.hidden = i !== j)));
}

/* Two people, one hour, four ways of keeping count. One square per second. */
if ($("#duel")) {
  const root = $("#duel"),
    say = JSON.parse(root.dataset.text),
    lanes = $$(".lane", root),
    input = $("input", root),
    THINK = 8,
    WIDTH = 24;
  let mode = 0;
  const draw = () => {
    const late = +input.value,
      first = ["ask", ...Array(THINK - 1).fill("think"), "save"];
    let second = first,
      end = say.twice;
    if (mode === 2 && late <= THINK) {
      const wait = THINK + 1 - late;
      second = [...Array(wait).fill("wait"), "ask", "no"];
      end = say.waited.replace("{n}", wait);
    } else if (late > THINK) {
      second = ["ask", "no"];
      end = say.asked;
    } else if (mode === 3) {
      second = [...first.slice(0, -1), "no"];
      end = say.refused;
    }
    [first, second].forEach((steps, i) =>
      lanes[i].replaceChildren(
        ...Array.from({ length: WIDTH }, (_, s) => {
          const cell = document.createElement("i");
          cell.className = steps[s - (i ? late : 0)] ?? "";
          return cell;
        }),
      ),
    );
    $("output", root).textContent = late;
    $(".score", root).textContent = end;
    root.classList.toggle("clash", end === say.twice);
  };
  pick(root, (i) => {
    mode = i;
    draw();
  });
  input.addEventListener("input", draw);
  draw();
}
