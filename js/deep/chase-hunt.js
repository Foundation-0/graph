// The board everybody runs about on: who stands where, whose turn it is, and how they get there.
import { TAU, clamp, dist, ease, lerp } from '../util.js';
import { boil } from '../ink.js';
import { BLOOD, BONE, BRASS, COAL, VERDIGRIS, gouge } from './cut.js';
import { hare, hound, pads, paw } from './chase-beasts.js';
import { land, solve } from './chase-maths.js';

export const COATS = [{ fill: BLOOD, far: '#8e1a18' }, { fill: BRASS, far: '#946a00' }, { fill: VERDIGRIS, far: '#0d5d4f' }];
const LAST = .75; // a touch that comes too early is kept this long

// G: {n, edges} · H, r: where they start · size(p): how big they are at p · way(a, b): the points between two dots · tilt(p): how they stand there
// as: whom the player moves. coats: colours of the pack. turn(), caught(dog), step(who): the room has a word to say.
export function hunt(g, S, { G, H, r, size = () => .8, way, tilt, as = 'hounds', coats = COATS, quick = 1, hareSize = 1, think } = {}) {
  const N = S.nodes, X = { G, H: H.slice(), r, over: false, busy: false, moved: H.map(() => false), at: 0, turns: 0, as, coats, marks: true, bark: 0, way: way ?? ((a, b) => { const e = S.between(N[a], N[b])[0]; if (!e) return [N[a], N[b]].map(n => ({ x: n.x, y: n.y })); const P = S.pts(e); return e.a === N[a] ? P : P.reverse(); }), tilt, size };
  X.M = solve(G, H.length); X.brain = k => X.brains[k] ??= solve(G, k); X.brains = { [H.length]: X.M };
  const being = (kind, i, k) => ({ kind, i: k, at: i, x: N[i].x, y: N[i].y, f: 1, run: 0, p: 0, face: 1, sit: 0, open: 0, tongue: 0, nose: 0, wag: 0, ears: 1, turn: 0, mood: 'calm', lift: 0, s: 1, dx: 0 });
  X.dogs = H.map((v, i) => being('hound', v, i)); X.prey = being('hare', r); X.prey.s = hareSize; X.all = [...X.dogs, X.prey]; X.land = () => land(X.M.far, X.H, X.r);
  const home = a => { if (!a.gone) { a.x = N[a.at].x; a.y = N[a.at].y; } }; X.seat = () => X.all.forEach(home); // after a resize
  const gaze = () => { const q = X.prey; for (const d of X.dogs) { d.face = X.face?.(d) ?? (Math.abs(q.x - d.x) > 12 ? Math.sign(q.x - d.x) : d.face); } }; X.gaze = gaze; gaze();
  // Run along the line. The body does the rest.
  X.go = async (a, to, sec) => {
    const from = a.at; a.at = to; if (from === to) { a.lift = 0; await g.tween(a, { lift: 9 }, .09, ease.out); await g.tween(a, { lift: 0 }, .11, ease.in); g.sound.noise(.03, 240, .14); return; }
    const P = X.way(from, to), D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + dist(P[i], P[i - 1])); const L = D[D.length - 1], beats = Math.max(1, Math.round(L / (a.kind === 'hare' ? 150 : 190))), o = { f: 0 }; sec ??= clamp(L / 640, .24, .46) * quick;
    const dir = X.face?.(a, from, to) ?? (Math.abs(P[P.length - 1].x - P[0].x) > 8 ? Math.sign(P[P.length - 1].x - P[0].x) : a.face); a.face = dir; a.sit = 0; a.run = 1; if (a.kind === 'hare') a.ears = -.75; let k = 0;
    await g.tween(o, { f: 1 }, sec, f => f < .5 ? 2 * f * f : 1 - (2 - 2 * f) ** 1.6 / 2, () => { const d = o.f * L; let i = 1; while (i < D.length - 1 && D[i] < d) i++; const q = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); a.x = lerp(P[i - 1].x, P[i].x, q); a.y = lerp(P[i - 1].y, P[i].y, q); a.p = Math.PI + o.f * beats * TAU; if (o.f * beats > k + .12 && k < beats) { k++; g.sound.noise(.035, a.kind === 'hare' ? 420 : 170, a.kind === 'hare' ? .14 : .26); if (a.kind === 'hound') g.sound.sweep(120, 62, .07, .22, 'triangle'); } });
    a.run = 0; a.x = N[to].x; a.y = N[to].y; X.dust.push({ x: a.x, y: a.y, t: g.t, s: size(a) * (a.kind === 'hare' ? .7 : 1), d: -dir }); S.boop(N[to], .8);
  };
  X.dust = [];
  X.can = (i, v) => !X.moved[i] && X.M.N[X.H[i]].includes(v) && !X.H.some((h, j) => j !== i && h === v);
  X.next = () => X.moved.indexOf(false);
  X.places = () => X.over || X.busy ? [] : as === 'hare' ? X.M.N[X.r] : X.M.N[X.H[X.at]].filter(v => X.can(X.at, v));
  const bitten = () => X.H.indexOf(X.r);
  // The hounds had their turn: the hare answers at once.
  X.reply = async () => { const v = think ? think(X) : X.M.flee(X.H, X.r); X.prey.mood = 'wow'; await g.wait(.09); X.r = v; g.sound.note(6 + v % 5, .2); await X.go(X.prey, v); X.prey.mood = 'calm'; ready(); };
  const ready = () => { X.turns++; X.moved = X.H.map(() => false); X.at = 0; X.busy = false; gaze(); X.dogs.forEach(d => { d.sit = 0; }); X.listen(); X.turn?.(); const q = X.early; X.early = null; if (q && g.t - q.t < LAST && !X.over && !X.busy) X.touch(q.v); };
  // Ears go towards the nearest nose.
  X.listen = () => { const q = X.prey, d = Math.min(...X.H.map(h => X.M.far[h][X.r])); q.ears = d > 2 ? 1 : d === 2 ? .55 : .1; q.mood = d < 2 ? 'wow' : 'calm'; };
  X.touch = v => {
    if (X.over) return; if (X.busy) { X.early = { v, t: g.t }; return; }
    if (as === 'hare') return X.hop(v);
    let i = X.at; const who = X.H.indexOf(v); if (who >= 0 && who !== i && !X.moved[who]) { X.at = who; X.bark = g.t; g.sound.sweep(210, 150, .07, .16, 'sawtooth'); X.dogs[who].lift = 7; g.tween(X.dogs[who], { lift: 0 }, .2); return; } // the other dog, please
    if (!X.can(i, v)) { i = X.H.findIndex((_, j) => X.can(j, v)); if (i < 0) { g.sound.no(); S.shake(N[v]); X.refuse?.(v); return; } }
    return X.lead(i, v);
  };
  X.lead = async (i, v) => {
    const d = X.dogs[i]; X.busy = true; X.step?.(i, v); X.H[i] = v; X.moved[i] = true; g.sound.note([0, 2, 4][i] + 2, .24); const hit = v === X.r; if (hit) { X.prey.mood = 'wow'; X.prey.ears = -1; }
    await X.go(d, v); if (hit) return X.catch(i); const n = X.next(); if (n >= 0) { d.sit = 0; g.tween(d, { sit: 1 }, .2); X.at = n; X.busy = false; X.between?.(); const q = X.early; X.early = null; if (q && g.t - q.t < LAST) X.touch(q.v); return; }
    await X.reply();
  };
  // Caught. It never knows what to do after that.
  X.catch = async (i, then = true) => {
    X.over = true; X.busy = true; const d = X.dogs[i], q = X.prey, s = size(d), f = d.face; q.mood = 'wow'; g.sound.noise(.1, 160, .5); g.sound.sweep(160, 50, .2, .35, 'triangle'); X.dust.push({ x: q.x, y: q.y, t: g.t, s: s * 1.5, d: 0 });
    q.face = -f; const T = X.tilt?.(d) ?? 0, c = Math.cos(T), n = Math.sin(T), px = q.x, py = q.y; d.gone = q.gone = true; g.tween(d, { x: px - f * 54 * s * c, y: py - f * 54 * s * n }, .16, ease.out); await Promise.all([g.tween(q, { lift: 60, x: px + f * 36 * s * c, y: py + f * 36 * s * n }, .16, ease.out), g.wait(.16)]); await g.tween(q, { lift: 0 }, .16, ease.in); g.sound.boing(); q.ears = -.4; await g.wait(.3);
    d.sit = 1; d.wag = 1; d.nose = .35; d.tongue = 1; for (let k = 0; k < 3; k++) { g.sound.slide([300, 520, 380], .1, .1); await g.tween(d, { nose: .75 }, .1); await g.tween(d, { nose: .3 }, .14); } q.mood = 'happy'; q.ears = .4; if (then) X.caught?.(i);
  };
  X.release = () => { X.over = false; X.dogs.forEach(d => Object.assign(d, { sit: 0, wag: 0, nose: 0, tongue: 0, gone: false })); X.prey.gone = false; };
  // The hare is yours. Then the whole pack, together.
  X.hop = async v => { if (!X.M.N[X.r].includes(v)) { g.sound.no(); S.shake(N[v]); return; } if (X.H.includes(v)) { g.sound.no(); X.dogs[X.H.indexOf(v)].open = 1; g.tween(X.dogs[X.H.indexOf(v)], { open: 0 }, .5); return; } X.busy = true; X.step?.(v); X.r = v; g.sound.note(5 + v % 5, .26); await X.go(X.prey, v); gaze(); await X.pack(); };
  X.pack = async () => { await g.wait(.12); const T = think(X); X.H = T.slice(); const hit = bitten(); g.sound.note(1, .24); g.sound.note(0, .2, .06); await Promise.all(X.dogs.map(async (d, i) => { await g.wait(i * .07); await X.go(d, T[i]); })); if (hit >= 0) return X.catch(hit); ready(); };
  S.on.tap = n => X.touch(n.i); S.opts.move = false;
  let from = null; X.hooks = { down(p) { from = S.hitNode(p); }, up(p) { const to = S.hitNode(p), P = S.press, a = from; from = null; if (!a || !to || a === to || !P?.moved || X.busy || X.over) return; const i = X.H.indexOf(a.i); if (as === 'hare' ? a.i !== X.r : i < 0) return; S.press = null; if (as !== 'hare' && !X.moved[i]) X.at = i; X.touch(to.i); return true; } }; // pulling them along works too
  // ── drawing
  X.mark = (c, n, t, { color, dark = COAL, ring = BONE, R = n.r, rot = -TAU / 4 } = {}) => { const k = 1 + .07 * Math.sin(t * 5 + n.i), P = new Path2D(), q = R * k; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .5; gouge(P, n.x + Math.cos(a) * q * 1.12, n.y + Math.sin(a) * q * 1.12, n.x + Math.cos(a) * q * 1.5, n.y + Math.sin(a) * q * 1.5, 3.4); } c.fillStyle = ring; c.fill(P); c.fillStyle = color; c.beginPath(); c.arc(n.x, n.y, q, 0, TAU); c.fill(); c.strokeStyle = ring; c.lineWidth = 3.5; c.stroke(); c.fillStyle = dark; c.fill((as === 'hare' ? pads : paw)(new Path2D(), n.x, n.y, R * (as === 'hare' ? .78 : .7), rot)); };
  X.drawDust = (c, t, color = BONE) => { X.dust = X.dust.filter(d => t - d.t < .4); if (!X.dust.length) return; const P = new Path2D(); for (const d of X.dust) { const f = (t - d.t) / .4; for (let i = 0; i < 9; i++) { const a = d.d ? (i / 8 - .5) * 1.5 + (d.d > 0 ? 0 : Math.PI) : i / 9 * TAU, r0 = 30 * d.s + 60 * d.s * f, L = 26 * d.s * (1 - f); gouge(P, d.x + Math.cos(a) * r0, d.y + Math.sin(a) * r0 * .5, d.x + Math.cos(a) * (r0 + L), d.y + Math.sin(a) * (r0 + L) * .5, 4 * (1 - f) * d.s + .4); } } c.fillStyle = color; c.fill(P); };
  X.draw = (c, t, { hareOpts = {}, houndOpts = {} } = {}) => {
    X.drawDust(c, t, X.dusty);
    for (const a of X.all.slice().sort((p, q) => p.y - q.y)) { if (a.hidden) continue; const s = X.size(a) * a.s, T = X.tilt?.(a) ?? 0, x = a.x + Math.sin(T) * a.lift, y = a.y - Math.cos(T) * a.lift;
      if (a.kind === 'hare') hare(c, x, y, s, t, { ...a, tilt: a.face * T, ...hareOpts }); else { const on = as === 'hounds' && !X.over && !X.busy && a.i === X.at; hound(c, x, y, s, t + a.i * 1.7, { ...a, tilt: a.face * T, wag: Math.max(a.wag, on ? .8 : 0), tongue: a.tongue || (a.run ? 1 : 0), open: Math.max(a.open, a.run * .7, a.tongue * .4), mood: a.run || (as === 'hare' && !X.over) ? 'grr' : 'calm', ...coats[a.i], ...houndOpts }); } } };
  X.hint = () => { if (X.over || X.busy) return []; if (as === 'hare') return [{ from: N[X.r], to: N[X.wise()] }]; const T = X.M.close(X.H, X.r, X.moved); if (!T) return []; const i = X.moved[X.at] || T[X.at] === X.H[X.at] ? T.findIndex((v, j) => !X.moved[j] && v !== X.H[j] && !X.H.includes(v)) : X.at, j = i >= 0 ? i : X.next(); return T[j] === X.H[j] || j !== X.at ? [{ from: N[X.H[j]] }, ...T[j] === X.H[j] ? [] : [{ from: N[X.H[j]], to: N[T[j]] }]] : [{ from: N[X.H[j]], to: N[T[j]] }]; };
  X.wise = () => X.M.exits(X.H, X.r).sort((a, b) => Math.min(...X.H.map(h => X.M.far[h][b])) - Math.min(...X.H.map(h => X.M.far[h][a])))[0] ?? X.M.flee(X.H, X.r);
  return X;
}
