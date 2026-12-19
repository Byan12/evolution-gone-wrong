const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let p = await page(),
    s = await p.context().newCDPSession(p);
  await s.send("Performance.enable");
  await p.click("#solo");
  for (let i = 0; i < 5; i++) {
    await p.evaluate(() => {
      let w = evoWorld();
      w.p.self.hp = 0;
    });
    await p.waitForSelector("#again");
    await p.click("#again");
    await p.waitForSelector("#lv");
    await wait(450);
    await s.send("HeapProfiler.collectGarbage");
    console.log(
      i,
      (await s.send("Performance.getMetrics")).metrics
        .filter((m) =>
          ["JSHeapUsedSize", "JSEventListeners", "Nodes"].includes(m.name),
        )
        .map((m) => [m.name, m.value]),
      await p.evaluate(() => [
        evoWorld().p.self.o.length,
        evoWorld().kids.length,
        !!evoNet.room,
      ]),
    );
  }
  let a = await page(false, "http://127.0.0.1:4191/");
  let errors = [];
  a.on("pageerror", (e) => errors.push(e.message));
  await a.click("#solo");
  await a.keyboard.press("F2");
  await a.keyboard.down("d");
  await a.waitForSelector("#pick0");
  await a.click("#pick0");
  await a.click("#install");
  await a.waitForSelector("#lv");
  assert(
    await a.evaluate(
      () =>
        !window.evoNet &&
        !window.evoTools &&
        !window.evoWorld &&
        !document.querySelector("[data-lab]"),
    ),
  );
  await shot(a, "prod4");
  assert.deepEqual(errors, []);
  console.log("prod PASS");
  await a.route("**/game.js", (route) => route.abort());
  await a.reload();
  await a.waitForSelector("#boot button");
  await a.unroute("**/game.js");
  await a.click("#boot button");
  await a.waitForSelector("#solo");
  console.log("resource retry PASS");
  await a.context().setOffline(true);
  await a.click("#quick");
  await a.waitForSelector("dialog #solo", { timeout: 24000 });
  await a.click("dialog #solo");
  await a.waitForSelector("#lv");
  console.log("offline fallback PASS");
});
