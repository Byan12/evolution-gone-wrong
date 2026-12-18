import fs from "node:fs";
import { build } from "esbuild";
const dev = process.argv[2] === "dev",
  outdir = dev ? ".dev" : "dist";
fs.mkdirSync(outdir, { recursive: true });
fs.cpSync("public", outdir, { recursive: true });
for (let f of ["index.html", "style.css"]) fs.copyFileSync(f, outdir + "/" + f);
await build({
  entryPoints: ["src/main.js"],
  outfile: outdir + "/game.js",
  bundle: true,
  minify: !dev,
  format: "esm",
  define: { __DEV__: String(dev) },
});
console.log(outdir, "ready");
if (dev) fs.copyFileSync("gallery.html", ".dev/gallery.html");
