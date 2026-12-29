// Ernst Chladni, 1787, went from town to town with a brass plate, a violin bow and some sand. At most pitches the plate only grumbles.
// At a few exact ones it stands up and sings, and the sand runs away to wherever nothing moves.
// Here the plate is a net of five by five. Its songs are the eigenvectors of the net; between the dots they are cosines, exactly.
import { TAU, clamp, dist, ease, hash, lerp, rng } from '../util.js';
import { make } from '../graph.js';
import { blob, text } from '../ink.js';
import { answer, chords, songsOf } from './drum-maths.js';
import { BLOOD, BONE, BRASS, COAL, burst, gaze, gouge, teeth } from './cut.js';
import { DOWN, DUSK, LIFT, NIGHT, SKIN, UP, cutline, hum, sing, tint, voice } from './drum-art.js';

const N = 5, TURNS = 3, LOW = Math.log2(.56), HIGH = Math.log2(2.86), SHARP = .0095, GRID = 48, STILL = .09;
const NET = make.grid(N, N), CH = chords(songsOf(NET)).slice(1).map(c => { // bowed at a corner, a note answers with whatever part of its dance that corner takes part in
  const a = answer(c, 0), m = Math.max(...a.map(Math.abs)), p = Math.log2(Math.sqrt(c.note)); return { note: c.note, many: c.moves.length, p, turn: (p - LOW) / (HIGH - LOW) * TURNS, u: a.map(x => x / m) }; });
// The same dances on the whole plate and not only at the dots: sums of cos(aπx)·cos(bπy).
const part = Array.from({ length: N }, (_, a) => 2 - 2 * Math.cos(a * Math.PI / N)), cosAt = (a, x) => (a ? Math.SQRT2 : 1) * Math.cos(a * Math.PI * x);
for (const c of CH) { const F = c.f = new Float32Array(GRID * GRID); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (Math.abs(part[a] + part[b] - c.note) < 1e-6) { const w = cosAt(a, .1) * cosAt(b, .1); for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) F[y * GRID + x] += w * cosAt(a, (x + .5) / GRID) * cosAt(b, (y + .5) / GRID); } let m = 0; for (let i = 0; i < N * N; i++) { const [x, y] = [i % N, i / N | 0].map(k => (k + .5) / N); let s = 0; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (Math.abs(part[a] + part[b] - c.note) < 1e-6) s += cosAt(a, .1) * cosAt(b, .1) * cosAt(a, x) * cosAt(b, y); m = Math.max(m, Math.abs(s)); } for (let i = 0; i < F.length; i++) F[i] /= m; }
const quiet = k => [...CH[k].u].flatMap((x, i) => Math.abs(x) < 1e-6 ? [i] : []);
export const BEDS = [quiet(0), quiet(1), quiet(CH.findIndex(c => c.many === 4))]; // who sleeps, and through what
export const lulls = L => CH.map((_, k) => k).filter(k => L.every(i => Math.abs(CH[k].u[i]) < 1e-6)); // the songs that wake nobody in L
export const plateChords = CH;

export function plate(g) {
  const st = { turn: .02, held: null, task: 0, hold: 0, loud: 0, at: -1, found: new Set(), spin: 0, wob: 0, done: false, caps: new Map() }, u = new Float32Array(N * N), F = new Float32Array(GRID * GRID), v = new Float32Array(N * N);
  const many = 2400, sx = new Float32Array(many), sy = new Float32Array(many), R = rng(5); for (let i = 0; i < many; i++) { sx[i] = R(); sy[i] = R(); } let B, drone = {};
  const lay = () => { const T = g.tall; B = T ? { s: 620, x: 0, y: -g.hh + 26 + 330, cx: -36, cy: g.hh - 248, R: 218 } : { s: 604, x: -g.hw + 334, y: 4, cx: Math.min(g.hw - 262, 356), cy: 24, R: 222 }; B.k = B.s / N; }; lay();
  const seat = i => ({ x: B.x - B.s / 2 + (i % N + .5) * B.k, y: B.y - B.s / 2 + ((i / N | 0) + .5) * B.k }), NEED = -TAU * .11; // NEED: where the beak touches the record
  const groove = turn => B.R * lerp(.9, .4, turn / TURNS), mark = turn => { const a = NEED + (st.turn - turn) * TAU, r = groove(turn); return { x: B.cx + Math.cos(a) * r, y: B.cy + Math.sin(a) * r }; };
  const beds = () => st.done ? [] : BEDS[st.task]; for (const i of beds()) st.caps.set(i, 1);
  const tune = () => { // how much of every song there is at this pitch
    const p = lerp(LOW, HIGH, st.turn / TURNS); u.fill(0); F.fill(0); st.loud = 0; st.at = -1; const how = CH.map(c => { const d = Math.max(0, Math.abs(p - c.p) - .004) / SHARP; return 1 / (1 + d * d); });
    how.forEach((L, k) => { if (L > st.loud) { st.loud = L; st.at = k; } }); how.forEach((x, k) => { const L = k === st.at ? x : x * (1 - st.loud); if (L < .004) return; const c = CH[k]; for (let i = 0; i < u.length; i++) u[i] += L * c.u[i]; for (let i = 0; i < F.length; i++) F[i] += L * c.f[i]; }); st.hz = 190 * 2 ** p; };
  const next = () => {
    st.hold = 0; const b = [...beds()]; st.task++; for (let i = 0; i < 5; i++) sing(g, st.hz * [1, 2, 3, 4, 5][i], .17 / (i + 1), 2, i * .07, .02); b.forEach(i => { const q = seat(i); g.sparks(q.x, q.y - 20, 2, ['#ff6f91', BONE]); });
    if (st.task === BEDS.length) { st.done = true; st.caps.forEach((_, i) => st.caps.set(i, 0)); g.win({ say: 'physicists call the still ones “nodes”. sorry about that.', words: ['eigenvector'] }); return; }
    g.say(['', 'nobody woke. now nine are asleep.', 'and now fifteen. the other ten would like to dance.'][st.task]); st.caps.forEach((_, i) => st.caps.set(i, 0)); for (const i of BEDS[st.task]) st.caps.set(i, st.caps.get(i) ?? 0); };
  g.say('five are asleep. turn the record. find a song that lets them.'); g.after(1.4, () => { if (!st.held && st.turn < .05) g.ghost(steer(.2)); });
  const rim = a => () => ({ x: B.cx + Math.cos(a) * B.R * .7, y: B.cy + Math.sin(a) * B.R * .7 }), steer = d => [{ from: rim(2.5), to: rim(2.5 + clamp(d * TAU, -2, 2)) }]; // as far as it has to go, not merely which way
  const spinTo = d => { st.turn = clamp(st.turn + d, 0, TURNS); if (st.turn === 0 || st.turn === TURNS) st.spin = 0; };
  return {
    par: 8, st, chords: CH, resize: lay, get B() { return B; },
    down(p) { if (dist(p, { x: B.cx, y: B.cy }) < B.R * 1.12) { st.held = { a: Math.atan2(p.y - B.cy, p.x - B.cx) }; st.spin = 0; } else { const X = (p.x - B.x) / B.s + .5, Y = (p.y - B.y) / B.s + .5; if (X > 0 && X < 1 && Y > 0 && Y < 1) { g.sound.noise(.12, 2400, .2, 900); for (let i = 0; i < many; i++) { const d = Math.hypot(sx[i] - X, sy[i] - Y); if (d < .16) { const a = R() * TAU, q = .1 + R() * .12; sx[i] = clamp(sx[i] + Math.cos(a) * q, .004, .996); sy[i] = clamp(sy[i] + Math.sin(a) * q, .004, .996); } } } } return true; },
    move(p) { const H = st.held; if (!H) return true; const a = Math.atan2(p.y - B.cy, p.x - B.cx); let d = a - H.a; d -= Math.round(d / TAU) * TAU; H.a = a; spinTo(d / TAU); st.spin = lerp(st.spin, d / TAU * 30, .3); return true; },
    up() { st.held = null; return true; },
    key(k) { const D = { ArrowRight: .012, ArrowLeft: -.012, ArrowUp: .06, ArrowDown: -.06 }[k]; if (D) { spinTo(D); st.spin = 0; return true; } if (k === 'Enter' || k === ' ') { const c = CH.find(c => c.turn > st.turn + .01) ?? CH[0]; g.tween(st, { turn: c.turn }, .6); return true; } },
    hint() { if (st.done) return steer(.2); const k = lulls(BEDS[st.task]).sort((a, b) => Math.abs(CH[a].turn - st.turn) - Math.abs(CH[b].turn - st.turn))[0], d = CH[k].turn - st.turn; g.say(Math.abs(d) < .03 ? 'there. hold it.' : `${d > 0 ? 'higher' : 'lower'}. ${Math.abs(d) > .8 ? 'a good deal.' : Math.abs(d) > .25 ? 'a bit.' : 'a hair.'}`); return Math.abs(d) < .03 ? [] : steer(d); },
    update(dt) {
      if (st.held) st.spin *= Math.exp(-14 * dt); else { spinTo(st.spin * dt); st.spin *= Math.exp(-5 * dt); let c = null; for (const x of CH) if (Math.abs(x.turn - st.turn) < .05 && Math.abs(st.spin) < .12 && (!c || Math.abs(x.turn - st.turn) < Math.abs(c.turn - st.turn))) c = x; if (c) st.turn += (c.turn - st.turn) * (1 - Math.exp(-dt * 9)); }
      tune(); const L = st.loud, w = 4.4 * 2 ** lerp(0, 1.3, st.turn / TURNS); st.ph = (st.ph ?? 0) + dt * w; const s = Math.cos(st.ph); for (let i = 0; i < v.length; i++) v[i] = u[i] * s; st.wob = lerp(st.wob, 1 - L, Math.min(1, dt * 8));
      hum(g, drone, st.hz, .05 + .12 * L, { edge: L > .8 ? 'triangle' : 'sine' }); if (L > .8 && st.at >= 0 && st.was !== st.at) { st.was = st.at; for (let i = 1; i < 5; i++) sing(g, st.hz * i, .13 / i, 1.6, i * .05, .03); if (!st.found.has(st.at)) { st.found.add(st.at); const q = mark(CH[st.at].turn); g.sparks(q.x, q.y, 8, [UP, BONE]); if (st.done) g.say(st.found.size === CH.length ? 'thirteen notes. that is all of them, for ever.' : `${st.found.size} of its ${CH.length} notes.`); } } if (L < .3) st.was = -1;
      const calm = L > .9 && beds().every(i => Math.abs(u[i]) < STILL); st.hold = st.done ? 0 : clamp(st.hold + (calm ? dt : -dt * 2), 0, 2); if (st.hold > 1.1 && !st.done) next();
      const want = new Set(beds()); for (const [i, k] of st.caps) { const q = clamp(k + (want.has(i) ? dt : -dt) * 3); if (!q && !want.has(i)) st.caps.delete(i); else st.caps.set(i, q); } for (const i of want) if (!st.caps.has(i)) st.caps.set(i, 0);
      // sand: thrown about where the plate moves, left alone where it does not
      const loose = Math.sqrt(dt) * .16 * (1 - L), run = 1 - Math.exp(-dt * 3.2 * L), creep = Math.sqrt(dt) * .1 * L, fat = Math.sqrt(dt) * .022, S = Math.sqrt(dt) * .3 * L;
      for (let i = 0; i < many; i++) { const X = clamp(sx[i] * GRID - .5, 1, GRID - 2.01), Y = clamp(sy[i] * GRID - .5, 1, GRID - 2.01), x = X | 0, y = Y | 0, a = X - x, b = Y - y, q = y * GRID + x, A = F[q], C = F[q + 1], D = F[q + GRID], E = F[q + GRID + 1], f = (A * (1 - a) + C * a) * (1 - b) + (D * (1 - a) + E * a) * b, gx = ((C - A) * (1 - b) + (E - D) * b) * GRID, gy = ((D - A) * (1 - a) + (E - C) * a) * GRID, m = Math.hypot(gx, gy) + .05;
        const far = clamp(f / m, -.12, .12) * run, hop = loose + fat + S * Math.abs(f), along = (R() - .5) * creep; sx[i] += (R() - .5) * hop - gx / m * far - gy / m * along; sy[i] += (R() - .5) * hop - gy / m * far + gx / m * along; if (sx[i] < .006 || sx[i] > .994) sx[i] = clamp(sx[i], .006, .994); if (sy[i] < .006 || sy[i] > .994) sy[i] = clamp(sy[i], .006, .994); } // towards the nearest line of stillness, then along it
    },
    under(c, t) { g.film('plate', 7, (c, t) => { board(c, t); }); sand(c); dots(c, t); disc(c, t); },
  };
  function board(c, t) {
    const { x, y, s } = B, h = s / 2 + 14, E = new Path2D(), T = new Path2D(), n = 26; c.fillStyle = SKIN; c.strokeStyle = BONE; c.lineJoin = 'round';
    for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const f = (i + .5) / n * 2 - 1, q = (a, b) => [[a, -b], [b, a], [-a, b], [-b, -a]][k], [x0, y0] = q(f * (h - 4), h + 4), [x1, y1] = q(f * (h + 8) + hash(i, k) * 3, h + 22 + 6 * hash(i, k, 2)); gouge(E, x + x0, y + y0, x + x1, y + y1, 3.6); }
    c.fillStyle = '#5b4a86'; c.fill(E); c.fillStyle = SKIN; c.beginPath(); c.rect(x - h, y - h, 2 * h, 2 * h); c.fill(); c.lineWidth = 6; c.stroke(); // the frame, with little gold cuts in it
    for (let k = 0; k < 4; k++) for (let i = 0; i < 20; i++) { const f = (i + .5) / 20 * 2 - 1, q = (a, b) => [[a, -b], [b, a], [-a, b], [-b, -a]][k], [x0, y0] = q(f * (h - 14) - 8, h - 8), [x1, y1] = q(f * (h - 14) + 8, h - 8); gouge(T, x + x0, y + y0, x + x1, y + y1, 3.4); } c.fillStyle = UP; c.fill(T);
    c.fillStyle = NIGHT; c.beginPath(); c.rect(x - s / 2, y - s / 2, s, s); c.fill(); c.lineWidth = 2.5; c.stroke();
    const P = new Path2D(); for (const [a, b] of NET.edges) cutline(P, seat(a), seat(b), 8); c.fillStyle = '#5b4a9c'; c.fill(P);
  }
  function sand(c) { const P = new Path2D(), { x, y, s } = B, z = g.tall ? 4.2 : 3.3; for (let i = 0; i < many; i++) P.rect(x + (sx[i] - .5) * s - z / 2, y + (sy[i] - .5) * s - z / 2, i % 3 ? z : z * 1.5, z); c.fillStyle = '#e6d6b4'; c.fill(P); }
  function dots(c, t) {
    const r = B.k * .24, L = st.loud, sleepy = new Set(beds());
    const b = seat(0), away = 44 + Math.sin(t * 7) * 26 * (.35 + L); c.save(); c.translate(B.x - B.s / 2 - 16, b.y + away); c.strokeStyle = BONE; c.lineWidth = 11; c.lineCap = 'round'; const W = new Path2D('M2 -100Q-26 0 2 100'); c.stroke(W); c.strokeStyle = BLOOD; c.lineWidth = 5; c.stroke(W); c.strokeStyle = BONE; c.lineWidth = 3; c.beginPath(); c.moveTo(4, -98); c.lineTo(4, 98); c.stroke(); c.restore(); // the bow
    for (let i = 0; i < u.length; i++) { const q = seat(i), k = st.caps.get(i) ?? 0, bad = sleepy.has(i) && Math.abs(u[i]) > STILL && L > .35, sh = (st.wob * .5 + (bad ? .9 : 0)) * 2.4, x = q.x + hash(i, t * 30 | 0) * sh, y = q.y + hash(i, t * 30 | 0, 3) * sh; c.fillStyle = NIGHT; c.beginPath(); c.arc(x, y, r * 1.28, 0, TAU); c.fill(); voice(c, x, y, r, v[i] * L, { seed: i + 2, t, rays: true, still: Math.abs(u[i]) < STILL || L < .3, lw: 3 });
      if (k > .01) { c.save(); c.translate(x, y - r * .72 * (1 + .2 * v[i])); c.scale(k, k); c.rotate(-.16 + (bad ? Math.sin(t * 24) * .2 : Math.sin(t * 1.4 + i) * .05)); const H = new Path2D(`M${-r * .72} ${r * .1}Q${-r * .3} ${-r * 1.02} ${r * .62} ${-r * .9}Q${r * .5} ${-r * .5} ${r * .72} ${r * .1}Q0 ${-r * .16} ${-r * .72} ${r * .1}Z`); c.fillStyle = bad ? BLOOD : '#ff6f91'; c.strokeStyle = BONE; c.lineWidth = 3; c.lineJoin = 'round'; c.fill(H); c.stroke(H); c.fillStyle = BONE; c.beginPath(); c.arc(r * .68, -r * .9, r * .19, 0, TAU); c.fill(); c.restore(); } }
  }
  function disc(c, t) { // a record with every song on it. where the beak goes, that is what sounds
    const { cx, cy, R } = B, rot = st.turn * TAU, L = st.loud; burst(c, cx, cy, R * 1.05, R * (1.13 + .05 * L * Math.sin(t * 18)), 64, { color: '#5b4a86', w: 3.4, rough: .5, rot });
    c.fillStyle = COAL; c.strokeStyle = BONE; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = LIFT; c.lineWidth = 1.6; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(cx, cy, R * (.95 - i * .066), rot + i, rot + i + 5.2); c.stroke(); }
    const P = new Path2D(); for (let i = 0; i <= 150; i++) { const q = mark(i / 150 * TURNS); i ? P.lineTo(q.x, q.y) : P.moveTo(q.x, q.y); } c.strokeStyle = '#8f7fc4'; c.lineWidth = 3; c.stroke(P); const Q = new Path2D(); for (let i = 0; i <= 36 * TURNS; i++) { const a = mark(i / 36), k = 1 + (i % 9 ? .035 : .07), d = Math.hypot(a.x - cx, a.y - cy); gouge(Q, a.x, a.y, cx + (a.x - cx) * (1 + k * R * .06 / d), cy + (a.y - cy) * (1 + k * R * .06 / d), 1.6); } c.fillStyle = '#8f7fc4'; c.fill(Q);
    for (const k of st.found) { const q = mark(CH[k].turn), on = k === st.at && L > .8; c.fillStyle = on ? BONE : UP; c.strokeStyle = COAL; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, on ? 12 : 8.5, 0, TAU); c.fill(); c.stroke(); }
    c.save(); c.translate(cx, cy); c.rotate(rot); c.fillStyle = BLOOD; c.strokeStyle = BONE; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, R * .33, 0, TAU); c.fill(); c.stroke(); teeth(c, 0, 0, R * .33, 26, -R * .05, { color: COAL }); CH.forEach((_, k) => { const a = k / CH.length * TAU; c.fillStyle = st.found.has(k) ? UP : COAL; c.beginPath(); c.arc(Math.cos(a) * R * .22, Math.sin(a) * R * .22, 6, 0, TAU); c.fill(); }); gaze(c, 0, 0, R * .14, { open: st.done ? 1 : clamp(L * 1.2, .1), iris: UP, t, rot: -rot }); c.restore();
    if (st.hold > .05) { c.strokeStyle = UP; c.lineWidth = 9; c.lineCap = 'butt'; c.beginPath(); c.arc(cx, cy, R * 1.0, NEED, NEED + TAU * clamp(st.hold / 1.1)); c.stroke(); }
    // the bird that reads it
    const q = mark(st.turn), a = NEED, bx = q.x + Math.cos(a) * 118, by = q.y + Math.sin(a) * 118; c.save(); c.translate(bx, by); c.rotate(a); const j = L > .5 ? Math.abs(Math.sin(t * 17)) * .1 * L : 0; c.lineJoin = c.lineCap = 'round';
    const neck = new Path2D('M10 0Q80 -14 190 40Q300 80 420 60'); c.strokeStyle = BONE; c.lineWidth = 62; c.stroke(neck); c.strokeStyle = SKIN; c.lineWidth = 53; c.stroke(neck); const fe = new Path2D(); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) gouge(fe, 44 + i * 16, s * 14 + i * i * .5 - 2, 66 + i * 16, s * 20 + i * i * .55 - 2, 4.5); c.fillStyle = '#8f7fc4'; c.fill(fe);
    for (const [s, k] of [[1, j], [-1, 0]]) { c.save(); c.rotate(k * s); c.fillStyle = BRASS; c.strokeStyle = BONE; c.lineWidth = 4; const M = new Path2D(s > 0 ? 'M-22 4L-102 9Q-60 25 -16 23Z' : 'M-24 -18Q-90 -14 -118 0Q-80 5 -18 6Z'); c.fill(M); c.stroke(M); c.restore(); } c.fillStyle = SKIN; c.strokeStyle = BONE; c.lineWidth = 5; const H = blob(4, 0, 34, { seed: 6 }); c.fill(H); c.stroke(H); gaze(c, 0, -5, 19, { t, look: null, iris: UP, rot: -a * 0, open: L > .5 ? 1 : .62 }); c.restore();
  }
}
