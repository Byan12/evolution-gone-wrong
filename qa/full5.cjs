const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let a = await page();
  await a.click("#createRoom");
  await a.click("#create");
  await a.waitForSelector("#copy");
  let b = await page(false, a.url());
  await b.waitForSelector("#copy");
  await a.click("#start");
  await b.waitForSelector("#lv");
  for (let p of [a, b])
    await p.evaluate(() => {
      let prev = "",
        keys = [];
      window.observed = new Set();
      window.times = {};
      setInterval(() => {
        let w = evoWorld(),
          p = w?.p[evoNet.me];
        if (!p || w.result) return;
        let e = w.prompt;
        if (w.rally) times.rally ??= w.t;
        if (w.global) times.mutation ??= w.t;
        if (e) times[e.kind] ??= w.t;
        if (e) {
          observed.add(e.id + "-" + e.kind);
          let i =
            e.kind === "vote" ? 0 : e.items.findIndex((o) => o.from !== p.id);
          if (i >= 0 && e.answers[p.id] == null)
            evoNet.command(w, { type: e.kind, i, id: e.id });
        }
        if (p.choices.length) {
          let k =
            [24, 28, 31, 4, 9, 13, 3, 2, 7, 0, 5, 11, 10, 15, 19].find((k) =>
              p.choices.includes(k),
            ) ?? p.choices[0];
          evoNet.command(w, { type: "pick", k, a: p.l * 2.4 });
          return;
        }
        let q = Object.values(w.p).find((v) => v !== p),
          boss = w.en.find((v) => v.k === 5),
          goal =
            q.hp <= 0
              ? q
              : boss || {
                  x: Math.cos(w.t * 0.35) * 190,
                  y: Math.sin(w.t * 0.35) * 190,
                };
        let next = [
          goal.x - p.x > 18 ? "KeyD" : goal.x - p.x < -18 ? "KeyA" : "",
          goal.y - p.y > 18 ? "KeyS" : goal.y - p.y < -18 ? "KeyW" : "",
          "KeyQ",
        ].filter(Boolean);
        for (let code of keys)
          window.dispatchEvent(new KeyboardEvent("keyup", { code }));
        for (let code of next)
          window.dispatchEvent(new KeyboardEvent("keydown", { code }));
        keys = next;
      }, 85);
    });
  await a.evaluate(() => (evoNet.metrics.testSpeed = 5));
  for (let j = 0; j < 120; j++) {
    await wait(1000);
    let s = await a.evaluate(() => {
      let w = evoWorld();
      return [
        Math.round(w.t),
        w.result,
        Object.values(w.p).map((p) => [
          p.l,
          Math.ceil(p.hp),
          p.exchanges,
          p.kills,
        ]),
        [...observed],
        times,
      ];
    });
    if (j % 10 === 0 || s[1]) console.log(JSON.stringify(s));
    if (s[1]) {
      await b.waitForSelector("#photo");
      assert.equal(s[1], await b.evaluate(() => evoWorld().result));
      await shot(a, "complete5");
      console.log("PASS matching results");
      return;
    }
  }
  throw Error("timeout");
});
