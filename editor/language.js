// Everything an editor wants to know about a SlangLang file. Has no idea which
// editor is asking: extension.js (VS Code), lsp.js (everyone else) and the
// playground all use this. Lines and columns count from 0 here.
const { compile, camel } = require("../compiler.js");
const { lex, RESERVED, SlangError } = require("../lexer.js");
const words = require("./words.js");

const METHODS = ("to upper case|to lower case|trim|split|slice|includes|starts with|ends with|replace all|repeat|pad start|pad end|at|length|" +
  "map|filter|reduce|for each|find|find index|some|every|sort|reverse|join|concat|index of|flat|flat map|entries|keys|values|" +
  "push|has|get|set|add|delete|to fixed|to string").split("|");
const LIBRARIES = { maths: "Sums: sqrt, floor, random, max...", json: "parse and stringify", fs: "Files. Not in the playground", path: "File paths", telly: "A screen to draw on. Playground only", uhf: "Talks to other browsers. Playground only" };
const KINDS = { function: "A function", param: "A parameter", loop: "Set by the loop", caught: "The error that was caught", import: "From a library", let: "A variable" };
const phrases = Object.keys(words).sort((a, b) => b.length - a.length);

/** Mistakes in the file: [{ line, col, len, problem, hint }] */
function diagnose(source) {
  try { compile(source); return []; }
  catch (err) {
    if (!(err instanceof SlangError)) throw err;
    return [{ line: err.line - 1, col: (err.col || 1) - 1, len: err.len, problem: err.problem, hint: err.hint }];
  }
}

/** Names set anywhere in the file. Works on half-written code, unlike the parser. */
function names(source) {
  const found = new Map();
  const toks = lex(source);
  const isName = (t) => t && t.type === "WORD" && !RESERVED.has(t.lower) && !t.value.includes("'");
  const lower = (i) => (toks[i] && toks[i].type === "WORD" ? toks[i].lower : "");
  const add = (from, to, kind) => {
    const run = toks.slice(from, to);
    const name = run.map((t) => t.value).join("_");
    const last = run[run.length - 1];
    if (name && !found.has(name)) found.set(name, { name, kind, line: run[0].line - 1, col: run[0].col - 1, len: last.col + last.len - run[0].col, indented: run[0].col > 1 });
  };
  // One or more names from i, separated by commas or `and`
  const several = (i, kind) => {
    for (;;) {
      let j = i;
      while (isName(toks[j])) j++;
      if (j === i) return;
      add(i, j, kind);
      if (lower(j) === "and" || toks[j]?.value === ",") i = j + 1; else return;
    }
  };
  for (let i = 0; i < toks.length; i++) {
    const starts = i === 0 || ["NL", "INDENT", "DEDENT"].includes(toks[i - 1].type) || (toks[i - 1].value === "." && toks[i - 1].line === toks[i].line);
    const w = lower(i);
    if (starts && w === "chuck" && lower(i + 1) === "in") several(i + 2, "import");
    if (w === "call" && lower(i + 1) === "it") several(i + 2, "import");
    if (starts && ["scoffin", "dealin", "every", "gimme"].includes(w)) several(i + 1, w === "gimme" ? "let" : "loop");
    if (starts && w === "pass" && lower(i + 1) === "the") several(i + 2, "loop");
    if (w === "cooked" && lower(i + 1) === "with") several(i + 2, "caught");
    if (w === "barbie" && lower(i + 1) === "with") several(i + 2, "param");
    if (!starts || !isName(toks[i])) continue;
    const from = w === "our" && isName(toks[i + 1]) ? i + 1 : i;
    let j = from;
    while (isName(toks[j])) j++;
    if (lower(j) === "is") add(from, j, "let");
    if (lower(j) === "on" && lower(j + 1) === "the" && lower(j + 2) === "barbie") add(from, j, "function");
  }
  return [...found.values()];
}

/** Functions and top-level names, for outlines. */
const symbols = (source) => names(source).filter((n) => n.kind === "function" || (n.kind === "let" && !n.indented));

/** Suggestions at a spot: [{ label, kind, detail, doc, snippet }] */
function complete(source, line, col) {
  const before = (source.split(/\r\n|\r|\n/)[line] || "").slice(0, col);
  // Nothing useful to say inside a string or a comment
  const last = lex(before).filter((t) => !["NL", "EOF"].includes(t.type)).pop();
  if (/(?:^|\s)oi\s/i.test(before) && (!last || before.lastIndexOf("oi ") >= last.col - 1)) return [];
  if (last && last.type === "ERR" && /string/.test(last.error.problem)) return [];
  if (/\bbloody\s+(?:(?!\bmate\b).)*$/i.test(before)) return [];

  const method = before.match(/\bthen\s+[\w ]*$/i);
  if (method && !/\bwith\b/i.test(method[0])) {
    return METHODS.map((m) => ({ label: m, kind: "method", detail: `.${camel(m.replace(/ /g, "_"))}()`, snippet: m }));
  }
  if (/^\s*chuck\s+in\s.*\bfrom\s+\w*$/i.test(before)) {
    return Object.entries(LIBRARIES).map(([label, detail]) => ({ label, kind: "library", detail, snippet: label }));
  }
  return [
    ...names(source).filter((n) => !(n.line === line && n.col + n.len >= col)).map((n) => ({
      label: n.name.replace(/_/g, " "), kind: n.kind, detail: KINDS[n.kind], snippet: n.name.replace(/_/g, " "),
    })),
    ...Object.entries(words).map(([label, [doc, example, snippet]]) => ({ label, kind: "keyword", detail: "", doc, example, snippet: snippet || label })),
  ];
}

// The thing under the cursor in the syntax tree, if the file makes sense
function nodeAt(source, line, col) {
  let ast;
  try { ast = compile(source).ast; } catch { return null; }
  let hit = null;
  const seen = new Set();
  const visit = (n) => {
    if (!n || typeof n !== "object" || seen.has(n)) return;
    seen.add(n);
    if (n.type === "Ident" && n.v && n.at && n.at.line === line + 1 && col >= n.at.col - 1 && col <= n.at.col - 1 + n.at.len) hit = n;
    for (const [k, v] of Object.entries(n)) if (!["v", "at", "block", "declares"].includes(k)) visit(v);
  };
  visit(ast);
  return hit;
}
function nameAt(source, line, col) {
  const node = nodeAt(source, line, col);
  if (node) return { name: node.name, kind: node.v.kind, at: node.at, from: { line: node.v.at.line - 1, col: node.v.at.col - 1, len: node.v.at.len } };
  // Fall back to the first thing by that name
  const text = source.split(/\r\n|\r|\n/)[line] || "";
  for (const n of names(source).sort((a, b) => b.name.length - a.name.length)) {
    const spot = new RegExp(`(?<![\\w])${n.name.replace(/\$/g, "\\$").replace(/_/g, "[_ ]+")}(?![\\w])`, "g");
    for (const m of text.matchAll(spot)) {
      if (col >= m.index && col <= m.index + m[0].length) return { name: n.name, kind: n.kind, at: { line: line + 1, col: m.index + 1, len: m[0].length }, from: n };
    }
  }
  return null;
}

/** Markdown about whatever's at a spot: { text, line, col, len }, or null */
function hover(source, line, col) {
  const text = (source.split(/\r\n|\r|\n/)[line] || "").replace(/’/g, "'");
  const tok = lex(text).find((t) => col >= t.col - 1 && col < t.col - 1 + t.len);
  if (!tok || (tok.type === "STR" && !tok.slang)) return null;
  const name = tok.type === "WORD" && !RESERVED.has(tok.lower) ? nameAt(source, line, col) : null;
  if (name) {
    const where = name.from.line === line ? "" : `, set on line ${name.from.line + 1}`;
    return { text: `**${name.name.replace(/_/g, " ")}**  \n${KINDS[name.kind]}${where}`, line, col: name.at.col - 1, len: name.at.len };
  }
  for (const phrase of phrases) {
    for (const m of text.matchAll(new RegExp(`(?<![\\w'])${phrase.replace(/ /g, "\\s+")}(?![\\w'])`, "gi"))) {
      if (col < m.index || col >= m.index + m[0].length) continue;
      const [doc, example] = words[phrase];
      return { text: `**${phrase}**  \n${doc}\n\`\`\`slang\n${example}\n\`\`\``, line, col: m.index, len: m[0].length };
    }
  }
  return null;
}

/** Where the name at a spot was first set, or null */
const definition = (source, line, col) => nameAt(source, line, col)?.from || null;

module.exports = { diagnose, complete, hover, definition, symbols, names };
