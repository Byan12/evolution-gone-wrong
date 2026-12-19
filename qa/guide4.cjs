const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let a = await page(),
    hint = async (word) => {
      await a.waitForFunction(
        (w) => document.querySelector(".hint")?.innerText.includes(w),
        word,
      );
      console.log(word, "PASS");
    };
  await a.click("#solo");
  await hint("WASD");
  await a.keyboard.down("d");
  await hint("吞噬");
  await a.keyboard.up("d");
  await a.waitForSelector("#pick3");
  await a.click("#pick3");
  await a.click("#install");
  await a.waitForFunction(() => evoWorld().p.self.kills > 0);
  console.log("hunt", await a.evaluate(() => evoWorld().t));
  await a.evaluate(() => {
    let w = evoWorld(),
      p = w.p.self;
    evoTools.spawn(w, 3, { x: p.x + 320, y: p.y });
    evoTools.mount(p, 4, 1.6);
  });
  await hint("冲刺");
  await a.keyboard.press("Space");
  await hint("还差");
  await wait(4450);
  console.log(await a.evaluate(() => localStorage.evoGuide));
  await a.reload();
  await a.click("#solo");
  await a.waitForSelector("#lv");
  await wait(240);
  assert.equal(await a.innerText(".hint"), "");
  await a.click("#pause");
  await a.click("#tutorial");
  await hint("WASD");
  await a.click("#skipGuide");
  await wait(200);
  assert.equal(await a.innerText(".hint"), "");
  await a.keyboard.press("F2");
  await a.click('[data-lab="stress"]');
  await a.keyboard.press("F2");
  await wait(1800);
  await shot(a, "swarm4");
  console.log(
    "stress",
    await a.evaluate(async () => {
      let w = evoWorld(),
        p = w.p.self,
        arr = [],
        last = performance.now(),
        start = last,
        peak = [0, 0, 0];
      while (last - start < 5000) {
        let t = await new Promise(requestAnimationFrame);
        if (t > last) arr.push(t - last);
        last = t;
        peak = peak.map((n, i) =>
          Math.max(n, [w.kids.length, w.z.length, w.en.length][i]),
        );
      }
      return [
        p.o.length,
        peak,
        arr.length / 5,
        arr.sort((a, b) => a - b)[Math.floor(arr.length * 0.95)],
        performance.memory.usedJSHeapSize,
      ];
    }),
  );
});
