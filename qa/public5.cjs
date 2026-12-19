const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let a = await page(),
    b = await page(),
    errors = [];
  for (let p of [a, b]) p.on("pageerror", (e) => errors.push(e.message));
  await wait(2200);
  let stop = await require("./av5.cjs")(a, "coop5");
  let t = Date.now();
  await a.click("#quick");
  await shot(a, process.argv[2] + "Search");
  await a.waitForSelector("#lv");
  console.log("first", Date.now() - t);
  await b.click("#quick");
  await b.waitForFunction(() => !!evoWorld()?.p[evoNet.me]);
  assert.equal(a.url(), b.url());
  console.log("quick real room PASS");
  await a.evaluate(() => {
    let w = evoWorld();
    w.food = [];
    w.en = [];
    w.more = w.next = 999;
    for (let [i, p] of Object.values(w.p).entries()) {
      Object.assign(p, {
        hp: 150,
        max: 150,
        inv: 999,
        x: i * 185,
        y: 0,
        l: 6,
        plan: 0,
        guard: 0,
        choices: [],
        catchup: 0,
        nextLevel: 150,
        xp: 0,
      });
      for (let k of i ? [6, 4, 13] : [3, 5, 12])
        evoTools.mount(p, k, p.o.length * 2.4).g = 1;
    }
  });
  await b.waitForSelector("[id^=link-]");
  await a.locator("[id^=link-]").first().click();
  await b.waitForFunction(
    () => evoWorld().p[evoNet.me].ask?.end > evoWorld().t,
  );
  await b.locator("[id^=link-]").first().click();
  await a.waitForFunction(() => evoWorld().links.length === 1);
  await b.click("#signals");
  await b.click("#ping6");
  await a.waitForFunction(() =>
    Object.values(evoWorld().p).some((p) => p.ping?.i === 6),
  );
  await wait(650);
  await shot(a, "link5");

  await a.evaluate(() => {
    let w = evoWorld();
    w.t = 29.95;
    w.when = 105;
    w.links[0].end = 74;
    w.cool = {};
  });
  await b.waitForSelector("[id^=trade]");

  await shot(b, "trade5");
  await b.locator("[id^=trade]").first().click();
  await a.locator("[id^=trade]").first().click();
  await a.waitForFunction(() =>
    Object.values(evoWorld().p).every((p) => p.exchanges === 1),
  );
  await a.evaluate(() => {
    let w = evoWorld();
    w.t = 43;
    w.links = [];
    w.z = [];
    w.en = [];
    let [a, b] = Object.values(w.p);
    let e = evoTools.spawn(w, 6, { x: 110, y: 0 });
    e.stun = 3;
    e.hp = e.max = 240;
    for (let p of [a, b]) for (let o of p.o) o.cd = o.k === 4 ? 0.6 : 0;
  });
  await b.waitForFunction(() => evoWorld().comboCount > 0);
  await wait(240);
  await shot(b, "toxic5");
  await wait(1150);
  console.log(await b.evaluate(() => evoNet.metrics));
  await a.evaluate(() => {
    let w = evoWorld();
    w.t = 360;
    w.when = 999;
    w.en = [];
    w.next = 999;
    for (let p of Object.values(w.p)) {
      p.choices = [];
      p.nextLevel = 500;
    }
  });
  await b.waitForFunction(() => evoWorld().boss);
  await a.evaluate(() => {
    let w = evoWorld(),
      e = w.en.find((v) => v.k === 5);
    e.hp = e.max * 0.31;
    e.x = 115;
    e.y = 85;
  });
  await b.waitForFunction(() => evoWorld().en.some((e) => e.node));
  await wait(500);

  await a.evaluate(() => {
    let w = evoWorld();
    for (let e of w.en)
      if (e.node || e.k === 5) {
        e.hp = 1;
        e.base = 30;
        e.r = 30;
        e.x = 85;
        e.y = 5;
      }
    for (let p of Object.values(w.p)) {
      p.q = 0;
      for (let o of p.o) o.cd = 0;
    }
  });
  for (let p of [a, b]) await p.keyboard.press("q");
  await stop();
  await b.waitForSelector("#photo");
  await wait(1500);
  await b.click("#skipReplay");
  await a.click("#skipReplay");
  await a.waitForSelector("#photo");
  for (let p of [a, b])
    assert.equal(await p.evaluate(() => evoWorld().result), "win");

  let [download] = await Promise.all([
    b.waitForEvent("download"),
    b.click("#saveTeam"),
  ]);
  assert.equal(download.suggestedFilename(), "ChaosTogether.png");
  await a.click("#lobby");
  await b.waitForSelector("#copy");
  console.log(
    "public link, ping, scheduled exchange, synergy, shared victory, photo and lobby PASS",
  );
  assert.deepEqual(errors, []);
});
