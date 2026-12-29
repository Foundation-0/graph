// A wolf, a goat and a cabbage (Alcuin of York, about 800, for sharpening the young). Every crossing is a line; the map of them grows beside the water.
import { ease, hash, lerp } from '../util.js';
import { rope } from '../ink.js';
import { hero } from '../critter.js';
import { BLOOD, BONE, BRASS, COAL, ROSE, VERDIGRIS, burst, gaze, hatch, relief, scales, teeth } from './cut.js';
import { FERN, MOSS, NIGHT, PINE, TAU, clamp, cuts, light, near, poly, sheet, split } from './doors-kit.js';
import * as M from './doors-maths.js';

const { WOLF, GOAT, CABBAGE, HERO } = M, WHO = [WOLF, GOAT, CABBAGE], COL = { [WOLF]: BLOOD, [GOAT]: BONE, [CABBAGE]: VERDIGRIS, [HERO]: BRASS };

// ── who has to cross. All about 130 high, feet at y = 60.
const ART = {
  [WOLF]: { tail: new Path2D('M22 54C62 60 74 26 56 0C54 24 44 30 24 32Z'), body: new Path2D('M-27 60C-42 22 -30 -6 0 -8C30 -6 42 22 28 60Z'), head: new Path2D('M-35 -38L-33 -80L-13 -55Q0 -59 13 -55L33 -80L35 -38C34 -22 21 -12 13 5Q0 14 -13 5C-21 -12 -34 -22 -35 -38Z') },
  [GOAT]: { body: new Path2D('M-34 60L-36 26C-42 0 -22 -14 0 -14C22 -14 42 0 36 26L34 60L18 60L16 40L-16 40L-18 60Z'), head: new Path2D('M-17 -52C-25 -24 -13 4 0 9C13 4 25 -24 17 -52Q0 -62 -17 -52Z'), horn: [new Path2D('M-15 -51C-20 -86 -54 -84 -50 -56C-44 -68 -30 -66 -6 -56Z'), new Path2D('M15 -51C20 -86 54 -84 50 -56C44 -68 30 -66 6 -56Z')], ear: [new Path2D('M-17 -40C-32 -46 -44 -36 -46 -24C-34 -24 -24 -28 -18 -32Z'), new Path2D('M17 -40C32 -46 44 -36 46 -24C34 -24 24 -28 18 -32Z')], beard: new Path2D('M-7 6L-4 32L0 18L4 32L7 6Z') },
  [CABBAGE]: { out: new Path2D('M0 -40C16 -54 34 -44 34 -30C52 -26 58 -6 48 6C60 22 50 44 34 46C24 62 -24 62 -34 46C-50 44 -60 22 -48 6C-58 -6 -52 -26 -34 -30C-34 -44 -16 -54 0 -40Z'), leaf: [new Path2D('M-46 8C-30 -8 -34 36 0 58C-22 62 -46 44 -46 8Z'), new Path2D('M46 8C30 -8 34 36 0 58C22 62 46 44 46 8Z')], heart: new Path2D('M0 -30C26 -30 36 -8 30 14C24 38 12 50 0 54C-12 50 -24 38 -30 14C-36 -8 -26 -30 0 -30Z') },
};
export function beast(c, who, t, { bite = 0, look, sad } = {}) {
  const A = ART[who], blink = (t * .8 + who) % 4.1 < .12;
  if (who === WOLF) {
    relief(c, A.tail, { fill: BLOOD, lw: 3.4 }); relief(c, A.body, { fill: BLOOD, lw: 3.4 }); cuts(c, [[-10, 4, -12, 50, 2.6], [0, 8, 0, 56, 3], [10, 4, 12, 50, 2.6], [-20, 14, -23, 46, 2], [20, 14, 23, 46, 2], [56, 12, 40, 40, 2]], COAL);
    c.save(); c.translate(0, bite * -12); c.scale(1 + bite * .25, 1 + bite * .25); relief(c, A.head, { fill: BLOOD, lw: 3.4 }); cuts(c, [[-29, -72, -26, -46, 3.4], [29, -72, 26, -46, 3.4], [0, -54, 0, -30, 2.4], [-7, -52, -8, -36, 1.8], [7, -52, 8, -36, 1.8]], COAL);
    for (const k of [-1, 1]) { const P = poly(k * 25, -42, k * 8, -28, k * 20, -28); c.fillStyle = BRASS; if (!blink) c.fill(P); c.strokeStyle = COAL; c.lineWidth = 2.6; c.stroke(P); if (!blink) { c.fillStyle = COAL; c.fillRect(k * 17 - 1.8, -36, 3.6, 8); } }
    if (bite > .02) { c.fillStyle = COAL; c.beginPath(); c.ellipse(0, 6, 24 * bite + 6, 30 * bite, 0, 0, TAU); c.fill(); teeth(c, 0, 6, 23 * bite + 4, 13, 13 * bite, { out: -1, rot: .2 }); } else { const P = new Path2D(); for (let i = 0; i < 5; i++) { P.moveTo(-14 + i * 6, -7 + Math.abs(i - 2)); P.lineTo(-11 + i * 6, 1); P.lineTo(-8 + i * 6, -7 + Math.abs(i - 2)); } c.fillStyle = BONE; c.fill(P); }
    c.fillStyle = COAL; c.beginPath(); c.ellipse(0, bite > .02 ? -16 : -14, 7, 5, 0, 0, TAU); c.fill(); c.restore();
  } else if (who === GOAT) {
    relief(c, A.body, { fill: BONE, line: COAL, lw: 3 }); const L = []; for (let i = 0; i < 17; i++) { const u = -26 + i % 6 * 10.4 + (i > 5 ? 5 : 0) - (i > 11 ? 5 : 0), v = 2 + Math.floor(i / 6) * 13; L.push([u - 4, v - 3, u + 4, v - 3, 3.4, 6]); } cuts(c, L, COAL);
    for (const P of [...A.horn, ...A.ear]) relief(c, P, { fill: BONE, line: COAL, lw: 3 }); cuts(c, [[-44, -66, -40, -74, 2], [-32, -68, -33, -79, 2], [-22, -62, -21, -74, 2], [44, -66, 40, -74, 2], [32, -68, 33, -79, 2], [22, -62, 21, -74, 2]], COAL);
    relief(c, A.beard, { fill: BONE, line: COAL, lw: 2.6 }); c.save(); if (bite) c.translate(0, Math.sin(t * 22) * 3 * bite); relief(c, A.head, { fill: BONE, line: COAL, lw: 3 }); c.restore();
    for (const k of [-1, 1]) { c.fillStyle = BRASS; c.strokeStyle = COAL; c.lineWidth = 2.4; c.beginPath(); c.ellipse(k * 11, -34, 6.6, blink ? 1 : 6, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = COAL; if (!blink) c.fillRect(k * 11 - 4.6, -35.6, 9.2, 3.4); } cuts(c, [[-5, -8, -3, -4, 2.2], [5, -8, 3, -4, 2.2], [-7, 1, 7, 1, 1.8, 3]], COAL);
  } else {
    relief(c, A.out, { fill: VERDIGRIS, line: BONE, lw: 3.4 }); cuts(c, [[-24, -34, -12, -22, 2], [22, -34, 12, -22, 2], [-46, -8, -34, -2, 2], [46, -8, 34, -2, 2]], BONE); relief(c, A.heart, { fill: VERDIGRIS, line: BONE, lw: 3 }); cuts(c, [[0, 50, 0, -26, 2.6], [0, 34, -18, 16, 2], [0, 34, 18, 16, 2], [0, 14, -12, 0, 1.6], [0, 14, 12, 0, 1.6]], BONE);
    for (const P of A.leaf) relief(c, P, { fill: VERDIGRIS, line: BONE, lw: 3.2 }); cuts(c, [[-40, 18, -8, 52, 2.4, -6], [40, 18, 8, 52, 2.4, 6]], BONE);
    for (const k of [-1, 1]) { c.fillStyle = BONE; c.strokeStyle = COAL; c.lineWidth = 2.6; c.beginPath(); c.arc(k * 11, -6, 7, 0, TAU); if (!blink) c.fill(); c.stroke(); c.fillStyle = COAL; c.beginPath(); c.arc(k * 11 + (look ? clamp(look.x / 60, -2.4, 2.4) : Math.sin(t) * 2), -5, 3, 0, TAU); c.fill(); } if (sad) cuts(c, [[-5, 12, 5, 12, 2.4, -4]], COAL); else cuts(c, [[-5, 9, 5, 9, 2.4, 2]], COAL);
  }
}

// Where the sixteen positions hang. [how far along, how far to the side], sides in halves of the panel.
const AT = { 0: [0, 0], 5: [1, 0], 4: [2, 0], 7: [3, .46], 2: [4, .46], 13: [3, -.46], 8: [4, -.46], 11: [5, 0], 10: [6, 0], 15: [7, 0], 1: [.75, -.56], 3: [1.75, .86], 9: [1.75, -.86], 14: [6.25, .56], 12: [5.25, -.86], 6: [5.25, .86] };
const BENT = { '0,3': .5, '0,9': -.5, '6,15': -.5, '12,15': .5, '2,3': -.12, '8,9': .12, '6,7': .12, '12,13': -.12 };

export default g => {
  const S = g.newStage({ move: false }), R = M.river(), st = { s: 0, boat: 0, busy: false, seen: new Map([[0, 1]]), lines: new Map(), bad: 0, moves: 0, lit: 0, way: 0, at: { x: 0, y: 0 }, gulp: null }; let A, B, dot, seat;
  const N = Object.fromEntries(WHO.map(w => [w, S.node({ x: 0, y: 0, who: w, r: 64, fixed: true, far: 0, on: 0, bite: 0, gone: 0 })])), ship = S.node({ x: 0, y: 0, r: 70, fixed: true });
  const lay = () => {
    [A, B] = split(g, g.tall ? .55 : .62, { foot: g.tall ? 8 : g.H < 500 ? 84 : 34 }); const k = seat = Math.min(1.12, A.h / 610), col = { [WOLF]: -.62, [GOAT]: .06, [CABBAGE]: .66 };
    A.k = k; A.shore = [A.y + A.h * .755, A.y + A.h * .335]; A.dock = [{ x: A.cx - A.w * .16, y: A.y + A.h * .655 }, { x: A.cx + A.w * .13, y: A.y + A.h * .435 }];
    for (const w of WHO) N[w].spots = [{ x: A.cx + col[w] * A.w * .5, y: A.y + A.h - 72 * k }, { x: A.cx + (col[w] * .92 + .02) * A.w * .5, y: A.shore[1] - 46 * k }];
    const L = (g.tall ? B.w - 84 : B.h - 84) / 7, W = (g.tall ? Math.min(B.h, 520) : B.w) / 2 - 24; dot = s => { const [u, v] = AT[s]; return g.tall ? { x: B.x + 42 + u * L, y: B.cy + v * W } : { x: B.cx + v * W, y: B.y + 42 + u * L }; }; Object.assign(st.at, dot(st.s)); sit(1e3);
  };
  // Everybody drifts to where they belong: a bank, or the seat beside the hero.
  const boatAt = f => { const [a, b] = A.dock; return { x: lerp(a.x, b.x, f) + Math.sin(f * Math.PI) * 26, y: lerp(a.y, b.y, f) }; };
  const sit = dt => { const q = boatAt(st.boat); ship.x = ship.hx = q.x; ship.y = ship.hy = q.y - 10; for (const w of WHO) { const n = N[w], s = n.spots[n.far], p = n.on ? { x: q.x + 44 * seat, y: q.y - 48 * seat } : s, k = n.on && st.busy ? 40 : 9; n.x = n.hx = near(n.x, p.x, k, dt); n.y = n.hy = near(n.y, p.y, k, dt); n.lift = Math.min(60, Math.hypot(n.x - p.x, n.y - p.y) * .4); } };
  lay(); g.say('one boat, two seats. tap who comes along.');
  const key = (a, b) => a < b ? a + ',' + b : b + ',' + a, side = () => st.s & HERO;
  const join = async (a, b) => { const k = key(a, b), L = st.lines.get(k) ?? { f: 0, a, b, bad: !!M.eaten(b) }; st.lines.set(k, L); if (!st.seen.has(b)) { st.seen.set(b, 0); g.after(.55, () => { const o = { v: 0 }; g.tween(o, { v: 1 }, .5, ease.back, () => st.seen.set(b, o.v)); g.sound.note(6 + st.seen.size, .22); }); } if (L.f < 1) { if (L.a !== a) [L.a, L.b] = [a, b]; g.tween(L, { f: 1 }, .75, ease.out); } const P = path(L), o = { f: 0 }, back = L.a !== a; await g.tween(o, { f: 1 }, .8, ease.inOut, () => { const q = along(P, back ? 1 - o.f : o.f); st.at.x = q.x; st.at.y = q.y; }); };
  const path = L => { const a = dot(L.a), b = dot(L.b), k = BENT[key(L.a, L.b)] ?? 0, s = L.a < L.b ? 1 : -1, m = { x: (a.x + b.x) / 2 + (g.tall ? 1 : -1) * (b.y - a.y) * k * s * -1, y: (a.y + b.y) / 2 + (g.tall ? 1 : -1) * (b.x - a.x) * k * s }; return Array.from({ length: 13 }, (_, i) => { const f = i / 12, q = 1 - f; return { x: q * q * a.x + 2 * q * f * m.x + f * f * b.x, y: q * q * a.y + 2 * q * f * m.y + f * f * b.y }; }); }, along = (P, f) => { const q = clamp(f) * 12, i = Math.min(11, Math.floor(q)); return { x: lerp(P[i].x, P[i + 1].x, q - i), y: lerp(P[i].y, P[i + 1].y, q - i) }; };
  const row = to => { g.sound.noise(.3, 500, .16, 900); g.after(.32, () => g.sound.noise(.3, 420, .14, 800)); return g.tween(st, { boat: to }, .8, ease.inOut); };
  async function go(who) {
    if (st.busy || g.won) return; const was = st.s, to = M.cross(was, who); if (to === null) { g.sound.no(); S.shake(N[who]); g.say(st.moves < 3 ? 'the boat is over there.' : 'other side.'); return; }
    st.busy = true; st.moves++; const n = N[who]; if (n) { n.on = 1; g.sound.pop(4); S.hop(n); await g.wait(.28); } const e = M.eaten(to); st.s = to; join(was, to); await row(to & HERO); if (n) { n.on = 0; n.far = to & HERO; g.sound.step(st.moves); }
    if (e) { await eat(e); if (n) { n.on = 1; await g.wait(.15); } join(to, was); g.sound.slide([700, 200], .7, .1, 'triangle'); await row(was & HERO); st.s = was; if (n) { n.on = 0; n.far = was & HERO; } st.busy = false; return; }
    await g.wait(.1); st.busy = false;
    if (to === M.ALL) { finale(); return; } if (st.moves === 1) g.say('tap the boat to row back alone.'); if (st.moves === 3) g.say('look: every place you have been is a dot.'); if (st.moves === 6) g.say('');
  }
  async function eat([a, b]) { // free, quick, and the map remembers it
    const w = N[a], v = N[b]; st.bad++; w.mood = 'grr'; g.say([a === WOLF ? 'never leave those two alone.' : 'the goat ate it. of course.', 'that place has teeth.', 'it is only a map with some mouths in it.'][Math.min(2, st.bad - 1)]); g.sound.slide([190, 70], .3, .24, 'sawtooth'); await g.tween(w, { bite: 1 }, .22, ease.back); const home = v.spots[v.far]; v.free = 1; g.tween(v, { gx: w.x - v.x, gy: w.y - v.y, gone: 1 }, .24, ease.in); await g.wait(.22); g.sound.noise(.06, 500, .5); g.sound.boing(); g.sparks(w.x, w.y - 20, 9, [COL[b]]); await g.tween(w, { bite: 0 }, .16); await g.wait(.75);
    g.tween(v, { gx: 0, gy: 0, gone: 0 }, .5, ease.back); g.sparks(home.x, home.y, 6, [COL[b]]); }
  async function finale() {
    g.win({ say: 'across. and here is where you have been.', words: ['positions'] }); g.sound.slide([200, 900], 1.2, .06); await g.wait(1.4);
    for (const s of R.safe) if (!st.seen.has(s)) st.seen.set(s, 1); g.sound.chord([0, 2, 4, 7, 9], .08); R.lines.forEach(([a, b]) => { const k = key(a, b); if (!st.lines.has(k)) { const L = { f: 0, a, b }; st.lines.set(k, L); g.tween(L, { f: 1 }, .9, ease.out); } }); g.tween(st, { lit: 1 }, 1.2); await g.wait(1.9);
    g.say('ten safe places. exactly two shortest ways.'); await g.tween(st, { way: 7 }, 3, ease.inOut); await g.wait(2); for (let s = 1; s < 16; s++) if (!st.seen.has(s)) st.seen.set(s, 1); R.E.forEach(([a, b]) => { const k = key(a, b); if (!st.lines.has(k)) { const L = { f: 0, a: M.eaten(a) ? b : a, b: M.eaten(a) ? a : b, bad: 1 }; st.lines.set(k, L); g.tween(L, { f: 1 }, .7); } }); g.sound.noise(.1, 400, .2); g.say('and six with teeth.');
  }
  S.on.tap = S.on.drop = n => go(n.who ?? 0); /* carrying somebody over works as well as a nod */ S.on.drawNode = () => true; // drawn below, in the right order

  const scene = (c, t) => { // what does not move, six times a second
    const { x, y, w, h, k } = A, P = sheet(x + 6, y + 4, w - 12, h - 8, { seed: 4 }), [low, high] = A.shore, mx = x + w * .8, my = y + h * .115; c.save(); c.clip(P); c.fillStyle = NIGHT; c.fillRect(x, y, w, h);
    burst(c, mx, my, h * .085, h * .5, 60, { color: PINE, w: 7, rough: .3, seed: 2 }); burst(c, mx, my, h * .082, h * .13, 40, { color: BONE, w: 2.4, rough: .5, seed: 5 }); c.fillStyle = BONE; c.beginPath(); c.arc(mx, my, h * .07, 0, TAU); c.fill(); cuts(c, [[mx - 16 * k, my - 10 * k, mx + 4 * k, my - 14 * k, 3], [mx - 26 * k, my + 8 * k, mx - 4 * k, my + 12 * k, 4], [mx + 8 * k, my + 4 * k, mx + 26 * k, my, 3]], '#cfc6ad');
    // hills, then the far bank
    const hill = (f, up, seed, col, lines) => { const Q = new Path2D(); Q.moveTo(x, high); for (let i = 0; i <= 12; i++) Q.lineTo(x + w * i / 12, high - up * h * (.55 + .45 * hash(seed, i)) * (i === 0 || i === 12 ? .7 : 1)); Q.lineTo(x + w, high); Q.closePath(); c.fillStyle = col; c.fill(Q); hatch(c, Q, x + w * f, high, w * .7, { rot: 1.2 + f, gap: 15, w: 1.5, color: lines, seed }); };
    hill(.3, .2, 3, COAL, MOSS); const bank = (y0, y1, seed, up) => { const Q = new Path2D(); Q.moveTo(x, y0 + 6); for (let i = 1; i <= 14; i++) Q.lineTo(x + w * i / 14, y0 + hash(seed, i) * 6); Q.lineTo(x + w, y1); for (let i = 14; i >= 0; i--) Q.lineTo(x + w * i / 14, y1 + hash(seed, i, 2) * 6); Q.closePath(); c.fillStyle = COAL; c.fill(Q); c.strokeStyle = BONE; c.lineWidth = 3.6; c.lineJoin = 'round'; c.stroke(Q); const L = []; for (let i = 0; i < w / 17; i++) { const u = x + i * 17 + hash(seed, i, 7) * 6, e = up ? y0 : y1, s = up ? -1 : 1; L.push([u, e - s * 2, u + hash(seed, i, 8) * 7, e - s * (20 + 14 * hash(seed, i, 9)) * k, 2.6]); } cuts(c, L, FERN); };
    // the water: scales that slide past, and the moon broken up in it
    c.fillStyle = '#0d2b2a'; c.fillRect(x, high, w, low - high); scales(c, x, high + 30, w, low - high, 27, { color: '#2f6e66', lw: 2.4, rings: 3, drift: t * 9 }); const L = []; for (let i = 0; i < 13; i++) { const v = high + 26 + i * (low - high - 40) / 13, wd = (20 + 34 * i / 13) * k * (1 + .3 * hash(9, i, Math.floor(t * 3))); L.push([mx - w * .03 - wd, v, mx - w * .03 + wd, v + 3, 3.6]); } cuts(c, L);
    bank(high - h * .02, high + 26 * k, 5, false); bank(low, y + h + 20, 8, true); c.restore(); c.strokeStyle = BONE; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(P);
  };
  const boat = (c, t) => { const q = boatAt(st.boat), k = seat, a = Math.sin(t * 2) * .025 + (st.busy ? Math.sin(t * 9) * .03 : 0), over = st.boat > .5 ? -1 : 1; c.save(); c.translate(q.x, q.y); c.rotate(a); c.scale(k, k);
    const w = [N[WOLF], N[GOAT], N[CABBAGE]].find(n => n.on); hero(c, w ? -40 : 0, -40, 27, t, { mood: st.bad && N[WOLF].bite > .2 ? 'wow' : 'calm', look: g.pointer, gifts: g.gifts, face: over });
    c.save(); c.rotate(Math.sin(st.boat * TAU * 2) * .25 - .35); rope(c, [{ x: -96, y: -44 }, { x: -58, y: 42 }], { color: BONE, w: 5, edge: 2.5, line: COAL }); c.restore(); c.restore();
    if (w) figure(c, w, t);
    c.save(); c.translate(q.x, q.y); c.rotate(a); c.scale(k, k); const H = new Path2D('M-112 -16C-100 30 -56 42 0 42C56 42 100 30 112 -16C100 -6 88 0 74 2C30 8 -30 8 -74 2C-88 0 -100 -6 -112 -16Z'); relief(c, H, { fill: COAL, lw: 4.4 }); cuts(c, [[-92, 14, 60, 22, 2.6, -4], [-70, 28, 44, 32, 2.2, -2]]); gaze(c, 82, 13, 12, { t, iris: BRASS }); const F = []; for (let i = 0; i < 6; i++) F.push([-100 + i * 36, 46 + Math.sin(t * 3 + i) * 3, -76 + i * 36, 46 + Math.sin(t * 3 + i) * 3, 3, -5]); cuts(c, F, FERN); c.restore(); };
  const figure = (c, n, t) => { const sh = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0, z = (1 - .8 * n.gone) * seat * (n.on ? .82 : n.far ? .84 : 1), hop = n.hop + (st.busy ? 0 : Math.abs(Math.sin(t * 1.3 + n.who)) * 2); if (n.gone > .97) return; c.save(); c.translate(n.x + (n.gx ?? 0) + sh, n.y + (n.gy ?? 0) - hop - n.lift); c.scale(z * (1 + n.squash), z * (1 - n.squash)); beast(c, n.who, t, { bite: n.bite, look: g.pointer && { x: g.pointer.x - n.x }, sad: n.who === CABBAGE && N[GOAT].far === n.far && !N[GOAT].on }); c.restore(); };
  // One position: a small round river with everybody on their side of it.
  const medal = (c, s, r, on, t) => { const p = dot(s), bad = M.eaten(s), here = s === st.s; c.save(); c.translate(p.x, p.y); c.scale(on, on); const P = new Path2D(); P.arc(0, 0, r, 0, TAU);
    if (bad) { const b = .2 + .25 * Math.max(0, Math.sin(t * 2.2 + s)) ** 6; c.fillStyle = BLOOD; c.fill(P); c.save(); c.clip(P); c.fillStyle = COAL; c.fillRect(-r, -r * b, r * 2, r * b * 2); const Q = new Path2D(); for (let i = 0; i < 6; i++) { const x = -r + i * r / 3, h = r * .42; Q.moveTo(x, -r * b - 1); Q.lineTo(x + r / 6, -r * b + h * (.4 + b)); Q.lineTo(x + r / 3, -r * b - 1); Q.moveTo(x - r / 6, r * b + 1); Q.lineTo(x, r * b - h * (.4 + b)); Q.lineTo(x + r / 6, r * b + 1); } c.fillStyle = BONE; c.fill(Q); c.restore(); for (const k of [-1, 1]) { c.fillStyle = BONE; c.beginPath(); c.arc(k * r * .32, -r * .66, r * .15, 0, TAU); c.fill(); } c.strokeStyle = BONE; c.lineWidth = 3; c.stroke(P); c.restore(); return; }
    c.fillStyle = COAL; c.fill(P); c.save(); c.clip(P); c.fillStyle = '#1c5a55'; c.fillRect(-r, -r * .17, r * 2, r * .34); c.restore(); c.strokeStyle = here ? BRASS : BONE; c.lineWidth = here ? 5 : 3; c.stroke(P); [HERO, ...WHO].forEach((w, i) => { const y = s & w ? -r * .5 : r * .5, x = (i - 1.5) * r * .42; c.fillStyle = COL[w]; c.beginPath(); if (w === HERO) { c.moveTo(x - r * .17, y + r * .16); c.lineTo(x + r * .17, y + r * .16); c.lineTo(x, y - r * .2); } else c.arc(x, y, r * .17, 0, TAU); c.fill(); }); c.restore(); };
  return {
    par: 9, resize: lay, update: sit, idle: () => !st.busy,
    under(c, t) {
      g.film('doors-river', 6, scene); for (const w of WHO) if (N[w].far && !N[w].on) figure(c, N[w], t); boat(c, t); for (const w of WHO) if (!N[w].far && !N[w].on) figure(c, N[w], t);
      const r = Math.min(30, (g.tall ? B.w : B.h) / 25); if (st.lit > 0) { const a = dot(4), b = dot(11); burst(c, (a.x + b.x) / 2, (a.y + b.y) / 2, B.m * .1, B.m * .84 * st.lit, 72, { color: PINE, w: 5, rot: t * .02, seed: 7 }); }
      for (const L of st.lines.values()) { const P = path(L), n = Math.max(2, Math.ceil(13 * L.f)); rope(c, P.slice(0, n), { color: L.bad ? BLOOD : COAL, w: L.bad ? 3 : 6, edge: L.bad ? 0 : 2.6, line: BONE, seed: L.a, dash: L.bad ? [9, 9] : undefined }); }
      if (st.way > 0) for (const [W, col] of [[[0, 5, 4, 7, 2, 11, 10, 15], BRASS], [[0, 5, 4, 13, 8, 11, 10, 15], ROSE]]) for (let i = 0; i < 7; i++) { const f = clamp(st.way - i); if (f <= 0) continue; const a = dot(W[i]), b = dot(W[i + 1]), o = i < 2 || i > 4 ? (col === ROSE ? 5 : -5) : 0, ox = g.tall ? 0 : o, oy = g.tall ? o : 0; rope(c, [{ x: a.x + ox, y: a.y + oy }, { x: lerp(a.x, b.x, f) + ox, y: lerp(a.y, b.y, f) + oy }], { color: col, w: 7, edge: 0, line: null }); }
      for (const [s, on] of st.seen) if (on > 0) medal(c, s, r, on, t); light(c, st.at.x + (g.tall ? 0 : r * 1.25), st.at.y - (g.tall ? r * 1.45 : r * .7), 8, t);
    },
    hint() { if (st.busy) return []; const W = M.toward(16, st.s, 15, s => R.lines.flatMap(([a, b]) => a === s ? [b] : b === s ? [a] : [])); if (W.length < 2) return []; const d = (W[0] ^ W[1]) & 14; return [{ from: d ? N[d] : ship }]; },
    nope: { truth: false, tease: 'it can be done. ask the goat.' },
  };
};
