const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let p = await page(true),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let sizes = [
    [1920, 1080],
    [1600, 900],
    [1366, 768],
    [1280, 720],
    [360, 800],
    [375, 812],
    [390, 844],
    [430, 932],
    [800, 360],
    [812, 375],
    [844, 390],
    [932, 430],
    [768, 1024],
    [1024, 768],
  ];
  async function check(screen) {
    for (let [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await wait(85);
      let overflow = await p.evaluate(() =>
        [...document.querySelectorAll("#ui button:not([hidden])")]
          .filter((b) => {
            let r = b.getBoundingClientRect();
            return (
              r.width &&
              (r.x < -1 ||
                r.y < -1 ||
                r.right > innerWidth + 1 ||
                r.bottom > innerHeight + 1 ||
                b.scrollWidth > b.clientWidth + 3 ||
                b.scrollHeight > b.clientHeight + 3)
            );
          })
          .map((b) => b.id),
      );
      if (overflow.length) console.log(screen, width, height, overflow);
      if (width === 360 || width === 800)
        await shot(p, "view4-" + screen + width);
    }
    console.log(screen, "14 checked");
  }
  await check("menu");
  await p.tap("#lang");
  await check("en");
  await p.tap("#settings");
  await p.selectOption("#quality", "low");
  await p.check("#mute");
  await p.locator("#master").fill("0.35");
  await p.reload();
  await p.tap("#settings");
  assert(await p.isChecked("#mute"));
  assert.equal(await p.inputValue("#quality"), "low");
  assert.equal(await p.inputValue("#master"), "0.35");
  await p.tap("#close");
  for (let [width, height] of [
    [360, 800],
    [800, 360],
  ]) {
    await p.setViewportSize({ width, height });
    await p.tap("#solo");
    await p.waitForSelector("#lv");
    let c = await p.context().newCDPSession(p),
      dispatch = (type, ...touchPoints) =>
        c.send("Input.dispatchTouchEvent", { type, touchPoints });
    let u = { x: 65, y: height - 75, id: 1 },
      r = await p.locator("#dash").boundingBox();
    await dispatch("touchStart", u);
    u.x += 75;
    await dispatch("touchMove", u);
    await dispatch("touchStart", u, { x: r.x + 25, y: r.y + 25, id: 2 });
    await wait(340);
    assert(
      await p.evaluate(
        () => evoWorld().p.self.cd > 0 && evoWorld().p.self.x > 5,
      ),
    );
    await dispatch("touchEnd");
    await p.waitForSelector("#pick3");
    if (width === 360) await check("cards");
    await p.setViewportSize({ width, height });
    await p.tap("#pick3");
    if (width === 360) await check("editor");
    await p.setViewportSize({ width, height });
    await p.tap("#rotate");
    await p.tap("#install");
    await p.waitForSelector("#q");
    await p.tap("#q");
    await wait(290);
    assert(
      await p.evaluate(
        () => evoWorld().p.self.o.length === 1 && evoWorld().p.self.q > 0,
      ),
    );
    console.log(width, "move+dash, rotate, fit and burst PASS");
    await p.reload();
  }
  assert.deepEqual(errors, []);
});
