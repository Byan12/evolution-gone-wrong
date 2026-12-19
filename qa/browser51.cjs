const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({
    channel: "msedge",
    headless: !process.argv.includes("window"),
    args: process.argv.includes("soft") ? ["--disable-gpu"] : [],
  });
  try {
    let p = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1.5,
      locale: "zh-CN",
    });
    p.on("pageerror", console.error);
    await p.goto("http://127.0.0.1:4190");
    async function sample(label) {
      await p.waitForTimeout(1800);
      console.log(
        label,
        await p.evaluate(async () => {
          let canvas = document.querySelector("#sea"),
            d = [],
            last = performance.now(),
            start = last;
          while (last - start < 4200) {
            let t = await new Promise(requestAnimationFrame);
            if (t > last) d.push(t - last);
            last = t;
          }
          return [
            canvas.width,
            canvas.height,
            Math.round((1000 * d.length) / (last - start)),
            d.sort((x, y) => x - y)[Math.floor(0.95 * d.length)].toFixed(1),
            window.evoWorld()?.p.self.o.length,
          ];
        }),
      );
    }
    await sample("menu");
    await p.click("#solo");
    await p.evaluate(() => {
      let w = evoWorld(),
        a = w.p.self;
      a.inv = 99;
      a.nextLevel = 999;
      w.more = w.next = w.when = 999;
    });
    await sample("solo");
    await p.evaluate(() => {
      let w = evoWorld(),
        a = w.p.self;
      a.l = 22;
      for (let k of [
        3, 4, 5, 7, 0, 10, 11, 13, 4, 5, 0, 0, 3, 12, 12, 16, 8, 23, 2, 9,
      ])
        evoTools.mount(a, k, a.o.length * 2.4);
      for (let i = 0; i < 55; i++) {
        let e = evoTools.spawn(w, i % 4, {
          x: Math.cos(i * 2.4) * (180 + i * 5),
          y: Math.sin(i * 2.4) * (180 + i * 5),
        });
        e.max = e.hp = 20000;
      }
    });
    await sample("late");
  } finally {
    await browser.close();
  }
})();
