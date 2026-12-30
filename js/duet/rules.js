// Games for two, against each other: the boards and the rules, without a picture. tests/versus.test.js plays them to the end to see whether they are fair.
import * as G from '../graph.js';
import { TAU, rng, shuffle } from '../util.js';

// ── a knot: a graph that can lie flat, thrown into a ring so that it does not. Both get the same one.
export function knot(seed, n = 8, lines = 12) {
  const r = rng(seed * 7919 + 1); for (let go = 0; go < 400; go++) {
    const P = Array.from({ length: n }, () => ({ x: r() * 2 - 1, y: r() * 2 - 1 })), E = []; for (const [a, b] of shuffle(G.pairs(n), r)) { if (E.length === lines) break; if (!G.crossings({ n, edges: [...E, [a, b]] }, P).length) E.push([a, b]); }
    const g = { n, edges: E }; if (E.length < lines || !G.isConnected(g) || Math.min(...G.degrees(g)) < 2) continue;
    for (let k = 0; k < 60; k++) { const o = shuffle(P.map((_, i) => i), r), pos = Array(n); o.forEach((v, i) => { const a = i / n * TAU + .2; pos[v] = [Math.cos(a) * .92, Math.sin(a) * .92]; }); const c = G.crossings(g, pos.map(([x, y]) => ({ x, y }))).length; if (c >= 9 && c <= 16) return { ...g, pos, flat: P.map(p => [p.x, p.y]) }; } // flat: one way to undo it
  } return null;
}

// ── one wants a way across, the other wants none. A line is kept or cut, in turns. Two shores (0 and 1), between them `n` rows and n - 1 columns of dots. (Shannon and Gale thought of it.)
export function shores(n) {
  const at = (r, c) => c < 0 ? 0 : c > n - 2 ? 1 : 2 + r * (n - 1) + c, pos = [[-1, 0], [1, 0]], edges = []; for (let r = 0; r < n; r++) for (let c = 0; c < n - 1; c++) pos.push([n < 3 ? 0 : (c / (n - 2) * 2 - 1) * .56, (r / (n - 1) * 2 - 1) * .86]);
  for (let r = 0; r < n; r++) for (let c = -1; c < n - 1; c++) edges.push([at(r, c), at(r, c + 1)]); for (let c = 0; c < n - 1; c++) for (let r = 0; r < n - 1; r++) edges.push([at(r, c), at(r + 1, c)]); return { n: pos.length, pos, edges };
}
// Dots that can be reached from `from` over the lines that pass.
export function reach(g, from, pass) { const seen = new Set(from); for (const v of seen) g.edges.forEach(([a, b], i) => { if (pass(i)) { if (a === v) seen.add(b); else if (b === v) seen.add(a); } }); return seen; }
// state: per line 0 untouched, 1 kept, 2 cut. Returns 'across', 'apart' or null.
export const crossing = (g, state) => reach(g, [0], i => state[i] === 1).has(1) ? 'across' : !reach(g, [0], i => state[i] !== 2).has(1) ? 'apart' : null;

// ── everybody cuts lines of their own colour. What no longer stands on the ground falls down. Whoever has nothing left to cut has lost. (Conway calls it Hackenbush.)
// The right half is the left one in a mirror, with the colours the other way round. So whoever goes second can always answer in the mirror, and wins. Nobody tells them.
const FIGURES = [ // dots as [x, y], y upwards from the ground; the first `ground` of them stand on it
  { ground: 2, pos: [[.3, 0], [.7, 0], [.5, .34], [.5, .68], [.22, .56], [.78, .56], [.5, 1]], edges: [[0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [3, 6]] }, // somebody waving
  { ground: 1, pos: [[.5, 0], [.5, .4], [.18, .62], [.36, .92], [.68, .94], [.84, .6]], edges: [[0, 1], [1, 2], [1, 3], [1, 4], [1, 5], [3, 4]] }, // a flower
  { ground: 2, pos: [[.22, 0], [.78, 0], [.22, .52], [.78, .52], [.5, .95]], edges: [[0, 2], [1, 3], [2, 3], [2, 4], [3, 4], [0, 3]] }, // a house
  { ground: 2, pos: [[.26, 0], [.66, 0], [.26, .4], [.66, .4], [.86, .86], [.06, .62]], edges: [[0, 2], [1, 3], [2, 3], [3, 4], [2, 5], [1, 2]] }, // a dog, or a giraffe
];
export function garden(seed) { // side: whose line it is. ground: dots that hold
  const r = rng(seed * 104729 + 3), f = FIGURES[Math.floor(r() * FIGURES.length)], m = f.pos.length; let side; do side = f.edges.map(() => +(r() < .5)); while (side.every(x => x === side[0]) || Math.abs(side.reduce((a, b) => a + b, 0) * 2 - side.length) > 2);
  return { n: m * 2, pos: [...f.pos.map(([x, y]) => [-1.04 + x * .98, y]), ...f.pos.map(([x, y]) => [1.04 - x * .98, y])], edges: [...f.edges, ...f.edges.map(([a, b]) => [a + m, b + m])], side: [...side, ...side.map(x => 1 - x)], ground: [...Array(f.ground).keys()].flatMap(i => [i, i + m]) };
}
// Lines that are still there after line i is cut. live: true for every line that stands.
export function snip(g, live, i) { const left = live.map((x, k) => x && k !== i), ok = reach(g, g.ground, k => left[k]); return left.map((x, k) => x && ok.has(g.edges[k][0])); }

// ── the floor is made of ice. A dot melts when somebody steps off it. Whoever cannot go on has lost.
export function floe(seed, cols = 6, rows = 4) {
  const r = rng(seed * 31337 + 11), n = cols * rows, pos = Array.from({ length: n }, (_, i) => [(i % cols) / (cols - 1) * 2 - 1, Math.floor(i / cols) / (rows - 1) * 2 - 1]), all = [], twin = i => n - 1 - i; // turned by half a circle it is the same, so both start equal
  for (let i = 0; i < n; i++) { if (i % cols < cols - 1) all.push([i, i + 1]); if (i + cols < n) all.push([i, i + cols]); }
  for (;;) { const gone = new Set(); for (const [a, b] of all) if (r() < .13) { gone.add(a + ',' + b); gone.add(twin(b) + ',' + twin(a)); } const g = { n, pos, edges: all.filter(([a, b]) => !gone.has(a + ',' + b)), start: [0, n - 1] }; if (G.isConnected(g) && Math.min(...G.degrees(g)) > 1) return g; }
}
