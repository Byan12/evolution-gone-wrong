const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait) => {
  let a = await page();
  await a.click("#createRoom");
  await a.click("#create");
  await a.waitForSelector("#copy");
  let b = await page(false, a.url());
  await b.waitForSelector("#copy");
  await a.click("#start");
  await b.waitForSelector("#lv");
  await a.evaluate(() => {
    let w = evoWorld();
    w.food = [];
    w.en = [];
    w.next = w.more = 999;
    for (let p of Object.values(w.p)) p.nextLevel = 999;
  });
  let id = await b.evaluate(() => evoNet.me);
  for (let delay of [50, 100, 200, -1]) {
    await Promise.all(
      [a, b].map((p) =>
        p.evaluate(
          (d) =>
            Object.assign(evoNet.metrics, {
              delay: Math.max(d, 0),
              jitter: d < 0,
            }),
          delay,
        ),
      ),
    );
    let x = await b.evaluate(() => evoWorld().p[evoNet.me].x);
    let dir = x > 210 ? "a" : "d";
    await b.keyboard.down(dir);
    await wait(650);
    await b.keyboard.up(dir);
    await wait(1550);
    let xs = await Promise.all(
      [a, b].map((p) => p.evaluate((id) => evoWorld().p[id].x, id)),
    );
    console.log(delay, x, xs);
    assert(Math.abs(xs[0] - x) > 30 && Math.abs(xs[0] - xs[1]) < 18);
  }
  await b.context().setOffline(true);
  await wait(2100);
  await b.context().setOffline(false);
  await b.waitForFunction(
    () => evoNet.connected && performance.now() - evoNet.metrics.last < 450,
  );
  console.log("offline resume PASS");
  await b.reload();
  await b.waitForFunction(() => evoWorld()?.p[evoNet.me]);
  console.log(
    "refresh",
    await b.evaluate((id) => [id === evoNet.me, evoWorld().t], id),
  );
  let session = await b.context().newCDPSession(b);
  await session.send("Page.setWebLifecycleState", { state: "frozen" });
  await wait(2200);
  await session.send("Page.setWebLifecycleState", { state: "active" });
  await b.waitForFunction(
    () => performance.now() - evoNet.metrics.last < 500 && evoNet.connected,
  );
  console.log("thaw PASS");
});
