const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  let p = await page(),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.setViewportSize({ width: 1280, height: 720 });
  await p.evaluate(() => {
    let old = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (d, ...args) {
      if (d === this.context.destination) {
        let stream = this.context.createMediaStreamDestination();
        old.call(this, stream);
        window.stashed = { ctx: this.context, rec: { stream: stream.stream } };
      }
      return old.call(this, d, ...args);
    };
    window.audioStats = null;
  });
  await p.click("#solo");
  await p.evaluate(() => {
    let rec = new MediaRecorder(stashed.rec.stream, {
        mimeType: "audio/webm;codecs=opus",
      }),
      parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    let finished = new Promise((r) => (rec.onstop = () => r(new Blob(parts))));
    liveAudio = { ctx: stashed.ctx, rec, finished, start: Date.now() };
    rec.start(500);
  });
  await p.keyboard.press("F2");
  await p.click('[data-lab="speed5"]');
  await p.keyboard.press("F2");
  await p.evaluate(() => {
    let keys = [],
      last = 0;
    window.trace = [];
    setInterval(() => {
      let w = evoWorld(),
        p = w?.p.self;
      if (!p || w.result) return;
      if (p.choices.length) {
        let k =
            [28, 24, 31, 9, 13, 11, 4, 5, 3, 19, 2, 8, 1, 15, 0, 10, 6, 7].find(
              (k) => p.choices.includes(k),
            ) ?? p.choices[0],
          index = p.o.findIndex((o) => o.k === k && !o.temp && o.lv < 3);
        trace.push([Math.round(w.t), k, p.kills]);
        evoNet.command(w, {
          type: "pick",
          k,
          index,
          mode: index >= 0 && p.l % 3 !== 0 ? "boost" : "add",
          a: p.l * 2.4,
        });
        if (p.choices[0] === k) evoNet.command(w, { type: "auto" });
      }
      let dist = (v) => Math.hypot(v.x - p.x, v.y - p.y);
      let goal = w.en.find((e) => e.k === 5) ||
        w.food.reduce((a, b) => (!a || dist(a) > dist(b) ? b : a), null) || {
          x: 0,
          y: 0,
        };
      for (let code of keys)
        window.dispatchEvent(new KeyboardEvent("keyup", { code }));
      keys = [
        goal.x - p.x > 10 ? "KeyD" : goal.x - p.x < -10 ? "KeyA" : "",
        goal.y - p.y > 10 ? "KeyS" : goal.y - p.y < -10 ? "KeyW" : "",
        "KeyQ",
      ].filter(Boolean);
      for (let code of keys)
        window.dispatchEvent(new KeyboardEvent("keydown", { code }));
    }, 48);
  });
  let snapped = false;
  for (let i = 0; i < 190; i++) {
    await wait(800);
    let s = await p.evaluate(() => {
      let w = evoWorld(),
        p = w.p.self;
      return [w.t, w.result, p.l, p.hp, p.kills, p.god];
    });
    if (i % 15 === 0 || s[1]) console.log(s);
    if (s[0] > 365 && !snapped) {
      await shot(p, "soloBoss5");
      snapped = true;
    }
    if (s[1]) {
      console.log(await p.evaluate(() => JSON.stringify(trace)));
      await p.waitForSelector("#again");
      await p.waitForSelector("#skipReplay");
      await p.click("#skipReplay");
      await shot(p, "result5");
      let stop = await require("./av5.cjs")(p, "history5");
      await p.click("#playHistory");
      await wait(4200);
      await shot(p, "history5");
      console.log("stages", await p.locator("#stages button").count());
      await wait(5950);
      await stop();
      await p.click("#playHistory");
      await p.click("#stage-1");
      let [file] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#compare"),
      ]);
      await file.saveAs("shots/comparison5.png");
      await p.click("#skipReplay");
      await p.click("#again");
      await p.waitForSelector("#lv");
      console.log("restart PASS");
      break;
    }
  }
  assert.deepEqual(errors, []);
});
