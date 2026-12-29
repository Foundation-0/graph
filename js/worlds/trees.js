// Trees: just enough lines to hold everyone together, and not one more.
import { TAU, clamp, dist, ease, hash, lerp, rng } from '../util.js';
import { INK, PAPER, blob, boil, eye, print, rope, smooth, text } from '../ink.js';
import { critter, hero } from '../critter.js';
import * as G from '../graph.js';
import { bridgeMini, cutDotMini, weakRoom } from './trees-weak.js';

const pal = { ground: '#86d63f', shade: ['#7acb35', '#93e04d', '#70bd2d'], hues: ['#ff4f9a', '#fffdf6', '#7a45e0', '#ffd400', '#ff5136'] };
const MANY = ['#ff4f9a', '#ffd400', '#7a45e0', '#ff5136', '#7ed9ff', '#fffdf6', '#3f6bff', '#ff9326', '#e8b6ff', '#00b8a9', '#ffb0a3', '#c23bd1'];
const BARK = '#b8672e', LEAF = '#1f9a4c', RED = '#ff5136';

// ── things that grow
function leaf(c, x, y, len, a, { fill = LEAF, lw = 2.6, rib = true } = {}) {
  c.save(); c.translate(x, y); c.rotate(a); const P = new Path2D(`M0 0C${len * .2} ${-len * .5} ${len * .75} ${-len * .42} ${len} 0C${len * .75} ${len * .42} ${len * .2} ${len * .5} 0 0Z`);
  print(c, P, { fill, lw, off: 1 }); if (rib) { c.lineWidth = lw * .6; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * .62, 0); c.stroke(); } c.restore();
}
// Leaves along a line. k: 0 bare … 1 grown.
function sprout(c, S, e, k, t) {
  if (k <= 0) return; const P = S.pts(e), a = P[0], b = P[12], L = dist(a, b), q = Math.atan2(b.y - a.y, b.x - a.x), free = L - e.a.r - e.b.r, n = Math.max(1, Math.floor(free / 34));
  for (let i = 0; i < n; i++) { const f = clamp(k * (n + 1) - i); if (f <= 0) continue; const s = (e.a.r + (i + .5) / n * free) / L, m = S.at(e, s), side = i % 2 ? 1 : -1; leaf(c, m.x, m.y, (21 + 5 * hash(e.seed, i)) * ease.back(f), q + side * (1.05 + Math.sin(t * 2 + i + e.seed) * .12)); }
}
function bird(c, x, y, s, t, { fill = '#3f6bff', dir = 1, flap = 0, look } = {}) {
  c.save(); c.translate(x, y); c.scale(s * dir, s); c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-3, 14); c.lineTo(-5, 24); c.moveTo(5, 14); c.lineTo(6, 24); c.stroke();
  print(c, new Path2D('M-14 2L-32 -7L-27 7Z'), { fill, lw: 3, off: 0 });
  print(c, blob(0, 0, 17, { seed: 3, n: 14, sx: 1.06 }), { fill, lw: 3.2, off: 1.5 });
  print(c, new Path2D('M15 -8L31 -3L15 3Z'), { fill: '#ffd400', lw: 2.8, off: 0 });
  c.save(); c.translate(-3, 1); c.rotate(flap ? Math.sin(t * 16) * 1.1 - .5 : Math.sin(t * 3) * .1); print(c, new Path2D('M3 -4C-4 -8 -18 -5 -22 5C-12 10 0 8 3 -4Z'), { fill: PAPER, lw: 2.8, off: 0 }); c.restore();
  eye(c, 7, -6, 5.6, look ?? { x: 1, y: Math.sin(t) }, (t + x) % 3.7 < .12 ? 1 : 0); c.restore();
}
const crown = (c, x, y, r) => print(c, new Path2D(`M${x - r} ${y}L${x - r * 1.1} ${y - r * 1.1}L${x - r * .45} ${y - r * .55}L${x} ${y - r * 1.35}L${x + r * .45} ${y - r * .55}L${x + r * 1.1} ${y - r * 1.1}L${x + r} ${y}Z`), { fill: '#ffd400', lw: 3.5, off: 2 });
// A tree as a tiny picture. P: points, E: pairs.
function twig(c, P, E, { r = 7, w = 5, colors = MANY, line = PAPER, edge = 2.5, lw = 2.4, k = 1 } = {}) {
  c.lineCap = 'round'; for (const [q, W] of [[INK, w + edge * 2], [line, w]]) { c.strokeStyle = q; c.lineWidth = W; c.beginPath(); for (const [a, b] of E) { c.moveTo(P[a].x, P[a].y); c.lineTo(lerp(P[a].x, P[b].x, k), lerp(P[a].y, P[b].y, k)); } c.stroke(); }
  c.strokeStyle = INK; c.lineWidth = lw; P.forEach((p, i) => { c.fillStyle = colors[i]; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.stroke(); });
}
// Every tree on n numbered dots has an address of n-2 digits, and every address has a tree.
// (Pull off the smallest leaf, write down who held it, repeat.)
export function fromCode(code) {
  const n = code.length + 2, d = Array(n).fill(1), E = []; code.forEach(x => d[x]++);
  for (const x of code) { const l = d.indexOf(1); E.push([l, x]); d[l]--; d[x]--; } const a = d.indexOf(1); E.push([a, d.indexOf(1, a + 1)]); return E;
}
export function toCode(n, E) {
  const L = E.map(e => e.slice(0, 2)), out = []; while (out.length < n - 2) { const d = G.degrees({ n, edges: L }), l = d.indexOf(1), i = L.findIndex(e => e.includes(l)), [a, b] = L[i]; out.push(a === l ? b : a); L.splice(i, 1); } return out;
}
const across = (S, e) => () => { const m = S.at(e, .5), L = dist(e.a, e.b) || 1, x = -(e.b.y - e.a.y) / L * 46, y = (e.b.x - e.a.x) / L * 46; return { a: { x: m.x - x, y: m.y - y }, b: { x: m.x + x, y: m.y + y } }; };
const loose = g1 => g1.edges.findIndex((_, i) => G.isConnected({ n: g1.n, edges: g1.edges.filter((__, j) => j !== i) })); // a line that can go
const hue = (S, own) => { const { comp } = G.components(S.graph(e => e.on)); S.nodes.forEach((x, i) => { const q = own[comp.indexOf(comp[i])]; if (x.color !== q) { x.color = q; S.boop(x); } }); };

// ── room 5: silk, and what it costs
const WEB = [
  { P: [[.06, -.82], [-.33, -.74], [-.16, .07], [.54, .99], [-.62, .98], [-.52, .21], [-1, .12], [.33, -.22]], W: [[2, 5, 2], [0, 1, 3], [0, 7, 4], [4, 5, 4], [5, 6, 4], [1, 2, 5], [2, 7, 5], [1, 5, 6], [4, 6, 7], [2, 4, 8], [1, 7, 8], [1, 6, 10], [2, 3, 11]] },
  { P: [[-.12, -.58], [-.64, .18], [-.95, .35], [.49, -.56], [-.24, .5], [-.57, .69], [-.57, -.41], [.59, .87], [-.89, -.81], [.24, -.94], [.36, .08], [-.04, -.07]], W: [[1, 5, 1], [0, 11, 1], [1, 2, 2], [3, 9, 2], [4, 5, 2], [1, 6, 2], [6, 8, 3], [4, 11, 3], [3, 10, 3], [10, 11, 3], [0, 9, 3], [2, 5, 3], [1, 4, 3], [0, 6, 4], [6, 11, 6], [9, 11, 6], [9, 10, 6], [4, 6, 7], [1, 8, 7], [4, 10, 7], [2, 8, 8], [0, 8, 9], [3, 7, 10], [4, 7, 11]] },
];
function spider(c, x, y, r, t, { num, mood = 'calm', look } = {}) {
  c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 5;
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -.75 + i * .5 + Math.sin(t * 2.4 + i * 1.7 + k) * .07, R = 40 + r * .3; c.beginPath(); c.moveTo(x + k * r * .5, y + i * 5); c.lineTo(x + k * (r * .75 + R * Math.cos(a) * .75), y + Math.sin(a) * R - 16); c.lineTo(x + k * (r * .75 + R * Math.cos(a) * 1.12), y + Math.sin(a) * R + 22); c.stroke(); }
  print(c, blob(x, y, r, { seed: 6, shape: 'blob', n: 24 }), { fill: num < 0 ? '#b79cff' : '#7a45e0', lw: 4.5 });
  text(c, num, x, y - 1, clamp(r * 1.05, 26, 60), { color: num < 0 ? '#ffe0da' : PAPER, weight: 800, outline: num < 0 ? RED : undefined });
  critter(c, { x, y: y + r + 13, r: 23, color: '#7a45e0', seed: 2, shape: 'dot', mood }, t, { look });
}

export default {
  pal, scale: [0, 2, 4, 5, 7, 9], root: 48,
  backdrop(ctx, F, t) { // a forest that has only heard about forests: hands, lollipops, and one tree the wrong way up
    const R = Math.min(F.w, F.h), base = F.y + F.h, trunk = (x, y, h, w, up) => { ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * .3, y - h * up * .5, x - w * .4, y - h * up); ctx.lineTo(x + w * .4, y - h * up); ctx.quadraticCurveTo(x + w * .3, y - h * up * .5, x + w, y); ctx.fill(); };
    const amp = boil.amp; boil.amp = 0; ctx.fillStyle = '#7acb35'; trunk(F.x + F.w * .13, base, R * .6, R * .07, 1); ctx.fill(blob(F.x + F.w * .13, base - R * .72, R * .27, { shape: 'flower', n: 44, rot: t * .03 }));
    ctx.fillStyle = '#93e04d'; trunk(F.x + F.w * .84, F.y, R * .5, R * .08, -1); ctx.fill(blob(F.x + F.w * .84, F.y + R * .62, R * .3, { shape: 'cloud', n: 44, rot: -t * .025 }));
    ctx.fillStyle = '#7acb35'; ctx.fill(blob(F.x + F.w * .6, base + R * .32, R * .6, { sx: 1.7, n: 30 }));
    ctx.strokeStyle = '#70bd2d'; ctx.lineCap = 'round'; ctx.lineWidth = R * .02; const x0 = F.x + F.w * .46, y0 = base - R * .2, grow = (x, y, a, l, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; ctx.moveTo(x, y); ctx.lineTo(X, Y); if (d) for (const k of [-.5, .42]) grow(X, Y, a + k + Math.sin(t * .4 + d) * .05, l * .72, d - 1); }; ctx.beginPath(); grow(x0, y0, -TAU / 4, R * .13, 3); ctx.stroke(); boil.amp = amp;
  },
  face(ctx, t) { // a trunk, two arms, five heads
    const s = Math.sin(t * 1.6) * 3, P = [[0, 92], [0, 30], [-36, -4], [34, 4], [-58, -38], [-14, -48], [22, -40], [62, -26]].map(([x, y], i) => ({ x: x + (i > 1 ? s * (1 - y / 60) : 0), y })), E = [[0, 1], [1, 2], [1, 3], [2, 4], [2, 5], [3, 6], [3, 7]];
    for (const [q, w] of [[INK, 25], [BARK, 14]]) { ctx.strokeStyle = q; ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.beginPath(); for (const [a, b] of E) { ctx.moveTo(P[a].x, P[a].y); ctx.lineTo(P[b].x, P[b].y); } ctx.stroke(); }
    [4, 5, 6, 7].forEach((k, i) => critter(ctx, { ...P[k], r: 20, color: ['#ff4f9a', '#ffd400', '#fffdf6', '#7a45e0'][i], seed: [177, 12, 5, 8][i], shape: 'dot', mood: 'happy' }, t));
  },
  gift(ctx, r, t) { // a twig, upper right, and somebody already lives there
    ctx.save(); ctx.translate(r * .62, -r * .62); ctx.rotate(Math.sin(t * 2.2) * .05); const w = r * .13;
    for (const [q, W] of [[INK, w + r * .16], [BARK, w]]) { ctx.strokeStyle = q; ctx.lineWidth = W; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * .1, r * .1); ctx.quadraticCurveTo(r * .35, -r * .2, r * .95, -r * .42); ctx.moveTo(r * .4, -r * .2); ctx.quadraticCurveTo(r * .5, -r * .45, r * .44, -r * .62); ctx.stroke(); }
    const o = { lw: r * .07 }; leaf(ctx, r * .44, -r * .6, r * .42, -1.9, o); leaf(ctx, r * .44, -r * .6, r * .36, -.75, o); leaf(ctx, r * .5, -r * .24, r * .38, .75, o); leaf(ctx, r * .93, -r * .42, r * .42, .25, o);
    bird(ctx, r * .84, -r * .82 - Math.abs(Math.sin(t * 3)) * r * .03, r * .0155, t, { fill: '#ff4f9a' }); ctx.restore();
  },
  words: [
    { id: 'tree', say: 'one piece, no loops. always one line fewer than dots.', ground: '#ffd400', mini(c, t) { // every new dot brings its own line
      const P = [[0, 56], [0, 14], [-34, -10], [34, -4], [-56, -40], [-16, -48], [20, -46], [58, -34]].map(([x, y], i) => ({ x: x + Math.sin(t * 1.3 + i) * 2, y })), up = [0, 0, 1, 1, 2, 2, 3, 3], k = Math.min(8, (t * 1.6) % 13);
      for (let i = 1; i < 8; i++) { const f = ease.out(clamp(k - i + .4)); if (f > 0) { const a = P[up[i]]; rope(c, [a, { x: lerp(a.x, P[i].x, f), y: lerp(a.y, P[i].y, f) }], { color: MANY[i], w: 6, edge: 2.8, seed: i }); } }
      for (let i = 0; i < 8; i++) { const f = ease.out(clamp(k - i + .4)), a = P[up[i]]; if (f > 0 || !i) critter(c, { x: lerp(a.x, P[i].x, i ? f : 1), y: lerp(a.y, P[i].y, i ? f : 1), r: 12, color: MANY[i], seed: i + 3, mood: 'happy' }, t); } } },
    { id: 'bridge', say: 'the only way across. it sits on no loop.', ground: '#ff5136', mini: bridgeMini },
    { id: 'cutdot', word: 'cut dot', say: 'the only way through. without it, the others come apart.', ground: '#3f6bff', mini: cutDotMini },
    { id: 'root', say: 'the dot you hang a tree from. any dot will do.', ground: '#7a45e0', mini(c, t) {
      const T = { n: 6, edges: [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]] }, k = Math.floor(t / 2) % 4, R = [1, 0, 3, 4], A = hang(T, R[(k + 3) % 4]), B = hang(T, R[k]), f = ease.elastic(clamp(t % 2)), P = A.pos.map((p, i) => ({ x: lerp(p.x - A.mid, B.pos[i].x - B.mid, f) * 34 + Math.sin(t * 3) * lerp(p.y, B.pos[i].y, f) * 1.5, y: -58 + lerp(p.y, B.pos[i].y, f) * 32 }));
      c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; const r = P[R[k]]; c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(r.x, -84); c.stroke(); T.edges.forEach(([a, b], i) => rope(c, [P[a], P[b]], { color: PAPER, w: 5, edge: 2.5, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: i === R[k] ? 15 : 11, color: MANY[i], seed: i + 3, mood: i === R[k] ? 'happy' : 'calm' }, t)); } },
    { id: 'leaf', say: 'a dot with only one line. the end of the road.', ground: '#ff4f9a', mini(c, t) { const s = Math.sin(t * 2) * .18; rope(c, [{ x: -80, y: -34 }, { x: -20, y: -26 }, { x: 60, y: -44 }], { color: BARK, w: 11, edge: 3.5 }); const x = 10 + Math.sin(s) * 40, y = 14; rope(c, [{ x: 8, y: -28 }, { x: 12, y: -10 }, { x, y }], { color: PAPER, w: 6, edge: 3 }); leaf(c, x - 14, y + 4, 44, -2.7 + s, { lw: 3.4 }); leaf(c, x + 14, y + 4, 44, -.45 + s, { lw: 3.4 }); critter(c, { x, y: y + 18, r: 27, color: '#ffd400', seed: 12, mood: t % 4 > 3 ? 'wow' : 'happy', tilt: s }, t); } },
    { id: 'spanning', word: 'spanning tree', say: 'a tree that reaches everybody.', ground: '#7ed9ff', mini(c, t) { // the same grid, a new tree every beat
      const m = G.make.grid(4, 4), P = m.pos.map(([x, y]) => ({ x: x * 50, y: y * 50 })), b = Math.floor(t / 1.4), r = rng(b + 3), on = new Set(G.mst({ n: 16, edges: m.edges.map(([a, q]) => [a, q, r()]) })), f = ease.out(clamp((t % 1.4) * 3)); c.strokeStyle = '#d9d2c0'; c.lineWidth = 3; c.beginPath(); m.edges.forEach(([a, q]) => { c.moveTo(P[a].x, P[a].y); c.lineTo(P[q].x, P[q].y); }); c.stroke(); twig(c, P, m.edges.filter((_, i) => on.has(i)), { r: 7, w: 6, line: BARK, k: f, colors: P.map((_, i) => MANY[i % 6]) }); } },
    { id: 'greedy', say: 'always the shortest that closes no loop. here, never wrong.', ground: '#b79cff', mini(c, t) { const A = WEB[1], P = A.P.map(([x, y]) => ({ x: (x + .18) * 68, y: y * 54 })), T = G.mst({ n: 12, edges: A.W }), k = (t * 2.4) % 17; c.strokeStyle = '#d9d2c0'; c.lineWidth = 2.5; c.beginPath(); A.W.forEach(([a, b]) => { c.moveTo(P[a].x, P[a].y); c.lineTo(P[b].x, P[b].y); }); c.stroke(); T.forEach((i, j) => { const f = clamp(k - j), [a, b] = A.W[i]; if (f > 0) rope(c, [P[a], { x: lerp(P[a].x, P[b].x, f), y: lerp(P[a].y, P[b].y, f) }], { color: '#ffd400', w: 6, edge: 2.5, seed: j }); }); P.forEach((p, i) => critter(c, { ...p, r: 8.5, color: MANY[i], seed: i }, t)); } },
    { id: 'cayley', say: 'four dots with names: 4×4 trees. five: 5×5×5.', ground: '#ff5136', mini(c, t) { const k = t * 5 % 26; for (let i = 0; i < 16; i++) { const f = ease.back(clamp(k - i)); if (f <= 0) continue; c.save(); c.translate(-48 + i % 4 * 32, -48 + Math.floor(i / 4) * 32); c.rotate(Math.sin(t * 2 + i) * .08); c.scale(f, f); twig(c, SQ.map(([x, y]) => ({ x: x * 9, y: y * 9 })), fromCode([Math.floor(i / 4), i % 4]), { r: 3.6, w: 3, edge: 1.3, lw: 1.5 }); c.restore(); } } },
  ],
  bells: 1,
  rooms: [
    g => { // cut every loop, drop nobody
      const wide = !g.tall, S = g.newStage({ cut: true, r: 34, physics: { home: 55, spring: 16, damp: 6.5, unbound: true } }), ringed = Array.from({ length: 7 }, (_, i) => [Math.cos(i / 7 * TAU - 1.8), Math.sin(i / 7 * TAU - 1.8)]);
      const at = [[.02, .04], ...ringed.map(([x, y], i) => [x * (i % 2 ? .82 : .74), y * (i % 2 ? .98 : .86)]), [.98, -.5]].map(([x, y]) => wide ? [.22 + x * .74, y] : [x * .98, -.18 + y * .8]), E = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 1], [0, 1], [0, 3], [0, 4], [0, 5], [0, 7], [3, 8]];
      const N = at.map(([u, v], i) => S.node({ u, v, u0: u, v0: v, color: MANY[i], seed: [177, 4, 12, 5, 23, 8, 31, 2, 14][i] })), all = E.map(([a, b]) => S.edge(N[a], N[b], { w: 9 })), kept = [], st = { leaves: 0, tips: [], root: null, snips: 0 }; let busy = false;
      const home = n => g.place(n.u0, n.v0), tree = () => S.edges.length === N.length - 1; g.say('cut the loops. drop nobody.'); g.ghost([swipe(all[1])]);
      function swipe(e) { const f = across(S, e); return { from: () => f().a, to: () => f().b }; }
      // somebody was hanging by that line. they leave, and return, unamused
      async function fall(e) {
        busy = true; S.locked = true; S.press = null; S.snap(e); const { comp, size } = G.components(S.graph()), out = size[1 - comp[0]] <= size[comp[0]] ? 1 - comp[0] : comp[0], P = N.filter((_, i) => comp[i] === out), H = g.full.h; g.sound.sweep(900, 140, .8, .14, 'triangle'); P.forEach((n, i) => { n.mood = 'wow'; n.hy += H * 2; g.tween(n, { tilt: (i % 2 ? 1 : -1) * 5 }, 1); }); g.say(P.length > 1 ? 'oh. they needed that one.' : 'oh. that was somebody\'s only line.');
        await g.wait(1.05); P.forEach(n => { const h = home(n); n.hx = h.x; n.hy = h.y; n.x = h.x; n.y = h.y - H; n.vx = n.vy = 0; n.tilt = 0; n.mood = 'grr'; }); S.edges.push(e); g.sound.boing(); await g.wait(.75); P.forEach(n => { n.mood = 'calm'; }); S.locked = busy = false;
      }
      S.on.cut = e => { if (busy) return false; const h = S.graph(x => x !== e); if (!G.isConnected(h)) { fall(e); return false; } };
      S.on.wasCut = e => { st.snips++; e.a.mood = e.b.mood = 'happy'; g.sparks((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, 6, [PAPER, LEAF]); g.sound.note(st.snips + 3, .22); if (tree()) done(); };
      async function done() {
        busy = true; S.locked = true; kept.push(S.graph().edges.map(e => e.slice(0, 2))); g.say(kept.length === 1 ? 'no loops left. a tree. it has eight lines.' : 'eight again.'); S.edges.forEach(e => { e.color = BARK; }); g.sound.chord([0, 2, 4, 7]); S.nodes.forEach(n => { n.mood = 'happy'; S.hop(n); }); st.birds = S.edges.filter((_, i) => i % 3 === 0); await g.tween(st, { leaves: 1 }, 1.1, ease.out); await g.wait(1.2);
        if (kept.length < 2) { g.tween(st, { leaves: 0 }, .4); await g.wait(.45); st.birds = null; all.filter(e => !S.edges.includes(e)).forEach((e, i) => g.after(i * .09, () => { S.edges.push(e); e.grow = 0; g.tween(e, { grow: 1 }, .3); S.pluck(e, 1); })); S.edges.forEach(e => { e.color = PAPER; }); await g.wait(.9); st.snips = 0; S.locked = busy = false; g.say('all back. cut others. can you keep nine?'); return; }
        // why: one dot starts; everybody else arrives holding exactly one line
        g.say('say one dot was here first.'); st.root = N[0]; S.boop(N[0], 2); g.sound.note(0, .3); const o = G.bfs(S.graph(), 0); S.edges.forEach(e => { e.color = '#cfe8b4'; }); await g.wait(1.3); g.say('everyone else brings one line.');
        for (const i of o.order.slice(1)) { const e = S.edges[o.via[i]], n = N[i]; e.color = n.color; e.w = 14; S.hop(n, 320); S.pluck(e, 1, true); g.sound.note(o.order.indexOf(i), .28); await g.wait(.3); } await g.wait(.7);
        g.win({ say: 'nine dots, eight lines. however you cut.', words: ['tree'] });
      }
      return {
        hint() { const i = loose(S.graph()); return i < 0 || busy ? [] : [swipe(S.edges[i])]; },
        over(c, t) {
          if (st.leaves) S.edges.forEach(e => sprout(c, S, e, st.leaves, t)); st.birds?.forEach((e, i) => { const p = S.at(e, .5), f = ease.out(clamp(st.leaves * 1.6 - i * .2)); bird(c, p.x + (1 - f) * 500, p.y - 27 - (1 - f) * 400, .95, t, { fill: ['#ff4f9a', '#3f6bff', '#ffd400'][i % 3], flap: f < 1, dir: f < 1 ? -1 : i % 2 ? 1 : -1 }); });
          if (st.root) crown(c, st.root.x, st.root.y - st.root.r * .82 - st.root.hop, 21);
          kept.forEach((E2, i) => { const p = g.tall ? { x: (i - .5) * g.hw * .95, y: g.hh - 88 } : { x: -g.hw + 108, y: (i - .5) * 262 }; print(c, blob(p.x, p.y, 82, { seed: i + 4, shape: 'blob', n: 30 }), { fill: PAPER, lw: 4 }); const a = at.map(([u, v]) => ({ x: p.x - 12 + (wide ? (u - .22) / .74 : u) * 48, y: p.y + (wide ? v : (v + .18) / .8) * 48 })); twig(c, a, E2, { r: 6.5, w: 4, line: BARK, edge: 2 }); print(c, blob(p.x + 62, p.y + 52, 25, { n: 12, seed: i }), { fill: '#ffd400', lw: 4, off: 2 }); text(c, 8, p.x + 62, p.y + 53, 34, { weight: 800 }); });
        },
      };
    },
    weakRoom, // whatever hangs by one thread, and how to be sure nothing does
    g => { // a tree has no up. you give it one
      const T = { n: 12, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [3, 7], [7, 8], [1, 9], [4, 10], [7, 11]] }, ecc = G.eccentricity(T), least = Math.min(...ecc), S = g.newStage({ r: 29, physics: { home: 62, spring: 0, damp: 6.5, unbound: true } }), N = Array.from({ length: 12 }, (_, i) => S.node({ x: 0, y: 0, color: MANY[i], seed: i + 40 })); T.edges.forEach(([a, b]) => S.edge(N[a], N[b], { w: 8 }));
      let root = 0, L, up, tried = new Set([0]), croc = { x: 0, open: 0 }, won = false, bx = 0, calm = 0; const deg = G.degrees(T);
      const top = () => -g.hh + 92, step = () => Math.min(172, (g.hh * 2 - 130) / 6), water = () => top() + step() * 3.55, gap = () => Math.min(g.tall ? 118 : 158, (g.hw * 2 - 70) / (Math.max(...L.pos.map(p => p.x)) - Math.min(...L.pos.map(p => p.x)) || 1));
      const setRoot = i => { root = i; L = hang(T, i); up = G.bfs(T, i).prev; }; setRoot(0);
      const settle = () => { const s = gap(), R = N[root], k = .55, X = S.press && R.held ? R : { x: bx = -L.mid * s, y: top() }; N.forEach((n, i) => { const a = L.pos[i]; if (up[i] < 0) { n.hx = bx; n.hy = top(); return; } const p = N[up[i]], b = L.pos[up[i]]; n.hx = lerp(X.x + a.x * s, p.x + (a.x - b.x) * s, k) + Math.sin(g.t * 1.1 + a.y) * 5; n.hy = lerp(X.y + a.y * step(), p.y + step(), k); }); }; // half pulled by the plan, half by whoever holds them: so it swings
      N.forEach((n, i) => { n.x = -L.mid * gap() + L.pos[i].x * gap(); n.y = top() + L.pos[i].y * step() - 260; }); g.say('hang it by another dot. keep everyone dry.');
      const pick = n => { if (won) return; const i = N.indexOf(n); if (i === root) return; setRoot(i); tried.add(i); calm = 0; g.sound.pluck(L.pos.length % 7 + ecc[i], .4); }; S.on.tap = pick; settle(); g.ghost([{ from: N[1], to: () => ({ x: N[1].x + 130, y: N[1].y - 40 }) }]);
      const wet = () => N.filter(n => n.y > water() + 6), low1 = () => L.pos.filter(p => p.y > least).length;
      return {
        down(p) { const n = S.hitNode(p); if (n && !S.locked) pick(n); }, resize: settle,
        hint: () => { const c = N[ecc.indexOf(least)]; return [{ from: c, to: () => ({ x: bx, y: top() }) }]; },
        update(dt) {
          settle(); const W = wet(), low = N.reduce((a, b) => b.y > a.y ? b : a); croc.x += clamp((W.length ? low.x : Math.sin(g.t * .35) * g.hw * .55) - 60 - croc.x, -200 * dt, 200 * dt); croc.open += ((W.length && Math.abs(low.x - 60 - croc.x) < 70 ? 1 : 0) - croc.open) * Math.min(1, dt * 6);
          N.forEach((n, i) => { const w = n.y > water() + 6; if (w && !n.wet && g.t - (n.plop ?? 0) > .6) { n.plop = g.t; g.sound.sweep(300, 900, .09, .08); g.sparks(n.x, water(), 3, ['#dff2ff', '#7ed9ff']); } n.wet = w; if (!won) n.mood = w ? (Math.sin(g.t * 7 + i) > 0 ? 'wow' : 'sad') : W.length ? 'calm' : 'happy'; n.tilt = i === root ? 0 : clamp((n.x - N[up[i]].x) * -.0015, -.4, .4); });
          if (S.press || won || tried.size < 2) { calm = 0; return; } calm += dt; if (calm > 1.1 && !W.length && ecc[root] === least) { won = true; g.sound.note(4); const D = G.bfs(T, root).dist; N.forEach((n, i) => g.after(D[i] * .22, () => { S.hop(n, 200); g.sound.note(D[i] * 2, .15); })); g.after(.9, () => g.win({ say: 'any dot can be the root. this one is the middle.', words: ['root', 'leaf'] })); }
          else if (calm > 1.4 && calm - dt <= 1.4 && W.length) g.say(tried.size < 3 ? 'the same tree. another root.' : tried.size < 6 ? (low1() === 1 ? 'one wet dot. so close.' : `${low1()} are swimming. try nearer the middle.`) : 'find the dot with no end far away.');
        },
        under(c, t) {
          const F = g.full, y = water(), wave = (k, s) => { for (let i = 0; i <= 16; i++) { const x = F.x + F.w * (s > 0 ? i : 16 - i) / 16; c.lineTo(x, y + k + Math.sin(i * 1.4 + t * 1.5) * 8); } };
          c.fillStyle = '#3f9bff'; c.beginPath(); wave(0, 1); c.lineTo(F.x + F.w, F.y + F.h); c.lineTo(F.x, F.y + F.h); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 4.5; c.beginPath(); wave(0, 1); c.stroke();
          c.strokeStyle = '#8cc8ff'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = F.x + ((hash(i, 1) + 1) / 2 * F.w + t * (10 + i % 5 * 5)) % F.w, q = y + 46 + (F.y + F.h - y - 60) * (hash(i, 2) + 1) / 2; c.beginPath(); c.moveTo(x - 18, q); c.quadraticCurveTo(x - 9, q - 8, x, q); c.quadraticCurveTo(x + 9, q + 8, x + 18, q); c.stroke(); }
          const n = N[root]; if (!S.press || !n.held) { const y1 = n.y - n.r - 46 + Math.sin(t * 16) * 2; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(n.x, y1 + 14); c.lineTo(n.x, n.y); c.stroke(); bird(c, n.x - 1, y1, 1.35, t, { fill: '#ff4f9a', flap: 1, look: { x: .4, y: 1 } }); }
        },
        over(c, t) {
          N.forEach((n, i) => { if (deg[i] === 1 && i !== root) { leaf(c, n.x + n.r * .5, n.y - n.r * .72 - n.hop, 21, -.7 + Math.sin(t * 2 + i) * .15); } });
          const F = g.full, y = water(); c.globalAlpha = .34; c.fillStyle = '#1c62d1'; c.fillRect(F.x, y + 8, F.w, F.y + F.h - y); c.globalAlpha = 1;
          N.forEach((n, i) => { if (!n.wet) return; c.strokeStyle = '#dff2ff'; c.lineWidth = 3; for (let k = 0; k < 2; k++) { const f = (t * .7 + k * .5 + i * .37) % 1; if (n.y - n.r - f * 60 < y) continue; c.beginPath(); c.arc(n.x + 14 + Math.sin(f * 9 + i) * 6, n.y - n.r - f * 60, 3 + k * 3, 0, TAU); c.stroke(); } });
          crocodile(c, croc.x, y + 4 + Math.sin(t * 1.7) * 4, t, croc.open);
        },
      };
    },
    g => { // a tree without a leaf: cannot be. walk it and see
      const S = g.newStage({ link: true, unlink: true, r: 40, physics: { spring: 11, len: 205, repel: 5600000, centre: 1.3, damp: 5 } }), n = 7; const N = G.make.cycle(n).pos.map(([u, v], i) => S.node({ u: u * .72, v: v * .72, color: MANY[i], seed: i + 11 })); let lit = null, tries = 0, proving = false; g.say('one tree. but nobody may be a leaf.'); g.ghost([{ from: N[0], to: N[3] }]);
      const path = (a, b) => { const p = G.shortestPath(S.graph(), N.indexOf(a), N.indexOf(b)); return p?.map(i => N[i]); };
      S.on.link = (a, b) => { if (proving) return; const p = path(a, b); if (!p) return; lit = [...p, p[0]]; S.locked = true; tries++; g.sound.no(); g.say('a loop. trees have none.'); g.after(.95, () => { lit = null; S.locked = false; if (!proving) g.after(1.2, () => { const k = N.reduce((s, x) => s + missing(x), 0); if (!proving && !lit && G.isConnected(S.graph())) g.say(`a tree. still ${k} empty hands. hmm.`); }); }); return false; };
      S.on.tapEdge = e => { S.snap(e); S.on.change(); };
      S.on.change = () => { if (proving) return; const g1 = S.graph(), D = G.degrees(g1); N.forEach((x, i) => { x.mood = D[i] > 1 ? 'happy' : D[i] ? 'calm' : 'sad'; }); if (G.isTree(g1)) { const l = D.filter(d => d === 1).length; g.say(`a tree. but ${l} still have an empty hand.`); D.forEach((d, i) => { if (d === 1) S.shake(N[i]); }); } };
      const missing = x => Math.max(0, 2 - S.degree(x));
      return {
        hint() { const { comp, count } = G.components(S.graph()); if (count === 1) { const b = document.getElementById('b-nope').getBoundingClientRect(); return b.width ? [{ from: g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }) }] : null; } const i = N.findIndex((x, k) => comp[k] === 0 && missing(x)), a = i < 0 ? 0 : i, b = N.findIndex((x, k) => comp[k] !== 0 && missing(x)); return [{ from: N[a], to: N[b] }]; },
        under(c) { if (lit) loop(c, lit); },
        over(c, t) { N.forEach((x, i) => { const m = missing(x), away = Math.atan2(x.y, x.x); if (proving && m && S.degree(x) === 1) leaf(c, x.x + 12, x.y - x.r * .75 - x.hop, 27, -.7 + Math.sin(t * 3 + i) * .15); else for (let k = 0; k < m; k++) { const a = away + (k - (m - 1) / 2) * .8 + Math.sin(t * 5 + i * 2 + k) * .13, X = x.x + Math.cos(a) * 67, Y = x.y - x.hop + Math.sin(a) * 67; c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x.x + Math.cos(a) * 38, x.y - x.hop + Math.sin(a) * 38); c.lineTo(X, Y); c.stroke(); print(c, blob(X, Y, 9.5, { n: 9, seed: i + k }), { fill: x.color, lw: 3.5, off: 0 }); } }); },
        nope: { truth: true, after: { say: 'every tree with a line has two leaves, at least.' }, async proof() {
          proving = true; lit = null; S.sel = null; const join = () => { const { comp, count } = G.components(S.graph()); if (count === 1) return false; const D = G.degrees(S.graph()), pickIn = f => N.filter((_, i) => f(comp[i])).sort((a, b) => D[N.indexOf(a)] - D[N.indexOf(b)])[0], a = pickIn(c => c === 0), b = pickIn(c => c !== 0); S.pluck(S.edge(a, b), 1.2); return true; };
          if (!G.isConnected(S.graph())) { g.say('let me finish it for you.'); while (join()) await g.wait(.32); await g.wait(.7); }
          N.forEach(x => { x.mood = 'calm'; }); const D = G.distances(S.graph()); let A = 0, B = 0; D.forEach((r, i) => r.forEach((d, j) => { if (d > D[A][B]) { A = i; B = j; } })); const P = path(N[A], N[B]), mid = P[Math.floor((P.length - 1) / 2)], stroll = async (Q, sec = .34) => { for (let i = 1; i < Q.length; i++) S.stepAlong(S.between(Q[i - 1], Q[i])[0], Q[i - 1], Q[i]); await g.wait(.3 + (Q.length - 1) * sec); };
          g.say('take a walk. never turn back.'); S.putWalker(mid); S.walker.speed = 420; g.sound.boing(); await g.wait(1.2); await stroll(P.slice(P.indexOf(mid)), .5); const end = P[P.length - 1]; end.mood = 'wow'; S.walker.mood = 'wow'; g.sound.no(); await g.wait(1);
          g.say('nobody a leaf? then there is always a way on.'); const back = P[Math.max(0, P.length - 1 - Math.min(4, P.length - 1))], e = S.edge(end, back, { w: 9 }); S.fan(end, back); if (S.between(end, back).length > 1) e.curve = 90; S.pluck(e, 1.4); await g.wait(1.5);
          g.say('but there are only seven dots. you meet one twice.'); const Q = P.slice(P.indexOf(back)), ring = [...Q, back]; S.walker.speed = 640; const lap = [end, ...Q, ...Q.slice(0).map(x => x)]; S.stepAlong(e, end, back); for (let k = 0; k < 2; k++) { for (let i = 1; i < Q.length; i++) S.stepAlong(S.between(Q[i - 1], Q[i])[0], Q[i - 1], Q[i]); if (k < 1) S.stepAlong(e, end, back); } await g.wait(1.4); lit = ring; ring.forEach((x, i) => g.sound.note(i * 2, .2, i * .08)); g.sound.no(); await g.wait(1.9);
          g.say('that is a loop. trees have none.'); await g.wait(1); lit = null; S.snap(e); S.walker.mood = 'calm'; await g.wait(.9);
          g.say('so every walk must stop. at a leaf.'); S.nodes.forEach(x => { if (S.degree(x) === 1) { S.hop(x, 330); x.mood = 'happy'; g.sparks(x.x, x.y, 8); } }); g.sound.chord([0, 4, 7]); S.walker.speed = 900; await g.wait(1.2); await stroll([...P].reverse(), .22); await g.wait(.9);
        } },
      };
    },
    g => { // the shortest web
      let S, N, opt = 0, lazy = false, flash = null, step = 0, bye = false, fence = null, why = false; const spi = { x: 0, y: 0, n: 0, mood: 'calm' }, spent = () => S.edges.reduce((s, e) => s + (e.on ? e.weight : 0), 0);
      const lay = () => { S.nodes.forEach(n => { const p = g.tall ? g.place(n.q[1], n.q[0] * .92 - .04) : g.place(n.q[0], n.q[1]); n.hx = p.x; n.hy = p.y; }); };
      function set(k) {
        const A = WEB[k]; S = g.newStage({ r: k ? 26 : 32 }); N = A.P.map((q, i) => S.node({ q, x: 0, y: 0, color: MANY[i], seed: i + 21 + k * 7 })); lay(); N.forEach(n => { n.x = n.hx; n.y = n.hy; n.pop = 0; }); A.W.forEach(([a, b, weight]) => S.edge(N[a], N[b], { weight, on: false, note: 14 - weight })); opt = G.mst(S.graph()).reduce((s, i) => s + S.edges[i].weight, 0); spi.n = opt; const own = N.map(n => n.color);
        S.on.drawEdge = draw; S.on.tapEdge = e => { if (S.locked) return; flash = fence = null; (lazy ? greedy : buy)(e, own); };
      }
      function draw(c, e) {
        const P = S.pts(e), a = e.dead ? .28 : 1; c.save(); c.globalAlpha = a; if (e.on) rope(c, P, { color: PAPER, w: 9, edge: 4, seed: e.seed }); else { const out = fence && fence.has(e.a) !== fence.has(e.b); rope(c, P, { color: out ? INK : '#3d7a12', w: out ? 6 : 4, edge: 0, line: null, dash: out ? [9, 13] : [3, 12], seed: e.seed }); }
        const hot = flash?.[0] === e || flash?.[1] === e, m = S.at(e, .5), R = Math.max(g.tall ? 24 : 20, Math.min(28, 11.5 / g.s)) * (hot ? 1.2 + Math.sin(g.t * 9) * .12 : 1); print(c, blob(m.x, m.y, R, { shape: 'blob', seed: e.seed, n: 12 }), { fill: hot ? (flash[0] === e && !lazy ? RED : '#ffd400') : e.on ? '#ffd400' : '#cdf0a4', lw: 3.5, off: 2 }); text(c, e.weight, m.x, m.y + 1, R * 1.2, { color: hot && flash[0] === e && !lazy ? '#fff' : INK, weight: 800 }); c.restore(); return true;
      }
      function buy(e) {
        e.on = !e.on; e.on ? g.sound.sweep(300 + e.weight * 30, 900, .12, .1) : g.sound.snip(); S.boop(e.a); S.boop(e.b); const g1 = S.graph(x => x.on), left = opt - spent(), whole = G.isConnected(g1), E = S.edges.filter(x => x.on), D = G.degrees(g1); N.forEach((n, i) => { n.mood = D[i] ? 'happy' : 'calm'; }); spi.mood = left < 0 ? 'dizzy' : 'calm';
        if (!whole) { g.say(left < 0 ? 'she has no silk left. let one go.' : G.hasCycle(g1) ? 'a loop wastes silk.' : ''); return; }
        if (G.hasCycle(g1)) { const i = E.map((_, k) => k).filter(k => G.isConnected({ n: N.length, edges: g1.edges.filter((__, j) => j !== k) })).sort((a, b) => E[b].weight - E[a].weight)[0]; flash = [E[i]]; g.say('everyone is held. but there is a loop.'); return; }
        if (left < 0) { let best = 0; E.forEach((x, i) => S.edges.forEach(y => { if (y.on || x.weight - y.weight <= best) return; if (G.isConnected({ n: N.length, edges: [...g1.edges.filter((_, j) => j !== i), [N.indexOf(y.a), N.indexOf(y.b)]] })) { best = x.weight - y.weight; flash = [x, y]; } })); g.say(`all held. ${-left} too much. this one for that one?`); return; }
        S.locked = true; spi.mood = 'love'; S.nodes.forEach(n => S.hop(n)); g.sound.win(); g.sparks(spi.x, spi.y, 16); g.say('not a thread wasted.'); g.after(2.4, () => { g.iris(spi.x, spi.y, '#7a45e0', () => { lazy = true; set(1); spi.mood = 'sleep'; g.say('now lazily: always take the shortest line.'); }); });
      }
      const shortest = () => { const L = S.edges.filter(e => !e.on && !e.dead); return L.filter(e => e.weight === Math.min(...L.map(x => x.weight))); };
      function greedy(e, own) {
        if (e.on || e.dead) { if (e.dead) g.say('that would close a loop.'); return; } const best = shortest(); if (!best.includes(e)) { flash = [best[0]]; g.sound.no(); g.say('there is a shorter one.'); return; }
        e.on = true; step++; g.sound.note(step, .3); g.sparks((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, 5); hue(S, own); const { comp, count } = G.components(S.graph(x => x.on)); let shut = 0; S.edges.forEach(x => { if (!x.on && !x.dead && comp[N.indexOf(x.a)] === comp[N.indexOf(x.b)]) { x.dead = true; shut++; } }); e.a.mood = e.b.mood = 'happy';
        if (count === 1) { S.locked = true; spi.mood = 'happy'; g.after(.6, () => g.win({ say: spent() === opt ? 'you never looked ahead. and nothing is shorter.' : '', words: ['spanning', 'greedy'] })); } else if (shut && !bye) { bye = true; g.say('some would only close a loop. they fade.'); } else if (step >= 6 && !why && count > 2) { why = true; const x = shortest()[0], side = [x.a, x.b].map(n => comp[N.indexOf(n)]).sort((a, b) => comp.filter(q => q === b).length - comp.filter(q => q === a).length)[0]; fence = new Set(N.filter((_, i) => comp[i] === side)); flash = [x]; g.sound.sweep(300, 700, .2, .08); g.say('this clump must reach out somehow. why not the short way?'); } // fenced off, every way out drawn dark, the shortest one bouncing
      }
      set(0); g.say('hold everyone together. she has just enough silk.'); g.ghost([{ from: () => S.at(S.edges[0], .5) }]); const seat = () => g.tall ? { x: g.hw * .02, y: g.hh - 96 } : { x: g.hw - 118, y: -10 + Math.sin(g.t * .9) * 8 };
      return {
        resize: () => lay(), hint() { if (lazy) return [{ from: S.at(shortest()[0], .5) }]; const T = new Set(G.mst(S.graph())), bad = S.edges.findIndex((e, i) => e.on && !T.has(i)), i = bad >= 0 ? bad : S.edges.findIndex((e, k) => !e.on && T.has(k)); return i < 0 ? null : [{ from: S.at(S.edges[i], .5) }]; },
        update(dt) { const want = opt - spent(); spi.n += clamp(want - spi.n, -40 * dt, 40 * dt); Object.assign(spi, seat()); },
        under(c, t) { if (fence) { const q = new Path2D(); for (const e of S.edges) if (e.on && fence.has(e.a) && fence.has(e.b)) { q.moveTo(e.a.x, e.a.y); q.lineTo(e.b.x, e.b.y); } for (const n of fence) { q.moveTo(n.x, n.y); q.lineTo(n.x + .1, n.y); } c.lineCap = c.lineJoin = 'round'; for (const [col, w] of [[INK, 104], ['#c9f58e', 95]]) { c.strokeStyle = col; c.lineWidth = w; c.stroke(q); } }
          N.forEach((n, i) => { leaf(c, n.hx - n.r * 1.9, n.hy + n.r * .55, n.r * 3.9, hash(i, 4) * .16, { fill: '#5cb32a', lw: 0.01 }); }); const v = Math.round(spi.n), r = v < 0 ? 40 : 24 + 38 * Math.sqrt(clamp(spi.n / opt)); if (!g.tall) { c.strokeStyle = PAPER; c.lineWidth = 4; c.beginPath(); c.moveTo(spi.x + 14, g.full.y); c.quadraticCurveTo(spi.x + 4, spi.y - 200, spi.x, spi.y); c.stroke(); } spider(c, spi.x, spi.y, r, t, { num: v, mood: spi.mood, look: g.pointer }); },
      };
    },
    garden,
  ],
};

// Where everyone sits when a tree hangs from dot r: x in slots, y in steps.
function hang(T, r) {
  const A = G.adj(T), pos = Array(T.n); let slot = 0; const go = (v, from, y) => { const K = A[v].map(o => o.to).filter(x => x !== from); let x; if (!K.length) x = slot++; else { const X = K.map(k => go(k, v, y + 1)); x = (X[0] + X[X.length - 1]) / 2; } pos[v] = { x, y }; return x; }; go(r, -1, 0);
  const x0 = pos[r].x; pos.forEach(p => { p.x -= x0; }); const X = pos.map(p => p.x); return { pos, mid: (Math.min(...X) + Math.max(...X)) / 2 };
}
// A closed walk, lit up like an alarm.
function loop(c, P) { c.strokeStyle = RED; c.lineWidth = 34; c.lineCap = c.lineJoin = 'round'; c.beginPath(); P.forEach(p => c.lineTo(p.x, p.y)); c.stroke(); }
function crocodile(c, x, y, t, open) {
  c.save(); c.translate(x, y); const o = open * (.5 + .5 * Math.sin(t * 11)) * .55 + .05, g1 = '#2e8b3d';
  print(c, new Path2D('M-60 6C-110 -14 -170 -8 -214 12C-170 22 -110 26 -60 20Z'), { fill: g1, lw: 4 }); for (let i = 0; i < 5; i++) print(c, new Path2D(`M${-80 - i * 24} ${-3 + i * 2}l-11 -15l-11 17Z`), { fill: g1, lw: 3, off: 0 });
  c.save(); c.rotate(o * .35); print(c, new Path2D('M-60 8L86 12Q94 24 78 28L-60 32Z'), { fill: g1, lw: 4 }); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const p = new Path2D(`M${-8 + i * 15} 11l7 -13l7 13Z`); c.fill(p); c.stroke(p); } c.restore();
  c.save(); c.rotate(-o); print(c, new Path2D('M-64 22C-68 -14 -36 -22 -14 -10L82 0Q96 2 90 13L-40 13Z'), { fill: g1, lw: 4 }); for (let i = 0; i < 5; i++) { const p = new Path2D(`M${4 + i * 16} 13l7 13l7 -13Z`); c.fillStyle = '#fff'; c.lineWidth = 2; c.fill(p); c.stroke(p); } print(c, blob(-32, -18, 15, { n: 12, seed: 2 }), { fill: g1, lw: 4, off: 0 }); eye(c, -30, -19, 9.5, { x: 1, y: -1 }, open ? 0 : .35); print(c, blob(80, 1, 5, { n: 8 }), { fill: INK, lw: 1, off: 0 }); c.restore(); c.restore();
}

// ── room 6. Every tree there is.
const SQ = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const RING = n => n === 4 ? SQ.map(([x, y]) => [x * .82, y * .82]) : G.make.cycle(n).pos;
function garden(g) {
  const S = g.newStage({ link: true, unlink: true, r: 40, physics: { home: 70, damp: 7 } }), C = ['#ff4f9a', '#ffd400', '#3f6bff', '#fffdf6', '#ff5136', '#b79cff'], plots = Array(16).fill(null), st = { k: 4, cloud: 0, rain: 0, all: false, reveal: 0, plus: 0 }; let N = [], busy = false, field = null, flick = null, dup = 0, seen = 0;
  const box = () => g.tall ? { board: { x: 0, y: -g.hh * .61, r: Math.min(142, g.hh * .28) }, x: 0, y: g.hh * .43, s: Math.min(g.hw * 2 - 24, g.hh * 1.1) } : { board: { x: -g.hw * .6, y: -30, r: Math.min(150, g.hw * .3) }, x: g.hw * .37, y: 0, s: Math.min(g.hh * 2 - 8, g.hw * 1.22) };
  const lay = () => { const { board: b } = box(); N.forEach((n, i) => { const [x, y] = RING(st.k)[i]; n.hx = b.x + x * b.r; n.hy = b.y + y * b.r; }); }, plot = i => { const b = box(), s = b.s / 4; return { x: b.x + (i % 4 - 1.5) * s, y: b.y + (Math.floor(i / 4) - 1.5) * s, s }; };
  for (let i = 0; i < 4; i++) N.push(S.node({ x: 0, y: 0, color: C[i], seed: [177, 12, 5, 31][i] })); lay(); N.forEach(n => { n.x = n.hx; n.y = n.hy; }); g.say('three lines, one tree. plant it.'); const count = () => plots.filter(Boolean).length;
  S.on.link = (a, b) => { if (busy || st.k > 4) return false; if (S.linked(a, b)) return; const { comp } = G.components(S.graph()); if (comp[N.indexOf(a)] === comp[N.indexOf(b)]) { g.say('that would close a loop.'); return false; } };
  S.on.change = () => { if (S.edges.length === 3) plant(); }; g.ghost([{ from: N[0], to: N[1] }]);
  async function plant() {
    busy = true; S.locked = true; const E = S.graph().edges.map(e => e.slice(0, 2)), [a, b] = toCode(4, E), i = a * 4 + b, p = plot(i), B = box().board; await g.wait(.22); S.edges = []; S.sel = null; const fly = { x: B.x, y: B.y, s: B.r * .82, E }; st.fly = fly; g.sound.whoosh(.25);
    g.tween(fly, { s: p.s * .2 }, .5); await g.tween(fly, { x: p.x, y: p.y - p.s * .12 }, .5, ease.inOut); st.fly = null; S.locked = busy = false;
    if (plots[i]) { dup++; plots[i].hop = 1; g.tween(plots[i], { hop: 0 }, .7); g.sound.boing(); g.say(dup < 3 ? 'that one grows already.' : 'try who is next to whom.'); return; }
    bloom(i); const c = count(); if (c === 1) g.say('how many different trees?'); if (c === 3) g.say(''); if (c === 6) { g.tween(st, { cloud: 1 }, 1.2, ease.out); g.say('keep going. or tap the cloud.'); } if (c === 16) { st.hand = !st.all; full(); }
  }
  function bloom(i) { plots[i] = { E: fromCode([Math.floor(i / 4), i % 4]), born: g.t, hop: 0 }; const p = plot(i); g.sparks(p.x, p.y, 6); g.sound.note(count() + 2, .25); }
  async function rain() { if (st.rain || st.all || busy) return; st.rain = 1; S.locked = busy = true; g.say(''); g.sound.noise(1.6, 2600, .16); S.edges = []; for (let i = 0; i < 16; i++) if (!plots[i]) { await g.wait(.13); bloom(i); } st.all = true; await g.wait(.4); full(); }
  async function full() { busy = S.locked = true; st.all = true; S.edges = []; g.tween(st, { cloud: 0 }, .8, ease.in); g.sound.win(); g.say(st.hand ? 'sixteen. all of them, by hand.' : 'sixteen. exactly sixteen.'); await g.wait(1.9); st.rain = 0; S.locked = true; g.say('and with one more dot?'); g.tween(st, { plus: 1 }, .6, ease.back); g.ghost([{ from: () => box().board }]); }
  async function more() {
    if (st.plus < .5 || busy === 'grow' || st.k > 5) return; busy = 'grow'; st.plus = 0; st.k++; const b = box().board, n = S.node({ x: b.x, y: b.y, color: C[st.k - 1], seed: st.k * 7 + 3 }); n.pop = 0; N.push(n); lay(); N.forEach(x => S.boop(x, 1.4)); g.sound.pop(st.k); g.say(''); st.reveal = 0; field = paint(st.k); flick = true;
    const steps = st.k === 5 ? 14 : 26; for (let i = 0; i < steps; i++) g.sound.note(i, .1, i * .09, .3); st.sum = 0; await g.tween(st, { reveal: 1 }, st.k === 5 ? 1.6 : 2.8, ease.linear); await g.wait(.5); st.sum = st.k;
    if (st.k === 5) { g.say('a hundred and twenty-five. again?'); g.tween(st, { plus: 1 }, .5, ease.back); busy = 'wait'; } else g.win({ say: '1296 trees. for seven dots, 16807.', words: ['cayley'] });
  }
  const address = (k, b, q) => k === 5 ? [b, Math.floor(q / 5), q % 5] : [Math.floor(b / 6), b % 6, Math.floor(q / 6), q % 6], BEDS = k => k === 5 ? [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]] : Array.from({ length: 36 }, (_, i) => [i % 6, Math.floor(i / 6)]);
  // Which tree is under the pointer? It is shown, big, on the left.
  function peek() { if (!field || !g.pointer || st.reveal < 1) return null; const b = box(), k = st.k, big = b.s / (k === 5 ? 3 : 6), x = (g.pointer.x - b.x + b.s / 2) / big, y = (g.pointer.y - b.y + b.s / 2) / big, bed = BEDS(k).findIndex(([p, q]) => p === Math.floor(x) && q === Math.floor(y)), i = Math.floor((x % 1 - .04) / .92 * k), j = Math.floor((y % 1 - .04) / .92 * k); if (bed < 0 || i < 0 || j < 0 || i >= k || j >= k) return null; const s = big * .92 / k, [p, q] = BEDS(k)[bed]; return { code: address(k, bed, j * k + i), x: b.x - b.s / 2 + (p + .04) * big + (i + .5) * s, y: b.y - b.s / 2 + (q + .04) * big + (j + .5) * s, s }; }
  // Fields too big to draw every frame are drawn once: 5 beds of 5x5, or 6x6 beds of 6x6.
  function paint(k) {
    const px = Math.round(Math.min(1400, box().s * g.s * g.dpr)), cv = document.createElement('canvas'); cv.width = cv.height = px; const c = cv.getContext('2d'), P = RING(k), beds = BEDS(k), big = px / (k === 5 ? 3 : 6), s = big * .92 / k, amp = boil.amp; boil.amp = 0;
    beds.forEach(([bx, by], b) => { const x0 = (bx + .04) * big, y0 = (by + .04) * big; c.fillStyle = (bx + by) % 2 ? '#25733a' : '#2c8042'; c.beginPath(); c.roundRect(x0, y0, big * .92, big * .92, big * .1); c.fill(); for (let q = 0; q < k * k; q++) { const code = address(k, b, q), X = x0 + (q % k + .5) * s, Y = y0 + (Math.floor(q / k) + .5) * s, pt = P.map(([x, y]) => ({ x: X + x * s * .36, y: Y + y * s * .36 })); if (k === 5) twig(c, pt, fromCode(code), { r: s * .095, w: s * .06, edge: s * .035, lw: s * .035, colors: C }); else { c.strokeStyle = PAPER; c.lineWidth = Math.max(1, s * .075); c.beginPath(); for (const [u, v] of fromCode(code)) { c.moveTo(pt[u].x, pt[u].y); c.lineTo(pt[v].x, pt[v].y); } c.stroke(); pt.forEach((p, i) => { c.fillStyle = C[i]; c.beginPath(); c.arc(p.x, p.y, s * .115, 0, TAU); c.fill(); }); } } }); boil.amp = amp; return cv;
  }
  const soil = (c, p, i) => print(c, blob(p.x, p.y + p.s * .31, p.s * .27, { sy: .34, seed: i, n: 16 }), { fill: '#a5662f', lw: 3, off: 2 });
  function plantlet(c, p, o, i, t) { const f = ease.back(clamp((t - o.born) * 2.2)), sway = Math.sin(t * 1.8 + i * 1.3) * .07, h = p.s * .3; c.save(); c.translate(p.x, p.y + p.s * .29 - Math.sin(o.hop * Math.PI) * 26); c.rotate(sway); c.scale(f, f); c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke(); c.strokeStyle = LEAF; c.lineWidth = 3.5; c.stroke(); leaf(c, 0, -5, p.s * .15, -.45, { lw: 2.4, rib: false }); leaf(c, 0, -5, p.s * .15, Math.PI + .45, { lw: 2.4, rib: false }); c.translate(0, -h - p.s * .12); const q = p.s * .19; twig(c, SQ.map(([x, y]) => ({ x: x * q, y: y * q })), o.E, { r: p.s * .072, w: p.s * .045, edge: 2.4, lw: 2.4, colors: C }); c.restore(); }
  const cloudAt = () => { const b = box(); return g.tall ? { x: g.hw * .5 + (1 - st.cloud) * 500, y: b.board.y + b.board.r + 84 } : { x: b.board.x + (st.cloud - 1) * 700, y: b.board.y + b.board.r + 118 }; };
  return {
    resize() { lay(); if (field) field = paint(st.k); },
    down(p) { if (st.cloud > .9 && !st.all && !st.rain && dist(p, cloudAt()) < 80) { rain(); return true; } if (st.plus > .5) { const b = box().board; if (dist(p, b) < b.r * 1.5) more(); return true; } },
    key(k) { if ((k === 'Enter' || k === ' ') && st.plus > .5) { more(); return true; } if (k === 'r' && st.cloud > .9) { rain(); return true; } },
    hint() { if (st.plus > .5) return [{ from: box().board }]; if (busy) return null; if (st.cloud > .9) return [{ from: cloudAt() }]; const i = plots.findIndex((p, k) => !p && S.edges.every(e => fromCode([Math.floor(k / 4), k % 4]).some(([a, b]) => S.linked(N[a], N[b]) && (e.a === N[a] && e.b === N[b] || e.a === N[b] && e.b === N[a])))); if (i < 0) return S.edges[0] ? [{ from: S.edges[0].a, to: S.edges[0].b }] : null; return fromCode([Math.floor(i / 4), i % 4]).filter(([a, b]) => !S.linked(N[a], N[b])).slice(0, 1).map(([a, b]) => ({ from: N[a], to: N[b] })); },
    under(c, t) {
      const b = box(); print(c, blob(b.board.x, b.board.y, b.board.r * 1.36, { shape: 'blob', seed: 5, n: 36, amp: .008 }), { fill: '#a9e86a', line: null });
      if (field) { const o = { x: b.x - b.s / 2, y: b.y - b.s / 2 }; c.save(); if (st.reveal < 1) { c.beginPath(); c.arc(b.x, b.y, st.reveal * b.s * .74, 0, TAU); c.clip(); } c.drawImage(field, o.x, o.y, b.s, b.s); c.restore(); const h = peek(); if (h) { c.strokeStyle = '#ffd400'; c.lineWidth = 5; c.strokeRect(h.x - h.s / 2, h.y - h.s / 2, h.s, h.s); } }
      else plots.forEach((o, i) => { const p = plot(i); soil(c, p, i); if (o) plantlet(c, p, o, i, t); });
      if (st.fly) twig(c, SQ.map(([x, y]) => ({ x: st.fly.x + x * st.fly.s, y: st.fly.y + y * st.fly.s })), st.fly.E, { r: st.fly.s * .33, w: st.fly.s * .16, colors: C });
      if (flick) { const P = RING(st.k).map((_, i) => N[i]), r = rng(Math.floor(t * 5)), h = peek(), code = h?.code ?? Array.from({ length: st.k - 2 }, () => Math.floor(r() * st.k)); for (const [a, q] of fromCode(code)) rope(c, [P[a], P[q]], { color: h ? '#ffd400' : PAPER, w: 8, edge: 3.5, seed: a }); }
    },
    over(c, t) {
      const b = box().board, k = st.k, tot = st.sum ?? (st.all && !st.rain ? 4 : 0), s = count(); if (st.cloud > .01) { const p = cloudAt(), q = st.rain ? Math.sin(t * 20) * 3 : Math.sin(t * 1.4) * 6; c.save(); c.translate(p.x + q, p.y); if (!st.rain) c.scale(1 + Math.sin(t * 4) * .03, 1); const puffs = [[-52, 12, 27], [-24, -12, 34], [18, -18, 40], [54, 8, 30], [0, 14, 36]]; for (const [f, d] of [[INK, 4.5], [PAPER, 0]]) { c.fillStyle = f; for (const [x1, y1, r1] of puffs) c.fill(blob(x1, y1, r1 + d, { n: 14, seed: r1 })); } for (const k of [-1, 1]) eye(c, 6 + k * 15, -2, k > 0 ? 9 : 11, st.rain ? { x: 0, y: 1 } : g.pointer && { x: (g.pointer.x - p.x) / 160, y: (g.pointer.y - p.y) / 160 }, st.rain ? .4 : 0); c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(6, 15, 7, st.rain ? Math.PI : .1, st.rain ? TAU : Math.PI - .1); c.stroke(); c.restore(); }
      if (st.rain && !field) { c.strokeStyle = '#3f6bff'; c.lineWidth = 4; c.lineCap = 'round'; const B = box(); for (let i = 0; i < 60; i++) { const f = (t * 1.5 + hash(i, 1)) % 1, x = B.x + hash(i, 2) * B.s / 2, y = B.y - B.s / 2 + ((f + 1) % 1) * B.s; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 22); c.stroke(); } }
      if (st.plus > .05) { const r = 40 * st.plus * (1 + Math.sin(t * 5) * .06); c.setLineDash([8, 9]); c.lineDashOffset = -t * 20; c.strokeStyle = INK; c.lineWidth = 4.5; c.fillStyle = PAPER; c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]); text(c, '+', b.x, b.y + 2, r * 1.5, { weight: 800 }); }
      const y = b.y + b.r + (g.tall ? 92 : 128), sum = `${Array(Math.max(1, tot - 2)).fill(tot).join('×')}`; if (st.cloud > .1) return; if (tot) { if (g.tall) text(c, `${sum} = ${tot ** (tot - 2)}`, b.x, y, 50, { weight: 800 }); else { text(c, sum, b.x, y, 46, { weight: 800 }); text(c, `= ${tot ** (tot - 2)}`, b.x, y + 58, 54, { weight: 800 }); } } else if (s && st.k === 4) text(c, s, b.x, y, 54, { weight: 800 });
    },
  };
}
