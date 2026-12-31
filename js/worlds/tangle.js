// Lines that must not cross. A cat, a doughnut, and the number 2.
import { TAU, clamp, cross, dist, ease, hash, lerp, toSegment } from '../util.js';
import { INK, PAPER, blob, eye, print, rope, smooth, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';
import { area, orbits, rooms, middle, inside, boxOf } from './tangle-plane.js';
import { Loom } from './tangle-loom.js';
import { Counter, FIVE, FUR, WISH, ball, cat, drawDot, fight, knot, paw, twine, two, yarn } from './tangle-cat.js';
import { culprits, drawHeap, heap, mug } from './tangle-culprits.js';
import { donut, mul, rx, rz, spinner } from './tangle-donut.js';

const pal = { ground: '#ff9326', shade: ['#ff8712', '#ffa03f', '#fb8a1c'], hues: ['#ff5fa2', '#3f6bff', '#ffe14d', '#fffdf6', '#00b39b'] };
const ICING = '#ffb0cc', ROOMS = ['#ffe14d', '#ff8fc0', '#86a6ff', '#5fd6c1', '#c3a6ff', '#ff7466'], centre = (g, id) => { const b = document.getElementById(id).getBoundingClientRect(); return g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }); };
const meow = (g, k = 0) => { g.sound.sweep?.(420 + k * 90, 880 + k * 110, .12, .13, 'triangle'); g.sound.sweep?.(880 + k * 110, 480 + k * 60, .26, .12, 'triangle', .13); };

// ── rooms 1 and 2: pull the dots until no two strings cross
const FIRST = { n: 4, pos: [[-.42, -.62], [.46, -.55], [.5, .6], [-.5, .55]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]], flat: [[-.1, .15], [.46, -.55], [.5, .6], [-.5, .55]] };
const SECOND = { n: 8, edges: [...FIRST.edges, [4, 1], [4, 2], [5, 2], [5, 3], [6, 3], [6, 1], [7, 4], [7, 5]], flat: [[0, .02], [0, -.5], [.45, .35], [-.45, .35], [.8, -.5], [0, .8], [-.8, -.5], [.85, .85]] };
const CAT = { n: 13, flat: [[-.8, -.94], [-.32, -.56], [.32, -.56], [.8, -.94], [.94, .02], [.56, .74], [-.56, .74], [-.94, .02], [-.34, .1], [.34, .1], [-.15, .24], [.15, .24], [0, .43]],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [1, 7], [2, 4], [1, 8], [7, 8], [2, 9], [4, 9], [8, 10], [9, 11], [10, 11], [10, 12], [11, 12], [12, 5], [12, 6]],
  panes: [[[1, 2, 9, 11, 10, 8], '#8d6bff'], [[7, 8, 10, 12, 6], '#fffdf6'], [[4, 9, 11, 12, 5], '#fffdf6'], [[5, 6, 12], '#ff5fa2'], [[0, 1, 7], '#ff5fa2'], [[2, 3, 4], '#ff5fa2'], [[1, 7, 8], '#ffe14d'], [[2, 4, 9], '#ffe14d'], [[10, 11, 12], '#ff5136']] };
// A scramble with plenty of knots, no dot on top of another, and no dot sitting on a string.
export function scramble(M, want, seed) {
  let best = null; for (let k = 0; k < 900; k++) { const pos = M.flat.map((_, i) => { const a = (i + seed * .37) / M.n * TAU * (1 + (k % 5)), q = i % 2 ? 1 : .55; return [clamp(Math.cos(a) * q * 1.15 + hash(i, k, seed) * .3, -.97, .97), clamp(Math.sin(a) * q + hash(i, k, seed + 9) * .3, -.92, .92)]; });
    const P = pos.map(([x, y]) => ({ x: x * 400, y: y * 400 })); let near = Infinity; for (let i = 0; i < M.n; i++) { for (let j = 0; j < i; j++) near = Math.min(near, dist(P[i], P[j]) * .7); for (const [a, b] of M.edges) if (a !== i && b !== i) near = Math.min(near, toSegment(P[i], P[a], P[b]).d * 2.6); }
    const X = G.crossings(M, P); let tight = 0; for (let i = 0; i < X.length; i++) { for (let j = 0; j < i; j++) tight += Math.max(0, 1 - dist(X[i], X[j]) / 46); for (const p of P) tight += 2 * Math.max(0, 1 - dist(X[i], p) / 60); }
    const s = Math.abs(X.length - want) * 26 + tight * 9 - Math.min(80, near) + Math.max(0, 52 - near) * 8; if (!best || s < best.s) best = { s, pos }; } return best.pos;
}
// A dot lying on a string slides off by itself. Says whether somebody is still right on top of one.
function slideOff(S) { let tight = false; for (const n of S.nodes) if (!n.held && S.carry !== n) for (const e of S.edges) if (e.a !== n && e.b !== n) { const q = toSegment(n, e.a, e.b), R = n.r + 11; if (q.d < R) { const L = q.d || 1, k = (R - q.d) * 5; n.vx += (n.x - q.x || 1) / L * k; n.vy += (n.y - q.y) / L * k; if (q.d < 7) tight = true; } } return tight; }
export function untangle(g, S, flat, done) {
  const K = new Map(), st = { live: true, n: Infinity, home: false, calm: 0 }; S.on.drawEdge = twine(S);
  const look = () => G.crossings(S.graph(), S.nodes);
  st.update = dt => {
    const now = new Set(), X = look(); for (const { i, j, x, y } of X) { const k = S.edges[i].id + S.edges[j].id; now.add(k); const o = K.get(k); if (o) Object.assign(o, { x, y }); else K.set(k, { x, y, r: 0, seed: K.size + i * 7 + j }); }
    for (const [k, o] of K) { if (now.has(k)) o.r += (15 - o.r) * Math.min(1, dt * 12); else { K.delete(k); if (o.r > 3 && st.live) { g.sparks(o.x, o.y, 6, ['#e2263f', PAPER, '#ffe14d']); g.sound.pop(Math.max(0, 12 - now.size)); } } }
    if (now.size > st.n && st.live && st.n !== Infinity) g.sound.sweep?.(180, 120, .08, .1, 'triangle'); st.n = now.size;
    const busy = new Set(); X.forEach(({ i, j }) => [S.edges[i], S.edges[j]].forEach(e => { busy.add(e.a); busy.add(e.b); })); S.nodes.forEach(n => { n.mood = n.held ? 'wow' : busy.has(n) ? 'grr' : 'happy'; }); st.busy = X;
    const tight = st.live && slideOff(S);
    if (st.live && !now.size && !tight && !S.press?.n && !S.carry && S.edges.length) { st.calm += dt; if (st.calm > .22) { st.live = false; done(); } } else st.calm = 0;
  };
  st.over = (c, t) => { for (const o of K.values()) if (o.r > 1) knot(c, o.x, o.y, o.r, t, o.seed); };
  // Try every dot in many places; show the move that pops most knots. If nothing helps, steer towards a drawing that is known to work.
  st.hint = () => {
    const E = S.graph(), P = S.nodes.map(n => ({ x: n.x, y: n.y })), cur = G.crossings(E, P).length; if (!cur) return []; let best = null;
    const room = (q, i) => { let m = Infinity; P.forEach((p, j) => { if (j !== i) m = Math.min(m, dist(p, q) * .6); }); for (const [a, b] of E.edges) if (a !== i && b !== i) m = Math.min(m, toSegment(q, P[a], P[b]).d); return m; };
    if (!st.home) P.forEach((p, i) => { for (let u = -6; u <= 6; u++) for (let v = -6; v <= 6; v++) { const q = g.place(u / 6, v / 6); P[i] = q; const c = G.crossings(E, P).length; if (c < cur) { const m = Math.min(50, room(q, i)), s = (cur - c) * 100 + m; if (m > S.nodes[i].r && (!best || s > best.s)) best = { s, i, q }; } } P[i] = p; });
    if (best) return [{ from: S.nodes[best.i], to: best.q }]; st.home ||= new Set(); const T = flat(), far = T.map((q, i) => [st.home.has(i) ? -1 : dist(q, P[i]), i]).sort((a, b) => b[0] - a[0])[0][1]; st.home.add(far); if (st.home.size === P.length) st.home = false; return [{ from: S.nodes[far], to: T[far] }];
  };
  return st;
}
const square = (g, P, k = 1) => { const m = Math.min(g.hw, g.hh) - 50; return P.map(([x, y]) => ({ x: x * m * k, y: y * m * k })); }, spread = (g, P) => P.map(([u, v]) => g.place(u, v));

// ── rooms 4 and 7: three cats, three wishes
function pips(c, n, L, s = 1) { for (let k = 0; k < 3; k++) { const on = L.lines.some(l => (l.a === n || l.b === n) && (l.a.side ? l.a : l.b).kind === k), x = n.x + (k - 1) * 19 * s, y = n.y - n.r * 1.55 - (n.hop ?? 0); c.beginPath(); c.arc(x, y, 7 * s, 0, TAU); if (on) { c.fillStyle = WISH[k]; c.fill(); } c.strokeStyle = on ? INK : WISH[k]; c.lineWidth = 3 * s; c.stroke(); } }
const tint = l => WISH[(l.a.side ? l.a : l.b).kind];
// The finger, translated for the loom. from: screen → sheet.
function hands(g, S, L, { from, ok = () => true, say = {} }) {
  let line = null, start = null, sel = null; const H = { fights: [], gone: [], bumps: 0 };
  const calm = () => S.nodes.forEach(n => { if (!n.side) n.mood = L.missing().some(p => p.includes(n)) ? 'calm' : 'love'; });
  L.on = {
    done(l) { l.t = 0; const c = l.a.side ? l.b : l.a, w = l.a.side ? l.a : l.b; g.sound.pluck(L.lines.length + 2, .3); g.sound.chord([L.lines.length, L.lines.length + 2], .05, .16); S.boop(c, 1.3); S.boop(w, 1.3); S.hop(c, 220); calm(); g.sparks(w.x, w.y, 6, [tint(l), PAPER]); H.done?.(l); },
    block(wall, P) { if (wall.line) { const who = [P.from, wall.line.a, wall.line.b].filter(n => !n.side); who.forEach(n => { n.mood = 'grr'; S.shake(n); }); g.after(1.1, calm); H.fights.push({ q: { ...P.at }, t: 0, a: who[0]?.color ?? PAPER, b: who.at(-1)?.color ?? PAPER }); H.bumps++; H.hurt = g.t; g.sound.no(); g.sound.noise?.(.35, 900, .14, 2400); H.bump?.(); } else { S.boop(wall.dot, 1); g.sound.boing(); } },
    tap(n) { S.boop(n); if (!n.side) { meow(g, n.kind); S.hop(n, 200); } else g.sound.note(n.kind * 2 + 3, .2); },
    erase(l) { H.gone.push({ l, t: 0 }); g.sound.snip(); calm(); H.change?.(); },
    park() { if (!H.waited && !(g.t - H.hurt < 5)) { H.waited = true; g.say('the yarn waits for you. pick it up again.'); } },
    step(P, n) { if (n && (H.roll = (H.roll ?? 0) + n) > 9) { H.roll = 0; g.sound.tick(); } H.step?.(P); },
  };
  const throwAway = () => { const P = L.pen; if (P?.q.length) H.gone.push({ l: { a: P.from, b: P.from, A: P.A, B: P.at, q: P.q, color: PAPER }, t: 0 }); L.pen = null; };
  H.down = p => { if (S.locked) return true; line = null; if (!ok(p)) return true; const f = from(p), px = 1 / g.s; start = p;
    if (L.pen && L.gap(f, L.pen.at) < Math.max(38, 28 * px)) { L.grab(f); L.roll(f); return true; }
    const d = L.dotAt(f, Math.max(9, 25 * px - 34)); if (d) { throwAway(); if (L.missing().some(m => m.includes(d))) { L.start(d, f); S.boop(d, .8); if (!d.side) d.mood = 'wow'; g.sound.note(d.kind * 2 + 2, .16); } else L.on.tap(d); return true; }
    line = L.lineAt(f, Math.max(15, 20 * px)) ?? (L.pen && L.lineAtPen(f, 20 * px) ? 'pen' : null); return true; };
  H.move = p => { if (S.locked) return true; if (L.pen?.held) L.roll(from(p)); else if (start && dist(p, start) > 14 / g.s) line = null; return true; };
  H.up = p => { if (L.pen?.held) L.drop(Math.max(46, 30 / g.s)); else if (line === 'pen') throwAway(); else if (line && !S.locked) L.erase(line); line = start = null; if (!L.pen) calm(); return true; };
  // With the keyboard you choose two dots and the yarn finds its own way.
  S.on.tap = n => { if (sel && sel !== n && L.can(sel, n)) { const w = L.route(sel, n); if (w) { L.pen = null; const l = L.add(w.a, w.b, w.A, w.q, w.B); L.on.done(l); } else { g.sound.no(); S.shake(n); } sel = null; } else { sel = n; L.on.tap(n); } };
  H.key = k => { if ((k === 'Backspace' || k === 'Delete') && L.lines.length && !S.locked) { L.erase(L.lines.at(-1)); return true; } };
  H.update = dt => { H.fights = H.fights.filter(f => (f.t += dt / .85) < 1); H.gone = H.gone.filter(f => (f.t += dt / .3) < 1); L.lines.forEach(l => { l.t = Math.min(9, (l.t ?? 1) + dt); }); };
  // Show a whole curved move: the hand walks it, dashes follow.
  H.show = r => { if (!r) return; if (r.len) L.relax(r, 24); const Q = L.whole(r), len = [0]; for (let i = 1; i < Q.length; i++) len.push(len[i - 1] + L.far(Q[i - 1], Q[i])); const at = m => { const d = m * len.at(-1); let i = 1; while (i < Q.length - 1 && len[i] < d) i++; const f = clamp((d - len[i - 1]) / (len[i] - len[i - 1] || 1)); return { x: lerp(Q[i - 1].x, Q[i].x, f), y: lerp(Q[i - 1].y, Q[i].y, f) }; }, prog = () => g.ghostly ? ease.inOut(clamp((g.ghostly.t / 1.9 - .22) / .5)) : 0; const here = () => H.to(at(prog())); H.trace = { Q, at, prog, mine: null }; g.ghost([{ from: here, to: here }]); H.trace.mine = g.ghostly; };
  H.tracing = () => H.trace && g.ghostly === H.trace.mine ? H.trace : null; return H;
}
Loom.prototype.lineAtPen = function (p, slop) { return this.pen.q.some(q => this.gap(p, q) < slop); };
// One path: yarn, plus a little something travelling to the cat.
function path(c, P, color, t, { w = 9, bead = true, seed = 1 } = {}) {
  yarn(c, P, { color, w, seed, amp: .8 }); if (!bead || P.length < 6) return; const f = (t * .22 + seed * .37) % 1.25; if (f < 1) { const q = f * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), x = lerp(P[i].x, P[i + 1].x, q - i), y = lerp(P[i].y, P[i + 1].y, q - i); print(c, blob(x, y, w * .95, { n: 9, seed }), { fill: color, lw: 3, off: 0 }); }
}
const toCat = l => l.a.side ? [l.A, ...l.q, l.B] : [l.B, ...l.q.slice().reverse(), l.A];
const even = (P, n) => { const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y)); let i = 1; return Array.from({ length: n }, (_, k) => { const d = k / (n - 1) * len.at(-1); while (i < P.length - 1 && len[i] < d) i++; const f = clamp((d - len[i - 1]) / (len[i] - len[i - 1] || 1)); return { x: lerp(P[i - 1].x, P[i].x, f), y: lerp(P[i - 1].y, P[i].y, f) }; }); };

// ── the doughnut's own drawing: one square tile, 600 × 600, whose edges belong together
const TILE = 600, SPOTS = side => Array.from({ length: 3 }, (_, i) => ({ q: { x: (i + .5) / 3, y: side ? .72 : .28 }, side, kind: i }));
function tile(c, L, t, { H, rooms: R = [], look, bead = true, dots = true } = {}) {
  c.fillStyle = ICING; c.fillRect(0, 0, TILE, TILE); const wrap = (P, fn) => { const B = boxOf(P); for (let i = -Math.ceil(B.x1 + .04) + 1; i <= -Math.floor(B.x0 - .04); i++) for (let j = -Math.ceil(B.y1 + .04) + 1; j <= -Math.floor(B.y0 - .04); j++) fn(P.map(p => ({ x: (p.x + i) * TILE, y: (p.y + j) * TILE }))); };
  for (const r of R) if (r.a > 0) wrap(r.poly, P => { c.globalAlpha = r.a; c.fillStyle = r.color; c.beginPath(); P.forEach(p => c.lineTo(p.x, p.y)); c.fill(); c.globalAlpha = 1; });
  c.lineCap = 'round'; c.lineWidth = 7; for (let i = 0; i < 70; i++) { const x = TILE * (.5 + .485 * hash(i, 1, 8)), y = TILE * (.5 + .485 * hash(i, 2, 8)), a = hash(i, 3, 8) * 3; c.strokeStyle = i % 3 ? '#ff9ac0' : '#ffd3e2'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); c.stroke(); }
  for (const [color, up] of [['#00b39b', 0], ['#ffe14d', 1]]) for (const z of [0, TILE]) { // matching hems: teal goes to teal, yellow to yellow
    c.save(); c.translate(up ? 0 : z, up ? z : 0); if (up) c.transform(0, 1, 1, 0, 0, 0); c.fillStyle = color; c.fillRect(-13, 0, 26, TILE); c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 20; i++) { const y = i * 30 + 15; c.moveTo(-8, y - 5); c.lineTo(0, y + 4); c.lineTo(8, y - 5); } c.stroke(); c.restore(); }
  if (H) for (const f of H.gone) wrap(toCat(f.l), P => { const k = Math.floor(P.length / 2 * (1 - f.t)); for (const Q of [P.slice(0, k), P.slice(P.length - k)]) if (Q.length > 1) yarn(c, Q, { color: f.l.color ?? tint(f.l), w: 9 * (1 - f.t) }); });
  L.lines.forEach((l, i) => wrap(toCat(l), P => path(c, P, tint(l), t, { seed: i + 1, bead: bead && l.t > .3 })));
  const p = L.pen; if (p) { const Q = [p.A, ...p.q, p.at]; wrap(Q, P => yarn(c, P, { color: p.from.side ? WISH[p.from.kind] : PAPER, w: 9 })); }
  if (dots) for (const n of L.dots) { const m = { ...n, x: n.q.x * TILE, y: n.q.y * TILE, r: 36 }; drawDot(c, m, t, look); if (!n.side && !R.length) pips(c, m, L); }
  if (p) wrap([p.at], ([P]) => ball(c, P.x + (p.strain ? Math.sin(t * 60) * 2.5 : 0), P.y, 17, { color: p.from.side ? WISH[p.from.kind] : '#ff5fa2', roll: (p.at.x + p.at.y) * 30, lw: 3.5 }));
}
const honey = () => { const dots = [...SPOTS(0), ...SPOTS(1)].map((d, i) => ({ ...d, r: 36, seed: i, color: FUR[d.kind], mood: 'happy' })), L = new Loom({ dots, torus: true, unit: () => ({ x: TILE, y: TILE }) }); for (let i = 0; i < 3; i++) for (const [dx, dy] of [[0, 0], [1, 0], [0, -1]]) { const a = dots[i], j = i + dx + (dy ? 1 : 0), b = dots[3 + (j % 3)], A = a.q, B = { x: b.q.x + Math.floor(j / 3), y: b.q.y + dy }; L.lines.push({ a, b, A, B, q: Array.from({ length: 9 }, (_, k) => ({ x: lerp(A.x, B.x, .16 + k * .085), y: lerp(A.y, B.y, .16 + k * .085) })), t: 1 }); } return L; };
// The rooms of a drawing on the doughnut, each as one unrolled outline.
export function patches(L) {
  const E = L.lines.map(l => [L.dots.indexOf(l.a), L.dots.indexOf(l.b)]), W = L.lines.map(l => L.whole(l)), leave = h => { const w = W[h >> 1], [a, b] = h & 1 ? [w.at(-1), w.at(-2)] : [w[0], w[1]]; return Math.atan2(b.y - a.y, b.x - a.x); };
  return orbits(L.dots.length, E, leave).map(O => { let at = null; const poly = []; for (const h of O) { const w = h & 1 ? W[h >> 1].slice().reverse() : W[h >> 1], k = at ? { x: at.x - w[0].x, y: at.y - w[0].y } : { x: 0, y: 0 }; for (let i = 0; i < w.length - 1; i++) poly.push({ x: w[i].x + k.x, y: w[i].y + k.y }); const z = w.at(-1); at = { x: z.x + k.x, y: z.y + k.y }; } return { poly, closed: Math.hypot(at.x - poly[0].x, at.y - poly[0].y) < 1e-6 }; });
}
let still = null; const stillTile = () => { if (!still) { still = document.createElement('canvas'); still.width = still.height = 420; const c = still.getContext('2d'), L = honey(); c.scale(.7, .7); const R = patches(L).map((r, i) => ({ ...r, a: 1, color: ['#ffc2d6', '#8fe8bb', '#c9b3ff'][i] })); tile(c, L, 1, { rooms: R, bead: false }); } return still; };

const mini = (c, P, E, t, { r = 11, w = 5, mood = 'calm', color } = {}) => { E.forEach(([a, b], i) => yarn(c, [P[a], P[b]], { color: PAPER, w, edge: 2.6, seed: i, amp: .6 })); P.forEach((p, i) => critter(c, { ...p, r, color: color ?? pal.hues[i % 5], seed: i + 3, mood }, t)); };
const face = (c, P, t, { mood = 1, lw = 4 } = {}) => { // panes, then the features that turn them into a cat
  for (const [d, color] of CAT.panes) { c.fillStyle = color; c.beginPath(); d.forEach(i => c.lineTo(P[i].x, P[i].y)); c.fill(); }
  if (mood <= 0) return; c.save(); const u = dist(P[7], P[4]) / 1.88, at = L => ({ x: L.reduce((s, i) => s + P[i].x, 0) / L.length, y: L.reduce((s, i) => s + P[i].y, 0) / L.length }), shut = t % 3.7 < .16; c.globalAlpha *= clamp(mood); c.fillStyle = c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = lw;
  for (const L of [[1, 7, 8], [2, 4, 9]]) { const q = at(L), s = Math.sin(t * .9) * u * .05; c.beginPath(); if (shut) { c.moveTo(q.x - u * .13, q.y); c.lineTo(q.x + u * .13, q.y); c.stroke(); } else { c.ellipse(q.x + s, q.y, u * .05, u * .15, 0, 0, TAU); c.fill(); } }
  for (const d of [-1, 1]) for (const i of [0, 1, 2]) { c.beginPath(); c.moveTo(P[12].x + d * u * .34, P[12].y + u * (-.03 + i * .07)); c.lineTo(P[12].x + d * u * 1.16, P[12].y + u * (-.16 + i * .16 + Math.sin(t * 3 + i) * .012)); c.stroke(); } c.restore();
};

const heaps = [];
export default {
  pal, scale: [0, 2, 4, 5, 7, 9, 11], root: 48,
  backdrop(ctx, F, t) { // noodles, and an enormous cat who is asleep in them
    const R = Math.min(F.w, F.h), bx = F.x + F.w * .84, by = F.y + F.h * 1.02, q = R * .5, br = Math.sin(t * .9) * R * .008; ctx.lineCap = 'round'; ctx.lineWidth = R * .034;
    for (let k = 0; k < 5; k++) { ctx.strokeStyle = k % 2 ? '#ffa03f' : '#ff8712'; const P = [], n = Math.ceil(F.w / R * 34); for (let i = 0; i <= n; i++) { const a = i / 34 * TAU * (1.1 + k * .12) + k * 1.9 + Math.sin(t * .12 + k) * .2; P.push({ x: F.x + R * (i / 34 * 1.15 - .1) + Math.cos(a) * R * .27, y: F.y + F.h * (.08 + k * .21) + Math.sin(a) * R * .15 + Math.sin(a * .37 + k) * R * .07 }); } ctx.stroke(smooth(P)); }
    ctx.fillStyle = '#ff8712'; ctx.beginPath(); ctx.moveTo(bx - q * 1.3, by + 40); ctx.bezierCurveTo(bx - q * 1.25, by - q * .7 - br, bx - q * .9, by - q * 1.02 - br, bx - q * .78, by - q * 1.02 - br); ctx.lineTo(bx - q * .3, by - q * .82 - br); ctx.quadraticCurveTo(bx, by - q * .9 - br, bx + q * .3, by - q * .82 - br); ctx.lineTo(bx + q * .78, by - q * 1.06 - br); ctx.bezierCurveTo(bx + q * .95, by - q * .8, bx + q * 1.2, by - q * .5, bx + q * 1.3, by + 40); ctx.fill();
    ctx.strokeStyle = '#ea7304'; ctx.lineWidth = R * .012; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(bx + d * q * .42, by - q * .52 - br, q * .15, .15 * Math.PI, .85 * Math.PI); ctx.stroke(); for (const i of [0, 1]) { ctx.beginPath(); ctx.moveTo(bx + d * q * .62, by - q * (.22 - i * .1)); ctx.lineTo(bx + d * q * 1.12, by - q * (.3 - i * .14) - br * 2); ctx.stroke(); } }
  },
  face(ctx, t) { cat(ctx, { x: -6, y: 8, r: 62, color: '#ff5fa2', seed: 4, mood: t % 6 > 4.6 ? 'happy' : 'calm' }, t); yarn(ctx, Array.from({ length: 9 }, (_, i) => ({ x: 58 - i * 18, y: 72 + Math.sin(i * 1.1 + t) * 8 })), { color: '#ffe14d', w: 7 }); ball(ctx, 56, 54, 27, { color: '#ffe14d', roll: Math.sin(t) * .6, lw: 4.5 }); },
  gift(ctx, r, t) { // a ball of yarn that follows wherever it goes
    const x = r * 2.2 + Math.sin(t * 1.6) * r * .06, y = r * 1.4; ctx.strokeStyle = INK; ctx.lineCap = 'round'; const P = [[.55, .55], [.95, .95], [1.02, 1.5], [1.5, 1.72], [1.95, 1.62]].map(([a, b]) => ({ x: a * r, y: b * r })); rope(ctx, P, { color: '#ff5fa2', w: r * .09, edge: r * .055, amp: r * .012 }); ball(ctx, x, y, r * .32, { color: '#ff5fa2', roll: Math.sin(t * 1.6) * .5, lw: r * .09 });
  },
  words: [
    { id: 'planar', say: 'can be drawn flat, with no crossings.', ground: '#00b39b', mini(c, t) { const f = ease.inOut(clamp(Math.sin(t * 1.3 - 1) * 1.6 + .5)), P = [[lerp(-44, 0, f), lerp(-46, 16, f)], [44 - 44 * f * .98, -46 - 8 * f], [50, 46], [-50, 46]].map(([x, y]) => ({ x, y })); mini(c, P, FIRST.edges, t, { r: 13, mood: f > .6 ? 'happy' : 'grr' }); const X = G.crossings(FIRST, P)[0]; if (X) knot(c, X.x, X.y, 11, t); } },
    { id: 'face', say: 'what grown-ups call a room between the lines.', ground: '#ff5136', mini(c, t) { const P = CAT.flat.map(([x, y]) => ({ x: x * 58, y: y * 58 + 4 })), k = Math.floor(t * 3); c.save(); c.globalAlpha = clamp(t * 1.4); face(c, P, t, { lw: 2.6 }); c.restore(); CAT.edges.forEach(([a, b], i) => rope(c, [P[a], P[b]], { color: INK, w: 3, edge: 0, line: null, seed: i, amp: .5 })); P.forEach((p, i) => { c.fillStyle = INK; c.beginPath(); c.arc(p.x, p.y, 4.5 + (k % 13 === i ? 2 : 0), 0, TAU); c.fill(); }); } },
    { id: 'two', word: 'always 2', say: 'dots minus lines plus rooms. flat, in one piece: always 2.', ground: '#ff5fa2', mini(c, t) { const all = [[0, 1], [1, 2], [2, 0], [2, 3], [3, 0], [0, 4], [4, 1]], P = [[-26, -12], [34, -22], [14, 26], [-48, 30], [-14, -58]].map(([x, y]) => ({ x: x * .95 - 6, y: y * .85 - 14 })), k = 1 + Math.floor(t * 1.1) % 7, E = all.slice(0, k), n = 1 + Math.max(...E.flat()), R = rooms({ n, edges: E }, P); R.forEach((r, i) => { if (!r.out) { c.fillStyle = ROOMS[i % 6]; c.beginPath(); r.poly.forEach(p => c.lineTo(p.x, p.y)); c.fill(); } }); mini(c, P.slice(0, n), E, t, { r: 9, w: 4, color: PAPER }); c.save(); c.translate(38, 42); two(c, { r: 21, squash: Math.exp(-(t * 1.1 % 1) * 6) * .16, mood: 'calm', seed: 91, color: '#ff5fa2' }, 2, t); c.restore(); } },
    { id: 'k33', say: 'three and three, each joined across. never flat.', ground: '#3f6bff', mini(c, t) { const P = [-46, 0, 46].flatMap((x, i) => [{ x, y: -44, kind: i, side: 0, r: 15, seed: i, color: FUR[i], mood: t % 2 < .8 ? 'grr' : 'calm' }, { x, y: 46, kind: i, side: 1, r: 14 }]), A = P.filter(p => !p.side), B = P.filter(p => p.side); A.forEach(a => B.forEach(b => yarn(c, [a, b], { color: WISH[b.kind], w: 4.5, edge: 2.5, seed: b.kind }))); P.forEach(p => drawDot(c, p, t)); if (t % 2 < .8) { c.save(); c.scale(.5, .5); const s = Math.floor(t / 2) % 3; fight(c, [0, -46, 46][s], 2, t % 2 / .8, FUR[s], FUR[(s + 1) % 3]); c.restore(); } } },
    { id: 'k5', say: 'five, everyone joined to everyone. never flat.', ground: '#8d6bff', mini(c, t) { const u = t * .9, P = [[-54, 44], [54, 44], [0, -54], [Math.cos(u) * 17 - 4, 16 + Math.sin(u) * 13], [Math.cos(u * .7 + 2) * 8 + 5, -8 + Math.sin(u * 1.3) * 7]].map(([x, y]) => ({ x, y })), E = G.pairs(5), X = G.crossings({ n: 5, edges: E }, P); E.forEach(([a, b], i) => yarn(c, [P[a], P[b]], { color: PAPER, w: 4.5, edge: 2.5, seed: i, amp: .5 })); P.forEach((p, i) => critter(c, { ...p, ...FIVE[i], r: i > 2 ? 9 : 13, mood: 'calm' }, t)); for (const x of X) knot(c, x.x, x.y, 8.5, t, 3, true); } },
    { id: 'minor', say: 'squeeze lines, snip lines: what is left is a minor.', ground: '#00b39b', mini(c, t) { const P = G.make.petersen(), f = ease.inOut(clamp((t % 5 - 1) / 1.6)) * (1 - ease.inOut(clamp((t % 5 - 4.4) / .6))), at = P.pos.map(([x, y], i) => { const [u, v] = P.pos[i % 5], q = lerp(i > 4 ? 1.1 : 1, i > 4 ? 1.72 : .86, f); return { x: (i > 4 ? x : u) * q * 60, y: (i > 4 ? y : v) * q * 60 + 4 }; }); P.edges.forEach(([a, b], i) => { if (i % 3 !== 1 || f < .97) yarn(c, [at[a], at[b]], { color: i % 3 === 1 ? '#ff8fc0' : PAPER, w: 5, edge: 2.5, seed: i, amp: .5 }); }); at.forEach((p, i) => { if (i < 5 && f > .97) return; critter(c, { ...p, r: lerp(9, 13, f), color: f > .97 ? FIVE[i % 5].color : PAPER, seed: FIVE[i % 5].seed, mood: f > .9 ? 'happy' : 'calm' }, t); }); } },
    { id: 'kuratowski', say: 'proved in 1930: there are only these two. no third.', ground: '#3f6bff', mini(c, t) { const k = Math.floor(t / 2.6), u = t % 2.6, h = heaps[k % 4] ??= heap(k % 4 + 3), f = clamp((u - .5) / .8), fly = ease.in(clamp((u - 1.6) / .5)); for (const w of [0, 1]) { const z = 1 + (h.who === w && u > 2.1 ? Math.sin((u - 2.1) * 6.3) * .1 : 0); c.save(); c.translate(w ? 34 : -34, 36); c.scale(z, z); mug(c, w, 0, 0, 30, t); c.restore(); } if (u < 2.1) drawHeap(c, h, lerp(0, h.who ? 34 : -34, fly), lerp(-32, 30, fly), 32 * (1 - fly * .5) * clamp(u * 4), f, t); } },
    { id: 'torus', say: 'change the world, not the lines. on a doughnut it works.', ground: '#ffe14d', mini(c, t) { donut(c, stillTile(), { x: 0, y: 0, size: 200, M: mul(rx(-.85 + Math.sin(t * .5) * .3), rz(t * .5)), lw: 3, nu: 14, nv: 32 }); } },
  ],
  bells: 3,
  rooms: [
    g => { // one crossing. then the cat has an idea
      const S = g.newStage({ physics: 'free', r: 38 }), N = S.load(FIRST, { node: i => ({ color: pal.hues[i], seed: [3, 12, 21, 4][i] }), edge: () => ({ color: PAPER, w: 8 }) }); let arm = null, wave = 0; g.say('strings hate crossing. move a dot.'); g.ghost([{ from: N[0], to: () => g.place(...FIRST.flat[0]) }]);
      const st = untangle(g, S, () => spread(g, wave ? SECOND.flat : FIRST.flat), async () => {
        if (wave) return g.win({ say: 'no crossings left. it was flat all along.', words: ['planar'] });
        wave = 1; S.locked = true; S.cheer(); g.sound.chord([0, 2, 4], .08); g.say('flat!'); await g.wait(1.3); g.say('oh no. the cat.'); meow(g); const P = scramble(SECOND, 9, 3), todo = new Set(P.keys()); arm = { x: g.full.x + g.full.w + 60, y: 40, up: 0 };
        await g.tween(arm, { x: g.full.x - 40 }, 1.5, ease.inOut, () => { for (const i of todo) { const q = g.place(...P[i]), n = N[i]; if (Math.min(q.x, n?.x ?? q.x) < arm.x - 30 && (n ? Math.max(q.x, n.x) : q.x) < arm.x + 120) continue; todo.delete(i); if (n) { n.mood = 'dizzy'; S.hop(n, 420); g.tween(n, q, .45, ease.out); } else N[i] = Object.assign(S.node({ u: P[i][0], v: P[i][1], color: pal.hues[(i + 1) % 5], seed: i * 5 + 2, i }), { pop: 0 }); g.sound.boing(); } });
        for (const i of P.keys()) { if (N[i]) g.after(.2, () => g.tween(N[i], g.place(...P[i]), .3)); else N[i] = Object.assign(S.node({ u: P[i][0], v: P[i][1], color: pal.hues[(i + 1) % 5], seed: i * 5 + 2, i }), { pop: 0 }); } arm = null; S.nodes.sort((a, b) => a.i - b.i); await g.wait(.6);
        SECOND.edges.slice(6).forEach(([a, b], k) => g.after(k * .06, () => { const e = S.edge(N[a], N[b], { color: ['#ffe14d', PAPER][k % 2], w: 8, grow: 0 }); g.tween(e, { grow: 1 }, .3); g.sound.pluck(k + 3, .2); })); await g.wait(.9); S.locked = false; st.live = true; st.calm = 0; g.say('pop every knot.');
      });
      return { update: dt => st.update(dt), over(c, t) { st.over(c, t); if (arm) paw(c, arm.x, arm.y + Math.sin(arm.x * .02) * 60, g.full.w + 400, 1); }, hint: () => S.locked ? [] : st.hint() };
    },
    g => { // thirteen dots, and something is hiding in them
      const S = g.newStage({ physics: 'free', r: 27 }), pos = scramble(CAT, 24, 5), N = S.load({ ...CAT, pos }, { node: i => ({ color: pal.hues[i % 5], seed: i + 40 }), edge: () => ({ color: PAPER, w: 7 }) }); g.say('something is hiding in here.');
      const lit = CAT.panes.map(() => 0), show = { f: 0 }; let out = false;
      const st = untangle(g, S, () => square(g, CAT.flat, .92), async () => {
        S.locked = true; g.say(''); S.cheer(); await g.wait(.8); out = true; const T = square(g, CAT.flat, .94); N.forEach((n, i) => { S.hop(n, 200); g.tween(n, { ...T[i], r: 13 }, 1.5, ease.inOut); g.after(i * .1, () => g.sound.note(i, .16)); }); S.edges.forEach(e => g.tween(e, { w: 6 }, 1.2)); await g.wait(1.6); await g.tween(show, { f: 1 }, .35); meow(g); g.sparks(0, 0, 26); await g.wait(.7); S.locked = false; g.win({ say: 'it was a cat the whole time.', words: ['face'], quiet: true }); g.sound.win(); });
      return { hint: () => S.locked ? [] : st.hint(),
        update(dt) { st.update(dt); if (out) N.forEach(n => { n.mood = 'happy'; }); const bad = new Set((st.busy ?? []).flatMap(x => [x.i, x.j])); CAT.panes.forEach(([d], k) => { const ok = out || (d.every((a, i) => { const b = d[(i + 1) % d.length]; return !bad.has(S.edges.findIndex(e => (e.a.i === a && e.b.i === b) || (e.a.i === b && e.b.i === a))); }) && !N.some((n, i) => !d.includes(i) && inside(n, d.map(j => N[j])))); if (ok && lit[k] < .02 && st.live && g.t > 1) g.sound.note(k + 5, .14); lit[k] += ((ok ? 1 : 0) - lit[k]) * Math.min(1, dt * 7); }); },
        under(c, t) { CAT.panes.forEach(([d, color], k) => { if (lit[k] < .01 || show.f) return; c.globalAlpha = lit[k]; c.fillStyle = color; c.beginPath(); d.forEach(i => c.lineTo(N[i].x, N[i].y)); c.fill(); c.globalAlpha = 1; }); if (show.f) face(c, N, t, { mood: show.f, lw: 5 }); },
        over(c, t) { if (!out) st.over(c, t); } };
    },
    always, flat, five, culprits, round,
  ],
};

// ── room 3: dots − lines + rooms
function always(g) {
  const S = g.newStage({ link: true, birth: true, cut: true, unlink: false, move: false, physics: 'free', r: 27 }), C = new Counter([1, 0, 1]), top = () => -g.hh + 158, box = () => ({ x0: -g.hw + 34, x1: g.hw - 34, y0: top(), y1: g.hh - 30 }), node = o => S.node({ color: PAPER, seed: S.nodes.length * 3 + 2 + Math.floor(g.t * 7) % 40, ...o });
  let R = [], falling = [], ouch = null, moves = 0, proof = false, pairs = [], from = null; const said = new Set(), once = (k, s) => { if (!said.has(k) && !proof) { said.add(k); g.say(s); } }; const outside = { color: null, x: 0, y: 0, ex: 0, ey: 0, d: 90, t: 1 };
  node({ x: 0, y: g.hh * .18, r: 32 }); g.say('one dot. no lines. one room: everywhere.'); S.on.drawEdge = twine(S);
  // straight lines only, and nothing may touch
  const clash = (a, q, b) => { for (const e of S.edges) { if (e.a === a || e.b === a || e.a === b || e.b === b) continue; const x = cross(a, q, e.a, e.b); if (x) return x; } for (const n of S.nodes) if (n !== a && n !== b) { const s = toSegment(n, a, q); if (s.d < n.r + 4) return s; } return null; };
  const tight = q => { const B = box(); if (q.x < B.x0 || q.x > B.x1 || q.y < B.y0 || q.y > B.y1) return true; return S.nodes.some(n => dist(n, q) < n.r * 2 + 12) || S.edges.some(e => toSegment(q, e.a, e.b).d < 36); };
  const refuse = x => { ouch = { x: x.x, y: x.y, t: 0 }; g.sound.no(); once('x', 'no crossing. they hate that.'); return false; };
  S.on.link = (a, b) => { const x = clash(a, b, b); if (x) { refuse(x); return false; } from = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  S.on.birth = (a, q) => { const B = box(); q.x = clamp(q.x, B.x0, B.x1); q.y = clamp(q.y, B.y0, B.y1); const x = clash(a, q); if (x) return refuse(x); if (tight(q)) return refuse(q); from = q; };
  S.on.born = n => { Object.assign(n, { color: PAPER, seed: S.nodes.length * 7 + 3 }); };
  const count = () => {
    const gr = S.graph(), was = R; if (gr.n > 1) { const { comp, size } = G.components(gr), keep = comp[size.length > 1 ? comp.findIndex(k => size[k] === Math.max(...size)) : 0]; if (size.length > 1) { const off = S.nodes.filter((_, i) => comp[i] !== keep), E = S.edges.filter(e => off.includes(e.a)); if (!proof) { falling.push(...off.map(n => ({ n, v: -260 - Math.random() * 120, w: (Math.random() - .5) * 200, t: 0 }))); once('fall', 'what comes loose falls off. still 2.'); g.sound.sweep?.(700, 90, .6, .12); } E.forEach(e => S.drop(e)); off.forEach(n => S.remove(n)); } }
    const K = S.graph(); R = rooms(K, S.nodes); const walls = S.edges.map(e => [e.a, e.b]), dots = S.nodes.map(n => [n, n]), spare = new Set(was.filter(r => !r.out)), used = {};
    for (const r of R) { if (r.out) { const o = r.size ? r.poly : null, B = box(), m = middle({ x0: B.x0 + 45, x1: B.x1 - 45, y0: B.y0 + 14, y1: B.y1 - 40 }, p => !o || !inside(p, o), [...walls, ...dots], (p, d) => Math.min(d, 165) - Math.hypot(p.x, p.y) * .1); if (m) Object.assign(outside, m); r.color = null; continue; } r.m = middle(boxOf(r.poly), p => inside(p, r.poly), walls); const old = [...spare].find(o => o.m && inside(o.m, r.poly)); if (old) { spare.delete(old); r.color = old.color; r.t = 1; r.ex = old.ex; r.ey = old.ey; } }
    R.forEach(r => { if (r.color) used[r.color] = (used[r.color] ?? 0) + 1; }); for (const r of R) if (!r.out && !r.color) { const near = new Set(R.filter(o => o !== r && o.lines && [...o.lines].some(l => r.lines.has(l))).map(o => o.color)); r.color = ROOMS.slice().sort((a, b) => (near.has(a) * 9 + (used[a] ?? 0)) - (near.has(b) * 9 + (used[b] ?? 0)))[0]; used[r.color] = (used[r.color] ?? 0) + 1; r.t = 0; r.from = from ?? r.m; if (!proof) g.after(.12, () => g.sound.chord([R.length, R.length + 2, R.length + 4], .05, .15)); }
    C.set([S.nodes.length, S.edges.length, R.length]); C.sum.sv += 2.4; if (!proof) C.sum.mood = 'calm'; from = null;
  };
  count(); C.sum.sv = 0; C.sum.mood = 'sleep';
  S.on.change = () => { const f = R.length, n = S.nodes.length; count(); moves++; if (proof) return; if (n > 1) once('a', 'one more dot, one more line. still 2.'); if (R.length > f) once('b', f === 1 ? 'a line made a room! still 2.' : ''); if (moves === 5) once('c', 'snip a line, too. try to break the 2.'); if (moves === 9) once('d', 'will it ever change? if not, ring the bell.'); if (moves > 9 && moves % 7 === 0) g.say('if it can never change, ring the bell.'); };
  // somewhere free to pull a new dot to
  const free = (len = 205) => { let best = null; for (const a of S.nodes) for (let i = 0; i < 16; i++) { const q = { x: a.x + Math.cos(i / 16 * TAU) * len, y: a.y + Math.sin(i / 16 * TAU) * len }; if (tight(q) || clash(a, q)) continue; const s = S.degree(a) * 30 + Math.hypot(q.x, q.y - 60) * .2 + (i * 7 % 5) * 4; if (!best || s < best.s) best = { a, q, s }; } return best; }, link = () => { let best = null; for (const [i, k] of G.pairs(S.nodes.length)) { const a = S.nodes[i], b = S.nodes[k]; if (S.linked(a, b) || clash(a, b, b)) continue; const d = dist(a, b); if (!best || d < best.d) best = { a, b, d }; } return best; };
  const next = () => { const l = link(), f = free() ?? free(150) ?? free(100); return S.nodes.length > 2 && l && (R.length < S.nodes.length - 1 || !f) ? { from: l.a, to: l.b } : f ? { from: f.a, to: f.q } : null; }; g.ghost([next()]);
  return {
    next, sum: () => S.nodes.length - S.edges.length + R.length,
    hint: () => { const n = next(); return moves < 9 && n ? [n] : [{ from: centre(g, 'b-nope') }]; }, resize: () => { if (!proof) count(); },
    update(dt) { C.update(dt); R.forEach(r => { if (r.out) return; r.t = Math.min(1, r.t + dt * 2.4); if (r.m) { r.ex = lerp(r.ex ?? r.m.x, r.m.x, Math.min(1, dt * 8)); r.ey = lerp(r.ey ?? r.m.y, r.m.y, Math.min(1, dt * 8)); } }); outside.ex = lerp(outside.ex, outside.x, Math.min(1, dt * 5)); outside.ey = lerp(outside.ey, outside.y, Math.min(1, dt * 5)); falling = falling.filter(f => { f.t += dt; f.v += 1700 * dt; f.n.y += f.v * dt; f.n.x += f.w * dt; f.n.tilt = f.t * 5; return f.n.y < g.full.h; }); if (ouch && (ouch.t += dt) > .8) ouch = null; pairs.forEach(p => { p.f = Math.min(1, p.f + dt * 2.6); }); },
    under(c, t) {
      for (const r of R) if (!r.out) { c.save(); const P = new Path2D(); r.poly.forEach(p => P.lineTo(p.x, p.y)); P.closePath(); if (r.t < 1) { c.clip(P); c.fillStyle = r.color; c.beginPath(); c.arc(r.from.x, r.from.y, r.t * 700, 0, TAU); c.fill(); } else { c.fillStyle = r.color; c.fill(P); } c.restore(); }
      // every room is somebody; the outside too
      const see = (x, y, d, big) => { const e = clamp(d * .24, 4, big ? 24 : 13); if (d < 15) return; const L = g.pointer ? { x: (g.pointer.x - x) / 150, y: (g.pointer.y - y) / 150 } : { x: Math.sin(t), y: 0 }; for (const k of [-1, 1]) eye(c, x + k * e * 1.25, y, e, L, (t + Math.abs(x)) % 4 < .14 ? 1 : 0); c.strokeStyle = INK; c.lineWidth = Math.max(2, e * .22); c.lineCap = 'round'; c.beginPath(); c.arc(x, y + e * 1.25, e * .6, .15 * Math.PI, .85 * Math.PI); c.stroke(); };
      R.forEach(r => { if (!r.out && r.t > .5) see(r.ex, r.ey, r.m?.d ?? 0); }); see(outside.ex, outside.ey, outside.d, true);
    },
    over(c, t) {
      for (const f of falling) critter(c, { ...f.n, mood: 'wow' }, t); if (ouch) knot(c, ouch.x, ouch.y, 19 * Math.sin(Math.min(1, ouch.t / .8) * Math.PI) ** .5, t); C.draw(c, -g.hh + 50, t);
      const W = Math.min(34, (g.hw * 2 - 60) / Math.max(1, pairs.length)); pairs.forEach((p, i) => { const f = ease.back(p.f), x = lerp(p.x, (i - (pairs.length - 1) / 2) * W, f), y = lerp(p.y, -g.hh + 140, f), s = Math.min(1.1, W / 28); c.save(); c.translate(x, y); c.rotate((1 - f) * 4); rope(c, [{ x: 0, y: -15 * s }, { x: 1, y: 2 }, { x: 0, y: 20 * s }], { color: PAPER, w: 5, edge: 2.5, seed: i }); print(c, p.room ? new Path2D('M-9 -20H9V-3H-9Z') : blob(0, -11, 9.5, { n: 10, seed: i }), { fill: p.color, lw: 3, off: 0 }); c.restore(); });
    },
    nope: { truth: true, after: { say: 'every line brings a dot, or a room. so 2 stays 2.', words: ['two'] }, async proof() {
      proof = true; S.sel = null; S.cursor = null; C.sum.mood = 'calm'; const later = (n, i) => Math.max(.13, .5 - i * .06);
      if (R.length < 4 || S.nodes.length < 5) { g.say('here is a bigger one.'); for (let i = 0; i < 12 && (R.length < 4 || S.nodes.length < 5); i++) { const n = next(); if (!n) break; if (S.nodes.includes(n.to)) { from = n.to; g.sound.pluck(i, .2); S.edge(n.from, n.to); } else { const b = node({ ...n.to }); b.pop = 0; S.edge(n.from, b); g.sound.pop(i); } count(); await g.wait(.3); } await g.wait(.6); }
      g.say('take it apart. each line leaves with a room.'); await g.wait(1.7); let i = 0;
      for (;;) { const K = S.graph(); if (!G.hasCycle(K)) break; const k = K.edges.findIndex((_, j) => R[0].lines?.has(j) && G.isConnected({ n: K.n, edges: K.edges.filter((_, z) => z !== j) })), e = S.edges[k], r = R.find(r => !r.out && r.lines.has(k)); pairs.push({ x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2, room: true, color: r.color, f: 0 }); g.sound.note(12 - i, .2); S.snap(e); count(); await g.wait(later(12, i++)); }
      await g.wait(.9); g.say('only the outside left. now each line leaves with a dot.'); await g.wait(1.6); i = 0;
      while (S.edges.length) { const n = S.nodes.findLast(n => S.degree(n) === 1), e = S.around(n)[0]; pairs.push({ x: n.x, y: n.y, color: PAPER, f: 0 }); g.sound.note(9 - i, .2); S.snap(e); S.remove(n); count(); await g.wait(later(9, i++)); }
      await g.wait(.6); const n = S.nodes[0]; g.say('one dot. one outside. there is your 2.'); C.sum.mood = 'happy'; S.hop(n, 320); n.mood = 'happy'; g.sound.chord([0, 4, 7], .12); g.sparks(n.x, n.y, 14); await g.wait(2.6);
    } },
  };
}

// ── room 4: on the flat it cannot be done
function flat(g) {
  const S = g.newStage({ move: false, physics: 'free' }), U = () => ({ x: g.hw - 58, y: g.hh - 58 }), to = q => g.place(q.x, q.y); g.say('every cat wants fish, milk and sun.');
  for (const side of [0, 1]) for (let i = 0; i < 3; i++) S.node({ u: (i - 1) * .62, v: side ? .46 : -.4, q: { x: (i - 1) * .62, y: side ? .46 : -.4 }, side, kind: i, r: 46, color: FUR[i], seed: i });
  const L = new Loom({ dots: S.nodes, unit: U, box: () => { const u = U(); return { x0: -(g.hw - 16) / u.x, x1: (g.hw - 16) / u.x, y0: -(g.hh - 14) / u.y, y1: (g.hh - 14) / u.y }; } }), H = hands(g, S, L, { from: p => { const u = U(); return { x: p.x / u.x, y: p.y / u.y }; } }); H.to = to; S.on.drawNode = () => true; let P = null, told = 0;
  g.after(2.6, () => { if (!L.lines.length && !S.locked) g.say('draw them a path. paths may not cross.'); }); g.after(.6, () => { if (!L.lines.length && !L.pen && !S.locked) H.show(L.route(S.nodes[0], S.nodes[4])); });
  const left = () => L.missing().map(p => L.route(...p)).filter(Boolean).sort((a, b) => a.len - b.len);
  H.done = () => { const n = L.lines.length; if (n === 8) g.say('eight! one to go.'); else if (n > 5 && !left().length) g.say('hmm. no way through. tap a path to erase it.'); }; H.bump = () => { if (!told++) g.say('cats that meet, fight.'); else if (H.bumps > (L.lines.length === 8 ? 1 : 5) && L.lines.length > 6) g.say('if you think it cannot be done, ring the bell.'); }; H.change = () => { if (L.lines.length < 8 && told && document.getElementById('say').textContent.startsWith('hmm')) g.say(''); };
  const lineOf = q => q.map(to);
  return { ...H, loom: L, to, resize() { L.mend(); }, hint: () => { if (S.locked) return []; const r = left()[0]; if (r) { H.show(r); return null; } return [{ from: centre(g, 'b-nope') }]; },
    update(dt) { H.update(dt); for (const n of S.nodes) { const p = to(n.q); n.x = p.x; n.y = p.y; } if (P) for (const l of P.lines) l.t += dt; },
    under(c, t) {
      if (P) return P.draw(c, t); for (const f of H.gone) { const Q = lineOf(toCat(f.l)), k = Math.floor(Q.length / 2 * (1 - f.t)); for (const z of [Q.slice(0, k), Q.slice(Q.length - k)]) if (z.length > 1) yarn(c, z, { color: f.l.color ?? tint(f.l), w: 9 * (1 - f.t) }); }
      L.lines.forEach((l, i) => path(c, lineOf(toCat(l)), tint(l), t, { seed: i + 1, bead: l.t > .3 })); if (L.pen) yarn(c, lineOf([L.pen.A, ...L.pen.q, L.pen.at]), { color: L.pen.from.side ? WISH[L.pen.from.kind] : PAPER, w: 9 });
    },
    over(c, t) {
      const T = H.tracing(); if (T) { const m = T.prog(), Q = []; for (let i = 0; i <= 40; i++) Q.push(to(T.at(m * i / 40))); c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = 'round'; c.setLineDash([2, 13]); c.beginPath(); Q.forEach(q => c.lineTo(q.x, q.y)); c.stroke(); c.setLineDash([]); }
      for (const n of S.nodes) { const s = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0; drawDot(c, { ...n, x: n.x + s }, t, g.pointer); if (!n.side && !P) pips(c, n, L); }
      const p = L.pen; if (p && !P) { const q = to(p.at); ball(c, q.x + (p.strain ? Math.sin(t * 60) * 3 : 0), q.y, 19, { color: p.from.side ? WISH[p.from.kind] : '#ff5fa2', roll: (q.x + q.y) * .06 }); if (!p.held) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(q.x, q.y, 29 + Math.sin(t * 5) * 4, 0, TAU); c.stroke(); } }
      for (const f of H.fights) { const q = to(f.q); fight(c, q.x, q.y, f.t, f.a, f.b); }
    },
    nope: { truth: true, after: { say: 'three lines, two sides. on flat ground, never.', words: ['k33'] }, async proof() {
      // the ring that keeps most of what the player drew
      const N = S.nodes, orders = []; for (const p of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) orders.push([N[0], N[3 + p[0]], N[1], N[3 + p[1]], N[2], N[3 + p[2]]]); const has = O => O.reduce((s, n, i) => s + (L.linked(n, O[(i + 1) % 6]) ? 1 : 0), 0), O = orders.sort((a, b) => has(b) - has(a))[0], u = U(), M = Math.min(g.hw, g.hh), rad = M * .47, big = M * .84, ang = i => -TAU / 4 - TAU / 12 + i * TAU / 6, at = (a, r) => ({ x: Math.cos(a) * r / u.x, y: Math.sin(a) * r / u.y - (g.tall ? .06 : 0) }), n = 40; L.pen = null; H.fights = [];
      const seg = (i, j) => { const l = L.linked(O[i], O[j]); let Q = l ? L.whole(l) : [O[i].q, O[j].q].map(q => ({ ...q })); if (l && l.a !== O[i]) Q = Q.slice().reverse(); return { l, i, j, from: even(Q, n), into: even([at(ang(i), rad), at(ang(j), rad)], n), f: 0, grow: l ? 1 : 0, a: 1, t: 1, color: WISH[(O[i].side ? O[i] : O[j]).kind] }; };
      const ringL = O.map((_, i) => seg(i, (i + 1) % 6)), across = [0, 1, 2].map(i => seg(i, i + 3)), arc = i => even(Array.from({ length: 41 }, (_, k) => { const f = k / 40; return at(ang(i) + f * Math.PI, rad + (big - rad) * Math.min(1, Math.sin(f * Math.PI) * 2.4)); }), n), dash = { f: 0 }; let pulse = 0;
      P = { lines: [...ringL, ...across], draw(c, t) { for (const l of P.lines) { if (l.a <= 0) continue; const Q = l.from.map((p, k) => to({ x: lerp(p.x, l.into[k].x, l.f), y: lerp(p.y, l.into[k].y, l.f) })).slice(0, Math.max(2, Math.ceil(n * l.grow))); if (!l.grow) continue; c.globalAlpha = l.a; path(c, Q, l.color, t, { w: l.i !== undefined && ringL.includes(l) ? 11 + pulse * 5 : 9, bead: false }); c.globalAlpha = 1; } if (dash.f) across.forEach((l, k) => { if (l.grow > .9 && l.a) return; const q = clamp(dash.f * 3 - k); if (!q) return; const A = to(at(ang(k), rad)), B = to(at(ang(k + 3), rad)); c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([2, 13]); c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(lerp(A.x, B.x, q), lerp(A.y, B.y, q)); c.stroke(); c.setLineDash([]); }); } };
      N.forEach(m => { m.mood = 'calm'; }); g.say('six of the paths make a ring. always.'); across.forEach(l => g.tween(l, { a: 0 }, .4)); await g.wait(.4);
      ringL.forEach((l, i) => { g.tween(l, { f: 1 }, 1.4); g.after(.2 + i * .18, () => { g.tween(l, { grow: 1 }, .35); g.sound.pluck(i + 2, .25); }); }); O.forEach((m, i) => g.tween(m.q, at(ang(i), rad), 1.4)); await g.wait(1.7); const pu = { v: 1 }; await g.tween(pu, { v: 0 }, .5, ease.out, () => { pulse = pu.v; }); await g.wait(.9);
      const spat = async (l, stop) => { l.a = 1; l.f = 1; l.grow = 0; await g.tween(l, { grow: stop }, .5); const q = l.into[Math.floor(stop * (n - 1))], who = [O[l.i], O[l.j]].filter(m => !m.side); H.fights.push({ q, t: 0, a: who[0].color, b: FUR[(who[0].kind + 1) % 3] }); g.sound.no(); g.sound.noise?.(.35, 900, .14, 2400); N.forEach(m => { if (!m.side) m.mood = 'grr'; }); await g.wait(.55); await g.tween(l, { grow: 0 }, .3); l.a = 0; N.forEach(m => { m.mood = 'calm'; }); };
      g.say('three paths are left: straight across.'); dash.f = 0; for (let k = 0; k < 3; k++) g.after(k * .3, () => g.sound.note(4 + k * 2, .2)); await g.tween(dash, { f: 1 }, .9); await g.wait(1.5);
      const [A, B, C] = across; g.say('one fits inside the ring. only one.'); Object.assign(A, { a: 1, f: 1, grow: 0 }); g.sound.pluck(6, .3); await g.tween(A, { grow: 1 }, .6); await g.wait(.4); await spat(B, .5); await g.wait(.5);
      g.say('one fits outside.'); B.into = arc(1); Object.assign(B, { a: 1, f: 1, grow: 0 }); g.sound.pluck(8, .3); await g.tween(B, { grow: 1 }, .8); await g.wait(.9);
      g.say('the third? inside: a fight.'); await spat(C, .5); g.say('outside: a fight.'); C.into = arc(2); await spat(C, .3); N.forEach(m => { if (!m.side) m.mood = 'sad'; }); await g.wait(1);
    } },
  };
}

// ── room 5: everyone wants to hold everyone. Four can. The fifth brings a knot that never leaves; it only jumps
function five(g) {
  const S = g.newStage({ physics: 'free', r: 35 }), AT = [[-.62, .55], [.62, .5], [-.02, -.42]], known = () => S.nodes.map((_, i) => g.place(...[[-.8, .75], [.8, .75], [0, -.75], [-.02, .3], [0, -.2]][i])), tool = untangle(g, S, known, () => {});
  let K = [], jumps = 0, calm = 0, live = true, P = null, last = false, touched = false; const join = (a, b, o) => S.edge(a, b, { color: PAPER, w: 8, ...o }), look = () => G.crossings(S.graph(), S.nodes);
  const born = (i, o) => S.node({ ...FIVE[i], i, ...o }); AT.forEach(([u, v], i) => born(i, { u, v })); G.pairs(3).forEach(([a, b]) => join(S.nodes[a], S.nodes[b])); g.say('everyone wants to hold everyone.');
  // A guest lands where it makes trouble, but on nobody's toes.
  const guest = async line => {
    live = false; S.locked = true; g.say(line); const k = S.nodes.length, E = { n: k + 1, edges: G.pairs(k + 1) }; let best = null; for (let u = -8; u <= 8; u++) for (let v = -8; v <= 8; v++) { const q = g.place(u / 9, v / 9), W = [...S.nodes, q], near = Math.min(...S.nodes.map(n => dist(n, q) * .6), ...S.edges.map(e => toSegment(q, e.a, e.b).d), ...S.nodes.flatMap(n => S.nodes.map(m => n === m ? 99 : toSegment(m, n, q).d * 1.6))), s = Math.min(near, 70) + 30 * Math.min(k - 2, G.crossings(E, W).length); if (!best || s > best.s) best = { q, s }; }
    const n = born(k, { x: best.q.x, y: g.full.y - 90, mood: 'wow' }), from = { ...best.q, a: 0 }; await g.tween(from, { a: 1 }, .75, ease.in, f => { n.x = best.q.x; n.y = lerp(g.full.y - 90, best.q.y, f * f); }); S.boop(n, 2.4); g.sound.boing(); S.nodes.forEach(m => m !== n && S.hop(m, 200)); await g.wait(.25);
    for (const m of S.nodes.slice(0, k)) { const e = join(n, m, { grow: 0 }); g.sound.pluck(k + S.edges.length, .25); S.pluck(e, 1, true); await g.tween(e, { grow: 1 }, .2); } S.locked = false; live = true; calm = 0; if (look().length) { g.say(k === 3 ? 'drag somebody. no knots, please.' : 'flat again?'); if (k === 3) g.after(2.5, () => { if (live && !touched) g.ghost(tool.hint()); }); }
  };
  S.on.move = () => { touched = true; };
  // Flat with four means one inside three. Stretch, so that the fifth has somewhere to try.
  const roomy = async () => { const N = S.nodes, k = Math.max(0, N.findIndex(n => inside(n, N.filter(m => m !== n)))), out = N.filter((_, i) => i !== k), W = [[-.86, .8], [.86, .8], [0, -.86]].map(q => g.place(...q)), T = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(p => ({ p, d: p.reduce((s, w, i) => s + dist(out[i], W[w]), 0) })).sort((a, b) => a.d - b.d)[0].p; out.forEach((n, i) => g.tween(n, W[T[i]], .8)); await g.tween(N[k], g.place(0, .3), .8); guest('and one more.'); };
  g.after(1.5, () => guest('here comes one more.'));
  const settle = dt => { // knots are somebody: when one crossing goes and another comes, that is the same knot, jumping
    const X = look().map(x => ({ ...x, key: S.edges[x.i].id + S.edges[x.j].id })), all = S.nodes.length === 5, has = new Map(X.map(x => [x.key, x])); for (const k of K) { const x = has.get(k.key); if (x) { has.delete(k.key); k.to = x; k.gone = 0; } else k.gone += dt; k.f = Math.min(1, k.f + dt * 3.2); k.r += (k.big - k.r) * Math.min(1, dt * 12); }
    for (const x of has.values()) { const k = K.filter(k => k.gone).sort((a, b) => dist(a.to, x) - dist(b.to, x))[0]; if (k) { Object.assign(k, { key: x.key, from: { ...k.at }, to: x, f: 0, gone: 0 }); if (K.length === 1 && all && live) hop(); } else K.push({ key: x.key, to: x, at: { x: x.x, y: x.y }, from: x, f: 1, gone: 0, r: 0, seed: K.length * 5 + x.i }); }
    K = K.filter(k => { if (k.gone < .09 || (all && K.length === 1)) return true; g.sparks(k.at.x, k.at.y, 7, ['#e2263f', PAPER, '#ffe14d']); g.sound.pop(12 - K.length); return false; });
    last = all && K.length === 1; for (const k of K) { const f = ease.inOut(k.f); k.at = { x: lerp(k.from.x, k.to.x, f), y: lerp(k.from.y, k.to.y, f) - Math.sin(f * Math.PI) * 80 }; k.big = last ? 24 : 16; }
    if (last && live && !jumps) { jumps = .5; g.say('one knot left.'); } if (K.length > 1 && ['one knot left.', 'it jumped.'].includes(document.getElementById('say').textContent)) g.say('');
    S.nodes.forEach(n => { n.mood = n.held ? 'wow' : 'happy'; }); for (const { i, j } of X) for (const e of [S.edges[i], S.edges[j]]) for (const n of [e.a, e.b]) if (!n.held) n.mood = 'grr'; return X;
  };
  const hop = () => { jumps = Math.floor(jumps) + 1; g.sound.sweep?.(330 + jumps % 3 * 60, 720, .1, .14, 'triangle'); g.sound.sweep?.(720, 420, .1, .12, 'triangle', .11); if (jumps === 1) g.say('it jumped.'); if (jumps === 3) g.say('it is always somewhere.'); if (jumps === 6 || (jumps > 6 && jumps % 5 === 0)) g.say('will it ever go? if not, ring the bell.'); };
  // The proof lives on this: five dots in a ring, seven hungry rooms, twenty walls.
  const C = new Counter([5, 10, 0]), lay = () => { const row = g.tall ? 4 : 7, w = Math.min(172, (g.hw * 2 - 30) / row), r = w * .5, rows = 7 / row > 1 ? 2 : 1, low = g.hh - r * .62 - 6, T = Array.from({ length: 7 }, (_, i) => { const y = Math.floor(i / row), n = y ? 7 - row : row; return { x: (i % row - (n - 1) / 2) * w, y: low - (rows - 1 - y) * r * 1.8, r }; }), top = -g.hh + 150, end = T[0].y - r, y = (top + end) / 2; return { T, x: 0, y: y + 8, R: Math.min(g.hw - 70, (end - top) / 2 - 34) }; }, corner = (T, i) => { const a = -TAU / 4 + i * TAU / 3; return { x: T.x + Math.cos(a) * T.r * .86, y: T.y + Math.sin(a) * T.r * .86 }; };
  const side = (T, k) => { const a = corner(T, k), b = corner(T, (k + 1) % 3); return [a, b].map((p, i) => ({ x: lerp(p.x, [b, a][i].x, .13), y: lerp(p.y, [b, a][i].y, .13) })); };
  return {
    both: true, hint: () => { if (S.locked) return []; const n = look().length; return n === 1 && S.nodes.length === 5 ? [{ from: centre(g, 'b-nope') }] : tool.hint(); }, knots: () => K.length, jumps: () => jumps,
    update(dt) { C.update(dt); if (P) { const L = lay(); S.nodes.forEach((n, i) => { const a = -TAU / 4 + i * TAU / 5, w = P.from[i]; n.x = lerp(w.x, L.x + Math.cos(a) * L.R, P.ring); n.y = lerp(w.y, L.y + Math.sin(a) * L.R, P.ring); n.r = lerp(35, 27, P.ring); }); return; } const X = settle(dt), tight = live && slideOff(S); if (live && S.nodes.length === 4 && !X.length && !tight && !S.press?.n && !S.carry) { if ((calm += dt) > .3) { live = false; S.locked = true; S.cheer(); g.sound.chord([0, 2, 4], .08); g.say('four. everyone holds everyone. flat.'); g.after(1.5, roomy); } } else calm = 0; },
    under(c, t) { if (!P) return; const L = lay(); L.T.forEach((T, k) => { // a room: eyes, an empty stomach, three places for a wall
      const q = P.rooms[k], f = ease.back(clamp(q.f)); if (f <= 0) return; const full = q.got === 3, sad = P.over && !full; c.save(); c.translate(T.x, T.y); c.scale(f, f); c.translate(-T.x, -T.y - (full ? Math.abs(Math.sin(t * 5 + k)) * 5 : 0)); const B = new Path2D(); for (let i = 0; i < 3; i++) { const p = corner(T, i); B.lineTo(p.x, p.y); } B.closePath(); c.fillStyle = full ? ROOMS[k % 6] : '#ffb765'; c.fill(B); c.lineCap = 'round'; c.strokeStyle = INK;
      for (let i = q.got; i < 3; i++) { const [a, b] = side(T, i), p = sad ? 1 : P.pulse; c.globalAlpha = .45 + .55 * p; c.lineWidth = 3 + p * 3; c.setLineDash([3, 12]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
      const e = T.r * .15, sh = sad ? Math.sin(t * 30) * 1.5 : 0; for (const d of [-1, 1]) eye(c, T.x + d * e * 1.25 + sh, T.y - e * .3, e, { x: sad ? 0 : Math.sin(t + k), y: sad ? 1 : -.7 }, (t + k * .7) % 4 < .12 ? 1 : sad ? .35 : 0); c.lineWidth = T.r * .05; c.beginPath(); if (full) c.arc(T.x, T.y + e * 1.1, e * .8, .1 * Math.PI, .9 * Math.PI); else if (sad) c.arc(T.x, T.y + e * 2.2, e * .8, 1.2 * Math.PI, 1.8 * Math.PI); else { c.fillStyle = INK; c.ellipse(T.x, T.y + e * 1.6, e * .55, e * (.45 + .25 * Math.sin(t * 7 + k)), 0, 0, TAU); c.fill(); } c.stroke(); c.restore(); }); },
    over(c, t) {
      if (!P) { for (const k of K) if (k.r > 1) knot(c, k.at.x, k.at.y, k.r * (1 + Math.sin(Math.min(1, k.f) * Math.PI) * .35), t, k.seed, last); return; }
      const L = lay(); for (const w of P.walls) { const e = S.edges[w.e], A = e.a, B = e.b, l = dist(A, B) || 1, o = w.s * P.split * 9, nx = -(B.y - A.y) / l * o, ny = (B.x - A.x) / l * o, [a, b] = side(L.T[Math.floor(w.k / 3)], w.k % 3), f = ease.inOut(clamp(w.f)), up = Math.sin(f * Math.PI) * 60, p = { x: lerp(A.x + nx, a.x, f), y: lerp(A.y + ny, a.y, f) - up }, q = { x: lerp(B.x + nx, b.x, f), y: lerp(B.y + ny, b.y, f) - up }; if (P.split) yarn(c, [p, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, q], { color: [PAPER, '#ffe14d'][(w.s + 1) / 2], w: lerp(5, 7.5, f), edge: 3, seed: w.k }); }
      if (P.split) for (const n of S.nodes) critter(c, { ...n }, t, { look: g.pointer }); C.draw(c, -g.hh + 50 - (1 - P.count) * 220, t); if (P.over) { const T = L.T[6], [a, b] = side(T, 2); knot(c, (a.x + b.x) / 2 - T.r * .2, (a.y + b.y) / 2 - T.r * .1, 21 * P.over, t, 3, true); }
    },
    nope: { truth: true, after: { say: 'five, all joined: always one wall short. never flat.', words: ['k5'] }, async proof() {
      live = false; S.cursor = S.carry = null; g.jobs.clear(); /* a guest may still be on the way in */ for (let i = 0; S.nodes.length < 5; i++) { if (!i) g.say('five in all.'); const n = born(S.nodes.length, { ...g.place(...[[.75, -.3], [-.7, -.35]][S.nodes.length - 3] ?? [0, 0]) }); n.pop = 0; g.sound.pop(i * 2); await g.wait(.3); } for (const [a, b] of G.pairs(5)) if (!S.linked(S.nodes[a], S.nodes[b])) { join(S.nodes[a], S.nodes[b]); g.sound.pluck(S.edges.length, .2); } S.edges.forEach(e => { e.grow = 1; });
      S.nodes.forEach(n => { n.mood = 'calm'; n.vx = n.vy = 0; }); P = { from: S.nodes.map(n => ({ x: n.x, y: n.y })), ring: 0, count: 0, split: 0, pulse: 0, over: 0, walls: [], rooms: Array.from({ length: 7 }, () => ({ f: 0, got: 0 })) }; K = [];
      g.say('bend them any way. suppose it lay flat.'); S.edges.forEach((e, i) => { const to = (i % 2 ? 1 : -1) * (26 + i * 5 % 30); g.tween(e, { curve: to }, .7).then(() => g.tween(e, { curve: -to * .8 }, .7)).then(() => g.tween(e, { curve: 0 }, .5)); }); await g.tween(P, { ring: 1 }, 1.5); await g.wait(.7);
      C.sum.mood = 'wow'; g.say('five dots, ten strings ...'); g.sound.whoosh(.4); await g.tween(P, { count: 1 }, .7, ease.back); await g.wait(1.1); g.say('and flat is always 2. so: seven rooms.'); C.total = 2; C.sum.sv = 6; C.sum.mood = 'happy'; g.sound.bell(); await g.wait(.5); C.set([5, 10, 7]); for (const [i, r] of P.rooms.entries()) { g.tween(r, { f: 1 }, .35, ease.linear); g.sound.pop(i); await g.wait(.13); } await g.wait(1.3);
      g.say('every room needs three walls. or more.'); for (let i = 0; i < 3; i++) { g.sound.note(i * 2, .2); await g.tween(P, { pulse: 1 }, .22); await g.tween(P, { pulse: 0 }, .22); } await g.wait(.9);
      g.say('a string has two sides: two walls. twenty in all.'); P.walls = Array.from({ length: 20 }, (_, k) => ({ k, e: k >> 1, s: k % 2 ? 1 : -1, f: 0 })); S.edges.forEach(e => { e.hidden = true; }); g.sound.whoosh(.5); await g.tween(P, { split: 1 }, .8, ease.back); await g.wait(1.4); g.say('');
      for (const w of P.walls) { g.tween(w, { f: 1 }, .5, ease.linear).then(() => { const r = P.rooms[Math.floor(w.k / 3)]; if (++r.got === 3) g.sound.chord([w.k / 3 | 0, (w.k / 3 | 0) + 2, (w.k / 3 | 0) + 4], .04, .16); else g.sound.pluck(w.k % 12, .2); }); await g.wait(Math.max(.07, .3 - w.k * .015)); } await g.wait(1);
      g.say('seven rooms want 21 walls. there are 20.'); g.sound.no(); await g.tween(P, { over: 1 }, .4, ease.back); S.nodes.forEach(n => { n.mood = 'sad'; }); await g.wait(2.6);
    } },
  };
}

// ── room 7: so change the world
function round(g) {
  const S = g.newStage({ move: false, physics: 'free' }); for (const side of [0, 1]) for (const d of SPOTS(side)) S.node({ ...d, color: FUR[d.kind], seed: d.kind, x: 0, y: 0 }); S.on.drawNode = () => true; S.locked = true;
  const tex = document.createElement('canvas'), tc = tex.getContext('2d'), m = { roll: 0, bend: 0, tilt: 0, spin: 0, mid: 1, big: 1 }, prev = { k: 0 }, D = spinner(); let mode = 'intro', skip = false, R = [], C = null, cf = { a: 0 }, edgeX = 0, edgeY = 0, asked = 0;
  // where the sheet and the doughnut live
  const geo = () => { const pad = 56, L0 = g.tall ? Math.min(g.hw * 2 - 92, g.hh * 1.04) : Math.min(g.hh * 2 - 96, g.hw * 1.02), side = g.tall ? { x: 0, y: -g.hh + pad + L0 / 2 } : { x: -g.hw + pad + L0 / 2, y: 0 }, W = g.tall ? { x: 0, y: (side.y + L0 / 2 + 40 + g.hh) / 2 + 10, s: Math.min(g.hw * 2 - 40, (g.hh - side.y - L0 / 2 - 44) * 1.03) / .635 } : { x: (side.x + L0 / 2 + 46 + g.hw) / 2, y: 0, s: Math.min(g.hw - side.x - L0 / 2 - 56, g.hh * 1.7) / .635 }; const y1 = C ? 70 * cf.a : 0;
    return { L: L0, x: lerp(side.x, 0, m.mid), y: lerp(side.y, y1, m.mid), d: W, end: Math.min(g.hw * 1.86, (g.hh * 2 - 60 - (C ? 130 * cf.a : 0)) * 1.12) / .635 }; };
  let Z = geo(); const to = q => ({ x: Z.x + (q.x - .5) * Z.L, y: Z.y + (q.y - .5) * Z.L }), wrap = q => ({ x: q.x - Math.floor(q.x), y: q.y - Math.floor(q.y) });
  const L = new Loom({ dots: S.nodes, torus: true, unit: () => ({ x: Z.L, y: Z.L }) }), H = hands(g, S, L, { from: p => ({ x: (p.x - Z.x) / Z.L + .5, y: (p.y - Z.y) / Z.L + .5 }), ok: p => Math.abs(p.x - Z.x) < Z.L / 2 + 46 && Math.abs(p.y - Z.y) < Z.L / 2 + 46 }); H.to = q => to(wrap(q));
  const over = () => { const Q = { a: S.nodes[2], b: S.nodes[3], A: { ...S.nodes[2].q }, B: { x: 7 / 6, y: .72 }, q: [] }; for (let i = 1; i < 12; i++) Q.q.push({ x: lerp(Q.A.x, Q.B.x, i / 12), y: lerp(Q.A.y, Q.B.y, i / 12) }); return Q; };
  (async () => { g.say('three cats, three wishes, once more.'); await g.wait(1.7); g.say('now glue left to right.'); g.sound.whoosh(.9); await g.tween(m, { roll: 1 }, 1.5); g.sound.pop(4); await g.wait(.35); g.say('and top to bottom.'); g.sound.whoosh(1); g.tween(m, { tilt: -.9 }, 1.7); await g.tween(m, { bend: 1, big: 1.5 }, 1.7); g.sound.chord([0, 4, 7], .08); g.say('a doughnut.'); await g.tween(m, { spin: -TAU }, 2.2); await g.wait(.2); m.spin = 0; g.sound.whoosh(.8); g.tween(prev, { k: 1 }, .8, ease.back); g.tween(m, { tilt: 0, mid: 0, big: 1 }, 1.1); await g.tween(m, { bend: 0 }, .8); await g.tween(m, { roll: 0 }, .6); mode = 'play'; S.locked = false; bell(true); g.say('draw over the edge. it goes round.'); H.show(over()); })();
  const bell = on => { document.getElementById('b-nope').hidden = !on; }; g.after(0, () => mode === 'intro' && bell(false));
  const names = [], tell = (k, s) => { if (!names.includes(k)) { names.push(k); g.say(s); } };
  H.step = P => { const x = Math.floor(P.at.x), y = Math.floor(P.at.y); if (P.id !== P.from.id + P.A.x) { P.id = P.from.id + P.A.x; edgeX = edgeY = 0; } if (x !== edgeX || y !== edgeY) { g.sound.sweep?.(300, 900, .18, .12); tell(x !== edgeX ? 'x' : 'y', x !== edgeX ? 'out on one side, in on the other.' : 'top and bottom are neighbours, too.'); } edgeX = x; edgeY = y; };
  H.bump = () => tell('b', 'no crossing. go around the world instead.'); H.done = () => { const n = L.lines.length; if (n === 9) end(); else if (n === 8) g.say('one to go.'); else if (n === 5) tell('h', 'use both edges: sideways, and up and down.'); };
  H.change = () => { if (document.getElementById('say').textContent.startsWith('this one')) g.say(''); };
  async function end() {
    S.locked = true; mode = 'end'; bell(false); g.ghost(null); S.nodes.forEach(n => { n.mood = 'love'; }); g.say('nine paths. nobody met. nobody fought.'); g.sound.win(); g.party(); await g.wait(1.6);
    R = patches(L).sort((a, b) => Math.abs(area(b.poly)) - Math.abs(area(a.poly))).map((r, i) => ({ ...r, a: 0, color: ['#ffc2d6', '#8fe8bb', '#c9b3ff'][i % 3] })); for (const [i, r] of R.entries()) { g.sound.chord([i * 2, i * 2 + 4], .05); await g.tween(r, { a: 1 }, .4); } await g.wait(.5);
    g.say('roll it up.'); g.sound.whoosh(1); g.tween(prev, { k: 0 }, .5); g.tween(m, { mid: 1 }, 1.2); await g.tween(m, { roll: 1 }, 1.3); g.sound.pop(5); g.sound.whoosh(1.1); g.tween(m, { tilt: -.9 }, 1.8); g.tween(m, { big: 1.7 }, 1.8, ease.in); await g.tween(m, { bend: 1 }, 1.8); D.M = rx(m.tilt); D.v = { x: 0, y: 0 }; D.slip = 0; mode = 'done'; g.sparks(0, 0, 40); g.sound.win(); g.say('drag it.'); await g.wait(3);
    C = new Counter([6, 9, 3]); C.total = 2; C.sum.mood = 'sleep'; await g.tween(cf, { a: 1 }, .7); g.say('6 − 9 + 3 ...'); await g.wait(1.5); C.sum.mood = 'wow'; C.sum.sv = 5; g.sound.boing(); await g.wait(.7); C.total = 0; C.sum.sv = 6; C.sum.color = '#8fe8bb'; C.kick = [1, 1, 1]; g.sound.bell(); g.say('on a doughnut the 2 is a 0.'); await g.wait(2.6); g.win({ say: 'the lines were fine. it was the world.', words: ['torus'] });
  }
  // Plan the whole rest of the puzzle from what is on the sheet; if that fails, find the line that is in the way.
  const hint = () => { if (mode !== 'play' || S.locked) return []; if (!L.lines.length) { H.show(over()); return null; } const id = ++asked; (async () => {
    for (let k = 0; k < 4; k++) { const r = L.plan({ ms: 45, seed: k + 1 }); if (id !== asked || mode !== 'play') return; if (r) return H.show(r.sort((a, b) => a.len - b.len)[0]); await g.wait(.01); }
    for (let k = 0; k < 3; k++) for (const l of L.lines.slice()) { const all = L.lines; L.lines = all.filter(x => x !== l); const r = L.plan({ ms: 30, seed: k + 9 }); L.lines = all; if (id !== asked || mode !== 'play') return; if (r) { const q = to(wrap(l.q[l.q.length >> 1])); g.say('this one is in the way.'); return g.ghost([{ from: q }]); } await g.wait(.01); }
    const l = L.lines[0]; if (l) g.ghost([{ from: to(wrap(l.q[l.q.length >> 1])) }]); })(); return null; };
  const paint = t => { const n = clamp(Math.round(Z.L * g.s * g.dpr / 100) * 100, 500, 1200); if (tex.width !== n) tex.width = tex.height = n; tc.setTransform(n / TILE, 0, 0, n / TILE, 0, 0); tile(tc, L, t, { H, rooms: R, look: g.pointer && mode === 'play' ? { x: ((g.pointer.x - Z.x) / Z.L + .5) * TILE, y: ((g.pointer.y - Z.y) / Z.L + .5) * TILE } : null });
    const T = H.tracing(); if (T) { const k = T.prog(); tc.fillStyle = INK; for (let i = 0; i <= 34; i++) { if (i / 34 > k) break; const q = wrap(T.at(i / 34)); tc.beginPath(); tc.arc(q.x * TILE, q.y * TILE, 3.6, 0, TAU); tc.fill(); } }
    for (const f of H.fights) { const q = wrap(f.q); fight(tc, q.x * TILE, q.y * TILE, f.t, f.a, f.b); } };
  let turn = false, odd = false;
  return { hint, loom: L, geo: () => Z, key: H.key, nope: { truth: false, tease: 'here it can be done. this is not flat ground.' },
    down(p) { turn = false; if (mode === 'intro') { skip = true; return true; } if (mode === 'done' || (mode === 'play' && Math.hypot(p.x - Z.d.x, p.y - Z.d.y) < Z.d.s * .34)) { D.grab(p); turn = p; return true; } return H.down(p); },
    move(p) { if (turn) { D.drag(p, mode === 'done' ? Z.end * .3 : Z.d.s * .3); return true; } return H.move(p); },
    up(p) { if (turn) { D.drop(); if (dist(p, turn) < 9) { g.sparks(p.x, p.y, 14); g.sound.pop(Math.floor(Math.random() * 8)); } turn = false; return true; } return H.up(p); },
    resize() { L.mend(); }, update(dt) { if (skip && mode === 'intro') for (const j of [...g.jobs]) j.run(dt * 7); Z = geo(); H.update(dt); { const T = H.tracing(), q = g.calm ? .3 : 1; D.update(dt, { spin: .4 * q, roll: .07 * q, see: mode === 'play' ? L.pen?.at ?? (T && T.at(T.prog())) : null }); } C?.update(dt); for (const n of S.nodes) { const p = to(n.q); n.x = p.x; n.y = p.y; n.r = 36 * Z.L / TILE; n.hop = 0; } },
    under(c, t) {
      odd = !odd; if (odd || L.pen || tex.width < 400) paint(t); // the picture may lag a frame when nobody is drawing
      const flat = m.roll < .001 && m.bend < .001;
      if (flat) { const { x, y, L: s } = Z, e = 40, P = new Path2D(); P.rect(x - s / 2, y - s / 2, s, s); if (mode === 'play') { c.save(); c.beginPath(); c.rect(x - s / 2 - e, y - s / 2 - e, s + e * 2, s + e * 2); c.clip(); c.globalAlpha = .42; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) c.drawImage(tex, x - s / 2 + i * s, y - s / 2 + j * s, s, s); c.restore(); } c.drawImage(tex, x - s / 2, y - s / 2, s, s); c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(P); }
      else if (mode === 'done') donut(c, tex, { x: Z.x, y: Z.y, size: Z.end, M: D.M, slip: D.slip, lw: 6, nu: 22, nv: g.s < .7 ? 48 : 72 });
      else donut(c, tex, { x: Z.x, y: Z.y, size: lerp(Z.L, mode === 'end' ? Z.end : Z.L * 1.45, clamp((m.big - 1) / (mode === 'end' ? .7 : .5))), roll: m.roll, bend: m.bend, M: mul(rx(m.tilt), rz(m.spin)), lw: 5.5 });
      if (prev.k > .02) donut(c, tex, { x: Z.d.x, y: Z.d.y, size: Z.d.s * prev.k, M: D.M, slip: D.slip, lw: 4.5, nv: 60 });
    },
    over(c, t) { if (C) C.draw(c, -g.hh + 50 - (1 - cf.a) * 200, t); if (L.pen && !L.pen.held && mode === 'play') { const q = to(wrap(L.pen.at)); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(q.x, q.y, 27 + Math.sin(t * 5) * 4, 0, TAU); c.stroke(); } },
  };
}
