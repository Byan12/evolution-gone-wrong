import assert from "node:assert/strict";
import { world, spawn, step } from "../src/world.js";
import { organs, drive, hurt, companions } from "../src/combat.js";
import {
  cell,
  choose,
  auto,
  recipes,
  refresh,
  draft,
  mount,
  mutate,
  nodes,
  PI,
  slots,
} from "../src/genes.js";
const ok = assert.ok;
const start = () => {
  let w = world();
  w.en = [];
  w.food = [];
  return w;
};
for (let k = 0; k < 12; k++) {
  let w = start(),
    p = w.p.self,
    o = mount(p, k, 0);
  o.g = 1;
  let e = spawn(w, 2, { x: 59, y: 0 });
  if (k === 2) e.r = 11;
  if (k === 9) p.hp = 50;
  if (k === 8) hurt(w, p, e, 20);
  for (let j = 0; j < 36; j++) {
    drive(w, p);
    organs(w, p);
    companions(w);
    w.t += 1 / 60;
  }
  if (k <= 4) ok(e.hp < 39, "attack " + k);
  if (k === 5) ok(w.z.length);
  if (k === 6) ok(p.x < 0);
  if (k === 7) ok(p.spin > 0);
  if (k === 8) ok(p.hp > 90);
  if (k === 9) ok(p.hp > 50);
  if (k >= 10) ok(w.kids.length && w.kids.length <= 8);
}
for (let [i, set] of recipes.entries()) {
  let w = start(),
    p = w.p.self;
  set.forEach((k, j) => (k >= 24 ? mutate(p, k) : mount(p, k, j * 1.51)));
  ok(p.combo.includes(i));
}
let p = cell("x");
for (let [l, n] of [
  [1, 8],
  [4, 12],
  [8, 16],
  [12, 20],
  [16, 24],
]) {
  p.l = l;
  assert.equal(slots(p), n);
}
mount(p, 6, PI / 2, 0.2).g = 1;
drive(start(), p);
ok(p.w < 0);
mutate(p, 24);
assert.equal(p.max, 150);
mutate(p, 25);
assert.equal(p.max, 80);
mutate(p, 27);
assert.equal(p.o.length, 2);
let w = start();
p = w.p.self;
mutate(p, 26);
step(w);
ok(p.hp < 100);
let s = cell("z");
for (let j = 0; j < 8; j++) mount(s, j, 0);
assert.equal(nodes(s).length, 0);
s.choices = [11];
auto(s);
ok(s.o.some((o) => o.k === 11));
s.choices = [11];
choose(s, { k: 11, index: s.o.findIndex((o) => o.k === 11), mode: "boost" });
ok(s.o.some((o) => o.lv === 2));
for (let i = 0; i < 200; i++) {
  draft(s);
  assert.equal(new Set(s.choices).size, 3);
}
w = world();
p = w.p.self;
for (let j = 0; j < 480; j++) step(w);
assert.equal(p.l, 2);
ok(p.eaten > 0);
let t = w.t;
step(w);
assert.equal(w.t, t);
auto(p);
for (let j = 0; j < 710; j++) step(w);
assert.equal(p.l, 3);
w = world(["a", "b"]);
w.p.a.choices = [0, 1, 2];
w.p.a.timer = 8;
for (let i = 0; i < 486; i++) step(w);
ok(w.p.a.o.length && w.t > 8);
w = start();
w.t = 360;
step(w);
let b = w.en.find((e) => e.k === 5);
ok(b);
b.hp = 0;
step(w);
assert.equal(w.result, "win");
w = start();
w.p.self.hp = 0;
step(w);
assert.equal(w.result, "loss");
console.log(
  "PASS 12 organs, 15 recipes, 4 mutations, mounts, choices, opening, co-op timeout, boss and outcomes",
);
