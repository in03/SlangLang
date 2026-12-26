const cart = [{ name: "pie", price: 5, qty: 2 }, { name: "sauce", price: 1, qty: 3 }, { name: "beer", price: 9, qty: 0 }];
const total = cart.filter((i) => i.qty > 0).map((i) => i.price * i.qty).reduce((a, b) => a + b, 0);
console.log(total);
console.log(cart.map((i) => i.name.toUpperCase()).join(", "));
console.log(cart.some((i) => i.qty === 0), cart.every((i) => i.price > 0));
console.log(cart.find((i) => i.name === "beer").price);
