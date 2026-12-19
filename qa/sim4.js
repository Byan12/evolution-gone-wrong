import { world, step } from "../src/world.js";
import {
  need,
  choose,
  count,
  point,
  angle,
  dist,
  PI,
  auto,
} from "../src/genes.js";
import { nearest } from "../src/combat.js";
for (let run = 0; run < 12; run++) {
  let seed = 938 + run;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let first = 0,
    w = world(),
    p = w.p.self,
    levels = [],
    bossTime;
  for (let j = 0; j < 30000 && !w.result; j++) {
    if (p.choices.length) {
      if (p.choices[0] >= 24)
        choose(p, { k: p.choices.includes(24) ? 24 : p.choices[0] });
      else {
        levels.push(Math.round(w.t));
        let k = [4, 3, 7, 0, 5, 9, 2, 1, 8, 11, 10, 6].find((k) =>
          p.choices.includes(k),
        );
        let index = p.o.findIndex((o) => o.k === k && !o.temp && o.lv < 3);
        if (run > 0 && index >= 0 && p.l % 3 !== 0)
          choose(p, { k, index, mode: "boost" });
        else if (!choose(p, { k, a: p.l * 2.4 })) auto(p);
      }
    }
    if (run !== 0 && j % 16 === 0) {
      let v =
        w.en.find((e) => e.k === 5) ||
        nearest(w.food, p, 500) ||
        nearest(w.en, p, 500);
      let a = v ? angle(p, v) : w.t / 4;
      p.input = { x: Math.cos(a), y: Math.sin(a), q: true, dash: false };
    }
    if (p.combo.length && !first) first = w.t;
    step(w);
    w.fx.length = 0;
  }
  console.log(
    run,
    w.t.toFixed(1),
    w.result,
    p.hp.toFixed(1),
    p.l,
    p.kills,
    Math.round(first),
    p.combo.join(","),
    levels.slice(0, 24).join("/"),
  );
}
