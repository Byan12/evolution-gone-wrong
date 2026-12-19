import { events, phases, names, combos, enemies, t } from "./text.js";
import {
  cell,
  rebuild,
  branches,
  sockets,
  mount,
  mutate,
  recipes,
  refresh,
  need,
  point,
  TAU,
} from "./genes.js";
import { event, food, spawn } from "./world.js";
export const flags = {
  speed: 1,
  paused: false,
  box: false,
  range: false,
  nodes: false,
  force: false,
};
export function showLab(w, reset) {
  let p = w.p.self,
    el = document.querySelector("aside");
  el.classList.toggle("open");
  if (!el.classList.contains("open")) {
    el.innerHTML = "";
    return;
  }
  let controls = {};
  function b(id, str, fn) {
    controls[id] = fn;
    return '<button data-lab="' + id + '">' + t(str) + "</button>";
  }
  const switches = [
    ["god", "Invincible|无敌"],
    ["paused", "Pause|暂停"],
    ["box", "Collision|碰撞"],
    ["range", "Range|范围"],
    ["nodes", "Nodes|挂点"],
    ["force", "Thrust|推力"],
  ];
  const add = (k) => {
    let seat = sockets(p, k).find((v) => v.parent);
    if (!seat && p.o.length >= 8) p.l = Math.max(16, p.l);
    let o = mount(
      p,
      k,
      k === 6 ? Math.PI : p.o.length * 1.84,
      0,
      -1,
      seat?.parent,
      seat?.slot,
    );
    if (o) o.g = 0.05;
  };
  const clear = () => {
    w.kids = [];
    w.z = [];
    w.b = [];
    Object.assign(p, {
      growth: 0,
      metabolic: 0,
      moves: 0,
      shield: 0,
      revived: false,
      stats: {},
      born: 0,
      plant: 0,
    });
    p.o = [];
    p.m = [];
    p.max = 100 + 6 * (p.l - 1);
    p.hp = p.max;
    p.choices = [];
    refresh(p);
  };
  el.innerHTML =
    '<strong>LAB · F2</strong> <small id="perf"></small><br>' +
    switches
      .map(([id, s]) =>
        b(id, s, () => {
          let a = id === "god" ? p : flags;
          a[id] = !a[id];
        }),
      )
      .join("") +
    "<br>" +
    [0.5, 1, 2, 5]
      .map((v) => b("speed" + v, v + "×", () => (flags.speed = v)))
      .join("") +
    b("xp", "+XP", () => (p.xp += 5)) +
    b("up", "Level up|立即升级", () => {
      p.nextLevel = 0;
      p.xp = need(p);
      p.choices = [];
      flags.paused = false;
    }) +
    b("clear", "Clear|清空", clear) +
    b("reset", "Reset|重开", () => {
      el.className = "";
      el.innerHTML = "";
      reset();
    }) +
    "<hr>" +
    combos
      .map((s, i) =>
        b("build" + i, s, () => {
          clear();
          p.nextLevel = p.age + 12;
          for (let k of presets[i] || recipes[i])
            k >= 24 ? mutate(p, k) : add(k);
          p.l = Math.max(1, p.o.length + 1, p.m.length * 5);
          p.hp = p.max = Math.round(
            (100 + 6 * (p.l - 1)) * (p.m.includes(24) ? 1.5 : 1),
          );
          refresh(p);
          p.o.forEach((o) => {
            o.g = 1;
          });
        }),
      )
      .join("") +
    "<hr>" +
    names
      .map((s, i) => b("gene" + i, s, () => (i >= 24 ? mutate(p, i) : add(i))))
      .join("") +
    "<hr>" +
    enemies
      .map((s, i) =>
        b("enemy" + i, s, () =>
          spawn(w, i, point(p, p.a, i === 5 ? 275 : 116)),
        ),
      )
      .join("") +
    "<hr>" +
    events.map((s, i) => b("event" + i, s, () => event(w, i))).join("") +
    "<hr>" +
    phases
      .map((s, i) =>
        b("stage" + i, s, () => {
          w.t = [0, 30, 90, 150, 210, 270, 330][i];
          w.when = w.t + 9;
          w.next = w.more = w.t;
          event(w, -1);
        }),
      )
      .join("") +
    [0.5, 1, 3]
      .map(
        (v) =>
          b(
            "density" + v,
            t("Density|密度") + " ×" + v,
            () => (w.density = v),
          ) + b("xpRate" + v, "XP ×" + v, () => (w.xpRate = v)),
      )
      .join("") +
    b("inspect", "Nodes · damage · kills|节点 · 伤害 · 击杀", () => {
      document.querySelector("#tree").textContent = p.o
        .map(
          (o) =>
            "#" +
            o.id +
            " ← " +
            o.parent +
            " " +
            t(names[o.k]) +
            " " +
            Math.round(p.stats[o.id]?.damage || 0) +
            " / " +
            (p.stats[o.id]?.kills || 0),
        )
        .join("\n");
    }) +
    b("export", "Export JSON|导出 JSON", () => {
      let a = document.createElement("a");
      a.href =
        "data:application/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify(snapshot(p)));
      a.download = "genome.json";
      a.click();
    }) +
    b("import", "Import JSON|导入 JSON", () => {
      let el = document.createElement("input");
      el.type = "file";
      el.accept = ".json";
      el.onchange = async () => {
        try {
          if (el.files[0].size > 64000) throw Error();
          let q = restore(JSON.parse(await el.files[0].text()));
          clear();
          Object.assign(p, q);
        } catch {
          document.querySelector("#tree").textContent = t(
            "Invalid genome|结构无效",
          );
        }
      };
      el.click();
    }) +
    b("stress", "Stress|压力测试", () => {
      clear();
      p.god = true;
      p.nextLevel = 1e5;
      p.l = 20;
      for (let k of [
        7, 0, 0, 0, 3, 4, 3, 5, 11, 4, 10, 23, 12, 12, 16, 22, 3, 4, 3, 0, 5, 5,
        11, 10,
      ])
        add(k);
      w.en = [];
      w.food = [];
      for (let i = 0; i < 110; i++)
        spawn(w, i % 5, point(p, i * 2.4, 90 + i * 3));
      for (let i = 0; i < 410; i++) food(w, point(p, i * 2.4, 120 + i * 0.65));
    }) +
    '<pre id="tree"></pre>' +
    b("swarm", "Swarm|敌群", () => {
      for (let i = 0; i < 22; i++)
        spawn(w, i % 5, point(p, (TAU * i) / 22, 120 + i * 6));
    });
  el.onclick = (e) => {
    let k = e.target.dataset.lab;
    if (!k) return;
    controls[k]();
    for (let b of el.querySelectorAll("button")) {
      let f = b.dataset.lab;
      b.classList.toggle(
        "active",
        !!flags[f] || (f === "god" && p.god) || f === "speed" + flags.speed,
      );
    }
  };
}

const presets = [
  [7, 0, 0, 0],
  [3, 4, 3, 4],
  [2, 24],
  [11, 5, 10],
  [12, 16, 12],
  [8, 17, 8],
  [10, 21, 11],
  [12, 6, 6],
  [19, 15, 19],
  [23, 2, 7],
  [22, 11, 20],
  [18, 4, 5],
  [22, 3, 4, 3, 3, 3, 24],
  [9, 9, 19, 16, 28],
  [2, 23, 2, 24, 31],
];
export function snapshot(p) {
  return {
    l: p.l,
    m: p.m,
    o: p.o
      .filter((o) => !o.temp)
      .map(({ id, parent, slot, k, a, d, lv, path }) => ({
        id,
        parent,
        slot,
        k,
        a,
        d,
        lv,
        path,
      })),
  };
}
export function restore(data) {
  let p = cell("self");
  if (
    !Number.isInteger(data.l) ||
    data.l < 1 ||
    data.l > 26 ||
    data.o.length > 36 ||
    data.m.length > 8
  )
    throw Error();
  p.l = data.l;
  p.hp = p.max = 100 + 6 * (p.l - 1);
  for (let k of data.m) {
    if (!Number.isInteger(k) || k < 24 || k > 31 || p.m.includes(k))
      throw Error();
    if (k !== 27) mutate(p, k);
    else p.m.push(k);
  }
  let bag = data.o.slice();
  while (bag.length) {
    let i = bag.findIndex(
      (o) => o.parent === 0 || p.o.some((v) => v.id === o.parent),
    );
    if (i < 0) throw Error();
    let [o] = bag.splice(i, 1);
    if (
      !Number.isSafeInteger(o.id) ||
      o.id <= 0 ||
      o.id > 1e7 ||
      p.o.some((v) => v.id === o.id) ||
      ![1, 2, 3].includes(o.lv) ||
      !(
        o.path === 0 ||
        (branches.includes(o.k) && o.lv === 3 && [1, 2].includes(o.path))
      )
    )
      throw Error();
    if (
      !Number.isFinite(o.a) ||
      !Number.isFinite(o.d) ||
      !Number.isSafeInteger(o.slot) ||
      !Number.isSafeInteger(o.parent)
    )
      throw Error();
    let v = mount(p, o.k, o.a, o.d, -1, o.parent, o.slot);
    if (!v) throw Error();
    Object.assign(v, { id: o.id, lv: o.lv, path: o.path, a: o.a, g: 1 });
    p.serial = Math.max(p.serial, o.id);
    rebuild(p);
  }
  return p;
}
