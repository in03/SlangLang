#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const { createRequire } = require("module");
const { pathToFileURL } = require("url");
const { compile } = require("../compiler.js");
const { run, explain, formatError, SlangError } = require("../runtime.js");

const USAGE = `G'day. Here's how it works:

  aussie file.slang           run it
  aussie --check file.slang   look for mistakes without running it
  aussie --js file.slang      print the JavaScript it turns into
  aussie --ast file.slang     print the syntax tree
  aussie --lsp                language server, for editors

Add --debug to see JavaScript's side of the story when something breaks.`;

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const file = args.find((a) => !a.startsWith("--"));
const debug = flags.has("--debug") || !!process.env.SLANG_DEBUG;
const colour = !!process.stderr.isTTY && !process.env.NO_COLOR;

function die(err) {
  const slang = explain(err);
  console.error("\n" + formatError(slang, { colour }) + "\n");
  if (debug) console.error((slang.cause || slang).stack);
  process.exit(1);
}

// PowerShell's > writes UTF-16, so cope with that as well as UTF-8.
function readSource(name) {
  let bytes;
  try { bytes = fs.readFileSync(name); }
  catch (err) {
    throw new SlangError(err.code === "EISDIR" ? `'${name}' is a folder, not a file.` : `Can't find '${name}'.`, {}, "Check the name and the folder you're in.");
  }
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return bytes.toString("utf16le").slice(1);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return Buffer.from(bytes).swap16().toString("utf16le").slice(1);
  return bytes.toString("utf8").replace(/^\uFEFF/, "");
}

// ------------------------------------------------------------------ libraries
const loaded = new Map(); // full path of a .slang file -> promise of its exports
const loading = [];

async function load(from, importer) {
  if (from === "telly") throw new SlangError("There's no telly out here.", {}, "Programs that draw need the playground: https://slanglang.trevatt.co");
  if (from === "uhf") throw new SlangError("There's no radio out here.", {}, "Programs that talk to other people need the playground: https://slanglang.trevatt.co");
  // "three@0.180.0" is for the playground. Here, you get the version you installed.
  from = from.replace(/^(@?[^@]+)@[^/]+/, "$1");
  const here = path.dirname(path.resolve(importer));
  if (from.endsWith(".slang")) return loadSlang(path.resolve(here, from));
  if (/^\.{1,2}\//.test(from) && !path.extname(from) && fs.existsSync(path.resolve(here, from + ".slang"))) {
    return loadSlang(path.resolve(here, from + ".slang"));
  }
  const need = createRequire(path.join(here, "slang.js"));
  let found;
  try { found = need.resolve(from); }
  catch { found = findModern(from, here); }
  if (!found) {
    const local = from.startsWith(".") || path.isAbsolute(from);
    throw new SlangError(`Can't find '${from}'.`, {}, local ? "Check the path. It's relative to the file doing the chuckin." : `If it's an npm library, install it first: npm install ${from}`);
  }
  if (found.endsWith(".json")) return need(found);
  return import(path.isAbsolute(found) ? pathToFileURL(found).href : found);
}

function loadSlang(full) {
  if (loading.includes(full)) {
    throw new SlangError(`'${path.basename(full)}' is chucking itself in, by way of ${loading.map((f) => path.basename(f)).join(" and ")}.`, {}, "Move the shared bits into a third file.");
  }
  if (!loaded.has(full)) {
    loading.push(full);
    loaded.set(full, (async () => {
      try { return await run(readSource(full), { load, gimme, file: full }); }
      finally { loading.splice(loading.indexOf(full), 1); }
    })());
  }
  return loaded.get(full);
}

// Some newer libraries only answer to `import`, which require.resolve can't see.
function findModern(from, dir) {
  const [, name, rest] = from.match(/^((?:@[^/]+\/)?[^/]+)(\/.*)?$/) || [];
  if (!name || from.startsWith(".")) return null;
  for (let d = dir; ; d = path.dirname(d)) {
    const root = path.join(d, "node_modules", name);
    if (fs.existsSync(path.join(root, "package.json"))) {
      const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
      const choose = (e) => (typeof e === "string" ? e : Array.isArray(e) ? e.map(choose).find(Boolean) : e && choose(e.node || e.import || e.module || e.default));
      const map = pkg.exports;
      const key = "." + (rest || "");
      const target = map && (typeof map === "object" && Object.keys(map)[0]?.startsWith(".") ? choose(map[key]) : !rest && choose(map));
      return target ? path.join(root, target) : null;
    }
    if (d === path.dirname(d)) return null;
  }
}

// ------------------------------------------------------------------ gimme
let lines = null;
async function gimme(name) {
  if (process.stdin.isTTY) process.stdout.write(`${name}? `);
  lines = lines || require("readline").createInterface({ input: process.stdin })[Symbol.asyncIterator]();
  const { value, done } = await lines.next();
  return done ? null : value;
}

// ------------------------------------------------------------------ off we go
async function main() {
  if (flags.has("--lsp")) return require("../editor/lsp.js").start();
  if (flags.has("--version")) return console.log(require("../package.json").version);
  if (!file) {
    console.log(USAGE);
    process.exit(flags.has("--help") || !args.length ? 0 : 1);
  }
  const source = readSource(file);
  if (flags.has("--check") || flags.has("--js") || flags.has("--ast")) {
    let program;
    try { program = compile(source, { target: "esmodule", exports: true }); }
    catch (err) { throw Object.assign(err, { file, source }); }
    if (flags.has("--js")) return console.log(program.js);
    if (flags.has("--ast")) return console.log(JSON.stringify(program.ast, (k, v) => (["v", "at", "home", "declares"].includes(k) ? undefined : v), 2));
    return console.log(`${path.basename(file)} is good as gold.`);
  }
  // Anything that breaks after the main program is done, like in a timer
  process.on("uncaughtException", die);
  process.on("unhandledRejection", die);
  const full = path.resolve(file);
  loading.push(full);
  await run(source, { load, gimme, file: full });
  if (lines) lines.return();
}

main().catch(die);
