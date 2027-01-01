// What companions wear and where they live at home: every piece is the net its sentence talks about, it comes with the pages, and it stays with whoever wears it.
import { any } from './nopage.js';
import { finger, g, run, said } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/graph.js';
import { LOOKS, key } from '../js/looks.js';
import { owns } from '../js/score.js';
import { save, tidy } from '../js/save.js';
import { merge, pack, unpack } from '../js/luggage.js';
import { CREW } from '../js/company/index.js';
import { BOOKS, found, note, rings } from '../js/company/books.js';
import { gain, put, worn } from '../js/company/clothes.js';
import { CAPS, FIT, NECKS, NETS } from '../js/company/fit.js';
import { grips, odd, steps } from '../js/company/maths.js';
import { PETS } from '../js/pets.js';
import { wear } from '../js/world.js';
import { THINGS, box, earned, far, parcels, unwrap } from '../js/home/things.js';
import { INFRONT, NETS as ROOMS, PLACES, REST } from '../js/home/places.js';
import { home } from '../js/home/index.js';

const ids = CREW.map(a => a.id), deg = N => G.degrees(N), leaves = N => deg(N).filter(d => d === 1).length, same = (a, b) => !!G.isomorphism(a, b), ring = G.make.cycle, { path } = G.make, cube = { n: 8, edges: G.pairs(8).filter(([a, b]) => [1, 2, 4].includes(a ^ b)) };
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), fresh = s => { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, tidy({ v: 2, met: true, ...s })); wear(); }, pages = (id, n) => BOOKS[id].pages.slice(0, n).map(p => `${id}:${p.id}`);

test('everybody earns something for the neck with three pages, something for the head with six, and a place at home with all nine', () => {
  for (const id of ids) { const L = LOOKS.filter(l => l.by.of === id); assert.deepEqual(L.map(l => `${l.kind} ${l.by.pages}`).sort(), ['cap 6', 'neck 3'], id); assert.equal(THINGS.filter(x => x.by.book === id).length, 1, id); assert(FIT[id].cap && FIT[id].neck, id); }
  const mine = finds => LOOKS.filter(l => l.by.of && owns(l.by, tidy({ v: 2, finds }), 0, () => false)).map(key); assert.deepEqual(mine([]), []); assert.deepEqual(mine(pages('mouse', 2)), []); assert.deepEqual(mine(pages('mouse', 3)), ['neck:bow']); assert.deepEqual(mine(pages('mouse', 6)), ['neck:bow', 'cap:wool']); assert.deepEqual(mine(['mouse:x', 'mouse:y', 'mouse:z', 'cow:1']), [], 'pages that do not exist count for nothing');
  for (const l of LOOKS.filter(l => l.by.of)) { assert(l.say.length <= 66, `${l.id}: ${l.say.length}`); assert(!/[!'"—]/.test(l.name + l.say), l.id); assert.equal(typeof (l.kind === 'cap' ? CAPS : NECKS)[l.id], 'function', l.id); }
});
test('each thing for the neck is the net it talks about', () => {
  const N = NETS; assert.equal(Math.max(...steps(N.scarf, 0)), 3, 'three stripes, and the end is three steps away');
  assert(G.isTree(N.garland)); assert.equal(leaves(N.garland), 4); assert.equal(odd(N.bow).length, 0); assert(G.isConnected(N.bow), 'one line, and it ends where it began'); assert.equal(G.bridges(N.bow).length ?? G.bridges(N.bow).size, 0);
  assert(same(N.wreath, ring(8))); { const { pos } = N.wreath, long = R => R.reduce((s, v, i) => s + gap(pos[v], pos[R[(i + 1) % 8]]), 0), rim = long([0, 1, 2, 3, 4, 5, 6, 7]); let n = 0; const go = R => { if (R.length === 8) { n++; assert(long(R) > rim - 1e-9); return; } for (let v = 1; v < 8; v++) if (!R.includes(v)) go([...R, v]); }; go([0]); assert.equal(n, 5040, 'all the ways past eight flowers'); }
  assert.deepEqual(G.complement(N.collar).edges, N.gap.edges); assert.deepEqual(G.complement(N.gap).edges, N.collar.edges, 'the dog has the line'); assert(same(N.pearls, ring(8))); assert(deg(N.pearls).every(d => d === 2)); assert.equal(N.pearls.pos.length, 8);
  assert(same(N.chain, path(5))); assert.deepEqual([...G.cutDots(N.chain)], [1, 2, 3], 'any link in the middle'); assert(G.bipartite(N.cloth), 'two colours are enough');
});
test('and so is each thing for the head', () => {
  const N = NETS; assert(G.isTree(N.ends)); assert.equal(leaves(N.ends), 2); assert.equal(odd(N.wool).length, 2, 'one thread has two ends'); assert(same(N.comb, ring(6)));
  { const { pos } = N.comb, long = R => R.reduce((s, v, i) => s + gap(pos[v], pos[R[(i + 1) % 6]]), 0), rim = long([0, 1, 2, 3, 4, 5]), go = R => { if (R.length === 6) return assert(long(R) > rim - 1e-9); for (let v = 1; v < 6; v++) if (!R.includes(v)) go([...R, v]); }; go([0]); }
  assert(G.isTree(N.twigs)); assert.equal(N.twigs.edges.length, 10); assert.equal(N.twigs.pos.length, 11); assert.deepEqual(grips(N.captain), [[0]], 'the one in the middle, and nobody else'); assert.deepEqual([...G.cutDots(N.helmet)], [1]); assert(same(N.patches, G.make.complete(4)), 'each touches the other three');
});
test('the places at home are what they say they are', () => {
  const R = ROOMS; { const B = R.branch, off = { n: 5, edges: B.edges.filter(([a, b]) => a < 5 && b < 5) }; assert(G.isTree(B)); assert(deg(B).slice(5).every(d => d === 1)); assert(deg(B).slice(0, 5).every(d => d > 1)); assert(same(off, path(5)), 'without its leaves it is a path'); }
  assert.equal(odd(R.cheese).length, 0); assert(G.isConnected(R.cheese)); assert.equal(new Set(R.cheese.edges.map(e => [...e].sort().join())).size, 9, 'every tunnel once');
  { const F = R.hive.flight, E = new Set(R.hive.edges.map(e => [...e].sort().join())); assert.equal(F.at(-1), F[0]); assert.equal(new Set(F).size, 7); for (let i = 1; i < F.length; i++) assert(E.has([F[i - 1], F[i]].sort().join()), 'next door'); }
  for (let i = 0; i < 5; i++) assert(G.isConnected({ n: 5, edges: R.kennel.edges.filter((_, k) => k !== i) }), 'whichever you take'); for (let a = 0; a < 5; a++) for (let b = 0; b < a; b++) assert(!G.isConnected({ n: 5, edges: R.kennel.edges.filter((_, k) => k !== a && k !== b) }), 'but not two');
  assert.deepEqual(steps(R.pool, 0), [0, ...Array(8).fill(1)]); assert(same(R.sheet, { n: 5, edges: R.sheet.gaps })); assert.deepEqual(G.complement(R.sheet).edges.map(e => [...e].sort().join()).sort(), R.sheet.gaps.map(e => [...e].sort().join()).sort()); assert.equal(G.cutDots(R.stones).length, 0);
  { const C = R.carton; assert.deepEqual([C.n, C.edges.length], [8, 12]); assert(same(C, cube)); assert.equal(2 - C.n + C.edges.length, 6, 'six sides'); }
});
test('everybody can wear everything, in any mood, and a name that means nothing is not worn', () => {
  const caps = [...Object.keys(CAPS), 'none', 'constructor', undefined], necks = [...Object.keys(NECKS), '__proto__', undefined]; for (const id of ids) for (const [i, cap] of caps.entries()) for (const mood of ['calm', 'sleep']) { const n = any.save; PETS[id](any, 40, 1.3 + i, { mood, walking: i % 2 > 0, face: -1, wear: { cap, neck: necks[i % necks.length] } }); assert.equal(any.save, n); }
  fresh({ dress: ['mouse:cap:wool', 'mouse:neck', ':::', 'mouse:__proto__:x', 7] }); assert.equal(worn('mouse').cap, 'wool'); assert.equal(worn('dog').cap, undefined); for (const id of [...ids]) PETS[id](any, 40, 1);
});
test('with the third page it puts it on, and with a full neck it goes into the bottle instead', () => {
  fresh({}); const P = BOOKS.mouse.pages.filter(p => !p.why).map(p => p.id); note('mouse', P.slice(0, 2)); assert.deepEqual(gain('mouse', 0), []); note('mouse', [P[2]]); assert.deepEqual(gain('mouse', 2).map(key), ['neck:bow']); assert.equal(worn('mouse').neck, 'bow'); assert(save.seen.includes('neck:bow')); assert.deepEqual(gain('mouse', 3), [], 'once');
  put('dog', 'neck', 'bow'); assert.equal(worn('dog').neck, 'bow'); const D = BOOKS.dog.pages.filter(p => !p.why).map(p => p.id); note('dog', D.slice(0, 3)); assert.deepEqual(gain('dog', 0).map(key), ['neck:collar']); assert.equal(worn('dog').neck, 'bow', 'it keeps what it has on'); assert(!save.seen.includes('neck:collar'), 'and the bottle says so'); put('dog', 'neck', 'none'); assert.equal(worn('dog').neck, undefined); assert.equal(save.dress.length, 1);
  fresh({}); note('mouse', P); assert.equal(gain('mouse', 0).length, 1); const n = found('mouse'); rings('mouse', 'o1'); assert.deepEqual(gain('mouse', n).map(key), ['cap:wool'], 'four reasons at once'); assert.equal(found('mouse'), 9);
});
test('clothes travel, and when two saves become one each keeps what only it had on', async () => {
  const a = tidy({ v: 2, dress: ['mouse:cap:wool', 'dog:neck:bow'] }), b = tidy({ v: 2, dress: ['mouse:cap:shell', 'bee:neck:pearls'] }); assert.deepEqual((await unpack(await pack(a))).dress, a.dress); assert.deepEqual(merge(a, b).dress.sort(), ['bee:neck:pearls', 'dog:neck:bow', 'mouse:cap:shell']); assert.deepEqual(merge(a, a).dress, a.dress); for (const bad of [null, 5, 'x', {}, [1, null]]) assert.deepEqual(tidy({ v: 2, dress: bad }).dress, []);
});
test('a full notebook is a parcel at home, and its owner lives in it until it is asked to come along', async () => {
  const x = THINGS.find(x => x.by.book === 'mouse'); fresh({ finds: pages('mouse', 8) }); assert(!earned(save, x)); assert.equal(far(save, x), '8 of 9'); fresh({ finds: pages('mouse', 9), look: { pet: 'dog' } }); assert(earned(save, x)); assert(parcels(save).includes(x));
  for (const y of THINGS.filter(x => x.by.book)) { assert.equal(typeof PLACES[y.id], 'function'); assert(REST[y.id].slice(0, 3).every(Number.isFinite)); for (const a of [0, .3, 1, 2.5, 1e9]) for (const n of [0, 1, 2, 7]) { PLACES[y.id](any, 1.5, { a, n }); INFRONT[y.id]?.(any, 1.5, { a, n }); } }
  const drawn = [], was = PETS.mouse; PETS.mouse = (...A) => { drawn.push(A[1]); return was(...A); }; try {
    g.go(home); await run(.6); home.pick(x); assert(save.home.at.cheese); await run(.3); assert(drawn.length > 2, 'it is there'); home.me.to = null; const b = box(x, save.home.at.cheese), touch = () => finger.tap(home.out2({ x: b.l + 20, y: b.b - 20 }));
    touch(); await run(.2); assert.equal(save.look.pet, 'mouse'); assert.match(said(), /^the mouse comes along\. an even number/); touch(); await run(.2); assert.equal(save.look.pet, null); assert.match(said(), /^the mouse stays here\./);
    save.look.pet = 'dog'; wear(); home.use(x, true); assert.equal(save.look.pet, 'dog', 'when nobody touches it, it only plays');
  } finally { PETS.mouse = was; }
});
test('on the shelf a started notebook says how far it is, and one nobody has opened says nothing', async () => {
  const shelf = () => { const L = [], was = home.bar; home.bar = { replaceChildren: (...B) => L.push(...B), querySelector() {}, classList: { toggle() {}, remove() {} } }; try { home.stock(); } finally { home.bar = was; } return [...home.goods.values()]; };
  const made = [], doc = globalThis.document, el = () => { const e = { dataset: {}, classList: { add() {} }, attrs: {}, kids: [], append(...K) { e.kids.push(...K); }, setAttribute(k, v) { e.attrs[k] = v; }, getContext: () => any, textContent: '' }; made.push(e); return e; }; fresh({ finds: [...pages('bee', 2), ...pages('mouse', 9)] }); g.go(home); await run(.3);
  globalThis.document = new Proxy(doc, { get: (d, k) => k === 'createElement' ? el : d[k] }); let L; try { L = shelf(); } finally { globalThis.document = doc; } assert.deepEqual(L.filter(x => x.by.book).map(x => x.by.book).sort(), ['bee', 'mouse']);
  const b = made.find(e => e.dataset.key === 'hive'); assert.equal(b.kids.at(-1).textContent, '2/9'); assert.equal(b.attrs['aria-label'], 'not here yet. for a full notebook of the bee: 2 of 9 pages'); assert.equal(made.find(e => e.dataset.key === 'cheese').attrs['aria-label'], 'a parcel. open it'); for (const e of made) assert(!/undefined/.test(`${e.textContent}${e.attrs['aria-label'] ?? ''}`), e.dataset.key);
});
