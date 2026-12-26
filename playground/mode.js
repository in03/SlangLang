// Colours for the editor. Uses the real lexer, so what looks like a string is one.
const { lex, KEYWORDS, PHRASES, SOFT } = require("../lexer.js");

const LITERAL = new Set(KEYWORDS.literal);
const VALUE = new Set([...KEYWORDS.type, "fresh"]);
const WORDS = new Set([...Object.values(KEYWORDS).flat(), "our"].filter((w) => !SOFT.has(w)));
// Everyday words that only mean something in these spots
const IN_CONTEXT = new RegExp(`\\b(?:${[...PHRASES, "fair go", "make tracks", "fully sick", "who's (?:full|got it)", "on the barbie", "pass the",
  "drop the (?:last|first) snag", "top up with", "the lot from", "mates call(?: it)?", "tossin", "noice", "prep"].join("|")})\\b`.replace(/ /g, "\\s+"), "gi");

function spans(text) {
  const out = [];
  const phrases = [...text.replace(/’/g, "'").matchAll(IN_CONTEXT)].map((m) => [m.index, m.index + m[0].length]);
  for (const t of lex(text)) {
    if (["NL", "INDENT", "DEDENT", "EOF"].includes(t.type)) continue;
    const from = t.col - 1, to = from + t.len;
    let style = null;
    if (t.type === "STR") style = "string";
    else if (t.type === "NUM") style = "number";
    else if (t.type === "WORD") {
      if (LITERAL.has(t.lower)) style = "atom";
      else if (VALUE.has(t.lower)) style = "builtin";
      else if (WORDS.has(t.lower) || phrases.some(([a, b]) => from >= a && to <= b)) style = "keyword";
      else style = "variable";
    }
    out.push({ from, to, style });
  }
  return out;
}

module.exports = function defineMode(CodeMirror) {
  CodeMirror.defineMode("slanglang", () => ({
    startState: () => ({ comment: false, spans: [] }),
    copyState: (s) => ({ ...s }),
    token(stream, state) {
      if (state.comment) {
        if (stream.match(/.*?\boi\s+oi\s+oi\b/i)) state.comment = false;
        else stream.skipToEnd();
        state.spans = null;
        return "comment";
      }
      if (stream.sol() || !state.spans) {
        const skip = stream.pos;
        state.spans = spans(" ".repeat(skip) + stream.string.slice(skip));
      }
      if (stream.eatSpace()) return null;
      const here = state.spans.find((s) => s.from <= stream.pos && s.to > stream.pos);
      if (here) { stream.pos = Math.min(here.to, stream.string.length); return here.style; }
      // The lexer skipped it, so it's a comment
      if (stream.match(/aussie\s+aussie\s+aussie/i)) { state.comment = true; return "comment"; }
      stream.skipToEnd();
      return "comment";
    },
  }));
};
