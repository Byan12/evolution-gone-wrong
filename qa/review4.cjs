require("./base.cjs")(async (page) => {
  let p = await page(false, "http://127.0.0.1:4190/life.html");
  console.log(
    await p.evaluate(async () => {
      let vid = document.querySelector("video");
      vid.muted = true;
      await vid.play();
      vid.currentTime = 34;
      await new Promise((r) => (vid.onseeked = r));
      vid.pause();
      for (let el of document.querySelectorAll("#tabs button")) {
        el.click();
        await Promise.all([...document.images].map((img) => img.decode()));
      }
      return [
        vid.duration,
        vid.videoWidth,
        document.querySelectorAll("#tabs button").length,
        document.querySelectorAll("table").length,
        document.querySelectorAll("table")[0].rows.length,
        document.body.scrollWidth,
      ];
    }),
  );
  await p.setViewportSize({ width: 360, height: 800 });
  console.log(
    "mobile width",
    await p.evaluate(() => document.documentElement.scrollWidth),
  );
  await p.goto("http://127.0.0.1:4190/");
  console.log(await p.innerText("#quick"));
});
