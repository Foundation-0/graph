// Distance. A ripple goes one line per beat, and so it cannot help finding the shortest way to everyone.
import { TAU, clamp, dist, ease, hash, lerp, rng, shuffle } from '../util.js';
import { INK, PAPER, blob, eye, print, rope, text } from '../ink.js';
import { critter, hero } from '../critter.js';
import * as G from '../graph.js';
import { Net } from './ripples-net.js';

const pal = { ground: '#3f6bff', shade: ['#3862f2', '#4a75ff', '#335ae0'], hues: ['#ffd400', '#ff5fa2', '#fffdf6', '#ff7a3d', '#8ff0d0'] };
const RING = [PAPER, '#ffd400', '#ff9a3d', '#ff5fa2', '#ff5136', '#8ff0d0', '#7fe7ff', '#d9b3ff', '#fff3b8'], ASLEEP = '#a9bcff', DEEP = '#2f52cf', WET = '#7fe7ff';
let g0; // the game, for the few things drawn outside a room
const upright = (g, P) => P.map(([u, v]) => g.tall ? [v, u] : [u, v]); // phones get the same picture, turned
const part = (P, a, b) => { const n = P.length - 1, at = f => { const q = clamp(f) * n, i = Math.min(n - 1, Math.floor(q)); return { x: lerp(P[i].x, P[i + 1].x, q - i), y: lerp(P[i].y, P[i + 1].y, q - i) }; }; return Array.from({ length: 7 }, (_, i) => at(lerp(a, b, i / 6))); };
const badge = (c, x, y, s, { r = 21, fill = '#ffd400', color = INK, k = 1 } = {}) => { print(c, blob(x, y, r * k, { n: 11, seed: 3 }), { fill, lw: 3.5, off: 0 }); text(c, s, x, y + 1.5, r * 1.2 * k, { color, weight: 800 }); };

// A ripple floods a graph, one line per beat, and leaves everybody wearing their distance.
function pond(g, S, { beat = .36 } = {}) {
  const st = { run: null, rings: [] };
  st.drop = (src, then) => {
    const D = G.bfs(S.graph(), S.nodes.indexOf(src)).dist; st.run = { src, D, t: 0, at: -1, far: Math.max(...D), then };
    S.nodes.forEach((n, i) => { n.d = D[i]; n.color = ASLEEP; n.mood = 'sleep'; n.glyph = null; });
  };
  st.update = dt => {
    for (const r of st.rings) r.t += dt; st.rings = st.rings.filter(r => r.t < 1.3);
    const R = st.run; if (!R) return; R.t += dt;
    while (R.at < Math.floor(R.t / beat) && R.at < R.far) { R.at++; let k = 0; S.nodes.forEach(n => { if (n.d !== R.at) return; n.color = RING[R.at % RING.length]; n.glyph = R.at; n.mood = 'wow'; S.boop(n, 1.5); S.hop(n, 200); st.rings.push({ n, t: 0 }); if (k++ < 3) g.sound.note(R.at + 4 * (k - 1), .26 / k); }); }
    if (R.then && R.t > (R.far + 1.4) * beat) { const f = R.then; R.then = null; S.nodes.forEach(n => { n.mood = 'happy'; }); f(R.far); }
  };
  S.on.drawNode = (c, n) => { if (n.glyph == null) return false; const x = n.x, y = n.y - n.hop; critter(c, { ...n, glyph: ' ' }, g.t, { look: g.pointer }); text(c, n.glyph, x, y + n.r * .47, n.r * 1.02, { weight: 800, outline: n.color }); return true; }; // big enough to read, small enough to keep the eyes
  S.on.drawEdge = (c, e) => {
    const P = S.pts(e), R = st.run; rope(c, P, { color: '#dfe6ff', w: 6, seed: e.seed }); if (!R || e.hidden) return true;
    const a = e.a.d, b = e.b.d, q = R.t / beat, wet = (x, y, d) => rope(c, part(P, x, y), { color: RING[d % RING.length], w: 8, edge: 0, line: null, seed: e.seed });
    if (a === b) { const f = clamp(q - a, 0, .5); if (f > .02) { wet(0, f, a + 1); wet(1 - f, 1, a + 1); } } else { const f = clamp(q - Math.min(a, b)); if (f > .02) a < b ? wet(0, f, b) : wet(1 - f, 1, a); }
    return true;
  };
  st.under = c => { for (const { n, t } of st.rings) { c.strokeStyle = '#6f92ff'; c.lineWidth = 9 * (1 - t / 1.3); c.stroke(blob(n.x, n.y, n.r + t * 74, { sy: .86, seed: n.seed })); } };
  return st;
}
const huge = (g, c, s, bump = 0) => { const k = Math.min(g.hw, g.hh); text(c, s, 0, k * .06, k * (1.75 + bump * .16), { color: DEEP, weight: 800 }); };
const pads = (c, N, t) => { c.fillStyle = '#335ae0'; c.beginPath(); for (const n of N) { const a = n.seed * 2.4 + Math.sin(t * .5 + n.seed) * .12, R = n.r * 1.62; c.moveTo(n.hx, n.hy + 7); c.ellipse(n.hx, n.hy + 7, R, R * .86, 0, a, a + TAU - .55); c.closePath(); } c.fill(); };

// ── things
const duck = (c, x, y, r, t, bite, turn, half) => { // holds one end: lower beak and body behind the dot, upper beak in front of it
  c.save(); c.translate(x, y); c.rotate(turn); const open = (1 - bite) * .6, gulp = Math.sin(t * 2.3) * 3;
  if (half < 0) { print(c, blob(-r * 4.3, r * 1.6, r * 2.8, { sy: .8, seed: 6 }), { fill: '#ffd400', lw: 5 }); print(c, blob(-r * 2.5, -r * .25 + gulp, r * 1.5, { seed: 2 }), { fill: '#ffd400', lw: 5 }); }
  c.save(); c.translate(-r * 1.45, gulp); c.rotate(half * open); const s = -half;
  if (half < 0) print(c, new Path2D(`M0 ${r * .1}C${r * .5} ${r * 1.5} ${r * 1.7} ${r * 1.35} ${r * 2.75} ${r * .82}C${r * 2} ${r * .5} ${r} ${r * .1} 0 ${-r * .1}Z`), { fill: '#e85f22', lw: 5, off: 2 });
  else print(c, new Path2D(`M${-r * .1} ${r * .12}C${r * .1} ${-r * 1.1} ${r * 1.3} ${-r * 1.35} ${r * 2.95} ${-r * .72}C${r * 2.5} ${-r * .3} ${r} ${-r * .5} ${-r * .1} ${r * .12}Z`), { fill: '#ff7a3d', lw: 5, off: 2 });
  c.restore(); if (half > 0) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.ellipse(-r * 2.2, -r * .75 + gulp, r * .4, r * .44, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(-r * 2.08, -r * .72 + gulp, r * .2, 0, TAU); c.fill(); } c.restore();
};
const drop = (c, n, t) => { // water, as a person
  const r = n.r * .92, y = n.y - n.hop; c.save(); c.translate(n.x, y); c.scale(1 + n.squash, 1 - n.squash); const w = Math.sin(t * 2.6) * r * .12;
  print(c, new Path2D(`M${w} ${-r * 1.55}C${r * .25} ${-r * .95} ${r} ${-r * .5} ${r} ${r * .2}A${r} ${r} 0 0 1 ${-r} ${r * .2}C${-r} ${-r * .5} ${-r * .25 + w} ${-r * .95} ${w} ${-r * 1.55}Z`), { fill: WET, lw: 5, off: 4 });
  const m = n.mood, look = g0.pointer ? { x: (g0.pointer.x - n.x) / 160, y: (g0.pointer.y - n.y) / 160 } : { x: Math.sin(t), y: .2 }; for (const k of [-1, 1]) eye(c, k * r * .34, r * .02, r * (m === 'wow' ? .28 : .23), look, m === 'sad' ? .35 : t % 3.7 < .12 ? 1 : 0);
  c.fillStyle = c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); if (m === 'happy') { c.arc(0, r * .5, r * .26, 0, Math.PI); c.closePath(); c.fill(); } else if (m === 'sad') { c.arc(0, r * .78, r * .2, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); } else if (m === 'wow') { c.arc(0, r * .6, r * .12, 0, TAU); c.fill(); } else { c.arc(0, r * .42, r * .2, .2 * Math.PI, .8 * Math.PI); c.stroke(); } c.restore();
};
const cheese = (c, x, y, r) => { c.save(); c.translate(x, y); print(c, new Path2D(`M${-r} ${r * .1}L${r * .75} ${-r * .75}Q${r * 1.15} ${-r * .3} ${r} ${r * .1}V${r * .8}H${-r}Z`), { fill: '#ffd400', lw: 4 }); c.beginPath(); c.moveTo(-r, r * .1); c.lineTo(r, r * .1); c.stroke(); c.fillStyle = '#e09a00'; for (const [a, b, q] of [[-.5, .48, .16], [.15, .4, .12], [.6, .55, .18], [.4, -.22, .13]]) { c.beginPath(); c.arc(a * r, b * r, q * r, 0, TAU); c.fill(); } c.restore(); };
const buoy = (c, x, y, r, t) => { c.save(); c.translate(x, y); c.rotate(Math.sin(t * .8) * .2); c.lineWidth = r * .62; c.strokeStyle = INK; c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.lineWidth = r * .62 - 9; for (let i = 0; i < 8; i++) { c.strokeStyle = i % 2 ? PAPER : '#ff5136'; c.beginPath(); c.arc(0, 0, r, i / 8 * TAU, (i + 1) / 8 * TAU + .02); c.stroke(); } c.restore(); };
const bubble = (c, x, y, r) => { c.fillStyle = '#cfe0ff'; c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * .32, y - r * .36, r * .24, 0, TAU); c.fill(); };

// ── graphs, found by searching thousands and keeping the ones that mislead
const SPIRAL = { n: 17, pos: [[-.55, -.95], [0, -.9], [.55, -.95], [.97, -.55], [.95, .12], [.8, .8], [.28, .95], [-.25, .85], [-.8, .95], [-.97, .35], [-.8, -.3], [-.33, -.35], [.18, -.38], [.5, -.02], [.3, .42], [-.2, .4], [.13, .08]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [1, 12], [12, 15], [3, 13], [5, 13], [2, 12]] };
const DIVE = { n: 14, pos: [[-.18, .16], [-.46, .58], [-.22, .97], [.22, .93], [.55, .55], [.24, .2], [-.95, -.22], [-.42, -.93], [.95, -.76], [-.93, .8], [.94, .76], [-.27, -.42], [.1, -.36], [.5, -.42]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [6, 7], [7, 8], [8, 5], [6, 9], [9, 2], [3, 10], [10, 8], [0, 11], [11, 12], [12, 13], [13, 8]] };
const FUSES = { n: 10, pos: [[-.95, .1], [-.55, -.85], [-.5, .8], [-.2, -.1], [.1, -.9], [.12, .85], [.42, .05], [.62, -.75], [.68, .8], [.97, 0]], edges: [[1, 3, 5], [4, 7, 1], [7, 8, 1], [8, 9, 5], [6, 8, 4], [0, 3, 6], [0, 2, 1], [2, 3, 4], [0, 1, 3], [6, 7, 2], [2, 5, 3], [1, 4, 3], [3, 6, 5], [7, 9, 4], [3, 4, 5], [3, 5, 4]] };
export const NET = { n: 9, pos: [[-.78, .05], [-.42, -.86], [-.4, .84], [-.2, -.08], [.12, .5], [.12, -.9], [.4, -.25], [.42, .95], [.8, .2]], edges: [[6, 8, 6, -1], [0, 3, 7, -1], [2, 4, 4, -1], [7, 8, 5, 1], [1, 5, 4, 1], [4, 7, 3, 1], [3, 4, 5, -1], [4, 5, 6, 1], [2, 3, 7, -1], [0, 1, 6, -1], [5, 6, 4, -1], [0, 2, 5, 1], [4, 8, 6, 1]] };
// A maze is grown, not drawn: wander until stuck, back up, wander again. (Which is to say: deep first.)
function maze(w, h, seed) {
  const r = rng(seed), seen = new Set([0]), st = [0], edges = [];
  while (st.length) {
    const v = st[st.length - 1], x = v % w, y = Math.floor(v / w), N = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h).map(([a, b]) => b * w + a).filter(u => !seen.has(u));
    if (!N.length || (st.length > 9 && r() < .12)) { st.pop(); continue; }
    const u = N[Math.floor(r() * N.length)]; seen.add(u); edges.push([v, u]); st.push(u);
  }
  return { n: w * h, edges };
}

export default {
  pal, scale: [0, 2, 4, 7, 9], root: 53,
  backdrop(ctx, F, t) { // lily pads the size of houses, and somebody large underneath who minds their own business
    const R = Math.min(F.w, F.h); const pad = (x, y, r, a, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a, a + TAU - .5); ctx.closePath(); ctx.fill(); };
    pad(F.x + F.w * .95, F.y + F.h * .1, R * .42, 2 + Math.sin(t * .1) * .1, '#4a75ff'); pad(F.x + F.w * .04, F.y + F.h * .92, R * .36, -.8 + Math.sin(t * .13) * .1, '#4a75ff'); pad(F.x + F.w * .22, F.y + F.h * .06, R * .17, 1.2 + Math.sin(t * .2) * .1, '#4670fb');
    const k = (t * 26 % (F.w + 900)) - 450, x = F.x + k, y = F.y + F.h * (.62 + .1 * Math.sin(t * .11)), w = Math.sin(t * 1.4) * 14; ctx.fillStyle = '#3862f2'; ctx.beginPath(); ctx.moveTo(x + 190, y); ctx.bezierCurveTo(x + 120, y - 96, x - 60, y - 80, x - 170, y - 8 + w * .4); ctx.lineTo(x - 262, y - 62 + w); ctx.quadraticCurveTo(x - 226, y + w * .6, x - 262, y + 66 + w); ctx.lineTo(x - 170, y + 10 + w * .4); ctx.bezierCurveTo(x - 60, y + 86, x + 120, y + 92, x + 190, y); ctx.fill();
  },
  face(ctx, t) { for (let i = 3; i >= 0; i--) { const r = 24 + ((i + t * .55) % 4) * 22; ctx.strokeStyle = i % 2 ? '#ffd400' : PAPER; ctx.lineWidth = 8 * clamp((112 - r) / 36); if (ctx.lineWidth > .5 && r < 111) ctx.stroke(blob(0, 0, r, { n: 26, seed: i })); } critter(ctx, { x: 0, y: 0, r: 30, color: '#ff5fa2', seed: 12, mood: 'wow', shape: 'dot' }, t); },
  gift(ctx, r, t) { // a snorkel. it still has some pond in it
    const w = Math.sin(t * 2.6) * r * .05, P = [{ x: -r * .45, y: r * .3 }, { x: -r * 1.02, y: r * .42 }, { x: -r * 1.24, y: 0 }, { x: -r * 1.2, y: -r * .7 }, { x: -r * 1.16 + w, y: -r * 1.42 }];
    rope(ctx, P, { color: '#ffd400', w: r * .2, edge: r * .08 }); rope(ctx, [{ x: -r * 1.175 + w * .7, y: -r * 1.12 }, { x: -r * 1.16 + w, y: -r * 1.44 }], { color: '#ff5136', w: r * .23, edge: r * .08, cap: 'butt' });
    const f = t * .6 % 1; if (f < .7) { ctx.lineWidth = r * .06; ctx.strokeStyle = INK; ctx.fillStyle = '#cfe0ff'; ctx.beginPath(); ctx.arc(-r * 1.16 + Math.sin(f * 9) * r * .1, -r * (1.6 + f * .6), r * (.06 + f * .1), 0, TAU); ctx.fill(); ctx.stroke(); }
  },
  words: [
    { id: 'centre', say: 'the dot that is never far from anyone.', ground: '#ff9a3d', mini(c, t) { const g = { n: 10, edges: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [2, 7], [3, 8], [3, 9]] }, D = G.bfs(g, 0).dist, P = [[4, 6], ...[-90, 30, 150].map(a => [34 * Math.cos(a * TAU / 360), 34 * Math.sin(a * TAU / 360)]), ...[-122, -58, -2, 62, 118, 182].map(a => [62 * Math.cos(a * TAU / 360), 62 * Math.sin(a * TAU / 360)])].map(([x, y]) => ({ x, y })), q = t % 3.2 * 1.6; for (const r of [36, 64]) { c.strokeStyle = '#dfe6ff'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } g.edges.forEach(([a, b], i) => { rope(c, [P[a], P[b]], { color: '#a9bcff', w: 4, edge: 2, seed: i }); const f = clamp(q - D[a]); if (f > 0) rope(c, part([P[a], P[b]], 0, f), { color: RING[D[b]], w: 5, edge: 0, line: null, seed: i }); }); P.forEach((p, i) => critter(c, { ...p, r: i ? 9 : 15, color: q >= D[i] ? ['#ff5fa2', ...RING.slice(1)][D[i]] : ASLEEP, seed: i + 2, mood: q >= D[i] ? 'happy' : 'sleep' }, t)); } },
    { id: 'distance', say: 'the fewest steps. never mind how many metres.', ground: '#8ff0d0', mini(c, t) { const P = [[-58, 34], [-30, -40], [18, 30], [54, -34]].map(([x, y]) => ({ x, y })), q = t * 1.3 % 4.6; for (let i = 0; i < 3; i++) rope(c, [P[i], P[i + 1]], { color: q > i + 1 ? '#ffd400' : '#dfe6ff', w: 6, edge: 3, seed: i }); P.forEach((p, i) => critter(c, { ...p, r: 17, color: q >= i ? RING[i || 5] : ASLEEP, glyph: q >= i ? i : null, seed: 1 }, t)); const k = Math.min(2.999, q), i = Math.floor(k), f = ease.inOut(k - i); hero(c, lerp(P[i].x, P[i + 1].x, f), lerp(P[i].y, P[i + 1].y, f) - 24 - Math.sin(f * Math.PI) * 12, 9, t, { walking: q < 3, step: t * 13, mood: 'happy' }); } },
    { id: 'wide', say: 'nearest first, always. also called breadth first.', ground: WET, mini(c, t) { tree(c, t, true); } },
    { id: 'deep', say: 'one way until it ends, then back. also called depth first.', ground: '#ff5fa2', mini(c, t) { tree(c, t, false); } },
    { id: 'dijkstra', say: 'always the nearest next. your map does this all day.', ground: '#ff7a3d', mini(c, t) { const P = [[-52, 6], [2, -48], [8, 44], [56, -2]].map(([x, y]) => ({ x, y })), E = [[0, 1, 2], [0, 2, 4], [1, 2, 1], [1, 3, 5], [2, 3, 2]], T = [0, 2, 3, 5], q = t * 1.5 % 7; for (const [a, b, w] of E) { rope(c, [P[a], P[b]], { color: '#cbb', w: 2.5, edge: 0, line: null }); for (let i = 0; i < w; i++) { const burn = q > T[a] + i + .5 || q > T[b] + w - i - .5; if (!burn) { const f = (i + .5) / w * .62 + .19; print(c, blob(lerp(P[a].x, P[b].x, f), lerp(P[a].y, P[b].y, f), 6, { n: 8, seed: i }), { fill: '#ffd400', lw: 2.5, off: 0 }); } } } P.forEach((p, i) => { critter(c, { ...p, r: 13, color: q >= T[i] ? '#ff5136' : '#3f6bff', glyph: q >= T[i] ? T[i] : null, seed: 4, squash: q >= T[i] ? Math.exp(-(q - T[i]) * 4) * .4 : 0 }, t); }); } },
    { id: 'shortest', word: 'shortest path', say: 'pull two dots apart. it is the string that goes tight.', ground: '#ffd400', mini(c, t) { const f = ease.inOut(clamp(1.35 * Math.sin(t * 1.5) * .5 + .5)), a = { x: lerp(-34, -62, f), y: 0 }, b = { x: lerp(34, 62, f), y: 0 }, m = { x: lerp(-6, 8, f), y: lerp(26, 0, f) }, tight = f > .97, z = (p, q, s) => [p, { x: (p.x + q.x) / 2 + s * .2, y: (p.y + q.y) / 2 + s }, q], w = tight ? Math.sin(t * 60) * 2 : 0; rope(c, z(a, b, lerp(-74, -58, f)), { color: '#a9bcff', w: 5, edge: 2.5, seed: 1 }); rope(c, z(a, { x: 4, y: lerp(58, 50, f) }, 18), { color: '#a9bcff', w: 5, edge: 2.5, seed: 2 }); rope(c, z({ x: 4, y: lerp(58, 50, f) }, b, 18), { color: '#a9bcff', w: 5, edge: 2.5, seed: 3 }); for (const [p, q] of [[a, m], [m, b]]) rope(c, z(p, q, lerp(14, 0, f) + w), { color: tight ? '#ff5136' : PAPER, w: 6, edge: 3, seed: 5 }); [a, b, m, { x: 4, y: lerp(58, 50, f) }].forEach((p, i) => critter(c, { ...p, r: i < 2 ? 14 : 9, color: ['#ff5fa2', '#ff5fa2', '#8ff0d0', '#8ff0d0'][i], seed: i + 3, mood: tight && i < 2 ? 'wow' : 'calm' }, t)); } },
  ],
  rooms: [centre, breath, flood, fuses, strings],
};
function tree(c, t, wide) { // the same tree eaten in two ways
  const P = [[-0, -56], [-36, -8], [36, -8], [-56, 44], [-18, 44], [18, 44], [56, 44]].map(([x, y]) => ({ x, y })), g = { n: 7, edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]] };
  g.edges.forEach(([a, b], i) => rope(c, [P[a], P[b]], { color: '#e9e2d0', w: 9, edge: 2.5, seed: i }));
  if (wide) { const q = t * 1.1 % 3.4, D = [0, 1, 1, 2, 2, 2, 2]; g.edges.forEach(([a, b], i) => { const f = clamp(q - D[a]); if (f > 0) rope(c, part([P[a], P[b]], 0, f), { color: '#3f6bff', w: 9, edge: 0, line: null, seed: i }); }); P.forEach((p, i) => print(c, blob(p.x, p.y, 11, { n: 10, seed: i }), { fill: q >= D[i] ? '#7fe7ff' : PAPER, lw: 3, off: 0 })); return; }
  const S = G.dfs(g, 0).steps, q = t * 3 % (S.length + 1.5), k = Math.min(S.length, Math.floor(q)), body = [0], seen = new Set([0]); S.slice(0, k).forEach(s => { if (s.back) body.pop(); else { body.push(s.to); seen.add(s.to); } }); const s = S[k], pts = body.map(i => P[i]); let h = pts[pts.length - 1]; if (s) { const f = q - k; h = { x: lerp(P[s.from].x, P[s.to].x, f), y: lerp(P[s.from].y, P[s.to].y, f) }; if (s.back) pts.pop(); }
  P.forEach((p, i) => print(c, blob(p.x, p.y, 11, { n: 10, seed: i }), { fill: seen.has(i) ? '#ffc2dc' : PAPER, lw: 3, off: 0 })); const L = [{ x: 0, y: -74 }, ...pts, h].flatMap((p, i, A) => i ? [{ x: (p.x + A[i - 1].x) / 2, y: (p.y + A[i - 1].y) / 2 }, p] : [p]); rope(c, L, { color: '#ff5fa2', w: 9, edge: 3 }); critter(c, { ...h, r: 12, color: '#ff5fa2', seed: 12, shape: 'dot' }, t);
}

// 1 ── who hears first. The middle of the picture is the worst place to start.
function centre(g) {
  const S = g.newStage({ move: false, r: 30 }), N = S.load({ ...SPIRAL, pos: upright(g, SPIRAL.pos) }, { node: i => ({ color: ASLEEP, mood: 'sleep', seed: i + 3 }) }), W = pond(g, S), ecc = G.eccentricity(S.graph()), best = Math.min(...ecc); let won = false, bent = null, tries = 0;
  S.phys.spring = 0; g.say('everybody is asleep. poke one.'); g.ghost([{ from: N[16] }]);
  const bend = src => { // the same graph, drawn honestly: every ring is one step
    const g0 = S.graph(), { dist: D, prev } = G.bfs(g0, N.indexOf(src)), far = Math.max(...D), kids = N.map((_, i) => prev.map((p, j) => p === i ? j : -1).filter(j => j >= 0)), leaves = i => kids[i].length ? kids[i].reduce((s, j) => s + leaves(j), 0) : 1; let least = Infinity, P; bent = far;
    const lay = K => { const Q = []; const go = (i, a, b) => { const q = (a + b) / 2, R = D[i] / far; Q[i] = { x: Math.cos(q) * R, y: Math.sin(q) * R }; let x = a; const L = leaves(i); for (const j of K[i]) { const w = (b - a) * leaves(j) / L; go(j, x, x + w); x += w; } }; go(N.indexOf(src), -.35, TAU - .35); return Q; };
    for (let i = 0; i < 240 && least; i++) { const Q = lay(kids.map(k => i ? shuffle(k) : k)), x = G.crossings(g0, Q).length; if (x < least) { least = x; P = Q; } } // siblings may stand in any order; take the calmest
    N.forEach((n, i) => { n.hx = P[i].x * (g.hw - 58); n.hy = P[i].y * (g.hh - 40); });
  };
  S.on.tap = n => {
    if (won) bend(n);
    W.drop(n, far => {
      n.score = far; tries++; if (won) return; if (far > best) { g.say(tries === 1 ? `${far} beats. who could wake them quicker?` : far === best + 1 ? `${far}. so close.` : `${far} beats.`); return; }
      won = true; g.say(`${far} beats. now see the pond from here.`); g.after(1.1, () => { bend(n); g.sound.whoosh(.7); N.forEach(m => { m.score = null; }); }); g.after(2.4, () => { g.win({ say: 'the middle of a graph is not the middle of the picture.', words: ['centre'] }); });
    });
  };
  return {
    update: W.update, hint: () => { // walk downhill from the best try so far
      if (won) return [{ from: N[16] }]; const i = N.reduce((b, n, k) => n.score != null && (b < 0 || n.score < N[b].score) ? k : b, -1); if (i < 0) return [{ from: N[16] }]; return [{ from: N[G.adj(S.graph())[i].map(x => x.to).sort((a, b) => ecc[a] - ecc[b])[0]] }]; },
    under(c, t) { const R = W.run; if (bent) for (let d = bent; d; d--) { c.fillStyle = d % 2 ? '#4a75ff' : '#3862f2'; c.beginPath(); c.ellipse(0, 0, d / bent * (g.hw - 58), d / bent * (g.hh - 40), 0, 0, TAU); c.fill(); } if (R && R.at >= 0 && !bent) { const q = R.t / .36 - R.at; huge(g, c, R.at, Math.max(0, 1 - q * 2.5)); } if (!bent) pads(c, N, t); W.under(c); },
    over(c) { N.forEach(n => { if (n.score != null) badge(c, n.x + n.r * .95, n.y - n.r * .95 - n.hop, n.score, { r: 18, fill: n.score === best ? '#ffd400' : PAPER }); }); },
  };
}

// 2 ── one breath per step. The dot next door is the furthest way round.
function breath(g) {
  const S = g.newStage({ walk: true, move: false, r: 30 }), N = S.load({ ...DIVE, pos: upright(g, DIVE.pos) }, { node: i => ({ color: i === 5 ? '#ffd400' : i === 0 ? '#8ff0d0' : ASLEEP, seed: i + 5 }) }), W = pond(g, S, { beat: .5 }), A = N[0], B = N[5], need = G.bfs(S.graph(), 0).dist[5]; let air = need, tries = 0, done = false, pops = [];
  const start = () => { air = need; S.putWalker(A, { r: 21 }); S.walker.y -= 80; S.locked = false; g.sound.boing(); };
  S.phys.spring = 0; start(); B.mood = 'happy'; g.say('one step, one breath. swim to the ring.'); g.ghost([{ from: A, to: N[6] }]);
  S.on.step = () => air > 0 && !done; S.on.canWalk = () => !done;
  S.on.arrive = n => {
    air--; g.sound.pop(air * 2); pops.push({ x: S.walker.x, y: S.walker.y - 60, t: 0 }); if (n === B) { done = true; proof(); return; }
    if (air <= 0) { S.locked = true; tries++; const w = S.walker; w.queue.length = 0; w.mood = 'sad'; g.sound.no(); g.say(['out of breath. it looked so near.', 'glub.', 'maybe swim away from it first.', 'glub. again.'][Math.min(3, tries - 1)]); g.after(.5, () => { w.mood = 'wow'; w.lift ??= n.r * .9 + w.r * .6; g.tween(w, { lift: g.hh * 2.4 }, 1.1, ease.in).then(start); }); }
  };
  async function proof() { S.walker.mood = 'happy'; S.walker.lift ??= 42; g.tween(S.walker, { lift: 74 }, .4); g.sparks(B.x, B.y, 24); await g.wait(.9); g.say('is there a shorter way? ask the water.'); await g.wait(1); W.drop(A, async () => { g.say(`the ripple tried every way at once. ${need} beats.`); S.boop(B, 2); await g.wait(2.2); g.win({ say: 'one step, one ring. nobody beats the ripple.', words: ['distance'] }); }); }
  S.on.tap = n => { if (done && W.run && !W.run.then) W.drop(n, () => {}); };
  return {
    update(dt) { W.update(dt); for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < .4); if (done && W.run) S.opts.walk = false; },
    hint() { if (!S.walker || S.locked || done) return []; const at = S.walkerAt, p = G.shortestPath(S.graph(), N.indexOf(at), 5); return p.length - 1 > air ? null : p.slice(1).map((v, i) => ({ from: N[p[i]], to: N[v] })); },
    under(c, t) { if (W.run && W.run.at >= 0) huge(g, c, W.run.at, Math.max(0, 1 - (W.run.t / .5 - W.run.at) * 2.5)); pads(c, N.filter(n => n !== B), t); buoy(c, B.x, B.y, 50, t); W.under(c); },
    over(c, t) { const w = S.walker; if (!w || done) return; const y = w.y - (w.lift ?? w.node.r * .9 + w.r * .6) - 34; for (let i = 0; i < air; i++) { const q = (i - (air - 1) / 2) * 31, b = Math.sin(t * 2.4 + i * 1.3) * 4; bubble(c, w.x + q, y - 20 + Math.abs(q) * .16 + b, 14); } for (const p of pops) { c.strokeStyle = INK; c.lineWidth = 3.5; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, r = 12 + p.t * 60; c.beginPath(); c.moveTo(p.x + Math.cos(a) * r, p.y - 20 + Math.sin(a) * r); c.lineTo(p.x + Math.cos(a) * (r + 9), p.y - 20 + Math.sin(a) * (r + 9)); c.stroke(); } } },
    nope: { truth: false, tease: `${need} breaths are enough. promise.` },
  };
}

// 3 ── water or worm. Then hide the cheese so that the loser wins.
function flood(g) {
  g0 = g;
  const w = 8, h = 5, M = maze(w, h, 127), wide = G.bfs(M, 0), deep = G.dfs(M, 0), byWater = [], byWorm = [0]; wide.order.forEach((v, i) => { byWater[v] = i; }); deep.steps.forEach((s, i) => { if (!s.back) byWorm[s.to] = i + 1; });
  const S = g.newStage({ r: 30 }), cell = v => { const u = (v % w) / (w - 1) * 2 - 1, q = Math.floor(v / w) / (h - 1) * 2 - 1; return g.tall ? { x: q * (g.hw - 72), y: u * (g.hh - 235) } : { x: u * (g.hw - 235), y: q * (g.hh - 72) }; }, near = p => { let b = 0; for (let v = 1; v < M.n; v++) if (dist(cell(v), p) < dist(cell(b), p)) b = v; return b; };
  S.phys.spring = 0; const [a, b] = g.tall ? [[0, -.99], [0, .99]] : [[-.99, 0], [.99, 0]], wet = S.node({ u: a[0], v: a[1], r: 50, color: WET, shape: 'drop', seed: 14, fixed: true }), worm = S.node({ u: b[0], v: b[1], r: 40, color: '#ff5fa2', shape: 'dot', seed: 12, fixed: true }), ch = S.node({ x: 0, y: 0, r: 30, ghost: true });
  const put = v => { at = v; const p = cell(v); ch.hx = p.x; ch.hy = p.y; }; let at = 27, stage = 'bet', bet = null, race = null, tries = 0, last = null; put(27); ch.x = ch.hx; ch.y = ch.hy; const open = { k: 1 }; let free = false; // after the win: hide it anywhere, as often as you like
  g.say('who finds the cheese first? water, or worm?'); g.ghost([{ from: wet }, { from: worm }]);
  const go = () => { race = { q: 0, k: 0 }; ch.ghost = true; ch.eaten = false; stage = 'race'; wet.mood = worm.mood = 'wow'; ch.mood = 'calm'; }, end = async who => {
    stage = 'end'; race.q = race.k; const late = Math.max(byWorm[at], byWater[at]); last = who; // the loser hurries on to the cheese, so both numbers are earned
    if (who === 'tie') { wet.mood = worm.mood = 'happy'; S.hop(wet, 300); S.hop(worm, 300); g.sound.pop(4); if (!free) g.say('a tie. both went the same way.'); await g.wait(.9); ch.ghost = false; stage = free ? 'free' : 'hide'; return; }
    ch.eaten = who === 'worm'; const win = who === 'water' ? wet : worm, lose = win === wet ? worm : wet; win.mood = 'happy'; S.hop(win, 420); g.sparks(ch.x, ch.y, 18, ['#ffd400']); g.sound.chord([0, 4, 7], .08); await g.wait(.5); await g.tween(race, { q: late }, clamp((late - race.k) / 32, .2, 1.5), ease.linear); lose.mood = 'sad'; if (free) { await g.wait(.4); stage = 'free'; ch.eaten = ch.ghost = false; return; }
    if (!tries++) { g.say(bet === win ? 'you know your water.' : 'the worm went deep. the water went wide.'); await g.wait(2.1); g.say('now hide the cheese so that the worm wins.'); bet = worm; ch.ghost = false; stage = 'hide'; g.ghost(null); return; }
    if (who === 'worm') { g.say('a maze is only a graph wearing walls.'); await g.wait(.7); g.sound.whoosh(.8); g.tween(open, { k: 0 }, 1.6, ease.inOut); await g.wait(2.6); g.win({ say: 'water goes wide. the worm goes deep. each has its luck.', words: ['wide', 'deep'] }); stage = 'free'; free = true; await g.wait(1.2); ch.eaten = ch.ghost = false; return; }
    g.say(['water again. where does the worm go first?', 'watch which way the worm turns first.', 'the worm hates going back. use that.'][Math.min(2, tries - 2)]); await g.wait(.6); ch.ghost = false; stage = 'hide';
  };
  S.on.tap = n => { if (stage !== 'bet' || n === ch) return; bet = n; S.hop(n); g.say('one square a beat, each.'); stage = 'ready'; g.after(1, go); };
  S.on.drop = n => { if (n !== ch || (stage !== 'hide' && stage !== 'free')) return; const v = near(n); if (!v) { g.sound.no(); return; } put(v); g.sound.pop(3); stage = 'ready'; g.after(.55, go); };
  S.on.tapEmpty = p => { if (stage === 'hide' || stage === 'free') { ch.hx = p.x; ch.hy = p.y; S.on.drop(Object.assign(ch, { x: p.x, y: p.y })); } };
  S.on.drawNode = (c, n) => { if (n === ch) { if (last === 'worm' && ch.eaten) return true; cheese(c, n.x, n.y - n.hop - (n.held ? 12 : Math.sin(g.t * 3) * 2), 27 * (n.held ? 1.2 : 1)); return true; } if (n === worm) { const q = [[0, 10], [-26, 44], [-8, 70], [22, 62], [42, 52], [62, 66]].map(([x, y], i) => ({ x: n.x + x, y: n.y - n.hop + y + Math.sin(g.t * 3 - i) * 4 })); rope(c, q, { color: '#ff5fa2', w: 26, edge: 4 }); rope(c, q, { color: '#ffb3d3', w: 24, edge: 0, line: null, dash: [4, 13], cap: 'butt' }); } if (n === bet && stage !== 'free') { const k = n.r + 20, P = blob(n.x, n.y - n.hop, k + Math.sin(g.t * 5) * 2, { shape: 'flower', n: 40, rot: g.t * .5 }); print(c, P, { fill: '#ffd400', lw: 4 }); } if (n === wet) { drop(c, n, g.t); return true; } return false; };
  // corridors: one fat line through the graph. Pull the walls in and only the graph is left.
  const path = (c, segs, width, color, line) => { const P = new Path2D(); for (const [p, q] of segs) { P.moveTo(p.x, p.y); P.lineTo(q.x, q.y); } c.lineCap = c.lineJoin = 'round'; if (line) { c.strokeStyle = INK; c.lineWidth = width + 9; c.stroke(P); } c.strokeStyle = color; c.lineWidth = width; c.stroke(P); };
  return {
    update(dt) { if (stage !== 'race') return; const R = race; R.q += dt * 7.5; while (R.k < Math.floor(R.q) && stage === 'race') { R.k++; if (R.k % 2) g.sound.note(Math.min(14, wide.dist[wide.order[Math.min(R.k, M.n - 1)]]), .09, 0, .2); const a = byWorm[at] === R.k, b = byWater[at] === R.k; if (a || b) end(a && b ? 'tie' : a ? 'worm' : 'water'); } },
    under(c, t) {
      const seg = M.edges.map(([p, q]) => [cell(p), cell(q)]), step = Math.min(dist(cell(0), cell(1)), dist(cell(0), cell(w))), k = open.k, wide0 = lerp(8, step * .7, k);
      if (k > .02) print(c, box(cell(0), cell(M.n - 1), step * .62), { fill: '#00b8a9', lw: 5, off: 6 });
      path(c, seg, wide0, k > .3 ? '#fff3c9' : PAPER, true); const R = race;
      if (R) {
        const qw = Math.min(R.q, byWater[at]), wd = Math.floor(qw), q = Math.min(R.q, byWorm[at]), done = Math.floor(q), f = q - done, fill = []; for (let i = 1; i <= Math.min(wd + 1, M.n - 1); i++) { const v = wide.order[i], p = cell(wide.prev[v]), z = cell(v), e = i <= wd ? 1 : qw - wd; if (!e) break; fill.push([p, { x: lerp(p.x, z.x, e), y: lerp(p.y, z.y, e) }]); } path(c, fill, wide0 - 4, WET);
        const body = [0], seen = new Set([0]); deep.steps.slice(0, done).forEach(s => { if (s.back) body.pop(); else { body.push(s.to); seen.add(s.to); } }); const s = deep.steps[done]; c.fillStyle = '#ff5fa2'; seen.forEach(v => { const p = cell(v); c.beginPath(); c.arc(p.x, p.y, lerp(4, 7, k), 0, TAU); c.fill(); });
        const L = body.map(cell); let H = L[L.length - 1]; if (s && f > 0) { const p = cell(s.from), z = cell(s.to); H = { x: lerp(p.x, z.x, f), y: lerp(p.y, z.y, f) }; if (s.back) L.pop(); L.push(H); }
        const wig = L.flatMap((p, i) => i ? [0.33, .66, 1].map(e => { const o = L[i - 1], l = dist(o, p) || 1, s2 = Math.sin((i + e) * 6 + t * 7) * step * .06 * (e < 1 ? 1 : 0); return { x: lerp(o.x, p.x, e) - (p.y - o.y) / l * s2, y: lerp(o.y, p.y, e) + (p.x - o.x) / l * s2 }; }) : [p]);
        if (wig.length > 1) { rope(c, wig, { color: '#ff5fa2', w: step * .26, edge: 4 }); rope(c, wig, { color: '#ffb3d3', w: step * .26 - 2, edge: 0, line: null, dash: [4, 15], cap: 'butt' }); } critter(c, { ...H, r: step * .22, color: '#ff5fa2', seed: 12, shape: 'dot', mood: worm.mood }, t);
      } else { const p = cell(0); print(c, blob(p.x, p.y, step * .24, { n: 14 }), { fill: INK, lw: 0, off: 0 }); }
      if (k < .9) for (let v = 0; v < M.n; v++) { const p = cell(v), r = 17 * (1 - k); if (r > 2) print(c, blob(p.x, p.y, r, { n: 9, seed: v }), { fill: RING[wide.dist[v] % RING.length], lw: 3.5, off: 0 }); }
    },
    over(c) { if (race && stage !== 'free') for (const [n, v] of [[wet, byWater[at]], [worm, byWorm[at]]]) badge(c, n.x + n.r * .8, n.y - n.r * 1.05, Math.min(Math.floor(race.q), v), { r: 23, fill: stage !== 'race' && (last === 'tie' || (last === 'water') === (n === wet)) ? '#ffd400' : PAPER }); },
    hint: () => stage === 'bet' ? [{ from: wet }, { from: worm }] : stage === 'hide' ? [{ from: ch, to: () => cell(byWorm.reduce((b, k, v) => byWater[v] - k > byWater[b] - byWorm[b] ? v : b, 1)) }] : [],
    resize() { put(at); },
  };
}
const box = (p, q, m) => { const x = Math.min(p.x, q.x) - m, y = Math.min(p.y, q.y) - m, X = Math.max(p.x, q.x) + m, Y = Math.max(p.y, q.y) + m, r = m * .7; return new Path2D(`M${x + r} ${y}H${X - r}Q${X} ${y} ${X} ${y + r}V${Y - r}Q${X} ${Y} ${X - r} ${Y}H${x + r}Q${x} ${Y} ${x} ${Y - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`); };

// 4 ── floating mines and beaded fuses. Say who goes next, every time, and you are Dijkstra.
function fuses(g) {
  const S = g.newStage({ move: false, r: 33 }), N = S.load({ ...FUSES, pos: upright(g, FUSES.pos) }, { node: i => ({ color: ['#ff5136', '#ff5fa2', '#8ff0d0', '#ffd400', '#d9b3ff', '#ff9a3d', '#ff5fa2', '#8ff0d0', '#ffd400', '#ff9a3d'][i], seed: i + 50 }) }), { dist: D, order } = G.dijkstra(S.graph(), 0), via = G.dijkstra(S.graph(), 0).via; let T = -1, want = 0, k = 0, miss = 0, lit = false;
  S.phys.spring = 0; S.edges.forEach(e => { e.T = [D[N.indexOf(e.a)], D[N.indexOf(e.b)]]; }); g.say('each bead burns for one beat. light the red one.'); g.ghost([{ from: N[0] }]);
  const popped = n => T >= D[n.i] - .001, bang = n => { n.mood = 'dizzy'; S.hop(n, 420); S.boop(n, 2.2); g.sparks(n.x, n.y, 18, ['#ff5136', '#ffd400', PAPER]); g.sound.noise(.16, 260, .35, 90); g.sound.note(D[n.i], .3); n.soot = 1; };
  const burn = async to => { S.locked = true; const from = Math.max(0, T); for (let b = Math.floor(from); b < to; b++) { const o = { T }; await g.tween(o, { T: b + 1 }, .2, ease.linear, () => { T = o.T; }); g.sound.tick(); } T = to; S.locked = false; };
  S.on.tap = async n => {
    if (!lit) { if (n !== N[0]) { g.sound.no(); S.shake(n); return; } lit = true; T = 0; bang(n); k = 1; await g.wait(.5); g.say('who goes next?'); return; }
    if (popped(n) || k >= N.length) return; const next = D[order[k]];
    if (D[n.i] > next) { miss++; g.sound.no(); S.shake(n); n.mood = 'grr'; g.after(.7, () => { if (!popped(n)) n.mood = 'calm'; }); g.say(['not yet. somebody goes sooner.', 'which flame has the fewest beads left?', 'all flames burn at once. fewest beads left goes next.'][Math.min(2, miss - 1)]); return; }
    await burn(next); bang(n); k++; if (k === 2) g.say('and next?'); if (k === 4) g.say('all flames burn at once. keep going.');
    if (k === N.length) { { const o = { T }; g.tween(o, { T: T + 6 }, 1.2, ease.linear, () => { T = o.T; }); } await g.wait(1.3); want = 1; g.say('every flame took the quickest way.'); via.forEach((e, i) => e >= 0 && g.after(D[i] * .12, () => { S.pluck(S.edges[e]); })); await g.wait(1.6); g.win({ say: 'always the nearest next. that is the whole trick.', words: ['dijkstra'] }); }
  };
  S.on.drop = n => S.on.tap(n); // a wobbly tap is still a tap
  S.on.drawEdge = (c, e) => {
    const P = S.pts(e), w = e.weight, [a, b] = e.T, tree = want && via.some(i => i === e.i), L = dist(e.a, e.b) || 1, m = 46 / L; rope(c, P, { color: tree ? '#ffd400' : lit && T > Math.min(a, b) ? '#2b48b5' : '#dfe6ff', w: tree ? 12 : 4, edge: tree ? 4 : 2.5, seed: e.seed }); if (tree) return true;
    const pos = f => part(P, lerp(m, 1 - m, f), 1)[0], fa = T >= a ? clamp((T - a) / w) : 0, fb = T >= b ? clamp((T - b) / w) : 0;
    for (let i = 0; i < w; i++) { const f = (i + .5) / w; if (lit && (f <= fa || 1 - f <= fb)) continue; const p = pos(f); print(c, blob(p.x, p.y, 12, { n: 9, seed: i + e.seed }), { fill: PAPER, lw: 3.5, off: 0 }); }
    if (lit) for (const [f, on] of [[fa, T >= a && fa + fb < 1], [1 - fb, T >= b && fa + fb < 1]]) if (on) { const p = pos(f), s = 15 + Math.sin(g.t * 30 + e.seed) * 2.5; print(c, blob(p.x, p.y - 4, s, { shape: 'drop', seed: e.seed, amp: .1 }), { fill: '#ff5136', lw: 3.5, off: 0 }); c.fillStyle = '#ffd400'; c.fill(blob(p.x, p.y, s * .5, { n: 8, seed: 2 })); }
    return true;
  };
  S.on.drawNode = (c, n) => { // horns, because it is a mine
    const y = n.y - n.hop; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, R = n.r; print(c, blob(n.x + Math.cos(a) * R * 1.1, y + Math.sin(a) * R * 1.1, 7.5, { n: 7, seed: i }), { fill: n.soot ? '#39415f' : n.color, lw: 3.5, off: 0 }); }
    if (n.soot && n.color !== '#5a6488') n.color = '#5a6488'; return false;
  };
  return { under: (c, t) => pads(c, N, t), over(c) { N.forEach(n => { if (n.soot) badge(c, n.x + 27, n.y - 31 - n.hop, D[n.i], { r: 19 }); }); }, hint: () => lit ? k < N.length ? [{ from: N[order[k]] }] : [] : [{ from: N[0] }] };
}

// 5 ── no numbers, no search, no flood. Just pull.
function strings(g) {
  const A = 0, B = 8, gr = { n: NET.n, edges: NET.edges }, all = NET.edges.map((_, i) => i), best = (a, b) => { const x = G.dijkstra(gr, a).dist, y = G.dijkstra(gr, b).dist; return { len: x[b], on: new Set(all.filter(i => { const [p, q, w] = NET.edges[i]; return Math.min(x[p] + w + y[q], x[q] + w + y[p]) === x[b]; })) }; };
  const S = g.newStage({ r: 31, physics: 'free' }), N = NET.pos.map((_, i) => S.node({ x: 0, y: 0, i, color: i === A || i === B ? '#ff5fa2' : ['#ffd400', '#8ff0d0', '#ff9a3d'][i % 3], seed: i + 21, r: i === A || i === B ? 36 : 29 })); let net, nail, turn, route = [A], phase = 'guess', bite = 0, away = 1, goal = B, hold = 0, first = null, seen = new Set(), glow = new Set(), guess = 0;
  NET.edges.forEach(([a, b, w]) => S.edge(N[a], N[b], { weight: w }));
  const build = () => { // long side for pulling; one bead is as long as the furthest pair allows
    const L = Math.max(g.hw, g.hh); turn = g.tall ? TAU / 4 : 0; nail = g.tall ? { x: 0, y: -L + 118 } : { x: -L + 118, y: 0 }; const far = Math.max(...N.flatMap((_, i) => G.dijkstra(gr, i).dist)), unit = (2 * L - 205) / (far + .25);
    let P = upright(g, NET.pos).map(([u, v]) => ({ x: u * (g.hw - 58) * (g.tall ? .86 : .8), y: v * (g.hh - 58) * (g.tall ? .8 : .86) })); const k = Math.min(1, ...NET.edges.map(([a, b, w]) => w * unit / dist(P[a], P[b]) * .985)); P = P.map(p => ({ x: p.x * k, y: p.y * k })); net = new Net(P, NET.edges.map(([a, b, w, s]) => [a, b, w, g.tall ? -s : s]), unit); if (phase !== 'guess') { net.grab('nail', goalNail); heldNow = -1; } // turning the picture over turns the bows over
  }; let goalNail = A, heldNow = -1; build(); N.forEach((n, i) => { n.x = net.K[i].x; n.y = net.K[i].y; });
  g.say('count beads. what is the shortest way, pink to pink?'); g.ghost([{ from: N[A] }, { from: N[B] }]);
  const len = r => r.slice(1).reduce((s, v, i) => s + NET.edges[S.edges.indexOf(S.between(N[r[i]], N[v])[0])][2], 0), isOn = i => route.some((v, k) => k && ((S.edges[i].a.i === v && S.edges[i].b.i === route[k - 1]) || (S.edges[i].b.i === v && S.edges[i].a.i === route[k - 1])));
  const clamp1 = async i => { goalNail = i; S.locked = true; bite = 0; await g.tween({ k: 0 }, { k: 1 }, .45, ease.out, f => { away = 1 - f; }); net.grab('nail', i); await g.tween({ k: 0 }, { k: 1 }, .16, ease.in, f => { bite = f; }); g.sound.noise(.05, 900, .4); g.sound.boing(); S.boop(N[i], 2); N[i].mood = 'wow'; S.locked = false; };
  let nagged = false;
  S.on.move = n => { if (phase !== 'guess') return; const h = g.pointer && S.hitNode(g.pointer, 1.05); if (h && h.i !== n.i && h.i !== route[route.length - 1] && !route.includes(h.i) && S.linked(h, N[route[route.length - 1]])) S.on.tap(h); else if (!h && !nagged && n.i === B) { nagged = true; g.say('guess first. tap your way from pink to pink.'); } };
  S.on.tap = n => {
    if (phase === 'guess') {
      const last = route[route.length - 1]; if (n.i === last && route.length > 1) { route.pop(); g.sound.pop(0); return; } const at = route.indexOf(n.i); if (at >= 0) { route = route.slice(0, at + 1); g.sound.pop(0); return; }
      const e = S.between(N[last], n)[0]; if (!e) { g.sound.no(); S.shake(n); return; } route.push(n.i); S.pluck(e); g.sparks((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, 5); N[last].mood = 'happy';
      if (n.i === B) { guess = len(route); phase = 'pull'; g.say(`${guess} beads, you say. let us ask the strings.`); g.after(1.3, async () => { await clamp1(A); g.say('hold tight. pull the other pink one away.'); g.ghost(pull(B)); }); } return;
    }
    if (n.i === goalNail || !first) return; N[goalNail].mood = 'calm'; clamp1(n.i);
  };
  const dirs = () => g.tall ? { x: 0, y: 1 } : { x: 1, y: 0 }, pull = i => [{ from: N[i], to: () => { const d = dirs(), m = Math.min(best(goalNail, i).len * net.unit + 60, 2 * Math.max(g.hw, g.hh) - 150); return { x: nail.x + d.x * m, y: nail.y + d.y * m }; } }];
  const tight = i => { // everything pulled straight right now
    const b = best(goalNail, i), key = [goalNail, i].sort().join(); glow = new Set(all.filter(e => net.tight(net.R[e]) > .99)); if (![...b.on].every(e => glow.has(e))) return false; [...b.on].forEach((e, k) => g.after(k * .07, () => { g.sound.pluck(5 + k * 2, .4); })); N[i].mood = 'love'; N[goalNail].mood = 'love'; g.sparks(N[i].x, N[i].y, 12); seen.add(key);
    if (!first && i === B && goalNail === A) { first = true; g.say(guess === b.len ? `${b.len} beads. you saw it before the strings did.` : `${b.len} beads, not ${guess}. strings do not guess.`); g.after(3, () => { g.say('any two will do. tap one for the duck, pull another.'); const v = N[4]; g.ghost([{ from: v }]); }); }
    else if (first && key !== [A, B].sort().join()) g.win({ say: 'pull any two apart. the tight string is the shortest way.', words: ['shortest'] }); return true;
  };
  let done = false;
  S.on.drawEdge = () => true; // drawn below, slack ones first
  const draw = (c, i, on, dim) => {
    const r = net.R[i], a = net.K[r.a], b = net.K[r.b], n = r.P.length - 1, L = dist(a, b) || 1, P = on && done ? r.P.map((p, k) => { const z = Math.sin(k / n * Math.PI) * Math.sin(g.t * 70 + i) * 2.5; return { x: p.x - (b.y - a.y) / L * z, y: p.y + (b.x - a.x) / L * z }; }) : r.P;
    rope(c, P, { color: on ? '#ffd400' : dim ? '#7f9cff' : '#dfe6ff', w: on ? 10 : 4.5, edge: on ? 3.5 : 2.5, seed: i, amp: .6 }); const Q = new Path2D(), s = clamp(net.unit * .16, 6.5, 11) * (on ? 1.1 : 1); for (let k = 1; k < n; k += 2) { Q.moveTo(P[k].x + s, P[k].y); Q.arc(P[k].x, P[k].y, s, 0, TAU); } c.fillStyle = on ? '#ff5136' : dim ? '#a9bcff' : PAPER; c.strokeStyle = INK; c.lineWidth = 3; c.fill(Q); c.stroke(Q);
  };
  return {
    update(dt) {
      const h = phase === 'pull' ? N.find(n => n.held) ?? S.carry : null, i = h && h.i !== goalNail && net.nail >= 0 ? h.i : -1;
      if (i !== heldNow) { if (heldNow >= 0) { N[heldNow].mood = 'calm'; N[goalNail].mood = 'wow'; } heldNow = i; hold = 0; done = false; glow.clear(); net.grab('held', i); if (i >= 0 && !g.won) first && g.ghost(null); }
      if (net.nail >= 0) net.update(dt, nail, i >= 0 ? { x: h.x, y: h.y } : null); N.forEach((n, k) => { n.x = n.hx = net.K[k].x; n.y = n.hy = net.K[k].y; n.vx = n.vy = 0; });
      if (i >= 0) { const f = dist(net.K[i], net.K[goalNail]) / (net.nailDist[i] * net.unit); if (f > .7 && Math.floor(f * 30) !== hold) { hold = Math.floor(f * 30); if (!done) g.sound.note(hold - 18, .12, 0, .2); } N[i].mood = done ? 'love' : f > .9 ? 'grr' : 'wow'; if (f > .995 && !done) done = tight(i); else if (f < .97) { done = false; glow.clear(); } }
    },
    key(k) { if (phase !== 'pull' || k !== 'Enter' || !S.cursor || S.cursor.a || S.cursor.i === goalNail) return false; S.carry = S.carry ? null : S.cursor; return true; }, // space hands a dot to the duck, enter carries
    under(c, t) { if (phase === 'pull' && net.nail >= 0 || away < 1) { const k = N[goalNail], p = net.nail >= 0 ? k : nail, d = dirs(); duck(c, p.x - d.x * away * 400, p.y - d.y * away * 400, 42, t, bite, turn, -1); }
      const pulled = heldNow >= 0 && done, hot = i => pulled ? glow.has(i) && net.tight(net.R[i]) > .99 : !first && isOn(i); for (const i of all) if (!hot(i)) draw(c, i, false, pulled); for (const i of all) if (hot(i)) draw(c, i, true); },
    over(c, clock) { if (away < 1) { const p = net.nail >= 0 ? N[goalNail] : nail, d = dirs(); duck(c, p.x - d.x * away * 400, p.y - d.y * away * 400, 42, clock, bite, turn, 1); } const t = route[route.length - 1]; if (phase === 'guess' && route.length > 1) badge(c, N[t].x + 34, N[t].y - 34, len(route), { r: 23 }); if (heldNow >= 0 && done) badge(c, N[heldNow].x + (g.tall ? 40 : 0), N[heldNow].y - (g.tall ? 0 : 58), best(goalNail, heldNow).len, { r: 26 }); },
    hint() { if (phase === 'guess') { const l = route[route.length - 1], p = G.shortestPath(gr, l, B, { weighted: true }); return [{ from: N[p[1]] }]; } if (!first) return pull(B); const i = goalNail === 4 ? 1 : 4; return goalNail === A ? [{ from: N[4] }, ...pull(6)] : pull(i); },
    resize: build,
  };
}
