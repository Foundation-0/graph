import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, answers, best, better, draft, ok, value } from '../js/day-maths.js';
import * as G from '../js/graph.js';

const dates = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 11, 20 + i)).toISOString().slice(0, 10));
test('every day has a page, always the same one, in one piece and never crossing itself', () => {
  const seen = new Set(); for (const d of dates) { const D = draft(d); seen.add(D.kind); assert(G.isConnected(D.graph)); assert.equal(G.crossings(D.graph, D.graph.pos.map(([x, y]) => ({ x, y }))).length ?? 0, 0); assert(D.graph.n <= 16); } assert.equal(seen.size, KINDS.length);
});
test('following the hand leads to the best, and nothing is better than the best', () => {
  for (const d of dates) { const D = draft(d); let X = D.kind === 'walk' ? [] : Array(D.graph.n).fill(0), k = 0;
    for (let w; (w = better(D, X)) && k < 60; k++) { if (D.kind === 'walk') { if (w.back !== undefined) X.pop(); else X.push(w.next); } else X[w.next] ^= 1; }
    assert(ok(D, X), d); assert.equal(value(D, X), best(D), d); assert(answers(D).length); }
});
// The same five questions, answered again by somebody who has never seen js/day-maths.js.
const honest = ({ kind, graph: { n, edges: E } }) => {
  const count = s => s.toString(2).replaceAll('0', '').length, has = (s, i) => s >> i & 1, all = Array.from({ length: n }, (_, i) => i);
  if (kind === 'walk') { const ends = new Map(all.map(i => [1 << i, new Set([i])])); let k = 0; for (let L = ends; ; k++) { const M = new Map(); for (const [s, V] of L) for (const v of V) for (const [a, b] of E) for (const [p, q] of [[a, b], [b, a]]) if (p === v && !has(s, q)) { const t = s | 1 << q; (M.get(t) ?? M.set(t, new Set()).get(t)).add(q); } if (!M.size) return k; L = M; } }
  const fits = { cats: s => E.every(([a, b]) => !(has(s, a) && has(s, b))), lamps: s => all.every(i => has(s, i) || E.some(([a, b]) => (a === i && has(s, b)) || (b === i && has(s, a)))), camps: () => true,
    loops: s => { const p = [...all], top = i => p[i] === i ? i : top(p[i]); return E.every(([a, b]) => { if (has(s, a) || has(s, b)) return true; const x = top(a), y = top(b); p[x] = y; return x !== y; }); } }[kind], worth = kind === 'camps' ? s => E.filter(([a, b]) => has(s, a) !== has(s, b)).length : count, few = kind === 'lamps' || kind === 'loops';
  let r = few ? Infinity : -1; for (let s = 0; s < 1 << n; s++) { const v = worth(s); if ((few ? v < r : v > r) && fits(s)) r = v; } return r;
};
test('sixty days: the best really is the best', () => { for (let i = 0; i < 60; i++) { const d = new Date(Date.UTC(2027, 1, 1 + i)).toISOString().slice(0, 10), D = draft(d); assert.equal(best(D), honest(D), `${d} ${D.kind}`); } });
