// Euler, 1736: cross every line once. The dot walks; each line falls away behind it.
import { TAU, clamp, dist, hash } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { critter, hero } from '../critter.js';
import * as G from '../graph.js';

const pal = { ground: '#00b8a9', shade: ['#00a99b', '#14c7b8', '#00a093'], hues: ['#ffd400', '#ff5fa2', '#fffdf6', '#ff7a3d', '#2f3bd6'] };
const KB = { n: 4, pos: [[-.12, -.86], [-.2, .02], [-.12, .88], [.78, .06]], edges: [[0, 1], [0, 1], [2, 1], [2, 1], [0, 3], [2, 3], [1, 3]] };

// Shared rules: spend every line once. start: a dot, or null to let the player choose.
function trail(g, S, { start = null, onStuck, onDone, choose } = {}) {
  const st = { spent: new Set(), tries: 0, start: null, trail: [] };
  const begin = n => { st.start = n; st.trail = [n]; S.putWalker(n); S.walker.y -= 60; g.sound.boing(); S.boop(n, 1.4); };
  const fade = e => { e.color = '#0b8379'; e.line = null; e.w = 5; e.dash = [2, 14]; e.slack = true; };
  const heal = e => { e.color = e.was ?? PAPER; e.line = undefined; e.w = e.w0 ?? 9; e.dash = undefined; e.slack = false; };
  S.edges.forEach(e => { e.was = e.color; e.w0 = e.w; });
  st.reset = () => { if (S.locked) return; S.edges.forEach(e => { if (st.spent.has(e)) { heal(e); S.pluck(e, .8, true); } }); st.spent.clear(); S.walker = null; S.nodes.forEach(n => { n.mood = 'calm'; }); if (start) begin(start); g.sound.boing(); };
  S.on.canWalk = e => !st.spent.has(e);
  S.on.step = (e, from, to) => { st.spent.add(e); st.trail.push(to); };
  S.on.arrive = (n, e) => { fade(e); g.sparks((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, 4); n.mood = 'happy'; if (S.walker.queue.length) return;
    if (st.spent.size === S.edges.length) { S.edges.forEach(x => { heal(x); x.color = g.pal.hues[0]; S.pluck(x, 1, true); }); return onDone?.(st, n); }
    if (!S.around(n).some(x => !st.spent.has(x))) { st.tries++; S.walker.mood = 'sad'; g.sound.no(); S.locked = true; g.after(.75, () => { S.locked = false; if (onStuck?.(st, n) !== false) st.reset(); }); } };
  S.on.tap = n => { if (!S.walker && choose?.(n) !== false) begin(n); };
  if (start) begin(start); return st;
}
// The rest of a winning walk from here, as ghost moves; or a fresh start.
function guide(g, S, st) {
  const live = S.edges.filter(e => !st.spent.has(e)), ix = n => S.nodes.indexOf(n), gr = { n: S.nodes.length, edges: live.map(e => [ix(e.a), ix(e.b)]) };
  if (!S.walker) { const o = G.euler(gr).odd; return [{ from: S.nodes[o[0] ?? 0] }]; }
  const w = G.eulerWalk(gr, ix(S.walkerAt)); if (!w) return [{ from: g.unit(centre('b-again')) }]; // no way on from here: point at 'again'
  return w.lines.slice(0, 3).map((l, i) => ({ from: S.at(live[l], .08, S.nodes[w.dots[i]]), to: S.at(live[l], .92, S.nodes[w.dots[i]]) }));
}
const centre = id => { const b = document.getElementById(id).getBoundingClientRect(); return { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; };

// Königsberg: a river, two islands, seven bridges.
function river(g, c, t) {
  const F = g.full, N = g.stage.nodes, isle = N[1], east = N[3]; c.fillStyle = '#2f6fe4'; const top = N[0].hy + 92, bot = N[2].hy - 92, wave = (y, s) => { for (let i = 0; i <= 12; i++) { const x = F.x + F.w * (s > 0 ? i : 12 - i) / 12; c.lineTo(x, y + Math.sin(i * 1.3 + t * .8) * 9); } };
  c.beginPath(); wave(top, 1); wave(bot, -1); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  c.strokeStyle = '#8fc0ff'; c.lineWidth = 3.5; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = F.x + ((hash(i, 1) + 1) / 2 * F.w + t * (14 + i % 5 * 6)) % F.w, y = top + 26 + (bot - top - 52) * (hash(i, 2) + 1) / 2; c.beginPath(); c.moveTo(x - 14, y); c.quadraticCurveTo(x - 7, y - 7, x, y); c.quadraticCurveTo(x + 7, y + 7, x + 14, y); c.stroke(); }
  for (const [n, rx, ry, s] of [[isle, 128, 92, 3], [east, 150, 104, 8]]) print(c, blob(n.hx, n.hy, rx, { sy: ry / rx, seed: s, shape: 'blob', n: 30 }), { fill: '#7fd069', lw: 4, off: 5 });
}
const planks = S => (c, e) => { if (e.hidden) return true; const P = S.pts(e), gone = e.slack; if (gone) { c.globalAlpha = .55; rope(c, P, { color: PAPER, w: 3, edge: 0, line: null, dash: [2, 13] }); c.globalAlpha = 1; return true; } rope(c, P, { color: e.color, w: 19, edge: 4, seed: e.seed }); c.strokeStyle = INK; c.lineWidth = 2.5; for (let i = 2; i < 23; i++) { const a = S.at(e, i / 24), b = S.at(e, (i + .4) / 24), L = dist(a, b) || 1, nx = -(b.y - a.y) / L * 9, ny = (b.x - a.x) / L * 9; c.beginPath(); c.moveTo(a.x - nx, a.y - ny); c.lineTo(a.x + nx, a.y + ny); c.stroke(); } return true; };

function town(g) {
  const S = g.newStage({ walk: true, move: false, r: 40, multi: true, edge: { w: 17, color: '#e8a35c' } }), N = S.load(KB, { node: i => ({ color: ['#ffd400', '#ff5fa2', '#ff7a3d', '#fffdf6'][i], seed: [4, 12, 23, 31][i], shape: ['blob', 'dot', 'egg', 'cloud'][i] }) });
  S.on.drawEdge = planks(S); S.phys.home = 200; return { S, N };
}

export default {
  pal, scale: [0, 2, 3, 7, 9], root: 50,
  backdrop(ctx, F, t) { // stepping stones along a path nobody finished
    const R = Math.min(F.w, F.h); ctx.fillStyle = '#00a99b'; ctx.fill(blob(F.x + F.w * .14, F.y + F.h * .86, R * .5, { shape: 'flower', amp: 0, n: 48, rot: t * .02 })); ctx.fillStyle = '#14c7b8'; ctx.fill(blob(F.x + F.w * .92, F.y + F.h * .16, R * .4, { shape: 'cloud', amp: 0, n: 48, rot: -t * .02 }));
    ctx.fillStyle = '#00a093'; for (let i = 0; i < 15; i++) { const f = i / 14, x = F.x + F.w * f, y = F.y + F.h * (.5 + .3 * Math.sin(f * 7 + 1)); ctx.beginPath(); ctx.ellipse(x + (i % 2 ? 9 : -9), y, 17, 9, Math.cos(f * 7 + 1) * .7, 0, TAU); ctx.fill(); }
  },
  face(ctx, t) { hero(ctx, 0, -14, 40, t, { step: t * 9, walking: true, mood: 'happy' }); },
  gift(ctx, r) { for (const k of [-1, 1]) print(ctx, blob(k * r * .34 + r * .12, r * 1.6, r * .3, { sy: .62, n: 12, seed: k + 4 }), { fill: '#ff5136', lw: r * .1, off: 0 }); }, // red shoes
  words: [
    { id: 'walk', say: 'going from dot to dot along the lines.', ground: '#ffd400', mini(c, t) { const P = G.make.cycle(5).pos.map(([x, y]) => ({ x: x * 56, y: y * 56 + 8 })); P.forEach((p, i) => rope(c, [p, P[(i + 1) % 5]], { color: pal.hues[1], w: 6, edge: 3, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: 11, color: pal.hues[i], seed: i + 2 }, t)); const k = t * .9, i = Math.floor(k) % 5, f = k % 1, a = P[i], b = P[(i + 1) % 5]; hero(c, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - 20, 12, t, { walking: true, step: t * 12, face: b.x > a.x ? 1 : -1 }); } },
    { id: 'euler', word: 'euler walk', say: 'every line, once. only works with two odd dots, or none.', ground: '#ff5fa2', mini(c, t) { const P = [[-40, 50], [40, 50], [40, -12], [-40, -12], [0, -62]].map(([x, y]) => ({ x, y })), W = [0, 1, 2, 3, 4, 2, 0, 3, 1], k = t * 1.6 % 10, odd = [3, 3, 4, 4, 2]; for (let i = 0; i < 8; i++) { const f = clamp(k - i), a = P[W[i]], b = P[W[i + 1]]; rope(c, [a, b], { color: '#e9e2d0', w: 3, edge: 0, line: null }); if (f > 0) rope(c, [a, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }], { color: '#ffd400', w: 6, edge: 3, seed: i }); } P.forEach((p, i) => { print(c, blob(p.x, p.y, 12, { n: 10, seed: i }), { fill: odd[i] % 2 ? '#ff5136' : '#00b8a9', lw: 3, off: 1 }); text(c, odd[i], p.x, p.y + 1, 15, { color: '#fff', weight: 800 }); }); } },
    { id: 'circuit', say: 'no odd dots? start anywhere. you will come home.', ground: '#2f3bd6', mini(c, t) { const P = G.make.complete(5).pos.map(([x, y]) => ({ x: x * 60, y: y * 60 })), W = [0, 1, 2, 3, 4, 0, 2, 4, 1, 3, 0], k = t * 1.8 % 11.5; for (let i = 0; i < 10; i++) { const f = clamp(k - i), a = P[W[i]], b = P[W[i + 1]]; if (f > 0) rope(c, [a, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }], { color: pal.hues[i % 4], w: 6, edge: 3, seed: i }); } P.forEach((p, i) => critter(c, { ...p, r: 12, color: '#fffdf6', seed: i + 7 }, t)); } },
  ],
  rooms: [
    g => { // lines are crossed once
      const S = g.newStage({ walk: true, move: false, edge: { w: 9 } }), N = S.load({ n: 5, pos: [[-.12, 0], [-.88, -.72], [-.8, .8], [.4, -.42], [.9, .4]], edges: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4]] });
      g.say('cross every line. each one falls behind you.'); // triangle with a tail
      const st = trail(g, S, { start: N[0], onDone: () => g.win({ say: 'you went for a walk.', words: ['walk'] }), onStuck: () => { g.say('stuck! some line got left behind.'); } });
      const h = () => guide(g, S, st); g.ghost(h()); return { hint: h };
    },
    g => { // the house every child draws
      const S = g.newStage({ walk: true, move: false, edge: { w: 9 } }), H = { n: 5, pos: [[-.62, .85], [.62, .85], [.62, -.15], [-.62, -.15], [0, -.95]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [4, 2]] };
      S.load(H, { fit: 'square' });
      g.say('one stroke, every line. tap a dot to start.');
      let show = 0; const st = trail(g, S, { onDone: () => { show = 1; g.win({ say: 'start odd, end odd. everything else is just passing through.', words: ['euler'] }); }, onStuck: s => { if (s.tries === 1) g.say('try starting somewhere else.'); if (s.tries >= 2) { show = 1; g.say('count the lines at each dot. start where it is odd.'); } } });
      return { hint: () => guide(g, S, st), over(c) { if (show) S.nodes.forEach(n => { const d = S.degree(n); print(c, blob(n.x + 34, n.y - 34, 19, { n: 10, seed: d }), { fill: d % 2 ? '#ff5136' : PAPER, lw: 3.5, off: 0 }); text(c, d, n.x + 34, n.y - 33, 24, { color: d % 2 ? '#fff' : INK, weight: 800 }); }); } };
    },
    g => { // the first graph anyone ever thought about
      const { S, N } = town(g), num = { a: 0 }; let light = null, zig = 0; g.say('a real town, 1736. cross all seven bridges, each once.'); g.after(5, () => { if (!S.walker) g.say('tap an island to start.'); });
      const st = trail(g, S, { onStuck: s => { g.say(['one bridge left. again?', 'hmm. another start?', 'the whole town tried for years.', 'if you think it cannot be done, ring the bell.'][Math.min(3, s.tries - 1)]); } });
      return {
        hint: () => S.walker ? null : [{ from: N[1] }], under(c, t) { river(g, c, t); },
        over(c) { if (light) { S.around(light).forEach((e, i) => { if (i > zig) return; const p = S.at(e, .3, light), into = i % 2 === 0; c.save(); c.translate(p.x, p.y); print(c, blob(0, 0, 21, { n: 10, seed: i }), { fill: into ? '#ffd400' : '#ff5fa2', lw: 4, off: 0 }); text(c, into ? 'in' : 'out', 0, 1, 19, { weight: 800 }); c.restore(); }); } if (num.a) N.forEach(n => { print(c, blob(n.x + 46, n.y - 34, 26 * num.a, { n: 12, seed: 3 }), { fill: '#ff5136', lw: 4, off: 0 }); text(c, S.degree(n), n.x + 46, n.y - 33, 32 * num.a, { color: '#fff', weight: 800 }); }); },
        nope: { truth: true, after: { say: 'impossible, and now you know why. graph theory was born here.' }, async proof() {
          S.edges.forEach(e => { if (st.spent.has(e)) { e.slack = false; e.line = undefined; e.color = e.was; } }); S.walker = null; N.forEach(n => { n.mood = 'calm'; });
          g.say('every visit eats two bridges. one in, one out.'); light = N[1]; for (zig = 0; zig < 4; zig++) { g.sound.note(zig * 2, .25); await g.wait(.6); } await g.wait(.9);
          g.say('five bridges here. the last one has no partner.'); N[1].mood = 'wow'; g.sound.no(); S.shake(N[1]); await g.wait(2.6);
          light = null; g.say('odd islands must be a start or an end.'); g.tween(num, { a: 1 }, .5); N.forEach((n, i) => g.after(i * .18, () => { n.mood = 'wow'; S.hop(n); g.sound.note(i * 2 + 3, .25); })); await g.wait(2.8);
          g.say('four odd islands. a walk has only two ends.'); await g.wait(2.6);
        } },
      };
    },
    g => { // so mend the town
      const { S, N } = town(g); S.opts.walk = false; S.opts.link = true; S.opts.unlink = false; g.say('build one bridge. then walk them all.'); let st = null;
      const nums = c => N.forEach(n => { const d = S.degree(n), o = d % 2; print(c, blob(n.x + 46, n.y - 34, 22, { n: 12, seed: 3 }), { fill: o ? '#ff5136' : PAPER, lw: 4, off: 0 }); text(c, d, n.x + 46, n.y - 33, 27, { color: o ? '#fff' : INK, weight: 800 }); }); g.ghost([{ from: N[0], to: N[2] }]);
      S.on.linked = e => { e.color = '#ff5fa2'; e.w = 17; if (e.a === N[0] && e.b === N[2] || e.a === N[2] && e.b === N[0]) e.curve = (e.a === N[0] ? 1 : -1) * Math.min(330, g.hw * .52); S.opts.link = false; S.opts.walk = true; g.sound.win(); g.say('two odd islands left. start on one.'); st = trail(g, S, { onDone: () => g.win({ say: 'one bridge changed what was possible.' }), onStuck: s => { if (s.tries > 0) g.say('start on a red number.'); } }); };
      return { under: (c, t) => river(g, c, t), over: nums, hint: () => st ? guide(g, S, st) : [{ from: N[0], to: N[1] }] };
    },
    g => { // all even: a mandala you can enter anywhere
      const S = g.newStage({ walk: true, move: false, r: 26, edge: { w: 9 } }), A = G.make.cycle(6).pos, E = [], pos = [...A, ...A.map(([x, y]) => { const a = Math.atan2(y, x) + TAU / 12; return [Math.cos(a) * .5, Math.sin(a) * .5]; })]; for (let i = 0; i < 6; i++) E.push([i, (i + 1) % 6], [i, i + 6], [i + 6, (i + 1) % 6], [i + 6, (i + 1) % 6 + 6]);
      S.load({ n: 12, pos, edges: E }, { fit: 'square', scale: .96, edge: i => ({ color: pal.hues[i % 4 === 0 ? 2 : i % 4 === 3 ? 0 : 1] }) }); g.say('24 lines. start anywhere.');
      const st = trail(g, S, { onDone: (s, n) => g.win({ say: n === s.start ? 'home again. every dot here is even.' : '', words: ['circuit'] }), onStuck: () => { g.say('you closed the loop too soon. wander more.'); } });
      return { hint: () => guide(g, S, st) };
    },
  ],
};
