// Rivers: how much can you pour through a tangle of pipes, and where would you have to saw?
import { TAU, clamp, cross, dist, ease, hash, lerp, toSegment } from '../util.js';
import { INK, PAPER, blob, boil, eye, mix, print, rope, smooth, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';

const pal = { ground: '#7a45e0', shade: ['#6d3ad0', '#8653ea', '#6635c6'], hues: ['#ffd400', '#1fe0c0', '#ff5fa2', '#ff7a3d', '#fffdf6'] };
const PAINT = ['#ffd400', '#ff5fa2', '#1fe0c0', '#ff7a3d', '#7ed9ff', '#fffdf6', '#b6f03c', '#ff4040', '#e8b6ff', '#ffb0a3'];
const HOLLOW = '#34187c', GROOVE = '#6a49bd', RED = '#ff4040', LANE = 17;

// ── the maths. Water may run either way through a pipe, so every pipe is two arrows. {n, edges: [a, b, lanes]}, from dot 0 to the last.
const both = E => E.flatMap(([a, b, c]) => [[a, b, c], [b, a, c]]);
export function solve(n, E) {
  const r = G.maxFlow({ n, edges: both(E) }, 0, n - 1), net = E.map((_, i) => r.flow[2 * i] - r.flow[2 * i + 1]), paths = [];
  for (let k = 0; k < r.value; k++) { // peel it into single streams
    const from = Array(n).fill(null), q = [0]; for (let h = 0; h < q.length; h++) E.forEach(([a, b], i) => { const v = q[h], w = a === v && net[i] > 0 ? b : b === v && net[i] < 0 ? a : -1; if (w > 0 && !from[w]) { from[w] = { v, i }; q.push(w); } });
    const p = { path: [n - 1], es: [] }; for (let v = n - 1; v; v = from[v].v) { p.path.unshift(from[v].v); p.es.unshift(from[v].i); net[from[v].i] -= E[from[v].i][0] === from[v].v ? 1 : -1; } paths.push(p);
  }
  return { value: r.value, paths, side: r.side, cut: E.map(([a, b, c], i) => c && r.side[a] !== r.side[b] ? i : -1).filter(i => i >= 0) };
}

// ── props
function faucet(c, s, t, { drip = '#ffd400', wheel = RED } = {}) { // points left; the pipe comes in from the right
  c.save(); c.scale(s, s); c.lineCap = 'butt'; c.lineJoin = 'round'; const tube = new Path2D('M40 0H-34Q-62 0 -62 30V38');
  const f = (t * .8) % 1.5, y = 52 + (f > .5 ? (f - .5) ** 2 * 190 : 0), r = f < .5 ? 4 + f * 18 : 13; if (f < 1.35) print(c, new Path2D(`M-62 ${y - r * 1.5}Q${-62 + r * 1.25} ${y + r * .2} -62 ${y + r}Q${-62 - r * 1.25} ${y + r * .2} -62 ${y - r * 1.5}Z`), { fill: drip, lw: 5, off: 0 });
  c.strokeStyle = INK; c.lineWidth = 44; c.stroke(tube); c.strokeStyle = '#cdd6ee'; c.lineWidth = 31; c.stroke(tube);
  print(c, new Path2D('M-85 34H-39V50H-85Z'), { fill: '#cdd6ee', lw: 6, off: 0 }); print(c, new Path2D('M-19 -30H1V-14H-19Z'), { fill: '#cdd6ee', lw: 6, off: 0 }); c.translate(-9, -42); c.scale(Math.cos(t * 1.3) * .25 + .9, 1); print(c, new Path2D('M-34 -11H34Q42 0 34 11H-34Q-42 0 -34 -11Z'), { fill: wheel, lw: 6, off: 0 }); c.restore();
}
// The wheel somebody wears for a hat.
function wheel(c, x, y, r, a) { c.save(); c.translate(x, y); print(c, new Path2D('M-7 -4H7V16H-7Z'), { fill: '#cdd6ee', lw: 4, off: 0 }); c.scale(1, .36); c.rotate(a); c.lineWidth = 5; c.strokeStyle = INK; c.fillStyle = RED; c.beginPath(); for (let i = 0; i < 72; i++) { const q = i / 72 * TAU, R = r * (1 + .1 * Math.cos(q * 6)); c.lineTo(Math.cos(q) * R, Math.sin(q) * R); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = INK; for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + .3; c.beginPath(); c.arc(Math.cos(q) * r * .62, Math.sin(q) * r * .62, r * .17, 0, TAU); c.fill(); } c.beginPath(); c.arc(0, 0, r * .2, 0, TAU); c.fill(); c.restore(); }
// A bath, filling in stripes: one stripe for each stream.
function bath(c, x, y, layers, goal, t, { who = 12, k = 1, wet = 1 } = {}) {
  c.save(); c.translate(x, y); c.scale(k, k); const W = 88, top = -44, bot = 52, h = (bot - top - 10) / goal, lv = layers.reduce((s, l) => s + l.f, 0), sy = bot - 4 - lv * h, full = layers.length >= goal;
  const P = new Path2D(`M${-W} ${top}Q${-W + 4} ${bot} ${-W + 34} ${bot}H${W - 34}Q${W - 4} ${bot} ${W} ${top}Z`); for (const s of [-1, 1]) print(c, blob(s * 52, bot + 9, 13, { n: 10, seed: s + 2 }), { fill: '#ffd400', lw: 4.5, off: 0 });
  c.fillStyle = '#e6dcff'; c.fill(P); critter(c, { x: Math.sin(t * .8) * 10, y: Math.min(bot - 26, sy - 8) + Math.sin(t * 2.6) * 2.5, r: 32, color: '#ff5fa2', seed: who, shape: 'dot', mood: full ? 'happy' : wet && lv > .2 ? 'calm' : 'sad', tilt: Math.sin(t * 1.3) * .08 }, t);
  c.save(); c.clip(P); let q = bot + 2; layers.forEach((l, i) => { const H = l.f * h + (i ? 0 : 6); c.fillStyle = l.color; c.beginPath(); c.moveTo(-W, q + 1); c.lineTo(-W, q - H); for (let j = 0; j <= 10; j++) c.lineTo(-W + j * W / 5, q - H + Math.sin(j * 1.5 + t * 3 + i) * 2.4); c.lineTo(W, q + 1); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); for (let j = 0; j <= 10; j++) c.lineTo(-W + j * W / 5, q - H + Math.sin(j * 1.5 + t * 3 + i) * 2.4); c.stroke(); q -= H; }); c.restore();
  c.strokeStyle = INK; c.lineWidth = 5.5; c.lineJoin = 'round'; c.stroke(P); c.lineWidth = 3; c.beginPath(); for (let i = 1; i < goal; i++) { const Y = bot - 4 - i * h; c.moveTo(W - 5 - (bot - Y < 40 ? 9 : 0), Y); c.lineTo(W - 24 - (bot - Y < 40 ? 9 : 0), Y); } c.stroke();
  const R = new Path2D(`M${-W - 12} ${top - 9}H${W + 12}Q${W + 18} ${top} ${W + 12} ${top + 9}H${-W - 12}Q${-W - 18} ${top} ${-W - 12} ${top - 9}Z`); c.save(); c.beginPath(); c.rect(-W - 30, top - 14, 200 + W, 28); c.restore(); print(c, new Path2D(`M${-W - 12} ${top - 7}H${-W + 12}V${top + 9}H${-W - 12}Z`), { fill: PAPER, lw: 4.5, off: 0 }); print(c, new Path2D(`M${W - 12} ${top - 7}H${W + 12}V${top + 9}H${W - 12}Z`), { fill: PAPER, lw: 4.5, off: 0 }); c.restore();
}
function villain(c, x, y, r, t, { mood = 'calm', saw = 0 } = {}) {
  critter(c, { x, y, r, color: '#ff4040', seed: 8, shape: 'dot', mood: mood === 'calm' ? 'grr' : mood, glyph: ' ' }, t); c.save(); c.translate(x, y); c.lineCap = 'round';
  c.save(); c.translate(0, -r * .82); c.rotate(-.12 + Math.sin(t * 2) * .03); print(c, new Path2D(`M${-r * .52} 0V${-r * .95}H${r * .52}V0Z`), { fill: INK, lw: 4, off: 0 }); c.fillStyle = '#ffd400'; c.fillRect(-r * .5, -r * .3, r, r * .17); print(c, new Path2D(`M${-r * .95} ${-r * .06}H${r * .95}V${r * .1}H${-r * .95}Z`), { fill: INK, lw: 4, off: 0 }); c.restore();
  const q = Math.sin(t * 5) * .05; for (const [col, w] of [[INK, r * .17]]) { c.strokeStyle = col; c.lineWidth = w; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(0, r * .34); c.bezierCurveTo(k * r * .4, r * (.1 - q), k * r * .55, r * .72, k * r * .92, r * (.36 + q)); c.quadraticCurveTo(k * r * 1.12, r * .12, k * r * .92, r * .04); c.stroke(); } }
  c.translate(r * 1.2, r * .55); c.rotate(-.5 + Math.sin(saw * 30) * .3 * clamp(saw * 3)); print(c, new Path2D(`M0 ${-r * .24}L${r * 1.35} ${-r * .1}V${r * .1}L${r * 1.2} ${r * .02}L${r * 1.08} ${r * .14}L${r * .95} ${r * .04}L${r * .82} ${r * .17}L${r * .69} ${r * .06}L${r * .56} ${r * .2}L${r * .43} ${r * .08}L${r * .3} ${r * .22}L0 ${r * .22}Z`), { fill: '#cdd6ee', lw: 3.5, off: 0 }); print(c, blob(-r * .06, 0, r * .3, { n: 10, seed: 3 }), { fill: '#ffd400', lw: 3.5, off: 0 }); c.restore();
}
// One lane's worth of anything, as a brick.
function brick(c, x, y, w, h, fill, hole) { c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 4); c.fillStyle = fill; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); if (hole) { c.fillStyle = HOLLOW; c.fillRect(x - w / 2 + 5, y - h + 4, w - 10, h - 8); } }

// ── the waterworks: pipes, streams, and everything you can do to them.
// net: {P: positions (x along the river, y across), E: [a, b, lanes]}. o.goal: stripes in the bath. o.v: the share of the height it may use. o.k: size of the bath.
function works(g, net, o = {}) {
  const n = net.P.length, S = g.newStage({ move: false, r: 31, physics: { home: 120, damp: 9 }, quiet: true }), W = { S, streams: [], tank: [], route: null, land: new Map(), turn: 0, goal: o.goal ?? 1, seen: g.t }, [v0, v1] = o.v ?? [-1, 1];
  const spot = i => { const [x, y] = net.P[i]; return g.tall ? g.place(y * .92, lerp(v0, v1, (x + 1) / 2)) : g.place(x * .9, lerp(v0, v1, (y + 1) / 2)); }, N = W.N = net.P.map((_, i) => S.node({ x: 0, y: 0, i, fixed: false, color: ['#ffd400', '#1fe0c0', '#ff7a3d', '#ff5fa2', '#7ed9ff', '#fffdf6', '#b6f03c'][i % 7], seed: [31, 5, 14, 22, 9, 40, 3, 17][i] + (o.seed ?? 0) }));
  W.lay = () => N.forEach((q, i) => { const p = spot(i); q.hx = p.x; q.hy = p.y; }); W.lay(); N.forEach(q => { q.x = q.hx; q.y = q.hy; }); N[n - 1].r = 70 * (o.k ?? 1); N[0].r = 42;
  const E = W.E = net.E.map(([a, b, cap], i) => S.edge(N[a], N[b], { cap, show: cap, i, gap: 0, note: i, flash: 0 })); S.edges.forEach(e => { e.curve = 0; });
  W.graph = (f = e => e.saw ? 0 : e.cap) => E.map(e => [e.a.i, e.b.i, f(e)]); W.used = e => W.streams.reduce((s, q) => s + (!q.dying && q.es.includes(e.i) ? 1 : 0), W.route?.es.includes(e.i) ? 1 : 0); W.spare = e => (e.saw ? 0 : e.cap) - W.used(e);
  const pipe = (a, b) => E.find(e => (e.a.i === a && e.b.i === b) || (e.a.i === b && e.b.i === a)), wide = e => e.show * LANE + 2, flange = q => Math.max(41, ...S.around(q).map(e => wide(e) / 2 + 12));
  // ── geometry of one lane
  const lane = (e, k, from) => { const a = e.a, b = e.b, L = dist(a, b) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L, off = (k - (e.cap - 1) / 2) * LANE * (e.show / Math.max(1, e.cap)), m = Math.sin(e.ph) * e.amp * .5, ra = Math.min(.4, (a.i === n - 1 ? 10 : flange(a) - 6) / L), rb = Math.min(.4, (b.i === n - 1 ? 10 : flange(b) - 6) / L), p = [ra, .5, 1 - rb].map((f, j) => ({ x: lerp(a.x, b.x, f) + nx * (off + (j === 1 ? m : 0)), y: lerp(a.y, b.y, f) + ny * (off + (j === 1 ? m : 0)) })); return from === a.i ? p : p.reverse(); };
  const trail = s => { const p = [{ x: N[0].x, y: N[0].y }]; s.es.forEach((i, j) => p.push(...lane(E[i], s.lanes[j], s.path[j]))); return p; }, long = p => p.reduce((s, q, i) => i ? s + dist(q, p[i - 1]) : 0, 0);
  const piece = (p, a, b) => { const out = []; let d = 0; for (let i = 1; i < p.length; i++) { const L = dist(p[i], p[i - 1]) || 1e-6, f0 = (a - d) / L, f1 = (b - d) / L; if (f1 >= 0 && f0 <= 1) { const at = f => ({ x: lerp(p[i - 1].x, p[i].x, f), y: lerp(p[i - 1].y, p[i].y, f) }); if (!out.length) out.push(at(clamp(f0))); out.push(at(clamp(f1))); } d += L; } return out; };
  const free = e => { const t = new Set(); for (const s of [...W.streams, W.route]) if (s && !s.dying) { const j = s.es.indexOf(e.i); if (j >= 0) t.add(s.lanes[j]); } let k = 0; while (t.has(k)) k++; return k; };
  const color = () => PAINT.find(c => !W.streams.some(s => !s.dying && s.color === c) && W.route?.color !== c) ?? PAINT[W.streams.length % PAINT.length];
  // ── pouring by hand
  W.start = () => { W.cancel(); W.route = { path: [0], es: [], lanes: [], color: color(), head: 0, tail: 0 }; W.turn += 2; S.boop(N[0]); g.sound.sweep(180, 320, .12, .12); };
  W.cancel = () => { if (W.route?.es.length) { W.route.dying = true; W.streams.push(W.route); } W.route = null; };
  W.extend = v => { const r = W.route, last = r.path.at(-1), e = pipe(last, v); if (!e || e.saw) return false; if (W.spare(e) < 1) { if (e.flash < .2) { e.flash = 1; S.pluck(e, 1, true); g.sound.no(); o.onFull?.(e); } return false; } r.lanes.push(free(e)); r.path.push(v); r.es.push(e.i); S.boop(N[v], .8); g.sound.pop(r.path.length); if (v === n - 1) { W.route = null; W.drag = false; r.done = true; W.streams.push(r); o.onSend?.(r); } return true; };
  const pop = () => { const r = W.route; r.path.pop(); r.es.pop(); r.lanes.pop(); r.head = Math.min(r.head, long(trail(r))); g.sound.tick(); };
  W.undo = s => { s.dying = true; W.tank = W.tank.filter(l => l.s !== s); g.sound.sweep(700, 220, .22, .14); o.onUndo?.(s); };
  const nodeAt = p => { let b = -1, d = Infinity; N.forEach((q, i) => { const k = dist(p, q); if (k < Math.max(i === n - 1 ? 92 : flange(q) + 6, 28 / g.s) && k < d) { d = k; b = i; } }); return b; };
  W.pipeAt = p => { let b = null, d = Math.max(9, 12 / g.s); for (const e of E) { const k = toSegment(p, e.a, e.b).d - wide(e) / 2; if (k < d) { d = k; b = e; } } return b; };
  const streamAt = (p, e) => { let b = null, d = Infinity; for (const s of W.streams) { if (s.dying) continue; const j = s.es.indexOf(e.i); if (j < 0) continue; const L = lane(e, s.lanes[j], s.path[j]), k = Math.min(toSegment(p, L[0], L[1]).d, toSegment(p, L[1], L[2]).d); if (k < d) { d = k; b = s; } } return b; };
  W.pourDown = p => {
    if (S.locked) return true; const v = nodeAt(p), r = W.route, last = r?.path.at(-1); W.drag = false; if (v === 0) { W.start(); W.drag = true; return true; } if (r && v === last) { W.drag = true; return true; }
    if (r && v > 0) { if (pipe(last, v)) { if (W.extend(v) && W.route) W.drag = true; } else { g.sound.tick(); S.shake(N[v]); } return true; } const e = v < 0 ? W.pipeAt(p) : null; if (e) { const u = r && (e.a.i === last ? e.b.i : e.b.i === last ? e.a.i : -1); if (r && u >= 0 && W.spare(e) > 0 && !r.path.includes(u)) { W.extend(u); return true; } const s = streamAt(p, e); if (s) { W.undo(s); return true; } S.pluck(e, .8); }
    if (v > 0) { S.boop(N[v]); if (!r) { g.sound.tick(); S.shake(N[0]); W.turn += .4; } } else if (!e && r) W.cancel(); return true;
  };
  W.pourMove = p => { if (!W.drag || !W.route || S.locked) return true; const v = nodeAt(p), r = W.route, last = r.path.at(-1); if (v < 0 || v === last) return true; if (v === r.path.at(-2)) pop(); else if (!r.path.includes(v)) W.extend(v); return true; };
  W.pourUp = () => { W.drag = false; return true; }; W.hooks = { down: W.pourDown, move: W.pourMove, up: W.pourUp }; S.on.tap = q => { if (q.i === 0) W.start(); else if (W.route && pipe(W.route.path.at(-1), q.i)) W.extend(q.i); };
  // The next good pour; or, if the pipes are blocked, the stream to take back.
  W.advice = want => {
    const live = W.streams.filter(s => !s.dying), left = extra => solve(n, W.graph(e => W.spare(e) + (W.route?.es.includes(e.i) ? 1 : 0) + (extra?.es.includes(e.i) ? 1 : 0))); let r = left(); if (live.length + r.value >= want) { const p = r.paths.sort((a, b) => a.es.length - b.es.length)[0]; return p && p.es.map((i, j) => ({ from: N[p.path[j]], to: N[p.path[j + 1]] })); }
    const s = live.map(x => ({ x, v: left(x).value })).sort((a, b) => b.v - a.v)[0]?.x; if (!s) return null; const j = s.es.findIndex(i => live.filter(q => q.es.includes(i)).length === 1), q = lane(E[s.es[Math.max(0, j)]], s.lanes[Math.max(0, j)], s.path[Math.max(0, j)]); return [{ from: q[1] }];
  };
  // ── pouring by machine: as much as possible, keeping the streams that can stay
  W.auto = () => { W.cancel(); const r = solve(n, W.graph()), key = s => s.path.join(), live = W.streams.filter(s => !s.dying), keep = new Set(), add = []; for (const p of r.paths) { const s = live.find(q => !keep.has(q) && key(q) === key(p)); if (s) keep.add(s); else add.push(p); } live.forEach(s => { if (!keep.has(s)) { s.dying = true; W.tank = W.tank.filter(l => l.s !== s); } }); const cnt = {}; for (const s of keep) s.lanes = s.es.map(i => (cnt[i] = (cnt[i] ?? -1) + 1)); add.forEach(p => { W.streams.push({ ...p, lanes: p.es.map(i => (cnt[i] = (cnt[i] ?? -1) + 1)), color: color(), head: 0, tail: 0, done: true }); }); return r; };
  W.count = () => W.streams.filter(s => s.done && !s.dying).length;
  // Where one more drop could still get to. Its shore crosses only full pipes.
  W.flood = async (side, gap = .22) => { W.land.clear(); const q = G.bfs({ n, edges: W.graph().filter(e => e[2]).map(e => e.slice(0, 2)) }, 0); let k = 0; for (const i of q.order) if (side[i]) { W.land.set(i, g.t); g.sound.note(k++, .2); if (gap) await g.wait(gap); } };
  W.shore = side => E.filter(e => !e.saw && e.cap && side[e.a.i] !== side[e.b.i]).map(e => { const [a, b] = side[e.a.i] ? [e.a, e.b] : [e.b, e.a], L = dist(a, b), f = Math.min(.5, (flange(a) + 46) / L); return { e, x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), a, b, q: Math.atan2(b.y - a.y, b.x - a.x) }; }).sort((p, q) => g.tall ? p.x - q.x : p.y - q.y);
  W.update = dt => {
    for (const e of E) { e.show += ((e.saw ? e.cap : e.cap) - e.show) * Math.min(1, dt * 12); e.gap += ((e.saw ? 1 : 0) - e.gap) * Math.min(1, dt * 14); e.flash = Math.max(0, e.flash - dt * 1.6); }
    for (const s of [...W.streams, W.route]) { if (!s) continue; const L = long(trail(s)); s.head = s.dying ? s.head : Math.min(L, s.head + dt * (s.done ? 950 : 1300)); if (s.dying) s.tail += dt * 1700; else if (s.done && !s.in && s.head >= L - 1) { s.in = true; W.tank.push({ s, color: s.color, f: 0 }); g.sound.note(W.count(), .3); S.boop(N[n - 1], 1); g.sparks(N[n - 1].x, N[n - 1].y - 40, 5, [s.color]); o.onArrive?.(W.tank.length); } }
    W.streams = W.streams.filter(s => !s.dying || s.tail < s.head); for (const l of W.tank) l.f = Math.min(1, l.f + dt * 3); W.wheel = (W.wheel ?? 0) + ((W.turn - (W.wheel ?? 0)) * Math.min(1, dt * 5));
  };
  S.on.drawEdge = () => true; S.on.drawNode = (c, q) => {
    if (q.i === n - 1) { bath(c, q.x, q.y + q.squash * 14, W.tank, W.goal, g.t, { who: o.who, k: o.k ?? 1 }); return true; }
    if (q.i === 0) { const sh = q.shakeT > 0 ? Math.sin(q.shakeT * 60) * q.shakeT * 26 : 0; critter(c, { ...q, x: q.x + sh, r: 42, color: '#cdd6ee', seed: 177, shape: 'dot', mood: W.route ? 'happy' : 'calm' }, g.t, { look: g.pointer }); wheel(c, q.x + sh, q.y - 52, 36, W.wheel ?? 0); if (!W.streams.length && !W.route && !o.idle) { const p = (g.t * .9) % 1; c.strokeStyle = PAPER; c.lineWidth = 5; c.globalAlpha = 1 - p; c.beginPath(); c.arc(q.x, q.y, 52 + p * 34, 0, TAU); c.stroke(); c.globalAlpha = 1; } return true; }
  };
  W.under = (c, t) => {
    // the country paint can still reach
    if (W.land.size) for (const [col, d] of [[INK, 6], ['#ffb3d1', 0]]) { c.fillStyle = c.strokeStyle = col; c.lineCap = 'round'; for (const [i, born] of W.land) { const f = ease.back(clamp((t - born) * 3)); c.fill(blob(N[i].x, N[i].y, Math.max(1, (flange(N[i]) + 46) * f + d), { seed: i + 2, n: 26, amp: .03 })); } for (const e of E) { const a = W.land.get(e.a.i), b = W.land.get(e.b.i); if (a === undefined || b === undefined || !e.cap || e.saw) continue; const f = clamp((t - Math.max(a, b)) * 3); c.lineWidth = Math.max(1, (112 + d * 2) * f); c.beginPath(); c.moveTo(e.a.x, e.a.y); c.lineTo(e.b.x, e.b.y); c.stroke(); } }
    const F = g.full, s = N[0], inlet = { x: F.x - 40, y: s.y }, seg = []; for (const e of E) { const m = Math.sin(e.ph) * e.amp, L = dist(e.a, e.b) || 1, nx = -(e.b.y - e.a.y) / L * m, ny = (e.b.x - e.a.x) / L * m, p = [0, .5, 1].map((f, j) => ({ x: lerp(e.a.x, e.b.x, f) + (j === 1 ? nx : 0), y: lerp(e.a.y, e.b.y, f) + (j === 1 ? ny : 0) })), h = .5 - e.gap * .15; if (e.gap > .02) seg.push([e, [p[0], { x: lerp(p[0].x, p[2].x, h), y: lerp(p[0].y, p[2].y, h) }]], [e, [{ x: lerp(p[0].x, p[2].x, 1 - h), y: lerp(p[0].y, p[2].y, 1 - h) }, p[2]]]); else seg.push([e, p]); }
    c.lineCap = 'butt'; c.lineJoin = 'round';
    for (const [col, d] of [[INK, 17], [PAPER, 8], [HOLLOW, 0]]) { // walls, then bore, so that everything joins up
      c.strokeStyle = c.fillStyle = col; c.lineWidth = 62 + d; c.beginPath(); c.moveTo(inlet.x, inlet.y); c.lineTo(s.x, s.y); c.stroke();
      for (const [e, p] of seg) { if (e.show < .15) { if (d === 17) { c.setLineDash([4, 12]); c.lineWidth = 5; c.stroke(smooth(p)); c.setLineDash([]); } continue; } c.strokeStyle = d === 8 && e.flash > 0 ? mix(PAPER, RED, Math.min(1, e.flash * 1.5)) : col; c.lineWidth = wide(e) + d; c.stroke(smooth(p)); }
      for (const q of N) if (q.i !== n - 1) c.fill(blob(q.x, q.y, flange(q) - 3 + d / 2, { seed: q.i, n: 22, amp: .012 }));
    }
    c.strokeStyle = GROOVE; c.lineWidth = 2.5; c.setLineDash([9, 9]); for (const e of E) if (e.gap < .02) for (let k = 1; k < e.cap; k++) { const p = lane(e, k - .5, e.a.i); c.beginPath(); c.moveTo(p[0].x, p[0].y); c.quadraticCurveTo(p[1].x, p[1].y, p[2].x, p[2].y); c.stroke(); } c.setLineDash([]);
    if (W.streams.length || W.route) { const col = W.streams.filter(q => !q.dying).at(-1)?.color ?? W.route?.color ?? PAPER; c.strokeStyle = col; c.lineWidth = 50; c.beginPath(); c.moveTo(inlet.x, inlet.y); c.lineTo(s.x, s.y); c.stroke(); c.strokeStyle = mix(col, '#ffffff', .55); c.lineWidth = 9; c.lineCap = 'round'; c.setLineDash([12, 40]); c.lineDashOffset = -t * 170; c.beginPath(); for (const d of [-13, 12]) { c.moveTo(inlet.x + d, inlet.y + d); c.lineTo(s.x, s.y + d); } c.stroke(); c.setLineDash([]); }
    const over = !o.idle && !W.route && !S.locked && g.pointer && nodeAt(g.pointer) < 0 && W.pipeAt(g.pointer), mine = over && streamAt(g.pointer, over);
    for (const q of [...W.streams, W.route]) if (q?.es.length) { const T = trail(q), p = piece(T, q.tail, q.head); if (p.length < 2) continue; const P = smooth(p); c.lineCap = 'round'; c.lineJoin = 'round'; if (q === mine) { c.strokeStyle = PAPER; c.lineWidth = LANE + 5; c.stroke(P); } c.strokeStyle = q.color; c.lineWidth = LANE - 3; c.stroke(P); c.strokeStyle = q.color === PAPER ? '#cdbcff' : mix(q.color, '#ffffff', .6); c.lineWidth = 5; c.setLineDash([7, 27]); c.lineDashOffset = -t * 150 + q.path.length * 9; c.stroke(P); c.setLineDash([]); if (!q.in && !q.dying) { const h = p.at(-1); print(c, blob(h.x, h.y, 13, { n: 10, seed: 3 }), { fill: q.color, lw: 3.5, off: 0 }); eye(c, h.x - 3, h.y - 2, 4.4, { x: 1, y: 0 }); eye(c, h.x + 5, h.y - 2, 3.4, { x: 1, y: 0 }); } }
    // collars
    c.lineCap = 'butt'; for (const e of E) if (e.show > .15) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) { if (a.i === n - 1) continue; const L = dist(a, b) || 1, x = (b.x - a.x) / L, y = (b.y - a.y) / L, h = wide(e) / 2 + 10, d = flange(a) + 5, X = a.x + x * d, Y = a.y + y * d; for (const [col, w, m] of [[INK, 17, 4], [PAPER, 9, 0]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X - y * (h + m), Y + x * (h + m)); c.lineTo(X + y * (h + m), Y - x * (h + m)); c.stroke(); } }
    for (const e of E) if (e.gap > .3) { const L = dist(e.a, e.b), x = (e.b.x - e.a.x) / L, y = (e.b.y - e.a.y) / L, h = wide(e) / 2 + 7; c.strokeStyle = INK; c.lineWidth = 4; for (const k of [-1, 1]) { const X = lerp(e.a.x, e.b.x, .5 + k * e.gap * .15), Y = lerp(e.a.y, e.b.y, .5 + k * e.gap * .15); c.beginPath(); for (let i = 0; i <= 8; i++) { const m = (i / 8 * 2 - 1) * h, z = (i % 2 ? 5 : -5); c.lineTo(X - y * m + x * z, Y + x * m + y * z); } c.stroke(); } }
    const r = W.route; if (r && W.drag && g.pointer) { const last = N[r.path.at(-1)]; rope(c, [last, { x: (last.x + g.pointer.x) / 2, y: (last.y + g.pointer.y) / 2 + 14 }, g.pointer], { color: r.color, w: 12, edge: 3.5, amp: 3 }); print(c, blob(g.pointer.x, g.pointer.y, 15, { n: 10 }), { fill: r.color, lw: 4, off: 0 }); }
    else if (r) { const last = N[r.path.at(-1)], q = 1 + Math.sin(t * 6) * .06; c.strokeStyle = r.color; c.lineWidth = 6; c.beginPath(); c.arc(last.x, last.y, (flange(last) + 14) * q, 0, TAU); c.stroke(); }
  };
  return W;
}
// The saw mark where the shore crosses a pipe.
function sawline(c, m, t) { const h = m.e.show * LANE / 2 + 24, x = Math.cos(m.q), y = Math.sin(m.q); for (const [col, w] of [[INK, 13], [RED, 6]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 8; i++) { const q = (i / 8 * 2 - 1) * h, z = (i % 2 ? 5 : -5) + Math.sin(t * 9) * 2; c.lineTo(m.x - y * q + x * z, m.y + x * q + y * z); } c.stroke(); } }

// ── the networks. Found by search, checked in tests/play/rivers.js: 4, 5, 6, 7.
const Y8 = [[-1, 0], [-.42, -.82], [-.5, 0], [-.42, .82], [.32, -.82], [.24, .02], [.32, .82], [1, 0]];
export const NETS = {
  one: { P: [[-1, 0], [-.4, -.72], [.36, -.72], [-.4, .72], [.36, .72], [1, 0]], E: [[0, 1, 3], [1, 2, 1], [2, 5, 2], [0, 3, 3], [3, 4, 4], [4, 5, 3]] },
  two: { P: Y8, E: [[0, 1, 2], [0, 2, 2], [0, 3, 1], [1, 2, 1], [2, 3, 3], [1, 4, 2], [2, 5, 1], [3, 6, 2], [4, 5, 1], [5, 6, 1], [4, 7, 3], [5, 7, 3], [6, 7, 1]] },
  three: { P: Y8, E: [[0, 1, 3], [0, 2, 1], [0, 3, 4], [1, 2, 3], [2, 3, 2], [1, 4, 1], [2, 5, 2], [3, 6, 2], [4, 5, 3], [5, 6, 3], [4, 7, 4], [5, 7, 2], [6, 7, 3], [1, 5, 1]] },
  four: { P: Y8, E: [[0, 1, 4], [0, 2, 4], [0, 3, 4], [1, 2, 1], [2, 3, 4], [1, 4, 2], [2, 5, 2], [3, 6, 1], [4, 5, 2], [5, 6, 1], [4, 7, 2], [5, 7, 4], [6, 7, 4], [3, 5, 2]] },
  five: { P: [[-1, 0], [-.38, -.8], [-.38, .8], [.34, -.8], [.34, .8], [1, 0]], E: [[0, 1, 4], [0, 2, 3], [1, 2, 2], [1, 3, 1], [2, 4, 2], [2, 3, 1], [3, 4, 2], [3, 5, 3], [4, 5, 3]] },
};
const best = net => solve(net.P.length, net.E);

export default {
  pal, scale: [0, 3, 5, 7, 10], root: 46,
  backdrop(ctx, F, t) { // plumbing nobody remembers installing
    const R = Math.min(F.w, F.h), amp = boil.amp; boil.amp = 0; ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; const X = f => F.x + F.w * f, Y = f => F.y + F.h * f;
    for (const [col, w, p] of [['#6d3ad0', .2, [[-.1, .78], [.24, .78], [.24, .2], [.62, .2], [.62, -.1]]], ['#8653ea', .13, [[1.1, .34], [.8, .34], [.8, .9], [.44, .9], [.44, 1.1]]]]) { ctx.strokeStyle = col; ctx.lineWidth = R * w; ctx.beginPath(); ctx.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length - 1; i++) ctx.arcTo(X(p[i][0]), Y(p[i][1]), X(p[i + 1][0]), Y(p[i + 1][1]), R * .16); ctx.lineTo(X(p.at(-1)[0]), Y(p.at(-1)[1])); ctx.stroke(); ctx.lineWidth = R * (w + .06); for (const i of [0, 2]) { const a = p[i], b = p[i + 1], x = X((a[0] + b[0]) / 2), y = Y((a[1] + b[1]) / 2), h = a[1] === b[1]; ctx.beginPath(); ctx.moveTo(x - (h ? R * .025 : 0), y - (h ? 0 : R * .025)); ctx.lineTo(x + (h ? R * .025 : 0), y + (h ? 0 : R * .025)); ctx.stroke(); } }
    ctx.fillStyle = '#6635c6'; for (let i = 0; i < 5; i++) { const f = (t * .06 + i * .21) % 1, x = X(.08 + i * .22), y = Y(f * 1.3 - .15), r = R * .03 * (1 + (i % 3) * .5); ctx.beginPath(); ctx.moveTo(x, y - r * 1.9); ctx.quadraticCurveTo(x + r * 1.4, y, x, y + r); ctx.quadraticCurveTo(x - r * 1.4, y, x, y - r * 1.9); ctx.fill(); } boil.amp = amp;
  },
  face(ctx, t) { ctx.save(); ctx.translate(26, -22); faucet(ctx, 1.12, t, { drip: '#ffd400' }); ctx.restore(); },
  gift(ctx, r, t) { ctx.save(); ctx.translate(-r * 1.04, r * .4); faucet(ctx, r * .0098, t, { drip: '#1fe0c0' }); ctx.restore(); }, // a tap, low on the left. it drips
  words: [
    { id: 'capacity', say: 'how much a line can carry. here, its width.', ground: '#ffd400', mini(c, t) { const w = 1 + Math.floor(t * .7) % 4, f = ease.elastic(clamp(t * .7 % 1 * 1.6)), h = lerp(w === 1 ? 4 : w - 1, w, f) * 17; for (const [col, d] of [[INK, 16], [PAPER, 8], [HOLLOW, 0]]) { c.strokeStyle = col; c.lineWidth = h + d; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-90, 0); c.lineTo(90, 0); c.stroke(); } for (let i = 0; i < w; i++) { const y = (i - (w - 1) / 2) * 17; c.lineCap = 'round'; c.strokeStyle = PAINT[i]; c.lineWidth = 13; c.setLineDash([30, 26]); c.lineDashOffset = -t * 90 + i * 20; c.beginPath(); c.moveTo(-88, y); c.lineTo(88, y); c.stroke(); } c.setLineDash([]); } },
    { id: 'flow', say: 'what goes in comes out. nothing is lost on the way.', ground: '#1fe0c0', mini(c, t) { const P = [[-72, 0], [-16, -36], [-16, 36], [36, 0], [78, 0]].map(([x, y]) => ({ x, y })), R = [[0, 1, 3, 4], [0, 2, 3, 4], [0, 2, 3, 4]], E = [[0, 1, 1], [0, 2, 2], [1, 3, 1], [2, 3, 2], [3, 4, 3]]; for (const [col, d] of [[INK, 14], [PAPER, 7], [HOLLOW, 0]]) for (const [a, b, w] of E) { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = w * 11 + d; c.beginPath(); c.moveTo(P[a].x, P[a].y); c.lineTo(P[b].x, P[b].y); c.stroke(); } const off = [[0, 0, -11], [-5.5, -5.5, 0], [5.5, 5.5, 11]]; R.forEach((r, k) => { for (let j = 0; j < 7; j++) { const f = ((t * .55 + j / 7 + k * .05) % 1) * 3, i = Math.min(2, Math.floor(f)), a = P[r[i]], b = P[r[i + 1]], L = dist(a, b), o = off[k][i]; c.fillStyle = PAINT[k]; c.beginPath(); c.arc(lerp(a.x, b.x, f - i) - (b.y - a.y) / L * o, lerp(a.y, b.y, f - i) + (b.x - a.x) / L * o, 4.8, 0, TAU); c.fill(); } }); P.slice(1, 4).forEach((p, i) => critter(c, { ...p, r: 13, color: pal.hues[i], seed: i + 5 }, t)); } },
    { id: 'cut', say: 'lines that, once gone, leave two pieces.', ground: '#ff5fa2', mini(c, t) { const m = G.make.grid(4, 3), P = m.pos.map(([x, y]) => ({ x: x * 58, y: y * 44 })), f = ease.inOut(clamp(((t * .7) % 2.4) - .6)) * clamp((2.4 - (t * .7) % 2.4) * 4), g1 = f * 15; P.forEach(p => { p.x += p.x < 0 ? -g1 : g1; }); m.edges.forEach(([a, b], i) => { const x = m.pos[a][0] * m.pos[b][0] < 0; if (x && f > .15) { const k = .5 - f * .28; for (const [p, q] of [[P[a], P[b]], [P[b], P[a]]]) rope(c, [p, { x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) + f * 6 }], { color: RED, w: 5, edge: 2.4, seed: i }); } else rope(c, [P[a], P[b]], { color: x ? RED : PAPER, w: 5, edge: 2.4, seed: i }); }); P.forEach((p, i) => critter(c, { ...p, r: 11, color: p.x < 0 ? '#ffd400' : '#1fe0c0', seed: i + 2, mood: f > .3 ? 'wow' : 'calm' }, t)); c.strokeStyle = INK; c.lineWidth = 4; c.setLineDash([3, 10]); c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -72); c.lineTo(0, 72); c.stroke(); c.setLineDash([]); } },
    { id: 'bottleneck', say: 'the narrowest way across. it decides for everyone.', ground: '#ff7a3d', mini(c, t) { const P = new Path2D('M-66 -58C-66 -8 -10 -20 -10 0C-10 20 -66 8 -66 58H66C66 8 10 20 10 0C10 -20 66 -8 66 -58Z'); c.fillStyle = '#e6dcff'; c.fill(P); c.save(); c.clip(P); for (let i = 0; i < 26; i++) { const x0 = hash(i, 1) * 46, y = -52 + (i * 7.3) % 50; c.fillStyle = PAINT[i % 6]; c.beginPath(); c.arc(x0 * clamp((-y + 4) / 40) + Math.sin(t * 3 + i) * 1.5, y, 7, 0, TAU); c.fill(); } for (let i = 0; i < 4; i++) { const f = (t * .8 + i / 4) % 1; c.fillStyle = PAINT[i]; c.beginPath(); c.arc(0, -8 + f * 66, 7, 0, TAU); c.fill(); } c.restore(); c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(P); } },
    { id: 'maxmin', word: 'max = min', say: 'the most you can pour is the least you must cut.', ground: '#7ed9ff', mini(c, t) { const v = [3, 5, 2, 6, 4][Math.floor(t / 1.3) % 5], q = t % 1.3; seesaw(c, 0, 36, 58, v, v, Math.sin(q * 16) * Math.exp(-q * 6) * .1, t, .72); } },
  ],
  bells: 1,
  rooms: [
    g => { // a pipe is as good as its narrowest bit
      const goal = best(NETS.one).value; let hits = 0; const W = works(g, NETS.one, { goal, onFull: () => { hits++; g.say(hits === 1 ? 'full. one lane, one stream.' : 'full. try the other way round.'); }, onArrive: k => { if (k === 1) g.say('one stripe. pour another.'); if (k === goal) g.win({ say: 'a route carries only what its narrowest pipe can.', words: ['capacity'] }); } });
      g.say('drag paint from the tap to the bath.'); g.after(.6, () => g.ghost(W.advice(goal))); return { ...W.hooks, resize: W.lay, update: W.update, under: W.under, hint: () => W.advice(goal) };
    },
    g => { // a good idea now can be a bad idea later
      const goal = best(NETS.two).value; let stuck = 0; const W = works(g, NETS.two, { goal, seed: 5, who: 23, onFull: () => check(), onUndo: () => { g.say(''); }, onArrive: k => { if (k === goal) g.win({ say: 'five in, five out. no more would fit.', words: ['flow'] }); else check(); } });
      function check() { if (W.count() < goal && !solve(8, W.graph(W.spare)).value) { stuck++; g.say(stuck < 3 ? 'no way through. tap a stream to take it back.' : 'somebody is in the wrong pipe. tap a stream.'); } }
      g.say('five stripes, please.'); g.ghost([{ from: W.N[0] }]); return { ...W.hooks, resize: W.lay, update: W.update, under: W.under, hint: () => W.advice(goal) };
    },
    g => { // now be the one with the saw
      const least = best(NETS.three).value, W = works(g, NETS.three, { goal: least, seed: 11, who: 31, idle: true }), { E, S } = W; let saw = 0, won = false, last = null, dry = 0, cuts = 0; g.say('now be the villain. saw until the bath is dry.'); g.after(.5, () => { W.auto(); }); g.after(2.2, () => { if (!cuts) g.ghost([hint1()]); });
      const cost = () => E.reduce((s, e) => s + (e.saw ? e.cap : 0), 0), at = () => g.tall ? { x: -g.hw + 78, y: g.hh - 66 } : { x: -g.hw + 96, y: g.hh - 66 }, mids = e => ({ x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 });
      function hint1() { const T = new Set(best(NETS.three).cut), bad = E.find(e => e.saw && !T.has(e.i)), e = bad ?? E.find(e => !e.saw && T.has(e.i)); return { from: mids(e) }; }
      function chop(e) { if (won) return; e.saw = !e.saw; saw = 1; const p = mids(e); if (e.saw) { cuts++; g.sound.noise(.25, 1200, .3, 2600); g.sparks(p.x, p.y, 10, [PAPER, '#cdd6ee']); } else g.sound.boing(); S.boop(e.a); S.boop(e.b); const was = W.count(), r = W.auto(), k = cost(); if (r.value) { if (e.saw && r.value === was) g.say('paint found another way.'); else if (k > least) g.say('that is a lot of sawing. tap a cut to mend it.'); else g.say(''); return; }
        if (k === least) { won = true; g.after(1.1, () => { g.sound.bell(); g.win({ say: 'dry. six lanes sawn, and fewer would not do.', words: ['cut'] }); }); } else { dry++; g.say(dry < 2 ? `dry! but ${k} lanes. he only brought a bag for ${least}.` : `${k} lanes. mend one, look for narrower ones.`); } }
      return { resize: W.lay, hint: () => [hint1()], update(dt) { W.update(dt); saw = Math.max(0, saw - dt * 1.4); },
        down(p) { last = p; const e = W.pipeAt(p); if (e && !S.hitNode(p, 1)) { chop(e); last = null; } return true; }, move(p) { if (last && !won) { const e = E.find(e => !e.saw && cross(last, p, e.a, e.b)); if (e && dist(last, p) > 2) { chop(e); last = null; } else last = p; } return true; }, up() { last = null; return true; },
        key(k) { if (k === 'Enter' || k === ' ') { const c = S.cursor; if (c?.a) { chop(c); return true; } } S.on.tapEdge = () => {}; },
        under(c, t) { W.under(c, t); const p = at(), k = cost(); let y = 0; villain(c, p.x, p.y, 50, t, { mood: won ? 'happy' : 'calm', saw }); for (let i = 0; i < Math.max(least, k); i++) { const x = p.x + (i % 3 - 1) * 44, Y = p.y - 104 - Math.floor(i / 3) * 24; if (i < k) brick(c, x, Y, 40, 20, i < least ? PAPER : RED, true); else { c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([5, 6]); c.beginPath(); c.roundRect(x - 20, Y - 20, 40, 20, 4); c.stroke(); c.setLineDash([]); } } } };
    },
    g => { // eight will not go through seven lanes
      const most = best(NETS.four).value, goal = most + 1; let marks = [], side = null, ghost8 = null, stuck = 0; const W = works(g, NETS.four, { goal, seed: 2, who: 14, onFull: () => check(), onUndo: () => g.say(''), onArrive: k => { if (k === most && !side) g.say('seven! just one more.'); else check(); } }), { N, S } = W; g.say('eight stripes. the pipes look fat enough.'); g.ghost([{ from: N[0] }]);
      function check() { if (side) return; if (!solve(8, W.graph(W.spare)).value) { stuck++; g.say(W.count() === most ? (stuck < 3 ? 'seven, and no way through.' : 'seven again. can it be done at all?') : 'no way through. tap a stream to take it back.'); } }
      return { ...W.hooks, resize: W.lay, hint: () => W.count() >= most ? null : W.advice(most), under: W.under, update: W.update,
        over(c, t) { marks.forEach(m => { const { e, a, b } = m.s, L = dist(a, b), x = (b.x - a.x) / L, y = (b.y - a.y) / L, off = (m.k - (e.cap - 1) / 2) * LANE * (e.a === a ? 1 : -1), z = (m.k - (e.cap - 1) / 2) * 31, f = ease.back(clamp((t - m.born) * 5)), X = m.s.x - y * off + x * z, Y = m.s.y + x * off + y * z; print(c, blob(X, Y, 18 * f, { n: 12, seed: m.n }), { fill: PAPER, lw: 4, off: 0 }); text(c, m.n, X, Y + 1, 25 * f, { weight: 800 }); });
          if (ghost8) { const p = ghost8, s = p.s; print(c, blob(p.x, p.y, 25, { n: 16, seed: 4, shape: 'drop' }), { fill: RED, lw: 4.5, off: 2 }); eye(c, p.x - 7, p.y, 6.5, { x: 1, y: 0 }); eye(c, p.x + 8, p.y, 5, { x: 1, y: 0 }); text(c, 8, p.x, p.y + 15, 17, { color: '#fff', weight: 800 }); } },
        nope: { truth: true, after: { say: 'seven lanes cross that shore. so seven, however you pour.', words: ['bottleneck'] }, async proof() {
          side = best(NETS.four).side; g.say('this is the best anyone can do. seven.'); W.auto(); await g.wait(3); g.say('here is where one more drop could still get to.'); await W.flood(side, .45); await g.wait(1.5);
          g.say('to leave the pink, paint must cross its shore.'); const sh = W.shore(side); sh.forEach(s => { s.e.flash = 1; S.pluck(s.e, 1, true); }); await g.wait(2.1); g.say('count the lanes that cross.'); await g.wait(.5); let n = 0; for (const s of sh) for (let k = 0; k < s.e.cap; k++) { marks.push({ s, k, n: ++n, born: g.t }); g.sound.note(n, .3); await g.wait(.34); } await g.wait(1);
          g.say('seven lanes, all full. an eighth has no door.'); const s = sh[0]; ghost8 = { x: N[0].x, y: N[0].y, s }; await g.tween(ghost8, { x: s.a.x, y: s.a.y }, .7); for (let i = 0; i < 3; i++) { await g.tween(ghost8, { x: lerp(s.a.x, s.x, .72), y: lerp(s.a.y, s.y, .72) }, .22, ease.in); g.sound.no(); S.pluck(s.e, 1.2, true); s.e.flash = 1; await g.tween(ghost8, { x: s.a.x, y: s.a.y }, .28, ease.out); } await g.wait(1.2);
        } } };
    },
    g => { // turn anything. two numbers, one fate
      const net = NETS.five, W = works(g, net, { goal: 8, seed: 7, who: 40, idle: true, k: .8, v: g.tall ? [-1, .22] : [-1, .2] }), { E, S, N } = W; let now = null, kick = -9, moves = 0, tick = 0, rolled = 0, spin = 0, pips = 5; const seen = new Set();
      function read(first) { const r = W.auto(); now = r; W.land.forEach((_, i) => { if (!r.side[i]) W.land.delete(i); }); r.side.forEach((s, i) => { if (s && !W.land.has(i)) W.land.set(i, g.t); }); kick = g.t; seen.add(r.value); if (!first) g.sound.chord([r.value, r.value + 2, r.value + 4], .03, .16); }
      const step = k => { moves += k; if (moves >= 9 && seen.size >= 3) { g.after(.9, () => g.win({ say: 'the most you can pour is the least you must cut. always.', words: ['maxmin'] })); return; } if (moves >= 7) g.say('still level. it will never tip.'); else if (moves >= 4) g.say('try to make them differ. or roll the dice.'); else if (moves >= 1 && moves - k < 1) g.say('left: the most you can pour. right: the least to saw.'); };
      const turn = e => { e.cap = (e.cap + 1) % 5; S.pluck(e, 1.2, true); g.sound.pluck(e.cap + 4, .3); S.boop(e.a); S.boop(e.b); read(); step(1); };
      const roll = () => { spin = 1; pips = 1 + Math.floor(Math.random() * 6); E.forEach((e, i) => g.after(i * .03, () => { e.cap = 1 + Math.floor(Math.random() * 4); S.pluck(e, 1, true); })); g.sound.noise(.3, 900, .2, 2400); g.after(E.length * .03 + .05, () => { read(); rolled++; step(2); }); };
      const beam = () => g.tall ? { x: 0, y: g.hh - 58, L: 214 } : { x: 0, y: g.hh - 44, L: 300 }, die = () => g.tall ? { x: g.hw - 74, y: -g.hh + 84 } : { x: g.hw - 74, y: g.hh - 78 }; read(true); g.say('tap a pipe to widen it. watch both sides.'); g.ghost([{ from: () => ({ x: (E[4].a.x + E[4].b.x) / 2, y: (E[4].a.y + E[4].b.y) / 2 }) }]);
      return { resize: W.lay, hint: () => moves > 3 ? [{ from: die() }] : [{ from: { x: (E[6].a.x + E[6].b.x) / 2, y: (E[6].a.y + E[6].b.y) / 2 } }], update(dt) { W.update(dt); spin = Math.max(0, spin - dt * 1.6); },
        down(p) { if (dist(p, die()) < 62) { roll(); return true; } if (S.hitNode(p, 1)) { S.boop(S.hitNode(p, 1)); return true; } const e = W.pipeAt(p); if (e) turn(e); return true; }, move: () => true, up: () => true, key(k) { if (k === 'r') { roll(); return true; } if ((k === 'Enter' || k === ' ') && S.cursor?.a) { turn(S.cursor); return true; } S.on.tapEdge = () => {}; },
        under(c, t) { W.under(c, t); W.shore(now.side).forEach(m => sawline(c, m, t)); const b = beam(), q = t - kick; seesaw(c, b.x, b.y, b.L, W.count(), now.cut.reduce((s, i) => s + E[i].cap, 0), Math.sin(q * 15) * Math.exp(-q * 4) * .1, t, 1); const d = die(); dice(c, d.x, d.y - Math.sin(spin * Math.PI) * 60, 42, spin * TAU * 2, pips, t); } };
    },
  ],
};
// Left: stripes of paint. Right: sawn lanes. It has only ever been level.
function seesaw(c, x, y, L, a, b, ang, t, k) {
  print(c, new Path2D(`M${x - 34 * k} ${y + 36 * k}L${x} ${y}L${x + 34 * k} ${y + 36 * k}Z`), { fill: '#ffd400', lw: 5 * k, off: 0 }); c.save(); c.translate(x, y); c.rotate(ang + (a - b) * -.12);
  print(c, new Path2D(`M${-L - 26 * k} ${-8 * k}H${L + 26 * k}V${6 * k}H${-L - 26 * k}Z`), { fill: PAPER, lw: 4.5 * k, off: 0 }); const h = 18 * k, w = 84 * k; for (let i = 0; i < a; i++) brick(c, -L + 14 * k, -9 * k - i * h, w, h, PAINT[i % PAINT.length]); for (let i = 0; i < b; i++) brick(c, L - 14 * k, -9 * k - i * h, w, h, PAPER, true);
  if (k === 1) { const s = 82, up = -46; text(c, a, -L + 14 + 86, up, s, { weight: 800, color: PAPER, outline: INK }); text(c, b, L - 14 - 86, up, s, { weight: 800, color: PAPER, outline: INK }); text(c, '=', 0, up - 4, s * .85, { weight: 800, color: '#ffd400', outline: INK }); }
  c.restore();
}
function dice(c, x, y, r, a, n, t) { c.save(); c.translate(x, y); c.rotate(a + Math.sin(t * 1.7) * .08); print(c, blob(0, 0, r, { shape: 'square', seed: 5, n: 36 }), { fill: PAPER, lw: 5 }); const D = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] }[n]; for (const [u, v] of D) eye(c, u * r * .48, v * r * .48, r * .19, { x: Math.sin(t + u), y: Math.cos(t + v) }, (t + u + v * 2) % 4 < .12 ? 1 : 0); c.restore(); }
