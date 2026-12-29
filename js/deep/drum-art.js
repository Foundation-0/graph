// What this world is cut out of: masks with their mouths open. Whatever is up is gold, whatever is down is violet, whoever keeps still has its eyes shut.
import { TAU, clamp, hash, lerp } from '../util.js';
import { INK, blob, boil, mix } from '../ink.js';
import { BLOOD, BONE, BRASS, COAL, burst, deepPal, gouge } from './cut.js';

export const UP = BRASS, DOWN = '#8a55f0', NIGHT = '#0a0616', SKIN = '#1e1540', DUSK = '#191132', LIFT = '#251a4c';
export const pal = deepPal('#120d24', [BRASS, DOWN, '#ff6f91', BONE, BLOOD], { shade: [DUSK, LIFT] });
const TONE = c => [0, .34, .62, .84, 1].map(f => mix(SKIN, c, f)), UPS = TONE(UP), DOWNS = TONE(DOWN);
export const tint = v => (v > 0 ? UPS : DOWNS)[Math.min(4, Math.ceil(Math.abs(v) * 4.6 - .3))] ?? SKIN; // four flat inks a side, no gradients

// A pure note, as loud as asked. Low ones carry their octave, or a phone would keep them to itself.
export function sing(g, f, vol = .2, dur = 1.2, at = 0, attack = .006) { const s = g.sound; if (!s.ok() || vol < .004) return; const low = clamp(Math.log2(420 / f) / 1.6); s.tone(f, vol, dur, at, attack); if (low > .05) { s.tone(f * 2, vol * .5 * low, dur * .8, at, attack); s.tone(f * 3, vol * .22 * low, dur * .6, at, attack); } }
// A held note made of short breaths. Call it every frame; it breathes by itself. o: anything to remember it by.
export function hum(g, o, f, vol, { every = .13, edge = 'sine' } = {}) { if (g.t < (o.next ?? 0)) return; o.next = g.t + every * g.speed; if (vol < .01 || !g.sound.ok()) return; const s = g.sound; s.tone(f, vol, every * 3.2, 0, every * .9); s.tone(f * 2.003, vol * .34, every * 3, 0, every, edge); if (f < 240) s.tone(f * 3, vol * .16, every * 3, 0, every); }

// Somebody who is singing. v: -1 far down … 0 perfectly still … 1 far up.
export function voice(c, x, y, r, v, { seed = 1, t = 0, still = Math.abs(v) < .05, rays = false, lw, edge = BONE } = {}) {
  const a = Math.min(1, Math.abs(v)), R = r * (1 + .2 * v), col = still ? COAL : tint(v), dark = !still && v > 0 && a > .3 ? COAL : BONE;
  if (rays && a > .45) burst(c, x, y, R * 1.2, R * (1.32 + .3 * a), 14, { color: v > 0 ? UP : DOWN, w: R * .05, seed, rot: seed });
  const P = blob(x, y, R, { seed, n: r < 16 ? 10 : 18 }); c.fillStyle = col; c.fill(P); c.strokeStyle = edge; c.lineWidth = lw ?? clamp(r * .1, 2, 5); c.lineJoin = 'round'; c.stroke(P); if (r < 11) return;
  c.strokeStyle = c.fillStyle = dark; c.lineWidth = Math.max(1.8, R * .085); c.lineCap = 'round'; const e = R * .36, h = R * (.1 + .13 * a), blink = still || (t * .7 + seed * 1.7) % 4 < .1; c.beginPath();
  for (const k of [-1, 1]) { const u = x + k * e, w = y - R * .2; if (blink) { c.moveTo(u - R * .17, w); c.quadraticCurveTo(u, w + R * .14, u + R * .17, w); } else { c.moveTo(u + R * .16, w); c.ellipse(u, w, R * .16, h, 0, 0, TAU); } } blink ? c.stroke() : c.fill();
  c.beginPath(); const m = y + R * .36; if (still) { c.moveTo(x - R * .14, m); c.lineTo(x + R * .14, m); c.stroke(); } else { c.ellipse(x, m, R * (v > 0 ? .2 + .06 * a : .13), R * (v > 0 ? .1 + .28 * a : .12), 0, 0, TAU); c.fill(); }
}
// Lines as single cuts, thick in the middle. add(P, a, b, w) many, fill once.
export const cutline = (P, a, b, w, bend = 0) => gouge(P, a.x, a.y, b.x, b.y, w, bend);
// A string: bone, dark, bone. As straight as the springs are.
export function string(c, pts, { w = 6, edge = 2.6, color = COAL, line = BONE, seed = 1, amp = 1 } = {}) { const P = new Path2D(), k = amp * boil.amp; pts.forEach((p, i) => { const x = p.x + k * hash(seed, i, boil.f), y = p.y + k * hash(seed, i + 40, boil.f); i ? P.lineTo(x, y) : P.moveTo(x, y); }); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = line; c.lineWidth = w + edge * 2; c.stroke(P); c.strokeStyle = color; c.lineWidth = w; c.stroke(P); }
// Circles inside circles, as Hilma af Klint would have it: each half its own colour.
export function rings(c, x, y, r, n, cols, rot = 0) { for (let i = 0; i < n; i++) { const q = r * (1 - i / n); c.fillStyle = cols[i % cols.length]; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); if (i % 2 === 0 && cols[i % cols.length + n]) { c.fillStyle = cols[i % cols.length + n]; c.beginPath(); c.arc(x, y, q, rot, rot + Math.PI); c.fill(); } } }
// A closed shape by angle, with corners as soft as p says. Everything radial can follow it.
export const oval = (W, H, p = 2) => a => { const c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** p + Math.abs(s) ** p) ** (-1 / p); return { x: c * k * W, y: s * k * H }; };
export function trace(f, { x = 0, y = 0, k = 1, n = 64 } = {}) { const P = new Path2D(); for (let i = 0; i <= n; i++) { const q = f(i / n * TAU); P[i ? 'lineTo' : 'moveTo'](x + q.x * k, y + q.y * k); } P.closePath(); return P; }
// Cuts standing all round such a shape, from k0 to k1 times its size.
export function fringe(P, f, n, k0, k1, w, { x = 0, y = 0, seed = 1, rough = .12, a0 = 0, a1 = TAU, skip } = {}) { for (let i = 0; i < n; i++) { const a = a0 + (i + .5) / n * (a1 - a0); if (skip?.(a, i)) continue; const q = f(a), e = k1 + (k1 - k0) * rough * hash(seed, i, 2); gouge(P, x + q.x * k0, y + q.y * k0, x + q.x * e, y + q.y * e, w * (1 + .25 * hash(seed, i, 3))); } return P; }
// Rows of teeth along the top and the bottom of a mouth.
export function bite(c, f, n, h, { x = 0, y = 0, k = .97, color = BONE, line = NIGHT } = {}) {
  const P = new Path2D(); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = s * (.18 + (i + .04) / n * (Math.PI - .36)), b = s * (.18 + (i + .96) / n * (Math.PI - .36)), p = f(a), q = f(b), m = f((a + b) / 2), l = h * (.75 + .25 * Math.sin((i + .5) / n * Math.PI)) * (1 + .12 * hash(i, s)); P.moveTo(x + p.x * k, y + p.y * k); P.lineTo(x + q.x * k, y + q.y * k); P.quadraticCurveTo(x + lerp(m.x, q.x, .7) * k, y + m.y * k - s * l * .7, x + m.x * k, y + m.y * k - s * l); P.quadraticCurveTo(x + lerp(m.x, p.x, .7) * k, y + m.y * k - s * l * .7, x + p.x * k, y + p.y * k); P.closePath(); }
  c.fillStyle = color; c.fill(P); c.strokeStyle = line; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(P);
}
// The one on the map: gold, and in full voice.
export function singer(c, t) {
  const o = .55 + .45 * Math.sin(t * 2.4), dy = 6 + o * 34; c.lineJoin = c.lineCap = 'round'; burst(c, 0, 0, 84, 84 + 14 * o, 28, { color: '#5b4a86', w: 5, seed: 2 }); c.fillStyle = NIGHT; c.strokeStyle = BONE; c.lineWidth = 6; const H = new Path2D(); H.rect(-46, -2, 92, dy + 24); c.fill(H); c.stroke(H); c.fillStyle = BLOOD; c.beginPath(); c.ellipse(0, 10 + dy, 27, 8 + o * 14, 0, 0, TAU); c.fill();
  const jaw = new Path2D(`M-53 ${dy}Q-54 ${dy + 38} 0 ${dy + 40}Q54 ${dy + 38} 53 ${dy}L40 ${dy + 7}H-40Z`), top = new Path2D('M-60 4V-34Q-58 -80 0 -80Q58 -80 60 -34V4Q0 -10 -60 4Z'); const T = new Path2D(); for (let i = 0; i < 4; i++) { T.moveTo(-44 + i * 22, -4); T.lineTo(-33 + i * 22, 13); T.lineTo(-22 + i * 22, -4); T.moveTo(-44 + i * 22, dy + 8); T.lineTo(-33 + i * 22, dy - 7); T.lineTo(-22 + i * 22, dy + 8); } c.fillStyle = BONE; c.fill(T); for (const P of [jaw, top]) { c.fillStyle = UP; c.fill(P); c.stroke(P); }
  for (const s of [-1, 1]) { c.fillStyle = BONE; c.strokeStyle = COAL; c.lineWidth = 5; c.beginPath(); c.ellipse(s * 28, -38, 20, 9 + 7 * o, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = COAL; c.beginPath(); c.arc(s * 28 + Math.sin(t) * 5, -38, 7, 0, TAU); c.fill(); } c.fillStyle = COAL; c.fill(new Path2D('M-5 -40L-12 -12H12L5 -40Z')); const F = new Path2D(); for (let i = -2; i <= 2; i++) gouge(F, i * 13, -73 + Math.abs(i) * 2, i * 15, -58, 5); c.fill(F);
}
// Where a button is, for ghosts that want to point at it.
export const button = (g, id) => { const b = document.getElementById(id).getBoundingClientRect(); return g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }); };

// Whoever follows you home from here: a snail which has given up its house for a gramophone. Solid, so that it reads on paper as well as in the dark.
export function snail(c, r, t, { face = 1, mood = 'calm', walking = false } = {}) {
  c.save(); c.scale(face, 1); c.lineJoin = c.lineCap = 'round'; const s = Math.sin(t * (walking ? 9 : 2.2)) * r * .05, beat = mood === 'happy' ? Math.abs(Math.sin(t * 6)) * .1 : .02 * Math.sin(t * 3), L = r * .1;
  const body = new Path2D(`M${-r * .98} ${r}Q${-r * .6} ${r * .52} ${r * .1} ${r * .6}Q${r * .52} ${r * .62} ${r * .5} ${r * .05 + s}Q${r * .52} ${-r * .26 + s} ${r * .78} ${-r * .2 + s}Q${r * 1.02} ${-r * .12 + s} ${r * .92} ${r * .24}Q${r * .9} ${r * .96} ${r * .5} ${r}Z`);
  const neck = new Path2D(`M${-r * .28} ${-r * .1}Q${-r * .32} ${-r * .58} ${-r * .02} ${-r * .66}`), horn = new Path2D(), k = 1 + beat, hx = r * .02, hy = -r * .66; // the horn: a flower that opens towards whoever listens
  const pt = (u, v) => [hx + (u * .82 - v * .57) * r * k, hy + (-u * .57 - v * .82) * r * k * .9]; horn.moveTo(...pt(-.06, -.08)); horn.quadraticCurveTo(...pt(.3, -.1), ...pt(.62, -.52)); horn.quadraticCurveTo(...pt(.94, 0), ...pt(.62, .52)); horn.quadraticCurveTo(...pt(.3, .1), ...pt(-.06, .08)); horn.closePath();
  const shell = blob(-r * .3, r * .22, r * .52, { seed: 4, n: 20, amp: .012 }), eyes = [[.68, -.52], [.96, -.46]].map(([u, v]) => [u * r, v * r + s * 1.4]), stalk = new Path2D(); eyes.forEach(([x, y], i) => { stalk.moveTo(r * (.7 + i * .12), -r * .1 + s); stalk.lineTo(x, y); });
  const all = [[body, 0], [neck, r * .16], [horn, 0], [shell, 0], [stalk, r * .08]]; c.strokeStyle = BONE; for (const [P, w] of all) { c.lineWidth = w + L * 3.2; c.stroke(P); } for (const [x, y] of eyes) { c.beginPath(); c.arc(x, y, r * .13 + L * 1.6, 0, TAU); c.fillStyle = BONE; c.fill(); } // first the light round everybody, then everybody
  const ink = (P, col, w = L) => { c.fillStyle = col; c.fill(P); c.strokeStyle = INK; c.lineWidth = w; c.stroke(P); };
  c.strokeStyle = INK; c.lineWidth = r * .16 + L; c.stroke(neck); c.strokeStyle = BRASS; c.lineWidth = r * .16 - L * .4; c.stroke(neck); c.strokeStyle = INK; c.lineWidth = r * .1; c.stroke(stalk); ink(body, '#ff6f91');
  ink(horn, BRASS); const [a, b] = pt(.63, 0); c.save(); c.translate(a, b); c.rotate(-.61); const M = new Path2D(); M.ellipse(0, 0, r * .17 * k, r * .52 * k, 0, 0, TAU); c.restore(); c.save(); c.translate(a, b); c.rotate(-.61); ink(M, '#7a1f3d'); c.restore();
  ink(shell, INK, L * .6); c.strokeStyle = '#9a7bea'; c.lineWidth = r * .045; for (const q of [.42, .33]) { c.beginPath(); c.arc(-r * .3, r * .22, r * q, t * 2, t * 2 + 4.6); c.stroke(); } c.fillStyle = BLOOD; c.beginPath(); c.arc(-r * .3, r * .22, r * .2, 0, TAU); c.fill(); c.fillStyle = BONE; c.beginPath(); c.arc(-r * .3 + Math.cos(t * 2) * r * .1, r * .22 + Math.sin(t * 2) * r * .1, r * .045, 0, TAU); c.fill();
  for (const [x, y] of eyes) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = L * .7; c.beginPath(); c.arc(x, y, r * .13, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x + r * .04, y, r * .06, 0, TAU); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = L * .7; c.beginPath(); c.arc(r * .76, r * .1 + s, r * .1, .2, 2.4); c.stroke(); c.restore();
}
