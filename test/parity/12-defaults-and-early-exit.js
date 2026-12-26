function greet(name = "mate", punct = "!") { return "gday " + name + punct; }
console.log(greet(), greet("Shaz"), greet("Bruce", "?"));
function firstBig(list) { for (const x of list) { if (x > 10) return x; } return null; }
console.log(firstBig([1, 11, 12]), firstBig([]));
let found = null;
for (const row of [[1, 2], [3, 4]]) { for (const x of row) { if (x === 3) { found = x; break; } } if (found) break; }
console.log(found);
