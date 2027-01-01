// What the small ones live by. Each has one habit, and the habit is a piece of mathematics. A net is {n, edges}, as in js/graph.js.
// No DOM in here, so that tests can import it.
import { adj, bfs, components } from '../graph.js';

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
