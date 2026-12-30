// World one. A dot, a line, and the discovery that this is everything.
import { TAU, clamp, hash } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';

const pal = { ground: '#ffd400', shade: ['#ffc400', '#ffe04a'], hues: ['#ff4f9a', '#3f6bff', '#ff5136', '#00b8a9', '#fffdf6'] };

// ── what a dot can pretend to be. Each draws one dot of radius r at 0,0.
const COSTUMES = [
  { say: 'dots are friends. lines are friendships.' },
  { say: 'dots are towns. lines are roads.', line: { color: '#6b6660', w: 15, dash2: true }, dot(c, n, r, t) {
    const k = r / 34; c.scale(k, k); print(c, blob(0, 12, 38, { shape: 'blob', seed: n.seed }), { fill: '#86d63f', lw: 3.5 });
    for (const [x, w, h, f] of [[-20, 17, 30, n.color], [1, 19, 46 + n.seed % 3 * 5, PAPER], [21, 15, 24, '#ff5136']]) { const P = new Path2D(`M${x - w / 2} 18V${18 - h}L${x} ${8 - h}L${x + w / 2} ${18 - h}V18Z`); print(c, P, { fill: f, lw: 3 }); c.fillStyle = INK; for (let y = 24 - h; y < 10; y += 10) { c.fillRect(x - 5, y, 4, 5); c.fillRect(x + 2, y, 4, 5); } } } },
  { say: 'dots are atoms. lines are bonds.', line: { color: PAPER, w: 9 }, dot(c, n, r) { const d = n.deg, [ch, f, k] = { 1: ['H', PAPER, .72], 2: ['O', '#ff5136', .95], 3: ['N', '#6c8dff', 1], 4: ['C', '#4a443d', 1.08] }[d] ?? ['?', PAPER, 1]; print(c, blob(0, 0, r * k, { seed: n.seed }), { fill: f }); c.fillStyle = '#ffffff66'; c.beginPath(); c.ellipse(-r * k * .35, -r * k * .45, r * .22, r * .13, -.7, 0, TAU); c.fill(); text(c, ch, 0, 2, r * k * 1.05, { color: d === 4 ? '#fff' : INK, weight: 800 }); } },
  { say: 'dots are brain cells. lines are whispers.', line: { color: '#ff9ac4', w: 6, spark: true }, dot(c, n, r, t) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + n.seed, w = Math.sin(t * 2 + i + n.seed) * .16; rope(c, [{ x: Math.cos(a) * r * .5, y: Math.sin(a) * r * .5 }, { x: Math.cos(a + w) * r * 1.05, y: Math.sin(a + w) * r * 1.05 }, { x: Math.cos(a + w * 2.6) * r * 1.5, y: Math.sin(a + w * 2.6) * r * 1.5 }], { color: '#ff9ac4', w: 5, edge: 3, seed: i }); } print(c, blob(0, 0, r * .85, { shape: 'blob', seed: n.seed }), { fill: '#ff9ac4' }); const p = (Math.sin(t * 5 + n.seed * 2) + 1) / 2; print(c, blob(0, 0, r * (.3 + p * .14), { n: 10 }), { fill: p > .7 ? '#ffd400' : '#b3246a', lw: 3, off: 1 }); } },
  { say: 'dots are pages. lines are links.', line: { color: '#7ed9ff', w: 5 }, dot(c, n, r, t) { const k = r / 34; c.scale(k, k); c.rotate(hash(n.seed, 1) * .16); print(c, new Path2D('M-30 -36H30V36H-30Z'), { fill: PAPER }); c.fillStyle = n.color; c.fillRect(-30, -36, 60, 13); c.fillStyle = INK; c.fillRect(-30, -24, 60, 3); for (let i = 0; i < 4; i++) c.fillRect(-21, -12 + i * 11, [40, 28, 36, 18][(i + n.seed) % 4], 4); } },
  { say: 'dots are stars. lines are stories.', night: true, line: { color: '#fff3b8', w: 3, dash: [2, 13] }, dot(c, n, r, t) { const q = 1 + .16 * Math.sin(t * 3 + n.seed * 1.7); c.fillStyle = '#fff3b8'; c.strokeStyle = INK; const P = new Path2D(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * .2, R = (i % 2 ? .3 : 1.05) * r * q; P.lineTo(Math.cos(a) * R, Math.sin(a) * R); } P.closePath(); print(c, P, { fill: '#fff3b8', off: 0, lw: 3 }); } },
];

// One finger, many lines: sweep through the dots and each one joins the last.
const sweep = S => p => { const P = S.press, t = P?.n && P.moved && S.opts.link && S.hitNode(p, 1.15); if (t && t !== P.n) { if (!S.linked(P.n, t)) S.tryLink(P.n, t); else S.boop(t); P.n = t; } };

export default {
  pal, root: 52,
  backdrop(ctx, F, t) { // one enormous sun, slowly breathing, and stripes that forgot what they were for
    ctx.fillStyle = '#ffe04a'; const R = Math.min(F.w, F.h) * .62; ctx.fill(blob(F.x + F.w * .8, F.y + F.h * .2, R + Math.sin(t * .5) * 12, { amp: 0, n: 40 }));
    ctx.fillStyle = '#ffc400'; for (let i = 0; i < 6; i++) { ctx.beginPath(); const y = F.y + F.h * (.62 + i * .07); ctx.moveTo(F.x, y); ctx.bezierCurveTo(F.x + F.w * .3, y - 60 + Math.sin(t * .3 + i) * 16, F.x + F.w * .6, y + 70, F.x + F.w, y - 20); ctx.lineTo(F.x + F.w, y); ctx.bezierCurveTo(F.x + F.w * .6, y + 96, F.x + F.w * .3, y - 30, F.x, y + 22); ctx.fill(); }
  },
  face(ctx, t) { critter(ctx, { x: 0, y: 0, r: 62, color: '#ff4f9a', seed: 177, mood: 'calm', shape: 'dot' }, t); },
  gift(ctx, r, t) { ctx.save(); ctx.translate(0, -r * 1.02); ctx.rotate(-.18 + Math.sin(t * 3) * .05); print(ctx, new Path2D(`M${-r * .42} 0L${r * .04} ${-r * .95}L${r * .46} 0Z`), { fill: '#ff4f9a', lw: r * .09, off: r * .06 }); print(ctx, blob(r * .04, -r * .98, r * .16, { n: 9 }), { fill: '#ffd400', lw: r * .08, off: 0 }); ctx.restore(); }, // a party hat
  words: [
    { id: 'graph', say: 'dots, and lines between them. nothing else.', mini(c, t) { const P = [[-52, 30], [-14, -46], [46, -22], [30, 44]].map(([x, y], i) => ({ x: x + Math.sin(t * 1.4 + i * 2) * 6, y: y + Math.cos(t * 1.7 + i) * 6 })); [[0, 1], [1, 2], [2, 3], [3, 0], [1, 3]].forEach(([a, b], i) => { const f = clamp(t * 2 - i * .3 - .4); if (f > 0) rope(c, [P[a], { x: P[a].x + (P[b].x - P[a].x) * f, y: P[a].y + (P[b].y - P[a].y) * f }], { color: pal.hues[i % 5], w: 5, edge: 2.5, seed: i }); }); P.forEach((p, i) => critter(c, { ...p, r: 14, color: pal.hues[i], seed: i + 3, mood: 'happy' }, t)); } },
    { id: 'connected', say: 'one piece. you can get from anyone to anyone.', mini(c, t) { const P = G.make.petersen().pos.map(([x, y], i) => ({ x: x * 58 + Math.sin(t + i) * 3, y: y * 58 })), T = [[0, 5], [5, 7], [7, 2], [2, 3], [3, 8], [8, 6], [6, 1], [7, 9], [9, 4]], k = Math.floor(t * 3) % 14; T.forEach(([a, b], i) => i <= k && rope(c, [P[a], P[b]], { color: '#fffdf6', w: 5, edge: 2.5, seed: i })); const comp = G.components({ n: 10, edges: T.slice(0, k + 1) }).comp; P.forEach((p, i) => critter(c, { ...p, r: 11, color: k >= 8 ? pal.hues[0] : pal.hues[comp[i] % 5], seed: i + 2, mood: k >= 8 ? 'happy' : 'calm' }, t)); } },
    { id: 'node', say: 'what grown-ups call a dot.', mini(c, t) { critter(c, { x: 0, y: 0, r: 46 + Math.sin(t * 3) * 3, color: '#3f6bff', seed: 12, mood: t % 3 > 2 ? 'wow' : 'calm' }, t); } },
    { id: 'edge', say: 'what grown-ups call a line.', mini(c, t) { const w = Math.sin(t * 30) * 22 * Math.exp(-(t % 1.6) * 3); rope(c, [{ x: -56, y: 20 }, { x: 0, y: w * 2 }, { x: 56, y: -20 }], { color: '#ff5136', w: 9 }); critter(c, { x: -60, y: 22, r: 18, color: '#00b8a9', seed: 5 }, t); critter(c, { x: 60, y: -22, r: 18, color: '#ff4f9a', seed: 8 }, t); } },
    { id: 'complete', say: 'everyone holds everyone.', mini(c, t) { const k = 3 + Math.floor(t * .8) % 6, m = G.make.complete(k), P = m.pos.map(([x, y]) => ({ x: x * 62, y: y * 62 })); m.edges.forEach(([a, b], i) => rope(c, [P[a], P[b]], { color: pal.hues[i % 5], w: 3, edge: 1.6, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: 12, color: '#fffdf6', seed: i + 1 }, t)); } },
  ],
  rooms: [
    g => { // one dot, one gesture
      const S = g.newStage({ link: true, birth: true, physics: { spring: 14, len: 170, repel: 700000, centre: 1.2, damp: 5 } }), n = S.node({ u: 0, v: 0, r: 52, color: '#ff4f9a', seed: 177, shape: 'dot', mood: 'sad' }); g.say('a dot. all alone.');
      const at = a => ({ x: n.x + Math.cos(a) * 218, y: n.y + Math.sin(a) * 218 }), free = a => Math.min(999, ...S.nodes.filter(m => m !== n).map(m => Math.hypot(m.x - at(a).x, m.y - at(a).y))), pull = () => [{ from: n, to: () => at([g.tall ? .65 : -.28, 2.3, 4.2].reduce((b, a) => free(a) > free(b) ? a : b)) }]; g.ghost(pull()); // always towards nobody: onto a friend it would take the line away
      const lone = ['two dots. both alone.', 'more dots. still alone.', 'dots are not the trick.']; let shy = 0;
      S.on.change = () => { S.nodes.forEach(x => { x.mood = S.degree(x) ? 'happy' : 'sad'; }); const k = S.edges.length; if (k === 1) g.say('a line! it has a friend.'); if (k === 2) g.say('another!'); if (k === 3) g.win({ say: 'dots. lines. that is a graph. you made one.', words: ['graph'] }); };
      S.on.born = m => { m.r = 34 + Math.random() * 12; g.sparks(m.x, m.y, 14); };
      S.on.tapEmpty = p => { if (S.nodes.length > 11) return; const q = g.inside(p), m = S.node({ x: q.x, y: q.y, pop: 0, mood: 'sad' }); S.on.born(m); g.sound.pop(S.nodes.length % 8); if (!S.edges.length) { g.say(lone[Math.min(shy++, 2)]); if (shy > 1) g.ghost([{ from: n, to: m }]); } }; // a dot on its own is only a dot
      return { hint: pull };
    },
    g => { // bring them together; clumps share a colour
      const S = g.newStage({ link: true, unlink: true, physics: { spring: 9, len: 190, repel: 5200000, centre: 1.5, damp: 5 } }), n = 8; g.say('lonely dots. make them one family.');
      G.make.random(n, 0).pos.forEach(([u, v], i) => S.node({ u: u * .95, v: v * .95, seed: i + 20, mood: 'sad', color: [...pal.hues, '#ff9326', '#b79cff', '#86d63f'][i] }));
      const own = S.nodes.map(x => x.color); g.ghost([{ from: S.nodes[2], to: S.nodes[5] }]);
      S.on.change = () => { const { comp, count, size } = G.components(S.graph()); S.nodes.forEach((x, i) => { const c = own[comp.indexOf(comp[i])]; if (x.color !== c) g.after(Math.random() * .25, () => { x.color = c; S.boop(x); g.sound.note(comp[i] + 2, .12); }); x.mood = size[comp[i]] > 1 ? 'happy' : 'sad'; }); if (count === 1) { S.opts.link = false; S.sel = null; g.win({ say: 'one piece. pull one, all of them feel it.', words: ['connected'] }); } }; S.on.move = n => { S.nodes.forEach(x => { x.mood = x === n ? 'grr' : 'wow'; }); }; S.on.drop = () => { S.nodes.forEach(x => { x.mood = 'happy'; S.hop(x, 200); }); };
      return { both: true, move: sweep(S), hint() { const { comp } = G.components(S.graph()), b = comp.findIndex(c => c !== comp[0]); return b < 0 ? [] : [{ from: S.nodes[0], to: S.nodes[b] }]; } };
    },
    g => { // same graph, six costumes, spreading outwards from the dot you touch
      const S = g.newStage({ physics: 'jelly', r: 40 }), M = { n: 10, pos: [[-.1, 0], [.35, -.45], [.42, .4], [-.42, -.62], [-.5, .5], [.88, -.72], [.95, -.05], [.9, .72], [-.95, -.35], [-.98, .75]], edges: [[0, 1], [0, 2], [1, 2], [0, 3], [0, 4], [1, 5], [2, 7], [3, 8], [4, 9], [2, 6]] }, N = S.load(M), own = N.map(n => n.color), D = G.distances(S.graph()); let now = 0, busy = false, won = false, night = 0; const seen = new Set([0]);
      N.forEach(n => { n.deg = S.degree(n); n.suit = 0; n.mood = 'happy'; }); g.say(COSTUMES[0].say); g.ghost([{ from: N[0] }]);
      S.on.tap = n => { if (busy) return; busy = true; now = (now + 1) % COSTUMES.length; seen.add(now); g.say(COSTUMES[now].say); const d = D[n.i]; N.forEach((m, i) => g.after(d[i] * .16, () => { m.suit = now; m.color = own[i]; S.boop(m, 1.6); g.sound.note(d[i] * 2 + now, .2); g.sparks(m.x, m.y, 4); })); g.after(Math.max(...d) * .16 + .1, () => { if (seen.size < COSTUMES.length || won) busy = false; else { won = true; g.after(1.8, () => { busy = false; g.win({ say: 'anything can be a dot. a line says: these two.', words: ['node', 'edge'] }); }); } }); }; S.on.drop = S.on.tap; // any touch will do
      S.on.drawNode = (c, n) => { const C = COSTUMES[n.suit]; if (!C.dot) return false; c.save(); c.translate(n.x, n.y - n.hop); c.scale(1 + n.squash, 1 - n.squash); C.dot(c, n, n.r, g.t); c.restore(); return true; };
      S.on.drawEdge = (c, e) => { const s = Math.min(e.a.suit, e.b.suit) === 0 && now === 0 ? 0 : e.a.suit === now ? e.a.suit : e.b.suit, L = COSTUMES[s].line; if (!L) return false; const P = S.pts(e); rope(c, P, { color: L.color, w: L.w, dash: L.dash, edge: L.dash ? 0 : 3.5, line: L.dash ? null : INK, seed: e.seed }); if (L.dash2) rope(c, P, { color: PAPER, w: 2.5, edge: 0, line: null, dash: [10, 12], seed: e.seed, cap: 'butt' }); if (L.spark) { const f = (g.t * 1.3 + e.i * .37) % 1.6; if (f < 1) { const p = S.at(e, f); print(c, blob(p.x, p.y, 9, { n: 8 }), { fill: '#ffd400', lw: 3, off: 0 }); } } return true; };
      return { update(dt) { const k = COSTUMES[now].night ? 1 : 0; night += (k - night) * Math.min(1, dt * 4); }, under(c) { if (night > .01) { c.globalAlpha = night; c.fillStyle = '#1d2a6b'; const F = g.full; c.fillRect(F.x, F.y, F.w, F.h); c.fillStyle = '#fff3b8'; for (let i = 0; i < 70; i++) c.fillRect(F.x + F.w * (hash(i, 1) + 1) / 2, F.y + F.h * (hash(i, 2) + 1) / 2, 3, 3); c.globalAlpha = 1; } }, hint: () => [{ from: N[0] }] };
    },
    g => { // everyone holds everyone
      const S = g.newStage({ link: true, unlink: false }), N = S.load({ ...G.make.complete(5), edges: [] }, { scale: .8, dy: .06, fit: 'square' }), all = G.pairs(5); N.forEach((n, i) => { n.r = 42; n.color = pal.hues[i]; n.seed = i + 41; }); g.say('now everyone wants to hold everyone.'); g.ghost([{ from: N[0], to: N[2] }]);
      S.on.linked = e => { const k = S.edges.length, q = S.at(e, .5); e.color = pal.hues[k % 5]; g.sound.note(k, .2); S.fx.push({ t: 0, life: 1.1, draw: (c, f) => text(c, k, q.x, q.y - 60 * f, 64 * Math.min(1, f * 6, (1 - f) * 4), { color: PAPER, outline: INK, weight: 800 }) }); // counted aloud, so that ten is seen and not told
        N.forEach(n => { n.mood = S.degree(n) === 4 ? 'happy' : 'calm'; }); if (S.edges.length === all.length) { g.win({ say: 'five dots, ten lines. nobody left out.', words: ['complete'] }); } };
      return { both: true, move: sweep(S), over(c) { S.edges.length < 10 && N.forEach(n => { const miss = 4 - S.degree(n); for (let i = 0; i < miss; i++) { const a = -TAU / 4 + (i - (miss - 1) / 2) * .42 + Math.atan2(n.hy, n.hx) + TAU / 4; print(c, blob(n.x + Math.cos(a) * 66, n.y + Math.sin(a) * 66, 7, { n: 8, seed: i }), { fill: PAPER, lw: 3, off: 0 }); } }); }, hint() { const m = all.find(([a, b]) => !S.linked(N[a], N[b])); return m ? [{ from: N[m[0]], to: N[m[1]] }] : []; } };
    },
  ],
};
