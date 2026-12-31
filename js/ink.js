// The hand that draws. Everything wobbles a few times a second, like old cartoon film,
// and colour never quite sits inside its outline, like a cheap print.
import { TAU, clamp, hash, lerp } from './util.js';

export const INK = '#15110d', PAPER = '#fffdf6';
export const boil = { f: 0, amp: 1 }; // set once per frame by the game
export const pen = { line: null, dot: null, still: false }; // what lines and dots are drawn with. The player may change this (js/pens.js)
export function plainly(draw, p = {}) { const was = { ...pen }; Object.assign(pen, { line: null, dot: null, still: false }, p); try { draw(); } finally { Object.assign(pen, was); } } // for pictures that always look the same
export const FONT = '"Shantell Sans", "Comic Sans MS", "Chalkboard SE", system-ui, sans-serif';

const j = (seed, i) => hash(seed, i, boil.f) * boil.amp;
// Hundreds of outlines are drawn every frame, so the two that matter (blob, rope) make no garbage and share what never changes.
const X = new Float64Array(512), Y = new Float64Array(512), tables = new Map();
function table(shape, seed, n) { // cos, sin and radius all the way round
  const f = SHAPES[shape] ?? SHAPES.dot, key = shape === 'blob' ? shape + n + '|' + seed : shape + n; let T = tables.get(key); if (T) return T; if (tables.size > 600) tables.clear();
  T = new Float64Array(n * 3); for (let i = 0; i < n; i++) { const a = i / n * TAU; T[i * 3] = Math.cos(a); T[i * 3 + 1] = Math.sin(a); T[i * 3 + 2] = f(a, seed); } tables.set(key, T); return T;
}

// Body shapes: radius as a function of angle. All stay close to 1 so hit-testing by circle works.
export const SHAPES = {
  dot: () => 1,
  blob: (a, s) => 1 + .07 * Math.sin(2 * a + s) + .05 * Math.sin(3 * a + s * 2),
  flower: a => .95 + .11 * Math.cos(6 * a),
  petal: a => .95 + .14 * Math.cos(5 * a - TAU / 4 * 5 + Math.PI),
  square: a => .93 / Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, 1 / 5),
  tri: a => .98 + .15 * Math.cos(3 * (a + TAU / 4)),
  star: a => .93 + .2 * Math.cos(5 * (a + TAU / 4)),
  egg: a => 1 + .1 * Math.sin(a) + .04 * Math.cos(2 * a),
  gem: a => .95 / Math.pow(Math.abs(Math.cos(a)) ** 1.35 + Math.abs(Math.sin(a)) ** 1.35, 1 / 1.35) * 1.18,
  cloud: a => .9 + .14 * Math.abs(Math.cos(3.5 * a)),
  drop: a => 1 + .28 * Math.max(0, Math.cos(a + TAU / 4)) ** 6 - .03,
};

// Closed wobbly outline as a Path2D. opts: shape, seed, n, amp (share of r), sx, sy, rot
export function blob(x, y, r, { shape = 'dot', seed = 1, n = 22, amp = .022, sx = 1, sy = 1, rot = 0 } = {}) {
  n = Math.min(512, Math.round(shape !== 'dot' && n < 34 ? 34 : n));
  const T = table(shape, seed, n), c = Math.cos(rot), s = Math.sin(rot), P = new Path2D(), k = amp * boil.amp;
  for (let i = 0; i < n; i++) { const q = r * T[i * 3 + 2] * (k ? 1 + k * hash(seed, i, boil.f) : 1), px = T[i * 3] * q * sx, py = T[i * 3 + 1] * q * sy; X[i] = x + px * c - py * s; Y[i] = y + px * s + py * c; }
  P.moveTo((X[n - 1] + X[0]) / 2, (Y[n - 1] + Y[0]) / 2);
  for (let i = 0; i < n; i++) { const m = i + 1 < n ? i + 1 : 0; P.quadraticCurveTo(X[i], Y[i], (X[i] + X[m]) / 2, (Y[i] + Y[m]) / 2); }
  P.closePath(); return P;
}
// Smooth Path2D through points.
export function smooth(p, closed = false) {
  const P = new Path2D(), n = p.length;
  if (!n) return P;
  if (closed) {
    P.moveTo((p[n - 1].x + p[0].x) / 2, (p[n - 1].y + p[0].y) / 2);
    for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; P.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + q.x) / 2, (p[i].y + q.y) / 2); }
    P.closePath();
  } else {
    P.moveTo(p[0].x, p[0].y);
    for (let i = 1; i < n - 1; i++) P.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
    P.lineTo(p[n - 1].x, p[n - 1].y);
  }
  return P;
}
// Fill slightly off, then outline. The signature look. Accepts any Path2D.
export function print(ctx, path, { fill, line = INK, lw = 4, off = 3 } = {}) {
  if (fill) { ctx.save(); ctx.translate(off, off); ctx.fillStyle = fill; ctx.fill(path); ctx.restore(); }
  if (line && lw) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(path); }
}
export const wobbly = (pts, seed = 1, amp = 1.2) => pts.map((p, i) => ({ x: p.x + amp * j(seed, i * 2), y: p.y + amp * j(seed, i * 2 + 1) }));
// A hand-drawn line through points: coloured core with an ink edge.
export function rope(ctx, pts, { color = PAPER, w = 7, line = INK, edge = 3.5, seed = 1, amp = 1.2, dash, cap = 'round' } = {}) {
  const n = pts.length, P = new Path2D(), k = pen.still ? 0 : amp * boil.amp; if (!n) return P;
  let x = pts[0].x, y = pts[0].y; if (k) { x += k * hash(seed, 0, boil.f); y += k * hash(seed, 1, boil.f); } P.moveTo(x, y); // smooth(wobbly(pts)), in one go
  for (let i = 1; i < n; i++) { let u = pts[i].x, v = pts[i].y; if (k) { u += k * hash(seed, i * 2, boil.f); v += k * hash(seed, i * 2 + 1, boil.f); } if (i > 1) P.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2); x = u; y = v; }
  P.lineTo(x, y);
  if (pen.line && line && edge && color && !dash && n > 1) { pen.line(ctx, P, pts, { color, w, line, edge, seed, amp: k }); return P; }
  ctx.lineCap = cap; ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  if (line && edge) { ctx.strokeStyle = line; ctx.lineWidth = w + edge * 2; ctx.stroke(P); }
  if (color) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(P); }
  if (dash) ctx.setLineDash([]);
  return P;
}
// Whoever wears glasses has to know where the eyes went. Everybody's are somewhere else, so they are noted down while they are drawn: [x, y, r], as the hero sees it.
let notes = null;
export function saw(ctx, x, y, r) { if (!notes) return; const m = notes.back.multiply(ctx.getTransform()), p = m.transformPoint({ x, y }); notes.E.push([p.x, p.y, r * Math.hypot(m.a, m.b)]); }
export function eyesOf(ctx, draw) { const was = notes, mine = notes = { back: ctx.getTransform().inverse(), E: [] }; try { draw(); } finally { notes = was; } return mine.E; }
export function eye(ctx, x, y, r, look = { x: 0, y: 0 }, lid = 0, white = '#fff', ink = INK) {
  saw(ctx, x, y, r);
  look ??= { x: 0, y: 0 }; // null: there is no finger to look at
  // lid: 0 open … 1 shut
  if (lid > .85) { ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.5, r * .3); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y - r * .3, r * .8, .25 * Math.PI, .75 * Math.PI); ctx.stroke(); return; }
  ctx.fillStyle = white; ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.2, r * .22);
  ctx.beginPath(); ctx.ellipse(x, y, r, r * (1 - lid), 0, 0, TAU); ctx.fill(); ctx.stroke();
  const m = Math.hypot(look.x, look.y) || 1, k = Math.min(1, m) * r * .42;
  ctx.fillStyle = '#15110d';
  ctx.beginPath(); ctx.ellipse(x + look.x / m * k, y + look.y / m * k * (1 - lid), r * .5, r * .5 * (1 - lid * .8), 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + look.x / m * k + r * .16, y + look.y / m * k - r * .18, r * .14, 0, TAU); ctx.fill();
}
// Dots of ink getting smaller: a cheap printed shadow inside a path.
export function halftone(ctx, path, x, y, r, color, { step = 9, dx = .5, dy = .8, max = .5 } = {}) {
  ctx.save(); ctx.clip(path); ctx.fillStyle = color; ctx.beginPath();
  for (let a = -r * 1.2, row = 0; a < r * 1.2; a += step * .87, row++) for (let b = -r * 1.2 + (row % 2) * step / 2; b < r * 1.2; b += step) {
    const s = clamp((b * dx + a * dy) / r + .1) * step * max;
    if (s > .4) { ctx.moveTo(x + b + s, y + a); ctx.arc(x + b, y + a, s, 0, TAU); }
  }
  ctx.fill(); ctx.restore();
}
export function squiggle(x, y, len, { waves = 4, amp = 9, rot = 0, phase = 0 } = {}) {
  const pts = [], n = waves * 6, c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i <= n; i++) { const u = (i / n - .5) * len, v = Math.sin(i / n * waves * TAU + phase) * amp; pts.push({ x: x + u * c - v * s, y: y + u * s + v * c }); }
  return pts;
}
export function checker(ctx, x, y, w, h, n, m, a, b) {
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const c = (i + k) % 2 ? a : b; if (c) { ctx.fillStyle = c; ctx.fillRect(x + i * w / n, y + k * h / m, w / n + .5, h / m + .5); } }
}
export function text(ctx, str, x, y, size, { color = INK, align = 'center', weight = 700, base = 'middle', rot = 0, outline } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = base;
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = size * .28; ctx.lineJoin = 'round'; ctx.strokeText(str, 0, 0); }
  ctx.fillStyle = color; ctx.fillText(str, 0, 0); ctx.restore();
}
export const mix = (a, b, f) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], f)).toString(16).padStart(2, '0')).join('');
};
let HAND;
// A little pointing hand: how the game shows a move without words.
export function hand(ctx, x, y, s, down = 0, fill = PAPER) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.35 - down * .1); ctx.scale(s * (1 - down * .1), s * (1 - down * .1));
  const P = HAND ??= new Path2D('M-6 2 C-8 -4 6 -5 6 2 L7 24 C12 18 20 20 20 27 C27 24 33 28 32 34 C38 33 42 38 41 44 L39 62 C36 78 8 80 0 68 L-17 46 C-22 38 -12 32 -6 40 Z');
  print(ctx, P, { fill, lw: 3.5, off: 0 });
  ctx.restore();
}
