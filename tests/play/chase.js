import { playWorld } from './lib.js';
import assert from 'node:assert';
import * as G from '../../js/graph.js';
import * as M from '../../js/deep/chase-maths.js';
import { SHEETS } from '../../js/deep/chase-paper.js';
import { TREE } from '../../js/deep/chase.js';
import { shuffle, rng } from '../../js/util.js';
// ── first the mathematics, all of it, by going through every position there is
{
  const sure = (g, k) => !M.solve(g, k).never, tree = { n: 13, edges: TREE.edges }, pet = G.make.petersen(), dod = G.make.dodecahedron();
  assert(G.isTree(tree) && sure(tree, 1)); for (let n = 3; n < 13; n++) { assert.equal(sure(G.make.cycle(n), 1), n < 4); assert(sure(G.make.cycle(n), 2)); }
  for (const [w, h] of [[6, 4], [4, 6]]) { assert(!sure(G.make.grid(w, h), 1)); assert(sure(G.make.grid(w, h), 2)); }
  assert(!sure(pet, 2) && sure(pet, 3) && G.planar(dod) && !sure(dod, 2) && sure(dod, 3));
  const P = M.solve(pet, 2); for (const H of P.packs) for (let r = 0; r < 10; r++) if (!H.includes(r)) assert(P.exits(H, r).length > 0, 'no way out'); // two hounds, three ways: always one
  { const R = M.solve(G.make.cycle(8), 1); for (let h = 0; h < 8; h++) for (const d of [-1, 0, 1]) assert.equal(R.flee([(h + d + 8) % 8], (h + 4) % 8), (h + d + 12) % 8); } // it stands right across from you
  // the same answers from somebody slower who does not use bits
  for (const g of [tree, G.make.cycle(5), G.make.grid(3, 3), pet, ...SHEETS]) { const N = G.adj(g).map((l, v) => [v, ...l.map(e => e.to)]), W = new Map(), S = M.solve(g, 1); for (let h = 0; h < g.n; h++) W.set(h + ',' + h, 0); for (let t = 1, more = true; more; t++) { more = false; const add = []; for (let h = 0; h < g.n; h++) for (let r = 0; r < g.n; r++) if (!W.has(h + ',' + r) && N[h].some(x => x === r || N[r].every(q => W.has(x + ',' + q)))) add.push(h + ',' + r); for (const k of add) { W.set(k, t); more = true; } } for (let h = 0; h < g.n; h++) for (let r = 0; r < g.n; r++) assert.equal(S.time([h], r), W.get(h + ',' + r) ?? Infinity); assert.equal(!S.never, M.foldAll(N).left.length === 1); }
  // one hound is enough exactly when it folds to a dot: every kind of small random graph; and the order of folding never matters
  for (let s = 0; s < 400; s++) { const g = G.make.random(4 + s % 6, .3 + s % 5 * .12, s); if (!G.isConnected(g)) continue; const N = G.adj(g).map((l, v) => [v, ...l.map(e => e.to)]), R = rng(s), a = M.foldAll(N), b = M.foldAll(N, new Set(), L => shuffle(L, R)[0]); assert.equal(a.left.length, b.left.length); assert.equal(a.left.length === 1, sure(g, 1)); }
  assert.equal(M.foldAll(SHEETS[0].N).left.length, 1); assert.deepEqual(M.foldAll(SHEETS[1].N).left, SHEETS[1].ring);
  for (let s = 0; s < 200; s++) { const R = rng(s), { N } = SHEETS[0], { folds } = M.foldAll(N, new Set(), L => shuffle(L, R)[0]), { F, walk } = M.shadowplay(N, folds); let h = F[folds.length][walk[0]]; for (let k = 1; k < walk.length; k++) { assert(N[walk[k - 1]].includes(walk[k])); const to = F[folds.length - k][walk[k]]; assert(N[h].includes(to), 'the hound cannot follow'); h = to; } assert.equal(h, walk[walk.length - 1]); assert(walk.length > 5); }
  console.log('ok   chase, on paper');
}
const wide = p => p.page.viewportSize().width, D = p => p.until(() => dot.world.level.hunt && !dot.world.level.hunt.busy || dot.world.won, null, 30000);
// Play as well as it can be played: ask the room what a perfect pack would do.
const best = async (p, shots = '') => { for (let k = 0; k < 60; k++) { await D(p); if (await p.eval(() => dot.world.won || dot.world.level.hunt.over)) return; const v = await p.eval(() => { const X = dot.world.level.hunt, T = X.M.close(X.H, X.r, X.moved), h = X.hint()[0], n = h.to ?? h.from; return dot.g.stage.nodes.indexOf(n); }); await p.tap((i, S) => S.nodes[i], v); if (shots && k === 2) { await p.wait(700); await p.shot(shots); } } };
await playWorld('chase', {
  async 1(p) { await best(p, `chase-1-${wide(p)}-m`); },
  async 2(p) { for (const v of [0, 1, 2, 1]) { await p.tap((i, S) => S.nodes[i], v); await D(p); } await p.shot(`chase-2-${wide(p)}-m`); await p.bell(); for (let i = 0; i < 12; i++) { await p.wait(900); await p.shot(`chase-2-${wide(p)}-p${i}`); } },
  async 3(p) { await best(p, `chase-3-${wide(p)}-m`); },
  async 4(p) { const w = wide(p);
    if (!process.env.TOUCHES) { // first be eaten, twice
      for (let k = 0; k < 2; k++) for (let i = 0; i < 40; i++) { await D(p); const v = await p.eval(() => { const X = dot.world.level.hunt, L = X.M.N[X.r].filter(v => !X.H.includes(v)), S = X.M.exits(X.H, X.r); return L.find(v => !S.includes(v)) ?? S[0]; }); const n = await p.eval(() => dot.world.level.hunt.turns); await p.tap((i, S) => S.nodes[i], v); await p.wait(900); if (await p.eval(() => dot.world.level.hunt.over)) { await p.wait(500); await p.shot(`chase-4-${w}-eaten${k}`); break; } }
      if (await p.eval(() => dot.world.won)) throw Error('won by being eaten'); }
    for (let k = 0; k < 30; k++) { await D(p); if (await p.eval(() => dot.world.level.dawn.n >= 11)) break; const v = await p.eval(() => dot.world.level.hunt.wise()); await p.tap((i, S) => S.nodes[i], v); await p.wait(60); }
    await p.shot(`chase-4-${w}-late`); await p.tap((_, S) => S.nodes[dot.world.level.hunt.wise()]); for (let i = 0; i < 12; i++) { await p.wait(800); await p.shot(`chase-4-${w}-p${i}`); } await best(p); },
  async 5(p) { const w = wide(p), fold = async () => { for (let k = 0; k < 20; k++) { await p.until(() => { const O = dot.world.level.paper; return !O.st.busy; }); const v = await p.eval(() => { const O = dot.world.level.paper, h = O.hint(); return h ? O.N.indexOf(h[0].from) : -1; }); if (v < 0) return; const last = await p.eval(() => { const O = dot.world.level.paper; return O.D.n - O.st.gone.size === 2; }); await p.tap((i, S) => S.nodes[i], v); if (k === 4) await p.shot(`chase-5-${w}-m`); if (last) return; } };
    await p.until(() => !dot.world.level.paper.st.busy); if (!process.env.TOUCHES) await p.tap((_, S) => S.nodes[2]); await p.wait(150); await p.shot(`chase-5-${w}-no`); await fold(); for (let i = 0; i < 9; i++) { await p.wait(900); await p.shot(`chase-5-${w}-s${i}`); }
    await p.until(() => dot.world.level.nope.truth && !dot.world.level.paper.st.busy, null, 30000); await p.shot(`chase-5-${w}-two`); await fold(); await p.wait(600); await p.shot(`chase-5-${w}-stuck`); await p.bell(); for (let i = 0; i < 8; i++) { await p.wait(900); await p.shot(`chase-5-${w}-p${i}`); } },
  async 6(p) { await best(p, `chase-6-${wide(p)}-m`); for (let i = 0; i < 7; i++) { await p.wait(900); await p.shot(`chase-6-${wide(p)}-s${i}`); } },
});
