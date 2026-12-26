// Runs one program. Lives in a worker inside a sandboxed frame, so it can be
// switched off if it never stops, and can't touch the page or its cookies.
const { run, explain, show, SlangError } = require("../runtime.js");

const MOST_LINES = 2000;
const NODE_ONLY = new Set(["fs", "fs/promises", "os", "child_process", "http", "https", "net", "worker_threads", "readline"]);
let printed = 0;
let answer = null;

const print = (...values) => {
  if (++printed > MOST_LINES) throw new SlangError(`That's ${MOST_LINES.toLocaleString()} lines, which is plenty.`, {}, "Is there a loop that never ends?");
  postMessage({ type: "print", text: values.map((v) => show(v)).join(" ") });
};
const console = { log: print, info: print, warn: print, error: print };

// The telly: a screen to draw on, and which keys are down.
//   chuck in screen and keys from telly.
const keys = { left: false, right: false, up: false, down: false, space: false };
let telly = null;
let plugIn = null;
function getTelly() {
  telly ||= new Promise((done, fail) => { plugIn = { done, fail }; postMessage({ type: "telly" }); });
  return telly;
}

async function load(from) {
  if (from === "telly") return getTelly();
  if (/^\.{0,2}\//.test(from) || from.endsWith(".slang")) throw new SlangError("The playground can't see your files.", {}, "Run it on your computer with aussie to chuck in your own.");
  if (NODE_ONLY.has(from.replace(/^node:/, ""))) throw new SlangError(`'${from}' only works on your computer, not in a browser.`, {}, "Run it with aussie instead.");
  const url = /^https:\/\//.test(from) ? from : `https://esm.sh/${from}`;
  postMessage({ type: "loading", name: from });
  try { return await import(url); }
  catch (err) {
    throw Object.assign(new SlangError(`Couldn't chuck in '${from}'.`, {}, "Check the name on npmjs.com, and that you're online."), { cause: err });
  }
}

const gimme = (name) => new Promise((done) => { answer = done; postMessage({ type: "ask", name }); });

function fail(err) {
  const e = explain(err);
  postMessage({ type: "error", kind: e.kind, problem: e.problem, hint: e.hint, line: e.line, col: e.col, len: e.len });
}

self.addEventListener("message", ({ data }) => {
  if (data.type === "ping") postMessage({ type: "pong" });
  if (data.type === "key") keys[data.name] = data.down;
  if (data.type === "screen") {
    if (data.screen) plugIn.done({ screen: data.screen, keys });
    else plugIn.fail(new SlangError("This browser can't give programs a telly.", {}, "Try an up-to-date Chrome, Edge, Firefox or Safari."));
  }
  if (data.type === "answer" && answer) { answer(data.text); answer = null; }
  if (data.type === "run") run(data.source, { console, load, gimme }).then(() => postMessage({ type: "done" }), fail);
});
// Things that break later on, like in a timer
self.addEventListener("error", (e) => { e.preventDefault(); fail(e.error || e); });
self.addEventListener("unhandledrejection", (e) => { e.preventDefault(); fail(e.reason); });
