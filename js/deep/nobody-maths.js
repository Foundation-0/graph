// What is known, and how to check it. Pure functions: no drawing in here.
const near = (n, E) => { const A = Array.from({ length: n }, () => []); for (const [a, b] of E) { A[a].push(b); A[b].push(a); } return A; };
export const neighbours = near;
// The shortest way from a to b along at most three lines: a list of dots, or null. If a and b were joined now, that would be a loop of 3 or 4.
export function shortcut(A, a, b) {
  for (const x of A[a]) { if (x === b) return [a, b]; if (A[x].includes(b)) return [a, x, b]; }
  for (const x of A[a]) for (const y of A[x]) if (y !== a && A[y].includes(b)) return [a, x, y, b]; return null;
}
// Everybody holds k hands, no loop is shorter than five, and nobody is more than two steps from anybody. For 1 + k*k dots the second says the third.
export function closest(n, E, k) {
  if (n !== k * k + 1 || E.length !== n * k / 2) return false; const A = near(n, E); if (A.some(l => l.length !== k)) return false;
  return A.every((l, v) => new Set([v, ...l, ...l.flatMap(u => A[u])]).size === n); // everybody met within two steps; there are just enough of them, so nobody was met twice
}
// Lines still to be drawn so that the board becomes a closest club, or null when it is too late. n small.
export function finish(n, E, k) {
  const A = near(n, E), add = []; let budget = 60000;
  const go = () => {
    if (--budget < 0) return false; let v = -1; for (let i = 0; i < n; i++) if (A[i].length < k && (v < 0 || A[i].length > A[v].length)) v = i; if (v < 0) return true;
    for (let u = 0; u < n; u++) if (u !== v && A[u].length < k && !A[v].includes(u) && !shortcut(A, v, u)) { A[v].push(u); A[u].push(v); add.push([v, u]); if (go()) return true; add.pop(); A[v].pop(); A[u].pop(); } return false; };
  return go() ? add : null;
}

// ── Fifty. Robertson's way: five rings P0..P4 and five stars Q0..Q4, and dot j of ring h holds dot h*i + j of star i. A times table on a clock with five hours.
export const P = (h, j) => h * 5 + ((j % 5) + 5) % 5, Q = (i, j) => 25 + i * 5 + ((j % 5) + 5) % 5;
export const rings = Array.from({ length: 25 }, (_, v) => [v, P(v / 5 | 0, v % 5 + 1)]), stars = Array.from({ length: 25 }, (_, v) => [25 + v, Q(v / 5 | 0, v % 5 + 2)]);
// turn[i][h]: how far ring h had been turned when star i was pressed. The dot of ring h then standing at hour p gets hour p of the star.
export const crossing = turn => turn.flatMap((T, i) => T.flatMap((r, h) => [0, 1, 2, 3, 4].map(p => [P(h, p - r), Q(i, p)])));
export const fifty = turn => [...rings, ...stars, ...crossing(turn)];
export const TIMES = [0, 1, 2, 3, 4].map(i => [0, 1, 2, 3, 4].map(h => (5 - h * i % 5) % 5));
// Which two rings would share a loop of four, if star i were pressed now? Loops ring-star-ring-star, one per pair and star. Turned equally far since star i means a loop.
export function clashes(turn, now) { const out = []; turn.forEach((T, i) => { for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) if (((now[a] - T[a]) - (now[b] - T[b])) % 5 === 0) out.push({ a, b, i }); }); return out; }
// The nearest good position from here: how many notches each ring still has to go. null when there is none.
export function settle(turn, now) {
  let best = null, cost = 1e9; const T = [], go = h => { if (h === 5) { const c = T.reduce((s, d) => s + (d ? 1 : 0), 0) + T.reduce((s, d) => s + d, 0) * .01; if (c < cost) { cost = c; best = T.slice(); } return; } for (let d = 0; d < 5; d++) { T[h] = d; let ok = true; for (const L of turn) for (let a = 0; ok && a < h; a++) ok = ((now[a] + T[a] - L[a]) - (now[h] + d - L[h])) % 5 !== 0; if (ok) go(h + 1); } T.length = h; };
  go(0); return best;
}
// A renaming of a graph onto itself that sends the dots `from` to the dots `to`, or null. A, has: neighbours, and a yes/no table. Goes along lines, so it rarely has to turn back.
export function symmetry(A, has, from, to) {
  const n = A.length, map = new Int16Array(n).fill(-1), used = new Uint8Array(n), order = [], seen = new Set(from); order.push(...from); for (let k = 0; k < order.length; k++) for (const u of A[order[k]]) if (!seen.has(u)) { seen.add(u); order.push(u); }
  const fits = (k, y) => { const x = order[k]; if (used[y]) return false; for (let i = 0; i < k; i++) { const z = order[i]; if (has[x * n + z] !== has[y * n + map[z]]) return false; } return true; };
  const go = k => { if (k === n) return true; const x = order[k]; let C = null; if (k < to.length) C = [to[k]]; else for (let i = 0; i < k && !C; i++) if (has[x * n + order[i]]) C = A[map[order[i]]]; for (const y of C) if (fits(k, y)) { map[x] = y; used[y] = 1; if (go(k + 1)) return true; used[y] = 0; map[x] = -1; } return false; };
  return go(0) ? map : null;
}
export const table = (n, E) => { const has = new Uint8Array(n * n); for (const [a, b] of E) has[a * n + b] = has[b * n + a] = 1; return has; };

// ── Halve it, or three times and one.
export const step = n => n % 2n ? 3n * n + 1n : n / 2n;
export function home(n) { const L = [n]; while (n !== 1n) { n = step(n); L.push(n); } return L; } // if this ever fails to return, tell somebody
export const CHECKED = 2n ** 71n; // everything below has been tried (Barina, 2025)

// ── Graceful trees. adj: neighbours. Numbers 0..m on the dots, so that the lines wear 1..m, each once. Returns the numbers, or null.
export const wears = (E, L) => E.map(([a, b]) => Math.abs(L[a] - L[b]));
export const graceful = (E, L) => new Set(wears(E, L)).size === E.length;
// The biggest number on a line has to be m, between 0 and m. Then m - 1, and so on down: each time, some line that touches what is already numbered, or a fresh pair.
export function number(n, E, rand = Math.random, tries = 4000) {
  if (n < 2) return n ? [0] : []; const m = n - 1, A = near(n, E), hub = A.map((l, i) => i);
  for (let t = 0; t < tries; t++) {
    const L = new Int8Array(n).fill(-1), used = new Uint8Array(n), line = new Uint8Array(n), key = hub.map(() => rand()); let budget = 900;
    const start = t % 2 ? Math.floor(rand() * n) : hub.slice().sort((a, b) => A[b].length + key[b] * 3 - A[a].length - key[a] * 3)[0], order = [start], from = [-1], seen = new Set(order); // walk out from somebody well connected
    for (let k = 0; k < order.length; k++) for (const u of A[order[k]].slice().sort((a, b) => A[a].length - A[b].length + key[a] - key[b])) if (!seen.has(u)) { seen.add(u); order.push(u); from.push(order[k]); }
    const go = k => { if (k === n) return true; if (--budget < 0) return false; const v = order[k], p = L[from[k]]; for (let d = m; d > 0; d--) if (!line[d]) for (const x of key[v] < .5 ? [p - d, p + d] : [p + d, p - d]) if (x >= 0 && x <= m && !used[x]) { L[v] = x; used[x] = line[d] = 1; if (go(k + 1)) return true; used[x] = line[d] = 0; L[v] = -1; } return false; };
    for (const x of rand() < .8 ? [0, m] : [Math.floor(rand() * n)]) { L[start] = x; used[x] = 1; if (go(1)) return [...L]; used[x] = 0; budget = 900; }
  } return null;
}
const turns = (map, k) => { let c = map; for (let i = 1; i < k; i++) c = c.map(x => map[x]); return c.every((x, i) => x === i); }, wheel = (map, x) => { const o = [x]; for (let y = map[x]; y !== x; y = map[y]) o.push(y); return o; };
// Where to put fifty so that one is in the middle, its seven friends stand round it and their forty-two round those, and a seventh of a turn changes nothing. Units of the radius.
// at(c): the same picture with somebody else in the middle. There always is one: this graph looks the same from every dot.
export function portrait(E) {
  const A = near(50, E), has = table(50, E), a = A[0][0], b = A[a].find(u => u), pol = (r, f) => ({ x: r * Math.sin(f * Math.PI * 2), y: -r * Math.cos(f * Math.PI * 2) }); let S;
  for (const x of A[0]) for (const z of A[x]) if (!S && x !== a && z) { const m = symmetry(A, has, [0, a, b], [0, x, z]); if (m && turns(m, 7)) S = m; }
  const base = Array(50), kids = A[a].filter(u => u).map(k => wheel(S, k)); base[0] = { x: 0, y: 0 }; wheel(S, a).forEach((v, i) => { base[v] = pol(.42, i / 7); });
  let best = 1e9, order; const rank = p => { const pos = new Float64Array(50); p.forEach((q, s) => kids[q].forEach((v, i) => { pos[v] = i + s / 6; })); let sum = 0; for (const [x, y] of E) if (x && y && !A[0].includes(x) && !A[0].includes(y)) { const d = Math.abs(pos[x] - pos[y]); sum += Math.sin(Math.min(d, 7 - d) / 7 * Math.PI); } return sum; };
  const go = (p, left) => { if (!left.length) { const r = rank(p); if (r < best) { best = r; order = p; } } else left.forEach((q, i) => go([...p, q], left.filter((_, j) => j !== i))); }; go([], [0, 1, 2, 3, 4, 5]); // the shortest lines leave the biggest holes, and holes make lace
  order.forEach((q, s) => kids[q].forEach((v, i) => { base[v] = pol(1, (i + (s - 2.5) / 6) / 7); }));
  return { A, at(c) { const m = symmetry(A, has, [0], [c]), out = Array(50); base.forEach((p, v) => { out[m[v]] = p; }); return out; } };
}

// ── Three thousand two hundred and fifty places, seen from above and behind: rows that shrink towards the horizon. w, h: of the ground, y growing towards us. skip(x, y, s): is something else standing there?
export function places(w, h, { many = 3250, flat = 9, gap = 1.7, skip = () => false } = {}) {
  const lay = lo => { const out = []; for (let s = h / flat, k = 0; s > lo; s /= 1 + 1.15 / flat, k++) { const n = Math.ceil(w / (s * gap)) + 1; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2 + (k % 2 ? .5 : 0)) * s * gap, y = s * flat; if (Math.abs(x) < w / 2 + s * .5 && !skip(x, y, s)) out.push({ x, y, s, k }); } } return out; };
  let lo = .05, hi = h / flat; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lay(m).length >= many) lo = m; else hi = m; } const L = lay(lo); while (L.length > many) L.splice(L.length - 1 - (L.length * 7) % Math.min(60, L.length), 1); return L; // from near to far; a few of the furthest stay at home so that the number is right
}
