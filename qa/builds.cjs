require("./base.cjs")(async (page, wait, shot) => {
  let p = await page();
  const lab = () => p.keyboard.press("F2"),
    click = (k) => p.click('[data-lab="' + k + '"]');
  for (let i = 0; i < 4; i++) {
    await p.reload();
    await p.click("#solo");
    await p.waitForSelector("#lab");
    await lab();
    await click("god");
    await click("speed0.5");
    await click("build" + i);
    await click("swarm");
    if (i === 3) {
      await click("speed2");
      await wait(1700);
      await click("speed0.5");
    }
    await lab();
    await wait(1220);
    await shot(p, ["blender", "jelly", "maw", "plague"][i]);
    console.log(i, JSON.stringify(await p.evaluate(() => inspectEvo())));
  }
  await lab();
  await click("build1");
  await click("enemy5");
  await lab();
  await wait(1500);
  await shot(p, "boss");
});
