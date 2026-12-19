import { world, step, spawn } from "../src/world.js";
import { mount, mutate, recipes, angle, point, refresh } from "../src/genes.js";
let seed;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
for (let i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
  let out = [
    i,
    Math.max(
      1 + recipes[i].filter((k) => k < 24).length,
      recipes[i].some((k) => k >= 24) ? 6 : 1,
    ),
  ];
  for (let boss of [false, true]) {
    seed = 987;
    let w = world(),
      p = w.p.self;
    p.l = 15;
    p.max = p.hp = 184;
    p.nextLevel = 9999;
    w.en = [];
    w.food = [];
    w.next = w.more = w.when = 9999;
    for (let [j, k] of recipes[i].entries())
      if (k >= 24) mutate(p, k);
      else {
        let o = mount(
          p,
          k,
          k === 6 ? Math.PI : j === 0 ? 0 : j % 2 ? 0.9 : -0.9,
        );
        o.lv = 2;
        o.g = 1;
      }
    refresh(p);
    let b = boss && spawn(w, 5, point(p, 0, 210));
    let travel = 0,
      taken = 0,
      recovered = 0,
      hp = p.hp;
    Object.defineProperty(p, "hp", {
      get() {
        return hp;
      },
      set(v) {
        taken += Math.max(0, hp - v);
        recovered += Math.max(0, v - hp);
        hp = v;
      },
    });
    for (let j = 0; j < 1200 && !w.result; j++) {
      if (!boss && j % 24 === 0)
        spawn(w, [0, 2, 6, 9, 2][(j / 24) % 5], point(p, j * 1.41, 189));
      let a = boss ? angle(p, b) : j / 160;
      p.input = { x: Math.cos(a), y: Math.sin(a), q: true, dash: true };
      let { x, y } = p;
      step(w);
      travel += Math.hypot(p.x - x, p.y - y);
      w.fx.length = 0;
    }
    if (boss) out.push(Math.round(b.max - b.hp), Math.round(w.t));
    else
      out.push(
        Math.round(
          Object.values(p.stats).reduce((s, v) => s + v.damage, 0) / w.t,
        ),
        p.kills,
        Math.round(travel / w.t),
        +(taken / w.t).toFixed(2),
        +(recovered / w.t).toFixed(2),
      );
  }
  console.log(out.join(" "));
}
