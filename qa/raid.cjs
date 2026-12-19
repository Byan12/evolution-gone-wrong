require("./base.cjs")(async (page, wait, shot) => {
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
    w.t = 360;
    w.when = w.more = w.next = 999;
    w.en = [];
    for (let p of Object.values(w.p)) {
      p.nextLevel = 999;
      p.inv = 999;
      evoTools.mount(p, 3, 0);
      evoTools.mount(p, 4, 1);
    }
  });
  await wait(750);
  await a.evaluate(() => {
    let w = evoWorld(),
      e = w.en.find((e) => e.k === 5);
    e.hp = e.max * 0.32;
    e.x = 160;
    e.y = 50;
  });
  await wait(1600);
  for (let p of [a, b])
    console.log(
      await p.evaluate(() => [
        evoWorld().t,
        evoWorld().en.map((v) => [v.k, v.stage, v.node]),
      ]),
    );
  await shot(a, "raid3");
});
