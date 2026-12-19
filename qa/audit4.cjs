const tag = process.argv[2] || "before";
require("./base.cjs")(async (page, wait, shot) => {
  const p = await page(),
    snap = async (n) => {
      await wait(330);
      await shot(p, tag + n);
    },
    ev = (f) => p.evaluate(f);
  await p.evaluate(() => {
    window.calls = 0;
    for (let m of ["drawImage", "fill", "stroke", "fillRect", "fillText"]) {
      let c = CanvasRenderingContext2D.prototype,
        f = c[m];
      c[m] = function (...args) {
        calls++;
        return f.apply(this, args);
      };
    }
  });
  await snap("Menu");
  await p.click("#lang");
  await snap("En");
  await p.click("#lang");
  await p.click("#solo");
  await snap("Cell");
  await p.keyboard.down("d");
  await p.waitForSelector("[id^=pick]");
  await p.keyboard.up("d");
  console.log("first", await ev(() => [evoWorld().t, evoWorld().p.self.eaten]));
  await snap("Cards");
  await p.locator("[id^=pick]").first().click();
  await snap("Install");
  await p.click("#install");
  await snap("Hunt");
  async function bench(name) {
    console.log(
      name,
      await ev(async () => {
        let w = evoWorld(),
          d = [],
          heap = () => Math.round(performance.memory.usedJSHeapSize / 1e6),
          b = heap(),
          last = performance.now(),
          start = last;
        calls = 0;
        while (last - start < 2100) {
          let t = await new Promise(requestAnimationFrame);
          if (t > last) d.push(t - last);
          last = t;
        }
        d.sort((a, b) => a - b);
        return [
          w.en.length,
          w.food.length,
          w.kids.length,
          Math.round((1000 * d.length) / (last - start)),
          d[Math.floor(d.length * 0.95)],
          Math.round(
            1000 /
              (d.slice(-Math.ceil(d.length * 0.01)).reduce((a, b) => a + b) /
                Math.ceil(d.length * 0.01)),
          ),
          Math.round(calls / d.length),
          b,
          heap(),
        ];
      }),
    );
  }
  await bench("solo");
  const lab = async (...args) => {
    await p.keyboard.press("F2");
    for (let k of args) await p.click('[data-lab="' + k + '"]');
    await p.keyboard.press("F2");
  };
  await lab("god", "build1", "stage3");
  await snap("Combo");
  for (let i of [1, 3, 6, 9, 0, 12]) {
    await lab("build" + i);
    await p.evaluate((i) => {
      let w = evoWorld(),
        a = w.p.self;
      w.en = [];
      w.t = 275;
      w.when = w.next = 999;
      a.nextLevel = 9999;
      a.choices = [];
      for (let j = 0; j < 65; j++) {
        let e = evoTools.spawn(w, j === 0 ? 6 : j % 4, {
          x: a.x + Math.cos(j * 2.4) * (110 + j * 5),
          y: a.y + Math.sin(j * 2.4) * (110 + j * 5),
        });
        e.hp = e.max = 5000;
      }
    }, i);
    await snap("Mass" + i);
    await bench("mass" + i);
  }
  await lab("enemy5");
  await ev(() => {
    let w = evoWorld();
    w.t = 370;
    let b = w.en.find((e) => e.k === 5);
    b.x = w.p.self.x + 170;
    b.y = w.p.self.y;
    b.hp = b.max * 0.3;
  });
  await snap("Boss");
  await ev(() => (evoWorld().en.find((e) => e.k === 5).hp = 0));
  await p.waitForSelector("#export");
  await snap("End");
  for (let [width, height] of [
    [844, 390],
    [360, 800],
  ]) {
    let m = await page(true);
    await m.setViewportSize({ width, height });
    await m.tap("#solo");
    await wait(600);
    await shot(m, tag + width);
    await m.close();
  }
});
