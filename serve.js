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
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
    fs.createReadStream(path).pipe(res);
  })
  .listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
