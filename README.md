# SlangLang

An Australian programming language. Reads like you're having a yarn, compiles to JavaScript.

```slang
shout on the barbie with name, drink is "beer"
  serve name plus "'s shouting a round of " plus drink
fair go.

mates is esky: bloody Shaz, bloody Bruce, bloody Davo.
scoffin legend from mates
  Crikey! howbout shout with legend
who's full?
```

**[Have a go in your browser](https://slanglang.trevatt.co)**

## Run it on your computer

You need Node 20 or newer, or Bun.

```bash
npm install -g github:in03/SlangLang
aussie yarn.slang
```

| Command | What it does |
| --- | --- |
| `aussie file.slang` | Runs it |
| `aussie --check file.slang` | Looks for mistakes without running it |
| `aussie --js file.slang` | Prints the JavaScript it turns into |
| `aussie --ast file.slang` | Prints the syntax tree |

## Set up your editor

There's a [VS Code extension](https://slanglang.trevatt.co/slanglang.vsix) with colours, autocomplete, hovers and mistakes underlined as you type. Everything else can use `aussie --lsp`. See [editor/README.md](editor/README.md).

## Set up your coding agent

In Claude Code:

```
/plugin install slanglang --marketplace in03/SlangLang
```

For anything else, point it at [slanglang.trevatt.co/agents.txt](https://slanglang.trevatt.co/agents.txt).

## Chucking in libraries

One style, whatever the library does underneath.

```slang
chuck in sqrt and floor from maths.
chuck in read file sync from fs.
chuck in dayjs.
chuck in lodash, mates call it dash.
chuck in shout from "./pub.slang".
```

Works with npm libraries, Node's own modules and your other `.slang` files. In the playground, libraries come from [esm.sh](https://esm.sh), and `chuck in screen and keys from telly.` gives you something to draw on. `chuck in tune from uhf.` talks straight to other people's browsers. Some things made with them:

- [Roo dodge](examples/playground/roo_dodge.slang), a three.js driving game
- [The pub tab](examples/playground/pub_tab.slang), a peer-to-peer tab with a hand-rolled CRDT
- [Fibonacci pies](examples/playground/fibonacci_pies.slang), which is what it sounds like

## When it breaks

```
Strewth! (tab.slang, line 2)

  1 | total is 5
  2 | Crikey! totl
    |         ^^^^

Never heard of 'totl'.
Did you mean 'total'?
```

## How it fits together

| File | Job |
| --- | --- |
| `lexer.js` | Source to tokens. Also the list of keywords |
| `grammar.js` | Tokens to a syntax tree |
| `compiler.js` | Syntax tree to JavaScript |
| `runtime.js` | Runs programs, brings in libraries, explains errors |
| `bin/aussie.js` | The command line |
| `playground/` | The website |
| `editor/` | Autocomplete, hovers and colours for editors |
| `skills/` | Teaches coding agents to write SlangLang |

The first three have no dependencies and work on their own:

```js
const transpile = require("./compiler.js");
transpile('Crikey! "gday"'); // console.log("gday");
```

## Working on it

```bash
npm install
npm test                 # everything, including JavaScript comparisons
npm run dev              # the playground at http://localhost:3000
npm run build:syntax     # rebuild colours for editors, and the agent reference
npm run build:vsix       # build the VS Code extension
```

`test/parity` holds pairs of programs, one in JavaScript and one in SlangLang, that have to print the same thing. Adding a pair is the quickest way to find something the language can't do yet.

### Adding to the language

1. Add the word to `KEYWORDS` in `lexer.js`, unless it's a phrase like `rack off`.
2. Teach `grammar.js` to read it, and `compiler.js` to write it as JavaScript.
3. Describe it in `editor/words.js`, `playground/reference.js` and `spec.md`.
4. Run `npm run build:syntax`, add a test, then run `npm test`.

The full language is in [spec.md](spec.md).

## Guiding rule

If a line of SlangLang can't be read aloud in an Australian accent without embarrassment, it probably violates the spec.
