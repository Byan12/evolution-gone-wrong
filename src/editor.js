import { paths, t, names, desc, rarity, combos, perk } from "./text.js";
import {
  sockets,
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
      let combo = recipes
        .slice(0, 12)
        .map((r, i) => i)
        .filter((i) => missing(p, i).includes(k))
        .sort((a, b) => missing(p, a).length - missing(p, b).length)[0];
      let own = p.o.find((o) => o.k === k && !o.temp && !o.path && o.lv < 3);
      let fits =
        k < 24
          ? [
              ...new Set(
                sockets(p, k).map((v) =>
                  v.parent
                    ? t(names[p.o.find((o) => o.id === v.parent).k])
                    : t("Core|核心"),
                ),
              ),
            ].join(" / ")
          : "";

      return (
        '<button id="pick' +
        k +
        '" class="gene" data-grade="' +
        (genes[k]?.rarity ?? 3) +
        '" style="--ink:' +
        (genes[k]?.color || "#d698ff") +
        '"><small>' +
        (!seen().includes("g" + k) ? t("NEW · |新 · ") : "") +
        "◆".repeat(1 + (genes[k]?.rarity ?? 3)) +
        " " +
        t(rarity[genes[k]?.rarity ?? 3]) +
        (count(p, k) ? " · ×" + count(p, k) : "") +
        '</small><canvas width="160" height="112"></canvas><b>' +
        t(names[k]) +
        "</b><span>" +
        t(desc[k]) +
        "</span>" +
        (own
          ? "<span>Lv." +
            own.lv +
            " → " +
            (own.lv + 1) +
            " " +
            t(perk[k]) +
            "</span>"
          : "") +
        "<small>" +
        fits +
        "</small>" +
        (combo >= 0 && missing(p, combo).length === 1
          ? "<em class=ready>✦ "
          : "<em>") +
        (combo >= 0
          ? missing(p, combo).length === 1
            ? t("Unlock · |解锁 · ") + t(combos[combo])
            : t("After fitting · |安装后 · ") +
              list({ ...p, o: [...p.o, { k }] }, combo)
          : k < 24
            ? t("Independent trait|独立性状")
            : "") +
        "</em></button>"
      );
    })
    .join("");
  return (
    "<h2>" +
    t(
      p.choices[0] < 24
        ? "Evolve a new organ|选择进化器官"
        : "Mutation|特殊畸变",
    ) +
    '</h2><div class="choices">' +
    html +
    '</div><div class="row">' +
    (p.choices[0] < 24 ? btn("roll", t("Reroll|刷新") + " ×" + p.free) : "") +
    (p.ban.length < 2 && p.choices[0] < 24
      ? btn("exclude", t("Exclude|排除") + " ×" + (2 - p.ban.length))
      : "") +
    (p.moves && p.o.length
      ? btn("move", t("Reconfigure|身体重构") + " ×" + p.moves)
      : "") +
    btn("recipes", "Recipes|组合配方") +
    '<b id="limit"></b></div>'
  );
}
export function icons(p) {
  p.choices.forEach((k) => preview($("#pick" + k + " canvas"), k));
}

export const seen = () => JSON.parse(localStorage.evoGenome || "[]");
export function select(p, k, move = 0) {
  let seats = sockets(p, k, move);
  let replace =
    !seats.length || (!move && p.o.filter((o) => !o.temp).length >= 36);
  if (replace)
    seats = p.o.flatMap((o, i) =>
      o.temp ? [] : [{ a: o.a, index: i, parent: 0, slot: 0 }],
    );
  let index = seats.findIndex((s) => s.parent);
  if (index < 0)
    index = seats.indexOf(
      seats.reduce((x, y) =>
        Math.abs(delta(x.a - autoAngle(k))) <
        Math.abs(delta(y.a - autoAngle(k)))
          ? x
          : y,
      ),
    );
  Object.assign(edit, { k, move, d: 0, index, seats, replace });
}
export function editor(p) {
  let { k, move, replace } = edit;
  let eligible = p.o.filter(
    (o) => o.k === k && !o.temp && !o.path && (o.lv < 3 || paths[k]),
  );
  return (
    "<h3>" +
    t(names[k]) +
    " · " +
    t(
      replace
        ? "Replace entire subtree|替换整条分支"
        : "Mint · core　 Violet · organ|薄荷色 · 核心　紫色 · 器官",
    ) +
    "</h3><small>" +
    (p.o.length
      ? t(desc[k])
      : t("Drag to adjust or use Auto-fit|拖动调整位置，或直接推荐安装")) +
    '</small><div class="editor"></div><small id="socket"></small><div class="row">' +
    btn("undo", "Back|重选") +
    btn("rotate", navigator.maxTouchPoints ? "↻" : "↻ R") +
    btn(
      "install",
      replace ? "Replace|替换" : move ? "Move|移植" : "Auto-fit|推荐安装",
      "main",
    ) +
    (!move && eligible.length ? btn("boost", "Upgrade|强化") : "") +
    '<b id="limit"></b></div>'
  );
}
export function options(p, mode) {
  if (mode === "exclude")
    return p.choices
      .map((k) => btn("ban" + k, t("Exclude |排除 ") + t(names[k])))
      .join("");
  return p.o
    .map((o, i) => {
      if (o.temp) return "";
      let label = "#" + o.id + " " + t(names[o.k]) + " Lv." + o.lv;
      if (mode === "move") return btn("move" + o.id, label);
      if (o.k !== edit.k || o.path) return "";
      return o.lv < 3
        ? btn(
            "up" + i,
            label +
              " → " +
              (o.lv + 1) +
              " · " +
              t(perk[o.k]) +
              " · " +
              t("Scale |尺寸 ") +
              Math.round((1 + 0.22 * (o.lv - 1)) * 100) +
              "% → " +
              Math.round((1 + 0.22 * o.lv) * 100) +
              "%",
          )
        : (paths[o.k] || [])
            .map((s, j) => btn("up" + i + "-" + (j + 1), label + " → " + t(s)))
            .join("");
    })
    .join("");
}
function pickIndex(e) {
  let r = $(".editor").getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2;
  let best = 25,
    i = -1;
  edit.points?.forEach((pt, j) => {
    let d = h(pt.x - x, pt.y - y);
    if (d < best) {
      best = d;
      i = j;
    }
  });
  if (i >= 0) {
    if (edit.index !== i) navigator.vibrate?.(8);
    edit.index = i;
  }
  return i;
}
export function bind(p, install) {
  let button = $("#install");
  button.onpointerup = (e) => {
    if (
      e.pointerType === "touch" &&
      document.elementFromPoint(e.clientX, e.clientY) === button
    ) {
      button.disabled = true;
      install();
    }
  };
  let el = $(".editor");
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    pickIndex(e);
  };
  let press = null;
  el.addEventListener(
    "pointerdown",
    (e) => (press = [e.clientX, e.clientY, pickIndex(e)]),
  );
  el.onpointercancel = () => (press = null);
  el.onpointerup = (e) => {
    if (
      press &&
      press[2] >= 0 &&
      h(e.clientX - press[0], e.clientY - press[1]) < 7 &&
      !edit.replace
    )
      install();
    press = null;
  };
  el.onpointermove = pickIndex;
  el.onwheel = (e) => {
    e.preventDefault();
    edit.d += (Math.sign(e.deltaY) * PI) / 8;
  };
}
export function selection() {
  return {
    ...edit.seats[edit.index],
    k: edit.k,
    d: edit.d,
    move: edit.move,
    mode: edit.replace ? "replace" : "add",
  };
}
export function paintEditor(p) {
  let r = $(".editor").getBoundingClientRect(),
    q = {
      ...p,
      x: 0,
      y: 0,
      a: 0,
      spin: 0,
      vx: 0,
      vy: 0,
      swallow: 0,
      hit: 0,
      o: p.o.map((o) => ({ ...o, tx: null, link: null, g: 1 })),
    };
  let v = { ...selection(), id: 999, lv: 1, g: 1 },
    z = pose(q, v);
  let parent = q.o.find((o) => o.id === v.parent);
  $("#socket").textContent =
    (parent ? "#" + parent.id + " " + t(names[parent.k]) : t("Core|核心")) +
    " → " +
    t(names[v.k]) +
    "  ·  " +
    (Math.round((v.d * 180) / PI) % 360) +
    "°  ·  " +
    t("Reach |范围 ") +
    Math.round(z.len);
  let points = edit.seats.map((s) =>
    edit.replace
      ? pose(q, q.o[s.index]).root
      : s.parent
        ? pose(q, { ...v, ...s }).root
        : point(q, s.a, q.r * 1.28),
  );
  let bound = Math.max(
    q.r * 1.28,
    ...points.map((u) => h(u.x, u.y) + 3),
    ...q.o.map((o) => {
      let u = pose(q, o);
      return h(u.root.x, u.root.y) + Math.min(u.len, 90);
    }),
  );
  let scale = Math.min(
    (innerHeight * 0.225) / q.r,
    (r.height * 0.49) / bound,
    (r.width * 0.48) / bound,
  );
  const tipReach = Math.min(z.len, [0, 1, 2, 3, 12].includes(v.k) ? 135 : 52);
  scale = Math.min(
    scale,
    (innerWidth * 0.48) / (Math.abs(z.root.x) + Math.abs(C(z.b)) * tipReach),
    (innerHeight * 0.35) / (Math.abs(z.root.y) + Math.abs(S(z.b)) * tipReach),
  );
  edit.points = points.map((pt) => ({ x: pt.x * scale, y: pt.y * scale }));
  c.save();
  c.translate(r.left + r.width / 2, r.top + r.height / 2);
  c.scale(scale, scale);
  c.save();
  c.beginPath();
  c.setLineDash([2 / scale, 7 / scale]);
  c.arc(0, 0, q.r * 1.28, 0, TAU);
  c.strokeStyle = "#63efdb73";
  c.lineWidth = 1.6 / scale;
  c.stroke();
  c.restore();
  creature(q);
  for (let o of q.o)
    if ([7, 22, 11, 3].includes(o.k)) {
      let { tip } = pose(q, o);
      dot(tip.x, tip.y, 7 / scale, null, "#c89aff", 2 / scale);
    }

  c.save();
  c.setLineDash([5 / scale, 4 / scale]);
  c.beginPath();
  c.moveTo(z.root.x, z.root.y);
  let a = z.b + (v.k === 6 ? PI : 0);
  c.arc(z.root.x, z.root.y, Math.min(z.len, bound * 1.15), a - 0.6, a + 0.6);
  c.closePath();
  c.fillStyle = "#8affbb21";
  c.fill();
  c.strokeStyle = "#afffdb";
  c.lineWidth = 1 / scale;
  c.stroke();
  c.restore();
  organ(v, q);
  dot(z.root.x, z.root.y, 11 / scale, null, "#ffe387", 2 / scale);
  let end = point(z.root, z.b, tipReach);
  dot(end.x, end.y, 4 / scale, "#fff2ba", "#805d2c", 1 / scale);

  points.forEach((pt, i) => {
    let s = edit.seats[i],
      on = i === edit.index;
    dot(
      pt.x,
      pt.y,
      (on ? 12 : 7) / scale,
      on ? "#ffdb75" : s.parent ? "#974dff" : "#096960",
      s.parent ? "#eed5ff" : "#baffed",
      1.7 / scale,
    );
  });
  c.restore();
}
