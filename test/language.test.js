const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const transpile = require("../compiler.js");
const { run, formatError, show, SlangError } = require("../runtime.js");

const root = path.join(__dirname, "..");
async function output(source, host = {}) {
  const out = [];
  await run(source, { console: { log: (...a) => out.push(a.map((v) => show(v)).join(" ")) }, ...host });
  return out.join("\n");
}
const prints = (name, source, expected) => test(name, async () => assert.equal(await output(source), expected));

// ---------------------------------------------------------------- every example has to run, not just compile
for (const file of fs.readdirSync(path.join(root, "examples")).filter((f) => f.endsWith(".slang"))) {
  test(`example ${file}`, () => {
    const r = spawnSync(process.execPath, ["bin/aussie.js", `examples/${file}`], { cwd: root, encoding: "utf8" });
    assert.equal(r.stderr, "");
    assert.equal(r.status, 0);
    const golden = path.join(__dirname, "fixtures", file.replace(".slang", ".txt"));
    if (process.env.UPDATE) fs.writeFileSync(golden, r.stdout);
    // Node and Bun lay out lists differently when they print them
    const tidy = (text) => text.replace(/['"\s]|,(?=\s*[}\]])/g, "");
    assert.equal(tidy(r.stdout), tidy(fs.readFileSync(golden, "utf8")));
  });
}

// ---------------------------------------------------------------- the bits JavaScript doesn't have
prints("word lengths", "Crikey! flamin ripper, spewin dropbear, flamin the", "6 8 3");
prints("bloody strings", 'Crikey! bloody Bruce mate, bloody You\'re an adult mate\nCrikey! bloody g\'day mate mate\nCrikey! bloody Bloody expensive mate', "Bruce You're an adult\ng'day mate\nBloody expensive");
prints("bloody list items", "x is esky: bloody meat pie, bloody beer, bloody chips mate.\nCrikey! x", '["meat pie", "beer", "chips"]');
prints("and in an esky", "x is esky: 1, 2 and 3.\nCrikey! x", "[1, 2, 3]");
prints("multi-word names", "the tasty tucker is 5\nCrikey! the tasty tucker, the_tasty_tucker", "5 5");
prints("'the' is optional", "pass the parcel, 2\n  Crikey! the parcel\nwho's got it?", "0\n1");
prints("names starting with keywords", "yeahbuddy is 1\nislands is 2\nclass is 3\nCrikey! yeahbuddy, islands, class", "1 2 3");
prints("any case", "CRIKEY! 1\nIF 5 TOPS 3\n  crikey! 2\nMAKE TRACKS.", "1\n2");
prints("comments anywhere", "x is 1 oi set it\naussie aussie aussie\nx is 2\noi oi oi\nif x is 1\noi not indented\n\n  Crikey! x", "1");
prints("blank lines in blocks", "f on the barbie\n  x is 1\n\n  serve x\n\nCrikey! howbout f", "1");
prints("legacy functions", "prep greet barbie with a and b\n  serve a plus b\nCrikey! howbout greet with 1, 2", "3");
prints("tossin", "a is esky.\ntossin a: 1, 2.\nm is tuckshop.\ntossin m:\n  food as bloody chips,\n  cost as 5\nnoice.\nCrikey! a, m", '[1, 2] { food: "chips", cost: 5 }');
prints("ditch", "a is esky: 1, 2.\nditch 9 from a.\nditch 1 from a.\nCrikey! a", "[2]");
prints("til empty", "a is esky: 1, 2.\ntil a is empty\n  Crikey! drop the first snag from a\nfully sick.", "1\n2");
prints("is nothin covers undefined", "m is tuckshop.\nCrikey! grab x from m is nothin", "true");
prints("grab from and grab at", 'm is tuckshop: pies is 5.\nk is "pies"\nx is esky: 7, 8.\ni is 0\nCrikey! grab pies from m, grab "pies" from m, grab m at k, grab 0 from x, grab x at i, grab x at (i plus 1)', "5 5 5 7 7 8");
prints("grabs inside grabs", 'rows is esky: (esky: 1, 2), (esky: 3, 4).\ny is 1\nCrikey! grab grab rows at y at 0, grab 1 from grab rows at y\ngrab grab rows at y at 0 is 9\nCrikey! rows', "3 4\n[[1, 2], [9, 4]]");
prints("slices", "x is esky: 1, 2, 3, 4.\na is 1\nthe end is 3\nCrikey! sheepshear x from a to the end, sheepshear x from 0 to 1 plus 1", "[2, 3] [1, 2]");
prints("names with 'to' in them", "add to cart on the barbie with x\n  serve x\nCrikey! howbout add to cart with 5", "5");
prints("one-line blocks", "scoffin a from esky: 1, 2, Crikey! a\npass the i, 1, Crikey! i\nif 5 tops 3, Crikey! 9", "1\n2\n0\n9");
prints("brackets sort out and", 'x is "gday"\nCrikey! (x then starts with with "g") and 5 tops 3', "true");
prints("setting a key on one line", "m is tuckshop: a is 1.\nif yeah, grab a from m is 2\nCrikey! m", "{ a: 2 }");
prints("fresh with a call in its arguments", "one on the barbie\n  serve 1\nCrikey! fresh Array with 5, howbout one", "[5, 1]");
prints("shorthand keys in a list of tuckshops", "a is 1\nb is 2\nx is esky: tuckshop: a, b, c is 3, tuckshop: a.\nCrikey! x", "[{ a: 1, b: 2, c: 3 }, { a: 1 }]");
prints("shorthand key on the end of a tuckshop in a list", "a is 1\nx is esky.\nx top up with tuckshop: b is 2, a.\nx top up with tuckshop: b is 3, 4\nCrikey! x", "[{ b: 2, a: 1 }, { b: 3 }, 4]");
prints("two calls added together", "f on the barbie with n\n  serve n\nCrikey! howbout f with 1 plus howbout f with 2", "3");
prints("a call inside a call", "add on the barbie with a, b\n  serve a plus b\nCrikey! howbout add with howbout add with 1, 2, howbout add with 3, 4", "10");
prints("functions keep their own variables", "result is 1\nf on the barbie\n  result is 2\n  serve result\nCrikey! howbout f, result", "2 1");
prints("print something with await in it", 'Crikey! "await"', "await");
prints("curly quotes", "Crikey! “gday”", "gday");
prints("windows files", "\uFEFFif 5 tops 3\r\n  Crikey! 1\r\n", "1");

test("gimme", async () => {
  assert.equal(await output('gimme the name.\nCrikey! "gday " plus the name', { gimme: async (q) => (q === "the name" ? "Shaz" : "?") }), "gday Shaz");
});

// ---------------------------------------------------------------- mistakes: [source, line, what it says]
const mistakes = {
  "a typo": ["total is 5\nCrikey! totl", 2, /Never heard of 'totl'[^]*Did you mean 'total'/],
  "swapped letters": ["snags is 6\nCrikey! sangs", 2, /Did you mean 'snags'/],
  "a keyword starting a function's name": ["serve up on the barbie\n  Crikey! 1", 1, /name can't start with it/],
  "used too early": ["Crikey! x\nx is 5", 1, /before it's been set[^]*line 2/],
  "symbols": ["x is 5\nif x > 3\n  Crikey! x", 2, /doesn't use '>'[^]*tops/],
  "missing mate": ["Crikey! bloody hey there", 1, /Every bloody needs a mate/],
  "unfinished string": ['x is "abc', 1, /never ends/],
  "unfinished block comment": ["x is 1\naussie aussie aussie\nhey", 2, /oi oi oi/],
  "unclosed bracket": ["x is (1 plus 2", 1, /Expected '\)'/],
  "empty function": ["f on the barbie\nCrikey! 1", 1, /nothing inside this function/],
  "wrong closer": ["if 5 tops 3\n  Crikey! 1\nfair go.", 3, /make tracks/],
  "spare closer": ["Crikey! 1\nmake tracks.", 2, /no if to finish off/],
  "stray indent": ["x is 1\n  y is 2", 2, /indented/],
  "wonky dedent": ["if 1\n    x is 1\n  y is 2", 3, /indentation doesn't match/],
  "keyword as a name": ["in is 5", 1, /already a SlangLang word/],
  "changing an outside variable": ["n is 0\nf on the barbie\n  n is n plus 1", 3, /our n is/],
  "forgot howbout": ['greet with "x"', 1, /howbout greet/],
  "JavaScript habits": ["return 5", 1, /serve/],
  "serve outside a function": ["serve 5", 1, /inside a function/],
  "rack off outside a loop": ["rack off.", 1, /no loop/],
  "two comparisons": ["Crikey! 1 cops 2 cops 3", 1, /One comparison/],
  "calling a number": ["x is 5\n\nx", 3, /isn't a function/],
  "digging in nothin": ["x is nothin\nCrikey! grab a from x", 2, /out of nothin/],
  "no such method": ["x is 5\nCrikey! x then foo", 2, /no 'foo' to call/],
  "scoffin a number": ["scoffin a from 5\n  Crikey! a", 1, /isn't a list/],
  "counting to a list": ["x is esky: 1.\nevery a in x\n  Crikey! a", 2, /needs a number/],
  "endless recursion": ["f on the barbie\n  serve howbout f\nf", 2, /keeps calling itself/],
  "bugger": ['x is 1\nbugger "no pies"', 2, /^no pies$/],
  "suss": ["x is 5\nsuss if x tops 3.", 2, /That's suss: x tops 3/],
  "chuck in inside a block": ["if 1\n  chuck in fs.", 2, /top level/],
  "colon on a block": ["if 5 tops 3:\n  Crikey! 1", 1, /No ':' needed here[^]*indent/],
  "bang on a loop": ["scoffin a from esky: 1!\n  Crikey! a", 1, /No '!' needed here/],
  "and after an argument": ["Crikey! howbout parseInt with 1 and 2", 1, /another argument, use a comma/],
  "and after a method's argument": ['x is "a"\nif x then includes with "a" and x is "a"\n  Crikey! 1', 2, /brackets round the call/],
  "grab with a variable of the same name": ["pies is 1\nm is tuckshop: pies is 5.\nCrikey! grab pies from m", 3, /grab "pies" from m\nFor whatever pies is: grab m at pies/],
  "a sum before from": ["x is esky: 1, 2.\ni is 0\nCrikey! grab i plus 1 from x", 3, /use `at`/],
  "slicing with in": ["x is esky: 1.\nCrikey! sheepshear x from 0 in 1", 2, /from 1 to 3/],
  "doing nothing": ["m is tuckshop.\ngrab a from m", 2, /does nothing with it/],
  "a sum before a howbout": ["f on the barbie with a, b\n  serve a\nCrikey! 1\nx is howbout f with 1 plus howbout f with 2, 3, 4\ny is howbout f with 1 plus howbout parseInt, 2\n", 5, /needs brackets/],
  "dashes in library names": ["chuck in date-fns.", 1, /need quotes/],
};
for (const [name, [source, line, pattern]] of Object.entries(mistakes)) {
  test(`mistake: ${name}`, async () => {
    const err = await output(source).then(() => null, (e) => e);
    assert.ok(err instanceof SlangError, `expected an error, got ${err}`);
    assert.match([err.problem, err.hint].filter(Boolean).join("\n"), pattern);
    assert.equal(err.line, line);
    assert.doesNotMatch(formatError(err), /undefined|KW_|token/);
  });
}

// ---------------------------------------------------------------- imports
test("imports find camelCase names and default exports", async () => {
  const libs = { modern: { readFile: () => "ok", default: { extra: 1 } }, old: { default: Object.assign(() => "called", { sub: () => "sub" }) } };
  assert.equal(await output("chuck in read file, extra from modern.\nchuck in old.\nchuck in sub from old.\nCrikey! howbout read file, extra, howbout old, howbout sub", { load: async (n) => libs[n] }), "ok 1 called sub");
});
test("a missing import suggests the right one", async () => {
  const err = await output("chuck in reed file from lib.", { load: async () => ({ readFile() {} }) }).catch((e) => e);
  assert.match(err.hint, /readFile/);
  assert.equal(err.line, 1);
});
test("import syntax for each kind of JavaScript", () => {
  const src = "chuck in read file from fs.\nchuck in path, mates call it trail.\nCrikey! read file, trail";
  assert.match(transpile(src), /const \{ readFile: read_file \} = require\("fs"\);\nconst trail = require\("path"\);/);
  assert.match(transpile(src, "esmodule"), /import \{ readFile as read_file \} from "fs";\nimport trail from "path";/);
});
test("a file that chucks itself in says so", () => {
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "slang-"));
  fs.writeFileSync(path.join(dir, "a.slang"), 'chuck in y from "./b.slang".\nx is 1');
  fs.writeFileSync(path.join(dir, "b.slang"), 'chuck in x from "./a.slang".\ny is 1');
  const r = spawnSync(process.execPath, [path.join(root, "bin/aussie.js"), path.join(dir, "a.slang")], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /chucking itself in/);
});

// calebtrevatt.com bundles just these three files and calls transpile(source)
test("the core stands on its own three files", () => {
  for (const f of ["lexer.js", "grammar.js", "compiler.js"]) {
    for (const [, dep] of fs.readFileSync(path.join(root, f), "utf8").matchAll(/^const .*require\("(.+?)"\)/gm)) {
      assert.match(dep, /^\.\/(lexer|grammar)(\.js)?$/);
    }
  }
  const out = [];
  new Function("console", transpile('Crikey! "gday"'))({ log: (x) => out.push(x) });
  assert.deepEqual(out, ["gday"]);
});
