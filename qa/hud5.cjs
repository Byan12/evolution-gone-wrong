const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let p = await page();
  await p.evaluate(() => {
    window.tones = [];
    let old = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (v, ...a) {
      if (v > 35) tones.push(v);
      return old.call(this, v, ...a);
    };
  });
  await p.click("#solo");
  await p.evaluate(() => {
    let w = evoWorld(),
      a = w.p.self;
    a.l = 22;
    a.inv = 50;
    a.nextLevel = 999;
    for (let k of [
      3, 4, 5, 7, 0, 10, 11, 13, 4, 5, 0, 0, 3, 12, 12, 16, 8, 23, 2, 9,
    ])
      evoTools.mount(a, k, a.o.length * 2.4);
  });
  await p.waitForSelector("#details");
  assert.equal(await p.locator("#details i").count(), 7);
  await p.click("#details");
  assert.equal(await p.locator("dialog p").count(), 20);
  console.log("7 icons and 20 entries PASS");
  await p.locator("dialog button").last().click();
  await p.evaluate(() => {
    evoWorld().t = 359.8;
    tones.length = 0;
  });
  await p.waitForFunction(() => tones.includes(36.71), null, { timeout: 6000 });
  console.log("boss bass 36.71Hz PASS");
  await p.evaluate(() => {
    evoWorld().en.find((e) => e.k === 5).hp = 0;
    tones.length = 0;
  });
  await p.waitForFunction(
    () => evoWorld().result && tones.includes(73.415),
    null,
    { timeout: 6000 },
  );
  console.log("outro bass 73.415Hz PASS");
});
