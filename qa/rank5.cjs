require("./base.cjs")(async (page, wait, shot) => {
  let p = await page(false, "http://127.0.0.1:4191/");
  p.on("response", async (r) => {
    if (!/leaderboard|runs/.test(r.url())) return;
    let d = await r.json().catch(() => ({}));
    console.log(
      r.status(),
      r.request().method(),
      !!r.request().postData()?.includes("runToken"),
      d.accepted,
      d.flagged,
      d.rank,
    );
  });
  await wait(2400);
  await p.click("#solo");
  await p.keyboard.down("d");
  await wait(1400);
  await p.keyboard.up("d");
  for (let i = 0; i < 1020; i++) {
    if (await p.locator("#again").count()) {
      await wait(5500);
      console.log("end", await p.innerText("#score"));
      await shot(p, "rank5");
      return;
    }
    if (await p.locator(".gene").count())
      await p.locator(".gene").first().click();
    if (await p.locator("#install").count()) await p.click("#install");
    if (i % 60 === 0) console.log(i, await p.locator("#lv").allTextContents());
    await wait(500);
  }
});
