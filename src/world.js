import {
  cell,
  dist,
  point,
  angle,
  delta,
  clamp,
  range,
  ratio,
  radius,
  level,
  need,
  auto,
  count,
  pick,
  PI,
  TAU,
  C,
  S,
} from "./genes.js";
import {
  dt,
  drive,
  organs,
  hurt,
  nearest,
  companions,
  fx,
  fog,
  push,
} from "./combat.js";
export const edge = 2050;
export const reef = range(26).map((i) => ({
  ...point({ x: 0, y: 0 }, i * 2.4, 490 + ((i * 381) % 1400)),
  r: 36 + ((i * 13) % 52),
}));
export const lush = range(10).map((i) =>
  point({ x: 0, y: 0 }, i * 2.4, 380 + (i % 5) * 312),
);
const rand = (n) => (Math.random() - 0.5) * 2 * n;
function bounds(v) {
  for (let key of ["x", "y"]) v[key] = clamp(v[key], -edge + v.r, edge - v.r);
  for (let t of reef)
    if (dist(t, v) < t.r + v.r)
      Object.assign(v, point(t, angle(t, v), t.r + v.r));
}
export function food(w, loc, val = 1) {
  w.food.push({ x: loc.x, y: loc.y, n: val, id: ++w.serial });
}
export function spawn(w, k, loc, dir = Math.random() * TAU) {
  const hp =
    [12, 18, 39, 80, 50, 3150][k] *
    (k === 5 ? 1 + 0.65 * (Object.keys(w.p).length - 1) : 1);
  const e = {
    ...{ x: loc.x, y: loc.y },
    id: ++w.serial,
    k,
    hp,
    max: hp,
    r: [13, 17, 23, 31, 26, 104][k],
    a: dir,
    vx: 0,
    vy: 0,
    age: 0,
    hit: 0,
    cd: 1,
    wind: 0,
    rush: 0,
    phase: 0,
    wait: 0,
  };
  w.en.push(e);
  if (k === 5) {
    w.boss = true;
    fx(w, "boss", e, "#ff686e");
  }
  return e;
}
export function world(ids = ["self"]) {
  let w = {
    p: {},
    t: 0,
    serial: 0,
    food: [],
    en: [],
    kids: [],
    z: [],
    b: [],
    fx: [],
    next: 1,
    more: 0,
    boss: false,
    result: "",
    online: ids[0] !== "self",
  };
  ids.forEach((id, i) => {
    let p = (w.p[id] = cell(id, i * 165, 0));
    for (let j = 0; j < 38; j++)
      food(
        w,
        point(p, j * 2.4, j === 0 ? 54 : 148 + j * 10),
        j % 11 === 10 ? 3 : 1,
      );
    for (let j = 0; j < 14; j++)
      spawn(w, j % 4 === 0 ? 1 : 0, point(p, j * 2.54, 150 + j * 29));
  });
  for (let i = 0; i < 400; i++)
    food(
      w,
      i % 3
        ? { x: rand(edge), y: rand(edge) }
        : point(pick(lush), rand(PI), Math.random() * 190),
      i % 8 === 0 ? 3 : 1,
    );
  return w;
}
function player(w, p) {
  if (p.hp <= 0) return;
  if (p.choices.length) {
    p.timer -= dt;
    if (w.online && p.timer <= 0) auto(p);
    return;
  }
  for (let key of [
    "dash",
    "cd",
    "inv",
    "hit",
    "q",
    "rage",
    "bite",
    "swallow",
    "fed",
  ])
    p[key] = Math.max(0, p[key] - dt);
  p.age += dt;
  p.safe += dt;
  p.r = radius(p);
  if (count(p, 14) && !(typeof __DEV__ !== "undefined" && __DEV__ && p.god))
    p.hp = Math.max(0, p.hp - 0.83 * dt * p.metabolic);
  drive(w, p);
  bounds(p);
  for (let v of w.food) {
    if (!v.n) continue;
    let d = dist(p, v);
    if (d > p.r + 66) continue;
    let force = dt * (d < p.r + 60 ? 9 : 2.6);
    v.x += (p.x - v.x) * force;
    v.y += (p.y - v.y) * force;
    if (d < p.r + 4) {
      p.xp += v.n;
      p.eaten++;
      p.swallow = 0.23;
      p.hp = Math.min(p.max, p.hp + v.n * 0.24);
      fx(w, "eat", v, v.n > 1 ? "#ffe78c" : "#8fffcd", p);
      v.n = 0;
    }
  }
  organs(w, p);
  if (p.xp >= need(p) && p.l < 25 && !w.boss && p.age >= (p.nextLevel ?? 3.6)) {
    level(p);
    p.nextLevel = p.age + (p.l === 2 ? 7.5 : Math.min(18, 6 + p.l * 0.91));
    p.xp = Math.min(p.xp, need(p) * 0.38);
  }
}
function foe(w, e, players) {
  e.age += dt;
  e.cd -= dt;
  e.hit = Math.max(0, e.hit - dt);
  e.rush = Math.max(0, e.rush - dt);
  if (e.bleed > 0) {
    e.bleed -= dt;
    e.hp -= dt * 8;
  }
  const p = nearest(players, e, 8000);
  if (!p) return;
  let d = dist(e, p),
    aim = angle(e, p),
    speed = 0,
    turn = 3.2,
    boss = e.k === 5,
    angry = boss && e.hp < e.max * 0.36;
  if (e.k < 2) {
    if (d < (e.k === 1 ? 144 : 80)) {
      aim += PI;
      speed = e.k === 1 ? 192 : 54;
    } else {
      aim = e.a + S(e.age + e.id) * 0.55;
      speed = e.k === 1 ? 43 : 20;
    }
  } else if (e.k === 2) {
    speed = e.cd > 0.51 && e.age > 1 ? -114 : 103 + Math.min(57, w.t * 0.32);
    aim += S(e.age * 4 + e.id) * 0.37;
  } else if (e.k === 4) {
    speed = 57;
    aim += 0.8 * S(e.age * 2);
    e.r = 26 + Math.max(0, 1 - e.hp / e.max) * 14;
  } else {
    if (e.wind > 0) {
      e.wind -= dt;
      turn = 0;
      if (e.wind <= 0) {
        if (e.action === 1) {
          for (let q of players) if (dist(q, e) < 235 + q.r) hurt(w, q, e, 27);
          fx(w, "wave", e, "#ff5766");
        } else if (e.action === 2) {
          for (let i = 0; i < 4; i++) spawn(w, 2, point(e, i * 1.57, 113));
        } else e.rush = boss ? 0.62 : 0.48;
        e.cd = boss ? (angry ? 1.25 : 2) : 2.65;
      }
    } else if (e.rush > 0) {
      turn = 0;
      speed = boss ? 660 : 545;
    } else if (d < (boss ? 640 : 420) && e.cd <= 0) {
      e.action = boss ? e.phase++ % 3 : 0;
      e.a = aim;
      e.wind = angry ? 0.57 : 0.94;
    } else {
      speed = boss ? (angry ? 126 : 80) : 78;
      turn = 2;
    }
  }
  e.a = delta(e.a + clamp(delta(aim - e.a), -turn * dt, turn * dt));
  e.x += (C(e.a) * speed + e.vx) * dt;
  e.y += (S(e.a) * speed + e.vy) * dt;
  e.vx *= 0.925;
  e.vy *= 0.925;
  bounds(e);
  if (e.k >= 2 && e.k !== 4 && e.age > 0.45)
    for (let q of players) {
      if (dist(e, q) < e.r + q.r && e.wait <= w.t) {
        hurt(w, q, e, boss ? 27 : e.k === 3 ? 19 : 11);
        e.wait = w.t + 0.78;
        if (e.k === 2) e.cd = 1;
      }
    }
  if (e.k === 4 && d < e.r + p.r) e.hp = 0;
}
function populate(w, alive) {
  if (!alive.length) return;
  let p = pick(alive);
  if (w.t >= w.more && w.food.length < 660) {
    w.more = w.t + 0.23 / alive.length;
    food(
      w,
      point(p, Math.random() * TAU, 60 + Math.random() * 350),
      Math.random() < 0.14 ? 3 : 1,
    );
  }
  if (w.t >= 180 && !w.boss)
    spawn(w, 5, point(p, angle(p, { x: 0, y: 0 }), 465));
  if (w.t < w.next) return;
  w.next =
    w.t +
    (w.boss ? 2.5 : w.t < 24 ? 0.9 : Math.max(0.49, 1.45 - w.t / 165)) /
      Math.sqrt(alive.length);
  if (w.t < 18 && p.l < 3)
    for (let i = 0; i < 2; i++)
      food(w, point(p, rand(PI), 65 + Math.random() * 20));
  w.en = w.en
    .filter((e) => e.k === 5 || alive.some((a) => dist(e, a) < 1220))
    .slice(-100);
  let k =
    w.t < 21
      ? pick([0, 0, 1])
      : w.t < 60
        ? pick([2, 2, 0])
        : pick([2, 2, 3, 4, 0]);
  if (w.t >= 21 && w.t < 23) k = 2;
  let a = rand(PI),
    n = w.t > 120 && !w.boss && Math.random() < 0.2 ? 5 : 1;
  for (let i = 0; i < n; i++)
    spawn(w, k, point(p, a + i * 0.22, k < 2 ? 250 : 430), a + PI);
}
export function step(w) {
  if (w.result || (!w.online && w.p.self.choices.length)) return;
  w.t += dt;
  let all = Object.values(w.p),
    alive = all.filter((p) => p.hp > 0);
  populate(w, alive);
  for (let p of alive) player(w, p);
  companions(w);
  for (let e of w.en) {
    if (e.hp > 0) foe(w, e, alive);
    if (e.hp > 0) continue;
    const p = w.p[e.by];
    if (p) {
      p.kills++;
      p.xp += e.k === 1 ? 4 : 1;
      if (count(p, 14)) p.hp = Math.min(p.max, p.hp + 5 * p.metabolic);
    }
    if (e.k === 4) fog(w, e, null);
    if (e.k === 5) w.result = "win";
    fx(
      w,
      "burst",
      e,
      ["#71f8bc", "#ffed74", "#fe6158", "#ffc088", "#c3f551", "#ff637e"][e.k],
    );
    for (let j = 0; j < (e.k === 1 ? 5 : 3); j++)
      food(
        w,
        point(e, rand(PI), Math.random() * 24),
        e.k === 1 || j === 0 ? 2 : 1,
      );
  }
  w.en = w.en.filter((e) => e.hp > 0);
  w.food = w.food
    .filter((e) => e.n && Math.abs(e.x) < edge && Math.abs(e.y) < edge)
    .slice(-760);
  if (!all.some((p) => p.hp > 0)) w.result = "loss";
}
