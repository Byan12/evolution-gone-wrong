export const PI = Math.PI,
  TAU = PI * 2,
  C = Math.cos,
  S = Math.sin,
  h = Math.hypot;
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
  delta = (a) => Math.atan2(S(a), C(a)),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  range = (n) => Array.from({ length: n }, (_, i) => i);
export const dist = (a, b) => h(a.x - b.x, a.y - b.y),
  angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x),
  point = (p, a, r) => ({ x: p.x + C(a) * r, y: p.y + S(a) * r });
// mass, reach, cooldown, damage, tint, rarity
export const genes = [
  [1, 48, 0.46, 18, "#ff9472", 0],
  [1, 44, 0.6, 26, "#ff694e", 0],
  [2, 96, 0.77, 28, "#ff9864", 1],
  [1.3, 155, 1, 16, "#a785ff", 0],
  [1, 175, 1.65, 19, "#56cbff", 1],
  [1, 310, 1.4, 10, "#bbf955", 1],
  [0.8, 52, 0.1, 0, "#54ffe6", 0],
  [2, 25, 0.1, 0, "#ffc373", 2],
  [2, 25, 0.1, 0, "#78b6ce", 0],
  [1, 24, 1, 1.4, "#79ff9c", 0],
  [1.6, 28, 7, 12, "#fc87fa", 2],
  [1.5, 30, 5, 10, "#fc9fca", 1],

  [1.4, 95, 0.8, 32, "#ff6479", 1],
  [1, 355, 0.35, 11, "#ffe3a4", 0],
  [1, 300, 1.8, 16, "#caff52", 1],
  [1, 360, 1.7, 33, "#99ffa6", 1],
  [1, 125, 0.24, 5, "#ff4368", 1],
  [1, 175, 1.2, 19, "#ffb696", 0],
  [1, 40, 0.33, 0, "#5de2df", 0],
  [1, 36, 1, 1, "#93ff74", 1],
  [1, 230, 1.8, 16, "#cd7aff", 2],
  [1, 120, 2, 54, "#ff944e", 1],
  [0.8, 51, 1, 0, "#7effc1", 0],
  [2, 210, 2, 14, "#9c81ff", 2],
].map(([mass, reach, cd, dmg, color, rarity]) => ({
  mass,
  reach,
  cd,
  dmg,
  color,
  rarity,
}));
export const recipes = [
  [0, 0, 0, 7],
  [3, 3, 4],
  [2, 24],
  [5, 10, 11],
  [12, 12, 16],
  [8, 8, 17],
  [10, 21],
  [6, 6, 12],
  [19, 19, 15],
  [23, 2, 7],
  [20, 11, 22],
  [18, 4, 5],
  [3, 3, 3, 3, 24, 4, 22],
  [9, 9, 19, 16, 28],
  [2, 2, 23, 24, 31],
];
export const count = (p, k) =>
  k >= 24 ? +p.m.includes(k) : p.o.filter((v) => v.k === k && !v.temp).length;
export function missing(p, i) {
  return recipes[i].filter(
    (k, j, l) => l.slice(0, j + 1).filter((n) => n === k).length > count(p, k),
  );
}
export const slots = (p) => Math.min(24, 8 + 4 * Math.floor(p.l / 4)),
  ratio = (p) =>
    (p.m.includes(24) ? 1.6 : p.m.includes(25) ? 0.65 : 1) *
    (1 + (p.growth || 0)) *
    (p.huge ? 2 : p.giant ? 1.3 : 1);
export const radius = (p) =>
  Math.min(54, 26 + (p.l - 1) * 1.7) * ratio(p) * (p.fed > 0 ? 1.17 : 1);
export const need = (p) =>
  p.l === 1
    ? 5
    : p.l === 2
      ? 9
      : Math.floor(10 + 2.3 * p.l + Math.max(0, p.l - 10) * 6);
export function cell(id, x = 0, y = 0) {
  return {
    id,
    x,
    y,
    a: 0,
    vx: 0,
    vy: 0,
    w: 0,
    l: 1,
    r: 26,
    hp: 100,
    max: 100,
    xp: 0,
    dash: 0,
    cd: 0,
    inv: 0,
    q: 0,
    rage: 0,
    swallow: 0,
    hit: 0,
    safe: 0,
    fed: 0,
    bite: 0,
    age: 0,
    serial: 0,
    o: [],
    m: [],
    combo: [],
    kills: 0,
    eaten: 0,
    ban: [],
    moves: 0,
    shield: 0,
    stats: {},
    free: 3,
    choices: [],
    timer: 0,
    spin: 0,
    last: [],
    input: {},
    seq: 0,
  };
}
export function refresh(p) {
  p.combo = recipes.map((_, i) => i).filter((i) => !missing(p, i).length);
  p.r = radius(p);
}
export function nodes(p) {
  // Reserve the nearest free seat for each existing mount after the membrane expands.
  const a = range(slots(p)).map((i) => (i * TAU) / slots(p));
  for (let o of p.o.filter((o) => !o.parent && !o.temp)) {
    if (!a.length) break;
    let n = a.reduce((b, v) =>
      Math.abs(delta(v - o.a)) < Math.abs(delta(b - o.a)) ? v : b,
    );
    a.splice(a.indexOf(n), 1);
  }
  return a;
}

export const attacks = [0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16, 20],
  branches = [0, 3, 4, 2, 6, 10, 5, 8];
export function ports(o) {
  let types =
    {
      3: [0, 1, 12, 4, 5],
      7: range(24),
      22: range(24),
      8: [17],
      11: attacks.filter((x) => x !== 3),
    }[o.k] || [];
  let n =
    { 3: o.path === 2 ? 2 : 1, 7: [3, 4, 6][o.lv - 1], 22: 2, 8: 1, 11: 1 }[
      o.k
    ] || 0;
  return { types, n };
}
export function rebuild(p) {
  for (let o of p.o) o.children = [];
  for (let o of p.o)
    if (o.parent) p.o.find((v) => v.id === o.parent)?.children.push(o.id);
  refresh(p);
}
export function sockets(p, k, move = 0) {
  const source = p.o.find((o) => o.id === move);
  let roots = nodes(
    source ? { ...p, o: p.o.filter((o) => o !== source) } : p,
  ).map((a) => ({ a, parent: 0, slot: 0 }));
  function height(o) {
    return o
      ? 1 + Math.max(0, ...p.o.filter((v) => v.parent === o.id).map(height))
      : 1;
  }
  let depth = height(source);
  for (let o of p.o) {
    let { types, n } = ports(o);
    if (o.temp || !types.includes(k)) continue;
    let v = o,
      d = depth;
    while (v && ++d <= 3 && v.id !== move)
      v = p.o.find((x) => x.id === v.parent);
    if (v) continue;
    for (let slot = 0; slot < n; slot++)
      if (
        !p.o.some((x) => x !== source && x.parent === o.id && x.slot === slot)
      )
        roots.push({ parent: o.id, slot, a: 0 });
  }
  return roots;
}
export function mount(
  p,
  k,
  a,
  d = 0,
  replace = -1,
  parent = 0,
  slot = 0,
  move = 0,
) {
  if (
    !Number.isInteger(k) ||
    !genes[k] ||
    !Number.isFinite(a + d) ||
    !Number.isSafeInteger(move) ||
    move < 0
  )
    return;
  let old = p.o,
    src = old.find((o) => o.id === move);
  if (move && (!src || src.k !== k || src.temp)) return;
  if (replace >= 0) {
    if (move || !old[replace] || old[replace].temp) return;
    let drop = new Set([old[replace].id]);
    for (let i = 0; i < 3; i++)
      for (let o of old) if (drop.has(o.parent)) drop.add(o.id);
    p.o = old.filter((v) => !drop.has(v.id));
  }
  let list = sockets(p, k, move).filter(
    (x) => x.parent === parent && x.slot === slot,
  );
  if (!list.length || (!move && p.o.filter((o) => !o.temp).length >= 36)) {
    p.o = old;
    return;
  }
  let seat = list.reduce((b, v) =>
    Math.abs(delta(v.a - a)) < Math.abs(delta(b.a - a)) ? v : b,
  );
  let o = src || { id: ++p.serial, k, lv: 1, path: 0, cd: 0, pulse: 0 };
  Object.assign(o, seat, { d: delta(d), g: 0, prev: null, tx: null });
  if (!src) p.o.push(o);
  rebuild(p);
  return o;
}
export function mutate(p, k) {
  if (!Number.isInteger(k) || k < 24 || k > 31 || p.m.includes(k)) return;
  p.moves++;
  if (k <= 25) {
    const mul =
      (k === 24 ? 1.5 : 0.8) / (count(p, 24) ? 1.5 : count(p, 25) ? 0.8 : 1);
    p.m = p.m.filter((v) => v > 25);
    p.max = Math.round(p.max * mul);
    p.hp = Math.min(p.max, p.hp * mul);
  }
  if (k === 26) p.metabolic = 1;
  if (k === 27)
    for (let o of p.o
      .filter((x) => !x.temp)
      .sort((a, b) => a.parent - b.parent)
      .slice(0, 3)) {
      let v = mount(p, o.k, pose(p, o).a - p.a - p.spin + PI, -o.d);
      if (v) {
        v.lv = o.lv;
        v.path = o.path;
      }
    }
  p.m.push(k);
  refresh(p);
}
export function draft(p, mutation = false) {
  let bag = mutation
      ? range(8)
          .map((i) => 24 + i)
          .filter((k) => !p.m.includes(k))
      : range(24).filter((k) => !p.ban.includes(k)),
    out = [];
  function take(pool) {
    let ok = (k) => bag.includes(k) && !out.includes(k),
      f = pool.filter(ok);
    out.push(pick(f.length ? f : bag.filter(ok)));
  }
  if (
    !mutation &&
    p.l === 2 &&
    !p.o.length &&
    !p.last.length &&
    !p.ban.length
  ) {
    out = [0, 3, 13];
  } else if (mutation) {
    if (count(p, 2) && bag.includes(24)) take([24]);
    while (out.length < 3) take(bag);
  } else {
    let affinity = recipes.slice(0, 12).flatMap((r, i) => {
      let m = missing(p, i);
      return Array((r.length - m.length) ** 2)
        .fill(m)
        .flat();
    });
    if (count(p, 3)) affinity.push(1, 22, 4);
    if (count(p, 11)) affinity.push(21, 10, 5);
    let finish = recipes
      .slice(0, 12)
      .flatMap((r, i) => (missing(p, i).length === 1 ? missing(p, i) : []))
      .filter((k) => bag.includes(k));
    let up = p.o
      .filter((o) => !o.temp && !o.path && (o.lv < 3 || branches.includes(o.k)))
      .map((o) => o.k);
    take(
      up.length && (!nodes(p).length || p.o.length >= 36)
        ? up
        : p.age > 85 && finish.length && p.l % 2 === 0
          ? finish
          : p.o.some((o) => attacks.includes(o.k))
            ? affinity.concat(p.o.filter((o) => !o.path).map((v) => v.k))
            : attacks,
    );
    if (p.o.length < 36 && nodes(p).length && p.last.length) {
      let alternatives = bag.filter(
        (k) => !out.includes(k) && count(p, k) < 3 && !p.last.includes(k),
      );
      if (count(p, out[0]) >= 3 && alternatives.length && Math.random() < 0.8)
        out[0] = pick(alternatives);
    }
    take(bag.filter((k) => !count(p, k)));
    take(
      p.hp < p.max * 0.42 && Math.random() < 0.75
        ? [8, 9, 16, 19]
        : Math.random() < 0.67
          ? p.o
              .filter(
                (o) =>
                  !o.temp && !o.path && (o.lv < 3 || branches.includes(o.k)),
              )
              .map((o) => o.k)
          : bag.filter((k) => genes[k].rarity > 0),
    );
  }
  if (out.every((k) => p.last.includes(k)))
    out[2] = pick(bag.filter((k) => !out.includes(k)));
  p.last = [...out];
  p.choices = out;
  p.timer = p.online ? 8 : 14;
}
export function level(p) {
  p.xp -= need(p);
  p.l++;
  p.max += 6;
  p.hp = Math.min(p.max, p.hp + 15);
  refresh(p);
  draft(p);
}
export const autoAngle = (k) => ([6, 10, 11, 9, 18].includes(k) ? PI : 0);
export function choose(
  p,
  {
    k,
    a = autoAngle(k),
    d = 0,
    index = -1,
    mode = "add",
    parent = 0,
    slot = 0,
    move = 0,
    path = 0,
  },
) {
  if (!p.choices.length || !Number.isFinite(a + d) || !Number.isInteger(index))
    return false;
  if (move) {
    if (!p.moves || !mount(p, k, a, d, -1, parent, slot, move)) return false;
    p.moves--;
    return true;
  }
  if (!p.choices.includes(k)) return false;
  if (k >= 24) mutate(p, k);
  else if (mode === "boost") {
    let o = p.o[index];
    if (!o || o.temp || o.k !== k || o.path) return false;
    if (o.lv === 3) {
      if (!branches.includes(k) || ![1, 2].includes(path)) return false;
      o.path = path;
    } else o.lv++;
    o.g = 0.45;
    o.cd = 0;
  } else if (!mount(p, k, a, d, mode === "replace" ? index : -1, parent, slot))
    return false;
  p.choices = [];
  p.timer = 0;
  if (!p.catchup && k < 24 && [6, 11, 16, 21].includes(p.l)) draft(p, true);
  return true;
}
export function auto(p) {
  let k = p.choices[0];
  if (k === undefined) return;
  let index = p.o.findIndex((o) => !o.temp && o.k === k && o.lv < 3);
  let seat = sockets(p, k).find((v) => v.parent);
  if (p.o.filter((o) => !o.temp).length >= 36)
    return choose(p, {
      k,
      index: p.o.findIndex((o) => !o.temp && !o.children.length),
      mode: "replace",
    });
  choose(p, {
    k,
    ...(seat ||
      (nodes(p).length
        ? {}
        : index >= 0
          ? { mode: "boost", index }
          : { mode: "replace", index: p.o.findIndex((o) => !o.temp) })),
  });
}
export function pose(p, o, depth = 0) {
  let a = p.a + o.a + p.spin,
    root = point(p, a, p.r * 0.88),
    par = o.parent && depth < 3 && p.o.find((v) => v.id === o.parent);
  if (par) {
    let z = pose(p, par, depth + 1),
      n = ports(par).n;
    a =
      z.b +
      (par.k === 7
        ? p.age * (3 + par.lv) + (TAU * o.slot) / n
        : n === 2
          ? (o.slot ? 1 : -1) * (0.65 + 0.14 * S(p.age * 3 + par.id))
          : 0);
    root = point(z.tip, a, (par.k === 7 ? 19 : n === 2 ? 25 : 0) * z.scale);
  }
  let b = a + o.d,
    scale =
      ratio(p) *
      (1 + 0.22 * (o.lv - 1)) *
      Math.max(0.04, o.g) *
      (o.path === 1 && [0, 2].includes(o.k) ? 1.55 : 1),
    len = genes[o.k].reach * scale;
  if (o.k === 3) {
    if (o.tx != null) {
      let target = { x: o.tx, y: o.ty };
      b = angle(root, target);
      len = Math.min(len, dist(root, target));
    } else {
      b += 0.18 * S(p.age * 3 + o.id);
      len *= 0.76 + 0.08 * S(p.age * 4 + o.id);
    }
  }
  return { a, b, scale, root, len, tip: point(root, b, len) };
}
export const mass = (p) =>
  (1 +
    p.o.reduce(
      (s, o) =>
        s + genes[o.k].mass * 0.042 * (o.k === 8 && o.path === 1 ? 4 : 1),
      0,
    )) *
  (count(p, 28) ? 1.2 : 1) *
  (1 + (p.growth || 0)) *
  (p.giant ? 1.3 : 1);
