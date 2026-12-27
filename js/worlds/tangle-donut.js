// A square sheet rolls into a tube, and the tube bends into a doughnut. The picture on the sheet goes along for the ride.
// The picture is a canvas. The surface is a net of small patches; each one is drawn flat, far ones first.
import { TAU, clamp, lerp } from '../util.js';
import { INK } from '../ink.js';

export const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const mul = (A, B) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]); return o; };
export const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
// u, v in 0..1 on the sheet; roll and bend in 0..1. Units: the sheet is 1 wide. z grows away from the eye.
export function spot(u, v, roll, bend) {
  const w = lerp(1, .62, bend), h = lerp(1, 1.36, bend), a = Math.max(roll, 1e-4) * TAU, R = w / a, f = (u - .5) * a, x = R * Math.sin(f), z = R * (1 - Math.cos(f)) - R * (1 - Math.cos(a / 2)) * .5;
  if (bend < 1e-4) return [x, (v - .5) * h, z]; const b = bend * TAU, Q = h / b, p = (v - .5) * b; return [(Q + x) * Math.cos(p) - Q + Q * bend * bend, (Q + x) * Math.sin(p), z];
}
export const project = ([x, y, z], M, size) => { const X = M[0] * x + M[1] * y + M[2] * z, Y = M[3] * x + M[4] * y + M[5] * z, Z = M[6] * x + M[7] * y + M[8] * z, k = 3 / (3 + Z) * size; return { x: X * k, y: Y * k, z: Z }; };
// tex: square canvas. o: {x, y, size, roll, bend, M, slip: how far the skin has rolled through the hole, in turns, dough: colour of the back}
export function donut(c, tex, { x, y, size, roll = 1, bend = 1, M = I3, slip = 0, dough = '#d98a3d', lw = 5, nu = 20, nv = 44 }) {
  if (size < 4) return; const P = [], T = tex.width, W = nu + 1, closed = roll > .999 && bend > .999; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(project(spot(i / nu + slip, j / nv, roll, bend), M, size));
  const Q = [], front = new Uint8Array(nu * nv); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * W + i, a = P[k], b = P[k + 1], d = P[k + W], e = P[k + W + 1], s = (e.x - a.x) * (d.y - b.y) - (e.y - a.y) * (d.x - b.x), f = s > 0; front[j * nu + i] = f ? 1 : 0; if (f || !closed) Q.push({ i, j, a, b, d, e, f, z: a.z + b.z + d.z + e.z }); }
  c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round'; const sw = T / nu, sh = T / nv, wrapU = roll > .999, wrapV = bend > .999, on = (i, j) => { if (i < 0 || i >= nu) { if (!wrapU) return -1; i = (i + nu) % nu; } if (j < 0 || j >= nv) { if (!wrapV) return -1; j = (j + nv) % nv; } return front[j * nu + i]; };
  // ink wherever the surface turns away from the eye, or ends; a touch nearer than its patch, so that neighbours do not nibble at it
  for (const { i, j, a, b, d, e, f } of Q.slice()) { for (const [z, p, q] of [[on(i - 1, j), a, d], [on(i + 1, j), b, e], [on(i, j - 1), a, b], [on(i, j + 1), d, e]]) if (z === -1 || (f && !z)) Q.push({ p, q, z: (p.z + q.z) * 2 - .16 }); }
  Q.sort((p, q) => q.z - p.z); c.strokeStyle = INK;
  for (const { i, j, a, b, d, e, f, p, q } of Q) {
    if (p) { c.strokeStyle = INK; c.lineWidth = lw; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); continue; }
    if (f) { c.save(); c.transform((b.x - a.x + e.x - d.x) / 2 / sw, (b.y - a.y + e.y - d.y) / 2 / sw, (d.x - a.x + e.x - b.x) / 2 / sh, (d.y - a.y + e.y - b.y) / 2 / sh, (a.x + b.x + d.x + e.x) / 4, (a.y + b.y + d.y + e.y) / 4); const m = .7; c.drawImage(tex, Math.max(0, i * sw - m), Math.max(0, j * sh - m), sw + m * 2, sh + m * 2, -sw / 2 - m, -sh / 2 - m, sw + m * 2, sh + m * 2); c.restore(); }
    else { c.fillStyle = c.strokeStyle = dough; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(e.x, e.y); c.lineTo(d.x, d.y); c.closePath(); c.fill(); c.stroke(); }
  } c.restore();
}
// A doughnut in the hand. Left alone it turns, and its skin rolls through the hole like a smoke ring, so every side comes past and the hole is always in view.
// see: a spot {x, y} on the sheet to bring round to the front.
const wrap = (a, T) => a - T * Math.round(a / T);
export const spinner = () => ({ M: rx(-.85), v: { x: 0, y: 0 }, held: null, slip: 0, t: 0,
  update(dt, { spin = .4, roll = .07, see = null } = {}) {
    this.t += dt; if (this.held) return; this.M = mul(mul(ry(this.v.x * dt), rx(this.v.y * dt)), this.M); const k = Math.exp(-2.2 * dt); this.v.x *= k; this.v.y *= k; const M = this.M, s = M[8] < 0 ? -1 : 1, t = this.t;
    const X = .4 * Math.sin(t * .31), Y = .68 + .16 * Math.cos(t * .23), L = Math.hypot(X, Y, .75) / s, q = 1.4 * dt; this.M = mul(mul(ry((M[8] * X - M[2] * .75) / L * q), rx((M[5] * .75 - M[8] * Y) / L * q)), M); // lean back to where it looks best
    if (see) { this.slip += wrap((s > 0 ? .5 : 0) - see.x - this.slip, 1) * Math.min(1, dt * 3); this.M = mul(this.M, rz(wrap(Math.atan2(-this.M[7], -this.M[6]) - (see.y - .5) * TAU, TAU) * Math.min(1, dt * 1.6))); } else { this.slip += roll * dt; this.M = mul(this.M, rz(spin * dt)); } },
  grab(p) { this.held = p; this.v = { x: 0, y: 0 }; }, drag(p, R, dt = .016) { const dx = (p.x - this.held.x) / R, dy = (p.y - this.held.y) / R; this.held = p; this.M = mul(mul(ry(-dx), rx(dy)), this.M); this.v = { x: clamp(lerp(this.v.x, -dx / dt, .3), -9, 9), y: clamp(lerp(this.v.y, dy / dt, .3), -9, 9) }; }, drop() { this.held = null; } });
