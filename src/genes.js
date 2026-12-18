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
  [2, 12],
  [5, 10, 11],
];
export const count = (p, k) =>
  k >= 12 ? +p.m.includes(k) : p.o.filter((v) => v.k === k).length;
export function missing(p, i) {
  return recipes[i].filter(
    (k, j, l) => l.slice(0, j + 1).filter((n) => n === k).length > count(p, k),
  );
}
export const slots = (p) => Math.min(24, 8 + 4 * Math.floor(p.l / 4)),
  ratio = (p) => (p.m.includes(12) ? 1.6 : p.m.includes(13) ? 0.65 : 1);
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
  for (let o of p.o) {
    let n = a.reduce((b, v) =>
      Math.abs(delta(v - o.a)) < Math.abs(delta(b - o.a)) ? v : b,
    );
    a.splice(a.indexOf(n), 1);
  }
  return a;
}
export function mount(p, k, a, d = 0, replace = -1) {
  if (!genes[k] || !Number.isFinite(a + d)) return;
  if (replace >= 0) p.o.splice(replace, 1);
  let list = nodes(p);
  if (!list.length) return;
  a = list.reduce((b, v) =>
    Math.abs(delta(v - a)) < Math.abs(delta(b - a)) ? v : b,
  );
  const o = { id: ++p.serial, k, a, d: delta(d), lv: 1, cd: 0, g: 0, pulse: 0 };
  p.o.push(o);
  refresh(p);
  return o;
}
export function mutate(p, k) {
  if (![12, 13, 14, 15].includes(k) || (p.m.includes(k) && k < 14)) return;
  if (k === 12 || k === 13) {
    const old = ratio(p),
      mul = k === 12 ? 1.5 : 0.8,
      was = old === 1.6 ? 1.5 : old === 0.65 ? 0.8 : 1;
    p.m = p.m.filter((v) => v > 13);
    p.max = Math.round((p.max * mul) / was);
    p.hp = Math.min(p.max, (p.hp * mul) / was);
  }
  if (k === 14) p.metabolic = (p.metabolic || 0) + 1;
  if (k === 15)
    for (let o of [...p.o].slice(0, 3)) {
      let copy = mount(p, o.k, o.a + PI, -o.d);
      if (copy) copy.lv = o.lv;
    }
  if (!p.m.includes(k)) p.m.push(k);
  refresh(p);
}
export function draft(p, mutation = false) {
  const bag = mutation
    ? range(4)
        .map((i) => 12 + i)
        .filter((i) => i === 15 || !p.m.includes(i))
    : range(12);
  if (mutation && bag.length < 3) bag.push(14);
  if (!bag.length) return;
  const out = [];
  const take = (pool) => {
    const f = pool.filter((k) => bag.includes(k) && !out.includes(k));
    out.push(pick(f.length ? f : bag.filter((k) => !out.includes(k))));
  };
  if (mutation) {
    if (count(p, 2) && bag.includes(12)) take([12]);
    while (out.length < Math.min(3, bag.length)) take(bag);
  } else {
    let target = recipes.flatMap((r, i) =>
      r.some((k) => count(p, k)) ? missing(p, i).filter((k) => k < 12) : [],
    );
    take(p.o.length ? target.concat(p.o.map((o) => o.k)) : [0, 1, 2, 3, 4, 5]);
    take(bag.filter((i) => !count(p, i)));
    take(out.every((k) => k > 5) ? [0, 1, 2, 3, 4, 5] : bag);
    if (out.every((k) => p.last.includes(k)))
      out[2] = pick(bag.filter((k) => !out.includes(k) && k < 6));
  }
  p.last = [...out];
  p.choices = out;
  p.timer = 8;
}
export function level(p) {
  p.xp -= need(p);
  p.l++;
  p.max += 6;
  p.hp = Math.min(p.max, p.hp + 15);
  refresh(p);
  draft(p);
}
export const autoAngle = (k) => ([6, 10, 11, 9].includes(k) ? PI : 0);
export function choose(
  p,
  { k, a = autoAngle(k), d = 0, index = -1, mode = "add" },
) {
  if (!p.choices.includes(k) || !Number.isFinite(a + d)) return false;
  if (k >= 12) mutate(p, k);
  else if (mode === "boost") {
    let o = p.o[index];
    if (!o || o.k !== k || o.lv >= 3) return false;
    o.lv++;
    o.g = 0.45;
  } else if (!mount(p, k, a, d, mode === "replace" && p.o[index] ? index : -1))
    return false;
  p.choices = [];
  p.timer = 0;
  if (k < 12 && [5, 10, 15].includes(p.l)) draft(p, true);
  return true;
}
export function auto(p) {
  const k = p.choices[0];
  if (k === undefined) return;
  let index = p.o.findIndex((o) => o.k === k && o.lv < 3);
  choose(p, {
    k,
    ...(nodes(p).length
      ? {}
      : index >= 0
        ? { mode: "boost", index }
        : { mode: "replace", index: 0 }),
  });
}
export function pose(p, o) {
  let a = p.a + o.a + p.spin,
    b = a + o.d,
    scale = ratio(p) * (1 + 0.22 * (o.lv - 1)) * Math.max(0.04, o.g),
    root = point(p, a, p.r * 0.88),
    len = genes[o.k].reach * scale;
  return { a, b, scale, root, len, tip: point(root, b, len) };
}
