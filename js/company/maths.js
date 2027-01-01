// What the small ones live by. Each has one habit, and the habit is a piece of mathematics. A net is {n, edges}, as in js/graph.js.
// No DOM in here, so that tests can import it.
import { adj, bfs, components } from '../graph.js';
import { cross, toSegment } from '../util.js';

// ── the duckling: always a shortest way. If several are equally short, the one with the most to eat.
// Returns the dots from a to b, or null if there is no way at all.
export function waddle(G, a, b, food = new Set()) {
  const { dist } = bfs(G, b), A = adj(G); if (dist[a] === Infinity) return null; const best = Array(G.n).fill(-1), next = Array(G.n).fill(-1); best[b] = 0;
  for (const v of [...dist.keys()].filter(v => dist[v] <= dist[a]).sort((p, q) => dist[p] - dist[q])) if (v !== b) for (const { to } of A[v]) if (dist[to] === dist[v] - 1 && best[to] + food.has(to) > best[v]) { best[v] = best[to] + food.has(to); next[v] = to; }
  const way = [a]; while (way.at(-1) !== b) way.push(next[way.at(-1)]); return way;
}
export const steps = (G, a) => bfs(G, a).dist;

// ── the caterpillar: a path, with legs. It lies on dots that are joined one after the other, and never twice on the same one.
export const lies = (G, L) => new Set(L).size === L.length && L.every((v, i) => !i || G.edges.some(([a, b]) => a === v && b === L[i - 1] || b === v && a === L[i - 1]));
// One step with the head (the last one) to a dot next to it. It pulls the tail along, unless there is a leaf: then it gets longer. null: it can not go there.
export const crawl = (G, L, to, leaf = false) => { const M = [...(leaf ? L : L.slice(1)), to]; return lies(G, M) ? M : null; };
// Head next to tail: with three or more that is a ring.
export const bites = (G, L) => L.length > 2 && G.edges.some(([a, b]) => a === L[0] && b === L.at(-1) || b === L[0] && a === L.at(-1));
export const beside = (G, L) => { const on = new Set(L); G.edges.forEach(([a, b]) => { if (L.includes(a)) on.add(b); if (L.includes(b)) on.add(a); }); return on; }; // what it can reach without getting up
// Every way it could lie, of any length, each of them once.
export function* places(G) { const A = adj(G); function* on(L) { if (L.length === 1 || L[0] < L.at(-1)) yield L; for (const { to } of A[L.at(-1)]) if (!L.includes(to)) yield* on([...L, to]); } for (let v = 0; v < G.n; v++) yield* on([v]); }

// ── the mouse: it runs wherever it likes, but never twice over the same line, until there is none left where it is. used: lines that are bare already.
export function scurry(G, from, rnd = Math.random, used = new Set()) {
  const A = adj(G), dots = [from], lines = [], gone = new Set(used); for (;;) { const L = A[dots.at(-1)].filter(e => !gone.has(e.i)); if (!L.length) return { dots, lines }; const e = L[Math.floor(rnd() * L.length)]; gone.add(e.i); dots.push(e.to); lines.push(e.i); }
}
export const odd = G => { const d = Array(G.n).fill(0); for (const [a, b] of G.edges) { d[a]++; d[b]++; } return d.flatMap((x, i) => x % 2 ? [i] : []); };
// A detour: where the long walk comes by the dot at which the other one begins and ends, it is sewn in.
export const sew = (walk, ring) => { const k = walk.dots.indexOf(ring.dots[0]); return k < 0 || ring.dots.at(-1) !== ring.dots[0] ? null : { dots: [...walk.dots.slice(0, k), ...ring.dots, ...walk.dots.slice(k + 1)], lines: [...walk.lines.slice(0, k), ...ring.lines, ...walk.lines.slice(k)] }; };
export const whole = G => components({ n: G.n, edges: G.edges }).count === 1;
// Where to stand, one place after the other, so that all of the bread is gone as soon as possible. Nobody can stand on bread.
export function stand(G, at, food) {
  const seen = new Set(), Q = [{ at, food: [...food], way: [] }]; for (const { at, food, way } of Q) { const F = new Set(food); for (let h = 0; h < G.n; h++) { if (h === at || F.has(h)) continue; const w = waddle(G, at, h, F); if (!w) continue; const rest = food.filter(x => !w.includes(x)), key = `${h}:${rest}`; if (!rest.length) return [...way, h]; if (!seen.has(key)) { seen.add(key); Q.push({ at: h, food: rest, way: [...way, h] }); } } } return null;
}
// The fewest lines to take away so that the way from a to b comes past all of the bread. Every such choice, as lists of lines.
export function snips(G, a, b, food, most = 4) {
  const F = new Set(food), out = []; function* some(k, from = 0) { if (!k) return void (yield []); for (let i = from; i <= G.edges.length - k; i++) for (const r of some(k - 1, i + 1)) yield [i, ...r]; }
  for (let k = 0; k <= most && !out.length; k++) for (const s of some(k)) { const w = waddle({ n: G.n, edges: G.edges.filter((_, i) => !s.includes(i)) }, a, b, F); if (w && food.every(x => w.includes(x))) out.push(s); } return out;
}
// The long one among the leaves: the next step (and with which end) on a shortest way to have eaten them all. {back, to}, or null if it has wound itself up.
export function feast(G, L, leaves, limit = 60000) {
  const A = adj(G), Q = [{ L, left: [...leaves], first: null }], seen = new Set(); for (let k = 0; k < Q.length && k < limit; k++) { const { L, left, first } = Q[k]; for (const back of [false, true]) { const M = back ? [...L].reverse() : L; for (const { to } of A[M.at(-1)]) { const N = crawl(G, M, to, left.includes(to)); if (!N) continue; const rest = left.filter(x => x !== to), f = first ?? { back, to }; if (!rest.length) return f; const a = N.join(), b = [...N].reverse().join(), key = `${a < b ? a : b}:${rest}`; if (!seen.has(key)) { seen.add(key); Q.push({ L: N, left: rest, first: f }); } } } } return null;
}
// The same for a ring: until it has its tail between its teeth.
export function curl(G, L, leaves) {
  const A = adj(G), Q = [{ L, left: [...leaves], first: null }], seen = new Set(); for (const { L, left, first } of Q) for (const back of [false, true]) { const M = back ? [...L].reverse() : L; for (const { to } of A[M.at(-1)]) { const N = crawl(G, M, to, left.includes(to)); if (!N) continue; const f = first ?? { back, to }, rest = left.filter(x => x !== to); if (bites(G, N)) return f; const a = N.join(), b = [...N].reverse().join(), key = `${a < b ? a : b}:${rest}`; if (!seen.has(key)) { seen.add(key); Q.push({ L: N, left: rest, first: f }); } } } return null;
}
// Where it can lie so that everything is next to it or under it. Only some trees have such a place, and they are named after it.
export const beds = G => [...places(G)].filter(L => beside(G, L).size === G.n);

// ── the bee: once round all the flowers, straight from one to the next. P: where the flowers are, R: in which order.
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const round = (P, R) => R.reduce((s, v, i) => s + gap(P[v], P[R[(i + 1) % R.length]]), 0);
// Which of its lines cross: pairs [i, j], line i goes from R[i] to the one after it.
export function knots(P, R) { const n = R.length, out = []; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1) && cross(P[R[i]], P[R[i + 1]], P[R[j]], P[R[(j + 1) % n]], 1e-6)) out.push([i, j]); return out; }
// Two lines let go and hold on the other way round. It is still one round, because the piece in between is flown backwards. Where they crossed, it is always shorter.
export const untie = (R, [i, j]) => [...R.slice(0, i + 1), ...R.slice(i + 1, j + 1).reverse(), ...R.slice(j + 1)];
// The rubber band round everything: who touches it, in order.
export function band(P) {
  const I = P.map((_, i) => i).sort((a, b) => P[a].x - P[b].x || P[a].y - P[b].y), turn = (a, b, c) => (P[b].x - P[a].x) * (P[c].y - P[a].y) - (P[b].y - P[a].y) * (P[c].x - P[a].x), side = L => { const H = []; for (const i of L) { while (H.length > 1 && turn(H.at(-2), H.at(-1), i) <= 0) H.pop(); H.push(i); } return H.slice(0, -1); }; return [...side(I), ...side(I.reverse())];
}
// The shortest round of all, by trying (up to ten flowers). It always keeps the order of the band.
export function best(P) { const n = P.length; let top = Infinity, out = null; const go = (R, s) => { if (s >= top) return; if (R.length === n) { const q = s + gap(P[R.at(-1)], P[R[0]]); if (q < top) { top = q; out = [...R]; } return; } for (let v = 1; v < n; v++) if (!R.includes(v)) go([...R, v], s + gap(P[R.at(-1)], P[v])); }; go([0], 0); return { R: out, d: top }; }
// Her and his forebears: he has only a mother, she has both. The row after this one.
export const parents = L => L.flatMap(x => x === 'he' ? ['she'] : ['she', 'he']);

// ── the dog: it takes lines away, but only those without which everything still hangs together.
export const spare = (G, gone = new Set()) => { const E = G.edges.flatMap((e, i) => gone.has(i) ? [] : [i]), one = L => components({ n: G.n, edges: L.map(i => G.edges[i]) }).count, c = one(E); return E.filter(i => one(E.filter(k => k !== i)) === c); };
// Its leash lies along the way it went. Back over the line it came by, and the leash winds in. Any other line, and it gets longer.
export const pull = (leash, line) => leash.at(-1) === line ? leash.slice(0, -1) : [...leash, line];
// The next line to go along so that it has everything and is home with the whole leash, as soon as possible. null: no way with such a leash.
export function fetch(G, at, leash, bones, long, home) {
  const A = adj(G), Q = [{ at, leash, left: [...bones], first: null }], seen = new Set(); for (const { at, leash, left, first } of Q) { if (at === home && !leash.length && !left.length) return first; for (const { to, i } of A[at]) { const M = pull(leash, i); if (M.length > long) continue; const rest = left.filter(b => b !== to), k = `${M}|${to}|${rest}`; if (!seen.has(k)) { seen.add(k); Q.push({ at: to, leash: M, left: rest, first: first ?? { line: i, to } }); } } } return null;
}
// The one loop that a further line makes in a tree: the lines of the way between its ends.
export const loop = (G, a, b) => { const w = waddle(G, a, b); return w && w.slice(1).map((v, k) => G.edges.findIndex(([p, q]) => p === v && q === w[k] || q === v && p === w[k])); };

// ── the octopus: it holds everybody next to it.
export const held = (G, L) => { const n = Array(G.n).fill(0); for (const v of L) n[v]++; for (const [a, b] of G.edges) { if (L.includes(a)) n[b]++; if (L.includes(b)) n[a]++; } return n; };
export function* choose(n, k, from = 0) { if (!k) return void (yield []); for (let i = from; i <= n - k; i++) for (const r of choose(n, k - 1, i + 1)) yield [i, ...r]; }
// As few of them as possible so that everybody is held (once: and nobody twice). Every such choice; none if it cannot be.
export function grips(G, once = false) { for (let k = 1; k <= G.n; k++) { const L = [...choose(G.n, k)].filter(s => held(G, s).every(x => once ? x === 1 : x > 0)); if (L.length) return L; } return []; }

// ── the kitten: boxes.
const shoelace = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p.x * q.y - q.x * p.y; }, 0) / 2;
// The boxes of a drawing in which no lines cross, without the outside. W: lines as {a, b, pts}, pts on the way from a to b. Keep a hand on the wall, and every wall is passed once from each side.
export function boxes(n, W) {
  const out = Array.from({ length: n }, () => []), to = (p, q) => Math.atan2(q.y - p.y, q.x - p.x), seen = new Set(), F = []; W.forEach(({ a, b, pts: P }, i) => { out[a].push({ i, d: 0, t: to(P[0], P[1]) }); out[b].push({ i, d: 1, t: to(P.at(-1), P.at(-2)) }); }); for (const L of out) L.sort((p, q) => p.t - q.t);
  W.forEach((_, s) => { for (const side of [0, 1]) { let i = s, d = side; const lines = [], dots = [], pts = []; while (!seen.has(i * 2 + d)) { seen.add(i * 2 + d); const w = W[i]; lines.push(i); dots.push(d ? w.b : w.a); pts.push(...(d ? [...w.pts].reverse() : w.pts).slice(0, -1)); const L = out[d ? w.a : w.b], k = L.findIndex(h => h.i === i && h.d === 1 - d); ({ i, d } = L[(k + L.length - 1) % L.length]); } if (lines.length && shoelace(pts) > 1) F.push({ lines, dots, pts }); } });
  return F;
}
export const within = (p, P) => P.reduce((on, a, i) => { const b = P[(i + 1) % P.length]; return (a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x ? !on : on; }, false);
// Where there is most room in a box, and how much: {x, y, r}
export function roomy(P) { const X = P.map(p => p.x), Y = P.map(p => p.y), x = Math.min(...X), y = Math.min(...Y), w = Math.max(...X) - x, h = Math.max(...Y) - y; let top = { x: x + w / 2, y: y + h / 2, r: 0 }; for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const p = { x: x + w * i / 16, y: y + h * j / 16 }; if (!within(p, P)) continue; const r = Math.min(...P.map((a, k) => toSegment(p, a, P[(k + 1) % P.length]).d)); if (r > top.r) top = { ...p, r }; } return top; }
// Every room a dot, every wall a line between the two rooms it parts. The outside is the last dot.
export const dual = (m, F) => ({ n: F.length + 1, edges: Array.from({ length: m }, (_, i) => { const L = F.flatMap((f, k) => f.lines.filter(x => x === i).map(() => k)); return [L[0] ?? F.length, L[1] ?? F.length]; }) });
// Which line next, so that all that are left can still be gone along once each? null: none will do. It is enough to look at the odd dots and whether the rest hangs together.
export function through(G, at, used) { for (const [i, e] of G.edges.entries()) { if (used.has(i) || !e.includes(at)) continue; const v = e[0] === at ? e[1] : e[0], rest = G.edges.filter((_, k) => k !== i && !used.has(k)); if (!rest.length) return i; const O = odd({ n: G.n, edges: rest }), { dist } = bfs({ n: G.n, edges: rest }, v); if ((!O.length || O.length === 2 && O.includes(v)) && rest.every(([a]) => dist[a] < Infinity)) return i; } return null; }
