// SlangLang parser: tokens in, syntax tree out.
//
// A plain recursive descent parser: one function per bit of syntax, one reading
// of every program. The rules are written out in spec.md, section 4.
// Each node carries `at` ({ line, col, len }) so later stages can point at it.

const { lex, SOFT, RESERVED, SlangError } = require("./lexer");

const lc = (t) => (t && t.type === "WORD" ? t.lower : "");
const at = (t) => ({ line: t.line, col: t.col, len: t.len });
const span = (a, b) => (a.line === b.line ? { line: a.line, col: a.col, len: b.col + b.len - a.col } : at(a));

const COMPARE = { tops: ">", cops: "<", equals: "===", is: "===", "isn't": "!==" };
const ADD = { plus: "+", minus: "-" };
const MULTIPLY = { times: "*", dividedby: "/", leftover: "%" };
const INFIX = new Set([...Object.keys(COMPARE), ...Object.keys(ADD), ...Object.keys(MULTIPLY)]);

// What people type out of habit, and what to say instead.
const SYMBOL_HELP = {
  "=": "Use `is` to set something: snags is 5", "==": "Use `equals` to compare", "===": "Use `equals` to compare",
  "!=": "Use `isn't` or `not equals`", "!==": "Use `isn't` or `not equals`",
  ">": "Use `tops`: 5 tops 3", "<": "Use `cops`: 3 cops 5", ">=": "Use `tops or equals`", "<=": "Use `cops or equals`",
  "+": "Use `plus`", "*": "Use `times`", "/": "Use `dividedby`", "%": "Use `leftover`: 7 leftover 2",
  "++": "Use `count is count plus 1`", "+=": "Use `count is count plus 1`", "--": "Use `count is count minus 1`", "-=": "Use `count is count minus 1`",
  "&&": "Use `and`", "||": "Use `or`", "=>": "Use `givin`: snag givin snag times 2",
  "[": "Lists go in an esky: goodies is esky: 1, 2, 3.", "]": "Lists go in an esky: goodies is esky: 1, 2, 3.",
  "{": "Dictionaries go in a tuckshop, and blocks just use indentation.", "}": "Blocks end when the indentation does.",
  ";": "No semicolons here. A new line or a full stop will do.", "#": "Comments start with oi",
  "'": 'Strings use "double quotes" or bloody ... mate', "`": 'Strings use "double quotes" or bloody ... mate',
};

// Foreign words that show up at the start of a line.
const FOREIGN = {
  let: "Just say `name is value`.", const: "Just say `name is value`.", var: "Just say `name is value`.",
  function: "Functions go on the barbie: greet on the barbie with name", def: "Functions go on the barbie: greet on the barbie with name",
  return: "Use `serve`: serve total", print: 'Use Crikey! "gday"', console: 'Use Crikey! "gday"',
  for: "Use `scoffin snag from goodies` for lists, or `pass the parcel, 5` to count.",
  while: "Use `til`, which stops when the condition is true: til count tops 5",
  else: "Use `otherwise` or `or if`.", elif: "Use `or if`.", import: "Use `chuck in`: chuck in sqrt from maths.",
  try: "Use `have a crack`", catch: "Use `she's cooked with err`", throw: "Use `bugger`: bugger \"no pies left\"",
  break: "Use `rack off.`", continue: "Use `carry on.`", await: "Use `hang on`.", new: "Use `fresh`: fresh Date",
};

const CLOSERS = [
  { words: ["fair", "go"], text: "fair go.", for: "function" },
  { words: ["make", "tracks"], text: "make tracks.", for: "if" },
  { words: ["fully", "sick"], text: "fully sick.", for: "til" },
  { words: ["who's"], text: "who's full?", for: "loop" },
];

function parse(source) {
  const toks = lex(source);
  let p = 0;
  let statementStart = 0;
  let slicing = 0; // between `from` and `to`, where `to` isn't part of a name
  let owedDedents = 0; // from a list that ran over several lines

  // ---------------------------------------------------------------- basics
  const peek = (n = 0) => toks[Math.min(p + n, toks.length - 1)];
  const next = () => {
    const t = peek();
    if (t.type === "ERR") throw t.error;
    p++;
    return t;
  };
  const isWord = (w, n = 0) => lc(peek(n)) === w;
  const isPunc = (c, n = 0) => peek(n).type === "PUNC" && peek(n).value === c;
  const isType = (type, n = 0) => peek(n).type === type;
  const words = (...ws) => ws.every((w, i) => isWord(w, i));
  const eatPunc = (c) => (isPunc(c) ? next() : null);
  const eatWord = (w) => (isWord(w) ? next() : null);
  const lineEnd = (n = 0) => ["NL", "EOF", "DEDENT"].includes(peek(n).type);

  function describe(t) {
    if (t.type === "NL" || t.type === "EOF" || t.type === "DEDENT") return "the end of the line";
    if (t.type === "INDENT") return "an indented line";
    if (t.type === "STR") return t.slang ? `bloody ${t.value} mate` : JSON.stringify(t.value);
    return `'${t.raw || t.value}'`;
  }
  function fail(problem, hint, where = peek()) {
    if (peek().type === "ERR") throw peek().error;
    throw new SlangError(problem, at(where), hint);
  }
  function unexpected(wanted, hint) {
    const t = peek();
    if (t.type === "SYM") fail(`SlangLang doesn't use '${t.value}'.`, SYMBOL_HELP[t.value] || "Pretty sure that one's not in the spec.");
    if (t.type === "PUNC" && t.raw === "-") fail("SlangLang doesn't use '-' for sums.", "Use `minus`: 5 minus 3");
    fail(`Expected ${wanted}, but got ${describe(t)}.`, hint);
  }
  const needPunc = (c, wanted, hint) => eatPunc(c) || unexpected(wanted || `'${c}'`, hint);
  const needWord = (w, hint) => eatWord(w) || unexpected(`'${w}'`, hint);

  // ---------------------------------------------------------------- names
  const nameWord = (n = 0) => isType("WORD", n) && !RESERVED.has(lc(peek(n)));
  const phraseAhead = (n) =>
    (slicing && isWord("to", n)) || (isWord("top", n) && isWord("up", n + 1)) || (isWord("divided", n) && isWord("by", n + 1));

  /** One or more words: "the tasty tucker" -> the_tasty_tucker */
  function name(what, hint) {
    if (!nameWord()) {
      const t = peek();
      if (t.type === "WORD") fail(`'${t.value}' is already a SlangLang word, so it can't be ${what}.`, hint || "Pick another name for it.");
      unexpected(what, hint);
    }
    const first = peek();
    const parts = [];
    let last;
    do {
      last = next();
      if (last.value.includes("'")) {
        throw new SlangError("Names can't have an apostrophe in them.", at(last), `Try ${last.value.replace(/'/g, "")}.`);
      }
      parts.push(SOFT.has(last.lower) ? last.lower : last.value);
    } while (nameWord() && !phraseAhead(0) && !peek().cont);
    return { type: "Ident", name: parts.join("_"), at: span(first, last) };
  }

  // Right after `then` it has to be a method, so any word will do: then every, then from.
  // "then starts with with "g"" is startsWith("g").
  function methodName() {
    const first = peek();
    if (first.type !== "WORD") unexpected("a method name", "Like this: name then to upper case");
    const parts = [];
    let last;
    do {
      last = next();
      if (last.value.includes("'")) throw new SlangError(`'${last.value}' can't be a method name.`, at(last), "Method names can't have an apostrophe in them.");
      parts.push(last.value);
    } while ((nameWord() && !phraseAhead(0) && !peek().cont) || (isWord("with") && isWord("with", 1)) || (isWord("at") && (isWord("with", 1) || lineEnd(1))));
    return { type: "Ident", name: parts.join("_"), at: span(first, last) };
  }

  // ---------------------------------------------------------------- statements
  function program() {
    const body = [];
    if (isType("INDENT")) fail("The first line is indented.", "Start it hard up against the left side.");
    while (!isType("EOF")) {
      if (isType("NL")) { next(); continue; }
      if (isType("INDENT")) strayIndent();
      body.push(statement());
    }
    return body;
  }

  function strayIndent() {
    p++;
    fail("This line is indented, but nothing above it starts a block.", "Pull it back to line up with the line above.");
  }

  // A statement ends with a full stop, a new line, or both.
  function endStatement() {
    const dot = eatPunc(".");
    if (isType("NL")) {
      next();
      while (owedDedents && isType("DEDENT")) { next(); owedDedents--; }
      return;
    }
    if (dot || lineEnd() || (p > 0 && toks[p - 1].type === "DEDENT")) return;
    const t = peek();
    if (t.type === "WORD" && lc(t) === "with") fail("Not sure what this `with` belongs to.", "To call a function, start with howbout: howbout greet with \"Bruce\"");
    if (t.type === "WORD" && lc(t) === "mate") fail("There's a spare 'mate' here.", "Only one mate per bloody.");
    if (t.type === "WORD" && lc(t) === "or" && lc(peek(1)) === "if") fail("This 'or if' needs a new line.", "Line it up with the `if` it belongs to.");
    if (isPunc(",")) {
      const row = toks.filter((x) => x.line === t.line);
      if (row.some((x) => lc(x) === "howbout")) fail("This comma isn't part of the call any more.", "A sum with a howbout in it needs brackets: howbout f with (5 plus howbout g), 2");
    }
    unexpected("the end of the line", t.type === "SYM" ? "" : "One statement per line, or put a full stop between them.");
  }

  // Indenting the next line is all it takes to start a block. A comma means the
  // block is one statement on the same line: if snags tops 5, Crikey! "heaps"
  function block(after) {
    if (!isType("NL")) {
      const mark = peek();
      if (mark.type === "PUNC" && [":", "!", ",", ".", "?"].includes(mark.value) && lineEnd(1)) {
        fail(`No '${mark.value}' needed here.`, "Just indent the next line.");
      }
      if (lineEnd()) emptyBlock(after);
      if (!eatPunc(",")) unexpected("the end of the line", "Put what's inside on the next line and indent it, or carry on after a comma.");
      return [statement()];
    }
    next();
    if (!isType("INDENT")) emptyBlock(after);
    next();
    const body = [];
    while (!isType("DEDENT") && !isType("EOF")) {
      if (isType("NL")) { next(); continue; }
      if (isType("INDENT")) strayIndent();
      const closer = closerAhead();
      if (closer) fail(`'${closer.text}' is indented too far.`, "Line it up with the line that started the block.");
      body.push(statement());
    }
    if (isType("DEDENT")) next();
    return body;
  }
  function emptyBlock(after) {
    fail(`There's nothing inside this ${after.what}.`, "Indent at least one line under it.", after.tok);
  }

  function closerAhead() {
    return CLOSERS.find((c) => c.words.every((w, i) => isWord(w, i)) &&
      (c.for === "loop" || isPunc(".", c.words.length) || lineEnd(c.words.length)));
  }
  // The closing line is optional, but it has to match if it's there.
  function closer(kind, what) {
    const c = closerAhead();
    if (!c) return;
    if (c.for !== kind) {
      const right = CLOSERS.find((x) => x.for === kind);
      if (kind) fail(`'${c.text}' doesn't finish off ${what}.`, `You're after '${right.text}'`);
      return;
    }
    next();
    if (c.for === "loop") {
      while (isType("WORD")) next();
      eatPunc("?");
    } else next();
    eatPunc(".");
    if (isType("NL")) next();
  }

  function statement() {
    const t = peek();
    statementStart = p;
    const node = statementBody();
    node.at = node.at || at(t);
    return node;
  }

  function statementBody() {
    const t = peek();
    if (t.type !== "WORD") {
      if (t.type === "STR" || t.type === "NUM") fail(`${describe(t)} is just sitting there doing nothing.`, "To print it, put Crikey! in front.");
      unexpected("a statement");
    }
    const w = lc(t);
    // `drop is 5` is setting something, whatever the word usually means.
    const setting = nameWord() && isWord("is", 1);
    if (!setting) {
      if (RESERVED.has(w)) {
        for (let n = 1; !lineEnd(n); n++) {
          if (isWord("on", n) && isWord("the", n + 1) && isWord("barbie", n + 2)) {
            fail(`'${t.value}' is already a SlangLang word, so a function's name can't start with it.`, "Pick another name for it.");
          }
        }
      }
      const c = closerAhead();
      if (c) fail(`Found '${c.text}' but there's no ${c.for === "loop" ? "loop" : c.for} to finish off.`, "Check that it lines up with the block it belongs to.");
      if (words("fair", "go")) fail("'fair go' closes a function these days.", "To hand a value back, use `serve`.");
      if (words("have", "a", "crack")) return tryStatement();
      if (words("she's", "cooked") || (words("either", "way") && (lineEnd(2) || isPunc(":", 2) || isPunc(",", 2)))) {
        fail(`'${t.value} ${peek(1).value}' has to come after a \`have a crack\` block.`);
      }
      if (words("rack", "off") && (isPunc(".", 2) || lineEnd(2))) { next(); next(); endStatement(); return { type: "Break" }; }
      if (words("carry", "on")) { next(); next(); endStatement(); return { type: "Continue" }; }
      if (words("hang", "on")) return expressionStatement();
      if (w === "our" && nameWord(1)) return ourStatement();
      if (w in STATEMENTS) return STATEMENTS[w](t);
      if (w === "drop" && isWord("the", 1)) return dropStatement();
      if (w === "pass" && isWord("the", 1)) return passLoop(t);
      if (w === "prep") return legacyFunction(t);
      if (w === "tossin" && nameWord(1)) return tossin();
      if (w === "another" && isWord("shrimp", 1)) return anotherShrimp();
      if (w === "fresh" && isType("WORD", 1) && /^[A-Z]/.test(peek(1).value)) return expressionStatement();
      if (w in FOREIGN && !lineEnd(1) && !isWord("on", 1) && !isWord("then", 1)) fail(`'${t.value}' isn't a SlangLang word.`, FOREIGN[w]);
    }
    if (!nameWord()) {
      if (w === "or" || w === "otherwise") fail(`This '${t.value}' has no \`if\` to go with.`, "Line it up with the `if` it belongs to.");
      if (isWord("is", 1)) fail(`'${t.value}' is already a SlangLang word, so it can't be a name.`, "Pick another name for it.");
      fail(`A line can't start with '${t.value}'.`, "If that's a name, start it with a different word.");
    }
    return nameStatement(t);
  }

  // Lines that start with a name: assignment, function, top up, or a bare call.
  function nameStatement(first) {
    const start = p;
    const target = name("a name");
    if (isWord("is")) return assignment(target);
    if (isWord("on")) return functionStatement(first, target);
    if (isWord("top") && isWord("up", 1)) {
      next(); next();
      needWord("with", `Like this: ${target.name} top up with bloody chips mate`);
      const items = list(listItem);
      endStatement();
      return { type: "Append", target, items };
    }
    if (isWord("isn't")) fail("You can't set something to what it isn't.", "Use `is` to set it.");
    if (isPunc(".") || lineEnd()) {
      endStatement();
      return { type: "Expr", expr: { type: "Call", callee: target, args: [], at: target.at } };
    }
    if (isPunc(":")) unexpected("`on the barbie` before the ':'", `To make a function: ${target.name} on the barbie`);
    if (isWord("then")) { p = start; return expressionStatement(); }
    if (isWord("with")) {
      fail("Looks like you're calling a function.", `Start with howbout: howbout ${target.name} with ...`);
    }
    if (isType("SYM") || isPunc("–")) unexpected("`is`");
    fail(`Not sure what to do with '${target.name.replace(/_/g, " ")}' here.`,
      `To set it: ${target.name} is 5. To print it: Crikey! ${target.name}`, { ...target.at });
  }

  function assignment(target) {
    needWord("is");
    if (lineEnd() || isPunc(".")) {
      const what = target.type === "Ident" ? target.name : "that";
      fail(`What is ${what.replace(/_/g, " ")}? There's nothing after 'is'.`, target.type === "Ident" ? `Like this: ${what} is 5` : "Like this: grab pies from menu is 5");
    }
    const value = expr({});
    endStatement();
    return { type: "Assign", target, value };
  }
  function ourStatement() {
    next();
    const target = name("a name");
    if (!isWord("is")) unexpected("'is'", `Like this: our ${target.name} is ${target.name} plus 1`);
    return { ...assignment(target), our: true };
  }

  function expressionStatement() {
    const e = expr({});
    if (isWord("is") && e.type === "Index") return assignment(e);
    if (!["Call", "Method", "Await", "New", "Pop"].includes(e.type)) {
      fail("This works something out, then does nothing with it.", "To print it, put Crikey! in front. To keep it: answer is ...", e.at);
    }
    endStatement();
    return { type: "Expr", expr: e };
  }

  function functionStatement(first, id) {
    next();
    needWord("the", `Like this: ${id.name} on the barbie`);
    needWord("barbie", `Like this: ${id.name} on the barbie`);
    const params = eatWord("with") ? parameters() : [];
    const body = block({ what: "function", tok: first });
    closer("function", "a function");
    return { type: "Function", id, params, body, at: at(first) };
  }
  function legacyFunction(first) {
    next();
    const id = name("the function's name", "Like this: greet on the barbie");
    needWord("barbie", `Like this: ${id.name} on the barbie`);
    const params = eatWord("with") ? parameters() : [];
    const body = block({ what: "function", tok: first });
    closer("function", "a function");
    return { type: "Function", id, params, body, at: at(first) };
  }
  // After a comma: is it another name, or the start of a statement?
  const statementAhead = (n) => STARTERS.has(lc(peek(n)));
  function parameters() {
    const params = [];
    const one = () => {
      const param = name("a parameter name");
      if (eatWord("is")) param.fallback = expr({ noAnd: true });
      params.push(param);
    };
    one();
    while ((isPunc(",") && nameWord(1) && !statementAhead(1)) || isWord("and")) { next(); one(); }
    return params;
  }

  function dropStatement() {
    const e = dropExpr();
    endStatement();
    return { type: "Expr", expr: e };
  }
  function anotherShrimp() {
    next(); next();
    needWord("in");
    const target = name("a list");
    needPunc("–", "a dash", `Easier way: ${target.name} top up with bloody pavlova mate`);
    const items = [listItem({})];
    endStatement();
    return { type: "Append", target, items };
  }
  function tossin() {
    next();
    const target = name("what you're tossin it into");
    needPunc(":", "':'", `Like this: tossin ${target.name}: bloody chips, bloody gravy.`);
    let dict = false;
    const items = list((o) => {
      const start = p;
      if (nameWord() || isType("STR")) {
        const key = isType("STR") ? next() : name("a key");
        if (eatWord("as")) { dict = true; return [keyOf(key), expr({ ...o, noAnd: true })]; }
        p = start;
      }
      if (dict) unexpected("`as`", "Every entry needs one: tossin menu: pies as 5, sauce as 2.");
      return listItem(o);
    });
    endStatement();
    if (isWord("noice")) { next(); endStatement(); }
    return dict ? { type: "DictAppend", target, entries: items } : { type: "Append", target, items };
  }

  function passLoop(first) {
    next(); next();
    const item = name("the counter's name");
    needPunc(",", "','", `Like this: pass the ${item.name}, 5`);
    const count = expr({});
    const body = block({ what: "loop", tok: first });
    closer("loop", "a loop");
    return { type: "ForRange", item, count, body, at: at(first) };
  }

  function tryStatement() {
    const first = next(); next(); next();
    const node = { type: "Try", body: block({ what: "`have a crack`", tok: first }), at: at(first) };
    if (words("she's", "cooked")) {
      const t = next(); next();
      if (eatWord("with")) node.error = name("a name for the error");
      node.handler = block({ what: "`she's cooked`", tok: t });
    }
    if (words("either", "way")) {
      const t = next(); next();
      node.finalizer = block({ what: "`either way`", tok: t });
    }
    if (!node.handler && !node.finalizer) {
      fail("This `have a crack` has no backup plan.", "Follow it with `she's cooked with err` and say what to do when it breaks.", first);
    }
    return node;
  }

  const STATEMENTS = {
    crikey(t) {
      next();
      needPunc("!", "'!' after Crikey", 'Like this: Crikey! "gday"');
      if (lineEnd() || isPunc(".")) fail("Crikey what? There's nothing to print.", 'Like this: Crikey! "gday"', t);
      const args = [expr({})];
      while (eatPunc(",")) args.push(expr({}));
      endStatement();
      return { type: "Print", args };
    },
    serve() {
      const t = next();
      const value = lineEnd() || isPunc(".") ? null : expr({});
      endStatement();
      return { type: "Return", value, at: at(t) };
    },
    howbout: expressionStatement,
    grab: expressionStatement,
    bugger(t) {
      next();
      eatPunc("–");
      if (lineEnd()) fail("Bugger what? Say what went wrong.", 'Like this: bugger "no pies left"', t);
      const message = expr({});
      endStatement();
      return { type: "Throw", message };
    },
    suss(t) {
      next();
      needWord("if", "Like this: suss if count is nothin.");
      const condition = expr({});
      if (isPunc(":") || (isType("NL") && isType("INDENT", 1))) {
        const body = block({ what: "`suss if`", tok: t });
        return { type: "If", condition, body, elifs: [], otherwise: null };
      }
      endStatement();
      const c = condition.at;
      const text = source.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/)[t.line - 1].slice(t.col - 1).replace(/^suss\s+if\s+/i, "").replace(/\s*\.?\s*(oi\s.*)?$/i, "");
      return { type: "Suss", condition, text, at: c ? { line: t.line, col: t.col, len: c.col + c.len - t.col } : at(t) };
    },
    gimme() {
      next();
      const target = name("a name");
      endStatement();
      return { type: "Input", target };
    },
    ditch() {
      next();
      const item = listItem({});
      needWord("from", "Like this: ditch bloody chips mate from goodies.");
      const target = name("a list");
      endStatement();
      return { type: "Remove", target, item };
    },
    scoffin(t) {
      next();
      const item = name("a name for each item");
      const index = eatWord("and") ? name("a name for the position") : null;
      needWord("from", `Like this: scoffin ${item.name} from goodies`);
      const target = expr({});
      const body = block({ what: "loop", tok: t });
      closer("loop", "a loop");
      return { type: "ForEach", item, index, target, body };
    },
    dealin(t) {
      next();
      let key = { type: "Ident", name: "item", at: at(t) }, value = { type: "Ident", name: "price", at: at(t) };
      if (!isWord("from")) { key = name("a name for each key"); needWord("and", "Like this: dealin name and cost from menu"); value = name("a name for each value"); }
      needWord("from", "Like this: dealin from menu");
      const target = expr({});
      const body = block({ what: "loop", tok: t });
      closer("loop", "a loop");
      return { type: "ForEachDict", key, value, target, body };
    },
    every(t) {
      next();
      const item = name("the counter's name");
      needWord("in", `Like this: every ${item.name} in 5`);
      const count = expr({});
      const body = block({ what: "loop", tok: t });
      closer("loop", "a loop");
      return { type: "ForRange", item, count, body };
    },
    til(t) {
      next();
      const condition = expr({});
      const body = block({ what: "loop", tok: t });
      closer("til", "a til loop");
      return { type: "Until", condition, body };
    },
    if(t) {
      next();
      const branch = (tok) => {
        const condition = expr({});
        return { condition, body: block({ what: "`if`", tok }) };
      };
      const { condition, body } = branch(t);
      const elifs = [];
      let otherwise = null;
      while (words("or", "if")) { const o = next(); next(); elifs.push(branch(o)); }
      if (isWord("otherwise")) {
        const o = next();
        otherwise = block({ what: "`otherwise`", tok: o });
        if (words("or", "if")) fail("'or if' has to come before 'otherwise'.", "Swap them around.");
      }
      closer("if", "an if");
      return { type: "If", condition, body, elifs, otherwise };
    },
    chuck: importStatement,
  };

  // chuck in sqrt and floor from maths.
  // chuck in dayjs.                       chuck in lodash, mates call it dash.
  // chuck in the lot from fs.             chuck in greet from "./helpers.slang".
  function importStatement(first) {
    next();
    needWord("in", "Like this: chuck in sqrt from maths.");
    const source = (hint) => {
      const t = peek();
      if (t.type === "STR") { next(); return { name: t.value, at: at(t) }; }
      const n = name("a library's name", hint);
      return { name: n.name, at: n.at };
    };
    const alias = () => {
      if (!(isPunc("–") || isPunc(",")) || !isWord("mates", 1)) return null;
      next(); next();
      needWord("call", "Like this: chuck in lodash, mates call it dash.");
      if (lc(peek()) === "it") next();
      return name("a nickname");
    };
    const done = (node) => { endStatement(); return { ...node, at: at(first) }; };

    if (words("the", "lot", "from")) {
      next(); next(); next();
      const from = source();
      return done({ type: "ImportAll", from, alias: alias() });
    }
    const start = p;
    const from = source('If its name has dashes or slashes, quote it: chuck in "date-fns", mates call it dates.');
    const nick = alias();
    if (nick || isPunc(".") || lineEnd()) return done({ type: "ImportModule", from, alias: nick });
    if (isPunc("–")) fail("Libraries with a dash in the name need quotes.", 'Like this: chuck in "date-fns", mates call it dates.');
    p = start;
    const names = [name("what you're chucking in")];
    while (eatPunc(",") || eatWord("and")) names.push(name("what you're chucking in"));
    needWord("from", "Like this: chuck in sqrt from maths.");
    const lib = source("Paths and names with dashes need quotes: from \"./helpers.slang\"");
    if (isPunc("–") || (isPunc(".") && isType("WORD", 1))) fail("Paths and names with dashes need quotes.", `Like this: chuck in ${names[0].name} from "./helpers.slang"`);
    return done({ type: "Import", names, from: lib });
  }

  // ---------------------------------------------------------------- lists
  const keyOf = (t) => (t.type === "STR" ? { name: t.value, at: at(t) } : { name: t.name, at: t.at });

  // Comma separated things, on one line or indented under the ':'.
  function list(item, o = {}) {
    const items = [];
    if (isType("NL") && isType("INDENT", 1)) {
      next(); next();
      for (;;) {
        items.push(item({ inBlock: true }));
        eatPunc(",") || eatWord("and");
        if (isPunc(".") && isType("NL", 1)) next();
        if (isType("NL")) next();
        if (isType("DEDENT")) { next(); break; }
        if (isType("INDENT")) strayIndent();
        if (isType("EOF")) break;
      }
      return items;
    }
    items.push(item(o));
    for (;;) {
      if (isWord("and")) next();
      else if (isPunc(",")) {
        if (o.within === "list" && item === dictEntry && !nameWord(1) && !entryAhead(1)) break; // esky: tuckshop: a is 1, tuckshop: a is 2
        if (o.within === "dict" && item === listItem && entryAhead(1)) break;   // tuckshop: a is esky: 1, 2, b is 3
        if (statementAhead(1)) break; // scoffin a from esky: 1, 2, Crikey! a
        if (isType("NL", 1)) {
          if (o.inBlock) break; // the comma belongs to the list around this one
          next(); next();
          if (isType("INDENT")) { next(); owedDedents++; }
        } else next();
      } else break;
      items.push(item(o));
    }
    return items;
  }
  // Is `name is` coming up?
  function entryAhead(n) {
    if (isType("NL", n)) return true;
    if (isType("STR", n)) return isWord("is", n + 1);
    while (nameWord(n)) if (isWord("is", ++n)) return true;
    return false;
  }
  function listItem(o) {
    const t = peek();
    if (t.type === "STR" && t.loose) { next(); return { type: "String", value: t.value, at: at(t) }; }
    return expr({ inBlock: o.inBlock, noAnd: true, within: "list" });
  }
  function dictEntry(o) {
    const key = isType("STR") ? next() : name("a key");
    if (eatWord("is") || eatWord("as")) return [keyOf(key), looseOr(() => expr({ inBlock: o.inBlock, noAnd: true, within: "dict" }))];
    if (key.type === "STR") unexpected("'is'", "Like this: menu is tuckshop: pies is 5, sauce is 2.");
    return [keyOf(key), key]; // tuckshop: pies, sauce.
  }
  function looseOr(otherwise) {
    const t = peek();
    if (t.type === "STR" && t.loose) { next(); return { type: "String", value: t.value, at: at(t) }; }
    return otherwise();
  }

  // ---------------------------------------------------------------- expressions
  // Options passed down: noAnd   - `and` separates things here
  //                      noThen  - `then` belongs to something further out
  //                      inCall  - inside the arguments of a howbout
  //                      lambda  - inside givin, where a new `then` line ends it
  function expr(o) {
    const fn = lambda(o);
    if (fn) return fn;
    let left = andExpr(o);
    while (isWord("or") && !isWord("if", 1)) {
      next();
      left = binary("||", left, andExpr(o));
    }
    return left;
  }
  const binary = (op, left, right) => ({ type: "Binary", op, left, right, at: joined(left, right) });
  const joined = (a, b) => (a.at.line === b.at.line ? { ...a.at, len: b.at.col + b.at.len - a.at.col } : a.at);

  function andExpr(o) {
    let left = notExpr(o);
    while (isWord("and") && !o.noAnd) {
      next();
      left = binary("&&", left, notExpr(o));
    }
    return left;
  }
  function notExpr(o) {
    if (!isWord("not")) return comparison(o);
    const t = next();
    const value = notExpr(o);
    return { type: "Unary", op: "!", value, at: joined({ at: at(t) }, value) };
  }

  function compareOp() {
    if (words("is", "not")) { next(); next(); return "!=="; }
    if (words("not", "equals")) { next(); next(); return "!=="; }
    const w = lc(peek());
    if (!Object.hasOwn(COMPARE, w)) return null;
    next();
    if ((w === "tops" || w === "cops") && words("or", "equals")) { next(); next(); return COMPARE[w] + "="; }
    return COMPARE[w];
  }
  function comparison(o) {
    const left = add(o);
    // `grab pies from menu is 5` at the start of a line sets the price of pies.
    if (left.type === "Index" && isWord("is") && left.startsLine) return left;
    const op = compareOp();
    if (!op) return left;
    if (isWord("empty") && !["esky", "tuckshop"].includes(lc(peek(1)))) {
      const t = next();
      return { type: "IsEmpty", value: left, not: op === "!==", at: joined(left, { at: at(t) }) };
    }
    const node = binary(op, left, add(o));
    const t = peek();
    if (compareOp()) fail("One comparison at a time, please.", "Join them with `and`: x tops 1 and x cops 5", t);
    return node;
  }

  // `howbout f with 1 plus howbout f with 2` adds the two calls together:
  // a maths word followed by howbout finishes the call before it.
  const nextCall = (o, n = 1) => o.inCall && isWord("howbout", n);
  function add(o) {
    let left = multiply(o);
    while (Object.hasOwn(ADD, lc(peek())) && !nextCall(o)) {
      const op = ADD[lc(next())];
      left = binary(op, left, multiply(o));
    }
    return left;
  }
  function multiply(o) {
    let left = unary(o);
    for (;;) {
      const two = words("divided", "by");
      if (!(two || Object.hasOwn(MULTIPLY, lc(peek()))) || nextCall(o, two ? 2 : 1)) return left;
      const op = two ? "/" : MULTIPLY[lc(peek())];
      next();
      if (two) next();
      left = binary(op, left, unary(o));
    }
  }
  function unary(o) {
    const t = peek();
    if (words("hang", "on")) {
      next(); next();
      const value = unary(o);
      return { type: "Await", value, at: joined({ at: at(t) }, value) };
    }
    if (isWord("minus")) {
      next();
      const value = unary(o);
      return { type: "Unary", op: "-", value, at: joined({ at: at(t) }, value) };
    }
    return chain(o);
  }

  // goodies then slice with 0, 2 then join with ", "
  function chain(o) {
    let left = primary(o);
    for (;;) {
      if (isWord("sheepshear")) {
        next();
        const index = isWord("minus") ? unary({ noThen: true }) : primary({});
        left = { type: "At", target: left, index, at: joined(left, index) };
        continue;
      }
      if (!isWord("then") || o.noThen || (o.lambda && peek().cont)) break;
      next();
      const method = methodName();
      let args = [];
      if (eatWord("with")) args = callArgs({ noThen: true, inBlock: o.inBlock, lambda: o.lambda });
      left = { type: "Method", target: left, method, args, at: joined(left, method) };
    }
    return left;
  }

  const STARTERS = new Set(["crikey", "serve", "bugger", "gimme", "chuck", "ditch", "suss", "scoffin", "til", "rack", "carry"]);
  // Commas separate arguments. `and` could mean another argument or another
  // condition, so it has to be spelled out.
  function callArgs(o) {
    const args = [];
    for (;;) {
      args.push(lambda(o) || add(o));
      if (isWord("and")) {
        fail("Not sure if this 'and' is another argument or another condition.",
          "For another argument, use a comma. For a condition, put brackets round the call before it.");
      }
      if (!isPunc(",") || lineEnd(1) || statementAhead(1) || isWord("mates", 1)) break;
      if (o.inCall === "nested" && isWord("howbout", 1)) break;
      next();
    }
    return args;
  }

  // snag givin snag times 2          a and b givin a plus b
  function lambda(o) {
    let n = 0;
    while (nameWord(n) || isWord("and", n)) n++;
    if (!isWord("givin", n)) return null;
    const first = peek();
    const params = [];
    while (!isWord("givin")) {
      params.push(name("a name"));
      if (!isWord("givin")) needWord("and");
    }
    next();
    const body = expr({ noAnd: o.noAnd, inBlock: o.inBlock, lambda: true });
    return { type: "Lambda", params, body, at: joined({ at: at(first) }, body) };
  }

  function dropExpr() {
    const t = next();
    needWord("the", "Like this: drop the last snag from goodies");
    const first = isWord("first");
    if (!first && !isWord("last")) unexpected("'first' or 'last'", "Like this: drop the last snag from goodies");
    next();
    if (!isWord("from")) next(); // snag, or whatever's in there
    needWord("from", "Like this: drop the last snag from goodies");
    const target = name("a list");
    return { type: "Pop", first, target, at: joined({ at: at(t) }, target) };
  }

  // grab pies from menu    the thing called "pies"
  // grab menu at k         whatever k is
  function grabExpr(o) {
    const t = peek();
    const startsLine = p === statementStart;
    const done = (target, key) => ({ type: "Index", target, key, startsLine, at: span(t, toks[p - 1]) });
    next();
    if (isWord("from", 1) && (isType("NUM") || isType("STR"))) {
      const key = primary({});
      next();
      return done(primary(o), key);
    }
    const first = primary({});
    if (isWord("from") && first.type === "Ident") {
      next();
      return done(primary(o), { type: "Key", id: first });
    }
    if (isWord("at")) {
      next();
      return done(first, primary(o));
    }
    if (isWord("from")) fail("`from` takes a name or a number.", "To work out which one, use `at`: grab goodies at (i plus 1)");
    if (Object.hasOwn(ADD, lc(peek())) || Object.hasOwn(MULTIPLY, lc(peek()))) fail("`from` takes a name or a number.", "To work out which one, use `at`: grab goodies at (i plus 1)");
    unexpected("'from' or 'at'", "Like this: grab pies from menu, or grab goodies at i");
  }

  function primary(o) {
    const t = peek();
    if (t.type === "NUM") { next(); return { type: "Number", value: t.value, at: at(t) }; }
    if (t.type === "STR") {
      if (t.loose) fail("Every bloody needs a mate.", `Like this: bloody ${t.value} mate`);
      next();
      return { type: "String", value: t.value, at: at(t) };
    }
    if (isPunc("(")) {
      next();
      if (isPunc(")")) fail("These brackets are empty.", "", t);
      const inside = expr({});
      if (!isPunc(")")) isType("SYM") ? unexpected("')'") : fail(`Expected ')', but got ${describe(peek())}.`, `The '(' on line ${t.line} never got closed.`);
      next();
      return { ...inside, at: span(t, toks[p - 1]), startsLine: false };
    }
    if (t.type !== "WORD") {
      if (lineEnd()) {
        const before = toks[Math.max(0, p - 1)];
        fail(`The line stops short after '${before.value}'.`, "Something needs to come after it.", before);
      }
      unexpected("a value");
    }

    const w = lc(t);
    switch (w) {
      case "yeah": case "nah": next(); return { type: "Bool", value: w === "yeah", at: at(t) };
      case "nothin": next(); return { type: "Null", at: at(t) };
      case "empty":
        next();
        if (eatWord("tuckshop")) return { type: "Dict", entries: [], at: at(t) };
        eatWord("esky");
        return { type: "List", items: [], at: at(t) };
      case "flamin": case "frothin": case "spewin": {
        next();
        const v = peek();
        if (v.type === "NUM") { next(); return { type: "Number", value: w === "flamin" ? Math.trunc(v.value) : v.value, at: span(t, v) }; }
        if (v.type === "WORD") { next(); return { type: "Number", value: [...v.value].length, at: span(t, v) }; }
        fail(`${t.value} what? It needs a word to measure.`, `Like this: ${w} ripper, which is 6 because ripper has 6 letters.`, t);
      }
      // falls through is impossible, fail() throws
      case "esky":
        next();
        if (!eatPunc(":")) {
          if (!lineEnd() && !isPunc(".") && !isPunc(",") && !isPunc(")")) unexpected("':'", "Like this: esky: bloody beer, bloody chips.");
          return { type: "List", items: [], at: at(t) };
        }
        return { type: "List", items: list(listItem, o), at: at(t) };
      case "tuckshop":
        next();
        if (!eatPunc(":")) {
          if (!lineEnd() && !isPunc(".") && !isPunc(",") && !isPunc(")")) unexpected("':'", "Like this: tuckshop: pies is 5, sauce is 2.");
          return { type: "Dict", entries: [], at: at(t) };
        }
        return { type: "Dict", entries: list(dictEntry, o), at: at(t) };
      case "grab": return grabExpr(o);
      case "howbout": {
        next();
        const callee = isPunc("(") ? primary({}) : name("a function name", "Like this: howbout greet with \"Bruce\"");
        const args = eatWord("with") ? callArgs({ noThen: true, inBlock: o.inBlock, lambda: o.lambda, inCall: o.inCall ? "nested" : "outer" }) : [];
        return { type: "Call", callee, args, at: joined({ at: at(t) }, callee) };
      }
      case "sheepshear": {
        next();
        const like = "Like this: sheepshear goodies from 1 to 3";
        const target = primary({});
        needWord("from", like);
        slicing++;
        const from = add({ noThen: true });
        slicing--;
        needWord("to", like);
        const to = add({ noThen: true });
        return { type: "Slice", target, from, to, at: span(t, toks[p - 1]) };
      }
    }
    if (w === "drop" && isWord("the", 1) && (isWord("last", 2) || isWord("first", 2))) return dropExpr();
    // fresh Date with 2026, 0, 26
    if (w === "fresh" && isType("WORD", 1) && /^\p{Lu}/u.test(peek(1).value)) {
      next();
      const callee = name("a class name");
      const args = eatWord("with") ? callArgs({ noThen: true, inBlock: o.inBlock, lambda: o.lambda, inCall: o.inCall ? "nested" : "outer" }) : [];
      return { type: "New", callee, args, at: joined({ at: at(t) }, callee) };
    }
    if (nameWord()) {
      return name("a value");
    }
    if (INFIX.has(w)) fail(`'${t.value}' needs something in front of it.`);
    if (w === "bloody" || w === "mate") fail("There's a 'mate' here without a 'bloody'.", "Strings go like this: bloody ripper mate");
    if (w === "if") fail("An `if` can't go in the middle of a line.");
    fail(`Expected a value, but got '${t.value}', which is a SlangLang word.`, "If that's meant to be a name, pick another one.");
  }

  return program();
}

module.exports = parse;
module.exports.parse = parse;
