// An oil lamp, and a house full of them. Touch one and it changes its mind, and so does everybody it holds.
import { INK, blob, boil, rope } from '../ink.js';
import { hero } from '../critter.js';
import { TAU, clamp, ease, hash, lerp } from '../util.js';
import * as M from './lamps-maths.js';
import { BONE, BRASS, COAL, VERDIGRIS, burst, gaze, groove } from './cut.js';

export const DUST = '#8a7c6e'; // smoke, and keys nobody has turned
const GLASS = new Path2D('M-.5 .74C-.98 .42 -1 -.3 -.6 -.68C-.34 -.92 .34 -.92 .6 -.68C1 -.3 .98 .42 .5 .74Z'), CAP = new Path2D('M-.5 -.76L-.3 -1.02H.3L.5 -.76Z'), FOOT = new Path2D('M-.56 .74H.56L.68 1.08H-.68Z'), FLAME = new Path2D('M0 -.62C.12 -.3 .4 -.12 .34 .2C.3 .5 -.3 .5 -.34 .2C-.38 -.02 -.1 -.18 0 -.62Z'), SHINE = new Path2D('M-.62 .2Q-.78 -.2 -.44 -.52Q-.6 -.16 -.62 .2ZM-.42 .42Q-.5 .3 -.5 .16Q-.4 .28 -.42 .42Z');
const KEY = new Path2D('M-.12 0V.26C-.5 .1 -1 .2 -.96 .58C-.92 .96 -.36 .94 0 .6C.36 .94 .92 .96 .96 .58C1 .2 .5 .1 .12 .26V0Z');
// A thread of smoke: one long cut that thins out and never keeps still.
export function smoke(c, x, y, h, t, seed = 1, { w = 3.4, color = DUST } = {}) {
  const L = [], R = [], n = 9; for (let i = 0; i <= n; i++) { const f = i / n, u = x + Math.sin(f * 7 - t * 1.6 + seed * 2.1) * h * .17 * f + Math.sin(t * .5 + seed) * h * .16 * f * f, v = y - f * h, k = w * (1 - f) * (.55 + .45 * Math.sin(f * 9 + seed)); L.push([u - k, v]); R.unshift([u + k, v]); }
  const P = new Path2D(); [...L, ...R].forEach(([a, b], i) => i ? P.lineTo(a, b) : P.moveTo(a, b)); P.closePath(); c.fillStyle = color; c.fill(P);
}
// glow: 0 out … 1 lit. flare: just lit, or part of a feast. key: 0 … 1 turned. eye: 0 … 1 somebody watches from inside.
export function lamp(c, x, y, r, t, { glow = 0, flare = 0, key = null, eye = 0, seed = 1, rays = 24, squash = 0, look, plume = 0, soot = true, line = BONE, reach = 1 } = {}) {
  c.save(); c.translate(x, y);
  if (glow > .04) { const k = clamp(glow, 0, 1.3), far = r * (1.36 + (.82 + flare * .9) * k * reach); burst(c, 0, 0, r * 1.3, far, rays, { color: BRASS, w: r * .1, rough: .34, seed, rot: t * .05 }); }
  else if (soot) smoke(c, 0, -r * 1.05, r * (1.15 + plume * 1.3), t, seed, { w: r * (.075 + plume * .12) });
  c.scale(r * (1 + squash), r * (1 - squash)); c.lineJoin = c.lineCap = 'round'; const lw = .12, ink = P => { c.strokeStyle = line; c.lineWidth = lw; c.stroke(P); };
  if (key !== null) { const k = clamp(key, 0, 1.2), on = key > .5; c.save(); c.translate(0, 1.04); c.scale(lerp(.3, 1.12, k), lerp(.82, 1.02, k)); c.strokeStyle = COAL; c.lineWidth = .34; c.stroke(KEY); c.fillStyle = on ? BONE : COAL; c.fill(KEY); if (on) { c.fillStyle = COAL; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * .6 + .17, .54); c.arc(s * .6, .54, .17, 0, TAU); } c.fill(); } c.restore(); if (!on) { c.strokeStyle = DUST; c.lineWidth = .1; c.beginPath(); c.moveTo(0, 1.1); c.lineTo(0, 1.72); c.stroke(); } } // edge on: nobody has turned it. Wings out: somebody has
  c.beginPath(); c.arc(0, -1.16, .2, 0, TAU); c.strokeStyle = COAL; c.lineWidth = .3; c.stroke(); c.strokeStyle = line; c.lineWidth = lw; c.stroke();
  c.fillStyle = COAL; c.strokeStyle = COAL; c.lineWidth = .3; c.stroke(GLASS); c.stroke(FOOT); c.fill(GLASS); if (glow > .02) { c.save(); c.clip(GLASS); c.fillStyle = BRASS; c.beginPath(); c.arc(0, .1, 1.25 * clamp(glow), 0, TAU); c.fill(); c.restore(); } ink(GLASS);
  c.fillStyle = COAL; for (const P of [CAP, FOOT]) { c.fill(P); ink(P); } c.strokeStyle = line; c.lineWidth = .07; c.beginPath(); c.moveTo(-.36, .91); c.lineTo(.36, .91); c.stroke();
  if (eye > .02) { c.save(); c.scale(1 / r, 1 / r); gaze(c, 0, 0, r * .66, { open: eye, t, look, iris: glow > .5 ? COAL : VERDIGRIS, line: glow > .5 ? COAL : BONE }); c.restore(); }
  else if (glow > .3) { const f = 1 + .07 * Math.sin(t * 9 + seed) * boil.amp; c.save(); c.translate(0, .36); c.scale(1, f); c.translate(0, -.26); c.rotate(.05 * Math.sin(t * 5 + seed * 3)); c.fillStyle = COAL; c.fill(FLAME); c.translate(0, .13); c.scale(.46, .5); c.fillStyle = BONE; c.fill(FLAME); c.restore(); }
  else { c.fillStyle = line; c.fill(SHINE); c.strokeStyle = DUST; c.lineWidth = .1; c.beginPath(); c.moveTo(0, .66); c.lineTo(.02, .36); c.stroke(); }
  c.restore();
}

// Every board in this world. nodes that are lamps, the keys that have been turned, and who is lit.
//   H.start: who was lit before anybody came (bits). H.K: keys turned (bits). Light is only ever start + reach · K, so nothing can go out of step.
export function house(g, S, { start = 0n, only = () => true, onTouch, keys = true, face } = {}) {
  const H = { start, K: 0n, R: [], N: [], keys, touches: 0, flight: 0 }; S.opts.move = S.opts.link; S.phys.spring = 0;
  H.wire = () => { H.N = S.nodes.filter(only); const ix = new Map(H.N.map((n, i) => [n, i])); H.G = { n: H.N.length, edges: S.edges.filter(e => ix.has(e.a) && ix.has(e.b)).map(e => [ix.get(e.a), ix.get(e.b)]) }; H.R = M.reach(H.G); H.all = (1n << BigInt(H.N.length)) - 1n; H.ix = ix; };
  H.now = () => H.start ^ M.light(H.R, H.K); H.lit = () => M.weight(H.now()); H.turned = () => M.weight(H.K); H.set = x => H.N.filter((_, i) => x >> BigInt(i) & 1n); H.bits = L => L.reduce((s, n) => s | 1n << BigInt(H.ix.get(n)), 0n);
  const show = (n, on) => { if (n.show === on) return; n.show = on; if (on) { n.flare = 1; } else n.plume = 1; };
  H.settle = () => { const x = H.now(); H.N.forEach((n, i) => show(n, Number(x >> BigInt(i) & 1n))); }; // put every lamp right, at once
  // One touch. Spark by spark: first the lamp itself, then a light runs along each line and the others follow.
  H.touch = (n, { quiet = false, gap = .1 } = {}) => {
    const i = H.ix.get(n); if (i === undefined) return; H.K ^= 1n << BigInt(i); const x = H.now(), on = j => Number(x >> BigInt(j) & 1n); H.touches++; S.boop(n, 1.1); show(n, on(i)); g.sound.tick(); g.sound.note(on(i) ? 5 : 1, .24);
    const L = S.around(n).filter(e => H.ix.has(e.a) && H.ix.has(e.b)); H.flight++;
    L.forEach((e, k) => { const m = S.other(e, n), j = H.ix.get(m); e.runs = [...(e.runs ?? []).filter(q => q.f < 1), { f: 0, from: n }]; const q = e.runs[e.runs.length - 1]; g.tween(q, { f: 1 }, gap + .06, ease.linear).then(() => { show(m, Number(H.now() >> BigInt(j) & 1n)); S.boop(m, .6); }); g.sound.note((on(j) ? 7 : 0) + k, .15, gap + .02 + k * .035); });
    g.after(gap + .1, () => { H.flight--; if (!quiet) onTouch?.(n); });
  };
  H.wipe = () => { H.K = 0n; H.settle(); };
  H.blaze = () => H.N.forEach((n, i) => g.after(i * .035, () => { n.flare = 1.6; S.boop(n, 1.2); }));
  // What to touch next, from here. some: at least one key must stay turned.
  H.todo = (want = H.all, some) => { const w = M.nearest(H.R, want ^ H.start, H.K, some); return w === null ? null : H.set(w ^ H.K); };
  H.ghost = (want, some) => (H.todo(want, some) ?? []).slice(0, 3).map(n => ({ from: { get x() { return n.x; }, get y() { return n.y - n.r * .2; } } }));
  H.update = dt => { for (const n of H.N) { n.glow = (n.glow ?? 0) + ((n.show ?? 0) - (n.glow ?? 0)) * (1 - Math.exp(-dt * 17)); n.flare = Math.max(0, (n.flare ?? 0) * Math.exp(-dt * 4.2) - dt * .05); n.plume = Math.max(0, (n.plume ?? 0) - dt * .9); const k = Number(H.K >> BigInt(H.ix.get(n)) & 1n); n.key = (n.key ?? 0) + (k - (n.key ?? 0)) * (1 - Math.exp(-dt * 16)); } };
  S.on.tap = n => { S.sel = null; if (H.ix.has(n)) H.touch(n); };
  S.on.drawEdge = (c, e) => { const P = S.pts(e); c.save(); if (e.alpha !== undefined) c.globalAlpha *= e.alpha; groove(c, P, { color: e.color ?? COAL, w: e.w ?? 6, edge: e.edge ?? 2.8, seed: e.seed, line: e.line ?? BONE }); for (const q of e.runs ?? []) if (q.f < 1) { const a = clamp(q.f - .28), b = clamp(q.f + .12); rope(c, Array.from({ length: 5 }, (_, i) => S.at(e, lerp(a, b, i / 4), q.from)), { color: BRASS, w: 8, edge: 0, line: null }); } c.restore(); return true; };
  S.on.drawNode = (c, n) => { if (face?.(c, n) === true) return true; if (!H.ix.has(n)) return; const sh = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0, k = n.pop !== undefined && n.pop < 1 ? ease.back(n.pop) : 1; lamp(c, n.x + sh, n.y - n.hop, Math.max(.1, n.r * k), g.t, { glow: n.glow, flare: n.flare, key: H.keys ? n.key ?? 0 : null, eye: n.eye ?? 0, seed: n.seed, squash: n.squash, plume: n.plume, look: n.look ?? g.pointer, soot: n.soot !== false, reach: n.reach ?? 1 }); return true; };
  H.wire(); H.N.forEach((n, i) => { n.show = Number(start >> BigInt(i) & 1n); n.glow = n.show; n.key = 0; }); return H;
}

// The night watchman: our dot, with a pole that is always long enough. to: what it is reaching for, f: how far it has got.
export function watchman(c, g, x, y, r, t, { to, f = 0, walking = false, step = 0, face = 1, mood = 'calm', lit = 1 } = {}) {
  const hx = x + face * r * .9, hy = y + r * .1, rest = { x: hx + face * r * .8, y: y - r * 3.1 }, tip = to ? { x: lerp(rest.x, to.x, f), y: lerp(rest.y, to.y, f) } : rest, d = Math.hypot(tip.x - hx, tip.y - hy) || 1, bx = hx - (tip.x - hx) / d * r * .8, by = hy - (tip.y - hy) / d * r * .8;
  const P = new Path2D(); P.moveTo(bx, by); P.lineTo(tip.x, tip.y); c.lineCap = 'round'; c.strokeStyle = BONE; c.lineWidth = r * .24; c.stroke(P); c.strokeStyle = COAL; c.lineWidth = r * .09; c.stroke(P);
  hero(c, x, y, r, t, { walking, step, face, mood, look: to && f > .3 ? to : g.pointer, gifts: g.gifts });
  c.strokeStyle = INK; c.fillStyle = BONE; c.lineWidth = r * .1; c.fill(blob(hx, hy, r * .2, { n: 9 })); c.stroke(blob(hx, hy, r * .2, { n: 9 }));
  if (lit) { burst(c, tip.x, tip.y, r * .26, r * .7, 11, { color: BRASS, w: r * .07, seed: 6, rot: t * .4 }); c.fillStyle = BRASS; c.strokeStyle = BONE; c.lineWidth = r * .08; const B = blob(tip.x, tip.y, r * .22, { n: 9, seed: 2 }); c.fill(B); c.stroke(B); }
}
// A moth, seen from above or from the side. flap: 0 … 1 how folded.
export function moth(c, x, y, r, t, { rot = 0, seed = 1, color = BONE, eye = COAL, speed = 17, line } = {}) {
  const f = .45 + .55 * Math.abs(Math.sin(t * speed + seed)); c.save(); c.translate(x, y); c.rotate(rot); c.scale(r, r); for (const s of [-1, 1]) { c.save(); c.scale(s * f, 1); const W = new Path2D('M.06 -.1C.4 -.95 1.1 -.9 1.05 -.5C1 -.1 .6 .06 .4 .1C.9 .2 .74 .86 .42 .8C.2 .76 .06 .4 .06 .2Z'); c.fillStyle = color; c.fill(W); if (line) { c.strokeStyle = line; c.lineWidth = .1; c.stroke(W); } c.fillStyle = eye; c.beginPath(); c.arc(.68, -.44, .15, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = color; c.beginPath(); c.ellipse(0, .08, .13, .5, 0, 0, TAU); c.fill(); c.strokeStyle = color; c.lineWidth = .06; c.beginPath(); c.moveTo(0, -.3); c.quadraticCurveTo(-.1, -.66, -.34, -.72); c.moveTo(0, -.3); c.quadraticCurveTo(.1, -.66, .34, -.72); c.stroke(); c.restore();
}
// Moths know where the light is before anybody tells them. lamps(): what is lit now. They circle it; in the dark they wander.
export function swarm(g, n, lamps, seed = 1) {
  const L = Array.from({ length: n }, (_, i) => ({ x: g.full.x + g.full.w * (hash(i, seed) + 1) / 2, y: g.full.y + g.full.h * (hash(i, seed, 3) + 1) / 2, vx: 0, vy: 0, r: 8 + 5 * (hash(i, seed, 5) + 1) / 2, i }));
  return {
    update(dt) { const A = lamps(), t = g.t; for (const m of L) { const a = A.length ? A[m.i % A.length] : null, w = t * (1.3 + (m.i % 3) * .35) * (m.i % 2 ? 1 : -1) + m.i * 2.4, q = a ? { x: a.x + Math.cos(w) * (a.r * 1.75 + m.i % 4 * 9), y: a.y + Math.sin(w * 1.13) * (a.r * 1.7 + m.i % 3 * 9) } : { x: Math.cos(t * .21 + m.i * 1.7) * g.hw * .9, y: Math.sin(t * .27 + m.i * 2.9) * g.hh * .8 }, k = a ? 26 : 3; m.vx += ((q.x - m.x) * k + hash(m.i, Math.floor(t * 9)) * 900) * dt; m.vy += ((q.y - m.y) * k + hash(m.i, Math.floor(t * 9), 2) * 900) * dt; const d = Math.exp(-4.2 * dt); m.vx *= d; m.vy *= d; m.x += m.vx * dt; m.y += m.vy * dt; } },
    draw(c, t) { for (const m of L) moth(c, m.x, m.y, m.r, t, { rot: Math.atan2(m.vy, m.vx) + TAU / 4, seed: m.i, eye: COAL }); }, L,
  };
}
// Everything behind the board, on a sheet of its own: opaque, and cut again seven times a second.
export const sheet = (g, name, draw, fps = 7) => g.film(name, fps, (c, t) => { const F = g.full; c.fillStyle = g.pal.ground; c.fillRect(F.x, F.y, F.w, F.h); draw(c, t); });
// A place that knows where it is on any screen.
export const seat = f => { const p = f(); return { x: p.x, y: p.y, sx: p.x, sy: p.y, spot: f }; };
