require("./base.cjs")(async (page, wait, shot) => {
  let a = await page();
  await a.click("#online");
  await a.click("#create");
  await a.waitForSelector("#copy");
  console.log("created", a.url());
  let b = await page(false, a.url());
  await b.waitForSelector("#copy");
  await a.waitForSelector(".players div:nth-child(2)");
  await shot(a, "lobby");
  await a.click("#start");
  await b.waitForSelector(".gene");
  await a.locator(".gene").first().click();
  await a.click("#install");
  await b.locator(".gene").last().click();
  await b.click("#rotate");
  await b.click("#install");
  await wait(650);
  await b.keyboard.down("s");
  await a.keyboard.down("a");
  await wait(450);
  await b.keyboard.up("s");
  await a.keyboard.up("a");
  await wait(600);
  await shot(a, "coop");
  for (let p of [a, b])
    console.log(JSON.stringify(await p.evaluate(() => inspectEvo())));
  await wait(14700);
  for (let p of [a, b])
    console.log(JSON.stringify(await p.evaluate(() => inspectEvo())));
});
