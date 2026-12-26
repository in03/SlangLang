const d = new Date(Date.UTC(2026, 0, 26));
console.log(d.toISOString().slice(0, 10));
const seen = new Set([1, 1, 2]);
seen.add(3);
console.log(seen.size, seen.has(2), [...seen].length);
const m = new Map(); m.set("pie", 5); console.log(m.get("pie"));
console.log(Math.max(3, 9, 2), Math.round(2.5), Number("42") + 1, parseInt("12px", 10));
console.log("a-b-c".replaceAll("-", "+"), "pie".padEnd(5, "!"), "gday".includes("day"));
console.log([3, 1, 2].sort(), [1, 2, 3].at(-1), [1, 2, 3, 4].slice(1, 3));
