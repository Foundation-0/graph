// Arithmetic for lamps: only 0 and 1, and 1 + 1 = 0. A tap adds a row of ones to the board, so light is a sum and a solution is a set. No drawing in here.
import { rng } from '../util.js';

// What one touch changes: the lamp itself and everybody it holds. Rows of bits, as BigInt, because then a row is one number.
export const reach = g => { const R = Array.from({ length: g.n }, (_, i) => 1n << BigInt(i)); for (const [a, b] of g.edges) if (a !== b) { R[a] ^= 1n << BigInt(b); R[b] ^= 1n << BigInt(a); } return R; };
export const bits = L => L.reduce((s, x, i) => x ? s | 1n << BigInt(i) : s, 0n), list = (x, n) => Array.from({ length: n }, (_, i) => Number(x >> BigInt(i) & 1n)), weight = x => { let k = 0; while (x) { x &= x - 1n; k++; } return k; };
export const light = (R, x) => R.reduce((s, r, i) => x >> BigInt(i) & 1n ? s ^ r : s, 0n); // what a set of touches does

// Gauss, with only two numbers. Which touches make `want` out of the dark? {x, quiet}: one answer (or null), and the sets of touches that change nothing at all.
export function solve(R, want) {
  const n = R.length, N = BigInt(n), M = R.map((r, i) => r | (want >> BigInt(i) & 1n) << N), at = []; let k = 0; // the table is its own mirror image, so rows are lamps as well as touches
  for (let c = 0; c < n && k < n; c++) { const b = 1n << BigInt(c), p = M.findIndex((m, i) => i >= k && m & b); if (p < 0) continue; [M[k], M[p]] = [M[p], M[k]]; for (let i = 0; i < n; i++) if (i !== k && M[i] & b) M[i] ^= M[k]; at.push(c); k++; }
  const free = Array.from({ length: n }, (_, c) => c).filter(c => !at.includes(c)), quiet = free.map(f => at.reduce((s, c, i) => M[i] >> BigInt(f) & 1n ? s | 1n << BigInt(c) : s, 1n << BigInt(f)));
  return { x: M.slice(k).some(m => m >> N & 1n) ? null : at.reduce((s, c, i) => M[i] >> N & 1n ? s | 1n << BigInt(c) : s, 0n), quiet };
}
// Every sum of these.
export const span = Q => Q.reduce((L, q) => L.concat(L.map(x => x ^ q)), [0n]);
// The answer nearest to what has been touched already. some: it may not be the empty one.
export function nearest(R, want, now = 0n, some = false) { const { x, quiet } = solve(R, want); if (x === null) return null; return span(quiet.slice(0, 12)).map(q => q ^ x).filter(y => !some || y).sort((a, b) => weight(a ^ now) - weight(b ^ now))[0] ?? null; }

// ── a whole window of lamps
// Which panes there are in a window n wide. 0: a square. 1: a rose. 2: a pointed arch. Each column is one piece, which the solver counts on.
export function panes(n, shape) {
  const h = shape === 2 ? Math.max(1, Math.round(n * 1.5)) : n, on = new Uint8Array(n * h), c = (n - 1) / 2, R = n / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < n; x++) { const d = Math.abs(x - c); on[y * n + x] = shape === 1 ? Math.hypot(x - c, y - c) <= R + (n > 6 ? .08 : .3) : shape === 2 ? y >= h - 1 - n * .62 || Math.hypot(d + R, h - n * .62 - .5 - y) <= n + .2 : 1; }
  return { n, h, on };
}
// Light the top row anyhow; then every lamp above says what must be touched below it, all the way down, and only the last lamps can complain.
// So for n columns there are n unknowns instead of n²: each pane is a sum of some of them, kept as bits in words. Returns a set of touches, and all the quiet ones.
export function carpet({ n, h, on }) {
  const W = (n >> 5) + 1, X = new Uint32Array(n * h * W), one = n, say = (a, b) => { a[b >> 5] ^= 1 << (b & 31); }, rows = [], T = new Uint32Array(W);
  const add = i => { for (let w = 0; w < W; w++) T[w] ^= X[i * W + w]; };
  for (let x = 0; x < n; x++) for (let y = 0; y < h; y++) if (on[y * n + x]) { say(X.subarray((y * n + x) * W), x); break; }
  for (let y = 0; y < h; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (!on[i]) continue; T.fill(0); say(T, one); add(i); if (x && on[i - 1]) add(i - 1); if (x < n - 1 && on[i + 1]) add(i + 1); if (y && on[i - n]) add(i - n); if (y < h - 1 && on[i + n]) X.set(T, (i + n) * W); else rows.push(T.slice()); }
  // Now Gauss among the complaints.
  const has = (r, b) => r[b >> 5] >>> (b & 31) & 1, at = []; let k = 0;
  for (let c = 0; c < n; c++) { let p = k; while (p < rows.length && !has(rows[p], c)) p++; if (p === rows.length) continue; [rows[k], rows[p]] = [rows[p], rows[k]]; for (let i = 0; i < rows.length; i++) if (i !== k && has(rows[i], c)) for (let w = 0; w < W; w++) rows[i][w] ^= rows[k][w]; at.push(c); k++; }
  const free = []; for (let c = 0; c < n; c++) if (!at.includes(c)) free.push(c);
  const fill = (f, b) => { const top = new Uint32Array(W), out = new Uint8Array(n * h); if (b) say(top, one); if (f >= 0) say(top, f); at.forEach((c, i) => { if ((b && has(rows[i], one)) ^ (f >= 0 && has(rows[i], f))) say(top, c); }); for (let i = 0; i < n * h; i++) if (on[i]) { let v = 0; for (let w = 0; w < W; w++) v ^= X[i * W + w] & top[w]; v ^= v >>> 16; v ^= v >>> 8; v ^= v >>> 4; out[i] = 0x6996 >> (v & 15) & 1; } return out; };
  return { x: rows.slice(k).some(r => has(r, one)) ? null : fill(-1, 1), quiet: free.map(f => fill(f, 0)) };
}
export const plus = (a, b) => { const o = a.slice(); for (let i = 0; i < o.length; i++) o[i] ^= b[i]; return o; };
export const toss = (Q, seed) => { const r = rng(seed); let o = null; while (!o) for (const q of Q) if (r() < .5) o = o ? plus(o, q) : q.slice(); return o; }; // any quiet set but the empty one
// How often each pane changes, once everything has been touched. All odd means all lit.
export function turns({ n, h, on }, x) { const o = new Uint8Array(n * h); for (let i = 0; i < n * h; i++) if (on[i]) { const c = i % n; o[i] = x[i] + (c ? x[i - 1] : 0) + (c < n - 1 ? x[i + 1] : 0) + (i >= n ? x[i - n] : 0) + (i < n * (h - 1) ? x[i + n] : 0); } return o; }
// Of all the answers, one that is its own mirror image, if there is one: ask for x + x reflected = 0 on top of everything else.
export function even(P, { x, quiet }) {
  if (!x || !quiet.length) return x; const { n, h } = P, flips = [i => n - 1 - i % n + (i - i % n), i => (h - 1 - Math.floor(i / n)) * n + i % n, i => i % n * n + Math.floor(i / n), i => (n - 1 - i % n) * n + n - 1 - Math.floor(i / n)], off = (v, f) => { const o = new Uint8Array(v.length); for (let i = 0; i < v.length; i++) if (P.on[i]) o[i] = v[i] ^ v[f(i)]; return o; };
  for (const F of h === n ? [[0, 1, 2], [0, 1], [2, 3], [0], [2]] : [[0]]) { // most mirrors first
    const col = quiet.map(q => F.map(f => off(q, flips[f]))), want = F.map(f => off(x, flips[f])), m = quiet.length, piv = []; let used = 0n; const C = col.map((c, j) => ({ c, j: 1n << BigInt(j) })), goal = { c: want, j: 0n };
    const lead = c => { for (let f = 0; f < c.length; f++) { const i = c[f].indexOf(1); if (i >= 0) return [f, i]; } return null; }, mix = (a, b) => { a.c = a.c.map((u, f) => plus(u, b.c[f])); a.j ^= b.j; };
    for (const a of C) { for (const [p, b] of piv) if (a.c[p[0]][p[1]]) mix(a, b); const p = lead(a.c); if (p) piv.push([p, a]); }
    for (const [p, b] of piv) if (goal.c[p[0]][p[1]]) mix(goal, b); if (lead(goal.c)) continue; used = goal.j; let o = x; for (let j = 0; j < m; j++) if (used >> BigInt(j) & 1n) o = plus(o, quiet[j]); return o;
  } return x;
}
