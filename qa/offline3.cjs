const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let a = await page(),
    errors = [];
  a.on("pageerror", (e) => errors.push(e.message));
  await a.context().setOffline(true);
  await a.click("#solo");
  await a.keyboard.down("d");
  await wait(400);
  await a.keyboard.up("d");
  await a.waitForSelector(".gene");
  await a.locator(".gene").first().click();
  await a.click("#install");
  await a.waitForSelector("#lv");
  assert(
    await a.evaluate(
      () =>
        evoWorld().p.self.o.length === 1 &&
        evoWorld().p.self.x > 10 &&
        !evoNet.room,
    ),
  );
  await shot(a, "offline3");
  console.log("18 offline solo PASS");
  await a.context().setOffline(false);
  let prod = await page(false, "http://127.0.0.1:4191/");
  await prod.click("#leader");
  await prod.waitForFunction(
    () => document.querySelector("#ranks").innerText !== "…",
  );
  console.log(
    "leader",
    await prod
      .locator("#ranks")
      .innerText()
      .then((t) => t.slice(0, 32)),
  );
  await prod.click("#close");
  assert(
    await prod.evaluate(
      () =>
        typeof evoNet === "undefined" &&
        typeof evoTools === "undefined" &&
        typeof evoWorld === "undefined",
    ),
  );
  assert.deepEqual(errors, []);
});
