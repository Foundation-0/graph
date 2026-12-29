// What is behind the doors: every puzzle in this world as a graph. Dots are positions, lines are moves. No drawing in here.
const cache = {}, once = (k, f) => cache[k] ??= f();

// ── the river. A position is four bits: who is on the far side? 1 hero, 2 wolf, 4 goat, 8 cabbage.
export const HERO = 1, WOLF = 2, GOAT = 4, CABBAGE = 8, ALL = 15;
// Who eats whom when the hero is not looking: [eater, eaten], or null.
export const eaten = s => { const far = s & HERO, alone = far ? ~s & 14 : s & 14; return (alone & 6) === 6 ? [WOLF, GOAT] : (alone & 12) === 12 ? [GOAT, CABBAGE] : null; };
// Cross, with somebody or with nobody (0).
export const cross = (s, who) => (who && !!(s & who) !== !!(s & HERO)) ? null : s ^ HERO ^ who;
export const river = () => once('river', () => {
  const E = []; for (let s = 0; s < 16; s++) for (const w of [0, WOLF, GOAT, CABBAGE]) { const q = cross(s, w); if (q !== null && q > s) E.push([s, q, w]); }
  const safe = [...Array(16).keys()].filter(s => !eaten(s)); return { E, safe, lines: E.filter(([a, b]) => !eaten(a) && !eaten(b)) };
});

// Breadth first over anything: how far is everybody from `from`? next(i) → indices.
export function spread(n, from, next) { const d = new Int32Array(n).fill(-1), Q = new Int32Array(n); let h = 0, t = 0; d[from] = 0; Q[t++] = from; while (h < t) { const v = Q[h++]; for (const u of next(v)) if (d[u] < 0) { d[u] = d[v] + 1; Q[t++] = u; } } return { d, order: Q.subarray(0, t) }; }
export function toward(n, from, to, next) { const { d } = spread(n, to, next), out = [from]; while (out[out.length - 1] !== to) { const v = out[out.length - 1], u = [...next(v)].find(u => d[u] === d[v] - 1); if (u === undefined) return []; out.push(u); } return out; }

// ── the towers. A position of n discs is n digits in base 3, the biggest disc first: which peg?
export const peg = (n, s, disc) => Math.floor(s / 3 ** disc) % 3; // disc 0 is the smallest
export const hanoi = n => once('hanoi' + n, () => {
  const N = 3 ** n, nb = new Int32Array(N * 3).fill(-1), xy = new Float32Array(N * 2), V = [[0, -1], [-Math.sqrt(3) / 2, .5], [Math.sqrt(3) / 2, .5]]; // corners of the map: everything on peg 0, 1, 2
  for (let s = 0; s < N; s++) {
    const top = [n, n, n]; for (let d = n - 1; d >= 0; d--) top[peg(n, s, d)] = d;
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, lo = top[a] < top[b] ? a : b, hi = lo === a ? b : a, d = top[lo]; if (d < n) nb[s * 3 + a] = s + (hi - lo) * 3 ** d; } // of any two pegs, exactly one way is allowed
    // Each disc, from the biggest down, chooses a third of the triangle. Inside it the other two corners change places, because the big disc can only move when all the others are out of its way.
    let x = 0, y = 0, c = [0, 1, 2], k = 1; for (let d = n - 1; d >= 0; d--) { const p = peg(n, s, d); k /= 2; x += V[c[p]][0] * k; y += V[c[p]][1] * k; const [q, r] = [0, 1, 2].filter(i => i !== p); [c[q], c[r]] = [c[r], c[q]]; }
    xy[s * 2] = x / (1 - k); xy[s * 2 + 1] = y / (1 - k); // stretched, so that the corners stay where they are however deep it goes
  }
  const E = []; for (let s = 0; s < N; s++) for (let k = 0; k < 3; k++) { const u = nb[s * 3 + k]; if (u > s) E.push(s, u); }
  return { n, N, nb, xy, E: Int32Array.from(E), next: function* (s) { for (let k = 0; k < 3; k++) if (nb[s * 3 + k] >= 0) yield nb[s * 3 + k]; } };
});

// ── the tiles: five of them and a hole on a board of 3 by 2. A position is a string of six, '.' is the hole.
export const HOME = '12345.', SWAPPED = '12354.';
const SIDE = [[1, 3], [0, 2, 4], [1, 5], [0, 4], [3, 1, 5], [4, 2]]; // which places touch
export const slides = s => { const h = s.indexOf('.'); return SIDE[h].map(k => { const a = [...s]; a[h] = a[k]; a[k] = '.'; return a.join(''); }); };
export const touching = (a, b) => SIDE[a].includes(b);
export function world(s) { return once('world' + s, () => { const D = new Map([[s, 0]]), L = [s], E = []; for (const p of L) for (const q of slides(p)) { if (!D.has(q)) { D.set(q, D.get(p) + 1); L.push(q); } } const ix = new Map(L.map((p, i) => [p, i])); L.forEach((p, i) => { for (const q of slides(p)) { const j = ix.get(q); if (j > i) E.push([i, j]); } }); return { L, D, ix, E }; }); }
// Odd or even: how many pairs are the wrong way round, counting the hole as a sixth tile.
export const swaps = s => { const a = [...s].map(c => c === '.' ? 6 : +c); let n = 0; for (let i = 0; i < 6; i++) for (let k = i + 1; k < 6; k++) if (a[i] > a[k]) n++; return n % 2; };
export const shade = s => { const h = s.indexOf('.'); return (h % 3 + Math.floor(h / 3)) % 2; }; // the colour of the square the hole is on
export const verdict = s => (swaps(s) + shade(s)) % 2; // no slide ever changes this

// ── the two wheels: seven beads, four on each wheel, one on both.
export const WHEEL = [[0, 1, 2, 3], [3, 4, 5, 6]];
const cyc = (L, back) => { const p = [0, 1, 2, 3, 4, 5, 6]; L.forEach((a, i) => { const b = L[(i + 1) % 4]; if (back) p[a] = b; else p[b] = a; }); return p; };
export const TURN = [cyc(WHEEL[0]), cyc(WHEEL[0], 1), cyc(WHEEL[1]), cyc(WHEEL[1], 1)]; // left, left back, right, right back. Slot i is filled from slot TURN[i]
export const wheels = () => once('wheels', () => {
  const N = 5040, ix = new Map(), beads = [], nb = new Int32Array(N * 4), D = new Uint8Array(N), up = new Int32Array(N).fill(-1), via = new Uint8Array(N), key = p => p.join(''), id = [0, 1, 2, 3, 4, 5, 6]; ix.set(key(id), 0); beads.push(id);
  for (let i = 0; i < beads.length; i++) TURN.forEach((T, k) => { const q = T.map(a => beads[i][a]), s = key(q); let j = ix.get(s); if (j === undefined) { j = beads.length; ix.set(s, j); beads.push(q); D[j] = D[i] + 1; up[j] = i; via[j] = k; } nb[i * 4 + k] = j; });
  const far = D[beads.length - 1], rings = Array.from({ length: far + 1 }, () => []); beads.forEach((_, i) => rings[D[i]].push(i)); return { N: beads.length, beads, nb, D, up, via, far, rings };
});

// ── a shape for 360 positions. Give the five tiles other names (evenly) and the map stays the same map: 60 ways to do that, which is exactly
// how many ways a ball made of twelve pentagons can be turned. So the map can be drawn on such a ball, and all sixty turns leave it looking the same.
const mul = (A, B) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const r = i - i % 3, c = i % 3; return A[r] * B[c] + A[r + 1] * B[c + 3] + A[r + 2] * B[c + 6]; }), on = (A, v) => [0, 3, 6].map(r => A[r] * v[0] + A[r + 1] * v[1] + A[r + 2] * v[2]);
const about = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };
export const turns = () => once('turns', () => {
  const f = (1 + Math.sqrt(5)) / 2, u = Math.hypot(1, f), A = about([0, 1 / u, f / u], Math.PI * 2 / 5), B = about([1, 1, 1].map(x => x / Math.sqrt(3)), Math.PI * 2 / 3), key = M => M.map(x => Math.round(x * 100) + 0).join(), S = new Map(), L = [[1, 0, 0, 0, 1, 0, 0, 0, 1]]; S.set(key(L[0]), 1); for (const M of L) for (const G of [A, B]) { const Q = mul(G, M), k = key(Q); if (!S.has(k)) { S.set(k, 1); L.push(Q); } }
  const axes = L.filter(M => Math.abs(M[0] + M[4] + M[8] + 1) < 1e-6).map(M => { const v = [M[0] + 1, M[3], M[6]].some(x => Math.abs(x) > .1) ? [M[0] + 1, M[3], M[6]] : [M[1], M[4] + 1, M[7]].some(x => Math.abs(x) > .1) ? [M[1], M[4] + 1, M[7]] : [M[2], M[5], M[8] + 1], l = Math.hypot(...v); return v.map(x => x / l); }); // fifteen half turns: five times three axes at right angles
  const dot = (a, b) => Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]), crosses = []; for (const v of axes) if (!crosses.some(C => C.includes(v))) crosses.push(axes.filter(w => w === v || dot(v, w) < 1e-6).slice(0, 3));
  const names = new Map(); for (const M of L) names.set(crosses.map(C => crosses.findIndex(K => K.some(w => dot(w, on(M, C[0])) > .999)) + 1).join(''), M); return names; // '23145' → the turn that does that to the five crosses
});
// Where the six places of the hole sit; every other dot follows by turning. Found by letting springs settle.
const BASE = [[-0.6667, -0.5008, 0.5358], [-0.5319, -0.3492, 0.731], [-0.0871, -0.1899, 0.9329], [-0.5799, -0.4553, 0.6756], [-0.4551, -0.3819, 0.7765], [-0.2614, -0.3026, 0.8732]];
export function ball(s, base = BASE) {
  const W = world(s), T = turns(), P = new Float32Array(W.L.length * 3), rep = []; W.L.forEach((q, i) => { const h = q.indexOf('.'); rep[h] ??= q; });
  W.L.forEach((q, i) => { const h = q.indexOf('.'), to = []; [...rep[h]].forEach((c, k) => { if (c !== '.') to[c - 1] = q[k]; }); const v = on(T.get(to.join('')), base[h]); P.set(v, i * 3); }); return { ...W, P };
}
export { on };

// ── the cube everybody knows, as 54 stickers in space: where it is, which way it looks, what colour it is. x right, y up, z towards you.
const FACE = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
export const SUPERFLIP = "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2".split(' '); // every edge turned over, every corner at home: twenty turns from solved, and no fewer (Reid, 1995)
export const fresh = () => Object.entries(FACE).flatMap(([f, n]) => { const o = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = n.findIndex(v => v), p = [a, b]; p.splice(k, 0, n[k]); o.push({ p, n: [...n], f }); } return o; });
export const undo = m => m[1] === '2' ? m : m[1] ? m[0] : m + "'";
export function twist(S, m) { const n = FACE[m[0]], k = n.findIndex(v => v), s = n[k], [i, j] = [(k + 1) % 3, (k + 2) % 3], times = m[1] === '2' ? 2 : m[1] ? 3 : 1, q = v => { const w = [...v]; [w[i], w[j]] = s > 0 ? [v[j], -v[i]] : [-v[j], v[i]]; return w; }; return S.map(x => { let { p, n } = x; if (p[k] !== s) return x; for (let t = 0; t < times; t++) { p = q(p); n = q(n); } return { p, n, f: x.f }; }); }
