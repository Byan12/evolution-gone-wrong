import assert from "node:assert/strict";
import {
  cell,
  mount,
  mutate,
  sockets,
  pose,
  refresh,
  branches,
  choose,
  draft,
  count,
} from "../src/genes.js";
import { step, world, event, spawn } from "../src/world.js";
import { organs, companions, hurt, drive, strike } from "../src/combat.js";
globalThis.localStorage = { evoLang: "zh" };
let { snapshot, restore } = await import("../src/lab.js");
let w = world(),
  p = w.p.self;
let a = mount(p, 22, 0),
  b = mount(p, 3, 0, 0, -1, a.id, 0),
  o = mount(p, 0, 0, 0, -1, b.id, 0);
assert(!mount(p, 22, 0, 0, -1, a.id, 0));
assert(!mount(p, 3, 0, 0, -1, b.id, 0));
assert(!mount(p, 22, 0, 0, -1, a.id, 1, a.id));
p.o.forEach((v) => (v.g = 1));
w.en = [];
w.food = [];
let z = pose(p, o),
  e = spawn(w, 6, z.tip);
assert(Math.hypot(e.x, e.y) > 145);
organs(w, p);
assert(p.stats[o.id]?.damage > 0);
assert.deepEqual(snapshot(restore(snapshot(p))), snapshot(p));
let bad = snapshot(p);
bad.o[0].parent = o.id;
assert.throws(() => restore(bad));
mount(p, 8, 0, 0, 0);
assert.equal(p.o.length, 1);
for (let k of branches)
  for (let path of [1, 2]) {
    p = cell("x");
    let v = mount(p, k, 0);
    for (let i = 0; i < 3; i++) {
      p.choices = [k];
      assert(choose(p, { k, mode: "boost", path, index: 0 }));
    }
    assert.equal(v.path, path);
    assert.equal(v.lv, 3);
    assert.deepEqual(snapshot(restore(snapshot(p))), snapshot(p));
  }
p = cell("x");
a = mount(p, 7, 0);
a.lv = 3;
for (let i = 0; i < 6; i++) assert(mount(p, 0, 0, 0, -1, a.id, i));
assert(!mount(p, 0, 0, 0, -1, a.id, 6));
p.o.forEach((v) => (v.g = 1));
z = pose(p, p.o[1]);
p.age += 0.4;
assert.notEqual(z.tip.x, pose(p, p.o[1]).tip.x);
for (let k = 12; k < 24; k++) {
  w = world();
  w.en = [];
  w.food = [];
  p = w.p.self;
  p.hp = 50;
  p.light = true;
  p.vx = 70;
  let v = mount(p, k, 0);
  v.g = 1;
  e = spawn(w, 6, { x: 90, y: 0 });
  e.hp = 1000;
  e.max = 1000;
  if ([17, 21].includes(k)) hurt(w, p, e, 5);
  for (let i = 0; i < 65; i++) {
    w.t += 1 / 60;
    organs(w, p);
    companions(w);
  }
  if (k === 22)
    assert.equal(sockets(p, 3).filter((s) => s.parent === v.id).length, 2);
  else if (k === 18) assert(w.z.length);
  else if (k === 19) assert(p.hp > 50 && p.xp > 0);
  else if (k === 20) assert.equal(e.mark, p.id);
  else {
    assert(e.hp < 1000, "organ " + k);
    if (k === 14) assert(e.acid > 0);
    if (k === 16) assert(p.hp > 50);
  }
}
for (let k = 0; k < 8; k++) {
  w = world();
  p = w.p.self;
  let base = p.r;
  event(w, k);
  assert.equal(w.event, k);
  if (k === 1) assert(p.r > base);
  if (k === 4) assert(p.o.some((v) => v.temp === 4));
  w.t = 20.1;
  step(w);
  assert.equal(w.event, -1);
  assert(!p.o.some((v) => v.temp));
  assert.equal(p.r, base);
}
w = world();
p = w.p.self;
mutate(p, 28);
p.hp = 0;
step(w);
assert.equal(p.hp, 40);
p.hp = 0;
step(w);
assert.equal(w.result, "loss");
w = world();
p = w.p.self;
mutate(p, 30);
step(w);
let id = p.o[0].id;
p.age = 21;
step(w);
assert.notEqual(p.o[0].id, id);
assert.equal(p.o.length, 1);
mutate(p, 31);
e = spawn(w, 2, p);
strike(w, p, e, 999);
step(w);
assert(p.growth > 0);
p.ban = [2, 4];
for (let i = 0; i < 200; i++) {
  draft(p);
  assert(!p.choices.some((k) => p.ban.includes(k)));
  assert.equal(new Set(p.choices).size, 3);
}
console.log(
  "PASS nested hit, subtree, cycle, 6 ports, JSON, 16 specializations, organs 13–24, 8 event resets, revive, temporary replacement, growth, exclusions",
);
