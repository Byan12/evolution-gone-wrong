import assert from "node:assert/strict";
import { world, spawn, step } from "../src/world.js";
import {
  setup,
  action,
  globalEvent,
  teamTick,
  pairs,
  admit,
  prompt,
} from "../src/team.js";
import { mount, refresh } from "../src/genes.js";
import { encode, decode } from "../src/wire.js";
function initial() {
  let w = world(["a", "b"]);
  setup(
    w,
    ["a", "b"].map((playerId) => ({ playerId, displayName: playerId })),
  );
  w.food = [];
  w.en = [];
  w.next = w.more = w.when = 999;
  w.frame = 90;
  w.t = 3;
  w.p.b.x = 60;
  return w;
}
for (let [i, [a, b]] of pairs.entries()) {
  let w = initial(),
    { a: p, b: q } = w.p;
  mount(p, a, 0);
  mount(q, b, 0);
  let e = spawn(w, 2, { x: 20, y: 0 });
  e.hp = 500;
  if (i === 0) {
    w.z = [{ x: 0, y: 0, k: 5, id: "a", r: 44 }];
    q.spark = { x: 5, y: 0, end: 4 };
  }
  if (i === 1) p.grab = { id: e.id, end: 4 };
  if (i === 2) {
    mount(q, 0, 0);
    p.pull = { x: 0, y: 0, end: 4 };
  }
  if (i === 3)
    w.z = [
      { x: 0, y: 0, k: 18, id: "a", r: 34, life: 1 },
      { x: 0, y: 0, k: 14, id: "b", r: 22 },
    ];
  if (i === 6) {
    q.pop = { x: 0, y: 0, end: 4 };
    w.kids.push({ x: 10, y: 0, id: "a", hp: 25, egg: 0 });
  }
  if (i === 7) {
    p.dash = 0.2;
    q.spark = { x: 0, y: 0, end: 4 };
  }
  teamTick(w, spawn);
  teamTick(w, spawn);
  assert.equal(w.comboCount, 1, "pair " + i);
  assert(p.assists === 1 && q.assists === 1);
  assert(
    [
      e.hp < 500,
      e.hp < 500,
      e.hp < 500,
      e.acid > 0,
      p.brood > w.t,
      p.shield > 0,
      w.kids[0]?.hp === 0,
      p.charge > w.t,
    ][i],
  );
}
for (let i = 0; i < 10; i++) {
  let w = initial(),
    p = w.p.a;
  mount(p, 0, 0);
  globalEvent(w, i);
  mount(p, 1, 1);
  step(w);
  w.t = 24;
  step(w);
  assert(!w.global);
  assert.deepEqual(
    p.o.map((v) => v.k),
    [0, 1],
  );
}
let w = initial(),
  { a, b } = w.p;
mount(a, 4, 0);
mount(b, 5, 0);
action(w, a, { type: "link", target: "b" });
assert.equal(w.links.length, 0);
action(w, b, { type: "link", target: "a" });
assert.equal(w.links.length, 1);
let e = spawn(w, 2, { x: 32, y: 0 });
teamTick(w, spawn);
assert(e.hp < 39 && e.bleed > 0);
action(w, a, { type: "unlink" });
assert.equal(w.links.length, 0);
prompt(w, "trade");
let id = w.prompt.id;
action(w, a, { type: "trade", i: 0, id });
assert.equal(a.exchanges, 0);
action(w, a, { type: "trade", i: 1, id });
action(w, a, { type: "trade", i: 1, id });
assert.equal(a.exchanges, 1);
let cache = { i: 1 },
  remote = decode(encode(w, [], cache, true));
cache.i++;
step(w);
remote = decode(encode(w, [], cache, false), remote);
step(remote);
assert(remote.t > w.t);
assert.equal(remote.p.a.o.length, 2);
console.log(
  "PASS 8 symbioses with cooldown and effects, 10 mutation resets, mutual link, no duplicate gene, delta takeover",
);
