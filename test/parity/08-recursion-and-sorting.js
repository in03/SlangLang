function quicksort(list) {
  if (list.length < 2) return list;
  const [pivot, ...rest] = list;
  const small = rest.filter((x) => x < pivot), big = rest.filter((x) => x >= pivot);
  return [...quicksort(small), pivot, ...quicksort(big)];
}
console.log(quicksort([5, 3, 9, 1, 5, 2]));
const memo = {};
function fib(n) { if (memo[n]) return memo[n]; if (n < 2) return n; memo[n] = fib(n - 1) + fib(n - 2); return memo[n]; }
console.log(fib(50));
const nums = [5, 1, 4];
for (let i = 0; i < nums.length; i++) for (let j = 0; j < nums.length - 1; j++)
  if (nums[j] > nums[j + 1]) { const t = nums[j]; nums[j] = nums[j + 1]; nums[j + 1] = t; }
console.log(nums);
