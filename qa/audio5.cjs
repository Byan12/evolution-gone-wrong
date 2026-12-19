const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let p = await page(false, "http://127.0.0.1:4191/");
  await p.evaluate(() => {
    const old = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (d, ...a) {
      if (d === this.context.destination) {
        window.meter = this.context.createAnalyser();
        old.call(this, meter);
      }
      return old.call(this, d, ...a);
    };
  });
  await p.click("#settings");
  const rms = async () => {
    await wait(450);
    return p.evaluate(async () => {
      let a = new Float32Array(2048),
        s = 0;
      for (let i = 0; i < 35; i++) {
        meter.getFloatTimeDomainData(a);
        for (let x of a) s += x * x;
        await new Promise((r) => setTimeout(r, 32));
      }
      return Math.sqrt(s / 35 / 2048);
    });
  };
  let normal = await rms();
  await p.click("#mute");
  let off = await rms();
  await p.click("#mute");
  await p.fill("#master", "0.2");
  let low = await rms();
  console.log({
    normal,
    off,
    low,
    state: await p.evaluate(() => meter.context.state),
  });
  assert(normal > low && low > 0 && off < 0.00001);
  await p.reload();
  await p.setViewportSize({ width: 1280, height: 720 });
  await p.click("#solo");
  await p.keyboard.press("F2");
  assert(
    await p.evaluate(
      () =>
        !window.evoWorld &&
        !window.evoNet &&
        !document.querySelector("[data-lab]") &&
        !/F2|LAB/.test(document.body.innerText),
    ),
  );
  console.log("production F2 pass");
  await p.waitForSelector("#pick3");
  await p.mouse.move(10, 50);
  await wait(550);
  await shot(p, "cards5");
});
