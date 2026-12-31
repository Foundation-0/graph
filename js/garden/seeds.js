// Seeds. What is left when nobody can ask "but why?" any more. Every room here is small, and many flowers grow from it.
import { TAU, clamp, cross, dist, ease, lerp, toSegment } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { critter, hero } from '../critter.js';
import { NUMBER, widths } from './stars-maths.js';
import { turns } from './shapes.js';
import { yesno } from './yesno.js';
import { dressed } from './dress.js';
import { bars, stairs } from './stairs.js';

const pal = { ground: '#ffc861', shade: ['#ffbd45', '#ffd37f', '#ffb52e'], hues: ['#e8443a', '#3b49df', '#00a38f', '#ff5fa2', '#fffdf6'] };

// ── 1. in rows. Some numbers fill a rectangle, some are only ever a line
const inrows = g => {
  const S = g.newStage({ move: false }), TODO = [8, 9, 10, 7], st = { k: 0, n: 0, w: 0, tried: new Set(), hold: null, busy: false, still: 9 };
  const G = () => { const c = Math.min(g.hw * 1.78 / st.n, g.hh * 1.8 / Math.ceil(st.n / 2), 104); return { c, x: g.tall ? -g.hw * .92 : -c * st.n / 2, y: -c * Math.ceil(st.n / 2) / 2 }; }, cell = i => () => { const { c, x, y } = G(); return { x: x + c * (i % st.w + .5), y: y + c * (Math.floor(i / st.w) + .5) }; };
  const send = (n, to) => { const p = to(); n.spot = to; n.hx = n.sx = p.x; n.hy = n.sy = p.y; }, isFull = () => st.n % st.w === 0;
  const width = w => { w = clamp(w, 2, st.n); if (w === st.w) return; st.w = w; st.still = 0; S.nodes.forEach((n, i) => { send(n, cell(i)); n.mood = 'calm'; }); g.sound.note(w, .2, 0, .3); if (isFull() && w < st.n) { S.nodes.forEach(n => { n.mood = 'happy'; }); g.sound.note(w + 5, .16, .05); } };
  const deal = n => { for (const q of [...S.nodes]) S.remove(q); st.n = n; st.w = n === 8 ? 5 : n === 9 ? 4 : n === 10 ? 3 : 4; st.tried.clear(); st.busy = false; for (let i = 0; i < n; i++) { const p = cell(i)(); S.node({ ...p, spot: cell(i), sx: p.x, sy: p.y, r: G().c * .37, color: pal.hues[i % 5], seed: i + n, pop: 0, note: i }); } g.sound.pop(n - 7); };
  function check() { // somebody has let go
    if (st.busy || g.scene.won) return; if (st.w === st.n) return g.say('full. but that is only a line.'); st.tried.add(st.w); if (!isFull()) { if (st.n === 7 && st.tried.size === 5) g.say('that was every width there is.'); return; }
    st.busy = true; g.sound.chord([0, 2, 4], .08); S.nodes.forEach((n, i) => g.after(i * .03, () => S.hop(n, 200))); g.say(`${NUMBER[st.n / st.w]} rows of ${NUMBER[st.w]}. no one left over.`); g.after(2.1, () => { deal(TODO[++st.k]); g.say(`and ${NUMBER[st.n]}?`); });
  }
  deal(8); g.say('eight dots, in rows.');
  const side = () => { const { c, x, y } = G(), h = Math.ceil(st.n / st.w); return { x: x + c * st.w + c * .1, y: y + c * h / 2 }; };
  return {
    down(p) { if (st.busy) return true; st.hold = { d: p.x - side().x, on: dist(p, side()) < 90 || Math.abs(p.x - side().x) < 50 }; if (!st.hold.on) st.hold.d = 0; st.hold.x = p.x; st.hold.w = st.w; return true; },
    move(p) { const H = st.hold; if (!H) return true; if (!H.on && Math.abs(p.x - H.x) < 14) return true; H.on = true; const { c, x } = G(); width(Math.round((p.x - H.d - x) / c)); return true; }, // anywhere will do, the side comes along
    up() { if (st.hold) { st.hold = null; check(); } return true; },
    lost() { const H = st.hold; st.hold = null; if (H) { width(H.w); st.still = 9; } return true; }, // as wide as before, and nobody has asked whether that is full
    key(k) { const d = { ArrowLeft: -1, ArrowRight: 1 }[k]; if (!d || st.busy) return false; width(st.w + d); g.sound.tick(); return true; },
    update(dt) { const was = st.still; st.still += dt; if (!st.hold && was < .8 && st.still >= .8 && !st.proof) check(); },
    under(c) {
      text(c, st.n, g.tall ? g.hw * .3 : g.hw * .62, g.tall ? g.hh * .62 : 0, Math.min(g.hw, g.hh) * .8, { color: '#f0a623', weight: 800 }); const { c: k, x, y } = G(), h = Math.ceil(st.n / st.w), full = isFull() && st.w < st.n, m = k * .1, P = new Path2D(); P.roundRect(x - m, y - m, k * st.w + m * 2, k * h + m * 2, k * .32); print(c, P, { fill: full ? '#fff3c9' : pal.shade[1], lw: 5, off: 0 });
      c.setLineDash([5, 9]); c.lineWidth = 3.5; c.strokeStyle = '#a4701c'; for (let i = st.n; i < st.w * h; i++) { const p = cell(i)(); c.beginPath(); c.arc(p.x, p.y, k * .33, 0, TAU); c.stroke(); } c.setLineDash([]); // who is missing
    },
    over(c, t) { const p = side(), s = 1 + (st.hold ? .12 : Math.sin(t * 4) * .05); c.save(); c.translate(p.x, p.y); c.scale(s, s); print(c, blob(0, 0, 25, { seed: 5 }), { fill: '#e8443a', lw: 4.5 }); c.strokeStyle = PAPER; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(q * 5, -7); c.lineTo(q * 13, 0); c.lineTo(q * 5, 7); c.stroke(); } c.restore(); },
    hint() { if (st.busy) return []; const w = widths(st.n)[0] ?? [2, 3, 4, 5, 6].find(w => !st.tried.has(w) && w !== st.w); if (!w) { g.say('that was every width there is.'); return []; } const a = side(), { c, x } = G(); return [{ from: a, to: { x: x + c * w + c * .1, y: a.y } }]; },
    nope: { get truth() { return st.n === 7; }, tease: 'it can be done. look at the last row.', async proof() { st.proof = true; for (const w of [2, 3, 4, 5, 6]) { if (st.w === w) st.w = 0; width(w); const r = 7 % w; g.say(`rows of ${NUMBER[w]}: ${NUMBER[r]} left over.`); S.nodes.slice(-r).forEach(n => { n.mood = 'sad'; S.hop(n, 180); }); await g.wait(1.7); } width(7); g.say('only the line is ever full.'); await g.wait(1.6); }, after: { say: 'seven is only ever a line.', words: ['prime'] } },
  };
};

// ── 2. one in, one out. Who gives one hand and takes one hand ends up in a ring
const ringed = g => {
  const S = g.newStage({ move: false, link: true, edge: { arrow: true, w: 9 } }), W = [[-.72, -.35], [-.3, -.78], [.24, -.5], [.76, -.72], [.6, .3], [-.02, .22], [-.55, .62]], st = { spin: 0, told: 0, shut: 0 };
  W.forEach(([u, v], i) => { const at = () => g.tall ? g.place(v, u) : g.place(u * .86, v); const p = at(); S.node({ ...p, spot: at, sx: p.x, sy: p.y, color: pal.hues[i % 5], seed: i * 7 + 2, r: 36, note: i }); });
  const out = n => S.edges.find(e => e.a === n), into = n => S.edges.find(e => e.b === n), next = n => out(n)?.b;
  const ringOf = n => { const L = [n]; for (let q = next(n); q; q = next(q)) { if (q === n) return L; L.push(q); if (L.length > 9) break; } return null; }, last = n => { let q = n; for (let k = 0; k < 9 && next(q); k++) q = next(q); return q; }, first = n => { let q = n; for (let k = 0; k < 9 && into(q); k++) q = into(q).a; return q; };
  S.on.link = (a, b) => { if (out(a)) { g.say('that hand is taken already.'); return false; } if (into(b)) { g.say('somebody has them by the hand already.'); return false; } };
  S.on.linked = e => { const R = ringOf(e.a); S.nodes.forEach(n => { n.mood = ringOf(n) ? 'happy' : 'calm'; }); if (!R) return; st.shut++; R.forEach((n, i) => g.after(i * .06, () => { S.hop(n, 220); g.sound.note(i, .2); })); const all = S.nodes.every(ringOf); g.after(.4, () => { if (!g.scene.won && !st.proof) g.say(all ? st.told++ ? 'rings again. nothing but rings.' : 'nobody is left out. but look: only rings.' : 'that is a ring. tap one of its lines to open it.'); }); };
  S.on.unlink = () => {}; S.on.tapEdge = e => { S.snap(e); S.nodes.forEach(n => { n.mood = ringOf(n) ? 'happy' : 'calm'; }); };
  g.say('one hand gives, one hand takes.');
  return {
    under(c, t) { // hands that are still free: one waves, one waits
      for (const n of S.nodes) { const y = n.y - n.hop, r = n.r; if (!out(n)) { const a = -.6 + Math.sin(t * 5 + n.seed) * .3, h = { x: n.x + Math.cos(a) * r * 1.65, y: y + Math.sin(a) * r * 1.65 }; rope(c, [{ x: n.x, y }, { x: n.x + r * 1.1, y: y + r * .1 }, h], { color: n.color, w: 8, seed: n.seed }); print(c, blob(h.x, h.y, 10, { n: 10 }), { fill: PAPER, lw: 3.5, off: 0 }); } if (!into(n)) { c.strokeStyle = INK; c.lineWidth = 15; c.lineCap = 'round'; for (const [w, col] of [[14, INK], [7, PAPER]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(n.x - r * 1.28, y - r * .1, 11, .35 * TAU, 1.15 * TAU); c.stroke(); } } }
    },
    update(dt) { if (!st.spin) return; st.spin = Math.min(1, st.spin + dt); const m = S.nodes.reduce((s, n) => ({ x: s.x + n.hx / S.nodes.length, y: s.y + n.hy / S.nodes.length }), { x: 0, y: 0 }), q = dt * .35 * st.spin; for (const n of S.nodes) { const x = n.hx - m.x, y = n.hy - m.y; n.hx = m.x + x * Math.cos(q) - y * Math.sin(q); n.hy = m.y + x * Math.sin(q) + y * Math.cos(q); } }, // they dance
    hint() {
      if (st.shut > 2) { g.say('it always ends as a ring. is there any other way?'); return []; } // seen it often enough to say so
      const R = S.nodes.map(ringOf).find(Boolean); if (R) { const e = out(R[0]); return [{ from: () => S.at(e, .5) }]; }
      const L = S.nodes.filter(n => !into(n) && out(n)).map(n => [n, last(n)]).sort((a, b) => len(b[0]) - len(a[0]))[0], a = L ? L[1] : S.nodes[0], b = S.nodes.find(n => !into(n) && first(a) !== n && n !== a); if (b) return [{ from: a, to: b }]; g.say('one hand is left, and only one place for it.'); return [{ from: a, to: L[0] }];
    },
    nope: { truth: true, async proof() {
      st.proof = true; for (const e of [...S.edges]) S.drop(e); const N = S.nodes, col = N.map(n => n.color); g.say('make a line, as long as you like.'); for (let i = 1; i < N.length; i++) { const e = S.edge(N[i - 1], N[i]); S.pluck(e); S.boop(N[i]); await g.wait(.3); } await g.wait(.9);
      N.at(-1).mood = 'wow'; S.hop(N.at(-1)); g.say('the last one still has a hand to give.'); await g.wait(2.1); N.forEach((n, i) => { if (i) { n.color = '#e9cf96'; n.mood = i === N.length - 1 ? 'wow' : 'calm'; } }); S.hop(N[0]); N[0].mood = 'wow'; g.say('everybody is taken, except the first.'); await g.wait(2.3);
      N.forEach((n, i) => { n.color = col[i]; n.mood = 'happy'; }); S.pluck(S.edge(N.at(-1), N[0]), 1.4); g.sound.chord([0, 2, 4, 7], .08); g.say('so it can only go back to where it began.'); N.forEach((n, i) => { const at = () => { const a = i / N.length * TAU - TAU / 4, R = Math.min(g.hw, g.hh) * .66; return { x: Math.cos(a) * R, y: Math.sin(a) * R }; }, p = at(); n.spot = at; n.hx = n.sx = p.x; n.hy = n.sy = p.y; }); await g.wait(1.4); st.spin = .01; await g.wait(1);
    }, after: { say: 'one in, one out. it always comes home.', words: ['orbit'] } },
  };
  function len(n) { let k = 0, q = n; while ((q = next(q)) && k < 9) k++; return k; }
};

// ── 3. once round. Every corner is a piece of a turn, and the pieces always make one whole
const once = g => {
  const S = g.newStage({ r: 24 }), Z = () => g.tall ? { x: 0, y: -g.hh * .34, w: g.hw * .8, h: g.hh * .52 } : { x: -g.hw * .36, y: 0, w: g.hw * .54, h: g.hh * .8 }, D = () => g.tall ? { x: 0, y: g.hh * .56, r: g.hh * .25 } : { x: g.hw * .62, y: -g.hh * .05, r: g.hh * .5 }, st = { w: null, pie: [], k: 1, laps: 0, rest: .8, quick: 1, shapes: new Set(), back: false };
  [[-.8, .5], [-.62, -.55], [.12, -.85], [.85, -.2], [.4, .78]].forEach(([u, v], i) => { const q = S.node({ x: 0, y: 0, color: pal.hues[i], seed: i * 3 + 2, note: i }); q.uv = [u, v]; q.spot = () => { const z = Z(); return { x: z.x + q.uv[0] * z.w * st.k, y: z.y + q.uv[1] * z.h * st.k }; }; const p = q.spot(); q.x = q.hx = q.sx = p.x; q.y = q.hy = q.sy = p.y; });
  const N = S.nodes, n = N.length, sign = () => Math.sign(N.reduce((s, p, i) => s + p.x * N[(i + 1) % n].y - p.y * N[(i + 1) % n].x, 0)), way = () => sign() > 0 ? N : [...N].reverse(); // always clockwise
  const good = () => { const z = Z(); for (let i = 0; i < n; i++) { const a = N[i], b = N[(i + 1) % n]; if (Math.abs(a.x - z.x) > z.w * 1.15 || Math.abs(a.y - z.y) > z.h * 1.15) return false; for (let j = 0; j < n; j++) { if (j === i || j === (i + 1) % n) continue; if (toSegment(N[j], a, b).d < 40) return false; if (cross(a, b, N[j], N[(j + 1) % n])) return false; } } return true; };
  S.on.drop = q => { if (good()) { const z = Z(); q.uv = [(q.x - z.x) / z.w, (q.y - z.y) / z.h]; q.hx = q.sx = q.x; q.hy = q.sy = q.y; } else { g.sound.no(); if (!g.scene.won) g.say('the fence may not cross itself.'); } go(.3); };
  // Off we go. The first corner one comes to is one after which there is always something on the plate, whatever is taken off again later.
  function go(rest = 1.3) { const W = way(), T = turns(W); let low = 0, at = 0, s = 0; T.forEach((a, i) => { s += a; if (s < low - 1e-9) { low = s; at = i + 1; } }); st.W = W; st.T = T; st.pie = []; st.rest = rest; st.back = T.some(a => a < -.004); at = (at + n - 1) % n; st.w = { i: at, f: 0, left: n, spin: 0, head: 0 }; const a = W[at], b = W[(at + 1) % n]; st.w.head = st.from = Math.atan2(b.y - a.y, b.x - a.x); }
  const eat = (a, c) => { if (a >= 0) { const L = st.pie.at(-1); L?.c === c ? L.a += a : st.pie.push({ a, c }); return; } a = -a; while (a > 0 && st.pie.length) { const L = st.pie.at(-1), d = Math.min(a, L.a); L.a -= d; a -= d; if (L.a < 1e-9) st.pie.pop(); } };
  function walk(dt) {
    const w = st.w; if (!w || N.some(q => q.held)) { if (w && N.some(q => q.held)) go(.3); return; } if ((st.rest -= dt) > 0) return; const W = st.W, a = W[w.i], b = W[(w.i + 1) % n], L = dist(a, b);
    if (w.f < 1) { w.f = Math.min(1, w.f + dt * 430 * st.quick / Math.max(1, L)); w.step = (w.step ?? 0) + dt * 14; if (w.f === 1) { w.spin = 0; g.sound.tick(); } return; }
    const j = (w.i + 1) % n, T = st.T[j], d = Math.min(Math.abs(T) - Math.abs(w.spin), dt * .3 * st.quick) * Math.sign(T); w.spin += d; w.head += d * TAU; eat(d, W[j].color); if (Math.abs(T) - Math.abs(w.spin) > 1e-6) return;
    g.sound.note(n - w.left + 2, .22); w.i = j; w.f = 0; if (--w.left) return; st.laps++; const m = D(); g.sound.chord([0, 2, 4], .07); g.sparks(m.x, m.y, 14); st.rest = 1e9; st.full = g.t; if (st.proof || g.scene.won) { st.home?.(); if (g.scene.won) g.after(1.6, () => go(0)); return; }
    st.shapes.add(st.T.map(a => a.toFixed(2)).join()); const k = st.shapes.size; g.say(k === 1 ? st.laps === 1 ? 'home. that was one whole turn.' : 'one whole turn. now pull the fence about.' : st.back ? 'turning back is taken off again. one whole turn.' : k === 2 ? 'another fence, and one whole turn.' : 'one whole turn. not more, not less.'); g.after(2.2, () => { if (!st.proof && st.rest > 1e8) go(.2); });
  }
  go(1); g.say('once round the fence. every corner is a piece of a turn.');
  return {
    st, update: walk, resize() { if (st.w && !st.proof) go(.3); },
    under(c, t) {
      const z = Z(), P = new Path2D(); N.forEach((p, i) => i ? P.lineTo(p.x, p.y) : P.moveTo(p.x, p.y)); P.closePath(); c.fillStyle = N.some(q => q.held) && !good() ? '#f3a55e' : '#c8dd7c'; c.fill(P); for (let i = 0; i < n; i++) rope(c, [N[i], N[(i + 1) % n]], { color: PAPER, w: 8 * lerp(.6, 1, st.k), seed: i });
      const { x, y, r } = D(), w = st.w; print(c, blob(x, y, r + 14, { seed: 4, n: 40, amp: .006 }), { fill: '#ffdc94', lw: 5, off: 0 }); let a = st.from ?? 0; for (const q of st.pie) { c.fillStyle = q.c; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a, a + q.a * TAU); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.lineJoin = 'round'; c.stroke(); a += q.a * TAU; } c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
      if (w) { const h = w.head, f = 1 + .06 * Math.max(0, 1 - (t - (st.full ?? -9)) * 2); c.save(); c.translate(x, y); c.rotate(h); c.scale(f, f); print(c, (() => { const q = new Path2D(); q.moveTo(-r * .2, -8); q.lineTo(r * .62, -8); q.lineTo(r * .62, -22); q.lineTo(r * .92, 0); q.lineTo(r * .62, 22); q.lineTo(r * .62, 8); q.lineTo(-r * .2, 8); q.closePath(); return q; })(), { fill: INK, line: PAPER, lw: 4, off: 0 }); c.restore(); }
    },
    over(c, t) { const w = st.w; if (!w) return; const a = st.W[w.i], b = st.W[(w.i + 1) % n], x = lerp(a.x, b.x, w.f), y = lerp(a.y, b.y, w.f), h = w.head; hero(c, x, y - 26, 21, t, { walking: st.rest <= 0 && w.f < 1, step: w.step ?? 0, face: Math.cos(h) < 0 ? -1 : 1, gifts: g.gifts, look: { x: x + Math.cos(h) * 200, y: y + Math.sin(h) * 200 } }); c.save(); c.translate(x, y - 26); c.rotate(h); c.fillStyle = INK; c.strokeStyle = PAPER; c.lineWidth = 3; c.beginPath(); c.moveTo(52, 0); c.lineTo(34, -11); c.lineTo(34, 11); c.closePath(); c.stroke(); c.fill(); c.restore(); }, // which way it looks
    hint() { if (st.shapes.size > 2) { g.say('every fence so far was one whole turn. is there any other?'); return []; } const z = Z(), k = st.shapes.size, tries = k % 2 ? [[2, .05, .1], [3, .1, .1], [0, -.1, 0]] : [[2, .75, -.85], [3, .9, .45], [1, -.9, -.9]], was = N.map(p => [p.x, p.y]); for (const [i, u, v] of tries) { const q = N[i], to = { x: z.x + u * z.w, y: z.y + v * z.h }; q.x = to.x; q.y = to.y; const ok = good(); [q.x, q.y] = was[i]; if (ok && dist(to, q) > 60) return [{ from: q, to }]; } return []; },
    nope: { truth: true, async proof() {
      st.proof = true; const lap = q => new Promise(ok => { st.quick = q; st.home = ok; go(.1); }), small = k => g.tween(st, { k }, 1.1, ease.inOut, () => N.forEach(q => { const p = q.spot(); q.x = q.hx = q.sx = p.x; q.y = q.hy = q.sy = p.y; q.r = 24 * lerp(.3, 1, k); })); st.w = null;
      g.say('make the fence smaller. every corner stays as it is.'); await small(.5); await lap(3); await g.wait(.3); st.w = null; g.say('smaller. the same corners, and hardly any way to go.'); await small(.16); await lap(2.6); await g.wait(.3); st.w = null; g.say('now there is no way left. only the turning.'); await small(.004); await lap(1.5); await g.wait(.8);
    }, after: { say: 'once round yourself. every way round is that, only longer.', words: ['turn'] } },
  };
};

export default {
  pal, scale: [0, 2, 4, 7, 9], root: 48, bells: 3,
  backdrop(c, F, t) { c.save(); for (let i = 0; i < 9; i++) { const x = F.x + F.w * (((i * .37 + .1) % 1)), y = F.y + F.h * ((i * .61 + .15) % 1), r = Math.min(F.w, F.h) * (.1 + (i % 3) * .05); c.fillStyle = pal.shade[i % 3]; c.fill(blob(x, y, r, { shape: 'egg', seed: i, rot: i * 1.3 + Math.sin(t * .2 + i) * .1, sx: .66, amp: 0, n: 40 })); } c.restore(); },
  face(c, t) { print(c, blob(0, 6, 60, { shape: 'egg', seed: 2, sx: .8 }), { fill: '#a4551c', lw: 5 }); critter(c, { x: 0, y: 6, r: 30, color: '#ffd37f', seed: 5, mood: 'sleep' }, t); },
  signs: [
    (c, t) => { const w = [4, 3, 6, 2][Math.floor(t / 1.7) % 4]; for (let i = 0; i < 12; i++) { const h = 12 / w; print(c, blob((i % w - (w - 1) / 2) * 27, (Math.floor(i / w) - (h - 1) / 2) * 27, 11, { n: 9, seed: i }), { fill: pal.hues[Math.floor(i / w) % 5], lw: 4, off: 0 }); } },
    (c, t) => { const P = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU + t * .4; return { x: Math.cos(a) * 54, y: Math.sin(a) * 54 }; }); P.forEach((p, i) => rope(c, [p, P[(i + 1) % 5]], { w: 9, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: 20, color: pal.hues[i % 5], seed: i + 4, mood: 'happy' }, t)); },
    (c, t) => { const a0 = -TAU / 4, f = (t * .3) % 1.3, H = [.3, .16, .24, .3]; let a = 0; H.forEach((h, i) => { const q = clamp(f - a, 0, h); if (q > 0) { c.fillStyle = pal.hues[i]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 66, a0 + a * TAU, a0 + (a + q) * TAU); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); } a += h; }); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 66, 0, TAU); c.stroke(); const h = a0 + Math.min(1, f) * TAU; rope(c, [{ x: 0, y: 0 }, { x: Math.cos(h) * 50, y: Math.sin(h) * 50 }], { w: 10, seed: 3 }); },
    (c, t) => { const k = Math.floor(t / 1.1) % 4, n = 8 >> k; for (let i = 0; i < n; i++) dressed(c, ((i % 4) - (Math.min(4, n) - 1) / 2) * 38, (Math.floor(i / 4) - (n > 4 ? .5 : 0)) * 62, [14, 15, 17, 32][k], [5, 1, 4, 7, 2, 3, 0, 6][i], t, { seed: i + 2, color: pal.hues[i % 5] }); },
    (c, t) => { const L = [[1, 1, 1], [2, 1], [1, 2]]; L.forEach((w, i) => bars(c, w, -54, (i - 1) * 40, 36, 28, .9 + .1 * Math.sin(t * 2 + i))); },
  ],
  // What they say when somebody digs one up. The answers on the way back to the flower begin with this.
  truths: ['seven dots never make full rows.', 'one way in, one way out.', 'once round anything is one whole turn.', 'one more yes or no, and there are twice as many.', 'two ways lead here, so add them up.'],
  words: [
    { id: 'prime', say: 'so many dots only ever make a line. 2, 3, 5, 7, 11, …', ground: '#ff7a3d', mini(c, t) { const L = [2, 3, 5, 7], n = L[Math.floor(t / 1.8) % 4], f = clamp(t % 1.8 * 2.4); for (let i = 0; i < n; i++) critter(c, { x: (i - (n - 1) / 2) * 20, y: Math.sin(t * 3 + i * .7) * 5, r: 8.8 * ease.back(clamp(f * 2 - i * .12)) + .1, color: pal.hues[i % 5], seed: i + 3, shape: 'dot' }, t); } },
    { id: 'orbit', say: 'follow it, and you are where you began.', ground: '#00b8a9', mini(c, t) { c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([2, 9]); c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.stroke(); c.setLineDash([]); for (let i = 0; i < 4; i++) { const a = t * 1.1 + i * TAU / 4; critter(c, { x: Math.cos(a) * 50, y: Math.sin(a) * 50, r: 13, color: pal.hues[i], seed: i + 2, mood: 'happy' }, t); } } },
    { id: 'fibonacci', say: 'each is the two before it, together. 1, 2, 3, 5, 8, 13, …', ground: '#c8dd7c', mini(c, t) { const F = [1, 2, 3, 5, 8], n = 1 + Math.floor(t % 4 / .7); F.slice(0, n).forEach((f, i) => { for (let j = 0; j < f; j++) print(c, blob((i - 2) * 29, 58 - j * 16, 7.4, { n: 8, seed: j }), { fill: pal.hues[i], lw: 3, off: 0 }); }); } },
    { id: 'half', say: 'cut it in two, and again. it is over very soon.', ground: '#7fe7ff', mini(c, t) { const n = Math.floor(t / .9) % 6, w = 120 / 2 ** n, f = ease.out(clamp(t % .9 * 3)); for (let i = 0; i < n; i++) { const q = 120 / 2 ** (i + 1); c.fillStyle = pal.hues[i % 5]; c.strokeStyle = INK; c.lineWidth = 3.4; const x = 60 - 120 / 2 ** i, y = -44 * (i === n - 1 ? f : 1); c.beginPath(); c.rect(x, y, q, 88 * (i === n - 1 ? f : 1)); c.fill(); c.stroke(); } c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3.4; c.beginPath(); c.rect(60 - w, -44, w, 88); c.fill(); c.stroke(); } },
    { id: 'turn', say: 'all the way round, until you look where you looked before.', ground: '#c8dd7c', mini(c, t) { const h = -TAU / 4 + ease.inOut(clamp(t % 3 / 2.4)) * TAU; c.fillStyle = '#ffd400'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 56, -TAU / 4, h); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 56, 0, TAU); c.stroke(); critter(c, { x: Math.cos(h) * 56, y: Math.sin(h) * 56, r: 14, color: '#e8443a', seed: 4, mood: 'happy' }, t); } },
  ],
  rooms: [inrows, ringed, once, yesno(pal), stairs(pal)],
};
