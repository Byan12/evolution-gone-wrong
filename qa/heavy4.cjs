require("./base.cjs")(async (page, wait, shot) => {
  let p = await page();
  for (let k of [11, 4, 5, 7]) {
    await p.reload();
    await p.click("#solo");
    await p.evaluate((k) => {
      let w = evoWorld(),
        p = w.p.self;
      p.l = 20;
      p.nextLevel = 999;
      p.god = true;
      p.m = [29];
      w.t = 288;
      w.when = w.next = w.more = 999;
      w.en = [];
      for (let i = 0; i < 16; i++) {
        let o = evoTools.mount(
          p,
          k === 7 && i ? (i % 2 ? 0 : 12) : k,
          (i * Math.PI) / 8,
        );
        if (o) {
          o.g = 1;
          o.lv = 3;
        }
      }
      for (let i = 0; i < 110; i++) {
        let e = evoTools.spawn(w, i % 4, {
          x: Math.cos(i * 2.4) * (90 + 2 * i),
          y: Math.sin(i * 2.4) * (90 + 2 * i),
        });
        e.hp = e.max = 9000;
      }
    }, k);
    await wait(1900);
    await shot(p, "heavy4-" + k);
    console.log(
      k,
      await p.evaluate(async () => {
        let w = evoWorld(),
          a = [],
          t = performance.now(),
          last = t,
          peaks = [0, 0, 0];
        while (last - t < 3600) {
          let n = await new Promise(requestAnimationFrame);
          if (n > last) a.push(n - last);
          last = n;
          peaks = peaks.map((m, i) =>
            Math.max(m, [w.en.length, w.kids.length, w.z.length][i]),
          );
        }
        a.sort((a, b) => a - b);
        return [
          w.p.self.o.length,
          peaks,
          Math.round((a.length * 1000) / (last - t)),
          a[Math.floor(0.95 * a.length)],
          performance.memory.usedJSHeapSize,
        ];
      }),
    );
  }
});
