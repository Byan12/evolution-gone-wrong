const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let a = await page(),
    b = await page();
  await shot(a, "menu3");
  let start = Date.now();
  await a.click("#quick");
  await wait(530);
  await shot(a, "search");
  async function get(p) {
    return p.evaluate(() => ({
      id: evoNet.me,
      room: evoNet.room?.roomCode,
      state: evoNet.settings,
      players: evoNet.members().length,
      world: evoWorld()?.t,
      me: evoWorld()?.p[evoNet.me]?.l,
      ui: document.body.innerText.slice(0, 120),
    }));
  }
  try {
    await a.waitForSelector("#lv");
    console.log("first ms", Date.now() - start, await get(a));
    await b.click("#quick");
    await wait(6000);
    console.log("after", await get(a), await get(b));
    assert.notEqual((await get(a)).id, (await get(b)).id);
    assert.equal(a.url(), b.url());
    assert((await get(b)).world > 1);
  } catch (e) {
    console.log(await get(a), await get(b));
    throw e;
  }
});
