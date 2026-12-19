import { cell, radius } from "./genes.js";
import { portrait } from "./paint.js";
import { t, names, combos } from "./text.js";
let key,
  stages = [],
  lastShape = "",
  lastCombo = 0,
  lastMutation = 0,
  final = false,
  start = 0,
  selected = -1,
  playing = false;
const reasons = [
  "Origin|原始细胞",
  "First organ|首次进化",
  "Synergy|组合进化",
  "Mutation|特殊畸变",
  "Reconfigured|身体重构",
  "Final form|最终形态",
  "Growth|成长",
  "Arrival|加入时",
];
const stamp = (v) =>
  Math.floor(v / 60) + ":" + String(Math.floor(v % 60)).padStart(2, "0");
function save(p, time, kind) {
  const o = p.o.map(({ id, k, lv, path, parent, slot, a, d }) => ({
    id,
    k,
    lv,
    path,
    parent,
    slot,
    a,
    d,
    g: 1,
  }));
  const body = {
    ...cell("memory"),
    l: p.l,
    m: [...p.m],
    o,
    combo: [...p.combo],
    color: p.color,
    growth: p.growth || 0,
  };
  body.r = radius(body);
  if (stages.length >= 13) {
    let i = stages.findIndex((s) => s.kind === 6);
    if (i < 0) i = stages.findIndex((s) => s.kind === 4);
    if (i < 0)
      i = stages.findIndex(
        (s, j) => s.kind === 2 && j > stages.findIndex((a) => a.kind === 2),
      );
    if (i < 0 && kind !== 5) return;
    stages.splice(i < 0 ? stages.length - 1 : i, 1);
  }
  stages.push({ body, time, kind });
}
export function record(w, p) {
  if (key !== w.key) {
    key = w.key;
    stages = [];
    lastShape = "";
    lastCombo = lastMutation = 0;
    final = false;
    playing = false;
    save(p, w.t, w.t > 3 ? 7 : 0);
  }
  if (final) return;
  if (
    !w.result &&
    w.frame % 5 !== 0 &&
    p.m.length === lastMutation &&
    p.combo.length === lastCombo &&
    stages.at(-1).body.o.length === p.o.length
  )
    return;
  const shape = p.o
    .map((o) => [o.id, o.lv, o.parent, o.slot, o.a, o.d, o.path].join("."))
    .join("/");
  if (
    shape !== lastShape ||
    lastMutation !== p.m.length ||
    lastCombo !== p.combo.length
  ) {
    const prior = stages.at(-1).body.o;
    const changed = prior.some((o) => {
      let v = p.o.find((v) => v.id === o.id);
      return (
        !v ||
        v.a !== o.a ||
        v.parent !== o.parent ||
        v.slot !== o.slot ||
        v.d !== o.d ||
        v.path !== o.path
      );
    });
    let kind =
      !prior.length && p.o.length
        ? 1
        : p.m.length > lastMutation
          ? 3
          : p.combo.length > lastCombo
            ? 2
            : changed
              ? 4
              : 6;
    if (stages.length > 1 || stages[0].time !== w.t) save(p, w.t, kind);
    lastShape = shape;
    lastMutation = p.m.length;
    lastCombo = p.combo.length;
  }
  if (w.result) {
    save(p, w.t, 5);
    final = true;
    play(w.remains ? 1150 : 0);
  }
}
function play(delay = 0) {
  start = performance.now() + delay;
  selected = -1;
  playing = true;
}
export function markup() {
  return (
    '<button id="playHistory">↺ ' +
    t("Your Evolution|进化历程") +
    '</button><div id="history" hidden><small>' +
    t("How did we end up here?|我们是怎么进化成这样的？") +
    "</small><h2>" +
    t("YOUR EVOLUTION|你的进化历程") +
    '</h2><canvas width="1280" height="640"></canvas><strong></strong><div id="stages">' +
    stages
      .map(
        (s, i) =>
          '<button id="stage-' +
          i +
          '" title="' +
          t(reasons[s.kind]) +
          '">' +
          stamp(s.time) +
          "</button>",
      )
      .join("") +
    '</div><nav><button id="replay">' +
    t("Replay|重播") +
    '</button><button id="compare">' +
    t("Save comparison|保存对比图") +
    '</button><button id="skipReplay">' +
    t("Skip|跳过") +
    "</button></nav></div>"
  );
}
function label(s) {
  let p = s.body,
    k = p.o.at(-1)?.k;
  let name =
    s.kind === 2
      ? combos[p.combo.at(-1)]
      : s.kind === 3
        ? names[p.m.at(-1)]
        : names[k];
  return (
    stamp(s.time) +
    "   ·   LV " +
    p.l +
    "   ·   " +
    t(reasons[s.kind]) +
    (name ? "  /  " + t(name) : "")
  );
}
function draw(ctx, s, x, y, scale, age) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-1200, -480);
  portrait(ctx, { ...s.body, age, a: Math.sin(age * 0.8) * 0.28 });
  ctx.restore();
}
function compare() {
  let el = document.createElement("canvas");
  el.width = 1800;
  el.height = 1080;
  let ctx = el.getContext("2d");
  ctx.fillStyle = "#03172a";
  ctx.fillRect(0, 0, 1800, 1080);
  ctx.textAlign = "center";
  ctx.font = "bold 58px system-ui";
  ctx.fillStyle = "#baffea";
  ctx.fillText(t("YOUR EVOLUTION|你的进化历程"), 900, 110);
  [stages[0], stages.at(-1)].forEach((s, i) => {
    let x = 450 + 900 * i;
    ctx.save();
    ctx.beginPath();
    ctx.rect(900 * i, 150, 900, 790);
    ctx.clip();
    draw(ctx, s, x, 545, i ? 1.18 : 0.98, 2);
    ctx.restore();
    ctx.font = "bold 30px system-ui";
    ctx.fillText(label(s), x, 985, 840);
  });
  let a = document.createElement("a");
  a.href = el.toDataURL();
  a.download = "MyEvolution.png";
  a.click();
}
export function action(id) {
  if (id === "playHistory" || id === "replay") play();
  else if (id === "skipReplay") playing = false;
  else if (id === "compare") compare();
  else if (id.startsWith("stage-")) selected = Number(id.split("-")[1]);
  else return false;
  return true;
}
export function show(ms) {
  let el = document.querySelector("#history");
  if (!el) return false;
  const u = (ms - start) / 10000;
  if (selected < 0 && u >= 1) playing = false;
  el.hidden = !playing || u < 0;
  if (el.hidden) return false;
  let i =
      selected >= 0
        ? selected
        : Math.min(stages.length - 1, Math.floor(u * stages.length)),
    s = stages[i],
    ctx = el.querySelector("canvas").getContext("2d");
  ctx.clearRect(0, 0, 1280, 640);
  const f = selected >= 0 ? 1 : Math.min(1, (u * stages.length - i) * 6);
  draw(
    ctx,
    s,
    640,
    324,
    (s.body.o.length > 6 ? 1.08 : 0.79) + 0.06 * f,
    ms * 0.001,
  );
  if (el.dataset.i !== String(i)) {
    el.dataset.i = i;
    el.querySelector("strong").textContent = label(s);
    for (let [j, b] of [...el.querySelectorAll("#stages button")].entries())
      b.classList.toggle("active", i === j);
  }
  return true;
}
