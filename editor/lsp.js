// SlangLang language server. Speaks the Language Server Protocol over stdin and
// stdout, so it works in Neovim, Helix, Zed, Sublime Text, Emacs and friends.
// Start it with: aussie --lsp
const { diagnose, complete, hover, definition, symbols } = require("./language.js");

const files = new Map();
const KIND = { keyword: 14, function: 3, method: 2, library: 9, import: 9 };

function send(message) {
  const body = Buffer.from(JSON.stringify({ jsonrpc: "2.0", ...message }));
  process.stdout.write(`Content-Length: ${body.length}\r\n\r\n`);
  process.stdout.write(body);
}
const range = ({ line, col, len }) => ({ start: { line, character: col }, end: { line, character: col + len } });

function check(uri) {
  const diagnostics = diagnose(files.get(uri)).map((d) => ({
    range: range(d), severity: 1, source: "slanglang", message: [d.problem, d.hint].filter(Boolean).join("\n"),
  }));
  send({ method: "textDocument/publishDiagnostics", params: { uri, diagnostics } });
}

const requests = {
  initialize: () => ({
    capabilities: {
      textDocumentSync: 1, hoverProvider: true, definitionProvider: true, documentSymbolProvider: true,
      completionProvider: { triggerCharacters: [" "] },
    },
    serverInfo: { name: "slanglang", version: require("../package.json").version },
  }),
  shutdown: () => null,
  "textDocument/completion": (p, source) => complete(source, p.position.line, p.position.character).map((c) => ({
    label: c.label, kind: KIND[c.kind] || 6, detail: c.detail, insertText: c.snippet, insertTextFormat: 2,
    documentation: c.doc && { kind: "markdown", value: `${c.doc}\n\`\`\`slang\n${c.example}\n\`\`\`` },
  })),
  "textDocument/hover": (p, source) => {
    const h = hover(source, p.position.line, p.position.character);
    return h && { contents: { kind: "markdown", value: h.text }, range: range(h) };
  },
  "textDocument/definition": (p, source) => {
    const d = definition(source, p.position.line, p.position.character);
    return d && { uri: p.textDocument.uri, range: range(d) };
  },
  "textDocument/documentSymbol": (p, source) => symbols(source).map((s) => ({
    name: s.name.replace(/_/g, " "), kind: s.kind === "function" ? 12 : 13, range: range(s), selectionRange: range(s),
  })),
};
const notifications = {
  "textDocument/didOpen": (p) => { files.set(p.textDocument.uri, p.textDocument.text); check(p.textDocument.uri); },
  "textDocument/didChange": (p) => { files.set(p.textDocument.uri, p.contentChanges.at(-1).text); check(p.textDocument.uri); },
  "textDocument/didClose": (p) => { files.delete(p.textDocument.uri); send({ method: "textDocument/publishDiagnostics", params: { uri: p.textDocument.uri, diagnostics: [] } }); },
  exit: () => process.exit(0),
};

function handle({ id, method, params }) {
  if (id === undefined) return notifications[method] && notifications[method](params);
  if (!requests[method]) return method && send({ id, error: { code: -32601, message: `Don't know how to ${method}` } });
  try { send({ id, result: requests[method](params, files.get(params?.textDocument?.uri) ?? "") ?? null }); }
  catch (err) { send({ id, error: { code: -32603, message: String(err.message) } }); }
}

function start() {
  let buffer = Buffer.alloc(0);
  process.stdin.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    for (;;) {
      const split = buffer.indexOf("\r\n\r\n");
      if (split < 0) return;
      const length = Number((buffer.toString("utf8", 0, split).match(/Content-Length: *(\d+)/i) || [])[1]);
      if (buffer.length < split + 4 + length) return;
      const body = buffer.toString("utf8", split + 4, split + 4 + length);
      buffer = buffer.subarray(split + 4 + length);
      handle(JSON.parse(body));
    }
  });
  process.stdin.on("end", () => process.exit(0));
}
module.exports = { start };
