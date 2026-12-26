// SlangLang compiler: syntax tree -> JavaScript.
//
//   transpile(source, target)  -> JavaScript as a string (that's the module itself)
//   compile(source, options)   -> { js, lines, isAsync, exports, ast }
//
// Two passes over the tree. `resolve` works out what every name refers to and
// where it should be declared; `generate` writes the JavaScript.

const parse = require("./grammar.js");
const { SlangError } = require("./lexer.js");

// Names JavaScript won't let us use as they are, or that our output relies on.
const TAKEN = new Set(("break case catch class const continue debugger default delete do else enum export extends false finally for " +
  "function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static " +
  "await async eval arguments implements interface package private protected public undefined NaN Infinity console Object Error Array require").split(" "));
const jsName = (name) => (TAKEN.has(name) ? name + "_" : name);

// JavaScript things you can use without chucking them in first.
const GLOBALS = new Set(("Math JSON Object Array String Number Boolean Date Map Set WeakMap WeakSet Promise RegExp Symbol BigInt Error TypeError " +
  "RangeError Intl console globalThis process window document navigator localStorage fetch URL URLSearchParams Headers Request Response " +
  "AbortController TextEncoder TextDecoder Uint8Array ArrayBuffer Buffer crypto performance structuredClone setTimeout clearTimeout " +
  "setInterval clearInterval requestAnimationFrame cancelAnimationFrame queueMicrotask parseInt parseFloat isNaN isFinite encodeURIComponent decodeURIComponent undefined NaN Infinity").split(" "));

// Libraries that are already built in to JavaScript.
const BUILT_IN = { math: "Math", maths: "Math", json: "JSON" };

const camel = (name) => name.replace(/_+([\p{L}\p{N}])/gu, (_, c) => c.toUpperCase());
const pretty = (name) => name.replace(/_/g, " ");
const isSlangFile = (lib) => /\.slang$/.test(lib);

/** The closest match to a mistyped name, if there's a believable one. */
function closest(word, options) {
  const distance = (a, b) => {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    let last = null;
    for (let i = 1; i <= a.length; i++) {
      const before = last;
      last = row;
      row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        // Two letters the wrong way round is one mistake
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
      }
    }
    return row[b.length];
  };
  let best = null, score = Math.max(1, Math.floor(word.length / 3)) + 0.5;
  for (const option of options) {
    const d = distance(word.toLowerCase(), option.toLowerCase());
    if (d < score) { best = option; score = d; }
  }
  return best;
}

// =============================================================================
// Pass 1: names
// =============================================================================
// One Scope per function, one Block per indented body. Setting a name:
//   - changes it if this function already has it
//   - otherwise makes a new one, declared in the smallest block that covers every use
// `our name is ...` reaches out and changes the one outside the function.

class Block {
  constructor(parent, scope) {
    this.parent = parent;
    this.scope = scope;
    this.depth = parent ? parent.depth + 1 : 0;
    this.locals = new Map(); // loop counters and caught errors
    this.hoisted = [];       // names to declare at the top of this block
  }
}
class Scope {
  constructor(parentBlock, node) {
    this.parentBlock = parentBlock;
    this.node = node;
    this.names = new Map();
    this.outerReads = new Map();
  }
}

function resolve(ast) {
  const allVars = [];
  const rootScope = new Scope(null, null);
  const root = new Block(null, rootScope);
  ast.block = root;

  const declare = (scope, id, kind, block, name = id.name) => {
    const v = { name, js: jsName(name), kind, blocks: block ? [block] : [], first: null, at: id.at };
    scope.names.set(name, v);
    allVars.push(v);
    return v;
  };

  // Look for a name from `block` outwards. Returns the variable and whose it is.
  function find(name, block) {
    for (let b = block; b; ) {
      if (b.locals.has(name)) return { v: b.locals.get(name), scope: b.scope, block: b };
      if (!b.parent) return null;
      b = b.parent;
    }
    return null;
  }
  function lookup(name, block) {
    for (let b = block; b; ) {
      for (let c = b; c; c = c.parent) if (c.locals.has(name)) return { v: c.locals.get(name), scope: c.scope, from: b };
      if (b.scope.names.has(name)) return { v: b.scope.names.get(name), scope: b.scope, from: b };
      b = b.scope.parentBlock;
    }
    return null;
  }
  // "the parcel" and "parcel" are the same bloke, unless you've got both.
  function lookupLoose(name, block) {
    return lookup(name, block) || lookup(name.startsWith("the_") ? name.slice(4) : "the_" + name, block);
  }
  function visible(block) {
    const names = new Set(GLOBALS);
    for (let b = block; b; b = b.scope.parentBlock) {
      for (let c = b; c; c = c.parent) for (const k of c.locals.keys()) names.add(k);
      for (const k of b.scope.names.keys()) names.add(k);
    }
    return [...names];
  }

  function use(id, block) {
    const hit = lookupLoose(id.name, block);
    if (hit) {
      id.v = hit.v;
      hit.v.blocks.push(hit.from);
      if (hit.scope !== block.scope && !block.scope.outerReads.has(id.name)) block.scope.outerReads.set(id.name, id);
      return;
    }
    if (GLOBALS.has(id.name)) { id.global = true; return; }
    const later = assignedLater(id.name, block);
    if (later) {
      throw new SlangError(`'${pretty(id.name)}' gets used here before it's been set.`, id.at, `It isn't set until line ${later.line}. Move that line up.`);
    }
    const near = closest(id.name, visible(block));
    throw new SlangError(`Never heard of '${pretty(id.name)}'.`, id.at, near ? `Did you mean '${near}'?` : `Set it first: ${id.name} is ...`);
  }
  function assignedLater(name, block) {
    let found = null;
    const scan = (nodes) => {
      for (const n of nodes || []) {
        if (found) return;
        if ((n.type === "Assign" || n.type === "Input") && n.target.name === name && !n.our) found = n.target.at;
        for (const b of [n.type === "Function" ? null : n.body, n.otherwise, n.handler, n.finalizer]) if (Array.isArray(b)) scan(b);
        for (const e of n.elifs || []) scan(e.body);
      }
    };
    const body = block.scope.node ? block.scope.node.body : ast;
    scan(Array.isArray(body) ? body : []);
    return found;
  }

  function set(node, id, block) {
    let v = find(id.name, block)?.v || block.scope.names.get(id.name);
    if (v && v.kind === "import") throw new SlangError(`'${pretty(id.name)}' was chucked in from a library, so you can't change it.`, id.at, "Pick another name.");
    if (!v) {
      const read = block.scope.outerReads.get(id.name);
      if (read) {
        throw new SlangError(`'${pretty(id.name)}' lives outside this function, and it's already been read in here.`, id.at,
          `To change the outside one, say: our ${id.name} is ...\nTo make a separate one, use a different name.`);
      }
      v = declare(block.scope, id, "let", null);
      v.first = node;
      v.firstBlock = block;
    }
    v.blocks.push(block);
    id.v = v;
  }

  const later = []; // function bodies wait until everything outside them is known

  function predeclareFunctions(body, block) {
    for (const n of body) {
      if (n.type !== "Function") continue;
      if (n.id.name === undefined) continue;
      const v = block.scope.names.get(n.id.name) || declare(block.scope, n.id, "function", block);
      n.id.v = v;
    }
  }

  function walkBlock(body, parent, scope = parent.scope, locals = []) {
    const block = new Block(parent && parent.scope === scope ? parent : null, scope);
    for (const [id, kind] of locals) {
      const v = { name: id.name, js: jsName(id.name), kind, blocks: [], at: id.at };
      id.v = v;
      block.locals.set(id.name, v);
    }
    body.block = block;
    walkAll(body, block);
    return block;
  }
  function walkAll(body, block) {
    predeclareFunctions(body, block);
    for (const n of body) statement(n, block);
  }

  function functionBody(node, params, body, block) {
    const scope = new Scope(block, node);
    for (const p of params) {
      if (scope.names.has(p.name)) throw new SlangError(`There are two parameters called '${pretty(p.name)}'.`, p.at, "Give one of them another name.");
      if (p.fallback) expr(p.fallback, block);
      p.v = declare(scope, p, "param", null);
    }
    if (Array.isArray(body)) {
      const b = new Block(null, scope);
      body.block = b;
      walkAll(body, b);
    } else {
      expr(body, new Block(null, scope));
    }
  }

  function markAsync(block) {
    const node = block.scope.node;
    if (node) node.isAsync = true;
    else ast.isAsync = true;
  }

  function inLoop(block) {
    for (let b = block; b; b = b.parent) if (b.isLoop) return true;
    return false;
  }
  function loopBody(node, block, locals) {
    const b = new Block(block, block.scope);
    b.isLoop = true;
    for (const id of locals) {
      if (!id) continue;
      const v = { name: id.name, js: jsName(id.name), kind: "loop", blocks: [], at: id.at };
      id.v = v;
      b.locals.set(id.name, v);
    }
    node.body.block = b;
    walkAll(node.body, b);
  }

  function statement(n, block) {
    switch (n.type) {
      case "Print": n.args.forEach((a) => expr(a, block)); break;
      case "Expr": expr(n.expr, block); break;
      case "Assign":
        if (n.target.type === "Index") { expr(n.target, block); expr(n.value, block); break; }
        if (n.our) {
          const outside = block.scope.parentBlock && lookup(n.target.name, block.scope.parentBlock);
          if (!outside) {
            throw new SlangError(block.scope.parentBlock ? `There's no '${pretty(n.target.name)}' outside this function to share.` : "`our` is only for inside functions.",
              n.target.at, block.scope.parentBlock ? `Set it before the function: ${n.target.name} is ...` : `Just say: ${n.target.name} is ...`);
          }
          if (outside.v.kind === "import") set(n, n.target, outside.from);
          n.target.v = outside.v;
          outside.v.blocks.push(outside.from);
          expr(n.value, block);
          break;
        }
        // count is count plus 1, where count is outside the function
        if (!find(n.target.name, block) && !block.scope.names.has(n.target.name) && mentions(n.value, n.target.name) && lookup(n.target.name, block)) {
          throw new SlangError(`'${pretty(n.target.name)}' lives outside this function.`, n.target.at,
            `To change the outside one, say: our ${n.target.name} is ...`);
        }
        expr(n.value, block);
        set(n, n.target, block);
        break;
      case "Input": set(n, n.target, block); markAsync(block); break;
      case "Function":
        later.push(() => functionBody(n, n.params, n.body, block));
        break;
      case "Return":
        if (!block.scope.node) throw new SlangError("You can only `serve` from inside a function.", n.at, "To print something, use Crikey!");
        if (n.value) expr(n.value, block);
        break;
      case "Throw": expr(n.message, block); break;
      case "Suss": expr(n.condition, block); break;
      case "Append": use(n.target, block); n.items.forEach((i) => expr(i, block)); break;
      case "DictAppend": use(n.target, block); n.entries.forEach(([, v]) => expr(v, block)); break;
      case "Remove": use(n.target, block); expr(n.item, block); break;
      case "ForEach": expr(n.target, block); loopBody(n, block, [n.item, n.index]); break;
      case "ForEachDict": expr(n.target, block); loopBody(n, block, [n.key, n.value]); break;
      case "ForRange": expr(n.count, block); loopBody(n, block, [n.item]); break;
      case "Until": expr(n.condition, block); loopBody(n, block, []); break;
      case "Break": case "Continue":
        if (!inLoop(block)) {
          throw new SlangError(n.type === "Break" ? "There's no loop here to rack off from." : "There's no loop here to carry on with.", n.at, "It only works inside scoffin, dealin, pass, every or til.");
        }
        break;
      case "If":
        expr(n.condition, block);
        walkBlock(n.body, block);
        for (const e of n.elifs) { expr(e.condition, block); walkBlock(e.body, block); }
        if (n.otherwise) walkBlock(n.otherwise, block);
        break;
      case "Try":
        walkBlock(n.body, block);
        if (n.handler) walkBlock(n.handler, block, block.scope, n.error ? [[n.error, "caught"]] : []);
        if (n.finalizer) walkBlock(n.finalizer, block);
        break;
      case "Import": case "ImportAll": case "ImportModule": {
        if (block !== root) throw new SlangError("`chuck in` has to be at the top level, not inside a block.", n.at, "Move it to the top of the file.");
        const add = (id, name = id.name) => {
          if (rootScope.names.has(name)) throw new SlangError(`There's already something called '${pretty(name)}'.`, id.at, "Give it a nickname: chuck in lodash, mates call it dash.");
          const v = declare(rootScope, id, "import", root, name);
          v.library = !isSlangFile(n.from.name);
          return v;
        };
        if (n.type === "Import") for (const id of n.names) id.v = add(id);
        else {
          const id = n.alias || n.from;
          if (!n.alias && !/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(id.name)) {
            throw new SlangError(`"${id.name}" needs a nickname before you can use it.`, id.at, `Like this: chuck in "${id.name}", mates call it ${id.name.replace(/\.\w+$/, "").split(/[^\p{L}]+/u).filter(Boolean).pop() || "bruce"}.`);
          }
          n.v = add(id);
          // chuck in the lot from fs. used to be called fsmodule
          if (n.type === "ImportAll" && !n.alias) rootScope.names.set(id.name + "module", n.v);
        }
        break;
      }
      default: throw new Error("Unknown statement: " + n.type);
    }
  }

  function mentions(node, name) {
    if (!node || typeof node !== "object") return false;
    if (node.type === "Key") return false;
    if (node.type === "Ident" && node.name === name) return true;
    if (node.type === "Lambda" && node.params.some((p) => p.name === name)) return false;
    return Object.entries(node).some(([k, v]) => k !== "at" && k !== "method" && (Array.isArray(v) ? v.some((x) => mentions(x, name)) : mentions(v, name)));
  }

  function expr(n, block) {
    switch (n.type) {
      case "Bool": case "Null": case "String": case "Number": break;
      case "Ident": use(n, block); break;
      case "Binary": expr(n.left, block); expr(n.right, block); break;
      case "Unary": case "IsEmpty": expr(n.value, block); break;
      case "Await": expr(n.value, block); markAsync(block); break;
      case "Method": expr(n.target, block); n.args.forEach((a) => expr(a, block)); break;
      case "Call": case "New": expr(n.callee, block); n.args.forEach((a) => expr(a, block)); break;
      case "Index": {
        expr(n.target, block);
        if (n.key.type !== "Key") { expr(n.key, block); break; }
        // Always the word itself. If there's a variable called that too, make them say which.
        const id = n.key.id;
        if (lookup(id.name, block)) {
          const from = n.target.type === "Ident" ? n.target.name : "...";
          throw new SlangError(`'${pretty(id.name)}' is a variable here too, so this could mean two things.`, id.at,
            `For the thing called "${id.name}": grab "${id.name}" from ${from}\nFor whatever ${pretty(id.name)} is: grab ${from} at ${pretty(id.name)}`);
        }
        const t = n.target;
        const fromJS = t.global || (t.v && t.v.library);
        n.key.text = fromJS ? camel(id.name) : id.name;
        break;
      }
      case "At": expr(n.target, block); expr(n.index, block); break;
      case "Slice": expr(n.target, block); expr(n.from, block); expr(n.to, block); break;
      case "Pop": expr(n.target, block); break;
      case "List": n.items.forEach((i) => expr(i, block)); break;
      case "Dict": n.entries.forEach(([, v]) => expr(v, block)); break;
      case "Lambda": functionBody(n, n.params, n.body, block); break;
      default: throw new Error("Unknown expression: " + n.type);
    }
  }

  walkAll(ast, root);
  while (later.length) later.shift()();

  // Decide where each variable gets declared.
  for (const v of allVars) {
    if (v.kind !== "let") continue;
    let home = v.firstBlock;
    for (let b of v.blocks) {
      while (b.depth > home.depth) b = b.parent;
      while (home.depth > b.depth) home = home.parent;
      while (b !== home) { b = b.parent; home = home.parent; }
    }
    v.home = home;
    if (home === v.firstBlock) v.first.declares = v;
    else home.hoisted.push(v);
  }
  return { rootScope, root };
}

// =============================================================================
// Pass 2: JavaScript
// =============================================================================
const PREC = { "||": 1, "&&": 2, "===": 3, "!==": 3, "==": 3, "!=": 3, ">": 4, "<": 4, ">=": 4, "<=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "%": 6 };
const UNARY = 7, POSTFIX = 8, ATOM = 9;

// Little helpers, only included in the output when something needs them.
const HELPERS = {
  $isEmpty: "const $isEmpty = (x) => x == null || (x.length ?? x.size ?? Object.keys(x).length) === 0;",
  $ditch: "const $ditch = (list, item) => { const i = list.indexOf(item); if (i >= 0) list.splice(i, 1); };",
  $upTo: 'const $upTo = (n) => { if (typeof n !== "number") throw new TypeError("$count"); return n; };',
};
// These are properties in JavaScript, so `goodies then length` shouldn't call them.
const PROPERTIES = new Set(["length", "size", "message"]);

function generate(ast, info, options) {
  const { target, exports } = options;
  const lines = [];   // [javascript, slang line number]
  const helpers = new Set();
  const imports = []; // import statements have to sit above everything else
  let depth = 0;
  let line = 0;

  const emit = (text, at = line) => { for (const t of text.split("\n")) lines.push(["  ".repeat(depth) + t, at]); };
  const helper = (name) => { helpers.add(name); return name; };
  const str = JSON.stringify;
  const commas = (nodes) => nodes.map((n) => ex(n)).join(", ");
  const id = (n) => (n.v ? n.v.js : n.name);
  const key = (name) => (/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(name) && name !== "__proto__" ? name : name === "__proto__" ? '["__proto__"]' : str(name));
  const param = (p) => (p.fallback ? `${p.v.js} = ${ex(p.fallback)}` : p.v.js);

  /** JavaScript for an expression, bracketed if it binds looser than `min`. */
  function ex(n, min = 0) {
    const [code, prec] = raw(n);
    return prec < min ? `(${code})` : code;
  }
  function raw(n) {
    switch (n.type) {
      case "Bool": return [String(n.value), ATOM];
      case "Null": return ["null", ATOM];
      case "String": return [str(n.value), ATOM];
      case "Number": return [String(n.value), UNARY];
      case "Ident": return [id(n), ATOM];
      case "List": return [`[${commas(n.items)}]`, ATOM];
      case "Dict": return [n.entries.length ? `{ ${n.entries.map(([k, v]) => {
        const name = key(k.name), value = ex(v);
        return name === value ? name : `${name}: ${value}`;
      }).join(", ")} }` : "{}", ATOM];
      case "Binary": {
        let { op } = n;
        // `is nothin` covers both of JavaScript's nothings
        if ((op === "===" || op === "!==") && (n.left.type === "Null" || n.right.type === "Null")) op = op.slice(0, 2);
        const p = PREC[op];
        return [`${ex(n.left, p)} ${op} ${ex(n.right, p + 1)}`, p];
      }
      case "Unary": {
        const v = ex(n.value, UNARY);
        return [n.op + (n.op === "-" && v.startsWith("-") ? `(${v})` : v), UNARY];
      }
      case "Await": return [`await ${ex(n.value, UNARY)}`, UNARY];
      case "IsEmpty": return [`${n.not ? "!" : ""}${helper("$isEmpty")}(${ex(n.value)})`, n.not ? UNARY : POSTFIX];
      case "Method": {
        const m = camel(n.method.name);
        const t = ex(n.target, POSTFIX);
        return [PROPERTIES.has(m) && !n.args.length ? `${t}.${m}` : `${t}.${m}(${commas(n.args)})`, POSTFIX];
      }
      case "Call": return [`${ex(n.callee, POSTFIX)}(${commas(n.args)})`, POSTFIX];
      case "New": return [`new ${ex(n.callee, ATOM)}(${commas(n.args)})`, POSTFIX];
      case "Index": {
        const t = ex(n.target, POSTFIX);
        const k = n.key.type === "Key" ? n.key.text : n.key.type === "String" ? n.key.value : null;
        if (k === null) return [`${t}[${ex(n.key)}]`, POSTFIX];
        return [/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(k) ? `${t}.${k}` : `${t}[${str(k)}]`, POSTFIX];
      }
      case "At": return [`${ex(n.target, POSTFIX)}.at(${ex(n.index)})`, POSTFIX];
      case "Slice": return [`${ex(n.target, POSTFIX)}.slice(${ex(n.from)}, ${ex(n.to)})`, POSTFIX];
      case "Pop": return [`${ex(n.target, POSTFIX)}.${n.first ? "shift" : "pop"}()`, POSTFIX];
      case "Lambda": {
        const body = ex(n.body, 0);
        const ps = n.params.map(param).join(", ");
        return [`${n.isAsync ? "async " : ""}(${ps}) => ${n.body.type === "Dict" ? `(${body})` : body}`, 0];
      }
    }
    throw new Error("Unknown expression: " + n.type);
  }

  function body(nodes) {
    depth++;
    const hoisted = nodes.block.hoisted;
    if (hoisted.length) emit(`let ${hoisted.map((v) => v.js).join(", ")};`);
    nodes.forEach(st);
    depth--;
  }
  function count(n) {
    return ["Number", "Binary"].includes(n.type) || (n.type === "Method" && PROPERTIES.has(n.method.name)) ? ex(n, 5) : `${helper("$upTo")}(${ex(n)})`;
  }

  function st(n) {
    line = n.at.line;
    switch (n.type) {
      case "Print": return emit(`console.log(${commas(n.args)});`);
      case "Expr": {
        const code = ex(n.expr);
        return emit(code.startsWith("{") ? `(${code});` : `${code};`);
      }
      case "Assign": {
        const left = n.target.type === "Index" ? ex(n.target) : id(n.target);
        return emit(`${n.declares ? "let " : ""}${left} = ${ex(n.value)};`);
      }
      case "Function":
        emit(`${n.isAsync ? "async " : ""}function ${id(n.id)}(${n.params.map(param).join(", ")}) {`);
        body(n.body);
        return emit("}");
      case "Return": return emit(n.value ? `return ${ex(n.value)};` : "return;");
      case "Throw": {
        const m = ex(n.message);
        return emit(n.message.type === "Ident" ? `throw ${m} instanceof Error ? ${m} : new Error(${m});` : n.message.type === "New" ? `throw ${m};` : `throw new Error(${m});`);
      }
      case "Suss": return emit(`if (${ex(n.condition)}) throw new Error(${str(`That's suss: ${n.text}`)});`);
      case "Append": return emit(`${id(n.target)}.push(${commas(n.items)});`);
      case "DictAppend": return emit(`Object.assign(${id(n.target)}, ${ex({ type: "Dict", entries: n.entries })});`);
      case "Remove": return emit(`${helper("$ditch")}(${id(n.target)}, ${ex(n.item)});`);
      case "ForEach":
        emit(n.index ? `for (let [${id(n.index)}, ${id(n.item)}] of ${ex(n.target, POSTFIX)}.entries()) {` : `for (let ${id(n.item)} of ${ex(n.target)}) {`);
        body(n.body);
        return emit("}");
      case "ForEachDict":
        emit(`for (let [${id(n.key)}, ${id(n.value)}] of Object.entries(${ex(n.target)})) {`);
        body(n.body);
        return emit("}");
      case "ForRange": {
        const i = id(n.item);
        emit(`for (let ${i} = 0; ${i} < ${count(n.count)}; ${i}++) {`);
        body(n.body);
        return emit("}");
      }
      case "Until": {
        // while (count < 3) reads better than while (!(count >= 3)), but only
        // === flips safely: NaN makes the others lie.
        const c = n.condition;
        const flipped = c.type === "Binary" && c.op === "===" ? { ...c, op: "!==" }
          : c.type === "IsEmpty" ? { ...c, not: !c.not }
          : c.type === "Unary" && c.op === "!" ? c.value : { type: "Unary", op: "!", value: c };
        emit(`while (${ex(flipped)}) {`);
        body(n.body);
        return emit("}");
      }
      case "Break": return emit("break;");
      case "Continue": return emit("continue;");
      case "If":
        emit(`if (${ex(n.condition)}) {`);
        body(n.body);
        for (const e of n.elifs) { line = e.condition.at.line; emit(`} else if (${ex(e.condition)}) {`); body(e.body); }
        if (n.otherwise) { emit("} else {"); body(n.otherwise); }
        return emit("}");
      case "Try":
        emit("try {");
        body(n.body);
        if (n.handler) { emit(n.error ? `} catch (${id(n.error)}) {` : "} catch {"); body(n.handler); }
        if (n.finalizer) { emit("} finally {"); body(n.finalizer); }
        return emit("}");
      case "Input": {
        const ask = target === "hosted" ? `await $gimme(${str(pretty(n.target.name))})`
          : 'await new Promise((done) => { const rl = require("readline").createInterface({ input: process.stdin }); rl.once("line", (text) => { rl.close(); done(text); }); })';
        return emit(`${n.declares ? "let " : ""}${id(n.target)} = ${ask};`);
      }
      case "Import": case "ImportAll": case "ImportModule": return importStatement(n);
    }
    throw new Error("Unknown statement: " + n.type);
  }

  function importStatement(n) {
    const lib = n.from.name;
    const builtIn = Object.hasOwn(BUILT_IN, lib.toLowerCase()) && BUILT_IN[lib.toLowerCase()];
    const pairs = (sep) => (n.names || []).map((x) => {
      const theirs = target === "hosted" || isSlangFile(lib) ? x.name : camel(x.name);
      return theirs === x.v.js ? theirs : `${theirs}${sep}${x.v.js}`;
    }).join(", ");
    if (builtIn) return emit(n.names ? `const { ${(n.names).map((x) => (camel(x.name) === x.v.js ? x.v.js : `${camel(x.name)}: ${x.v.js}`)).join(", ")} } = ${builtIn};` : `const ${n.v.js} = ${builtIn};`);

    if (target === "hosted") {
      ast.isAsync = true;
      return emit(n.names
        ? `const { ${pairs(": ")} } = await $chuckIn(${str(lib)}, ${str(n.names.map((x) => x.name))});`
        : `const ${n.v.js} = await $chuckIn(${str(lib)});`);
    }
    const path = isSlangFile(lib) ? lib.replace(/\.slang$/, ".js") : lib;
    if (target === "esmodule") {
      imports.push([n.names ? `import { ${pairs(" as ")} } from ${str(path)};`
        : `import ${n.type === "ImportAll" || isSlangFile(lib) ? "* as " : ""}${n.v.js} from ${str(path)};`, line]);
      return;
    }
    emit(n.names ? `const { ${pairs(": ")} } = require(${str(path)});` : `const ${n.v.js} = require(${str(path)});`);
  }

  if (info.root.hoisted.length) emit(`let ${info.root.hoisted.map((v) => v.js).join(", ")};`);
  ast.forEach(st);

  const shared = [...new Set(info.rootScope.names.values())].filter((v) => v.kind !== "import" && (v.kind === "function" || v.home === info.root));
  if (exports && target === "hosted") {
    lines.push([`return { ${shared.map((v) => (key(v.name) === v.js ? v.js : `${key(v.name)}: ${v.js}`)).join(", ")} };`, 0]);
  } else if (exports && shared.length) {
    lines.push([`export { ${shared.map((v) => (v.name === v.js ? v.js : `${v.js} as ${v.name}`)).join(", ")} };`, 0]);
  }
  const top = [...imports, ...[...helpers].map((h) => [HELPERS[h], 0])];
  return { lines: [...top, ...lines], exports: shared.map((v) => v.name) };
}

/**
 * options.target:
 *   "commonjs"  require(), for Node and Bun
 *   "esmodule"  import, for bundlers and browsers
 *   "hosted"    calls to $chuckIn() and $gimme(), which runtime.js provides
 * options.exports: also hand back everything at the top level
 */
function compile(source, options = {}) {
  const opts = { target: "commonjs", exports: false, ...options };
  const ast = parse(source);
  const info = resolve(ast);
  const { lines, exports } = generate(ast, info, opts);
  return { js: lines.map((l) => l[0]).join("\n"), lines: lines.map((l) => l[1]), isAsync: !!ast.isAsync, exports, ast };
}

function transpile(source, target = "commonjs") {
  const { js, isAsync } = compile(source, { target });
  if (!isAsync || target !== "commonjs") return js;
  return `(async () => {\n${js.split("\n").map((l) => "  " + l).join("\n")}\n})();`;
}

module.exports = transpile;
Object.assign(module.exports, { transpile, compile, parse, SlangError, closest, camel });
