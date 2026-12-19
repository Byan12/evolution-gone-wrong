require("./base.cjs")(async (page, wait, shot) => {
  for (let mobile of [false, true]) {
    let p = await page(mobile);
    await p.click("#solo");
    await p.keyboard.press("F2");
    await p.click('[data-lab="stress"]');
    await p.keyboard.press("F2");
    let stats = await p.evaluate(async () => {
      let w = evoWorld(),
        p = w.p.self,
        m = [],
        t0,
        last,
        r = {},
        sample = w.en.map((e) => ({ ...e })),
        i = 0;
      for (let v of w.en) v.hp = v.max = 20000;
      for (let o of p.o) {
        o.g = 1;
        if ([10, 11].includes(o.k)) o.cd = 0;
      }
      while (!last || last - t0 < 6500) {
        for (let o of p.o)
          if (o.k === 10 || o.k === 11) o.cd = Math.min(o.cd, 0.6);
        let t = await new Promise(requestAnimationFrame);
        t0 ??= t;
        while (w.en.length < 103) {
          let v = sample[i++ % sample.length];
          w.en.push({ ...v, id: ++w.serial, hp: 20000, max: 20000 });
        }
        while (w.food.length < 320)
          w.food.push({
            ...w.food[0],
            x: p.x + 180,
            y: p.y + Math.random() * 200,
            id: ++w.serial,
          });
        if (t - t0 > 1500) {
          m.push(t - last);
          for (let [k, v] of Object.entries({
            enemy: w.en.length,
            food: w.food.length,
            kids: w.kids.length,
            organs: p.o.length,
            fog: w.z.length,
          }))
            r[k] = Math.min(r[k] ?? Infinity, v);
        }
        last = t;
      }
      m.sort((a, b) => a - b);
      return {
        ua: navigator.userAgent,
        res: [innerWidth, innerHeight],
        avg: (1000 * m.length) / m.reduce((a, b) => a + b),
        p99: 1000 / m[Math.floor(0.99 * m.length)],
        worst: 1000 / m.at(-1),
        frames: m.length,
        min: r,
      };
    });
    console.log(JSON.stringify(stats));
    await shot(p, mobile ? "stress-phone" : "stress");
    await p.close();
  }
});
