// The mathematics of singing. A graph whose dots are weights and whose lines are springs has as many pure notes as it has dots.
// A note is an eigenvalue of the matrix L = (hands at each dot) - (who holds whom), and the way everybody moves while it sounds is its eigenvector.
import { TAU } from '../util.js';
import { adj, make } from '../graph.js';

// L as rows. pin: extra springs to the wall, for dots that are tied down.
export function springs(g, pin = []) {
  const L = Array.from({ length: g.n }, (_, i) => { const r = new Float64Array(g.n); r[i] = pin[i] ?? 0; return r; });
  for (const [a, b, w = 1] of g.edges) { L[a][a] += w; L[b][b] += w; L[a][b] -= w; L[b][a] -= w; } return L;
}
// Jacobi, 1846: find the two that disagree most, turn the paper until they agree, repeat. Turning one pair upsets others, but less and less.
// Returns [{note, move}] from slow to fast: L·move = note·move, and every move has length 1.
export function songs(M) {
  const n = M.length, A = M.map(r => Float64Array.from(r)), V = A.map((_, i) => { const r = new Float64Array(n); r[i] = 1; return r; });
  for (let round = 0; round < 60; round++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2; if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const x = A[p][q]; if (Math.abs(x) < 1e-300) continue; const h = (A[q][q] - A[p][p]) / (2 * x), t = (h < 0 ? -1 : 1) / (Math.abs(h) + Math.sqrt(h * h + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
    }
  }
  return A.map((r, i) => ({ note: Math.abs(r[i]) < 1e-9 ? 0 : r[i], move: Float64Array.from(V, v => v[i]) })).sort((a, b) => a.note - b.note);
}
export const songsOf = (g, pin) => songs(springs(g, pin));
// How far L·move is from note·move: 0 for a real song.
export const wrong = (M, { note, move }) => Math.max(...M.map((r, i) => Math.abs(r.reduce((s, x, j) => s + x * move[j], 0) - note * move[i])));
// The different notes, without repeats: [{note, moves: [...]}].
export const chords = (S, eps = 1e-6) => S.reduce((o, s) => { const l = o[o.length - 1]; if (l && Math.abs(l.note - s.note) < eps) l.moves.push(s.move); else o.push({ note: s.note, moves: [s.move] }); return o; }, []);
// Struck at one dot, a note answers with the shadow of that strike: the part of it that lies among the note's own moves.
export const answer = ({ moves }, at) => Float64Array.from(moves[0], (_, i) => moves.reduce((s, m) => s + m[at] * m[i], 0));

// A football: every dot of an icosahedron cut off. 60 dots, 12 fives, 20 sixes. Made by hand-holding alone, no coordinates.
export function football() {
  const T = [0, 1, 2, 3, 4].flatMap(i => { const j = (i + 1) % 5; return [[0, i + 1, j + 1], [i + 1, j + 1, i + 6], [i + 6, j + 6, j + 1], [11, i + 6, j + 6]]; });
  const id = new Map(), at = (u, v) => { const k = u * 12 + v; if (!id.has(k)) id.set(k, id.size); return id.get(k); }, E = new Map(), join = (a, b) => E.set(Math.min(a, b) * 60 + Math.max(a, b), [a, b]);
  for (const [a, b, c] of T) for (const [u, v, w] of [[a, b, c], [b, c, a], [c, a, b]]) { join(at(u, v), at(u, w)); join(at(u, v), at(v, u)); }
  const g = { n: 60, edges: [...E.values()] }, six = T.map(([a, b, c]) => [at(a, b), at(b, a), at(b, c), at(c, b), at(c, a), at(a, c)]), A = adj(g);
  const five = Array.from({ length: 12 }, (_, u) => { const mine = [...id].filter(([k]) => Math.floor(k / 12) === u).map(([, i]) => i), o = [mine[0]]; while (o.length < 5) o.push(A[o[o.length - 1]].map(x => x.to).find(v => mine.includes(v) && !o.includes(v))); return o; });
  return { ...g, five, six };
}
// A ring of rings, a by b. It fits a doughnut, and it fits four directions better.
export function hoops(a, b) { const at = (i, j) => (i + a) % a * b + (j + b) % b, edges = [], four = []; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { edges.push([at(i, j), at(i + 1, j)], [at(i, j), at(i, j + 1)]); four.push([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]); } return { n: a * b, edges, four, a, b }; }
export function net(w, h) { const g = make.grid(w, h), four = []; for (let y = 0; y + 1 < h; y++) for (let x = 0; x + 1 < w; x++) four.push([y * w + x, y * w + x + 1, y * w + x + 1 + w, y * w + x + w]); return { ...g, four, w, h }; }
// Two crowds and three lines between them: a sun (a hub, six, six) and a moon (six and six).
export function lovers() {
  const E = [], six = [0, 1, 2, 3, 4, 5], sun = { x: 0, y: 0 }; for (const i of six) { const j = (i + 1) % 6; E.push([0, 1 + i], [1 + i, 1 + j], [1 + i, 7 + i], [1 + j, 7 + i], [7 + i, 7 + j], [13 + i, 13 + j], [19 + i, 19 + j], [13 + i, 19 + i], [13 + j, 19 + i]); }
  const waist = [[7, 14], [9, 16], [11, 18]], ring = (i, r, o) => { const a = -TAU / 4 + (i + o) / 6 * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; };
  return { n: 25, edges: [...E, ...waist], waist: waist.map((_, i) => E.length + i), pos: [[sun.x, sun.y], ...six.map(i => ring(i, .44, 0)), ...six.map(i => ring(i, .84, .5)), ...six.map(i => ring(i, .86, 0)), ...six.map(i => { const [x, y] = ring(i, .4, .5); return [x + .26, y]; })] };
}
// Six dots and seven lines, three times. The first two are different and sing the same notes: nothing smaller does that in one piece. The third is nearly in tune.
export const TRIO = [
  { name: 'fish', n: 6, edges: [[0, 2], [0, 3], [2, 3], [0, 4], [4, 1], [1, 5], [5, 0]], pos: [[.24, 0], [-.86, 0], [.84, -.5], [.84, .5], [-.3, -.56], [-.3, .56]] },
  { name: 'kite', n: 6, edges: [[0, 2], [1, 2], [0, 4], [1, 4], [0, 5], [1, 5], [2, 3]], pos: [[-.66, -.22], [.66, -.22], [0, .34], [0, .88], [0, -.86], [0, -.3]] },
  { name: 'ladder', n: 6, edges: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]], pos: [[-.42, -.76], [-.42, 0], [-.42, .76], [.42, -.76], [.42, 0], [.42, .76]] },
];
