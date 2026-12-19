import * as net from "./online.js";
import { mount, point } from "./genes.js";
import { spawn } from "./world.js";
import { prompt, pairs, live } from "./team.js";
import { t } from "./text.js";
let timer;
export function networkLab() {
  let el = document.querySelector("aside"),
    w = net.round,
    r = net.room,
    m = net.metrics;
  clearInterval(timer);
  if (!el.classList.toggle("open")) {
    el.innerHTML = "";
    return;
  }
  el.innerHTML = "<pre></pre>";
  let b = (name, fn) => {
    let btn = document.createElement("button");
    btn.textContent = t(name);
    btn.onclick = fn;
    el.append(btn);
  };
  let old = { ...m },
    time = performance.now();
  function show() {
    if (net.room !== r) {
      clearInterval(timer);
      return;
    }
    let delta = (performance.now() - time) / 1000;
    let rate = (k) => Math.round((m[k] - old[k]) / delta);
    let w = net.round;
    el.querySelector("pre").textContent = [
      r.roomCode + " · " + net.settings.phase + " ×" + net.members().length,
      "ID " + net.me,
      "Host " + r.hostPlayerId,
      "RTT " + m.rtt + " ms · retry " + m.retries,
      "↑ " + rate("up") + " B/s ↓ " + rate("down") + " B/s",
      rate("inputs") + " input/s · " + rate("frames") + " sync/s",
      "Tick " +
        w?.frame +
        " · " +
        Math.round(performance.now() - m.last) +
        "ms",
      "Entities " + (w ? w.en.length + w.food.length + w.kids.length : 0),
    ].join("\n");
    old = { ...m };
    time = performance.now();
  }
  timer = setInterval(show, 1000);
  show();
  for (let n of [0, 50, 100, 200]) b(n + "ms", () => (m.delay = n));
  b("Jitter|抖动", () => (m.jitter = !m.jitter));
  b("Drop / reconnect|断线重连", () => net.recover());
  b("Leave / migrate|退出测试迁移", () => location.assign(location.pathname));
  if (!w || !r.isHost || net.settings.public) return;
  b("Trade|基因交换", () => prompt(w, "trade"));
  b("Vote|投票", () => prompt(w, "vote"));
  b("Core|倒地", () => (w.p[net.me].hp = 0));
  b("Rescue|复活", () => {
    let p = w.p[net.me];
    p.hp = p.max * 0.5;
    p.inv = 3;
  });
  b("Boss", () => (w.t = 360));
  for (let i = 0; i < 8; i++)
    b("Σ " + (i + 1), () => {
      let [a, c] = live(w);
      if (!c) return;
      for (let [p, k] of [
        [a, pairs[i][0]],
        [c, pairs[i][1]],
      ]) {
        p.choices = [];
        p.plan = 0;
        p.guard = 0;
        p.hp = p.max;
        p.nextLevel = w.t + 10;
        if (!p.o.some((o) => o.k === k)) mount(p, k, 0);
      }
      Object.assign(c, point(a, 0, 75));
      let e = spawn(w, 6, point(a, 0, 40));
      e.hp = e.max = 500;
      e.stun = 4;
      let power = { x: a.x, y: a.y, end: w.t + 1 };
      if (i === 0) {
        w.z.push({ ...power, id: a.id, k: 5, r: 40, life: 3 });
        c.spark = power;
      }
      if (i === 1) a.grab = { id: e.id, end: w.t + 1 };
      if (i === 2) {
        mount(c, 0, 1);
        a.pull = power;
      }
      if (i === 3)
        w.z.push(
          { ...power, k: 18, id: a.id, life: 3, r: 42, lv: 1 },
          { ...power, k: 14, id: c.id, life: 3, r: 42, lv: 1 },
        );
      if (i === 6) {
        c.pop = power;
        w.kids.push({
          ...power,
          id: a.id,
          k: 10,
          attack: 1,
          hp: 22,
          a: 0,
          lv: 1,
          cd: 0,
          life: 10,
          egg: 0,
          color: a.color,
        });
      }
      if (i === 7) {
        a.dash = 0.25;
        c.spark = power;
      }
    });
}
