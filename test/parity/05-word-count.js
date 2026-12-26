const text = "the cat and the hat and the bat";
const counts = {};
for (const word of text.split(" ")) {
  if (counts[word] == null) counts[word] = 0;
  counts[word] = counts[word] + 1;
}
console.log(counts);
const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
console.log(top[0], top[1]);
for (const [k, v] of Object.entries(counts)) if (v === 1) console.log(k);
