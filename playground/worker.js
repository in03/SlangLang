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

// The UHF radio: talks straight to other browsers on the same channel. The page
// does the real work, because browsers don't let workers make the connection.
//   chuck in tune from uhf.
//   radio is hang on howbout tune with "40"
const radio = {
  mates: 0,
  heard: [], moved: [], waiting: null,
  /** Sends something to everyone on the channel. */
  yell: (data) => postMessage({ type: "uhf", action: "yell", data }),
  /** Runs a function whenever something comes in. */
  listen: (then) => { radio.heard.push(then); },
  /** Runs a function with the number of mates whenever someone comes or goes. */
  rollCall: (then) => { radio.moved.push(then); if (radio.mates) then(radio.mates); },
};
const uhf = {
  tune: (channel) => new Promise((done, fail) => {
    if (!String(channel ?? "").trim()) throw new SlangError("You need to pick a channel.", {}, 'Like this: howbout tune with "40"');
    if (radio.waiting) throw new SlangError("You're already on a channel.");
    radio.waiting = { done, fail };
    postMessage({ type: "uhf", action: "tune", channel: String(channel) });
  }),
};
function onRadio({ event, data, mates }) {
  if (event === "tuned") radio.waiting.done(radio);
  if (event === "failed") radio.waiting.fail(new SlangError("Can't get anything on the UHF.", {}, data));
  if (event === "heard") for (const then of radio.heard) then(data);
  if (event === "mates") { radio.mates = mates; for (const then of radio.moved) then(mates); }
}

async function load(from) {
  if (from === "uhf") return uhf;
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
  if (data.type === "uhf") onRadio(data);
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
