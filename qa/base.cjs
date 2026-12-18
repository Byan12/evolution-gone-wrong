const { chromium } = require("playwright-core");
module.exports = async (task) => {
  let browser = await chromium.launch({
    channel: "msedge",
    args: [
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
    ],
  });
  const page = async (mobile = false, url = "http://127.0.0.1:4190/") => {
    let p = await browser.newPage({
      viewport: mobile
        ? { width: 844, height: 390 }
        : { width: 1366, height: 768 },
      locale: "zh-CN",
      isMobile: mobile,
      hasTouch: mobile,
    });
    p.on("pageerror", (e) => console.error(e.stack));
    p.on("console", (m) => {
      if (m.type() === "error") console.error(m.text().slice(0, 90));
    });
    p.setDefaultTimeout(18000);
    await p.goto(url);
    return p;
  };
  try {
    await task(
      page,
      (ms) => new Promise((r) => setTimeout(r, ms)),
      (p, name) => p.screenshot({ path: "shots/" + name + ".png" }),
    );
  } finally {
    await browser.close();
  }
};
