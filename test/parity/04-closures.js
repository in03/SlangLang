function makeCounter(start) {
  let count = start;
  function bump() { count = count + 1; return count; }
  return bump;
}
const a = makeCounter(0), b = makeCounter(10);
a(); a();
console.log(a(), b());
const adders = [];
for (let i = 0; i < 3; i++) { const n = i * 10; adders.push((x) => x + n); }
console.log(adders.map((f) => f(1)));
