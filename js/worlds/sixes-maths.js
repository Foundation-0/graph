// Colourings without a one-colour triangle, the game of Sim, and runs hidden in a shuffled line. No drawing.
import { pairs } from '../graph.js';

export const kit = n => { // lines of the complete graph, and which triangles each one belongs to
  const E = pairs(n), ix = (a, b) => E.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a)), T = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) T.push({ dots: [a, b, c], lines: [ix(a, b), ix(a, c), ix(b, c)] });
  return { n, E, T, of: E.map((_, i) => T.filter(t => t.lines.includes(i))), ix };
};
export const traps = (K, col) => K.T.filter(t => col[t.lines[0]] >= 0 && col[t.lines[0]] === col[t.lines[1]] && col[t.lines[0]] === col[t.lines[2]]);
export const closes = (K, col, i, c) => K.of[i].some(t => t.lines.every(l => l === i || col[l] === c));
// Every way to paint all lines in two colours with no trap.
export function clean(K) { const out = [], c = Array(K.E.length).fill(-1); const go = i => { if (i === c.length) { out.push(c.slice()); return; } for (const x of [0, 1]) if (!closes(K, c, i, x)) { c[i] = x; go(i + 1); c[i] = -1; } }; go(0); return out; }

// ── Sim. 0 = you, 1 = it. Closing a triangle in your own colour loses.
export const open = col => col.map((c, i) => c < 0 ? i : -1).filter(i => i >= 0);
export const safe = (K, col, me) => open(col).filter(i => !closes(K, col, i, me));
const worth = (K, col, i, me) => { const c = col.slice(); c[i] = me; return safe(K, c, me).length - safe(K, c, 1 - me).length; };
// Can the side to move force a win? Exact; only sensible for a dozen lines or fewer.
export function wins(K, col, me, memo = new Map()) { const key = col.join('') + me; if (memo.has(key)) return memo.get(key); let w = false; for (const i of safe(K, col, me)) { col[i] = me; const r = !wins(K, col, 1 - me, memo); col[i] = -1; if (r) { w = true; break; } } memo.set(key, w); return w; }
export function best(K, col, me) { const S = safe(K, col, me); if (!S.length) return open(col)[0]; if (open(col).length <= 11) { const m = new Map(); for (const i of S) { col[i] = me; const r = !wins(K, col, 1 - me, m); col[i] = -1; if (r) return i; } } return S.map(i => [worth(K, col, i, me), i]).sort((a, b) => b[0] - a[0])[0][1]; }
// It plays by feel, and more carelessly each time it has beaten you.
export function feel(K, col, me, rand, dull = 0) { const S = safe(K, col, me); if (!S.length) return open(col)[Math.floor(rand() * open(col).length)]; if (dull > 1 && rand() < (dull > 3 ? .7 : .3)) { const O = open(col); return O[Math.floor(rand() * O.length)]; } return S.map(i => [worth(K, col, i, me) + rand() * [3, 6, 12][Math.min(2, dull)], i]).sort((a, b) => (dull > 1 ? a[0] - b[0] : b[0] - a[0]))[0][1]; }

// ── lines of people. tags(h)[i] = [longest climb ending here, longest fall ending here, previous on the climb, previous on the fall]
export function tags(h) { const T = []; h.forEach((x, i) => { let u = 1, d = 1, pu = -1, pd = -1; for (let j = 0; j < i; j++) { if (h[j] < x && T[j][0] + 1 > u) { u = T[j][0] + 1; pu = j; } if (h[j] > x && T[j][1] + 1 > d) { d = T[j][1] + 1; pd = j; } } T.push([u, d, pu, pd]); }); return T; }
// The longest climb (k = 0) or fall (k = 1), as positions.
export function run(h, k, end) { const T = tags(h); let i = end ?? T.reduce((b, t, i) => t[k] > T[b][k] ? i : b, 0); const out = []; while (i >= 0) { out.unshift(i); i = T[i][2 + k]; } return out; }
export const longest = h => { const a = run(h, 0), b = run(h, 1); return a.length >= b.length ? { k: 0, at: a } : { k: 1, at: b }; };
// A hundred hide as well as a hundred can (never more than ten in order); one more gives them away.
export const sawtooth = n => { const h = []; for (let b = 0; b < n; b++) for (let j = n; j--;) h.push(b * n + j); return h; };
