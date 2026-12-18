import { t, names, desc, rarity, combos, perk } from "./text.js";
import {
  pose,
  genes,
  recipes,
  missing,
  count,
  nodes,
  delta,
  PI,
  TAU,
  C,
  S,
  h,
  point,
  autoAngle,
  clamp,
} from "./genes.js";
import { preview, c, creature, organ, dot, line } from "./paint.js";
export const $ = (q) => document.querySelector(q),
  btn = (id, label, cls = "") =>
    '<button id="' + id + '" class="' + cls + '">' + t(label) + "</button>";
export function list(p, idx) {
  let a = missing(p, idx);
  return (
    t(combos[idx]) +
    " · " +
    (a.length
      ? t("Need |还差 ") +
        [...new Set(a)]
          .map((k) => t(names[k]) + " ×" + a.filter((i) => i === k).length)
          .join(" + ")
      : "✓")
  );
}
export const edit = { k: -1, d: 0, index: 0, replace: false };
export function choices(p) {
  let html = p.choices
    .map((k) => {
      let combo = recipes.findIndex((r) => r.includes(k));
      return (
        '<button id="pick' +
        k +
        '" class="gene"><small>' +
        t(rarity[genes[k]?.rarity ?? 3]) +
        " · ×" +
        count(p, k) +
        '</small><canvas width="160" height="112"></canvas><b>' +
        t(names[k]) +
        "</b><span>" +
        t(desc[k]) +
        "</span>" +
        (k < 12 && count(p, k) ? "<span>↑ " + t(perk[k]) + "</span>" : "") +
        "<em>" +
        (combo >= 0 ? list(p, combo) : "") +
        "</em></button>"
      );
    })
    .join("");
  return (
    "<h2>" +
    t(
      p.choices[0] < 12
        ? "Evolve a new organ|选择进化器官"
        : "Unstable mutation|特殊畸变",
    ) +
    '</h2><div class="choices">' +
    html +
    '</div><div class="row">' +
    (p.choices[0] < 12 ? btn("roll", t("Reroll|刷新") + " ×" + p.free) : "") +
    btn("recipes", "Recipes|组合配方") +
    '<b id="limit"></b></div>'
  );
}
export function icons(p) {
  p.choices.forEach((k) => preview($("#pick" + k + " canvas"), k));
}
export function select(p, k) {
  Object.assign(edit, { k, d: 0, replace: !nodes(p).length, index: 0 });
  let a = mounts(p);
  edit.index = a.indexOf(
    a.reduce((x, y) =>
      Math.abs(delta(x - autoAngle(k))) < Math.abs(delta(y - autoAngle(k)))
        ? x
        : y,
    ),
  );
}
const mounts = (p) => (edit.replace ? p.o.map((o) => o.a) : nodes(p));
export function editor(p) {
  let o = p.o.find((v) => v.k === edit.k && v.lv < 3);
  return (
    "<h3>" +
    t(names[edit.k]) +
    " · " +
    t(
      edit.replace
        ? "Tap an organ to replace|点选要替换的器官"
        : "Drag or tap a socket|拖动预览或点选挂点",
    ) +
    '</h3><div class="editor"></div><div class="row">' +
    btn("undo", "Back|重选") +
    btn("rotate", "↻  R") +
    btn(
      "install",
      edit.replace ? "Replace|替换" : "Auto fit|自动安装",
      "main",
    ) +
    (o ? btn("boost", t("Boost|强化") + " Lv." + (o.lv + 1)) : "") +
    '<b id="limit"></b></div>'
  );
}
function pickIndex(e, p) {
  let r = $(".editor").getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2;
  let a = mounts(p),
    n = Math.atan2(y, x);
  if (h(x, y) < 0.09 * r.width || h(x, y) > r.width * 0.6) return -1;
  let index = a.indexOf(
    a.reduce((v, u) =>
      Math.abs(delta(v - n)) < Math.abs(delta(u - n)) ? v : u,
    ),
  );
  return index;
}
export function bind(p, install, invalid) {
  let el = $(".editor");
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    let i = pickIndex(e, p);
    if (i >= 0) edit.index = i;
  };
  el.onpointermove = (e) => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    let i = pickIndex(e, p);
    if (i >= 0) edit.index = i;
  };
  el.onpointerup = (e) => {
    let i = pickIndex(e, p);
    if (i < 0) return invalid();
    edit.index = i;
    install();
  };
  el.onwheel = (e) => {
    e.preventDefault();
    edit.d += (Math.sign(e.deltaY) * PI) / 8;
  };
}
export function selection(p) {
  let a = mounts(p);
  return {
    k: edit.k,
    a: a[edit.index],
    d: edit.d,
    index: edit.index,
    mode: edit.replace ? "replace" : "add",
  };
}
export function paintEditor(p) {
  let rect = $(".editor").getBoundingClientRect(),
    r = rect.width;
  c.save();
  c.translate(rect.left + r / 2, rect.top + r / 2);
  let q = {
    ...p,
    x: 0,
    y: 0,
    a: 0,
    spin: 0,
    vx: 0,
    vy: 0,
    swallow: 0,
    hit: 0,
    o: p.o.map((v) => ({ ...v, tx: null })),
  };
  let scale = (r * 0.176) / p.r;
  c.scale(scale, scale);
  creature(q);
  let a = mounts(p),
    v = { ...selection(p), id: 72, g: 1, lv: 1 };
  let z = pose(q, v);
  c.save();
  c.setLineDash([5 / scale, 4 / scale]);
  if (v.k === 6) {
    let end = point(z.root, z.b, -p.r * 2);
    line(z.root.x, z.root.y, end.x, end.y, "#ffc569", 3 / scale);
    dot(end.x, end.y, 4 / scale, "#ffe397");
  } else if (v.k < 6) {
    let len = Math.min(p.r * 1.68, z.len);
    c.beginPath();
    c.moveTo(z.root.x, z.root.y);
    c.arc(z.root.x, z.root.y, len, z.b - 0.65, z.b + 0.65);
    c.closePath();
    c.fillStyle = "#8affbb1c";
    c.fill();
    c.strokeStyle = "#b7ffda";
    c.lineWidth = 1 / scale;
    c.stroke();
  }
  c.restore();
  c.save();
  c.globalAlpha = 0.85;
  organ(v, q);
  c.restore();
  a.forEach((angle, i) => {
    let x = C(angle) * p.r * 1.28,
      y = S(angle) * p.r * 1.28;
    dot(
      x,
      y,
      (edit.index === i ? 10 : 6) / scale,
      edit.index === i ? "#fbe485" : "#064e58",
      "#baffed",
      2 / scale,
    );
  });
  c.restore();
  if (v.k === 6) {
    let n = S(v.d) + 0.45 * S(v.a);
    c.fillStyle = "#ffeb9c";
    c.font = "bold 22px Arial";
    c.textAlign = "center";
    c.fillText(
      Math.abs(n) < 0.05 ? "↑" : n > 0 ? "↶" : "↷",
      rect.left + r / 2,
      rect.top + 26,
    );
    c.textAlign = "left";
  }
}
