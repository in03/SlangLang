const { test } = require("node:test");
const assert = require("node:assert/strict");
const { run, formatError, compile } = require("../runtime.js");
const presets = require("../playground/presets.js");
const reference = require("../playground/reference.js");

const libs = {
  dayjs: { default: () => ({ add: () => ({ format: () => "4:00 PM" }) }) },
  "lodash-es": { shuffle: (x) => x, startCase: (x) => x },
};
for (const [name, source] of Object.entries(presets)) {
  test(`playground example: ${name}`, async () => {
    const out = [];
    try { await run(source, { console: { log: (x) => out.push(x) }, load: async (n) => libs[n] }); }
    catch (err) { assert.fail("\n" + formatError(err)); }
    assert.ok(out.length > 0);
  });
}
for (const [title, rows] of reference) {
  test(`cheat sheet: ${title}`, () => {
    for (const [, slang, needs = ""] of rows) {
      const setup = needs.split(" ").filter(Boolean).map((n) => `${n} is 1\n`).join("");
      try { compile(setup + slang); }
      catch (err) { assert.fail(`${slang}\n${err.message}`); }
    }
  });
}

test("every example in the docs is real SlangLang", () => {
  const { parse } = require("../compiler.js");
  const fs = require("node:fs"), path = require("node:path");
  for (const file of ["README.md", "spec.md", "editor/vscode/README.md", "skills/slanglang/SKILL.md", "skills/slanglang/reference.md"]) {
    const text = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    for (const [, code] of text.matchAll(/```slang\n([^]*?)```/g)) {
      try { parse(code); }
      catch (err) { assert.fail(`${file}\n${code}\n${err.message}`); }
    }
  }
});
