// The first three rooms: idols on strings, passing stones. Every line has a seat at each end; when all the seats round an idol are taken, it gives everything away.
import { TAU, clamp, ease, lerp } from '../util.js';
import { blob, rope, text } from '../ink.js';
import { hero } from '../critter.js';
import { BLOOD, BONE, BRASS, COAL, VERDIGRIS, burst, gouge, teeth } from './cut.js';
import * as M from './sand-maths.js';
import { PAIR, TABLE, WHEEL } from './sand-maths.js';
import { DARK, DIM, DUNE, DUSK, HUE, OLD, crab, grain, idol, maw, seat, sign, stamp } from './sand-props.js';

const bell = g => { const b = document.getElementById('b-nope').getBoundingClientRect(); return [{ from: g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }) }]; };
const STONE = 14, OUT = 18; // a grain, and how far from the idol it sits

// Grains with places to be. auto: whoever is full gives by itself, all at once, breath by breath.
function pile(g, S, { auto = true, breath = .3, hop = .42 } = {}) {
  const P = { all: [], on: {}, hop, breath, rest: 0, auto };
  P.wire = () => { for (const n of S.nodes) if (!n.pit) { n.L = S.around(n); n.deg = n.L.length; n.sit ??= n.L.map(() => null); n.loose ??= []; n.gave ??= 0; n.hot ??= 0; } };
  P.k = n => n.sit.reduce((s, q) => s + !!q, 0) + n.loose.length; P.full = n => !n.pit && P.k(n) >= n.deg; P.air = () => P.all.reduce((s, q) => s + !!q.leg, 0);
  P.at = (n, i) => { const o = S.other(n.L[i], n), a = Math.atan2(o.y - n.y, o.x - n.x), d = n.r + OUT; return { x: n.x + Math.cos(a) * d, y: n.y + Math.sin(a) * d }; };
  P.spot = q => { const n = q.at, i = n.sit.indexOf(q); if (i >= 0) return P.at(n, i); const j = n.loose.indexOf(q), m = n.loose.length; return { x: n.x + (j - (m - 1) / 2) * STONE * 1.7, y: n.y + n.r * .72 }; };
  const sit = (n, q, i = -1) => { q.at = n; q.leg = null; if (i < 0 || n.sit[i]) i = n.sit.findIndex((x, j) => !x && (i < 0 || j >= 0)); if (i >= 0) n.sit[i] = q; else n.loose.push(q); };
  P.sit = sit; P.leave = q => { const n = q.at; if (!n) return; const i = n.sit.indexOf(q); if (i >= 0) n.sit[i] = null; else n.loose.splice(n.loose.indexOf(q), 1); q.at = null; };
  P.fill = (n, k, from) => { for (let i = 0; i < k; i++) { const q = { x: 0, y: 0, r: STONE }; P.all.push(q); sit(n, q); Object.assign(q, from ?? P.spot(q)); } };
  P.clear = L => { for (const n of L) { P.all = P.all.filter(q => q.at !== n && !(q.leg && L.includes(q.leg.from))); n.sit = n.L.map(() => null); n.loose = []; n.gave = 0; } };
  P.drop = (n, from) => { const q = { ...from, r: STONE, at: null, leg: { a: from, to: n, f: 0, t: .5, e: null, from: null } }; P.all.push(q); return q; };
  P.fire = n => { if (!P.full(n)) return false; n.gave++; S.boop(n, 1.5); g.sound.note(n.note ?? S.nodes.indexOf(n), .24, 0, .5); n.L.forEach((e, i) => { const q = n.sit[i]; n.sit[i] = null; q.at = null; q.leg = { a: { x: q.x, y: q.y }, to: S.other(e, n), f: 0, t: P.hop, e, from: n }; }); while (n.loose.length && n.sit.includes(null)) sit(n, n.loose.shift()); P.on.fire?.(n); return true; };
  P.update = dt => {
    for (const q of [...P.all]) {
      if (q.leg) { const L = q.leg; L.f = Math.min(1, L.f + dt / L.t); const i = L.e && !L.to.pit ? L.to.L.indexOf(L.e) : -1, b = L.to.pit ? L.to : i >= 0 ? P.at(L.to, i) : { x: L.to.x, y: L.to.y - L.to.r }, f = L.e ? ease.inOut(L.f) : L.f * L.f; q.x = lerp(L.a.x, b.x, f); q.y = lerp(L.a.y, b.y, f) - (L.e ? Math.sin(f * Math.PI) * 12 : 0);
        if (L.f >= 1) { if (L.to.pit) { P.all.splice(P.all.indexOf(q), 1); P.on.lost?.(L.to, q); } else { sit(L.to, q, i); S.boop(L.to, .5); g.sound.noise(.03, 2600, .07); P.on.land?.(L.to, q); } } }
      else { const p = q.goal ?? (q.at && P.spot(q)); if (p) { const k = 1 - Math.exp(-dt * (q.pull ?? 16)); q.x += (p.x - q.x) * k; q.y += (p.y - q.y) * k; } }
    }
    for (const n of S.nodes) if (!n.pit) n.hot += ((P.full(n) ? 1 : 0) - n.hot) * Math.min(1, dt * 10);
    if (P.air()) P.rest = 0; else P.rest += dt; if (P.auto && P.rest > P.breath) { const L = S.nodes.filter(P.full); if (L.length) { P.rest = 0; L.forEach(P.fire); } else if (P.busy) { P.busy = false; P.on.quiet?.(); } }
  };
  P.seats = (c, n, o) => n.L.forEach((_, i) => { const p = P.at(n, i); seat(c, p.x, p.y, STONE + 1.5, o); });
  P.open = n => { const k = P.k(n); return !k ? .03 : clamp(.24 + .76 * k / Math.max(1, n.deg - 1), 0, P.full(n) ? 1.15 : 1); };
  P.draw = (c, t) => { for (const q of P.all) if (!q.hide) grain(c, q.x, q.y, q.r, { rot: q.leg ? q.leg.f * Math.PI : 0 }); };
  P.look = n => { const q = P.all.find(q => q.leg); return q ?? g.pointer ?? undefined; };
  return P;
}
const LINE = { color: COAL, line: BONE, w: 9 };

// ── one grain, everybody
export function avalanche(g) {
  const S = g.newStage({ move: false, r: 40, edge: LINE, physics: { home: 160, damp: 9 } }), H = M.heap(TABLE.n, TABLE.lines), P = pile(g, S), T = g.tall, G = { chew: 0, sand: 1, told: 0, tries: 0, neck: 0 };
  const N = (T ? [[-.66, -.4], [0, -.62], [.66, -.4], [-.5, .14], [.5, .14], [0, .7]] : [[-.62, -.32], [0, -.56], [.62, -.32], [-.32, .22], [.32, .22], [0, .84]]).map(([u, v], i) => S.node({ u, v, seed: i + 3, note: [3, 5, 4, 1, 2][i], ...(i > 4 && { pit: true, ghost: true, r: 10 }) }));
  TABLE.lines.forEach(([a, b]) => S.edge(N[a], N[b])); P.wire(); TABLE.load.forEach((k, i) => P.fill(N[i], k)); const I = N.slice(0, 5), mouth = () => ({ x: 0, y: -g.hh + 6 }), h = () => I.map(P.k);
  S.on.drawNode = (c, n) => { if (n.pit) return true; P.seats(c, n); idol(c, n.x, n.y, n.r * (1 + n.squash * .5), g.t, { fill: n.lit ? BRASS : VERDIGRIS, open: P.open(n), hot: n.hot, look: P.look(n), seed: n.seed }); return true; };
  P.on.lost = () => { G.chew = 1; g.sound.sweep(190, 90, .1, .16, 'triangle'); };
  P.on.fire = n => { n.lit = true; if (!G.told) { G.told = 1; g.say('full. so it gives one to everybody it knows.'); } };
  P.on.quiet = () => { const k = I.filter(n => n.lit).length; if (k === 5) { g.win({ say: 'one grain. everybody moved.', words: ['avalanche'] }); return; } if (k) { G.tries++; if (G.told > 1 || G.tries > 1) g.say(`one grain moved ${['', 'one', 'two', 'three', 'four'][k]} of five.`); G.told = 2; g.after(.7, () => { if (!P.busy) I.forEach(n => { n.lit = false; }); }); } };
  S.on.tap = n => { if (P.busy) { S.shake(n); return; } I.forEach(x => { x.lit = false; }); P.busy = true; P.drop(n, mouth()); G.neck = 1; G.sand = Math.max(.25, G.sand - .03); g.sound.noise(.4, 3800, .06, 1500); };
  const hint = () => { if (P.busy) return []; const w = M.wakeAll(H, h()); return w ? [{ from: I[w[0]] }] : []; };
  g.say('drop grains. one of them has to move all five.'); g.ghost(hint());
  return { par: 7, hint, update(dt) { P.update(dt); G.chew = Math.max(0, G.chew - dt * 4); G.neck = Math.max(0, G.neck - dt * 2); }, under(c, t) { g.film('glass', 3, (c, t) => glass(g, c, t, G, N[5])); if (G.neck) { const P = new Path2D(), y = -g.hh; for (let i = 0; i < 5; i++) gouge(P, (i - 2) * 3, y - 8, (i - 2) * 9, y + 62 + i * 23 % 40, 2.4); c.fillStyle = OLD; c.fill(P); } maw(c, N[5].hx, N[5].hy, g.tall ? 170 : 178, g.tall ? 70 : 58, t, G.chew); }, over(c, t) { P.draw(c, t); } };
}
function glass(g, c, t, G, pit) {
  const F = g.full, { hw, hh } = g, T = g.tall, W = T ? hw * .985 : hw * .94, ny = -hh + 2, low = hh * (T ? .93 : 1.02);
  const half = k => { const P = new Path2D(); P.moveTo(k * 15, ny - 1); P.bezierCurveTo(k * 30, ny + hh * .16, k * W, ny + hh * .16, k * W, -hh * .12); P.bezierCurveTo(k * W, hh * .62, k * W * .84, low, k * W * .3, low); P.lineTo(0, low); return P; }, funnel = (k, P = new Path2D()) => { P.moveTo(k * 15, ny); P.bezierCurveTo(k * 30, ny - 70, k * W * .7, ny - 50, k * W * .8, uy); return P; }, uy = F.y - 40;
  const B = new Path2D(); B.moveTo(-15, ny); B.bezierCurveTo(-30, ny + hh * .16, -W, ny + hh * .16, -W, -hh * .12); B.bezierCurveTo(-W, hh * .62, -W * .84, low, -W * .3, low); B.lineTo(W * .3, low); B.bezierCurveTo(W * .84, low, W, hh * .62, W, -hh * .12); B.bezierCurveTo(W, ny + hh * .16, 30, ny + hh * .16, 15, ny); B.closePath();
  const U = new Path2D(); U.moveTo(-15, ny); U.bezierCurveTo(-30, ny - 70, -W * .7, ny - 50, -W * .8, uy); U.lineTo(W * .8, uy); U.bezierCurveTo(W * .7, ny - 50, 30, ny - 70, 15, ny); U.closePath();
  c.fillStyle = '#0a1012'; c.fill(U); c.save(); c.clip(U); const sy = ny - 8 - 34 * G.sand, Z = new Path2D(); c.fillStyle = '#5c4505'; c.beginPath(); c.moveTo(-W, sy + 14); c.quadraticCurveTo(0, sy - 16 + 30 * (1 - G.sand), W, sy + 14); c.lineTo(W, ny + 4); c.lineTo(-W, ny + 4); c.fill(); for (let i = 0; i < 40; i++) { const x = (i % 20 - 9.5) * 30 + (i > 19 ? 15 : 0), y = sy + 22 + (i > 19 ? 22 : 0) + Math.abs(x) * .02; gouge(Z, x - 10, y, x + 10, y + 2, 3); } c.fillStyle = COAL; c.fill(Z); c.restore(); // what is still up there
  burst(c, 0, pit.hy, hh * .3, Math.hypot(F.w, F.h) * .62, T ? 70 : 110, { color: '#1a2a2d', w: 6, rough: .12, seed: 2 }); c.fillStyle = '#0a1012'; c.fill(B);
  c.save(); c.clip(B); // dunes inside, leaning towards the hole
  for (let k = 0; k < 5; k++) { const y = lerp(hh * .1, low, k / 4.2), P = new Path2D(), C = new Path2D(), at = x => y - 26 * Math.cos(x / W * Math.PI * (1.1 + k * .22)) * (k % 2 ? -1 : 1) + Math.abs(x / W) ** 2 * -60; P.moveTo(-W, low + 9); for (let i = 0; i <= 24; i++) P.lineTo(-W + i * W / 12, at(-W + i * W / 12)); P.lineTo(W, low + 9); P.closePath(); c.fillStyle = k % 2 ? DUSK : '#0f191b'; c.fill(P); for (let i = 0; i < 30; i++) { const x = -W + (i + .5 * (k % 2)) * W / 15; gouge(C, x, at(x) + 9, x + W / 17, at(x + W / 17) + 9, 2.6); gouge(C, x + 8, at(x) + 21, x + W / 24, at(x + W / 24) + 21, 2); } c.fillStyle = '#2b4347'; c.fill(C); }
  c.restore();
  c.lineCap = c.lineJoin = 'round'; for (const k of [-1, 1]) { const P = half(k); c.strokeStyle = '#2b4347'; c.lineWidth = 6; c.stroke(funnel(k)); c.strokeStyle = BONE; c.stroke(P); } // the upper half keeps quiet: the way through the rooms hangs in front of it
  const Q = new Path2D(); for (const [x, y0, y1, w, b] of [[-W * .93, -hh * .3, hh * .2, 6, -14], [-W * .89, -hh * .22, hh * .02, 3.4, -9], [W * .93, hh * .02, hh * .34, 5, -10]]) gouge(Q, x, y0, x * .985, y1, w, b * Math.sign(-x)); c.fillStyle = BONE; c.fill(Q);
  if (!T && F.w / 2 - W > 60) for (const k of [-1, 1]) { const x = k * (W + F.w / 2) / 2, w = Math.min(34, (F.w / 2 - W) * .3), P = new Path2D(); c.fillStyle = COAL; c.fillRect(x - w, F.y, w * 2, F.h); for (let y = F.y - 40; y < F.y + F.h + 40; y += 44) gouge(P, x - w, y + 30, x + w, y - 22, 9, 10); c.fillStyle = OLD; c.fill(P); c.strokeStyle = BONE; c.lineWidth = 5; c.beginPath(); for (const s of [-w, w]) { c.moveTo(x + s, F.y); c.lineTo(x + s, F.y + F.h); } c.stroke(); }
}

// ── two of the same
export function abelian(g) {
  const S = g.newStage({ move: false, r: 36, edge: LINE, physics: { home: 160, damp: 9 } }), H = M.heap(PAIR.n, PAIR.lines), ways = M.orders(H, PAIR.load), P = pile(g, S, { auto: false, hop: .36 }), end = M.settle(H, PAIR.load), LEN = end.story.length;
  const st = { round: 0, lag: 0, busy: false, count: 0, dim: 0, rows: null, crab: 'calm', me: 'calm' };
  // Two slabs: yours, and the crab's. Side by side, or one above the other.
  const slab = k => g.tall ? { x: 0, y: (k ? -1 : 1) * g.hh * .5 - 4, w: g.hw * 1.9, h: g.hh * .74 } : { x: (k ? 1 : -1) * g.hw * .5, y: -g.hh * .03, w: g.hw * .92, h: g.hh * 1.5 }, inner = R => ({ x: R.x, y: R.y + R.h * (g.tall ? .11 : .1), w: R.w * .5, h: R.h * .5 });
  const put = (k, [u, v]) => { const R = inner(slab(k)); return { x: R.x + u * R.w, y: R.y + v * R.h }; };
  const side = k => { const N = [...PAIR.at, [-.6, .9], [.6, .9]].map((q, i) => { const p = put(k, q); return S.node({ ...p, spot: () => put(k, q), sx: p.x, sy: p.y, i, k, seed: i + 4, note: [6, 4, 2, 0, 3][i] + k * 5, ...(i > 4 && { pit: true, ghost: true, r: 4 }) }); }); PAIR.lines.forEach(([a, b]) => S.edge(N[a], N[b])); return Object.assign(N.slice(0, 5), { story: [], all: N }); }, mine = side(0), its = side(1); P.wire();
  const load = () => { for (const L of [mine, its]) { P.clear(L); L.story = []; PAIR.load.forEach((k, i) => P.fill(L[i], k, { x: L[i].x, y: L[i].y })); } st.lag = 0; st.busy = false; st.count = 0; st.crab = st.me = 'calm'; }; load();
  S.on.drawNode = (c, n) => { if (n.pit) return true; c.save(); if (st.dim) c.globalAlpha = 1 - st.dim * .82; P.seats(c, n); const R = n.r * (1 + n.squash * .5), show = st.count > n.i; idol(c, n.x, n.y, R, g.t, { fill: HUE[n.i], glyph: show ? undefined : n.i, open: 0, hot: n.hot, seed: n.seed }); if (show) { c.fillStyle = COAL; c.fill(blob(n.x, n.y, R * .74, { n: 14, seed: n.i })); text(c, n.gave, n.x, n.y + 2, R * 1.2, { weight: 800, color: BONE }); } c.restore(); return true; };
  S.on.drawEdge = (c, e) => { c.save(); if (st.dim) c.globalAlpha = 1 - st.dim * .82; rope(c, S.pts(e), { color: COAL, line: BONE, w: e.b.pit ? 6 : 9, edge: 3, seed: e.seed }); c.restore(); return true; };
  P.on.fire = n => { (n.k ? its : mine).story.push(n.i); g.sound.pluck((n.note ?? 0) + 2, .2); };
  P.on.lost = () => g.sound.sweep(260, 120, .09, .09, 'triangle');
  const settled = L => !L.some(P.full) && !P.all.some(q => q.leg && L.includes(q.leg.from));
  S.on.tap = n => { if (st.busy) return; if (n.k) { st.crab = 'grr'; g.after(1, () => { st.crab = 'calm'; }); S.shake(n); g.sound.no(); g.say('that one is the crab\'s. yours is the other.'); return; } if (!P.full(n)) { S.shake(n); g.sound.no(); if (!st.shy) { st.shy = 1; g.say('only a full one gives. red rays: full.'); } return; } P.fire(n); st.lag++; };
  // The crab goes when you go, but never through the door you took, if there is another.
  const itsMove = () => { const F = its.filter(P.full); if (!F.length) return; const k = its.story.length, same = mine.story[k], O = F.filter(n => n.i !== same); const L = O.length ? O : F; P.fire(L[(k * 5 + st.round * 3) % L.length]); st.lag--; };
  const calm = s => new Promise(ok => { g.after(s, () => { if (!st.proof) ok(); }); }); // rung in the middle of the counting: then it is never finished
  const compare = async () => { st.busy = true; await calm(.5); g.say('both done. now count who gave how often.'); for (let i = 0; i < 5; i++) { st.count = i + 1; for (const L of [mine, its]) S.boop(L[i], 1.6); g.sound.note(i * 2, .26); g.sound.note(i * 2 + 5, .18); await calm(.42); } st.crab = 'happy'; st.me = 'wow'; st.round++; g.say(['the same. to the last grain. again, another way.', 'another way. the same again.', 'if you think it can only end like this, ring the bell.'][Math.min(2, st.round - 1)]); await calm(2.6); g.sound.whoosh(.3); load(); };
  // Dim the slabs, lay the two stories one under the other, and tidy one until it is the other.
  const proof = async () => {
    st.busy = st.proof = true; st.count = 0; const tell = L => { const h = PAIR.load.slice(); for (const v of L.story) M.fire(H, h, v); return [...L.story, ...M.settle(H, h, { pick: F => F[(L === its ? F.length - 1 : 0)] }).story]; }, a = tell(mine); let b = tell(its); if (a.join() === b.join()) b = M.settle(H, PAIR.load, { pick: F => F[F.length - 1] }).story;
    for (const [L, s] of [[mine, a], [its, b]]) { P.clear(L); end.h.forEach((k, i) => P.fill(L[i], k)); L.story = s; end.gave.forEach((k, i) => { L[i].gave = k; }); } mine.story = []; its.story = []; g.tween(st, { dim: 1 }, .6);
    const mk = (s, k) => s.map((v, i) => ({ v, x: i, lift: 0, hot: 0, on: 0, k })), A = mk(a, 0), B = mk(b, 1); st.rows = { A, B, link: null, merge: 0 }; g.say(`two stories. the same ${LEN} turns, in another order.`); for (let i = 0; i < LEN; i++) { g.tween(A[i], { on: 1 }, .3, ease.back); g.tween(B[i], { on: 1 }, .3, ease.back); g.sound.tick(); await g.wait(.1); } await g.wait(1.6);
    let slow = 0; for (let i = 0; i < LEN; i++) { const j = B.findIndex((q, m) => m >= i && q.v === A[i].v), q = B[j]; if (j === i) { A[i].done = q.done = 1; g.sound.note(i, .2); await g.wait(slow > 1 ? .16 : .4); continue; }
      const care = slow++ < 2; A[i].hot = q.hot = 1; st.rows.link = [A[i], q]; g.sound.note(i, .26);
      if (slow === 1) { g.say('you began with this one. it was full.'); await g.wait(1.9); g.say('and full stays full. nobody takes, others only give.'); await g.wait(2.3); g.say('so here too it could go first. nobody minds.'); await g.wait(.7); } else if (slow === 2) { g.say('then your second. then the third.'); await g.wait(1); } else await g.wait(.18);
      g.tween(q, { lift: 1 }, care ? .3 : .12); await g.wait(care ? .3 : .12); B.splice(j, 1); B.splice(i, 0, q); B.forEach((p, m) => g.tween(p, { x: m }, care ? .55 : .22)); g.sound.whoosh(care ? .3 : .12); await g.wait(care ? .6 : .24); g.tween(q, { lift: 0 }, .15); st.rows.link = null; A[i].hot = q.hot = 0; A[i].done = q.done = 1; await g.wait(care ? .5 : .1); }
    await g.wait(.5); g.say('every story can be tidied into every other.'); await g.tween(st.rows, { merge: 1 }, .8, ease.inOut); g.sound.chord([...g.sound.home(), 5], .07); g.sparks(0, 0, 24); await g.wait(2); g.say('same turns, so the same ending.'); st.rows = null; g.tween(st, { dim: 0 }, .5); for (let i = 0; i < 5; i++) { st.count = i + 1; for (const L of [mine, its]) S.boop(L[i], 1.4); g.sound.note(i * 2, .2); await g.wait(.16); } st.crab = st.me = 'happy'; await g.wait(.6);
  };
  g.say('same grains twice. topple yours so that it ends differently.'); g.ghost([{ from: mine[2] }]);
  return {
    par: 12, hint: () => st.busy ? [] : st.round > 1 ? bell(g) : mine.filter(P.full).slice(0, 1).map(n => ({ from: n })),
    update(dt) { P.update(dt); if (!st.busy) { if (st.lag > 0 && !P.all.some(q => q.leg && q.leg.from?.k === 1 && q.leg.f < .7)) itsMove(); if (mine.story.length && settled(mine) && settled(its) && !st.lag) compare(); } },
    key(k) { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[k]; if (!d) return; const L = [0, 2, 4, 1, 3].map(i => mine[i]); S.cursor = L[(L.indexOf(S.cursor) + d + 5) % 5]; g.sound.tick(); return true; }, // round your own five: the one in the middle is nobody's nearest
    under(c, t) { for (const k of [1, 0]) stele(c, slab(k), k, st, t, g); [mine, its].forEach((L, k) => { if (!st.rows) scroll(c, slab(k), L.story, LEN); }); },
    over(c, t) { c.save(); if (st.dim) c.globalAlpha = 1 - st.dim * .82; P.draw(c, t); c.restore(); if (st.rows) ledger(g, c, t, st.rows); },
    nope: { truth: true, proof, after: { say: `${ways} ways to do it. one way for it to end.`, words: ['abelian'] } },
  };
}
const slot = R => ({ w: R.w * .9, h: 58, x: R.x, y: R.y - R.h * .5 + (R.h > R.w ? 78 : 64) });
function stele(c, R, k, st, t, g) { // a slab with a round top, and its owner on it
  const a = 1 - st.dim * .7, l = R.x - R.w / 2, r = R.x + R.w / 2, T = R.y - R.h / 2, b = R.y + R.h / 2, q = Math.min(90, R.h * .2), P = new Path2D(); P.moveTo(l, b); P.lineTo(l, T + q); P.quadraticCurveTo(l, T, l + q * 1.6, T); P.lineTo(r - q * 1.6, T); P.quadraticCurveTo(r, T, r, T + q); P.lineTo(r, b); P.closePath();
  c.save(); c.globalAlpha = a;
  c.fillStyle = k ? '#1c1310' : '#0f2524'; c.fill(P); c.save(); c.clip(P); const C = new Path2D(); for (let i = 0; i < 26; i++) { const y = T + (i + .5) / 26 * R.h; gouge(C, l, y, l + 16 + (i * 7) % 13, y + 3, 2.6); gouge(C, r, y, r - 16 - (i * 11) % 13, y + 3, 2.6); } c.fillStyle = k ? BLOOD : VERDIGRIS; c.fill(C); c.restore();
  c.strokeStyle = BONE; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(P); c.strokeStyle = k ? BLOOD : VERDIGRIS; c.lineWidth = 3; c.beginPath(); c.moveTo(l + 34, T + q * .9); c.quadraticCurveTo(l + 36, T + 16, l + q * 1.7, T + 15); c.lineTo(r - q * 1.7, T + 15); c.quadraticCurveTo(r - 36, T + 16, r - 34, T + q * .9); c.stroke();
  c.save(); c.translate(R.x, T - (k ? 28 : 30)); if (k) crab(c, 34, t, { mood: st.crab, face: -1, up: st.crab === 'grr' ? 1 : .3, look: st.crab === 'grr' ? { x: -400, y: 200 } : undefined }); else hero(c, 0, -10, 25, t, { mood: st.me, gifts: g.gifts, look: g.pointer }); c.restore(); c.restore();
}
function scroll(c, R, story, n) { const B = slot(R), s = Math.min(B.w / n, 62), P = new Path2D(); P.roundRect(B.x - s * n / 2 - 12, B.y - B.h / 2, s * n + 24, B.h, B.h / 2); c.fillStyle = COAL; c.fill(P); c.strokeStyle = DIM; c.lineWidth = 3; c.stroke(P); for (let i = 0; i < n; i++) { const x = B.x + (i - (n - 1) / 2) * s; if (story[i] !== undefined) stamp(c, story[i], x, B.y, Math.min(20, s * .42)); else { c.fillStyle = DIM; c.beginPath(); c.arc(x, B.y, 3.4, 0, TAU); c.fill(); } } }
function ledger(g, c, t, { A, B, link, merge }) {
  const n = A.length, s = Math.min(g.hw * 1.92 / n, 106), r = s * .43, gap = lerp(g.tall ? 150 : 128, 0, merge), X = q => (q.x - (n - 1) / 2) * s, Y = q => (q.k ? -gap : gap) - (q.k ? q.lift * -r * 1.5 : 0);
  if (link) { const [a, b] = link; rope(c, [{ x: X(a), y: Y(a) }, { x: X(b), y: Y(b) }], { color: BLOOD, line: BONE, w: 6, edge: 2.5 }); }
  for (const L of [B, A]) for (const q of [...L].sort((a, b) => a.lift - b.lift)) if (q.on > 0) stamp(c, q.v, X(q), Y(q), r * q.on, { hot: q.hot || q.done, dim: 0 });
  if (merge < .4) { const x = 0, d = r * 1.12 + 62; c.save(); c.translate(x, -gap - d); crab(c, 38, t, { mood: 'calm', face: -1 }); c.restore(); hero(c, x, gap + d - 20, 27, t, { mood: 'calm', gifts: g.gifts }); }
}

// ── the machine
const QUIET = 2 * WHEEL.lines.length - WHEEL.n, MANY = WHEEL.load.reduce((a, b) => a + b); // seats when everybody keeps one empty, and grains
export function perpetual(g) {
  const S = g.newStage({ move: false, r: 36, edge: LINE, physics: { home: 160, damp: 9 } }), P = pile(g, S, { auto: false, hop: .4 }), st = { rot: 0, v: 0, fires: 0, run: 0, pace: .5, next: 0, shut: [], num: null, toy: false, gone: 0 };
  const R = () => Math.min(g.hw, g.hh), put = i => i > 4 ? { x: 0, y: 0 } : { x: Math.sin(i * TAU / 5) * R() * .54, y: -Math.cos(i * TAU / 5) * R() * .54 };
  const N = Array.from({ length: 6 }, (_, i) => { const p = put(i); return S.node({ ...p, spot: () => put(i), sx: p.x, sy: p.y, i, r: i > 4 ? 42 : 35, seed: i + 2, note: [7, 5, 3, 1, 4, 0][i] }); }); WHEEL.lines.forEach(([a, b]) => S.edge(N[a], N[b])); P.wire(); WHEEL.load.forEach((k, i) => P.fill(N[i], k));
  S.on.drawNode = (c, n) => { P.seats(c, n); idol(c, n.x, n.y, n.r * (1 + n.squash * .5), g.t, { fill: n.i > 4 ? BRASS : VERDIGRIS, open: P.open(n), hot: n.hot, look: P.look(n), seed: n.seed }); return true; };
  const turn = () => { st.fires++; st.v += 1.25; g.sound.noise(.05, 700, .16, 300); }; P.on.fire = turn;
  S.on.tap = n => {
    if (st.toy) { const q = n.loose[0] ?? n.sit.find(Boolean); if (!q) { S.shake(n); return; } P.leave(q); q.goal = { x: n.x * 3 + 40, y: -g.hh * 1.6 }; q.pull = 3; st.gone++; g.sound.pop(4); g.after(1, () => { P.all.splice(P.all.indexOf(q), 1); }); return; }
    if (!P.full(n)) { S.shake(n); g.sound.no(); if (!st.shy) { st.shy = 1; g.say('that one is quiet already.'); } return; } P.fire(n); const L = { 4: 'one goes quiet. another wakes up.', 9: 'still somebody.', 14: 'if you think it never ends, ring the bell.' }[st.fires]; if (L) g.say(L);
  };
  const proof = async () => {
    P.auto = false; while (P.air()) await g.wait(.1); st.num = { v: 0, of: '' }; g.say('every line has a seat at both ends.'); const all = P.all.slice(); all.forEach((q, i) => { P.leave(q); q.pull = 5; const a = i / all.length * TAU - TAU / 4, r = R() * .335; q.goal = { x: Math.sin(a) * r, y: -Math.cos(a) * r }; }); const chairs = N.flatMap(n => n.L.map((_, i) => ({ n, i }))); st.flash = []; await g.wait(.9);
    for (const [k, q] of chairs.entries()) { st.flash.push(q); st.num.v = k + 1; g.sound.note(k % 10, .14, 0, .25); await g.wait(.085); } await g.wait(1.3);
    g.say('to be quiet, one seat must stay empty. each.'); for (const n of N) { const i = n.i > 4 ? 2 : n.L.findIndex(e => S.other(e, n) === N[5]); st.shut.push({ n, i, f: 0 }); g.tween(st.shut.at(-1), { f: 1 }, .25, ease.back); st.num.v--; S.boop(n); g.sound.snip(); await g.wait(.36); } await g.wait(1.4);
    g.say(`${MANY} grains. ${QUIET} seats.`); st.flash = []; const free = chairs.filter(q => !st.shut.some(x => x.n === q.n && x.i === q.i)); for (const [k, q] of free.entries()) { const z = all[k]; z.goal = null; z.pull = 14; q.n.sit[q.i] = z; z.at = q.n; st.num.v = QUIET - k - 1; g.sound.note(k % 10, .2, 0, .3); await g.wait(.13); }
    const odd = all[QUIET]; odd.goal = { x: 0, y: -N[5].r - 60 }; odd.r = 24; g.sound.no(); await g.wait(1); g.say('one left over. somebody is always full.'); for (const x of [-1, 1, 0]) { odd.goal = { x: x * R() * .24, y: -R() * .27 }; g.sound.sweep(400, 300, .08, .1); await g.wait(.5); } st.num = null; st.shut = []; odd.goal = null; odd.r = STONE; P.sit(N[5], odd); await g.wait(1);
    g.say('so it goes for ever, and needs nobody.'); st.run = 1; st.pace = .55; await g.wait(5.2); st.toy = true; S.locked = false;
  };
  g.say('make everybody quiet. tap whoever is full.'); g.ghost([{ from: N[5] }]);
  return {
    par: 10, hint: () => st.toy ? [{ from: N.find(n => P.k(n)) ?? N[5] }] : st.fires > 9 ? bell(g) : N.filter(P.full).slice(0, 1).map(n => ({ from: n })),
    update(dt) { P.update(dt); st.v *= Math.exp(-dt * 2.2); st.rot += st.v * dt * .32; if (st.run) { st.next -= dt; if (st.next <= 0) { const L = N.filter(P.full); if (L.length) { st.pace = Math.max(.2, st.pace * .97); st.next = st.pace; P.fire(L[st.fires % L.length]); } else if (!P.air()) { st.run = 0; N.forEach(n => S.boop(n)); g.sound.sweep(300, 70, .7, .2, 'triangle'); g.say(`it stopped, at ${P.all.filter(q => q.at).length}. under ten it always does.`); } } } },
    under(c, t) { machine(g, c, t, st, R()); },
    over(c, t) { for (const q of st.flash ?? []) { const p = P.at(q.n, q.i); seat(c, p.x, p.y, STONE + 3, { fill: BRASS }); } for (const { n, i, f } of st.shut) { const p = P.at(n, i), X = new Path2D(), r = 21 * f; gouge(X, p.x - r, p.y - r, p.x + r, p.y + r, 7); gouge(X, p.x + r, p.y - r, p.x - r, p.y + r, 7); c.fillStyle = BLOOD; c.fill(X); c.strokeStyle = COAL; c.lineWidth = 2; c.stroke(X); } P.draw(c, t); if (st.num) { const y = N[5].y; c.fillStyle = COAL; c.fill(blob(0, y, 41, { n: 16 })); text(c, st.num.v, 0, y + 3, 50, { weight: 800, color: BONE }); } },
    nope: { truth: true, proof, after: { say: 'a machine that never stops. tap to steal its grains.', words: ['firing'] } },
  };
}
// Villard's wheel, 1230: hammers that always fall on the far side. It never worked. This one does.
function machine(g, c, t, st, R) {
  const F = g.full, rim = R * .83, n = 10, rot = st.rot; c.save();
  for (const [x, y, r, k] of g.tall ? [[-R * .62, -g.hh * .82, R * .46, 1], [R * .7, -g.hh * .86, R * .3, -1], [R * .6, g.hh * .84, R * .5, 1], [-R * .72, g.hh * .8, R * .32, -1]] : [[-g.hw * .84, -R * .3, R * .5, 1], [g.hw * .82, -R * .56, R * .36, -1], [g.hw * .88, R * .42, R * .56, 1], [-g.hw * .78, R * .72, R * .34, -1]]) cog(c, x, y, r, -rot * k * R / r * .8, Math.round(r / 9));
  // the ground it stands on
  const leg = new Path2D(); for (const k of [-1, 1]) { leg.moveTo(k * 16, 0); leg.lineTo(k * R * .62, g.hh * 1.05); leg.lineTo(k * R * .76, g.hh * 1.05); leg.lineTo(k * 34, -20); leg.closePath(); } c.fillStyle = '#0a1012'; c.fill(leg); c.strokeStyle = DIM; c.lineWidth = 4; c.stroke(leg);
  c.fillStyle = OLD; c.beginPath(); c.arc(0, 0, rim + 20, 0, TAU); c.arc(0, 0, rim - 12, 0, TAU, true); c.fill('evenodd'); const cut = new Path2D(); for (let i = 0; i < 60; i++) { const a = rot + i / 60 * TAU; gouge(cut, Math.cos(a) * (rim - 9), Math.sin(a) * (rim - 9), Math.cos(a + .05) * (rim + 17), Math.sin(a + .05) * (rim + 17), 2.6); } c.fillStyle = COAL; c.fill(cut); c.fillStyle = '#0a1012'; c.beginPath(); c.arc(0, 0, rim - 12, 0, TAU); c.fill(); c.strokeStyle = BONE; c.lineWidth = 5; for (const r of [rim - 12, rim + 20]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } burst(c, 0, 0, rim * .82, rim * .955, 70, { color: DUNE, w: 3.4, rot, seed: 3 });
  for (let i = 0; i < n; i++) { const a = rot + (i + .5) / n * TAU, x = Math.cos(a) * (rim + 6), y = Math.sin(a) * (rim + 6), far = clamp(Math.cos(a) * 2.4 + .5), hang = TAU / 4, d = Math.atan2(lerp(Math.sin(hang), Math.sin(a), far), lerp(Math.cos(hang) + .001, Math.cos(a), far)), L = R * .125; c.save(); c.translate(x, y); c.rotate(d); c.lineJoin = 'round'; c.strokeStyle = BONE; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.stroke(); c.strokeStyle = COAL; c.lineWidth = 6; c.stroke(); const Hm = new Path2D(); Hm.roundRect(L - 10, -19, 22, 38, 5); c.fillStyle = BLOOD; c.fill(Hm); c.strokeStyle = BONE; c.lineWidth = 4; c.stroke(Hm); c.fillStyle = BONE; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.restore(); }
  c.restore();
}
function cog(c, x, y, r, rot, n) { c.fillStyle = DUSK; c.beginPath(); c.arc(x, y, r * .9, 0, TAU); c.fill(); teeth(c, x, y, r * .88, n, r * .13, { color: DUSK, rot }); burst(c, x, y, r * .34, r * .8, Math.round(n * .8), { color: DUNE, w: r * .035, rot, seed: 4, rough: .1 }); c.fillStyle = DARK; c.beginPath(); c.arc(x, y, r * .26, 0, TAU); c.fill(); c.strokeStyle = '#2b4347'; c.lineWidth = 4; for (const q of [r * .26, r * .84]) { c.beginPath(); c.arc(x, y, q, 0, TAU); c.stroke(); } }
