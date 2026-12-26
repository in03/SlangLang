// The VS Code side of things. All the thinking happens in ../language.js.
const vscode = require("vscode");
const path = require("path");
const language = require("../language.js");

const SLANG = { language: "slang" };
const range = ({ line, col, len }) => new vscode.Range(line, col, line, col + len);
const kinds = () => ({
  keyword: vscode.CompletionItemKind.Keyword, function: vscode.CompletionItemKind.Function, method: vscode.CompletionItemKind.Method,
  library: vscode.CompletionItemKind.Module, import: vscode.CompletionItemKind.Module,
});

function activate(context) {
  const problems = vscode.languages.createDiagnosticCollection("slanglang");
  const timers = new Map();
  const check = (doc) => {
    if (doc.languageId !== "slang") return;
    problems.set(doc.uri, language.diagnose(doc.getText()).map((d) => {
      const item = new vscode.Diagnostic(range(d), [d.problem, d.hint].filter(Boolean).join("\n"), vscode.DiagnosticSeverity.Error);
      item.source = "slanglang";
      return item;
    }));
  };
  const soon = (doc) => {
    clearTimeout(timers.get(doc.uri.toString()));
    timers.set(doc.uri.toString(), setTimeout(check, 300, doc));
  };

  context.subscriptions.push(
    problems,
    vscode.workspace.onDidOpenTextDocument(check),
    vscode.workspace.onDidChangeTextDocument((e) => soon(e.document)),
    vscode.workspace.onDidCloseTextDocument((doc) => { clearTimeout(timers.get(doc.uri.toString())); problems.delete(doc.uri); }),
    vscode.languages.registerCompletionItemProvider(SLANG, {
      provideCompletionItems: (doc, at) => language.complete(doc.getText(), at.line, at.character).map((c) => {
        const item = new vscode.CompletionItem(c.label, kinds()[c.kind] ?? vscode.CompletionItemKind.Variable);
        item.detail = c.detail;
        item.insertText = new vscode.SnippetString(c.snippet);
        if (c.doc) item.documentation = new vscode.MarkdownString(`${c.doc}\n\`\`\`slang\n${c.example}\n\`\`\``);
        return item;
      }),
    }, " "),
    vscode.languages.registerHoverProvider(SLANG, {
      provideHover(doc, at) {
        const h = language.hover(doc.getText(), at.line, at.character);
        return h && new vscode.Hover(new vscode.MarkdownString(h.text), range(h));
      },
    }),
    vscode.languages.registerDefinitionProvider(SLANG, {
      provideDefinition(doc, at) {
        const d = language.definition(doc.getText(), at.line, at.character);
        return d && new vscode.Location(doc.uri, range(d));
      },
    }),
    vscode.languages.registerDocumentSymbolProvider(SLANG, {
      provideDocumentSymbols: (doc) => language.symbols(doc.getText()).map((s) => new vscode.DocumentSymbol(
        s.name.replace(/_/g, " "), "", s.kind === "function" ? vscode.SymbolKind.Function : vscode.SymbolKind.Variable, range(s), range(s))),
    }),
    vscode.commands.registerCommand("slanglang.run", async () => {
      const doc = vscode.window.activeTextEditor?.document;
      if (!doc) return;
      await doc.save();
      const terminal = vscode.window.terminals.find((t) => t.name === "SlangLang") || vscode.window.createTerminal({ name: "SlangLang", cwd: path.dirname(doc.fileName) });
      terminal.show(true);
      terminal.sendText(`aussie "${doc.fileName}"`);
    }),
  );
  vscode.workspace.textDocuments.forEach(check);
}

module.exports = { activate, deactivate() {} };
