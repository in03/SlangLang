#!/usr/bin/env node
/**
 * Generates syntax highlighting rules from SlangLang lexer.
 * 
 * Usage: node tools/generate-syntax.js
 * 
 * Outputs:
 *   - editor/slanglang.tmLanguage.json (VS Code / TextMate)
 *   - editor/slanglang.hljs.js (Highlight.js)
 *   - editor/keywords.json (for playground)
 * 
 * Keywords are defined in lexer.js - the single source of truth.
 */

const fs = require("fs");
const path = require("path");

// Import keywords directly from the lexer
const { KEYWORDS, PHRASES, getAllKeywords } = require("../lexer");

// Generate VS Code TextMate grammar
function generateTMLanguage(keywords) {
  const allKeywords = [
    ...keywords.control,
    ...keywords.loop, 
    ...keywords.function,
    ...keywords.type,
    ...keywords.builtin,
  ];

  const grammar = {
    "$schema": "https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json",
    "name": "SlangLang",
    "scopeName": "source.slang",
    "fileTypes": ["slang"],
    "patterns": [
      { "include": "#comments" },
      { "include": "#strings" },
      { "include": "#slang-strings" },
      { "include": "#numbers" },
      { "include": "#operators" },
      { "include": "#keywords" },
      { "include": "#control" },
      { "include": "#functions" },
      { "include": "#types" },
      { "include": "#literals" },
      { "include": "#punctuation" },
    ],
    "repository": {
      "comments": {
        "patterns": [
          {
            "name": "comment.line.slang",
            "match": "(?i)(?<![\\w'])oi(?=\\s|$)(?!\\s+oi\\s+oi).*$"
          },
          {
            "name": "comment.block.slang",
            "begin": "(?i)\\baussie\\s+aussie\\s+aussie\\b",
            "end": "(?i)\\boi\\s+oi\\s+oi\\b"
          }
        ]
      },
      "strings": {
        "patterns": [
          {
            "name": "string.quoted.double.slang",
            "begin": "\"",
            "end": "\"",
            "patterns": [
              {
                "name": "constant.character.escape.slang",
                "match": "\\\\."
              }
            ]
          }
        ]
      },
      "slang-strings": {
        "patterns": [
          {
            "name": "string.unquoted.slang",
            "begin": "\\b(bloody)\\b",
            "beginCaptures": {
              "1": { "name": "keyword.other.string-delimiter.slang" }
            },
            "end": "\\b(mate)\\b|(?=,|\\.|!|\\?|$)",
            "endCaptures": {
              "1": { "name": "keyword.other.string-delimiter.slang" }
            },
            "patterns": [
              {
                "name": "string.unquoted.content.slang",
                "match": "[^,\\.!\\?\\n]+"
              }
            ]
          }
        ]
      },
      "numbers": {
        "patterns": [
          {
            "name": "constant.numeric.slang",
            "match": "-?\\b[0-9]+(\\.[0-9]+)?\\b"
          }
        ]
      },
      "operators": {
        "patterns": [
          {
            "name": "keyword.operator.slang",
            "match": `(?i)\\b(${keywords.operator.filter(op => !op.includes("'")).join("|")})\\b`
          },
          {
            "name": "keyword.operator.slang",
            "match": "(?i)(?<![a-zA-Z])(isn't)(?![a-zA-Z])"
          },
          {
            "name": "keyword.operator.punctuation.slang",
            "match": "–"
          }
        ]
      },
      "keywords": {
        "patterns": [
          {
            "name": "keyword.other.slang",
            "match": `(?i)\\b(${keywords.builtin.join("|")})\\b`
          }
        ]
      },
      "control": {
        "patterns": [
          {
            "name": "keyword.control.slang",
            "match": `(?i)\\b(${[...keywords.control, ...keywords.loop].join("|")})\\b`
          },
          {
            "name": "keyword.control.slang",
            "match": `(?i)\\b(${PHRASES.join("|")})\\b`.replace(/ /g, "\\s+")
          },
          {
            "name": "keyword.control.loop-end.slang",
            "match": "who's\\s+(full|got\\s+it)\\?"
          }
        ]
      },
      "functions": {
        "patterns": [
          {
            "name": "keyword.function.slang",
            "match": `(?i)\\b(${keywords.function.join("|")})\\b`
          },
          {
            "name": "entity.name.function.slang",
            "match": "^\\s*([\\w ]+?)(?=\\s+on\\s+the\\s+barbie)",
            "captures": {
              "1": { "name": "entity.name.function.definition.slang" }
            }
          }
        ]
      },
      "types": {
        "patterns": [
          {
            "name": "storage.type.slang",
            "match": `(?i)\\b(${keywords.type.join("|")})\\b`
          }
        ]
      },
      "literals": {
        "patterns": [
          {
            "name": "constant.language.boolean.true.slang",
            "match": "\\byeah\\b"
          },
          {
            "name": "constant.language.boolean.false.slang",
            "match": "\\bnah\\b"
          },
          {
            "name": "constant.language.null.slang",
            "match": "\\bnothin\\b"
          },
          {
            "name": "constant.language.empty.slang",
            "match": "\\bempty\\b"
          }
        ]
      },
      "punctuation": {
        "patterns": [
          {
            "name": "punctuation.separator.slang",
            "match": "[,:\\.!\\?]"
          }
        ]
      }
    }
  };

  return JSON.stringify(grammar, null, 2);
}

// Generate Highlight.js language definition
function generateHighlightJS(keywords) {
  const code = `/*
 * SlangLang syntax highlighting for Highlight.js
 * Auto-generated from lexer.js
 */
export default function(hljs) {
  const KEYWORDS = {
    keyword: '${[...keywords.control, ...keywords.loop, ...keywords.function].join(" ")}',
    built_in: '${keywords.builtin.join(" ")}',
    type: '${keywords.type.join(" ")}',
    literal: '${keywords.literal.join(" ")} empty',
  };

  const OPERATORS = '${keywords.operator.join(" ")}';

  const SLANG_STRING = {
    className: 'string',
    begin: /\\bbloody\\b/,
    end: /\\bmate\\b|(?=[,\\.!\\?]|$)/,
    contains: [
      { className: 'keyword', begin: /\\b(bloody|mate)\\b/ }
    ]
  };

  const QUOTED_STRING = {
    className: 'string',
    begin: '"',
    end: '"',
    contains: [
      hljs.BACKSLASH_ESCAPE
    ]
  };

  const NUMBER = {
    className: 'number',
    begin: /-?\\b\\d+(\\.\\d+)?\\b/
  };

  const COMMENT = {
    className: 'comment',
    variants: [
      { begin: /\\baussie\\s+aussie\\s+aussie\\b/, end: /\\boi\\s+oi\\s+oi\\b/ },
      { begin: /\\boi(?=\\s|$)/, end: /$/ }
    ]
  };

  return {
    name: 'SlangLang',
    case_insensitive: true,
    aliases: ['slang'],
    keywords: KEYWORDS,
    contains: [
      COMMENT,
      QUOTED_STRING,
      SLANG_STRING,
      NUMBER,
      {
        className: 'operator',
        begin: new RegExp('\\\\b(' + OPERATORS.split(' ').join('|') + ')\\\\b')
      },
      {
        className: 'title.function',
        begin: /^\\s*[\\w ]+?(?=\\s+on\\s+the\\s+barbie)/
      },
      {
        className: 'punctuation',
        begin: /[–,:\\.!\\?]/
      }
    ]
  };
}
`;
  return code;
}

// Generate simple CSS theme
function generateCSS() {
  return `/* SlangLang Syntax Highlighting Theme */
.hljs-keyword { color: #c678dd; font-weight: bold; }
.hljs-built_in { color: #61afef; }
.hljs-type { color: #e5c07b; }
.hljs-literal { color: #d19a66; }
.hljs-string { color: #98c379; }
.hljs-number { color: #d19a66; }
.hljs-operator { color: #56b6c2; }
.hljs-comment { color: #5c6370; font-style: italic; }
.hljs-title.function { color: #61afef; font-weight: bold; }
.hljs-punctuation { color: #abb2bf; }
`;
}

// Generate keywords JSON for playground/other tools
function generateKeywordsJSON() {
  return JSON.stringify({
    all: getAllKeywords(),
    categorized: KEYWORDS
  }, null, 2);
}

// Generate VS Code language configuration
function generateLanguageConfig() {
  return JSON.stringify({
    "comments": { "lineComment": "oi", "blockComment": ["aussie aussie aussie", "oi oi oi"] },
    "brackets": [["(", ")"], ["[", "]"], ["{", "}"]],
    "autoClosingPairs": [
      { "open": "\"", "close": "\"" },
      { "open": "(", "close": ")" },
      { "open": "[", "close": "]" },
      { "open": "{", "close": "}" }
    ],
    "surroundingPairs": [["\"", "\""], ["(", ")"], ["[", "]"], ["{", "}"]],
    "indentationRules": {
      "increaseIndentPattern": "^\\s*(((scoffin|dealin|pass the|every|til|have a crack|she's cooked|either way)\\b.*|.* on the barbie\\b.*|(if|or if|otherwise)\\b[^,]*)|.*(esky|tuckshop):\\s*)$",
      "decreaseIndentPattern": "^\\s*(who's full\\?|who's got it\\?|fully sick\\.|make tracks\\.|fair go\\.|otherwise|or if\\b|she's cooked|either way).*$"
    },
    "wordPattern": "[a-zA-Z_][a-zA-Z0-9_]*"
  }, null, 2);
}

// Generate Vim and Neovim syntax
function generateVim(keywords) {
  const words = (list) => list.filter((w) => !w.includes("'")).join(" ");
  return `" SlangLang. Generated by tools/generate-syntax.js
if exists("b:current_syntax") | finish | endif
syntax case ignore
syntax keyword slangKeyword ${words([...keywords.control, ...keywords.loop, ...keywords.function])}
syntax keyword slangBuiltin ${words(keywords.builtin.filter((w) => w !== "oi"))} our fresh
syntax keyword slangOperator ${words(keywords.operator)}
syntax keyword slangType ${words(keywords.type)}
syntax keyword slangLiteral ${words(keywords.literal)}
syntax match slangKeyword "\\<\\(${PHRASES.map((p) => p.replace(/ /g, "\\s\\+")).join("\\|")}\\)\\>"
syntax match slangKeyword "\\<who's\\s\\+\\(full\\|got\\s\\+it\\)\\>"
syntax match slangNumber "\\<\\d\\+\\(\\.\\d\\+\\)\\?\\>"
syntax region slangString start=/"/ skip=/\\\\"/ end=/"/ oneline
syntax match slangString "\\<bloody\\>.\\{-}\\(\\<mate\\>\\|[,.]\\@=\\|$\\)"
syntax match slangComment "\\<oi\\(\\s.*\\)\\?$"
syntax region slangComment start="\\<aussie\\s\\+aussie\\s\\+aussie\\>" end="\\<oi\\s\\+oi\\s\\+oi\\>"
highlight default link slangKeyword Keyword
highlight default link slangBuiltin Function
highlight default link slangOperator Operator
highlight default link slangType Type
highlight default link slangLiteral Boolean
highlight default link slangNumber Number
highlight default link slangString String
highlight default link slangComment Comment
let b:current_syntax = "slang"
`;
}

// Main
function main() {
  console.log("🎨 Generating syntax highlighting from lexer.js...\n");

  // Use KEYWORDS from the imported module
  const keywords = KEYWORDS;
  
  console.log("Keywords:");
  console.log(`  Control: ${keywords.control.join(", ")}`);
  console.log(`  Loops: ${keywords.loop.join(", ")}`);
  console.log(`  Functions: ${keywords.function.join(", ")}`);
  console.log(`  Operators: ${keywords.operator.join(", ")}`);
  console.log(`  Types: ${keywords.type.join(", ")}`);
  console.log(`  Built-ins: ${keywords.builtin.join(", ")}`);
  console.log(`  Literals: ${keywords.literal.join(", ")}`);
  console.log(`  String: ${keywords.string.join(", ")}`);
  console.log(`  Special: ${keywords.special.join(", ")}`);
  console.log("");

  // Ensure output directories exist
  const editorDir = path.join(__dirname, "..", "editor");
  const vscodeDir = path.join(editorDir, "vscode");
  const syntaxesDir = path.join(vscodeDir, "syntaxes");
  
  for (const dir of [editorDir, vscodeDir, syntaxesDir]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // Generate TextMate grammar
  const tmLanguage = generateTMLanguage(keywords);
  
  // Save to both locations
  fs.writeFileSync(path.join(editorDir, "slanglang.tmLanguage.json"), tmLanguage);
  fs.writeFileSync(path.join(syntaxesDir, "slanglang.tmLanguage.json"), tmLanguage);
  console.log(`✅ Generated: slanglang.tmLanguage.json`);

  // Generate VS Code extension files
  fs.writeFileSync(path.join(vscodeDir, "language-configuration.json"), generateLanguageConfig());
  console.log(`✅ Generated: VS Code extension in editor/vscode/`);

  // Generate Highlight.js language
  const hljsCode = generateHighlightJS(keywords);
  fs.writeFileSync(path.join(editorDir, "slanglang.hljs.js"), hljsCode);
  console.log(`✅ Generated: slanglang.hljs.js`);

  // The agent skill's reference comes from the same table as the website's
  const reference = require("../playground/reference.js");
  const table = reference.map(([title, rows]) => `## ${title}\n\n${rows.map(([js, slang]) => `JavaScript: \`${js}\`\n\`\`\`slang\n${slang}\n\`\`\``).join("\n\n")}`).join("\n\n");
  fs.writeFileSync(path.join(__dirname, "..", "skills", "slanglang", "reference.md"), `# JavaScript to SlangLang\n\nGenerated from playground/reference.js by \`npm run build:syntax\`.\n\n${table}\n`);
  console.log("✅ Generated: skills/slanglang/reference.md");

  // Generate Vim syntax
  fs.mkdirSync(path.join(editorDir, "vim", "syntax"), { recursive: true });
  fs.mkdirSync(path.join(editorDir, "vim", "ftdetect"), { recursive: true });
  fs.writeFileSync(path.join(editorDir, "vim", "syntax", "slang.vim"), generateVim(keywords));
  fs.writeFileSync(path.join(editorDir, "vim", "ftdetect", "slang.vim"), "autocmd BufNewFile,BufRead *.slang setfiletype slang | setlocal shiftwidth=2 expandtab commentstring=oi\\ %s\n");
  console.log(`✅ Generated: Vim syntax in editor/vim/`);

  // Generate CSS theme
  const css = generateCSS();
  fs.writeFileSync(path.join(editorDir, "slanglang.css"), css);
  console.log(`✅ Generated: slanglang.css`);

  // Generate keywords JSON for playground
  const keywordsJson = generateKeywordsJSON();
  fs.writeFileSync(path.join(editorDir, "keywords.json"), keywordsJson);
  console.log(`✅ Generated: keywords.json`);

  console.log("\n🎉 Done!");
  console.log("For web (Highlight.js): import editor/slanglang.hljs.js and editor/slanglang.css");
}

main();

