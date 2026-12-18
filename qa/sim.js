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
for (let run = 0; run < 4; run++) {
  let w = world(),
    p = w.p.self,
    levels = [],
    bossTime;
  for (let j = 0; j < 18000 && !w.result; j++) {
    if (p.choices.length) {
      if (p.choices[0] >= 12)
        choose(p, { k: p.choices.includes(12) ? 12 : p.choices[0] });
      else {
        levels.push(Math.round(w.t));
        let k = [4, 3, 7, 0, 5, 9, 2, 1, 8, 11, 10, 6].find((k) =>
          p.choices.includes(k),
        );
        if (!choose(p, { k, a: p.l * 2.4 })) auto(p);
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
    p.combo,
    levels.slice(0, 24).join("/"),
  );
}
