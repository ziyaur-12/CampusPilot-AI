// First two examples are public. Expected values never come from the client.
const common = [[-3, -6, -1], [0], [4, 4, 4], [9, -2, 0, 5, -2]];
export const challenges = [
  ["sum", "Array sum", "Easy", "Return the sum of all elements.", [[1,2,3], [-2,5]], a => a.reduce((x,y) => x+y)],
  ["even", "Count evens", "Easy", "Count the even numbers, including zero.", [[1,2,4], [3,7]], a => a.filter(x => x%2 === 0).length],
  ["max", "Peak value", "Easy", "Return the largest number.", [[2,9,3], [-8,-4]], a => Math.max(...a)],
  ["distinct", "Distinct values", "Easy", "Return the number of unique values.", [[3,1,3,2], [5,5]], a => new Set(a).size],
  ["profit", "Best trade", "Medium", "Buy once and sell on a later day. Return the maximum profit or zero if no trade helps. Values can be negative.", [[7,1,5,3,6], [4,3,2]], a => Math.max(0,...a.map((x,i) => Math.max(...a.slice(i))-x))],
  ["segment", "Maximum subarray", "Medium", "Return the largest sum of a non-empty contiguous subarray.", [[-2,3,-1,4,-5], [-2,-1]], a => {
    let end = 0, best = -Infinity;
    for (const x of a) { end = Math.max(x, x+end); best = Math.max(best, end); }
    return best;
  }],
  ["pairs", "Zero-sum pairs", "Medium", "Count index pairs i < j whose values sum to zero.", [[1,-1,2,-2], [0,0,0]], a => a.reduce((n,x,i) => n+a.slice(i+1).filter(y => x+y === 0).length,0)],
].map(([id,title,level,description,examples,solve]) => ({
  id,title,level,description,
  cases: [...examples,...common,[-1,1,0,0,1,-1], [13, -8, 15, -21, 6]].map(input => ({input, expected: solve(input)})),
}));

export const dayNumber = () => Math.floor((Date.now()+19800000)/86400000);
export const daily = () => challenges[dayNumber() % challenges.length].id;
