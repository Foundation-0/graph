// The cast: cats, what cats want, yarn, angry knots, and a machine that counts.
import { TAU, clamp, hash } from '../util.js';
import { INK, PAPER, blob, boil, eye, print, rope, text } from '../ink.js';

const w = (s, i) => hash(s, i, boil.f) * boil.amp * .02;
// n: {x, y, r, color, seed, mood, squash?, hop?, tilt?}  mood: calm happy sad wow sleep grr love
export function cat(c, n, t, { look, line = INK } = {}) {
  const r = n.r, s = n.seed ?? 1, mood = n.mood ?? 'calm', br = Math.sin(t * 2 + s) * .015, sq = n.squash ?? 0, flat = mood === 'grr' ? .3 : 0, lw = clamp(r * .11, 1.6, 5), P = new Path2D(), k = i => w(s, i) * r;
  c.save(); c.translate(n.x, n.y - (n.hop ?? 0)); c.rotate((n.tilt ?? 0) + (mood === 'happy' ? Math.sin(t * 7 + s) * .06 : 0)); c.scale(1 + sq + br, 1 - sq - br);
  const twitch = (t * .7 + s * 1.7) % 5 < .15 ? .1 : 0;
  P.moveTo(-r * .98 + k(1), r * .12); P.quadraticCurveTo(-r * (1.02 + flat * .3), -r * .5, -r * (.86 + flat), -r * (1.16 - flat * 1.4 + twitch)); P.quadraticCurveTo(-r * .55, -r * (1.02 - flat), -r * .34 + k(2), -r * .76);
  P.quadraticCurveTo(0, -r * .86, r * .34 + k(3), -r * .76); P.quadraticCurveTo(r * .55, -r * (1.02 - flat), r * (.86 + flat), -r * (1.16 - flat * 1.4)); P.quadraticCurveTo(r * (1.02 + flat * .3), -r * .5, r * .98 + k(4), r * .12);
  P.bezierCurveTo(r * .98, r * .74, r * .5, r * .92 + k(5), 0, r * .92); P.bezierCurveTo(-r * .5, r * .92, -r * .98, r * .74, -r * .98 + k(1), r * .12); P.closePath();
  print(c, P, { fill: n.color, line, lw, off: clamp(r * .09, 0, 4) });
  c.save(); c.clip(P); c.fillStyle = line; c.globalAlpha *= .8; if (s % 3 === 0) for (const x of [-.2, 0, .2]) { c.beginPath(); c.moveTo((x - .06) * r, -r); c.lineTo(x * r, -r * (.42 - Math.abs(x) * .5)); c.lineTo((x + .06) * r, -r); c.fill(); } if (s % 3 === 1 && n.color === PAPER) { c.fillStyle = '#ff9ac4'; c.globalAlpha = 1; for (const [x, y, q] of [[-.75, -.5, .42], [.7, .62, .34], [.35, -.85, .3]]) { c.beginPath(); c.ellipse(x * r, y * r, q * r, q * r * .8, .5, 0, TAU); c.fill(); } } else if (s % 3 === 1) { c.fillStyle = PAPER; c.globalAlpha = 1; c.beginPath(); c.ellipse(0, r * .72, r * .52, r * .42, 0, 0, TAU); c.fill(); } if (s % 3 === 2) { c.fillStyle = PAPER; c.globalAlpha = 1; c.beginPath(); c.ellipse(r * .52, -r * .2, r * .46, r * .62, .3, 0, TAU); c.fill(); } c.restore();
  if (!flat) { c.fillStyle = '#ff9ac4'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * r * .76, -r * .92); c.lineTo(d * r * .52, -r * .74); c.lineTo(d * r * .84, -r * .5); c.fill(); } }
  // eyes: slits that find the pointer
  const L = look ? { x: (look.x - n.x) / 200, y: (look.y - n.y) / 200 } : { x: Math.sin(t * .6 + s), y: .2 }, m = Math.max(1, Math.hypot(L.x, L.y)), blink = (t * .8 + s * .7) % 4.1 < .13, er = r * (mood === 'wow' ? .31 : .25);
  c.lineCap = c.lineJoin = 'round';
  for (const d of [-1, 1]) { const x = d * r * .42, y = -r * .06; c.strokeStyle = INK; c.lineWidth = lw * .8;
    if (mood === 'sleep' || blink || mood === 'happy' || mood === 'love') { c.beginPath(); const up = mood === 'happy' || mood === 'love'; c.arc(x, y + (up ? er * .45 : -er * .3), er * .85, (up ? 1.15 : .15) * Math.PI, (up ? 1.85 : .85) * Math.PI); c.stroke(); continue; }
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, er, er * (mood === 'sad' ? .75 : 1), 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.ellipse(x + L.x / m * er * .38, y + L.y / m * er * .3, er * (mood === 'wow' ? .55 : .3), er * .68, 0, 0, TAU); c.fill();
    if (mood === 'grr') { c.beginPath(); c.moveTo(x - d * er * 1.2, y - er * .4); c.lineTo(x + d * er, y - er * 1.35); c.stroke(); } }
  c.fillStyle = INK; c.beginPath(); c.moveTo(-r * .1, r * .2); c.lineTo(r * .1, r * .2); c.lineTo(0, r * .32); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = Math.max(1.5, lw * .7); c.beginPath();
  if (mood === 'wow') c.ellipse(0, r * .55, r * .1, r * .15, 0, 0, TAU); else if (mood === 'grr') { c.fillStyle = '#fff'; c.moveTo(-r * .3, r * .42); c.lineTo(r * .3, r * .42); c.lineTo(r * .18, r * .66); c.lineTo(-r * .18, r * .66); c.closePath(); c.fill(); c.moveTo(-r * .16, r * .42); c.lineTo(-r * .1, r * .55); c.lineTo(-r * .04, r * .42); c.moveTo(r * .16, r * .42); c.lineTo(r * .1, r * .55); c.lineTo(r * .04, r * .42); }
  else if (mood === 'sad') { c.arc(0, r * .66, r * .16, 1.2 * Math.PI, 1.8 * Math.PI); } else { c.moveTo(-r * .24, r * .4); c.quadraticCurveTo(-r * .12, r * .56, 0, r * .34); c.quadraticCurveTo(r * .12, r * .56, r * .24, r * .4); } c.stroke();
  c.lineWidth = Math.max(1.2, lw * .5); c.strokeStyle = line; for (const d of [-1, 1]) for (const i of [0, 1]) { c.beginPath(); c.moveTo(d * r * .68, r * (.3 + i * .16)); c.lineTo(d * r * (1.28 - i * .05), r * (.2 + i * .3 + Math.sin(t * 3 + i + s) * .03)); c.stroke(); }
  c.restore();
}
// Fish, milk, a patch of sun: the three wishes.
export function wish(c, kind, n, t) {
  const r = n.r, sq = n.squash ?? 0, lw = clamp(r * .1, 1.6, 4.5); c.save(); c.translate(n.x, n.y - (n.hop ?? 0)); c.scale(1 + sq, 1 - sq); c.lineJoin = c.lineCap = 'round';
  if (kind === 0) { // fish, worried
    print(c, blob(0, r * .1, r * 1.02, { sy: .86, seed: 5, n: 18 }), { fill: PAPER, lw }); const W = Math.sin(t * 5) * r * .1, F = new Path2D(`M${-r * .72} ${r * .1}Q${-r * .3} ${-r * .46} ${r * .3} ${r * .04}L${r * .74} ${-r * .3 + W}Q${r * .6} ${r * .1} ${r * .74} ${r * .48 + W}L${r * .3} ${r * .16}Q${-r * .3} ${r * .62} ${-r * .72} ${r * .1}Z`);
    print(c, F, { fill: '#3f6bff', lw, off: 1 }); eye(c, -r * .32, 0, r * .17, { x: Math.sin(t * 1.7), y: -.6 }); c.strokeStyle = INK; c.lineWidth = lw * .7; c.beginPath(); c.arc(-r * .5, r * .3, r * .1, 1.1 * Math.PI, 1.9 * Math.PI); c.stroke();
  } else if (kind === 1) { // milk
    const B = new Path2D(`M${-r} ${-r * .12}Q${-r * .85} ${r * .86} ${-r * .3} ${r * .86}L${r * .3} ${r * .86}Q${r * .85} ${r * .86} ${r} ${-r * .12}Z`); print(c, B, { fill: '#ff5136', lw }); print(c, blob(0, -r * .12, r, { sy: .4, seed: 3, n: 18, amp: .012 }), { fill: PAPER, lw, off: 0 }); c.strokeStyle = '#c9bfa8'; c.lineWidth = lw * .7; c.beginPath(); c.ellipse(-r * .1, -r * .12, r * (.3 + .3 * ((t * .5) % 1)), r * .22 * (.5 + .5 * ((t * .5) % 1)), 0, 0, TAU); c.stroke();
    c.fillStyle = INK; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * r * .24, r * .42, r * .07, 0, TAU); c.fill(); } c.strokeStyle = INK; c.beginPath(); c.arc(0, r * .5, r * .12, .1 * Math.PI, .9 * Math.PI); c.stroke();
  } else { // sun
    const P = new Path2D(), N = 11; for (let i = 0; i < N * 2; i++) { const a = i / N / 2 * TAU + t * .25, q = r * (i % 2 ? .74 : 1.16); P.lineTo(Math.cos(a) * q, Math.sin(a) * q); } P.closePath(); print(c, P, { fill: '#ffe14d', lw, off: 2 }); print(c, blob(0, 0, r * .68, { seed: 2, n: 14 }), { fill: '#ffe14d', lw: lw * .7, off: 0 }); c.strokeStyle = INK; c.lineWidth = lw * .8; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * r * .25, -r * .06, r * .13, 1.1 * Math.PI, 1.9 * Math.PI); c.stroke(); } c.beginPath(); c.arc(0, r * .1, r * .24, .12 * Math.PI, .88 * Math.PI); c.stroke();
  } c.restore();
}
export const WISH = ['#3f6bff', PAPER, '#ffe14d'], FUR = ['#00b39b', '#fffdf6', '#8d6bff'];
// Yarn: a rope with a twist in it.
export function yarn(c, pts, { color = PAPER, w: W = 8, seed = 1, edge = 3.5, amp = 1.2 } = {}) { const P = rope(c, pts, { color, w: W, seed, edge, amp }); c.strokeStyle = '#15110d3a'; c.lineWidth = W * .8; c.lineCap = 'butt'; c.setLineDash([2, 7]); c.stroke(P); c.setLineDash([]); }
export function ball(c, x, y, r, { color = '#ff5fa2', roll = 0, lw = 4 } = {}) {
  const P = blob(x, y, r, { n: 16, seed: 6 }); print(c, P, { fill: color, lw, off: r * .1 }); c.save(); c.clip(P); c.translate(x, y); c.rotate(roll); c.strokeStyle = INK; c.lineWidth = Math.max(1.2, r * .1);
  c.beginPath(); for (const [a, k] of [[0, .9], [0, .45], [0, 0], [1.9, .75], [1.9, .35], [-1.2, .8]]) { const ca = Math.cos(a), sa = Math.sin(a); for (let i = -6; i <= 6; i++) { const u = i / 6 * r, v = k * r + (1 - (i / 6) ** 2) * r * -.35, px = u * ca - v * sa, py = u * sa + v * ca; i > -6 ? c.lineTo(px, py) : c.moveTo(px, py); } } c.stroke(); c.restore();
}
// Strings on a stage are drawn as yarn.
export const twine = S => (c, e) => { if (e.hidden) return true; let P = S.pts(e); if (e.grow < 1) P = P.slice(0, Math.max(2, Math.ceil(13 * e.grow))); yarn(c, P, { color: e.color, w: e.w, seed: e.seed }); return true; };
// Two gangs. Three cats with three wishes, and five friends who all hold each other.
export const FIVE = [['#ff5fa2', 3], ['#3f6bff', 12], ['#ffe14d', 21], ['#00b39b', 4], ['#8d6bff', 9]].map(([color, seed]) => ({ color, seed }));
export const drawDot = (c, n, t, look) => { if (n.side) wish(c, n.kind, n, t); else cat(c, n, t, { look }); };
// Where two strings cross, a knot sits, and it is furious. Unless it knows something: then it laughs.
export function knot(c, x, y, r, t, seed = 1, laugh = false) {
  c.save(); c.translate(x + Math.sin(t * 38 + seed) * 1.4, y + Math.cos(t * 31 + seed * 2) * 1.4); c.rotate(Math.sin(t * 5 + seed) * .16); const P = new Path2D(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, q = r * (i % 2 ? .86 : 1.24 + .1 * hash(seed, i, boil.f)); P.lineTo(Math.cos(a) * q, Math.sin(a) * q); } P.closePath(); print(c, P, { fill: '#e2263f', lw: 3.5, off: 0 });
  if (laugh) { const j = Math.abs(Math.sin(t * 13 + seed)); c.strokeStyle = c.fillStyle = INK; c.lineCap = c.lineJoin = 'round'; c.lineWidth = r * .17; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * r * .42, -r * .16, r * .24, 1.1 * Math.PI, 1.9 * Math.PI); c.stroke(); } c.beginPath(); c.moveTo(-r * .5, r * .16); c.lineTo(r * .5, r * .16); c.quadraticCurveTo(r * .4, r * (.5 + j * .34), 0, r * (.5 + j * .34)); c.quadraticCurveTo(-r * .4, r * (.5 + j * .34), -r * .5, r * .16); c.closePath(); c.fill(); c.fillStyle = '#ff9ac4'; c.beginPath(); c.ellipse(0, r * (.46 + j * .26), r * .2, r * .11, 0, 0, TAU); c.fill(); c.restore(); return; }
  for (const d of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(d * r * .36, -r * .02, r * .27, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(d * r * .3, r * .02, r * .13, 0, TAU); c.fill(); }
  c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = r * .17; c.beginPath(); c.moveTo(-r * .66, -r * .48); c.lineTo(-r * .1, -r * .16); c.moveTo(r * .66, -r * .48); c.lineTo(r * .1, -r * .16); c.moveTo(-r * .26, r * .56); c.lineTo(0, r * .42); c.lineTo(r * .26, r * .56); c.stroke(); c.restore();
}
// Two cats met on a crossing. f: 0..1
export function fight(c, x, y, f, a, b) {
  const s = f < .2 ? f / .2 : f > .75 ? (1 - f) / .25 : 1, r = 40 * s, T = Math.floor(f * 16); if (r < 2) return; c.save(); c.translate(x, y); c.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + T * .9, R = r * (1.25 + .25 * hash(i, T)); c.strokeStyle = INK; c.lineWidth = 17 * s; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(q) * R, Math.sin(q) * R); c.stroke(); c.strokeStyle = i % 2 ? a : b; c.lineWidth = 10 * s; c.stroke(); }
  c.rotate(T); print(c, blob(0, 0, r, { shape: 'cloud', seed: T, n: 40 }), { fill: PAPER, lw: 4, off: 0 }); c.rotate(-T); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 26; i++) { const q = i * 1.9 + T, R = r * .12 * (i % 6); c.lineTo(Math.cos(q) * R, Math.sin(q) * R); } c.stroke();
  for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + T * 1.7 + .5, R = r * 1.7; text(c, '*!?'[(i + T) % 3], Math.cos(q) * R, Math.sin(q) * R, 30 * s, { weight: 800, rot: q }); } c.restore();
}
// An enormous paw. x, y: the tip of its toes; it reaches in from the right (dir 1) or left (-1).
export function paw(c, x, y, len, dir, color = PAPER) {
  c.save(); c.translate(x, y); c.scale(dir, 1); const P = new Path2D(`M${len} -74 C${len * .5} -58 170 -66 92 -76 C30 -92 -2 -58 2 -36 C-14 -22 -14 14 2 24 C-2 60 36 86 92 72 C170 60 ${len * .5} 66 ${len} 74 Z`); print(c, P, { fill: color, lw: 6, off: 6 }); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(6, -34); c.lineTo(42, -28); c.moveTo(4, 22); c.lineTo(42, 20); c.stroke();
  c.fillStyle = '#ff7a3d'; for (let i = 0; i < 6; i++) { const q = 190 + i * 110; c.beginPath(); c.moveTo(q, -70); c.lineTo(q + 34, -4); c.lineTo(q + 46, -72); c.fill(); } c.restore();
}
// dots − lines + rooms = ?   Three rattling counters, and a creature that is the answer.
export class Counter {
  constructor(v) { this.v = v.slice(); this.show = v.slice(); this.kick = [0, 0, 0]; this.sum = { r: 47, x: 0, y: 0, seed: 91, shape: 'square', color: '#ff5fa2', mood: 'sleep', squash: 0, sv: 0, hop: 0 }; this.total = v[0] - v[1] + v[2]; }
  set(v) { v.forEach((x, i) => { if (x !== this.v[i]) this.kick[i] = 1; }); this.v = v.slice(); }
  update(dt) { this.show = this.show.map((s, i) => { const d = this.v[i] - s; return Math.abs(d) < .004 ? this.v[i] : s + d * Math.min(1, dt * 11); }); this.kick = this.kick.map(k => Math.max(0, k - dt * 2.4)); const s = this.sum; s.sv -= s.squash * 420 * dt; s.sv *= Math.exp(-8 * dt); s.squash = clamp(s.squash + s.sv * dt, -.4, .4); }
  draw(c, y, t, { scale = 1, alpha = 1, names = true } = {}) {
    if (alpha <= 0) return; c.save(); c.globalAlpha *= alpha; c.translate(0, y); c.scale(scale, scale); const X = [-248, -92, 64, 226];
    ['−', '+', '='].forEach((s, i) => text(c, s, (X[i] + X[i + 1]) / 2 - (i === 2 ? 4 : 0), 0, 58, { weight: 800 }));
    for (let i = 0; i < 3; i++) {
      const k = this.kick[i], x = X[i] + Math.sin(k * 30) * k * 7; c.save(); c.translate(x, 0); c.rotate(Math.sin(k * 24) * k * .07); const B = new Path2D('M-46 -37 Q0 -43 47 -38 Q51 0 46 38 Q0 42 -47 37 Q-51 0 -46 -37Z'); print(c, B, { fill: PAPER, lw: 4.5, off: 4 });
      c.save(); c.beginPath(); c.rect(-44, -35, 88, 70); c.clip(); const s = this.show[i], f = Math.floor(s); for (const d of [f, f + 1]) if (d >= 0) text(c, d, 0, 3 + (d - s) * 72, 60, { weight: 800 }); c.restore();
      c.fillStyle = INK; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 40, 0, 3, 0, TAU); c.fill(); }
      if (names) text(c, ['dots', 'lines', 'rooms'][i], 0, 57, 25, { weight: 800 }); c.restore();
    }
    c.translate(X[3], -2 - this.sum.hop); two(c, this.sum, this.total, t); c.restore();
  }
}
// The number that never moves is somebody.
export function two(c, s, n, t) {
  const r = s.r, m = s.mood; c.save(); c.scale(1 + s.squash, 1 - s.squash); c.rotate(m === 'happy' ? Math.sin(t * 6) * .05 : 0); for (const d of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(d * r * .4, r * .7); c.lineTo(d * r * .42, r * 1.12); c.lineTo(d * r * .6, r * 1.12); c.stroke(); }
  print(c, blob(0, 0, r, { shape: 'square', seed: s.seed, n: 34 }), { fill: s.color, lw: 5, off: 4 }); for (const d of [-1, 1]) eye(c, d * r * .34, -r * .5, r * (m === 'wow' ? .28 : .23), { x: Math.sin(t * .8), y: .3 }, m === 'sleep' ? 1 : m === 'calm' ? .35 : 0); text(c, n, 0, r * .4, r * 1.12, { weight: 800 }); c.restore();
}
