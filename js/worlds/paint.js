// Colouring. Joined dots refuse to match, and from that one sulk come maps, fishbowls and sudoku.
import { TAU, clamp, dist, ease, hash, lerp } from '../util.js';
import { INK, PAPER, blob, boil, mix, print, rope, smooth, text } from '../ink.js';
import { critter, traits } from '../critter.js';
import * as G from '../graph.js';
import { makeMap, roomiest, within } from './paint-map.js';
import { peelMini, peelRoom } from './paint-peel.js';

const RED = '#ff4059', BLUE = '#2f6bff', SUN = '#ffc91f', MINT = '#1fc98f', PINK = '#ff8ad0', PAINT = [RED, BLUE, SUN, MINT], GROUND = '#fff3e2', PLUM = '#8a45c9', SIX = [...PAINT, PINK, PLUM]; export { SIX };
const pal = { ground: GROUND, shade: ['#ffe8c9', '#fde0c2', '#fffaf0'], hues: [RED, BLUE, SUN, MINT, PINK] };

// ── props
function brush(c, x, y, col, s = 1, rot = .62) { // tip at x, y
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  print(c, new Path2D('M-5 -50L-7 -128Q0 -150 7 -128L5 -50Z'), { fill: '#ff9326', lw: 3.5, off: 0 }); print(c, new Path2D('M-9 -32H9L7 -54H-7Z'), { fill: '#cfd6dc', lw: 3.5, off: 0 });
  const w = Math.sin(boil.f * 2) * 1.5; print(c, new Path2D(`M0 2C${-9 + w} -6 -15 -18 -10 -32H10C15 -18 ${9 + w} -6 0 2Z`), { fill: col, lw: 3.5, off: 0 }); c.restore();
}
function can(c, n, t, on, asleep) { // a pot of paint, with opinions
  const r = n.r, s = Math.sin(t * 2 + n.seed) * .04; c.save(); c.translate(n.x, n.y - n.hop); c.scale(1 + n.squash, 1 - n.squash); c.rotate(on ? Math.sin(t * 7) * .05 : s * .5);
  print(c, new Path2D(`M${-r * .86} ${-r * .6}L${-r * .74} ${r * .86}Q0 ${r * 1.06} ${r * .74} ${r * .86}L${r * .86} ${-r * .6}Z`), { fill: PAPER, lw: 4.5, off: 3 });
  const D = new Path2D(`M${-r * .86} ${-r * .6}V${-r * .1}C${-r * .82} ${r * .3} ${-r * .5} ${r * .3} ${-r * .5} 0C${-r * .46} ${-r * .24} ${-r * .24} ${-r * .2} ${-r * .22} ${r * .02}C${-r * .2} ${r * .2} ${r * .04} ${r * .16} ${r * .06} ${-r * .06}C${r * .1} ${-r * .3} ${r * .3} ${-r * .2} ${r * .32} ${r * .2}C${r * .36} ${r * .5} ${r * .62} ${r * .46} ${r * .64} ${r * .1}C${r * .66} ${-r * .16} ${r * .84} ${-r * .1} ${r * .85} ${-r * .3}V${-r * .6}Z`);
  print(c, D, { fill: n.color, lw: 4, off: 0 }); print(c, blob(0, -r * .6, r * .88, { sy: .3, n: 16, seed: n.seed }), { fill: mix(n.color, '#ffffff', .28), lw: 4.5, off: 0 });
  for (const k of [-1, 1]) { if (asleep) { c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(k * r * .24, r * .4, r * .13, .15 * Math.PI, .85 * Math.PI); c.stroke(); continue; } c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.ellipse(k * r * .24, r * .46, r * .15, r * (on ? .19 : .15), 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(k * r * .24 + Math.sin(t + n.seed) * 2, r * (on ? .42 : .48), r * .07, 0, TAU); c.fill(); }
  c.restore();
}
// Two that match and touch: the line between them loses its temper.
function quarrel(c, P, seed = 1, k = 1, rim = 0) {
  if (rim) { const a = P[0], b = P.at(-1), Q = P.filter(p => dist(p, a) > rim && dist(p, b) > rim); if (Q.length > 1) P = Q; }
  const n = 13, Z = []; for (let i = 0; i <= n; i++) { const f = i / n * (P.length - 1), a = P[Math.min(P.length - 2, Math.floor(f))], b = P[Math.min(P.length - 1, Math.floor(f) + 1)], q = f - Math.floor(Math.min(f, P.length - 1.001)), L = dist(a, b) || 1, s = i && i < n ? (i % 2 ? 1 : -1) * (13 + 5 * hash(seed, i, boil.f)) * k : 0; Z.push({ x: lerp(a.x, b.x, clamp(q)) - (b.y - a.y) / L * s, y: lerp(a.y, b.y, clamp(q)) + (b.x - a.x) / L * s }); }
  const Q = new Path2D(); Z.forEach(p => Q.lineTo(p.x, p.y)); c.lineJoin = 'miter'; c.miterLimit = 5; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 13 * k; c.stroke(Q); c.strokeStyle = PAPER; c.lineWidth = 4.5 * k; c.stroke(Q);
}
// What a sulk sounds like in print.
const swear = (c, x, y, i, t) => text(c, ['!', '#', '?!', '*', '@'][(i + Math.floor(t * 3)) % 5], x + Math.sin(t * 13 + i) * 3, y, 30, { weight: 800, rot: Math.sin(t * 9 + i) * .25 });
const PLAIN = []; for (let s = 1; PLAIN.length < 16; s++) { const T = traits(s); if (T.top === 'none' && ['none', 'cheeks'].includes(T.mark) && T.eyes < 3) PLAIN.push(s); } // faces with nothing growing out of them
const same = e => e.a.k >= 0 && e.a.k === e.b.k;

// The next good stroke: keep as much of the player's painting as can still work. {i, k}, or null when finished.
function advise(gr, colours, cols, firm = []) {
  const keep = cols.map((c, i) => firm[i] ? c : -1); let bad = -1;
  cols.forEach((c, i) => { if (c < 0 || firm[i]) return; keep[i] = c; if (!G.kColour(gr, colours, keep)) { keep[i] = -1; bad = i; } });
  const s = G.kColour(gr, colours, keep); if (!s) return null; const i = bad >= 0 ? bad : cols.indexOf(-1); return i < 0 ? null : { i, k: s[i] };
}

// Pots, brush, drips, tempers. Every room that uses paint uses this.
//   D: the dots that can be painted · flip: painting a dot its own colour switches it (otherwise it wipes clean)
//   target(p): which dot is under p · changed(n): after every stroke
export function studio(g, S, D, { paints = PAINT, flip = false, target = p => { const n = S.hitNode(p); return n && n.pot === undefined ? n : null; }, changed, where, potR = 46 } = {}) {
  const st = { load: -1, drag: null, off: false, spots: [], sweep: null, pots: [] };
  D.forEach(n => { n.k ??= -1; if (n.k < 0) n.color = PAPER; n.wash = 1; });
  st.pots = paints.map((color, pot) => S.node({ x: 0, y: 0, r: potR, color, pot, fixed: true, seed: pot + 3, note: pot * 2 }));
  st.layout = () => st.pots.forEach((n, i) => { const p = where(i, st.pots.length); n.x = n.hx = p.x; n.y = n.hy = p.y; }); st.layout();
  st.graph = () => { const ix = new Map(D.map((n, i) => [n, i])); return { n: D.length, edges: S.edges.map(e => [ix.get(e.a), ix.get(e.b)]) }; };
  st.fights = () => S.edges.filter(same);
  st.done = () => D.every(n => n.k >= 0) && !st.fights().length;
  st.splat = (x, y, color, r = 34) => { const s = Math.floor(Math.random() * 1e4), P = new Path2D(), pts = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, q = r * (.72 + .5 * Math.max(0, hash(s, i)) ** 2 + (i % 2) * .14); pts.push({ x: x + Math.cos(a) * q, y: y + Math.sin(a) * q }); } P.addPath(smooth(pts, true)); for (let i = 0; i < 5; i++) { const a = hash(s, i, 5) * Math.PI, q = r * (1.35 + .6 * Math.abs(hash(s, i, 6))), w = r * (.07 + .09 * Math.abs(hash(s, i, 7))); P.moveTo(x + Math.cos(a) * q + w, y + Math.sin(a) * q); P.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, w, 0, TAU); } st.spots.push([P, mix(color, GROUND, .62)]); if (st.spots.length > 46) st.spots.shift(); };
  st.set = (n, k, p = n, quiet = false) => { n.from = n.color; n.k = k; n.color = k < 0 ? PAPER : paints[k]; n.dx = p.x - n.x; n.dy = p.y - n.y; n.wash = 0; g.tween(n, { wash: 1 }, .34, ease.out); S.boop(n, 1.3); if (k >= 0 && !quiet) st.splat(n.x + hash(n.seed, k, S.edges.length) * n.r * 1.3, n.y + n.r * .9, n.color, 20 + n.r * .5); st.mood(); };
  st.mood = () => { const F = st.fights(); D.forEach(n => { n.mood = F.some(e => e.a === n || e.b === n) ? 'grr' : n.k < 0 ? n.blank ?? 'calm' : 'happy'; }); };
  st.paint = (n, k, p) => {
    if (st.off || S.locked || n.stuck) { if (n.stuck) { S.shake(n); g.sound.no(); } return; }
    if (n.k === k) k = flip ? (k + 1) % paints.length : -1; const had = new Set(st.fights()); st.set(n, k, p); g.sound.pop(k + 1); if (k >= 0) { g.sound.note(k * 2 + 3, .25); g.sparks(n.x, n.y, 5, [n.color]); }
    const F = st.fights().filter(e => !had.has(e)); if (F.length) g.after(.12, () => { g.sound.no(); F.forEach(e => { S.shake(e.a); S.shake(e.b); }); }); changed?.(n);
  };
  const cycle = n => n.k + 1 >= paints.length ? (flip ? 0 : -1) : n.k + 1;
  const dab = (n, p) => st.paint(n, st.load >= 0 ? st.load : cycle(n), p);
  const pick = n => { st.load = n.pot; S.boop(n, 1.2); S.hop(n, 160); g.sound.boing(); g.sound.note(n.pot * 2 + 3, .2); };
  S.on.tap = n => { if (st.off) return; if (n.pot !== undefined) pick(n); else dab(n, n); }; // the keyboard comes this way
  S.on.drawNode = (c, n) => { if (n.pot !== undefined) { can(c, n, g.t, st.load === n.pot); return true; } return st.dot(c, n); };
  st.dot = (c, n, draw = m => critter(c, m, g.t, { look: g.pointer })) => { const m = { ...n, x: n.x + (n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0) }; if (n.wash < 1) { draw({ ...m, color: n.from }); c.save(); c.clip(blob(m.x + n.dx * .7, m.y + n.dy * .7, n.r * 2.5 * n.wash + 2, { shape: 'flower', seed: n.seed, amp: .06 })); draw(m); c.restore(); } else draw(m); if (n.mood === 'grr' && n.k >= 0) swear(c, m.x + n.r * .75, m.y - n.r * 1.15, n.seed, g.t); return true; };
  S.on.drawEdge = (c, e) => { if (!same(e)) return false; quarrel(c, S.pts(e), e.seed, e.w < 6 ? .7 : 1); return true; };
  return Object.assign(st, {
    hint: (k = paints.length) => () => { const a = advise(st.graph(), k, D.map(n => n.k), D.map(n => n.stuck)); return a ? [{ from: st.pots[a.k], to: D[a.i] }] : []; },
    down(p) { if (st.off) return; const h = S.hitNode(p); if (S.locked) return; if (h?.pot !== undefined) { pick(h); st.drag = { k: h.pot, s: p, last: p }; return true; } const n = target(p); if (n) { dab(n, p); st.sweep = n; return true; } },
    move(p) { const d = st.drag; if (d) { if (dist(p, d.s) > 14) d.moved = true; if (dist(p, d.last) > 95) { d.last = p; st.splat(p.x, p.y + 6, paints[d.k], 7 + Math.random() * 6); } st.aim = target(p); return true; } if (st.sweep) { const n = target(p); if (n && n !== st.sweep) { st.sweep = n; if (st.load < 0 || n.k !== st.load) dab(n, p); } return true; } },
    up(p) { const d = st.drag; st.aim = null; if (d) { st.drag = null; const n = d.moved && target(p); if (n && n.k !== d.k) st.paint(n, d.k, p); return true; } if (st.sweep) { st.sweep = null; return true; } },
    under(c) { for (const [P, f] of st.spots) { c.fillStyle = f; c.fill(P); } },
    over(c) { if (st.off || st.load < 0) return; const p = g.pointer, k = st.load, q = st.pots[k]; if (p) { const near = st.drag || S.hitNode(p)?.pot === undefined; brush(c, p.x + (near ? 0 : 6), p.y - (near ? 0 : 20), paints[k], .95); } else { c.save(); c.beginPath(); c.rect(q.x - 200, q.y - 300, 400, 300 - q.r * .55); c.clip(); brush(c, q.x - 6, q.y - q.r * .4, paints[k], .9, .3); c.restore(); } },
  });
}
export const hooks = (st, more = {}) => ({ down: st.down, move: st.move, up: st.up, under: st.under, over: st.over, hint: st.hint(), resize: st.layout, ...more });

// ── goldfish bowls
function bowl(c, x, y, r, col, t, lit, back) {
  if (back) { const W = new Path2D(), a = .42; W.arc(x, y, r * .93, -a, Math.PI + a); for (let i = 0; i <= 8; i++) W.lineTo(x - Math.cos(a) * r * .93 * (1 - i / 4), y - Math.sin(a) * r * .93 + Math.sin(i * 1.6 + t * 3) * 4); W.closePath(); c.fillStyle = mix(col, '#ffffff', lit ? .45 : .72); c.fill(W); return; }
  c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, -TAU / 4 + .62, -TAU / 4 - .62 + TAU); c.stroke();
  print(c, blob(x, y - r * .83, r * .66, { sy: .15, n: 18, seed: 3 }), { fill: null, lw: 5 }); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, r * .78, Math.PI * .92, Math.PI * 1.2); c.stroke();
}
function scuffle(c, x, y, r, t) { // the traditional cloud of dust and limbs
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 7, q = r * (1 + .25 * Math.sin(t * 20 + i * 2)); if (i % 2) text(c, '!*#'[(i >> 1) % 3], x + Math.cos(a) * q, y + Math.sin(a) * q, 28, { weight: 800, rot: a }); else rope(c, [{ x: x + Math.cos(a) * r * .5, y: y + Math.sin(a) * r * .5 }, { x: x + Math.cos(a + .2) * q, y: y + Math.sin(a + .2) * q }], { color: PAPER, w: 7, seed: i }); }
  print(c, blob(x, y, r * (.86 + .08 * Math.sin(t * 25)), { shape: 'cloud', seed: 5, amp: .09, rot: t * 5 }), { fill: PAPER, lw: 4.5, off: 0 }); for (let i = 0; i < 3; i++) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(x + Math.cos(i * 2 + t * 6) * r * .36, y + Math.sin(i * 2 + t * 6) * r * .36, r * .22, t * 9 + i, t * 9 + i + 4); c.stroke(); }
}
const barbed = (c, P, col, w) => { rope(c, P, { color: null, line: col, w: w - 3, edge: 1.5, amp: .6 }); c.strokeStyle = col; c.lineWidth = w; for (let i = 1.5; i < 12; i += 1.5) { const j = Math.floor(i), a = P[j], b = P[j + 1], x = lerp(a.x, b.x, i - j), y = lerp(a.y, b.y, i - j), q = Math.atan2(b.y - a.y, b.x - a.x); for (const s of [.9, -.9]) { c.beginPath(); c.moveTo(x - Math.cos(q + s) * 7, y - Math.sin(q + s) * 7); c.lineTo(x + Math.cos(q + s) * 7, y + Math.sin(q + s) * 7); c.stroke(); } } };

// ── sudoku: sixteen cells; a line wherever two cells must differ
const SUDOKU = { n: 16, edges: G.pairs(16).filter(([a, b]) => a >> 2 === b >> 2 || a % 4 === b % 4 || (a >> 3 === b >> 3 && (a % 4) >> 1 === (b % 4) >> 1)) };
const GIVEN = [...'..3.....1.2.3.1.'].map(x => x === '.' ? -1 : +x);

export { SUDOKU, GIVEN }; export const FISH = { n: 8, edges: [[0, 2], [0, 4], [0, 7], [1, 2], [1, 3], [1, 5], [2, 3], [2, 4], [2, 6], [3, 7], [4, 6], [5, 6], [5, 7]], pos: [[.9, -.82], [-.55, .12], [.2, .22], [.2, -.45], [.9, .7], [-1, .95], [0, 1], [-.95, -.95]] }; // no crossings, and only two ways to do it in three
export const MAP = [1554, { land: 11, sites: 32 }];

export default {
  pal, scale: [0, 2, 4, 5, 7, 9, 11], root: 53, bells: 1,
  backdrop(ctx, F, t) { // a palette the size of a building, and somebody's first three brushstrokes
    const R = Math.min(F.w, F.h), x = F.x + F.w * .8, y = F.y + F.h * .24, q = R * .56, a = t * .03; ctx.fillStyle = '#ffe8c9'; const P = blob(x, y, q, { shape: 'blob', amp: 0, seed: 2, n: 40, rot: a }); P.addPath(blob(x + Math.cos(a + 2.3) * q * .5, y + Math.sin(a + 2.3) * q * .5, q * .17, { amp: 0, n: 16 })); ctx.fill(P, 'evenodd');
    ctx.lineCap = 'round'; ctx.strokeStyle = '#fde0c2'; for (let i = 0; i < 3; i++) { ctx.lineWidth = R * (.1 - i * .02); ctx.beginPath(); const Y = F.y + F.h * (.66 + i * .13); ctx.moveTo(F.x + F.w * (.06 + i * .05), Y); ctx.bezierCurveTo(F.x + F.w * .2, Y - R * .16, F.x + F.w * .3, Y + R * .14 + Math.sin(t * .4 + i) * 8, F.x + F.w * (.52 - i * .1), Y - R * .02); ctx.stroke(); }
    ctx.fillStyle = '#fffaf0'; for (let i = 0; i < 5; i++) { ctx.beginPath(); const b = a + 3.4 + i * .8; ctx.arc(x + Math.cos(b) * q * .62, y + Math.sin(b) * q * .62, q * (.1 + .03 * (i % 3)), 0, TAU); ctx.fill(); }
  },
  face(c, t) { const P = blob(0, 4, 68, { shape: 'blob', seed: 2, n: 36, sy: .86 }); print(c, P, { fill: '#f0b46c', lw: 5, off: 4 }); PAINT.forEach((f, i) => { const a = 2.75 + i * .78; print(c, blob(Math.cos(a) * 42, 2 + Math.sin(a) * 36, 13 + Math.sin(t * 2 + i) * 1.4, { shape: 'blob', seed: i + 3, amp: .05 }), { fill: f, lw: 3.5, off: 1 }); }); for (const k of [-1, 1]) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.arc(k * 15, 16, 12 - k, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(k * 15 + Math.sin(t) * 4, 14, 5.5, 0, TAU); c.fill(); } c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(0, 32, 10, .2, Math.PI - .2); c.stroke(); brush(c, 34, 8, RED, .62, .75); },
  gift(ctx, r, t) { ctx.save(); ctx.translate(-r * .5, -r * .24); ctx.rotate(-TAU / 4 + .3 + Math.sin(t * 2.3) * .04); const k = r / 60; ctx.scale(k, k); // a brush behind the ear, still wet
    print(ctx, new Path2D('M-7 40L-6 -56H6L7 40Z'), { fill: '#ff9326', lw: 6, off: 0 }); print(ctx, new Path2D('M-9 -52L-12 -76H12L9 -52Z'), { fill: '#cfd6dc', lw: 5.5, off: 0 }); print(ctx, new Path2D(`M-12 -75C-20 -96 -10 -106 ${Math.sin(t * 2.3) * 4} -124C11 -106 20 -96 12 -75Z`), { fill: BLUE, lw: 6, off: 0 }); ctx.restore(); },
  words: [
    { id: 'colouring', say: 'paint every dot. joined dots never match.', ground: RED, mini(c, t) { const P = G.make.cycle(6).pos.map(([x, y], i) => ({ x: x * 56, y: y * 56 })), f = t * 1.8, turn = Math.floor(f / 9), k = f % 9; P.forEach((p, i) => rope(c, [p, P[(i + 1) % 6]], { color: PAPER, w: 5, edge: 3, seed: i })); rope(c, [P[0], P[3]], { color: PAPER, w: 5, edge: 3 }); P.forEach((p, i) => { const on = i < k, z = (i + turn) % 2; critter(c, { ...p, r: 15 + 4 * clamp(1 - (k - i) * 3) * (on ? 1 : 0), color: on ? [SUN, BLUE][z] : PAPER, seed: i + 2, mood: on ? 'happy' : 'calm' }, t); }); } },
    { id: 'oddloop', word: 'odd loop', say: 'a ring with an odd count. two paints always fall one short.', ground: BLUE, mini(c, t) { const P = G.make.cycle(5).pos.map(([x, y]) => ({ x: x * 56, y: y * 56 + 5 })), s = Math.floor(t * 1.6) * 3 % 5, col = i => (((i - s - 1) % 5 + 5) % 5) % 2; P.forEach((p, i) => i === s ? quarrel(c, [p, P[(i + 1) % 5]], i, .6) : rope(c, [p, P[(i + 1) % 5]], { color: PAPER, w: 5, edge: 3, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: 16, color: [RED, SUN][col(i)], seed: i + 4, mood: i === s || i === (s + 1) % 5 ? 'grr' : 'happy' }, t)); } },
    { id: 'fourcolours', word: 'four colours', say: 'enough for any flat map. proving it took 124 years.', ground: MINT, mini(c, t) { const m = MINI ??= tiny(), q = Math.floor(t * .7); m.R.forEach((r, i) => { const f = clamp(t * 4 - i * .4); c.fillStyle = f >= 1 ? PAINT[(m.k[i] + q) % 4] : PAPER; c.fill(r); }); c.strokeStyle = INK; c.lineWidth = 3.4; c.lineJoin = 'round'; m.R.forEach(r => c.stroke(r)); } },
    { id: 'peeling', say: 'take off whoever is easy. put them back in reverse.', ground: PLUM, mini: peelMini(PAINT) },
    { id: 'chromatic', say: 'the fewest colours that keep the peace.', ground: SUN, mini(c, t) { const m = G.make.petersen(), P = m.pos.map(([x, y]) => ({ x: x * 60, y: y * 60 + 3 })), q = Math.floor(t / 1.5) % 4, k = [5, 4, 3, 2][q], full = G.kColour(m, 3), two = m.pos.map((_, i) => i % 2), col = q === 0 ? m.pos.map((_, i) => i % 5) : q === 1 ? full.map((x, i) => i === 7 ? 3 : x) : q === 2 ? full : two; if (q === 0) { const l = G.kColour(m, 3); l[1] = 3; l[8] = 4; l.forEach((x, i) => { col[i] = x; }); } const bad = new Set(G.conflicts(m, col)); m.edges.forEach(([a, b], i) => bad.has(i) ? quarrel(c, [P[a], P[b]], i, .4) : rope(c, [P[a], P[b]], { color: PAPER, w: 3.5, edge: 2.2, seed: i })); P.forEach((p, i) => print(c, blob(p.x, p.y, 10.5, { n: 10, seed: i }), { fill: pal.hues[col[i]], lw: 3, off: 1 })); print(c, blob(56, -52, 17, { shape: 'blob', seed: 2 }), { fill: k === 3 ? MINT : PAPER, lw: 3.5, off: 0 }); text(c, k, 56, -51, 22, { weight: 800 }); } },
    { id: 'sudoku', say: 'sixteen dots, 56 lines, four paints. numbers were a costume.', ground: PINK, mini(c, t) { const sol = G.kColour(SUDOKU, 4, GIVEN), f = ease.inOut(clamp(Math.sin(t * .8 - .9) * 1.4 + .5)), P = sol.map((k, i) => { const j = sol.slice(0, i).filter(x => x === k).length, X = [-1, 1, 1, -1][k] * 36, Y = [-1, -1, 1, 1][k] * 36, a = j / 4 * TAU + .4; return { x: lerp((i % 4 - 1.5) * 27, X + Math.cos(a) * 16, f), y: lerp(((i >> 2) - 1.5) * 27, Y + Math.sin(a) * 16, f) }; }); if (f > .02) { c.globalAlpha = f; c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath(); SUDOKU.edges.forEach(([a, b]) => { c.moveTo(P[a].x, P[a].y); c.lineTo(P[b].x, P[b].y); }); c.stroke(); c.globalAlpha = 1; } P.forEach((p, i) => print(c, blob(p.x, p.y, lerp(12.5, 8, f), { shape: f < .5 ? 'square' : 'dot', seed: i }), { fill: PAINT[sol[i]], lw: 2.6, off: 0 })); } },
  ],
  rooms: [
    g => { // two pots, eight dots, one house rule
      const S = g.newStage({ edge: { w: 8 } }), D = S.load(G.make.cycle(8), { scale: .97, node: i => ({ r: 48, seed: [21, 34, 8, 50, 13, 77, 5, 29][i] }) }); g.say('joined dots refuse to match.');
      const st = studio(g, S, D, { paints: [RED, BLUE], flip: true, potR: 66, where: i => ({ x: (i ? 1 : -1) * 90, y: 6 }), changed() { if (st.done()) g.win({ say: 'this, that, this, that, all the way home.', words: ['colouring'] }); } }); g.ghost(st.hint()());
      return hooks(st);
    },
    g => { // the same ring, one short. The quarrel can be moved. It cannot be ended.
      const S = g.newStage({ edge: { w: 8 } }), D = S.load(G.make.cycle(8), { scale: .97, node: i => ({ r: 48, seed: [21, 34, 8, 50, 13, 77, 5, 29][i], k: i % 2, color: [RED, BLUE][i % 2], mood: 'happy' }) }); let gone = false, moves = 0, step = 0;
      const st = studio(g, S, D, { paints: [RED, BLUE], flip: true, potR: 66, where: i => ({ x: (i ? 1 : -1) * 90, y: 6 }), changed() { moves++; if (moves === 4) g.say('it moved. it did not leave.'); if (moves === 9) g.say('if you smell a rat, ring the bell.'); } }); S.locked = true;
      const seven = () => { G.make.cycle(7).pos.forEach(([u, v], i) => { const p = g.place(u * .97, v * .97); D[i].hx = p.x; D[i].hy = p.y; }); S.edges.forEach(e => { e.rest = Math.hypot(e.a.hx - e.b.hx, e.a.hy - e.b.hy); }); };
      const leave = () => { if (gone) return; gone = true; const x = D.pop(); S.around(x).forEach(e => S.snap(e)); S.remove(x); x.fixed = true; g.sound.whoosh(.3); S.fx.push({ t: 0, life: .9, draw: (c, f) => critter(c, { ...x, x: x.x - f * f * 900, y: x.y - Math.sin(f * 3) * 260, tilt: -f * 7, mood: 'happy' }, g.t) }); S.edge(D[6], D[0]); seven(); S.pluck(S.edges.at(-1)); S.locked = false; st.mood(); g.after(.4, () => g.sound.no()); };
      g.say('one of them has a train to catch.'); g.after(1.5, () => { if (gone) return; leave(); g.say('make peace again.'); });
      return hooks(st, {
        hint: () => { const f = st.fights()[0], n = f?.b, b = document.getElementById('b-nope').getBoundingClientRect(); return !n ? [] : moves > 5 ? [{ from: g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }) }] : [{ from: st.pots[1 - n.k], to: n }]; }, // honest: it only moves the quarrel along. Then it points at the bell
        resize() { st.layout(); if (gone) seven(); }, over(c) { st.over(c); if (step) D.slice(0, step).forEach((n, i) => { const q = Math.hypot(n.x, n.y) || 1; text(c, i + 1, n.x - n.x / q * 84, n.y - n.y / q * 80, 34, { weight: 800, outline: GROUND }); }); },
        nope: { truth: true, after: { say: 'odd rings always need a third paint.', words: ['oddloop'] }, async proof() {
          st.off = true; st.load = -1; leave(); S.locked = true; g.say('start again. paint one, any colour.'); D.forEach(n => st.set(n, -1, n, true)); await g.wait(1.1); st.set(D[0], 0); step = 1; g.sound.note(0, .3); await g.wait(1.3);
          g.say('now nobody else gets a choice.'); for (let i = 1; i < 7; i++) { st.set(D[i], i % 2); S.pluck(S.linked(D[i], D[i - 1]) && S.between(D[i], D[i - 1])[0], .6, true); step = i + 1; g.sound.note(i, .3); await g.wait(.42); }
          g.sound.no(); S.shake(D[0]); S.shake(D[6]); g.say('odd ones red, even ones blue. seven meets one.'); await g.wait(3.2); step = 0;
          g.say('they need somebody new.'); const n = S.node({ x: 0, y: -g.hh - 260, r: 66, color: SUN, pot: 2, fixed: true, seed: 9 }); await g.tween(n, { y: g.tall ? -168 : -160 }, .6, ease.in); n.hx = n.x; n.hy = n.y; S.boop(n, 2.4); g.sound.boing(); await g.wait(.5); D[6].k = 2; D[6].from = D[6].color; D[6].color = SUN; D[6].wash = 0; D[6].dx = D[6].dy = 0; g.tween(D[6], { wash: 1 }, .4); st.mood(); S.hop(D[6]); g.sparks(D[6].x, D[6].y, 16, [SUN]); g.sound.chord([0, 2, 4, 7]); await g.wait(1.4);
        } },
      });
    },
    g => { // a continent that was a graph all along
      const M = makeMap(...MAP), S = g.newStage({ r: 34, edge: { w: 9 } }), ext = Math.max(...M.regions.flat().map(p => Math.max(Math.abs(p[0]), Math.abs(p[1])))), m = { f: 0 };
      const D = M.regions.map((_, i) => S.node({ x: 0, y: 0, seed: PLAIN[i], shape: 'dot', blank: 'sleep', mood: 'sleep', i })), L = M.edges.map(([a, b]) => S.edge(D[a], D[b], { hidden: true })); let poly = [], coast = [], border = [], cache = {};
      const lay = () => { const tall = g.tall, rx = tall ? g.hw - 22 : Math.min(g.hw - 100, g.hh * 1.6), ry = tall ? g.hh - 86 : g.hh - 16, cx = tall ? 0 : 64, cy = tall ? -72 : 0, q = ([x, y, id]) => ({ x: cx + (tall ? y : x) / ext * rx, y: cy + (tall ? -x : y) / ext * ry, id }) /* a tall screen turns the paper round */; poly = M.regions.map(r => r.map(q)); coast = M.coast.map(o => o.pts.map(q)); border = M.borders.map(o => o.pts.map(q)); cache = {};
        D.forEach((n, i) => { const b = roomiest(poly[i]); n.x = n.hx = b.x; n.y = n.hy = b.y; n.r = n.big = Math.min(58, b.r * .8); if (m.f) n.r = 36; n.reach = Math.max(...poly[i].map(p => dist(p, b))); }); L.forEach(e => { e.rest = dist(e.a, e.b); }); };
      lay(); const bump = p => ({ x: p.x + hash(p.id, 1, boil.f) * boil.amp * 1.3, y: p.y + hash(p.id, 2, boil.f) * boil.amp * 1.3 }), line = (P, L2) => { L2.forEach((p, i) => { const q = bump(p); i ? P.lineTo(q.x, q.y) : P.moveTo(q.x, q.y); }); return P; };
      const shapes = () => { if (cache.f === boil.f && cache.m === m.f) return cache; const land = poly.map((r, i) => { const P = new Path2D(), n = D[i]; r.forEach(p => { let q = bump(p); if (m.f > 0) { const a = Math.atan2(p.y - n.hy, p.x - n.hx); q = { x: lerp(q.x, n.x + Math.cos(a) * n.r, m.f), y: lerp(q.y, n.y + Math.sin(a) * n.r, m.f) }; } P.lineTo(q.x, q.y); }); P.closePath(); return P; }), shore = new Path2D(); coast.forEach(l => line(shore, l)); return cache = { f: boil.f, m: m.f, land, shore }; };
      const target = p => m.f ? null : D[poly.findIndex(r => within(p, r))] ?? null; g.say('four pots. neighbours must not match.');
      const st = studio(g, S, D, { target, where: i => g.tall ? { x: (i - 1.5) * g.hw * .5, y: g.hh - 62 } : { x: -g.hw + 62, y: (i - 1.5) * g.hh * .46 }, changed() { if (st.done()) reveal(); } }); const layout = st.layout; st.layout = () => { lay(); layout(); }; g.ghost([{ from: st.pots[0], to: D[0] }]);
      const fight = st.fights;
      async function reveal() { st.off = S.locked = true; st.load = -1; g.say('peace. now watch the borders.'); D.forEach((n, i) => g.after(i * .06, () => { S.hop(n); g.sound.note(i, .2); })); await g.wait(1.4); g.sound.whoosh(1); L.forEach((e, i) => { e.grow = 0; e.color = PAPER; g.after(.25 + i * .05, () => { e.hidden = false; g.tween(e, { grow: 1 }, .35); S.pluck(e, .8); }); }); await g.tween(m, { f: 1 }, 1.7, ease.inOut, () => D.forEach(n => { n.r = lerp(n.big, 36, m.f); })); st.off = S.locked = false; st.free = true; S.on.tap = n => { if (n.pot === undefined) S.hop(n); }; g.win({ say: 'every border was a line. a map is a graph.', words: ['fourcolours'] }); }
      // Countries lie on top of the lines, so that shrinking uncovers them.
      const ground = c => { const s = shapes(); c.lineJoin = c.lineCap = 'round';
        s.land.forEach((P, i) => { const n = D[i]; c.save(); c.translate(3, 3); if (n.wash < 1) { c.fillStyle = n.from; c.fill(P); c.clip(P); c.fillStyle = n.color; c.fill(blob(n.x + n.dx, n.y + n.dy, n.reach * 2 * n.wash, { shape: 'flower', seed: i, amp: .06, n: 30 })); } else { c.fillStyle = n.color; c.fill(P); } c.restore(); });
        c.strokeStyle = INK; c.lineWidth = 4.5; for (const P of s.land) c.stroke(P);
      };
      const dot = st.dot; st.dot = (c, n) => m.f >= 1 ? dot(c, n) : (n === D[0] && ground(c), dot(c, n, q => critter(c, { ...q, color: 'transparent' }, g.t, { look: g.pointer, line: 'transparent' })));
      return hooks(st, {
        hint: () => st.free ? [] : st.hint()(), down: p => st.free ? undefined : st.down(p), move: p => st.free ? undefined : st.move(p), up: p => st.free ? undefined : st.up(p), resize: () => st.layout(),
        under(c) {
          const s = shapes(), a = 1 - m.f; c.lineJoin = c.lineCap = 'round'; if (a > 0) { c.globalAlpha = a; for (const [w, f] of [[104, '#e3f3f2'], [68, '#c4e8ec'], [32, '#9fdbe6']]) { c.strokeStyle = f; c.lineWidth = w * a; c.stroke(s.shore); } c.globalAlpha = 1; } st.under(c);
        },
        over(c) { if (!m.f) { const F = fight(); F.length && L.forEach((e, i) => F.includes(e) && quarrel(c, border[i].map(bump), i, .95)); } st.over(c); },
        nope: { truth: false, tease: 'four pots are enough. for any flat map.' },
      });
    },
    peelRoom({ studio, can, hooks, paints: SIX, ground: GROUND }), // why six always do: taken apart, and back again
    g => { // eight fish, a lot of history
      const S = g.newStage({ r: 32, physics: { home: 60, damp: 8, spring: 0 } }), F = FISH, K = G.chromatic(F), W = [BLUE, SUN, MINT, RED], look = [PINK, '#ff9326', '#b79cff', '#7ed9ff', '#d7f06a', '#ff9a8a', '#f4d9ff', '#ffd9a0'], bowls = W.map((color, i) => ({ i, color, x: 0, y: 0, r: 80 })), end = { f: 0 }; let done = false, best = 9, tri = null, hand = null, touch = null;
      const N = F.pos.map((_, i) => S.node({ x: 0, y: 0, i, seed: [17, 34, 9, 52, 41, 28, 63, 12][i], color: look[i], bowl: -1, shape: 'egg' })); F.edges.forEach(([a, b]) => S.edge(N[a], N[b]));
      const lay = () => { bowls.forEach((b, i) => { const s = Math.min((g.hw * 2) / 4, 230); b.r = Math.min(s * .46, 92); b.x = (i - 1.5) * s * (g.tall ? 1 : 1.12); b.y = g.hh - b.r - 4; }); N.forEach((n, i) => { const [u, v] = F.pos[i], top = -g.hh + 46, bot = bowls[0].y - bowls[0].r - 66; n.dry = { x: u * Math.min(g.hw - 62, 520), y: lerp(top, bot, (v + 1) / 2) }; }); settle(); };
      const settle = () => bowls.forEach(b => { const I = N.filter(n => n.bowl === b.i); I.forEach((n, j) => { n.slot = { a: j / I.length * TAU + b.i, q: I.length > 1 ? b.r * (.36 + I.length * .035) : 0, b }; }); }), fights = () => S.edges.filter(e => e.a.bowl >= 0 && e.a.bowl === e.b.bowl);
      const judge = () => { const X = fights(); N.forEach(n => { n.mood = X.some(e => e.a === n || e.b === n) ? 'grr' : n.bowl >= 0 ? 'happy' : 'calm'; }); };
      S.on.drop = n => { n.vx = n.vy = 0; if (done) return; if (!S.carry && g.pointer) Object.assign(n, g.inside(g.pointer)); /* a flick can outrun the fish */ hand = null; swim(n, bowlAt(n)); };
      const bowlAt = p => bowls.find(b => dist(b, p) < b.r + 26), swim = (n, b) => { const was = fights().length; n.bowl = b ? b.i : -1; settle(); judge(); if (b) { g.sound.noise(.18, 500, .3, 1800); g.sound.note(b.i * 2 + 2, .25); for (let i = 0; i < 9; i++) g.bits.push({ x: n.x, y: b.y - b.r * .5, vx: (Math.random() - .5) * 360, vy: -260 - Math.random() * 260, r: 6 + Math.random() * 6, k: 0, c: mix(b.color, '#ffffff', .4), t: 0, life: .7, a: 0, w: 0 }); } else g.sound.boing(); if (fights().length > was) { g.sound.no(); g.after(.15, () => g.sound.noise(.3, 300, .3)); }
        if (N.every(x => x.bowl >= 0) && !fights().length) { const used = new Set(N.map(x => x.bowl)).size; best = Math.min(best, used); if (used > K) g.say('peace! but can they live in one bowl less?'); else finale(); } };
      async function finale() { done = S.locked = true; S.press = null; g.say('three bowls. three colours.'); N.forEach((n, i) => g.after(.5 + i * .11, () => { n.wear = W[n.bowl]; n.color = n.wear; n.slot = null; n.bowl = -1; n.out = true; S.hop(n, 200); g.sound.note(i * 2, .25); })); g.tween(end, { f: 1 }, 2.8); await g.wait(3.1); tri = G.triangles(F)[0].map(i => N[i]); g.say('could two do? these three all hate each other.'); tri.forEach((n, i) => { n.mood = 'grr'; g.after(i * .3, () => { S.hop(n); g.sound.note(i * 3, .3); }); }); await g.wait(3.4); S.locked = false; g.win({ say: 'so: three. bowls were colours in disguise.', words: ['chromatic'] }); }
      lay(); g.say('wired together, they fight. use few bowls.');
      const advice = () => { const gr = { n: 8, edges: F.edges }; let cols = N.map(n => n.bowl); const map = [...new Set(cols.filter(c => c >= 0))]; const own = map.length > K ? map.sort((a, b) => cols.filter(c => c === b).length - cols.filter(c => c === a).length).slice(0, K) : [...map, ...[0, 1, 2, 3].filter(i => !map.includes(i))].slice(0, K), stray = cols.findIndex(c => c >= 0 && !own.includes(c)); const idx = cols.map(c => own.indexOf(c)), a = advise(gr, K, idx); if (!a) return null; if (stray >= 0) { const s = advise(gr, K, idx.map((x, i) => i === stray ? -1 : x)); if (s && s.i === stray) return { i: stray, b: own[s.k] }; } return { i: a.i, b: own[a.k] }; };
      const hint = () => { if (done) return []; const a = advice(); return a ? [{ from: N[a.i], to: bowls[a.b] }] : []; }; g.ghost(hint());
      S.on.drawNode = (c, n) => { const s = Math.sin(g.t * (n.held ? 22 : 7) + n.seed), d = n.vx > 60 ? 1 : n.vx < -60 ? -1 : n.dir ?? 1; n.dir = d; const y = n.y - n.hop, r = n.r; c.save(); c.translate(n.x - d * r * .8, y); c.scale(d, 1); print(c, new Path2D(`M${r * .2} 0Q${-r * .3} ${-r * .3} ${-r * .75} ${(-.62 + s * .16) * r}Q${-r * .5} ${s * 5} ${-r * .75} ${(.62 + s * .16) * r}Q${-r * .3} ${r * .3} ${r * .2} 0Z`), { fill: n.color, lw: 4, off: 2 }); c.restore(); critter(c, { ...n, x: n.x + (n.shakeT > 0 ? Math.sin(n.shakeT * 60) * 5 : 0) }, g.t, { look: g.pointer }); if (hand === n) { c.strokeStyle = INK; c.lineWidth = 4; c.setLineDash([9, 9]); c.lineDashOffset = -g.t * 30; c.beginPath(); c.arc(n.x, y, r + 16, 0, TAU); c.stroke(); c.setLineDash([]); } return true; };
      S.on.drawEdge = (c, e) => { if (end.f > .85) { const k = tri && tri.includes(e.a) && tri.includes(e.b); if (k) quarrel(c, S.pts(e), e.seed, .9); else rope(c, S.pts(e), { color: PAPER, w: 7, seed: e.seed, line: INK }); return true; } const held = e.a.held || e.b.held || S.carry === e.a || S.carry === e.b || hand === e.a || hand === e.b, hov = S.hover && (S.hover === e.a || S.hover === e.b), both = e.a.bowl >= 0 && e.b.bowl >= 0; c.save(); c.globalAlpha = held ? 1 : hov ? .9 : both ? .1 : .62; barbed(c, S.pts(e), held ? RED : INK, held ? 4.5 : 2.6); c.restore(); return true; };
      return { hint, resize: lay, nope: { truth: false, tease: 'they can. three bowls. promise.' },
        down(p) { touch = p; }, // tap a fish, tap a bowl: as good as dragging
        up(p) { if (done || !touch || dist(p, touch) > 9 / g.s) return; touch = null; const n = S.hitNode(p), b = bowlAt(p); if (hand && hand !== n && (b || (!n && hand.bowl >= 0))) { const h = hand; hand = null; if (h.bowl !== (b?.i ?? -1)) swim(h, b); } else { hand = n && n !== hand ? n : null; if (hand) g.sound.tick(); } },
        update() { N.forEach(n => { if (n.slot) { const { a, q, b } = n.slot, w = g.t * .5; n.hx = b.x + Math.cos(a + w) * q; n.hy = b.y + b.r * .08 + Math.sin(a + w) * q * .8; n.r += (Math.min(28, b.r * .32) - n.r) * .1; } else { n.hx = n.dry.x; n.hy = n.dry.y + Math.sin(g.t * 1.4 + n.seed) * 4; n.r += (32 - n.r) * .1; } }); },
        under(c, t) { bowls.forEach(b => { const inn = N.some(n => n.bowl === b.i); c.globalAlpha = 1 - end.f * .55; bowl(c, b.x, b.y, b.r, b.color, t, inn, true); c.globalAlpha = 1; }); },
        over(c, t) { bowls.forEach(b => { c.globalAlpha = 1 - end.f * .55; bowl(c, b.x, b.y, b.r, b.color, t, false, false); c.globalAlpha = 1; if (S.press?.n && S.press.moved && dist(b, S.press.n) < b.r + 26) { c.strokeStyle = INK; c.lineWidth = 4; c.setLineDash([4, 12]); c.beginPath(); c.arc(b.x, b.y, b.r + 11, 0, TAU); c.stroke(); c.setLineDash([]); } }); if (!done) fights().forEach(e => scuffle(c, (e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, 44, t + e.seed)); },
      };
    },
    g => { // a puzzle from the back of a newspaper takes off its hat
      const S = g.newStage({ r: 60, physics: { home: 55, damp: 7 }, edge: { w: 3 } }), D = Array.from({ length: 16 }, (_, i) => S.node({ x: 0, y: 0, i, k: GIVEN[i], stuck: GIVEN[i] >= 0, color: GIVEN[i] >= 0 ? PAINT[GIVEN[i]] : PAPER, seed: PLAIN[i], shape: 'square' })), m = { f: 0 }; let L = [], phase = 0;
      const cell = () => Math.min(g.tall ? g.hw * 2 / 4.5 : g.hh * 2 / 4.5, (g.hh * 2 - (g.tall ? 150 : 0)) / 4.5), at = i => { const s = cell(), x = i % 4, y = i >> 2; return { x: (x - 1.5) * s + (x > 1 ? 1 : -1) * s * .1 + (g.tall ? 0 : 60), y: (y - 1.5) * s + (y > 1 ? 1 : -1) * s * .1 - (g.tall ? 66 : 0) }; };
      const camp = i => { const k = D[i].k, j = D.slice(0, i).filter(n => n.k === k).length, a = j / 4 * TAU + TAU / 8 + k * .3, sx = [-1, 1, 1, -1][k], sy = [-1, -1, 1, 1][k]; return { x: sx * (g.hw - 160) * (g.tall ? 1 : .7) + Math.cos(a) * 88, y: sy * (g.hh - 130) * (g.tall ? .72 : 1) + Math.sin(a) * 78 }; };
      const lay = () => D.forEach((n, i) => { const p = phase < 2 ? at(i) : camp(i); n.hx = p.x; n.hy = p.y; if (phase < 2) { n.r = cell() * .445; if (!phase) { n.x = p.x; n.y = p.y; } } }); lay(); D.forEach((n, i) => { n.blank = 'calm'; if (n.stuck) n.mood = 'happy'; });
      // while it is still a puzzle the lines exist, unseen: a clash shows itself
      L = SUDOKU.edges.map(([a, b]) => { const A = a >> 2, B = b >> 2, row = A === B, col = a % 4 === b % 4, gap = row ? b - a : col ? B - A : 0; return S.edge(D[a], D[b], { hidden: true, curve: gap === 2 ? 34 : gap === 3 ? 58 : 0, kind: row ? 0 : col ? 1 : 2 }); });
      const st = studio(g, S, D, { where: i => g.tall ? { x: (i - 1.5) * g.hw * .5, y: g.hh - 58 } : { x: -g.hw + 62 + Math.max(0, (g.hw - g.hh * 1.45) * .5), y: (i - 1.5) * g.hh * .46 }, changed() { if (st.done()) finale(); } }), layout = st.layout; st.layout = () => { lay(); if (phase < 2) layout(); }; g.say('each row, column and corner: all four paints.'); g.ghost(st.hint()());
      async function finale() { st.off = S.locked = true; st.load = -1; const kinds = ['a line for each row', 'each column', 'and each corner.']; await g.wait(.7); phase = 1; g.tween(m, { f: 1 }, .8); D.forEach(n => { g.tween(n, { r: 27 }, .8, ease.inOut); });
        for (let k = 0; k < 3; k++) { g.say(kinds[k]); const E = L.filter(e => e.kind === k); E.forEach((e, i) => g.after(i * .035, () => { e.hidden = false; e.grow = 0; g.tween(e, { grow: 1 }, .3); if (i % 3 === 0) S.pluck(e, .5); })); await g.wait(1.5); }
        await g.wait(.3); g.say('now shake it loose.'); phase = 2; lay(); st.pots.forEach((n, i) => g.after(i * .08, () => g.tween(n, g.tall ? { y: n.y + 420 } : { x: n.x - 420 }, .6, ease.in))); L.forEach((e, i) => { g.tween(e, { curve: 0 }, .9); }); g.sound.whoosh(.9); D.forEach((n, i) => { S.boop(n, 1.5); g.after(i * .04, () => g.sound.note(n.k * 2 + (i >> 2), .2)); }); await g.wait(2.2); g.say('no line inside any colour. it was a painted graph.'); await g.wait(2.2); S.locked = false; st.free = true; S.on.tap = n => { if (n.pot === undefined) S.hop(n); }; g.win({ say: 'every sudoku ever was this.', words: ['sudoku'] }); }
      S.on.drawEdge = (c, e) => { if (e.hidden) return true; const P = S.pts(e), Q = e.grow < 1 ? P.slice(0, Math.max(2, Math.ceil(13 * e.grow))) : P, hot = S.press?.n && (S.press.n === e.a || S.press.n === e.b); rope(c, Q, { color: hot ? SUN : PAPER, w: hot ? 6 : 3.4, edge: 2.2, seed: e.seed }); return true; };
      const dot = st.dot, draw = c => n => { const f = m.f; critter(c, { ...n, shape: f > .5 ? 'dot' : 'square' }, g.t, { look: g.pointer }); if (n.stuck && f < .5) { c.fillStyle = INK; const q = n.r * .74; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.arc(n.x + a * q, n.y + b * q, n.r * .07, 0, TAU); c.fill(); } } };
      st.dot = (c, n) => dot(c, n, draw(c));
      return hooks(st, {
        hint: () => st.free || st.off ? [] : st.hint()(), down: p => st.free ? undefined : st.down(p), move: p => st.free ? undefined : st.move(p), up: p => st.free ? undefined : st.up(p), resize: () => st.layout(),
        under(c) { st.under(c); const a = 1 - m.f; if (a > 0) { const s = cell(); c.save(); c.globalAlpha = a; for (const [x, y] of [[0, 0], [2, 0], [0, 2], [2, 2]]) { const p = at(y * 4 + x), q = at(y * 4 + x + 5); print(c, blob((p.x + q.x) / 2, (p.y + q.y) / 2, s * 1.09, { shape: 'square', seed: x + y, n: 40, amp: .006 }), { fill: '#ffd9a8', lw: 5, off: 5 }); } c.restore(); } },
        over(c) { if (!phase) L.forEach(e => { if (same(e)) quarrel(c, S.pts(e), e.seed, .9, e.a.r * .72); }); st.over(c); },
      });
    },
  ],
};
// A continent small enough for a stamp.
let MINI; function tiny() { const M = makeMap(...MAP), P = M.regions.map(r => smooth(r.map(p => ({ x: p[0] * 56, y: p[1] * 56 })), true)); return { R: P, k: G.kColour(M, 4) }; }
