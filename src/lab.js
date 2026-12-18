import { names, combos, enemies, t } from "./text.js";
import { mount, mutate, recipes, refresh, need, point, TAU } from "./genes.js";
import { spawn } from "./world.js";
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
    let o = mount(p, k, k === 6 ? Math.PI : p.o.length * 1.84);
    if (o) o.g = 0.05;
  };
  const clear = () => {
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
          for (let k of recipes[i]) k >= 12 ? mutate(p, k) : add(k);
          for (let j = 0; j < p.o.length; j++)
            p.o[j].a = [0, 2.1, -2.1, Math.PI][j];
        }),
      )
      .join("") +
    "<hr>" +
    names
      .map((s, i) => b("gene" + i, s, () => (i >= 12 ? mutate(p, i) : add(i))))
      .join("") +
    "<hr>" +
    enemies
      .map((s, i) =>
        b("enemy" + i, s, () =>
          spawn(w, i, point(p, p.a, i === 5 ? 275 : 116)),
        ),
      )
      .join("") +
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
