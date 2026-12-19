require("./base.cjs")(async (page, wait, shot) => {
  const p = await page(true);
  await p.tap("#solo");
  await p.waitForSelector(".pad");
  let client = await p.context().newCDPSession(p);
  const send = (type, points) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], i) => ({ x, y, id: i + 1 })),
    });
  await send("touchStart", [[80, 280]]);
  await send("touchMove", [[135, 290]]);
  await wait(250);
  await send("touchStart", [
    [135, 290],
    [780, 345],
  ]);
  await wait(170);
  await send("touchEnd", []);
  console.log("motion", await p.evaluate(() => inspectEvo().people[0]));
  await p.waitForSelector(".gene");
  await p.locator(".gene").first().tap();
  await p.tap("#rotate");
  const box = await p.locator(".editor").boundingBox();
  await send("touchStart", [[422, 190]]);
  await send("touchMove", [
    [box.x + box.width * 0.25, box.y + box.height * 0.5],
  ]);
  await send("touchEnd", []);
  await wait(400);
  await p.tap("#install");
  await p.waitForSelector("#lv");
  await wait(350);
  console.log("fit", await p.evaluate(() => inspectEvo().people[0]));
  await shot(p, "touch");
});
