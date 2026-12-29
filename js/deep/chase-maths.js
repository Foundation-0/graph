// Hounds and a hare, taking turns: one line each, or stay. Every position is judged backwards from the catch, so both sides always play perfectly.
// Where the hare may stand is a set of bits (31 dots at most), so a whole row of positions is judged in one go. No drawing.
import { adj, distances } from '../graph.js';

const bits = m => { const o = []; for (; m; m &= m - 1) o.push(31 - Math.clz32(m & -m)); return o; };
// k hounds, never two on one dot. For a pack at H (sorted, joined by commas): C[H][r] = how many hound turns until the catch if the hounds are to move,
// L[H][r] = the same if the hare is to move. Infinity: never.
export function solve(G, k) {
  const n = G.n, N = adj(G).map((l, v) => l.reduce((m, e) => m | 1 << e.to, 1 << v)), packs = [], id = new Map(), far = distances(G);
  (function pick(p, from) { if (p.length === k) { id.set(p.join(), packs.length); packs.push(p); return; } for (let v = from; v < n; v++) pick([...p, v], v + 1); })([], 0);
  const steps = packs.map(p => { const s = new Set(); (function go(i, q) { if (i === k) { s.add(id.get(q.slice().sort((a, b) => a - b).join())); return; } for (const v of bits(N[p[i]])) if (!q.includes(v)) go(i + 1, [...q, v]); })(0, []); return [...s]; });
  const P = packs.length, C = Array.from({ length: P }, () => new Float32Array(n).fill(Infinity)), L = C.map(() => new Float32Array(n).fill(Infinity)), c = new Int32Array(P), l = Int32Array.from(packs, p => p.reduce((m, v) => m | 1 << v, 0));
  packs.forEach((p, i) => p.forEach(v => { L[i][v] = 0; C[i][v] = 0; }));
  for (let t = 1, more = true; more; t++) {
    more = false; for (let i = 0; i < P; i++) { let m = l[i]; for (const j of steps[i]) m |= l[j]; for (const v of bits(m & ~c[i])) { if (C[i][v] === Infinity) C[i][v] = t; more = true; } c[i] = m; }
    for (let i = 0; i < P; i++) for (let v = 0; v < n; v++) if (!(l[i] >> v & 1) && !(N[v] & ~c[i])) { l[i] |= 1 << v; L[i][v] = t; more = true; }
  }
  const at = H => id.get(H.slice().sort((a, b) => a - b).join()), near = (H, v) => Math.min(...H.map(h => far[h][v])), sum = (H, v) => H.reduce((s, h) => s + far[h][v], 0);
  return {
    n, k, N: N.map(bits), far, packs, never: C.some(r => r.includes(Infinity)),
    time: (H, r) => C[at(H)][r], late: (H, r) => L[at(H)][r],
    // What a perfect hare does: live as long as it can; among equals, keep away from the nearest nose.
    flee: (H, r) => bits(N[r]).filter(v => !H.includes(v) || v === r).sort((a, b) => cmp(C[at(H)][b], C[at(H)][a]) || near(H, b) - near(H, a) || sum(H, b) - sum(H, a) || (b === r) - (a === r))[0],
    // Where a perfect pack goes next, dog by dog. from: only dogs that have not moved yet may move (the rest are where they are).
    close(H, r, moved = H.map(() => false)) { let best = null, s = [Infinity, Infinity, Infinity]; const T = (function go(i, q) { if (i === H.length) { const a = L[at(q)][r], b = sum(q, r), d = q.reduce((x, v, j) => x + far[v][H[j]], 0); if (cmp(a, s[0]) < 0 || (a === s[0] && (b < s[1] || (b === s[1] && d < s[2])))) { s = [a, b, d]; best = q; } return; } for (const v of moved[i] ? [H[i]] : bits(N[H[i]])) if (!q.includes(v)) go(i + 1, [...q, v]); }); T(0, []); return best; },
    // Where the hare can still go without being bitten at once.
    exits: (H, r) => bits(N[r]).filter(v => !H.some(h => N[h] >> v & 1)),
    // A pack that cannot win can still be a nuisance: leave as few ways out as possible.
    harry(H, r, rand = () => .5) { let best = null, s = Infinity; const seen = new Set(), self = this; (function go(i, q) { if (i === H.length) { const e = q.includes(r) ? -9 : self.exits(q, r).length * 4 + sum(q, r) * .6 + rand() * 1.3; if (e < s) { s = e; best = q; } return; } for (const v of bits(N[H[i]])) if (!q.includes(v)) go(i + 1, [...q, v]); })(0, []); return best; },
  };
}
const cmp = (a, b) => a === b ? 0 : a < b ? -1 : 1;
// The hare's land: everywhere it can be before any dog can.
export const land = (far, H, r) => far.map((_, v) => far[r][v] < Math.min(...H.map(h => far[h][v])));

// ── folding. A corner: every friend of v (and v) is also a friend of u, or is u.
export const alive = (N, gone) => N.map((l, v) => gone.has(v) ? [] : l.filter(x => !gone.has(x)));
export const under = (N, v, u) => v !== u && N[v].every(x => N[u].includes(x));
export const corners = (N, gone = new Set()) => { const A = alive(N, gone), o = []; A.forEach((l, v) => { for (const u of l) if (under(A, v, u)) o.push([v, u]); }); return o; };
// Fold until nothing folds. Which corner goes first does not matter: what is left always has the same shape.
export function foldAll(N, gone = new Set(), pick = L => L[0]) { gone = new Set(gone); const folds = []; for (let L; (L = corners(N, gone)).length;) { const f = pick(L); folds.push(f); gone.add(f[0]); } return { folds, left: N.map((_, v) => v).filter(v => !gone.has(v)) }; }
// Where each dot lies once the first i folds are made.
export const lies = (n, folds, i) => { const f = Array.from({ length: n }, (_, v) => v); for (const [v, u] of folds.slice(0, i)) for (let x = 0; x < n; x++) if (f[x] === v) f[x] = u; return f; };
// The hound stands on the hare's shadow in the folded sheet, and one crease is undone each turn. The walk that keeps the hare going longest.
export function shadowplay(N, folds) {
  const n = N.length, m = folds.length, F = Array.from({ length: m + 1 }, (_, i) => lies(n, folds, i)), memo = new Map(), go = (i, r) => { // i folds left, hound on F[i][r], hare on r to move
    if (F[i][r] === r) return []; const key = i * 64 + r; if (memo.has(key)) return memo.get(key); let best = [r]; memo.set(key, best);
    for (const v of N[r]) if (v !== F[i][r]) { const w = [v, ...go(i - 1, v)]; if (w.length > best.length || best[0] === r) best = w; } memo.set(key, best); return best; };
  let best = null; for (let r = 0; r < n; r++) { const w = [r, ...go(m, r)]; if (!best || w.length > best.length) best = w; } return { F, walk: best };
}
