import {
  cell,
  attacks,
  rebuild,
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
import { teamTick, award, active } from "./team.js";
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
    [12, 18, 39, 80, 50, 6800, 105, 65, 33, 78, 95][k] *
    (w.team
      ? 1 + (k === 5 ? 0.7 : 0.15) * (w.size - 1)
      : k === 5
        ? 1 + 0.65 * (Object.keys(w.p).length - 1)
        : 1);
  const e = {
    ...{ x: loc.x, y: loc.y },
    id: ++w.serial,
    k,
    hp,
    max: hp,
    r: [13, 17, 23, 31, 26, 104, 32, 25, 14, 28, 27][k],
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
  e.base = e.r;
  if (k !== 5 && w.t >= 90 && Math.random() < 0.085) {
    e.elite = true;
    e.max = e.hp *= 2;
    e.base *= 1.28;
  }
  if (k !== 5 && w.t > 150 && Math.random() < 0.14) e.wild = pick([0, 4, 5]);
  if (w.en.length < 135 || k === 5) w.en.push(e);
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
    event: -1,
    upcoming: pick(range(8)),
    when: 48,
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
  if (p.plan) return;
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
  p.giant = w.event === 1;
  p.r = radius(p);
  p.light = w.event !== 5 && lush.some((v) => dist(v, p) < 300);
  if (count(p, 30) && p.age >= (p.unstable || 0)) {
    temporary(p, 30);
    p.unstable = p.age + 20;
  }
  if (count(p, 26) && !(typeof __DEV__ !== "undefined" && __DEV__ && p.god))
    p.hp = Math.max(0, p.hp - 0.83 * dt * p.metabolic);
  if (p.guard > 0) {
    p.input.q = p.input.dash = false;
    drive(w, p);
    bounds(p);
    return;
  }
  drive(w, p);
  bounds(p);
  for (let v of w.food) {
    if (!v.n) continue;
    let d = dist(p, v);
    if (d > p.r + (w.event === 0 || w.t >= 330 ? 125 : 76)) continue;
    let force = dt * (d < p.r + 60 ? 9 : 2.6);
    let dx = p.x - v.x,
      dy = p.y - v.y,
      curl = v.id % 2 ? 0.46 : -0.46;
    v.x += (dx - dy * curl) * force;
    v.y += (dy + dx * curl) * force;
    if (d < p.r + 4) {
      award(w, p, v.n * (w.xpRate || 1));
      p.ingest = angle(p, v);
      p.eaten++;
      p.swallow = 0.23;
      p.hp = Math.min(p.max, p.hp + v.n * 0.48);
      fx(w, "eat", v, v.n > 1 ? "#ffe78c" : "#8fffcd", p);
      v.n = 0;
    }
  }
  if (!p.firstHunt && p.o.length && p.l === 2 && p.age < 22) {
    p.firstHunt = true;
    let prey = spawn(w, 0, point(p, p.a + p.o[0].a, p.r + 54));
    prey.stun = 1.6;
    prey.hp = 8;
  }
  organs(w, p);
  if (
    !w.prompt &&
    p.xp >= need(p) &&
    p.l < 26 &&
    !w.boss &&
    p.age >= (p.nextLevel ?? 5.8)
  ) {
    level(p);
    p.nextLevel =
      p.age +
      (p.l === 2
        ? 10
        : p.l === 3
          ? 13
          : p.l <= 5
            ? 16
            : Math.min(18, 10 + p.l * 0.7));
    p.xp = Math.min(p.xp, need(p) * 0.38);
  }
}
function foe(w, e, players) {
  e.age += dt;
  for (let f of ["stun", "slow", "acid", "fear"]) if (e[f] > 0) e[f] -= dt;
  e.cd -= dt * (e.slow > 0 ? 0.4 : 1);
  if (e.slow > 0) e.wait += dt * 0.5;
  e.r =
    e.base *
    (w.global?.k === 0 && e.id % 2 && e.k !== 5 ? 2 : w.event === 1 ? 1.3 : 1);

  e.hit = Math.max(0, e.hit - dt);
  e.rush = Math.max(0, e.rush - dt);
  if (e.bleed > 0) {
    e.bleed -= dt;
    e.hp -= dt * 8;
  }
  const p =
    w.team && e.k === 5 && players.length
      ? players[Math.floor(w.t / 4) % players.length]
      : nearest(players, e, 8000);
  if (e.node) {
    let core = w.en.find((v) => v.k === 5);
    if (!core || !p) return;
    Object.assign(e, point(core, (e.slot * TAU) / 3 + w.t * 0.38, 177));
    if (e.cd <= 0) {
      if (e.node === 1) core.hp = Math.min(core.max * 0.35, core.hp + 30);
      if (e.node === 2) {
        e.ranged = true;
        fx(w, "arc", e, "#ff6173", p);
        hurt(w, p, e, 9);
      }
      if (e.node === 3) spawn(w, 2, point(e, e.a, 35));
      e.cd = 2.1;
    }
    return;
  }
  if (!p) return;
  let d = dist(e, p),
    aim = angle(e, p),
    speed = 0,
    turn = 3.2,
    boss = e.k === 5,
    angry = boss && e.hp <= e.max * 0.35;
  if (d > 820 && !boss && (w.frame + e.id) % 6) return;
  let prey = e.hunt && gridEntities.get(w)?.get(e.hunt);
  if (!boss && e.k !== 4 && e.k !== 8 && d > p.r + 65 && !e.rush && !e.wind) {
    if (prey && (prey.n || prey.hp > 0) && dist(e, prey) < Math.min(d, 265)) {
      aim = angle(e, prey);
      if (dist(e, prey) < e.r + (prey.r || 0)) {
        if (prey.n) prey.n = 0;
        else {
          prey.hp = 0;
          prey.by = null;
        }
        e.base = Math.min(e.base + 1, e.k < 2 ? 24 : 49);
        e.max += 2;
        e.hp = Math.min(e.max, e.hp + 6);
        e.hunt = null;
      }
    }
  }
  if (boss && e.retract > 0) e.retract -= dt;
  if (boss) {
    e.stage = angry ? 3 : e.hp <= 0.7 * e.max ? 2 : 1;
    if (e.stage >= 2 && !e.copy)
      e.copy =
        w.team && players.length > 1
          ? players.slice(0, 2).flatMap((q) => copyOf(q, 2))
          : copyOf(p, 2);
    if (w.team) {
      e.target = p.id;
      if (e.stage === 3 && w.teamPlayed && !e.nodes) {
        e.nodes = true;
        for (let j = 0; j < 3; j++) {
          let v = spawn(w, 6, point(e, (j * TAU) / 3, 177));
          Object.assign(v, {
            node: j + 1,
            slot: j,
            hp: 200,
            max: 200,
            base: 30,
            elite: true,
            cd: 2,
          });
        }
      }
    }
    if (angry) {
      for (let q of players)
        if (dist(q, e) < 460) push(q, angle(q, e) + 0.4, dt * 480);
    }
  }
  if (e.k === 10 && (!e.copy || e.age >= e.reset)) {
    e.copy = copyOf(p, 1);
    e.reset = e.age + 10;
  }
  if (e.attached) {
    let q = w.p[e.attached];
    if (
      q.hp <= 0 ||
      q.dash ||
      Math.abs(q.w) > 2 ||
      Math.abs(q.spin - (e.spin || 0)) > 0.09
    ) {
      e.attached = null;
      e.cd = 2;
      push(e, angle(q, e), 410);
    } else {
      e.spin = q.spin;
      Object.assign(e, point(q, q.a + e.offset, q.r));
      if (e.wait < w.t) {
        hurt(w, q, e, 4);
        e.wait = w.t + 0.9;
      }
      return;
    }
  }

  if (e.k < 2) {
    if (d < (e.k === 1 ? 144 : 80)) {
      aim += PI;
      speed = e.k === 1 ? 192 : 54;
    } else {
      if (!prey?.n) aim = e.a + S(e.age + e.id) * 0.55;
      speed = e.k === 1 ? 43 : 20;
    }
  } else if (e.k === 2) {
    speed = e.cd > 0.51 && e.age > 1 ? -114 : 103 + Math.min(57, w.t * 0.32);
    aim += S(e.age * 4 + e.id) * 0.37;
  } else if (e.k === 6) {
    speed = 82;
    turn = 1.4;
  } else if (e.k === 7) {
    speed = 94 + S(e.age * 5) * 48;
    aim += S(e.age * 3) * 0.75;
  } else if (e.k === 8) {
    speed = e.cd > 0 ? 50 : 182;
    aim += S(e.age * 11) * 0.32;
    if (d < p.r + e.r && e.cd <= 0) {
      e.attached = p.id;
      e.offset = aim + PI - p.a;
      e.spin = p.spin;
    }
  } else if (e.k === 9 || e.k === 10) {
    speed = e.k === 9 ? 61 + 24 * S(e.age * 3) : d > 172 ? 125 : -30;
    if (e.wind > 0) {
      speed = 0;
      e.wind -= dt;
      if (e.wind <= 0) {
        if (e.k === 9) {
          e.ranged = true;
          for (let q of players)
            if (dist(q, e) < 155 + q.r) {
              hurt(w, q, e, 16);
              fx(w, "arc", e, "#aaffff", q);
            }
        } else mimic(w, e, players, e.copy[0]);
        e.cd = 3;
      }
    } else if (e.cd <= 0 && d < (e.k === 9 ? 160 : 285)) {
      e.wind = 0.85;
      e.action = 1;
    }
  } else if (e.k === 4) {
    speed = 57;
    aim += 0.8 * S(e.age * 2);
    e.r =
      e.base * (w.event === 1 ? 1.3 : 1) + Math.max(0, 1 - e.hp / e.max) * 14;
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
        } else if (e.action === 3) {
          e.retract = 0.43;
          for (let node of e.arms)
            for (let q of players)
              if (dist(q, node) < q.r + 54) {
                hurt(w, q, e, 21);
                fx(w, "arc", e, "#ff8866", node);
              }
        } else if (e.action === 4) mimic(w, e, players, e.skill);
        else e.rush = boss ? 0.62 : 0.48;
        e.cd = boss ? (angry ? 0.66 : 1.48) : 2.65;
      }
    } else if (e.rush > 0) {
      turn = 0;
      speed = boss ? 660 : 545;
    } else if (d < (boss ? 640 : 420) && e.cd <= 0) {
      e.action = boss
        ? angry
          ? pick([0, 1, 3, 4, 4])
          : e.stage === 2
            ? [4, 0, 4, 1, 3][e.phase++ % 5]
            : [3, 0, 1, 2][e.phase++ % 4]
        : 0;
      if (e.action === 3)
        e.arms = range(6).map((i) => ({
          ...(w.team && i < players.length
            ? { x: players[i].x, y: players[i].y }
            : point(e, aim + (i * TAU) / 6, 210)),
          id: i,
        }));
      if (e.action === 4)
        e.skill = angry
          ? pick([4, 5, 10, 13, 0])
          : e.copy[(e.copySeq = (e.copySeq || 0) + 1) % e.copy.length];
      e.a = aim;
      e.wind = angry ? 0.73 : 1.02;
    } else {
      speed = boss ? (angry ? 126 : 80) : 78;
      turn = 2;
    }
  }
  if (!boss && e.k === 2 && p.r > e.r * 2.6 && d < 140 && !e.elite) {
    aim += PI;
    speed = 125;
  }
  if (e.k < 2 && !prey?.n && e.flock != null && d > 160) aim = e.flock;
  if (e.k < 2 && d < 136 && d > p.r + 10) {
    aim = angle(p, e) + S(e.id + e.age * 5) * 0.48;
    speed = e.k ? 141 : 87;
    turn = 6;
  }
  if (w.t >= 352 && w.t < 363 && !boss && !e.node) {
    aim = angle(p, e);
    speed = 212;
    turn = 7;
  }
  if (e.fear > 0) {
    aim = angle(p, e) + PI;
    speed = 170;
  }
  if (e.stun > 0 && !boss) speed = 0;
  if (e.slow > 0 && !boss) {
    speed *= 0.32;
    turn *= 0.4;
  }
  if (e.wild === 4 && e.age > (e.spark || 2) && d < 118) {
    e.spark = e.age + 3;
    e.ranged = true;
    fx(w, "arc", e, "#bbefff", p);
    hurt(w, p, e, 6);
  }
  if (w.event === 1) speed *= 0.82;
  if (w.event === 5 && d > 280 && !boss) speed *= 0.75;
  e.a = delta(e.a + clamp(delta(aim - e.a), -turn * dt, turn * dt));
  e.x += (C(e.a) * speed + e.vx) * dt;
  e.y += (S(e.a) * speed + e.vy) * dt;
  e.vx *= w.event === 7 ? 0.966 : 0.925;
  e.vy *= w.event === 7 ? 0.966 : 0.925;
  bounds(e);
  if (e.k >= 2 && e.k !== 4 && e.k !== 8 && e.age > 0.45)
    for (let q of players) {
      if (dist(e, q) < e.r + q.r && e.wait <= w.t) {
        hurt(
          w,
          q,
          e,
          (boss ? (e.rush ? 27 : 13) : e.k === 3 ? 17 : 9) +
            (e.wild != null ? 4 : 0),
        );
        e.wait = w.t + 0.78;
        if (e.k === 2) e.cd = 1;
      }
    }
  if (e.k === 4 && d < e.r + p.r) e.hp = 0;
}
function populate(w, alive) {
  if (!alive.length) return;
  let p = pick(alive);
  if (w.t >= w.more && w.food.length < 710) {
    w.more = w.t + (w.event === 0 || w.t >= 330 ? 0.06 : 0.18) / alive.length;
    food(
      w,
      point(p, Math.random() * TAU, 60 + Math.random() * 350),
      Math.random() < (p.y > 850 ? 0.29 : Math.abs(p.x) < 520 ? 0.19 : 0.11)
        ? 3
        : 1,
    );
  }
  if (w.t >= 360 && !w.boss)
    spawn(w, 5, point(p, angle(p, { x: 0, y: 0 }), 465));
  if (w.t < w.next) return;
  w.next =
    w.t +
    (w.boss ? 2.5 : w.t < 24 ? 0.9 : Math.max(0.49, 1.45 - w.t / 165)) /
      ((w.team
        ? 1 + Math.min(3, w.size - 1) * 0.43 + Math.max(0, w.size - 4) * 0.3
        : Math.sqrt(alive.length)) *
        (w.density || 1) *
        (w.event === 6 ? 2.2 : 1) *
        (w.t >= 270 && !w.boss ? 1.6 : 1));
  if (w.t < 30 && p.l < 3)
    for (let i = 0; i < 2; i++)
      food(w, point(p, rand(PI), 38 + Math.random() * 15));
  w.en = w.en
    .filter((e) => e.k === 5 || e.node || alive.some((a) => dist(e, a) < 1220))
    .sort((a, b) => +(a.k === 5 || !!a.node) - +(b.k === 5 || !!b.node))
    .slice(-118);
  let k =
    w.t < 30
      ? pick([0, 0, 1])
      : w.t < 90
        ? pick([0, 2, 2, 1, 4])
        : pick([0, 1, 2, 2, 3, 4, 6, 7, 8, 9, 10]);
  if (p.x < -600 && w.t > 45 && Math.random() < 0.34) k = 8;
  if (p.x > 600 && w.t > 50 && Math.random() < 0.33) k = 4;
  if (p.y > 850 && w.t > 90 && Math.random() < 0.33) k = 3;
  let a = rand(PI),
    n =
      w.t > 150 && !w.boss && Math.random() < (w.t >= 210 ? 0.38 : 0.19)
        ? 5
        : 1;
  for (let i = 0; i < n; i++) {
    let pos = point(p, a + i * 0.22, k < 2 ? 250 : 430);
    if (alive.every((u) => dist(pos, u) > u.r + 86)) spawn(w, k, pos, a + PI);
  }
}
export function step(w) {
  if (w.result || (!w.online && w.p.self.choices.length)) return;
  w.t += dt;
  if (w.team) teamTick(w, spawn);
  let all = Object.values(w.p).filter((p) => !p.off),
    alive = all.filter((p) => p.hp > 0);
  w.frame = (w.frame || 0) + 1;
  w.blasts = 0;
  environment(w, alive);
  populate(w, alive);
  if (w.frame % 15 === 1) hunt(w);

  for (let p of alive) {
    w.actor = p.id;
    player(w, p);
  }
  delete w.actor;
  companions(w);
  for (let e of w.en) {
    if (e.hp > 0) foe(w, e, alive);
    if (e.hp > 0) continue;
    const p = w.p[e.by];
    if (p) {
      p.kills++;
      if (
        e.k < 2 &&
        dist(p, e) < p.r + 96 &&
        (!p.meal || w.t - p.meal.t > 1.4)
      ) {
        p.meal = { x: e.x, y: e.y, t: w.t, k: e.k, first: !p.meal };
        p.swallow = 0.31;
        p.ingest = angle(p, e);
      }
      award(w, p, (e.k === 1 ? 4 : 2) * (w.xpRate || 1));
      if (w.global?.k === 6) p.hp = Math.min(p.max, p.hp + 4);
      if (p.m.includes(31) && (p.growth || 0) < 0.35) {
        p.growth = (p.growth || 0) + 0.002;
        p.max++;
        p.hp++;
      }
      if (count(p, 26)) p.hp = Math.min(p.max, p.hp + 5 * p.metabolic);
    }
    if (e.k === 7 && !e.small) {
      let n = pick([2, 3]);
      for (let i = 0; i < n; i++) {
        let v = spawn(w, 7, point(e, i * 2.4, 22));
        v.small = true;
        v.base = 12;
        v.hp = v.max = 15;
      }
    }
    if (e.mark && w.kids.length < 64) {
      let q = w.p[e.mark];
      if (
        (q.combo.includes(10) || Math.random() < e.chance) &&
        w.kids.filter((v) => v.id === q.id).length < 12
      ) {
        q.born = (q.born || 0) + 1;
        w.kids.push({
          x: e.x,
          y: e.y,
          id: q.id,
          source: q.o.find((o) => o.k === 20)?.id,
          skin: e.k,
          attack: e.k === 9 ? 4 : 1,
          hp: 28,
          lv: q.combo.includes(10) ? 2 : 1,
          egg: 0,
          a: 0,
          life: 11,
          cd: 0,
          color: "#ba8aff",
        });
      }
    }
    if (e.k === 4) fog(w, e, null);
    if (e.k === 5) {
      w.remains = { x: e.x, y: e.y, r: e.r, a: e.a };
      w.result = "win";
    }
    fx(
      w,
      "burst",
      e,
      [
        "#71f8bc",
        "#ffed74",
        "#fe6158",
        "#ffc088",
        "#c3f551",
        "#ff637e",
        "#76baff",
        "#ff9676",
        "#cc78ff",
        "#66eeff",
        "#d092fe",
      ][e.k],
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
  for (let p of all)
    if (p.hp <= 0 && p.m.includes(28) && !p.revived) {
      p.revived = true;
      p.hp = 0.4 * p.max;
      p.inv = 2;
      fx(w, "wave", p);
    }
  if (!w.result && !all.some((p) => p.hp > 0)) w.result = "loss";
}

const gridEntities = new WeakMap();
function hunt(w) {
  let grid = new Map(),
    ids = new Map();
  gridEntities.set(w, ids);
  const key = (v) => Math.floor(v.x / 190) + 64 * Math.floor(v.y / 190);
  for (let v of [...w.food, ...w.en]) {
    let i = key(v);
    if (!grid.has(i)) grid.set(i, []);
    grid.get(i).push(v);
    ids.set(v.id, v);
  }
  for (let e of w.en) {
    if ([4, 5, 8].includes(e.k)) continue;
    let i = key(e),
      best = 220;
    e.hunt = 0;
    e.flock = null;
    for (let off of [-65, -64, -63, -1, 0, 1, 63, 64, 65])
      for (let v of grid.get(i + off) || []) {
        if (v === e) continue;
        if (v.k === e.k && e.k < 2) e.flock = v.a;
        if (e.k < 2 ? !v.n : !v.hp || v.r >= e.r * (e.elite ? 0.9 : 0.74))
          continue;
        let score = dist(v, e) - (v.r || v.n) * 2;
        if (score < best) {
          best = score;
          e.hunt = v.id;
        }
      }
  }
}
function copyOf(p, n) {
  let list = [
    ...new Set(
      p.o
        .map((o) => o.k)
        .filter((k) => attacks.includes(k) || k === 10 || k === 11),
    ),
  ];
  return list.length ? list.slice(0, n) : [0];
}
function mimic(w, e, players, k) {
  if (k === 10 || k === 11) {
    for (let i = 0; i < 2; i++) spawn(w, 2, point(e, i * PI, e.r));
    return;
  }
  e.ranged = [4, 5, 13, 14, 15, 20].includes(k);
  for (let p of players)
    if (dist(p, e) < p.r + (e.ranged ? 300 : 193)) {
      if (k === 5 || k === 14) {
        fog(w, p, null);
        continue;
      }
      if (!e.ranged && Math.abs(delta(angle(e, p) - e.a)) > 1.32) continue;
      fx(w, k === 4 ? "arc" : "cut", e, "#ff855b", p);
      hurt(w, p, e, e.k === 5 ? 18 : 10);
      if (k === 3) push(p, angle(p, e), 300);
      if (k === 4)
        for (let q of players)
          if (q !== p && dist(q, p) < 140) {
            fx(w, "arc", p, "#90faff", q);
            hurt(w, q, e, 7);
          }
    }
}
function temporary(p, temp) {
  p.o = p.o.filter((o) => o.temp !== temp);
  p.o.push({
    temp,
    id: ++p.serial,
    k: pick(attacks),
    g: 0,
    a: rand(PI),
    d: 0,
    parent: 0,
    slot: 0,
    path: 0,
    lv: 1,
    pulse: 0,
    cd: 0,
    children: [],
  });
}
export function event(w, k) {
  for (let p of Object.values(w.p)) {
    p.o = p.o.filter((o) => o.temp !== 4);
    p.giant = k === 1;
    p.r = radius(p);
    if (k === 4) temporary(p, 4);
  }
  for (let e of w.en) {
    if (e.radiated) {
      e.wild = e.original;
      delete e.radiated;
    }
    if (k === 4 && e.k !== 5) {
      e.original = e.wild;
      e.radiated = true;
      e.wild = pick(attacks);
    }
  }
  w.event = k;
  w.until = w.t + 20;
  if (k < 0) return;
  w.when = w.t + 45 + Math.random() * 15;
  w.upcoming = pick(range(8).filter((i) => i !== k));
  for (let p of Object.values(w.p)) {
    if (k === 0)
      for (let j = 0; j < 80; j++)
        food(w, point(p, rand(PI), Math.random() * 390), 2);
    if (k === 2)
      for (let j = 0; j < 32; j++)
        spawn(
          w,
          pick([0, 1, 2, 3, 4, 6, 7, 8, 9, 10]),
          point(p, rand(PI), 215 + Math.random() * 290),
        );
  }
}
function environment(w, alive) {
  if (w.event !== -1 && w.until <= w.t) event(w, -1);
  if (w.when <= w.t && w.t < 360) event(w, w.upcoming);

  if (w.event === 2 && w.frame % 60 === 0) for (let p of alive) food(w, p, 2);
  if (w.event === 4)
    for (let v of [...alive, ...w.food, ...w.en]) {
      v.x += 65 * dt;
      v.y -= 22 * dt;
    }
}
