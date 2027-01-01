// The notebooks. Can every page be filled that should be, by the net it names? And does the one thing that nobody can draw never turn up, whatever one draws?
import { g, run } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOKS, fits, found, full, has, note, page, rings } from '../js/company/books.js';
import { TRICKS, net } from '../js/company/tricks.js';
import { CREW } from '../js/company/index.js';
import { Stage } from '../js/stage.js';
import { components, pairs } from '../js/graph.js';
import { rng } from '../js/util.js';
import { save, tidy } from '../js/save.js';
import { merge, pack, unpack } from '../js/luggage.js';

g.pal ??= { hues: ['#f00'] }; const ids = Object.keys(BOOKS), all = ids.flatMap(id => BOOKS[id].pages.map(p => [id, p]));
const board = ({ n, edges, pos }, rnd) => { const S = new Stage(g, {}), N = Array.from({ length: n }, (_, i) => S.node({ x: pos ? pos[i][0] * 400 : rnd() * 800, y: pos ? pos[i][1] * 300 : rnd() * 600, i })); edges.forEach(([a, b, q]) => S.edge(N[a], N[b], q)); return { S, N }; };
const look = (id, { S, N }, from = 0) => { const V = net(S); return fits(id, TRICKS[id].see(V, N[from] ?? null), V); };

test('nine pages for everybody, each of them either with a net or with a reason', () => {
  assert.deepEqual(ids, CREW.map(a => a.id)); for (const id of ids) { const P = BOOKS[id].pages; assert.equal(P.length, 9); assert.equal(new Set(P.map(p => p.id)).size, 9); assert(P.some(p => p.why), `${id}: something nobody can draw`); }
  for (const [id, p] of all) assert(!!p.eg !== !!(p.why && p.demo), `${id}:${p.id}`);
});
test('the net a page names does fill it, and it is small enough for the blank page', () => { for (const [id, p] of all) if (p.eg) { assert(p.eg.n <= 9 && p.eg.pos.length === p.eg.n, `${id}:${p.id}`); assert(look(id, board(p.eg), p.eg.from).includes(p.id), `${id}:${p.id}`); } });
test('what nobody can draw never turns up: every net on up to five dots, and many larger ones', () => {
  const rnd = rng(61), never = Object.fromEntries(ids.map(id => [id, BOOKS[id].pages.filter(p => p.why).map(p => p.id)])), look2 = G => { const B = board(G, rnd); for (const id of ids) for (const from of ['duckling', 'bee', 'ghost'].includes(id) ? Array.from({ length: G.n }, (_, i) => i) : [0]) for (const p of look(id, B, from)) assert(!never[id].includes(p), `${id}:${p} ${JSON.stringify(G)}`); };
  for (let n = 1; n < 6; n++) { const E = pairs(n); for (let m = 0; m < 1 << E.length; m++) look2({ n, edges: E.filter((_, i) => m >> i & 1) }); } for (let k = 0; k < 250; k++) { const n = 6 + k % 4, d = .15 + .1 * (k % 8); look2({ n, edges: pairs(n).filter(() => rnd() < d) }); }
  for (let k = 0; k < 400; k++) look2({ n: 5, edges: pairs(5) }); // ten lines between five dots, thrown anywhere
});
test('two rounds with a line in common always make a third one', () => { // the animal does not look for this by itself, so here it is counted
  for (let n = 4; n < 6; n++) { const E = pairs(n); for (let m = 0; m < 1 << E.length; m++) { const on = E.flatMap((_, i) => m >> i & 1 ? [i] : []), R = new Set(); const go = (L, W) => { for (const i of on) if (!W.includes(i) && E[i].includes(L.at(-1))) { const w = E[i][0] === L.at(-1) ? E[i][1] : E[i][0]; if (w === L[0] && W.length > 1) R.add([...W, i].sort((a, b) => a - b).join()); else if (w > L[0] && !L.includes(w)) go([...L, w], [...W, i]); } }; for (let v = 0; v < n; v++) go([v], []); if (R.size !== 2) continue; const [a, b] = [...R].map(s => s.split(',')); assert(!a.some(i => b.includes(i))); } }
});
test('whichever sticks the dog takes, equally many are left over', () => { const rnd = rng(62); for (let k = 0; k < 300; k++) { const n = 4 + k % 5, E = pairs(n).filter(() => rnd() < .5), take = () => { let L = E.slice().sort(() => rnd() - .5), t = 0; const c = components({ n, edges: E }).count; for (let go = true; go;) { go = false; for (const e of L) { const M = L.filter(x => x !== e); if (components({ n, edges: M }).count === c) { L = M; t++; go = true; break; } } } return t; }; assert.equal(take(), take()); assert.equal(take(), E.length - n + components({ n, edges: E }).count); } });
test('arrows, loops and double lines do not fool it', () => {
  const at = (id, edges, from) => look(id, board({ n: 3, edges, pos: [[-1, 0], [0, 1], [1, 0]] }), from); assert(!at('duckling', [[0, 1, { arrow: true }], [1, 2, { arrow: true }], [2, 0, { arrow: true }]], 0).includes('skip'), 'against an arrow it is a long way'); assert(!at('octopus', [[0, 1], [0, 1], [0, 2]]).includes('each'), 'three, two and one: with a double line that is easy'); assert.deepEqual(at('mouse', [[0, 0], [0, 1]]), ['o2']); assert.deepEqual(look('mouse', board({ n: 2, edges: [], pos: [[0, 0], [1, 0]] })), [], 'without a line nobody has an odd number of them');
});
test('every sentence fits on the line, and no page says that it can not be done', () => {
  for (const s of [...ids.map(id => BOOKS[id].ask), ...all.flatMap(([, p]) => [`draw this: ${p.what}`, p.so, ...p.why ?? []])].filter(Boolean)) { assert(s.length <= 78, `${s.length}: ${s}`); assert.match(s, /[.?]$/, s); assert.equal(s, s.toLowerCase()); assert.doesNotMatch(s, /[!—']| {2}/, s); }
  for (const [, p] of all) assert.doesNotMatch(p.what, /impossible|cannot|can not|never|nobody can/, p.what);
});
test('it is written down once, never what can not be, and the bell fills a page with its reason', () => {
  save.finds = []; assert.deepEqual(note('mouse', ['o4', 'o3']), ['o4']); assert.deepEqual(note('mouse', ['o4']), []); assert.deepEqual(save.finds, ['mouse:o4']); assert(has('mouse', 'o4')); assert.deepEqual([rings('mouse', 'o2').true, rings('mouse', 'o2').dots, found('mouse')], [false, 2, 1]); assert.deepEqual(rings('mouse', 'o5').pages, ['o1', 'o3', 'o5', 'o7'], 'one reason for all four'); assert.equal(found('mouse'), 5); note('mouse', ['o0', 'o2', 'o6', 'o8']); assert(full('mouse')); assert(!full('dino')); assert.equal(found('constructor'), 0);
});
test('a notebook travels, two of them become one, and nonsense in it does no harm', async () => {
  const A = tidy({ v: 2, done: { dot: [true] }, finds: ['mouse:o4', 7, 'mouse:o4'] }), B = tidy({ v: 2, done: { dot: [true] }, finds: ['bee:r3', 'mouse:o4', 'whale:x'] }); assert.deepEqual(A.finds, ['mouse:o4']); assert.deepEqual(merge(A, B).finds, ['mouse:o4', 'bee:r3', 'whale:x']); assert.deepEqual((await unpack(await pack(B))).finds, B.finds); assert.deepEqual(tidy({}).finds, []); save.finds = ['whale:x', 'mouse:zz']; assert.equal(found('mouse'), 0);
});
