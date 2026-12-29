// A graph for every day, and the best that can be done with it. No drawing in here, so tests can import it.
// Every question asks for a set of dots (or a walk), and for the largest or the smallest. Small enough to try them all.
import * as G from './graph.js';
import { rng } from './util.js';

export const KINDS = ['cats', 'lamps', 'walk', 'loops', 'camps'], LEAST = { lamps: 1, loops: 1 };
const memo = new Map();
export function draft(date) {
  if (memo.has(date)) return memo.get(date); const [y, m, d] = date.split('-').map(Number), n = Math.round(Date.UTC(y, m - 1, d) / 864e5), kind = KINDS[n % KINDS.length], end = [0, 6].includes(new Date(Date.UTC(y, m - 1, d)).getUTCDay());
  for (let k = 0; ; k++) { const D = { kind, seed: n * 101 + k, graph: scatter(n * 101 + k, (kind === 'walk' ? 13 : 11) + (end ? 2 : 0)) }; if (fair(D)) { memo.set(date, D); return D; } }
}
// Dots thrown on a page, not too near each other; a line wherever nobody else is in the circle between two of them (Gabriel). Never crosses itself.
function scatter(seed, n) {
  const r = rng(seed), pos = []; for (let gap = .62; pos.length < n; gap *= .985) { const p = [r() * 2 - 1, r() * 2 - 1]; if (pos.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap)) pos.push(p); }
  return { n, pos, edges: G.pairs(n).filter(([a, b]) => { const x = (pos[a][0] + pos[b][0]) / 2, y = (pos[a][1] + pos[b][1]) / 2, q = Math.hypot(pos[a][0] - x, pos[a][1] - y); return pos.every((p, i) => i === a || i === b || Math.hypot(p[0] - x, p[1] - y) > q); }) };
}
// Interesting: in one piece, and whoever just grabs what looks best gets it wrong.
function fair(D) { if (!G.isConnected(D.graph)) return false; if (D.kind === 'walk') return !G.hamilton(D.graph) && best(D) >= 7; return value(D, greedy(D)) !== best(D); }
export const near = g => { const A = Array.from({ length: g.n }, () => 0); for (const [a, b] of g.edges) { A[a] |= 1 << b; A[b] |= 1 << a; } return A; };
const bits = x => { let c = 0; while (x) { x &= x - 1; c++; } return c; }, mask = on => on.reduce((s, v, i) => s | (v ? 1 << i : 0), 0);
export function ok(D, X) { if (D.kind === 'walk') return X.length > 1; return good(D, mask(X), near(D.graph)); }
export function value(D, X) { if (D.kind === 'walk') return Math.max(0, X.length - 1); return worth(D, mask(X)); }
const worth = (D, s) => D.kind === 'camps' ? D.graph.edges.reduce((c, [a, b]) => c + ((s >> a ^ s >> b) & 1), 0) : bits(s);
function good(D, s, A) {
  const n = D.graph.n; if (D.kind === 'camps') return true;
  if (D.kind === 'cats') { for (let i = 0; i < n; i++) if (s >> i & 1 && A[i] & s) return false; return true; }
  if (D.kind === 'lamps') { let lit = s; for (let i = 0; i < n; i++) if (s >> i & 1) lit |= A[i]; return lit === (1 << n) - 1; }
  let left = (1 << n) - 1 & ~s; for (let again = true; again;) { again = false; for (let i = 0; i < n; i++) if (left >> i & 1 && bits(A[i] & left) < 2) { left &= ~(1 << i); again = true; } } return !left; // pluck off loose ends until nothing is left: then there was no loop
}
// All best answers, as masks; or the longest walks.
export function answers(D) {
  if (D.all) return D.all; const n = D.graph.n, A = near(D.graph), least = LEAST[D.kind]; let top = least ? Infinity : -1, out = [];
  if (D.kind === 'walk') { const go = (p, seen) => { if (p.length > top) { top = p.length; out = []; } if (p.length === top) out.push(p.slice()); for (let v = 0; v < n; v++) if (A[p[p.length - 1]] >> v & 1 && !(seen >> v & 1)) { p.push(v); go(p, seen | 1 << v); p.pop(); } }; for (let v = 0; v < n; v++) go([v], 1 << v); return D.all = out; }
  for (let s = 0; s < 1 << n; s++) { const v = worth(D, s); if (least ? v > top : v < top) continue; if (!good(D, s, A)) continue; if (v !== top) { top = v; out = []; } out.push(s); } return D.all = out;
}
export const best = D => D.kind === 'walk' ? answers(D)[0].length - 1 : worth(D, answers(D)[0]);
// The first thing anybody would try.
function greedy(D) {
  const n = D.graph.n, A = near(D.graph), on = Array(n).fill(0), deg = A.map(bits), by = [...deg.keys()]; if (D.kind === 'cats') { by.sort((a, b) => deg[a] - deg[b]); for (const i of by) if (!(A[i] & mask(on))) on[i] = 1; return on; }
  if (D.kind === 'camps') { for (let again = true; again;) { again = false; for (let i = 0; i < n; i++) { const v = value(D, on); on[i] ^= 1; if (value(D, on) > v) again = true; else on[i] ^= 1; } } return on; }
  while (!ok(D, on)) { let b = -1, q = -1; const s = mask(on); let lit = s; on.forEach((v, i) => { if (v) lit |= A[i]; }); for (let i = 0; i < n; i++) if (!on[i]) { const k = D.kind === 'lamps' ? bits((A[i] | 1 << i) & ~lit) : bits(A[i] & ~s); if (k > q) { q = k; b = i; } } on[b] = 1; } return on;
}
// The next touch towards the nearest best answer; null when this is one. {next} or, for walks, {next} | {back} | {again}
export function better(D, X) {
  if (D.kind === 'walk') { if (X.length && X.length === answers(D)[0].length) return null; if (!X.length) return { next: answers(D)[0][0] }; const on = answers(D).find(w => X.every((v, i) => w[i] === v)); if (on) return { next: on[X.length] }; return X.length > 1 ? { back: X[X.length - 2] } : { again: true }; }
  const s = mask(X); let b = 0, q = Infinity; for (const a of answers(D)) for (const c of D.kind === 'camps' ? [a, ~a & (1 << D.graph.n) - 1] : [a]) { const k = bits(c ^ s); if (k < q) { q = k; b = c; } } if (!q) return null; const off = b ^ s, bad = off & s; const pick = bad || off; return { next: 31 - Math.clz32(pick & -pick) }; // first take away what is wrong
}
