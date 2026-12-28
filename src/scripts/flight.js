import { $, $$, still } from "./dither.js";

// One click on the agency's screen, one message under it. The reply comes back
// before the next screen, so cause and effect are read in that order.
for (const root of $$(".flight")) {
  const text = JSON.parse($(".flight-text", root).textContent),
    screens = $$(".screen", root),
    messages = $$(".message", root),
    steps = $$(".steps button", root),
    reply = $(".reply", root);
  let timer;
  const show = (step) => {
    clearTimeout(timer);
    root.dataset.step = step;
    root.removeAttribute("data-sent");
    // The last screen has nothing left to send: its message stays in view.
    const wire = Math.min(step, messages.length - 1);
    screens.forEach((s, i) => s.toggleAttribute("data-on", i === step));
    messages.forEach((m, i) => m.toggleAttribute("data-on", i === wire));
    steps.forEach((b, i) =>
      i === wire
        ? b.setAttribute("aria-current", "step")
        : b.removeAttribute("aria-current"),
    );
    if (step === wire) reply.textContent = text.ready;
  };
  screens.forEach((screen, step) => {
    const act = $("button", screen),
      last = step === screens.length - 1;
    act.onclick = () => {
      if (root.hasAttribute("data-sent")) return;
      const next = () => {
        const focused = document.activeElement === act;
        show(last ? 0 : step + 1);
        if (focused)
          $(".screen[data-on] button", root).focus({ preventScroll: true });
      };
      if (last) return next();
      root.setAttribute("data-sent", "");
      reply.textContent = text.replies[step];
      timer = setTimeout(next, still ? 700 : 1400);
    };
    act.disabled = false;
  });
  steps.forEach((b, i) => {
    b.onclick = () => show(i);
    b.disabled = false;
  });
  // A field and its line in the message light up together.
  const pair = (tie) => {
    for (const el of $$("[data-tie]", root))
      el.toggleAttribute("data-lit", !!tie && el.dataset.tie === tie);
  };
  root.addEventListener("pointerover", (e) =>
    pair(e.target.closest("[data-tie]")?.dataset.tie),
  );
  root.addEventListener("pointerleave", () => pair());
}
