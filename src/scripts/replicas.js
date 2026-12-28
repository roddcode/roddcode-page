import gsap from "gsap";
import {
  $,
  $$,
  BAYER,
  board,
  fill,
  ink,
  live,
  onSky,
  still,
} from "./dither.js";

/* Replicas develop cell by cell in matrix order, once. */
if (!still)
  for (const frame of $$(".ui")) {
    // What is already being read is not covered again.
    if (frame.getBoundingClientRect().top < innerHeight) continue;
    const veil = document.createElement("canvas");
    veil.className = "veil";
    veil.setAttribute("aria-hidden", "true");
    frame.append(veil);
    const b = board(veil, 6),
      state = { p: 0 };
    const cover = () => {
      if (!b.fit()) return;
      const pal = ink(),
        { cols, rows, px } = b;
      for (let y = 0, k = 0; y < rows; y++)
        for (let x = 0; x < cols; x++, k++) {
          const v = state.p * 2.1 - (x / cols) * 0.75 - (1 - y / rows) * 0.25;
          const gap = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - v;
          px[k] =
            gap <= 0
              ? 0
              : gap < 0.16 && v > 0
                ? pal[3]
                : gap < 0.34 && v > 0
                  ? pal[1]
                  : pal[0];
        }
      b.flush();
    };
    cover();
    onSky(() => veil.isConnected && cover());
    gsap.to(state, {
      p: 1,
      duration: 1.1,
      ease: "power1.out",
      onUpdate: cover,
      onComplete: () => veil.remove(),
      scrollTrigger: { trigger: frame, start: "top 78%" },
    });
  }

/* METEOR orders. Every row is made up. */
if ($("#find")) {
  const ORDERS = [
    ["MT-20418", "900 000 118", "Av. Arequipa 1240", "Lince", "Entregado"],
    ["MT-20417", "900 000 274", "Jr. Trujillo 385", "Rímac", "En ruta"],
    ["MT-20415", "900 000 391", "Calle Berlín 512", "Miraflores", "Entregado"],
    ["MT-20412", "900 000 046", "Av. La Marina 2310", "San Miguel", "En ruta"],
    ["MT-20409", "900 000 583", "Av. Brasil 1876", "Jesús María", "Entregado"],
    ["MT-20406", "900 000 720", "Jr. Huáscar 144", "Lince", "En ruta"],
    ["MT-20403", "900 000 865", "Av. Grau 690", "Barranco", "Entregado"],
  ];
  const find = $("#find"),
    filters = $$("[data-state]"),
    plain = (t) =>
      t
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
  const display = (cell) => live.states[cell] ?? cell;
  let state = "";
  function table() {
    const hits = ORDERS.filter(
      (o) =>
        (!state || o[4] === state) &&
        plain(o.map(display).join(" ")).includes(plain(find.value.trim())),
    );
    $(".meteor tbody").replaceChildren(
      ...hits.map((o) => {
        const tr = document.createElement("tr");
        for (const cell of o)
          tr.append(
            Object.assign(document.createElement("td"), {
              textContent: display(cell),
            }),
          );
        return tr;
      }),
    );
    $(".crm-end").textContent = hits.length
      ? fill(live.orders, { n: hits.length, all: ORDERS.length })
      : live.noOrders;
  }
  find.oninput = table;
  for (const f of filters)
    f.onclick = () => {
      state = f.dataset.state;
      filters.forEach((x) => x.setAttribute("aria-pressed", x === f));
      table();
    };
  table();
  for (const control of [find, ...filters]) control.disabled = false;
}

/* The payment goes through once the web fee is out. Click it or drag it away. */
if ($("#fare")) {
  const fee = $("#fee"),
    send = $("#send"),
    verdict = $("#verdict"),
    amount = $("#amount"),
    block = board($(".fare-part canvas"), 4);
  const count = { n: 332 };
  let charged = true,
    lit = 0;
  const draw = () => {
    if (!block.fit()) return;
    const pal = ink(),
      { cols, rows, px } = block;
    for (let y = 0, k = 0; y < rows; y++)
      for (let x = 0; x < cols; x++, k++) {
        const m = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        const rest = 0.55 + (x / cols) * 0.7;
        px[k] = pal[Math.min(5, (rest + lit * 1.1 + m) | 0)];
      }
    block.flush();
  };
  new ResizeObserver(draw).observe(block.canvas);
  onSky(draw);

  const set = (next) => {
    charged = next;
    fee.setAttribute("aria-pressed", String(charged));
    verdict.className = "";
    verdict.textContent = charged ? live.fare.back : live.fare.ready;
    lit = 0;
    draw();
    const n = charged ? 332 : 320;
    gsap.to(count, {
      n,
      duration: still ? 0 : 0.35,
      overwrite: true,
      onUpdate: () => (amount.textContent = "$" + Math.round(count.n)),
    });
  };
  const home = () =>
    gsap.to(fee, {
      x: 0,
      y: 0,
      rotate: 0,
      duration: still ? 0 : 0.4,
      ease: "back.out(2)",
      overwrite: true,
    });

  let from = null,
    dragged = false;
  fee.onpointerdown = (e) => {
    dragged = false;
    if (!charged || e.button) return;
    from = [e.clientX, e.clientY];
    fee.setPointerCapture(e.pointerId);
  };
  fee.onpointermove = (e) => {
    if (!from) return;
    const x = e.clientX - from[0],
      y = e.clientY - from[1];
    if (!dragged && Math.hypot(x, y) < 5) return;
    dragged = true;
    gsap.set(fee, { x, y, rotate: Math.max(-8, Math.min(8, x / 14)) });
  };
  fee.onpointerup = fee.onpointercancel = (e) => {
    if (!from) return;
    const far = Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 56;
    from = null;
    if (!dragged) return;
    if (far && e.type === "pointerup") {
      set(false);
      gsap.set(fee, { x: 0, y: 0, rotate: 0 });
    } else home();
  };
  // A drag also ends in a click; only a plain click or a key press toggles.
  fee.onclick = () => {
    if (!dragged) set(!charged);
    dragged = false;
  };
  send.onclick = () => {
    verdict.textContent = charged ? live.fare.bad : live.fare.ok;
    verdict.className = charged ? "bad" : "ok";
    lit = charged ? 0 : 1;
    draw();
    if (still) return;
    if (charged)
      gsap.fromTo(
        fee,
        { x: 0 },
        { keyframes: { x: [0, 9, -7, 4, 0] }, duration: 0.4, ease: "none" },
      );
    else gsap.from(verdict, { x: -8, opacity: 0, duration: 0.3 });
  };
  for (const control of [fee, send]) control.disabled = false;
}

/* 13 x 13 = 169 minutes. */
if ($(".dots")) {
  const dots = $(".dots");
  for (let i = 0; i < 169; i++) dots.append(document.createElement("i"));
  const gone = [...dots.children]
    .map((el, i) => [
      el,
      BAYER[(((i / 13) | 0) & 3) * 4 + ((i % 13) & 3)] * 200 + i,
    ])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 90)
    .map(([el]) => el);
  if (still) gone.forEach((el) => el.classList.add("off"));
  else
    new IntersectionObserver(
      ([entry], watch) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        gsap.to(gone, { opacity: 0.16, duration: 0.3, stagger: 0.014 });
      },
      { rootMargin: "0px 0px -32% 0px" },
    ).observe(dots);
}
