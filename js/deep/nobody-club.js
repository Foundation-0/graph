// The closest club. Everybody holds k hands, no loop is shorter than five, and so nobody is further than two steps from anybody.
// Then there is room for one, k friends, and the k - 1 other friends of each: 1 + k + k(k - 1) = k*k + 1. And not one more.
import { TAU, clamp, dist, ease, lerp } from '../util.js';
import { mix } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';
import * as M from './nobody-maths.js';
import { burst, gouge, teeth } from './cut.js';
import { ASH, BONE, COAL, DIM, NIGHT, PINK, SMOKE, SOOT, chairTop, dot, pentagram, stroke, sum } from './nobody-things.js';

const pol = (r, a) => ({ u: r * Math.sin(a * TAU), v: -r * Math.cos(a * TAU) }); // a: a share of the whole turn, from the top
// One in the middle, k round it, and k - 1 behind each of those.
const court = k => k < 3 ? [{ u: 0, v: 0 }, pol(.46, 0), pol(.46, .5), pol(.98, .13), pol(.98, .37)] /* side by side, or their line would hide behind everybody */ : [{ u: 0, v: 0 }, ...Array.from({ length: k }, (_, i) => pol(.46, i / k)), ...Array.from({ length: k * (k - 1) }, (_, i) => pol(.98, (Math.floor(i / (k - 1)) + ((i % (k - 1)) - (k - 2) / 2) / (k - .7)) / k))];

// Room one: five, then ten.
export function club(g) {
  const S = g.newStage({ link: true, move: false, r: 31, edge: { w: 7 }, physics: { home: 70, damp: 9 } }), N = S.nodes, st = { k: 2, sum: [[1, 0], [2, 0], [2, 0]], busy: false, over: false, no: 0 }, R = () => Math.min(g.hw, g.hh) * (g.tall ? .84 : .83);
  let lay = G.make.cycle(5).pos.map(([u, v]) => ({ u: u * .9, v: v * .9 })), flash = null, rings = 0;
  const seat = () => N.forEach((n, i) => { n.hx = lay[i].u * R(); n.hy = lay[i].v * R() + (g.tall ? 0 : 6); }), snapTo = () => { seat(); N.forEach(n => { n.x = n.hx; n.y = n.hy; }); };
  const add = i => S.node({ x: 0, y: 0, i, color: BONE, seed: [12, 5, 31, 8, 44, 71, 19, 60, 27, 90][i], pop: 1 }); for (let i = 0; i < 5; i++) add(i); snapTo();
  const E = () => S.edges.map(e => [e.a.i, e.b.i]), show = (L, s) => { flash = { L: L.map(i => N[i]), t: 1.6 }; g.say(s); };
  g.say('two hands each. nobody more than two steps apart.'); g.ghost([{ from: N[0], to: N[1] }]);
  S.on.link = (a, b) => {
    if (st.busy || st.over) return false; const full = [a, b].find(n => S.degree(n) >= st.k); if (full) { g.say(st.k === 2 ? 'it only has two hands.' : 'it only has three hands.'); return false; }
    const L = M.shortcut(M.neighbours(N.length, E()), a.i, b.i); if (L) { st.no++; show(L, L.length === 3 ? 'a loop of three. waste of hands.' : 'a loop of four. five is the least.'); return false; }
  };
  S.on.unlink = e => { if (st.busy || st.over || e.given) return false; };
  S.on.linked = () => { flash = null; };
  S.on.change = () => { N.forEach(n => { n.mood = S.degree(n) >= st.k ? 'happy' : 'calm'; }); if (st.busy || st.over || !M.closest(N.length, E(), st.k)) return; st.k === 2 ? grow() : done(); };
  const move = (to, sec = 1) => { const from = lay; return g.tween({ f: 0 }, { f: 1 }, sec, ease.inOut, f => { const q = ease.inOut(f); lay = to.map((p, i) => from[i] ? { u: lerp(from[i].u, p.u, q), v: lerp(from[i].v, p.v, q) } : p); seat(); }); };
  // How many can there be? Count from anybody: you, your friends, their friends. That is everybody within two steps.
  const count = async words => { const D = G.bfs({ n: N.length, edges: E() }, 0).dist; for (let d = 0; d < 3; d++) { g.say(words[d]); g.tween(st.sum[d], { 1: 1 }, .4); N.forEach((n, i) => { if (D[i] === d) g.after(.05 * i, () => { S.hop(n); n.mood = 'wow'; g.sound.note(d * 3 + i % 3, .22); }); }); if (d) S.edges.forEach(e => { if (Math.max(D[e.a.i], D[e.b.i]) === d) S.pluck(e, 1, true); }); await g.wait(1.25); } };
  async function grow() {
    st.busy = true; S.locked = true; const A = M.neighbours(5, E()), o = [0, ...A[0]]; o.push(...A[0].map(f => A[f].find(x => x))); const C = court(2), to = []; o.forEach((v, i) => { to[v] = C[i]; }); g.sound.chord([0, 2, 4], .08); await g.wait(.6); g.tween({ f: 0 }, { f: 1 }, .9, ease.linear, f => { rings = f; }); await move(to, .9);
    await count(['you.', 'your two friends.', 'and theirs. nobody else can be that near.']); await g.wait(1.1);
    S.edges.slice().forEach((e, i) => g.after(i * .06, () => S.snap(e))); await g.wait(.5); st.sum.forEach(r => { g.tween(r, { 1: 0 }, .3); }); N.forEach(n => { n.mood = 'calm'; }); g.say('three hands, then.'); await g.wait(.5); o.forEach((v, i) => { N[v].i = i; }); N.sort((a, b) => a.i - b.i); lay = o.map(v => to[v]); st.k = 3; const T = court(3); for (let i = 5; i < 10; i++) { lay[i] = T[i]; const n = add(i); n.pop = 0; n.hx = n.x = T[i].u * R(); n.hy = n.y = T[i].v * R(); g.sound.pop(i % 5); await g.wait(.09); } await move(T, .8); st.sum = [[1, 0], [3, 0], [6, 0]];
    for (const [a, b] of [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [2, 7], [3, 8], [3, 9]]) { const e = S.edge(N[a], N[b], { given: true, grow: 0 }); g.tween(e, { grow: 1 }, .2); S.pluck(e, .8); await g.wait(.07); } await count(['you.', 'three friends.', 'and theirs. ten chairs, and no eleventh.']); await g.wait(.8); g.say('six lines are missing. no loop shorter than five.'); N.forEach(n => { n.mood = S.degree(n) > 2 ? 'happy' : 'calm'; }); S.locked = false; st.busy = false;
  }
  function done() {
    st.over = true; g.win({ say: 'ten, and no more. you have met them before.', words: ['moore'] });
    g.after(1.6, () => { const map = G.isomorphism({ n: 10, edges: E() }, G.make.petersen()), at = G.make.petersen().pos; rings = 1; g.tween({ f: 1 }, { f: 0 }, 1, ease.linear, f => { rings = 1 - f; }); move(map.map(j => ({ u: at[j][0] * .96, v: at[j][1] * .96 })), 1.6); }); // the face it is known by
  }
  // The next line of some way to finish from here; or the line that is in the way.
  const hint = () => {
    if (st.busy || st.over) return []; const e = E(), L = M.finish(N.length, e, st.k); if (L?.length) { const i = L.findIndex(([a]) => S.sel?.i === a), [a, b] = L[Math.max(0, i)]; return [{ from: N[a], to: N[b] }]; }
    const bad = S.edges.findIndex((x, i) => !x.given && M.finish(N.length, e.filter((_, j) => j !== i), st.k)), x = S.edges[bad >= 0 ? bad : S.edges.length - 1]; g.say('this one is in the way. draw it again to let go.'); return [{ from: x.a, to: x.b }]; };
  // Hands nobody holds yet.
  const stubs = c => { const P = new Path2D(); for (const n of N) { const free = st.k - S.degree(n); if (free <= 0 || (n.pop ?? 1) < 1) continue; const out = Math.hypot(n.x, n.y) > 20 ? Math.atan2(n.y, n.x) : -TAU / 4, r = n.r; for (let j = 0; j < free; j++) { const a = out + Math.PI + (j - (free - 1) / 2) * .62, w = Math.sin(g.t * 3 + n.i + j) * .07, x = n.x + Math.cos(a + w) * (r + 17), y = n.y + Math.sin(a + w) * (r + 17); P.moveTo(n.x + Math.cos(a) * r * .8, n.y + Math.sin(a) * r * .8); P.lineTo(x, y); P.moveTo(x + 5, y); P.arc(x, y, 5, 0, TAU); } } stroke(c, P, 10, NIGHT); stroke(c, P, 5, BONE); };
  S.on.drawNode = (c, n) => { if (S.sel === n) { stroke(c, `M${n.x} ${n.y}`, 1); c.strokeStyle = PINK; c.lineWidth = 5; c.beginPath(); c.arc(n.x, n.y, n.r + 11, 0, TAU); c.stroke(); } const sh = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0, k = n.pop < 1 ? ease.back(clamp(n.pop)) : 1; critter(c, { ...n, x: n.x + sh, r: Math.max(1, n.r * k), color: BONE }, g.t, { look: g.pointer, line: COAL }); return true; };
  const deck = c => { // the round end of a pier, from above
    const F = g.full, r = Math.min(g.hw, g.hh) * (g.tall ? 1 : .985), y0 = g.tall ? 0 : 6, w = r * .62, Pl = new Path2D(); c.fillStyle = NIGHT; c.fillRect(F.x, F.y, F.w, F.h);
    const W = new Path2D(); for (let i = 0; i < 90; i++) { const x = F.x + F.w * ((i * .618) % 1), y = F.y + F.h * ((i * .377 + .13) % 1), l = 14 + (i % 5) * 9; if (Math.hypot(x, y - y0) > r * 1.12 && !(Math.abs(x) < w + l && y > 0)) gouge(W, x - l, y, x + l, y, 1.7, i % 2 ? 5 : -5); } c.fillStyle = ASH; c.fill(W);
    c.fillStyle = SOOT; c.fillRect(-w, y0, w * 2, F.y + F.h - y0); for (let y = y0 + r * .9, k = 0; y < F.y + F.h; y += 24, k++) { gouge(Pl, -w, y, w, y, 2.6); } stroke(c, `M${-w} ${y0}V${F.y + F.h}M${w} ${y0}V${F.y + F.h}`, 6);
    for (let k = 1; y0 + r * .86 + k * 96 < F.y + F.h; k++) for (const s of [-1, 1]) { dot(c, s * (w + 1), y0 + r * .86 + k * 96, 15, NIGHT); dot(c, s * (w + 1), y0 + r * .86 + k * 96, 11); }
    dot(c, 0, y0, r + 11, NIGHT); dot(c, 0, y0, r + 5); dot(c, 0, y0, r - 1, SOOT); teeth(c, 0, y0, r + 5, 72, 9, { color: BONE });
    burst(c, 0, y0, r * .15, r * .33, 30, { color: '#3b3440', w: 2.6, seed: 3, rough: .3 }); burst(c, 0, y0, r * .52, r * .72, 64, { color: '#3b3440', w: 2.6, seed: 5, rough: .3 }); burst(c, 0, y0, r * .8, r * .96, 110, { color: '#3b3440', w: 2.4, seed: 8, rough: .15 }); c.fillStyle = ASH; c.fill(Pl); };
  const rule = c => { // what may not be: a loop of three, a loop of four
    const s = g.tall ? 30 : 34, P = [[g.tall ? -62 : g.hw * .84, g.tall ? g.hh - 128 : -58, 3], [g.tall ? 62 : g.hw * .84, g.tall ? g.hh - 128 : 58, 4]]; for (const [x, y, n] of P) { const Q = Array.from({ length: n }, (_, i) => { const a = -TAU / 4 + (i + (n === 4 ? .5 : 0)) / n * TAU; return { x: x + Math.cos(a) * s, y: y + Math.sin(a) * s + (n === 3 ? 6 : 0) }; }), hot = flash && flash.L.length === n, Z = new Path2D(); Q.forEach((q, i) => Z[i ? 'lineTo' : 'moveTo'](q.x, q.y)); Z.closePath(); stroke(c, Z, 5, hot ? PINK : BONE); Q.forEach(q => { dot(c, q.x, q.y, 10, NIGHT); dot(c, q.x, q.y, 7.5, hot ? PINK : BONE); }); const X = new Path2D(), k = s * 1.32; gouge(X, x - k, y + k, x + k, y - k, 5); c.save(); c.strokeStyle = NIGHT; c.lineWidth = 8; c.stroke(X); c.fillStyle = hot ? PINK : BONE; c.fill(X); c.restore(); } };
  return {
    par: 14, resize: snapTo, hint, nope: { truth: false, get tease() { return st.k === 2 ? 'it can be done. five of them, one ring.' : 'it can be done. all ten fit.'; } }, update(dt) { if (flash && (flash.t -= dt) <= 0) flash = null; },
    under(c, t) {
      g.film('deck', 3, deck); const y0 = g.tall ? 0 : 6; if (rings > 0) for (const q of [.46, .98]) { c.save(); c.setLineDash([10, 12]); c.strokeStyle = DIM; c.lineWidth = 3; c.beginPath(); c.arc(0, y0, R() * q, -TAU / 4, -TAU / 4 + TAU * clamp(rings)); c.stroke(); c.restore(); }
      for (const n of N) chairTop(c, n.x, n.y, 47 * ((n.pop ?? 1) < 1 ? ease.back(clamp(n.pop)) : 1), Math.hypot(n.hx, n.hy - y0) > 30 ? Math.atan2(n.y - y0, n.x) + TAU / 4 : 0); if (!st.over) stubs(c);
      if (flash) { const f = .5 + .5 * Math.sin(t * 14), L = flash.L, P = new Path2D(); L.forEach((n, i) => P[i ? 'lineTo' : 'moveTo'](n.x, n.y)); P.closePath(); stroke(c, P, 19 + f * 5, PINK); const Q = new Path2D(); Q.moveTo(L[0].x, L[0].y); Q.lineTo(L[L.length - 1].x, L[L.length - 1].y); c.save(); c.setLineDash([10, 14]); stroke(c, Q, 7, COAL); c.restore(); } },
    over(c) { sum(c, g, st.sum); rule(c); },
  };
}

// Room two: fifty. Five rings, five stars, and one rule. Nobody would find it by drawing lines. By turning wheels, one can.
export function fifty(g) {
  const S = g.newStage({ move: false }), st = { turn: [], now: [0, 0, 0, 0, 0], learnt: null, busy: false, over: false, sum: [[1, 0], [7, 0], [42, 0]], lamp: 0, mid: -1 }, ang = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 }, stars = [], m = () => Math.min(g.hw, g.hh), y0 = () => g.tall ? 0 : 4;
  const RIM = .715, WR = .176, dir = p => { const a = p / 5 * TAU; return [Math.sin(a), -Math.cos(a)]; }, hub = h => { const [x, y] = dir(h); return { x: x * m() * RIM, y: y * m() * RIM + y0() }; }, gap = i => { const [x, y] = dir(i + .5); return { x: x * m() * RIM, y: y * m() * RIM + y0() }; };
  const X = new Float64Array(50), Y = new Float64Array(50); let pose = null, pose0 = null, settled = false, from = null, morph = { f: 0 }, folk = null, tries = 0, press = null, told = false;
  const wheels = Array.from({ length: 5 }, (_, h) => S.node({ x: 0, y: 0, r: 70, h, fixed: true })), heart = S.node({ x: 0, y: 0, r: 70, fixed: true }), seat = () => { wheels.forEach((n, h) => { const p = hub(h); n.x = n.hx = p.x; n.y = n.hy = p.y; n.r = m() * .2; }); heart.x = heart.hx = 0; heart.y = heart.hy = y0(); heart.r = m() * .23; }; seat(); S.on.drawNode = () => true;
  const fresh = () => { stars.push({ i: stars.length, f: 0, s: 0, reach: 0 }); g.tween(stars[stars.length - 1], { s: 1 }, .45, ease.back); }; fresh();
  // Where all fifty are, now.
  const spots = () => {
    const w = m() * WR; for (let h = 0; h < 5; h++) { const p = hub(h); for (let j = 0; j < 5; j++) { const [x, y] = dir(j + ang[h]); X[h * 5 + j] = p.x + x * w; Y[h * 5 + j] = p.y + y * w; } }
    for (const s of stars) { const q = gap(s.i), f = s.f, r = lerp(m() * .23, w, f) * s.s, sp = s.f * TAU * 0; for (let j = 0; j < 5; j++) { const [x, y] = dir(j + sp); X[25 + s.i * 5 + j] = q.x * f + x * r; Y[25 + s.i * 5 + j] = lerp(y0(), q.y, f) + y * r; } }
    if (pose) { const k = ease.inOut(clamp(morph.f)), r = m() * .955, a = g.t * .02; for (let v = 0; v < 50; v++) { const p = pose[v], c = Math.cos(a), s = Math.sin(a), x = (p.x * c - p.y * s) * r, y = (p.x * s + p.y * c) * r + y0(); X[v] = lerp(from ? from[v][0] : X[v], x, k); Y[v] = lerp(from ? from[v][1] : Y[v], y, k); } } };
  g.say('seven hands. fifty chairs: five rings, five stars.'); g.after(3, () => { if (!st.turn.length && !st.busy) g.say('press the star. it takes a hand of everybody.'); }); g.ghost([{ from: heart }]);
  const clash = () => st.over || st.busy || st.turn.length !== 1 ? [] : M.clashes(st.turn, st.now);
  const spin = (h, by, sec = .28) => { if (!by) return; st.now[h] = ((st.now[h] + by) % 5 + 5) % 5; g.tween(ang, { [h]: Math.round(ang[h] + by) }, sec, ease.back); for (let k = 0; k < Math.abs(by); k++) g.sound.note(h + k * 2, .2, k * .05, .3); g.sound.noise(.05, 700, .15); };
  const turned = () => { const n = clash().length; if (!n && st.turn.length === 1) { g.say('no two look the same way. press the star.'); g.sound.chord([0, 2, 4], .05, .16); } else if (n && ++tries === 3) g.say('two that look the same way make a loop of four.'); };
  async function take() {
    if (st.busy || st.over) return; const bad = clash(); if (bad.length) { tries++; g.sound.no(); S.shake(heart); st.fuss = 1; g.tween(st, { fuss: 0 }, .7); g.say(`${bad.length === 1 ? 'one pair' : bad.length + ' pairs'} too close. loops of four. turn the rings.`); return; }
    st.busy = true; const s = stars[stars.length - 1], i = s.i; if (i > 1) { st.learnt.forEach((d, h) => spin(h, d, .7)); await g.wait(.75); } if (i === 1) st.learnt = st.now.map((x, h) => (x - st.turn[0][h] + 5) % 5);
    st.turn.push(st.now.slice()); for (let h = 0; h < 5; h++) g.after(h * .07, () => { g.sound.pluck(h + i * 2, .3); g.sound.note(h + i * 2 + 5, .13, .03, .6); }); await g.tween(s, { reach: 1 }, .5, ease.out); s.on = true; await g.wait(.12); g.sound.whoosh(.35); await g.tween(s, { f: 1 }, .75);
    if (i < 4) { fresh(); st.busy = false; g.say(['now again. but look: loops of four. turn the rings.', 'now they know how. press the star.', 'and again.', 'last one.'][i]); if (i === 0) g.ghost([{ from: () => hub(1), to: () => { const p = hub(1), [x, y] = dir(1); return { x: p.x + x * 60 + 40, y: p.y + y * 60 + 70 }; } }]); return; }
    if (!M.closest(50, M.fifty(st.turn), 7)) { st.busy = false; return; } st.over = true; S.cursor = null; light();
  }
  async function light() { // somebody has built the lens. it would be rude not to light the lamp
    folk = M.portrait(M.fifty(st.turn)); const c = 25 + 0; await g.wait(.5); g.tween(st, { lamp: 1 }, 1.4, ease.out); g.sound.chord([0, 2, 4, 5, 7, 9, 10, 12, 14], .12, .2); g.win({ say: 'fifty. and there is no other one like it.', words: ['hosi'], quiet: true }); await g.wait(1.9); seatAs(c); g.tween(st.sum[0], { 1: 1 }, .5); await g.wait(.5); g.tween(st.sum[1], { 1: 1 }, .5); await g.wait(.5); g.tween(st.sum[2], { 1: 1 }, .5); await g.wait(2.2); if (!told) g.say('whoever you touch is in the middle.');
  }
  const seatAs = v => { from = Array.from(X, (x, i) => [x, Y[i]]); pose = folk.at(v); settled = !!pose0; pose0 = pose; st.mid = v; morph.f = 0; g.tween(morph, { f: 1 }, 1.5, ease.linear); g.sound.whoosh(.6); folk.A[v].forEach((_, k) => g.sound.note(k + 2, .15, .1 * k + .3)); };
  const choose = v => { told = true; seatAs(v); g.say(['this one, too.', 'and this one. it looks the same to everybody.', ''][Math.min(2, st.seen = (st.seen ?? -1) + 1)]); };
  const key = k => { const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!D || !st.over) return false; if (pose && morph.f >= 1) { const c = st.mid, f = v => (X[v] - X[c]) * D[0] + (Y[v] - Y[c]) * D[1]; choose(folk.A[c].reduce((a, b) => f(b) > f(a) ? b : a)); } return true; }; // over to a friend, in that direction
  const wheelAt = p => wheels.find(n => dist(n, p) < n.r * 1.12), heartAt = p => dist(heart, p) < heart.r * 1.15;
  // A wheel is turned by the finger, notch by notch; a tap is one notch.
  const down = p => { if (st.over) { if (!folk || !pose || morph.f < 1) return true; let b = -1, q = 44; for (let v = 0; v < 50; v++) { const d = Math.hypot(X[v] - p.x, Y[v] - p.y); if (d < q) { q = d; b = v; } } if (b >= 0 && b !== st.mid) choose(b); return true; }
    if (st.busy) return true; const w = wheelAt(p); if (w && st.learnt) { g.sound.tick(); g.say('they turn by themselves now. press the star.'); return true; } if (w) { press = { h: w.h, a: Math.atan2(p.y - w.y, p.x - w.x), sum: 0, was: Math.round(ang[w.h]), s: p, moved: false }; return true; } if (heartAt(p)) { take(); return true; } return true; };
  const move = p => { if (!press) return true; const w = wheels[press.h], a = Math.atan2(p.y - w.y, p.x - w.x); let d = a - press.a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; press.a = a; press.sum += d; if (dist(press.s, p) > 14) press.moved = true; if (press.moved) { const k = Math.round(ang[press.h]); ang[press.h] = press.was + press.sum / TAU * 5; if (Math.round(ang[press.h]) !== k) g.sound.tick(); } return true; };
  const up = () => { if (!press) return true; const { h, moved, was, sum } = press; press = null; const n = moved ? Math.round(sum / TAU * 5) : 1; if (moved) { st.now[h] = ((st.now[h] + n) % 5 + 5) % 5; g.tween(ang, { [h]: was + n }, .15, ease.out); g.sound.note(h + Math.abs(n), .2); } else spin(h, 1); if (n) turned(); return true; };
  S.on.tap = n => { if (st.busy || st.over) return; if (n === heart || st.learnt) take(); else { spin(n.h, 1); turned(); } };
  const hint = () => { if (st.over) return [{ from: { x: X[3], y: Y[3] } }]; const T = st.turn.length === 1 && M.settle(st.turn, st.now), h = T ? T.findIndex(d => d) : -1; if (h < 0) return [{ from: heart }]; const p = hub(h), r = m() * .15, to = (T[h] > 2 ? T[h] - 5 : T[h]), a = to > 0 ? 0 : 1.2, at = k => { const q = a + k * to / 5 * TAU * .8; return { x: p.x + Math.cos(q - 1.2) * r, y: p.y + Math.sin(q - 1.2) * r }; }; return Math.abs(to) > 1 ? [{ from: at(0), to: at(1) }] : to === 1 ? [{ from: p }] : [{ from: at(0), to: at(1) }]; };
  const prism = c => { // glass, cut in rings, as in a lighthouse. From the front it is only circles
    const F = g.full, R = m() * .985, far = Math.hypot(F.w, F.h) / 2 + 60, y = y0(); c.fillStyle = NIGHT; c.fillRect(F.x, F.y, F.w, F.h); for (let r = far, k = 0; r > R; r -= 34, k++) { const q = Math.round((far - R) / 34) - k; dot(c, 0, y, r, q % 2 ? SOOT : NIGHT); if (q % 2) burst(c, 0, y, r - 32, r - 6, Math.round(r / 5), { color: '#2e2733', w: 2.6, rough: .2, seed: k, rot: k * .1 }); c.strokeStyle = q % 2 ? ASH : '#2e2733'; c.lineWidth = 2; c.beginPath(); c.arc(0, y, r, 0, TAU); c.stroke(); } dot(c, 0, y, R + 5); dot(c, 0, y, R, NIGHT); teeth(c, 0, y, R + 14, 100, 9, { color: BONE }); };
  const left = c => { for (let k = 0; k < 5; k++) { const x = g.tall ? (k - 2) * 74 : g.hw * .84, y = g.tall ? g.hh - 120 : (k - 2) * 78, on = k >= stars.length; if (st.over) return; stroke(c, pentagram(x, y, 24), on ? 4 : 2.5, on ? PINK : ASH); } };
  return {
    par: 13, resize: seat, down, move, up, key, hint, nope: { truth: false, tease: 'it exists. two people saw it in 1960.' },
    under(c, t) {
      spots(); g.film('prism', 2, prism); const y = y0(); if (st.lamp > 0) { // the light goes out in blades, as it does from any lighthouse
        const P = new Path2D(), Z = new Path2D(), R = m() * 1.045, L = R + Math.hypot(g.full.w, g.full.h) * .6 * st.lamp; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + t * .05, b = a + TAU / 14 * .5, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); P.moveTo(ca * R, y + sa * R); P.lineTo(ca * L, y + sa * L); P.lineTo(cb * L, y + sb * L); P.lineTo(cb * R, y + sb * R); P.closePath(); for (const [u, v] of [[ca, sa], [cb, sb]]) gouge(Z, u * R, y + v * R, u * L * .98, y + v * L * .98, 4); const e = (a + b) / 2; gouge(Z, Math.cos(e) * R, y + Math.sin(e) * R, Math.cos(e) * (R + (L - R) * .3), y + Math.sin(e) * (R + (L - R) * .3), 5); } c.fillStyle = '#3a2230'; c.fill(P); c.fillStyle = BONE; c.fill(Z); }
      const thin = new Path2D(), T = st.turn, line = (P, a, b, f = 1) => { P.moveTo(X[a], Y[a]); P.lineTo(lerp(X[a], X[b], f), lerp(Y[a], Y[b], f)); };
      T.forEach((L, i) => { const f = stars[i].reach; for (let h = 0; h < 5; h++) for (let p = 0; p < 5; p++) line(thin, M.Q(i, p), M.P(h, p - L[h]), f); });
      if (!st.over && !st.busy) { const P = new Path2D(), i = stars.length - 1; for (let h = 0; h < 5; h++) for (let p = 0; p < 5; p++) line(P, M.Q(i, p), M.P(h, p - st.now[h])); c.save(); c.setLineDash([3, 11]); stroke(c, P, 2.4, DIM); c.restore(); } // what it would take
      stroke(c, thin, 6, NIGHT); stroke(c, thin, st.over ? 1.9 : 2.2, st.over ? '#d9cdb6' : '#b5a793');
      const R = new Path2D(), Q = new Path2D(); for (let v = 0; v < 25; v++) line(R, M.rings[v][0], M.rings[v][1]); for (const s of stars) for (let j = 0; j < 5; j++) line(Q, M.Q(s.i, j), M.Q(s.i, j + 2)); const k = settled ? .27 : st.over && pose ? 1 - clamp(morph.f) * .73 : 1; if (!settled) { stroke(c, R, 7 * k + 5, NIGHT); stroke(c, Q, 7 * k + 5, NIGHT); } stroke(c, R, 7 * k, settled ? '#d9cdb6' : BONE); stroke(c, Q, 7 * k, settled ? '#d9cdb6' : pose ? mix(PINK, '#d9cdb6', clamp(morph.f)) : PINK);
      if (pose) { const P = new Path2D(); for (const u of folk.A[st.mid]) line(P, st.mid, u); c.globalAlpha = clamp(morph.f * 2 - 1); stroke(c, P, 13, NIGHT); stroke(c, P, 7, PINK); c.globalAlpha = 1; }
      const bad = clash(); bad.slice(0, st.fuss ? 4 : 2).forEach(({ a, b, i }, n) => { const now = stars.length - 1, p = (a + b + n) % 5, j = p - st.now[a] + T[i][a], L = [M.Q(now, p), M.P(a, p - st.now[a]), M.Q(i, j), M.P(b, p - st.now[b])], Z = new Path2D(); L.forEach((v, q) => Z[q ? 'lineTo' : 'moveTo'](X[v], Y[v])); Z.closePath(); stroke(c, Z, 13 + (st.fuss ?? 0) * 6 + Math.sin(t * 7) * 1.5, NIGHT); stroke(c, Z, 7 + (st.fuss ?? 0) * 6 + Math.sin(t * 7) * 1.5, PINK); }); },
    over(c, t) {
      if (!pose) { const now = st.over || !st.turn.length ? [] : clash().flatMap(x => [x.a, x.b]); wheels.forEach((n, h) => { const [x, y] = dir(ang[h]), w = m() * WR, P = new Path2D(), hot = now.includes(h); gouge(P, n.x - x * w * .3, n.y - y * w * .3, n.x + x * w * .8, n.y + y * w * .8, w * .17); c.fillStyle = NIGHT; dot(c, n.x, n.y, w * .24, NIGHT); c.fillStyle = hot ? PINK : BONE; c.fill(P); dot(c, n.x, n.y, w * .13, hot ? PINK : BONE); dot(c, n.x, n.y, w * .06, NIGHT); }); }
      const D = new Path2D(), Z = new Path2D(), r = m() * (st.over ? .026 : .032); for (let v = 0; v < 25 + stars.length * 5; v++) { const s = v < 25 ? 1 : stars[(v - 25) / 5 | 0].s, q = r * clamp(s) * (v === st.mid ? 1 + clamp(morph.f) * .9 : 1), A = v < 25 ? D : Z; A.moveTo(X[v] + q, Y[v]); A.arc(X[v], Y[v], Math.max(.1, q), 0, TAU); } for (const [P, col] of [[D, BONE], [Z, settled ? BONE : pose ? mix(PINK, BONE, clamp(morph.f)) : PINK]]) { c.strokeStyle = NIGHT; c.lineWidth = 7; c.stroke(P); c.fillStyle = col; c.fill(P); } if (pose) dot(c, X[st.mid], Y[st.mid], r * (1 + clamp(morph.f) * .9), PINK);
      if (!st.over && !st.busy && !clash().length) { const q = 1 + .12 * Math.sin(t * 5); stroke(c, pentagram(0, y0(), m() * .05 * q), 4, BONE); } if (st.over) sum(c, g, st.sum); left(c); },
  };
}
