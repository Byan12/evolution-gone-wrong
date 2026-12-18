require("./base.cjs")(async (page, wait, shot) => {
  for (let mobile of [false, true]) {
    let p = await page(mobile);
    if (mobile) await p.tap("#solo");
    else await p.click("#solo");
    await p.waitForSelector("#lab");
    if (mobile) {
      await p.tap("#dash");
      await wait(180);
      console.log("touch", await p.evaluate(() => inspectEvo().people[0][0]));
      await shot(p, "mobile");
    }
    const fps = () =>
      p.evaluate(
        () =>
          new Promise((resolve) => {
            let t = performance.now(),
              n = 0;
            function frame(s) {
              if (s - t < 1810) {
                n++;
                requestAnimationFrame(frame);
              } else resolve(((n * 1000) / (s - t)).toFixed(1));
            }
            requestAnimationFrame(frame);
          }),
      );
    console.log(mobile, "early", await fps());
    await p.click("#lab");
    await p.click("[data-lab=build1]");
    await p.click("[data-lab=swarm]");
    await p.click('[data-lab="speed0.5"]');
    await p.keyboard.press("F2");
    console.log(
      mobile,
      "swarm",
      await fps(),
      await p.evaluate(() => inspectEvo().en),
    );
    await p.close();
  }
  let p = await page(false, "http://127.0.0.1:4191/");
  await p.click("#solo");
  await p.keyboard.press("F2");
  await wait(300);
  console.log(
    "prod",
    await p.evaluate(() => [
      typeof window.inspectEvo,
      document.querySelectorAll("#lab,[data-lab]").length,
      document.querySelector("#lv")?.innerText,
    ]),
  );
});
