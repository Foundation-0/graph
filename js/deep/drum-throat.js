// Three dots across a throat. Nobody can shout loud enough to wake it; but push at the right moment, again and again, and it grows. (Resonance.)
// Which song grows is decided by the rhythm, not by the strength.
import { TAU, clamp, ease, lerp } from '../util.js';
import { make } from '../graph.js';
import { songsOf } from './drum-maths.js';
import { BLOOD, BONE, COAL, burst, gaze, gouge } from './cut.js';
import { DOWN, LIFT, NIGHT, SKIN, UP, bite, fringe, oval, rings, sing, string, trace, voice } from './drum-art.js';

const HIT = 205, NEED = 128, ORDER = [0, 2, 1]; // eyes from left to right: slow, middle, fast
export function throat(g) {
  const S = songsOf(make.path(3), [1, 0, 1]), W = S.map(s => 4.2 * Math.sqrt(s.note / S[0].note)), F = S.map(s => 150 * Math.sqrt(s.note / S[0].note)); // a string with three beads on it, nailed to the corners of the mouth
  const q = [0, 0, 0], p = [0, 0, 0], open = [0, 0, 0], lid = [0, 0, 0], st = { hits: 0, good: 0, gulp: 0, since: 0, last: -9, cur: -1, coach: null, loud: 0, flash: [] }; let B;
  const size = k => Math.hypot(q[k], p[k] / W[k]), share = k => { const E = q.map((_, i) => (size(i) * W[i]) ** 2), s = E[0] + E[1] + E[2]; return s > 1 ? E[k] / s : 0; }, kind = () => clamp((st.since - 20) / 40), need = k => NEED * W[0] / W[k] * (1 - .5 * kind()); // whoever finds the beat hard is met half way
  const lay = () => { const T = g.tall, w = T ? g.hw * .95 : Math.min(g.hw * .9, 600), h = T ? g.hh * .86 : g.hh * .99, y = T ? -g.hh * .05 : g.hh * .01; B = { w, h, y, f: oval(w, h, T ? 2.5 : 2.6), my: y + h * (T ? .42 : .38), mw: w * (T ? .8 : .6), mh: h * (T ? .33 : .47), er: T ? 62 : 66, eyes: T ? [[-.5, -.3], [0, -.66], [.5, -.3]] : [[-.44, -.36], [0, -.64], [.44, -.36]] }; B.m = oval(B.mw, B.mh, 2.25); B.step = B.mw / 2; B.r = T ? 41 : 44; }; lay();
  const bead = i => ({ x: (i - 1) * B.step, y: B.my + S.reduce((s, m, k) => s + q[k] * m.move[i], 0) }), speed = i => S.reduce((s, m, k) => s + p[k] * m.move[i], 0);
  const strike = i => {
    const v = speed(i), b = bead(i), helps = v > -8; S.forEach((m, k) => { p[k] += HIT * m.move[i]; }); st.hits++; st.last = g.t; if (!helps) st.since += .6; st.flash.push({ i, t: 0, helps });
    S.forEach((m, k) => sing(g, F[k], Math.abs(m.move[i]) * (.12 + .16 * clamp(size(k) / need(k))), .9 + 1.4 / (k + 1))); g.sound.noise(.05, helps ? 170 : 90, helps ? .4 : .5); if (!helps) g.sound.noise(.12, 60, .5); // against the swing it only thuds
    if (st.hits === 1) { g.after(1, () => g.say('it shivers, and dies away. push in time with it.')); } else if (st.hits === 5 && !open.some(Boolean)) g.say('hit it as it falls. never as it rises.'); else if (st.hits === 14 && !open.some(Boolean)) g.say('a slow one is easiest. wait for it.');
    g.sparks(b.x, b.y, helps ? 3 : 1, [helps ? UP : BONE]);
  };
  const wake = k => {
    open[k] = 1; st.gulp = 1.1; st.since = Math.min(st.since, 10); st.coach = null; g.ghost(null); for (let i = 0; i < 6; i++) sing(g, F[k] * (i % 3 + 1), .2 / (i + 1), 2.6 - i * .2, i * .09, .05); g.sound.whoosh(.6); const [u, v] = B.eyes[ORDER.indexOf(k)]; g.sparks(u * B.w, B.y + v * B.h, 26, [UP, DOWN, BONE]); st.ray = { k, t: 0 };
    const n = open.filter(Boolean).length; if (n === 3) return g.after(.9, () => g.win({ say: 'three dots, three songs. never more, never fewer.', words: ['resonance'] }));
    g.say(['the slow song. everybody goes together.', 'the middle one kept perfectly still.', 'the fast song. neighbours never agree.'][k]); g.after(3.2, () => { if (open.filter(Boolean).length === n) g.say(n === 1 ? 'one eye open. another rhythm, another song.' : ['one left: the slow one. patience.', 'one left. leave the middle dot alone.', 'one left: the fast one. use the middle dot.'][open.indexOf(0)]); });
  };
  const want = () => st.coach ?? [0, 1, 2].filter(k => !open[k]).sort((a, b) => size(b) / need(b) * share(b) - size(a) / need(a) * share(a))[0], who = k => S[k].move.reduce((b, m, i) => Math.abs(m) > Math.abs(S[k].move[b]) + .01 ? i : b, 0);
  const phase = k => { const m = Math.sign(S[k].move[who(k)]); return size(k) > 6 ? Math.atan2(q[k] * m, p[k] / W[k] * m) / TAU : g.t * W[k] / TAU; }; // 0 when that dot falls fastest
  const near = pt => Math.abs(pt.y - B.my) < B.mh + 30 && Math.abs(pt.x) < B.mw + 20 ? clamp(Math.round(pt.x / B.step) + 1, 0, 2) : -1;
  const spot = i => () => { const b = bead(i); return { x: b.x, y: b.y - B.r * .2 }; };
  const coach = () => { const k = st.coach = want(); if (k === undefined) return []; g.say(['slow. like this.', 'an outer one. like this.', 'quick. like this.'][k]); return [{ from: spot(who(k)) }]; };
  g.say('hit a dot.'); g.ghost([{ from: spot(1) }]);
  return {
    par: 24, strike, bead, S, st, get want() { return want(); }, ready: k => { const f = ((phase(k) % 1) + 1) % 1; return f < .06 || f > .97; }, who, open, resize: lay,
    down(pt) { const i = near(pt); if (i >= 0) { st.cur = -1; strike(i); return true; } },
    key(k) { if (k === 'ArrowLeft' || k === 'ArrowRight') { st.cur = clamp((st.cur < 0 ? 1 : st.cur) + (k === 'ArrowLeft' ? -1 : 1) * (st.cur < 0 ? 0 : 1), 0, 2); g.sound.tick(); return true; } if (k === 'Enter' || k === ' ') { if (st.cur < 0) st.cur = 1; strike(st.cur); return true; } },
    hint: coach,
    update(dt) {
      st.gulp -= dt; if (g.t - st.last < 3) st.since += dt; if (st.since > 20 && st.coach == null && !open.every(Boolean)) g.ghost(coach()); for (let k = 0; k < 3; k++) { const d = Math.exp(-(st.gulp > 0 ? 3.4 : open[k] ? 1.6 : .17) * dt) /* a song that has been sung gets out of the way of the others */, c = Math.cos(W[k] * dt), s = Math.sin(W[k] * dt), a = q[k], b = p[k] / W[k]; q[k] = (a * c + b * s) * d; p[k] = (b * c - a * s) * W[k] * d; }
      for (let k = 0; k < 3; k++) { const a = size(k) / need(k), s = share(k); lid[k] += ((open[k] ? 1 : clamp(a * .62) * clamp((s - .3) * 2)) - lid[k]) * Math.min(1, dt * 7); if (!open[k] && st.gulp <= 0 && a >= 1 && s > .62 - .2 * kind()) wake(k); }
      st.loud = lerp(st.loud, clamp(Math.max(...[0, 1, 2].map(k => size(k) / need(k)))), Math.min(1, dt * 6)); st.flash = st.flash.filter(f => (f.t += dt) < .45); if (st.ray && (st.ray.t += dt) > 2.4) st.ray = null;
      if (st.coach != null && !open[st.coach]) { if (!g.ghostly) g.ghost([{ from: spot(who(st.coach)) }]); const f = ((phase(st.coach) % 1) + 1.06) % 1; g.ghostly.t = 1.9 * (f < .34 ? .2 + f : .15); } // the hand keeps the beat
    },
    under(c, t) { g.film('idol', 7, (c, t) => idol(c, B, t)); face(c, t); },
  };
  function face(c, t) {
    const { my, mw, mh, y, w, h } = B, L = st.loud, all = open.every(Boolean);
    // cheeks: a circle of circles for every song that has been sung
    B.eyes.forEach(([u, v], i) => { const k = ORDER[i], x = u * w, Y = y + v * h, o = lid[k], r = B.er; if (st.ray?.k === k) burst(c, x, Y, r * 1.25, r * (1.5 + st.ray.t * .9), 26, { color: [UP, DOWN, '#ff6f91'][k], w: 6 * (1 - st.ray.t / 2.4), seed: k, rot: t * .3 }); if (o > .02 || open[k]) rings(c, x, Y, r * 1.2 * ease.out(clamp(open[k] ? 1 : o * .9)), 3, [[UP, DOWN, '#ff6f91'][k], NIGHT, SKIN]); if (o < .07) { lids(c, x, Y, r * .8, t); return; } gaze(c, x, Y, r * .98, { open: o * (.92 + .08 * Math.sin(t * W[k])), iris: [UP, DOWN, '#ff6f91'][k], t, look: g.pointer ?? bead(1) }); });
    // the mouth breathes with the noise inside it
    c.save(); c.translate(0, my); const k = 1 + .035 * L * Math.sin(t * 16) + (all ? .03 : 0), lip = trace(B.m, { k: 1.075 * k }), hole = trace(B.m, { k }); c.fillStyle = BLOOD; c.fill(lip); c.strokeStyle = BONE; c.lineWidth = 4; c.stroke(lip); c.fillStyle = NIGHT; c.fill(hole); c.save(); c.clip(hole);
    for (let i = 0; i < 4; i++) { const f = ((t * (.12 + L * .5) + i / 4) % 1); c.strokeStyle = i % 2 ? LIFT : SKIN; c.lineWidth = 3 + 15 * f * (.4 + L); c.stroke(trace(B.m, { k: .1 + f * .95, n: 40 })); } bite(c, B.m, 9, mh * .3); c.restore(); c.strokeStyle = BONE; c.lineWidth = 4; c.stroke(hole); c.restore();
    const b = [0, 1, 2].map(bead); c.strokeStyle = LIFT; c.lineWidth = 3; c.setLineDash([2, 12]); c.lineCap = 'round'; c.beginPath(); c.moveTo(-mw, my); c.lineTo(mw, my); c.stroke(); c.setLineDash([]);
    string(c, [{ x: -mw * 1.04, y: my }, ...b, { x: mw * 1.04, y: my }], { w: 7, edge: 3, amp: 1 + L * 3 }); for (const s of [-1, 1]) { c.fillStyle = UP; c.strokeStyle = BONE; c.lineWidth = 3.5; c.beginPath(); c.arc(s * mw * 1.045, my, 13, 0, TAU); c.fill(); c.stroke(); }
    b.forEach((v, i) => voice(c, v.x, v.y, B.r, clamp(-(v.y - my) / 72, -1, 1), { seed: i + 3, t, rays: true, still: Math.abs(v.y - my) < 5 && Math.abs(speed(i)) < 40 }));
    for (const f of st.flash) { const v = b[f.i], e = f.t / .45; c.strokeStyle = f.helps ? UP : '#6d5f8c'; c.lineWidth = 7 * (1 - e); c.beginPath(); c.arc(v.x, v.y, B.r * (1.2 + e * (f.helps ? 1.1 : .3)), 0, TAU); c.stroke(); }
    if (st.cur >= 0) { const v = b[st.cur]; c.strokeStyle = BONE; c.lineWidth = 4; c.setLineDash([9, 9]); c.beginPath(); c.arc(v.x, v.y, B.r + 14, 0, TAU); c.stroke(); c.setLineDash([]); }
  }
}
// An eye that has been shut for a long time.
function lids(c, x, y, r, t) { const P = new Path2D(), s = Math.sin(t * .9 + x) * r * .03, q = u => ({ x: x + u * r, y: y + s + (1 - u * u) * r * .3 }); for (let i = 0; i < 7; i++) { const a = q(-.84 + i * .28), u = -.84 + i * .28; gouge(P, a.x, a.y, a.x + u * r * .34, a.y + r * (.42 - Math.abs(u) * .12), 3.4); } c.fillStyle = BONE; c.fill(P); c.strokeStyle = BONE; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r, y + s); c.quadraticCurveTo(x, y + s + r * .6, x + r, y + s); c.stroke(); }
// The parts of the great mask which never move: cut once, looked at often.
function idol(c, B, t) {
  const { w, h, y, f, m, my, mw, mh, eyes, er } = B, P = new Path2D(), D = new Path2D(), G = new Path2D(); c.lineJoin = 'round';
  const inEye = (x, Y, k = 1) => eyes.some(([u, v]) => Math.hypot(x - u * w, Y - (y + v * h)) < er * 1.5 * k), inMouth = (x, Y, k = 1.16) => { const a = Math.atan2((Y - my) / mh, x / mw), e = m(a); return Math.hypot(x, Y - my) < Math.hypot(e.x, e.y) * k; };
  fringe(P, f, 120, 1.03, 1.1, 3.4, { y, seed: 2, rough: .5 }); c.fillStyle = '#5b4a86'; c.fill(P); // hair, or light
  const O = trace(f, { y, n: 90 }); c.fillStyle = SKIN; c.fill(O); c.strokeStyle = BONE; c.lineWidth = 6; c.stroke(O); c.save(); c.clip(O); c.strokeStyle = BONE; c.lineWidth = 2.5; c.stroke(trace(f, { y, k: .955, n: 90 })); c.stroke(trace(f, { y, k: .885, n: 90 }));
  fringe(G, f, 74, .892, .95, 7, { y, seed: 5, rough: .02 }); c.fillStyle = UP; c.fill(G); // the band round the rim
  // the skin itself: ripples that leave the mouth and break around the eyes
  for (let k = 1.3, i = 0; k < 4.6; k += .185, i++) { const n = 58; for (let j = 0; j < n; j++) { const a = (j + (i % 2) * .5) / n * TAU, b = a + TAU / n * .86, u = m(a), v = m(b), x0 = u.x * k, y0 = my + u.y * k, x1 = v.x * k, y1 = my + v.y * k, x = (x0 + x1) / 2, Y = (y0 + y1) / 2, e = f(Math.atan2((Y - y) / h, x / w)); if (Math.hypot(x, Y - y) > Math.hypot(e.x, e.y) * .85 || inEye(x, Y) || (Math.abs(x) < w * .085 && Y < my - mh * 1.12 && Y > y - h * .42)) continue; const fat = 3.6 + 2.6 * Math.sin(j * .5 + i * .8); D.moveTo(x0, y0), D.quadraticCurveTo(x, Y + fat, x1, y1), D.quadraticCurveTo(x, Y - fat, x0, y0); } }
  c.fillStyle = '#8f7fc4'; c.fill(D);
  // nose, and rays round the eyes, open or not
  const ny0 = y - h * .4, ny1 = my - mh * 1.2, nw = w * .055; const N = new Path2D(`M${-nw * .5} ${ny0}Q${-nw * .55} ${lerp(ny0, ny1, .6)} ${-nw * 1.6} ${ny1 - 12}Q0 ${ny1 + 16} ${nw * 1.6} ${ny1 - 12}Q${nw * .55} ${lerp(ny0, ny1, .6)} ${nw * .5} ${ny0}Q0 ${ny0 - 20} ${-nw * .5} ${ny0}Z`); c.fillStyle = COAL; c.fill(N); c.strokeStyle = BONE; c.lineWidth = 4; c.stroke(N);
  for (const [i, [u, v]] of eyes.entries()) burst(c, u * w, y + v * h, er * 1.22, er * 1.44, 30, { color: BONE, w: 3, seed: i + 2, rough: .3 }); c.restore();
}
