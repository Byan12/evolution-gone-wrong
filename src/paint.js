import { quality, budget } from "./depth.js";
import {
  PI,
  TAU,
  C,
  S,
  h,
  range,
  delta,
  dist,
  angle,
  ports,
  pose,
  point,
  genes,
  ratio,
  clamp,
} from "./genes.js";
export const canvas = document.querySelector("#sea");
export let c = canvas.getContext("2d", { alpha: false }),
  W,
  H,
  now = 0;
export function resize() {
  W = innerWidth;
  H = innerHeight;
  const level = budget();
  const d = Math.min(
    devicePixelRatio,
    [1, 1, 1.25, 1.7][level],
    [840, 1152, 1600, 2100][level] / Math.max(W, H),
    Math.sqrt([410000, 800000, 1460000, 2600000][level] / (W * H)),
  );
  if (
    canvas.width !== Math.floor(W * d) ||
    canvas.height !== Math.floor(H * d)
  ) {
    canvas.width = W * d;
    canvas.height = H * d;
  }
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
resize();
addEventListener("resize", resize);
export function onLayer(layer, paint) {
  const main = c;
  try {
    c = layer;
    paint();
  } finally {
    c = main;
  }
}
export function time(t) {
  now = t;
}
export function dot(x, y, r, col, stroke = null, l = 1) {
  c.beginPath();
  c.arc(x, y, Math.max(0.01, r), 0, TAU);
  fill(col, stroke, l);
}
export function fill(f, s, l = 1) {
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (s) {
    c.lineWidth = l;
    c.strokeStyle = s;
    c.stroke();
  }
}
export function line(x, y, u, v, col, l = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  fill(null, col, l);
}
export function radial(x, y, r, ...colors) {
  let g = c.createRadialGradient(x, y, 0, x, y, Math.max(0.1, r));
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
const glows = new Map();
export function glow(x, y, r, col, alpha = 0.5) {
  if (!glows.has(col)) {
    let a = document.createElement("canvas");
    a.width = a.height = 128;
    let b = a.getContext("2d"),
      g = b.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, col);
    g.addColorStop(0.34, col + "60");
    g.addColorStop(1, col + "00");
    b.fillStyle = g;
    b.fillRect(0, 0, 128, 128);
    if (glows.size >= 64) glows.delete(glows.keys().next().value);
    glows.set(col, a);
  }
  let old = c.globalAlpha;
  c.globalAlpha *= alpha;
  c.drawImage(glows.get(col), x - r, y - r, 2 * r, 2 * r);
  c.globalAlpha = old;
}
function oval(x, y, rx, ry, a, f, s, l = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  fill(f, s, l);
}
function curve(x, y, bx, by, u, v, col, l) {
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(bx, by, u, v);
  fill(null, col, l);
}
const chain = new WeakMap();
function tentacle(o, p, z, electric, phase) {
  const { root, b, len, scale } = z;
  let pts =
    chain.get(o) ||
    range(12).map((i) => point(root, b, ((len * i) / 12) * 0.7));
  chain.set(o, pts);
  const target = z.tip;
  let prev = root;
  for (let i = 1; i < 12; i++) {
    let f = i / 11,
      pt = pts[i],
      wave = S(phase * 1.8 - 6 * f) * len * 0.14 * (o.tx != null ? 0.24 : 1);
    let x = root.x + (target.x - root.x) * f - S(b) * wave * f,
      y = root.y + (target.y - root.y) * f + C(b) * wave * f;
    pt.x += (x - pt.x) * 0.32;
    pt.y += (y - pt.y) * 0.32;
    let dis = dist(prev, pt),
      limit = len / 10;
    if (dis > limit) {
      pt.x = prev.x + ((pt.x - prev.x) * limit) / dis;
      pt.y = prev.y + ((pt.y - prev.y) * limit) / dis;
    }
    if (i === 11) Object.assign(pt, target);
    if (quality() === 2) {
      let off = 1.9 * scale * S(f * 17 - phase * 3);
      line(
        prev.x,
        prev.y,
        pt.x + S(b) * off,
        pt.y - C(b) * off,
        "#befffe",
        scale * (0.7 + 0.45 * S(phase * 6 - i)),
      );
    }
    let r = (8 - 6 * f) * scale,
      col = electric ? "#77eaff" : "#d0a1ff";
    line(prev.x, prev.y, pt.x, pt.y, col + "82", r * 2);
    line(
      prev.x,
      prev.y,
      pt.x,
      pt.y,
      electric ? "#22799f" : "#764a99",
      r * 1.25,
    );
    dot(pt.x, pt.y, r * (0.31 + 0.16 * S(phase * 5 - i)), "#faffef");
    if (p.id === "hero" || quality() === 2) {
      let a = angle(prev, pt);
      for (let side of [-1, 1]) {
        let u = point(pt, a + (side * PI) / 2, r * 0.83);
        oval(u.x, u.y, r * 0.48, r * 0.21, a, "#202652a0", col, 0.45);
      }
    }
    prev = pt;
  }
  if (electric) {
    glow(prev.x, prev.y, 22 * scale, "#49cfff");
    dot(prev.x, prev.y, 4 * scale, "#edffff");
  }
}
export function organ(o, p, preview = false) {
  let z = pose(p, o),
    { root, a, b, scale } = z,
    k = o.k,
    t = now + o.id * 2,
    v = o.pulse || 0,
    col = genes[k].color;
  c.save();
  c.lineCap = "round";
  if (k === 3) tentacle(o, p, z, p.combo.includes(1), t);
  if (o.parent) {
    let par = p.o.find((v) => v.id === o.parent);
    if (par) {
      let pt = pose(p, par).tip;
      line(pt.x, pt.y, root.x, root.y, col + "aa", 8 * scale);
    }
  }
  if (k === 22 || k === 7 || (o.path === 2 && k === 3)) {
    let n = ports(o).n;
    if (k !== 3) line(root.x, root.y, z.tip.x, z.tip.y, col + "a8", 13 * scale);
    for (let j = 0; j < n; j++) {
      let u = pose(
        { ...p, o: p.o || [o] },
        { parent: o.id, slot: j, k: 0, lv: 1, g: 1, d: 0, a: 0 },
      ).root;
      line(z.tip.x, z.tip.y, u.x, u.y, col + "aa", 8 * scale);
      dot(u.x, u.y, 6 * scale, col, "#eaffdd");
    }
  }
  if (o.link && v > 0) {
    let u = o.link;
    line(root.x, root.y, u.x, u.y, col, 3);
    let f = (now * 3) % 1;
    dot(root.x * f + u.x * (1 - f), root.y * f + u.y * (1 - f), 4, "#ffdfbf");
  }
  if (o.path) {
    for (let j = 0; j < o.path + 1; j++) {
      let u = point(root, b + (j - o.path / 2) * 0.65, 20 * scale);
      dot(
        u.x,
        u.y,
        5 * scale,
        o.path === 1 ? "#ffa733" : "#9955ff",
        "#ffffed",
        1.4,
      );
    }
  }
  c.translate(root.x, root.y);
  c.rotate(b);
  c.scale(scale, scale);
  let charge = Math.max(0, 1 - (o.cd ?? 1) * 3);
  if (!preview) {
    c.rotate(
      0.04 * S(t * 2) + 0.035 * S(p.a - b) * Math.min(1, h(p.vx, p.vy) / 140),
    );
    oval(
      1,
      0,
      17,
      11,
      0,
      radial(5, -4, 19, "#e6fff0", col, "#14254b"),
      col + "aa",
      1,
    );
    for (let side of [-1, 1])
      curve(-8, side * 13, 4, side * 7, 18, side * 5, col + "ad", 3);
    if ([4, 5, 11, 10].includes(k))
      c.scale(1 + 0.16 * charge - v * 0.3, 1 + 0.12 * charge);
    if (v) glow(15, 0, 30, col, 0.78);
  }
  if (o.path === 2) c.scale(1, 1.28);
  if (o.path === 1) {
    if (k === 4) for (let j of [-1, 1]) line(18, 0, 42, 20 * j, "#90f6ff", 3);
    if (k === 8)
      for (let i = -2; i <= 2; i++)
        oval(23, i * 8, 13, 6, i * 0.3, "#294765", "#8df0ff", 2);
    if (k === 6)
      for (let i = -1; i <= 1; i++)
        line(29, i * 6, 72 + S(t * 9) * 11, i * 5, "#abffff", 3);
    if (k === 10) dot(15, 0, 22, null, "#ffe998", 2);
    if (k === 5)
      for (let i = -1; i <= 1; i++)
        curve(24, 0, 31, 6 * i, 44, 10 * i, "#76eaff", 2);
    if (k === 3)
      for (let i = -1; i <= 1; i++)
        curve(
          z.len / scale,
          0,
          z.len / scale + 15,
          i * 19,
          z.len / scale + 17,
          i * 9,
          "#ffbd88",
          3,
        );
  }
  if (o.path === 2) {
    if (k === 0 || k === 10 || k === 5)
      for (let i = 0; i < 6; i++)
        dot(
          17 + 15 * C(i * 1.047),
          15 * S(i * 1.047),
          5,
          k === 5 ? "#d9ff44" : "#ff8965",
          "#fff",
        );
    if (k === 4 || k === 8)
      for (let i = 0; i < 3; i++)
        oval(16 + i * 6, 0, 8, 22 + i * 3, 0, null, "#acfcff99", 2);
    if (k === 6) glow(42, 0, 46, "#ff7016", 0.95);
    if (k === 2)
      for (let i of [-1, 1]) curve(0, 0, 44, 60 * i, 63, 9 * i, "#ffbc9e", 6);
  }

  if (o.temp) glow(0, 0, 38, "#b36fff");
  if (k >= 12) {
    if (o.aim != null && [13, 14, 15, 20].includes(k)) c.rotate(o.aim - b);
    if (k === 12) {
      c.rotate(v * 6 - 0.64);
      c.beginPath();
      c.moveTo(-7, -9);
      c.quadraticCurveTo(64, -25, 84, 43);
      c.quadraticCurveTo(48, 2, 1, 11);
      fill(radial(40, 0, 58, "#fffdeb", "#ffae95", "#933758"), "#fff4da", 2);
      curve(0, -3, 57, -14, 78, 33, col, 2);
      if (v) curve(6, 20, 80, 58, 90, -36, "#ffb3ae85", 4);
    } else if (k === 22) {
      curve(0, -5, 23, 6 * S(t), 51, 0, "#ccffdd", 2);
    } else if (k === 23) {
      for (let j = 0; j < 4; j++) {
        oval(24, 0, 24, j + 6, t + j * 0.8, null, col, 2);
      }
      dot(24, 0, 11, "#100533", "#fff");
      if (o.active > 0) {
        for (let j = 0; j < 5; j++) {
          c.beginPath();
          c.arc(103, 0, 32 + j * 8, t * 4 + j, t * 4 + j + 2);
          fill(null, col + "aa", 2);
        }
      }
    } else if (k === 19) {
      for (let j of [-1, 0, 1]) {
        c.save();
        c.rotate(j * 0.66 + 0.11 * S(t));
        oval(26, 0, 29, 10, 0, "#64e86f85", col, 1.5);
        line(0, 0, 52, 0, "#e6ffb3", 1.5);
        for (let i = 1; i < 5; i++)
          for (let side of [-1, 1]) line(8 * i, 0, 8 * i + 7, side * 7, col);
        c.restore();
      }
    } else if (k === 13 || k === 20 || k === 17) {
      c.translate(-v * 22, 0);
      for (let j of [-1, 0, 1]) {
        c.save();
        c.rotate(j * (k === 17 ? 0.51 : 0.14));
        c.beginPath();
        c.moveTo(0, -6);
        c.lineTo(k === 20 ? 49 : 38, 0);
        c.lineTo(0, 6);
        fill(col, "#ffffee");
        c.restore();
      }
      oval(9, 0, 14, 10, 0, "#583248", col, 2);
    } else if (k === 16) {
      curve(1, 0, 12, 10 * S(t), 32, 0, col, 11);
      oval(31, 0, 7, 12, 0, "#631330", "#ff7986", 3);
      dot(33, 0, 5, "#180822");
    } else {
      for (let j = 0; j < (k === 21 ? 10 : 5); j++) {
        let a = j * 2.4 + t * 0.5;
        dot(18 + C(a) * 14, S(a) * 13, 5 + S(t + j), col + "ab", "#ffffff");
      }
      dot(16, 0, 14, radial(11, -3, 18, "#ffffff", col, "#073448"), col, 2);
      if (k === 18)
        for (let j = 0; j < 4; j++)
          dot(27 + ((t + j / 4) % 1) * 29, 6 * S(j), 4, col + "ad");
    }
  } else if (k === 0) {
    c.beginPath();
    c.moveTo(-6, -10);
    c.quadraticCurveTo(12, -10, 50, -3);
    c.quadraticCurveTo(16, 4, -6, 11);
    fill(radial(32, 0, 46, "#ffffdc", "#ffa466", "#a43d62"), "#ffdfae", 1);
    line(4, 1, 43, -3, "#fff8ce", 1.6);
    for (let i = 0; i < 5; i++)
      line(6 + i * 6, -7 + i, 3 + i * 6, 6 - i, "#6f324558", 1);
    if (o.lv === 3)
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(i * 6, 5 - i);
        c.lineTo(i * 6 - 4, 14 - i * 2);
        c.lineTo(i * 6 + 6, 4 - i);
        fill("#ff6554");
      }
  } else if (k === 1 || k === 2) {
    if (k === 2) {
      c.scale(
        p.combo.includes(2) ? 1.9 : 1.35,
        p.combo.includes(2) ? 1.9 : 1.35,
      );
      glow(16, 0, 40, "#ff5140", 0.45);
      for (let i = 0; i < 5; i++)
        dot(22 + (1 - ((t + i / 5) % 1)) * 38, S(i * 7) * 17, 1.1, "#ffcd95");
    }
    oval(5, 0, 15, 17, 0, "#681338", "#ef566d", 2);
    for (let j of [-1, 1]) {
      c.save();
      c.scale(1, j);
      c.rotate(0.17 * S(t * 3) - v * 1.7);
      c.beginPath();
      c.moveTo(-4, 2);
      c.quadraticCurveTo(20, 33, 37, 6);
      c.quadraticCurveTo(18, 14, 0, -4);
      fill(radial(13, 8, 24, "#fff5b8", "#ee6d57", "#631043"), "#ffc998", 1.4);
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(9 + i * 7, 11);
        c.lineTo(15 + i * 7, 12);
        c.lineTo(13 + i * 7, 1 + 2 * S(i * 4));
        fill("#fff7c1");
      }
      c.restore();
    }
  } else if (k === 6) {
    c.beginPath();
    c.moveTo(0, -13);
    c.bezierCurveTo(10, -17, 20, -3, 32, -11);
    c.lineTo(32, 11);
    c.bezierCurveTo(20, 3, 10, 17, 0, 13);
    fill("#067588", "#88ffeb", 1.8);
    for (let i = 0; i < 4; i++)
      oval(3 + i * 7, 0, 3, 12 - i, 0, null, "#a2ffff98", 1.3);
    glow(35, 0, 24, "#33ffef");
    for (let i = 0; i < 4; i++)
      curve(
        30,
        i - 2,
        45,
        S(3 * t + i) * 7,
        55 + S(t * 7 + i) * 10,
        S(t * 6 + i) * 10,
        "#94fff286",
        1.8,
      );
  } else if (k === 8) {
    for (let i = -2; i <= 2; i++) {
      c.save();
      c.rotate(i * 0.32);
      oval(
        15,
        0,
        10,
        9,
        0,
        v ? "white" : radial(19, -5, 22, "#ddfff9", "#4677a3", "#0d2552"),
        "#b4ddff",
        1.3,
      );
      c.restore();
    }
  } else if (k === 7) {
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(6, 0, 8 + i * 4, 4 * t + i, 4 * t + i + 5.4);
      fill(null, i === 1 ? "#fffde1" : col, 3);
    }
  } else {
    let x = k === 3 ? 0 : 14,
      r = (k === 3 ? 8 : 13) + S(t * 3) * 1.3;
    glow(x, 0, r * 2.5, col, 0.6);
    if (k === 4)
      for (let j of [-1, 1]) curve(0, 0, 26, 30 * j, 30, 5 * j, "#bdfcff", 3.4);
    if (k === 9)
      for (let j = -1; j <= 1; j++)
        oval(10, 10 * j, 15, 6, j * 0.6, "#4ab480", "#c2ff86");
    if (k === 5) {
      for (let j of [-1, 1])
        curve(1, 7 * j, 22, 18 * j, 37, j * 2, "#a5ef42", 3);
    }
    if (k === 10) {
      for (let j of [-1, 1]) dot(11, j * 10, 10, col + "88", "#ffa4ee", 2);
    }
    dot(
      x,
      0,
      r,
      radial(x - 3, -3, r * 1.3, "#ffffff", col, col + "24"),
      col,
      1.3,
    );
    if (k === 4) glow(x, 0, 20, "#a6fcff", charge * 0.85);
    if (k === 11 || k === 5) {
      c.save();
      c.beginPath();
      c.arc(x, 0, r - 0.6, 0, TAU);
      c.clip();
      for (let j = 0; j < 5; j++)
        curve(
          x - 15,
          j * 2 + S(t) * 3,
          x,
          9 * S(t + j),
          x + 16,
          j * 3 - 6,
          col + "aa",
          2,
        );
      c.restore();
    }
    if (k === 11 || k === 5)
      for (let i = 0; i < 7; i++)
        dot(
          x + C(2.4 * i) * 8,
          S(i * 2.4) * 8,
          3,
          k === 11 ? "#ac4778" : "#487124",
          "#faffba",
          0.7,
        );
    if (k === 11 || k === 5)
      for (let i = 0; i < 7; i++) {
        let a = i * 2.4 + t * 0.22,
          u = x + C(a) * 8,
          j = S(a) * 8;
        dot(u - 1, j - 1, 1.34, "#ffffff94");
        if (k === 11) {
          curve(u, j, u + S(t + i) * 4, j + 2, x, 0, "#ffeddbab", 0.48);
          dot(u + 0.5, j - 0.28, 1.23, "#ffbc95");
        }
      }
    if (k === 5)
      for (let j = 0; j < 4; j++)
        dot(
          x + S(t + j * 2) * 5,
          C(t + j * 2) * 5,
          1 + j * 0.27,
          "#edff9d",
          col,
          0.5,
        );
    curve(x - 9, -4, x - 7, -10, x, -10, "#ffffffad", 1.2);
    if (k === 4)
      for (let i = 0; i < 4; i++)
        line(
          3 + i * 6,
          4 * S(i * 4 + t * 10),
          10 + i * 6,
          5 * S(i * 4 + 4 + t * 10),
          "#ffffff",
          1.4,
        );
  }
  for (let i = 1; i < o.lv; i++) dot(-1, i * 5 - 7, 2, "#ffffff");
  c.restore();
}
function contour(p, a, t) {
  let d = delta(a - p.a),
    stretch =
      (p.dash > 0 ? 0.27 : Math.min(0.09, h(p.vx, p.vy) * 0.00035)) * C(d * 2);
  let n =
    1 +
    0.04 * S(a * 5 + t * 2) +
    0.026 * C(a * 8 - t * 1.8) +
    0.035 * S(a * 3 + t) +
    0.035 * S(t * 3) +
    stretch +
    (p.swallow || 0) * 0.57;
  if (p.hit > 0) n -= p.hit * Math.exp(-7 * delta(a - p.ha) ** 2);
  if (p.swallow && p.ingest != null)
    n -= p.swallow * Math.exp(-10 * delta(a - p.ingest) ** 2);
  for (let o of p.o)
    if (!o.parent)
      n +=
        0.13 *
        o.g *
        Math.max(0, 1 - Math.abs(delta(a - p.a - p.spin - o.a)) * 2.7);
  if (p.hp < p.max * 0.3) n += 0.057 * S(9 * a + t * 9);
  let branch = p.combo.at(-1);
  if (branch != null)
    n +=
      0.097 * C((3 + (branch % 6)) * d - t * (branch % 2 ? 0.52 : 1.6)) +
      0.064 * C(2 * d + branch);
  return n;
}
function tint(p) {
  let v = [68, 244, 211],
    l = 1;
  for (let o of p.o) {
    let n = parseInt(genes[o.k].color.slice(1), 16);
    l += o.g;
    v[0] += (n >> 16) * o.g;
    v[1] += ((n >> 8) & 255) * o.g;
    v[2] += (n & 255) * o.g;
  }
  return (
    "#" +
    v
      .map((n) =>
        Math.floor(n / l)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
// Refract a scrolling cytoplasm texture in strips, avoiding GPU readback.
let tissue;
function refract(t, ink) {
  if (!tissue) {
    tissue = document.createElement("canvas");
    tissue.width = tissue.height = 192;
    const b = tissue.getContext("2d");
    for (let i = 0; i < 54; i++) {
      b.beginPath();
      for (let x = 0; x < 192; x += 3)
        b.lineTo(
          x,
          i * 4 -
            12 +
            Math.sin(x / 19 + i * 0.19) * 10 +
            Math.sin(x / 8 + i * 0.32) * 3,
        );
      b.strokeStyle = i % 5 ? "#81e8ef5b" : "#f8ecc9ac";
      b.lineWidth = i % 5 ? 0.85 : 2;
      b.stroke();
    }
  }
  c.save();
  c.rotate(t * 0.13);
  c.globalAlpha *= 0.44;
  for (let i = 0; i < 24; i++) {
    let y = i / 12 - 1,
      edge = y * y;
    c.drawImage(
      tissue,
      13 + 9 * S(y * 5 + t) + edge * 13,
      11 + i * 7 + 6 * C(t + y * 3),
      162 - edge * 22,
      8,
      -1,
      y,
      2,
      0.087,
    );
  }
  c.restore();
}
export function outline(p, zoom) {
  c.save();
  c.translate(p.x, p.y);
  c.beginPath();
  for (let i = 0; i < 48; i++) {
    let a = (i * TAU) / 48,
      r = p.r * contour(p, a, now + p.x * 0.001) + 2 / zoom;
    c.lineTo(C(a) * r, S(a) * r);
  }
  c.closePath();
  fill(null, "#041f32", 4 / zoom);
  fill(null, p.hp < p.max * 0.27 ? "#ffce90" : "#a7ffec", 2 / zoom);
  c.restore();
}
export function creature(p, hero = false) {
  let t = now + p.x * 0.001,
    r = p.r,
    ink =
      [
        "#ffae66",
        "#68d7ff",
        "#ff7659",
        "#fa8aea",
        "#ef5377",
        "#8abfff",
        "#ffad39",
        "#ffe483",
        "#9dff6a",
        "#b07fff",
        "#d18aff",
        "#6df8bb",
        "#b689ff",
        "#b8ffb5",
        "#aa77ff",
      ][p.combo.at(-1)] || tint(p);
  c.save();
  c.lineJoin = c.lineCap = "round";
  glow(p.x, p.y, r * 2.5, ink, 0.3);
  // flagella with graduated translucent spines
  for (let j = 0; j < (hero ? 11 : 3); j++) {
    let a = p.a + PI + (j - (hero ? 5 : 1)) * 0.17,
      last = point(p, a, r * 0.69);
    for (let i = 0; i < 21; i++) {
      let f = i / 21,
        v = point(p, a, r * (0.72 + f * (hero ? 2.4 + 0.6 * S(j * 4) : 1.58)));
      let wave = S(6 * f - 3 * t + j * 0.7) * r * f * 0.38;
      v.x += S(a) * wave;
      v.y -= C(a) * wave;
      line(last.x, last.y, v.x, v.y, ink + "a0", r * (0.1 - 0.088 * f));
      if (i % 3 === 0) dot(v.x, v.y, r * 0.022, "#effffc");
      last = v;
    }
  }
  if (countVisual(p, 7)) {
    dot(p.x, p.y, r * 1.11, null, "#ffbe6866", r * 0.13);
    for (let i = 0; i < 14; i++) {
      let a = p.a + p.spin + (i * TAU) / 14,
        v = point(p, a, r * 1.1);
      dot(v.x, v.y, r * 0.042, "#fff5bc");
    }
  }
  for (let o of p.o) organ(o, p);
  c.save();
  c.translate(p.x, p.y);
  c.scale(r, r);
  let N = hero ? [44, 64, 88][quality()] : [24, 36, 52][quality()];
  let pts = range(N).map((i) => {
    let a = (i * TAU) / N,
      n = contour(p, a, t);
    return [C(a) * n, S(a) * n];
  });
  function membrane(s) {
    c.beginPath();
    for (let i = 0; i < N; i++) {
      let [x, y] = pts[i],
        [u, v] = pts[(i + 1) % N];
      if (i === 0)
        c.moveTo(((x + pts[N - 1][0]) * s) / 2, ((y + pts[N - 1][1]) * s) / 2);
      c.quadraticCurveTo(x * s, y * s, ((x + u) * s) / 2, ((y + v) * s) / 2);
    }
    c.closePath();
  }
  membrane(1);
  fill(
    radial(-0.15, -0.24, 1.42, "#154e6c", "#072c4dee", ink + "c0", "#e8fffb"),
    p.hit > 0 ? "#ff7784" : "#d5fff9",
    0.037,
  );
  c.save();
  c.clip();
  if (quality() === 2) {
    refract(t, ink);
    // Grazing view angles transmit less light along the membrane.
    membrane(1);
    fill(
      radial(
        0,
        0,
        1.13,
        "#ffffff00",
        "#ffffff00",
        "#ffffff00",
        "#ffffff00",
        ink + "22",
        "#cdfaff9a",
      ),
      null,
    );
    for (let o of p.o)
      if (!o.parent) {
        let a = p.a + p.spin + o.a;
        oval(
          0.81 * C(a),
          0.81 * S(a),
          0.31,
          0.122,
          a,
          genes[o.k].color + "55",
          "#d6fff84a",
          0.012,
        );
      }
  }
  for (
    let i = 0;
    i < (hero ? [36, 68, 113][quality()] : 14 + quality() * 5);
    i++
  ) {
    let a = i * 2.399 + t * 0.14 * S(i),
      d = 0.27 + 0.67 * (((i * 47) % 101) / 101),
      x = C(a) * d,
      y = S(a) * d,
      l = 0.018 + 0.036 * (1 + S(i * 55));
    oval(
      x,
      y,
      l * 1.48,
      l,
      a + PI / 2,
      i % 7 === 0 ? "#fec494a8" : ink + "55",
      "#eaffff86",
      0.008,
    );
    if (i % 3 === 0) dot(x, y, l * 0.39, "#fffed8");
  }
  for (let i = 0; i < 12; i++) {
    let a = (TAU * i) / 12 + t * 0.17;
    curve(
      C(a) * 0.28,
      S(a) * 0.28,
      C(a + 0.55) * 0.58,
      S(a + 0.55) * 0.58,
      C(a) * 0.89,
      S(a) * 0.89,
      ink + "62",
      0.022,
    );
  }
  if (p.combo.includes(3))
    for (let i = 0; i < 9; i++)
      dot(
        0.67 * C(i * 0.69),
        0.67 * S(i * 0.69),
        0.155,
        "#ff70ca72",
        "#ffd8ef",
        0.014,
      );
  c.restore();
  membrane(0.92);
  fill(null, ink, 0.038);
  membrane(0.86);
  fill(null, "#f3ffff56", 0.018);
  for (let o of p.o)
    if (!o.parent) {
      let a = p.a + p.spin + o.a,
        col = genes[o.k].color;
      c.save();
      c.rotate(a);
      c.beginPath();
      c.moveTo(0.21, 0);
      c.quadraticCurveTo(0.74, -0.08, 0.94, -0.23);
      c.quadraticCurveTo(1.18, 0, 0.94, 0.23);
      c.quadraticCurveTo(0.74, 0.08, 0.21, 0);
      fill(radial(0.9, -0.1, 0.65, col + "a8", ink + "66", "#05163700"));
      for (let j = -1; j <= 1; j++)
        curve(
          0.22,
          0,
          0.64,
          0.04 * S(t * 3 + j),
          1.08,
          j * 0.15,
          col + "ad",
          0.019,
        );
      dot(0.28 + ((t * 0.8 + o.id * 0.17) % 1) * 0.69, 0, 0.038, "#ffffd8");
      c.restore();
    }
  c.beginPath();
  c.arc(0, 0, 0.87, 3.46, 4.42);
  fill(null, "#edffff99", 0.035);
  for (let i = 0; i < N; i += hero ? 1 : 2) {
    let [x, y] = pts[i];
    line(x * 0.94, y * 0.94, x * 1.02, y * 1.02, "#dbfff9aa", 0.012);
  }
  c.save();
  let danger = p.hp < p.max * 0.3;
  if (danger) c.globalAlpha = 0.65;
  if (p.combo.length) {
    c.rotate(t * 0.55);
    c.scale(1.16, 0.85);
    let k = p.combo.at(-1);
    for (let j = 0; j < 3 + (k % 4); j++) {
      let a = (j * TAU) / (3 + (k % 4));
      oval(
        0.42 * C(a),
        0.42 * S(a),
        0.21,
        0.087,
        a + 0.65,
        ink + "74",
        ink,
        0.012,
      );
    }
  }
  const core =
    0.335 +
    (p.o.some((o) => o.g < 0.8) ? 0.08 : 0) +
    0.034 * S(t * (danger ? 9 : 4));
  glow(0, 0, 0.77, "#ff47a6", 0.69);
  dot(0, 0, core * 1.2, "#81135d70", "#ffadee", 0.019);
  dot(
    0,
    0,
    core,
    radial(-0.1, -0.1, 0.46, "#fff8b9", "#ff777c", "#a92181", "#540d70"),
    "#ffb9ce",
    0.023,
  );
  for (let i = 0; i < 9; i++)
    dot(
      C(i * 0.7 + t) * core * 0.68,
      S(i * 0.7 + t) * core * 0.68,
      0.032,
      "#ffdee8b0",
    );
  dot(-0.08, -0.11, 0.078, "#fff8ea");
  for (let j = 0; j < 4; j++) {
    c.beginPath();
    c.arc(0, 0, 0.1 + j * 0.046, t + j * 2, t + j * 2 + 2);
    fill(null, "#fff9c896", 0.015);
  }
  c.restore();
  if (p.m.includes(28) && !p.revived)
    dot(0.46, 0, 0.22, "#ffc84d", "#fff", 0.024);
  if (p.shield) dot(0, 0, 1.35, null, "#a1ffff", 0.038);
  for (let i of p.combo) {
    let a = t + i * 1.6;
    for (let j = 0; j < 3 + (i % 5); j++) {
      let z = a + (j * TAU) / (3 + (i % 5));
      dot(C(z) * 0.8, S(z) * 0.8, 0.045, ink, "#fff", 0.01);
    }
  }
  if (p.combo.includes(12))
    for (let i = 0; i < 7; i++) {
      let x = C(i * 0.898) * 0.59,
        y = S(i * 0.898) * 0.59;
      dot(x, y, 0.135, "#ffedbc");
      dot(x + 0.04 * S(t), y, 0.08, "#2a0644");
    }
  if (p.combo.includes(14))
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.arc(0, 0, 1.6 + i * 0.2, t * 2 + i, t * 2 + i + 2.4);
      fill(null, ink + "99", 0.04);
    }
  if (p.swallow > 0) {
    let u = p.ingest || 0,
      f = p.swallow * 3.6;
    dot(C(u) * f, S(u) * f, 0.095, "#aeff9e");
  }
  if (p.m.includes(26))
    dot(0, 0, 0.52 + 0.08 * S(t * 9), null, "#ff795f", 0.04);
  if (p.m.includes(29))
    for (let i = 0; i < 7; i++) dot(-0.54, 0.14 * (i - 3), 0.076, "#ff88ff");
  c.rotate(p.a);
  for (let j of [1, -1]) {
    c.save();
    c.scale(1, j);
    curve(0.7, 0.06, 1, 0.52, 1.26, 0.12 + p.bite * 0.34, "#ffdfaa", 0.085);
    dot(0.78, 0.37, 0.089, "#023542", "#affffa", 0.018);
    dot(0.8, 0.35, 0.035, "white");
    c.restore();
  }
  c.restore();
  c.restore();
}
function countVisual(p, k) {
  return p.o.some((o) => o.k === k);
}
export function portrait(ctx, p) {
  let old = c;
  c = ctx;
  c.save();
  c.translate(1200, 480);
  let body = {
    ...p,
    o: p.o.map((o) => ({ ...o, tx: null, link: null, g: 1 })),
  };
  let bound = Math.max(
    p.r * 2,
    ...body.o.map((o) => {
      let z = pose(body, o);
      return dist(z.root, p) + Math.min(z.len, 140 * z.scale);
    }),
  );
  let z = 340 / bound;
  c.scale(z, z);
  c.translate(-p.x, -p.y);
  creature(body, ctx.canvas.width > 100);
  c.restore();
  c = old;
}
export function preview(el, k) {
  const old = c;
  c = el.getContext("2d");
  c.clearRect(0, 0, 160, 112);
  c.translate(0, 0);
  let cycle = (now * 0.78) % 1,
    fire = Math.max(0, 1 - Math.abs(cycle - 0.46) * 5);
  let p = { x: 32, y: 56, a: 0, r: 28, age: now, spin: 0, m: [], combo: [] };
  glow(68, 56, 70, genes[k]?.color || "#97ffc8", 0.34);
  if (k < 24) {
    let ink = genes[k].color;
    dot(
      32,
      56,
      24,
      radial(28, 51, 31, "#39837f", "#103142", ink),
      "#64f4d8",
      1.5,
    );
    dot(32, 56, 17, null, ink + "92", 1.2);
    dot(32, 56, 8, "#fa8d89", "#ffd8ab");
    if ([4, 5, 13, 14, 15, 18, 20].includes(k) && cycle > 0.46) {
      let u = (cycle - 0.46) / 0.54;
      if (k === 4) {
        for (let j = 0; j < 4; j++)
          line(
            80 + j * 17,
            56 + S(j + now * 10) * 7,
            97 + j * 17,
            56 + S(j + 1 + now * 10) * 7,
            ink,
            2,
          );
      } else
        dot(
          82 + u * 69,
          56 - S(u * PI) * 10,
          5.5 * (1 - u * 0.45),
          ink,
          "#fff",
        );
    }

    organ(
      {
        id: k,
        k,
        pulse: fire * 0.28,
        cd: Math.abs(cycle - 0.36),
        g:
          k === 3
            ? 0.45 + 0.26 * fire
            : k === 12
              ? 0.98
              : 1.14 + 0.06 * S(now * 3) + 0.13 * fire,
        a: 0,
        d: 0,
        lv: 1,
      },
      p,
      true,
    );
  } else {
    for (let i = 0; i < ([27, 28].includes(k) ? 2 : 1); i++) {
      let x = [27, 28].includes(k) ? 55 + i * 50 : 80,
        r = [44, 15, 29, 24, 21, 31, 35, 40][k - 24] + 2 * S(now * 4);
      dot(x, 56, r, "#114462", "#acffd9", 2);
      dot(x, 56, r * 0.49, k === 26 ? "#ff7c59" : "#ff98cc");
      for (let j = 0; j < 9; j++)
        dot(
          x + C(j * 0.69) * r * 0.8,
          56 + S(j * 0.69) * r * 0.8,
          2,
          "#adfffa",
        );
    }
  }
  c = old;
}

const atlas = new Map();
export function remote(q) {
  let r = atlas.get(q.id);
  if (!r) {
    if (atlas.size >= 6) atlas.delete(atlas.keys().next().value);
    let el = document.createElement("canvas");
    el.width = el.height = 480;
    r = { el, t: -1, offset: atlas.size / 6 };
    atlas.set(q.id, r);
  }
  if (
    Math.floor(now * 8 + r.offset) !== Math.floor(r.t * 8 + r.offset) ||
    r.n !== q.o.length
  ) {
    let ctx = c;
    c = r.el.getContext("2d");
    c.clearRect(0, 0, 480, 480);
    c.save();
    c.translate(240, 240);
    c.scale(0.75, 0.75);
    c.translate(-q.x, -q.y);
    creature(q);
    c.restore();
    c = ctx;
    r.t = now;
    r.n = q.o.length;
  }
  c.drawImage(r.el, q.x - 320, q.y - 320, 640, 640);
}

const plankton = new Map();
export function sprite(e, draw) {
  let key = e.k * 4 + (Math.floor(now * 5 + e.id) % 4);
  if (!plankton.has(key)) {
    let el = document.createElement("canvas");
    el.width = el.height = 144;
    let ctx = c;
    c = el.getContext("2d");
    draw({ k: e.k, id: key, x: 72, y: 72, age: 2, a: 0, r: 24 });
    c = ctx;
    plankton.set(key, el);
  }
  c.save();
  c.translate(e.x, e.y);
  c.rotate(e.a);
  let r = e.r * 3 * Math.min(1, e.age * 3);
  c.drawImage(plankton.get(key), -r, -r, r * 2, r * 2);
  if (e.hit > 0) dot(0, 0, e.r, "#fff7e558");
  c.restore();
}
