import http from "node:http";
import fs from "node:fs";
const prod = process.argv[2] === "prod",
  port = prod ? 4191 : 4190;
const mime = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  svg: "image/svg+xml",
  png: "image/png",
  webmanifest: "application/manifest+json",
  mp4: "video/mp4",
  zip: "application/zip",
};
http
  .createServer((req, res) => {
    const f = req.url.split("?")[0].slice(1) || "index.html",
      type = mime[f.split(".").pop()];
    const path =
      !prod && /^(shots\/[\w-]+\.(?:png|mp4)|Evolution.zip)$/.test(f)
        ? f
        : (prod ? "dist/" : ".dev/") + f;
    if (
      !/^(shots\/)?[\w-]+\.[a-z0-9]+$/.test(f) ||
      !type ||
      !fs.existsSync(path)
    )
      return res.writeHead(404).end();
    const size = fs.statSync(path).size,
      match =
        type === "video/mp4" &&
        /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    const start = match ? Number(match[1]) : 0,
      end = match && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
    if (start > end)
      return res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
    res.writeHead(match ? 206 : 200, {
      "Content-Type": type,
      "Cache-Control": "no-store",
      "Content-Length": end - start + 1,
      ...(type === "video/mp4" ? { "Accept-Ranges": "bytes" } : {}),
      ...(match
        ? { "Content-Range": "bytes " + start + "-" + end + "/" + size }
        : {}),
    });
    if (req.method === "HEAD") return res.end();
    const stream = fs.createReadStream(path, { start, end });
    res.on("close", () => stream.destroy());
    stream.pipe(res);
  })
  .listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
