// Rings, jumps and rectangles. Pure arithmetic, no drawing.
export const gcd = (a, b) => b ? gcd(b, a % b) : a;
// A thread that always jumps k dots along a ring of n. It comes home, and whoever was left out needs a thread of their own: [[0, k, 2k, …], [1, …], …]
export const threads = (n, k) => Array.from({ length: gcd(n, k) }, (_, s) => Array.from({ length: n / gcd(n, k) }, (_, i) => (s + i * k) % n));
export const jumps = n => Array.from({ length: Math.floor(n / 2) - 1 }, (_, i) => i + 2); // every star there is: jumping n - k is jumping k, backwards. A jump of one is only the ring
export const whole = n => n > 3 && jumps(n).every(k => gcd(n, k) === 1); // none of its stars fall to pieces
export const widths = n => Array.from({ length: Math.max(0, n - 2) }, (_, i) => i + 2).filter(w => n % w === 0); // full rows, but not a single line
export const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
