const CodeMirror = require("codemirror");
require("codemirror/addon/hint/show-hint.js");
require("codemirror/addon/runmode/runmode.js");
require("codemirror/mode/javascript/javascript.js");
const language = require("../editor/language.js");
const { compile } = require("../compiler.js");
const presets = {
  ...require("./presets.js"),
  "Fibonacci pies": require("../examples/playground/fibonacci_pies.slang"),
  "The pub tab": require("../examples/playground/pub_tab.slang"),
};
const reference = require("./reference.js");
const rooDodge = require("../examples/playground/roo_dodge.slang");
require("./mode.js")(CodeMirror);

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
};
// Indentation means something here, so the rest of a wrapped line can't fall back
// to the edge. It hangs further in than any block would, and faint lines mark
// how deep the code really is.
function hang(row, text, extra = 4) {
  const deep = CodeMirror.countColumn(text, null, 2);
  row.style.textIndent = `-${deep + extra}ch`;
  row.style.paddingLeft = `calc(var(--edge, 0px) + ${deep + extra}ch)`;
  if (deep) { row.classList.add("deep"); row.style.setProperty("--deep", `${deep}ch`); }
}
function colour(text, language, where, extra) {
  where.textContent = "";
  let row;
  const start = (n) => { row = el("div", { className: "row" }); hang(row, lines[n], extra); where.append(row); };
  const lines = text.split("\n");
  let n = 0;
  start(0);
  CodeMirror.runMode(text, language, (token, style) => {
    if (token === "\n") return start(++n);
    row.append(style ? el("span", { className: style.replace(/(^|\s+)/g, "$1cm-") }, token) : token);
  });
}

const narrow = matchMedia("(max-width: 860px)");

// ------------------------------------------------------------------ editor
const editor = CodeMirror.fromTextArea($("editor"), {
  mode: "slanglang", lineNumbers: true, lineWrapping: true, tabSize: 2, indentUnit: 2, theme: "road",
  extraKeys: {
    "Ctrl-Enter": run, "Cmd-Enter": run,
    Tab: (cm) => (cm.somethingSelected() ? cm.indentSelection("add") : cm.replaceSelection("  ", "end")),
    "Shift-Tab": (cm) => cm.indentSelection("subtract"),
    // Escape then Tab leaves the editor, for people using a keyboard to get around
    Esc: () => $("run").focus(),
    Enter: (cm) => {
      const { line, ch } = cm.getCursor();
      const before = cm.getLine(line).slice(0, ch);
      const opens = /^\s*(?:if|or if|otherwise|scoffin|dealin|pass|every|til|have a crack|she's cooked|either way|.* on the barbie)\b/i.test(before) && !/^\s*(?:if|or if|otherwise)\b.*,\s*\S/i.test(before);
      cm.replaceSelection("\n" + before.match(/^\s*/)[0] + (opens ? "  " : ""), "end");
    },
  },
});
editor.on("renderLine", (_, line, row) => hang(row, line.text));
editor.refresh();
editor.getInputField().setAttribute("aria-label", "SlangLang code");

// Autocomplete. Tab takes a suggestion; Enter is always just a new line.
function suggest(cm) {
  const { line, ch } = cm.getCursor();
  const before = cm.getLine(line).slice(0, ch);
  const typed = before.match(/[\w']*$/)[0];
  const found = language.complete(cm.getValue(), line, ch)
    .filter((c) => c.label.toLowerCase().startsWith(typed.toLowerCase()) && c.label.toLowerCase() !== typed.toLowerCase())
    .slice(0, 12);
  return {
    from: { line, ch: ch - typed.length }, to: { line, ch },
    list: found.map((c) => ({
      text: c.snippet, displayText: c.label,
      render: (li) => li.append(el("b", {}, c.label), el("span", {}, c.doc || c.detail)),
      hint(editorNow, data, pick) {
        // Snippets have $1 or ${1:example} where the cursor should go
        const indent = before.match(/^\s*/)[0];
        const at = c.snippet.search(/\$\{?[01]/);
        const plain = (s) => s.replace(/\$\{\d:([^}]*)\}/g, "$1").replace(/\$\d/g, "").replace(/\n/g, "\n" + indent);
        editorNow.replaceRange(plain(c.snippet), data.from, data.to, "complete");
        if (at < 0) return;
        const lead = plain(c.snippet.slice(0, at)).split("\n");
        const spot = { line: data.from.line + lead.length - 1, ch: (lead.length === 1 ? data.from.ch : 0) + lead[lead.length - 1].length };
        const example = (c.snippet.slice(at).match(/^\$\{\d:([^}]*)\}/) || [])[1] || "";
        editorNow.setSelection(spot, { line: spot.line, ch: spot.ch + example.length });
      },
    })),
  };
}
const showHints = () => editor.showHint({ hint: suggest, completeSingle: false, customKeys: {
  Up: (_, h) => h.moveFocus(-1), Down: (_, h) => h.moveFocus(1), Tab: (_, h) => h.pick(), Esc: (_, h) => h.close(),
} });
editor.setOption("extraKeys", { ...editor.getOption("extraKeys"), "Ctrl-Space": showHints });
const typing = matchMedia("(pointer: fine)");
editor.on("inputRead", (cm, change) => {
  if (!typing.matches || cm.state.completionActive || change.origin !== "+input") return;
  if (/(?:^|[^\w'])[a-z]{2,}$/i.test(cm.getLine(change.from.line).slice(0, cm.getCursor().ch))) showHints();
});

// ------------------------------------------------------------------ examples
for (const [name, source] of Object.entries(presets)) {
  const lines = source.trimEnd().split("\n").length;
  const button = el("button", { type: "button", onclick: () => open(source, name) }, name, el("span", {}, String(lines)));
  button.setAttribute("aria-label", `${name}, ${lines} lines`);
  button.dataset.name = name;
  $("examples").append(el("li", {}, button));
}
function mark(name) {
  for (const b of $("examples").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.name === name));
  $("roo").setAttribute("aria-pressed", String(name === GAME));
}
const GAME = "Roo dodge";
$("roo").onclick = () => { open(rooDodge, GAME); run(); };
function open(source, name) {
  editor.setValue(source);
  editor.clearHistory();
  mark(name);
  stop();
  showTab("code");
  $("out").replaceChildren(el("p", { className: "hint" }, "Hit Run it, or press Ctrl+Enter (⌘+Enter on a Mac)."));
  history.replaceState(null, "", location.pathname + location.search);
}

// ------------------------------------------------------------------ check as you type
let marks = [];
let lintTimer = 0;
function clearMarks() { marks.forEach((m) => m.clear()); marks = []; }
function markError({ line, col, len }) {
  clearMarks();
  if (!line) return;
  const at = line - 1;
  const handle = editor.addLineClass(at, "background", "oops-line");
  marks.push({ clear: () => editor.removeLineClass(handle, "background", "oops-line") });
  if (col) marks.push(editor.markText({ line: at, ch: col - 1 }, { line: at, ch: col - 1 + (len || 1) }, { className: "oops" }));
}
function check() {
  try {
    const { js } = compile(editor.getValue(), { target: "esmodule" });
    colour(js || "// nothing yet", "javascript", $("js"));
    $("lint").textContent = "";
    clearMarks();
  } catch (err) {
    if (!err.problem) throw err;
    colour("// Fix the mistake first and the JavaScript will turn up here.", "javascript", $("js"));
    $("lint").textContent = `Line ${err.line}: ${err.problem}`;
    markError(err);
  }
}
editor.on("change", (_, change) => {
  clearTimeout(lintTimer);
  if (change.origin === "setValue") return check();
  mark(null);
  clearMarks();
  $("lint").textContent = "";
  lintTimer = setTimeout(check, 700); // don't nag mid-word
});

// ------------------------------------------------------------------ running
const runner = $("runner");
let ready = false;
let queued = null;
let runId = 0;
let running = false;

const post = (m) => runner.contentWindow.postMessage(m, "*");
function setRunning(on, status = "") {
  running = on;
  $("run").textContent = on ? "Stop" : "Run it";
  $("status").textContent = status;
}
function showTelly(on) {
  runner.hidden = !on;
  if (!on) $("big").hidden = true;
  $("workbench").classList.toggle("telly", on);
}
function stop() {
  runId++;
  showTelly(false);
  queued = null;
  if (ready) post({ type: "stop" });
  setRunning(false);
}
function run() {
  if (running) return stop();
  clearTimeout(lintTimer);
  check();
  showTelly(false);
  showTab("out");
  $("out").replaceChildren();
  runId++;
  setRunning(true, "Running");
  const job = { type: "run", id: runId, source: editor.getValue() };
  if (ready) post(job); else queued = job;
}
$("run").onclick = run;
$("big").onclick = () => { runner.requestFullscreen().catch(() => {}); runner.focus(); };

const HEADINGS = { thrown: "Bugger!", runtime: "She's cooked." };
const DIAMOND = '<svg viewBox="0 0 54 54" aria-hidden="true"><rect x="10" y="10" width="34" height="34" rx="4" transform="rotate(45 27 27)" fill="none" stroke="#000" stroke-width="3.5"/><path d="M27 15v15M27 34.5v5" stroke="#000" stroke-width="5"/></svg>';
function showError(e) {
  const box = el("div");
  box.innerHTML = DIAMOND;
  box.append(el("strong", {}, HEADINGS[e.kind] || "Strewth!"), el("p", {}, e.problem));
  if (e.hint) box.append(el("p", {}, e.hint));
  if (e.line) {
    box.append(el("button", { type: "button", onclick: () => { if (narrow.matches) showTab("code"); editor.focus(); editor.setCursor({ line: e.line - 1, ch: (e.col || 1) - 1 }); } }, `Go to line ${e.line}`));
    markError(e);
  }
  const plate = el("div", { className: "warning" }, box);
  plate.setAttribute("role", "alert");
  $("out").append(plate);
  plate.scrollIntoView({ block: "nearest" });
}

addEventListener("message", ({ source, data }) => {
  if (source !== runner.contentWindow) return;
  if (data.type === "ready") {
    if (ready) return;
    ready = true;
    if (queued) { post(queued); queued = null; }
    return;
  }
  if (data.id !== runId) return;
  const out = $("out");
  if (data.type === "print") {
    const atBottom = out.scrollHeight - out.scrollTop - out.clientHeight < 40;
    out.append(el("div", {}, data.text || " "));
    if (atBottom) out.scrollTop = out.scrollHeight;
  }
  if (data.type === "loading") $("status").textContent = `Fetching ${data.name}`;
  if (data.type === "telly") {
    showTelly(true);
    $("status").textContent = "";
    $("big").hidden = !document.fullscreenEnabled;
    if (narrow.matches) $("workbench").scrollIntoView({ block: "nearest" });
    runner.focus();
  }
  if (data.type === "ask") {
    const input = el("input", { autocomplete: "off" });
    input.setAttribute("aria-label", data.name);
    const form = el("form", {}, el("label", {}, `${data.name}?`), input, el("button", {}, "Righto"));
    form.onsubmit = (e) => { e.preventDefault(); form.replaceWith(el("div", {}, `${data.name}? ${input.value}`)); post({ type: "answer", text: input.value }); };
    out.append(form);
    input.focus();
  }
  if (data.type === "done") {
    // Something on the telly keeps going until it's stopped
    if ($("workbench").classList.contains("telly")) return $("status").textContent = "";
    setRunning(false);
    if (!out.childNodes.length) out.append(el("p", { className: "hint" }, "It ran, but it didn't print anything. Crikey! is how you print."));
  }
  if (data.type === "error") { setRunning(false); showError(data); }
  if (data.type === "stuck") {
    showTelly(false);
    setRunning(false);
    showError({ kind: "runtime", problem: "It got stuck, so it's been switched off.", hint: "There's probably a loop that never ends. Check that something inside it changes." });
  }
});

post({ type: "hello" }); // in case it was ready before we were

// ------------------------------------------------------------------ tabs
// Works a row of tabs, arrow keys and all. show(id) does the rest.
function tabs(row, show) {
  const all = [...row.querySelectorAll("[role=tab]")];
  const pick = (tab) => {
    for (const t of all) { t.setAttribute("aria-selected", String(t === tab)); t.tabIndex = t === tab ? 0 : -1; }
    show(tab.id.replace("tab-", ""));
  };
  for (const t of all) {
    t.onclick = () => pick(t);
    t.onkeydown = (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!step) return;
      const seen = all.filter((x) => x.offsetParent);
      const to = seen[(seen.indexOf(t) + step + seen.length) % seen.length];
      pick(to);
      to.focus();
    };
  }
  return (name) => pick($("tab-" + name));
}
const pickView = tabs($("workbench"), (view) => {
  $("workbench").dataset.view = view;
  editor.refresh(); // it can't measure itself while it's hidden
});
// There's no Code tab on a wide screen, because the code is always there
function showTab(view) { pickView(view === "code" && !narrow.matches ? "out" : view); }
narrow.addEventListener("change", () => { if ($("workbench").dataset.view === "code") showTab("code"); });
tabs(document.querySelector(".guide"), (name) => {
  for (const [tab, panel] of [["cheat", "cheat-sheet"], ["setup", "setup"], ["ai", "ai"]]) $(panel).hidden = tab !== name;
});

// ------------------------------------------------------------------ sharing
// The whole program goes in the link, so there's nothing to store.
const toBase64 = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64 = (text) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function copy(button, text) {
  const label = button.dataset.label ||= button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = "Copied"; }
  catch { button.textContent = "Couldn't copy"; }
  setTimeout(() => { button.textContent = label; }, 1600);
}
$("share").onclick = async () => {
  history.replaceState(null, "", "#code=" + toBase64(new TextEncoder().encode(editor.getValue())));
  await copy($("share"), location.href);
};
function openLink() {
  const code = location.hash.match(/^#code=(.+)$/);
  if (!code) return false;
  try { const hash = location.hash; open(new TextDecoder().decode(fromBase64(code[1])), null); history.replaceState(null, "", hash); return true; }
  catch { return false; }
}
addEventListener("hashchange", openLink);

// ------------------------------------------------------------------ reference
const code = (text, language) => { const td = el("td", { className: "cm-s-road" }); colour(text, language, td, 3); return td; };
reference.forEach(([title, rows], i) => {
  const body = el("tbody", {}, ...rows.map(([js, slang]) => el("tr", {}, code(js, "javascript"), code(slang, "slanglang"))));
  // Folded up on a phone, apart from the first
  $("reference").append(el("details", { open: !narrow.matches || i === 0 }, el("summary", {}, title), el("table", {}, body)));
});
const cheatSheet = () => `SlangLang is a joke programming language in Australian slang that compiles to JavaScript.
Write SlangLang code only, using the rules and examples below. Names should be funny and Australian.

Rules
- Indenting the next line by 2 spaces starts a block. There is no colon. A statement ends at the end of the line or with a full stop.
- "x is 5" sets x. There are no symbols for operators, and names can have several words.
- "then" calls a method, and spaces become camelCase: text then to upper case.
- Arguments are separated by commas, never "and". Put brackets round a call when more arguments follow it.
- Inside a function, "our x is ..." changes a variable from outside it.

JavaScript, then the same thing in SlangLang
${reference.map(([title, rows]) => `\n## ${title}\n${rows.map(([js, slang]) => `\nJS: ${js}\n${slang}`).join("\n")}`).join("\n")}

A full program
${presets["She's cooked"]}

Now write a SlangLang program that: `;
$("cheat").onclick = () => copy($("cheat"), cheatSheet());


// ------------------------------------------------------------------ setting up
$("install").textContent = "npm install -g github:in03/SlangLang";
for (const b of document.querySelectorAll("[data-copy]")) b.onclick = () => copy(b, $(b.dataset.copy).textContent);
$("agent").onclick = () => copy($("agent"), `Set me up to write SlangLang, an Australian programming language that compiles to JavaScript.

Read ${new URL("agents.txt", location.href.split("#")[0])} and follow it: install the language, add the SlangLang skill, and set up my editor if I want it. Then write a short, funny SlangLang program, run it with aussie, and show me the output.`);

if (!openLink()) open(presets["G'day"], "G'day");
