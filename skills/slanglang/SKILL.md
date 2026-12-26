---
name: slanglang
description: Write, run and fix SlangLang, the Australian-slang programming language that compiles to JavaScript. Use for any .slang file, the `aussie` command, or when someone asks for code in SlangLang or Aussie slang.
---

# SlangLang

An indentation-based language that compiles to JavaScript. Programs should read aloud like a yarn at the pub.

## How to work

1. Write the `.slang` file.
2. Run `aussie --check file.slang`. It gives the line, the problem and usually the fix.
3. Run `aussie file.slang`. Read the output before you say it works.

If `aussie` isn't found, install it: `npm install -g github:in03/SlangLang` (needs Node 20 or newer).

Unsure of some syntax? Read [reference.md](reference.md), which pairs JavaScript with SlangLang. Don't guess: words that sound right usually aren't keywords. `aussie --js file.slang` shows the JavaScript a program turns into.

## A whole program

```slang
chuck in round from maths.

order on the barbie with item, menu
  if grab menu at item is nothin
    bugger "we don't do " plus item
  make tracks.
  serve grab menu at item
fair go.

menu is tuckshop: pie is 5, sauce is 1.
total is 0

scoffin thing from esky: "pie", "sauce", "quinoa"
  have a crack
    total is total plus howbout order with thing, menu
  she's cooked with err
    Crikey! "Sorry mate, " plus grab message from err
who's full?

Crikey! "That's $" plus howbout round with total
```

## Rules that trip people up

- **No symbols.** `plus`, `minus`, `times`, `dividedby`, `leftover` (remainder), `tops` (>), `cops` (<), `equals`, `isn't`, `and`, `or`, `not`. For >= say `tops or equals`.
- **`is` sets a value.** In a condition it compares.
- **Indenting starts a block.** Don't put a colon, or anything else, on the end of the line. For one statement on the same line, use a comma: `if x tops 1, rack off.`
- **`til` stops when its condition is true.** It's `while (!condition)`.
- **`flamin word` is the length of the word.** `flamin ripper` is 6. For a plain number, just write it.
- **Functions can't change outside variables** unless you say `our count is count plus 1`.
- **Put brackets round a call when more follows it.** Commas separate arguments, never `and`, and every comma after `with` belongs to that call: `Crikey! (howbout f with 1), 2`.
- **A sum word before `howbout` ends the call before it.** `howbout f with 1 plus howbout f with 2` adds two calls. To pass a sum: `howbout f with (1 plus howbout f with 2)`.
- **Arguments can't be bare comparisons.** Use brackets: `howbout f with (x tops 1)`.
- **`grab` has two forms.** `grab pies from menu` is `menu.pies`. `grab menu at k` is `menu[k]`. Sums need brackets: `grab nums at (i plus 1)`.
- **`then` is for methods, `grab` is for properties.** `name then to upper case`, `grab status from reply`. `then length` is fine too.
- **Long chains go over several lines** by starting each one with `then`.
- **Small functions use `givin`**, with parameters joined by `and`: `a and b givin a plus b`. For more than one expression, make a named function.
- **Every `bloody` needs a `mate`**, except single words before a comma and items in an esky.
- **Reserved words can't be names.** Watch for `in`, `on`, `at`, `as`, `from`, `with`, `every`, `empty` and `is`.

## Using JavaScript libraries

```slang
chuck in dayjs.
chuck in read file sync from fs.
chuck in "date-fns", mates call it dates.
chuck in shout from "./pub.slang".
```

Spaces become camelCase. Pass options as a `tuckshop`, callbacks with `givin`, wait with `hang on`, and create classes with `fresh Thing with 1, 2`. You can use a library's classes but you can't write or extend one in SlangLang.

In the [playground](https://slanglang.trevatt.co), `chuck in screen and keys from telly.` gives a canvas to draw on and the arrow keys, and `chuck in tune from uhf.` talks to other browsers (see the spec). `examples/playground` in the repository has three big programs to learn from.

## Style

- Name things like an Aussie would: `snags`, `arvo`, `servo`, `bruce`, `esky_level`. Still say what they are.
- Use the closing lines (`fair go.`, `make tracks.`, `who's full?`). They're optional, but they're half the fun.
- Comments start with `oi`. Keep them dry.
