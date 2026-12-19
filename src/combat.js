import {
  C,
  S,
  h,
  PI,
  TAU,
  dist,
  point,
  angle,
  delta,
  clamp,
  pose,
  genes,
  mass as weight,
  ratio,
  radius,
  count,
} from "./genes.js";
export const dt = 1 / 60;
export function fx(w, k, p, c = "#81ffdf", to = null, n = 0) {
  if (w.fx.length < 130)
    w.fx.push({
      owner: w.actor,
      k,
      x: p.x,
      y: p.y,
      c,
      x2: to?.x,
      y2: to?.y,
      n,
    });
}
export function push(p, a, v) {
  p.vx += C(a) * v;
  p.vy += S(a) * v;
}
export function strike(w, p, e, dmg, k = 1, force = 0, from = p) {
  if (
    e.hp <= 0 ||
    (w.team &&
      (p.off || p.hp <= 0 || p.guard > 0 || p.plan || p.choices.length))
  )
    return;
  if (e.k === 5 && e.nodes && w.en.some((v) => v.node && v.hp > 0)) return;
  if (w.global?.k === 9 && [0, 1, 12].includes(k)) dmg *= 1.5;
  if (
    e.k === 6 &&
    !(e.acid > 0) &&
    Math.abs(delta(angle(e, from) - e.a)) < 1.15
  )
    dmg *= 0.22;
  if (p.m.includes(29) && !w.child) dmg *= 0.8;
  if (e.k === 3 && Math.abs(delta(angle(e, from) - e.a)) < 1) dmg *= 0.4;
  if (e.k === 5)
    dmg *=
      e.stage === 3
        ? 1.15
        : Math.abs(delta(angle(e, from) - e.a - PI)) < 0.9
          ? 1.8
          : 0.72;
  if (w.child && p.combo.includes(3)) dmg *= 0.88;
  if (p.combo.includes(7) && p.dash > 0 && k === 12) dmg *= 1.45;
  if (p.combo.includes(6) && k === 21) dmg *= 1.25;
  dmg *= p.rage > 0 ? 1.55 : p.fed > 0 ? 1.3 : 1;
  if (e.k === 5) {
    if (w.t >= (e.window || 0)) {
      e.window = w.t + 1;
      e.total = 0;
    }
    let limit = 120 * Math.pow(w.size || Object.keys(w.p).length, 0.7);
    dmg =
      Math.min(dmg, Math.max(0, limit - e.total)) +
      Math.max(0, dmg - Math.max(0, limit - e.total)) * 0.04;
    e.total += dmg;
    if (dmg < 0.1) return;
  }
  let s = (p.stats[w.source || 0] ??= { damage: 0, kills: 0 });
  if (w.team) p.damage += Math.min(dmg, e.hp);
  s.damage += Math.min(dmg, e.hp);
  e.hp -= dmg;
  e.last = w.source || 0;
  if (e.hp <= 0) s.kills++;
  if (e.attached && dmg > 9) {
    e.attached = null;
    e.cd = 2;
  }

  e.hit = 0.15;
  e.by = p.id;
  e.ha = angle(e, from);
  if (force && e.k !== 5)
    push(e, angle(from, e), force * (w.event === 7 ? 1.65 : 1));
  fx(w, "hit", e, genes[k].color, null, Math.round(dmg));
}
export function hurt(w, p, e, dmg) {
  if (
    p.hp <= 0 ||
    p.inv > 0 ||
    p.choices.length ||
    p.plan ||
    p.guard > 0 ||
    p.off ||
    (typeof __DEV__ !== "undefined" && __DEV__ && p.god)
  )
    return;
  let dir = angle(p, e);
  for (let o of p.o)
    if (o.k === 8 && Math.abs(delta(dir - pose(p, o).b)) < 0.75 + o.lv * 0.12) {
      dmg *= o.path === 1 ? 0.08 : 0.45 - 0.08 * o.lv;
      if (o.path === 2 && e.ranged && e.hp) {
        w.source = o.id;
        strike(w, p, e, dmg * 5, 8);
        w.source = 0;
        fx(w, "arc", p, "#afffff", e);
      }
      o.pulse = 0.35;
      break;
    }
  if (p.combo.includes(5) && h(p.vx, p.vy) < 42) dmg *= 0.45;
  let absorb = Math.min(dmg, p.shield);
  p.shield -= absorb;
  dmg -= absorb;
  p.hp = Math.max(0, p.hp - dmg);
  for (let o of p.o)
    if (o.cd <= 0 && [17, 21].includes(o.k)) {
      let z = pose(p, o);
      w.source = o.id;
      if (o.k === 17) {
        let ring = p.combo.includes(5);
        spray(
          w,
          p,
          z.root,
          ring ? 18 : 5,
          17,
          18 * o.lv,
          dir,
          ring ? TAU : 1.6,
        );
      } else blast(w, p, z.root, 105 + o.lv * 15, 45 * o.lv, 21);
      o.cd = genes[o.k].cd / o.lv;
      o.pulse = 0.28;
      w.source = 0;
    }
  p.hit = 0.27;
  p.ha = dir;
  p.safe = 0;
  p.inv = 0.42;
  push(p, dir, w.event === 7 ? -320 : -170);
  fx(w, "hurt", p, "#ff426e", null, dmg);
}
export function fog(w, p, id) {
  w.z.push({ x: p.x, y: p.y, id, life: 3, r: 10 });
}
function line(t, a, b) {
  let x = b.x - a.x,
    y = b.y - a.y,
    u = clamp(((t.x - a.x) * x + (t.y - a.y) * y) / (x * x + y * y || 1), 0, 1);
  return h(t.x - a.x - x * u, t.y - a.y - y * u);
}
export function nearest(list, p, r, filter = null) {
  let best;
  for (let e of list) {
    if (e.hp <= 0 || (filter && !filter(e))) continue;
    let d = dist(p, e) - (e.r || 0);
    if (d < r) {
      r = d;
      best = e;
    }
  }
  return best;
}
function zap(w, p, src, e, n, damage) {
  if (w.team && e) p.spark = { x: e.x, y: e.y, end: w.t + 0.7 };
  let seen = [];
  while (e && n-- > 0) {
    seen.push(e);
    fx(w, "arc", src, "#72edff", e);
    strike(w, p, e, damage, 4, 0, src);
    src = e;
    e = nearest(w.en, src, 126, (t) => !seen.includes(t));
  }
}
export function drive(w, p) {
  const input = p.input;
  let x = input.x || 0,
    y = input.y || 0,
    len = h(x, y),
    target = len ? Math.atan2(y, x) : p.a;
  let mass = weight(p),
    spin = 0,
    jets = 0;
  for (let o of p.o) {
    if (o.k === 7) spin += o.lv * 3.8;
    if (o.k === 6) {
      jets += o.lv;
      if (o.lv === 3) p.cd = Math.max(0, p.cd - dt * 0.18);
    }
  }
  if (input.dash && p.cd <= 0) {
    p.cd = 2.5;
    p.dash = p.o.some((o) => o.k === 6 && o.path === 1) ? 0.41 : 0.19;
    p.inv = 0.27;
    p.vx = C(target) * 760;
    p.vy = S(target) * 760;
    fx(w, "dash", p);
  }
  input.dash = false;
  if (input.q && p.q <= 0 && p.o.length) {
    p.q = 8;
    p.rage = 2;
    fx(w, "wave", p);
    for (let o of p.o) o.cd = 0;
    for (let e of w.en) if (dist(e, p) < 170) strike(w, p, e, 18, 4, 350);
  }
  input.q = false;
  const speed =
    (215 * (count(p, 25) ? 1.35 : count(p, 24) ? 0.85 : 1)) / Math.sqrt(mass);
  if (p.dash <= 0) {
    let f = (dt * (w.event === 7 ? 3 : 7)) / mass;
    p.vx += (x * speed - p.vx) * f;
    p.vy += (y * speed - p.vy) * f;
  }
  p.w *= 1 - 3.2 * dt;
  if (len) p.a += (delta(target - p.a) * dt * 8) / mass;
  for (let o of p.o)
    if (o.k === 6) {
      let { a, b, root } = pose(p, o),
        thrust = (dt * (len ? 580 : 140) * o.lv) / mass;
      push(p, b, -thrust * (o.path === 1 ? 1.8 : 1));
      if (o.path === 2 && o.cd <= 0) {
        zone(w, p, root, 6, o);
        o.cd = 0.18;
      }
      p.w -= (dt * o.lv * 15 * (S(b - a) + 0.45 * S(o.a)) * o.g) / mass;
      if (Math.random() < 0.35)
        fx(w, "jet", root, "#5dffef", point(root, b, 50));
    }
  p.w = clamp(p.w, -4, 4);
  p.a = delta(p.a + p.w * dt);
  p.spin = delta(
    p.spin +
      clamp(
        (spin * (p.combo.includes(0) ? 2.6 : 1) * (1 + jets * 0.16)) / mass,
        0,
        12,
      ) *
        dt,
  );
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}
export function organs(w, p) {
  const rate =
      (w.global?.k === 6 ? 1.6 : 1) *
      (1 + 0.6 * (p.metabolic || 0)) *
      (p.rage > 0 ? 2 : 1),
    en = w.en;
  w.source = 0;
  special(w, p);
  const mouth = point(p, p.a, p.r);
  if (p.bite <= 0) {
    let food = nearest(
      en,
      mouth,
      26 * ratio(p),
      (e) => Math.abs(delta(angle(p, e) - p.a)) < 1.25,
    );
    if (food) {
      strike(w, p, food, 16, 1, 52);
      p.bite = 0.51 / rate;
      fx(w, "bite", mouth);
    }
  }
  for (let o of p.o) {
    w.source = o.id;
    if (!o.g) {
      let v = pose(p, { ...o, g: 1 });
      fx(w, "burst", v.root, genes[o.k].color);
      fx(
        w,
        "cut",
        v.root,
        genes[o.k].color,
        point(v.root, v.b, Math.min(90, v.len)),
      );
      o.pulse = 0.3;
    }
    o.g = Math.min(1, o.g + dt * 1.8);
    o.cd -= dt * rate * (p.brood > w.t && [10, 11].includes(o.k) ? 1.7 : 1);
    o.pulse = Math.max(0, o.pulse - dt);
    let { k, lv } = o,
      { root, b, tip, len, scale } = pose(p, o),
      g = genes[k],
      dmg = g.dmg * (1 + (lv - 1) * 0.5);
    let front = (e) => Math.abs(delta(angle(root, e) - b)) < 1.06;
    const fire = () => {
      o.cd = g.cd / (1 + (lv - 1) * 0.25);
      o.pulse = 0.28;
    };
    if (k >= 12) {
      advanced(w, p, o, root, b, len, dmg, fire);
      continue;
    }
    if (k === 0) {
      o.locks ??= {};
      if (p.age % 2 < dt)
        for (let id in o.locks) if (o.locks[id] < w.t) delete o.locks[id];
      for (let e of en) {
        if (o.locks[e.id] > w.t) continue;
        if (
          line(e, root, tip) < e.r + 6 * scale ||
          (o.prev && line(e, o.prev, tip) < e.r + 7 * scale)
        ) {
          strike(
            w,
            p,
            e,
            dmg *
              (p.dash > 0 ? 2.7 : 1 + Math.abs(p.w) * 0.15) *
              (p.combo.includes(0) ? 2 : count(p, 7) ? 1.35 : 1),
            0,
            240,
            tip,
          );
          if (o.path === 2) spray(w, p, tip, 6, 0, 10, b, TAU);
          o.locks[e.id] = w.t + g.cd / rate;
          o.pulse = 0.16;
          if (lv === 3) e.bleed = 2;
        }
      }
      if (o.prev && dist(o.prev, tip) > 4) fx(w, "cut", o.prev, g.color, tip);
      o.prev = tip;
    } else if (k === 1 || k === 2) {
      let e = nearest(en, root, len, front),
        big = p.combo.includes(2) || o.path === 1 || p.combo.includes(9);
      if (k === 2)
        for (let v of [...en, ...w.food]) {
          let d = dist(root, v);
          if (d > len * (big ? 2 : 1) || !front(v) || v.k === 5) continue;
          let r = angle(v, root),
            speed = dt * (big ? 260 : 135);
          v.x += C(r) * speed;
          v.y += S(r) * speed;
          if (
            v.hp > 0 &&
            v.r < p.r * (big ? 0.92 : 0.65) &&
            d < v.r + 27 * scale &&
            (o.cd <= 0 || big)
          ) {
            strike(w, p, v, v.elite ? 38 : 500, 2, 0, root);
            p.hp = Math.min(p.max, p.hp + 4);
            p.swallow = 0.34;
            p.eaten++;
            if (big) p.fed = 2;
            fire();
            fx(w, "bite", v);
          }
        }
      if (
        e &&
        o.cd <= 0 &&
        dist(e, root) < e.r + (k === 1 ? len : len * 0.52)
      ) {
        strike(w, p, e, dmg, k, 55, root);
        if (o.path === 2)
          for (let v of en
            .filter((v) => v !== e && front(v) && dist(root, v) < len + v.r)
            .slice(0, 3))
            strike(w, p, v, dmg, k, 45, root);
        if (lv === 3) e.bleed = 2;
        fire();
        fx(w, "bite", root);
      }
    } else if (k === 3) {
      let e =
        nearest(en, root, g.reach * scale, front) ||
        nearest(w.food, root, g.reach * scale, front);
      if (e && o.cd <= 0) {
        if (w.team && e.hp) p.grab = { id: e.id, end: w.t + 0.5 };
        o.tx = e.x;
        o.ty = e.y;
        o.hold = (o.hold || 0) + dt;
        if (o.hold > 0.18) {
          if (e.k !== 5) {
            if (o.path === 1) e.stun = 0.5;
            e.x += (root.x - e.x) * dt * (o.path === 1 ? 11 : 5);
            e.y += (root.y - e.y) * dt * (o.path === 1 ? 11 : 5);
          }
          if (o.hold > 0.48 || dist(e, root) < 30) {
            if (e.hp) {
              strike(w, p, e, dmg, 3, 0, root);
              if (p.combo.includes(1))
                zap(
                  w,
                  p,
                  e,
                  nearest(en, e, 175, (v) => v !== e),
                  3,
                  22,
                );
            }
            fire();
            fx(w, "grab", root);
            o.hold = 0;
          }
        }
      } else {
        o.hold = 0;
        o.tx = null;
      }
    } else if (k === 4 && o.cd <= 0) {
      let e = nearest(en, root, len);
      if (e) {
        if (o.path === 2) {
          if (w.team) p.spark = { ...root, end: w.t + 0.7 };
          fx(w, "wave", root, g.color);
          for (let v of en)
            if (dist(v, root) < len) {
              v.stun = 0.72;
              strike(w, p, v, dmg, k, 40, root);
            }
        } else
          zap(
            w,
            p,
            root,
            e,
            o.path === 1 ? 9 : p.combo.includes(1) ? 5 : lv,
            dmg,
          );
        fire();
      }
    } else if (k === 5 && o.cd <= 0) {
      let e = nearest(en, root, len);
      if (e) {
        let dir = angle(root, e);
        shoot(w, p, root, dir, k, dmg, o);
        fire();
        fx(w, "toxin", root, g.color);
      }
    } else if (k === 9) {
      heal(p, dt * dmg * (p.safe > 3 ? 2.5 : 1));
      if (lv === 3 && p.safe > 4)
        p.shield = Math.min(Math.max(10, p.shield), p.shield + dt);
    } else if (
      (k === 10 || k === 11) &&
      o.cd <= 0 &&
      w.kids.filter((v) => v.id === p.id).length < cap(p) &&
      w.kids.length < 64
    ) {
      w.kids.push({
        ...tip,
        a: b,
        id: p.id,
        hp: p.brood > w.t ? 56 : o.path === 1 ? 66 : 28,
        source: o.id,
        path: o.path,
        egg: k === 11 ? (count(p, 29) || w.event === 6 ? 0.55 : 1.7) : 0,
        life: 13,
        cd: 0,
        k,
        lv,
        color: genes[p.o[0].k].color,
        attack:
          p.o.find((v) => v.parent === o.id)?.k ??
          p.o.find((v) => v.k < 6)?.k ??
          1,
      });
      fire();
      p.born = (p.born || 0) + 1;
      o.cd *=
        (count(p, 29) ? 0.55 : 1) *
        (w.event === 6 ? 0.5 : 1) *
        (o.path === 1 ? 1.4 : o.path === 2 ? 0.32 : 1);
      fx(w, "spawn", tip, g.color);
    }
  }
}

const cap = (p) =>
  p.m.includes(29) ? 16 : p.o.some((o) => o.k === 10 && o.path === 2) ? 13 : 8;
function shoot(w, p, v, a, k, dmg, o = {}, pierce = 0) {
  if (w.b.length < 150)
    w.b.push({
      x: v.x,
      y: v.y,
      a,
      k,
      dmg,
      id: p.id,
      source: o.id || w.source,
      path: o.path,
      life: k === 15 ? 3 : 1.45,
      pierce,
      hits: [],
    });
}
function spray(w, p, v, n, k, dmg, b, arc) {
  for (let j = 0; j < n; j++)
    shoot(w, p, v, b + arc * ((j + 0.5) / n - 0.5), k, dmg);
}
function zone(w, p, v, k, o) {
  w.z.push({
    x: v.x,
    y: v.y,
    id: p.id,
    source: o.id,
    k,
    r: 12,
    life: k === 18 ? 2.2 : 3,
    path: o.path,
    lv: o.lv || 1,
  });
}
function blast(w, p, v, r, dmg, k) {
  if (w.team && k === 21) p.pop = { x: v.x, y: v.y, end: w.t + 0.35 };
  if ((w.blasts || 0) >= 5) return;
  w.blasts = (w.blasts || 0) + 1;
  fx(w, "wave", v, genes[k].color);
  for (let e of w.en) if (dist(v, e) < e.r + r) strike(w, p, e, dmg, k, 220, v);
}
function heal(p, n) {
  if (p.combo.includes(13))
    p.shield = Math.min(p.max * 0.3, p.shield + Math.max(0, p.hp + n - p.max));
  p.hp = Math.min(p.max, p.hp + n);
}
function field(w, p, v, r, strong) {
  for (let e of [...w.food, ...w.en]) {
    let d = dist(v, e);
    if (d > r || d < 4) continue;
    let a = angle(e, v) + (strong ? 0.58 : 0),
      speed =
        dt * (strong ? 400 : 225) * (e.k === 5 ? 0.035 : e.r > 30 ? 0.4 : 1);
    e.x += C(a) * speed;
    e.y += S(a) * speed;
  }
}
function special(w, p) {
  if (p.combo.includes(13)) {
    p.shield = Math.max(0, p.shield - dt);
    heal(p, dt * 6);
  }
  if (p.combo.includes(14)) {
    field(w, p, p, 460, true);
    if (p.age >= (p.devour || 0)) {
      p.devour = p.age + 4;
      fx(w, "wave", p, "#d890ff");
      for (let e of w.en)
        if (dist(e, p) < 265)
          strike(w, p, e, e.elite || e.k === 5 ? 32 : 165, 2);
    }
  }
  if (p.combo.includes(12) && p.age >= (p.fear || 0)) {
    p.fear = p.age + 5;
    fx(w, "wave", p, "#bc75ff");
    for (let e of w.en)
      if (e.k !== 5 && !e.elite && dist(p, e) < 380) {
        e.fear = 2;
        strike(w, p, e, 22, 3);
      }
  }
  if (p.combo.includes(7) && p.dash && p.age >= (p.slice || 0)) {
    p.slice = p.age + 0.08;
    for (let e of w.en)
      if (dist(e, p) < e.r + p.r + 80) {
        strike(w, p, e, 60, 12, 80);
        if (e.hp <= 0) p.cd = Math.max(0, p.cd - 0.6);
      }
    fx(w, "wave", p, "#ff7466");
  }
  if (p.combo.includes(8) && p.age >= (p.plant || 0) && w.kids.length < 64) {
    p.plant = p.age + 4;
    w.kids.push({
      ...point(p, p.age, 72),
      plant: true,
      id: p.id,
      source: p.o.find((o) => o.k === 15).id,
      attack: 15,
      hp: 30,
      life: 14,
      cd: 0,
      lv: 1,
      a: 0,
      egg: 0,
      color: "#aaff62",
    });
  }
}
function advanced(w, p, o, root, b, len, dmg, fire) {
  let { k, lv } = o;
  if (k === 19 && p.light) {
    let n = dt * Math.max(0.12, 1 - h(p.vx, p.vy) / 250) * lv;
    heal(p, n * 1.8);
    p.sun ??= 0;
    if (lv === 3 && h(p.vx, p.vy) < 30)
      p.shield = Math.min(Math.max(p.shield, 12), p.shield + dt);
    if (p.sun < 55) {
      p.xp += n * 0.55;
      p.sun += n * 0.55;
    }
    return;
  }
  if (k === 22 && lv === 3)
    for (let v of p.o) if (v.parent === o.id) v.cd -= dt * 0.22;
  if (o.cd > 0 || [17, 21, 22, 19].includes(k)) return;
  if (k === 18) {
    if (lv === 3 || h(p.vx, p.vy) > 24) {
      zone(w, p, root, k, o);
      fire();
    }
    return;
  }
  if (k === 23) {
    let v = point(root, b, len * 0.49);
    field(w, p, v, len, p.combo.includes(9));
    if (w.team) p.pull = { ...v, end: w.t + 0.6 };
    o.active = (o.active || 0) + dt;
    if (lv === 3)
      for (let e of w.en)
        if (e.k !== 5 && dist(v, e) < len * 0.5) e.slow = 0.42;
    if (o.active >= 0.93) {
      o.active = 0;
      fire();
      blast(w, p, v, len * 0.65, dmg, k);
    }
    return;
  }
  if (k === 12) {
    let n = 0;
    for (let e of w.en)
      if (
        dist(root, e) < len + e.r &&
        Math.abs(delta(angle(root, e) - b)) < (lv === 3 ? 1.85 : 1.16)
      ) {
        strike(w, p, e, dmg, k, 145, root);
        n++;
      }
    if (n) {
      fire();
      fx(
        w,
        "cut",
        point(root, b - 1, len),
        genes[k].color,
        point(root, b + 1, len),
      );
      if (n >= 2 && p.combo.includes(4)) {
        heal(p, 4 * n);
        fx(w, "arc", root, "#ff5471", p);
      }
    }
    return;
  }
  let e = nearest(w.en, root, len, k === 20 ? (e) => !e.mark : null);
  if (!e) {
    o.link = null;
    return;
  }
  fire();
  o.aim = angle(root, e);
  if (k === 16) {
    if (lv === 3) e.slow = 0.42;
    o.link = { x: e.x, y: e.y };
    strike(w, p, e, dmg, k, 0, root);
    heal(p, dmg * 0.19);
    return;
  }
  if ((k === 14 || k === 15) && lv === 3)
    shoot(w, p, root, o.aim + 0.3, k, dmg * 0.55, o);
  if (k === 13 && lv === 3)
    for (let a of [-0.17, 0.17]) shoot(w, p, root, o.aim + a, k, dmg, o, 1);
  shoot(w, p, root, o.aim, k, dmg, o, k === 13 ? lv - 1 : 0);
}
export function companions(w) {
  for (let v of w.b) {
    let p = w.p[v.id];
    w.source = v.source;
    v.life -= dt;
    if (v.k === 15) {
      let target = nearest(w.en, v, 380);
      if (target)
        v.a +=
          clamp(delta(angle(v, target) - v.a), -0.09, 0.09) +
          0.033 * S(v.life * 11);
    }
    let speed = v.k === 15 ? 165 : v.k === 13 ? 580 : 355;
    v.x += C(v.a) * dt * speed;
    v.y += S(v.a) * dt * speed;
    let e = nearest(w.en, v, 8, (e) => !v.hits.includes(e.id));
    if (e || v.life <= 0) {
      if (e) {
        if (v.k === 20 && !e.elite && e.k !== 5) {
          e.mark = p.id;
          e.chance =
            0.42 + 0.11 * (p.o.find((o) => o.id === v.source)?.lv || 1);
        }
        if (v.k === 14) e.acid = 3;
        if (v.k !== 15)
          strike(w, p, e, v.dmg * (v.k === 14 && e.k === 6 ? 2 : 1), v.k, 0, v);
        v.hits.push(e.id);
      }
      if (v.k === 15) blast(w, p, v, 85, v.dmg, 15);
      if ([5, 14].includes(v.k))
        zone(w, p, v, v.k, { id: v.source, path: v.path });
      if (v.pierce-- <= 0) v.life = 0;
    }
  }
  w.b = w.b.filter((v) => v.life > 0);
  for (let z of w.z) {
    z.life -= dt;
    z.r = Math.min(
      z.k === 18 ? 36 + z.lv * 6 : z.k === 6 ? 40 : 84,
      z.r + dt * 68,
    );
    if (z.id) {
      let p = w.p[z.id];
      w.source = z.source;
      if ((z.tick -= dt) > 0) continue;
      z.tick = 0.25;
      for (let e of w.en)
        if (dist(e, z) < z.r + e.r) {
          if (z.k === 14) e.acid = 2;
          if (z.k === 18 || z.path === 1) e.slow = 1;
          if (z.k === 18 && !p.combo.includes(11)) continue;
          if (z.k === 18 && Math.random() < 0.25) fx(w, "arc", z, "#99ffff", e);
          if (z.path === 2) e.stack = Math.min(3, (e.stack || 0) + 1);
          strike(
            w,
            p,
            e,
            z.path === 2 ? 5 * e.stack : z.k === 18 ? 3 : 4,
            z.k ?? 5,
            0,
            z,
          );
        }
    } else
      for (let p of Object.values(w.p))
        if (dist(p, z) < z.r + p.r) hurt(w, p, z, 6);
  }
  w.z = w.z.filter((z) => z.life > 0).slice(-48);
  w.child = true;
  for (let v of w.kids) {
    v.life -= dt;
    v.egg -= dt;
    v.cd -= dt;
    if (v.egg > 0) continue;
    let p = w.p[v.id],
      e = nearest(w.en, v, 450),
      goal = e || p;
    w.source = v.source;
    v.a = angle(v, goal);
    let suicide = p.combo.includes(6) && !v.plant;
    if (!v.plant && dist(v, goal) > 14 + goal.r) {
      let s = dt * (suicide ? 295 : 185);
      v.x += C(v.a) * s;
      v.y += S(v.a) * s;
    }
    if (
      e &&
      dist(e, v) <
        e.r +
          (suicide
            ? 24
            : [5, 13, 14, 15, 20].includes(v.attack)
              ? 305
              : v.attack === 4
                ? 135
                : 26) &&
      v.cd <= 0
    ) {
      v.cd = v.plant ? 1.65 : 0.64;
      v.hp -= v.plant ? 0 : 6;
      let dmg = 11 * v.lv * (v.path === 1 ? 2.3 : v.path === 2 ? 0.65 : 1);
      if (suicide) v.hp = 0;
      else if (v.attack === 4) zap(w, p, v, e, v.path === 1 ? 4 : 2, dmg);
      else if ([5, 13, 14, 15, 20].includes(v.attack))
        shoot(w, p, v, v.a, v.attack, dmg);
      else {
        strike(w, p, e, dmg, v.attack, 20, v);
        if (v.attack === 16) heal(p, 1);
        if (v.attack === 12) blast(w, p, v, 60, dmg * 0.45, 12);
      }
      if (p.combo.includes(3)) e.bleed = 2;
    }
    if (v.hp <= 0 || v.life <= 0) {
      if (p.combo.includes(3)) {
        fog(w, v, v.id);
        w.z.at(-1).source = v.source;
      }
      if (count(p, 21)) {
        blast(w, p, v, 115, 60, 21);
        if (suicide && !v.chain && w.blasts < 5) {
          let next = w.kids.find(
            (a) => a !== v && a.id === v.id && a.hp > 0 && dist(v, a) < 74,
          );
          if (next) {
            next.chain = true;
            next.hp = 0;
          }
        }
      }
      fx(w, "burst", v, v.color);
    }
  }
  w.child = false;
  w.source = 0;
  w.kids = w.kids.filter((v) => v.hp > 0 && v.life > 0);
}
