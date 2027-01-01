// Whoever comes along helps in other rooms. Is what it shows true, does it follow what one does, and does it stay away where there is nothing to see or nothing learned yet?
import { g, run } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { TRICKS, net, some, stand } from '../js/company/tricks.js';
import { along, learned } from '../js/company/along.js';
import { CREW, gather } from '../js/company/index.js';
import { Stage } from '../js/stage.js';
import { bfs, bridges, components, crossings, cutDots, pairs } from '../js/graph.js';
import { odd } from '../js/company/maths.js';
import { rng } from '../js/util.js';
import { save } from '../js/save.js';
import { world } from '../js/world.js';
import { load, worlds } from '../js/worlds/index.js';

const byId = {}, page = globalThis.document; globalThis.document = new Proxy({}, { get: (_, k) => k === 'getElementById' ? id => byId[id] ??= ['c', 'say'].includes(id) ? page.getElementById(id) : new Proxy({}, { get: (o, k) => k in o ? o[k] : page.getElementById('any')[k] }) : page[k] }); // buttons that remember whether they are hidden
await Promise.all([gather(), load()]); const pal = document.getElementById('b-pal');
const board = (n, edges, o = {}) => { const S = new Stage(g, o), N = Array.from({ length: n }, (_, i) => S.node({ x: i * 50, y: i % 3 * 60, i })); edges.forEach(([a, b, q]) => S.edge(N[a], N[b], q)); return { S, N }; }, see = (id, S, from) => TRICKS[id].see(net(S), from);
g.pal ??= { hues: ['#f00'] };

test('the steps are the steps, on any net, and arrows are one-way', () => {
  const rnd = rng(5); for (let k = 0; k < 200; k++) { const E = pairs(8).filter(() => rnd() < .25), { S, N } = board(8, E), v = see('duckling', S, N[0]), d = bfs({ n: 8, edges: E }, 0).dist; N.forEach((n, i) => assert.equal(v.k.get(n) ?? Infinity, d[i])); assert.equal(v.lost, d.filter(x => x === Infinity).length); }
  const { S, N } = board(3, [[0, 1, { arrow: true }], [1, 2, { arrow: true }]]); assert.deepEqual([...see('duckling', S, N[0]).k.values()], [0, 1, 2]); assert.deepEqual([...see('duckling', S, N[2]).k.values()], [0]); assert.equal(see('duckling', S, null).k.size, 0);
});
test('odd dots come in twos, whatever is drawn, and loops and double lines count as they should', () => {
  const rnd = rng(9); for (let k = 0; k < 200; k++) { const E = Array.from({ length: Math.floor(rnd() * 14) }, () => [Math.floor(rnd() * 6), Math.floor(rnd() * 6)]), { S } = board(6, E), v = see('mouse', S); assert.equal(v.odd.length % 2, 0); if (E.every(([a, b]) => a !== b)) assert.deepEqual(v.odd.map(n => n.i), odd({ n: 6, edges: E })); }
});
// every way through all the dots, by trying
function* through(n, E) { const A = Array.from({ length: n }, (_, v) => E.flatMap(([a, b]) => a === v ? [b] : b === v ? [a] : [])); function* go(L) { if (L.length === n) yield L; else for (const w of A[L.at(-1)]) if (!L.includes(w)) yield* go([...L, w]); } for (let v = 0; v < n; v++) yield* go([v]); }
test('where the long friend says there is no choice, no way through everything has one', () => {
  const rnd = rng(4); let seen = 0; for (let k = 0; k < 300; k++) { const E = pairs(7).filter(() => rnd() < .38), { S } = board(7, E), v = see('caterpillar', S), tips = v.tips.map(n => n.i), pass = v.pass.map(n => n.i); for (const L of through(7, E)) { seen++; for (const t of tips) assert(t === L[0] || t === L.at(-1), 'a leaf is an end'); for (const p of pass) { const i = L.indexOf(p); if (i > 0 && i < 6) for (const [a, b] of E) if (a === p || b === p) assert([L[i - 1], L[i + 1]].includes(a === p ? b : a), 'it takes both lines'); } } } assert(seen > 500);
});
test('the bee flies the shortest round there is, and says so when there is none', () => {
  const rnd = rng(14); for (let k = 0; k < 200; k++) { const E = pairs(7).filter(() => rnd() < .3), { S, N } = board(7, E), v = see('bee', S, N[0]); let top = Infinity; const go = L => { for (const [a, b] of E) for (const [x, y] of [[a, b], [b, a]]) if (x === L.at(-1)) { if (y === 0 && L.length > 2) top = Math.min(top, L.length); else if (!L.includes(y)) go([...L, y]); } }; go([0]); assert.equal(v.lines?.length ?? Infinity, top); if (v.lines) { assert.equal(new Set(v.lines).size, top); assert.equal(v.way[0], N[0]); assert.equal(v.way.at(-1), N[0]); v.lines.forEach((e, i) => assert([e.a, e.b].includes(v.way[i]) && [e.a, e.b].includes(v.way[i + 1]))); } }
  const { S, N } = board(3, [[0, 1, { arrow: true }], [1, 2, { arrow: true }], [2, 0, { arrow: true }], [1, 0, { arrow: true }]]); assert.equal(see('bee', S, N[0]).lines.length, 2, 'arrows only one way'); assert.equal(see('bee', S, N[2]).lines.length, 3); const two = board(2, [[0, 1], [0, 1], [1, 1]]); assert.equal(see('bee', two.S, two.N[0]).lines.length, 2); assert.equal(see('bee', two.S, two.N[1]).lines.length, 1);
});
test('the dog marks what everything hangs on, and counts what it could fetch', () => { const rnd = rng(15); for (let k = 0; k < 200; k++) { const E = pairs(7).filter(() => rnd() < .3), { S } = board(7, E), v = see('dog', S), B = bridges({ n: 7, edges: E }); assert.deepEqual(v.must.map(e => S.edges.indexOf(e)), B); assert.equal(v.extra, E.length - 7 + components({ n: 7, edges: E }).count); } });
test('the octopus counts twice as many hands as lines', () => { const rnd = rng(16); for (let k = 0; k < 100; k++) { const E = Array.from({ length: Math.floor(rnd() * 12) }, () => [Math.floor(rnd() * 6), Math.floor(rnd() * 6)]), v = see('octopus', board(6, E).S); assert.equal([...v.d.values()].reduce((a, b) => a + b, 0), E.length * 2); assert.equal(v.lines, E.length); } });
test('the ghost shows whoever is not joined, the dino whoever the others hang on', () => { const rnd = rng(17); for (let k = 0; k < 200; k++) { const E = pairs(7).filter(() => rnd() < .35), { S, N } = board(7, E), G = { n: 7, edges: E }; assert.deepEqual(see('ghost', S, N[2]).far.map(n => n.i), N.map(n => n.i).filter(i => i !== 2 && !E.some(e => e.includes(i) && e.includes(2)))); assert.deepEqual(see('dino', S).cut.map(n => n.i), cutDots(G)); } assert.deepEqual(see('ghost', board(3, []).S, null).far, []); });
test('the kitten counts boxes where nothing crosses, and crossings where something does', () => {
  const at = (P, E) => { const S = new Stage(g, {}), N = P.map(([x, y], i) => S.node({ x, y, i })); E.forEach(([a, b, q]) => S.edge(N[a], N[b], q)); return see('kitten', S); }, sq = [[0, 0], [100, 0], [100, 100], [0, 100]], ring = [[0, 1], [1, 2], [2, 3], [3, 0]]; assert.equal(at(sq, ring).F.length, 1); assert.equal(at(sq, [...ring, [0, 2]]).F.length, 2); const x = at(sq, [...ring, [0, 2], [1, 3]]); assert.equal(x.X.length, 1); assert.equal(x.F.length, 0); assert(Math.hypot(x.X[0].x - 50, x.X[0].y - 50) < 1); assert.equal(at(sq, ring.slice(1)).F.length, 0);
  const rnd = rng(18); let flat = 0; for (let k = 0; k < 400; k++) { const P = Array.from({ length: 7 }, () => [rnd() * 400, rnd() * 300]), E = pairs(7).filter(() => rnd() < .3), v = at(P, E), G = { n: 7, edges: E }; assert.equal(v.X.length, crossings(G, P.map(([x, y]) => ({ x, y }))).length); if (v.X.length) continue; flat++; assert.equal(v.F.length, E.length - 7 + components(G).count, 'euler'); } assert(flat > 20, `${flat}`);
});
test('a ghost is no dot and a hidden line no line', () => { const { S, N } = board(4, [[0, 1], [1, 2, { hidden: true }], [2, 3]]); N[3].ghost = true; assert.equal(net(S).E.length, 1); assert.equal(some(S), false); S.node({ x: 0, y: 0, pot: 1 }); assert.equal(net(S).N.length, 3, 'a pot of paint holds no hands'); assert.equal(some(new Stage(g, { link: true })), true, 'here lines can be drawn'); assert.equal(some(null), false); assert.equal(stand(S, N[0]), N[0]); assert.equal(stand(S, {}), null); assert.equal(stand(Object.assign(S, { walker: null }), undefined), null); });
test('every sentence fits, for every net', () => { const rnd = rng(6), out = new Set(); for (let k = 0; k < 400; k++) { const n = 1 + Math.floor(rnd() * 9), E = pairs(n).filter(() => rnd() < k % 10 / 10), { S, N } = board(n, E.map(e => [...e, k % 7 ? {} : { arrow: true }])); for (const id of Object.keys(TRICKS)) for (const from of [null, N[0]]) out.add(TRICKS[id].say(see(id, S, from))); } assert(out.size > 8); for (const s of out) { assert(s.length <= 78, s); assert.equal(s, s.toLowerCase()); assert.doesNotMatch(s, /!|—|undefined/); assert.match(s, /\.$/); } });

const at = async (id, i, pet, done = {}) => { save.done = { dot: [true], ...done }; save.look.pet = pet; g.go(world, worlds[id], i, { hello: false }); await run(.2); }, knows = Object.fromEntries(CREW.map(a => [a.id, [true]]));
test('it helps once one has played with it, and not before, and not where its own rooms are', async () => {
  for (const { id } of CREW) { assert(TRICKS[id], id); await at('walk', 0, id); assert.equal(pal.hidden, true); assert.equal(learned(), null); await at('walk', 0, id, knows); assert.equal(pal.hidden, false); assert.equal(learned(), id); await at(id, 1, id, knows); assert.equal(pal.hidden, true, 'there one finds it out oneself'); }
  for (const pet of ['lamps', null, 'constructor', '__proto__']) { await at('walk', 0, pet, knows); assert.equal(pal.hidden, true); } await at('tangle', 3, 'mouse', knows); assert.equal(pal.hidden, !some(g.stage));
  for (const [id, i] of [['visits', 2], ['crowds', 4], ['disguises', 3], ['pairs', 6]]) { await at(id, i, 'mouse', knows); assert.equal(world.level.trick, false, `${id}-${i + 1}`); assert.equal(pal.hidden, true, 'it does not give away what one finds out here'); }
});
test('it says what it sees, follows what one does, and gives the word back afterwards', async () => {
  await at('hands', 1, 'mouse', knows); g.say('what the room says.'); along.press(); assert.equal(along.on, true); assert.match(document.getElementById('say').textContent, /no dot with an odd/); const S = g.stage; S.edge(S.nodes[0], S.nodes[1]); assert.equal(along.view.odd.length, 2); await run(.1); assert.match(document.getElementById('say').textContent, /two dots/, 'the sentence follows the lines'); S.edge(S.nodes[1], S.nodes[2]); assert.deepEqual(along.view.odd, [S.nodes[0], S.nodes[2]]); along.press(); assert.equal(along.on, false); assert.equal(document.getElementById('say').textContent, 'what the room says.');
  along.press(); g.say('the room has something to say.'); await run(.1); assert.equal(document.getElementById('say').textContent, 'the room has something to say.'); along.press(); assert.equal(document.getElementById('say').textContent, 'the room has something to say.', 'it does not talk over anybody');
  await at('ripples', 3, 'duckling', knows); along.press(); assert.equal(along.view.from, undefined); const n = g.stage.nodes.find(n => !n.ghost); along.touch(n); assert.equal(along.view.from, n); assert.equal(along.view.k.get(n), 0); g.win({ say: 'yes.' }); assert.equal(pal.hidden, true); assert.equal(along.on, false);
  await at('ripples', 3, 'duckling', knows); assert.equal(along.on, false, 'and in the next room it waits to be asked');
});
