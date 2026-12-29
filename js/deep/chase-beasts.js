// The hounds and the hare, after the margins of old hunting books: legs too long, ears too big, eyes like buttons.
// Everybody stands with their feet on 0,0 and looks to the right; a hound is about 130 long, a hare with its ears about 110 high. s scales, face turns.
import { TAU, clamp, hash, lerp } from '../util.js';
import { blob, boil } from '../ink.js';
import { BLOOD, BONE, BRASS, COAL, gouge } from './cut.js';

const tall = q => q.map(([x, y]) => [x, y < -30 ? y - 15 : y * 1.5]); // all legs
const mixP = (A, B, f) => A.map((a, i) => [lerp(a[0], B[i][0], f), lerp(a[1], B[i][1], f)]);
// A limb: a chain of joints with a thickness at each, rounded off at the end.
function limb(q, w, P = new Path2D()) {
  const n = q.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; L.push([q[i][0] - dy / l * w[i], q[i][1] + dx / l * w[i]]); R.push([q[i][0] + dy / l * w[i], q[i][1] - dx / l * w[i]]); }
  P.moveTo(...L[0]); for (let i = 1; i < n - 1; i++) P.quadraticCurveTo(...L[i], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2); P.lineTo(...L[n - 1]);
  const e = q[n - 1], d = q[n - 2], l = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1, k = w[n - 1] * 1.6; P.quadraticCurveTo(e[0] + (e[0] - d[0]) / l * k, e[1] + (e[1] - d[1]) / l * k, ...R[n - 1]);
  for (let i = n - 2; i > 0; i--) P.quadraticCurveTo(...R[i], (R[i][0] + R[i - 1][0]) / 2, (R[i][1] + R[i - 1][1]) / 2); P.lineTo(...R[0]); P.closePath(); return P;
}
// Closed smooth outline through control points.
function skin(q, P = new Path2D()) { const n = q.length, m = i => [(q[i][0] + q[(i + 1) % n][0]) / 2, (q[i][1] + q[(i + 1) % n][1]) / 2]; P.moveTo(...m(n - 1)); for (let i = 0; i < n; i++) P.quadraticCurveTo(...q[i], ...m(i)); P.closePath(); return P; }
// One body out of many parts: first every outline, then every filling.
const solid = (c, L, fill, line, lw) => { L = [L].flat(); if (line) { c.strokeStyle = line; c.lineWidth = lw * 2; for (const P of L) c.stroke(P); } c.fillStyle = fill; for (const P of L) c.fill(P); };
const cuts = (c, L, color, w = 1.7) => { const P = new Path2D(); for (const [x, y, u, v, b = 0, k = 1] of L) gouge(P, x, y, u, v, w * k, b); c.fillStyle = color; c.fill(P); };

const HB = { // back, neck, chest, belly, thigh: standing, stretched, gathered
  stand: [[-46, -52], [-34, -68], [-6, -64], [20, -72], [36, -66], [40, -46], [28, -26], [10, -30], [-12, -46], [-26, -34], [-44, -36]],
  reach: [[-50, -48], [-36, -62], [-6, -60], [24, -70], [44, -64], [48, -46], [34, -30], [12, -34], [-12, -46], [-30, -36], [-50, -36]],
  tuck: [[-36, -44], [-34, -66], [-8, -80], [20, -74], [38, -62], [40, -44], [28, -30], [10, -40], [-6, -52], [-14, -34], [-34, -30]] };
const HF = { stand: [[24, -44], [30, -24], [25, -4], [32, -1]], reach: [[32, -46], [54, -42], [76, -28], [86, -26]], tuck: [[28, -42], [26, -24], [4, -14], [-3, -8]] }; // front leg
const HH = { stand: [[-32, -46], [-20, -28], [-36, -17], [-31, -3], [-23, -1]], reach: [[-36, -46], [-50, -34], [-66, -30], [-84, -14], [-92, -12]], tuck: [[-24, -44], [-2, -34], [-6, -18], [18, -8], [26, -8]] }; // hind leg
const gait = (S, run, p) => { const e = Math.cos(p); return run > 0 ? mixP(S.stand, e > 0 ? mixP(mixP(S.reach, S.tuck, .5), S.reach, e) : mixP(mixP(S.reach, S.tuck, .5), S.tuck, -e), run) : S.stand; };

// o: run 0 standing … 1 flat out · p: where in the stride · nose: head up (-) or down (+) · open: the mouth · tongue · look: a point, in local units · mood
export function hound(c, x, y, s, t, { face = 1, run = 0, p = 0, nose = 0, open = 0, tongue = 0, wag = 0, sit = 0, fill = BLOOD, line = BONE, cut = COAL, eye = BONE, far = '#8e1a18', collar = BONE, mood = 'calm', lw = 3.4, tilt = 0 } = {}) {
  c.save(); c.translate(x, y); c.scale(face * s, s); c.rotate(tilt); c.lineJoin = c.lineCap = 'round';
  const up = run * (7 + 9 * (Math.cos(p * 2) * .5 + .5)), breath = Math.sin(t * 3) * .8 * boil.amp * (1 - run);
  c.translate(0, -up); if (sit) { c.translate(-8 * sit, 0); }
  // legs on the far side first
  const farL = [limb(tall(gait(HF, run, p - .7)).map(([a, b]) => [a + 8 * (1 - run), b]), [9, 4.4, 2.8, 2.6])]; if (!sit) farL.push(limb(tall(gait(HH, run, p - .7)).map(([a, b]) => [a + 10 * (1 - run), b]), [13, 6.6, 3.3, 2.8, 2.6])); solid(c, farL, far, line, lw);
  let B = tall(gait(HB, run, p)); if (sit) B = mixP(B, [[-44, -14], [-46, -46], [-20, -72], [14, -91], [36, -87], [42, -62], [30, -36], [14, -26], [2, -10], [-14, -2], [-40, -2]], sit);
  const hip = B[0], w = Math.sin(t * 13) * wag, tail = run > .5 ? [[hip[0] - 22, hip[1] - 13], [hip[0] - 46, hip[1] - 7], [hip[0] - 68, hip[1] - 24]] : [[hip[0] - 15, hip[1] - 6 + w * 6], [hip[0] - 31, hip[1] - 24 + w * 9], [hip[0] - 24 + w * 5, hip[1] - 52 + w * 6]];
  const nk = B[3], k = clamp(run), ang = nose + lerp(-.05, .12, k), hx = nk[0] + lerp(34, 44, k) + nose * -6, hy = nk[1] + lerp(-26, -8, k) + nose * 24; // the neck, and where the head goes
  const body = [limb([[hip[0] + 6, hip[1]], ...tail], [5, 3.4, 2.4, 1]), skin(B.map(([a, b], i) => [a, b - (i > 6 && i < 9 ? breath : 0)])), limb(tall(gait(HF, run, p)), [10, 4.8, 3, 2.8]), sit ? limb([[-28, -26], [-6, -26], [-20, -6], [6, -3]], [14, 9, 4, 3]) : limb(tall(gait(HH, run, p)), [14, 7.4, 3.6, 3, 2.8]), limb([[nk[0] - 2, nk[1] + 10], [(nk[0] + hx) / 2, (nk[1] + hy) / 2 + 2], [hx, hy]], [15, 11, 8.5])];
  solid(c, body, fill, line, lw);
  // woodcut: ribs, thigh, neck
  const m = (i, dx, dy) => [B[i][0] + dx, B[i][1] + dy], ribs = []; for (let i = 0; i < 6; i++) { const f = i / 5, a = lerp(-6, 26, f), top = lerp(B[2][1], B[3][1], f) + 13; ribs.push([a, top, a + 5, top + 14 + 9 * Math.sin(f * 3), 3, 1]); } for (let i = 0; i < 4; i++) ribs.push([B[0][0] + 6 + i * 6, B[1][1] + 13 + i * 1.5, B[0][0] + 12 + i * 6, B[1][1] + 27 + i * 2.5, 3, .95]); for (let i = 0; i < 3; i++) ribs.push([nk[0] + 7 + i * 6, nk[1] + 1 - i * 5, nk[0] + 12 + i * 5, nk[1] + 11 - i * 6, 1, .8]); cuts(c, ribs, cut, 1.9);
  // the head
  c.translate(hx, hy); c.rotate(ang); const O = clamp(open), jaw = new Path2D(); c.save(); c.translate(2, 5); c.rotate(O * .62); jaw.moveTo(-6, -3); jaw.quadraticCurveTo(8, 9, 31, 1); jaw.quadraticCurveTo(33, -3, 28, -4); jaw.lineTo(-4, -8); jaw.closePath(); solid(c, jaw, fill, line, lw); if (O > .1) cuts(c, [[10, -3, 11, -9], [16, -3.4, 17, -9], [22, -3.6, 23, -10]], BONE, 1.6); c.restore();
  if (tongue) { const q = Math.sin(t * 9) * 3, T = limb([[12, 5], [24, 12 + q * .4], [26, 24 + tongue * 9 + q]], [4, 5, 4.4]); solid(c, T, '#ff6f91', COAL, 1.5); }
  const H = new Path2D(); H.moveTo(-11, 2); H.quadraticCurveTo(-13, -13, 2, -13.5); H.quadraticCurveTo(10, -13, 15, -8); H.quadraticCurveTo(26, -7, 37, -4.5); H.quadraticCurveTo(41, -1, 36, 2.5); H.quadraticCurveTo(20, 5, 8, 8); H.quadraticCurveTo(-4, 11, -11, 2); H.closePath(); solid(c, H, fill, line, lw);
  c.fillStyle = cut; c.beginPath(); c.ellipse(36.5, -2.6, 3.8, 3, 0, 0, TAU); c.fill(); cuts(c, [[12, 5, 33, 1.4, 1.5]], cut, 1.3); if (O > .1) cuts(c, [[17, 3.6, 17.6, 9.5], [24, 2.6, 24.6, 9]], BONE, 1.7);
  const E = mood === 'grr' ? .55 : 1; c.fillStyle = eye; c.beginPath(); if (mood === 'sleep') { cuts(c, [[2, -5, 10, -5, 2]], cut, 1.4); } else { c.ellipse(6.5, -6, 4.6, 4.6 * E, 0, 0, TAU); c.fill(); c.fillStyle = eye === BONE || eye === BRASS ? COAL : BONE; c.beginPath(); c.arc(8 + Math.sin(t * .8) * .6, -6, 2, 0, TAU); c.fill(); if (mood === 'grr') cuts(c, [[0, -13, 13, -7, 0]], cut, 1.8); }
  const f = run * .9 + Math.sin(t * (run ? 17 : 2.1)) * .06, ear = limb([[-3, -9], [-10 - f * 8, -3 - f * 9], [-11 - f * 20, 12 - f * 20]], [3.6, 6.5, 3.4]); solid(c, ear, far, line, lw * .8);
  c.restore();
  // the collar goes over the neck, in the hound's own frame
  if (collar) { c.save(); c.translate(x, y); c.scale(face * s, s); c.rotate(tilt); c.translate(-8 * sit, -up); const a = [lerp(nk[0], hx, .46), lerp(nk[1], hy, .46) + 5], d = Math.atan2(hy - nk[1], hx - nk[0]) + TAU / 4, r = 11.5; c.lineCap = 'butt'; c.strokeStyle = COAL; c.lineWidth = 7.5; c.beginPath(); c.moveTo(a[0] - Math.cos(d) * r, a[1] - Math.sin(d) * r); c.lineTo(a[0] + Math.cos(d) * r, a[1] + Math.sin(d) * r); c.stroke(); c.strokeStyle = collar; c.lineWidth = 4; c.stroke(new Path2D(`M${a[0] - Math.cos(d) * r} ${a[1] - Math.sin(d) * r}L${a[0] + Math.cos(d) * r} ${a[1] + Math.sin(d) * r}`)); c.restore(); }
}

const RB = { sit: [[-30, -14], [-32, -38], [-10, -56], [12, -54], [24, -46], [28, -30], [20, -10], [4, -4], [-20, -2]], reach: [[-46, -20], [-40, -38], [-10, -46], [18, -44], [34, -38], [36, -26], [18, -18], [-8, -16], [-34, -14]], tuck: [[-24, -18], [-26, -46], [-4, -66], [16, -58], [28, -44], [28, -28], [14, -20], [2, -26], [-12, -14]] };
const RF = { sit: [[18, -26], [22, -12], [20, -2], [28, -1]], reach: [[24, -28], [44, -28], [62, -18], [68, -17]], tuck: [[18, -28], [16, -14], [0, -6], [-6, -3]] };
const RH = { sit: [[-14, -22], [4, -18], [-20, -4], [14, -2]], reach: [[-30, -28], [-48, -22], [-64, -14], [-92, -4]], tuck: [[-14, -26], [6, -22], [-2, -10], [26, -4]] };
const gait3 = (S, run, p) => { const e = Math.cos(p), M = mixP(S.reach, S.tuck, .5); return run > 0 ? mixP(S.sit, mixP(M, e > 0 ? S.reach : S.tuck, Math.abs(e)), run) : S.sit; };
// ears: -1 laid flat … 1 bolt upright. turn: which way the ears listen.
export function hare(c, x, y, s, t, { face = 1, run = 0, p = 0, ears = 1, turn = 0, fill = BONE, line = COAL, halo, cut = COAL, lw = 3.2, mood = 'calm', eye = COAL, blush = '#ff6f91', tilt = 0, up = true } = {}) {
  c.save(); c.translate(x, y); c.scale(face * s, s); c.rotate(tilt); c.lineJoin = c.lineCap = 'round'; const hopUp = run * (6 + 14 * Math.max(0, Math.cos(p))), nib = Math.sin(t * 11) * .5 * (1 - run); if (up) c.translate(0, -hopUp);
  const B = gait3(RB, run, p), n = B[4], hx = n[0] + lerp(8, 16, run), hy = n[1] - lerp(18, 8, run), e = clamp(ears, -1, 1), tw = (i, k) => Math.sin(t * (2.3 + i) + i * 2) * .05 + (((t * .43 + i * .5) % 1) < .06 ? .16 * k : 0), F = [], P = [];
  const ear = (O, a, L, w) => { const ux = Math.cos(a), uy = Math.sin(a), b = .16 * L * (e < 0 ? 1 : -.5); O.push(limb([[hx - 5, hy - 8], [hx - 5 + ux * L * .3 - uy * b * .5, hy - 8 + uy * L * .3 + ux * b * .5], [hx - 5 + ux * L * .72 - uy * b, hy - 8 + uy * L * .72 + ux * b], [hx - 5 + ux * L, hy - 8 + uy * L]], [3.5, w, w * .9, 1.6])); return [ux, uy, L, b]; };
  const A = lerp(-2.98, -1.62, (e + 1) / 2) + turn * .3; ear(F, A + .3 + tw(1, 1), 68, 8); F.push(limb(gait3(RF, run, p - .6).map(([a, b]) => [a + 6 * (1 - run), b]), [6, 4, 3, 2.6]), limb(gait3(RH, run, p - .5).map(([a, b]) => [a + 7 * (1 - run), b]), [12, 8, 4, 3.6]));
  P.push(limb([[n[0] - 6, n[1] + 6], [hx, hy]], [13, 11]), skin(B), limb(gait3(RF, run, p), [7, 4.2, 3.2, 2.8]), limb(gait3(RH, run, p), [15, 10, 4.6, 3.8]), blob(B[0][0] - 5, B[0][1] - 12, 9, { n: 9, seed: 4, amp: .08 })); const E1 = ear(P, A + tw(2, -1), 74, 9);
  const H = new Path2D(); H.moveTo(hx - 13, hy + 1); H.quadraticCurveTo(hx - 13, hy - 14, hx + 2, hy - 13); H.quadraticCurveTo(hx + 14, hy - 11, hx + 20, hy + 1 + nib); H.quadraticCurveTo(hx + 20, hy + 8 + nib, hx + 10, hy + 9.5); H.quadraticCurveTo(hx - 10, hy + 13, hx - 13, hy + 1); H.closePath(); P.push(H);
  if (halo) { c.strokeStyle = halo; c.lineWidth = lw * 2 + 7; for (const Q of [...F, ...P]) c.stroke(Q); }
  solid(c, F, fill, line, lw); solid(c, P, fill, line, lw);
  const [ux, uy, L, b] = E1, ex = hx - 5, ey = hy - 8, q = f => [ex + ux * L * f - uy * b * Math.sin(f * 2.4), ey + uy * L * f + ux * b * Math.sin(f * 2.4)]; { const a = q(.2), z = q(.9); cuts(c, [[...a, ...z, b * .35]], blush, 3.4); }
  const fur = []; for (let i = 0; i < 4; i++) fur.push([lerp(B[1][0], B[3][0], i / 3) + 8, lerp(B[2][1], B[3][1], i / 3) + 11 + Math.abs(i - 1.2) * 3, lerp(B[1][0], B[3][0], i / 3) + 4, lerp(B[2][1], B[3][1], i / 3) + 23 + Math.abs(i - 1.2) * 3, 2]); fur.push([B[0][0] + 8, B[0][1] - 4, B[0][0] + 20, B[0][1] - 8, 2], [B[5][0] - 12, B[5][1] - 1, B[5][0] - 6, B[5][1] + 9, 1]); cuts(c, fur, cut, 1.6);
  // an eye on the side of the head, because everything comes from behind
  if (mood === 'dizzy') cuts(c, [[hx - 3, hy - 7, hx + 7, hy + 2], [hx + 7, hy - 7, hx - 3, hy + 2]], cut, 2); else if (mood === 'happy' || mood === 'sleep') cuts(c, [[hx - 4, hy - 2, hx + 7, hy - 2, mood === 'sleep' ? 5 : -7]], cut, 1.8); else { const R = mood === 'wow' ? 6.4 : 5; c.fillStyle = COAL; c.beginPath(); c.arc(hx + 1.5, hy - 2.5, R, 0, TAU); c.fill(); c.fillStyle = BONE; c.beginPath(); c.arc(hx + 3.2, hy - 4.4, R * .34, 0, TAU); c.fill(); if (mood === 'wow') { c.strokeStyle = BONE; c.lineWidth = 1.4; c.beginPath(); c.arc(hx + 1.5, hy - 2.5, R - 1.4, 0, TAU); c.stroke(); } }
  c.fillStyle = blush; c.beginPath(); c.ellipse(hx + 19, hy + 1 + nib, 2.6, 2.2, 0, 0, TAU); c.fill(); cuts(c, [[hx + 13, hy + 4, hx + 29, hy + 1 + nib * 2], [hx + 13, hy + 5.5, hx + 28, hy + 7 + nib * 2]], cut, .8);
  c.restore();
}
// A print of the hare: two long, two short. And of the hound.
export function paw(P, x, y, r, rot = 0) { const c = Math.cos(rot), s = Math.sin(rot), at = (u, v, q) => { const X = x + (u * c - v * s) * r, Y = y + (u * s + v * c) * r; P.moveTo(X + q * r, Y); P.arc(X, Y, q * r, 0, TAU); }; at(-.3, 0, .36); at(-.42, .24, .27); at(-.42, -.24, .27); for (const [u, v] of [[.12, -.66], [.52, -.26], [.52, .26], [.12, .66]]) at(u, v, .23); return P; }
export function pads(P, x, y, r, rot = 0) { const c = Math.cos(rot), s = Math.sin(rot); for (const [u, v, L] of [[.3, -.34, .8], [.3, .34, .8], [-.5, -.12, .4], [-.95, .1, .4]]) { const a = [x + (u * c - v * s) * r, y + (u * s + v * c) * r]; gouge(P, a[0] - c * L * r * .5, a[1] - s * L * r * .5, a[0] + c * L * r * .5, a[1] + s * L * r * .5, r * .3); } return P; }
