import {
  recipes,
  cell,
  missing,
  level,
  choose,
  auto,
  sockets,
} from "../src/genes.js";
let seed = 123456;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
for (let i = 0; i < 10; i++) {
  let hits = [];
  for (let j = 0; j < 250; j++) {
    let p = cell("self");
    for (let l = 2; l <= 23; l++) {
      p.age = [
        0, 0, 6, 16, 29, 45, 61, 75, 90, 106, 122, 139, 157, 175, 193, 211, 229,
        247, 265, 283, 301, 319, 337, 355,
      ][l];
      level(p);
      for (let t = 0; t < 2 && p.choices.length; t++) {
        let k =
          p.choices.find((k) => missing(p, i).includes(k)) ?? p.choices[0];
        let seat = k < 24 ? sockets(p, k)[0] : null;
        if (!choose(p, { k, ...seat })) auto(p);
      }
      if (!missing(p, i).length) {
        hits.push(l);
        break;
      }
    }
  }
  console.log(
    i,
    hits.length,
    Math.round((100 * hits.length) / 250),
    hits.sort((a, b) => a - b)[Math.floor(hits.length / 2)],
  );
}
