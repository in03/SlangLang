const pub = { name: "The Royal", staff: [{ name: "Shaz", shifts: [1, 5] }, { name: "Bruce", shifts: [2] }], open: true };
pub.staff[1].shifts.push(6);
pub.owner = { name: "Davo" };
console.log(pub.staff[1].shifts, pub.owner.name);
for (const [i, s] of pub.staff.entries()) console.log(i, s.name, s.shifts.length);
const copy = JSON.parse(JSON.stringify(pub));
copy.name = "The Imposter";
console.log(pub.name, copy.name);
console.log(Object.keys(pub).join());
