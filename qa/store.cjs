const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    await Promise.all(
      ["zh", "en"].map(async (lang) => {
        const p = await b.newPage({
          viewport: { width: 1440, height: 810 },
          locale: lang + "-" + (lang === "zh" ? "CN" : "US"),
          deviceScaleFactor: 1.5,
        });
        await p.goto("http://127.0.0.1:4191/");
        await p.waitForSelector("#solo");
        await p.waitForTimeout(2700);
        await p.screenshot({
          path: "shots/" + lang + "-landscape.jpg",
          quality: 93,
        });
        await p.setViewportSize({ width: 486, height: 864 });
        await p.click("#solo");
        await p.waitForSelector("#pick3", { timeout: 18000 });
        await p.mouse.move(0, 0);
        await p.waitForTimeout(450);
        await p.screenshot({
          path: "shots/" + lang + "-portrait.jpg",
          quality: 94,
        });
      }),
    );
  } finally {
    await b.close();
  }
})();
