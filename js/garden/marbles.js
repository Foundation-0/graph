// Marbles. One of them goes where it likes. Many of them always make the same hill, because more ways lead to the middle.
import { TAU, clamp, dist, ease, lerp } from '../util.js';
import { INK, PAPER, blob, eye, print, rope, text } from '../ink.js';
import { falls, odd, triangle } from './ways-maths.js';

const pal = { ground: '#7a4fd3', shade: ['#6f45c6', '#8961de'], hues: ['#ffd400', '#7fe7ff', '#ff6f9f', '#a8ef7f', '#fffdf6'] }, SOFT = '#b79bf0', NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const marble = (c, x, y, r, i, { eyes = true, t = 0 } = {}) => { print(c, blob(x, y, r, { seed: i, n: 12, amp: .01 }), { fill: pal.hues[i % 5], lw: Math.min(4, r * .22), off: 0 }); if (eyes) for (const q of [-1, 1]) eye(c, x + q * r * .36, y - r * .08, r * .29, { x: Math.sin(t * 3 + i), y: .8 }); };
const nail = (c, x, y, s = 1) => { print(c, blob(x, y, 11 * s, { n: 12, seed: 3 }), { fill: PAPER, lw: 4 * s, off: 0 }); };
// A board: nails in a triangle, and boxes underneath. Nail (j, i): row j, i-th from the left. The boxes are the row after the last one.
const board = (n, { x, y, w, h, deep }) => { const c = w / (n + 1), v = Math.min(h / n, c * 1.1); return { n, c, v, x, y, deep, at: (j, i) => ({ x: x + (i - j / 2) * c, y: y + j * v }), floor: y + n * v + deep }; };
const lip = B => B.at(B.n, 0).y - B.v * .28; // where the boxes begin
const boxes = (c, B, o = {}) => { const top = lip(B); for (let i = 0; i <= B.n; i++) { const { x } = B.at(B.n, i); const P = new Path2D(); P.roundRect(x - B.c * .47, top, B.c * .94, B.floor - top, [6, 6, 22, 22]); c.fillStyle = o.on === i ? pal.shade[1] : pal.shade[0]; c.fill(P); } for (let i = 0; i <= B.n + 1; i++) { const x = B.at(B.n, 0).x + (i - .5) * B.c; rope(c, [{ x, y: top }, { x, y: B.floor }], { color: PAPER, w: 7, seed: i, amp: .4 }); } rope(c, [{ x: B.at(B.n, 0).x - B.c * .5, y: B.floor }, { x: B.at(B.n, B.n).x + B.c * .5, y: B.floor }], { color: PAPER, w: 8, seed: 9, amp: .4 }); };

// ── 1. pour
const heap = g => {
  const S = g.newStage({ move: false }), N = 4, MANY = 80, FULL = 240, st = { flag: null, fly: [], in: Array.from({ length: N + 1 }, () => []), n: 0, pour: false, next: 0, done: false, at: new Map() };
  const G = () => g.tall ? board(N, { x: 0, y: -g.hh * .72, w: g.hw * 1.9, h: g.hh * .72, deep: g.hh * .86 }) : board(N, { x: 0, y: -g.hh * .74, w: Math.min(g.hw * 1.7, 820), h: g.hh * .78, deep: g.hh * .86 }), // Marbles are as large as they can be, as long as the fullest box still has room for one more. When it has not, all of them shrink, and more of them lie side by side.
  pack = (B = G()) => { const most = Math.max(...st.in.map(b => b.length)) + 1, big = Math.min(B.c * .94 / 9, B.deep / 17), high = B.floor - lip(B) - 12; for (let per = Math.floor(B.c * .88 / (big * 2)); ; per++) { const r = Math.min(big, B.c * .94 / (per * 2.05 + .75)); if (r * (2 + (Math.ceil(most / per) - 1) * 1.8) <= high) return { r, per }; } }, size = () => pack().r,
  seat = (i, k, B = G(), { r, per } = pack(B)) => { const row = Math.floor(k / per), x = B.at(N, i).x; return { x: x + ((k % per) - (per - 1) / 2) * r * 2.05 + (row % 2 ? r * .4 : -r * .4), y: B.floor - r - 4 - row * r * 1.8 }; };
  const slots = Array.from({ length: N + 1 }, (_, i) => S.node({ x: 0, y: 0, r: 40, fixed: true, slot: i, label: `box ${i + 1}`, note: i * 2 })); S.on.drawNode = () => true; g.say('where will most of the marbles land? touch a box.');
  const plant = i => { if (st.flag !== null) return; st.flag = i; g.sound.pop(i); g.sparks(slots[i].x, slots[i].y, 8); g.after(.5, () => g.say('now pour. hold on for a while.')); }, drop = () => { if (st.n >= (st.done ? st.won + 40 : FULL)) return; st.n++; st.fly.push({ i: st.n, way: Array.from({ length: N }, () => Math.random() < .5 ? 0 : 1), f: 0, s: Math.random() }); }; // it really is chance
  const DOWN = N + 1.4, where = m => { // from nail to nail, one a beat. The last way, from the last nail to its place in the box, takes a little longer
    const B = G(), r = size(), j = Math.min(N, Math.floor(m.f)), f = m.f - j, i = m.way.slice(0, j).reduce((a, b) => a + b, 0), a = B.at(j, i); if (j === N) { const e = seat(i, st.in[i].length), q = f / (DOWN - N); return { x: lerp(a.x, e.x, q), y: lerp(a.y - r, e.y, q * q) }; }
    const b = B.at(j + 1, i + m.way[j]); return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f * f) - Math.sin(f * Math.PI) * B.v * .22 - r };
  };
  S.on.tap = n => st.flag === null ? plant(n.slot) : (() => { for (let i = 0; i < 8; i++) g.after(i * .09, drop); })();
  const slide = k => { const B = G(), how = pack(B); st.r ??= how.r; st.r += (how.r - st.r) * k; st.in.forEach((L, i) => L.forEach((id, q) => { const a = st.at.get(id), b = seat(i, q, B, how); a.x += (b.x - a.x) * k; a.y += (b.y - a.y) * k; })); }; // k of the way to where they belong
  function landed(m, i) { st.at.set(m.i, seat(i, st.in[i].length)); st.in[i].push(m.i); if (m.i % 3 === 0) g.sound.note(i * 2 + (m.i % 2), .1, 0, .3); const all = st.in.reduce((s, b) => s + b.length, 0), H = st.in.map(b => b.length), top = H.indexOf(Math.max(...H)); if (!g.scene.won && all === 30) g.say('keep pouring.'); if (st.done || all < MANY) return; const hill = H.every((h, i) => i === 2 || h < H[2]); /* highest means higher than each of the others. As high as another one is not enough */
    if (!hill && all < FULL) return; /* chance may take a little longer. But when the boxes are full it is over, whatever the heap looks like: that is chance as well */ st.done = true; st.won = st.n; g.win({ say: !hill ? 'no hill this time. that can happen, but hardly ever does.' : st.flag === top ? 'a hill in the middle, just as you said.' : 'a hill in the middle. not a single marble planned that.', words: ['chance'] }); }
  return {
    st, where, seat, size, box: i => { const B = G(), { x } = B.at(N, i); return { left: x - B.c / 2, right: x + B.c / 2, top: lip(B), floor: B.floor }; }, down(p) { if (st.flag === null) { const B = G(), i = Math.round((p.x - B.at(N, 0).x) / B.c); if (i >= 0 && i <= N && p.y > B.at(N, 0).y - B.v * .4) plant(i); return true; } st.pour = true; st.next = 0; return true; }, move: () => true, up() { st.pour = false; return true; },
    update(dt) {
      const B = G(); slots.forEach((n, i) => { const p = B.at(N, i); n.x = n.hx = p.x; n.y = n.hy = (p.y + B.floor) / 2; }); if (st.pour && (st.next -= dt) <= 0) { st.next = .085; drop(); }
      for (const m of st.fly) { m.f += dt * 4.6; if (m.f >= DOWN) { m.gone = true; landed(m, m.way.reduce((a, b) => a + b, 0)); } } st.fly = st.fly.filter(m => !m.gone);
      slide(1 - Math.exp(-dt * 9)); // they move closer together, nobody jumps
    },
    resize() { slide(1); }, // on a turned screen the boxes are somewhere else at once, and so is what lies in them
    under(c, t) {
      const B = G(), r = st.r ?? size(); boxes(c, B, { on: st.flag }); for (let j = 0; j < N; j++) for (let i = 0; i <= j; i++) { const p = B.at(j, i); nail(c, p.x, p.y + 10); }
      st.in.forEach(L => L.forEach((k, q) => { const p = st.at.get(k); marble(c, p.x, p.y, r, k, { eyes: q === L.length - 1, t }); })); if (st.flag !== null) { const p = B.at(N, st.flag), y = B.floor - 6; rope(c, [{ x: p.x + B.c * .34, y }, { x: p.x + B.c * .34, y: y - 120 }], { color: PAPER, w: 6, seed: 4 }); const P = new Path2D(), x = p.x + B.c * .34, w = Math.sin(t * 3) * 5; P.moveTo(x, y - 122); P.quadraticCurveTo(x - 24, y - 130 + w, x - 48, y - 108 + w); P.quadraticCurveTo(x - 24, y - 96 + w, x, y - 82); P.closePath(); print(c, P, { fill: '#e8443a', lw: 4, off: 0 }); }
      const T = B.at(0, 0); print(c, (() => { const P = new Path2D(); P.moveTo(T.x - 62, T.y - 96); P.lineTo(T.x + 62, T.y - 96); P.lineTo(T.x + 17, T.y - 44); P.lineTo(T.x - 17, T.y - 44); P.closePath(); return P; })(), { fill: '#ff6f9f', lw: 5, off: 0 }); // the funnel
      for (const m of st.fly) { const p = where(m); marble(c, p.x, p.y, r * 1.15, m.i, { t }); }
    },
    hint() { if (st.done) return []; if (st.flag === null) return [{ from: slots[2] }]; const B = G(); return [{ from: B.at(1, 0), hold: true }]; },
  };
};

// ── 2. every way there is
const walked = g => {
  const N = 3, S = g.newStage({ move: false }), st = { way: [], got: new Map(), f: 1, from: null, wait: 0, again: null }, G = () => g.tall ? board(N, { x: 0, y: -g.hh * .82, w: g.hw * 1.84, h: g.hh * .74, deep: g.hh * .9 }) : board(N, { x: 0, y: -g.hh * .8, w: Math.min(g.hw * 1.6, 760), h: g.hh * .8, deep: g.hh * .86 }), key = w => w.join(''), sum = w => w.reduce((a, b) => a + b, 0);
  const P = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= j; i++) P.push(S.node({ x: 0, y: 0, r: 34, fixed: true, j, i, note: j * 2 + i, label: j < N ? 'nail' : 'box' })); S.on.drawNode = () => true; const here = () => ({ j: st.way.length, i: sum(st.way) }), node = (j, i) => P.find(n => n.j === j && n.i === i), next = n => { const h = here(); return !st.wait && n?.j === h.j + 1 && (n.i === h.i || n.i === h.i + 1); };
  function step(n) { const h = here(); st.from = node(h.j, h.i); st.way.push(n.i - h.i); st.f = 0; g.sound.note(n.j * 2 + n.i, .25); if (n.j < N) return; st.wait = 1; const k = key(st.way), fresh = !st.got.has(k); g.after(.35, () => { if (fresh) st.got.set(k, g.t); else st.again = { k, t: g.t }; const box = node(N, n.i), all = st.got.size === 2 ** N; g.sparks(box.x, box.y, fresh ? 12 : 3); if (all && fresh) g.win({ say: 'eight ways. three to each box inside, one to each edge.' }); else if (!g.scene.won) g.say(!fresh ? 'you know that way.' : st.got.size === 1 ? 'one way down. are there others?' : st.got.size === 7 ? 'one is still missing.' : ''); }); g.after(1, () => { st.way = []; st.wait = 0; st.f = 1; st.from = null; }); }
  S.on.tap = n => { if (next(n)) step(n); else if (!st.wait) { g.sound.no(); S.shake(n); } }; g.say('a marble. to the left, or to the right?');
  return {
    down(p) { const B = G(), h = here(); if (st.wait) return true; if (h.j === N - 1) { const i = Math.round((p.x - B.at(N, 0).x) / B.c), n = node(N, i); if (p.y > B.at(N, 0).y - B.v * .45 && next(n)) { step(n); return true; } } return false; },
    move(p) { const Q = S.press, n = Q && S.hitNode(p); if (Q?.moved && next(n)) step(n); return false; }, // or run a finger down the board
    update(dt) { const B = G(); for (const n of P) { const p = B.at(n.j, n.i); n.x = n.hx = p.x; n.y = n.hy = p.y; } st.f = Math.min(1, st.f + dt * 4.5); },
    under(c, t) {
      const B = G(); boxes(c, B); const h = here(); for (let j = 1; j <= N; j++) for (let i = 0; i <= j; i++) for (const d of [0, 1]) { if (i - d < 0 || i - d > j - 1) continue; rope(c, [node(j - 1, i - d), node(j, i)], { color: SOFT, w: 4, line: null, edge: 0, dash: [2, 12] }); }
      const L = [node(0, 0)]; st.way.forEach((_, q) => L.push(node(q + 1, sum(st.way.slice(0, q + 1))))); if (L.length > 1) rope(c, L, { color: pal.hues[0], w: 10, seed: 3 }); for (const n of P) if (n.j < N) nail(c, n.x, n.y, next(n) ? 1.25 + Math.sin(t * 5) * .12 : 1); else if (next(n)) { c.strokeStyle = PAPER; c.lineWidth = 5; c.lineCap = 'round'; const y = n.y - 4 + Math.sin(t * 5) * 5; c.beginPath(); c.moveTo(n.x - 13, y - 8); c.lineTo(n.x, y + 6); c.lineTo(n.x + 13, y - 8); c.stroke(); }
      const seen = {}, rowH = Math.min((B.deep + B.v * .1) / 3.1, 96), wide = B.c * .74; for (const [k, t0] of st.got) { const w = [...k].map(Number), i = sum(w), q = seen[i] = (seen[i] ?? 0) + 1, n = node(N, i), y = B.floor - (q - .5) * rowH - 3, f = ease.back(clamp((g.t - t0) * 3)), hop = st.again?.k === k ? Math.abs(Math.sin((g.t - st.again.t) * 9)) * 13 * clamp(1 - (g.t - st.again.t)) : 0, bx = wide * f, bh = rowH * .84 * f; const Q = new Path2D(); Q.roundRect(n.x - bx / 2, y - bh / 2 - hop, bx, bh, 14); print(c, Q, { fill: ['#ffd400', '#7fe7ff', '#ff6f9f'][q - 1], lw: 4, off: 0 }); const pt = m => { const s = sum(w.slice(0, m)); return { x: n.x + (s - m / 2 - (i - N / 2) * m / N * .0) * bx * .22 - (i - N / 2) * bx * .11, y: y - hop + (m / N - .5) * bh * .66 }; }; rope(c, [0, 1, 2, 3].map(pt), { color: PAPER, w: 7 * f, edge: 3, seed: q }); } // the ways pile up like the marbles did
    },
    over(c, t) { const a = st.from, h = here(), b = node(h.j, h.i), f = st.f, p = a ? { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) - Math.sin(f * Math.PI) * 26 } : { x: b.x, y: b.y - Math.abs(Math.sin(t * 3)) * 7 }; if (!(st.wait && f >= 1 && st.got.has(key(st.way)) && g.t - (st.got.get(key(st.way)) ?? 0) > .1)) marble(c, p.x, p.y - 24, 23, 0, { t }); },
    hint() { if (st.wait) return []; const w = falls(N).find(w => !st.got.has(key(w)) && st.way.every((x, i) => x === w[i])) ?? null, h = here(); if (st.got.size === 8) return []; return [{ from: node(h.j + 1, h.i + (w ? w[h.j] : 0)) }]; },
  };
};

// ── 3. count without walking, and then look at the odd ones
const poured = g => {
  const ROWS = 8, S = g.newStage({ move: false }), T = triangle(ROWS), st = { on: new Map(), paint: new Map(), phase: 'add', out: 0, no: null }, FAR = 64, D = odd(FAR), B = () => { const c = g.tall ? Math.min(g.hw * 1.96 / ROWS, g.hh * 1.6 / (ROWS * .92)) : Math.min(g.hh * 1.98 / (ROWS * .88), g.hw * 1.7 / ROWS), v = c * .88; return { c, v, at: (j, i) => ({ x: (i - j / 2) * c, y: (j - (ROWS - 1) / 2) * v - (g.tall ? g.hh * .08 : 0) }) }; };
  const N = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i <= j; i++) { const n = S.node({ x: 0, y: 0, r: 34, fixed: true, j, i, note: j + i, label: 'cell' }); N.push(n); if (j < 2 || i === 0 || i === j) st.on.set(n, j < 5 ? -9 : 1e9); } S.on.drawNode = () => true; const cell = (j, i) => N[j * (j + 1) / 2 + i], is = n => st.on.has(n) && st.on.get(n) <= g.t, mine = n => n.j < 5; g.say('every way comes from one of the two above. so add them.');
  function add(n, quiet) { if (st.on.has(n) && st.on.get(n) < 1e8) return; if (![0, 1].every(d => is(cell(n.j - 1, n.i - d)))) { g.sound.no(); if (!quiet) g.say('first the two above it.'); return; } st.on.set(n, g.t + .3); g.sound.note(n.j + n.i, .2); g.sound.note(n.j + n.i + 2, .14, .28); if (!quiet && !g.scene.won && n.j === 2) g.say('one and one: two ways lead here.'); if (N.filter(mine).every(n => st.on.has(n)) && st.phase === 'add') { st.phase = 'run'; g.after(.9, () => { g.say('and so on.'); for (const m of N) if (!mine(m)) g.after((m.j - 5) * .5 + m.i * .05, () => { st.on.set(m, g.t); g.sound.note(m.j + m.i, .09); }); g.after(2.2, () => { st.phase = 'paint'; g.say('now paint all the odd numbers. just wipe over them.'); }); }); } }
  const paint = n => { if (st.paint.has(n)) return; if (T[n.j][n.i] % 2) { st.paint.set(n, g.t); g.sound.note(st.paint.size % 12, .16); if (N.every(n => st.paint.has(n) || T[n.j][n.i] % 2 === 0)) finish(); } else if (st.no?.n !== n) { st.no = { n, t: g.t }; g.sound.tick(); } };
  function finish() { st.phase = 'look'; g.sound.chord([0, 2, 4, 7], .08); g.say('and now from further away.'); g.after(1.3, () => { g.sound.whoosh(.5); g.tween(st, { out: 1 }, 3, ease.inOut).then(() => g.win({ say: 'triangles in triangles. nobody drew them, you only added.', words: ['pascal'] })); }); }
  const touch = (p, all) => { const { c } = B(), n = N.map(n => ({ n, d: dist(p, n) })).sort((a, b) => a.d - b.d)[0]; if (!n || n.d > c * .56) return; if (st.phase === 'paint') paint(n.n); else if (st.phase === 'add' && all && mine(n.n)) add(n.n); }; S.on.tap = n => st.phase === 'paint' ? paint(n) : st.phase === 'add' && mine(n) ? add(n) : null;
  return {
    down(p) { st.wipe = true; touch(p, true); return true; }, move(p) { if (st.wipe) touch(p); return true; }, up() { st.wipe = false; st.no = null; return true; },
    update() { const b = B(); for (const n of N) { const p = b.at(n.j, n.i); n.x = n.hx = p.x; n.y = n.hy = p.y; } },
    under(c, t) {
      const b = B(), z = st.out, K = lerp(1, ROWS / FAR, z), top = b.at(0, 0); c.save(); c.translate(top.x, lerp(top.y, top.y - b.v * .3, z)); c.scale(K, K); c.translate(-top.x, -top.y);
      if (z > 0) { c.fillStyle = pal.hues[0]; const q = b.c * .5; for (let j = ROWS; j < FAR; j++) { if (j * K > ROWS * 1.4) break; c.beginPath(); for (let i = 0; i <= j; i++) if (D[j][i]) { const p = b.at(j, i); c.moveTo(p.x, p.y - q); c.lineTo(p.x + q, p.y + q * .76); c.lineTo(p.x - q, p.y + q * .76); } c.fill(); } }
      for (const n of N) {
        const on = is(n), pt = st.paint.get(n), f = on ? ease.back(clamp((g.t - st.on.get(n)) * 4)) : 0, val = T[n.j][n.i], ready = st.phase === 'add' && mine(n) && !st.on.has(n) && [0, 1].every(d => is(cell(n.j - 1, n.i - d))), no = st.no?.n === n ? Math.sin((g.t - st.no.t) * 40) * 6 * clamp(1 - (g.t - st.no.t) * 3) : 0, late = !mine(n) && !on; if (late) { print(c, blob(n.x, n.y, b.c * .44, { seed: n.j * 9 + n.i, n: 16, amp: .01 }), { fill: pal.shade[0], line: pal.shade[0], lw: 4, off: 0 }); continue; }
        print(c, blob(n.x + no, n.y, b.c * .44 * (ready ? 1 + Math.sin(t * 5) * .04 : 1), { seed: n.j * 9 + n.i, n: 16, amp: .01 }), { fill: pt ? pal.hues[0] : on ? PAPER : ready ? SOFT : pal.shade[0], lw: 4.5, off: 0 }); if (z < .6) { if (on) text(c, val, n.x + no, n.y + 1, b.c * (val > 9 ? .38 : .46) * (.4 + .6 * f), { weight: 800 }); else text(c, '?', n.x, n.y + 1, b.c * .36, { color: ready ? INK : SOFT, weight: 800 }); }
        if (st.on.get(n) > g.t && st.on.get(n) < 1e8) { const q = clamp(1 - (st.on.get(n) - g.t) / .3); for (const d of [0, 1]) { const a = cell(n.j - 1, n.i - d); text(c, T[a.j][a.i], lerp(a.x, n.x, ease.in(q)), lerp(a.y, n.y, ease.in(q)), b.c * .4, { weight: 800, color: '#ffd400', outline: INK }); } } // the two above come down
      }
      c.restore();
    },
    hint() { if (st.phase === 'add') { const n = N.find(n => mine(n) && !st.on.has(n)); return n ? [{ from: n }] : []; } if (st.phase !== 'paint') return []; const L = N.filter(n => !st.paint.has(n) && T[n.j][n.i] % 2), a = L[0]; if (!a) return []; const row = L.filter(n => n.j === a.j && N.slice(N.indexOf(a), N.indexOf(n)).every(m => T[m.j][m.i] % 2)); return [row.length > 1 ? { from: a, to: row.at(-1) } : { from: a }]; },
  };
};

// ── the world
const SIERP = odd(16), tri = (c, x, y, s, n, rows = SIERP) => { const q = s / n; for (let j = 0; j < n; j++) for (let i = 0; i <= j; i++) if (rows[j][i]) { const X = x + (i - j / 2) * q, Y = y + (j - (n - 1) / 2) * q * .88; c.moveTo(X, Y - q * .5); c.lineTo(X + q * .5, Y + q * .4); c.lineTo(X - q * .5, Y + q * .4); c.closePath(); } };
export default {
  pal, scale: [0, 2, 4, 7, 9], root: 55,
  backdrop(c, F, t) { const s = Math.max(F.w, F.h) * .55; for (const [x, y, k, q] of [[.1, .75, 1, 0], [.95, .2, .8, 1]]) { c.fillStyle = pal.shade[q]; c.beginPath(); tri(c, F.x + F.w * x + Math.sin(t * .15 + q) * 8, F.y + F.h * y, s * k, 8); c.fill(); } },
  face(c, t) { const H = [1, 2, 3, 2, 1]; H.forEach((h, i) => { for (let j = 0; j < h; j++) marble(c, (i - 2) * 31, 52 - j * 29, 15, i * 3 + j, { eyes: false }); }); const f = t * .9 % 1; marble(c, Math.sin(Math.floor(t * .9) * 2.4) * 18 * f, lerp(-92, -44, f * f), 14, 2, { t }); eye(c, 0, -6, 14, { x: Math.sin(t * .7), y: Math.cos(t * .9) }, t % 4.3 < .13 ? 1 : 0); },
  signs: [
    (c, t) => marble(c, 0, 0, 50, 1, { t }),
    (c, t) => { const w = falls(3)[Math.floor(t / 1.3) % 8], P = [{ x: 0, y: -60 }]; w.forEach((d, i) => P.push({ x: P[i].x + (d ? 20 : -20), y: -60 + (i + 1) * 40 })); for (let j = 0; j < 4; j++) for (let i = 0; i <= j; i++) nail(c, (i - j / 2) * 40, -60 + j * 40, .85); rope(c, P, { color: '#ffd400', w: 9, seed: 2 }); marble(c, P[3].x, P[3].y, 13, 2, { eyes: false }); },
    c => { c.fillStyle = '#ffd400'; c.strokeStyle = INK; c.lineWidth = 9; c.lineJoin = 'round'; c.beginPath(); tri(c, 0, 4, 140, 8); c.stroke(); c.fill(); },
  ],
  words: [
    { id: 'chance', say: 'nobody knows where one goes. everybody knows the heap.', ground: '#ff6f9f', mini(c, t) { const k = Math.floor(t * 2.4) % 22; let n = 0; const H = [0, 0, 0, 0, 0], L = [2, 1, 3, 2, 2, 1, 3, 0, 2, 1, 3, 4, 2, 1, 3, 2]; for (const i of L) if (n++ < k) marble(c, (i - 2) * 28, 56 - H[i]++ * 25, 12.5, n, { eyes: false }); if (k < L.length) { const f = t * 2.4 % 1; marble(c, (L[k] - 2) * 28 * f, lerp(-66, 56 - H[L[k]] * 25, f * f), 12.5, k + 1, { t }); } } },
    { id: 'pascal', say: 'each number is the two above it, together.', ground: '#ffd400', mini(c, t) { const T = triangle(5), n = Math.min(5, 1 + Math.floor(t % 4 / .6)); for (let j = 0; j < n; j++) for (let i = 0; i <= j; i++) { const x = (i - j / 2) * 30, y = (j - 2) * 27; print(c, blob(x, y, 13, { n: 12, seed: j * 5 + i }), { fill: T[j][i] % 2 ? '#b79bf0' : PAPER, lw: 3, off: 0 }); text(c, T[j][i], x, y + .5, 15, { weight: 800 }); } } },
  ],
  rooms: [heap, walked, poured],
};
