// Whoever comes along: are their habits true, and can their rooms be played? What a room claims for always is tried out for always here, wherever there are few enough ways.
import { any } from './nopage.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/company/maths.js';
import { bfs, components, degrees, isTree, make, pairs } from '../js/graph.js';
import { Stage } from '../js/stage.js';
import { NOTES } from '../js/notes.js';
import { CREW, friends, gather, turn } from '../js/company/index.js';
import { PETS } from '../js/pets.js';
import { LOOKS } from '../js/looks.js';
import { save } from '../js/save.js';
import { load, worlds } from '../js/worlds/index.js';
import { dig } from '../js/deep/index.js';
import { sow } from '../js/garden/index.js';
import { cross, rng } from '../js/util.js';
import * as D from '../js/company/duckling.js';
import * as C from '../js/company/caterpillar.js';
import * as K from '../js/company/mouse.js';
import * as B from '../js/company/bee.js';
import * as W from '../js/company/dog.js';
import * as O from '../js/company/octopus.js';

await Promise.all([gather(), load(), dig(), sow()]); const nets = { D1: D.ONE, D2: D.TWO, D3: D.THREE, C1: C.ONE, C2: C.TWO, ...Object.fromEntries(C.THREE.map((G, i) => [`C3${i}`, G])), ...Object.fromEntries(K.ONE.map((G, i) => [`K1${i}`, G])), K2: K.TWO, K3: K.THREE, W1: W.ONE, W2: W.TWO, W3: W.THREE, ...Object.fromEntries(O.TWO.map((G, i) => [`O2${i}`, G])), ...Object.fromEntries(O.THREE.map((G, i) => [`O3${i}`, G])) };
const without = (G, off) => ({ n: G.n, edges: G.edges.filter((_, i) => !off.includes(i)) }), far = (G, a, b) => bfs(G, a).dist[b];
function some(n, p, rnd) { const E = pairs(n).filter(() => rnd() < p); return { n, edges: E }; }
// Every way from a to b that is as short as can be
function* shortest(G, a, b) { const d = bfs(G, b).dist; function* on(L) { const v = L.at(-1); if (v === b) yield L; else for (const [p, q] of G.edges) for (const [x, y] of [[p, q], [q, p]]) if (x === v && d[y] === d[v] - 1) yield* on([...L, y]); } yield* on([a]); }

test('every net hangs together, has its dots apart and no line twice, except where it is bent', () => {
  for (const [id, G] of Object.entries(nets)) { assert.equal(G.pos.length, G.n, id); assert(M.whole(G), id); G.edges.forEach(([a, b], i) => { assert(a !== b && a < G.n && b < G.n, id); G.edges.forEach(([c, d], k) => { if (k > i && [a, b].sort().join() === [c, d].sort().join()) assert(G.bend?.[i] && G.bend[k], `${id}: ${a}-${b}`); }); });
    for (const [hw, hh] of [[600, 340], [340, 600]]) { const P = G.pos.map(([u, v]) => { const [x, y] = hh > hw ? [v, u] : [u, v]; return { x: x * (hw - 58), y: y * (hh - 58) }; }); P.forEach((p, i) => { assert(Math.abs(p.x) <= hw - 58 && Math.abs(p.y) <= hh - 58, `${id}: dot ${i} is off the screen`); P.forEach((q, k) => { if (k > i) assert(Math.hypot(p.x - q.x, p.y - q.y) > 88, `${id}: dots ${i} and ${k}`); }); });
      if (id !== 'K3') for (const [a, b] of G.edges) for (const [c, d] of G.edges) if (new Set([a, b, c, d]).size === 4) assert(!cross(P[a], P[b], P[c], P[d], 1e-6), `${id}: ${a}-${b} and ${c}-${d} cross`); } }
});

// ── the duckling
test('its way is never longer than another one, and among the shortest it eats the most', () => {
  const rnd = rng(3); for (let k = 0; k < 300; k++) { const G = some(8, .3, rnd), food = new Set([...Array(8).keys()].filter(() => rnd() < .4)), a = 0, b = 7, w = M.waddle(G, a, b, food); if (far(G, a, b) === Infinity) { assert.equal(w, null); continue; } assert.equal(w[0], a); assert.equal(w.at(-1), b); assert.equal(w.length - 1, far(G, a, b)); assert(M.lies(G, w)); const eaten = L => L.slice(1).filter(x => food.has(x) && x !== b).length; assert.equal(eaten(w), Math.max(...[...shortest(G, a, b)].map(eaten)), JSON.stringify(G.edges)); }
});
test('duckling 1: two places are enough, one is not, and nobody can stand so that the rest is out of reach', () => {
  assert.equal(M.stand(D.ONE, D.ONE.at, D.ONE.food).length, 2); const seen = new Set(), Q = [[D.ONE.at, D.ONE.food]]; for (const [at, food] of Q) { const F = new Set(food); assert(M.stand(D.ONE, at, food), `${at}: ${food}`); for (let h = 0; h < D.ONE.n; h++) { if (h === at || F.has(h)) continue; const w = M.waddle(D.ONE, at, h, F), rest = food.filter(x => !w.includes(x)), key = `${h}:${rest}`; if (rest.length && !seen.has(key)) { seen.add(key); Q.push([h, rest]); } } } assert(Q.length > 30);
});
test('duckling 2: three lines less, and not two. And taking a line away never makes a way shorter, on any net', () => {
  const L = M.snips(D.TWO, 0, 1, D.TWO.food); assert(L.length && L.every(s => s.length === 3)); const rnd = rng(8); for (let k = 0; k < 400; k++) { const G = some(7, .45, rnd), i = Math.floor(rnd() * G.edges.length); if (G.edges.length) for (let b = 1; b < 7; b++) assert(far(without(G, [i]), 0, b) >= far(G, 0, b)); }
  const ways = new Set(); for (const s of L) for (let k = 0; k <= 3; k++) ways.add(M.waddle(without(D.TWO, s.slice(0, k)), 0, 1).length - 1); assert(ways.size > 2, 'one sees it getting longer on the way there');
});
test('duckling 3: whatever somebody does, three steps are the most, although the net is wide enough for five', () => {
  const G = D.THREE, seen = new Set(), Q = [[G.you, G.it]]; let most = 0; assert.equal(far(G, G.you, G.it), 2); for (const [you, it] of Q) { if (seen.has(`${you},${it}`)) continue; seen.add(`${you},${it}`); for (const e of G.edges) if (e.includes(you)) { const to = e[0] === you ? e[1] : e[0]; most = Math.max(most, far(G, to, it)); const w = M.waddle(G, it, to); assert(far(G, to, w[1] ?? it) <= Math.max(1, far(G, you, it)), 'never further than before'); Q.push([to, w[1] ?? it]); } }
  assert.equal(most, 3); assert.equal(G.goal, most + 1); assert(Math.max(...Array.from({ length: G.n }, (_, i) => Math.max(...M.steps(G, i)))) >= G.goal + 1);
});

// ── the long one
test('it never lies on itself and never across nothing, and it grows only where there is a leaf', () => { const G = C.ONE; assert(M.lies(G, G.body)); assert.equal(M.crawl(G, [0, 5, 10], 5), null); assert.equal(M.crawl(G, [0, 5, 10], 14), null); assert.deepEqual(M.crawl(G, [0, 5, 10], 11), [5, 10, 11]); assert.deepEqual(M.crawl(G, [0, 5, 10], 11, true), [0, 5, 10, 11]); });
test('caterpillar 1: whoever follows the hand eats it all, and no faster way was overlooked by the drop', () => { const G = C.ONE; let L = G.body, left = [...G.leaves], k = 0; for (; left.length; k++) { assert(k < 40); const f = M.feast(G, L, left); L = M.crawl(G, f.back ? [...L].reverse() : L, f.to, left.includes(f.to)); assert(L); left = left.filter(x => x !== f.to); } assert.equal(L.length, G.body.length + G.leaves.length); assert(k <= 14, `${k} steps`); });
test('caterpillar 2: five never reach their own tail, however they lie, and six do. A board of squares has no odd ring', () => {
  const G = C.TWO, all = [...M.places(G)], close = n => all.filter(L => L.length === n && M.bites(G, L)).length; for (let n = 3; n <= G.n; n++) n % 2 ? assert.equal(close(n), 0, `${n}`) : assert(close(n) > 0, `${n}`); assert.equal(G.body.length, 5); assert.equal(G.leaves.length, 1); assert.equal(M.curl(G, G.body, []), null, 'not without eating'); assert(M.curl(G, G.body, G.leaves));
  for (const [a, b] of G.edges) assert.notEqual((a % 4 + Math.floor(a / 4)) % 2, (b % 4 + Math.floor(b / 4)) % 2, 'light to dark');
});
test('caterpillar 3: two trees have a bed and the third has none, and it is the smallest one like that', () => {
  assert.deepEqual(C.THREE.map(G => isTree(G)), [true, true, true]); assert.deepEqual(C.THREE.map(G => M.beds(G).length > 0), [true, true, false]); const [,, S] = C.THREE;
  const grow = function* (n) { if (n === 1) return void (yield []); for (const E of grow(n - 1)) for (let v = 0; v < n - 1; v++) yield [...E, [v, n - 1]]; }, shape = G => { const d = Array(G.n).fill(0); G.edges.forEach(([a, b]) => { d[a]++; d[b]++; }); return G.edges.map(([a, b]) => [d[a], d[b]].sort().join('')).sort().join(); }; // every tree grows dot by dot
  for (let n = 2; n <= 6; n++) for (const edges of grow(n)) assert(M.beds({ n, edges }).length, `${n}: ${JSON.stringify(edges)}`); let none = 0; for (const edges of grow(7)) if (!M.beds({ n: 7, edges }).length) { none++; assert.equal(shape({ n: 7, edges }), shape(S), 'there is only this one'); } assert(none > 0);
});

// ── the mouse
const ends = (G, from) => { const at = new Set(); let runs = 0; const go = (v, used) => { let on = false; G.edges.forEach(([a, b], i) => { if (!used.has(i) && (a === v || b === v)) { on = true; go(a === v ? b : a, new Set([...used, i])); } }); if (!on) { at.add(v); runs++; } }; go(from, new Set()); return { at: [...at], runs }; };
test('mouse 1: two odd dots, it begins at one, and every single run ends at the other', () => {
  for (const [k, G] of K.ONE.entries()) { const o = M.odd(G), to = o.find(i => i !== G.from); assert.equal(o.length, 2); assert(o.includes(G.from)); if (k < 2) { const E = ends(G, G.from); assert(E.runs > 9, 'there are many ways to run'); assert.deepEqual(E.at, [to], `net ${k}`); } const rnd = rng(k + 1); for (let i = 0; i < 2000; i++) { const r = M.scurry(G, G.from, rnd); assert.equal(r.dots.at(-1), to); assert.equal(new Set(r.lines).size, r.lines.length); } }
});
test('mouse 2: as it is it never gets home. two lines between odd dots, whichever, and it always does', () => {
  const G = K.TWO, o = M.odd(G); assert.equal(o.length, 4); assert(o.includes(G.home)); assert(!ends(G, G.home).at.includes(G.home)); for (const [[a, b], [c, d]] of [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]]) { const H = { n: G.n, edges: [...G.edges, [o[a], o[b]], [o[c], o[d]]] }, rnd = rng(a + b + c); assert.equal(M.odd(H).length, 0); for (let i = 0; i < 2000; i++) assert.equal(M.scurry(H, G.home, rnd).dots.at(-1), G.home); }
  for (const [a, b] of pairs(G.n)) assert(M.odd({ n: G.n, edges: [...G.edges, [a, b]] }).length, 'one line is not enough');
});
test('mouse 3: every detour is a ring, and sewn together they are one walk over every line', () => {
  const G = K.THREE; assert.equal(M.odd(G).length, 0); for (let s = 1; s < 300; s++) { const rnd = rng(s), used = new Set(); let walk = null, k = 0; while (used.size < G.edges.length) { assert(k++ < 12); const at = walk ? walk.dots.find(v => G.edges.some((e, i) => !used.has(i) && e.includes(v))) : G.home; assert(at !== undefined, 'there is always a dot to tap'); const r = M.scurry(G, at, rnd, used); assert.equal(r.dots.at(-1), at); r.lines.forEach(i => used.add(i)); walk = walk ? M.sew(walk, r) : r; } assert.equal(walk.lines.length, G.edges.length); assert.equal(new Set(walk.lines).size, G.edges.length); assert.equal(walk.dots[0], G.home); assert.equal(walk.dots.at(-1), G.home); walk.lines.forEach((i, j) => assert.deepEqual([...G.edges[i]].sort(), [walk.dots[j], walk.dots[j + 1]].sort())); }
});

// ── the bee
const flowers = (k, r) => Array.from({ length: k }, () => ({ x: r() * 300 - 150, y: r() * 200 - 100 })), at = P => P.map(([x, y]) => ({ x, y }));
test('undoing a crossing always makes the way shorter, and the shortest way has none', () => {
  const rnd = rng(12); for (let k = 0; k < 400; k++) { const P = flowers(4 + k % 5, rnd), R = P.map((_, i) => i); for (const x of M.knots(P, R)) { const Q = M.untie(R, x); assert.deepEqual([...Q].sort(), [...R].sort()); assert(M.round(P, Q) < M.round(P, R)); } if (P.length < 8) { const b = M.best(P); assert.equal(M.knots(P, b.R).length, 0); assert(Math.abs(M.round(P, b.R) - b.d) < 1e-6); } }
});
test('bee 1: whichever crossing goes first, it comes to an end soon', () => { const P = at(B.ONE.P); assert(M.knots(P, B.ONE.R).length); for (let s = 1; s < 200; s++) { const rnd = rng(s); let R = B.ONE.R, k = 0; for (let L; (L = M.knots(P, R)).length; k++) { assert(k < 9); R = M.untie(R, L[Math.floor(rnd() * L.length)]); } assert(k > 2, `${k}`); } });
test('bee 2: the shortest round meets the outer flowers in the order of the band, here and anywhere', () => {
  const turn = (A, B) => { const k = B.indexOf(A[0]), on = [...B.slice(k), ...B.slice(0, k)]; return A.join() === on.join() || A.join() === [on[0], ...on.slice(1).reverse()].join(); }, rnd = rng(21); for (const P of [at(B.TWO.P), ...Array.from({ length: 150 }, (_, k) => flowers(5 + k % 3, rnd))]) { const H = M.band(P); assert(turn(H, M.best(P).R.filter(v => H.includes(v)))); } assert.equal(B.TWO.P.length - M.band(at(B.TWO.P)).length, 3, 'three inside');
});
test('bee 3: every row is the two before it together', () => { let L = ['he']; const n = []; for (let k = 0; k < 12; k++) { n.push(L.length); L = M.parents(L); } assert.deepEqual(n.slice(0, 7), [1, 1, 2, 3, 5, 8, 13]); n.forEach((x, i) => { if (i > 1) assert.equal(x, n[i - 1] + n[i - 2]); }); });

// ── the dog
test('dog 1: whichever sticks it takes, there are always equally many, and never six', () => {
  const G = W.ONE, seen = new Map(), most = gone => { const key = [...gone].sort((a, b) => a - b).join(); if (seen.has(key)) return seen.get(key); const L = M.spare(G, gone), ends = new Set(L.length ? L.flatMap(i => [...most(new Set([...gone, i]))]) : [gone.size]); seen.set(key, ends); return ends; }; assert.deepEqual([...most(new Set())], [G.wish - 1]);
  const rnd = rng(31); for (let k = 0; k < 300; k++) { const H = some(8, .4, rnd), gone = new Set(); for (let L; (L = M.spare(H, gone)).length;) gone.add(L[Math.floor(rnd() * L.length)]); assert.equal(gone.size, H.edges.length - H.n + components(H).count); }
});
test('dog 2: the leash winds in only along the way it went, and all three bones are in reach', () => {
  const G = W.TWO; assert.deepEqual(M.pull([1, 2], 2), [1]); assert.deepEqual(M.pull([1, 2], 1), [1, 2, 1]); let at = G.home, L = [], B = [...G.bones], k = 0; for (; B.length || at !== G.home || L.length; k++) { assert(k < 30); const f = M.fetch(G, at, L, B, G.long, G.home); assert(G.edges[f.line].includes(at) && G.edges[f.line].includes(f.to)); L = M.pull(L, f.line); assert(L.length <= G.long); at = f.to; B = B.filter(b => b !== at); } assert.equal(k, 16);
  const ring = []; let v = 1; for (const to of [2, 3, 4, 5, 6, 1]) { const i = G.edges.findIndex(e => e.includes(v) && e.includes(to)); ring.push(i); v = to; } assert.equal(ring.reduce(M.pull, []).length, 6, 'once round the tree, and nothing has wound in'); assert.equal([...ring, ...[...ring].reverse()].reduce(M.pull, []).length, 0);
});
test('dog 3: a line more closes one loop, and without any of its lines it is a tree again. In four throws it is the other one', () => {
  const T = W.THREE, key = e => [...e].sort().join(), want = new Set(T.want.map(key)); assert(isTree(T) && isTree({ n: T.n, edges: T.want })); assert.equal(T.edges.filter(e => !want.has(key(e))).length, 4); const rnd = rng(41); for (let s = 0; s < 120; s++) { let E = [...T.edges], k = 0; while (E.some(e => !want.has(key(e)))) { assert(k++ < 5); const L = T.want.filter(w => !E.some(e => key(e) === key(w))), e = L[Math.floor(rnd() * L.length)], ring = M.loop({ n: T.n, edges: E }, ...e); for (const i of ring) assert(isTree({ n: T.n, edges: [...E.filter((_, j) => j !== i), e] })); const out = ring.filter(i => !want.has(key(E[i]))); assert(out.length, 'one of the loop is always wrong'); const i = out[Math.floor(rnd() * out.length)]; E = [...E.filter((_, j) => j !== i), e]; } assert.equal(k, 4); }
});

// ── the octopus
test('octopus 1: eight lines for nine, and nobody further than two: that is only the star', () => { /* numbered level by level, so the one it hangs on never goes back: every tree can be written like that */ let all = 0; const grow = (n, E) => { if (n === 9) { const G = { n, edges: E }, d = Math.max(...Array.from({ length: n }, (_, v) => Math.max(...bfs(G, v).dist))); all++; assert.equal(d <= 2, degrees(G).includes(8)); return; } for (let v = E.at(-1)?.[0] ?? 0; v < n; v++) grow(n + 1, [...E, [v, n]]); }; grow(1, []); assert.equal(all, 1430); });
test('octopus 2: one best way each, one less is not enough, and the busiest dot is not in the second one', () => { for (const G of O.TWO) { const L = M.grips(G); assert.equal(L.length, 1); assert.equal(L[0].length, G.few); assert(M.held(G, L[0]).every(x => x > 0)); } const G = O.TWO[1], d = degrees(G), top = Math.max(...d); for (const v of M.grips(G)[0]) assert(d[v] < top); });
test('octopus 3: nine in a ring and the cube can do it, eight in a ring can not, however many there are', () => { assert.deepEqual(O.THREE.map(G => M.grips(G, true).length), [3, 4, 0]); for (const G of O.THREE.slice(0, 2)) for (const L of M.grips(G, true)) { assert.equal(L.length, G.few); assert(M.held(G, L).every(x => x === 1)); } for (let n = 3; n < 13; n++) assert.equal(M.grips({ n, edges: Array.from({ length: n }, (_, i) => [i, (i + 1) % n]) }, true).length > 0, n % 3 === 0, `${n}`); });

// ── and the rooms
function open(room) {
  let soon = []; const own = { t: 0, s: 1, speed: 1, tall: false, hw: 600, hh: 340, pal: { hues: ['#f00'] }, won: 0, said: [], scene: { won: false }, say(s) { own.said.push(s); }, win({ say }) { own.won++; own.scene.won = true; own.said.push(say); }, unit: () => 'bell', place: (u, v) => ({ x: u * 542, y: v * 282 }), inside: p => p, after: (sec, f) => soon.push({ at: own.t + sec, f }), wait: sec => new Promise(f => own.after(sec, f)), tween(o, to, sec = .5) { Object.assign(o, to); return own.wait(sec); }, newStage: o => own.stage = new Stage(g, o) }, g = new Proxy(own, { get: (o, k) => k in o ? o[k] : any }), L = room(g);
  const tick = async sec => { for (const end = own.t + sec; own.t < end;) { own.t += 1 / 30; const due = soon.filter(j => j.at <= own.t); soon = soon.filter(j => j.at > own.t); for (const j of due) j.f(); own.stage.update(1 / 30); L.update?.(1 / 30); await null; } }, at = q => typeof q === 'function' ? q() : { x: q.x, y: q.y };
  const touch = async (from, to) => { const a = at(from), S = own.stage; if (L.down?.(a) !== true) S.down(a); if (to) for (let i = 1; i <= 6; i++) { const b = at(to), p = { x: a.x + (b.x - a.x) * i / 6, y: a.y + (b.y - a.y) * i / 6 }; if (L.move?.(p) !== true) S.move(p); } const e = to ? at(to) : a; if (L.up?.(e) !== true) S.up(e); await tick(.1); };
  return { g, L, tick, touch };
}
test('whoever does only what the hand shows gets through every room, or to the bell where that is the answer', async () => {
  for (const { id } of CREW) for (const [i, room] of worlds[id].rooms.entries()) { const { g, L, tick, touch } = open(room); let rung = false, k = 0; for (; k < 60 && !g.won && !rung; k++) { const [h] = L.hint(); if (!h) { await tick(.5); continue; } if (h.from === 'bell') { rung = true; break; } await touch(h.from, h.to); await tick(1.2); } if (rung) { assert.equal(L.nope.truth, true, `${id}-${i + 1}`); const P = L.nope.proof(); for (let n = 0; n < 12; n++) await tick(1); await P; assert(L.nope.after.say); } else assert.equal(g.won, 1, `${id}-${i + 1}: ${k} touches, ${g.said.at(-1)}`); assert.equal(!!L.nope, rung, `${id}-${i + 1}`); }
});
test('what they say sounds like the rest of the game', () => {
  for (const { id, name } of CREW) { const w = worlds[id]; assert(PETS[id] && LOOKS.some(l => l.kind === 'pet' && l.id === id && l.name === name), id); assert.equal(w.rooms.length, 3); assert.equal(NOTES[id].length, 3); assert.equal(w.bells ?? 0, w.rooms.filter(r => open(r).L.nope).length, `${id}: as many bells in the cabinet as there are to ring`); for (const s of [w.thanks, ...w.words.map(x => x.say), ...w.rooms.flatMap(r => String(r).match(/g\.say\('[^']+'\)|say: '[^']+'/g) ?? []).map(s => s.slice(s.indexOf("'") + 1, s.lastIndexOf("'")))]) { assert.equal(s, s.toLowerCase()); assert.doesNotMatch(s, /!|—/); assert.match(s, /[.?]$/, s); assert(s.length <= 78, s); } for (const x of w.words) assert(String(w.rooms).includes(`'${x.id}'`), `nobody ever finds “${x.id}”`); }
  const all = Object.values(worlds).flatMap(w => (w.words ?? []).map(x => x.id)); assert.equal(new Set(all).size, all.length);
});
test('the next room is the first one that is new, and the album knows with whom one has played', () => { save.done = {}; save.look.pet = null; assert.deepEqual(friends(), []); assert.equal(turn('mouse'), 0); save.done.mouse = [true]; assert.equal(turn('mouse'), 1); assert.deepEqual(friends().map(a => a.id), ['mouse']); save.look.pet = 'duckling'; assert.deepEqual(friends().map(a => a.id), ['duckling', 'mouse']); save.done.mouse = [true, true, true]; assert.equal(turn('mouse'), 0); save.done = {}; save.look.pet = null; });
