// Endless crowds, without ever writing one down. Whether i knows j is a coin that was tossed once, for ever: ask as often as you like, the answer stays.
// No drawing in here.
import { clamp } from '../util.js';

// p: how often the coin says yes. The crowd is a function; its people are 0, 1, 2, … and there is no last one.
export function crowd(seed, p = .5) {
  const T = p * 4294967296, s = Math.imul(seed | 0, 374761393) ^ 0x5bd1e995;
  return (i, j) => { if (i === j) return false; if (i > j) { const k = i; i = j; j = k; } let h = s ^ Math.imul(i + 1, 2654435761); h = Math.imul(h ^ h >>> 15, 2246822519) ^ Math.imul(j + 1, 3266489917); h = Math.imul(h ^ h >>> 13, 668265263); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ h >>> 14) >>> 0) < T; };
}
// The one fact everything here stands on: for any friends and any strangers there is somebody. want: [[who, yes or no], …].
// Asks one after the other, a little at a time, so that no picture has to wait. Returns a machine: call it until it says a number.
// at: how the k-th candidate is numbered (default: k itself). ok: anything else they must be.
export function seek(knows, want, { from = 0, at = k => k, ok } = {}) {
  let k = from; const W = want.map(w => w[0]), Y = want.map(w => w[1]), n = W.length;
  const step = (many = 4000) => { for (const end = k + many; k < end; k++) { const x = at(k); let i = 0; while (i < n && W[i] !== x && knows(W[i], x) === Y[i]) i++; if (i === n && (!ok || ok(x))) return x; } return -1; };
  step.asked = () => k - from; return step;
}
export const find = (knows, want, o, most = 5e8) => { const s = seek(knows, want, o); for (let k = 0; k < most; k += 50000) { const x = s(50000); if (x >= 0) return x; } return -1; };
// Is D = {n, edges} at these places in the crowd, with every line and every missing line right?
export function same(knows, D, at) { const L = new Set(D.edges.map(([a, b]) => Math.min(a, b) * D.n + Math.max(a, b))); if (new Set(at).size < D.n) return false; for (let a = 0; a < D.n; a++) for (let b = a + 1; b < D.n; b++) if (knows(at[a], at[b]) !== L.has(a * D.n + b)) return false; return true; }

// ── a sky. Star i stands in square i mod C² of a C × C sheet, somewhere in the middle of it: so for any place there are endlessly many stars, deeper and deeper.
export const sky = (seed, C) => ({
  C, knows: crowd(seed), cell: (u, v) => clamp(Math.floor(v * C), 0, C - 1) * C + clamp(Math.floor(u * C), 0, C - 1),
  // where star i is, in 0..1
  spot(i) { const c = i % (C * C), a = Math.imul(i + 7, 2654435761) >>> 0, b = Math.imul(i + 13, 1597334677) >>> 0; return { u: (c % C + .1 + .8 * (a ^ a >>> 15) % 1024 / 1024) / C, v: ((c - c % C) / C + .1 + .8 * (b ^ b >>> 13) % 1024 / 1024) / C }; },
});
// Find a drawing in the sky, standing just where it was drawn. P: where its dots should be, in 0..1. near: how exact, in sheets.
// Also a machine: returns null while it is still looking, then the stars, in order.
export function hunt(S, D, P, near = 1) {
  const L = new Set(D.edges.map(([a, b]) => Math.min(a, b) * D.n + Math.max(a, b))), got = []; let s = null;
  return (many = 6000) => {
    for (let left = many; left > 0 && got.length < D.n; left -= 500) {
      const k = got.length, c = S.cell(P[k].u, P[k].v); s ??= seek(S.knows, got.map((x, i) => [x, L.has(i * D.n + k)]), { at: m => c + m * S.C * S.C, ok: near < 1 ? x => { const q = S.spot(x); return Math.hypot(q.u - P[k].u, q.v - P[k].v) < near; } : null });
      const x = s(500); if (x >= 0) { got.push(x); s = null; }
    } return got.length === D.n ? got : null; };
}
// Numbers know each other too: i and j, i < j, when the i-th digit of j, written in twos, is a one. The same crowd again, with no coin at all.
export const digits = (i, j) => i < j ? !!(j >> i & 1) : i > j && !!(i >> j & 1);
