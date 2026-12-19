const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait) => {
  let a = await page();
  await a.click("#online");
  await a.click("#create");
  await a.waitForSelector("#copy");
  let b = await page(false, a.url());
  await b.waitForSelector("#copy");
  await b.click("#lang");
  await a.waitForSelector(".players div:nth-child(2)");
  await a.click("#start");
  await b.waitForSelector("#lv");
  await a.evaluate(() => {
    let w = evoWorld();
    w.upcoming = 1;
    w.when = w.t + 1;
    for (let p of Object.values(w.p)) {
      p.choices = [3, 22, 7];
      p.timer = 14;
      p.nextLevel = 1e3;
    }
  });
  await b.click("#pick3");
  await b.click("#install");
  await a.click("#pick22");
  await a.click("#install");
  await a.waitForSelector("#lv");
  await b.waitForSelector("#lv");
  await wait(900);
  await a.evaluate(() => {
    for (let p of Object.values(evoWorld().p)) {
      p.choices = [4, 12, 5];
      p.timer = 14;
    }
  });
  await b.click("#pick4");
  await b.click("#install");
  await a.click("#pick12");
  await a.click("#install");
  await b.waitForSelector("#lv");
  await a.waitForSelector("#lv");
  await wait(700);
  let read = (p) =>
    p.evaluate(() => {
      let w = evoWorld();
      return [
        w.event,
        Object.values(w.p).map((p) =>
          p.o.map((o) => [o.id, o.k, o.parent, o.children]),
        ),
      ];
    });
  let host = await read(a),
    peer = await read(b);
  assert.deepEqual(host, peer);
  assert.equal(host[0], 1);
  for (let list of host[1]) assert.equal(list[1][2], list[0][0]);
  console.log(
    "PASS",
    JSON.stringify(host),
    await a.innerText(".clock"),
    await b.innerText(".clock"),
  );
});
