require("./base.cjs")(async (page, wait) => {
  let p = await page(),
    s = await p.context().newCDPSession(p);
  await s.send("Performance.enable");
  await p.evaluate(() => document.querySelector("#solo").click());
  for (let i = 0; i < 15; i++) {
    await p.evaluate(async () => {
      const until = async (f) => {
        for (let i = 0; i < 100; i++) {
          if (f()) return;
          await new Promise(requestAnimationFrame);
        }
        throw Error("restart timeout");
      };
      await until(() => document.querySelector("#lv"));
      evoWorld().p.self.hp = 0;
      await until(() => document.querySelector("#again"));
      document.querySelector("#again").click();
      await until(() => document.querySelector("#lv"));
    });
    await wait(380);
    await s.send("HeapProfiler.collectGarbage");
    console.log(
      i + 1,
      (await s.send("Performance.getMetrics")).metrics
        .filter((m) =>
          ["JSHeapUsedSize", "JSEventListeners", "Nodes"].includes(m.name),
        )
        .map((m) => m.value),
      await p.evaluate(() => document.querySelectorAll("*").length),
    );
  }
});
