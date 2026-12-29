// What lies about in the sand: grains, seats, idols with one eye, crabs, an hourglass, a pit that eats.
import { TAU, clamp, hash, lerp } from '../util.js';
import { INK, blob, boil } from '../ink.js';
import { BLOOD, BONE, BRASS, COAL, VERDIGRIS, burst, gaze, gouge, relief } from './cut.js';

export const DARK = '#0d1416', DUSK = '#132023', DUNE = '#1b2c2f', OLD = '#a87b00', DIM = '#5b6f70'; // petrol, and what it does in the shade
export const TILE = [DARK, BONE, VERDIGRIS, BRASS]; // nought, one, two, three grains
export const still = f => { const a = boil.amp; boil.amp = 0; f(); boil.amp = a; };

const lozenge = (P, x, y, r) => { P.moveTo(x, y - r); P.lineTo(x + r * .74, y); P.lineTo(x, y + r); P.lineTo(x - r * .74, y); P.closePath(); return P; };
export { lozenge };
// A grain is a cut stone: one lit side, one in the shade.
export function grain(c, x, y, r, { fill = BRASS, dark = OLD, line = COAL, rot = 0 } = {}) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); const P = lozenge(new Path2D(), 0, 0, r); if (line) { c.strokeStyle = line; c.lineWidth = r * .5; c.lineJoin = 'round'; c.stroke(P); } c.fillStyle = fill; c.fill(P); c.fillStyle = dark; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .74, 0); c.lineTo(0, r); c.lineTo(r * .16, r * .06); c.closePath(); c.fill(); c.fillStyle = BONE; c.beginPath(); c.moveTo(0, -r); c.lineTo(-r * .74, 0); c.lineTo(-r * .3, -r * .06); c.closePath(); c.fill(); c.restore();
}
// A place for one grain, cut into the end of a line.
export function seat(c, x, y, r, { line = BONE, fill = COAL, k = 1 } = {}) { const P = lozenge(new Path2D(), x, y, r * k); c.fillStyle = fill; c.fill(P); c.strokeStyle = line; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke(P); }

// Signs an idol can wear, inside a circle of radius 1.
const SIGNS = [
  (P, o) => { P.moveTo(.4, 0); P.arc(0, 0, .4, 0, TAU); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; gouge(P, Math.cos(a) * .52, Math.sin(a) * .52, Math.cos(a) * .92, Math.sin(a) * .92, .13); } }, // sun
  P => { P.moveTo(.3, -.72); P.quadraticCurveTo(-.86, -.62, -.72, .2); P.quadraticCurveTo(-.42, 1.02, .62, .5); P.quadraticCurveTo(-.32, .5, -.26, -.12); P.quadraticCurveTo(-.2, -.56, .3, -.72); }, // moon
  P => { for (const y of [-.42, .02, .46]) { P.moveTo(-.78, y + .1); for (let i = 0; i < 4; i++) { P.lineTo(-.58 + i * .39, y - .16); P.lineTo(-.39 + i * .39, y + .1); } P.lineTo(.78, y + .24); for (let i = 3; i >= 0; i--) { P.lineTo(-.39 + i * .39, y + .3); P.lineTo(-.58 + i * .39, y + .04); } P.closePath(); } }, // water
  P => { P.moveTo(-.34, -.8); P.lineTo(.34, -.8); P.lineTo(.24, -.5); P.quadraticCurveTo(.86, -.1, .5, .46); P.lineTo(.26, .8); P.lineTo(-.26, .8); P.lineTo(-.5, .46); P.quadraticCurveTo(-.86, -.1, -.24, -.5); P.closePath(); }, // jar
  P => { P.moveTo(-.1, .86); P.lineTo(.1, .86); P.lineTo(.1, .16); P.lineTo(.62, .16); P.lineTo(.62, -.06); P.lineTo(.2, -.06); P.bezierCurveTo(.78, -.96, -.78, -.96, -.2, -.06); P.lineTo(-.62, -.06); P.lineTo(-.62, .16); P.lineTo(-.1, .16); P.closePath(); P.moveTo(0, -.12); P.bezierCurveTo(-.46, -.7, .46, -.7, 0, -.12); }, // the key of life
];
const signs = SIGNS.map(f => { let P; return () => { if (!P) { P = new Path2D(); f(P); } return P; }; });
export const HUE = [BRASS, BONE, VERDIGRIS, '#8fb6c4', '#e98a4b'];
export function sign(c, i, x, y, r, color = COAL) { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = color; c.fill(signs[i](), 'evenodd'); c.restore(); }
// One moment of a story: whose turn it was.
export function stamp(c, i, x, y, r, { lift = 0, dim = 0, hot = 0 } = {}) { const w = r * .92, h = r * 1.12, P = new Path2D(); P.roundRect(x - w, y - h - lift, w * 2, h * 2, r * .22); c.fillStyle = HUE[i]; c.fill(P); c.strokeStyle = hot ? BONE : COAL; c.lineWidth = hot ? 6 : 3; c.stroke(P); sign(c, i, x, y - lift, r * .74); if (dim) { c.save(); c.globalAlpha *= dim; c.fillStyle = COAL; c.fill(P); c.restore(); } }

// An idol. How full it is can be read off its eye: shut, half, wide, and then it glares.
export function idol(c, x, y, r, t, { fill = VERDIGRIS, open = .5, hot = 0, glyph, look, seed = 1, line = BONE, dark = COAL } = {}) {
  if (hot > .02) { burst(c, x, y, r * 1.16, r * (1.5 + .28 * hot + .06 * Math.sin(t * 17)), 22, { color: BLOOD, w: r * .11, rot: t * 1.1, seed, rough: .3 }); }
  const B = blob(x, y, r, { seed, n: 22, amp: .012 }); relief(c, B, { fill, line, lw: r * .12 });
  if (glyph !== undefined) { sign(c, glyph, x, y, r * .7, dark); return; }
  const P = new Path2D(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .13; gouge(P, x + Math.cos(a) * r * .74, y + Math.sin(a) * r * .74, x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95, r * .07); } c.fillStyle = dark; c.fill(P);
  gaze(c, x, y, r * .7, { open, look, t: t + seed, iris: hot > .3 ? BLOOD : BRASS, line: dark });
}

// The one who lives here. Walks sideways, on principle. r: feet at y = r. up: how high the claws are held.
export function crab(c, r, t, { face = 1, mood = 'calm', walking = false, up = 0, look, halo = BONE, color = BLOOD, pinch = 0 } = {}) {
  const w = walking ? t * 14 : 0, s = r / 68, bob = walking ? Math.abs(Math.sin(w)) * 3 : Math.sin(t * 2.3) * 1.2; c.save(); c.translate(0, r - 60 * s); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
  const legs = new Path2D(); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const f = walking ? Math.sin(w + i * 2.1 + (k > 0 ? 1 : 0)) * 6 : 0, x = k * (22 + i * 9), y = 32 - i * 5; legs.moveTo(x, y); legs.lineTo(x + k * (15 + i * 3), y + 5 - i * 3); legs.lineTo(x + k * (17 + i * 6) + f * k, 60 - Math.max(0, f) * .7); }
  const arms = new Path2D(), body = new Path2D(); body.moveTo(-47, 18 + bob); body.bezierCurveTo(-50, -10 + bob, -22, -17 + bob, 0, -17 + bob); body.bezierCurveTo(22, -17 + bob, 50, -10 + bob, 47, 18 + bob); body.bezierCurveTo(38, 43 + bob, -38, 43 + bob, -47, 18 + bob); body.closePath();
  const claw = k => { const cx = k * lerp(55, 47, up), cy = lerp(-14, -54, up) + bob + Math.sin(t * 3 + k) * 1.6 * (1 - up), P = new Path2D(), a = -TAU / 4 + k * lerp(-.25, 0, up), g = .3 + pinch * .3 + .1 * Math.sin(t * 4 + k * 2); P.moveTo(cx, cy + 5); P.arc(cx, cy, 17, a + g, a + TAU - g); P.closePath(); arms.moveTo(k * 38, 8 + bob); arms.quadraticCurveTo(k * 62, 8 + bob, cx, cy + 12); return P; }, L = claw(-1), R = claw(1), happy = mood === 'happy';
  const stalks = new Path2D(), E = [-1, 1].map(k => ({ x: k * 13, y: -36 + bob - (happy ? 4 : 0) - (mood === 'wow' ? 8 : 0) })); for (const e of E) { stalks.moveTo(e.x * .9, -12 + bob); stalks.lineTo(e.x, e.y); }
  if (halo) { c.strokeStyle = c.fillStyle = halo; c.lineWidth = 18; for (const P of [legs, arms, stalks]) c.stroke(P); c.lineWidth = 15; for (const P of [body, L, R]) c.stroke(P); for (const e of E) { c.beginPath(); c.arc(e.x, e.y, 17, 0, TAU); c.fill(); } }
  for (const P of [legs, arms, stalks]) { c.strokeStyle = INK; c.lineWidth = 12; c.stroke(P); c.strokeStyle = color; c.lineWidth = 5.5; c.stroke(P); }
  c.lineWidth = 5; c.strokeStyle = INK; c.fillStyle = color; for (const P of [L, R, body]) { c.fill(P); c.stroke(P); }
  const M = new Path2D(); for (const [x, y] of [[-30, 14], [-21, 5], [30, 14], [21, 5]]) gouge(M, x - 5, y + bob, x + 5, y + bob, 4); c.fillStyle = INK; c.fill(M);
  for (const [i, e] of E.entries()) { c.fillStyle = '#fffdf6'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(e.x, e.y, 10.5, 0, TAU); c.fill(); c.stroke(); const q = look ? Math.atan2(look.y - e.y, look.x - e.x) : null, dx = q === null ? face * 3.6 : Math.cos(q) * 4.4, dy = q === null ? 0 : Math.sin(q) * 4.4, shut = mood === 'sleep' || (t * .7 + i * .02) % 3.7 < .11; if (shut) { c.beginPath(); c.moveTo(e.x - 10, e.y); c.lineTo(e.x + 10, e.y); c.stroke(); } else { c.fillStyle = INK; c.beginPath(); c.arc(e.x + dx, e.y + dy, 4.8, 0, TAU); c.fill(); } if (mood === 'grr') { const k = i ? 1 : -1; c.beginPath(); c.moveTo(e.x + k * 12, e.y - 15); c.lineTo(e.x - k * 9, e.y - 5); c.stroke(); } }
  c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); if (happy) { c.arc(0, 14 + bob, 9, 0, Math.PI); c.closePath(); c.fillStyle = INK; c.fill(); } else if (mood === 'sad') c.arc(0, 26 + bob, 8, 1.15 * Math.PI, 1.85 * Math.PI); else if (mood === 'wow') { c.ellipse(0, 19 + bob, 5, 7, 0, 0, TAU); c.fillStyle = INK; c.fill(); } else { c.moveTo(-8, 18 + bob); c.lineTo(-4, 21 + bob); c.lineTo(0, 18 + bob); c.lineTo(4, 21 + bob); c.lineTo(8, 18 + bob); } c.stroke(); c.restore();
}

// Night over dunes. Built once per screen: nothing in it moves but the stars' patience.
let land = null;
export function dunes(c, F, t) {
  const key = [F.x, F.y, F.w, F.h].join(); if (land?.key !== key) { const R = Math.min(F.w, F.h), L = []; for (let k = 0; k < 4; k++) { const P = new Path2D(), C = new Path2D(), y0 = F.y + F.h * (.52 + k * .13), at = u => y0 + Math.sin(u * (2.1 + k * .5) + k * 2.2) * R * .1 + Math.sin(u * 5.3 + k) * R * .018; P.moveTo(F.x, F.y + F.h + 9); for (let i = 0; i <= 40; i++) P.lineTo(F.x + F.w * i / 40, at(i / 40 * F.w / R * 1.4)); P.lineTo(F.x + F.w, F.y + F.h + 9); P.closePath();
      for (let j = 1; j < 9; j++) for (let i = 0; i < 26; i++) { const u = (i + (hash(j, i, k) + 1) * .4) / 26, w = F.w / 26 * (.35 + .3 * (hash(i, j, k + 9) + 1)), q = x => at((x - F.x) / F.w * F.w / R * 1.4) + j * (9 + j * 1.6), x = F.x + F.w * u; if (hash(i, j, k + 4) > .35) continue; gouge(C, x, q(x), x + w, q(x + w), 2.3); } L.push([P, C]); }
    const S = new Path2D(); for (let i = 0; i < 46; i++) { const x = F.x + F.w * (hash(i, 1) + 1) / 2, y = F.y + F.h * .5 * (hash(i, 2) + 1) / 2, r = 4 + 5 * (hash(i, 3) + 1); gouge(S, x - r, y, x + r, y, r * .16); gouge(S, x, y - r, x, y + r, r * .16); } land = { key, L, S }; }
  c.fillStyle = '#2a4246'; c.fill(land.S); land.L.forEach(([P, C], k) => { c.fillStyle = k % 2 ? DUSK : '#101a1c'; c.fill(P); c.fillStyle = k % 2 ? DUNE : DUSK; c.fill(C); });
}

// The pit under the glass: rings of teeth, looked at from above. chew: 0..1
export function maw(c, x, y, rx, ry, t, chew = 0) {
  const k = 1 - chew * .12; c.save(); c.translate(x, y); c.scale(1, ry / rx); burst(c, 0, 0, rx * 1.1, rx * 1.34, 54, { color: DIM, w: 3.4, seed: 5, rough: .5 });
  for (const [R, n, h, col, bg, dir] of [[1.06, 30, .19, BONE, '#1c0709', 1], [.72, 22, .17, BONE, '#2b0a0c', -1], [.42, 15, .13, BONE, BLOOD, 1]]) { const q = R * rx * (dir > 0 ? k : 2 - k), P = new Path2D(); c.fillStyle = bg; c.beginPath(); c.arc(0, 0, q, 0, TAU); c.fill(); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * .05 * dir, b = a + TAU / n * .86, m = (a + b) / 2, z = q - h * rx * (1 + .12 * Math.sin(t * 3 + i)); P.moveTo(Math.cos(a) * q, Math.sin(a) * q); P.lineTo(Math.cos(m) * z, Math.sin(m) * z); P.lineTo(Math.cos(b) * q, Math.sin(b) * q); P.closePath(); } c.fillStyle = col; c.fill(P); c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, q, 0, TAU); c.stroke(); }
  c.fillStyle = COAL; c.beginPath(); c.arc(0, 0, rx * .2 * k, 0, TAU); c.fill(); c.restore();
}
