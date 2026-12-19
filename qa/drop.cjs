require("./base.cjs")(async (page, wait) => {
  let a = await page();
  await a.click("#createRoom");
  await a.click("#create");
  await a.waitForSelector("#copy");
  let b = await page(false, a.url());
  await b.waitForSelector("#copy");
  await a.click("#start");
  await b.waitForSelector("#lv");
  await b.evaluate(() => {
    window.statusLog = [];
    evoNet.room.onStatusChange((s) => statusLog.push(s));
    evoNet.room.ws.close();
  });
  for (let i = 0; i < 8; i++) {
    await wait(900);
    console.log(
      await b.evaluate(() => [
        window.statusLog,
        evoNet.room?.ws?.readyState,
        evoNet.connected,
        evoNet.metrics.retries,
        evoWorld()?.t,
      ]),
    );
  }
});
