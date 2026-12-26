// Every pair in test/parity is the same program in JavaScript and in SlangLang.
// They have to print exactly the same thing.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { run, formatError, show } = require("../runtime.js");

const dir = path.join(__dirname, "parity");
const AsyncFunction = (async () => {}).constructor;
function recorder() {
  const out = [];
  return { out, console: { log: (...a) => out.push(a.map((v) => show(v)).join(" ")) } };
}

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
  const name = path.basename(file, ".js");
  test(name.slice(3).replace(/-/g, " "), async () => {
    const js = recorder(), slang = recorder();
    await new AsyncFunction("console", fs.readFileSync(path.join(dir, file), "utf8"))(js.console);
    const source = fs.readFileSync(path.join(dir, name + ".slang"), "utf8");
    try { await run(source, { console: slang.console, file: name + ".slang" }); }
    catch (err) { assert.fail("\n" + formatError(err)); }
    assert.deepEqual(slang.out, js.out);
  });
}
