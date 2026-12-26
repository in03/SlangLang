const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const { spawn, execFileSync } = require("node:child_process");
const language = require("../editor/language.js");
const words = require("../editor/words.js");
const { compile } = require("../compiler.js");
const { PHRASES, getAllKeywords } = require("../lexer.js");

const root = path.join(__dirname, "..");
const source = `chuck in sqrt from maths.
add on the barbie with first one, b
  serve first one plus b
fair go.
the big total is howbout add with 1, 2
scoffin snag from esky: 1
  Crikey! snag, the big total
`;
const labels = (text, line, col) => language.complete(text, line, col).map((c) => c.label);

test("finds names in finished and unfinished code", () => {
  const expected = ["sqrt", "add", "first_one", "b", "the_big_total", "snag"];
  assert.deepEqual(language.names(source).map((n) => n.name), expected);
  assert.deepEqual(language.names(source + "if snag tops").map((n) => n.name), expected);
});
test("autocomplete", () => {
  assert.ok(labels(source + "Crikey! ", 7, 8).includes("the big total"));
  assert.ok(labels(source + "sc", 7, 2).includes("scoffin"));
  assert.ok(labels("x then to", 0, 9).includes("to upper case"));
  assert.ok(labels("chuck in sqrt from ma", 0, 21).includes("maths"));
  assert.deepEqual(labels("x is bloody hey", 0, 15), []);
  assert.deepEqual(labels("oi scoff", 0, 8), []);
});
test("hover", () => {
  assert.match(language.hover(source, 6, 10).text, /snag[^]*Set by the loop, set on line 6/);
  assert.match(language.hover(source, 1, 12).text, /on the barbie[^]*Makes a function/);
  assert.match(language.hover(source, 5, 2).text, /Goes through a list/);
});
test("go to definition", () => {
  assert.equal(language.definition(source, 4, 26).line, 1);
  assert.equal(language.definition(source, 2, 12).line, 1);
});
test("mistakes", () => {
  assert.deepEqual(language.diagnose(source), []);
  const [d] = language.diagnose("total is 5\nCrikey! totl");
  assert.deepEqual([d.line, d.col, d.len], [1, 8, 4]);
});
test("every keyword is described", () => {
  const described = Object.keys(words).join(" ").split(" ");
  const old = ["prep", "another", "shrimp", "noice", "call", "at", "as", "in"]; // the old ways, and little joining words
  for (const w of [...getAllKeywords(), ...PHRASES.flatMap((p) => p.split(" "))]) {
    if (!old.includes(w)) assert.ok(described.includes(w), `${w} is missing from editor/words.js`);
  }
});
test("snippets are real SlangLang", () => {
  const { parse } = require("../compiler.js");
  for (const [label, [, example]] of Object.entries(words)) {
    if (/^(or if|otherwise|she's|either|who's|fully|make|fair|rack|carry|the lot|til$|if$|and$|or$|not$|isn't|equals|every|dealin|have|leftover|top|sheep)/.test(label)) continue;
    if (/^(?:[a-z]+ )?(is|grab|ditch|crikey|serve|howbout|bugger|suss|chuck|gimme|oi|bloody|our|scoffin|pass)/i.test(example) && !example.startsWith("drop")) {
      if (/^grab/.test(example)) continue;
      assert.doesNotThrow(() => parse(example), `${label}: ${example}`);
    }
  }
});

test("language server", async () => {
  const child = spawn(process.execPath, [path.join(root, "bin/aussie.js"), "--lsp"]);
  const got = [];
  let buffer = "";
  child.stdout.on("data", (d) => {
    buffer += d;
    for (let m; (m = buffer.match(/^Content-Length: (\d+)\r\n\r\n/)) && buffer.length >= m[0].length + Number(m[1]);) {
      got.push(JSON.parse(buffer.slice(m[0].length, m[0].length + Number(m[1]))));
      buffer = buffer.slice(m[0].length + Number(m[1]));
    }
  });
  const send = (m) => { const b = JSON.stringify({ jsonrpc: "2.0", ...m }); child.stdin.write(`Content-Length: ${Buffer.byteLength(b)}\r\n\r\n${b}`); };
  const textDocument = { uri: "file:///a.slang" };
  send({ id: 1, method: "initialize", params: {} });
  send({ method: "initialized", params: {} });
  send({ method: "textDocument/didOpen", params: { textDocument: { ...textDocument, text: "total is 5\nCrikey! totl" } } });
  send({ id: 2, method: "textDocument/completion", params: { textDocument, position: { line: 1, character: 8 } } });
  send({ id: 3, method: "textDocument/hover", params: { textDocument, position: { line: 1, character: 2 } } });
  send({ id: 4, method: "textDocument/nope", params: {} });
  const closed = new Promise((done) => child.on("exit", done));
  child.stdin.end();
  await closed;
  const reply = (id) => got.find((m) => m.id === id);
  assert.equal(reply(1).result.capabilities.hoverProvider, true);
  const { diagnostics } = got.find((m) => m.method === "textDocument/publishDiagnostics").params;
  assert.deepEqual(diagnostics[0].range, { start: { line: 1, character: 8 }, end: { line: 1, character: 12 } });
  assert.match(diagnostics[0].message, /Did you mean 'total'/);
  assert.ok(reply(2).result.some((c) => c.label === "total"));
  assert.match(reply(3).result.contents.value, /Prints things/);
  assert.equal(reply(4).error.code, -32601);
});

// Not a stand-in for trying it in VS Code, but it catches the silly stuff
test("VS Code extension starts and answers", { skip: !!process.versions.bun && "relies on a Node internal" }, () => {
  const providers = {};
  const set = new Map();
  class Pair { constructor(...a) { this.a = a; } }
  const doc = { languageId: "slang", uri: "u", getText: () => "total is 5\nCrikey! totl" };
  const nothing = () => ({});
  const vscode = {
    Range: Pair, Diagnostic: Pair, CompletionItem: Pair, SnippetString: Pair, MarkdownString: Pair, Hover: Pair, Location: Pair, DocumentSymbol: Pair,
    DiagnosticSeverity: { Error: 0 }, CompletionItemKind: {}, SymbolKind: {},
    commands: { registerCommand: nothing }, window: {},
    workspace: { textDocuments: [doc], onDidOpenTextDocument: nothing, onDidChangeTextDocument: nothing, onDidCloseTextDocument: nothing },
    languages: {
      createDiagnosticCollection: () => ({ set: (k, v) => set.set(k, v), delete() {} }),
      registerCompletionItemProvider: (_, p) => { providers.complete = p; }, registerHoverProvider: (_, p) => { providers.hover = p; },
      registerDefinitionProvider: (_, p) => { providers.definition = p; }, registerDocumentSymbolProvider: (_, p) => { providers.symbols = p; },
    },
  };
  const load = Module._load;
  Module._load = (name, ...rest) => (name === "vscode" ? vscode : load(name, ...rest));
  try { require("../editor/vscode/extension.js").activate({ subscriptions: [] }); }
  finally { Module._load = load; }
  assert.equal(set.get("u").length, 1);
  assert.ok(providers.complete.provideCompletionItems(doc, { line: 1, character: 8 }).length > 40);
  assert.ok(providers.hover.provideHover(doc, { line: 1, character: 2 }));
  assert.equal(providers.symbols.provideDocumentSymbols(doc).length, 1);
});

test("generated files are up to date", () => {
  const files = ["editor/keywords.json", "editor/slanglang.hljs.js", "editor/slanglang.tmLanguage.json", "editor/vscode/syntaxes/slanglang.tmLanguage.json", "editor/vim/syntax/slang.vim", "skills/slanglang/reference.md"];
  const read = () => files.map((f) => fs.readFileSync(path.join(root, f), "utf8"));
  const before = read();
  execFileSync(process.execPath, ["tools/generate-syntax.js"], { cwd: root });
  assert.deepEqual(read(), before, "Run: npm run build:syntax");
});
test("the skill's program runs", () => {
  const skill = fs.readFileSync(path.join(root, "skills/slanglang/SKILL.md"), "utf8");
  assert.doesNotThrow(() => compile(skill.match(/## A whole program\n\n```slang\n([^]*?)```/)[1]));
});
for (const file of fs.readdirSync(path.join(root, "examples/playground"))) {
  test(`playground example ${file} compiles`, () => {
    assert.doesNotThrow(() => compile(fs.readFileSync(path.join(root, "examples/playground", file), "utf8")));
  });
}
