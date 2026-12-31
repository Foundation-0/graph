// Corners. What fits round a dot, what happens when there is a gap, and what happens when there is too much. Everything here is about one whole turn.
import { TAU, clamp, dist, ease, lerp } from '../util.js';
import { INK, PAPER, blob, eye, mix, print, rope, text } from '../ink.js';
import { FULL, Leaf, SOLIDS, WAYS, corner, cross3, floor, gap, key, outline, solid, tent, total, turns } from './shapes.js';

const pal = { ground: '#12a594', shade: ['#0f9787', '#25b09f'], hues: ['#ffd400', '#ff5fa2', '#ff7a3d', '#fffdf6', '#b9a5ff'] }, HUE = { 3: '#ffd400', 4: '#ff5fa2', 5: '#b9a5ff', 6: '#ff7a3d' }, DIM = { 3: '#f08a1d', 4: '#c42a72', 5: '#6a50c8', 6: '#c2400f' }, UP = -TAU / 4, OUT = { 3: outline(3), 4: outline(4), 5: outline(5), 6: outline(6) };
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], NAME = { 3: 'triangle', 4: 'square', 5: 'five-corner', 6: 'six-corner' }, count = n => NUMBER[n] ?? 'twenty';
const path = P => { const q = new Path2D(); P.forEach((p, i) => i ? q.lineTo(p.x, p.y) : q.moveTo(p.x, p.y)); q.closePath(); return q; }, middle = P => ({ x: P.reduce((s, p) => s + p.x, 0) / P.length, y: P.reduce((s, p) => s + p.y, 0) / P.length });
const inside = (p, P) => P.reduce((o, a, i) => { const b = P[(i + 1) % P.length]; return (a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x ? !o : o; }, false);
const put = (n, x, y, a, s) => OUT[n].map(([u, v]) => ({ x: x + (u * Math.cos(a) - v * Math.sin(a)) * s, y: y + (u * Math.sin(a) + v * Math.cos(a)) * s })); // a tile with its first corner at x,y
const sitting = (n, x, y, s, a = 0) => { const m = middle(put(n, 0, 0, a, s)); return put(n, x - m.x, y - m.y, a, s); };
function face(c, x, y, r, { mood = 'calm', seed = 1, look } = {}) { const blink = (performance.now() / 1000 + seed * 1.7) % 4.3 < .12 ? 1 : 0; for (const q of [-1, 1]) eye(c, x + q * r * .42, y - r * .1, r * .3, look, blink); c.strokeStyle = INK; c.lineWidth = Math.max(2, r * .11); c.lineCap = 'round'; c.beginPath(); mood === 'happy' ? c.arc(x, y + r * .3, r * .28, .1 * TAU / 2, .9 * TAU / 2) : mood === 'wow' ? c.ellipse(x, y + r * .48, r * .12, r * .17, 0, 0, TAU) : (c.moveTo(x - r * .14, y + r * .46), c.lineTo(x + r * .14, y + r * .46)); c.stroke(); }
function tile(c, P, n, o = {}) { const m = middle(P), s = dist(P[0], P[1]); print(c, path(P), { fill: o.fill ?? HUE[n], lw: o.lw ?? 5, off: o.off ?? 0 }); if (!o.blank) face(c, m.x, m.y, s * ({ 3: .24, 4: .33, 5: .4, 6: .44 })[n], o); }
const slot = (c, x, y, r, seed) => print(c, blob(x, y, r, { seed, shape: 'blob', n: 26, amp: .01 }), { fill: pal.shade[0], line: INK, lw: 4, off: 0 });

// The table: a dot, and a pile of every kind of tile. Tap one or carry it there; it lies down next to the last one.
function bench(g, S, { kinds = [3, 4, 5, 6], pure = false, laid, refused, taken }) {
  const st = { L: [], fall: [], busy: false, hold: null }, C = () => g.tall ? { x: 0, y: -g.hh * .3, s: Math.min(g.hw * .47, g.hh * .28) } : { x: -g.hw * .36, y: 0, s: Math.min(g.hh * .48, g.hw * .31) };
  const at = i => g.tall ? { x: (i - (kinds.length - 1) / 2) * g.hw * .48, y: g.hh * .4 } : { x: g.hw * .6 + (i % 2 - .5) * 170, y: -g.hh * .48 + ((i >> 1) - .5) * 160 }, size = n => (g.tall ? 74 : 88) * ({ 3: 1.12, 4: .92, 5: .74, 6: .62 })[n], start = i => UP + st.L.slice(0, i).reduce((s, q) => s + corner(q.n), 0) / FULL * TAU;
  Object.assign(st, { C, at, start, sum: () => total(st.L.map(q => q.n)), left: () => gap(st.L.map(q => q.n)) });
  st.pile = kinds.map((n, i) => { const p = at(i); return S.node({ ...p, spot: () => at(i), sx: p.x, sy: p.y, r: 46, n, fixed: true, note: n, label: NAME[n] }); });
  const lying = Array.from({ length: 6 }, (_, i) => S.node({ x: 0, y: 0, r: 22, fixed: true, ghost: true, lay: i, note: i * 2, label: 'a tile on the table' })); // so that the keys can take one out again. No more than six ever fit
  S.on.drawNode = (c, q) => { if (q.lay !== undefined) return true; if (!q.n) return false; const { x, y } = q; tile(c, sitting(q.n, x, y - q.hop, size(q.n) * (1 + q.squash * .3)), q.n, { seed: q.n, lw: 4.5 }); return true; };
  st.drop = (q, v = 160) => st.fall.push({ n: q.n, x: q.x, y: q.y, a: q.a, t: 0, vx: (Math.random() - .5) * v, vy: -260, w: (Math.random() - .5) * 5 });
  st.add = (n, from) => {
    if (st.busy) return; const c = C(); if (pure && st.L.some(q => q.n !== n)) st.clear(); if (corner(n) > st.left() + 1e-6) { g.sound.no(); st.drop({ n, x: c.x, y: c.y, a: start(st.L.length) }, 420); return refused?.(n); }
    st.L.push({ n, x: from?.x ?? c.x, y: from?.y ?? c.y, a: from?.a ?? UP, k: from ? 0 : 1, seed: st.L.length * 5 + n, t: g.t }); g.sound.note(st.L.length * 2 - 2, .28); laid?.(st.L.map(q => q.n));
  };
  st.take = i => { const [q] = st.L.splice(i, 1); st.drop(q); g.sound.pop(4); taken?.(); };
  st.clear = () => { st.L.forEach(q => st.drop(q, 500)); st.L = []; };
  st.tiles = () => st.L.map(q => put(q.n, q.x, q.y, q.a, C().s));
  st.which = p => st.tiles().findLastIndex(P => inside(p, P));
  S.on.tap = q => { if (q.lay !== undefined) { if (!st.busy && st.L[q.lay]) st.take(q.lay); } else if (q.n) st.add(q.n, { ...at(kinds.indexOf(q.n)), a: UP }); };
  st.down = p => { const i = kinds.findIndex((n, i) => dist(p, at(i)) < 76); if (i >= 0) { st.hold = { n: kinds[i], p, q: p, moved: false }; S.boop(st.pile[i]); return true; } const k = st.which(p); if (k >= 0 && !st.busy) { st.hold = { k, p, q: p, moved: false }; return true; } return st.busy; };
  st.move = p => { const H = st.hold; if (!H) return false; H.q = p; if (dist(p, H.p) > 14) H.moved = true; if (H.moved && H.k !== undefined && !st.busy) { const [q] = st.L.splice(H.k, 1); if (q) { H.n = q.n; H.out = { q, k: H.k }; delete H.k; g.sound.pop(4); taken?.(); } } return true; };
  st.lost = () => { const O = st.hold?.out, was = !!st.hold; st.hold = null; if (O) { if (!st.busy && corner(O.q.n) <= st.left() + 1e-6) st.L.splice(O.k, 0, O.q); else st.drop(O.q); } return was || st.busy; }; // a tile that was on the table goes back there, one from the pile was never taken
  st.up = p => { const H = st.hold; st.hold = null; if (!H) return st.busy; const c = C(); if (H.k !== undefined) { st.take(H.k); return true; } if (!H.moved) st.add(H.n, { x: H.p.x, y: H.p.y, a: UP }); else if (dist(p, c) < c.s * 2.1) { const m = middle(put(H.n, 0, 0, UP, c.s)); st.add(H.n, { x: p.x - m.x, y: p.y - m.y, a: UP }); } else { const m = middle(put(H.n, 0, 0, UP, c.s)); st.drop({ n: H.n, x: p.x - m.x, y: p.y - m.y, a: UP }); g.sound.pop(1); } return true; };
  st.update = dt => { const c = C(), f = 1 - Math.exp(-dt * 13); st.L.forEach((q, i) => { q.x += (c.x - q.x) * f; q.y += (c.y - q.y) * f; q.a += (start(i) - q.a) * f; }); for (const q of st.fall) { q.t += dt; q.vy += 2300 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.w * dt; } st.fall = st.fall.filter(q => q.y < g.full.y + g.full.h + 500);
    const T = st.tiles(); for (const [i, q] of lying.entries()) { q.ghost = st.busy || !T[i]; if (T[i]) { const m = middle(T[i]); q.x = q.hx = m.x; q.y = q.hy = m.y; } } if (S.cursor?.ghost) S.cursor = null; };
  st.dot = (c, t) => { const p = C(); if (!st.L.length) { c.strokeStyle = '#7fd6ca'; c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([3, 14]); c.lineDashOffset = -t * 9; c.beginPath(); c.arc(p.x, p.y, p.s * .5, 0, TAU); c.stroke(); c.setLineDash([]); } print(c, blob(p.x, p.y, 19, { seed: 2, n: 14 }), { fill: INK, line: PAPER, lw: 4, off: 0 }); for (const q of [-1, 1]) eye(c, p.x + q * 6.5, p.y - 1, 5, { x: Math.cos(t), y: Math.sin(t) }); };
  st.falling = c => { const s = C().s; for (const q of st.fall) tile(c, put(q.n, q.x, q.y, q.a, s * clamp(1.05 - q.t * .3, .3)), q.n, { mood: 'wow' }); };
  st.held = c => { const H = st.hold; if (H?.moved && H.n) { const s = C().s; tile(c, sitting(H.n, H.q.x, H.q.y, s, UP), H.n, { mood: 'wow' }); } };
  st.guess = () => { const p = C(), a = start(st.L.length) + TAU / 12; return { x: p.x + Math.cos(a) * p.s * .5, y: p.y + Math.sin(a) * p.s * .5 }; };
  return st;
}

// ── 1. what closes round a dot
const around = g => {
  const S = g.newStage({ move: false }), got = new Map(), st = { floor: null, told: 0 };
  const B = bench(g, S, {
    refused() { g.say('no room for that corner.'); },
    laid(L) {
      const left = gap(L); if (left > 1e-6) { if (left < corner(3) - 1e-6 && !g.scene.won && st.told++ < 3) g.say('a gap, and nobody fits in there. tap a tile to take it out.'); return; }
      const k = key(L), fresh = !got.has(k), flat = new Set(L).size === 1, c = B.C(); B.busy = true; if (fresh) got.set(k, g.t); g.sound.chord([0, 2, 4, 7], .07); g.sparks(c.x, c.y, 22); B.L.forEach(q => { q.mood = 'happy'; }); if (flat) st.floor = { n: L[0], t: g.t, F: floor(L[0], Math.hypot(g.full.w, g.full.h) * .62 / c.s) };
      const done = fresh && got.size === 3; if (done) g.win({ say: 'round a dot there is room for one whole turn.', words: ['tiling'] }); else if (!g.scene.won) g.say(!fresh ? 'closed. but you had that one.' : flat ? 'closed. and it goes on for ever.' : 'a mixed one. and still no gap.');
      g.after(done ? 4 : 2.8, () => { if (st.floor) st.floor.end = g.t; B.clear(); B.busy = false; if (!g.scene.won) g.say(got.size === 1 ? 'what else closes round a dot?' : 'one more?'); });
    },
  });
  g.say('put some tiles round the dot.');
  const all = () => g.scene.won && got.size >= 3, place = i => { const n = all() ? 7 : 3; if (g.tall) return { x: (i - (n - 1) / 2) * g.hw * (n > 3 ? .275 : .5), y: g.hh * .78, r: n > 3 ? 42 : 62 }; const row = n > 3 ? i < 4 ? 0 : 1 : 0; return n > 3 ? { x: g.hw * .6 + (row ? i - 5 : i - 1.5) * 112, y: g.hh * (row ? .82 : .5), r: 50 } : { x: g.hw * .6 + (i - 1) * 150, y: g.hh * .6, r: 64 }; };
  return {
    st: B, down: B.down, move: B.move, up: B.up, lost: B.lost, update: B.update,
    under(c, t) {
      const { x, y, s } = B.C(), f = st.floor; if (f) { const age = (g.t - f.t) * 4.5, out = f.end ? (g.t - f.end) * 11 : -1; for (const [i, { P, d }] of f.F.entries()) { const q = Math.min(clamp(age - d), clamp(1 - (out - d))); if (q <= 0) continue; const m = middle(P.map(([x, y]) => ({ x, y }))); print(c, path(P.map(([u, v]) => { const X = lerp(m.x, u, ease.out(q)), Y = lerp(m.y, v, ease.out(q)); return { x: x + Y * s, y: y - X * s }; })), { fill: mix(HUE[f.n], pal.ground, i % 3 * .16 + .3), lw: 4, off: 0 }); } if (f.end && out > 20) st.floor = null; }
      const L = B.tiles(); B.L.forEach((q, i) => tile(c, L[i], q.n, { seed: q.seed, mood: q.mood, look: B.busy ? undefined : { x: Math.sin(t + i), y: .5 } })); B.dot(c, t);
      for (let i = 0; i < (all() ? 7 : 3); i++) { const p = place(i), k = [...got.keys()][i]; slot(c, p.x, p.y, p.r, i + 1); if (!k) { text(c, '?', p.x, p.y + 2, p.r * .7, { color: '#5cc4b7', weight: 800 }); continue; } const q = ease.back(clamp((g.t - got.get(k)) * 2.5)); let a = UP; for (const n of [...k].map(Number)) { print(c, path(put(n, p.x, p.y, a, p.r * .37 * q)), { fill: HUE[n], lw: 2.6, off: 0 }); a += corner(n) / FULL * TAU; } }
    },
    over(c) { B.falling(c); B.held(c); },
    hint() {
      if (B.busy) return []; const L = B.L.map(q => q.n), has = (W, L) => { const M = [...W]; return L.every(n => { const i = M.indexOf(n); if (i < 0) return false; M.splice(i, 1); return true; }) && M; }, open = WAYS.filter(W => !got.has(key(W)) && !W.includes(5)).sort((a, b) => a.length - b.length || a[0] - b[0]), next = open.map(W => has(W, L)).filter(Boolean).sort((a, b) => a.length - b.length)[0];
      if (next) return [{ from: B.pile.find(q => q.n === next[0]), to: B.guess() }]; const i = B.tiles().length - 1; return i < 0 ? [] : [{ from: () => middle(B.tiles()[i]) }];
    },
  };
};

// ── three dimensions, only as many as needed
const turned = (p, a, b) => { const [x, y, z] = p, X = x * Math.cos(a) + z * Math.sin(a), Z = z * Math.cos(a) - x * Math.sin(a); return [X, y * Math.cos(b) - Z * Math.sin(b), Z * Math.cos(b) + y * Math.sin(b)]; };
const side = P => { const n = cross3(P[1].map((x, i) => x - P[0][i]), P.at(-1).map((x, i) => x - P[0][i])), L = Math.hypot(...n) || 1; return n.map(x => x / L); };
// Flat faces in space, the nearest one last. Every face gets an eye, squeezed as much as the face is.
function body(c, F, n, x, y, s, { lw = 5, eyes = true, t = 0 } = {}) {
  for (const { P, i } of F.map((P, i) => ({ P, i, z: P.reduce((s, p) => s + p[2], 0) })).sort((a, b) => a.z - b.z)) {
    const N = side(P), front = N[2] > 0, q = path(P.map(p => ({ x: x + p[0] * s, y: y + p[1] * s }))); print(c, q, { fill: mix(HUE[n], DIM[n], front ? clamp(.62 - N[2] * .5 + N[1] * .45) : 1), lw, off: 0 }); if (!eyes || Math.abs(N[2]) < .15 || !front) continue;
    const m = [0, 1, 2].map(j => P.reduce((a, p) => a + p[j], 0) / P.length), u = P[1].map((v, j) => v - P[0][j]), v = cross3(N, u); c.save(); c.transform(u[0], u[1], v[0], v[1], x + m[0] * s, y + m[1] * s); eye(c, 0, 0, s * (n === 3 ? .15 : .2), { x: Math.sin(t + i), y: Math.cos(t * .8 + i) }, (t + i * .7) % 5 < .12 ? 1 : 0); c.restore();
  }
}

// ── 2. a gap: pull it shut, and the tiles stand up
const folded = g => {
  const S = g.newStage({ move: false }), got = new Map(), st = { f: 0, grab: null, body: null }, id = (n, k) => `${n}${k}`;
  const B = bench(g, S, { pure: true, refused() { g.say('no room for another one.'); }, taken() { st.f = 0; }, laid(L) { st.f = 0; if (gap(L) < 1e-6) { B.busy = true; g.say(`${count(L.length)} of them leave no gap. nothing to pull shut.`); g.after(2.3, () => { B.clear(); B.busy = false; }); } else if (L.length === 3 && !got.size) g.say('now pull the gap shut.'); } });
  const knob = S.node({ x: 0, y: 0, r: 34, fixed: true, knob: true, ghost: true, label: 'pull', note: 9 }), can = () => !B.busy && B.L.length > 2 && B.left() > 1e-6, draw = S.on.drawNode; S.on.drawNode = (c, q) => q.knob ? true : draw(c, q);
  const form = () => ({ n: B.L[0].n, k: B.L.length }), lean = () => st.f * .55, shape = () => { const { n, k } = form(); return tent(n, k, st.f, UP).map(P => P.map(p => turned(p, 0, lean()))); };
  const hold = () => { const { x, y, s } = B.C(), p = shape().at(-1).at(-1); return { x: x + p[0] * s, y: y + p[1] * s }; }, goal = () => { const { x, y, s } = B.C(); return { x, y: y - s }; }; g.say('this time, leave a gap.');
  const tap = S.on.tap; S.on.tap = q => q.knob ? can() && shut() : tap(q);
  function shut() {
    const { n, k } = form(), c = B.C(); st.grab = null; B.busy = true; g.sound.whoosh(.3); const f0 = st.f; g.tween(st, { f: 1 }, .25 + .5 * (1 - f0), ease.inOut).then(() => {
      const F = solid(n, k), was = lean(), fresh = !got.has(id(n, k)), i = SOLIDS.findIndex(q => q.n === n && q.k === k); // the corner that is already there looks up
      st.body = { n, k, F: F.map(P => P.map(([x, y, z]) => [Math.cos(UP) * x - Math.sin(UP) * y, Math.sin(UP) * x + Math.cos(UP) * y, z])), t: g.t, lean: was, go: 0, i, x: c.x, y: c.y }; B.L = []; st.f = 0; g.sound.chord([0, 2, 4, 7, 9], .06); g.sparks(c.x, c.y, 24, [HUE[n], PAPER]);
      g.after(.5, () => { const last = fresh && got.size === 4; if (last) got.set(id(n, k), g.t + 2.6); if (last) g.win({ say: 'five of them. there are no more.', words: ['solid'] }); else if (!g.scene.won) g.say(fresh ? `${count(F.length)} tiles, and shut. the others came by themselves.` : 'you had that one. put in more, or fewer.'); });
      g.after(2.6, () => { if (fresh) got.set(id(n, k), g.t); g.tween(st.body, { go: 1 }, .7).then(() => { st.body = null; B.busy = false; if (!g.scene.won) g.say(got.size < 5 ? got.size === 1 ? 'more tiles, or others?' : `${count(5 - got.size)} more.` : ''); }); });
    });
  }
  const place = i => g.tall ? { x: (i - 2) * g.hw * .39, y: g.hh * .78, r: 60 } : { x: g.hw * .6 + (i < 3 ? i - 1 : i - 3.5) * 138, y: g.hh * (i < 3 ? .4 : .8), r: 57 }, spinning = (q, t) => q.F.map(P => P.map(p => turned(p, t * .7, q.lean + Math.sin(t * .5) * .35 * Math.min(1, t))));
  const small = SOLIDS.map(({ n, k }) => solid(n, k)), wide = small.map(F => Math.max(...F.flat().map(p => Math.hypot(...p))));
  return {
    down(p) { if (can() && dist(p, hold()) < 64) { st.grab = { a: st.f, p }; g.sound.tick(); return true; } return B.down(p); },
    move(p) { if (!st.grab) return B.move(p); if (dist(p, st.grab.p) > 12) st.grab.moved = true; const c = B.C(), end = B.sum() / FULL * TAU, a = ((Math.atan2(p.y - c.y, p.x - c.x) - UP) % TAU + TAU) % TAU; const f = clamp((a < end * .5 ? 1 : (a - end) / (TAU - end))); if (Math.abs(f - st.f) < .7) st.f = f; if (st.f > .93) shut(); return true; },
    up(p) { if (!st.grab) return B.up(p); const tapped = !st.grab.moved; st.grab = null; if (tapped || st.f > .55) shut(); else g.tween(st, { f: 0 }, .3, ease.back); return true; },
    lost() { if (!st.grab) return B.lost(); st.grab = null; g.tween(st, { f: 0 }, .3, ease.back); return true; },
    update(dt) { B.update(dt); const on = can(); knob.ghost = !on; if (on) { const p = hold(); knob.x = knob.hx = p.x; knob.y = knob.hy = p.y; } },
    under(c, t) {
      const { x, y, s } = B.C(); for (let i = 0; i < 5; i++) { const p = place(i), { n, k } = SOLIDS[i], q = got.has(id(n, k)) ? ease.back(clamp((g.t - got.get(id(n, k)) - .45) * 3)) : 0; slot(c, p.x, p.y, p.r, i + 1); if (q > 0) body(c, small[i].map(P => P.map(v => turned(v, t * .5 + i, .5 + Math.sin(t * .4 + i) * .3))), n, p.x, p.y, p.r * .72 / wide[i] * q, { lw: 2.4, eyes: false }); else text(c, '?', p.x, p.y + 2, 40, { color: '#5cc4b7', weight: 800 }); }
      if (st.f > 0 && B.L.length) body(c, shape(), form().n, x, y, s, { t }); else { const L = B.tiles(); B.L.forEach((q, i) => tile(c, L[i], q.n, { seed: q.seed, look: { x: Math.sin(t + i), y: .5 } })); } if (!st.body && !(st.f > .5)) B.dot(c, t);
      if (can()) { const a = hold(), b = goal(), o = { x, y }; for (const p of [a, b]) rope(c, [o, p], { color: PAPER, w: 8, dash: [2, 15], line: null, edge: 0 }); }
    },
    over(c, t) {
      if (can()) { const p = hold(), k = 1 + (st.grab ? .15 : Math.sin(t * 4) * .06); print(c, blob(p.x, p.y, 25 * k, { seed: 5 }), { fill: '#e8443a', lw: 4.5 }); const b = goal(), a = Math.atan2(b.y - p.y, b.x - p.x); c.save(); c.translate(p.x, p.y); c.rotate(a); c.strokeStyle = PAPER; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(10, 0); c.moveTo(3, -7); c.lineTo(10, 0); c.lineTo(3, 7); c.stroke(); c.restore(); }
      const b = st.body; if (b) { const p = place(b.i), f = b.go, w = wide[b.i], big = Math.min(B.C().s, B.C().s * 1.75 / w); body(c, spinning(b, g.t - b.t), b.n, lerp(b.x, p.x, f), lerp(b.y, p.y, f), lerp(lerp(B.C().s, big, clamp((g.t - b.t) * 2)), p.r * .72 / w, f), { t, lw: lerp(5, 2.4, f) }); } B.falling(c); B.held(c);
    },
    hint() { if (B.busy) return []; const L = B.L, next = SOLIDS.find(q => !got.has(id(q.n, q.k)) && q.n === L[0]?.n && q.k >= L.length) ?? SOLIDS.find(q => !got.has(id(q.n, q.k))); if (!next) return []; if (L[0]?.n === next.n && L.length > next.k) return [{ from: () => middle(B.tiles().at(-1)) }]; if (L[0]?.n !== next.n || L.length < next.k) return [{ from: B.pile.find(q => q.n === next.n), to: B.guess() }]; return [{ from: hold, to: goal }]; },
  };
};

// ── 3. one more than fits
const ruffled = g => {
  const S = g.newStage({ move: false }), st = { L: new Leaf(6), a: .5, da: 0, hold: null, z: 0, shut: new Set(), s: 0, busy: false, sq: 0 }, C = () => g.tall ? { x: 0, y: -g.hh * .14, s: Math.min(g.hw, g.hh) * .92 } : { x: -g.hw * .14, y: 0, s: Math.min(g.hw, g.hh) * .94 }, tray = () => g.tall ? { x: 0, y: g.hh * .8 } : { x: g.hw * .76, y: 0 };
  const seen = p => { const { x, y } = C(), [a, b, d] = turned([p[0], p[2], p[1]], st.a, st.tilt ?? 1.45); return { x: x + a * st.s, y: y + b * st.s, z: d }; }, open = () => st.z ? st.L.rim.filter(v => v <= 7) : [];
  const three = S.node({ ...tray(), spot: tray, sx: tray().x, sy: tray().y, r: 46, fixed: true, label: 'triangle', n: 3 }), dots = Array.from({ length: 7 }, (_, i) => S.node({ x: 0, y: 0, r: 30, fixed: true, ghost: true, v: i + 1, note: i })); st.tilt = 1.45;
  S.on.drawNode = (c, q) => { if (q.n && !st.z) tile(c, sitting(3, q.x, q.y - q.hop, 104 * (1 + q.squash * .3)), 3, { seed: 2 }); return true; };
  function squeeze() { if (st.z || st.busy) return; st.z = 1; three.ghost = true; const L = new Leaf(7); L.P.forEach((p, i) => { p[2] = i ? Math.sin(i / 7 * TAU * 2) * .16 : 0; }); st.L = L; st.sq = 1; g.sound.boing(); g.sparks(C().x, C().y, 18); g.tween(st, { tilt: .95 }, 1.2); g.say('seven fit, if the sheet may go wavy.'); g.after(2.6, () => { if (!g.scene.won && !st.shut.size) g.say('now seven round every white dot. touch one.'); }); }
  function close(v) { const m = st.L.close(v, 7); if (!m) return; st.shut.add(v); st.sq = 1; for (let i = 0; i < m; i++) g.after(i * .07, () => g.sound.note(st.shut.size + i, .2)); const p = seen(st.L.P[v]); g.sparks(p.x, p.y, 10); const left = open().length; if (!left) g.win({ say: 'seven round every dot inside. it will never lie flat.', words: ['hyperbolic'] }); else if (!g.scene.won && left < 6) g.say(left === 5 ? 'wavier.' : left === 1 ? 'the last one.' : ''); }
  S.on.tap = q => q.n ? squeeze() : close(q.v); g.say('six triangles lie flat. squeeze in one more.');
  return {
    down(p) { const v = open().map(v => ({ v, d: dist(p, seen(st.L.P[v])) })).sort((a, b) => a.d - b.d)[0]; if (v && v.d < 52) { close(v.v); return true; } st.hold = { p, q: p, tile: !st.z && dist(p, tray()) < 90 }; return true; },
    move(p) { const H = st.hold; if (!H) return true; if (!H.tile) { st.da = (p.x - H.q.x) * .006; st.a += st.da; st.tilt = clamp(st.tilt + (p.y - H.q.y) * .004, st.z ? .3 : 1.2, 1.57); } H.q = p; if (dist(p, H.p) > 14) H.moved = true; return true; },
    up(p) { const H = st.hold; st.hold = null; if (H?.tile && (!H.moved || dist(p, C()) < C().s * .85)) squeeze(); return true; }, lost() { st.hold = null; return true; },
    update(dt) { const L = st.L; if (st.z) L.relax(3); if (!st.hold) { st.a += st.da + dt * (st.z ? .22 : 0); st.da *= Math.exp(-dt * 3); } st.sq = Math.max(0, st.sq - dt * 1.7); const far = Math.max(1.2, ...L.P.map(p => { const [a, b] = turned([p[0], p[2], p[1]], st.a, st.tilt); return Math.hypot(a, b); })), s = C().s * .92 / far; st.s = st.s ? st.s + (s - st.s) * (1 - Math.exp(-dt * 4)) : s; const m = [0, 1, 2].map(j => L.P.reduce((a, p) => a + p[j], 0) / L.P.length); if (st.z) L.P = L.P.map(p => p.map((x, j) => x - m[j] * .3)); for (const q of dots) { q.ghost = !open().includes(q.v); if (!L.P[q.v]) continue; const p = seen(L.P[q.v]); q.x = q.hx = p.x; q.y = q.hy = p.y; } },
    under(c, t) {
      const L = st.L, V = L.P.map(seen), bend = 1 + Math.sin(st.sq * 22) * st.sq * .05, { x, y } = C(); for (const p of V) { p.x = x + (p.x - x) * bend; p.y = y + (p.y - y) * bend; } const on = new Set(open());
      const D = [...L.T.map((q, i) => ({ q, i, z: (V[q[0]].z + V[q[1]].z + V[q[2]].z) / 3 })), ...V.map((p, v) => ({ v, z: p.z + .12 }))].sort((a, b) => a.z - b.z);
      for (const { q, i, v } of D) { if (q) { const [a, b, d] = q.map(j => V[j]), up = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) > 0; print(c, path([a, b, d]), { fill: up ? ['#ff5fa2', '#fb4f96', '#ff74ae'][i % 3] : ['#ffd400', '#ffc400', '#ffe04a'][i % 3], lw: 4, off: 0 }); continue; } const p = V[v], r = on.has(v) ? 19 + Math.sin(t * 5 + v) * 3 : 11; print(c, blob(p.x, p.y, r, { seed: v, n: 12 }), { fill: on.has(v) ? PAPER : INK, line: on.has(v) ? INK : PAPER, lw: 3.5, off: 0 }); for (const e of [-1, 1]) eye(c, p.x + e * r * .36, p.y, r * .28, { x: Math.sin(t + v), y: Math.cos(t) }); }
    },
    over(c) { const H = st.hold; if (H?.tile && H.moved) tile(c, sitting(3, H.q.x, H.q.y, st.s), 3, { mood: 'wow' }); },
    hint() { if (!st.z) return [{ from: three, to: C() }]; const v = open()[0]; return v ? [{ from: () => seen(st.L.P[v]) }] : []; },
  };
};

// ── 4. tear the corners off any triangle
const torn = g => {
  const S = g.newStage({ r: 25 }), COL = ['#ffd400', '#ff5fa2', '#ff7a3d'], st = { off: [], done: [], busy: false, hold: null }, Z = () => g.tall ? { x: 0, y: -g.hh * .42, w: g.hw * .86, h: g.hh * .46 } : { x: -g.hw * .46, y: 0, w: g.hw * .46, h: g.hh * .86 }, dot = () => g.tall ? { x: 0, y: g.hh * .52 } : { x: g.hw * .54, y: g.hh * .12 }, R = 124;
  [[-.72, .62], [.8, .5], [-.1, -.78]].forEach(([u, v], i) => { const q = S.node({ x: 0, y: 0, color: COL[i], seed: i + 3, note: i * 2 }); q.uv = [u, v]; q.spot = () => { const z = Z(); return { x: z.x + q.uv[0] * z.w, y: z.y + q.uv[1] * z.h }; }; const p = q.spot(); q.x = q.hx = q.sx = p.x; q.y = q.hy = q.sy = p.y; });
  const N = S.nodes, angles = (P = N) => turns(P).map(a => .5 - Math.abs(a)), good = () => { const z = Z(), A = angles(); return A.every(a => a > .045) && N.every((p, i) => dist(p, N[(i + 1) % 3]) > 170 && Math.abs(p.x - z.x) < z.w * 1.12 && Math.abs(p.y - z.y) < z.h * 1.12); };
  // where corner i lies in the triangle: its point, the direction of its first side, and how wide it is
  const wedge = i => { const p = N[i], [a, b] = [N[(i + 1) % 3], N[(i + 2) % 3]].map(q => Math.atan2(q.y - p.y, q.x - p.x)), w = ((b - a) % TAU + TAU) % TAU; return w < TAU / 2 ? { x: p.x, y: p.y, a, w } : { x: p.x, y: p.y, a: b, w: TAU - w }; }, reach = () => Math.min(R, .46 * Math.min(...N.map((p, i) => dist(p, N[(i + 1) % 3]))));
  const piece = (c, q, r, o = {}) => { const P = new Path2D(), n = Math.max(4, Math.round(q.w * 7)); P.moveTo(q.x, q.y); for (let i = 0; i <= n; i++) { const a = q.a + q.w * i / n, z = r * (i % 2 ? .93 : 1.05); P.lineTo(q.x + Math.cos(a) * z, q.y + Math.sin(a) * z); } P.closePath(); print(c, P, { lw: 4.5, off: 0, ...o }); if (o.eyes) { const m = q.a + q.w / 2, e = Math.min(15, r * q.w * .17); for (const s of [-1, 1]) eye(c, q.x + Math.cos(m) * r * .66 - Math.sin(m) * s * e * 1.05, q.y + Math.sin(m) * r * .66 + Math.cos(m) * s * e * 1.05, e, { x: 0, y: -.6 }); } };
  const put = q => { if (!good()) return false; const z = Z(); q.uv = [(q.x - z.x) / z.w, (q.y - z.y) / z.h]; q.hx = q.sx = q.x; q.hy = q.sy = q.y; return true; }, rip = q => { const c = tear(N.indexOf(q)); if (c) lay(c); };
  // While a corner is off, the triangle is that triangle: nobody moves its dots, with a finger or with the keys. Touching one tears it.
  const still = on => { for (const p of N) p.fixed = on; S.opts.move = !on; S.on.tap = on ? rip : undefined; };
  S.on.drop = q => { if (dist(q, q.spot()) < 2) return rip(q); /* picked up and put down again, with the keys */ if (!put(q)) g.sound.no(); }; g.say('tear off the corners. put them round the dot.');
  function tear(i) { if (st.busy || st.off.some(q => q.i === i)) return null; const C = S.carry; if (C) { S.carry = null; if (!put(C)) { C.x = C.hx; C.y = C.hy; } } /* the keys were holding one of them */ const q = { i, ...wedge(i), r: reach(), v: null }; if (!st.off.length) { const A = angles().sort(); st.same = st.done.some(D => D.A.every((a, j) => Math.abs(a - A[j]) < .035)); st.A = A; st.P = N.map(p => ({ x: p.x, y: p.y })); still(true); } st.off.push(q); g.sound.snip(); return q; }
  function lay(q) { // down on the line, next to the last one
    const d = dot(), a = TAU / 2 + st.off.filter(o => o.v).reduce((s, o) => s + o.w, 0); q.v = { x: d.x, y: d.y, a: q.a + (((a - q.a) % TAU + TAU * 1.5) % TAU - TAU / 2) }; g.sound.note(st.off.indexOf(q) * 2, .3); if (st.off.filter(o => o.v).length < 3) return; st.busy = true;
    g.after(.6, () => { g.sound.chord([0, 2, 4], .08); g.sparks(d.x, d.y, 20); const fresh = !st.same; if (fresh) st.done.push({ A: st.A, P: st.P, t: g.t }); const last = fresh && st.done.length === 3; if (last) g.win({ say: 'whatever triangle it is: half a turn.', words: ['angle'] }); else if (!g.scene.won) g.say(!fresh ? 'half a turn. but that was the same triangle.' : st.done.length === 1 ? 'they fill exactly half a turn.' : 'half a turn again.'); });
    g.after(3.4, () => { st.off.forEach(o => { o.back = true; }); g.sound.whoosh(.2); g.after(.6, () => { st.off = []; st.busy = false; still(false); if (!g.scene.won) g.say('pull its dots. make a very different one.'); }); });
  }
  const over = p => { if (st.busy) return -1; for (let i = 0; i < 3; i++) { if (st.off.some(q => q.i === i)) continue; const w = wedge(i), d = dist(p, w), a = ((Math.atan2(p.y - w.y, p.x - w.x) - w.a) % TAU + TAU) % TAU; if (d > 30 && d < Math.max(reach(), 90) + 12 && (a < w.w + .15 || a > TAU - .15)) return i; } return -1; };
  return {
    st, down(p) { if (st.busy) return true; const n = S.hitNode(p), j = N.indexOf(n), i = n && !st.off.length ? -1 : n && !st.off.some(q => q.i === j) ? j : over(p); /* once one corner is off, a dot is a handle for its own */ if (i < 0) return st.off.length > 0; const q = tear(i); st.hold = { q, p, dx: q.x - p.x, dy: q.y - p.y }; return true; },
    move(p) { const H = st.hold; if (!H) return st.off.length > 0; if (dist(p, H.p) > 14) H.moved = true; H.q.x = p.x + H.dx; H.q.y = p.y + H.dy; return true; },
    up() { const H = st.hold; st.hold = null; if (!H) return st.off.length > 0; lay(H.q); return true; },
    lost() { const H = st.hold; st.hold = null; if (!H) return st.off.length > 0; st.off = st.off.filter(q => q !== H.q); if (!st.off.length) still(false); return true; }, // the corner was never torn off
    resize() { // the window is another one, and so is the triangle. What is off already belonged to the old one
      if (!st.off.length) return; if (st.busy) { const d = dot(); for (const q of st.off) if (q.v) { q.x = q.v.x = d.x; q.y = q.v.y = d.y; } return; } st.off = []; st.hold = null; still(false); if (!g.scene.won) g.say('that moved the triangle. tear its corners off again.');
    },
    update(dt) { const f = 1 - Math.exp(-dt * 11), F = f; for (const q of st.off) { const to = q.back ? wedge(q.i) : q.v; if (!to || st.hold?.q === q) continue; let da = to.a - q.a; if (q.back) da = ((da % TAU) + TAU * 1.5) % TAU - TAU / 2; q.x += (to.x - q.x) * F; q.y += (to.y - q.y) * F; q.a += da * F; } const bad = N.some(p => p.held) && !good(); N.forEach(p => { p.mood = bad ? 'dizzy' : 'calm'; }); },
    under(c) {
      const d = dot(), r = reach(), wide = g.tall ? g.hw * .8 : g.hw * .4; rope(c, [{ x: d.x - wide, y: d.y }, { x: d.x + wide, y: d.y }], { color: PAPER, w: 8, seed: 2 }); c.setLineDash([3, 14]); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = '#7fd6ca'; c.beginPath(); c.arc(d.x, d.y, R + 14, TAU / 2, TAU); c.stroke(); c.setLineDash([]);
      print(c, path(N), { fill: PAPER, lw: 5, off: 0 }); for (let i = 0; i < 3; i++) if (!st.off.some(q => q.i === i)) piece(c, wedge(i), r, { fill: COL[i], eyes: true }); else { const w = wedge(i), k = st.off.find(q => q.i === i).r; piece(c, w, k * 1.02, { fill: pal.ground, line: pal.ground }); }
      for (let i = 0; i < 3; i++) { const x = d.x + (i - 1) * (g.tall ? 150 : 140), y = g.tall ? g.hh * .84 : g.hh * .66, D = st.done[i]; slot(c, x, y, 54, i + 4); if (!D) { text(c, '?', x, y + 2, 38, { color: '#5cc4b7', weight: 800 }); continue; } const m = middle(D.P), k = 40 / Math.max(...D.P.map(p => dist(p, m))) * ease.back(clamp((g.t - D.t) * 2.5)); print(c, path(D.P.map(p => ({ x: x + (p.x - m.x) * k, y: y + (p.y - m.y) * k }))), { fill: PAPER, lw: 3.5, off: 0 }); }
      print(c, blob(d.x, d.y + 1, 11, { n: 12 }), { fill: INK, line: PAPER, lw: 3, off: 0 });
    },
    over(c) { for (const q of st.off) piece(c, q, q.r, { fill: COL[q.i], eyes: true }); },
    hint() {
      if (st.busy) return []; const same = !st.off.length && st.done.some(D => { const A = angles().sort(); return D.A.every((a, j) => Math.abs(a - A[j]) < .035); });
      if (same) { const z = Z(), k = 2, was = N.map(p => ({ x: p.x, y: p.y })); for (const [u, v] of [[-.95, -.8], [.9, -.85], [0, -.2], [.4, -.9], [-.6, -.3]]) { const p = { x: z.x + u * z.w, y: z.y + v * z.h }, Q = [was[0], was[1], p], A = angles(Q).sort(); if (A.every(a => a > .06) && Q.every((a, i) => dist(a, Q[(i + 1) % 3]) > 200) && !st.done.some(D => D.A.every((a, j) => Math.abs(a - A[j]) < .05))) return [{ from: N[k], to: p }]; } }
      const i = [0, 1, 2].find(i => !st.off.some(q => q.i === i)); if (i === undefined) return []; return [{ from: () => { const w = wedge(i), a = w.a + w.w / 2; return { x: w.x + Math.cos(a) * reach() * .66, y: w.y + Math.sin(a) * reach() * .66 }; }, to: dot() }];
    },
  };
};

// ── the world
const icon = (c, F, n, t, s, i = 0) => body(c, F.map(P => P.map(v => turned(v, t * .5 + i, .5 + Math.sin(t * .4) * .3))), n, 0, 0, s, { lw: 5, eyes: false }), CUBE = solid(4, 3), RUFF = (() => { const L = new Leaf(7); L.P.forEach((p, i) => { p[2] = i ? Math.sin(i / 7 * TAU * 2) * .3 : 0; }); for (let k = 0; k < 60; k++) L.relax(5); return L; })();
export default {
  pal, scale: [0, 2, 4, 5, 7, 9], root: 52,
  backdrop(c, F, t) { const s = Math.max(F.w, F.h) * .3; for (const [n, x, y, k, w] of [[3, .1, .8, 1, .02], [4, .92, .12, .9, -.016], [6, .62, 1, .8, .013], [5, .3, 0, .6, -.02]]) { c.fillStyle = pal.shade[n % 2]; c.fill(path(sitting(n, F.x + F.w * x, F.y + F.h * y, s * k * (n === 6 ? .8 : 1), t * w + n))); } },
  face(c, t) { c.save(); c.rotate(Math.sin(t * .5) * .12); [3, 3, 3, 4, 4].reduce((a, n) => { print(c, path(put(n, 0, 0, a, 66)), { fill: HUE[n], lw: 6, off: 0 }); return a + corner(n) / FULL * TAU; }, UP); c.restore(); print(c, blob(0, 0, 25, { seed: 3 }), { fill: INK, line: PAPER, lw: 4, off: 0 }); eye(c, 0, -1, 15, { x: Math.sin(t * .7), y: Math.cos(t * .9) }, t % 4.4 < .13 ? 1 : 0); },
  signs: [
    (c, t) => { let a = UP + t * .1; for (let i = 0; i < 6; i++, a += TAU / 6) print(c, path(put(3, 0, 0, a, 76)), { fill: i % 2 ? '#ffd400' : '#ff5fa2', lw: 6, off: 0 }); },
    (c, t) => icon(c, CUBE, 4, t, 78),
    (c, t) => { const V = RUFF.P.map(p => { const [x, y, z] = turned([p[0], p[2], p[1]], t * .4, .8); return { x: x * 78, y: y * 78, z }; }); for (const q of RUFF.T.map(q => ({ q, z: q.reduce((s, i) => s + V[i].z, 0) })).sort((a, b) => a.z - b.z)) { const [a, b, d] = q.q.map(i => V[i]); print(c, path([a, b, d]), { fill: (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) > 0 ? '#ffd400' : '#ff5fa2', lw: 5, off: 0 }); } },
    (c, t) => { const f = clamp(Math.sin(t) * 1.4 + .3) * 16, P = [{ x: -70, y: 48 }, { x: 72, y: 44 }, { x: -8, y: -68 }]; print(c, path(P), { fill: PAPER, lw: 6, off: 0 }); P.forEach((p, i) => { const [a, b] = [P[(i + 1) % 3], P[(i + 2) % 3]], q = (z, k) => ({ x: p.x + (z.x - p.x) * k, y: p.y + (z.y - p.y) * k }), L = Math.hypot(p.x, p.y), dx = p.x / L * f, dy = p.y / L * f; print(c, path([p, q(a, .36), q(b, .36)].map(v => ({ x: v.x + dx, y: v.y + dy }))), { fill: ['#ffd400', '#ff5fa2', '#ff7a3d'][i], lw: 5, off: 0 }); }); },
  ],
  words: [
    { id: 'tiling', say: 'a floor without a gap, as far as you like.', ground: '#ffd400', mini(c, t) { const F = MINI[Math.floor(t / 2.6) % 3], age = t % 2.6 * 2.2; c.save(); c.beginPath(); c.arc(0, 0, 74, 0, TAU); c.clip(); F.L.forEach(({ P, d }, i) => { const q = clamp(age - d); if (q > 0) { const m = middle(P.map(([x, y]) => ({ x, y }))); print(c, path(P.map(([x, y]) => ({ x: lerp(m.x, x, q) * 34, y: lerp(m.y, y, q) * 34 }))), { fill: ['#12a594', '#ff5fa2', '#fffdf6'][i % 3], lw: 3.4, off: 0 }); } }); c.restore(); } },
    { id: 'solid', say: 'equal tiles, equal corners, and shut. there are five.', ground: '#ff5fa2', mini(c, t) { const i = Math.floor(t / 2) % 5, { n } = SOLIDS[i], F = ALL[i], w = Math.max(...F.flat().map(p => Math.hypot(...p))), f = ease.back(clamp(t % 2 * 4)); c.save(); c.scale(f, f); body(c, F.map(P => P.map(v => turned(v, t * .9, .5))), n, 0, 0, 64 / w, { lw: 4, eyes: false }); c.restore(); } },
    { id: 'hyperbolic', say: 'more room round every dot than paper has. lettuce grows like that.', ground: '#9be28a', mini(c, t) { const V = RUFF.P.map(p => { const [x, y, z] = turned([p[0], p[2], p[1]], t * .7, .8); return { x: x * 64, y: y * 64, z }; }); for (const { q } of RUFF.T.map(q => ({ q, z: q.reduce((s, i) => s + V[i].z, 0) })).sort((a, b) => a.z - b.z)) { const [a, b, d] = q.map(i => V[i]); print(c, path([a, b, d]), { fill: (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) > 0 ? '#2f9e57' : '#fffdf6', lw: 4, off: 0 }); } } },
    { id: 'angle', say: 'how much of a turn a corner takes.', ground: '#ff7a3d', mini(c, t) { const w = (.08 + .3 * (1 + Math.sin(t)) / 2) * TAU, a = -w / 2 - .3; c.fillStyle = '#ffd400'; c.beginPath(); c.moveTo(-34, 14); c.arc(-34, 14, 52, a, a + w); c.closePath(); c.fill(); for (const q of [a, a + w]) rope(c, [{ x: -34, y: 14 }, { x: -34 + Math.cos(q) * 92, y: 14 + Math.sin(q) * 92 }], { w: 8, seed: 2 }); print(c, blob(-34, 14, 11, { n: 12 }), { fill: INK, lw: 3, off: 0 }); } },
  ],
  rooms: [around, folded, ruffled, torn],
};
const MINI = [3, 4, 6].map(n => ({ n, L: floor(n, 3.2) })), ALL = SOLIDS.map(({ n, k }) => solid(n, k));
