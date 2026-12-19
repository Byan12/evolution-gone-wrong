require("./base.cjs")(async (page, wait, shot) => {
  let p = await page(),
    s = await p.context().newCDPSession(p);
  await s.send("Performance.enable");
  await p.click("#solo");
  await p.keyboard.press("F2");
  await p.click('[data-lab="stress"]');
  await p.keyboard.press("F2");
  await p.evaluate(() => {
    let w = evoWorld();
    w.t = 32;
    w.p.self.l = 22;
    window.frames5 = [];
    let last = performance.now();
    function tick(t) {
      if (last < t) frames5.push(t - last);
      last = t;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  for (let i = 0; i < 11; i++) {
    await wait(i ? 30000 : 1100);
    await s.send("HeapProfiler.collectGarbage");
    let snap = await p.evaluate(() => {
      let w = evoWorld(),
        d = frames5.splice(0).sort((a, b) => a - b);
      return [
        Math.round(w.t),
        w.result,
        w.en.length,
        w.food.length,
        w.p.self.o.length,
        Math.round((1000 * d.length) / d.reduce((a, b) => a + b)),
        +d[Math.floor(0.95 * d.length)].toFixed(1),
      ];
    });
    console.log(
      JSON.stringify([
        ...snap,
        ...(await s.send("Performance.getMetrics")).metrics
          .filter((m) => ["Nodes", "JSHeapUsedSize"].includes(m.name))
          .map((m) => m.value),
      ]),
    );
    if (i === 2) await shot(p, "soak5");
  }
});
