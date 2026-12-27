// ── room 6: who is to blame? Squeeze and snip a tangle that never lies flat. Whatever you do, one of two culprits is left.
import { TAU, clamp, dist, ease, hash, lerp, ring, rng, shuffle, toSegment } from '../util.js';
import { INK, PAPER, blob, eye, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';
import { flatPose } from './tangle-plane.js';
import { FIVE, FUR, WISH, drawDot, knot, yarn } from './tangle-cat.js';

// Culprit 0: three cats and their three wishes. Culprit 1: five friends who all hold each other. Poses are in a circle of radius 1.
const GANG = [{ ...G.make.bipartite(3, 3), pose: [-.8, 0, .8].map(x => ({ x, y: -.55 })).concat([-.8, 0, .8].map(x => ({ x, y: .55 }))) }, { ...G.make.complete(5), pose: ring(5, .86).map(([x, y]) => ({ x, y: y + .06 })) }];
const TINT = ['#86a6ff', '#ff8fc0'], ROOMS = ['#ffe14d', '#ff8fc0', '#86a6ff', '#5fd6c1', '#c3a6ff', '#ff7466'], P10 = G.make.petersen(), bare = g => { const d = G.degrees(g), k = d.map((x, i) => x ? i : -1).filter(i => i >= 0); return { n: k.length, edges: g.edges.map(([a, b]) => [k.indexOf(a), k.indexOf(b)]), was: k }; }, without = (g, i) => ({ n: g.n, edges: g.edges.filter((_, k) => k !== i) });
// Which culprit is this, exactly? {who, map: dot → place in the pose}, or null.
export const unmask = g => { for (const who of [0, 1]) { const map = G.isomorphism(g, GANG[who]); if (map) return { who, map }; } return null; };
const member = (who, i) => who ? { ...FIVE[i] } : { side: i > 2 ? 1 : 0, kind: i % 3, seed: i % 3, color: FUR[i % 3] }, stringOf = (who, a, b) => who ? PAPER : WISH[Math.max(a, b) % 3];
// A culprit's portrait inside a circle of radius s.
export function mug(c, who, x, y, s, t, { mood = 'happy' } = {}) {
  const Q = GANG[who], P = Q.pose.map(p => ({ x: x + p.x * s, y: y + p.y * s })); Q.edges.forEach(([a, b], i) => yarn(c, [P[a], P[b]], { color: stringOf(who, a, b), w: s * .075, edge: Math.max(1.6, s * .03), seed: i, amp: .7 }));
  P.forEach((p, i) => { const m = { ...member(who, i), ...p, r: s * (who ? .2 : .22), mood }; if (who) critter(c, m, t); else drawDot(c, m, t); });
}

// ── any tangle at all, crumpled by chance: squeeze or snip whatever is not needed, in any order, until nothing more can go
export function crumple(g, r) {
  let h = { n: g.n, edges: g.edges.map(e => e.slice(0, 2)) }, own = Array.from({ length: g.n }, (_, i) => i), ids = g.edges.map((_, i) => i), steps = 0; const end = Array(g.edges.length).fill(1), first = own.slice();
  const need = new Set(); for (let more = true; more;) { more = false; for (const [i, cut] of shuffle(ids.flatMap((_, i) => [[i, 0], [i, 1]]), r)) { if (need.has(ids[i] * 2 + cut)) continue; const f = cut ? without(h, i) : G.squeeze(h, i); if (G.planar(f)) { need.add(ids[i] * 2 + cut); continue; } // once needed, always needed
    steps++; end[ids[i]] = steps; if (cut) ids = ids.filter((_, k) => k !== i); else { const has = new Set(), keep = []; h.edges.forEach(([a, b], k) => { const x = f.was[a], y = f.was[b], key = Math.min(x, y) + ',' + Math.max(x, y); if (x !== y && !has.has(key)) { has.add(key); keep.push(ids[k]); } else if (k !== i) end[ids[k]] = steps; }); ids = keep; own = own.map(o => f.was[o]); } h = f; more = true; break; } }
  const b = bare(h), u = unmask(b); return { who: u.who, to: first.map(v => { const k = b.was.indexOf(own[v]); return k < 0 ? null : u.map[k]; }), end, steps, alive: new Set(ids) };
}
export const heap = seed => { // the seed-th random graph that will not lie flat
  for (let s = seed * 97 + 1; ; s++) { const n = 7 + s % 3, g = G.make.random(n, .46, s); if (G.isConnected(g) && Math.min(...G.degrees(g)) > 1 && !G.planar(g)) { const r = rng(s + 5), at = shuffle(ring(n, 1), r).map(([x, y]) => ({ x: x * (.62 + r() * .38), y: y * (.62 + r() * .38) })); return { ...g, at, ...crumple(g, r) }; } }
};
// f: 0 a tangle, 1 a culprit.
export function drawHeap(c, T, x, y, s, f, t) {
  const m = ease.inOut(clamp(f)), P = T.at.map((p, i) => { const q = T.to[i] === null ? { x: 0, y: 0 } : GANG[T.who].pose[T.to[i]]; return { x: x + lerp(p.x, q.x, m) * s, y: y + lerp(p.y, q.y, m) * s }; }), k = f * (T.steps + 1), W = Math.max(2.2, s * .07);
  const L = new Path2D(); T.edges.forEach(([a, b], i) => { if (!T.alive.has(i) && k > T.end[i]) return; L.moveTo(P[a].x, P[a].y); L.lineTo(P[b].x, P[b].y); }); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = W + 4; c.stroke(L); c.strokeStyle = PAPER; c.lineWidth = W; c.stroke(L);
  const D = new Path2D(), r = s * lerp(.13, .2, m); P.forEach((p, i) => { if (T.to[i] === null && f > .9) return; D.moveTo(p.x + r, p.y); D.arc(p.x, p.y, r, 0, TAU); }); c.fillStyle = f > .5 ? TINT[T.who] : PAPER; c.fill(D); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(D);
}

export function culprits(g) {
  const S = g.newStage({ cut: true, physics: { home: 70, spring: 0, repel: 0, damp: 11 }, r: 29, quiet: true }), found = [null, null], view = { f: 0 }, bloom = { a: 0, rooms: [] }, gulps = []; let want = null, busy = true, ops = 0, eyes = [1, 1], mode = 'squeeze', reveal = null, count = [0, 0], third = 0, T = [], told = new Set(), going = false, big = 0; const stare = { f: 0 };
  const once = (k, s) => { if (!told.has(k)) { told.add(k); g.say(s); } };
  // Where things are: portraits at the sides of a wide screen, along the top of a tall one.
  const geo = () => { const side = g.hw > g.hh * 1.3; if (side) { const w = 216, h = 262, x = g.hw - w / 2 - 14; return { side, x: 0, y: 6, R: Math.min(g.hh - 52, g.hw - w - 60), wall: [{ x: -x, y: -10, w, h, tilt: -.035 }, { x, y: -10, w, h, tilt: .03 }], third: { x: 0, y: -g.hh + 78, w: 150, h: 136, tilt: .02 }, area: { x0: -g.hw + w + 40, x1: g.hw - w - 40, y0: -g.hh + 158, y1: g.hh - 16 } }; }
    const w = Math.min(212, (g.hw * 2 - 40) / 3), h = Math.min(236, g.hh * .4), x = g.hw - w / 2 - 6, y = -g.hh + h / 2 + 8, top = -g.hh + h + 30; return { side, x: 0, y: (top + g.hh) / 2, R: Math.min(g.hw - 44, (g.hh - top) / 2 - 34), wall: [{ x: -x, y, w, h, tilt: -.035 }, { x, y, w, h, tilt: .03 }], third: { x: 0, y: y - 4, w: w * .84, h: h * .86, tilt: .02 }, area: { x0: -g.hw + 8, x1: g.hw - 8, y0: top, y1: g.hh - 10 } }; };
  let Z = geo(); const spot = q => ({ x: Z.x + q.x * Z.R, y: Z.y + q.y * Z.R }), sheet = p => ({ x: (p.x - Z.x) / Z.R, y: (p.y - Z.y) / Z.R });
  const legal = h => want === null ? !G.planar(h) : !!G.minor(bare(h), GANG[want]);
  // Lay the dots out so that nobody sits on somebody else's string.
  const tidy = () => { const N = S.nodes, Q = N.map(n => ({ ...n.q })), E = S.graph().edges, gap = Math.max(100, 56 / g.s + 14) / Z.R, /* a finger must fit on the string between two dots */ off = 48 / Z.R, push = (a, b, x, y, k) => { a.x += x * k; a.y += y * k; b.x -= x * k; b.y -= y * k; };
    for (let k = 0; k < 200; k++) { for (let i = 0; i < Q.length; i++) { for (let j = 0; j < i; j++) { const a = Q[i], b = Q[j], d = dist(a, b) || .01; push(a, b, (a.x - b.x) / d, (a.y - b.y) / d, .0022 / Math.max(d, .15)); if (d < gap) push(a, b, (a.x - b.x) / d || 1, (a.y - b.y) / d, (gap - d) * .3); } for (const [a, b] of E) if (a !== i && b !== i) { const p = toSegment(Q[i], Q[a], Q[b]); if (p.d < off) { const l = p.d || 1, x = p.d ? (Q[i].x - p.x) / l : .7, y = p.d ? (Q[i].y - p.y) / l : .7, m = (off - p.d) * .4; Q[i].x += x * m; Q[i].y += y * m; for (const z of [a, b]) { Q[z].x -= x * m * .4; Q[z].y -= y * m * .4; } } } } for (const q of Q) { const r = Math.hypot(q.x, q.y); if (r > 1) { q.x /= r; q.y /= r; } } }
    const cx = (Math.min(...Q.map(q => q.x)) + Math.max(...Q.map(q => q.x))) / 2, cy = (Math.min(...Q.map(q => q.y)) + Math.max(...Q.map(q => q.y))) / 2, z = clamp(.97 / Math.max(.2, ...Q.map(q => Math.hypot(q.x - cx, q.y - cy))), 1, 1.8); for (const q of Q) { q.x = (q.x - cx) * z; q.y = (q.y - cy) * z; } // and always fill the page
    N.forEach((n, i) => { n.q = Q[i]; }); };
  const seeEyes = () => { const h = bare(S.graph()); [0, 1].forEach(w => { if (!found[w]) eyes[w] = G.minor(h, GANG[w]) ? 1 : 0; }); };
  // Masked, all alike, ten of them.
  async function deal(first) {
    busy = S.locked = true; mode = 'squeeze'; reveal = null; view.f = 0; S.nodes.length = S.edges.length = 0; gulps.length = 0; Z = geo(); eyes = [1, 1];
    const N = P10.pos.map(([x, y], i) => { const k = i > 4 ? 1.08 : 1, q = { x: x * k, y: y * k }, p = spot(q); return S.node({ ...p, i, q, eyes: 1, color: PAPER, seed: i * 3 + 1, pop: first ? 1 : 0, note: i }); }); if (!first) for (const n of N) { n.pop = 0; g.sound.pop(n.i); await g.wait(.05); }
    for (const [i, [a, b]] of P10.edges.entries()) { const e = S.edge(N[a], N[b], { color: PAPER, w: 9, grow: first ? 1 : 0, iron: false }); if (!first) { g.tween(e, { grow: 1 }, .25); g.sound.pluck(i, .16); await g.wait(.035); } } S.locked = busy = false;
  }
  S.on.drawNode = (c, n) => { if (reveal !== null && n.who) return drawMember(c, n), true; masked(c, n); return true; };
  function masked(c, n) { // a robber mask, with an eye for everyone who was swallowed
    const t = g.t, k = n.pop !== undefined && n.pop < 1 ? Math.max(.01, 1 - (1 - n.pop) ** 2 * Math.cos(n.pop * 9)) : 1, r = n.r * k, sh = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0; critter(c, { ...n, x: n.x + sh, r, face: false, shape: 'dot' }, t); if (r < 6) return; c.save(); c.translate(n.x + sh, n.y - n.hop); c.scale(1 + n.squash, 1 - n.squash);
    const m = n.eyes, w = r * (m > 1 ? 1.12 : .96), h = r * .4, y = -r * .1, M = new Path2D(`M${-w} ${y - h * .5}Q0 ${y - h * 1.25} ${w} ${y - h * .5}L${w * .96} ${y + h * .55}Q0 ${y + h * 1.2} ${-w * .96} ${y + h * .55}Z`); c.fillStyle = INK; c.fill(M); c.strokeStyle = INK; c.lineWidth = r * .1; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * .95, y); c.lineTo(w * 1.3, y - h * .6 + Math.sin(t * 5 + n.seed) * 2); c.moveTo(w * .95, y); c.lineTo(w * 1.34, y + h * .3 + Math.sin(t * 4 + n.seed) * 2); c.stroke();
    const list = Math.max(2, m), L = g.pointer ? { x: (g.pointer.x - n.x) / 150, y: (g.pointer.y - n.y) / 150 } : { x: Math.sin(t * .7 + n.seed), y: .2 }, er = Math.min(r * .26, w * .84 / list); for (let i = 0; i < list; i++) eye(c, (i - (list - 1) / 2) * er * 2.12, y - (i % 2 && list > 2 ? er * .25 : 0), er, L, (t * .9 + n.seed + i * .1) % 4 < .12 ? 1 : 0, '#fff', INK);
    c.lineWidth = r * .09; c.beginPath(); if (n.mood === 'wow') c.ellipse(0, r * .58, r * .1, r * .14, 0, 0, TAU); else if (n.mood === 'grr') { c.moveTo(-r * .22, r * .6); c.lineTo(r * .22, r * .56); } else c.arc(0, r * .42, r * .2, .2 * Math.PI, .8 * Math.PI); c.stroke(); c.restore();
  }
  const drawMember = (c, n) => { const m = { ...n, ...n.who, y: n.y - 0, r: n.r }; if (n.who.kind === undefined) critter(c, m, g.t, { look: g.pointer }); else drawDot(c, m, g.t, g.pointer); };
  S.on.drawEdge = (c, e) => { let P = S.pts(e); if (e.away) { const { a, b } = e.away; P = P.map((p, i) => ({ x: p.x + (a.x * (12 - i) + b.x * i) / 12 * e.away.k, y: p.y + (a.y * (12 - i) + b.y * i) / 12 * e.away.k })); } if (e.grow < 1) { if (e.grow <= 0) return true; P = P.slice(0, Math.max(2, Math.ceil(13 * e.grow))); }
    if (!e.iron) { c.globalAlpha = 1 - (e.fade ?? 0); yarn(c, P, { color: e.color, w: e.w, seed: e.seed }); c.globalAlpha = 1; return true; }
    c.globalAlpha = 1 - (e.fade ?? 0); rope(c, P, { color: '#3b3a45', w: 11, seed: e.seed, amp: .4, edge: 3 }); c.strokeStyle = '#cfd3e6'; c.lineWidth = 2.6; c.lineCap = 'round'; c.setLineDash([26, 14, 5, 14]); c.beginPath(); P.forEach(p => c.lineTo(p.x - 1.5, p.y - 2.5)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; return true; };
  const clang = (e, k = 0) => { e.iron = true; S.pluck(e, .8, true); g.sound.tone?.call && g.sound.ok() && [1, 2.76, 5.4].forEach((m, i) => g.sound.tone(g.sound.freq(7 + k) * m, .1 / (i + 1), .5 - i * .12)); };
  const settled = () => { // what hangs loose falls off; then see who is left
    for (let more = true; more;) { more = false; for (const n of S.nodes.slice()) if (S.degree(n) < 2) { const e = S.around(n)[0]; if (e) S.drop(e); S.remove(n); gulps.push({ n: { ...n }, t: 0, fall: true }); more = true; } } ops++; tidy(); seeEyes(); const u = unmask(S.graph()); if (u) return finish(u);
    if (ops === 1) once('one', want === null ? 'two dots are one now. still not flat.' : 'the other one is still in there. go on.'); else if (want === null && ops === 2) once('cut', 'or swipe through a string to snip it.'); else if (want === null && ops === 4) once('on', 'go on. make it as small as you can.');
  };
  // Pull a string so short that its two dots become one.
  function squeeze(e) {
    const { a, b } = e, A = { x: a.x, y: a.y }, B = { x: b.x, y: b.y }, M = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; S.drop(e); gulps.push({ n: { ...b }, into: a, dx: B.x - M.x, dy: B.y - M.y, t: 0, string: e }); const seat = { x: (a.q.x + b.q.x) / 2, y: (a.q.y + b.q.y) / 2 };
    for (const f of S.around(b)) { const o = S.other(f, b); if (S.linked(a, o)) { S.drop(f); continue; } if (f.a === b) f.a = a; else f.b = a; f.curve = 0; const h = { x: B.x - M.x, y: B.y - M.y }, z = { x: 0, y: 0 }; f.away = { a: f.a === a ? h : z, b: f.b === a ? h : z, k: 1 }; g.tween(f.away, { k: 0 }, .3, ease.out); }
    for (const f of S.around(a)) if (!f.away?.k) { const h = { x: A.x - M.x, y: A.y - M.y }, z = { x: 0, y: 0 }; f.away = { a: f.a === a ? h : z, b: f.b === a ? h : z, k: 1 }; g.tween(f.away, { k: 0 }, .3, ease.out); }
    a.eyes += b.eyes; a.r = Math.min(44, 29 + (a.eyes - 1) * 4); a.q = seat; a.x = M.x; a.y = M.y; a.vx = a.vy = 0; S.nodes.splice(S.nodes.indexOf(b), 1); for (const k of ['carry', 'cursor', 'sel']) if (S[k] === b || S[k] === e) S[k] = k === 'cursor' ? a : null;
    S.boop(a, 2.2); a.mood = 'wow'; g.after(.6, () => { a.mood = 'calm'; }); g.sound.sweep(620, 190, .14, .2, 'triangle'); g.sound.pop(ops * 2 % 12); g.sparks(M.x, M.y, 8); settled();
  }
  const iOf = e => S.edges.indexOf(e), can = (e, cut) => !e.iron && legal(cut ? without(S.graph(), iOf(e)) : G.squeeze(S.graph(), iOf(e)));
  function touch(e) { if (busy || mode !== 'squeeze') return; if (can(e, 0)) return squeeze(e); if (can(e, 1)) { once('tight' + want, want === null ? 'squeezed, it would lie flat. so: snip.' : 'squeezed, the other one is gone. so: snip.'); S.snap(e); return settled(); } refuse(e); }
  // Without this string it would lie flat. Do not say so: do it.
  async function refuse(e) {
    if (e.iron) { clang(e); S.boop(e.a); S.boop(e.b); return; } const h = without(S.graph(), iOf(e)), pose = want === null ? flatPose(h) : null, N = S.nodes.slice();
    if (!pose) { clang(e); [e.a, e.b].forEach(n => S.shake(n)); g.sound.no(); if (want !== null) { once('slip', 'not that one. the other culprit would slip away.'); eyes[want] = .15; g.after(.5, seeEyes); } return; }
    busy = S.locked = true; const was = N.map(n => ({ ...n.q })), here = N.map(n => n.q), many = told.has('flat') ? .55 : 1; let best = null; for (let k = 0; k < 48; k++) { const a = k % 24 / 24 * TAU, f = k > 23 ? -1 : 1, Q = pose.pos.map(p => ({ x: (p.x * Math.cos(a) - p.y * Math.sin(a)) * f * .96, y: (p.x * Math.sin(a) + p.y * Math.cos(a)) * .96 })), s = Q.reduce((s, q, i) => s + dist(q, here[i]) ** 2, 0); if (!best || s < best.s) best = { s, Q }; }
    g.sound.pluck(3); once('flat', 'without this string: flat.'); N.forEach((n, i) => { n.q = best.Q[i]; n.mood = 'happy'; }); bloom.rooms = pose.rooms.map(r => r.map(i => N[i])); g.tween(e, { fade: 1 }, .15); g.sound.chord([0, 2, 4, 7], .07, .2); await g.tween(bloom, { a: 1 }, .45); await g.wait(.75 * many); N.forEach((n, i) => { n.q = was[i]; n.mood = 'grr'; }); g.tween(bloom, { a: 0 }, .2); await g.wait(.16); e.fade = 0; clang(e); g.after(.5, () => N.forEach(n => { n.mood = 'calm'; })); await g.wait(.2); once('iron', 'so this one is guilty: iron.'); busy = S.locked = false;
  }
  S.on.cut = e => { if (busy) return false; if (!S.press) { touch(e); return false; } return snip(e); };
  // May this string be cut? If not, say why; only a string that can neither be cut nor squeezed is iron.
  const snip = e => { if (can(e, 1)) return true; if (can(e, 0)) { S.pluck(e); once('nocut' + want, want === null ? 'snipped, it would lie flat. tap to squeeze it.' : 'snip it, and the other one slips away. squeeze it.'); } else if (g.t - (e.rang ?? -9) > .6) { e.rang = g.t; refuse(e); } return false; };
  S.on.wasCut = () => settled(); S.on.drop = n => { n.q = sheet(n); const r = Math.hypot(n.q.x, n.q.y); if (r > 1.15) { n.q.x /= r; n.q.y /= r; } const e = S.around(n).map(e => [dist(n, S.other(e, n)), e]).filter(([d, e]) => d < n.r + S.other(e, n).r).sort((a, b) => a[0] - b[0])[0]?.[1]; if (e) { if (can(e, 0)) squeeze(e); else { tidy(); touch(e); } } else tidy(); };
  // Nothing more can go. Masks off.
  async function finish({ who, map }) {
    busy = S.locked = true; reveal = null; S.cursor = S.carry = null; await g.wait(.5); g.say(''); for (const [i, e] of S.edges.filter(e => !e.iron).entries()) { clang(e, i); await g.wait(.07); } g.say('nothing more can go. masks off!'); await g.wait(1.5);
    const N = S.nodes.slice(); reveal = who; N.forEach((n, i) => { n.q = { ...GANG[who].pose[map[i]] }; }); g.sound.whoosh(.4); await g.wait(.55);
    for (const [i, n] of N.entries()) { n.who = member(who, map[i]); n.mood = 'happy'; n.r = 42; gulps.push({ n: { x: n.x, y: n.y }, t: 0, mask: true, vx: (i % 2 ? 1 : -1) * (120 + i * 30) }); S.boop(n, 2.5); g.sound.pop(i * 2); g.sparks(n.x, n.y, 7); await g.wait(.09); } S.edges.forEach(e => { const [a, b] = [map[N.indexOf(e.a)], map[N.indexOf(e.b)]]; e.iron = false; e.color = stringOf(who, a, b); });
    if (who) g.sound.chord([0, 2, 4, 7, 9], .08); else for (const k of [0, 1, 2]) { g.sound.sweep(420 + k * 90, 880 + k * 110, .12, .13, 'triangle', k * .22); g.sound.sweep(880 + k * 110, 480 + k * 60, .26, .12, 'triangle', .13 + k * .22); }
    g.say(who ? 'the five who all hold hands!' : 'the cats and their wishes!'); await g.wait(2.1); g.sound.whoosh(.6); view.who = who; view.n = N.map(n => ({ r: n.r })); await g.tween(view, { f: 1 }, .8, ease.inOut); found[who] = true; count[who] = 1; big = 1; g.tween({ v: 1 }, { v: 0 }, .4, ease.out, f => { big = 1 - f; }); S.nodes.length = S.edges.length = 0; reveal = null; g.sound.bell(); g.sparks(Z.wall[who].x, Z.wall[who].y, 20); await g.wait(.9);
    if (found[0] && found[1]) return shower(); want = 1 - who; g.say('the same tangle. somebody else hides in it, too.'); ops = 0; told.delete('one'); await g.wait(.8); await deal();
  }
  // ── any tangle at all: a shower of random ones. Every one is really squeezed and snipped, by chance, with no culprit in mind
  const MANY = 22, cell = i => { const A = Z.area, w = A.x1 - A.x0, h = A.y1 - A.y0, cols = Math.max(2, Math.round(Math.sqrt(MANY * w / h))), rows = Math.ceil(MANY / cols), y = Math.floor(i / cols), n = y === rows - 1 ? MANY - cols * (rows - 1) : cols; const s = Math.min(w / cols, h / rows); return { x: A.x0 + (i % cols + .5 + (cols - n) / 2) * w / cols + hash(i, 1) * s * .11, y: A.y0 + (y + .5) * h / rows + hash(i, 2) * s * .11, s: s * (.41 + .05 * hash(i, 3)) }; };
  async function shower() {
    g.say('is there a third culprit? try any tangle.'); mode = 'heap'; g.tween({ v: 0 }, { v: 1 }, .6, ease.linear, f => { third = f; }); g.sound.boing(); await g.wait(.5);
    for (let i = 0; i < MANY; i++) { const h = { ...heap(i + 3), i, drop: 0, f: 0, fly: 0, wob: i * 1.7 }; T.push(h); g.tween(h, { drop: 1 }, .7, ease.out).then(() => { if (i % 3 === 0) g.sound.tick(); }); await g.wait(.05); } S.locked = true; busy = false; g.after(3, () => { if (!going) g.say('poke them all.'); });
  }
  const poke = h => { if (h.busy || h.drop < .6) return; h.busy = true; going = true; const k = count[0] + count[1]; g.sound.sweep(700, 260, .13, .13, 'triangle'); g.tween(h, { f: 1 }, .55, ease.linear).then(async () => { if (h.who) g.sound.chord([0, 2, 4].map(x => x + k % 5), .03, .13); else g.sound.sweep(500 + k * 8, 900 + k * 9, .12, .1, 'triangle'); await g.wait(.16); await g.tween(h, { fly: 1 }, .38, ease.in); count[h.who]++; h.done = true; S.kick = { ...S.kick, [h.who]: g.t }; g.sound.tick(); T = T.filter(x => !x.done); if (!T.length && mode === 'heap') end(); }); };
  async function end() { mode = 'end'; await g.wait(.5); g.say(`${count[0]} times the cats. ${count[1]} times the five.`); await g.wait(2.2); g.say('and a third? nobody. never.'); g.sound.bell(); await g.tween(stare, { f: 1 }, .9, ease.back); await g.wait(1.5); g.win({ say: 'whatever will not lie flat hides one of these two.', words: ['minor', 'kuratowski'] }); }
  const near = p => { let best = null, d = 1.25; for (const h of T) if (!h.busy) { const q = cell(h.i), k = Math.max(q.s, 26 / g.s), e = dist(p, q) / k; if (e < d) { d = e; best = h; } } return best; };
  let down = false; deal(true); busy = true; g.say('this one never lies flat. who is to blame?'); g.after(1.7, () => { busy = false; if (!ops) { g.say('tap a string: squeeze it short.'); g.ghost(hint()); } });
  function hint() {
    if (mode === 'heap') { const h = T.find(h => !h.busy); return h ? [{ from: () => cell(h.i) }] : []; } if (busy || mode !== 'squeeze') return [];
    const tied = G.crossings(S.graph(), S.nodes).flatMap(x => [S.edges[x.i], S.edges[x.j]]), knots = e => tied.filter(x => x === e).length, L = S.edges.filter(e => !e.iron).sort((a, b) => knots(a) - knots(b) || Math.abs(S.at(a, .5).x) - Math.abs(S.at(b, .5).x)), bareSpot = e => { let best = null, far = 0; for (let f = .2; f < .81; f += .05) { const p = S.at(e, f), d = Math.min(...S.edges.filter(x => x !== e).map(x => toSegment(p, x.a, x.b).d), ...S.nodes.map(n => dist(n, p) - n.r)); if (d > far && !S.hitNode(p) && S.hitEdge(p) === e) { far = d; best = f; } } return best; } /* where a sloppy finger is safest: as far from everybody else as can be */, Q = [...L.filter(bareSpot), ...L.filter(e => !bareSpot(e))], e = Q.find(e => can(e, 0)) ?? Q.find(e => can(e, 1)); if (!e) return []; const f = bareSpot(e); if (f) return [{ from: () => S.at(e, f) }]; return [{ from: e.a, to: e.b }]; // nowhere to put a finger? then pull one dot onto the other
  }
  return {
    hint, state: () => ({ mode, busy, want, found: found.map(Boolean), count, left: T.length, ops }), legal: (i, cut) => can(S.edges[i], cut), heaps: () => T.filter(h => !h.busy).map(h => cell(h.i)),
    down(p) { if (mode === 'squeeze') return false; down = true; const h = mode === 'heap' && near(p); if (h) poke(h); return true; }, move(p) { if (mode === 'squeeze') return false; if (down && mode === 'heap') { const h = near(p); if (h) poke(h); } return true; }, up() { if (mode === 'squeeze') return false; down = false; return true; },
    key(k) { if (mode === 'heap' && (k === 'Enter' || k === ' ' || k.startsWith('Arrow'))) { const h = T.find(h => !h.busy); if (h) poke(h); return true; } if ((k === 'Backspace' || k === 'Delete' || k === 'x') && S.cursor?.a && !busy) { const e = S.cursor; if (snip(e)) { S.cursor = e.a; S.snap(e); settled(); } return true; } },
    update(dt) {
      Z = geo(); if (reveal !== null) S.cursor = null; for (const n of S.nodes) { const p = spot(n.q); n.hx = p.x; n.hy = p.y; }
      if (view.f > 0 && S.nodes.length) { const W = Z.wall[view.who], k = view.f; S.nodes.forEach((n, i) => { const p = spot(n.q); n.x = lerp(p.x, W.x + n.q.x * 78 * W.w / 216, k); n.y = lerp(p.y, W.y + n.q.y * 78 * W.w / 216, k); n.vx = n.vy = 0; n.r = lerp(view.n[i].r, 17 * W.w / 216, k); }); S.edges.forEach(e => { e.w = lerp(9, 6, k); }); }
      for (const q of gulps) q.t += dt / (q.fall || q.mask ? .9 : .3); for (let i = gulps.length; i--;) if (gulps[i].t >= 1) gulps.splice(i, 1);
    },
    under(c, t) {
      Z.wall.forEach((W, k) => poster(c, W, k, t)); if (third) { const W = Z.third, f = stare.f, k = 1 + f * (Z.side ? 1.9 : 1.7); poster(c, { ...W, x: W.x, y: lerp(W.y - (1 - ease.back(third)) * 260, (Z.area.y0 + Z.area.y1) / 2 - (Z.side ? 60 : 0), f), k }, 2, t); }
      if (bloom.a) { c.globalAlpha = bloom.a; bloom.rooms.forEach((r, i) => { c.fillStyle = ROOMS[i % 6]; c.beginPath(); r.forEach(n => c.lineTo(n.x, n.y)); c.fill(); }); c.globalAlpha = 1; }
      for (const q of gulps) if (q.into) { const k = (1 - q.t) ** 2, a = q.into, p = { x: a.x + q.dx * k, y: a.y + q.dy * k }; yarn(c, [{ x: a.x - q.dx * k, y: a.y - q.dy * k }, p], { color: PAPER, w: 9 + (1 - k) * 8 }); masked(c, { ...q.n, ...p, squash: 0, hop: 0, pop: 1, r: q.n.r * (.4 + .6 * k) }); }
    },
    over(c, t) {
      if (reveal === null && !view.f && S.nodes.length) for (const x of G.crossings(S.graph(), S.nodes)) { const e = S.edges[x.i], f = S.edges[x.j]; if (e.grow > .9 && f.grow > .9 && !e.fade && !f.fade) knot(c, x.x, x.y, 13, t, x.i * 5 + x.j); } // still not flat
      for (const q of gulps) if (q.fall) masked(c, { ...q.n, y: q.n.y + q.t * q.t * 900, r: q.n.r }); else if (q.mask) { c.save(); c.translate(q.n.x + q.vx * q.t, q.n.y - 260 * q.t + 700 * q.t * q.t); c.rotate(q.t * 6 * Math.sign(q.vx)); c.globalAlpha = 1 - q.t ** 3; c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, 34, 14, 0, 0, TAU); c.fill(); c.fillStyle = Z.side ? '#ff9326' : '#ff9326'; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 13, 0, 7, 0, TAU); c.fill(); } c.restore(); }
      for (const h of T) { const q = cell(h.i), W = Z.wall[h.who], b = Math.sin(t * 2 + h.wob) * 4, f = h.fly, jit = h.busy && h.f < 1 ? Math.sin(t * 70 + h.i) * 4 : 0; drawHeap(c, h, lerp(q.x, W.x, f) + jit, lerp(q.y - (1 - h.drop) * (q.y - g.full.y + 90), W.y, f) + b * (1 - f) - Math.sin(f * Math.PI) * 60, q.s * (1 - f * .6) * (1 + Math.sin(h.f * Math.PI) * -.18), h.f, t); }
    },
  };
  // Wanted. Black shapes with eyes, until they are caught. The third one never is.
  function poster(c, W, k, t) {
    const kick = Math.max(0, 1 - (t - (S.kick?.[k] ?? -9)) * 5), z = 1 + kick * .07 + (big && view.who === k ? big * .16 : 0) + (W.k ?? 1) - 1, w = W.w, h = W.h; c.save(); c.translate(W.x, W.y); c.rotate(W.tilt + Math.sin(t * .9 + k * 2) * .008); c.scale(z, z); const B = new Path2D(`M${-w / 2} ${-h / 2 + 3}L${w / 2 - 2} ${-h / 2}L${w / 2} ${h / 2 - 4}L${-w / 2 + 4} ${h / 2}Z`), got = found[k]; print(c, B, { fill: got ? TINT[k] : PAPER, lw: 5, off: 5 }); c.fillStyle = INK; c.beginPath(); c.arc(0, -h / 2 + 11, 5, 0, TAU); c.fill();
    const s = w / 216; if (got) { mug(c, k, 0, mode === 'squeeze' ? 0 : -10 * s, 78 * s, t, { mood: 'happy' }); if (mode !== 'squeeze') text(c, count[k], 0, h / 2 - 27 * s, 40 * s, { weight: 800 }); }
    else if (k < 2) { const R = 62 * s, open = eyes[k]; c.fillStyle = INK; c.fill(blob(0, 6 * s, R, { shape: k ? 'star' : 'cloud', seed: 6 + k, n: 40, amp: .03 })); for (const d of [-1, 1]) eye(c, d * R * .34, -R * .02, R * .24, g.pointer ? { x: (g.pointer.x - W.x) / 200, y: (g.pointer.y - W.y) / 200 } : { x: Math.sin(t), y: .3 }, open === 1 ? ((t + k) % 3.7 < .12 ? 1 : 0) : open || 1, '#fff', open ? INK : '#fff'); text(c, '?', 0, h / 2 - 26 * s, 40 * s, { weight: 800 }); }
    else { text(c, '?', 0, 4, h * .62, { weight: 800, color: '#d9d2c2' }); c.strokeStyle = INK; c.lineWidth = 1.8; for (let i = 0; i < 5; i++) { const a = i / 4 * Math.PI / 2; c.beginPath(); c.moveTo(-w / 2 + 3, -h / 2 + 3); c.lineTo(-w / 2 + 3 + Math.cos(a) * w * .36, -h / 2 + 3 + Math.sin(a) * w * .36); c.stroke(); } for (const q of [.14, .24, .33]) { c.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 4 * Math.PI / 2; const x = -w / 2 + 3 + Math.cos(a) * w * q, y = -h / 2 + 3 + Math.sin(a) * w * q; if (!i) c.moveTo(x, y); else { const m = a - Math.PI / 8; c.quadraticCurveTo(-w / 2 + 3 + Math.cos(m) * w * q * .84, -h / 2 + 3 + Math.sin(m) * w * q * .84, x, y); } } c.stroke(); }
      const y = -h * .05 + Math.sin(t * .8) * h * .13, x = w * .27; c.beginPath(); c.moveTo(x, -h / 2 + 3); c.lineTo(x, y); c.stroke(); c.fillStyle = INK; c.lineWidth = 2.6; for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + d * 13, y - 9 + i * 5, x + d * 17, y - 3 + i * 7 + Math.sin(t * 6 + i) * 1.5); c.stroke(); } c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); for (const d of [-1, 1]) eye(c, x + d * 4, y, 3.4, { x: Math.sin(t), y: 0 }, mode === 'end' ? 1 : 0, '#fff', '#fff'); text(c, 0, -w * .02, h / 2 - 20, 30, { weight: 800 }); }
    c.restore();
  }
}
