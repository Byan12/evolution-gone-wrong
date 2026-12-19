import assert from "node:assert/strict";
globalThis.localStorage = { evoLang: "en" };
const text = await import("../src/text.js");
let n = 0;
for (const [k, values] of Object.entries(text))
  if (typeof values === "object")
    for (const v of Object.values(values).flat()) {
      assert(
        v.split("|").length === 2 && v.split("|").every((s) => s.trim().length),
        k + " " + v,
      );
      n++;
    }
assert.equal(text.names.length, text.desc.length);
assert.equal(text.names.length, 32);
assert.equal(text.combos.length, 15);
console.log("PASS", n, "bilingual entries");
