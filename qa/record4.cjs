module.exports = async (p, name) => {
  let session = await p.context().newCDPSession(p),
    frames = [],
    fs = require("fs");
  session.on("Page.screencastFrame", (e) => {
    session
      .send("Page.screencastFrameAck", { sessionId: e.sessionId })
      .catch(() => {});
    frames.push([e.metadata.timestamp, e.data]);
  });
  await session.send("Page.startScreencast", {
    format: "jpeg",
    quality: 84,
    maxWidth: 1280,
    maxHeight: 720,
  });
  return async () => {
    await session.send("Page.stopScreencast");
    let start = frames[0][0],
      i = 0,
      fd = fs.openSync(".dev/" + name + ".mjpg", "w");
    for (let t = start; t < frames.at(-1)[0]; t += 1 / 24) {
      while (frames[i + 1]?.[0] <= t) i++;
      fs.writeSync(fd, Buffer.from(frames[i][1], "base64"));
    }
    fs.closeSync(fd);
  };
};
