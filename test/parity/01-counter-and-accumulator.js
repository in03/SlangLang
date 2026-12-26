let count = 0;
for (const n of [3, 4, 5]) { count = count + n; }
console.log(count);
let label;
if (count > 10) { label = "big"; } else { label = "small"; }
console.log(label);
let i = 0;
while (!(i >= 3)) { i = i + 1; if (i === 2) continue; console.log(i); }
