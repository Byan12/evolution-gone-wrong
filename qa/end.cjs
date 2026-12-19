require("./base.cjs")(async (page, wait, shot) => {
  let a = await page();
  await a.click("#solo");
  await a.waitForSelector("#lab");
  await a.keyboard.press("F2");
  await a.click("[data-lab=speed5]");
  await a.click("[data-lab=god]");
  await a.click("[data-lab=build1]");
  await a.keyboard.press("F2");
  await a.evaluate(() => {
    let dir = 0;
    setInterval(() => {
      if (
        document.querySelector(".report") ||
        !window.evoWorld() ||
        window.evoWorld().result
      )
        return;
      let cards = [...document.querySelectorAll(".gene")];
      let chosen =
        [24, 4, 3, 7, 0, 5, 9, 2, 11, 10, 1, 8, 6]
          .map((i) => document.getElementById("pick" + i))
          .find(Boolean) || cards[0];
      if (chosen) chosen.click();
      document.querySelector("#install")?.click();
      if (!window.inspectEvo()) return;
      const event = (code, type = "keydown") =>
        window.dispatchEvent(new KeyboardEvent(type, { code }));
      let w = inspectEvo();
      if (w.t < 360) {
        let keys = ["KeyA", "KeyS", "KeyD", "KeyW"];
        event(keys[dir], "keyup");
        dir = Math.floor(w.t / 2) % 4;
        event(keys[dir]);
      } else
        for (let key of ["KeyA", "KeyS", "KeyD", "KeyW"]) event(key, "keyup");
      event("KeyQ");
    }, 135);
  });
  await a.waitForSelector(".report", { timeout: 165000 });
  console.log(await a.innerText(".report"));
  await shot(a, "victory");
  await a.reload();
  await a.click("#solo");
  await a.waitForSelector("#lab");
  await a.keyboard.press("F2");
  await a.click("[data-lab=enemy5]");
  await a.evaluate(() => (evoWorld().p.self.nextLevel = 9999));
  await a.click("[data-lab=speed5]");
  await a.keyboard.press("F2");
  await a.waitForSelector(".report", { timeout: 60000 });
  console.log(await a.innerText(".report"));
  await shot(a, "defeat");
});
