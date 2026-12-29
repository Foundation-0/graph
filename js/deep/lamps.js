// Lamps (Sutner, 1989). A touch changes a lamp and everybody it holds. Light is a sum in which 1 + 1 = 0, so a solution is not a list but a set,
// some things can never be lit, and yet: from the dark, everything can, on every graph there is.
import { INK, blob, boil } from '../ink.js';
import { TAU, clamp, ease, hash, lerp, shuffle } from '../util.js';
import * as M from './lamps-maths.js';
import { BLOOD, BONE, BRASS, COAL, SMOKE, SOOT, VERDIGRIS, LAPIS, burst, deepPal, gouge, hatch, scales } from './cut.js';
import { DUST, house, lamp, moth, seat, sheet, swarm, watchman } from './lamps-oil.js';
import { CARDS } from './lamps-words.js';
import { mothRoom } from './lamps-moth.js';
import { sky } from './lamps-sky.js';
import { windows } from './lamps-window.js';

const pal = deepPal('#17110a', [BRASS, BLOOD, BONE, VERDIGRIS, LAPIS]), ROOF = '#2a2016', WALL = '#1f170e', EDGE = '#6b5a45';
const still = f => { const a = boil.amp; boil.amp = 0; f(); boil.amp = a; };

// ── one: a street, seen from across it
function street(g) {
  let key = '', H = null;
  const make = lamps => { // houses are thrown down again whenever the screen changes, but always the same ones
    const F = g.full, k = [F.w, F.h, g.hh].map(Math.round).join(); if (k === key) return H; key = k; const back = new Path2D(), front = new Path2D(), cuts = new Path2D(), far = new Path2D(), W = [], base = g.hh * .93, wide = g.tall ? 118 : 138;
    for (const row of [0, 1]) for (let x = F.x - 60, i = 0; x < F.x + F.w + 60; i++) {
      const w = wide * (1 + hash(i, row, 3) * .28), h = (g.tall ? .4 : .37) * g.hh * (1 + hash(i, row, 4) * .34) * (row ? .92 : 1.62), y = base - h, p = w * (.62 + .2 * hash(i, row, 5)), lean = hash(i, row, 6) * 9, P = row ? front : back;
      P.moveTo(x, F.y + F.h); P.lineTo(x, y); P.lineTo(x - 9, y + 5); P.lineTo(x + w / 2 + lean, y - p); P.lineTo(x + w + 9, y + 5); P.lineTo(x + w, y); P.lineTo(x + w, F.y + F.h); P.closePath(); const c = x + w * (hash(i, row, 7) > 0 ? .74 : .24); P.moveTo(c - 9, y - p * .34); P.lineTo(c - 9, y - p * .95); P.lineTo(c + 9, y - p * .95); P.lineTo(c + 9, y - p * .34);
      if (row) { for (let j = 1; j < 7; j++) { const f = j / 7; gouge(cuts, lerp(x + w / 2 + lean, x + w + 6, f), lerp(y - p, y + 2, f), lerp(x + w / 2 + lean, x + w + 6, f) - 13 - f * 20, lerp(y - p, y + 2, f) + 5 + f * 5, 2.6); } }
      else for (let j = 1; j < 6; j++) { const f = j / 6; gouge(far, lerp(x + w / 2 + lean, x + w + 6, f), lerp(y - p, y + 2, f), lerp(x + w / 2 + lean, x + w + 6, f) - 10 - f * 14, lerp(y - p, y + 2, f) + 4 + f * 4, 2); }
      const cols = w > wide * 1.08 ? 3 : 2, rows = row ? 2 : 1; for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) { if (hash(i * 7 + a, b, row) > .6) continue; const ww = row ? 21 : 15, hh = row ? 32 : 23, u = x + w * (a + 1) / (cols + 1), v = y + (row ? 34 : 24) + b * 56; if (v + hh > base - 6) continue; let own = null, q = 1e9; for (const n of lamps) { const d = Math.hypot(n.hx - u, (n.hy - v) * .5); if (d < q) { q = d; own = n; } } W.push({ u, v, ww, hh, own, row, i }); }
      x += w + (row ? 0 : 6);
    }
    return H = { back, front, cuts, far, W, base };
  };
  const pane = (P, w) => { P.moveTo(w.u - w.ww / 2, w.v + w.hh); P.lineTo(w.u - w.ww / 2, w.v + 5); P.quadraticCurveTo(w.u, w.v - 7, w.u + w.ww / 2, w.v + 5); P.lineTo(w.u + w.ww / 2, w.v + w.hh); P.closePath(); };
  return (c, t, lamps) => {
    const T = make(lamps), F = g.full, m = Math.min(g.hw, g.hh); sheet(g, 'lamps-street', c => {
      const X = g.tall ? g.hw * .3 : g.hw * .5, Y = -g.hh * (g.tall ? .5 : .34), R = m * (g.tall ? .82 : .74), D = blob(X, Y, R, { n: 60, amp: .004 }); c.fillStyle = SOOT; c.fill(D); hatch(c, D, X, Y, R, { rot: -.7, gap: 17, w: 3.6, color: SMOKE, from: -.98, to: .3, wave: 5, seed: 5 }); burst(c, X, Y, R * 1.05, R * 1.22, 90, { color: SMOKE, w: 3.5, rough: .5, seed: 9 });
      c.lineJoin = 'round'; c.fillStyle = WALL; c.fill(T.back); c.strokeStyle = EDGE; c.lineWidth = 2; c.stroke(T.back); c.fillStyle = '#4a3d2e'; c.fill(T.far); c.fillStyle = '#0d0a07'; c.fill(T.front); c.strokeStyle = '#a8946f'; c.lineWidth = 3; c.stroke(T.front); c.fillStyle = '#a8946f'; c.fill(T.cuts);
      c.fillStyle = '#0d0a07'; c.fillRect(F.x, T.base, F.w, F.h); scales(c, F.x, T.base + 22, F.w, F.y + F.h - T.base, 24, { color: '#2e2418', lw: 2.4, rings: 2 }); c.fillStyle = '#a8946f'; c.fillRect(F.x, T.base - 1.5, F.w, 3); });
    const on = [new Path2D(), new Path2D()], off = new Path2D(); for (const w of T.W) pane((w.own?.glow ?? 0) > .5 + hash(w.i, 9) * .3 ? on[w.row] : off, w); // whose window it is depends on whose light it gets
    c.fillStyle = COAL; c.fill(off); c.strokeStyle = EDGE; c.lineWidth = 2; c.stroke(off); for (const P of on) { c.fillStyle = BRASS; c.fill(P); c.strokeStyle = COAL; c.lineWidth = 2.6; c.stroke(P); } c.beginPath(); for (const w of T.W) if ((w.own?.glow ?? 0) > .5 + hash(w.i, 9) * .3) { c.moveTo(w.u, w.v); c.lineTo(w.u, w.v + w.hh); c.moveTo(w.u - w.ww / 2, w.v + w.hh * .5); c.lineTo(w.u + w.ww / 2, w.v + w.hh * .5); } c.stroke();
    return T.base;
  };
}
const first = g => {
  const S = g.newStage({ link: false, r: 34 }), P = g.tall ? [[-.06, -.24], [-.8, -.44], [-.12, -.74], [-.66, .04], [.6, -.46], [.84, -.08]] : [[-.1, -.34], [-.5, -.8], [-.62, -.16], [.14, -.86], [.34, -.38], [.74, -.62]];
  P.forEach(([u, v], i) => S.node({ u, v, seed: i + 2 })); for (const [a, b] of [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5]]) S.edge(S.nodes[a], S.nodes[b], { sag: 10 });
  const town = street(g), man = { x: -g.hw * .8, to: null, f: 0, step: 0, go: -g.hw * .5, face: 1 }; let near = 0, base = g.hh * .93, done = false;
  const H = house(g, S, { onTouch() { const k = H.lit(); if (H.now() === H.all) { if (done) return; done = true; H.blaze(); g.win({ say: 'you touch one. the neighbours change their minds too.', words: ['lightsout'] }); } else if (k === 5 && !near++) g.say('one left. it is never about the last one.'); } });
  const flies = swarm(g, 7, () => H.N.filter(n => n.show)); g.say('a dark street. light all of it.'); g.ghost([{ from: S.nodes[5] }]);
  S.on.tap = n => { S.sel = null; Object.assign(man, { to: n, f: 0, go: clamp(n.x + (n.x > man.x ? -90 : 90), -g.hw + 60, g.hw - 60) }); g.tween(man, { f: 1 }, .07, ease.out).then(() => { H.touch(n); g.after(.16, () => g.tween(man, { f: 0 }, .3).then(() => { if (!man.f) man.to = null; })); }); };
  return { par: 5, hint: () => H.ghost(), update(dt) { H.update(dt); flies.update(dt); const d = man.go - man.x; man.walks = Math.abs(d) > 4; if (man.walks) { man.x += Math.sign(d) * Math.min(Math.abs(d), dt * 420); man.face = Math.sign(d); man.step += dt * 15; } },
    under(c, t) { base = town(c, t, H.N); watchman(c, g, man.x, base - 40, 26, t, { to: man.to, f: man.f, walking: man.walks, step: man.step, face: man.face, mood: done ? 'happy' : 'calm' }); }, over: (c, t) => flies.draw(c, t) };
};

// ── two: a hand with a lamp on every finger
const BONES = [[8, 108], [-128, -28], [-42, -62], [48, -58], [136, -14], [-196, -212], [-66, -272], [74, -262], [206, -176], [-282, 6], [8, 262]], TENDONS = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 6], [3, 7], [4, 8], [0, 9], [1, 2], [2, 3], [3, 4], [0, 10]];
const second = g => {
  const S = g.newStage({ r: 31 }), scale = () => g.tall ? { a: Math.min(1.08, (g.hw - 30) / 305), b: Math.min(1.5, (g.hh - 40) / 335) } : { a: g.hh / 345, b: g.hh / 345 }, at = ([x, y]) => () => { const k = scale(); return { x: x * k.a, y: y * k.b }; };
  BONES.forEach((p, i) => S.node({ ...seat(at(p)), seed: i + 3, r: g.tall ? 33 : 31 })); TENDONS.forEach(([a, b]) => S.edge(S.nodes[a], S.nodes[b])); let act = 0, busy = false, said = 0;
  const mess = [1, 4, 6, 9, 10], H = house(g, S, { onTouch() {
    if (busy) return; if (act === 0) { const k = H.turned(); if (H.now() === 0n) { busy = true; act = 1; g.sound.chord([0, 2, 4], .1); g.say('all out. a key turned twice was never turned.'); g.after(2.6, () => { busy = false; if (H.now() === H.all) encore(); else g.say('now light the whole hand.'); }); } else if (k > 6 && !said++) g.say('the keys remember who was touched. nobody else does.'); }
    else if (H.now() === H.all) encore();
  } }); H.K = H.bits(mess.map(i => S.nodes[i])); H.settle(); H.N.forEach(n => { n.glow = n.show; n.flare = 0; n.key = Number(H.K >> BigInt(H.ix.get(n)) & 1n); });
  // The same keys, in any order: the hand plays its own answer twice more.
  const encore = async () => { busy = S.locked = true; H.blaze(); const keys = H.set(H.K); g.say(`${keys.length} keys. does it matter who was first?`); await g.wait(1.7); for (const round of [0, 1]) { const L = shuffle(keys); for (const n of L) { H.touch(n, { quiet: true }); await g.wait(.27); } await g.wait(.35); if (!round) continue; H.blaze(); } S.locked = false; g.win({ say: 'not a list. a set.', words: ['mod2'] }); };
  g.say('somebody left in a hurry. put every light out.');
  const path = () => { const k = scale(), P = (i, dy = 0) => ({ x: BONES[i][0] * k.a, y: (BONES[i][1] + dy) * k.b }), F = [[P(5), P(1), { x: -84 * k.a, y: 130 * k.b }], [P(6), P(2), { x: -20 * k.a, y: 130 * k.b }], [P(7), P(3), { x: 40 * k.a, y: 130 * k.b }], [P(8), P(4), { x: 92 * k.a, y: 130 * k.b }], [P(9), { x: -168 * k.a, y: 122 * k.b }, { x: -40 * k.a, y: 196 * k.b }]], palm = new Path2D(), Q = (x, y) => [x * k.a, y * k.b];
    palm.moveTo(...Q(-172, -20)); palm.quadraticCurveTo(...Q(0, -92), ...Q(182, -10)); palm.quadraticCurveTo(...Q(196, 150), ...Q(98, 236)); palm.quadraticCurveTo(...Q(84, 300), ...Q(108, 700)); palm.lineTo(...Q(-96, 700)); palm.quadraticCurveTo(...Q(-70, 300), ...Q(-92, 236)); palm.quadraticCurveTo(...Q(-190, 130), ...Q(-172, -20)); palm.closePath(); return { k, F, palm }; };
  const flies = swarm(g, 5, () => H.N.filter(n => n.show), 4);
  return { par: 13, hint: () => busy ? [] : act ? H.ghost() : H.ghost(0n), update(dt) { H.update(dt); flies.update(dt); },
    nope: { truth: false, get tease() { return act ? 'there is a way. exactly one.' : 'every turned key can be turned back.'; } },
    under(c, t) { sheet(g, 'lamps-hand', c => {
      const { k, F, palm } = path(), Z = g.full, W = 104 * k.a, fingers = w => { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; for (const L of F) { const P = new Path2D(); P.moveTo(L[0].x, L[0].y - 6); P.quadraticCurveTo(L[1].x, L[1].y, L[2].x, L[2].y); c.stroke(P); } };
      burst(c, 8 * k.a, 60 * k.b, 250 * k.a, Math.hypot(Z.w, Z.h) * .56, 74, { color: SMOKE, w: 9, rough: .12, seed: 3 }); // the dark behind it is cut in rays
      c.strokeStyle = BONE; fingers(W + 11); c.lineWidth = 11; c.stroke(palm); c.strokeStyle = COAL; fingers(W + 1); c.strokeStyle = c.fillStyle = BLOOD; fingers(W - 8); c.fill(palm); c.save(); c.clip(palm); c.restore();
      const Q = new Path2D(), q = (x, y, X, Y, w = 5, b = 0) => gouge(Q, x * k.a, y * k.b, X * k.a, Y * k.b, w, b); // the lines a palm reader reads
      q(-150, 60, 60, 26, 7, -34); q(-120, 6, 168, 26, 7, 44); q(-86, 212, -138, 30, 7, 46); q(60, 214, 82, 60, 5, 18); for (let i = 0; i < 5; i++) { q(-66 + i * 9, 318 + i * 12, 78 - i * 4, 312 + i * 12, 3.4, 10); } for (let i = 0; i < 9; i++) { q(172 - i * 5, 60 + i * 17, 132 - i * 4, 66 + i * 18, 4); } for (const [a, b] of [[5, 1], [6, 2], [7, 3], [8, 4]]) for (const f of [.42, .52, .6]) { const x = lerp(BONES[a][0], BONES[b][0], f), y = lerp(BONES[a][1], BONES[b][1], f); q(x - 40, y + 4, x - 24, y + 7, 3.4); q(x + 40, y + 4, x + 24, y + 7, 3.4); }
      c.fillStyle = COAL; c.fill(Q); }); },
    over: (c, t) => flies.draw(c, t) };
};

// ── three: somebody is asleep in the middle
const third = g => {
  const S = g.newStage({ r: 32 }), n = 9, rad = () => g.tall ? { a: g.hw - 62, b: Math.min(g.hh - 80, (g.hw - 62) * 1.42) } : { a: (g.hh - 62) * 1.16, b: g.hh - 66 }, E = { open: 0, x: 0, y: 60 }; let done = false, woke = 0, fresh = null, none = 0;
  for (let i = 0; i < n; i++) S.node({ ...seat(() => { const k = rad(), a = -TAU / 4 + (i + .5) / n * TAU; return { x: Math.cos(a) * k.a, y: Math.sin(a) * k.b }; }), seed: i + 5, r: g.tall ? 34 : 32 }); for (let i = 0; i < n; i++) S.edge(S.nodes[i], S.nodes[(i + 1) % n]);
  const H = house(g, S, { onTouch(v) { fresh = v; const k = H.lit(); if (k === 0 && H.K) { done = true; S.locked = true; g.after(.9, () => { S.locked = false; g.win({ quiet: true, say: `${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][H.turned()]} keys turned, and nothing has happened.`, words: ['quiet'] }); }); } else if (k === 0 && !none++) g.say('that way no key is turned. some must be.'); else if (k && !woke++) g.say('shh.'); else if (k === n) g.say('it is wide awake now.'); } });
  g.say('it sleeps. turn some keys, but leave it dark.');
  return { par: 8, hint: () => done ? [] : H.ghost(0n, true), nope: { truth: false, tease: 'it can be done. on tiptoe.' },
    update(dt) { H.update(dt); const k = H.lit() / n, to = k ? .28 + .72 * k ** .7 : 0; E.open += (to - E.open) * (1 - Math.exp(-dt * (to > E.open ? 9 : 3))); const L = fresh && fresh.show ? fresh : H.N.find(v => v.show), q = L ?? { x: 0, y: 300 }; E.x += (q.x - E.x) * (1 - Math.exp(-dt * 7)); E.y += (q.y - E.y) * (1 - Math.exp(-dt * 7)); },
    under(c, t) {
      const k = rad(), F = g.full, R = k.a * .63, h = R * .66 * E.open + .001, sleep = 1 - clamp(E.open * 3), br = Math.sin(t * 1.3) * 5 * sleep;
      sheet(g, 'lamps-eye', c => { burst(c, 0, 0, Math.max(k.a, k.b) * 1.2, Math.hypot(F.w, F.h) * .56, 96, { color: SMOKE, w: 8, rough: .2, seed: 2 }); });
      c.save(); c.translate(0, br * .4); for (let i = 3; i >= 0; i--) { const u = R * (1.02 + i * .07), P = new Path2D(), up = h * 2.05 + 26 + i * 25, dn = h * 2.05 + 20 + i * 20; P.moveTo(-u, 0); P.quadraticCurveTo(0, -up - (sleep * 40), u, 0); P.quadraticCurveTo(0, dn + sleep * 26, -u, 0); c.fillStyle = i % 2 ? '#241a10' : '#120d07'; c.fill(P); c.strokeStyle = i ? EDGE : BONE; c.lineWidth = i ? 3 : 5; c.lineJoin = 'round'; c.stroke(P); } // lids inside lids
      const eye = new Path2D(), low = 22 * sleep; eye.moveTo(-R, 0); eye.quadraticCurveTo(0, -h * 2 + low, R, 0); eye.quadraticCurveTo(0, h * 2 + low, -R, 0); const lash = new Path2D(); for (let i = 0; i < 21; i++) { const f = (i + .5) / 21, u = lerp(-R, R, f), v = (h * 2 + low) * 2 * f * (1 - f), a = lerp(TAU * .4, TAU * .1, f); gouge(lash, u, v, u + Math.cos(a) * R * .27, v + Math.sin(a) * R * .3 * (.7 + .3 * Math.sin(f * 3.14)), 7, (f - .5) * 14); } c.fillStyle = BONE; c.fill(lash); if (sleep > .02) { const crease = new Path2D(); for (let i = 0; i < 25; i++) { const f = (i + .5) / 25, u = lerp(-R, R, f) * .97, top = -(h * 2.05 + 26 + sleep * 40) * 2 * f * (1 - f), end = lerp(top, (-h * 2 + low) * 2 * f * (1 - f), (.45 + .2 * hash(i, 5)) * sleep); gouge(crease, u, top, u * .98, end, 4.5); } c.fillStyle = '#a8946f'; c.fill(crease); }
      c.fillStyle = BONE; c.fill(eye); c.save(); c.clip(eye); const d = Math.hypot(E.x, E.y) || 1, s = Math.min(1, d / 200) * R * .24, ix = E.x / d * s, iy = E.y / d * s * .5, ir = R * .47; c.fillStyle = VERDIGRIS; c.beginPath(); c.arc(ix, iy, ir, 0, TAU); c.fill(); burst(c, ix, iy, ir * .42, ir * .98, 40, { color: COAL, w: 5, seed: 7, rough: .3 }); c.strokeStyle = COAL; c.lineWidth = 9; c.beginPath(); c.arc(ix, iy, ir, 0, TAU); c.stroke(); c.fillStyle = COAL; c.beginPath(); c.arc(ix, iy, ir * .42, 0, TAU); c.fill(); if (H.lit()) { c.fillStyle = BRASS; c.beginPath(); c.arc(ix + E.x / d * ir * .16, iy + E.y / d * ir * .16, ir * .13, 0, TAU); c.fill(); }
      const Rd = new Path2D(); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) gouge(Rd, s * R, (i - 2.5) * 3, s * R * (.66 + .1 * hash(i, 3)), (i - 2.5) * 17, 3, 6); c.fillStyle = BLOOD; c.fill(Rd); c.restore(); c.strokeStyle = COAL; c.lineWidth = 7; c.stroke(eye); c.strokeStyle = BONE; c.lineWidth = 3; c.stroke(eye); c.restore();
      if (sleep > .5 && !done) for (let i = 0; i < 3; i++) { const f = (t * .22 + i / 3) % 1; c.save(); c.translate(R * .2 + f * 60 + Math.sin(f * 9) * 9, -52 - f * 74); c.scale(.4 + f * .7, .4 + f * .7); c.rotate(-.2 + f * .5); c.strokeStyle = f > .82 ? EDGE : DUST; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D('M-9 -11H9L-9 11H9')); c.restore(); }
    } };
};

export default {
  pal, scale: [0, 2, 3, 7, 8], root: 43,
  backdrop(c, F, t) { still(() => { const R = Math.min(F.w, F.h), x = F.x + F.w * .5, y = F.y + F.h * 1.02; burst(c, x, y, R * .5, Math.hypot(F.w, F.h), 44, { color: SOOT, w: R * .02, seed: 3, rough: .1, rot: t * .004 }); c.fillStyle = SOOT; c.fill(blob(x, y, R * .42, { n: 60 })); }); },
  face(c, t) { lamp(c, 0, 12, 41, t, { glow: 1, flare: .25 + .1 * Math.sin(t * 2), rays: 20, seed: 4 }); for (const i of [0, 1]) { const a = t * (1.5 + i * .4) + i * 3; moth(c, Math.cos(a) * 62, 4 + Math.sin(a * 1.2) * 52, 13 - i * 3, t, { rot: a + TAU / 2, seed: i }); } },
  // It has been here for some time. It would like you to be a lamp.
  pet(c, r, t, { face = 1, mood = 'calm', walking } = {}) {
    const fly = walking ? 1 : .35, up = r * (.22 + .12 * Math.sin(t * 3.1)) * (walking ? 1.4 : 1), beat = .62 + .38 * Math.sin(t * (walking ? 21 : 7)) * (fly + .3); c.translate(0, -up); c.scale(face * r, r); c.rotate(-.08); c.lineJoin = c.lineCap = 'round';
    const W = [new Path2D('M.02 -.16C-.06 -.98 -.62 -1.24 -1 -.96C-1.16 -.62 -.86 -.16 -.3 .02Z'), new Path2D('M-.06 0C-.5 .02 -.94 .16 -.9 .5C-.8 .9 -.36 .78 -.08 .3Z')], wing = (P, col, k) => { c.save(); c.scale(1, k); c.strokeStyle = BONE; c.lineWidth = .3; c.stroke(P); c.fillStyle = col; c.fill(P); c.strokeStyle = INK; c.lineWidth = .11; c.stroke(P); c.restore(); };
    c.save(); c.translate(.16, -.02); c.scale(.86, 1); wing(W[0], '#b98a04', beat * .92); c.restore(); wing(W[1], BLOOD, .55 + beat * .45); wing(W[0], BRASS, beat); c.save(); c.scale(1, beat); for (const [q, k] of [[.23, INK], [.14, BONE], [.07, INK]]) { c.fillStyle = k; c.beginPath(); c.arc(-.7, -.76, q, 0, TAU); c.fill(); } c.restore();
    const B = new Path2D(); B.ellipse(-.02, .12, .22, .5, .32, 0, TAU); const Hd = new Path2D(); Hd.arc(.2, -.34, .3, 0, TAU); for (const P of [B, Hd]) { c.strokeStyle = BONE; c.lineWidth = .3; c.stroke(P); } for (const P of [B, Hd]) { c.fillStyle = BONE; c.fill(P); c.strokeStyle = INK; c.lineWidth = .1; c.stroke(P); }
    c.lineWidth = .08; for (const y of [.12, .3, .46]) { c.beginPath(); c.moveTo(-.2 - y * .1, y - .04); c.quadraticCurveTo(-.06 - y * .1, y + .08, .12 - y * .1, y + .02); c.stroke(); } for (const k of [0, 1]) { const a = Math.sin(t * 5 + k) * .05; const A = new Path2D(`M${.18 + k * .14} -.6C${.2 + k * .16} -.9 ${.4 + k * .2 + a} -1.06 ${.56 + k * .22 + a} -.98`); c.strokeStyle = BONE; c.lineWidth = .2; c.stroke(A); c.strokeStyle = INK; c.lineWidth = .08; c.stroke(A); }
    for (const [x, q] of [[.14, .12], [.38, .1]]) { c.fillStyle = INK; c.beginPath(); c.arc(x, -.36, q * (mood === 'happy' ? 1.15 : 1), 0, TAU); c.fill(); c.fillStyle = BONE; c.beginPath(); c.arc(x + .04, -.4, q * .36, 0, TAU); c.fill(); }
  },
  words: CARDS, bells: 1,
  rooms: [first, second, third, mothRoom, sky, windows],
};
