const record = require("./av5.cjs");
require("./base.cjs")(async (page, wait, shot) => {
  let p = await page();
  await p.setViewportSize({ width: 1280, height: 720 });
  let stop = await record(p, "life5");
  await wait(650);
  await p.click("#solo");
  await wait(700);
  await p.keyboard.down("d");
  await wait(2200);
  await p.keyboard.up("d");
  await p.keyboard.down("w");
  await p.waitForSelector("#pick3");
  await p.keyboard.up("w");
  await wait(690);
  await shot(p, "cards5");
  await wait(1200);
  await p.click("#pick3");
  await wait(780);
  await shot(p, "install5");
  await p.click("#rotate");
  await wait(1000);
  await p.click("#install");
  await wait(850);
  await p.keyboard.down("a");
  await p.keyboard.press("q");
  await wait(2200);
  await shot(p, "hunt5");
  await p.keyboard.up("a");
  await p.evaluate(() => {
    let w = evoWorld(),
      a = w.p.self;
    a.l = 22;
    a.hp = a.max = 330;
    a.nextLevel = 999;
    a.inv = 30;
    w.t = 293;
    w.when = w.more = w.next = 999;
    w.en = [];
    for (let k of [
      7, 0, 0, 0, 4, 3, 4, 5, 13, 11, 6, 3, 12, 12, 16, 8, 14, 23, 2, 10,
    ])
      evoTools.mount(a, k, a.o.length * 2.4);
    for (let i = 0; i < 83; i++) {
      let u = i * 2.4,
        b = evoTools.spawn(w, i % 7 === 5 ? 3 : i % 5, {
          x: a.x + Math.cos(u) * (130 + i * 4),
          y: a.y + Math.sin(u) * (130 + i * 4),
        });
      b.hp = b.max = 650;
    }
  });
  await wait(2200);
  await p.keyboard.press("q");
  await wait(850);
  await shot(p, "battle5");
  await p.keyboard.down("s");
  await wait(1700);
  await p.keyboard.up("s");
  await p.evaluate(() => {
    let w = evoWorld();
    w.t = 356.8;
    w.en = w.en.slice(-22);
    w.p.self.q = 0;
  });
  await wait(4200);
  await p.keyboard.press("q");
  await wait(2300);
  await p.evaluate(() => {
    let w = evoWorld(),
      b = w.en.find((e) => e.k === 5);
    b.hp = b.max * 0.64;
    b.x = w.p.self.x + 215;
    b.y = w.p.self.y;
    b.cd = 0;
    b.phase = 4;
  });
  await wait(430);
  await shot(p, "boss5");
  await wait(2650);
  await p.evaluate(() => {
    let b = evoWorld().en.find((e) => e.k === 5);
    b.hp = b.max * 0.25;
  });
  await wait(2700);
  await p.evaluate(() => {
    let b = evoWorld().en.find((e) => e.k === 5);
    if (b) b.hp = 0;
  });
  await wait(3100);
  await stop();
});
