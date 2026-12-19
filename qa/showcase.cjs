const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let a = await page(),
    errors = [];
  a.on("pageerror", (e) => errors.push(e.message));
  await a.click("#solo");
  await a.keyboard.press("F2");
  let lab = (key) => a.click('[data-lab="' + key + '"]');
  await lab("god");
  await lab("clear");
  for (let k of [22, 22, 13, 14, 15, 22, 13, 15, 19, 19, 9, 6])
    await lab("gene" + k);
  await a.keyboard.press("F2");
  await wait(1300);
  await shot(a, "tower");
  await a.keyboard.press("F2");
  let [file] = await Promise.all([a.waitForEvent("download"), lab("export")]);
  await lab("clear");
  let [pick] = await Promise.all([
    a.waitForEvent("filechooser"),
    lab("import"),
  ]);
  await pick.setFiles(await file.path());
  await a.waitForFunction(() => evoWorld().p.self.o.length === 12);
  await lab("inspect");
  await shot(a, "lab");
  await lab("clear");
  for (let i = 0; i < 24; i++) await lab("gene" + i);
  await a.keyboard.press("F2");
  await wait(500);
  assert.equal(
    await a.evaluate(() => new Set(evoWorld().p.self.o.map((o) => o.k)).size),
    24,
  );
  for (let i = 0; i < 8; i++) {
    await a.keyboard.press("F2");
    await lab("event" + i);
    await a.keyboard.press("F2");
    await wait(150);
    assert.equal(await a.evaluate(() => evoWorld().event), i);
  }
  await a.evaluate(() => {
    evoWorld().p.self.choices = [24, 25, 30];
  });
  await a.waitForSelector(".gene");
  await shot(a, "mutation");
  await a.click("#pick30");
  await a.waitForSelector("#lv");
  await a.click("#lang");
  await wait(300);
  await shot(a, "english-play");
  assert.deepEqual(errors, []);
  console.log(
    "PASS JSON file roundtrip, all 24 simultaneous, all 8 events, mutation and English HUD",
  );
});
