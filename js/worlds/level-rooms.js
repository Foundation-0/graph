// The rooms behind a level somebody made. One for each thing there is to do (GOALS in levels.js), built from the parts its world is built from: Euler's trail, the postman's round, gloves, pots, strings.
// The bell hangs in every room where something could be impossible, also where it is not. Otherwise it would give the answer away.
import { clamp } from '../util.js';
import { PAPER } from '../ink.js';
import * as G from '../graph.js';
import * as M from './playground-maths.js';
import { GOALS, crowded, know, onward, par, place, read } from './levels.js';
import { Arms } from './hands-arms.js';
import { SKIN, count, hooks as armed, party } from './hands.js';
import { SIX, hooks as potted, studio } from './paint.js';
import { scramble, untangle } from './tangle.js';
import { house, round } from './visits.js';
import { trail } from './walk.js';

const centre = (g, id) => { const b = document.getElementById(id).getBoundingClientRect(); return g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }); };
const sheet = (g, rim = 58) => ({ x: 0, y: 0, w: 2 * (g.hw - rim), h: 2 * (g.hh - rim) }), waving = g => sheet(g, 92), /* arms are long */ beside = g => g.tall ? { x: 0, y: -58, w: 2 * (g.hw - 58), h: 2 * (g.hh - 116) } : { x: 62, y: 0, w: 2 * (g.hw - 120), h: 2 * (g.hh - 58) }; // the whole of it, or what the pots leave free
// Everybody takes their place, on this screen and on the next one.
function lay(g, S, X, { box = sheet, at = () => place(X.dots, box(g)), most = 40, colour = d => g.pal.hues[d.seed % g.pal.hues.length], line = () => ({}) } = {}) {
  const P = at(), r = clamp(crowded(P) * .36, 15, most), N = P.map((p, i) => S.node({ ...p, i, r, seed: X.dots[i].seed || 1, color: colour(X.dots[i], i), spot: () => at()[i], sx: p.x, sy: p.y })); X.edges.forEach(([a, b], i) => S.edge(N[a], N[b], { i, w: clamp(r * .25, 5, 9), ...X.dir[i] ? { arrow: true } : {}, ...line(i) })); return N;
}
const start = (S, begin) => ({ both: true, down: p => { const n = !S.locked && !S.walker && S.hitNode(p); if (n) begin(n); } }); // drawing it in one go works too: the finger may start on a dot

const ROOMS = {
  walk(g, X, K) {
    const S = g.newStage({ walk: true, move: false }), N = lay(g, S, X, { most: 34 }), st = trail(g, S, { onDone: () => g.win({ say: 'every line, once.' }), onStuck: (_, k) => g.say(k === 1 ? 'one line left behind. begin somewhere else?' : `${k} lines left behind. begin somewhere else?`) });
    return { S, N, ...st.touch, hint() {
      if (!S.walker) return [{ from: N[K.walk.dots[0]] }]; if (st.spent.size === S.edges.length) return []; /* on the last line already */ const at = S.walkerAt, w = onward(X, N.indexOf(at), new Set([...st.spent].map(e => e.i))); if (!w) return [{ from: centre(g, 'b-again') }];
      return w.lines.slice(0, 3).map((l, i) => ({ from: S.at(S.edges[l], .04, N[w.dots[i]]), to: S.at(S.edges[l], .98, N[w.dots[i]]) })); } };
  },
  visits(g, X, K) {
    const S = g.newStage({ walk: true, move: false }), N = lay(g, S, X), ix = n => N.indexOf(n), st = round(g, S, { onDone: () => g.win({ say: 'everybody has been visited.' }), onDead: () => g.say(st.path.length < 2 ? 'no way out of here. begin somewhere else.' : 'dead end. step back the way you came.') });
    S.on.drawNode = (c, n) => house(c, n, g.t, g.pointer); S.on.tap = n => { if (!S.walker) st.begin(n); };
    return { S, N, ...start(S, st.begin), hint() {
      if (!S.walker) return [{ from: N[K.path?.[0] ?? 0] }]; if (st.path.length === N.length) return []; const p = st.path.map(ix), k = p.length, w = (K.path ? [K.path, [...K.path].reverse()] : []).find(q => p.every((v, i) => q[i] === v)) ?? G.hamilton(X, { prefix: p, limit: 1e5 }); if (w) return w.slice(k, k + 2).map((v, i) => ({ from: N[w[k - 1 + i]], to: N[v] }));
      return [k > 1 ? { from: N[p[k - 1]], to: N[p[k - 2]] } : { from: centre(g, 'b-again') }]; } };
  },
  hands(g, X) {
    const S = g.newStage(), N = lay(g, S, { ...X, edges: [] }, { box: waving, most: 44, colour: (_, i) => SKIN[i % SKIN.length] }), A = new Arms(g, S, { len: 30 }), deg = G.degrees(X); N.forEach((n, i) => A.grow(n, deg[i], .2 + i * .08));
    const st = party(g, S, A, { onFull() { count(g, S); g.win({ say: `${X.edges.length} grips, ${2 * X.edges.length} hands.` }); }, onStuck: k => g.say(k === 1 ? 'nobody left to hold. tap a grip to let go.' : 'who has the most hands? start there.') }); return { S, N, ...armed(A, { hint: () => st.hint() }) };
  },
  trees(g, X) {
    const S = g.newStage({ cut: true, physics: { home: 55, spring: 16, damp: 6.5 } }), N = lay(g, S, X, { line: () => ({ w: 9 }) }), pieces = L => G.components(S.graph(L)).count, was = pieces(); let hurt = 0;
    S.on.cut = e => { if (pieces(x => x !== e) === was) return true; S.shake(e.a); S.shake(e.b); g.sound.no(); g.say(hurt++ ? 'not on any loop. somebody hangs on it.' : 'then somebody would be all alone.'); return false; };
    S.on.wasCut = () => { if (!G.hasCycle(S.graph())) { S.locked = true; g.win({ say: `${S.edges.length} lines, and everybody is still there.` }); } };
    return { S, N, hint: () => { const B = new Set(G.bridges(S.graph())), e = S.edges.find((_, i) => !B.has(i)); return e ? [{ from: () => S.at(e, .5) }] : []; } };
  },
  tangle(g, X) {
    const S = g.newStage({ physics: 'free' }), drawn = place(X.dots, sheet(g)); let at; if (G.crossings(X, drawn).length) at = () => place(X.dots, sheet(g)); // drawn with knots in it already? then these are the knots
    else { let P = null; for (let k = 1; k < 6 && !P; k++) { const Q = scramble({ n: X.n, flat: X.dots, edges: X.edges }, Math.min(12, X.edges.length), k * 3); if (G.crossings(X, Q.map(([x, y]) => ({ x: x * 400, y: y * 400 }))).length) P = Q; } at = P ? () => P.map(([u, v]) => g.place(u, v)) : () => drawn; }
    const N = lay(g, S, X, { at, most: 34, line: i => ({ color: ['#ffe14d', PAPER][i % 2] }) }), st = untangle(g, S, () => M.done(M.flatten(X, 2 * g.hw, 2 * g.hh)), () => g.win({ say: 'flat. it was flat all along.' })); return { S, N, update: st.update, over: st.over, hint: st.hint };
  },
  paint(g, X, K) {
    const S = g.newStage(), D = lay(g, S, X, { box: beside, most: 42 }), n = K.pots, gap = Math.min(116, (g.tall ? g.hw * 2 - 70 : g.hh * 2 - 90) / n), where = i => g.tall ? { x: (i - (n - 1) / 2) * gap, y: g.hh - 48 } : { x: -g.hw + 52, y: (i - (n - 1) / 2) * gap };
    const st = studio(g, S, D, { paints: SIX.slice(0, n), potR: Math.min(44, gap * .4), where, changed() { if (st.done()) g.win({ say: `${new Set(D.map(d => d.k)).size} colours, and nobody quarrels.` }); } }); return { S, N: D, ...potted(st) };
  },
};
// Why the bell was right, on the drawing itself.
const some = (k, one) => k === 1 ? `one ${one}` : `${k} ${one}s`;
const PROOF = {
  walk: K => ({ show: K.bad, glyph: true, say: K.why === 'apart' ? 'it is in pieces, and a walk cannot jump.' : K.why === 'arrows' ? 'the arrows do not let anybody through.' : `${some(K.bad.length, 'dot')} with an odd number of lines. a walk can live with two.` }),
  visits: K => K.gap?.cut.length ? { show: K.gap.cut, say: `without ${K.gap.cut.length === 1 ? 'this one' : `these ${K.gap.cut.length}`} it falls into ${K.gap.pieces} pieces. too many.` } : K.gap ? { show: [], say: 'it is in pieces, and a walk cannot jump.' } : { show: [], say: 'every way has been tried. none of them works.' },
  tangle: K => ({ show: K.knot.posts, lines: K.knot.lines, say: K.knot.kind === 'five' ? 'five in there all want each other. that never lies flat.' : 'three want the same three. that never lies flat.' }),
  paint: K => ({ show: [], say: `it takes ${K.few} colours. there are only ${K.pots} pots.` }),
};
export const room = L => g => {
  const X = read(L), K = know(L.goal, X, L.pots), R = ROOMS[L.goal](g, X, K), no = K.truth === false; g.say(GOALS[L.goal].ask); const out = { ...R, par: par(L.goal, X, K) }; if (!PROOF[L.goal] || K.truth === null) return out; /* nobody can tell? then no bell either */ if (no) out.hint = () => [{ from: centre(g, 'b-nope') }];
  const why = no && PROOF[L.goal](K); out.nope = { truth: no, tease: 'it can be done. promise.', after: { say: why.say }, async proof() {
    const { S, N } = R, on = new Set(why.lines ?? []), deg = G.degrees(X); S.nodes.forEach(n => { n.mood = 'calm'; }); if (why.lines) S.edges.forEach(e => { const hot = on.has(e.i); e.color = hot ? '#e2263f' : PAPER; e.alpha = hot ? 1 : .35; }); g.say(why.say);
    for (const [k, v] of why.show.entries()) { await g.wait(Math.min(.3, 2 / why.show.length)); const n = N[v]; n.mood = 'wow'; if (why.glyph) n.glyph = deg[v]; S.hop(n, 320); S.boop(n, 1.4); g.sound.note(k + 2, .25); } await g.wait(1.4);
  } }; return out;
};
