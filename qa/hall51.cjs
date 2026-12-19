const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  const a = await page(),
    b = await page(),
    errors = [];
  for (let p of [a, b]) p.on("pageerror", (e) => errors.push(e.message));
  await a.click("#createRoom");
  assert(!(await a.isChecked("#opt0")));
  await a.click("#create");
  await a.waitForSelector("#copy");
  const code = new URL(a.url()).searchParams.get("room");
  await b.click("#online");
  await b.waitForSelector("#refreshRooms:enabled");
  assert.equal(await b.locator('[data-code="' + code + '"]').count(), 0);
  assert.notEqual(await b.innerText("#roomCount"), "");
  console.log("live list excludes private room");
  await b.click("#publicCreate");
  assert(await b.isChecked("#opt0"));
  await b.click("#close");
  // Presentation fixture lives only in this test context. The join uses a real invite.
  let sample = {
    name: "EGW05D · 深海探险（测试）",
    isPublic: true,
    playerCount: 1,
    maxPlayers: 6,
    roomCode: code,
  };
  await b.route("**/api/v1/rooms*", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    await route.fulfill({
      json: {
        rooms: [
          sample,
          {
            ...sample,
            name: "EGW05D · 已满（测试）",
            roomCode: "SAMPLE",
            playerCount: 6,
          },
          { ...sample, isPublic: false },
          { ...sample, name: "OLD" },
        ],
      },
    });
  });
  await b.click("#online");
  await b.waitForSelector("#enterRoom0");
  assert.equal(await b.locator(".roomEntry").count(), 2);
  assert(await b.isDisabled("#enterRoom1"));
  await shot(b, "hall51");
  await b.setViewportSize({ width: 360, height: 800 });
  await shot(b, "hallMobile51");
  assert(
    await b.evaluate(
      () =>
        document.querySelector("dialog").scrollWidth <=
        document.querySelector("dialog").clientWidth,
    ),
  );
  await b.fill("#code", "TEST");
  await b.click("#refreshRooms");
  await b.waitForSelector("#refreshRooms:enabled");
  assert.equal(await b.inputValue("#code"), "TEST");
  await b.unrouteAll();
  await b.click("#enterRoom0");
  await b.waitForSelector("#ready");
  assert.equal(a.url(), b.url());
  await b.click("#ready");
  await a.click("#start");
  await b.waitForSelector("#lv");
  console.log(
    "fixture filters, mobile layout, refresh, real private join and host start PASS",
  );
  assert.deepEqual(errors, []);
});
