import {
  cell,
  dist,
  angle,
  point,
  range,
  TAU,
  genes,
  mount,
  mutate,
  refresh,
  draft,
  choose,
  auto,
  count,
  pick,
  attacks,
  sockets,
  clamp,
} from "./genes.js";
import { strike, fx, hurt, dt, nearest } from "./combat.js";
export const colors = [
  "#79ffe1",
  "#ffad62",
  "#a891ff",
  "#ffe867",
  "#ff76b3",
  "#75c5ff",
];
export const live = (w) => Object.values(w.p).filter((p) => !p.off);
export const active = (p) =>
  p && !p.off && p.hp > 0 && !p.choices.length && !p.plan && !(p.guard > 0);
export const pairs = [
  [5, 4],
  [3, 2],
  [23, 7],
  [18, 14],
  [11, 10],
  [8, 9],
  [10, 21],
  [6, 4],
];
function identity(p, v, i) {
  Object.assign(p, {
    name: v.displayName,
    color: colors[i % 6],
    assists: 0,
    rescues: 0,
    healing: 0,
    damage: 0,
    exchanges: 0,
    online: true,
    guard: 0,
    off: 0,
  });
}
export function setup(w, players) {
  Object.assign(w, {
    team: true,
    links: [],
    cool: {},
    log: [],
    eid: 0,
    nextTrade: 30,
    nextVote: 52,
    nextRally: 90,
    peak: 0,
    comboCount: 0,
    size: players.length,
    teamPlayed: players.length > 1,
  });
  players.forEach((v, i) => identity(w.p[v.playerId], v, i));
}
function notify(w, type, a, b, k) {
  w.log.push({ id: ++w.eid, t: w.t, type, a, b, k });
  w.log = w.log.slice(-10);
}
export function admit(w, v) {
  let team = live(w)
    .filter((p) => p.hp > 0)
    .sort((a, b) => a.l - b.l);
  let near = team.sort((a, b) => b.hp / b.max - a.hp / a.max)[0] || {
    x: 0,
    y: 0,
    l: 1,
  };
  let spots = range(12).map((i) => point(near, (i * TAU) / 12, 110));
  let safe = (q) => Math.min(200, ...w.en.map((e) => dist(q, e) - e.r));
  let u = spots.sort((a, b) => safe(b) - safe(a))[0];
  let p = cell(v.playerId, u.x, u.y);
  identity(p, v, Object.keys(w.p).length);
  p.color = colors.find((c) => !team.some((q) => q.color === c)) || p.color;
  let ls = team.map((q) => q.l).sort((a, b) => a - b);
  let mid = ls.length
    ? (ls[Math.floor(ls.length / 2)] + ls[Math.floor((ls.length - 1) / 2)]) / 2
    : 1;
  p.l = clamp(Math.round(mid * 0.85), 1, 24);
  p.hp = p.max = 100 + 6 * (p.l - 1);
  p.guard = 5;
  p.inv = 5;
  p.plan = p.l > 1 ? 8 : 0;
  p.nextLevel = 5;
  w.p[p.id] = p;
  w.teamPlayed = true;
  notify(w, "join", p.id);
}
function add(p, k, a = p.o.length * 2.4) {
  let slot = sockets(p, k).find((s) => s.parent);
  return mount(p, k, a, 0, -1, slot?.parent, slot?.slot);
}
function build(p, i) {
  let list = [
    [2, 1, 8, 12, 16, 9, 0],
    [3, 4, 13, 3, 4, 15, 9],
    [11, 5, 10, 21, 9, 15, 8],
  ][i];
  if (!list || !p.plan) return;
  p.plan = 0;
  for (let j = 0; j < p.l - 3; j++) add(p, list[j % list.length], j * 2.4);
  for (let j = 0; j < Math.min(4, Math.floor(p.l / 5)); j++)
    mutate(
      p,
      [
        [24, 28, 31, 26],
        [25, 28, 30, 26],
        [29, 28, 30, 31],
      ][i][j],
    );
  p.catchup = Math.min(2, p.l - 1);
  draft(p);
  p.guard = 5;
  p.inv = 5;
}
function bonus(o) {
  return o && !o.temp && o.lv < 3;
}
export function action(w, p, c) {
  if (
    c.type === "ping" &&
    Number.isInteger(c.i) &&
    c.i >= 0 &&
    c.i < 10 &&
    !(p.pingCD > w.t)
  ) {
    let target =
      c.i === 2
        ? nearest(w.food, p, 900)
        : c.i === 3
          ? nearest(w.en, p, 900)
          : c.i === 0
            ? live(w).find((v) => v.hp <= 0)
            : p;
    p.ping = {
      i: c.i,
      t: w.t,
      x: target?.x ?? p.x,
      y: target?.y ?? p.y,
      target: target?.id,
    };
    p.pingCD = w.t + 2;
    return true;
  }
  if (p.hp <= 0) return true;
  if (c.type === "plan" && Number.isInteger(c.i)) build(p, c.i);
  if (c.type === "wake" && !p.plan && p.guard > 0) {
    p.guard = 0;
    p.inv = 0;
  }
  let e = w.prompt;
  if (
    e &&
    c.id === e.id &&
    e.end > w.t &&
    !Object.hasOwn(e.answers, p.id) &&
    Number.isInteger(c.i) &&
    e.items[c.i] != null
  ) {
    if (e.kind === "vote" && c.type === "vote") e.answers[p.id] = c.i;
    if (
      e.kind === "trade" &&
      c.type === "trade" &&
      !p.choices.length &&
      !p.plan
    ) {
      let { from, k } = e.items[c.i];
      if (from === p.id) return true;
      let o = p.o.find((v) => v.k === k && bonus(v));
      if (c.up && o) {
        o.lv++;
        o.g = 0.3;
      } else if (!add(p, k)) return true;
      e.answers[p.id] = c.i;
      p.exchanges++;
      notify(w, "trade", from, p.id, k);
    }
  }
  let q =
    typeof c.target === "string" && Object.hasOwn(w.p, c.target)
      ? w.p[c.target]
      : null;
  if (
    c.type === "link" &&
    q !== p &&
    active(q) &&
    active(p) &&
    dist(p, q) < 300
  ) {
    let key = [p.id, q.id].sort().join("/");
    if (w.links.some((v) => v.key === key)) {
      w.links = w.links.filter((v) => v.key !== key);
      w.cool[key] = w.t + 5;
      return true;
    }
    if (
      w.cool[key] > w.t ||
      [p, q].some(
        (a) => w.links.filter((v) => v.ids.includes(a.id)).length >= 2,
      )
    )
      return true;
    if (p.ask?.from === q.id && p.ask.end > w.t) {
      w.links.push({ key, ids: [p.id, q.id], end: w.t + 15 });
      p.ask = null;
      notify(w, "link", p.id, q.id);
    } else if (!(p.askCd > w.t) && !(q.ask?.end > w.t)) {
      q.ask = { from: p.id, end: w.t + 6 };
      p.askCd = w.t + 8;
    }
  }
  if (c.type === "unlink") {
    w.links = w.links.filter((l) => {
      if (l.ids.includes(p.id)) {
        w.cool[l.key] = w.t + 6;
        return false;
      }
      return true;
    });
  }
  return !["auto", "pick", "roll", "exclude"].includes(c.type);
}
export function prompt(w, kind) {
  let people = live(w).filter((p) => p.hp > 0),
    items = [];
  if (kind === "trade") {
    if (people.length < 2) return;
    for (let p of people) {
      let keys = [...new Set(p.o.filter((o) => !o.temp).map((o) => o.k))];
      for (let j = 0; j < (people.length === 2 ? 2 : 1) && keys.length; j++)
        items.push({
          from: p.id,
          k: keys.splice(Math.floor(Math.random() * keys.length), 1)[0],
        });
    }
    if (!items.length) return;
  } else {
    let pool = range(10);
    while (items.length < 3)
      items.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  w.prompt = {
    kind,
    items,
    id: ++w.eid,
    end: w.t + (kind === "vote" ? 8 : 12),
    answers: {},
  };
}
function temporary(p, k) {
  if (!genes[k]) return;
  p.o.push({
    id: ++p.serial,
    parent: 0,
    children: [],
    a: Math.random() * TAU,
    d: 0,
    path: 0,
    slot: 0,
    lv: 1,
    k,
    temp: 99,
    g: 0,
    cd: 0,
    pulse: 0,
  });
}
export function globalEvent(w, k) {
  for (let p of Object.values(w.p)) {
    p.o = p.o.filter((o) => o.temp !== 99);
    p.huge = k === 0;
    refresh(p);
  }
  w.global = k < 0 ? null : { k, end: w.t + 20 };
  if (k < 0) return;
  let a = live(w),
    leak =
      pick(a.flatMap((p) => p.o.filter((o) => !o.temp).map((o) => o.k))) ?? 0;
  for (let [i, p] of a.entries()) {
    if (k === 1)
      for (let o of p.o
        .filter((o) => !o.temp && attacks.includes(o.k))
        .slice(0, 3))
        temporary(p, o.k);
    if (k === 2) temporary(p, leak);
    if (k === 4)
      for (let j = 0; j < 65; j++)
        w.food.push({
          ...point(p, j * 2.4, 60 + Math.random() * 330),
          n: 4,
          id: ++w.serial,
        });
    if (k === 7)
      temporary(
        p,
        pick(a[(i + 1) % a.length].o.filter((o) => !o.temp))?.k ?? 1,
      );
  }
  notify(w, "vote", null, null, k);
}
function schedule(w, spawn) {
  let e = w.prompt,
    g = w.global;
  if (g && w.t >= g.end) globalEvent(w, -1);
  if (e && w.t >= e.end) {
    if (e.kind === "vote") {
      let scores = e.items.map(
        (_, i) => Object.values(e.answers).filter((v) => i === v).length,
      );
      globalEvent(
        w,
        pick(e.items.filter((_, i) => scores[i] === Math.max(...scores))),
      );
    }
    w.prompt = null;
    w.breakUntil = w.t + 2;
  }
  if (
    !w.prompt &&
    !w.boss &&
    w.t < 354 &&
    !(w.breakUntil > w.t) &&
    !live(w).some((p) => p.choices.length || p.plan)
  ) {
    if (w.t >= w.nextRally && live(w).length > 1) {
      w.nextRally = 999;
      w.rally = w.t + 12;
      notify(w, "rally");
    } else if (w.t >= w.nextVote && w.nextVote <= 270) {
      prompt(w, "vote");
      w.nextVote += 90;
    } else if (w.t >= w.nextTrade) {
      prompt(w, "trade");
      w.nextTrade += w.nextTrade === 30 ? 78 : 60;
    }
  }
  let k = w.global?.k;
  if (k === 5)
    for (let v of [...live(w), ...w.en, ...w.food]) {
      v.x += dt * 116 * Math.cos(w.t);
      v.y += dt * 116 * Math.sin(w.t);
    }
  if (k === 3 || k === 8)
    if (w.t >= (w.waveAt || 0)) {
      w.waveAt = w.t + 1.6;
      for (let p of live(w).filter(active)) {
        if (k === 3 && w.kids.length < 64)
          w.kids.push({
            x: p.x,
            y: p.y,
            id: p.id,
            hp: 30,
            life: 8,
            egg: 0,
            cd: 0,
            k: 10,
            attack: 4,
            a: 0,
            lv: 1,
            color: p.color,
          });
        if (k === 8)
          for (let j = 0; j < 5; j++)
            spawn(
              w,
              pick([0, 1, 2, 3, 4, 6, 7, 8, 9, 10]),
              point(p, Math.random() * TAU, 300),
            );
      }
    }
}
export function award(w, p, n) {
  if (!w.team) {
    p.xp += n;
    return;
  }
  let list = live(w).filter((v) => v.hp > 0);
  for (let v of list)
    v.xp += (n * (v === p ? 1 : 0.8)) / (1 + 0.65 * (list.length - 1));
}
function restore(p, n, source) {
  let amount = Math.min(p.max - p.hp, n);
  p.hp += amount;
  source.healing += amount;
}
export function synergy(w, a, b, i) {
  if (a === b || !active(a) || !active(b)) return false;
  let key = i + ":" + [a.id, b.id].sort().join("/");
  if (w.cool[key] > w.t) return false;
  w.cool[key] = w.t + [3, 2, 2, 4, 6, 5, 3, 2][i];
  a.assists++;
  b.assists++;
  w.chain = w.t - (w.chainAt ?? -10) < 4 ? (w.chain || 0) + 1 : 1;
  w.chainAt = w.t;
  w.bestChain = Math.max(w.bestChain || 0, w.chain);
  w.comboCount++;
  notify(w, "sync", a.id, b.id, i);
  fx(w, "arc", a, a.color, b);
  fx(w, "wave", b, b.color);
  return true;
}
function interact(w, a, b) {
  let d = dist(a, b);
  if (d > 620) return;
  if (d < 215 && count(a, 11) && count(b, 10) && synergy(w, a, b, 4))
    for (let v of [a, b]) {
      v.brood = w.t + 5;
      for (let o of v.o)
        if ([10, 11].includes(o.k)) o.cd = Math.max(0, o.cd - 2);
      for (let kid of w.kids)
        if (kid.id === v.id && !kid.enhanced) {
          kid.lv++;
          kid.enhanced = true;
        }
    }
  if (d < 205 && count(a, 8) && count(b, 9) && synergy(w, a, b, 5))
    for (let v of [a, b]) {
      v.shield = Math.min(v.max * 0.3, v.shield + 14);
      restore(v, 6, b);
    }
  if (a.grab?.end > w.t && count(b, 2)) {
    let e = w.en.find((e) => e.id === a.grab.id);
    if (e && dist(b, e) < b.r + 160 && synergy(w, a, b, 1)) {
      strike(w, b, e, e.k === 5 || e.elite ? 38 : 150, 2);
      restore(a, 6, b);
      restore(b, 6, a);
    }
  }
  if (
    a.pull?.end > w.t &&
    count(b, 7) &&
    count(b, 0) &&
    dist(a.pull, b) < 220 &&
    synergy(w, a, b, 2)
  ) {
    for (let e of w.en)
      if (dist(e, a.pull) < 210) strike(w, b, e, 48, 0, 70, a.pull);
  }
  if (b.pop?.end > w.t && count(a, 10)) {
    let kids = w.kids
      .filter(
        (v) =>
          v.id === a.id &&
          v.egg <= 0 &&
          dist(v, b.pop) < 250 &&
          nearest(w.en, v, 86),
      )
      .slice(0, 3);
    if (kids.length && synergy(w, a, b, 6))
      for (let v of kids) {
        v.hp = 0;
        for (let e of w.en)
          if (dist(e, v) < 100) strike(w, b, e, 50, 21, 170, v);
      }
  }
  if (
    b.spark?.end > w.t &&
    count(a, 6) &&
    a.dash &&
    dist(a, b.spark) < 180 &&
    synergy(w, a, b, 7)
  )
    a.charge = w.t + 0.55;
}
function zones(w) {
  for (let z of w.z) {
    let a = w.p[z.id];
    if (!active(a)) continue;
    if (z.k === 5 || z.k == null) {
      for (let b of live(w))
        if (
          b.spark?.end > w.t &&
          dist(z, b.spark) < z.r + 94 &&
          synergy(w, a, b, 0)
        )
          z.electric = b.id;
      if (z.electric && w.frame % 15 === 0) {
        let last = z;
        for (let e of w.en.filter((e) => dist(e, z) < z.r + 90).slice(0, 5)) {
          strike(w, w.p[z.electric], e, 12, 4);
          fx(w, "arc", last, a.color, e);
          last = e;
        }
      }
    }
    if (z.k === 18) {
      for (let u of w.z)
        if (
          u.k === 14 &&
          dist(z, u) < z.r + u.r &&
          synergy(w, a, w.p[u.id], 3)
        ) {
          z.swamp = true;
          z.life = Math.max(z.life, 3);
        }
      if (z.swamp) {
        z.r = 105;
        for (let e of w.en)
          if (dist(e, z) < 105) {
            e.acid = 2;
            e.slow = 1;
          }
      }
    }
  }
}
function links(w) {
  w.links = w.links.filter((l) => {
    let [a, b] = l.ids.map((id) => w.p[id]);
    if (
      w.t > l.end ||
      a.off ||
      b.off ||
      a.hp <= 0 ||
      b.hp <= 0 ||
      dist(a, b) > 520
    ) {
      w.cool[l.key] = w.t + 5;
      return false;
    }
    if (w.frame % 18 === 0 && active(a) && active(b)) {
      restore(a, 0.8, b);
      restore(b, 0.8, a);
      let has = (k) => count(a, k) || count(b, k);
      let dx = b.x - a.x,
        dy = b.y - a.y;
      for (let e of w.en) {
        let t = clamp(
          ((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy || 1),
          0,
          1,
        );
        if (dist(e, { x: a.x + t * dx, y: a.y + t * dy }) < e.r + 12) {
          strike(w, a, e, has(0) ? 24 : 12, 0);
          if (has(4)) {
            strike(w, b, e, 14, 4);
            fx(w, "arc", b, b.color, e);
          }
          if (has(5)) e.bleed = 2;
        }
      }
    }
    return true;
  });
}
export function teamTick(w, spawn) {
  let list = live(w),
    alive = list.filter((p) => p.hp > 0);
  w.size += (Math.max(1, alive.length) - w.size) * dt * 0.4;
  w.peak = Math.max(w.peak, w.kids.length);
  schedule(w, spawn);
  for (let p of list) {
    p.afk = (p.afk || 0) + dt;
    if (p.afk > 0.7) p.input = {};
    if (p.hp <= 0) {
      p.choices = [];
      p.plan = 0;
      p.catchup = 0;
      p.x = clamp(p.x + (p.input.x || 0) * dt * 50, -1980, 1980);
      p.y = clamp(p.y + (p.input.y || 0) * dt * 50, -1980, 1980);
      let helpers = alive.filter((v) => active(v) && dist(v, p) < 105 + v.r);
      p.rescue = helpers.length
        ? (p.rescue || 0) + dt * Math.min(1.5, 1 + 0.5 * (helpers.length - 1))
        : 0;
      if (p.rescue >= 3) {
        p.hp = p.max * 0.5;
        p.inv = 3;
        p.rescue = 0;
        p.o.forEach((o) => (o.g = 0.05));
        helpers.forEach((v) => v.rescues++);
        w.saved = (w.saved || 0) + 1;
        notify(w, "save", helpers[0].id, p.id);
        fx(w, "wave", p, p.color);
      }
      continue;
    }
    if (p.plan) {
      p.plan -= dt;
      if (p.plan <= 0) {
        p.plan = 1;
        build(p, 0);
      }
    }
    if (p.catchup && !p.choices.length) {
      p.catchup--;
      if (p.catchup) draft(p);
      else {
        p.guard = 5;
        p.inv = 5;
      }
    }
    if (p.guard > 0 && !p.plan && !p.choices.length)
      p.guard = Math.max(0, p.guard - dt);
    if (p.choices.length) {
      p.lock ??= w.t + 8;
      p.timer = Math.min(p.timer, Math.max(0, p.lock - w.t));
    } else p.lock = null;
    if (!active(p)) continue;
    if (
      w.rally > w.t &&
      alive.some((q) => q !== p && active(q) && dist(p, q) < 240)
    ) {
      p.shield = Math.min(p.max * 0.3, (p.shield || 0) + dt * 3);
      p.q = Math.max(0, p.q - dt * 0.5);
    }
    if (w.global?.k === 6) p.hp = Math.max(0, p.hp - dt * 0.9);
    if (w.global?.k === 9) p.spin += dt * 7;
    if (p.charge > w.t && w.frame % 6 === 0)
      for (let e of w.en) if (dist(e, p) < p.r + 120) strike(w, p, e, 22, 4);
    for (let b of alive) if (b !== p && active(b)) interact(w, p, b);
  }
  zones(w);
  links(w);
}
