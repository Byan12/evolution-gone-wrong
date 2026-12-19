const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let a = await page(),
    b = await page(true);
  await wait(2400);
  await shot(b, "mobile3");
  let s = Date.now();
  await Promise.all([a.click("#quick"), b.tap("#quick")]);
  await Promise.all([a, b].map((p) => p.waitForFunction(() => !!evoWorld())));
  console.log("two simultaneous world times ms", Date.now() - s);
  await wait(3500);
  console.log(
    "same",
    a.url() === b.url(),
    await a.evaluate(() => evoNet.members().length),
    await b.evaluate(() => evoNet.members().length),
  );
  assert.equal(a.url(), b.url());
  assert.equal(await a.evaluate(() => evoNet.members().length), 2);
});
