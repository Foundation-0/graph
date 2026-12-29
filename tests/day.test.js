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
test('independent sets and covers agree with an honest count', () => {
  const D = draft(dates.find(d => draft(d).kind === 'cats')), g = D.graph; let top = 0; for (let s = 0; s < 1 << g.n; s++) if (g.edges.every(([a, b]) => !(s >> a & 1 && s >> b & 1))) top = Math.max(top, s.toString(2).replaceAll('0', '').length); assert.equal(best(D), top);
});
