// Seeds. What is left when nobody can ask "but why?" any more. Every room here is small, and many flowers grow from it.
import { TAU, clamp, dist, ease, lerp } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import { NUMBER, widths } from './stars-maths.js';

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

export default {
  pal, scale: [0, 2, 4, 7, 9], root: 48, bells: 2,
  backdrop(c, F, t) { c.save(); for (let i = 0; i < 9; i++) { const x = F.x + F.w * (((i * .37 + .1) % 1)), y = F.y + F.h * ((i * .61 + .15) % 1), r = Math.min(F.w, F.h) * (.1 + (i % 3) * .05); c.fillStyle = pal.shade[i % 3]; c.fill(blob(x, y, r, { shape: 'egg', seed: i, rot: i * 1.3 + Math.sin(t * .2 + i) * .1, sx: .66, amp: 0, n: 40 })); } c.restore(); },
  face(c, t) { print(c, blob(0, 6, 60, { shape: 'egg', seed: 2, sx: .8 }), { fill: '#a4551c', lw: 5 }); critter(c, { x: 0, y: 6, r: 30, color: '#ffd37f', seed: 5, mood: 'sleep' }, t); },
  signs: [
    (c, t) => { const w = [4, 3, 6, 2][Math.floor(t / 1.7) % 4]; for (let i = 0; i < 12; i++) { const h = 12 / w; print(c, blob((i % w - (w - 1) / 2) * 27, (Math.floor(i / w) - (h - 1) / 2) * 27, 11, { n: 9, seed: i }), { fill: pal.hues[Math.floor(i / w) % 5], lw: 4, off: 0 }); } },
    (c, t) => { const P = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU + t * .4; return { x: Math.cos(a) * 54, y: Math.sin(a) * 54 }; }); P.forEach((p, i) => rope(c, [p, P[(i + 1) % 5]], { w: 9, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: 20, color: pal.hues[i % 5], seed: i + 4, mood: 'happy' }, t)); },
  ],
  // What they say when somebody digs one up. The answers on the way back to the flower begin with this.
  truths: ['seven dots never make full rows.', 'one way in, one way out.'],
  words: [
    { id: 'prime', say: 'so many dots only ever make a line. 2, 3, 5, 7, 11, …', ground: '#ff7a3d', mini(c, t) { const L = [2, 3, 5, 7], n = L[Math.floor(t / 1.8) % 4], f = clamp(t % 1.8 * 2.4); for (let i = 0; i < n; i++) critter(c, { x: (i - (n - 1) / 2) * 20, y: Math.sin(t * 3 + i * .7) * 5, r: 8.8 * ease.back(clamp(f * 2 - i * .12)) + .1, color: pal.hues[i % 5], seed: i + 3, shape: 'dot' }, t); } },
    { id: 'orbit', say: 'follow it, and you are where you began.', ground: '#00b8a9', mini(c, t) { c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([2, 9]); c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.stroke(); c.setLineDash([]); for (let i = 0; i < 4; i++) { const a = t * 1.1 + i * TAU / 4; critter(c, { x: Math.cos(a) * 50, y: Math.sin(a) * 50, r: 13, color: pal.hues[i], seed: i + 2, mood: 'happy' }, t); } } },
  ],
  rooms: [inrows, ringed],
};
