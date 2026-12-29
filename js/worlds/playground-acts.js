// Tap a face of the portrait and the graph performs it. Every act gets c:
//   g, S, F (what is known), last (the dot touched last), say(str), beat(sec) (only goes on while this act is still on stage),
//   to(points) (dots glide to new homes and stay), lend(points) (they go back afterwards), and c.under / c.over / c.tick, drawn and run every frame.
// Looks live in n.show / e.show = {color, mood, glyph, alpha, w, dash, faint}; they are wiped when the act ends.
import { TAU, clamp, dist, lerp, ease, toSegment } from '../util.js';
import { INK, PAPER, blob, mix, print, rope, text } from '../ink.js';
import { hero } from '../critter.js';
import * as G from '../graph.js';
import * as M from './playground-maths.js';
import { HUES, PAINT, fmt } from './playground-ui.js';

const HOT = '#ff4f9a', tint = (h, f = .68) => mix(h, PAPER, f), many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const between = (S, a, b) => S.edges.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a));
// A soft skin around some dots and the lines among them.
function skin(ctx, S, dots, color, grow = 1) {
  const has = new Set(dots), r = (S.nodes[0]?.r ?? 20) + 17; ctx.strokeStyle = ctx.fillStyle = color; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = r * 1.7 * grow; ctx.beginPath(); for (const e of S.edges) if (has.has(e.a) && has.has(e.b)) { ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); } ctx.stroke();
  dots.forEach((n, i) => ctx.fill(blob(n.x, n.y, (r + 5) * grow, { seed: i, n: 12 })));
}
const tag = (ctx, n, str, fill = PAPER, color = INK, t = 0) => { const q = Math.max(15, n.r * .72), x = n.x + n.r * .85, y = n.y - n.r * .85 - (n.hop ?? 0); print(ctx, blob(x, y, q, { n: 10, seed: n.seed }), { fill, lw: 3, off: 0 }); text(ctx, str, x, y + 1, q * (String(str).length > 1 ? 1.05 : 1.3), { weight: 800, color }); };
const cross = (ctx, x, y, r, t) => { const k = r * (1 + Math.sin(t * 7) * .1); for (const [w, c] of [[13, INK], [7, '#ff5136']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke(); } };
const fadeAll = (S, a = .35) => { S.nodes.forEach(n => { n.show.alpha = a; }); S.edges.forEach(e => { e.show = { faint: true }; }); };
const homes = S => S.nodes.map(n => ({ x: n.hx, y: n.hy }));
const pace = (n, total, most) => Math.min(most, total / Math.max(1, n));
// The hero walks a list of dots along lines. onStep(line, dot, i).
async function stroll(c, path, lines, sec, onStep) {
  const { S } = c; S.putWalker(S.nodes[path[0]], { r: clamp(S.nodes[0].r * .82, 13, 24) }); c.g.sound.boing(); await c.beat(.35);
  for (let i = 1; i < path.length; i++) { const a = S.nodes[path[i - 1]], b = S.nodes[path[i]], e = lines ? S.edges[lines[i - 1]] : between(S, a, b); if (!e) return; S.walker.speed = Math.max(300, dist(a, b)) / sec; const there = new Promise(ok => { S.on.arrive = () => ok(); }); S.stepAlong(e, a, b); await there; if (!c.on()) await new Promise(() => {}); onStep?.(e, b, i); }
  S.walker.mood = 'happy';
}
// A rolling pin the height of the page, pushed by the hero. at(x) fires as it passes.
function pin(ctx, x, t, F, H) {
  const w = 74, top = -H - 6, bot = H + 6; ctx.fillStyle = '#f3ead7'; ctx.fillRect(F.x, top + 14, Math.max(0, x - w / 2 - F.x), bot - top - 28); // rolled paper is smooth paper
}
function pinTop(ctx, x, t, H, gifts) {
  const w = 74, top = -H - 6, bot = H + 6; for (const y of [top - 34, bot - 6]) print(ctx, new Path2D(`M${x - 13} ${y}h26v40h-26Z`), { fill: '#ff5136', lw: 4, off: 2 });
  const P = new Path2D(); P.roundRect(x - w / 2, top, w, bot - top, 22); print(ctx, P, { fill: '#e8a35c', lw: 5, off: 4 }); ctx.save(); ctx.clip(P); ctx.strokeStyle = '#b97a35'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 0; i < 5; i++) { const q = ((i / 5 + x / 330) % 1 + 1) % 1, gx = x - w / 2 * Math.cos(q * Math.PI), k = Math.sin(q * Math.PI); ctx.globalAlpha = k; for (let y = top + 24 + i * 37 % 60; y < bot; y += 150) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + 62); ctx.stroke(); } } ctx.restore();
  hero(ctx, x - 82, Math.sin(t * 3) * 10, 40, t, { walking: true, step: t * 13, face: 1, mood: 'happy', gifts, rot: .16 });
}
async function layFlat(c, roll) { // work it out while the pin rolls in
  const { g, S, F } = c, W = g.hw * 2 - 60, H = g.hh * 2 - 60; let P = null; const gen = M.flatten(F.g, W, H, Math.max(50, S.nodes[0].r * 3)); for (;;) { const until = performance.now() + 11; let r; do r = gen.next(); while (!r.done && performance.now() < until); if (r.done) { P = r.value; break; } await c.beat(0); }
  if (!roll) { c.to(P); return; } const p = { x: g.full.x - 160 }, left = p.x, end = g.full.x + g.full.w + 190, was = homes(S); let passed = -Infinity; c.under = ctx => pin(ctx, p.x, g.t, g.full, g.hh); c.over = ctx => pinTop(ctx, p.x, g.t, g.hh, g.gifts); g.sound.noise(1.9, 180, .16, 420);
  c.tick = () => { S.nodes.forEach((n, i) => { if (was[i].x > passed && was[i].x <= p.x) { n.hx = P[i].x; n.hy = P[i].y; n.sv += 5; n.show.mood = 'dizzy'; g.sound.note(i % 12, .12); } }); passed = p.x; };
  await new Promise(ok => g.tween(p, { x: end }, clamp((end - left) / 900, 1.3, 2.1), ease.linear).then(() => c.on() && ok())); c.to(P); c.under = c.over = c.tick = null; S.nodes.forEach(n => { n.show.mood = 'happy'; });
}

export const ACTS = {
  async dots(c) { const { S, g } = c, n = S.nodes.length, q = pace(n, 3, .17); let at = 0; c.say(many(n, 'dot') + '.'); c.over = ctx => { for (let i = 0; i < at; i++) tag(ctx, S.nodes[i], i + 1, i % 2 ? '#ffd400' : PAPER); }; for (let i = 0; i < n; i++) { const d = S.nodes[i]; at = i + 1; d.show.mood = 'happy'; S.hop(d, 240); g.sound.note(i % 15, .2); await c.beat(q); } },
  async lines(c) {
    const { S, g } = c, m = S.edges.length, q = pace(m, 3, .17); c.say(many(m, 'line') + '.'); for (const [i, e] of S.edges.entries()) { e.show.color = HOT; S.pluck(e, 1.2, true); g.sound.pluck(i % 15, .22); await c.beat(q); } if (!m) return; await c.beat(.7);
    const d = G.degrees(c.F.g); c.over = ctx => S.nodes.forEach((n, i) => tag(ctx, n, d[i], i % 2 ? '#ffd400' : PAPER)); S.nodes.forEach(n => S.boop(n, 1)); g.sound.chord([0, 4, 7]); c.say(`${many(m, 'line')}, ${2 * m} hands.`);
  },
  async clumps(c) {
    const { S, g, F } = c, C = F.clumps.map(l => ({ dots: l.map(v => S.nodes[v]), k: 0 })); c.under = ctx => C.forEach((x, i) => x.k > .02 && skin(ctx, S, x.dots, tint(PAINT[i % PAINT.length], .5), x.k)); c.say(C.length === 1 ? 'all one clump.' : `${C.length} clumps.`); const q = pace(C.length, 3, .5);
    for (const [i, x] of C.entries()) { g.tween(x, { k: 1 }, .4, ease.back); x.dots.forEach(n => { S.hop(n, 260); n.show.mood = 'happy'; }); g.sound.note(i * 2 % 14, .26, 0, 1); await c.beat(q); }
  },
  async tree(c) {
    const { S, g, F } = c, m = F.m, extra = m - F.n + F.clumps.length, root = c.last ? S.nodes.indexOf(c.last) : -1;
    if (extra) { // the smallest way round, then what must go
      const L = F.loop, on = new Set(L.map(v => S.nodes[v])); c.say(`a loop of ${L.length}.`); fadeAll(S); for (let i = 0; i <= L.length; i++) { const a = S.nodes[L[i % L.length]], b = S.nodes[L[(i + 1) % L.length]]; a.show.alpha = 1; a.show.color = HUES[2]; a.show.mood = 'wow'; S.hop(a, 220); if (i < L.length) { const e = between(S, a, b); e.show = { color: HOT }; S.pluck(e, 1, true); g.sound.note(i * 2 % 13, .25); } await c.beat(pace(L.length, 2, .24)); } await c.beat(1.1); void on; }
    const H = M.hang(F.g, g.hw * 2 - 50, g.hh * 2 - 50, root, Math.max(70, S.nodes[0].r * 2.8)), spare = new Set(H.spare), pull = { k: 1 };
    S.nodes.forEach(n => { n.show = { mood: 'calm' }; }); S.edges.forEach((e, i) => { e.show = spare.has(i) ? { color: '#ff5136', w: .55, alpha: .55, dash: true } : { color: '#86d63f' }; e.slack = spare.has(i); }); g.sound.whoosh(.4);
    S.nodes.forEach(n => { n.vy += 500; }); c.lend(H.pts); const tops = S.nodes.filter((n, i) => H.depth[i] === 0); c.under = ctx => { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.setLineDash([1, 12]); for (const n of tops) { ctx.beginPath(); ctx.moveTo(n.hx, g.full.y); ctx.lineTo(n.x, n.y); ctx.stroke(); } ctx.setLineDash([]); }; c.tick = (dt, t) => { S.nodes.forEach((n, i) => { n.vx += Math.cos(t * 1.5 - H.depth[i] * .5) * Math.min(5, H.depth[i]) * 70 * dt * pull.k; }); S.edges.forEach((e, i) => { e.sag = spare.has(i) ? 22 : 0; }); };
    if (extra) c.say(`without ${extra === 1 ? 'that one' : `those ${extra}`}, ${F.clumps.length > 1 ? 'trees' : 'a tree'}.`); else c.say(F.clumps.length > 1 ? `a forest. ${F.clumps.length} trees.` : F.n === 1 ? 'a very small tree.' : 'a tree. no way around.');
    await c.beat(.5); S.nodes.forEach((n, i) => g.after(H.depth[i] * .1, () => c.on() && (S.boop(n, 1), g.sound.note(12 - H.depth[i] * 2, .1))));
  },
  async stroke(c) {
    const { S, g, F } = c, w = F.stroke; if (w.why === 'none') { c.say('no lines to walk.'); return; }
    if (w.walk) { const { dots, lines } = w.walk; c.say('every line, once.'); S.edges.forEach(e => { e.show = { faint: true }; }); await stroll(c, dots, lines, pace(lines.length, 9, .36), (e, n) => { e.show = { color: HOT }; n.show.mood = 'happy'; g.sound.note(3 + S.nodes.indexOf(n) % 12, .16); }); S.edges.forEach(e => S.pluck(e, 1, true)); g.sound.win(); c.say(w.home ? 'every line, once. and home.' : 'every line, once.'); return; }
    if (w.why === 'apart') { c.under = ctx => F.clumps.forEach((l, i) => l.length > 1 && skin(ctx, S, l.map(v => S.nodes[v]), tint(PAINT[i % 10], .5))); c.say('no line between these clumps.'); g.sound.no(); return; }
    const deg = G.degrees(F.g), bad = w.bad.map(v => S.nodes[v]); S.nodes.forEach(n => { n.show.color = '#e9e0cd'; }); S.edges.forEach(e => { e.show.color = '#f1eadb'; }); c.say(w.why === 'odd' ? 'who has an odd number?' : 'the arrows push back.');
    const seen = new Set(); c.over = ctx => bad.forEach(n => seen.has(n) && tag(ctx, n, deg[S.nodes.indexOf(n)], '#ff5136', '#fff')); for (const n of bad) { seen.add(n); n.show = { color: '#ff5136', mood: 'wow' }; S.hop(n, 300); g.sound.note(seen.size % 12 + 2, .24); await c.beat(pace(bad.length, 2.4, .3)); }
    await c.beat(.5); if (w.why === 'odd') { c.say(`${bad.length} odd dots. two at most.`); g.sound.no(); }
  },
  async visit(c) {
    const { S, g, F } = c, v = F.visit, go = async (P, home) => { S.edges.forEach(e => { e.show = { faint: true }; }); const L = home ? [...P, P[0]] : P; S.nodes[P[0]].show = { color: HOT, mood: 'happy' }; await stroll(c, L, null, pace(L.length, 8, .34), (e, n) => { e.show = { color: HOT }; n.show = { color: HOT, mood: 'happy' }; S.hop(n, 200); g.sound.note(S.nodes.indexOf(n) % 13, .18); }); };
    if (v.path && F.n === 1) { c.say('everyone is here already.'); S.nodes.forEach(n => S.hop(n)); return; }
    if (v.path) { c.say('everyone, once.'); await go(v.path, v.loop); g.sound.win(); c.say(v.loop ? 'everyone, once. and home.' : v.sure && F.n > 2 ? 'everyone, once. no way home.' : 'everyone, once.'); return; }
    if (v.gap && !v.gap.cut.length) return ACTS.clumps(c);
    if (v.gap) { // lift these few away, and count what falls apart
      const cut = v.gap.cut.map(i => S.nodes[i]), k = cut.length, off = new Set(cut), rest = G.components({ n: F.n, edges: F.g.edges.filter(([a, b]) => !off.has(S.nodes[a]) && !off.has(S.nodes[b])) }), P = []; rest.comp.forEach((q, i) => { if (!off.has(S.nodes[i])) (P[q] ??= { dots: [], k: 0 }).dots.push(S.nodes[i]); }); const L = P.filter(Boolean);
      c.say(`take away ${k === 1 ? 'this one' : `these ${k}`}.`); cut.forEach(n => { n.show = { color: '#ff5136', mood: 'wow' }; S.hop(n, 380); }); g.sound.pop(3); await c.beat(1.1); cut.forEach(n => { n.show = { color: '#ff5136', alpha: .22, mood: 'sleep' }; S.around(n).forEach(e => { e.show = { faint: true }; }); }); g.sound.snip(); let at = 0;
      c.under = ctx => L.forEach((x, i) => x.k > .02 && skin(ctx, S, x.dots, tint(PAINT[i % 10], .5), x.k)); c.over = ctx => L.forEach((x, i) => i < at && tag(ctx, x.dots[0], i + 1, HUES[2])); for (const x of L) { at++; g.tween(x, { k: 1 }, .3, ease.back); g.sound.note(at * 2 % 14, .26); await c.beat(pace(L.length, 2.6, .36)); }
      await c.beat(.3); c.say(`${L.length} pieces. ${k === 1 ? 'one dot joins' : `${k} dots join`} ${k + 1}.`); await c.beat(2.6); c.say('someone is always left out.'); return;
    }
    if (!v.sure) { c.say('too many ways to try.'); S.nodes.forEach(n => { n.show.mood = 'dizzy'; }); g.sound.no(); return; }
    c.say('every way was tried.'); await go(v.best, false); S.walker.mood = 'sad'; const met = new Set(v.best); S.nodes.forEach((n, i) => { if (!met.has(i)) { n.show = { color: '#ff5136', mood: 'sad' }; S.shake(n); } }); g.sound.no(); c.say('someone is always left out.');
  },
  async camps(c) {
    const { S, g, F } = c; const tall = g.tall;
    if (!F.camps.side) { const L = F.camps.oddLoop; fadeAll(S); c.say('this side. that side. this side…'); for (let i = 0; i <= L.length; i++) { const n = S.nodes[L[i % L.length]], e = between(S, n, S.nodes[L[(i + 1) % L.length]]); n.show = { color: HUES[i % 2], mood: 'happy' }; S.hop(n, 260); g.sound.note(i % 2 ? 7 : 3, .25); if (i < L.length) e.show = { color: PAPER }; if (i === L.length) { n.show.mood = 'dizzy'; const f = S.nodes[L[L.length - 1]]; between(S, n, f).show.color = '#ff5136'; g.sound.no(); S.shake(n); } await c.beat(pace(L.length, 3, .5)); }
      const n = S.nodes[L[0]]; c.tick = (dt, t) => { n.show.color = HUES[Math.floor(t * 4) % 2]; }; c.say(`a loop of ${L.length}. odd.`); return; }
    // even out the shores: a clump may stand either way round
    const side = F.camps.side.slice(); let bal = 0; [...F.clumps].sort((a, b) => b.length - a.length).forEach(l => { const d = l.reduce((s, v) => s + (side[v] ? 1 : -1), 0); if (d * bal > 0) { l.forEach(v => { side[v] = 1 - side[v]; }); bal -= d; } else bal += d; });
    const w = tall ? g.hw : g.hh, far = tall ? g.hh : g.hw, A = M.near(F.g), row = [0, 1].map(s => side.map((x, v) => x === s ? v : -1).filter(v => v >= 0)), pos = Array(F.n).fill(0); row.forEach(R => R.sort((a, b) => tall ? S.nodes[a].x - S.nodes[b].x : S.nodes[a].y - S.nodes[b].y));
    const put = R => R.forEach((v, i) => { pos[v] = R.length > 1 ? i / (R.length - 1) - .5 : 0; }); row.forEach(put); for (let k = 0; k < 14; k++) { const R = row[k % 2]; const m = new Map(R.map(v => [v, A[v].length ? A[v].reduce((s, u) => s + pos[u], 0) / A[v].length : pos[v]])); R.sort((a, b) => m.get(a) - m.get(b)); put(R); }
    const P = Array(F.n); row.forEach((R, s) => { const gap = (w * 2 - 90) / Math.max(1, R.length - 1), lanes = Math.min(3, Math.ceil(S.nodes[0].r * 2.3 / Math.max(1, gap))), span = Math.min(w * 2 - 90, R.length * 170); R.forEach((v, i) => { const a = R.length > 1 ? (i / (R.length - 1) - .5) * span : 0, b = (s ? 1 : -1) * (Math.min(far * .62, 330) + (i % lanes) * S.nodes[0].r * 1.9 * (lanes > 1 ? 1 : 0)); P[v] = tall ? { x: a, y: b } : { x: b, y: a }; }); });
    const k = { a: 0 }; g.tween(k, { a: 1 }, .7, ease.out); g.sound.whoosh(.6); c.say('two camps. all lines cross over.'); c.lend(P); S.nodes.forEach((n, i) => { n.show = { color: HUES[side[i]], mood: 'happy' }; });
    c.under = (ctx, t) => { const Q = g.full, L = tall ? Q.w : Q.h, o = tall ? Q.x : Q.y, wave = (d, s) => { const O = []; for (let i = 0; i <= 14; i++) { const q = o + L * i / 14, z = d * (54 * k.a) + Math.sin(i * 1.4 + t * 1.2 + s) * 7 * k.a; O.push(tall ? [q, z] : [z, q]); } return O; }; ctx.globalAlpha = k.a; ctx.fillStyle = '#ffe3ee'; tall ? ctx.fillRect(Q.x, Q.y, Q.w, -Q.y) : ctx.fillRect(Q.x, Q.y, -Q.x, Q.h); ctx.fillStyle = '#e0e8ff'; tall ? ctx.fillRect(Q.x, 0, Q.w, Q.h) : ctx.fillRect(0, Q.y, Q.w, Q.h); ctx.beginPath(); for (const p of wave(-1, 0)) ctx.lineTo(...p); for (const p of wave(1, 2).reverse()) ctx.lineTo(...p); ctx.closePath(); ctx.fillStyle = '#9fdcff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; for (const s of [wave(-1, 0), wave(1, 2)]) { ctx.beginPath(); for (const p of s) ctx.lineTo(...p); ctx.stroke(); } ctx.globalAlpha = 1; };
    await c.beat(.6); S.nodes.forEach((n, i) => g.after(i * .02, () => S.hop(n, 200))); g.sound.chord([0, 4, 7, 9]);
  },
  async colours(c) {
    const { S, g, F } = c, { k, paint, sure } = F.few, many2 = S.nodes.length; S.nodes.forEach(n => { n.show = { color: PAPER, mood: 'calm' }; }); S.edges.forEach(e => { e.show.color = '#f1eadb'; }); c.say(k === 1 ? 'one colour. nobody touches.' : 'neighbours never match.'); const order = paint.map((x, i) => [x, S.nodes[i].x, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const [x, , i] of order) { const n = S.nodes[i]; n.show = { color: PAINT[x % PAINT.length], mood: 'happy', glyph: k > PAINT.length || (k > 6 && n.r > 14) ? x + 1 : undefined }; S.boop(n, 1.6); g.sparks(n.x, n.y, 3, [PAINT[x % 10]]); g.sound.note(x * 2 % 14, .22); await c.beat(pace(many2, 2.6, .16)); }
    await c.beat(.4); g.sound.win(); if (k > 1) c.say(sure ? `${k} colours. never fewer.` : `${k} colours. maybe fewer.`);
  },
  async flat(c) {
    const { S, g, F } = c, X = G.crossings(F.g, homes(S)); let show = X; c.over = (ctx, t) => show.forEach(p => cross(ctx, p.x, p.y, 9, t));
    if (F.flat) { if (!X.length) { c.say('flat already. nothing crosses.'); S.nodes.forEach(n => { n.sv += 6; n.show.mood = 'happy'; }); g.sound.chord([0, 4, 7]); return; } c.say(`${many(X.length, 'crossing')}. none needed.`); g.sound.no(); await c.beat(1); show = []; await layFlat(c, true); g.sound.win(); S.edges.forEach(e => { e.show.color = HUES[2]; S.pluck(e, .8, true); }); c.say('flat. nothing crosses.'); return; }
    // Not flat, ever: pull out the knot.
    const K = F.knot, six = K.kind === 'wells', on = new Set(K.lines), post = new Map(K.posts.map((v, i) => [v, i])), inn = new Set(K.paths.flat()); c.say('something here will not lie flat.'); S.nodes.forEach(n => { n.show.mood = 'dizzy'; }); g.sound.boing(); await c.beat(1.3); show = []; fadeAll(S); K.lines.forEach(i => { S.edges[i].show = { color: HOT }; });
    const w = Math.min(g.hw * .78, g.hh * 1.25), h = Math.min(g.hh * .74, g.hw * 1.05), P = homes(S), at = M.STUBBORN[K.kind].map(([x, y]) => ({ x: x * w, y: y * h })); for (const p of K.paths) { const a = at[post.get(p[0])], b = at[post.get(p[p.length - 1])]; p.forEach((v, i) => { const f = i / (p.length - 1); P[v] = { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) }; }); }
    const rest = S.nodes.map((n, i) => i).filter(i => !inn.has(i)).sort((a, b) => Math.atan2(P[a].y, P[a].x) - Math.atan2(P[b].y, P[b].x)); const taken = [...inn].map(v => P[v]), skel = K.paths.map(p => [P[p[0]], P[p[p.length - 1]]]);
    rest.forEach((v, i) => { let far = -1; for (let k = 0; k < 40; k++) { const q = ((i + .5) / rest.length + k / 40) * TAU - Math.PI, p = { x: clamp(Math.cos(q) * g.hw * 1.35, -g.hw + 30, g.hw - 30), y: clamp(Math.sin(q) * g.hh * 1.35, -g.hh + 30, g.hh - 30) }, d = Math.min(130, ...taken.map(t => dist(t, p)), ...skel.map(([a, b]) => toSegment(p, a, b).d * 1.6)) - Math.min(k, 40 - k) * 2; if (d > far) { far = d; P[v] = p; } } taken.push(P[v]); }); // everyone else steps back to watch
    S.nodes.forEach((n, i) => { n.show = post.has(i) ? { color: six ? (post.get(i) < 3 ? HUES[0] : HUES[1]) : HUES[2], mood: 'grr' } : inn.has(i) ? { color: PAPER, mood: 'calm' } : { alpha: .3, mood: 'wow' }; }); g.sound.whoosh(.5); c.lend(P); c.say(six ? 'three houses, three wells inside.' : 'five who all know each other.'); await c.beat(2.6);
    const E = K.lines.map(i => F.g.edges[i]), Z = G.crossings({ n: F.n, edges: E }, P)[0]; if (Z) c.over = (ctx, t) => cross(ctx, Z.x, Z.y, 17, t); g.sound.no(); K.posts.forEach(v => S.shake(S.nodes[v])); c.say('one crossing always stays.');
  },
  async far(c) {
    const { S, g, F } = c, touched = c.last && S.nodes.includes(c.last), src = touched ? S.nodes.indexOf(c.last) : F.far.path[0] ?? 0, { dist: D } = distances(F.g, src), deep = Math.max(...D.filter(x => x < Infinity)), n0 = S.nodes[src], R = []; S.nodes.forEach(n => { n.show = { color: '#f1eadb', mood: 'sleep' }; }); S.edges.forEach(e => { e.show.color = '#f1eadb'; }); c.under = (ctx, t) => { for (const r of R) { const q = g.t - r; ctx.strokeStyle = '#9fc0ff'; ctx.lineWidth = Math.max(0, 12 * (1 - q / 1.6)); ctx.beginPath(); ctx.arc(n0.x, n0.y, 30 + q * 520, 0, TAU); if (q < 1.6) ctx.stroke(); } };
    let far = -1; c.over = ctx => S.nodes.forEach((n, i) => { if (D[i] <= far) tag(ctx, n, D[i]); }); for (let d = 0; d <= deep; d++) { far = d; R.push(g.t); S.nodes.forEach((n, i) => { if (D[i] === d) { n.show = { color: PAINT[d % PAINT.length], mood: 'happy' }; S.hop(n, 300); } }); S.edges.forEach((e, i) => { const [a, b] = F.g.edges[i]; if (Math.min(D[a], D[b]) === d - 1 && Math.max(D[a], D[b]) === d) { e.show.color = PAINT[(d - 1) % 10]; S.pluck(e, 1, true); } }); g.sound.note(d * 2 % 15, .3, 0, 1); c.say(d === 0 ? 'say something here…' : `${many(d, 'step')} away.`); await c.beat(deep > 8 ? .32 : .55); }
    await c.beat(.5); if (F.far.x === Infinity) { c.say(touched && deep < Infinity && D.every(x => x < Infinity) ? 'from elsewhere, some never hear it.' : 'some never hear it.'); g.sound.no(); return; } if (F.n < 2) return;
    const p = F.far.path; let seen = 0; c.over = ctx => { for (let i = 1; i < seen; i++) tag(ctx, S.nodes[p[i]], i); }; S.nodes.forEach(n => { n.show = { alpha: .35, mood: 'calm' }; }); S.edges.forEach(e => { e.show = { faint: true }; }); c.say(`furthest pair: ${many(F.far.x, 'step')}.`); for (let i = 0; i < p.length; i++) { const n = S.nodes[p[i]]; n.show = { color: HUES[2], mood: 'happy' }; seen = i + 1; S.hop(n); if (i) between(S, S.nodes[p[i - 1]], n).show = { color: HOT }; g.sound.note(i * 2 % 15, .28); await c.beat(pace(p.length, 2.5, .24)); }
  },
  async rooms(c) {
    const { S, g, F } = c; if (!F.flat) { c.say('no rooms until it lies flat.'); g.sound.no(); S.nodes.forEach(n => { n.show.mood = 'sleep'; }); return; }
    if (G.crossings(F.g, homes(S)).length) { await layFlat(c, true); await c.beat(.3); }
    const top = Math.min(110, g.hh * .25); if (homes(S).some(p => p.y < -g.hh + top)) c.lend(homes(S).map(p => ({ x: p.x, y: p.y * (1 - top / 2 / g.hh) + top / 2 }))); // room for the sum
    const pts = homes(S), mid = r => r.walk.reduce((s, v) => s + pts[v].x + pts[v].y * 2.6, 0) / r.walk.length, R = M.roomsOf(F.g, pts).sort((a, b) => mid(a) - mid(b)), side = new Map(), shade = []; R.forEach((r, i) => r.walk.forEach((v, k) => side.set(v + ',' + r.walk[(k + 1) % r.walk.length], i)));
    R.forEach((r, i) => { const no = new Set(r.walk.map((v, k) => shade[side.get(r.walk[(k + 1) % r.walk.length] + ',' + v)])); let q = i % 5; while (no.has(q)) q = (q + 1) % 7; shade[i] = q; }); const TINT = PAINT.map(h => tint(h, .45)), spot = R.map(r => middle(r.walk.map(v => pts[v]))); let at = 0, eq = { k: 0 }, out = { k: 0 };
    S.nodes.forEach(n => { n.show.mood = 'happy'; }); c.under = ctx => { const Q = g.full; if (out.k) { ctx.fillStyle = '#fff0a8'; ctx.beginPath(); ctx.rect(Q.x, Q.y, Q.w, Q.h); ctx.save(); ctx.clip(); ctx.beginPath(); ctx.arc(0, 0, Math.hypot(Q.w, Q.h) * .5 * out.k, 0, TAU); ctx.fill(); ctx.restore(); } R.forEach((r, i) => { if (i >= at) { if (out.k) { ctx.fillStyle = PAPER; poly(ctx, r); } return; } ctx.fillStyle = TINT[shade[i]]; poly(ctx, r); }); };
    const poly = (ctx, r) => { ctx.beginPath(); for (const v of r.walk) ctx.lineTo(S.nodes[v].x, S.nodes[v].y); ctx.closePath(); ctx.fill('evenodd'); }; const total = R.length + 1;
    c.over = ctx => { for (let i = 0; i < at && i < R.length; i++) { const s = Math.min(34, spot[i].d * 1.1); if (s > 9) text(ctx, i + 1, spot[i].x, spot[i].y, s, { weight: 800, color: '#15110dbb' }); } if (eq.k) sum(ctx, g, F, total, eq.k); };
    c.say('count the rooms.'); for (let i = 0; i < R.length; i++) { at = i + 1; g.sound.note(i % 15, .24); R[i].walk.forEach(v => S.boop(S.nodes[v], .5)); await c.beat(pace(R.length, 3, .34)); } g.tween(out, { k: 1 }, .6, ease.out); g.sound.whoosh(.4); c.say('outside is a room too.'); await c.beat(1.5); g.tween(eq, { k: 1 }, .4, ease.back); g.sound.win(); c.say(F.clumps.length === 1 ? 'always two. try another.' : `two, plus ${F.clumps.length - 1} spare ${F.clumps.length === 2 ? 'clump' : 'clumps'}.`);
  },
  async twins(c) {
    const { S, g, F } = c, w = F.twins; if (!w.swap) { c.say(w.sure ? 'no two alike in here.' : 'too tangled to tell.'); S.nodes.forEach((n, i) => { n.show.mood = 'happy'; g.after(i * .03, () => S.hop(n, 200)); }); g.sound.no(); return; }
    const P = homes(S); c.say('look at the shape.'); S.edges.forEach(e => { e.show.color = PAPER; }); S.nodes.forEach((n, i) => { n.show = { color: PAINT[i % 10], mood: w.swap[i] === i ? 'calm' : 'wow' }; }); await c.beat(1.2); g.sound.whoosh(.7); S.nodes.forEach((n, i) => { if (w.swap[i] !== i) S.hop(n, 330); }); const from = P, to = w.swap.map(j => P[j]), q = { f: 0 }; c.tick = () => S.nodes.forEach((n, i) => { n.hx = lerp(from[i].x, to[i].x, q.f); n.hy = lerp(from[i].y, to[i].y, q.f); }); await new Promise(ok => g.tween(q, { f: 1 }, 1.1, ease.inOut).then(() => c.on() && ok())); c.tick = null; c.to(to);
    await c.beat(.5); g.sound.chord([0, 4, 7, 9]); c.say(w.moved === F.n ? 'everyone moved. same picture.' : `${w.moved} moved. same picture.`); await c.beat(2.6); const s = fmt(w.count); c.say(!w.sure ? 'and many more ways.' : s ? `${s} ways, counting staying put.` : 'more ways than you have seconds.');
  },
};
const distances = (g, s) => { const W = M.ways(g), D = Array(g.n).fill(Infinity), up = Array(g.n).fill(-1), q = [s]; D[s] = 0; for (let k = 0; k < q.length; k++) for (const u of W[q[k]]) if (D[u] === Infinity) { D[u] = D[q[k]] + 1; up[u] = q[k]; q.push(u); } return { dist: D, up }; };
// The furthest anyone is from anyone: {x, path}. Obeys arrows.
export function furthest(g) { let x = 0, path = [0]; for (let s = 0; s < g.n; s++) { const { dist: D, up } = distances(g, s), t = D.reduce((b, d, i) => d > D[b] ? i : b, 0); if (D[t] === Infinity) return { x: Infinity, path: [s] }; if (D[t] > x) { x = D[t]; path = [t]; while (path[0] !== s) path.unshift(up[path[0]]); } } return { x, path }; }
// The roomiest spot inside a polygon.
function middle(P) {
  const X = P.map(p => p.x), Y = P.map(p => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); let best = { x: 0, y: 0, d: 0 };
  for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const x = lerp(x0, x1, i / 14), y = lerp(y0, y1, j / 14); let inside = false, d = Infinity; for (let k = 0, z = P.length - 1; k < P.length; z = k++) { const a = P[k], b = P[z]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside; const dx = b.x - a.x, dy = b.y - a.y, f = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)); d = Math.min(d, Math.hypot(a.x + dx * f - x, a.y + dy * f - y)); } if (inside && d > best.d) best = { x, y, d }; } return best;
}
// dots − lines + rooms = 2, in pictures
function sum(ctx, g, F, rooms, k) {
  const W = Math.min(g.hw * 1.9, 560), s = W / 560; ctx.save(); ctx.translate(0, -g.hh + 40 * s); ctx.scale(s * k, s * k); const B = new Path2D(); B.roundRect(-280, -40, 560, 80, 30); print(ctx, B, { fill: PAPER, lw: 4.5, off: 0 });
  const T = (x, q, size = 40) => text(ctx, q, x, 2, String(q).length > 1 ? size * (String(q).length > 2 ? .7 : .86) : size, { weight: 800 }); print(ctx, blob(-242, 0, 15, { n: 12 }), { fill: HUES[0], lw: 3.5, off: 1 }); T(-198, F.n); T(-150, '−'); rope(ctx, [{ x: -122, y: 13 }, { x: -106, y: 0 }, { x: -90, y: -13 }], { color: HUES[2], w: 6, edge: 3 }); T(-54, F.m); T(-6, '+'); print(ctx, new Path2D('M20 17V-5L37 -20L54 -5V17Z'), { fill: '#ffb0a3', lw: 3.5, off: 1 }); T(90, rooms); T(144, '='); print(ctx, blob(216, 0, 33, { n: 16, seed: 4 }), { fill: '#ffd400', lw: 4, off: 2 }); T(216, 1 + F.clumps.length, 46); ctx.restore();
}
