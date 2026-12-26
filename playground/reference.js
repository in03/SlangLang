// "If you know JavaScript": shown on the page, copied as the cheat sheet, and
// compiled by the tests so it can't drift from the language.
// Each row: [JavaScript, SlangLang, names the snippet needs]
module.exports = [
  ["Saying and storing", [
    ['console.log("gday")', 'Crikey! "gday"'],
    ["let name = \"Bruce\"", "name is bloody Bruce mate"],
    ["let snags = 6", "snags is flamin ripper"],
    ["true, false, null", "Crikey! yeah, nah, nothin"],
    ["// a comment", "oi a comment"],
    ["let the_big_one = 5", "the big one is 5"],
  ]],
  ["Sums and tests", [
    ["a + b - c * d / e", "Crikey! a plus b minus c times d dividedby e", "a b c d e"],
    ["a % 2", "Crikey! a leftover 2", "a"],
    ["a > b, a < b", "Crikey! a tops b, a cops b", "a b"],
    ["a >= b, a <= b", "Crikey! a tops or equals b, a cops or equals b", "a b"],
    ["a === b, a !== b", "Crikey! a equals b, a isn't b", "a b"],
    ["(a && b) || !c", "Crikey! (a and b) or not c", "a b c"],
  ]],
  ["Lists and dictionaries", [
    ["let x = [1, 2]", "x is esky: 1, 2."],
    ["let m = { pie: 5 }", "m is tuckshop: pie is 5."],
    ["m.pie, x[0]", "Crikey! grab pie from m, grab 0 from x", "m x"],
    ["m[key], x[i + 1]", "Crikey! grab m at key, grab x at (i plus 1)", "m x key i"],
    ["m.pie = 6", "grab pie from m is 6", "m"],
    ["x.push(3, 4)", "x top up with 3, 4", "x"],
    ["x.pop(), x.shift()", "Crikey! drop the last snag from x, drop the first snag from x", "x"],
    ["x.at(-1), x.slice(1, 3)", "Crikey! x sheepshear -1, sheepshear x from 1 to 3", "x"],
    ["x.length === 0", "Crikey! x is empty", "x"],
  ]],
  ["Things going wrong", [
    ["try {} catch (err) {} finally {}", "have a crack\n  Crikey! 1\nshe's cooked with err\n  Crikey! err\neither way\n  Crikey! 2"],
    ['throw new Error("no pies")', 'bugger "no pies"'],
    ["if (a == null) throw ...", "suss if a is nothin.", "a"],
  ]],
  ["Deciding and looping", [
    ["if (a) {} else if (b) {} else {}", "if a\n  Crikey! 1\nor if b\n  Crikey! 2\notherwise\n  Crikey! 3\nmake tracks.", "a b"],
    ["for (const s of x) {}", "scoffin s from x\n  Crikey! s\nwho's full?", "x"],
    ["for (const [k, v] of Object.entries(m)) {}", "dealin k and v from m\n  Crikey! k, v\nwho's full?", "m"],
    ["for (let i = 0; i < 5; i++) {}", "pass the i, 5\n  Crikey! i\nwho's got it?"],
    ["while (!(a > 5)) {}", "til a tops 5\n  a is a plus 1\nfully sick.", "a"],
    ["break, continue", "pass the i, 5\n  if i is 1, carry on.\n  if i is 3, rack off.\nwho's got it?"],
  ]],
  ["Functions", [
    ["function add(a, b = 1) { return a + b }", "add on the barbie with a, b is 1\n  serve a plus b\nfair go."],
    ["add(1, 2)", "howbout add with 1, 2", "add"],
    ["add()", "add", "add"],
    ["x.map((s) => s * 2)", "x then map with s givin s times 2", "x"],
    ["name.toUpperCase()", "name then to upper case", "name"],
    ["count++ from inside a function", "bump on the barbie\n  our count is count plus 1\nfair go.", "count"],
    ["await fetch(url)", "hang on howbout fetch with url", "url"],
    ["new Date(2026, 0, 26)", "fresh Date with 2026, 0, 26"],
  ]],
  ["Imports", [
    ["const { sqrt, floor } = Math", "chuck in sqrt and floor from maths."],
    ['import { readFile } from "fs"', "chuck in read file from fs."],
    ['import dash from "lodash"', "chuck in lodash, mates call it dash."],
    ['import * as d from "date-fns"', 'chuck in "date-fns", mates call it d.'],
    ['import { shout } from "./pub.js"', 'chuck in shout from "./pub.slang".'],
  ]],
];
