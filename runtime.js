// SlangLang runtime: runs compiled programs, brings in libraries, and turns
// JavaScript's complaints back into something about your SlangLang.
// Works in Node, Bun and browsers. The host supplies `load`, which fetches a
// library however that host does it (see bin/aussie.js and playground/worker.js).

const { compile, SlangError, closest, camel } = require("./compiler.js");

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const programs = new Map(); // file name in stack traces -> { source, file, lines }
let counter = 0;

// Engines put a few lines of wrapper above the code we give them. Find out how many.
let offset = null;
function wrapperLines() {
  if (offset === null) {
    offset = 0;
    try { new Function('throw new Error("probe")\n//# sourceURL=slang-probe.js')(); }
    catch (e) { offset = Number((String(e.stack).match(/slang-probe\.js:(\d+)/) || [])[1] || 1) - 1; }
  }
  return offset;
}

// =============================================================================
// Importing: one style in SlangLang, whatever the library does underneath
// =============================================================================
/** Finds `name` in a library, trying read_file, then readFile, then the default export. */
function pick(lib, name, from) {
  const places = [lib, lib && lib.default].filter((x) => x && ["object", "function"].includes(typeof x));
  for (const place of places) {
    for (const n of [name, camel(name)]) if (n in place) return place[n];
  }
  const options = [...new Set(places.flatMap((p) => Object.keys(p)))].filter((k) => k !== "default");
  const near = closest(camel(name), options);
  throw new SlangError(`'${from}' hasn't got a '${name.replace(/_/g, " ")}' in it.`, {},
    near ? `Did you mean '${near}'?` : options.length ? `It's got: ${options.slice(0, 8).join(", ")}${options.length > 8 ? ", ..." : ""}` : "");
}

function chuckIn(load, file) {
  return async (from, names) => {
    const lib = await load(from, file);
    if (names) return Object.fromEntries(names.map((n) => [n, pick(lib, n, from)]));
    return lib && lib.default !== undefined ? lib.default : lib;
  };
}

// =============================================================================
// Running
// =============================================================================
/**
 * Compiles and runs a program. Resolves to whatever it defined at the top level.
 * host: { console, load(from, file), gimme(name), file }
 */
async function run(source, host = {}) {
  const { console: out = console, file = "" } = host;
  const load = host.load || ((from) => { throw new SlangError(`Can't chuck in '${from}' here.`); });
  const gimme = host.gimme || (() => { throw new SlangError("There's nobody here to ask."); });
  let program;
  try {
    program = compile(source, { target: "hosted", exports: true });
  } catch (err) {
    throw Object.assign(err, { file: err.file || file, source: err.source ?? source });
  }
  const tag = `slang-${++counter}.js`;
  programs.set(tag, { source, file, lines: program.lines });
  try {
    const main = new AsyncFunction("console", "$chuckIn", "$gimme", `${program.js}\n//# sourceURL=${tag}`);
    return await main(out, chuckIn(load, file), gimme);
  } catch (err) {
    throw explain(err);
  }
}

/** Where in the SlangLang source a JavaScript error came from. */
function locate(err) {
  for (const [, tag, n] of String((err && err.stack) || "").matchAll(/(slang-\d+\.js):(\d+)/g)) {
    const program = programs.get(tag);
    const line = program && program.lines[Number(n) - 1 - wrapperLines()];
    if (line) return { ...program, line };
  }
  return null;
}

const TRANSLATIONS = [
  [/Maximum call stack|too much recursion/i, () => ["This function keeps calling itself and never stops.", "Give it a way out: an `if` that serves without calling itself again."]],
  [/\$count/, () => ["This loop needs a number to count to.", "To go through a list, use: scoffin snag from goodies!"]],
  [/is not iterable|undefined is not a function \(near/, () => ["Can't scoffin that, it isn't a list.", "For a tuckshop, use: dealin from menu!"]],
  [/(?:^|\s)(\S*?)\.?([\p{L}\p{N}_$]+) is not a function/u, (m) => (m[1]
    ? [`There's no '${m[2]}' to call here.`, `If it's a value and not something you call, use: grab ${m[2]} from ...`]
    : [`'${m[2]}' isn't a function, so you can't call it.`, `Functions are made like this: ${m[2]} on the barbie:`])],
  [/Cannot read propert(?:y|ies) of (undefined|null)(?: \(reading '(.+?)'\))?/, (m) => [`Tried to get ${m[2] ? `'${m[2]}'` : "something"} out of nothin.`, "Whatever's in front of it is empty. Crikey! it on the line above to check."]],
  [/(?:undefined|null) is not an object(?: \(evaluating '.*?([\p{L}\p{N}_$]+)'\))?/u, (m) => [`Tried to get ${m[1] ? `'${m[1]}'` : "something"} out of nothin.`, "Whatever's in front of it is empty. Crikey! it on the line above to check."]],
  [/(?:can't access property "(.+?)", )?(\S+) is (undefined|null)/, (m) => [`Tried to get ${m[1] ? `'${m[1]}'` : "something"} out of nothin.`, "Whatever's in front of it is empty. Crikey! it on the line above to check."]],
  [/Cannot set propert(?:y|ies) of (undefined|null)(?: \(setting '(.+?)'\))?/, (m) => [`Tried to put ${m[2] ? `'${m[2]}'` : "something"} into nothin.`, "Set it up as an esky or a tuckshop first."]],
  [/(\S+) is not a constructor/, (m) => [`You can't make a fresh ${m[1]}.`, "`fresh` only works on classes."]],
  [/Cannot access '(.+?)' before initialization|can't access lexical declaration '(.+?)'/, (m) => [`'${m[1] || m[2]}' gets used before it's been set.`, "Set it before you call the function that needs it."]],
  [/(\S+) is not defined|Can't find variable: (\S+)/, (m) => [`Never heard of '${m[1] || m[2]}'.`, m[1] === "document" || m[1] === "window" ? "That one only exists in a web page." : ""]],
  [/Invalid array length/, () => ["That's not a sensible size for an esky.", ""]],
];

/** Turns any error from a running program into a SlangError with a line and a hint. */
function explain(err) {
  const where = locate(err);
  if (err instanceof SlangError) {
    if (!err.line && where) Object.assign(err, { line: where.line });
    return Object.assign(err, { file: err.file ?? where?.file, source: err.source ?? where?.source });
  }
  const isError = err instanceof Error || (err && typeof err.message === "string");
  const message = isError ? err.message : String(err);
  let problem = message || "Something went wrong.", hint = "", kind = "thrown";
  // Plain Errors are ones somebody threw on purpose, so leave their wording alone.
  if (isError && err.name !== "Error") {
    kind = "runtime";
    for (const [pattern, translate] of TRANSLATIONS) {
      const m = message.match(pattern);
      if (m) { [problem, hint] = translate(m); break; }
    }
  }
  const slang = new SlangError(problem, { line: where?.line }, hint);
  return Object.assign(slang, { kind, file: where?.file, source: where?.source, cause: err });
}

// =============================================================================
// Showing
// =============================================================================
const HEADINGS = { thrown: "Bugger!", runtime: "She's cooked." };

/** A full error message with the offending line. `colour` adds terminal colours. */
function formatError(err, { colour = false } = {}) {
  const paint = (code, text) => (colour ? `\x1b[${code}m${text}\x1b[0m` : text);
  const place = [err.file && err.file.split(/[\\/]/).pop(), err.line && `line ${err.line}`].filter(Boolean).join(", ");
  const out = [paint("31;1", HEADINGS[err.kind] || "Strewth!") + (place ? paint(2, ` (${place})`) : ""), ""];
  const lines = (err.source || "").replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  if (err.line && err.source !== undefined && lines[err.line - 1] !== undefined) {
    const gutter = String(err.line).length;
    for (let n = Math.max(1, err.line - 1); n <= err.line; n++) {
      out.push(paint(2, `  ${String(n).padStart(gutter)} | `) + lines[n - 1]);
    }
    if (err.col) {
      const lead = lines[err.line - 1].slice(0, err.col - 1).replace(/[^\t]/g, " ");
      out.push(paint(2, `  ${" ".repeat(gutter)} | `) + lead + paint("31;1", "^".repeat(err.len || 1)));
    }
    out.push("");
  }
  out.push(err.problem || err.message);
  if (err.hint) out.push(...err.hint.split("\n").map((h) => paint(36, h)));
  return out.join("\n");
}

/** How values look when printed in the playground (Node does its own). */
function show(value, nested = false, seen = []) {
  if (typeof value === "string") return nested ? JSON.stringify(value) : value;
  if (typeof value === "function") return `[function ${value.name || "with no name"}]`;
  if (typeof value === "bigint") return `${value}n`;
  if (value === null || typeof value !== "object") return Object.is(value, -0) ? "-0" : String(value);
  if (seen.includes(value)) return "[itself]";
  const inside = [...seen, value];
  const sub = (v) => show(v, true, inside);
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (value instanceof Date) return isNaN(value) ? "Invalid Date" : value.toISOString();
  if (value instanceof Promise) return "[a promise. Try: hang on]";
  if (value instanceof RegExp) return String(value);
  const wrap = (open, parts, close) => {
    if (!parts.length) return open + close;
    const flat = parts.join(", ");
    if (flat.length < 68 && !flat.includes("\n")) return open === "[" ? `[${flat}]` : `${open} ${flat} ${close}`;
    return `${open}\n${parts.map((p) => "  " + p.replace(/\n/g, "\n  ")).join(",\n")}\n${close}`;
  };
  if (Array.isArray(value) || ArrayBuffer.isView(value)) return wrap("[", Array.from(value, sub), "]");
  if (value instanceof Set) return wrap("Set {", [...value].map(sub), "}");
  if (value instanceof Map) return wrap("Map {", [...value].map(([k, v]) => `${sub(k)} => ${sub(v)}`), "}");
  const name = value.constructor && value.constructor !== Object ? value.constructor.name + " " : "";
  return name + wrap("{", Object.entries(value).map(([k, v]) => `${/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(k) ? k : JSON.stringify(k)}: ${sub(v)}`), "}");
}

module.exports = { run, explain, formatError, show, pick, SlangError, compile };
