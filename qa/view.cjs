require("./base.cjs")(async (page, wait, shot) => {
  let a = await page();
  await a.waitForSelector("#solo");
  await wait(350);
  await shot(a, "menu");
  await a.click("#lang");
  await wait(200);
  await shot(a, "english");
  await a.click("#lang");
  let start = Date.now();
  await a.click("#solo");
  await wait(120);
  await shot(a, "cell");
  await a.waitForSelector(".gene");
  console.log("first", Date.now() - start);
  await shot(a, "cards");
  await a.locator(".gene").first().click();
  await a.waitForSelector(".editor");
  await a.keyboard.press("r");
  await shot(a, "install");
  let r = await a.locator(".editor").boundingBox();
  await a.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.5);
  await a.mouse.down();
  await a.mouse.move(r.x + r.width * 0.5, r.y + r.height * 0.75, { steps: 8 });
  await a.mouse.up();
  await a.click("#install");
  await wait(180);
  console.log(
    "installed",
    JSON.stringify(await a.evaluate(() => inspectEvo())),
  );
  await a.keyboard.down("d");
  await a.keyboard.press("Space");
  await wait(310);
  await a.keyboard.up("d");
  console.log("moved", JSON.stringify(await a.evaluate(() => inspectEvo())));
});
