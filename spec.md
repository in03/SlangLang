# SlangLang specification

Version 0.4

SlangLang is an indentation-based language made of Australian slang. It compiles to JavaScript and runs in Node, Bun and browsers.

**The guiding rule:** if a line of SlangLang can't be read aloud in an Australian accent without embarrassment, it probably violates the spec.

## 1. The basics

### Lines and blocks

- One statement per line. A full stop at the end is optional, and lets you fit several on a line.
- Indentation makes blocks. Indent the next line and you've started one, with no colon or bracket needed. Two spaces is the custom.
- Every block has a closing line, like `fair go.` or `make tracks.` They're optional, but have to match the block if they're there.
- A block with one statement can go on the same line, after a comma: `if beers tops 5, Crikey! "steady on"`
- A line starting with `then` carries on from the line above.
- Keywords can be in any case. Names can't.

### Comments

```slang
oi This is a comment
x is 5 oi so is this

aussie aussie aussie
This one goes over
several lines
oi oi oi
```

### Names

Names can have several words. In JavaScript they're joined with underscores, so `the tasty tucker` and `the_tasty_tucker` are the same thing.

`the` is optional when you use a name: after `pass the parcel, 5`, both `parcel` and `the parcel` work.

These words can't be in names, because they join things together: `is`, `isn't`, `then`, `with`, `and`, `or`, `not`, `from`, `in`, `at`, `as`, `on`, `if`, `plus`, `minus`, `times`, `dividedby`, `leftover`, `tops`, `cops`, `equals`, `givin`. Most other keywords can't either. A few are fine: `the`, `last`, `first`, `full`, `got`, `lot`, `snag`, `shrimp`, `top`, `up`, `go`, `fair`, `make`, `call`, `pass`, `drop`.

## 2. Values

| SlangLang | JavaScript |
| --- | --- |
| `yeah`, `nah` | `true`, `false` |
| `nothin` | `null` |
| `42`, `-3`, `3.14` | the same |
| `"gday"` | `"gday"` |
| `bloody Bruce mate` | `"Bruce"` |
| `flamin ripper` | `6`, the number of letters in "ripper" |
| `flamin 9.7` | `9` |
| `frothin 9.99`, `spewin 9.99` | `9.99` |
| `empty`, `empty esky` | `[]` |
| `empty tuckshop` | `{}` |

**Bloody strings.** The text between `bloody` and `mate` is the string, with the spaces trimmed off the ends. If it needs to end in "mate", say it twice: `bloody g'day mate mate`. You can leave `mate` off when it's a single word at the end of a line or before a comma, and for anything in an esky.

## 3. Setting things

```slang
beers is 5
beers is beers plus 1
```

`is` sets a name. If this function already has that name, it changes it. If not, it makes a new one. A name set inside an `if` or a loop can be used after it.

**Functions keep to themselves.** Setting a name inside a function never touches one outside it. To change the outside one, say `our`:

```slang
tally is 0
sink one on the barbie
  our tally is tally plus 1
fair go.
```

## 4. Expressions

From loosest to tightest:

| SlangLang | JavaScript |
| --- | --- |
| `x givin x times 2` | `(x) => x * 2` |
| `or` | `\|\|` |
| `and` | `&&` |
| `not` | `!` |
| `equals`, `is` | `===` |
| `isn't`, `is not`, `not equals` | `!==` |
| `tops`, `cops` | `>`, `<` |
| `tops or equals`, `cops or equals` | `>=`, `<=` |
| `plus`, `minus` | `+`, `-` |
| `times`, `dividedby` (or `divided by`), `leftover` | `*`, `/`, `%` |
| `hang on`, `minus x` | `await`, `-x` |
| `then`, `sheepshear` | `.`, `.at()` |

Brackets work as usual. Two special comparisons:

- `x is nothin` is true for both `null` and `undefined`.
- `x is empty` is true for an empty list, dictionary, string, Set or Map, and for nothin.

### Calling functions

```slang
howbout greet with "Bruce", 5
howbout greet
greet
```

A line with just a name calls it. Arguments are separated by commas. A colon only ever comes before the contents of an esky, a tuckshop or a `tossin`.

Arguments can be sums, but not comparisons, so `howbout f with x equals 5` compares the result with 5. When something follows a call, these rules decide where it ends:

- A sum word followed by `howbout` ends it: `howbout f with 1 plus howbout f with 2` adds two calls together.
- A comma doesn't end it. Use brackets: `Crikey! (howbout f with 1), 2`
- `and` straight after an argument is an error, because it could be another argument or another condition. Use a comma for one, or brackets for the other: `if (howbout f with 1) and open`

### Methods

`then` calls a method. Spaces become camelCase, and any word is allowed.

```slang
name is bloody bruce mate
Crikey! name then to upper case
Crikey! name then slice with 0, 3 then starts with with "b"
```

`then length`, `then size` and `then message` read the property. For any other property, use `grab`.

### Little functions

`givin` makes a function in the middle of a line. Join parameters with `and`.

```slang
nums is esky: 3, 1, 2.
total is nums
  then filter with n givin n tops 1
  then reduce with a and b givin a plus b, 0
now is howbout setTimeout with (givin 5), 100
```

### Making new things

`fresh` is JavaScript's `new`. The class name needs a capital letter.

```slang
today is fresh Date
seen is fresh Set with esky: 1, 2
```

## 5. Printing and asking

```slang
Crikey! "gday"
Crikey! 1, 2, 3
gimme the name.
```

`gimme` waits for a line of input and puts it in that name.

## 6. Lists and dictionaries

### Esky (list)

```slang
sangas is esky: bloody ham, bloody curried egg, 5.
nothing_in_it is esky.
```

### Tuckshop (dictionary)

```slang
menu is tuckshop: pies is 5, sauce is "tomato", "with a space" is 1.
bare is tuckshop.
```

A key on its own uses the variable of that name: `tuckshop: pies, sauce.`

### Over several lines

Indent under the colon. Commas at the ends of lines are optional.

```slang
pub is tuckshop:
  name is "The Royal"
  staff is esky:
    tuckshop: name is "Shaz", age is 30
    tuckshop: name is "Bruce", age is 40
  open is yeah
```

On one line, a dictionary keeps every name after it, even when it's inside a list or another dictionary. Use brackets or separate lines if that's not what you want.

### Getting and setting

```slang
menu is tuckshop: pies is 5.
sangas is esky: 1, 2, 3.
k is "pies"
Crikey! grab pies from menu
Crikey! grab 0 from sangas
Crikey! grab menu at k
grab pies from menu is 6
```

- **`from` takes the name itself, or a number.** `grab pies from menu` is `menu.pies`.
- **`at` takes a value.** `grab menu at k` is `menu[k]`. Put sums in brackets: `grab sangas at (i plus 1)`.

If there's also a variable called `pies`, `grab pies from menu` is an error, because it could mean either. Quote it to mean the name: `grab "pies" from menu`.

### Changing lists

| SlangLang | What it does |
| --- | --- |
| `sangas top up with 4, 5` | Adds to the end |
| `ditch 4 from sangas.` | Removes the first match, if there is one |
| `drop the last snag from sangas` | Takes the last one off and hands it over |
| `drop the first snag from sangas` | Same, from the front |
| `sangas sheepshear 0` | One item. Negative numbers count from the end |
| `sheepshear sangas from 1 to 3` | A slice from 1 up to, but not including, 3 |
| `tossin sangas: 6, 7.` | Adds to a list |
| `tossin menu: pies as 5.` | Adds to a dictionary |
| `another shrimp in sangas – 8.` | The old way to add one |

## 7. Decisions

```slang
score is 70
if score tops 90
  Crikey! "Ripper!"
or if score tops 50 and score cops 90
  Crikey! "Not bad"
otherwise
  Crikey! "Yeah, nah"
make tracks.
```

## 8. Loops

```slang
sangas is esky: 1, 2.
menu is tuckshop: pies is 5.

scoffin snag from sangas
  Crikey! snag
who's full?

scoffin snag and i from sangas
  Crikey! i, snag
who's full?

dealin from menu
  Crikey! item, price
who's full?

dealin name and cost from menu
  Crikey! name, cost
who's full?

pass the parcel, 5
  Crikey! parcel
who's got it?

every beer in flamin three
  Crikey! beer

count is 0
til count equals 3
  count is count plus 1
fully sick.
```

`pass the` and `every` count up from 0. `til` stops when its condition is true.

`rack off.` leaves the loop. `carry on.` skips to the next go.

## 9. Functions

```slang
greet on the barbie
  Crikey! "gday"
fair go.

add on the barbie with a, b is 1
  serve a plus b
fair go.
```

`serve` hands back a value. `b is 1` gives a parameter a value to fall back on. Functions can go inside other functions, and be passed around by name.

`prep add barbie with a and b` is the old way and still works.

### Waiting

`hang on` waits for a promise. A function that uses it is async, so hang on for that too.

```slang
fetch it on the barbie with url
  reply is hang on howbout fetch with url
  serve hang on reply then text
fair go.
```

## 10. When things go wrong

```slang
stock is nothin
have a crack
  suss if stock is nothin.
  bugger "no pies left"
she's cooked with err
  Crikey! grab message from err
either way
  Crikey! "Next!"
```

- `bugger` throws an error. Give it a caught error to throw it again.
- `suss if` throws if the condition is **true**. Indent a block under it to do something else instead.
- `have a crack` needs `she's cooked`, `either way` or both.

## 11. Imports

There's one verb, `chuck in`, and it goes at the top level.

```slang
chuck in sqrt and floor from maths.
chuck in read file sync from fs.
chuck in dayjs.
chuck in "date-fns", mates call it dates.
chuck in shout from "./pub.slang".
```

- **Some of it:** `chuck in this and that from library.`
- **All of it:** `chuck in library.` Add `, mates call it nickname` to rename it. `chuck in the lot from library.` does the same.
- Names with dashes, slashes or dots need quotes.
- `maths` and `json` are JavaScript's own `Math` and `JSON`.
- Everything at the top level of a `.slang` file can be chucked in by another one.

### How JavaScript libraries fit in

SlangLang loads the library and sorts out the differences:

1. Asking for `read file` looks for `read_file`, then `readFile`, then the same on the default export.
2. Asking for the whole library gives you its default export, or everything if it hasn't got one.
3. CommonJS and ES modules look the same from SlangLang.

| JavaScript libraries want | SlangLang |
| --- | --- |
| A function call | `howbout chunk with nums, 2` |
| A method | `app then listen with 3000` |
| A property | `grab status from reply` |
| A callback | `req and res givin res then send with "gday"` |
| An options object | `tuckshop: maxAge is 5` |
| A promise | `hang on` |
| `new Thing()` | `fresh Thing` |

What it can't do: extend classes, use `this`, tagged templates, decorators or JSX.

### Compiling without running

`transpile(source, target)` writes plain JavaScript instead. `"commonjs"` (the default) uses `require`, and `"esmodule"` uses `import`. The lookups in point 1 happen while the program runs, so here multi-word names just become camelCase.

### The telly

In the playground, `telly` is a library for drawing things. It works with three.js, or on its own:

```slang
chuck in screen and keys from telly.
brush is screen then get context with "2d"
grab fillStyle from brush is "#ffc72c"
brush then fill rect with 20, 20, 100, 100
```

### The UHF

Also in the playground, `uhf` talks straight to other people's browsers. Everyone who tunes in to the same channel can hear each other, up to eight at a time.

```slang
chuck in tune from uhf.
radio is hang on howbout tune with "bazzas 21st"
radio then listen with yarn givin howbout alert with yarn
radio then roll call with count givin howbout alert with count
radio then yell with "Anyone got their ears on?"

alert on the barbie with it
  Crikey! it
fair go.
```

`yell` takes anything you could put in JSON. `roll call` runs whenever someone comes or goes, and `grab mates from radio` is how many are there now. A public [PeerJS](https://peerjs.com) server introduces everyone, then it's browser to browser, which means people on a channel can see each other's IP address. Anyone who guesses the channel can join, so pick a good one.

| From `telly` | What it is |
| --- | --- |
| `screen` | The canvas to draw on |
| `keys` | Whether `left`, `right`, `up`, `down` and `space` are being pressed. On a phone, holding either half of the screen counts as `left` or `right` |
| `finger` | `x`, `y` and `down`, for a finger or a mouse. If you chuck this in, touching the screen stops pressing the arrow keys |
| `room` | `wide` and `tall`: how big the screen could be now. It changes when a phone is turned or someone goes full screen |

Add a version to a library's name to stop it changing under you: `from "three@0.180.0"`.

## 12. Errors

Every error has the line, a plain description and, where possible, a way to fix it. There are three kinds:

- **Strewth!** The program doesn't make sense, or a library couldn't be found.
- **She's cooked.** It broke while running.
- **Bugger!** The program threw it on purpose.

Mistyped names are caught before the program runs.

## 13. What's next

- Strings with values inside them
- Destructuring and spreading
- Classes
- A REPL
- Longer little functions
