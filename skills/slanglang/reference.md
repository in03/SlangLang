# JavaScript to SlangLang

Generated from playground/reference.js by `npm run build:syntax`.

## Saying and storing

JavaScript: `console.log("gday")`
```slang
Crikey! "gday"
```

JavaScript: `let name = "Bruce"`
```slang
name is bloody Bruce mate
```

JavaScript: `let snags = 6`
```slang
snags is flamin ripper
```

JavaScript: `true, false, null`
```slang
Crikey! yeah, nah, nothin
```

JavaScript: `// a comment`
```slang
oi a comment
```

JavaScript: `let the_big_one = 5`
```slang
the big one is 5
```

## Sums and tests

JavaScript: `a + b - c * d / e`
```slang
Crikey! a plus b minus c times d dividedby e
```

JavaScript: `a % 2`
```slang
Crikey! a leftover 2
```

JavaScript: `a > b, a < b`
```slang
Crikey! a tops b, a cops b
```

JavaScript: `a >= b, a <= b`
```slang
Crikey! a tops or equals b, a cops or equals b
```

JavaScript: `a === b, a !== b`
```slang
Crikey! a equals b, a isn't b
```

JavaScript: `(a && b) || !c`
```slang
Crikey! (a and b) or not c
```

## Lists and dictionaries

JavaScript: `let x = [1, 2]`
```slang
x is esky: 1, 2.
```

JavaScript: `let m = { pie: 5 }`
```slang
m is tuckshop: pie is 5.
```

JavaScript: `m.pie, x[0]`
```slang
Crikey! grab pie from m, grab 0 from x
```

JavaScript: `m[key], x[i + 1]`
```slang
Crikey! grab m at key, grab x at (i plus 1)
```

JavaScript: `m.pie = 6`
```slang
grab pie from m is 6
```

JavaScript: `x.push(3, 4)`
```slang
x top up with 3, 4
```

JavaScript: `x.pop(), x.shift()`
```slang
Crikey! drop the last snag from x, drop the first snag from x
```

JavaScript: `x.at(-1), x.slice(1, 3)`
```slang
Crikey! x sheepshear -1, sheepshear x from 1 to 3
```

JavaScript: `x.length === 0`
```slang
Crikey! x is empty
```

## Things going wrong

JavaScript: `try {} catch (err) {} finally {}`
```slang
have a crack
  Crikey! 1
she's cooked with err
  Crikey! err
either way
  Crikey! 2
```

JavaScript: `throw new Error("no pies")`
```slang
bugger "no pies"
```

JavaScript: `if (a == null) throw ...`
```slang
suss if a is nothin.
```

## Deciding and looping

JavaScript: `if (a) {} else if (b) {} else {}`
```slang
if a
  Crikey! 1
or if b
  Crikey! 2
otherwise
  Crikey! 3
make tracks.
```

JavaScript: `for (const s of x) {}`
```slang
scoffin s from x
  Crikey! s
who's full?
```

JavaScript: `for (const [k, v] of Object.entries(m)) {}`
```slang
dealin k and v from m
  Crikey! k, v
who's full?
```

JavaScript: `for (let i = 0; i < 5; i++) {}`
```slang
pass the i, 5
  Crikey! i
who's got it?
```

JavaScript: `while (!(a > 5)) {}`
```slang
til a tops 5
  a is a plus 1
fully sick.
```

JavaScript: `break, continue`
```slang
pass the i, 5
  if i is 1, carry on.
  if i is 3, rack off.
who's got it?
```

## Functions

JavaScript: `function add(a, b = 1) { return a + b }`
```slang
add on the barbie with a, b is 1
  serve a plus b
fair go.
```

JavaScript: `add(1, 2)`
```slang
howbout add with 1, 2
```

JavaScript: `add()`
```slang
add
```

JavaScript: `x.map((s) => s * 2)`
```slang
x then map with s givin s times 2
```

JavaScript: `name.toUpperCase()`
```slang
name then to upper case
```

JavaScript: `count++ from inside a function`
```slang
bump on the barbie
  our count is count plus 1
fair go.
```

JavaScript: `await fetch(url)`
```slang
hang on howbout fetch with url
```

JavaScript: `new Date(2026, 0, 26)`
```slang
fresh Date with 2026, 0, 26
```

## Imports

JavaScript: `const { sqrt, floor } = Math`
```slang
chuck in sqrt and floor from maths.
```

JavaScript: `import { readFile } from "fs"`
```slang
chuck in read file from fs.
```

JavaScript: `import dash from "lodash"`
```slang
chuck in lodash, mates call it dash.
```

JavaScript: `import * as d from "date-fns"`
```slang
chuck in "date-fns", mates call it d.
```

JavaScript: `import { shout } from "./pub.js"`
```slang
chuck in shout from "./pub.slang".
```
