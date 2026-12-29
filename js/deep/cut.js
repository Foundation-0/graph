// The other hand that draws. Above, things are printed on paper. Down here the sheet is black and everything is cut out of it
// with a gouge: bone-white marks, thick in the middle and sharp at both ends, and one or two flat, violent colours rubbed in by hand.
import { TAU, clamp, hash } from '../util.js';
import { blob, boil, rope } from '../ink.js';

export const COAL = '#100d13', BONE = '#f4ead3', ASH = '#3b3440', SOOT = '#1b1620', SMOKE = '#292230'; // SOOT and SMOKE: the only shades for backgrounds
export const BLOOD = '#e8352b', BRASS = '#f2b705', VERDIGRIS = '#1fa58a', LAPIS = '#2b50e0', ROSE = '#ff6f91', VIOLET = '#7d3cc9', LIME = '#b9d532';
// What a world down here starts from. line: the core of a string (its edge is bone), so strings look carved: two cuts and the dark between.
export const deepPal = (ground, hues, o = {}) => ({ ground, ink: BONE, line: COAL, shade: [SOOT, SMOKE], hues, ...o });

const shake = (seed, i, k) => hash(seed, i, boil.f) * boil.amp * k;
// One cut of the gouge, from a to b: pointed, fat, pointed. Add many to one Path2D and fill once.
export function gouge(P, x0, y0, x1, y1, w, bend = 0) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend;
  P.moveTo(x0, y0); P.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); P.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0); return P;
}
// Rays round a centre, uneven like a woodcut sun. from, to: radii. gap leaves some out.
export function burst(ctx, x, y, from, to, n, { color = BONE, w = 3, rot = 0, seed = 1, rough = .25, gap = 0, a0 = 0, a1 = TAU } = {}) {
  const P = new Path2D(); for (let i = 0; i < n; i++) { if (gap && (hash(seed, i, 5) + 1) / 2 < gap) continue; const a = a0 + rot + (i + .5) / n * (a1 - a0), L = (to - from) * (1 + hash(seed, i, 2) * rough), r = from + shake(seed, i, 1.5), c = Math.cos(a), s = Math.sin(a); gouge(P, x + c * r, y + s * r, x + c * (r + L), y + s * (r + L), w * (1 + hash(seed, i, 3) * .3)); }
  ctx.fillStyle = color; ctx.fill(P);
}
// Shade a shape with parallel cuts. path: what to stay inside. r: how far to go from x, y. wave bends the rows.
export function hatch(ctx, path, x, y, r, { rot = .6, gap = 9, w = 1.8, color = BONE, wave = 0, seed = 1, from = -1, to = 1, len = 1 } = {}) {
  const P = new Path2D(), c = Math.cos(rot), s = Math.sin(rot); for (let v = r * from, i = 0; v <= r * to; v += gap, i++) { const h = Math.sqrt(Math.max(0, r * r - v * v)) * len * (1 + hash(seed, i, 4) * .12), a = -h, b = h, q = v + shake(seed, i, .8); gouge(P, x + a * c - q * s, y + a * s + q * c, x + b * c - q * s, y + b * s + q * c, w, wave * (i % 2 ? 1 : -1)); }
  ctx.save(); ctx.clip(path); ctx.fillStyle = color; ctx.fill(P); ctx.restore();
}
// A solid thing cut free of the dark: flat colour, a bone edge, and a second thinner cut just inside it. grain: hatching on the shaded side.
export function relief(ctx, path, { fill = COAL, line = BONE, lw = 4, grain, x = 0, y = 0, r = 60 } = {}) {
  ctx.fillStyle = fill; ctx.fill(path); if (grain) hatch(ctx, path, x, y, r, { from: .1, color: line, ...grain }); ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(path);
}
// Rows of scales, feathers, waves or roof tiles: arcs inside arcs, filling a rectangle.
export function scales(ctx, x, y, w, h, r, { color = ASH, lw = 3, rings = 3, drift = 0 } = {}) {
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); for (let row = 0, v = y; v < y + h + r; v += r * .5, row++) for (let u = x - r + (row % 2 ? r : 0) + drift % (2 * r); u < x + w + r; u += r * 2) for (let k = 0; k < rings; k++) { const q = r * (1 - k / rings); ctx.moveTo(u - q, v); ctx.arc(u, v, q, Math.PI, TAU); } ctx.stroke();
}
// A band of teeth, for borders and rims: triangles round a circle.
export function teeth(ctx, x, y, r, n, h, { color = BONE, rot = 0, out = 1 } = {}) { const P = new Path2D(); for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, b = a + TAU / n * .82, m = (a + b) / 2; P.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); P.lineTo(x + Math.cos(m) * (r + h * out), y + Math.sin(m) * (r + h * out)); P.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); P.closePath(); } ctx.fillStyle = color; ctx.fill(P); }
// The eye that looks out of dark things. open: 0 shut … 1 wide.
export function gaze(ctx, x, y, r, { look, open = 1, iris = BRASS, t = 0, rot = 0, line = BONE } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const h = r * .62 * clamp(open), P = new Path2D(); P.moveTo(-r, 0); P.quadraticCurveTo(0, -h * 2, r, 0); P.quadraticCurveTo(0, h * 2, -r, 0); ctx.fillStyle = open > .06 ? BONE : COAL; ctx.fill(P);
  if (open > .06) { let L = look ? { x: look.x - x, y: look.y - y } : { x: Math.sin(t * .7) * 90, y: Math.cos(t * .5) * 40 }; const m = Math.hypot(L.x, L.y) || 1, k = Math.min(1, m / 120) * r * .3; ctx.save(); ctx.clip(P); ctx.translate(L.x / m * k, L.y / m * k * .6); ctx.fillStyle = iris; ctx.beginPath(); ctx.arc(0, 0, r * .46, 0, TAU); ctx.fill(); burst(ctx, 0, 0, r * .22, r * .44, 14, { color: COAL, w: r * .03, seed: 3 }); ctx.fillStyle = COAL; ctx.beginPath(); ctx.arc(0, 0, r * .22, 0, TAU); ctx.fill(); ctx.fillStyle = BONE; ctx.beginPath(); ctx.arc(r * .1, -r * .1, r * .07, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.strokeStyle = line; ctx.lineWidth = Math.max(1.5, r * .09); ctx.lineJoin = 'round'; ctx.stroke(P); ctx.restore();
}
// A string carved into the dark: bone, coal, bone. color fills the groove.
export const groove = (ctx, pts, { color = COAL, w = 7, edge = 2.6, line = BONE, ...o } = {}) => rope(ctx, pts, { color, w, edge, line, ...o });
// Quiet scenery for whoever brings none: enormous dark shapes with a few cuts along their edges.
export function dusk(ctx, F, t, pal, seed = 1) {
  const C = pal.shade ?? [SOOT, SMOKE], R = Math.min(F.w, F.h), a = boil.amp; boil.amp = 0;
  for (let i = 0; i < 4; i++) { const x = F.x + F.w * (.5 + .52 * hash(seed, i)), y = F.y + F.h * (.5 + .52 * hash(seed, i, 7)), r = R * (.24 + .1 * (hash(seed, i, 3) + 1)), rot = t * .02 * (i % 2 ? 1 : -1); ctx.fillStyle = C[i % C.length]; ctx.fill(blob(x, y, r, { shape: ['petal', 'star', 'flower', 'egg'][(i + seed) % 4], seed: i + seed, rot, n: 44 })); burst(ctx, x, y, r * .5, r * .82, 36, { color: C[(i + 1) % C.length], w: 4, rot, seed: i }); }
  boil.amp = a;
}
