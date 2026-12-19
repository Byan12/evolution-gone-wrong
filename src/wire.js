import { deflateSync, inflateSync, strToU8, strFromU8 } from "fflate";
const skip = new Set([
  "rx",
  "ry",
  "ra",
  "recorded",
  "hunt",
  "flock",
  "prev",
  "input",
  "locks",
  "tx",
  "ty",
  "link",
]);
function compact(k, v) {
  if (skip.has(k)) return;
  if (typeof v === "number") return Math.round(v * 1000) / 1000;
  return v;
}
export function encode(w, events, cache, full) {
  let { food, en, p, fx, ...common } = w;
  let data = {
    ...common,
    p: {},
    fx: events
      .filter((e) =>
        ["arc", "burst", "wave", "hurt", "dash", "cut"].includes(e.k),
      )
      .slice(-10),
  };
  if (full || cache.i % 3 === 0) {
    let next = new Map(),
      rows = [];
    for (let f of food) {
      let x = Math.round(f.x),
        y = Math.round(f.y),
        pos = x * 10000 + y;
      next.set(f.id, pos);
      if (full || cache.food?.get(f.id) !== pos) rows.push([f.id, x, y, f.n]);
    }
    if (full) data.food = rows;
    else {
      data.add = rows;
      data.remove = [...cache.food.keys()].filter((id) => !next.has(id));
    }
    cache.food = next;
  }
  data.en = en.map((e) => [
    e.id,
    Math.round(e.x),
    Math.round(e.y),
    +e.a.toFixed(2),
    +e.hp.toFixed(1),
    e.hit,
    e.wind,
    e.action,
    e.r,
    e.rush,
    e.stage,
    Math.round(e.age * 10) / 10,
    e.mark,
    e.attached,
  ]);
  let extras = {};
  for (let e of en) {
    let {
      x,
      y,
      a,
      hp,
      hit,
      wind,
      action,
      r,
      rush,
      stage,
      age,
      mark,
      attached,
      ...rest
    } = e;
    if (
      full ||
      !cache.ids?.has(e.id) ||
      e.k === 5 ||
      e.node ||
      e.wind > 0 ||
      cache.i % 5 === 0
    )
      extras[e.id] = rest;
  }
  cache.ids = new Set(en.map((e) => e.id));
  data.extra = extras;
  for (let [id, q] of Object.entries(p)) {
    let { o, ...body } = q;
    if (!full && cache.i % 4 !== 0) delete body.stats;
    let structure = o.map(
      ({ id, k, lv, path, parent, slot, a, d, temp, children }) => ({
        id,
        k,
        lv,
        path,
        parent,
        slot,
        a,
        d,
        temp,
        children,
      }),
    );
    let sig = JSON.stringify(structure);
    if (full || cache[id] !== sig) body.shape = structure;
    cache[id] = sig;
    body.motion = o.map((v) => [v.g, v.pulse, v.cd, v.aim, v.hold, v.active]);
    data.p[id] = body;
  }
  let bytes = deflateSync(strToU8(JSON.stringify(data, compact)), { level: 2 });
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
export function decode(data, prev) {
  let text = atob(data),
    raw = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) raw[i] = text.charCodeAt(i);
  let w = JSON.parse(
    strFromU8(inflateSync(raw, { out: new Uint8Array(512 * 1024) })),
  );
  if (w.key !== prev?.key) prev = null;
  if (w.food) w.food = w.food.map(([id, x, y, n]) => ({ id, x, y, n }));
  else if (w.add) {
    let m = new Map(prev.food.map((v) => [v.id, v]));
    for (let id of w.remove) m.delete(id);
    for (let [id, x, y, n] of w.add) m.set(id, { id, x, y, n });
    w.food = [...m.values()];
    delete w.add;
    delete w.remove;
  } else w.food = prev.food;
  let old = new Map(prev?.en.map((e) => [e.id, e]));
  w.en = w.en.map(
    ([
      id,
      x,
      y,
      a,
      hp,
      hit,
      wind,
      action,
      r,
      rush,
      stage,
      age,
      mark,
      attached,
    ]) => {
      let rest = w.extra[id] || old.get(id);
      if (!rest) throw Error("keyframe");
      return {
        ...rest,
        id,
        x,
        y,
        a,
        hp,
        hit,
        wind,
        action,
        r,
        rush,
        stage,
        age,
        mark,
        attached,
      };
    },
  );
  delete w.extra;
  for (let q of Object.values(w.p)) {
    let last = prev?.p[q.id];
    q.stats ??= last?.stats || {};
    q.input = {};
    q.rx = last?.rx ?? q.x;
    q.ry = last?.ry ?? q.y;
    q.ra = last?.ra ?? q.a;
    q.o = (q.shape || last.o).map((o, i) => {
      let [g, pulse, cd, aim, hold, active] = q.motion[i];
      return { ...o, g, pulse, cd, aim, hold, active };
    });
    delete q.motion;
    delete q.shape;
  }
  if (prev?.fx.length) w.fx.push(...prev.fx.slice(-20));
  return w;
}
