// SlangLang lexer: turns source text into a flat list of tokens.
//
// Every token knows exactly where it came from ({ line, col, len }), so errors
// can point at the right spot. Layout is reported as NL / INDENT / DEDENT.
// Problems found while lexing become ERR tokens. The parser raises them when it
// gets there, so the first mistake in the file is the first one you hear about.

// =============================================================================
// KEYWORDS - single source of truth, also used for syntax highlighting
// =============================================================================
const KEYWORDS = {
  control:  ["if", "or", "otherwise", "make", "tracks"],
  loop:     ["scoffin", "dealin", "pass", "the", "from", "every", "in", "til", "fully", "sick", "full", "got"],
  function: ["prep", "barbie", "with", "and", "fair", "go", "serve", "on", "howbout", "givin"],
  operator: ["is", "then", "tops", "cops", "equals", "not", "as", "plus", "minus", "times", "dividedby", "leftover"],
  type:     ["flamin", "frothin", "spewin", "esky", "tuckshop", "empty"],
  builtin:  ["crikey", "grab", "at", "chuck", "lot", "mates", "call", "bugger", "suss", "gimme",
             "another", "shrimp", "ditch", "drop", "last", "first", "snag", "sheepshear", "top", "up", "tossin", "noice", "oi"],
  literal:  ["yeah", "nah", "nothin"],
  string:   ["bloody", "mate"],
  special:  ["isn't", "who's"],
};

// Only special as a whole phrase, so the words in them stay free for names.
const PHRASES = ["have a crack", "she's cooked", "either way", "rack off", "carry on", "hang on"];

// Keywords that are still fine inside a name ("the last snag", "full price").
const SOFT = new Set(["the", "snag", "full", "got", "last", "first", "lot", "shrimp", "top", "up", "go", "fair",
  "fully", "sick", "make", "tracks", "pass", "call", "mates", "drop", "another", "noice", "tossin", "prep"]);

function getAllKeywords() {
  return [...new Set(Object.values(KEYWORDS).flat())].sort();
}

const RESERVED = new Set(getAllKeywords().filter((k) => !SOFT.has(k)));

class SlangError extends Error {
  /** at: { line, col, len }, hint: how to fix it */
  constructor(problem, at = {}, hint = "") {
    super(problem + (at.line ? ` (line ${at.line})` : "") + (hint ? `\n${hint}` : ""));
    this.name = "SlangError";
    this.problem = problem;
    this.hint = hint;
    this.line = at.line;
    this.col = at.col;
    this.len = Math.max(1, at.len || 1);
  }
}

const WORD = /[\p{L}_$][\p{L}\p{N}_$]*(?:['’][\p{L}]+)*/uy;
const NUMBER = /\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const ESCAPES = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", 0: "\0" };

function lex(source) {
  // Windows editors love a byte order mark; nobody else does.
  const lines = source.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  const tokens = [];
  const indents = [0];
  let parens = 0;
  let comment = null; // where an open block comment started

  const push = (type, value, line, col, len, extra) => {
    const tok = { type, value, line, col, len, ...extra };
    tokens.push(tok);
    return tok;
  };
  const err = (line, col, len, problem, hint) =>
    push("ERR", "", line, col, len, { error: new SlangError(problem, { line, col, len }, hint) });

  for (let n = 0; n < lines.length; n++) {
    const text = lines[n];
    const line = n + 1;
    let i = 0;
    let started = false; // has this line produced a token yet?

    // Called just before the first token on a line: works out the layout.
    const start = () => {
      if (started) return;
      started = true;
      if (parens > 0) return;
      const lead = text.match(/^[ \t]*/)[0];
      const width = lead.replace(/\t/g, "  ").length;
      const first = tokens.length === 0;
      // A line starting with "then" carries on from the one above.
      if (!first && /^then(?![\p{L}\p{N}_])/iu.test(text.slice(lead.length))) return true;
      if (!first) push("NL", "", tokens[tokens.length - 1].line, endCol(tokens), 1);
      const now = indents[indents.length - 1];
      if (width > now) {
        indents.push(width);
        push("INDENT", "", line, 1, Math.max(1, lead.length));
      } else if (width < now) {
        while (width < indents[indents.length - 1]) {
          indents.pop();
          push("DEDENT", "", line, lead.length + 1, 1);
        }
        if (width !== indents[indents.length - 1]) {
          err(line, 1, Math.max(1, lead.length), "This line's indentation doesn't match anything above it.",
            "Line it up with the start of the block it belongs to.");
        }
      }
    };

    while (i < text.length) {
      const rest = text.slice(i);

      if (comment) {
        const end = rest.match(/oi[ \t]+oi[ \t]+oi(?![\p{L}\p{N}_])/iu);
        if (!end) break;
        i += end.index + end[0].length;
        comment = null;
        continue;
      }
      if (/^[ \t]/.test(rest)) { i++; continue; }

      const atWord = i === 0 || !/[\p{L}\p{N}_$'’]/u.test(text[i - 1]);
      const open = atWord && rest.match(/^aussie[ \t]+aussie[ \t]+aussie(?![\p{L}\p{N}_])/iu);
      if (open) { comment = { line, col: i + 1, len: open[0].length }; i += open[0].length; continue; }
      if (atWord && /^oi(?=[ \t]|$)/i.test(rest)) break;

      const cont = start() === true;
      const col = i + 1;
      const ch = text[i];

      // "quoted" strings, including the curly quotes phones insist on
      if (ch === '"' || ch === "“" || ch === "”") {
        const close = ch === '"' ? /"/ : /["”“]/;
        let j = i + 1, out = "", bad = null;
        while (j < text.length && !close.test(text[j])) {
          if (text[j] === "\\" && j + 1 < text.length) {
            const e = text[j + 1];
            const u = e === "u" && text.slice(j + 2).match(/^[0-9a-f]{4}/i);
            if (u) { out += String.fromCharCode(parseInt(u[0], 16)); j += 6; continue; }
            out += e in ESCAPES ? ESCAPES[e] : e;
            j += 2;
          } else out += text[j++];
        }
        if (j >= text.length) {
          err(line, col, text.length - i, "This string never ends.", 'Pop a closing " on the end of it.');
          i = text.length;
        } else {
          push("STR", out, line, col, j + 1 - i);
          i = j + 1;
        }
        continue;
      }

      NUMBER.lastIndex = i;
      const prev = tokens[tokens.length - 1];
      const operandBefore = prev && prev.line === line &&
        (["NUM", "STR"].includes(prev.type) || prev.value === ")" || (prev.type === "WORD" && !RESERVED.has(prev.lower)));
      if (ch === "-" && /\d/.test(text[i + 1] || "") && !operandBefore) NUMBER.lastIndex = i + 1;
      const num = NUMBER.exec(text);
      if (num) {
        const len = num.index + num[0].length - i;
        push("NUM", Number((ch === "-" ? "-" : "") + num[0].replace(/_/g, "")), line, col, len);
        i += len;
        continue;
      }

      WORD.lastIndex = i;
      const word = WORD.exec(text);
      if (word) {
        const value = word[0].replace(/’/g, "'");
        const lower = value.toLowerCase();
        if (lower === "bloody") { i = bloody(text, i, line); continue; }
        push("WORD", value, line, col, word[0].length, { lower, cont });
        i += word[0].length;
        continue;
      }

      if (/[-–—]/.test(ch)) push("PUNC", "–", line, col, 1, { raw: ch });
      else if (/[:,.!?()]/.test(ch)) {
        push("PUNC", ch, line, col, 1);
        if (ch === "(") parens++;
        if (ch === ")" && parens) parens--;
      } else {
        const sym = rest.match(/^(?:=>|===?|!==?|<=|>=|&&|\|\||\+\+|--|\+=|-=|[^\s\p{L}\p{N}])/u);
        push("SYM", sym ? sym[0] : ch, line, col, sym ? sym[0].length : 1);
        i += sym ? sym[0].length : 1;
        continue;
      }
      i++;
    }
  }

  if (comment) {
    err(comment.line, comment.col, comment.len, "This block comment never ends.", "Finish the chant: oi oi oi");
  }
  const lastLine = tokens.length ? tokens[tokens.length - 1].line : 1;
  if (tokens.length) push("NL", "", lastLine, endCol(tokens), 1);
  while (indents.length > 1) { indents.pop(); push("DEDENT", "", lastLine, endCol(tokens), 1); }
  push("EOF", "", lastLine, endCol(tokens), 1);
  return tokens;

  // bloody ... mate. Returns the index to carry on from.
  function bloody(text, i, line) {
    const col = i + 1;
    const from = i + 6;
    const body = text.slice(from);
    const add = (value, len, extra) => { push("STR", value, line, col, 6 + len, { slang: true, ...extra }); return from + len; };

    // One word then punctuation: bloody beer, / bloody beer.
    const single = body.match(/^[ \t]+([^\s,.!?:()]+)(?=[ \t]*(?:,|\)|\.?[ \t]*$|\.?[ \t]+oi[ \t]))/i);
    if (single && !/^mate$/i.test(single[1])) return add(single[1], single[0].length);

    const ends = [...body.matchAll(/(?<![\p{L}\p{N}_'’])mate(?![\p{L}\p{N}_'’])/giu)];
    const nextItem = body.search(/,[ \t]*bloody(?![\p{L}\p{N}_])/i);
    // "g'day mate mate" - the last mate in a row is the one that ends it.
    let end = 0;
    while (ends[end + 1] && /^[ \t]+$/.test(body.slice(ends[end].index + 4, ends[end + 1].index))) end++;
    if (ends.length && (nextItem < 0 || ends[0].index < nextItem)) {
      const m = ends[end].index;
      return add(body.slice(0, m).trim(), m + 4);
    }

    // No mate: ditch bloody chips from goodies.
    const ditch = /^\s*ditch\s/i.test(text) && body.match(/^[ \t]+(.+?)(?=[ \t]+from[ \t])/i);
    if (ditch) return add(ditch[1], ditch[0].length);
    // No mate, more than one word: fine in an esky, a mistake elsewhere.
    const loose = body.match(/^[ \t]*([^,]*?)(?=[ \t]*(?:,|[ \t]and[ \t]+bloody[ \t]|\.?[ \t]*$))/i);
    if (loose && loose[1]) return add(loose[1], loose[0].length, { loose: /\s/.test(loose[1]) });
    err(line, col, 6, "bloody what? There's nothing after it.", "Strings go like this: bloody ripper mate");
    return text.length;
  }
}

function endCol(tokens) {
  const t = tokens[tokens.length - 1];
  return t ? t.col + t.len : 1;
}

module.exports = lex;
Object.assign(module.exports, { lex, KEYWORDS, PHRASES, SOFT, RESERVED, SlangError, getAllKeywords });
