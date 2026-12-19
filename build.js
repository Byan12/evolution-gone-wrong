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
if (dev)
  for (let [name, version, heading] of [
    ["focus", "05", "## V0.5"],
    ["chaos", "03", "## 怎样试玩"],
    ["life", "04", "## 10 · 验收"],
  ]) {
    const report = fs
      .readFileSync("V" + version + "_PROGRESS.md", "utf8")
      .split(heading)
      .at(-1)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(
        /(?:^\|.*\|\r?\n)+/gm,
        (t) =>
          '<div class="scroll"><table>' +
          t
            .trim()
            .split(/\r?\n/)
            .filter((_, i) => i !== 1)
            .map(
              (row) =>
                "<tr><td>" +
                row.slice(1, -1).split("|").join("</td><td>") +
                "</td></tr>",
            )
            .join("") +
          "</table></div>",
      )
      .replace(/^## (.*)$/gm, "<h2>$1</h2>");
    fs.writeFileSync(
      ".dev/" + name + ".html",
      fs
        .readFileSync(name + ".html", "utf8")
        .replace("<!-- report -->", () => report),
    );
  }
