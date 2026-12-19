const fs = require("fs");
module.exports = async (p, name) => {
  await p.evaluate(() => {
    if (window.liveAudio) return;
    const connect = AudioNode.prototype.connect;
    window.audioStats = { peak: 0, samples: 0, sq: 0 };
    AudioNode.prototype.connect = function (to, ...args) {
      if (to === this.context.destination && !window.liveAudio) {
        const ctx = this.context,
          output = ctx.createMediaStreamDestination(),
          meter = ctx.createAnalyser();
        connect.call(this, output);
        connect.call(this, meter);
        const rec = new MediaRecorder(output.stream, {
            mimeType: "audio/webm;codecs=opus",
          }),
          parts = [];
        rec.ondataavailable = (e) => parts.push(e.data);
        let finished = new Promise(
          (resolve) => (rec.onstop = () => resolve(new Blob(parts))),
        );
        let data = new Float32Array(2048);
        const timer = setInterval(() => {
          meter.getFloatTimeDomainData(data);
          for (let x of data) {
            audioStats.peak = Math.max(audioStats.peak, Math.abs(x));
            audioStats.samples++;
            audioStats.sq += x * x;
          }
        }, 32);
        window.liveAudio = { ctx, rec, finished, timer, start: Date.now() };
        rec.start(500);
      }
      return connect.call(this, to, ...args);
    };
  });
  let frameStart = Date.now();
  const session = await p.context().newCDPSession(p),
    frames = [];
  session.on("Page.screencastFrame", (e) => {
    session
      .send("Page.screencastFrameAck", { sessionId: e.sessionId })
      .catch(() => {});
    frames.push([e.metadata.timestamp, e.data]);
  });
  await session.send("Page.startScreencast", {
    format: "jpeg",
    quality: 86,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 2,
  });
  return async () => {
    await session.send("Page.stopScreencast");
    await session.detach();
    const { data, start, stats } = await p.evaluate(async () => {
      let { ctx, rec, finished, timer, start } = liveAudio;
      rec.stop();
      clearInterval(timer);
      let bytes = new Uint8Array(await (await finished).arrayBuffer()),
        s = "";
      for (let i = 0; i < bytes.length; i += 8192)
        s += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return {
        data: btoa(s),
        start: start / 1000,
        stats: [
          ctx.state,
          ctx.sampleRate,
          audioStats?.peak ?? null,
          audioStats ? Math.sqrt(audioStats.sq / audioStats.samples) : null,
        ],
      };
    });
    fs.writeFileSync(".dev/" + name + ".webm", Buffer.from(data, "base64"));
    let fd = fs.openSync(".dev/" + name + ".mjpg", "w"),
      i = 0;
    let capture = Math.max(start, frameStart / 1000);
    fs.writeFileSync(".dev/" + name + ".offset", String(capture - start));
    for (let t = capture; t < frames.at(-1)[0]; t += 1 / 24) {
      while (frames[i + 1]?.[0] <= t) i++;
      fs.writeSync(fd, Buffer.from(frames[i][1], "base64"));
    }
    fs.closeSync(fd);
    console.log(name, stats, frames.length, frames.at(-1)[0] - start);
  };
};
