import { sprite, remote, resize } from "./paint.js";
import { depth, quality, loadLevel } from "./depth.js";
import { phrases } from "./social.js";
import { t, combos, names } from "./text.js";
import {
  c,
  W,
  H,
  glow,
  dot,
  line,
  fill,
  radial,
  creature,
  now,
} from "./paint.js";
import {
  range,
  PI,
  TAU,
  h,
  C,
  S,
  delta,
  angle,
  point,
  dist,
  clamp,
  cell,
  mount,
  pose,
  genes,
  nodes,
} from "./genes.js";
import { reef, lush, edge } from "./world.js";
const gems = [];
const dust = range(360).map((i) => [
  Math.random(),
  Math.random(),
  0.12 + Math.random() * 0.8,
]);
const mod = (x, m) => ((x % m) + m) % m;
export const camera = { x: 0, y: 0, z: 1 };
export function sea(x, y) {
  let g = c.createLinearGradient(0, 0, W * 0.76, H);
  g.addColorStop(0, "#073846");
  g.addColorStop(0.42, "#051c34");
  g.addColorStop(0.72, "#092749");
  g.addColorStop(1, "#281b48");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  glow(W * 0.59, 0, W * 0.62, "#0fa79c", 0.5);
  for (let i = 0; i < 8; i++) {
    let px = W * (0.16 + i * 0.13 + 0.03 * S(now * 0.25 + i));
    c.beginPath();
    c.moveTo(px, 0);
    c.lineTo(px + W * 0.04, 0);
    c.lineTo(px - W * 0.18, H);
    c.lineTo(px - W * 0.36, H);
    let beam = c.createLinearGradient(0, 0, 0, H);
    beam.addColorStop(0, "#90ffef0d");
    beam.addColorStop(1, "#75caff00");
    fill(beam);
  }
  c.save();
  c.translate(
    mod(now * 13 - x * 0.05, W + 1000) - 350,
    H * 0.37 + S(now * 0.2) * 60 - y * 0.025,
  );
  c.rotate(-0.3);
  c.fillStyle = "#00183055";
  c.beginPath();
  c.ellipse(0, 0, 170, 49, 0, 0, TAU);
  c.fill();
  for (let i = 0; i < 9; i++) {
    c.beginPath();
    c.moveTo(-90, 0);
    c.bezierCurveTo(
      -250,
      i * 14 - 70,
      -295,
      65 * S(now + i),
      -410,
      110 * S(i + 0.45 * now),
    );
    fill(null, "#06183640", 9);
  }
  c.restore();
  for (let i = 0; i < [45, 110, 205][quality()]; i++) {
    let [u, v, d] = dust[i],
      px = mod(u * (W + 260) - x * d * 0.38 + now * d * 5, W + 260) - 130,
      py =
        mod(
          v * (H + 260) - y * d * 0.38 - now * d * 7 + 15 * S(now * 0.47 + i),
          H + 260,
        ) - 130;
    if (i < 6) {
      let r = 14 + d * 64;
      glow(px, py, r * 1.65, i % 2 ? "#05bfbc" : "#667bff", 0.15);
      dot(px, py, r * 0.68, "#65b8f009", "#9bffe516", r * 0.08);
      for (let j = 0; j < 8; j++)
        dot(
          px + C(j + i) * r * 0.41,
          py + S(j + i) * r * 0.4,
          r * 0.09,
          "#9bfffa1f",
        );
    } else if (i < 58) glow(px, py, d * 14 + 3, "#59fff7", 0.53);
    else dot(px, py, d * 1.92, "#a4f4fa69");
  }
  depth(c, x, y, W, H, now);
}
const palette = [
  "#55f7ab",
  "#ffdf73",
  "#ff5754",
  "#ff9447",
  "#b0ed43",
  "#ee426f",
  "#8bbaef",
  "#ff7962",
  "#bf80ff",
  "#46eeff",
  "#e5acff",
];
export function enemy(e) {
  const k = e.k,
    r = e.r,
    col = palette[k],
    t = now * 3 + e.id;
  c.save();
  c.translate(e.x, e.y);
  if (e.wind > 0) {
    if (e.action === 3) {
      for (let u of e.arms) {
        line(0, 0, u.x - e.x, u.y - e.y, "#ff666660", 12);
        dot(u.x - e.x, u.y - e.y, 54, "#ff37444a", "#ffa18a", 2);
      }
    } else if (e.action === 1 || e.action === 4)
      dot(
        0,
        0,
        k === 9 ? 155 : k === 10 || e.action === 4 ? 300 : 235,
        "#ff3c492b",
        "#ff887a",
        3,
      );
    else if (!e.action) {
      c.save();
      c.rotate(e.a);
      c.fillStyle = "#ff474736";
      c.fillRect(0, -r, k === 5 ? 425 : 285, r * 2);
      line(0, 0, 420, 0, "#ffa497", 2);
      c.restore();
    }
  }
  c.rotate(e.a);
  let z = Math.min(1, e.age * 3) * r;
  c.scale(z, z);
  if (e.hit > 0) c.scale(0.88, 1.08);
  c.lineCap = "round";
  glow(0, 0, 2.1, col, 0.34);
  if (k === 5 || k < 3)
    for (
      let j = 0;
      j < (k === 5 ? (e.stage === 3 ? 7 : 13) : k === 1 ? 2 : 5);
      j++
    ) {
      let a =
        (j - (k === 5 ? 6 : k === 1 ? 0.5 : 2)) * (k === 5 ? 0.39 : 0.32) + PI;
      c.save();
      c.rotate(a);
      c.beginPath();
      c.moveTo(0.46, 0);
      c.bezierCurveTo(
        1.42,
        0.7 * S(t + j),
        1.6,
        0.53 * C(t + j),
        k === 5 ? 2.26 : 1.95,
        0.37 * S(t + j),
      );
      fill(null, col + "ae", k === 5 ? 0.13 : 0.09);
      fill(null, "#ffebce99", 0.028);
      c.restore();
    }
  if (k === 6)
    for (let j = -2; j <= 2; j++) {
      c.beginPath();
      c.arc(0, 0, 1.06, j * 0.5 - 0.21, j * 0.5 + 0.21);
      fill(null, "#ccfaff", 0.32);
    }
  if (k === 7)
    for (let j of [-1, 1]) dot(0, 0.71 * j, 0.6, col + "80", col, 0.06);
  if (k === 8 || k === 9)
    for (let i = -3; i <= 3; i++) {
      line(
        -0.5,
        i * 0.23,
        -2.3 + 0.4 * S(i + t),
        i * 0.33 + 0.2 * S(t),
        col,
        0.075,
      );
      if (k === 8) c.scale(1.04, 0.94);
    }
  if (e.mark || e.elite)
    dot(0, 0, 1.31, null, e.mark ? "#dd65ff" : "#ffc74e", 0.06);
  if (e.stage === 3) {
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.arc(0, 0, 2 + i * 0.38, now * 3 + i, now * 3 + i + 2.6);
      fill(null, "#ffa6aa78", 0.06);
    }
  }
  for (let [i, g] of (e.copy || (e.wild != null ? [e.wild] : [])).entries()) {
    c.save();
    c.rotate(i ? -0.88 : 0.88);
    let col = genes[g].color;
    if ([0, 1, 12, 13].includes(g)) {
      c.beginPath();
      c.moveTo(0.55, -0.24);
      c.lineTo(2.1, 0);
      c.lineTo(0.55, 0.24);
      fill("#ffe4bf", col, 0.05);
    } else if (g === 3) {
      c.beginPath();
      c.moveTo(0.6, 0);
      c.bezierCurveTo(1.1, S(t), 1.7, -0.5, 2.3, 0.4 * S(t));
      fill(null, col, 0.16);
    } else {
      line(0.6, 0, 1.55, 0, col, 0.18);
      for (let j = 0; j < 4; j++)
        dot(
          1.54 + C(j * 1.57) * 0.18,
          S(j * 1.57) * 0.18,
          0.14,
          col,
          "#fff",
          0.025,
        );
    }
    c.restore();
  }
  if (k === 1) c.scale(1.34, 0.69);
  if (k === 2 || k === 3)
    for (let j of [-1, 1]) {
      c.beginPath();
      c.moveTo(-0.78, 0);
      c.lineTo(-1.3, j * 1.03);
      c.lineTo(0.4, j * 0.56);
      fill(col + "aa", col, 0.06);
    }
  c.beginPath();
  for (let j = 0; j < 38; j++) {
    let a = (TAU * j) / 38,
      l =
        1 +
        0.09 * S(t * 0.5 + a * (k === 4 ? 9 : 5)) +
        (k === 2 ? 0.2 * C(a * 3) : 0);
    c.lineTo(C(a) * l, S(a) * l);
  }
  c.closePath();
  fill(
    e.hit > 0
      ? radial(-0.3, -0.4, 1.4, "#fffde3", col, "#421947")
      : radial(-0.23, -0.18, 1.39, col + "c9", "#231539", col + "bf"),
    col,
    0.065,
  );
  if (k === 4 || k === 0 || k === 5)
    for (let j = 0; j < (k === 5 ? 22 : 9); j++) {
      let a = j * 2.4 + t * 0.1;
      dot(
        0.73 * C(a),
        0.73 * S(a),
        k === 4 ? 0.24 : 0.12,
        col + "82",
        col,
        0.03,
      );
    }
  if (k === 2 || k === 5)
    for (let j of [-1, 1]) {
      c.beginPath();
      c.moveTo(0.6, j * 0.66);
      c.quadraticCurveTo(1.6, j * 0.73, 1.53, j * (0.14 + 0.11 * S(t)));
      c.lineTo(0.88, j * 0.18);
      fill("#ffe0ab", col, 0.06);
    }
  if ((k === 5 && e.stage !== 3) || k === 3)
    for (let j = -2; j <= 2; j++) {
      c.beginPath();
      c.arc(0, 0, 0.97, j * 0.45 - 0.2, j * 0.45 + 0.2);
      fill(null, "#3e4360", 0.39);
      fill(null, "#ffc1a2", 0.095);
    }
  if (e.stage === 3) {
    dot(0, 0, 0.61, "#ff654d", "#fff5cc", 0.05);
    for (let j = 0; j < 5; j++)
      line(0, 0, C(j * 1.25), S(j * 1.25), "#ffdf7e", 0.05);
  }
  let x = k === 5 ? -0.62 : 0.12;
  dot(x, 0, k === 5 ? 0.39 : 0.42, col + "77", "#ffe7d5", 0.045);
  dot(x, 0, 0.26, k === 5 ? "#fff59d" : "#300e36");
  dot(x + 0.06, -0.08, 0.1, "#fff");
  c.restore();
}
const particles = [],
  pool = [];
export function effect(v) {
  if (particles.length >= 320) particles.shift();
  let life =
    v.k === "arc" ? 0.2 : v.k === "cut" ? 0.14 : v.k === "wave" ? 0.56 : 0.37;
  particles.push(
    Object.assign(pool.pop() || {}, { n: 0 }, v, { start: now, life }),
  );
}
function effects(opt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    let v = particles[i],
      a = (now - v.start) / v.life;
    if (a >= 1) {
      pool.push(...particles.splice(i, 1));
      continue;
    }
    c.globalAlpha =
      (0.2 + 0.8 * opt.intensity) * (1 - a) * (opt.flash ? 0.58 : 1);
    let { x, y, x2, y2, k } = v;
    if (k === "arc") {
      let u = x,
        z = y;
      for (let j = 1; j <= 9; j++) {
        let b = x + ((x2 - x) * j) / 9 + (j < 9 ? Math.random() * 17 - 9 : 0),
          d = y + ((y2 - y) * j) / 9 + (j < 9 ? Math.random() * 17 - 9 : 0);
        line(u, z, b, d, "#258cff88", 7);
        line(u, z, b, d, "#ecffff", 2);
        if (j % 3 === 0) line(b, d, b + 15, d + S(j) * 25, "#81edff", 1.4);
        u = b;
        z = d;
      }
    } else if (k === "wave") dot(x, y, a * 215, null, v.c, 7 * (1 - a));
    else if (k === "eat") {
      let u = 1 - (1 - a) ** 3;
      for (let j = 0; j < 4; j++) {
        let f = Math.max(0, u - j * 0.09);
        dot(
          x + (x2 - x) * f + S(PI * f) * 6,
          y + (y2 - y) * f,
          4 - j * 0.8,
          v.c,
        );
      }
    } else if (k === "cut" || k === "jet") {
      let g = c.createLinearGradient(x, y, x2, y2);
      g.addColorStop(0, v.c + "00");
      g.addColorStop(1, v.c);
      line(x, y, x2, y2, g, 10 * (1 - a));
      line(x, y, x2, y2, "#fffad6", 1.6);
    } else if (k === "dash") dot(x, y, 55 * a, null, "#a0fff5", 4 * (1 - a));
    else if (k === "toxin")
      for (let i = 0; i < 6; i++)
        dot(
          x + 45 * a * C(i),
          y + 45 * a * S(i),
          a * 9,
          "#baff7060",
          "#dcffa4",
        );
    else if (k === "pierce") line(x, y, x2, y2, v.c, k === "jet" ? 3 : 1.7);
    else {
      if (opt.numbers && v.n) {
        c.font = "bold 15px Arial";
        c.fillStyle = "#fff";
        c.fillText(v.n, x + 6, y - a * 49);
      }
      let n = Math.ceil((k === "burst" ? 14 : 5) * opt.intensity);
      for (let j = 0; j < n; j++) {
        let d = (12 + j * 4) * a;
        dot(x + d * C(j * 2.4), y + d * S(j * 2.4), 4 * (1 - a), v.c);
      }
    }
    c.globalAlpha = 1;
  }
}
let lastQuality = -1;
export function scene(w, p, opt, dbg = {}, shake = 0) {
  let m = camera,
    dense = w.team && w.size > 3;
  loadLevel(dense);
  if (lastQuality !== quality()) {
    lastQuality = quality();
    resize();
  }
  if (dense && particles.length > 85)
    particles.splice(0, particles.length - 85);
  m.x += (p.x - m.x) * 0.15;
  m.y += (p.y - m.y) * 0.15;
  m.z +=
    (clamp(
      Math.min(W / 1180, H / 750) * (w.boss ? 1.02 : 1.48),
      w.boss ? 0.6 : 0.82,
      1.65,
    ) *
      Math.min(1, Math.sqrt(38 / p.r)) -
      m.z) *
    0.04;
  sea(m.x, m.y);
  c.save();
  c.translate(W / 2 + shake * S(now * 98), H / 2 + shake * C(now * 75));
  c.scale(m.z, m.z);
  c.translate(-m.x, -m.y);
  const seen = (v, pad) =>
    Math.abs(v.x - m.x) < W / m.z / 2 + pad &&
    Math.abs(v.y - m.y) < H / m.z / 2 + pad;
  c.strokeStyle = "#58d9d797";
  c.lineWidth = 8;
  c.strokeRect(-edge, -edge, edge * 2, edge * 2);
  for (let v of lush) if (seen(v, 320)) glow(v.x, v.y, 300, "#41d883", 0.3);
  for (let v of reef)
    if (seen(v, 140)) {
      dot(v.x, v.y, v.r, "#183451cc", "#77bed368", 4);
      for (let i = 0; i < 16; i++) {
        let a = i * 2.4,
          t = point(v, a, (v.r * (i + 4)) / 20);
        dot(t.x, t.y, v.r * 0.22, "#36aea942", "#8ce2e378", 1.5);
      }
    }
  for (let v of w.food)
    if (seen(v, 24)) {
      let col = v.n > 1 ? "#ffd462" : "#6cffb0",
        r = v.n > 1 ? 7 : 4,
        y = v.y + S(v.id + now * 2) * 2;
      let gem = gems[+(v.n > 1)];
      if (!gem) {
        gem = document.createElement("canvas");
        gem.width = gem.height = 48;
        let b = gem.getContext("2d"),
          f = b.createRadialGradient(23, 22, 0, 24, 24, 24);
        ["#fffbd5", col, col + "88", col + "22", col + "00"].forEach((v, i) =>
          f.addColorStop([0, 0.16, 0.23, 0.5, 1][i], v),
        );
        b.fillStyle = f;
        b.fillRect(0, 0, 48, 48);
        gems[+(v.n > 1)] = gem;
      }
      c.drawImage(gem, v.x - r * 4, y - r * 4, r * 8, r * 8);
    }
  for (let v of w.z) {
    if (!seen(v, v.r + 40)) continue;
    c.globalAlpha = Math.min(1, v.life) * (v.id && v.id !== p.id ? 0.46 : 1);
    if (v.id)
      for (let i = 0; i < 6; i++) {
        let a = i * 2.4 + now * 0.7;
        dot(
          v.x + C(a) * v.r * 0.66,
          v.y + S(a) * v.r * 0.66,
          4 + 3 * S(now * 4 + i),
          null,
          "#e6ff9d99",
        );
      }
    glow(v.x, v.y, v.r * 1.35, v.id ? genes[v.k ?? 5].color : "#fe4757", 0.82);
    dot(v.x, v.y, v.r, null, v.id ? "#bbed5470" : "#ff7985aa", 2);
    c.globalAlpha = 1;
  }
  for (let v of w.b) {
    let col = genes[v.k].color;
    if ([0, 13, 17].includes(v.k))
      line(v.x, v.y, v.x - 18 * C(v.a), v.y - 18 * S(v.a), col, 3);
    else dot(v.x, v.y, 6 + S(now * 9), col, "#ffffdf");
  }

  for (let e of w.en)
    if (seen(e, e.r * 4 + 100)) {
      if (
        (dense || quality() === 0 || w.en.length > 48) &&
        e.k !== 5 &&
        !e.node &&
        e.wind <= 0 &&
        !e.elite &&
        !e.mark &&
        dist(e, p) > 180
      ) {
        if (e.wild == null) sprite(e, enemy);
        else enemy(e);
      } else enemy(e);
      if (e.node) {
        c.save();
        c.textAlign = "center";
        c.font = "bold 20px Arial";
        c.fillStyle = "#fff";
        c.fillText(["", "✚", "⚡", "✸"][e.node], e.x, e.y + 6);
        line(
          e.x - 23,
          e.y - 40,
          e.x - 23 + (46 * e.hp) / e.max,
          e.y - 40,
          "#ff6156",
          4,
        );
        c.restore();
      }
      if (dbg.box) dot(e.x, e.y, e.r, null, "#ff8365");
    }
  for (let v of w.kids) {
    c.save();
    c.translate(v.x, v.y);
    c.rotate(v.a);
    if (v.plant)
      for (let i = 0; i < 6; i++)
        dot(16 * C(i * 1.047), 16 * S(i * 1.047), 8, "#74ff97a0", "#dcffa7");
    if (v.skin != null) dot(0, 0, 17, null, palette[v.skin], 4);
    dot(0, 0, v.egg > 0 ? 8 : 13, v.color + "9c", "#f5ffc7", 2);
    dot(1, 0, 5, "#ff90f2");
    if (v.egg <= 0) {
      line(-10, 0, -24, S(now * 9) * 7, v.color, 3);
      if (v.k === 10) line(9, 0, 21, 0, genes[v.attack].color, 4);
    }
    c.restore();
  }
  if (w.team) {
    for (let v of w.log) {
      let f = (w.t - v.t) / 1.5,
        a = w.p[v.a],
        b = w.p[v.b];
      if (f >= 1 || !a || !b) continue;
      for (let j = 0; j < 13; j++) {
        let u = (f + j * 0.03) % 1,
          x = a.x + (b.x - a.x) * u,
          y = a.y + (b.y - a.y) * u + Math.sin(u * 6 + j) * 16;
        dot(x, y, (1 - f) * 5, j % 2 ? a.color : b.color);
      }
      if (v.type === "sync")
        for (let j = 0; j < 5; j++) {
          c.beginPath();
          c.arc(
            (a.x + b.x) / 2,
            (a.y + b.y) / 2,
            30 + f * (75 + v.k * 9) + j * 6,
            j + now * 4,
            j + now * 4 + 1.6,
          );
          fill(null, j % 2 ? a.color : b.color, 3 * (1 - f));
        }
    }
    for (let l of w.links) {
      let [a, b] = l.ids.map((i) => w.p[i]),
        prev = a;
      for (let j = 1; j <= 22; j++) {
        let f = j / 22,
          v = {
            x: a.x + (b.x - a.x) * f,
            y: a.y + (b.y - a.y) * f + S(f * 8 - now * 6) * S(f * PI) * 10,
          };
        line(prev.x, prev.y, v.x, v.y, "#7efadd66", 12);
        line(prev.x, prev.y, v.x, v.y, j < 12 ? a.color : b.color, 4);
        dot(v.x, v.y, j % 3 ? 1 : 3, "#edffff");
        prev = v;
      }
    }
  }
  let labels = [];
  for (let q of Object.values(w.p)) {
    if (q.off || !seen(q, 330)) continue;
    if (q.hp <= 0) c.globalAlpha = 0.2;
    if (q.dash > 0)
      for (let j = 1; j < 6; j++)
        glow(
          q.x - q.vx * j * 0.022,
          q.y - q.vy * j * 0.022,
          q.r * 1.5,
          "#55efe2",
          0.5,
        );
    if (h(q.vx, q.vy) > 50)
      for (let i = 0; i < 9; i++) {
        let a = now * 2 + i / 9;
        a -= Math.floor(a);
        dot(
          q.x - q.vx * a * 0.48 + S(i * 2) * 16,
          q.y - q.vy * a * 0.48 + C(i * 5) * 16,
          3 * (1 - a),
          "#a1ffec95",
        );
      }
    if (w.team && q.hp <= 0) {
      c.globalAlpha = 1;
      glow(q.x, q.y, 66, q.color);
      dot(q.x, q.y, 14 + S(now * 5) * 3, "#ff78a2", "#fff", 2);
      c.beginPath();
      c.arc(q.x, q.y, 24, 0, ((q.rescue || 0) * TAU) / 3);
      fill(null, "#fff", 4);
    } else {
      if (w.team && q.id !== p.id) {
        dot(q.x, q.y, q.r * 1.16, null, q.color, 2.5);
        c.globalAlpha = 0.84;
      }
      if (dense && q.id !== p.id && !quality() && !q.o.some((o) => o.parent))
        remote(q);
      else creature(q);
      c.globalAlpha = 1;
    }
    if (q.inv > 0.4 || q.choices.length || q.rage > 0)
      dot(q.x, q.y, q.r + 10, null, q.rage > 0 ? "#ff946a" : "#8ffffe", 2);
    if (w.online) {
      c.fillStyle = q.color || "#c3fff6";
      c.textAlign = "center";
      c.font = "bold 14px Arial";
      let top = q.y - q.r - 22;
      while (
        labels.some(
          (v) => Math.abs(v.x - q.x) < 158 && Math.abs(v.top - top) < 23,
        )
      )
        top -= 26;
      labels.push({ top, x: q.x });
      c.shadowColor = "#001722";
      c.shadowBlur = 5;
      c.fillText(
        (q.id === p.id ? "▼ " : "") +
          (q.hp <= 0 ? "✚ SOS " : "") +
          (q.name || q.id.slice(-5)) +
          "  ·  " +
          q.l +
          (q.id !== p.id && q.o.length
            ? " · " + t(combos[q.combo.at(-1)] || names[q.o[0].k])
            : ""),
        q.x,
        top,
      );
      line(q.x - 31, top + 8, q.x + 31, top + 8, "#001632", 5);
      line(
        q.x - 31,
        top + 8,
        q.x - 31 + (62 * q.hp) / q.max,
        top + 8,
        q.color,
        4,
      );
      if (q.ping && w.t - q.ping.t < 4) {
        let v = q.ping,
          obj =
            w.en.find((e) => e.id === v.target) ||
            w.food.find((e) => e.id === v.target) ||
            w.p[v.target] ||
            v;
        c.fillText(t(phrases[v.i]), q.x, top - 22);
        dot(obj.x, obj.y, 28 + S(now * 6) * 6, null, q.color, 3);
      }
      c.textAlign = "left";
      c.shadowBlur = 0;
    }
    c.globalAlpha = 1;
  }
  effects(opt);
  for (let e of w.en)
    if (e.wind > 0 && (e.k === 5 || e.elite || e.k === 3) && seen(e, 420)) {
      c.save();
      c.setLineDash([8, 5]);
      if (e.action === 1 || e.action === 4)
        dot(e.x, e.y, e.action === 4 ? 300 : 235, null, "#ffdfaa", 2.6);
      else if (!e.action)
        line(e.x, e.y, e.x + C(e.a) * 410, e.y + S(e.a) * 410, "#ff9366", 4);
      c.restore();
    }
  if (dbg.box) dot(p.x, p.y, p.r, null, "yellow");
  if (dbg.nodes)
    for (let a of nodes(p)) {
      let v = point(p, p.a + p.spin + a, p.r);
      dot(v.x, v.y, 4, "#fff");
    }
  if (dbg.range || dbg.force)
    for (let o of p.o) {
      let z = pose(p, o);
      if (dbg.range) dot(z.root.x, z.root.y, z.len, null, "#aeff9988");
      if (dbg.force && o.k === 6) {
        let v = point(z.root, z.b, -105);
        line(z.root.x, z.root.y, v.x, v.y, "#ffeb82", 4);
      }
    }
  c.restore();
  let boss = w.en.find((e) => e.k === 5);
  if (w.team)
    for (let q of Object.values(w.p))
      if (!q.off) {
        let list = [q];
        if (q.ping && w.t - q.ping.t < 4) list.push(q.ping);
        for (let v of list)
          if (!seen(v, 0)) {
            let a = angle(p, v),
              x = W / 2 + C(a) * W * 0.39,
              y = H / 2 + S(a) * H * 0.36;
            c.save();
            c.translate(x, y);
            c.textAlign = "center";
            c.fillStyle = q.hp > 0 ? q.color : "#ff637a";
            c.font = "bold 13px Arial";
            c.fillText(
              v === q
                ? (q.hp <= 0
                    ? "✚ SOS "
                    : Math.round((100 * q.hp) / q.max) + "% ") +
                    Math.round(dist(v, p)) +
                    "m"
                : t(phrases[v.i]),
              0,
              19,
            );
            c.rotate(a);
            line(-6, -6, 4, 0, c.fillStyle, 3);
            line(-6, 6, 4, 0, c.fillStyle, 3);
            c.restore();
          }
      }
  if (boss && !seen(boss, 0)) {
    let a = angle(p, boss);
    c.save();
    c.translate(W / 2 + C(a) * W * 0.4, H / 2 + S(a) * H * 0.36);
    c.rotate(a);
    line(-12, -8, 0, 0, "#ff866b", 4);
    line(-12, 8, 0, 0, "#ff866b", 4);
    c.restore();
  }
  depth(c, m.x, m.y, W, H, now, true);
  if (w.event === 5) {
    c.fillStyle = radial(
      W / 2,
      H / 2,
      Math.max(320, W * 0.48),
      "#00051400",
      "#00051422",
      "#000514ec",
    );
    c.fillRect(0, 0, W, H);
  }
  if (p.hp < p.max * 0.26) {
    c.fillStyle = radial(
      W / 2,
      H / 2,
      h(W, H) * 0.51,
      "#ff001100",
      "#ff001100",
      "#ee124b55",
    );
    c.fillRect(0, 0, W, H);
  }
}
export let inspect = { angle: 0, zoom: 1 };
let aim = 0;
addEventListener(
  "pointermove",
  (e) => (aim = (e.clientY / innerHeight - 0.5) * 0.45),
);
const specimen = cell("hero");
for (let [k, a] of [
  [3, 1.9],
  [3, 2.6],
  [3, 3.5],
  [4, -1.1],
  [5, 0.95],
  [1, 0.25],
  [11, -2],
]) {
  let o = mount(specimen, k, a);
  o.g = 1;
}
export function showcase(p = specimen) {
  loadLevel(false);
  sea(now * 8, 0);
  if (p === specimen) {
    let phase = Math.floor(now / 9) % 3;
    let forms = [
      [4, 5, 1, 11],
      [4, 4, 3, 10],
      [12, 8, 2, 0],
    ];
    specimen.combo = [[1, 3, 0][phase]];
    specimen.o.slice(3).forEach((o, i) => {
      o.k = forms[phase][i];
      o.g = Math.min(1, 0.12 + (now % 9) * 2);
    });
  }
  const phone = W / H < 1;
  const x = phone ? W * 0.51 : W * 0.723,
    y = phone ? H * 0.39 : H * 0.49;
  for (let i = 0; i < 24; i++) {
    let u = mod(i * 311 + now * (i % 2 ? 13 : -6), W),
      v = mod(i * 549 + S(i + now * 0.47) * 45, H);
    if (i % 4 === 0)
      enemy({
        id: i,
        k: i % 5,
        r: 11 + (i % 14),
        x: u,
        y: v,
        a: now * 0.4 + i,
        age: 2,
        hp: 1,
        max: 1,
      });
    else {
      glow(u, v, 20, "#8cffe2");
      dot(u, v, 3, "#daffb6");
    }
  }
  if (p === specimen) {
    c.save();
    c.translate(x, y);
    for (let j = 0; j < 3; j++) {
      let r = Math.min(W, H) * (0.26 + j * 0.082);
      c.rotate(now * 0.066 + j);
      c.beginPath();
      c.ellipse(0, 0, r * 1.18, r, 0.4, 0, TAU);
      fill(null, "#91ffe532", 0.8);
      for (let i = 0; i < 54; i++) {
        let a = (i * TAU) / 54;
        let u = r * 1.18 * C(a),
          v = r * S(a);
        dot(
          u * C(0.4) - v * S(0.4),
          v * C(0.4) + u * S(0.4),
          i % 9 ? 1 : 3,
          "#aaffed66",
        );
      }
    }
    c.restore();
  }
  c.save();
  c.translate(x + S(now * 0.56) * 17, y + C(now * 0.78) * 17);
  let z =
    Math.min(W * (phone ? 0.146 : 0.11), H * (phone ? 0.083 : 0.19)) / p.r;
  if (p !== specimen)
    z = Math.min(
      z,
      Math.min(W * 0.23, H * 0.31) /
        Math.max(
          p.r,
          ...p.o.map((o) => {
            let u = pose(p, o);
            return h(u.root.x - p.x, u.root.y - p.y) + Math.min(u.len, 120);
          }),
        ),
    );
  if (p !== specimen) {
    z *= inspect.zoom * 1.22;
    c.rotate(inspect.angle);
  } else c.rotate(aim);
  c.scale(z, z);
  c.rotate(0.35 * S(now * 0.54) + (p === specimen ? -0.72 : now * 0.22));
  c.translate(-p.x, -p.y);
  if (p === specimen) {
    let phase = now % 4;
    let prey = point(p, 0, 30 + (4 - phase) * 23);
    enemy({
      ...prey,
      k: 0,
      a: PI,
      r: Math.min(6, (4 - phase) * 12),
      id: 6,
      age: 2,
    });
    p.bite = phase > 3 ? 0.46 : 0;
    p.swallow = phase < 0.35 ? 0.28 - phase * 0.8 : 0;
  }
  creature(p, true);
  c.restore();
}
