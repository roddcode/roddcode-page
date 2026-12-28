import { $, $$, BAYER, board, onSky, rgb } from "./dither.js";

const CELL = 4,
  THUMB = 16;
for (const dial of $$(".dial")) {
  const input = $("input", dial),
    b = board($("canvas", dial), CELL);
  const draw = () => {
    if (!b.fit()) return;
    const css = getComputedStyle(dial),
      on = rgb(css.getPropertyValue("--accent").trim()),
      off = rgb(css.getPropertyValue("--dot").trim());
    const { min, max, value } = input,
      part = (value - min) / (max - min),
      edge = (THUMB / 2 + part * (dial.clientWidth - THUMB)) / CELL;
    for (let y = 0; y < b.rows; y++)
      for (let x = 0; x < b.cols; x++) {
        const lit = x < edge,
          light = 2 + (15 * x) / b.cols;
        // The part still to come stays faint enough to read as a path.
        b.px[y * b.cols + x] =
          (lit ? light : light / 2) > BAYER[(y & 3) * 4 + (x & 3)]
            ? lit
              ? on
              : off
            : 0;
      }
    b.flush();
  };
  input.addEventListener("input", draw);
  new ResizeObserver(draw).observe(dial);
  onSky(draw);
}
