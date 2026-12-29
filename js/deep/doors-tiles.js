// The puzzle that drove the world crazy in 1880, made small enough to draw all of it: five tiles, a hole, 720 positions.
// Two of the tiles have changed places. It cannot be put right, and the whole map says why: it comes in two pieces.
import { ease, hash, lerp } from '../util.js';
import { rope, text } from '../ink.js';
import { BLOOD, BONE, BRASS, COAL, ROSE, SOOT, VERDIGRIS, burst, gouge, hatch, relief, teeth } from './cut.js';
import { FERN, MOSS, NIGHT, PINE, TAU, centre, clamp, cuts, keyhole, light, near, poly, sheet } from './doors-kit.js';
import * as M from './doors-maths.js';

const SPOT = k => [k % 3, Math.floor(k / 3)];

export default g => {
  const st = { s: M.SWAPPED, moves: 0, locked: false, floor: 0, marks: [], pair: 0, one: 0, fade: 0, poster: 1, a: 0, b: 0, gone: false, drag: null, turn: 0, tilt: .35, spin: .22, off: [0, .8], sway: 0, been: [[M.SWAPPED, null]] }; let C, X, Y, P;
  const T = [1, 2, 3, 4, 5].map(n => ({ n, x: 0, y: 0, k: M.SWAPPED.indexOf(n), sh: 0 }));
  const lay = () => { if (g.tall) { C = Math.min(212, (g.hw * 2 - 50) / 3); X = -C; Y = g.hh * .3 - C * .5; const a = 20 - g.hh, b = g.hh * .3 - C - 52; /* the room there is above the board */ P = { x: 0, y: Math.min(-g.hh * .56, (a + b) / 2), k: Math.min(1.12, g.hw / 330, (b - a) / 294) }; } else { C = Math.min(212, (g.hh * 2 - 230) / 2); const w = C * 3 + 380; X = w / 2 - C * 2.5 - 10; Y = -C * .5 - 26; P = { x: -w / 2 + 165, y: -26, k: 1 }; } for (const o of T) Object.assign(o, where(o.k)); };
  const where = k => { const [u, v] = SPOT(k); return { x: X + u * C, y: Y + v * C }; }, hole = () => st.s.indexOf('.'); lay();
  g.say('two tiles are the wrong way round. slide them home.');
  const slide = (k, { quick = false, quiet = false } = {}) => { const h = hole(); if (!M.touching(k, h)) return false; const a = [...st.s]; a[h] = a[k]; a[k] = '.'; const was = st.s; st.s = a.join(''); T[a[h] - 1].k = h; st.been.push([st.s, was]); if (!quiet) { g.sound.noise(.07, 420, quick ? .1 : .22, 260); g.sound.note(+a[h] + (h > 2 ? 0 : 3), quick ? .1 : .2, .04, .3); } return true; };
  function touch(k) { if (st.locked) return; if (k === hole()) { g.sound.tick(); return; } if (!slide(k)) { T.find(o => o.k === k).sh = .4; g.sound.no(); return; } st.moves++; const n = st.moves; if (n === 5) g.say('sam loyd offered 1000 dollars. his had fifteen tiles.'); if (n === 14) g.say('in 1880 whole offices played it instead of working.'); if (n === 24) g.say('nobody ever collected it.'); if (n === 32) g.say('you know what the bell is for.'); }
  const cell = p => { const u = Math.round((p.x - X) / C), v = Math.round((p.y - Y) / C); return u < 0 || u > 2 || v < 0 || v > 1 ? -1 : v * 3 + u; };
  // ── the two pieces, each on a ball. Swap the names of 4 and 5 and one becomes the other: so the second is drawn as the first in a mirror.
  let one, two; const build = () => { if (one) return; one = M.ball(M.HOME); const w = M.world(M.SWAPPED), P = Float32Array.from(one.P); for (let i = 0; i < P.length; i += 3) P[i] *= -1; two = { ...w, P }; for (const o of [one, two]) { o.q = new Float32Array(o.L.length * 3); o.far = Math.max(...o.D.values()); } }; build();
  const spread = (W, from) => { const nx = W.L.map(() => []); for (const [a, b] of W.E) { nx[a].push(b); nx[b].push(a); } W.d = M.spread(W.L.length, W.ix.get(from), i => nx[i]).d; W.far = Math.max(...W.d); };
  const seat = i => g.tall ? { x: 0, y: (i ? 1 : -1) * (g.hh * .5 - 6) - 22, R: Math.min(g.hw - 34, g.hh * .5 - 32) } : { x: (i ? 1 : -1) * Math.min(g.hw * .5, g.hh + 6), y: -12, R: Math.min(g.hw * .5 - 24, g.hh - 34) };
  function globe(c, W, i, f, t, hot, cold) {
    const { x, y, R } = seat(i), a = st.turn * (i ? -1 : 1) + st.off[i], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(st.tilt), sb = Math.sin(st.tilt), Q = W.q, lim = f * (W.far + 1);
    for (let k = 0; k < 360; k++) { const u = W.P[k * 3], v = W.P[k * 3 + 1], w = W.P[k * 3 + 2], X1 = u * ca - w * sa, Z1 = u * sa + w * ca, Y1 = v * cb - Z1 * sb, Z = v * sb + Z1 * cb, p = R * .9 / (1 - Z * .16); Q[k * 3] = x + X1 * p; Q[k * 3 + 1] = y + Y1 * p; Q[k * 3 + 2] = Z; }
    c.fillStyle = COAL; c.beginPath(); c.arc(x, y, R * (.4 + .6 * Math.min(1, f * 3)) * 1.02, 0, TAU); c.fill(); if (f > .2) burst(c, x, y, R * .12, R * .98, 60, { color: NIGHT, w: 7, rough: .05, seed: 5 + i, rot: a * .2 });
    const L = [new Path2D(), new Path2D(), new Path2D()], P = [new Path2D(), new Path2D(), new Path2D()], z = v => v < -.25 ? 0 : v < .2 ? 1 : 2;
    for (const [a, b] of W.E) { const d = Math.max(W.d[a], W.d[b]); if (d > lim) continue; const k = L[z((Q[a * 3 + 2] + Q[b * 3 + 2]) / 2)]; k.moveTo(Q[a * 3], Q[a * 3 + 1]); k.lineTo(Q[b * 3], Q[b * 3 + 1]); }
    for (let k = 0; k < 360; k++) { if (W.d[k] > lim) continue; const j = z(Q[k * 3 + 2]), r = [2, 3.2, 5][j] * R / 290; P[j].moveTo(Q[k * 3] + r, Q[k * 3 + 1]); P[j].arc(Q[k * 3], Q[k * 3 + 1], r, 0, TAU); }
    c.lineCap = 'round'; const u = R / 290; for (let j = 0; j < 3; j++) { if (j === 2) { c.strokeStyle = COAL; c.lineWidth = 12 * u; c.stroke(L[2]); } c.strokeStyle = [MOSS, FERN, BONE][j]; c.lineWidth = [1.6, 2.4, 4.4][j] * u; c.stroke(L[j]); c.fillStyle = [MOSS, cold, hot][j]; c.fill(P[j]); }
    return (s, lift = 1) => { const k = W.ix.get(s); return { x: Q[k * 3], y: Q[k * 3 + 1], z: Q[k * 3 + 2] }; };
  }
  function tile(c, o, k = C, { hot = false, plain = false } = {}) { // a block of wood with a number cut in it
    const w = k / 2 - k * .028, Q = sheet(-w, -w, w * 2, w * 2, { seed: o.n + 3, rough: k * .012, step: k * .3 }), odd = o.n > 3; relief(c, Q, { fill: odd ? BLOOD : COAL, line: BONE, lw: k * .028 }); if (!plain) { c.save(); c.clip(Q); const L = []; for (let i = 0; i < 13; i++) { const y = -w + (i + .5) * w * 2 / 13, b = hash(o.n, i) * 5; L.push([-w, y, -w * .45 + hash(o.n, i, 3) * 14, y + b, 2.2, b], [w, y, w * .45 + hash(o.n, i, 4) * 14, y - b, 2.2, b]); } cuts(c, L, odd ? COAL : MOSS); c.restore(); }
    text(c, o.n, 0, k * .03, k * .62, { color: BONE, weight: 800, outline: odd ? BLOOD : COAL });
  }
  const board = (c, t) => {
    const a = 1 - st.fade; if (a <= 0) return; c.save(); if (st.fade) { const m = { x: lerp(X + C, seat(0).x, st.fade), y: lerp(Y + C / 2, seat(0).y, st.fade) }, z = lerp(1, .04, st.fade); c.translate(m.x, m.y); c.scale(z, z); c.translate(-X - C, -Y - C / 2); }
    const e = C * .1, F = sheet(X - C / 2 - e, Y - C / 2 - e, C * 3 + e * 2, C * 2 + e * 2, { seed: 9, rough: 5 }); relief(c, F, { fill: SOOT, lw: 6 }); const L = []; for (let i = 0; i < 30; i++) { const x = X - C / 2 + i * C * 3 / 29; L.push([x, Y - C / 2 - e + 4, x + 4, Y - C / 2 - 3, 2.6], [x, Y + C * 1.5 + e - 4, x + 4, Y + C * 1.5 + 3, 2.6]); } cuts(c, L, FERN);
    for (let k = 0; k < 6; k++) { const [u, v] = SPOT(k), q = where(k), lit = (u + v) % 2, R = new Path2D(); R.rect(q.x - C / 2, q.y - C / 2, C, C); c.fillStyle = lit ? PINE : '#07100b'; c.fill(R); if (st.floor > 0) { c.globalAlpha = st.floor; c.fillStyle = lit ? BRASS : COAL; c.fill(R); hatch(c, R, q.x, q.y, C * .7, { gap: 13, w: 2, color: lit ? COAL : BRASS, rot: lit ? .7 : -.7, seed: k }); c.globalAlpha = 1; } }
    for (const o of [...T].sort((p, q) => (Math.abs(p.x - where(p.k).x) + Math.abs(p.y - where(p.k).y)) - (Math.abs(q.x - where(q.k).x) + Math.abs(q.y - where(q.k).y)))) { c.save(); c.translate(o.x + (o.sh > 0 ? Math.sin(o.sh * 60) * o.sh * 22 : 0), o.y); tile(c, o); c.restore(); } c.restore();
  };
  const poster = (c, t) => { // the handbill
    const a = st.poster; if (a <= 0) return; const { x, y, k } = P, w = g.tall ? 270 : 145, h = g.tall ? 138 : 246; c.save(); c.translate(x, y - (1 - a) * g.hh * 2.4); c.rotate(-.025 + (1 - a) * .4); c.scale(k, k); const Q = sheet(-w, -h, w * 2, h * 2, { seed: 12, rough: 4 }); relief(c, Q, { fill: BONE, line: COAL, lw: 5 }); const I = sheet(-w + 11, -h + 11, w * 2 - 22, h * 2 - 22, { seed: 14, rough: 2 }); c.strokeStyle = COAL; c.lineWidth = 2.6; c.stroke(I);
    const O = g.tall ? { b: [134, 0, 70], t: [-126, -50], s: [-126, 18] } : { b: [0, 66, 74], t: [0, -168], s: [0, -98] }; text(c, '1000', O.t[0], O.t[1], g.tall ? 82 : 92, { color: BLOOD, weight: 800 }); text(c, 'dollars', O.s[0], O.s[1], g.tall ? 44 : 46, { weight: 800, color: COAL }); if (g.tall) text(c, 'if it ends like this:', -126, 74, 24, { color: COAL }); else text(c, 'if it ends like this:', 0, -36, 25, { color: COAL });
    const [bx, by, q] = O.b; for (let i = 0; i < 6; i++) { const [u, v] = SPOT(i), X = bx + (u - 1) * q, Y = by + (v - .5) * q + (g.tall ? 0 : 20); if (i === 5) { c.fillStyle = '#cfc6ad'; c.fillRect(X - q * .45, Y - q * .45, q * .9, q * .9); continue; } c.save(); c.translate(X, Y); tile(c, { n: i + 1 }, q * .98, { plain: true }); c.restore(); }
    if (st.one > 0) { const y0 = by + (g.tall ? 0 : 20) + q * 1.12, f = st.one; c.lineCap = 'round'; for (const [col, lw] of [[COAL, 12], [BLOOD, 6]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(bx - q, y0 - 6); c.quadraticCurveTo(bx - q / 2, y0 + 26 * f, bx, y0 - 6); c.stroke(); } } c.restore(); };
  // One mark for every swap. Black, brass, black, brass: whatever comes home comes home on an even one.
  const tally = c => { const n = st.marks.length, q = Math.min(54, C * .27); if (!n || st.fade >= 1) return; c.save(); c.globalAlpha = 1 - st.fade; const x0 = X + C - (Math.max(n, 4) - 1) * q * .62, y = Y + C * 1.5 + C * .1 + (g.tall ? 46 : 36); st.marks.forEach((m, i) => { const x = x0 + i * q * 1.24, k = m.k * q * .38, R = poly(x - k, y - k, x + k, y - k, x + k, y + k, x - k, y + k); relief(c, R, { fill: i % 2 ? COAL : BRASS, line: BONE, lw: 3.4 }); }); c.restore(); };
  return {
    par: 12, st, resize: lay, idle: () => !st.locked,
    update(dt) { for (const o of T) { const w = where(o.k), D = st.drag; if (D?.o === o) { o.x = w.x + D.x; o.y = w.y + D.y; } else { o.x = near(o.x, w.x, 22, dt); o.y = near(o.y, w.y, 22, dt); } o.sh = Math.max(0, o.sh - dt); } if (!st.held) { st.turn += st.spin * dt; st.spin += ((st.sway ? .2 * Math.cos((g.t - st.sway) * .4) : .22) - st.spin) * Math.min(1, dt * 1.5); } },
    down(p) { if (st.a > .9) { st.held = p; return true; } if (st.locked) return; const k = cell(p); if (k < 0) return; const o = T.find(o => o.k === k), h = hole(); st.press = { p, k }; if (o && M.touching(k, h)) { const a = where(k), b = where(h); st.drag = { o, x: 0, y: 0, dx: Math.sign(b.x - a.x), dy: Math.sign(b.y - a.y) }; } return true; },
    move(p) { if (st.held) { const d = p.x - st.held.x; st.turn += d / 260; st.spin = clamp(d / 260 * 60, -4, 4) || st.spin; st.tilt = clamp(st.tilt + (p.y - st.held.y) / 400, -1.2, 1.2); st.held = p; return true; } const D = st.drag; if (D) { D.x = D.dx * clamp((p.x - st.press.p.x) * D.dx, 0, C); D.y = D.dy * clamp((p.y - st.press.p.y) * D.dy, 0, C); } },
    up(p) { if (st.held) { st.held = null; return; } const Q = st.press, D = st.drag; st.press = st.drag = null; if (!Q || st.locked) return; const far = D ? Math.abs(D.x) + Math.abs(D.y) : 0, still = Math.hypot(p.x - Q.p.x, p.y - Q.p.y) < 20; if (D && far > C * .3 || still) touch(Q.k); },
    key(k) { const d = { ArrowLeft: 1, ArrowRight: -1, ArrowUp: 3, ArrowDown: -3 }[k]; if (!d || st.locked) return false; const h = hole(), n = h + d; if (n >= 0 && n < 6 && M.touching(h, n)) touch(n); else g.sound.tick(); return true; },
    under(c, t) {
      if (st.a <= 0) burst(c, X + C, Y + C / 2, C * 1.2, C * 3.4, 64, { color: NIGHT, w: 10, seed: 8, rough: .1 });
      if (st.a > 0) { const at = globe(c, two, 0, st.a, t, BRASS, '#8a6a10'); if (st.a > .3) { const L = []; let q; const tr = new Path2D(); let any = false; for (const [s, was] of st.been) { if (!was) continue; const a = at(was), b = at(s); if (a.z + b.z > .1) { tr.moveTo(a.x, a.y); tr.lineTo(b.x, b.y); any = true; } } if (any) { c.strokeStyle = COAL; c.lineWidth = 13; c.stroke(tr); c.strokeStyle = BRASS; c.lineWidth = 6.5; c.stroke(tr); } } const y = at(st.s); if (y.z > -.2) light(c, y.x, y.y, 12, t); else { c.fillStyle = BRASS; c.beginPath(); c.arc(y.x, y.y, 5, 0, TAU); c.fill(); } }
      if (st.b > 0) { const at = globe(c, one, 1, st.b, t, ROSE, '#8c3a50'), y = at(M.HOME); c.save(); if (y.z < -.2) c.globalAlpha = .5; relief(c, keyhole(y.x, y.y - 9, y.z > -.2 ? 11 : 6), { fill: ROSE, line: COAL, lw: 3 }); burst(c, y.x, y.y, 24, 40, 14, { color: ROSE, w: 3.6, rot: t * .4 }); c.restore(); }
      poster(c, t); board(c, t); tally(c);
    },
    hint() { if (st.locked) return []; if (st.moves > 7) return [{ from: g.unit(centre('b-nope')) }]; const h = hole(), back = st.been[st.been.length - 1][1], k = [0, 1, 2, 3, 4, 5].filter(k => M.touching(k, h)).find(k => { const a = [...st.s]; a[h] = a[k]; a[k] = '.'; return a.join('') !== back; }); return [{ from: where(k), to: where(h) }]; },
    nope: { truth: true, after: { say: 'two worlds in one small box. no door between them.', words: ['permutation'] }, async proof() {
      st.locked = true; st.drag = null; const W = M.world(M.SWAPPED), back = W.L.length ? (() => { const L = [st.s]; const D = W.D; while (L[L.length - 1] !== M.SWAPPED) L.push(M.slides(L[L.length - 1]).find(q => D.get(q) === D.get(L[L.length - 1]) - 1)); return L; })() : []; const go = async (q, sec) => { slide(q.indexOf('.')); await g.wait(sec); };
      if (back.length > 1) { g.say('first, back to where it began.'); for (const q of back.slice(1)) await go(q, .13); await g.wait(.5); }
      g.tween(st, { floor: 1 }, .7); g.say('every slide is a swap: one tile and the hole.'); await g.wait(1.1); const mark = () => { const m = { k: 0 }; st.marks.push(m); g.tween(m, { k: 1 }, .3, ease.back); }; const turn = async (k, sec) => { slide(k); mark(); await g.wait(sec); };
      await turn(4, 1.5); g.say('and every swap changes the colour under the hole.'); await turn(1, 1.1); await turn(2, 1.1); await turn(5, 1.3); g.say('home again is the first colour again. so: an even number.'); st.marks.forEach((m, i) => g.after(i * .12, () => { g.tween(m, { k: 1.25 }, .12).then(() => g.tween(m, { k: 1 }, .2)); g.sound.note(3 + i % 2 * 2, .2); })); await g.wait(2.9);
      g.say('but swapping only 4 and 5 is one. one is odd.'); g.tween(st, { one: 1 }, .5, ease.back); g.sound.no(); for (const o of T) if (o.n > 3) o.sh = .5; await g.wait(3);
      spread(two, st.s); spread(one, M.HOME); g.say('so this is every place you can ever get to. 360.'); g.tween(st, { poster: 0 }, .7, ease.in); g.after(.45, () => g.tween(st, { a: 1 }, 2.8, ease.inOut)); await g.tween(st, { fade: 1 }, .8, ease.in); st.spin = 1.4; g.sound.slide([80, 500], 2.4, .1); for (let i = 0; i < 12; i++) g.after(i * .2, () => g.sound.note(i, .12)); await g.wait(4);
      g.say('and this is everywhere else. 360. it has the prize in it.'); st.spin = 1; for (let i = 0; i < 12; i++) g.after(i * .2, () => g.sound.note(12 - i, .12)); g.sound.slide([500, 80], 2.4, .1); await g.tween(st, { b: 1 }, 2.6, ease.inOut);
      // Both turn until the one who is lost and the thing that is wanted are at the front, each on its own ball.
      const face = (W, s, i) => { const k = W.ix.get(s) * 3, a = Math.atan2(W.P[k], W.P[k + 2]), now = st.off[i] + (i ? -1 : 1) * st.turn; return st.off[i] + Math.atan2(Math.sin(a - now), Math.cos(a - now)); }; st.spin = 0; st.sway = g.t; g.tween(st, { tilt: .2 }, 1.8); await g.tween(st.off, { 0: face(two, st.s, 0), 1: face(one, M.HOME, 1) }, 1.8, ease.inOut); g.sound.note(3, .2); g.sound.note(10, .2, .3); await g.wait(1.6);
    } },
  };

};
