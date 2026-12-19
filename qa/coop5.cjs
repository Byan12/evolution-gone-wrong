const assert = require("node:assert/strict");
require("./base.cjs")(async (page, wait, shot) => {
  const capture = (p, n) => shot(p, n + "v5");
  let a = await page(),
    b,
    errors = [];
  let watch = (p) => p.on("pageerror", (e) => errors.push(e.message));
  watch(a);
  let info = async (p) =>
    p?.isClosed()
      ? null
      : p?.evaluate(() => {
          let w = evoWorld();
          return [
            evoNet.me,
            evoNet.room?.isHost,
            w?.key,
            w?.t,
            w?.result,
            w &&
              Object.values(w.p).map((v) => [
                v.l,
                v.hp,
                v.off,
                v.o.map((o) => o.k),
                v.choices,
                v.plan,
              ]),
            document.body.innerText.slice(-170),
          ];
        });
  let c;
  try {
    await a.click("#createRoom");
    await a.click("#create");
    await a.waitForSelector("#copy");
    b = await page(false, a.url());
    watch(b);
    await b.waitForSelector("#copy");
    await b.click("#lang");
    await b.click("#ready");
    await a.waitForSelector(".players div:nth-child(2)");
    assert.notEqual((await info(a))[0], (await info(b))[0]);
    await capture(a, "private3");
    console.log("2 private independent PASS");
    await a.click("#start");
    await b.waitForSelector("#lv");
    await a.evaluate(() => {
      let w = evoWorld();
      w.more = w.next = 9999;
      w.food = [];
      w.en = [];
      for (let p of Object.values(w.p)) {
        p.nextLevel = 12;
        p.choices = [3, 6, 4];
        p.timer = 8;
      }
    });
    await a.click("#pick3");
    await a.click("#install");
    await b.click("#pick6");
    await b.click("#install");
    await b.waitForSelector("#lv");
    await a.keyboard.down("s");
    await b.keyboard.down("d");
    await wait(400);
    await b.keyboard.up("d");
    await a.keyboard.up("s");
    await wait(500);
    for (let p of [a, b])
      assert(
        await p.evaluate(() => {
          let [a, b] = Object.values(evoWorld().p);
          return a.o[0]?.k === 3 && b.o[0]?.k === 6 && a.y > 10 && b.x > 170;
        }),
      );
    await capture(b, "duo3");
    console.log("3 distinct builds + motion PASS");
    await a.evaluate(() => {
      let w = evoWorld(),
        [a, b] = Object.values(w.p);
      for (let p of [a, b]) {
        Object.assign(p, { x: 0, y: 0, a: 0, vx: 0, vy: 0, bite: 0, xp: 0 });
        for (let o of p.o) o.cd = 10;
      }
      a.eaten = b.eaten = 0;
      evoTools.food(w, a, 10);
    });
    await wait(500);
    for (let p of [a, b]) {
      let v = await p.evaluate(() =>
        Object.values(evoWorld().p).map((o) => [o.eaten, o.xp]),
      );
      assert.equal(v[0][0] + v[1][0], 1);
      console.log("5 single pickup", v);
    }
    await a.evaluate(() => {
      let w = evoWorld();
      for (let p of Object.values(w.p))
        Object.assign(p, { x: 0, y: 0, vx: 0, vy: 0, a: 0, bite: 0 });
      let e = evoTools.spawn(w, 2, { x: 44, y: 0 });
      e.hp = e.max = 31;
      w.fixture = e.id;
    });
    await wait(650);
    for (let p of [a, b]) {
      let s = await p.evaluate(() => {
        let w = evoWorld();
        return [
          w.en.some((e) => e.id === w.fixture),
          ...Object.values(w.p).map((v) => [v.damage, v.kills, v.eaten, v.xp]),
        ];
      });
      console.log("4/5", s);
      assert(!s[0] && s[1][0] > 0 && s[2][0] > 0 && s[1][1] + s[2][1] === 1);
    }
    await a.evaluate(() => {
      let w = evoWorld(),
        [a, b] = Object.values(w.p);
      w.food = [];
      w.en = [];
      a.xp = b.xp = 0;
      a.nextLevel = b.nextLevel = 9999;
      Object.assign(a, { x: 0, y: 0 });
      Object.assign(b, { x: 130, y: 0 });
      evoTools.mount(a, 5, 0).g = 1;
      evoTools.mount(b, 4, Math.PI).g = 1;
      let e = evoTools.spawn(w, 6, { x: 58, y: 18 });
      e.hp = e.max = 1500;
      e.stun = 10;
      b.o.find((o) => o.k === 4).cd = 0.62;
    });
    await b.waitForFunction(() => evoWorld().comboCount > 0);
    await capture(b, "toxic3");
    console.log("6 toxic storm PASS");
    await a.evaluate(() => {
      let w = evoWorld(),
        [a, b] = Object.values(w.p);
      w.en = [];
      b.x = a.x + 60;
      b.y = a.y;
      a.hp = 0;
    });
    await wait(1150);
    await capture(b, "rescue3");
    await b.waitForFunction(() => evoWorld().saved === 1);
    assert(
      await a.evaluate(() => {
        let p = evoWorld().p[evoNet.me];
        return p.hp === 50 && p.o.length === 2;
      }),
    );
    console.log("7 rescue PASS");
    await a.evaluate(() => evoTools.prompt(evoWorld(), "trade"));
    await b.waitForSelector("[id^=trade]");
    await capture(a, "exchange3");
    await a.locator("[id^=trade]").first().click();
    await b.locator("[id^=trade]").first().click();
    await a.waitForFunction(() =>
      Object.values(evoWorld().p).every(
        (p) => p.exchanges === 1 && p.o.length === 3,
      ),
    );
    console.log("8 exchange PASS");
    await a.evaluate(() => evoTools.prompt(evoWorld(), "vote"));
    await b.click("#vote0");
    await a.click("#vote0");
    await capture(b, "vote3");
    await b.waitForFunction(() => !!evoWorld().global);
    let event = await b.evaluate(() => evoWorld().global.k);
    assert.equal(event, await a.evaluate(() => evoWorld().global.k));
    console.log("9 vote PASS", event);
    await a.evaluate(() => {
      let w = evoWorld();
      evoTools.globalEvent(w, -1);
      w.t = 120;
      w.nextTrade = 180;
      w.nextVote = 180;
      w.when = 160;
      w.en = [];
      for (let p of Object.values(w.p)) {
        p.l = 10;
        p.hp = p.max = 154;
        p.inv = 200;
      }
    });
    c = await page(false, a.url());
    watch(c);
    await c.waitForSelector("#plan1");
    await capture(c, "catch3");
    await c.click("#plan1");
    await c.click("#auto");
    await wait(650);
    await c.click("#auto");
    await c.waitForFunction(() => {
      let p = evoWorld().p[evoNet.me];
      return !p.catchup && !p.plan && p.o.length === 8 && p.l === 9;
    });
    console.log("10 catchup PASS");
    await c.evaluate(() => evoNet.room.ws.close());
    await c.waitForFunction(
      () => evoNet.metrics.retries > 0 && evoNet.connected,
    );
    await wait(1200);
    assert(
      await c.evaluate(
        () =>
          evoWorld().p[evoNet.me].o.length === 8 &&
          !evoWorld().p[evoNet.me].off,
      ),
    );
    console.log("12 reconnect PASS");
    let key = (await info(a))[2];
    await a.close();
    await b.waitForFunction(
      () => evoNet.room.isHost || evoNet.members().length === 2,
    );
    await wait(900);
    let host = (await b.evaluate(() => evoNet.room.isHost)) ? b : c,
      guest = host === b ? c : b;
    await host.waitForFunction(() => evoNet.room.isHost && evoWorld().t > 122);
    assert.equal(key, (await info(guest))[2]);
    console.log("11 migration PASS");
    await host.evaluate(() => {
      let w = evoWorld();
      w.t = 360;
      w.when = 999;
      w.more = w.next = 9999;
      w.en = [];
      for (let p of Object.values(w.p)) {
        p.guard = 0;
        p.inv = 300;
        p.nextLevel = 9999;
      }
    });
    await guest.waitForFunction(() => evoWorld().boss);
    await host.evaluate(() => {
      let w = evoWorld(),
        boss = w.en.find((e) => e.k === 5);
      boss.hp = boss.max * 0.55;
      boss.x = 200;
      boss.y = 50;
    });
    await wait(700);
    await host.evaluate(() => {
      let w = evoWorld(),
        boss = w.en.find((e) => e.k === 5);
      boss.hp = boss.max * 0.32;
    });
    await wait(900);
    console.log(
      "nodes",
      await host.evaluate(() => [
        evoWorld().t,
        evoWorld().en.map((e) => [e.hp, e.stage, e.node]),
      ]),
    );
    await guest.waitForFunction(() => evoWorld().en.some((e) => e.node));
    await wait(600);
    await capture(guest, "raid3");
    await host.evaluate(() => {
      let w = evoWorld(),
        p = w.p[evoNet.me];
      for (let e of w.en) if (e.node) e.hp = 0;
      let b = w.en.find((e) => e.k === 5);
      Object.assign(b, { hp: 1, x: p.x + 50, y: p.y, total: 0 });
      p.bite = 0;
      p.a = 0;
    });
    await guest.waitForSelector("#photo");
    await host.waitForSelector("#photo");
    assert.equal((await info(guest))[4], "win");
    assert.equal((await info(host))[4], "win");
    await capture(host, "group3");
    console.log("13 victory PASS");
    await wait(1450);
    await host.click("#skipReplay");
    await host.click("#again");
    await guest.waitForSelector("#lv");
    assert(
      await guest.evaluate(
        () =>
          !evoWorld().global &&
          !evoWorld().comboCount &&
          !evoWorld().boss &&
          Object.values(evoWorld().p).every((p) => !p.o.length),
      ),
    );
    console.log("15 rematch PASS");
    await host.evaluate(() =>
      Object.values(evoWorld().p).forEach((p) => (p.hp = 0)),
    );
    await guest.waitForSelector("#photo");
    assert.equal((await info(guest))[4], "loss");
    assert.equal((await info(host))[4], "loss");
    console.log("14 loss PASS");
    console.log(
      "16 localized",
      await b.innerText(".final h2"),
      await c.innerText(".final h2"),
    );
    assert.deepEqual(errors, []);
  } catch (e) {
    console.log("errors", errors);
    console.log(
      "FAIL",
      JSON.stringify(await info(a)),
      JSON.stringify(await info(b)),
      JSON.stringify(await info(c)),
    );
    throw e;
  }
});
