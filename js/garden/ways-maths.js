// Ways: to the left or to the right, a small step or a big one. Pure arithmetic, no drawing.
export const triangle = n => { const T = [[1]]; while (T.length < n) { const a = T.at(-1); T.push([1, ...a.slice(1).map((x, i) => x + a[i]), 1]); } return T; }; // each number is the two above it, together
export const odd = n => { const T = [[true]]; while (T.length < n) { const a = T.at(-1); T.push([true, ...a.slice(1).map((x, i) => x !== a[i]), true]); } return T; }; // the same, but only whether it is odd: far down the numbers get too long
export const falls = n => Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (_, i) => m >> i & 1)); // every way past n nails: 0 left, 1 right
export const climbs = n => n < 0 ? [] : n === 0 ? [[]] : [...climbs(n - 1).map(w => [...w, 1]), ...climbs(n - 2).map(w => [...w, 2])]; // every way up n steps. The last one was small or big
