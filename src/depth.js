import { opt } from "./audio.js";
let pressure = false;
export function loadLevel(dense) {
  pressure = dense;
}
export const quality = () =>
  ({ low: 0, medium: 1, high: 2 })[opt.quality] ??
  (pressure ? 0 : innerWidth < 900 ? 1 : 2);
const tiles = [];
function kelp(i) {
  if (tiles[i]) return tiles[i];
  let el = document.createElement("canvas");
  el.width = 520;
  el.height = 470;
  let g = el.getContext("2d"),
    col = ["#48dace", "#cf80ff", "#aed955", "#de547d"][i];
  g.translate(260, 465);
  for (let j = 0; j < 23; j++) {
    let a = (j - 11) * 0.081,
      h = 175 + 235 * (0.5 + 0.5 * Math.sin(j * 44)),
      s = Math.sin(j * 17) * 33;
    g.save();
    g.rotate(a);
    g.globalAlpha = 0.22 + (0.54 * (j % 4)) / 4;
    for (let [width, ink] of [
      [16, col + "66"],
      [12, "#031733"],
      [3, col + "88"],
    ]) {
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-s, -h * 0.3, s, -h * 0.52, 0, -h);
      g.strokeStyle = ink;
      g.lineWidth = width;
      g.stroke();
    }
    for (let n = 0; n < 14; n++) {
      let u = n / 14,
        x = 3 * u * (1 - u) * (2 * u - 1) * s;
      g.beginPath();
      g.ellipse(x, -h * u, 7 + n * 0.34, 3, 0.13, 0, 7);
      g.strokeStyle = col;
      g.lineWidth = 1;
      g.stroke();
      if (n % 2) {
        g.beginPath();
        g.ellipse(x + 9, -h * u, 6, 16, 0.6, 0, 7);
        g.fillStyle = col + "55";
        g.fill();
      }
    }
    let r = 8 + ((j * 31) % 15),
      b = g.createRadialGradient(-3, -h - 4, 0, 0, -h, r);
    b.addColorStop(0, "#fffce5");
    b.addColorStop(0.24, col);
    b.addColorStop(0.77, "#183151");
    b.addColorStop(1, col);
    g.beginPath();
    g.ellipse(0, -h, r, r * 1.32, 0, 0, 7);
    g.fillStyle = b;
    g.fill();
    g.restore();
  }
  return (tiles[i] = el);
}
const mod = (a, m) => ((a % m) + m) % m;
export function depth(c, x, y, W, H, t, front = false) {
  let q = quality();
  c.save();
  if (front) {
    if (q)
      for (let j = 0; j < 12 * q; j++) {
        let a = mod(j * 977 - x * 1.65 + t * 9, W + 120) - 60,
          b = mod(j * 433 - y * 1.65 - t * 16, H + 120) - 60,
          r = 5 + (j % 8) * 3;
        let f = c.createRadialGradient(a, b, r * 0.36, a, b, r);
        f.addColorStop(0, "#ffffff00");
        f.addColorStop(0.7, "#a5fffd13");
        f.addColorStop(1, "#afffff00");
        c.fillStyle = f;
        c.fillRect(a - r, b - r, r * 2, r * 2);
      }
  } else {
    const weights = [
      1,
      Math.min(1, Math.max(0, (-x - 160) / 950)),
      Math.min(1, Math.max(0, (x - 250) / 990)),
      Math.min(1, Math.max(0, (y - 520) / 900)),
    ];
    weights.forEach((alpha, i) => {
      if (!alpha) return;
      c.globalAlpha = alpha;
      let f = c.createRadialGradient(
        W * 0.52,
        H * 0.43,
        10,
        W * 0.5,
        H * 0.55,
        Math.hypot(W, H) * 0.6,
      );
      f.addColorStop(
        0,
        ["#02344744", "#44206cab", "#324022aa", "#311434ca"][i],
      );
      f.addColorStop(1, ["#02091bf5", "#190431", "#061c23", "#030315"][i]);
      c.fillStyle = f;
      c.fillRect(0, 0, W, H);
    });
    let zone = weights.findLastIndex((a) => a > 0.5);
    if (q)
      for (let i = 0; i < 2 * q + 1; i++) {
        let z = i < 2 ? 0.15 : 0.49,
          u =
            mod(
              (i === 0 ? 480 : i === 1 ? W + 264 : i * 503) - x * z,
              W + 700,
            ) - 350,
          v =
            mod(
              (i === 0 ? H + 307 : i === 1 ? 551 : i * 607) - y * z,
              H + 760,
            ) - 380;
        c.save();
        c.translate(u, v);
        c.rotate(Math.sin(t * 0.25 + i) * 0.07 + i * 2);
        c.globalAlpha = i < 2 ? 0.28 : 0.32;
        let size = i < 2 ? 840 : 380;
        c.drawImage(
          kelp((zone + (i % 2)) % 4),
          -size * 0.5,
          -size * 0.5,
          size,
          size,
        );
        c.restore();
      }
  }
  c.restore();
}
