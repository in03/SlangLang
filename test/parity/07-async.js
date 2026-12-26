const wait = (ms, v) => new Promise((done) => setTimeout(() => done(v), ms));
async function brew(name) { const cup = await wait(5, name + " tea"); return cup; }
console.log(await brew("bush"));
const all = await Promise.all(["a", "b"].map((n) => brew(n)));
console.log(all);
try { await Promise.reject(new Error("cold")); } catch (e) { console.log(e.message); }
