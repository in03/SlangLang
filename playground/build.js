#!/usr/bin/env node
// Builds the playground into playground/dist. Works with Node or Bun.
const fs = require("fs");
const path = require("path");
const esbuild = require("esbuild");
const { compile, formatError } = require("../runtime.js");

const here = (...p) => path.join(__dirname, ...p);
const dist = here("dist");
const examples = here("..", "examples");

// Don't ship a site whose own examples don't compile
const programs = [
  ...Object.entries(require("./presets.js")),
  ...[...fs.readdirSync(examples), ...fs.readdirSync(path.join(examples, "playground")).map((f) => `playground/${f}`)].filter((f) => f.endsWith(".slang")).map((f) => [f, fs.readFileSync(path.join(examples, f), "utf8")]),
];
for (const [file, source] of programs) {
  try { compile(source); }
  catch (err) {
    console.error(formatError(Object.assign(err, { file, source })));
    process.exit(1);
  }
}

const options = { loader: { ".slang": "text" }, bundle: true, minify: true, target: ["es2022"], logLevel: "error" };
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
esbuild.buildSync({ ...options, entryPoints: { app: here("app.js") }, format: "iife", outdir: dist });
esbuild.buildSync({ ...options, entryPoints: { app: here("style.css") }, outdir: dist, loader: { ".woff2": "file" } });
const worker = esbuild.buildSync({ ...options, entryPoints: [here("worker.js")], format: "iife", write: false }).outputFiles[0].text;
const peerjs = esbuild.buildSync({ ...options, stdin: { contents: 'window.Peer = require("peerjs").Peer;', resolveDir: here("..") }, format: "iife", write: false }).outputFiles[0].text;
const inline = (code) => () => code.replace(/<\/script/gi, "<\\/script");
fs.writeFileSync(path.join(dist, "runner.html"), fs.readFileSync(here("runner.html"), "utf8")
  .replace("/*WORKER*/", inline(worker))
  .replace("/*PEERJS*/", inline(peerjs))
  // SLANG_BROKER='{"host":"localhost","port":9000}' uses your own PeerJS server
  .replace("/*BROKER*/{}", () => process.env.SLANG_BROKER || "{}"));
for (const f of ["index.html", "icon.svg"]) fs.copyFileSync(here(f), path.join(dist, f));

// Everything a coding agent or an editor needs to get set up
const site = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "slanglang.trevatt.co"}`;
fs.writeFileSync(path.join(dist, "agents.txt"), fs.readFileSync(here("agents.txt"), "utf8").replaceAll("{{SITE}}", site));
fs.cpSync(here("..", "skills", "slanglang"), path.join(dist, "skill"), { recursive: true });
fs.copyFileSync(here("..", "spec.md"), path.join(dist, "spec.md"));
require("../tools/build-vsix.js")(path.join(dist, "slanglang.vsix"));
console.log(`Built playground/dist (${programs.length} examples checked)`);

if (process.argv.includes("--serve")) {
  esbuild.context({}).then((c) => c.serve({ servedir: dist, port: Number(process.env.PORT) || 3000 }))
    .then(({ port }) => console.log(`Have a look at http://localhost:${port}`));
}
