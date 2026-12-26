function divide(a, b) { if (b === 0) throw new Error("can't divide by nothing"); return a / b; }
function attempt(a, b) {
  try { return "got " + divide(a, b); }
  catch (err) { return "failed: " + err.message; }
  finally { console.log("done"); }
}
console.log(attempt(6, 3));
console.log(attempt(6, 0));
try { try { throw new Error("inner"); } catch (e) { throw e; } } catch (e) { console.log(e.message); }
try { JSON.parse("{nope"); } catch (e) { console.log(e.name); }
