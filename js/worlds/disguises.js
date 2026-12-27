// A masked ball. Move every dot of a graph and it is still the same graph: so what, exactly, is "the same"?
import { TAU, clamp, dist, ease, hash, lerp, ring, shuffle, rng } from '../util.js';
import { INK, PAPER, blob, eye, mix, print, rope, smooth, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';
import { solid, still, turn, rotate, faceOn, look } from './disguises-solid.js';

const PINK = '#ff2f7d', GOLD = '#ffd400', BLUE = '#2f35d8', TEAL = '#00b8a0', ORANGE = '#ff7a1a', SHADOW = '#7c5fe0', DUSK = '#a283f5';
const pal = { ground: '#b79cff', shade: ['#ad90fa', '#c3acff', '#a283f5'], hues: [PINK, GOLD, TEAL, ORANGE, BLUE] };

// ── the mathematics of dressing up
const key = (a, b) => a < b ? a * 99 + b : b * 99 + a, pairset = g => new Set(g.edges.map(([a, b]) => key(a, b)));
// Every renaming that turns g into h (G.isomorphism stops at the first one).
function isos(g, h, cap = 200) {
  const P = pairset(g), Q = pairset(h), dg = G.degrees(g), dh = G.degrees(h), map = [], out = [];
  if (g.n !== h.n || P.size !== Q.size) return out;
  const go = i => { if (i === g.n) { out.push([...map]); return; } for (let j = 0; j < h.n && out.length < cap; j++) if (!map.includes(j) && dg[i] === dh[j] && map.every((m, k) => P.has(key(i, k)) === Q.has(key(j, m)))) { map.push(j); go(i + 1); map.pop(); } };
  go(0); return out;
}
// The least bad way to dress g up as h: swaps while they help, from many starts.
function nearest(g, h, tries = 30) {
  const Q = pairset(h), score = m => g.edges.reduce((s, [a, b]) => s + Q.has(key(m[a], m[b])), 0), r = rng(7); let best = null, top = -1;
  for (let t = 0; t < tries; t++) { const m = shuffle(Array.from({ length: g.n }, (_, i) => i), r); let s = score(m); for (let again = true; again;) { again = false; for (const [i, j] of G.pairs(g.n)) { [m[i], m[j]] = [m[j], m[i]]; const q = score(m); if (q > s) { s = q; again = true; } else [m[i], m[j]] = [m[j], m[i]]; } } if (s > top) { top = s; best = m; } }
  return { map: best, score: top };
}

// ── a shadow to step into. T: {n, edges, pos}. Dots click into its places; a line wakes when it covers a shadow line.
function shadow(g, S, T, { k = .86, strict = false, onDone, onDrop } = {}) {
  const st = { T, k, dx: 0, dy: 0, a: 1, on: true, wob: null, lit: 0 };
  const at = i => { const m = Math.min(g.hw, g.hh) * st.k, [x, y] = st.T.pos[i], w = st.wob?.(i, g.t) ?? [0, 0]; return { x: st.dx + (x + w[0]) * m, y: st.dy + (y + w[1]) * m }; }, who = i => S.nodes.find(n => n.seat === i);
  const free = n => n.seat == null || n.held || n === S.carry;
  st.at = at;
  st.read = () => { const Q = pairset(st.T); let lit = 0; for (const e of S.edges) { const seated = !free(e.a) && !free(e.b), ok = seated && Q.has(key(e.a.seat, e.b.seat)); if (ok && !e.lit && st.on) { S.pluck(e, 1, true); g.sound.note(2 + lit, .25); } e.lit = ok; e.off = seated && !ok; lit += ok; e.color = ok ? GOLD : e.off ? PINK : PAPER; e.w = ok ? 11 : 8; } st.lit = lit; return lit; };
  st.seated = () => S.nodes.every(n => !free(n));
  S.on.move = n => { if (!n.off) { n.off = true; n.was = n.seat; n.from = { x: n.x, y: n.y }; n.seat = null; g.sound.pop(3); st.read(); } };
  S.on.drop = n => {
    n.off = false; n.vx = n.vy = 0; if (!st.on) return; let b = -1, d = Math.max(82, n.r * 2); st.T.pos.forEach((_, i) => { const q = dist(n, at(i)); if (q < d) { d = q; b = i; } }); if (b < 0 && strict) b = n.was;
    if (b >= 0 && b != null) { const m = who(b); n.seat = b; if (m && m !== n) { m.seat = n.was ?? null; if (n.was == null) { m.goto = { ...n.from }; } S.boop(m); } g.sound.tick(); S.boop(n, 1.5); g.sparks(n.x, n.y, 4); }
    const lit = st.read(); onDrop?.(lit, n); if (lit === st.T.edges.length && st.seated()) { st.on = false; onDone?.(); }
  };
  st.update = dt => { const f = 1 - Math.exp(-dt * 14); for (const n of S.nodes) { if (n.held || n === S.carry) continue; const q = n.seat != null ? at(n.seat) : n.goto; if (!q) continue; n.x += (q.x - n.x) * f; n.y += (q.y - n.y) * f; n.vx = n.vy = 0; if (n.goto && n.seat == null && dist(n, q) < 2) n.goto = null; } };
  st.under = c => { if (st.a <= 0) return; c.save(); c.globalAlpha = st.a; c.strokeStyle = SHADOW; c.lineCap = 'round'; c.lineWidth = 26; c.beginPath(); for (const [a, b] of st.T.edges) { const p = at(a), q = at(b); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); } c.stroke(); st.T.pos.forEach((_, i) => { const p = at(i), full = who(i), r = 37 + (full ? 0 : Math.sin(g.t * 3 + i) * 2.5); c.fillStyle = SHADOW; c.fill(blob(p.x, p.y, r, { seed: i + 2, shape: 'blob' })); if (!full) { c.strokeStyle = PAPER; c.lineWidth = 3.5; c.setLineDash([4, 12]); c.lineDashOffset = g.t * 14; c.beginPath(); c.arc(p.x, p.y, r - 11, 0, TAU); c.stroke(); c.setLineDash([]); } }); c.restore(); };
  // Ghost: the renaming that keeps most of what is already right.
  st.hint = () => { const all = isos(S.graph(), st.T); if (!all.length || !st.on) return []; const N = S.nodes, best = all.reduce((b, m) => { const s = m.reduce((c, j, i) => c + (N[i].seat === j), 0); return s > b.s ? { s, m } : b; }, { s: -1 }).m, i = best.findIndex((j, i) => N[i].seat !== j); return i < 0 ? [] : [{ from: N[i], to: () => at(best[i]) }]; };
  st.become = (T, map) => { st.T = T; S.nodes.forEach((n, i) => { n.seat = map ? map[i] : null; }); };
  S.on.drawEdge = (c, e) => { if (e.off) e.amp = Math.max(e.amp, 3.5); return false; };
  return st;
}
const lay = (S, g, list) => list.map(([u, v], i) => { const p = g.tall ? [v, u] : [u, v]; return S.node({ u: p[0], v: p[1], color: pal.hues[i % 5] }); }); // long side first, whichever way the screen lies

// ── a square and a triangle sharing a dot. It is a fish. It is also a fox.
const BEAST = { n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 2]] };
const FISH = { ...BEAST, pos: [[-.92, .02], [-.2, -.5], [.36, 0], [-.2, .5], [.9, -.56], [.9, .56]] }, FOX = { ...BEAST, pos: [[0, -.47], [-.84, -.88], [0, .8], [.84, -.88], [-.22, -.06], [.22, -.06]] }; // the eyes stand well inside the ear-to-chin lines: a dot on a line would seem to hold it
const SKIN = {
  fish: { fill: ORANGE, pts: [[-1.28, .02], [-.98, -.42], [-.3, -.98], [.3, -.44], [.46, -.12], [.72, -.96], [1.24, -.86], [1, 0], [1.24, .86], [.72, .96], [.46, .12], [.3, .44], [-.3, .98], [-.98, .42]] },
  fox: { fill: ORANGE, pts: [[0, 1.12], [-.34, .94], [-.74, .3], [-1.02, 0], [-.94, -.5], [-1.02, -1.3], [-.56, -1.06], [-.3, -.58], [0, -.62], [.3, -.58], [.56, -1.06], [1.02, -1.3], [.94, -.5], [1.02, 0], [.74, .3], [.34, .94]] },
};
function beast(g, c, name, at, m, a, t) {
  const K = SKIN[name], q = ([x, y]) => ({ x: x * m, y: y * m }), P = smooth(K.pts.map(q), true); c.save(); c.translate(at.x, at.y); print(c, P, { fill: mix(DUSK, K.fill, a), lw: a > .05 ? 5 : 0, line: a > .05 ? INK : null, off: 5 * a });
  if (a > .05) { c.globalAlpha = a; c.save(); c.clip(P); c.strokeStyle = '#e85f00'; c.lineWidth = 6; c.lineCap = 'round';
    if (name === 'fish') for (let i = 0; i < 4; i++) for (let k = -2; k < 3; k++) { c.beginPath(); c.arc((-.5 + i * .2) * m, (k * .22 + i % 2 * .11) * m, m * .1, -1.2, 1.2); c.stroke(); }
    else { c.fillStyle = PAPER; for (const s of [-1, 1]) c.fill(smooth([[0, 1.3], [.16 * s, .5], [.62 * s, .26], [1.2 * s, .1], [.9 * s, .9]].map(q), true)); for (const s of [-1, 1]) { c.fillStyle = '#ffb3cf'; c.fill(smooth([[.84 * s, -1.02], [.56 * s, -.78], [.8 * s, -.5]].map(q), true)); } }
    c.restore(); c.strokeStyle = c.fillStyle = INK; c.lineWidth = 4;
    if (name === 'fox') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * .42 * m, (.5 + i * .06) * m); c.quadraticCurveTo(s * .8 * m, (.42 + i * .12) * m, s * (1.12 + .02 * Math.sin(t * 5 + i)) * m, (.36 + i * .17) * m); c.stroke(); }
    else for (let i = 0; i < 4; i++) { const f = (t * .35 + i * .25) % 1; c.lineWidth = 3.5; c.beginPath(); c.arc((-1.3 - .08 * Math.sin(f * 9 + i)) * m, (.1 - f * 1.2) * m, 6 + i % 3 * 5, 0, TAU); c.stroke(); } }
  c.restore();
}

// The most confusing of eighty views: begin there.
function tangled(X, D) { let R = still, top = -1; for (let i = 0; i < 80; i++) { const Q = rotate(rotate(still, [hash(i, 1), hash(i, 2), .3], 1 + 2 * hash(i, 3)), [0, 1, .2], 3 * hash(i, 4)), P = look(Q, X, D, 1), s = G.crossings(X, P).length + faceOn(Q, X, 0).off * .8 - Math.max(...P.map(p => p.w)) * .15; if (s > top) { top = s; R = Q; } } return R; }

// ── masks
const MASKS = [
  'M-1-.42C-.8-.72-.35-.5 0-.3C.35-.5.8-.72 1-.42C1.06.16.74.5.42.44C.2.4.12.16 0 .12C-.12.16-.2.4-.42.44C-.74.5-1.06.16-1-.42Z',
  'M-.92-.3C-.7-.62-.2-.5 0-.46C.2-.5.7-.62.92-.3C1 .1.62.4.36.36C.24.34.16.4 0 1.02C-.16.4-.24.34-.36.36C-.62.4-1 .1-.92-.3Z',
  'M-1.25-.62C-.95-.6-.86-.3-.62-.46C-.4-.6-.16-.42 0-.26C.16-.42.4-.6.62-.46C.86-.3.95-.6 1.25-.62C1.24 0 .9.02.78.3C.6.24.44.34.32.48C.2.34.1.26 0 .4C-.1.26-.2.34-.32.48C-.44.34-.6.24-.78.3C-.9.02-1.24 0-1.25-.62Z',
  'M-.96 0C-1.1-.5-.5-.66-.42-.42C-.3-.72.3-.72.42-.42C.5-.66 1.1-.5.96 0C1.1.46.56.6.42.36C.3.6-.3.6-.42.36C-.56.6-1.1.46-.96 0Z',
].map(d => new Path2D(d));
function mask(c, x, y, k, kind, color, { rot = 0, look: L, trim = GOLD, eyes = true } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); const lw = 4 / k;
  if (kind === 0) for (const [a, l, f] of [[.35, .95, trim], [.62, 1.15, color], [.9, .9, trim]]) { c.save(); c.translate(.72, -.4); c.rotate(a); print(c, new Path2D(`M0 .1C-.24-${l * .5}-.1-${l * .9}.04-${l}C.2-${l * .8}.2-${l * .4}0 .1Z`), { fill: f, lw, off: .03 }); c.restore(); }
  if (kind === 3) print(c, blob(0, -.62, .2, { shape: 'flower' }), { fill: trim, lw, off: .03 });
  print(c, MASKS[kind], { fill: color, lw, off: .06 });
  if (kind === 2) for (const s of [-1, 1]) { c.fillStyle = trim; c.beginPath(); c.arc(s * .92, -.28, .07, 0, TAU); c.fill(); }
  c.scale(1 / k, 1 / k); for (const s of [-1, 1]) if (eyes) eye(c, s * .44 * k, -.05 * k, .2 * k, L); else { c.fillStyle = INK; c.beginPath(); c.ellipse(s * .44 * k, -.06 * k, .22 * k, .15 * k, s * .15, 0, TAU); c.fill(); }
  c.restore();
}

// ── the line-up
const RING = (order, r = 1, turn = 0) => { const P = ring(order.length, r, turn), o = []; order.forEach((v, i) => { o[v] = P[i]; }); return o; };
const HOUSE = { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [3, 4]] }, BOW = { n: 5, edges: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4], [4, 0]] };
const DOMINO = { n: 6, edges: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]] }, SLIP = { n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2]] };
const PETER = G.make.petersen(), DRUM = { n: 10, edges: [0, 1, 2, 3, 4].flatMap(i => [[i, (i + 1) % 5], [i, i + 5], [i + 5, (i + 1) % 5 + 5]]), pos: PETER.pos };
const PRISM = { n: 6, edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]] }, K33 = { n: 6, edges: [0, 1, 2].flatMap(a => [3, 4, 5].map(b => [a, b])) };
// Two more faces of the ten-dot graph: a hexagon round a centre, and a ring of nine round a centre.
const PETER_POSES = (() => {
  const A = G.adj(PETER).map(l => l.map(x => x.to)), hug = A[0], rim = PETER.edges.map((_, i) => i).slice(0, 10).filter(i => i && !hug.includes(i)), sub = (keep, o) => ({ n: keep.length, edges: PETER.edges.filter(([a, b]) => keep.includes(a) && keep.includes(b)).map(([a, b]) => [keep.indexOf(a), keep.indexOf(b)]), ...o });
  const six = RING(G.hamilton(sub(rim), { loop: true }).map(i => rim[i])); six[0] = [0, 0]; hug.forEach(h => { const [x, y] = six[A[h].find(x => x)], s = Math.cos(3 * Math.atan2(x, -y)) > .5 ? 1 : -1; six[h] = [-y * .46 * s, x * .46 * s]; }); // each inner dot holds two opposite corners, so it stands to one side of that line
  const nine = [1, 2, 3, 4, 5, 6, 7, 8, 9], far = RING(G.hamilton(sub(nine), { loop: true }).map(i => nine[i])); far[0] = [0, 0]; return [PETER.pos, six, far];
})();
const TUMBLE = [[...RING([0, 1, 2], .95), ...RING([3, 4, 5], .36).slice(3)], [[-.9, -.6], [.2, -.9], [-.5, .3], [.1, .9], [.9, .2], [-.8, .9]], [[.8, .8], [-.9, .5], [.3, -.2], [.9, -.8], [-.4, -.9], [-.3, .9]], [[0, -.95], [.9, .1], [-.7, .2], [-.8, -.8], [.9, .9], [0, .7]]]; // the prism, never quite still
const ROUNDS = [
  { g: HOUSE, bad: BOW, poses: [ring(5, 1).map((_, i, P) => P[[2, 3, 4, 1, 0][i]]), [[-.85, -.75], [.85, .4], [.85, -.75], [-.85, .4], [0, .95]], [[.1, -.95], [-.7, .7], [.8, .1], [-.85, -.25], [.6, .85]]], fake: [[0, -.95], [-.95, -.1], [-.55, .85], [.55, .85], [.95, -.1]], ask: 'three are the same graph. who is the impostor?', got: 'four hands on one dot. the others never have that.', tell: { hands: true } },
  { g: DOMINO, bad: SLIP, poses: [[[-.95, -.5], [0, -.62], [.95, -.5], [-.95, .5], [0, .62], [.95, .5]], RING([0, 1, 2, 5, 4, 3]).map(([x, y]) => [x * .96, y * .96]), [[.9, -.55], [-.35, -.9], [.35, .1], [-.2, .2], [.75, .75], [-.9, .6]]], fake: [[0, -.62], [.95, -.5], [.95, .5], [0, .62], [-.95, .5], [-.95, -.5]], ask: 'again. now they all have the same hands.', got: 'it has a triangle. the others have none.', tell: { loop: 3 } },
  { g: PETER, bad: DRUM, poses: PETER_POSES, fake: DRUM.pos, ask: 'last one. trust nobody.', got: 'it has squares. the others have none.', tell: { loop: 4 } },
];
function shortLoop(g, k) { const A = G.adj(g).map(l => l.map(x => x.to)); let hit = null; const go = p => { if (hit) return; const v = p[p.length - 1]; if (p.length === k) { if (A[v].includes(p[0])) hit = p; return; } for (const u of A[v]) if (!p.includes(u)) go([...p, u]); }; for (let s = 0; s < g.n && !hit; s++) go([s]); return hit; }

export default {
  pal, scale: [0, 2, 3, 5, 7, 9, 10], root: 48,
  backdrop(ctx, F, t) { // a harlequin floor, a curtain, and somebody watching
    const w = Math.min(F.w, F.h) * .3, h = w * 1.5; ctx.fillStyle = '#ad90fa'; ctx.beginPath(); for (let i = -1; i * w < F.w + w; i++) for (let k = 0; k * h < F.h * .62 + h; k++) { const x = F.x + i * w + (k % 2) * w / 2, y = F.y + F.h + h * .3 - k * h / 2, s = .47 - k * .05; if (s < .08) break; ctx.moveTo(x, y - h * s); ctx.lineTo(x + w * s, y); ctx.lineTo(x, y + h * s); ctx.lineTo(x - w * s, y); ctx.closePath(); } ctx.fill();
    ctx.fillStyle = '#c3acff'; const n = Math.max(3, Math.round(F.w / 330)), q = F.w / n; ctx.beginPath(); ctx.moveTo(F.x, F.y); for (let i = 0; i < n; i++) ctx.quadraticCurveTo(F.x + (i + .5) * q, F.y + q * (.62 + .03 * Math.sin(t * .6 + i * 2)), F.x + (i + 1) * q, F.y); ctx.fill();
  },
  face(ctx, t) { ctx.save(); ctx.rotate(Math.sin(t * 1.3) * .08); ctx.fillStyle = PAPER; mask(ctx, -6, 14, 64, 0, PINK, { look: { x: Math.sin(t), y: Math.cos(t * .7) * .6 } }); ctx.restore(); },
  gift(ctx, r, t) { // a mask on a stick, held out to the right
    ctx.save(); ctx.translate(r * 1.72, -r * .3); ctx.rotate(.1 + Math.sin(t * 2) * .05); ctx.lineCap = 'round'; for (const [c, w] of [[INK, .2], [GOLD, .1]]) { ctx.strokeStyle = c; ctx.lineWidth = r * w; ctx.beginPath(); ctx.moveTo(-r * .5, r * .1); ctx.lineTo(-r * .86, r * 1.05); ctx.stroke(); }
    ctx.save(); ctx.scale(r * .68, r * .68); print(ctx, MASKS[2], { fill: BLUE, lw: .13, off: .06 }); for (const s of [-1, 1]) { ctx.fillStyle = PAPER; ctx.beginPath(); ctx.ellipse(s * .44, -.06, .24, .17, s * .15, 0, TAU); ctx.fill(); ctx.lineWidth = .08; ctx.strokeStyle = INK; ctx.stroke(); } ctx.restore(); ctx.restore();
  },
  words: [
    { id: 'isomorphic', say: 'the same graph in a different pose.', ground: PINK, mini(c, t) { const k = 1 + ease.inOut(clamp(Math.sin(t * 1.5) * .9 + .5)), P = [-2, -1, 0, 1, 2].map(i => ({ x: Math.sin(i * k * TAU / 5) * 58, y: -Math.cos(i * k * TAU / 5) * 58 })); P.forEach((p, i) => rope(c, [p, P[(i + 1) % 5]], { color: GOLD, w: 6, edge: 3, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: 13, color: pal.hues[i], seed: i + 3 }, t)); } },
    { id: 'petersen', say: 'ten dots, many faces. a famous troublemaker.', ground: TEAL, mini(c, t) { const k = Math.floor(t / 1.8), f = ease.inOut(clamp(t / .9 % 2)), A = PETER_POSES[k % 3], B = PETER_POSES[(k + 1) % 3], P = A.map(([x, y], i) => ({ x: lerp(x, B[i][0], f) * 62, y: lerp(y, B[i][1], f) * 62 })); PETER.edges.forEach(([a, b], i) => rope(c, [P[a], P[b]], { color: PAPER, w: 3.5, edge: 2, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: 8.5, color: pal.hues[i % 5], seed: i + 3 }, t)); } },
    { id: 'invariant', say: 'whatever stays the same when everything moves.', ground: ORANGE, mini(c, t) { const k = Math.floor(t / 1.4), f = ease.inOut(clamp(t / 1.4 % 1 * 1.7)), A = TUMBLE[k % 4], B = TUMBLE[(k + 1) % 4], P = A.map(([x, y], i) => ({ x: lerp(x, B[i][0], f) * 58, y: lerp(y, B[i][1], f) * 58 })); c.fillStyle = GOLD; c.beginPath(); for (const i of [0, 1, 2]) c.lineTo(P[i].x, P[i].y); c.fill(); PRISM.edges.forEach(([a, b], i) => rope(c, [P[a], P[b]], { color: i < 3 ? PINK : '#d9cfe8', w: i < 3 ? 6 : 3, edge: i < 3 ? 3 : 1.5, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: 10, color: i < 3 ? PINK : '#b79cff', seed: i + 5 }, t)); } },
  ],
  rooms: [
    g => { // a fish, then a fox
      const S = g.newStage({ physics: 'free', r: 34 }), N = lay(S, g, [[.93, .3], [-.86, .62], [-.3, -.93], [.78, -.72], [-.94, -.44], [.36, .95]]); BEAST.edges.forEach(([a, b]) => S.edge(N[a], N[b], { w: 8 })); g.say('somebody ruffled this fish. put it back on its shadow.');
      let name = 'fish', alive = 0, A = { v: 0 }, busy = false; const K = () => g.tall ? .8 : .84, m = () => Math.min(g.hw, g.hh) * K();
      const swim = (i, t) => { const [x] = st.T.pos[i]; return name === 'fish' ? [0, Math.sin(t * 5 - x * 2.4) * (.05 + .07 * (x + 1)) * alive] : [0, i === 1 || i === 3 ? Math.max(0, Math.sin(t * 2.2 + i)) ** 8 * .09 * alive : 0]; };
      const st = shadow(g, S, FISH, { k: K(), onDone: async () => {
        S.nodes.forEach((n, i) => g.after(i * .06, () => { S.hop(n); n.mood = 'happy'; })); g.sound.chord([0, 2, 4, 6]); g.tween(A, { v: 1 }, .5); st.a = 0; alive = 1; g.sparks(0, 0, 30);
        if (name === 'fish') { g.say('hello, fish.'); await g.wait(2.6); alive = 0; await g.tween(A, { v: 0 }, .4); name = 'fox'; st.a = 1; st.become(FOX); N.forEach(n => { n.mood = 'calm'; }); st.on = true; st.read(); g.sound.whoosh(.3); g.say('now, same dots, same lines: a fox.'); g.ghost(st.hint()); }
        else { g.win({ say: 'everyone moved. nobody let go.' }); const seat = N.map(n => n.seat), back = isos(FOX, FISH)[0]; S.opts.move = false; await g.wait(4); for (;;) { name = name === 'fox' ? 'fish' : 'fox'; st.become(name === 'fox' ? FOX : FISH, seat.map(s => name === 'fox' ? s : back[s])); st.read(); g.sound.whoosh(.2); await g.wait(4); } }
      } }); st.wob = (i, t) => swim(i, t); g.ghost(st.hint());
      return { hint: st.hint, resize() { st.k = K(); }, update: st.update, under(c, t) { beast(g, c, name, { x: 0, y: 0 }, m(), A.v, t); st.under(c); } };
    },
    g => { // five seats, five dots. Only swaps.
      const S = g.newStage({ physics: 'free', r: 42 }), C5 = G.make.cycle(5), STAR = { ...C5, edges: C5.edges.map(([a, b]) => [a * 2 % 5, b * 2 % 5]) }, m = Math.min(g.hw, g.hh) * .84, N = C5.pos.map(([x, y], i) => S.node({ x: x * m, y: y * m, color: pal.hues[i], seat: i, seed: i + 23 })); C5.edges.forEach(([a, b]) => S.edge(N[a], N[b], { w: 9 }));
      g.say('swap dots until the ring is a star.'); let k = null, swaps = 0;
      const st = shadow(g, S, STAR, { k: .84, strict: true, onDrop: lit => { if (lit < 5 && ++swaps === 6) g.say('it is still one ring. follow it with a finger.'); }, onDone: async () => { // the seats obey: dot i sits at angle b + 2si. Let the 2 slide back to 1 and the star unwinds.
        S.opts.move = false; g.win({ say: 'a ring, a star. nobody let go of anybody.', words: ['isomorphic'] }); const b = N[0].seat, s = (N[1].seat - b + 5) % 5 === 2 ? 1 : -1; await g.wait(1.6); k = { v: 2, b, s }; st.a = 0; for (;;) { g.sound.whoosh(.25); await g.tween(k, { v: k.v > 1.5 ? 1 : 2 }, 1.8); g.sound.chord(k.v < 1.5 ? [0, 2, 4] : [0, 3, 6]); await g.wait(1); } } }); st.read(); g.ghost(st.hint());
      const wind = i => { const j = i > 2 ? i - 5 : i, a = -TAU / 4 + (k.b + k.s * j * k.v) * TAU / 5, R = Math.min(g.hw, g.hh) * .84; return { x: Math.cos(a) * R, y: Math.sin(a) * R }; };
      return { hint: st.hint, update(dt) { if (k) N.forEach((n, i) => { const p = wind(i); n.x += (p.x - n.x) * Math.min(1, dt * 20); n.y += (p.y - n.y) * Math.min(1, dt * 20); }); else st.update(dt); }, // the inside of the ring is stained glass: colour where the line winds round once
        under(c) { st.under(c); c.fillStyle = BLUE; c.globalAlpha = k || !st.on ? 1 : .22; c.beginPath(); for (const n of N) c.lineTo(n.x, n.y); c.closePath(); c.fill('evenodd'); c.globalAlpha = 1; }, nope: { truth: false, tease: 'it can. three swaps will do.' } };
    },
    g => { // a solid thing, seen from too close
      const S = g.newStage({ move: false, quiet: true, r: 30 }); let X, R, D, scale, vel = [0, 0], calm = 0, state = 'play', glass = [], round = 0, X0 = null, front = 0, bad = [], down = null, moved = 0, paint = [];
      const setup = kind => { S.nodes = []; S.edges = []; X = solid(kind); D = kind === 'cube' ? 1.42 : 1.15; scale = kind === 'cube' ? .96 : .555; R = tangled(X, D); state = 'play'; glass = X.faces.map(() => 0); calm = moved = 0; vel = [.12, .05]; bad = []; const side = (f, h) => f.filter(v => h.includes(v)).length === 2; paint = G.kColour({ n: X.faces.length, edges: G.pairs(X.faces.length).filter(([a, b]) => side(X.faces[a], X.faces[b])) }, 4);
        X.V.forEach((_, i) => S.node({ x: 0, y: 0, i, fixed: true, color: pal.hues[(i * 2 + (i >> 2)) % 5], pop: 0 })); X.edges.forEach(([a, b], i) => S.edge(S.nodes[a], S.nodes[b], { i, note: i % 12, rest: 1 })); X0 = [...S.nodes]; };
      setup('cube'); g.say('spin it. find a view where no lines cross.'); const drag = (dx, dy) => { const q = Math.hypot(dx, dy); if (q > .01) R = rotate(R, [-dy, dx, 0], q / 260); };
      const flat = async () => {
        state = 'settle'; g.sound.chord([0, 2, 4, 6, 7]); X0.forEach(n => { n.mood = 'happy'; }); g.say(round ? '' : 'pressed flat. still a cube.'); await g.wait(.9); const order = X.faces.map((_, i) => i).filter(i => i !== front).sort((a, b) => hash(a, 5) - hash(b, 5));
        for (const [k, f] of order.entries()) { g.tween(glass, { [f]: 1 }, .3); g.sound.note(k + 2, .25); await g.wait(round ? .12 : .16); }
        if (!round) { await g.wait(1.6); round = 1; g.sound.whoosh(); setup('ball'); g.say('now a ball of twelve pentagons.'); return; }
        g.win({ say: 'round or flat: same dots, same lines.' }); await g.wait(1.5); state = 'free';
      };
      const hint = () => { if (state !== 'play') return []; const q = turn(R, X.N[faceOn(R, X, .5).face]); return [{ from: { x: q[0] * 170, y: q[1] * 170 }, to: { x: -q[0] * 60, y: -q[1] * 60 } }]; }; g.ghost(hint());
      return {
        hint, down(p) { down = p; vel = [0, 0]; }, up() { down = null; }, key(k) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!d) return false; vel = [d[0] * .5, d[1] * .5]; moved += 20; return true; },
        move(p) { if (!down) return; const dx = p.x - down.x, dy = p.y - down.y; down = p; if (state === 'settle') return true; drag(dx, dy); vel = [dx * .012, dy * .012]; moved += Math.abs(dx) + Math.abs(dy); return true; },
        update(dt) {
          if (!down && state !== 'settle') { drag(vel[0] * dt * 900, vel[1] * dt * 900); const f = Math.exp(-dt * 2.2); vel = vel.map(v => v * f); }
          if (state === 'settle') { const F = faceOn(R, X, 1 - Math.exp(-dt * 5)); R = F.R; front = F.face; }
          const P = look(R, X, D, Math.min(g.hw, g.hh) * scale); X0.forEach((n, i) => { const p = P[i]; n.x = p.x; n.y = p.y; n.z = p.z; n.r = clamp((round ? 21 : 27) * Math.sqrt(p.w) * (round ? .95 : 1.05), 9, round ? 34 : 44); });
          S.nodes.sort((a, b) => a.z - b.z); S.edges.sort((a, b) => a.a.z + a.b.z - b.a.z - b.b.z); S.edges.forEach(e => { e.w = clamp(6 + 4.5 * (e.a.z + e.b.z) / 2, 3, 11); e.color = PAPER; });
          bad = G.crossings(X, P); if (state === 'play') { calm = bad.length || moved < 20 ? 0 : calm + dt; if (calm > .3) flat(); }
        },
        under(c) { X.faces.forEach((f, i) => { if (!glass[i] || state === 'free' && i === front) return; c.fillStyle = [ORANGE, TEAL, PINK, GOLD][paint[i]]; c.globalAlpha = state === 'free' ? .75 : 1; const mid = f.reduce((s, v) => ({ x: s.x + X0[v].x / f.length, y: s.y + X0[v].y / f.length }), { x: 0, y: 0 }); c.beginPath(); for (const v of f) c.lineTo(lerp(mid.x, X0[v].x, glass[i]), lerp(mid.y, X0[v].y, glass[i])); c.closePath(); c.fill(); c.globalAlpha = 1; }); },
        over(c, t) { if (state === 'play') bad.forEach((q, i) => { const s = 15 + Math.sin(t * 9 + i * 2) * 2; print(c, blob(q.x, q.y, s, { shape: 'star', seed: i, n: 20, rot: i + t }), { fill: PINK, lw: 3.5, off: 0 }); }); },
      };
    },
    g => { // the line-up
      const S = g.newStage({ physics: 'free', r: 18, quiet: true }), who = [0, 1, 2, 3].map(i => ({ i, color: [PINK, TEAL, ORANGE, BLUE][i], trim: [GOLD, PINK, BLUE, GOLD][i], fall: 0, hop: 0, hv: 0, lean: 0, mood: 'calm' })); let R, round = 0, busy = false, glow = null, hands = 0;
      // A guest is 2.1 r wide and 3.6 r tall, hat to shoes. Four abreast or two by two, whichever makes them bigger.
      const cell = w => { const W = g.full.w - 36, a = Math.min(W / 8.4, (g.hh * 2 - 30) / 3.66), b = Math.min(W / 4.2, g.hh / 3.66), row = a >= b, r = row ? a : b, gap = Math.min(W / (row ? 4 : 2), r * 2.5), x = row ? (w.i - 1.5) * gap : (w.i % 2 - .5) * gap, y = row ? (w.i % 2 ? 15 : -15) : (w.i < 2 ? -.5 : .5) * g.hh; return { x: x + Math.sin(g.t * 1.3 + w.i * 2) * 5, y: y + r * .35 - w.hop, r }; };
      const deal = () => {
        R = ROUNDS[round]; S.nodes = []; S.edges = []; busy = false; glow = null; hands = 0; const seat = shuffle([0, 1, 2, 3], rng(round * 7 + 5 + Math.floor(Math.random() * 1e4)));
        who.forEach((w, i) => { const k = seat[i]; w.bad = k === 3; w.G = w.bad ? R.bad : R.g; w.pose = (w.bad ? R.fake : R.poses[k]).map(p => [...p]); w.fall = 0; w.mood = 'calm'; w.lean = 0; w.cleared = false; w.N = w.pose.map((_, j) => { const c = cell(w); return S.node({ x: c.x, y: c.y, w, j, r: 20, color: w.color, face: undefined, seed: 40 + i * 13 + j, shape: 'dot' }); }); w.E = w.G.edges.map(([a, b], j) => S.edge(w.N[a], w.N[b], { w: 6, color: INK, line: INK, note: j })); });
      };
      deal(); g.say(ROUNDS[0].ask);
      const paint = w => w.N.forEach((n, j) => g.after(j * .06, () => { n.color = pal.hues[j % 5]; S.boop(n); g.sound.note(j, .15); }));
      const wear = (w, pose) => { w.pose = pose.map(p => [...p]); };
      async function accuse(w) {
        if (busy || g.layer) return; busy = true; g.ghost(null); w.hv = 520; g.sound.boing();
        if (!w.bad) { const o = who.find(x => x !== w && !x.bad && !x.cleared) ?? who.find(x => x !== w && !x.bad); w.mood = 'sad'; w.cleared = true; g.say(['no. watch it copy its friend.', 'innocent. look: the same graph.', 'not this one either.'][Math.floor(Math.random() * 2.99)]); await g.wait(.5); paint(w); paint(o); wear(w, o.pose); g.sound.whoosh(.3); await g.wait(2.1); w.mood = 'calm'; busy = false; g.say(R.ask); return; }
        const good = who.filter(x => !x.bad); g.sound.chord([0, 3, 6]); w.mood = 'wow'; g.tween(w, { fall: 1 }, .7, ease.in); g.say('caught.'); await g.wait(1.1);
        good.forEach(paint); g.say('these three are one graph.'); await g.wait(.5); for (const x of good) wear(x, R.poses[0]); g.sound.whoosh(.4); good.forEach(x => { x.mood = 'happy'; }); await g.wait(1.7);
        const near = nearest(R.bad, R.g); wear(w, near.map.map(j => R.poses[0][j])); const Q = pairset(R.g); w.E.forEach((e, i) => { const [a, b] = R.bad.edges[i]; if (!Q.has(key(near.map[a], near.map[b]))) { e.color = PINK; e.odd = true; } }); w.mood = 'dizzy'; g.sound.no(); g.say('this one cannot copy them.'); await g.wait(2);
        g.say(R.got); if (R.tell.hands) hands = 1; else glow = { w, loop: shortLoop(R.bad, R.tell.loop) }; wear(w, R.fake); w.E.forEach(e => { e.color = INK; e.odd = false; }); g.sound.chord([0, 2, 4]); await g.wait(1.6);
        if (++round === ROUNDS.length) return g.win({ words: ['petersen'] }); await g.wait(1.4); who.forEach(x => { x.hv = 300; }); g.sound.whoosh(); await g.wait(.25); deal(); g.say(R.ask);
      }
      const at = p => who.find(w => { const c = cell(w); return Math.abs(p.x - c.x) < c.r * 1.05 && p.y > c.y - c.r * 2.1 && p.y < c.y + c.r * 1.35; });
      S.on.tap = n => accuse(n.w); S.on.tapEdge = e => accuse(e.a.w); S.on.tapEmpty = p => { const w = at(p); if (w) accuse(w); }; S.on.drop = n => { const c = cell(n.w); n.w.pose[n.j] = [(n.x - c.x) / c.r / .7, (n.y - c.y) / c.r / .7]; };
      S.on.drawEdge = (c, e) => { rope(c, [e.a, e.b], { color: e.color, w: e.odd ? 8 : 5, edge: e.odd ? 3 : 0, seed: e.seed, amp: e.odd ? 3 : 1, dash: e.odd ? [9, 12] : undefined }); return true; };
      return {
        update(dt) { const f = 1 - Math.exp(-dt * 7); for (const w of who) { w.hop += w.hv * dt; w.hv -= 2200 * dt; if (w.hop <= 0) { w.hop = 0; w.hv = 0; } const c = cell(w); for (const n of w.N) { n.r = c.r * (R.g.n > 7 ? .105 : .14); const [x, y] = w.pose[n.j], q = { x: c.x + x * c.r * .7, y: c.y + y * c.r * .7 }; if (n.held) { if (S.press) { n.x = S.press.p.x; n.y = S.press.p.y; } const d = Math.hypot(n.x - c.x, n.y - c.y), m = c.r * .8; if (d > m) { n.x = c.x + (n.x - c.x) / d * m; n.y = c.y + (n.y - c.y) / d * m; } continue; } n.vx = n.vy = 0; n.x += (q.x - n.x) * f; n.y += (q.y - n.y) * f; } } },
        under(c, t) { who.forEach(w => guest(c, cell(w), w, t, g.pointer)); if (glow) { c.fillStyle = GOLD; c.beginPath(); for (const j of glow.loop) c.lineTo(glow.w.N[j].x, glow.w.N[j].y); c.closePath(); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 20; c.lineJoin = 'round'; c.stroke(); } },
        over(c) { if (hands) for (const w of who) { const d = G.degrees(w.G); w.N.forEach((n, j) => { const big = d[j] > 3, o = n.r * .75; print(c, blob(n.x + o, n.y - o, big ? 19 : 13, { n: 9, seed: j }), { fill: big ? GOLD : PAPER, lw: 3, off: 0 }); text(c, d[j], n.x + o, n.y - o + 1, big ? 24 : 17, { weight: 800 }); }); } },
        hint() { if (busy) return []; const w = who.find(x => x.bad); if (R.tell.hands) { const d = G.degrees(w.G), j = d.findIndex(x => x > 3); return G.adj(w.G)[j].map(({ to }) => ({ from: w.N[j], to: w.N[to] })); } const L = shortLoop(w.G, R.tell.loop); return L.map((j, i) => ({ from: w.N[j], to: w.N[L[(i + 1) % L.length]] })); },
      };
    },
    g => { // seven lines of nine, for ever
      const S = g.newStage({ physics: 'free', r: 34 }), HEX = { ...K33, pos: RING([0, 3, 1, 4, 2, 5], .92, .5) }, N = lay(S, g, [[-.92, -.7], [-.98, .1], [-.7, .84], [.92, -.7], [.98, .1], [.7, .84]]); N.forEach((n, i) => { n.color = [PINK, TEAL, ORANGE][i % 3]; }); PRISM.edges.forEach(([a, b]) => S.edge(N[a], N[b], { w: 8 })); g.say('make this one fit its shadow.');
      let best = 0, tries = 0, split = 0, tri = 0, sides = 0, count = null, hop = null;
      const st = shadow(g, S, HEX, { k: .84, onDrop: lit => { if (!st.seated()) return; tries++; best = Math.max(best, lit); if (tries === 1) g.say(`${['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][lit]} of nine. swap some.`); else if (lit === 7) g.say(tries > 5 ? 'seven again. think it cannot be done? ring the bell.' : 'seven of nine. so close.'); else if (tries === 5) g.say('if it cannot be done, ring the bell.'); } });
      let pose = null;
      const home = s => ({ x: g.tall ? 0 : s * g.hw * .5, y: g.tall ? s * g.hh * .5 : 0 }), size = () => Math.min(Math.min(g.hw, g.hh) * (g.tall ? .72 : .78), Math.max(g.hw, g.hh) * .55), mine = i => { const c = home(-1), m = size() * .8; return { x: c.x + TUMBLE[pose][i][0] * m, y: c.y + TUMBLE[pose][i][1] * m }; };
      const token = async (path, len) => { hop = { x: path[0]().x, y: path[0]().y - 60, h: 0 }; count = { n: 0, at: hop }; for (let i = 1; i <= len; i++) { const to = path[i % path.length], a = { ...hop }, q = { f: 0 }; await g.tween(q, { f: 1 }, .42, ease.inOut, () => { const p = to(); hop.x = lerp(a.x, p.x, q.f); hop.y = lerp(a.y, p.y - 60, q.f) - Math.sin(q.f * Math.PI) * 44; }); count.n = i; g.sound.note(2 + i * 2, .3); await g.wait(.16); } };
      return {
        hint() { if (split) return []; const m = nearest(PRISM, HEX).map, i = m.findIndex((j, i) => N[i].seat !== j); return i < 0 || S.nodes.every(n => n.seat != null) && st.lit === 7 ? [{ from: bellAt(g) }] : [{ from: N[i], to: () => st.at(m[i]) }]; },
        update(dt) { if (pose === null) st.update(dt); else { const c = home(1), f = 1 - Math.exp(-dt * 6); st.dx += (c.x - st.dx) * f; st.dy += (c.y - st.dy) * f; st.k += (size() * .8 / Math.min(g.hw, g.hh) - st.k) * f; N.forEach((n, i) => { const p = mine(i); n.x += (p.x - n.x) * f; n.y += (p.y - n.y) * f; }); } },
        under(c) { if (!split) st.under(c); else { K33.edges.forEach(([a, b], i) => rope(c, [st.at(a), st.at(b)], { color: PAPER, w: 7, seed: i })); } if (tri) { c.fillStyle = GOLD; c.beginPath(); for (const i of [0, 1, 2]) c.lineTo(N[i].x, N[i].y); c.closePath(); c.fill(); } },
        over(c, t) {
          if (split) HEX.pos.forEach((_, i) => critter(c, { ...st.at(i), r: 30, color: sides ? (i < 3 ? BLUE : GOLD) : '#d9cfe8', seed: i + 70, mood: sides && hop ? 'wow' : 'calm' }, t));
          else { const y = g.tall ? -g.hh + 26 : -g.hh + 22, x0 = -8 * 17; for (let i = 0; i < 9; i++) print(c, blob(x0 + i * 34, y + Math.sin(i * .9) * 5, 12, { n: 9, seed: i }), { fill: i < st.lit ? GOLD : SHADOW, lw: 3.5, off: 0 }); }
          if (hop) { print(c, blob(hop.x, hop.y, 25, { n: 12, seed: 3 }), { fill: PAPER, lw: 4, off: 2 }); text(c, count.n, hop.x, hop.y + 1, 32, { weight: 800 }); }
        },
        nope: { truth: true, after: { say: 'move dots all night. you cannot lose a triangle.', words: ['invariant'] }, async proof() {
          st.on = false; split = 1; pose = 0; N.forEach(n => { n.held = false; n.seat = null; n.mood = 'calm'; }); S.carry = null; S.edges.forEach(e => { e.color = PAPER; e.lit = e.off = false; e.w = 7; }); g.say('six dots, nine lines, three hands each. twins?'); g.sound.whoosh(); await g.wait(2.8);
          tri = 1; S.edges.slice(0, 3).forEach(e => { e.color = PINK; e.w = 11; }); g.say('here, three steps bring you home.'); await token([0, 1, 2].map(i => () => N[i]), 3); g.sound.chord([0, 2, 4]); await g.wait(1.5); hop = null;
          g.say('twist it how you like. three steps, home.'); for (const k of [1, 2, 3]) { pose = k; g.sound.whoosh(.25); await g.wait(1.05); } await g.wait(.5);
          sides = 1; g.sound.chord([0, 3, 6]); g.say('over there, every line joins blue to gold.'); await g.wait(2.2);
          g.say('three steps: always the wrong colour. never home.'); await token([0, 3, 1, 4].map(i => () => st.at(i)), 3); g.sound.no(); await g.wait(2.6); hop = null; pose = 0;
        } },
      };
    },
  ],
  bells: 1,
};
const bellAt = g => { const b = document.getElementById('b-nope').getBoundingClientRect(); return g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }); };

// Somebody at the ball: a mask on top, a graph in the belly.
function guest(c, { x, y, r }, w, t, look) {
  const hy = y - r * 1.42, sway = Math.sin(t * 1.3 + w.i * 2) * .04, L = look ? { x: (look.x - x) / 160, y: (look.y - hy) / 160 } : { x: Math.sin(t + w.i), y: .2 };
  for (const s of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s * r * .34, y + r * .9); c.lineTo(x + s * r * .36, y + r * 1.26 + w.hop * .4); c.stroke(); print(c, blob(x + s * r * .44, y + r * 1.3 + w.hop * .4, r * .15, { sx: 1.5, sy: .75, n: 12 }), { fill: w.trim, lw: 4, off: 0 }); }
  c.save(); c.translate(x, y - r * .9); c.rotate(sway); // head
  if (w.i === 0) print(c, new Path2D(`M${-r * .3} ${-r * .82}L${-r * .05} ${-r * 1.24}L${r * .26} ${-r * .84}Z`), { fill: w.trim, lw: 4 }); if (w.i === 1) for (const s of [-1, 1]) print(c, blob(s * r * .3, -r * .92, r * .13, { sy: 2, rot: s * .3 }), { fill: w.color, lw: 4 });
  print(c, blob(0, -r * .5, r * .43, { seed: w.i + 3, shape: ['egg', 'blob', 'dot', 'egg'][w.i] }), { fill: w.color, lw: 4.5 });
  if (w.i === 2) { print(c, blob(0, -r * .9, r * .4, { sy: .18, n: 14 }), { fill: INK, lw: 4, off: 0 }); c.fillStyle = INK; c.fillRect(-r * .22, -r * 1.24, r * .44, r * .34); c.fillStyle = w.trim; c.fillRect(-r * .22, -r * 1, r * .44, r * .07); } if (w.i === 3) for (let i = -1; i < 2; i++) print(c, blob(i * r * .2, -r * (.98 - Math.abs(i) * .08), r * .11, { shape: 'flower' }), { fill: w.trim, lw: 3.5, off: 1 });
  const wow = w.mood === 'wow' || w.mood === 'dizzy'; for (const s of [-1, 1]) eye(c, s * r * .15, -r * .52, r * .1, L); c.fillStyle = INK; c.beginPath(); if (wow) c.ellipse(0, -r * .28, r * .05, r * .075, 0, 0, TAU); else if (w.mood === 'happy') { c.arc(0, -r * .3, r * .11, 0, Math.PI); } else c.ellipse(0, -r * .24, r * .07, r * (w.mood === 'sad' ? .05 : .018), 0, 0, TAU); c.fill();
  c.save(); if (w.fall) { c.globalAlpha = 1 - w.fall ** 4; } mask(c, 0, -r * .5 + w.fall * r * 1.6, r * .48, w.i, w.trim, { rot: w.fall * 2.4, look: L, trim: w.color }); c.restore(); c.restore();
  print(c, blob(x, y - r * .93, r * .5, { shape: 'flower', sy: .34, seed: w.i }), { fill: PAPER, lw: 4, off: 0 }); // ruff
  print(c, blob(x, y, r, { shape: 'dot', seed: w.i + 8, n: 30, amp: .008 }), { fill: w.color, lw: 5, off: 5 }); c.fillStyle = PAPER; c.fill(blob(x, y, r * .9, { seed: w.i, n: 30, amp: .008 })); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(blob(x, y, r * .9, { seed: w.i, n: 30, amp: .008 }));
}
