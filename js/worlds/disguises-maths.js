// The mathematics of dressing up: who can pass for whom, and which order makes a quilt calm. Pure, so playthroughs can check it from node.
import { shuffle, rng } from '../util.js';
import * as G from '../graph.js';

export const key = (a, b) => a < b ? a * 99 + b : b * 99 + a, pairset = g => new Set(g.edges.map(([a, b]) => key(a, b)));
// Every renaming that turns g into h (G.isomorphism stops at the first one).
export function isos(g, h, cap = 200) {
  const P = pairset(g), Q = pairset(h), dg = G.degrees(g), dh = G.degrees(h), map = [], out = [];
  if (g.n !== h.n || P.size !== Q.size) return out;
  const go = i => { if (i === g.n) { out.push([...map]); return; } for (let j = 0; j < h.n && out.length < cap; j++) if (!map.includes(j) && dg[i] === dh[j] && map.every((m, k) => P.has(key(i, k)) === Q.has(key(j, m)))) { map.push(j); go(i + 1); map.pop(); } };
  go(0); return out;
}
// The least bad way to dress g up as h: swaps while they help, from many starts.
export function nearest(g, h, tries = 30) {
  const Q = pairset(h), score = m => g.edges.reduce((s, [a, b]) => s + Q.has(key(m[a], m[b])), 0), r = rng(7); let best = null, top = -1;
  for (let t = 0; t < tries; t++) { const m = shuffle(Array.from({ length: g.n }, (_, i) => i), r); let s = score(m); for (let again = true; again;) { again = false; for (const [i, j] of G.pairs(g.n)) { [m[i], m[j]] = [m[j], m[i]]; const q = score(m); if (q > s) { s = q; again = true; } else [m[i], m[j]] = [m[j], m[i]]; } } if (s > top) { top = s; best = m; } }
  return { map: best, score: top };
}

// ── quilts. A quilt is a graph plus an order of its dots (order[place] = dot): the patch at places p, q is sewn when those two dots are joined.
export const quilt = (g, order) => { const at = []; order.forEach((d, p) => { at[d] = p; }); return pairset({ edges: g.edges.map(([a, b]) => [at[a], at[b]]) }); };
const same = (P, Q) => P.size === Q.size && [...P].every(k => Q.has(k));
// Three quilts worth finding. A pattern is a graph drawn on places; two camps have two calm quilts, and both count.
const camps = side => ({ n: 8, edges: G.pairs(8).filter(([a, b]) => side(a) !== side(b)) });
export const PATTERNS = {
  gangs: [{ n: 8, edges: G.pairs(8).filter(([a, b]) => a >> 2 === b >> 2) }],
  ring: [{ n: 8, edges: G.make.cycle(8).edges }],
  camps: [camps(a => a % 2), camps(a => a >> 2)],
};
export const calm = (g, order, patterns) => { const Q = quilt(g, order); return patterns.findIndex(T => same(Q, pairset(T))); };
// Tidy, but not the calmest there is: two sides that take turns by ones or by twos, or read the same from top and bottom, or a ring folded into a wider stripe. Worth a kind word.
export const tidy = (g, order) => {
  if (G.degrees(g).every(d => d === 2)) { const at = []; order.forEach((d, p) => { at[d] = p; }); return g.edges.every(([a, b]) => Math.abs(at[a] - at[b]) < 3); }
  const { comp, count } = G.components(g), side = count > 1 ? comp : G.bipartite(g).side, s = order.map(d => side[d]); return s.every((x, i) => x === s[s.length - 1 - i]) || [1, 2].some(k => new Set(s.slice(k).map((x, i) => x === s[i])).size === 1);
};
export const orders = (g, patterns) => patterns.flatMap(T => isos(T, g, 5000)); // every order that would do
// Longest run already in the right order: everyone else has to be carried once.
function keep(order, goal) {
  const at = []; goal.forEach((d, p) => { at[d] = p; }); const L = [], from = []; let top = 0;
  order.forEach((d, i) => { L[i] = 1; from[i] = -1; for (let k = 0; k < i; k++) if (at[order[k]] < at[d] && L[k] >= L[i]) { L[i] = L[k] + 1; from[i] = k; } if (L[i] > L[top]) top = i; });
  const out = []; for (let i = top; i >= 0; i = from[i]) out.unshift(order[i]); return out;
}
// The next good carry: {dot, to: place it should end up in, left: carries still needed}. null when nothing is out of place.
export function carry(order, goals) {
  let K = [], goal = null; for (const s of goals) { const k = keep(order, s); if (k.length > K.length) { K = k; goal = s; } } if (!goal || K.length === order.length) return null;
  const dot = goal.find(d => !K.includes(d)), before = goal.slice(0, goal.indexOf(dot)), rest = order.filter(d => d !== dot); // the first one out of place: everybody before it is kept
  return { dot, to: rest.indexOf(before[before.length - 1]) + 1, left: order.length - K.length };
}
// A mess `left` carries from calm (or as near to that as can be), and looks it.
export function mess(g, patterns, left = 3, tries = 60) {
  const goals = orders(g, patterns), r = rng(5), P = patterns.map(pairset); let best = null, top = -1;
  for (let t = 0; t < tries; t++) { const o = shuffle(Array.from({ length: g.n }, (_, i) => i), r); const c = carry(o, goals)?.left ?? 0; if (!c || c > left || tidy(g, o)) continue; const Q = quilt(g, o), off = c * 100 + Math.min(...P.map(T => [...Q].filter(k => !T.has(k)).length)); if (off > top) { top = off; best = o; } }
  return best;
}

// ── a graph whose quilt is a face. x: 0 at the spine to 1 at the side corner; y: -1 at the top corner to 1 at the bottom one. 0 = no line, else a colour.
const oval = (x, y, X, Y, a, b) => ((x - X) / a) ** 2 + ((y - Y) / b) ** 2;
export const EYE = { x: .34, y: -.08, a: .19, b: .15 };
export function visage(x, y) {
  if (oval(x, y, EYE.x, EYE.y, EYE.a, EYE.b) < 1) return 0;
  if (oval(x, y, 0, .28, .5, .4) < 1 && oval(x, y, 0, .16, .62, .4) > 1) return 3; // a grin
  if (y < .22 - x * .42 && y > -.36 + .1 * Math.cos(x * 7) - x * .1) return 1; // the mask, out to its two points
  if (y < -.42 && Math.floor((x - y) * 9) % 2 === 0) return 2; // plumes
  if (x < .2 && Math.abs(y - .8) < .03 + x * .55) return 2; // a bow tie
  return 0;
}
export function face(n = 30) { return { n, edges: G.pairs(n).map(([a, b]) => [a, b, visage((b - a) / n, (a + b + 1) / n - 1)]).filter(e => e[2]) }; }
