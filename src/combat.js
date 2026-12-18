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
  ratio,
  radius,
  count,
} from "./genes.js";
export const dt = 1 / 60;
export function fx(w, k, p, c = "#81ffdf", to = null, n = 0) {
  if (w.fx.length < 130)
    w.fx.push({ k, x: p.x, y: p.y, c, x2: to?.x, y2: to?.y, n });
}
export function push(p, a, v) {
  p.vx += C(a) * v;
  p.vy += S(a) * v;
}
export function strike(w, p, e, dmg, k = 1, force = 0, from = p) {
  if (e.hp <= 0) return;
  if (e.k === 3 && Math.abs(delta(angle(e, from) - e.a)) < 1) dmg *= 0.4;
  if (e.k === 5)
    dmg *= Math.abs(delta(angle(e, from) - e.a - PI)) < 0.9 ? 1.8 : 0.72;
  dmg *= p.rage > 0 ? 1.55 : p.fed > 0 ? 1.3 : 1;
  e.hp -= dmg;
  e.hit = 0.15;
  e.by = p.id;
  e.ha = angle(e, from);
  if (force && e.k !== 5) push(e, angle(p, e), force);
  fx(w, "hit", e, genes[k].color, null, Math.round(dmg));
}
export function hurt(w, p, e, dmg) {
  if (
    p.hp <= 0 ||
    p.inv > 0 ||
    p.choices.length ||
    (typeof __DEV__ !== "undefined" && __DEV__ && p.god)
  )
    return;
  let dir = angle(p, e);
  for (let o of p.o)
    if (
      o.k === 8 &&
      Math.abs(delta(dir - p.a - o.a - p.spin)) < 0.75 + o.lv * 0.12
    ) {
      dmg *= 0.45 - 0.08 * o.lv;
      o.pulse = 0.35;
      break;
    }
  p.hp = Math.max(0, p.hp - dmg);
  p.hit = 0.27;
  p.ha = dir;
  p.safe = 0;
  p.inv = 0.42;
  push(p, dir, -170);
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
  let seen = [];
  while (e && n-- > 0) {
    seen.push(e);
    fx(w, "arc", src, "#72edff", e);
    strike(w, p, e, damage, 4);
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
  let mass = 1,
    spin = 0,
    jets = 0;
  for (let o of p.o) {
    mass += genes[o.k].mass * 0.042;
    if (o.k === 7) spin += o.lv * 3.8;
    if (o.k === 6) jets += o.lv;
  }
  if (input.dash && p.cd <= 0) {
    p.cd = 2.5;
    p.dash = 0.19;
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
    (215 * (count(p, 13) ? 1.35 : count(p, 12) ? 0.85 : 1)) / Math.sqrt(mass);
  if (p.dash <= 0) {
    let f = (dt * 7) / mass;
    p.vx += (x * speed - p.vx) * f;
    p.vy += (y * speed - p.vy) * f;
  }
  p.w *= 1 - 3.2 * dt;
  if (len) p.a += (delta(target - p.a) * dt * 8) / mass;
  for (let o of p.o)
    if (o.k === 6) {
      let { a, b, root } = pose(p, o),
        thrust = (dt * (len ? 580 : 140) * o.lv) / mass;
      push(p, b, -thrust);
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
  const rate = (1 + 0.6 * (p.metabolic || 0)) * (p.rage > 0 ? 2 : 1),
    en = w.en;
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
    o.g = Math.min(1, o.g + dt * 1.8);
    o.cd -= dt * rate;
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
          o.locks[e.id] = w.t + g.cd / rate;
          o.pulse = 0.16;
          if (lv === 3) e.bleed = 2;
        }
      }
      if (o.prev && dist(o.prev, tip) > 4) fx(w, "cut", o.prev, g.color, tip);
      o.prev = tip;
    } else if (k === 1 || k === 2) {
      let e = nearest(en, root, len, front),
        big = p.combo.includes(2);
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
            strike(w, p, v, 500, 2);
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
        if (lv === 3) e.bleed = 2;
        fire();
        fx(w, "bite", root);
      }
    } else if (k === 3) {
      let e =
        nearest(en, root, len, front) || nearest(w.food, root, len, front);
      if (e && o.cd <= 0) {
        o.tx = e.x;
        o.ty = e.y;
        o.hold = (o.hold || 0) + dt;
        if (o.hold > 0.18) {
          if (e.k !== 5) {
            e.x += (root.x - e.x) * dt * 5;
            e.y += (root.y - e.y) * dt * 5;
          }
          if (o.hold > 0.48 || dist(e, root) < 30) {
            if (e.hp) {
              strike(w, p, e, dmg, 3);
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
        zap(w, p, root, e, p.combo.includes(1) ? 5 : lv, dmg);
        fire();
      }
    } else if (k === 5 && o.cd <= 0) {
      let e = nearest(en, root, len);
      if (e) {
        let dir = angle(root, e);
        w.b.push({ ...root, a: dir, life: 1.3, id: p.id, dmg });
        fire();
        fx(w, "toxin", root, g.color);
      }
    } else if (k === 9) {
      p.hp = Math.min(p.max, p.hp + dt * dmg * (p.safe > 3 ? 2.5 : 1));
    } else if (
      k >= 10 &&
      o.cd <= 0 &&
      w.kids.filter((v) => v.id === p.id).length < 8
    ) {
      w.kids.push({
        ...tip,
        a: b,
        id: p.id,
        hp: 28,
        egg: k === 11 ? 1.7 : 0,
        life: 13,
        cd: 0,
        k,
        lv,
        color: genes[p.o[0].k].color,
        attack: p.o.find((v) => v.k < 6)?.k ?? 1,
      });
      fire();
      fx(w, "spawn", tip, g.color);
    }
  }
}
export function companions(w) {
  for (let v of w.b) {
    v.life -= dt;
    v.x += C(v.a) * dt * 345;
    v.y += S(v.a) * dt * 345;
    let e = nearest(w.en, v, 8);
    if (e || v.life <= 0) {
      if (e) strike(w, w.p[v.id], e, v.dmg, 5);
      fog(w, v, v.id);
      v.life = 0;
    }
  }
  w.b = w.b.filter((v) => v.life > 0);
  for (let z of w.z) {
    z.life -= dt;
    z.r = Math.min(84, z.r + dt * 54);
    if (z.id) {
      for (let e of w.en)
        if (dist(e, z) < z.r + e.r) {
          e.hp -= dt * 14;
          e.by = z.id;
        }
    } else
      for (let p of Object.values(w.p))
        if (dist(p, z) < z.r + p.r) hurt(w, p, z, 6);
  }
  w.z = w.z.filter((z) => z.life > 0).slice(-36);
  for (let v of w.kids) {
    v.life -= dt;
    v.egg -= dt;
    v.cd -= dt;
    if (v.egg > 0) continue;
    const p = w.p[v.id],
      e = nearest(w.en, v, 450),
      goal = e || p;
    v.a = angle(v, goal);
    if (dist(v, goal) > 14 + (goal.r || 0)) {
      v.x += C(v.a) * dt * 185;
      v.y += S(v.a) * dt * 185;
    }
    if (e && dist(e, v) < e.r + (v.attack === 4 ? 92 : 21) && v.cd <= 0) {
      v.cd = 0.64;
      v.hp -= 6;
      if (v.attack === 4) zap(w, p, v, e, 1, 10 * v.lv);
      else strike(w, p, e, 10 * v.lv, v.attack, 20, v);
      if (p.combo.includes(3)) e.bleed = 2;
    }
    if (v.hp <= 0 || v.life <= 0) {
      if (p.combo.includes(3)) fog(w, v, v.id);
      fx(w, "burst", v, v.color);
    }
  }
  w.kids = w.kids.filter((v) => v.hp > 0 && v.life > 0);
}
