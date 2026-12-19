const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let a = await page(),
    errors = [];
  a.on("pageerror", (e) => errors.push(e.message));
  let lab = async (...buttons) => {
    await a.keyboard.press("F2");
    for (let b of buttons) await a.click('[data-lab="' + b + '"]');
    await a.keyboard.press("F2");
  };
  let state = (fn) => a.evaluate(fn);
  await a.click("#solo");
  await lab("god", "build1", "gene22");
  await state(() => {
    let p = evoWorld().p.self;
    p.choices = [0, 13, 9];
  });
  await a.click("#pick0");
  await wait(150);
  await shot(a, "nested");
  await a.click("#install");
  await wait(400);
  assert(await state(() => evoWorld().p.self.o.at(-1).parent > 0));
  await state(() => {
    let p = evoWorld().p.self;
    p.moves = 1;
    p.choices = [0, 1, 2];
  });
  await a.click("#move");
  await a.locator("[id^=move]:is(dialog button)").last().click();
  await a.click("#rotate");
  await a.click("#install");
  await a.click("#exclude");
  await a.click("#ban1");
  await a.click("#roll");
  assert(
    await state(() => {
      let p = evoWorld().p.self;
      return (
        p.moves === 0 &&
        p.ban.includes(1) &&
        p.free === 2 &&
        !p.choices.includes(1)
      );
    }),
  );
  await state(() => {
    let p = evoWorld().p.self;
    p.o[0].lv = 3;
    p.choices = [3, 1, 4];
  });
  await a.click("#pick3");
  await a.click("#boost");
  await a.click("#up0-2");
  assert(await state(() => evoWorld().p.self.o[0].path === 2));
  for (let [i, name] of [
    "blender",
    "jelly",
    "maw",
    "plague",
    "reaper",
    "armor",
    "swarm",
    "hunter",
    "forest",
    "gravity",
    "parasite",
    "marsh",
    "ancient",
    "perpetual",
    "eater",
  ].entries()) {
    await lab("build" + i);
    await wait(730);
    assert(await a.evaluate((i) => evoWorld().p.self.combo.includes(i), i));
    await shot(a, name);
  }
  await lab(
    "clear",
    "gene22",
    "gene3",
    "gene13",
    "gene15",
    "gene13",
    "gene19",
    "event2",
    "stage3",
    "event2",
  );
  await wait(730);
  await shot(a, "ecosystem");
  await lab("build12", "enemy5");
  await wait(650);
  for (let i = 1; i <= 3; i++) {
    await a.evaluate((i) => {
      let w = evoWorld(),
        b = w.en.find((e) => e.k === 5);
      w.t = 360 + i * 16;
      b.hp = b.max * [0, 0.96, 0.67, 0.32][i];
      w.p.self.age = w.t;
      w.p.self.nextLevel = 999;
      w.p.self.choices = [];
    }, i);
    await wait(550);
    await shot(a, "boss" + i);
    console.log(
      "boss",
      await state(() => evoWorld().en.find((e) => e.k === 5).copy),
    );
  }
  await state(() => {
    let w = evoWorld();
    w.en.find((e) => e.k === 5).hp = 0;
  });
  await a.waitForSelector("#export");
  await wait(500);
  await shot(a, "archive");
  let [file] = await Promise.all([
    a.waitForEvent("download"),
    a.click("#export"),
  ]);
  console.log(file.suggestedFilename());
  await a.click("#details");
  await a.click("#close");
  await a.click("#home");
  await a.reload();
  await a.click("#codex");
  await shot(a, "codex");
  console.log(await a.innerText("dialog h2"));
  assert.deepEqual(errors, []);
  console.log("PASS");
});
