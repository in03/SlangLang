const age = 20, member = false, vip = true;
console.log(age >= 18 && member || vip);
console.log(!(age === 20), !member && age <= 20);
console.log((1 + 2) * 3 - 4 / 2 % 2, -age + 1, 2 - (3 - 1));
console.log("a" + 1 + 2, 1 + 2 + "a");
console.log(null == undefined, 0 || "fallback", "" && 1);
if (age > 5 && (member || vip)) console.log("in");
