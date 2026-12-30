// The mathematics of being two. Pure, so that tests can check every room, and so that a hint is always the next good move from wherever the two of them are.
// ── lines that need a hand from each side. P, B: how many lines every pink and every blue dot wants. have: Set of 'p-b'.
// Of all ways to please everybody, the one that keeps most of what is there. null if there is none.
export function please(P, B, have = new Set()) {
  let best = null; const pick = (i, left, got, kept) => {
    if (i === P.length) { if (left.every(x => !x) && (!best || kept > best.kept)) best = { kept, lines: got.map(x => x) }; return; }
    for (let m = 0; m < 1 << B.length; m++) { const row = B.map((_, j) => m >> j & 1); if (row.reduce((a, b) => a + b, 0) !== P[i] || row.some((x, j) => x > left[j])) continue; pick(i + 1, left.map((x, j) => x - row[j]), [...got, ...row.flatMap((x, j) => x ? [`${i}-${j}`] : [])], kept + row.reduce((s, x, j) => s + (x && have.has(`${i}-${j}`) ? 1 : 0), 0)); }
  }; pick(0, B, [], 0); return best && best.lines;
}

// ── every line once, by two walkers. live: which lines are left. a, b: where they stand, or null if they have not begun.
// Returns {a: [lines], b: [lines], from: [a, b]} or null.
export function twoTrails(g, live, a = null, b = null) {
  const ends = g.edges.map((_, i) => i).filter(i => live[i]), at = Array.from({ length: g.n }, () => []); for (const i of ends) for (const v of g.edges[i]) at[v].push(i);
  const all = ends.length, used = new Set(), other = (i, v) => g.edges[i][0] === v ? g.edges[i][1] : g.edges[i][0], seen = new Set();
  const rest = s => { // can one walker do everything that is left?
    const L = ends.filter(i => !used.has(i)); if (!L.length) return { from: s ?? 0, lines: [] }; const d = Array(g.n).fill(0); for (const i of L) for (const v of g.edges[i]) d[v]++; const odd = d.map((x, v) => x % 2 ? v : -1).filter(v => v >= 0); if (odd.length > 2) return null;
    const from = s ?? odd[0] ?? g.edges[L[0]][0]; if (odd.length && !odd.includes(from)) return null; if (!d[from]) return null; const go = new Set(L), out = [], walk = v => { for (const i of at[v]) if (go.has(i)) { go.delete(i); walk(other(i, v)); out.push(i); } }; walk(from); return go.size ? null : { from, lines: out.reverse() };
  };
  const go = (v, path, start) => { const key = v + ':' + [...used].sort((x, y) => x - y).join(); if (seen.has(key)) return null; seen.add(key); const r = rest(b); if (r) return { a: path, b: r.lines, from: [start, r.from] }; if (path.length === all) return null; for (const i of at[v]) if (!used.has(i)) { used.add(i); const f = go(other(i, v), [...path, i], start); if (f) return f; used.delete(i); } return null; };
  for (const s of a === null ? Array.from({ length: g.n }, (_, v) => v).sort((x, y) => at[y].length % 2 - at[x].length % 2) : [a]) { used.clear(); seen.clear(); const f = go(s, [], s); if (f) return f; } return null;
}

// ── both step at every beat. The shortest way to stand on the same dot: [[a, b], ...] from now to then, or null if the two never can.
export function meet(g, a, b) {
  const N = Array.from({ length: g.n }, () => []), key = (x, y) => x * g.n + y, from = new Map([[key(a, b), null]]), Q = [[a, b]];
  for (const [x, y] of g.edges) { N[x].push(y); N[y].push(x); }
  for (const [x, y] of Q) { if (x === y) { const out = []; for (let s = [x, y]; s; s = from.get(key(...s))) out.unshift(s); return out; } for (const p of N[x]) for (const q of N[y]) if (!from.has(key(p, q))) { from.set(key(p, q), [x, y]); Q.push([p, q]); } } return null;
}

// ── doors. L: {n, edges, doors: {line: colour}, plates: {dot: colour}, start: [a, b], goal: [a, b]}. A door is open while the other one stands on a plate of its colour.
export const passes = (L, i, other) => L.doors[i] === undefined || L.plates[other] === L.doors[i];
export function moves(L, s) { const out = []; for (const k of [0, 1]) L.edges.forEach(([a, b], i) => { const to = s[k] === a ? b : s[k] === b ? a : -1; if (to >= 0 && passes(L, i, s[1 - k])) out.push({ k, i, to, s: k ? [s[0], to] : [to, s[1]] }); }); return out; }
const id = (L, s) => s[0] * L.n + s[1];
// Everywhere the two of them can be: {seen: Map(id → {s, d, from, by})}, d steps from the start.
export function everywhere(L, start = L.start) { const seen = new Map([[id(L, start), { s: start, d: 0, from: null, by: null }]]), Q = [start]; for (const s of Q) { const me = seen.get(id(L, s)); for (const m of moves(L, s)) if (!seen.has(id(L, m.s))) { seen.set(id(L, m.s), { s: m.s, d: me.d + 1, from: s, by: m }); Q.push(m.s); } } return seen; }
export function through(L, start = L.start) { const seen = everywhere(L, start), out = []; let x = seen.get(id(L, L.goal)); if (!x) return null; for (; x.from; x = seen.get(id(L, x.from))) out.unshift(x.by); return out; }
