// Hilbert, 1924. A hotel with a room for every number, all of them taken. It is also a snail, which explains the speed of the service.
// The rooms lie on a spiral that shrinks as it turns, so the whole endless row is on the table at once.
import { TAU, clamp, ease, hash, lerp } from '../util.js';
import { INK, blob, text } from '../ink.js';
import { critter } from '../critter.js';
import { gaze, gouge, hatch, relief } from './cut.js';
import { BONE, BRASS, COAL, DUSK, HAZE, LAPIS, ROSE, bend, digits, moon, tube } from './forever-cut.js';

const K = 12, TURN = .55, Q = TURN ** (1 / K), A0 = 1.95; // rooms in a turn; how big the next turn is. K is even, so all odd doors lie on the same spokes
const BLANKET = { old: LAPIS, late: ROSE, new: BRASS };

export function hotel(g) {
  const V = { z: 0, dive: 0 }, st = { step: 0, s: 0, m: 1, in: 0, late: 0, hold: null, busy: true, tries: 0, wake: null, bell: 0 }; // s: everyone moved this far along. m: everyone's number times this
  const seat = () => g.tall ? { x: -g.hw * .125, y: -g.hh * .46, E: Math.min(g.hw * 1.18, g.hh * .74), head: { x: -g.hw * .7, y: g.hh * .46 }, door: { x: -g.hw * .22, y: g.hh * .78 }, gone: { x: g.hw * 1.02, y: g.hh * .5 } } : { x: g.hw * .24, y: -g.hh * .13, E: g.hh * .95, head: { x: -g.hw * .3, y: g.hh * .28 }, door: { x: -g.hw * .47, y: g.hh * .74 }, gone: { x: -g.hw * 1.1, y: g.hh * .1 } };
  const place = () => { const L = seat(), f = ease.inOut(clamp(V.z / 14)); if (f) for (const o of [L.head, L.door, L.gone, L]) { o.x -= (o === L ? L.x : seat().x) * f; o.y -= seat().y * f; } return L; }; // falling in, the middle comes to the middle
  const rad = (w, L) => L.E * Q ** (w - V.z), ang = w => A0 - w * TAU / K, spot = (w, L, f = 0) => { const r = rad(w + f * K, L), a = ang(w); return { x: L.x + Math.cos(a) * r, y: L.y + Math.sin(a) * r }; };
  // Which place on the spiral is under the finger: the angle is known up to whole turns, the distance says which turn.
  const where = (p, L) => { const x = p.x - L.x, y = p.y - L.y, a = (A0 - Math.atan2(y, x)) / TAU * K, w = Math.log(Math.hypot(x, y) / L.E) / Math.log(Q) + V.z - K * .42; return a + Math.round((w - a) / K) * K; };
  const cell = (w, L, fine) => { const P = new Path2D(), n = fine ? 5 : 2; for (let i = 0; i <= n; i++) { const p = spot(w - .5 + i / n, L); P[i ? 'lineTo' : 'moveTo'](p.x, p.y); } for (let i = n; i >= 0; i--) { const p = spot(w - .5 + i / n, L, 1); P.lineTo(p.x, p.y); } P.closePath(); return P; };
  const queue = (i, L) => { const f = 1 - .8 ** i; return { x: lerp(L.door.x, L.gone.x, f), y: lerp(L.door.y, L.gone.y, f), s: (g.tall ? 1.15 : 1.05) * .8 ** i }; };

  // Somebody in bed, or out of it. Origin: the middle of the floor, a room is 100 wide and 86 high. up: 0 lying … 1 walking in its sleep.
  const guest = (c, kind, i, up, s, t, { mood = 'sleep', hop = 0 } = {}) => {
    const col = BLANKET[kind]; if (s < .2) { c.fillStyle = col; c.beginPath(); c.ellipse(8, -24, 34, 17, 0, 0, TAU); c.fill(); c.fillStyle = BONE; c.beginPath(); c.arc(-24, -32, 15, 0, TAU); c.fill(); return; }
    const X = lerp(-24, 0, up), Y = lerp(-34, -46, up) - hop, B = up > .5 ? new Path2D(`M-19 ${Y + 6}Q-30 -14 -27 -3Q0 5 29 -3Q30 -18 19 ${Y + 6}Z`) : new Path2D(`M-14 -20Q-12 -45 10 ${-44 - Math.sin(t * 1.6 + i) * 3}Q38 -46 41 -18Z`);
    relief(c, B, { fill: col, line: BONE, lw: 3.2, grain: s > .45 ? { rot: up > .5 ? 1.35 : -.7, gap: 8, w: 1.3, color: kind === 'new' ? COAL : BONE, from: -1 } : null, x: 8, y: -30, r: 44 });
    if (s < .62 && mood === 'sleep') { c.fillStyle = BONE; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.arc(X, Y, 16, 0, TAU); c.fill(); c.stroke(); c.beginPath(); for (const e of [-6, 6]) { c.moveTo(X + e + 4, Y - 3); c.arc(X + e, Y - 3, 4, .3, 2.8); } c.stroke(); } else critter(c, { x: X, y: Y, r: 16, color: BONE, seed: [3, 9, 14, 21, 33, 40, 52][i % 7], shape: 'dot', mood }, t + i, { line: INK });
    if (s > .35) { const w = Math.sin(t * 1.6 + i) * 2; relief(c, new Path2D(`M${X - 15} ${Y - 8}Q${X - 4} ${Y - 34} ${X + 22} ${Y - 20 + w}Q${X + 12} ${Y - 18} ${X + 13} ${Y - 9}Z`), { fill: col, line: BONE, lw: 2.6 }); c.fillStyle = BONE; c.beginPath(); c.arc(X + 22, Y - 20 + w, 4, 0, TAU); c.fill(); }
  };
  const bed = (c, s) => { c.strokeStyle = BONE; c.lineCap = 'round'; c.lineWidth = s < .2 ? 7 : 4; c.beginPath(); c.moveTo(-42, -3); c.lineTo(-42, -46); c.moveTo(-42, -17); c.lineTo(42, -17); c.moveTo(42, -3); c.lineTo(42, -28); c.stroke(); if (s > .3) { c.fillStyle = BONE; c.beginPath(); c.ellipse(-27, -23, 11, 5, 0, 0, TAU); c.fill(); } };
  const inside = (c, w, L, fn) => { const r = rad(w, L), s = r * TAU / K / 100, a = ang(w); c.save(); c.translate(L.x + Math.cos(a) * r, L.y + Math.sin(a) * r); c.rotate(a - TAU / 4); c.scale(s, s); fn(s); c.restore(); };

  function animal(c, L, t) { // under the rooms: somebody's stomach
    const k = Q ** -V.z; if (k > 9) return; c.save(); c.translate(L.x, L.y); c.scale(k, k); const E = L.E, h = { x: L.head.x - L.x, y: L.head.y - L.y }, foot = .985, bob = Math.sin(t * 1.1) * 5;
    const P = [...bend({ x: E * (g.tall ? .86 : 1.15), y: E * foot + 6 }, { x: E * .4, y: E * foot + 14 }, { x: g.tall ? E * .1 : 0, y: E * (foot + .02) }, { x: g.tall ? -E * .16 : -E * .42, y: E * (g.tall ? 1.06 : .93) }, 12), ...bend({ x: g.tall ? -E * .27 : -E * .52, y: E * (g.tall ? 1.1 : .9) }, { x: h.x + E * .1, y: E * (g.tall ? 1.3 : .86) }, { x: h.x + (g.tall ? -8 : 26), y: h.y + (g.tall ? 70 : 90) }, { x: h.x, y: h.y + bob }, 9)], B = tube(P, f => f < .5 ? E * .012 + E * .15 * Math.sin(f * Math.PI) ** .8 : lerp(E * .162, E * .1, (f - .5) * 2));
    relief(c, B, { fill: '#24326f', lw: 5, grain: { rot: .5, gap: 11, w: 2.1, from: .12, to: 1, wave: 5 }, x: 0, y: E * .8, r: E * 1.3 });
    for (const [i, e] of [[-1, 30], [1, 25]]) { const x = h.x + i * E * .11 - 10, y = h.y - E * .24 + bob * 1.5 + (i > 0 ? -12 : 6); c.strokeStyle = BONE; c.lineCap = 'round'; c.lineWidth = 19; c.beginPath(); c.moveTo(h.x + i * 14, h.y - 6 + bob); c.quadraticCurveTo(h.x + i * 26, h.y - E * .12, x, y); c.stroke(); c.strokeStyle = '#24326f'; c.lineWidth = 11; c.stroke(); gaze(c, x, y, e, { look: g.pointer && { x: (g.pointer.x - L.x) / k, y: (g.pointer.y - L.y) / k }, open: (t * .4) % 5 < .1 ? .02 : 1, t }); }
    c.strokeStyle = BONE; c.lineWidth = 5; c.beginPath(); c.moveTo(h.x - E * .085, h.y + 14 + bob); c.quadraticCurveTo(h.x - 6, h.y + 36 + bob, h.x + 30, h.y + 24 + bob); c.stroke(); c.restore();
  }
  function rooms(c, L, t) {
    const lo = Math.max(0, Math.ceil(V.z - Math.log(Math.hypot(g.full.w, g.full.h) / 1.6 / L.E) / -Math.log(Q)) - 1), hi = Math.ceil(V.z + Math.log(L.E / 3) / -Math.log(Q)), dark = new Path2D(), blue = new Path2D(), ribs = new Path2D(), skin = new Path2D();
    for (let w = lo; w < hi; w++) { (w % 2 ? blue : dark).addPath(cell(w, L, rad(w, L) > 60)); const a = spot(w - .5, L), b = spot(w - .5, L, 1), k = clamp(rad(w, L) / 240, .12, 1.6); gouge(ribs, a.x, a.y, b.x, b.y, 7 * k); }
    c.fillStyle = COAL; c.fill(dark); c.fillStyle = DUSK; c.fill(blue); const from = Math.max(-.5, lo - .5); for (const s of [1, -1]) for (let i = 0, n = (hi - from) * 3; i <= n; i++) { const w = s > 0 ? from + i / 3 : hi - i / 3, p = spot(w, L), k = 1 + s * .013; skin[i || s < 0 ? 'lineTo' : 'moveTo'](L.x + (p.x - L.x) * k, L.y + (p.y - L.y) * k); }
    c.fillStyle = BONE; c.fill(ribs); c.fill(skin); // walls: one cut each. Floors: one cut for all of them, getting thinner for ever
    for (let w = lo; w < hi; w++) inside(c, w, L, s => {
      if (s > .9) { const F = new Path2D(); for (let i = 0; i < 7; i++) gouge(F, -44 + i * 14, -8, -40 + i * 14, -1.5, 1.3); c.fillStyle = HAZE; c.fill(F); }
      bed(c, s); if (s > .42) { c.save(); c.translate(19, -65); c.rotate(TAU / 4 - ang(w)); text(c, w + 1, 0, 1, w > 98 ? 15 : 19, { color: st.wake === w ? BRASS : BONE, weight: 800 }); c.restore(); } });
    // The guests. Whoever was here has moved by the one rule for everybody; whoever is new comes in behind them.
    const sleep = (kind, i, w) => { const f = Math.abs(w - Math.round(w)), up = clamp(f * 9), wk = st.wake === w; inside(c, w, L, s => guest(c, kind, i, Math.max(up, wk && st.wakeT > 0 ? .4 : 0), s, t, { mood: wk && st.wakeT > 0 ? 'grr' : 'sleep', hop: up > .5 && s > .2 ? Math.abs(Math.sin(t * 9 + i)) * 8 : 0 })); };
    for (let i = Math.max(1, Math.floor((lo - st.s) / st.m)); ; i++) { const w = i * st.m + st.s - 1; if (w >= hi) break; if (w > lo - 1) sleep(st.step > 1 && i === 1 ? 'late' : 'old', i, w); }
    if (st.in > 0) for (let j = 1; ; j++) { const to = 2 * j - 2; if (to >= hi) break; const f = clamp((st.in - Math.min(j * .1, 3.2 + j * .008)) / .9); if (f > 0 && (to > lo - 1 || f < 1)) sleep('new', j + 3, f < 1 ? lerp(-1.4, to, ease.inOut(f)) - .001 : to); }
  }
  function outside(c, L, t) { // whoever is waiting, all the way to the edge of the world
    if (V.z > .2 || st.step === 1 && !st.late) return; const one = st.step < 2, F = g.full, H = new Path2D(); for (let i = 0; i < 9; i++) { const y = L.door.y + 14 + i * i * 2.4 + i * 9; if (y < F.y + F.h) gouge(H, L.door.x - 260 - i * 30, y, L.door.x + 210 + i * 46, y + 3, 2 + i * .3, 5); } c.fillStyle = HAZE; c.fill(H);
    if (one) return caller(c, queue(0, L), 0, t); const gone = Math.max(0, Math.floor((st.in - .6) * 12)); for (let i = 30; i >= gone; i--) caller(c, queue(i, L), i, t); // they leave from the front, and nobody ever sees the back
  }
  const caller = (c, q, i, t) => { const kind = st.step < 2 ? 'late' : 'new', into = st.step < 2 ? st.late : 0, L = place(); let { x, y, s } = q; if (into > 0) { const r = spot(0, L), f = ease.inOut(clamp(into)); x = lerp(x, r.x, f); y = lerp(y, r.y, f) - Math.sin(f * Math.PI) * 60; if (into >= 1) return; }
    c.save(); c.translate(x, y); c.scale(s * 1.35, s * 1.35); if (s > .18) { relief(c, new Path2D('M22 -18H50V2H22Z'), { fill: kind === 'late' ? BRASS : ROSE, lw: 3 }); c.strokeStyle = BONE; c.lineWidth = 3; c.beginPath(); c.moveTo(30, -18); c.quadraticCurveTo(36, -28, 42, -18); c.stroke(); } guest(c, kind, i + 3, 1, s * 1.35, t, { mood: i ? 'calm' : st.no > 0 ? 'sad' : 'happy', hop: Math.abs(Math.sin(t * 3 + i)) * 4 }); c.restore(); };

  const L0 = place, ring = () => { g.sound.bell(); st.bell = 1; }, tick = v => { const k = Math.floor(v); if (k !== st.tick) { st.tick = k; g.sound.note(k % 11, .2); for (let i = 0; i < 4; i++) g.sound.note(k % 11 + i * 2 + 1, .07, .03 + i * .04); } };
  g.say('an endless hotel. every bed is taken.'); g.after(2.6, () => { ring(); g.say('somebody rings. make room.'); st.busy = false; });
  const grab = p => { const L = L0(), w = where(p, L), r = Math.hypot(p.x - L.x, p.y - L.y); return r < L.E * 1.12 && r > 14 && w > -.8 ? w : null; };
  const settle = async () => { st.live = true; await calm(); st.live = false; }; // nobody moves: a few pictures a second will do
  const calm = async () => {
    const H = st.hold; st.hold = null; if (!H) return;
    if (!H.moved) { const w = Math.round(H.w); if (st.step < 3) { st.wake = w; st.wakeT = .9; g.after(1, () => { st.wake = null; }); g.sound.no(); st.tries++; g.say(['taken.', 'also taken.', 'all taken. but they could move along.', `${digits(w + 1)} is taken too.`][Math.min(3, st.tries - 1)]); } else { g.sound.note(w % 12, .2); } return; }
    if (st.step > 2) return; // everybody is in bed; this was only somebody looking around
    if (st.step === 0) {
      const k = Math.round(st.s); st.busy = true; if (k < 1) { g.say('nobody quite left. further along.'); g.sound.boing(); await g.tween(st, { s: 0 }, .3); st.busy = false; return; }
      await g.tween(st, { s: k }, .2, ease.out); if (k > 1) { g.say(`${k} empty beds. one would do.`); await g.wait(1.5); await g.tween(st, { s: 1 }, .5); }
      g.sound.chord([0, 2, 5, 7], .07); g.say('everybody moved one along. room 1 is free.'); st.step = 1; await g.tween(st, { late: 1 }, 1.1, ease.linear); g.sound.pop(4); const c = spot(0, L0()); g.sparks(c.x, c.y, 14, [ROSE, BONE]);
      await g.wait(2.2); st.step = 2; st.s = 0; st.late = 0; st.no = 0; ring(); g.say('now endlessly many ring.'); await g.wait(.8); st.busy = false; return;
    }
    const m = Math.round(st.m); st.busy = true; if (m < 2) { g.say(st.m > 1.02 ? 'there is no sleeping in a wall. pull them further apart.' : 'pull them apart.'); g.sound.boing(); st.no = 1; await g.tween(st, { m: 1 }, .4); st.busy = false; return; }
    await g.tween(st, { m }, .25, ease.out); if (m > 2) { g.say('more than enough.'); await g.wait(1); await g.tween(st, { m: 2 }, .5); }
    g.say('everybody went to twice their number. every odd room is free.'); g.sound.chord([0, 2, 4, 6, 8, 10], .08); await g.wait(2.6); st.step = 3; const run = { k: 0 }; await g.tween(st, { in: 4.6 }, 3.4, ease.linear, f => { const k = Math.floor(f * 26); if (k !== run.k) { run.k = k; g.sound.note(k % 17, .13); } });
    g.win({ say: 'full again. and there is still room.', words: ['infinite'] }); await g.wait(2.4); st.busy = false; V.dive = 1;
  };
  return {
    par: 3,
    update(dt) { if (st.wakeT > 0) st.wakeT -= dt; if (V.dive && !st.hold) V.z += dt * Math.min(2.2, V.dive += dt * .2); },
    under(c, t) { const L = place(); if (!g.tall && V.z < 9) { const k = Q ** -V.z; moon(c, L.x - g.hw * .78 * k, L.y - g.hh * .42 * k, 62 * k, t); } outside(c, L, t); animal(c, L, t); if (st.hold || V.dive || st.live) rooms(c, L, t); else g.film('forever-hotel', 9, (q, t) => rooms(q, L, t)); },
    down(p) { if (st.busy) return; const w = grab(p); if (w === null) { const q = queue(0, L0()); if (Math.hypot(p.x - q.x, p.y - q.y + 50) < 80) { g.sound.boing(); st.no = 1; g.say('there is nowhere to put them. yet.'); } return; } st.hold = { w, w0: Math.max(0, w), a: w, moved: false, p, s: st.s, m: st.m }; },
    // Take anybody by the hand and pull them along the row. The first time the others keep their distance; the second time the distance grows.
    move(p) { const H = st.hold; if (!H) return; if (!H.moved && Math.hypot(p.x - H.p.x, p.y - H.p.y) < 9 / g.s) return; H.moved = true; const L = L0(), a = (A0 - Math.atan2(p.y - L.y, p.x - L.x)) / TAU * K; H.a += ((a - H.a + K / 2) % K + K) % K - K / 2; const d = H.a - H.w; if (st.step === 0) { st.s = clamp(d, 0, 9); tick(st.s * 2); } else if (st.step === 2) { st.m = clamp((Math.round(H.w0) + 1 + d) / (Math.round(H.w0) + 1), 1, 4); tick(st.m * 6); } else if (st.step === 3) V.z = Math.max(0, V.z - (H.a - (H.last ?? H.w))); H.last = H.a; },
    up() { settle(); },
    key(k) { const D = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[k]; if (st.busy || (!D && k !== 'Enter' && k !== ' ')) return; if (st.step > 2) { if (D) V.z = Math.max(0, V.z + D); return !!D; } if (D) { st.hold ??= { w: 0, w0: 0, moved: true, s: 0, m: 1 }; if (st.step === 0) { st.s = clamp(Math.round(st.s) + D, 0, 9); tick(st.s * 2); } if (st.step === 2) { st.m = clamp(st.m + D * .5, 1, 4); tick(st.m * 6); } } else if (st.hold) settle(); return true; },
    hint() { if (st.busy && st.step < 3) return null; const L = L0(), mid = w => { const a = spot(w, L), b = spot(w, L, 1); return { x: lerp(a.x, b.x, .42), y: lerp(a.y, b.y, .42) }; }; return st.step === 0 ? [{ from: () => mid(0), to: () => mid(1) }] : st.step === 2 ? [{ from: () => mid(1), to: () => mid(3) }] : null; },
    spot: (n, f = .42) => { const L = L0(), a = spot(n - 1, L), b = spot(n - 1, L, 1); return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) }; }, st, V, // for the playthrough
  };
}
