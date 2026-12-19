const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let a = await page(),
    players = [a],
    errors = [];
  await a.click("#createRoom");
  await a.click("#create");
  await a.waitForSelector("#copy");
  for (let n of [2, 4, 6]) {
    for (let index = players.length; index < n; index++) {
      let p = await page(false, a.url());
      players.push(p);
      await p.waitForFunction(() => !!evoNet.room);
    }
    await a.waitForFunction((n) => evoNet.members().length === n, n);
    if (n === 2) await a.click("#start");
    const watch = setInterval(
      async () =>
        console.log(
          "watch",
          n,
          await Promise.all(
            players.map((p) =>
              p.evaluate(() => [
                evoNet.connected,
                evoNet.members().length,
                Object.keys(evoWorld()?.p || {}).length,
                evoNet.metrics.frames,
              ]),
            ),
          ),
        ),
      4500,
    );
    await Promise.all(
      players.map((p) =>
        p.waitForFunction(
          (n) => evoWorld() && Object.keys(evoWorld().p).length === n,
          n,
          { timeout: 32000 },
        ),
      ),
    );
    clearInterval(watch);
    let ids = await Promise.all(
      players.map((p) => p.evaluate(() => evoNet.me)),
    );
    assert.equal(new Set(ids).size, n);
    await a.evaluate(() => {
      let w = evoWorld();
      w.more = w.next = 9999;
      w.t = 198;
      w.nextTrade = w.nextVote = w.nextRally = 999;
      w.when = 999;
      for (let [j, p] of Object.values(w.p).entries()) {
        Object.assign(p, {
          o: [],
          l: 22,
          choices: [],
          nextLevel: 999,
          guard: 0,
          plan: 0,
          catchup: 0,
          inv: 999,
          x: j * 80,
          y: 0,
        });
        for (let k of [
          3, 4, 5, 7, 0, 10, 11, 13, 4, 5, 0, 0, 3, 12, 12, 16, 8, 23, 2, 9,
        ])
          evoTools.mount(p, k, p.o.length * 2.4);
      }
      w.en = [];
      w.food = [];
      for (let i = 0; i < 70; i++) {
        let e = evoTools.spawn(w, i % 4, {
          x: 220 + Math.cos(i * 2.4) * (120 + i * 4),
          y: Math.sin(i * 2.4) * (120 + i * 4),
        });
        e.max = e.hp = 20000;
      }
      for (let i = 0; i < 350; i++)
        evoTools.food(w, { x: Math.cos(i) * 480, y: Math.sin(i) * 480 });
    });
    await wait(2400);
    let results = await Promise.all(
      players.map(async (p) => {
        p.on("pageerror", (e) => errors.push(e.message));
        return p.evaluate(async () => {
          let m = evoNet.metrics,
            s = { ...m },
            start = performance.now(),
            last = start,
            d = [],
            rtt = [],
            w = evoWorld(),
            tick = w.frame;
          while (last - start < 16000) {
            let t = await new Promise(requestAnimationFrame);
            if (t > last) d.push(t - last);
            last = t;
            if (m.rtt) rtt.push(m.rtt);
          }
          let sec = (last - start) / 1000,
            rate = (k) => +((m[k] - s[k]) / sec).toFixed(1);
          return {
            fps: Math.round(d.length / sec),
            p95: +d
              .sort((a, b) => a - b)
              [Math.floor(0.95 * d.length)].toFixed(2),
            heap: Math.round(performance.memory.usedJSHeapSize / 1e6),
            low: Math.round(
              1000 / d.sort((a, b) => a - b)[Math.floor(0.99 * d.length)],
            ),
            up: rate("up"),
            down: rate("down"),
            rtt: rtt.length
              ? Math.round(rtt.reduce((a, b) => a + b, 0) / rtt.length)
              : null,
            hz: rate("frames"),
            input: rate("inputs"),
            ticks: evoWorld().frame - tick,
            players: Object.values(evoWorld().p).filter((p) => !p.off).length,
            retries: m.retries,
          };
        });
      }),
    );
    console.log(JSON.stringify({ n, results }));
    await shot(a, "stress5-" + n);
    assert(results.every((r) => r.players === n && r.ticks > 0));
  }
  assert.deepEqual(errors, []);
});
