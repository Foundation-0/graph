// Euler, 1736: cross every line once. The dot walks; each line falls away behind it.
import { TAU, clamp, dist, ease, hash } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { critter, hero } from '../critter.js';
import * as G from '../graph.js';

const pal = { ground: '#00b8a9', shade: ['#00a99b', '#14c7b8', '#00a093'], hues: ['#ffd400', '#ff5fa2', '#fffdf6', '#ff7a3d', '#2f3bd6'] };
const KB = { n: 4, pos: [[-.12, -.86], [-.2, .02], [-.12, .88], [.78, .06]], edges: [[0, 1], [0, 1], [2, 1], [2, 1], [0, 3], [2, 3], [1, 3]] };

// Shared rules: spend every line once. start: a dot, or null to let the player choose.
// loop: where every dot is even you can only run dry at home, so nothing is lost: a loop has no beginning. Start it again at any
// dot on it that still has lines to spare, and carry on. (That is the whole proof that such a walk exists, done by hand.)
export function trail(g, S, { start = null, loop = false, onStuck, onDone, onTurn } = {}) {
  const st = { spent: new Set(), tries: 0, start: null, legs: [], turning: 0, loop };
  const begin = n => { st.start = n; st.legs = []; S.putWalker(n); S.walker.y -= 60; g.sound.boing(); S.boop(n, 1.4); };
  const fade = e => { e.color = '#0b8379'; e.line = null; e.w = 5; e.dash = [2, 14]; e.slack = true; };
  const heal = e => { e.color = e.was ?? PAPER; e.line = undefined; e.w = e.w0 ?? 9; e.dash = undefined; e.slack = false; };
  const live = st.live = n => (n ? S.around(n).filter(e => !e.arrow || e.a === n) : S.edges).filter(e => !st.spent.has(e));
  S.edges.forEach(e => { e.was = e.color; e.w0 = e.w; });
  st.reset = () => { if (S.locked) return; S.edges.forEach(e => { heal(e); if (st.spent.has(e)) S.pluck(e, .8, true); }); st.spent.clear(); S.walker = null; S.nodes.forEach(n => { n.mood = 'calm'; }); if (start) begin(start); g.sound.boing(); };
  st.dry = () => loop && S.walker && !live(S.walkerAt).length && st.spent.size < S.edges.length;
  st.doors = () => S.nodes.filter(n => S.around(n).some(e => st.spent.has(e)) && live(n).length);
  S.on.canWalk = e => !st.spent.has(e);
  S.on.step = (e, from, to) => { st.spent.add(e); st.legs.push({ e, from, to }); };
  S.on.stuck = (from, to) => { const k = st.dry() ? st.legs.findIndex(l => l.from === to) : -1; if (k < 0 || !live(to).length) return; // walk round to the new beginning
    st.start = to; st.turning = k; S.walker.queue.push(...st.legs.slice(0, k).map(l => ({ ...l, f: 0 }))); st.legs = [...st.legs.slice(k), ...st.legs.slice(0, k)]; S.nodes.forEach(n => { n.mood = 'happy'; }); onTurn?.(); };
  S.on.arrive = (n, e) => { if (st.turning) { st.turning--; return; } fade(e); g.sparks((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, 4); n.mood = 'happy'; if (S.walker.queue.length) return;
    if (st.spent.size === S.edges.length) { S.edges.forEach(x => { heal(x); x.color = g.pal.hues[0]; S.pluck(x, 1, true); }); return onDone?.(st, n); }
    if (live(n).length) return; st.tries++; g.sound.no(); const left = live(); left.forEach(x => { x.color = '#ff5136'; S.pluck(x, 1.6, true); }); // the ones left behind make a fuss
    if (loop) { st.doors().forEach((m, i) => { m.mood = 'wow'; g.after(i * .06, () => S.hop(m)); }); onStuck?.(st, left.length); g.after(.8, () => left.forEach(x => { if (!st.spent.has(x)) x.color = x.was; })); return; }
    S.walker.mood = 'sad'; S.locked = true; onStuck?.(st, left.length); g.after(1.3, () => { if (S.quit) return; S.locked = false; st.reset(); }); };
  S.on.tap = n => { if (!S.walker) begin(n); };
  // Drawing it in one stroke works too: the finger may start on a dot, and may let go anywhere along a line.
  st.touch = {
    both: true,
    down: p => { const n = !S.locked && !S.walker && S.hitNode(p); if (n) begin(n); },
    up: p => { const P = S.press, at = S.walker && !S.locked && P?.moved && (P.n || P.e) && !S.hitNode(p, 1.1) && S.walkerAt, e = at && S.hitEdge(p, 40); if (e && !st.spent.has(e) && dist(p, at) > dist(at, S.other(e, at)) * .3) S.stepAlong(e, at, S.other(e, at)); },
  };
  if (start) begin(start); return st;
}
// The rest of a winning walk from here, as ghost moves; or a fresh start.
function guide(g, S, st) {
  const live = st.live(), ix = n => S.nodes.indexOf(n), gr = { n: S.nodes.length, edges: live.map(e => [ix(e.a), ix(e.b)]) };
  if (!S.walker) { const o = G.euler(gr).odd; return [{ from: S.nodes[o[0] ?? 0] }]; }
  if (st.dry()) return st.doors().slice(0, 1).map(n => ({ from: n }));
  const at = S.walkerAt, w = G.eulerWalk(gr, ix(at)), step = (e, n) => ({ from: S.at(e, .04, n), to: S.at(e, .98, n) });
  if (w) return w.lines.slice(0, 3).map((l, i) => step(live[l], S.nodes[w.dots[i]]));
  return st.loop && st.live(at)[0] ? [step(st.live(at)[0], at)] : [{ from: g.unit(centre('b-again')) }]; // no way on from here: point at 'again'
}
const centre = id => { const b = document.getElementById(id).getBoundingClientRect(); return { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; };

// Königsberg: a river, two islands, seven bridges.
function river(g, c, t) {
  const F = g.full, N = g.stage.nodes, isle = N[1], east = N[3]; c.fillStyle = '#2f6fe4'; const top = N[0].hy + 92, bot = N[2].hy - 92, wave = (y, s) => { for (let i = 0; i <= 12; i++) { const x = F.x + F.w * (s > 0 ? i : 12 - i) / 12; c.lineTo(x, y + Math.sin(i * 1.3 + t * .8) * 9); } };
  c.beginPath(); wave(top, 1); wave(bot, -1); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  c.strokeStyle = '#8fc0ff'; c.lineWidth = 3.5; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = F.x + ((hash(i, 1) + 1) / 2 * F.w + t * (14 + i % 5 * 6)) % F.w, y = top + 26 + (bot - top - 52) * (hash(i, 2) + 1) / 2; c.beginPath(); c.moveTo(x - 14, y); c.quadraticCurveTo(x - 7, y - 7, x, y); c.quadraticCurveTo(x + 7, y + 7, x + 14, y); c.stroke(); }
  for (const [n, rx, ry, s] of [[isle, 128, 92, 3], [east, 150, 104, 8]].map(([n, x, y, s]) => g.tall ? [n, x * .8, y, s] : [n, x, y, s])) print(c, blob(n.hx, n.hy, rx, { sy: ry / rx, seed: s, shape: 'blob', n: 30 }), { fill: '#7fd069', lw: 4, off: 5 });
}
const planks = S => (c, e) => { if (e.hidden) return true; const P = S.pts(e), gone = e.slack; if (gone) { c.globalAlpha = .55; rope(c, P, { color: PAPER, w: 3, edge: 0, line: null, dash: [2, 13] }); c.globalAlpha = 1; return true; } rope(c, P, { color: e.color, w: 19, edge: 4, seed: e.seed }); c.strokeStyle = INK; c.lineWidth = 2.5; for (let i = 2; i < 23; i++) { const a = S.at(e, i / 24), b = S.at(e, (i + .4) / 24), L = dist(a, b) || 1, nx = -(b.y - a.y) / L * 9, ny = (b.x - a.x) / L * 9; c.beginPath(); c.moveTo(a.x - nx, a.y - ny); c.lineTo(a.x + nx, a.y + ny); c.stroke(); } return true; };

// How many lines a dot has, on a badge. Red is odd.
const count = (c, S, n, d, r) => { const k = S.degree(n), o = k % 2; print(c, blob(n.x + d, n.y - d * .8, r, { n: 12, seed: 3 }), { fill: o ? '#ff5136' : PAPER, lw: 4, off: 0 }); text(c, k, n.x + d, n.y - d * .8 + 1, r * 1.25, { color: o ? '#fff' : INK, weight: 800 }); };

function town(g) {
  const S = g.newStage({ walk: true, move: false, r: 40, multi: true, edge: { w: 17, color: '#e8a35c' } }), N = S.load(g.tall ? { ...KB, pos: [[-.3, -.86], [-.54, .02], [-.3, .88], [.64, .06]] } : KB, { node: i => ({ color: ['#ffd400', '#ff5fa2', '#ff7a3d', '#fffdf6'][i], seed: [4, 12, 23, 31][i], shape: ['blob', 'dot', 'egg', 'cloud'][i] }) });
  S.on.drawEdge = planks(S); S.phys.home = 200; return { S, N };
}

export default {
  pal, scale: [0, 2, 3, 7, 9], root: 50,
  backdrop(ctx, F, t) { // stepping stones along a path nobody finished
    const R = Math.min(F.w, F.h); ctx.fillStyle = '#00a99b'; ctx.fill(blob(F.x + F.w * .14, F.y + F.h * .86, R * .5, { shape: 'flower', amp: 0, n: 48, rot: t * .02 })); ctx.fillStyle = '#14c7b8'; ctx.fill(blob(F.x + F.w * .92, F.y + F.h * .16, R * .4, { shape: 'cloud', amp: 0, n: 48, rot: -t * .02 }));
    ctx.fillStyle = '#00a093'; for (let i = 0; i < 15; i++) { const f = i / 14, x = F.x + F.w * f, y = F.y + F.h * (.5 + .3 * Math.sin(f * 7 + 1)); ctx.beginPath(); ctx.ellipse(x + (i % 2 ? 9 : -9), y, 17, 9, Math.cos(f * 7 + 1) * .7, 0, TAU); ctx.fill(); }
  },
  face(ctx, t) { hero(ctx, 0, -14, 40, t, { step: t * 9, walking: true, mood: 'happy' }); },
  gift(ctx, r, t, L = [{ fx: r * .34, fy: r * 1.55 }, { fx: -r * .34, fy: r * 1.55 }]) { for (const [k, f] of L.entries()) print(ctx, blob(f.fx + r * .12, f.fy + r * .05, r * .3, { sy: .62, n: 12, seed: k + 4 }), { fill: '#ff5136', lw: r * .1, off: 0 }); }, // red shoes
  bells: 1,
  words: [
    { id: 'walk', say: 'going from dot to dot along the lines.', ground: '#ffd400', mini(c, t) { const P = G.make.cycle(5).pos.map(([x, y]) => ({ x: x * 56, y: y * 56 + 8 })); P.forEach((p, i) => rope(c, [p, P[(i + 1) % 5]], { color: pal.hues[1], w: 6, edge: 3, seed: i })); P.forEach((p, i) => critter(c, { ...p, r: 11, color: pal.hues[i], seed: i + 2 }, t)); const k = t * .9, i = Math.floor(k) % 5, f = k % 1, a = P[i], b = P[(i + 1) % 5]; hero(c, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - 20, 12, t, { walking: true, step: t * 12, face: b.x > a.x ? 1 : -1 }); } },
    { id: 'euler', word: 'euler walk', say: 'every line, once. only with two odd dots, or none.', ground: '#ff5fa2', mini(c, t) { const P = [[-40, 50], [40, 50], [40, -12], [-40, -12], [0, -62]].map(([x, y]) => ({ x, y })), W = [0, 1, 2, 3, 4, 2, 0, 3, 1], k = t * 1.6 % 10, odd = [3, 3, 4, 4, 2]; for (let i = 0; i < 8; i++) { const f = clamp(k - i), a = P[W[i]], b = P[W[i + 1]]; rope(c, [a, b], { color: '#e9e2d0', w: 3, edge: 0, line: null }); if (f > 0) rope(c, [a, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }], { color: '#ffd400', w: 6, edge: 3, seed: i }); } P.forEach((p, i) => { print(c, blob(p.x, p.y, 12, { n: 10, seed: i }), { fill: odd[i] % 2 ? '#ff5136' : '#00b8a9', lw: 3, off: 1 }); text(c, odd[i], p.x, p.y + 1, 15, { color: '#fff', weight: 800 }); }); } },
    { id: 'circuit', say: 'no odd dots? start anywhere. you will come home.', ground: '#2f3bd6', mini(c, t) { const P = G.make.complete(5).pos.map(([x, y]) => ({ x: x * 60, y: y * 60 })), W = [0, 1, 2, 3, 4, 0, 2, 4, 1, 3, 0], k = t * 1.8 % 11.5; for (let i = 0; i < 10; i++) { const f = clamp(k - i), a = P[W[i]], b = P[W[i + 1]]; if (f > 0) rope(c, [a, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }], { color: pal.hues[i % 4], w: 6, edge: 3, seed: i }); } P.forEach((p, i) => critter(c, { ...p, r: 12, color: '#fffdf6', seed: i + 7 }, t)); } },
  ],
  rooms: [
    g => { // lines are crossed once
      const S = g.newStage({ walk: true, move: false, edge: { w: 9 } }), N = S.load({ n: 5, pos: [[-.12, 0], [-.88, -.72], [-.8, .8], [.4, -.42], [.9, .4]], edges: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4]] });
      g.say('cross every line. each one breaks behind you.'); // triangle with a tail
      const st = trail(g, S, { start: N[0], onDone: () => g.win({ say: 'you went for a walk.', words: ['walk'] }), onStuck: (s, k) => { g.say(k > 1 ? 'stuck. and look who got left behind.' : 'stuck. and one got left behind.'); } });
      const h = () => guide(g, S, st); g.ghost(h()); return { ...st.touch, hint: h };
    },
    g => { // the house every child draws
      const S = g.newStage({ walk: true, move: false, edge: { w: 9 } }), H = { n: 5, pos: [[-.62, .85], [.62, .85], [.62, -.15], [-.62, -.15], [0, -.95]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [4, 2]] };
      S.load(H, { fit: 'square', scale: .92, dy: .07 });
      g.say('one stroke, every line. tap a dot to start.');
      let show = 0; const st = trail(g, S, { onDone: () => { show = 1; g.win({ say: 'start on a three, end on a three. curious.' }); }, onStuck: s => { if (s.tries === 1) g.say(S.around(s.start).length % 2 ? 'good start. now another way round.' : 'try starting somewhere else.'); if (s.tries >= 2) { show = 1; g.say(s.tries < 4 ? 'how many lines at each dot? look.' : 'start where it is odd.'); } } });
      return { ...st.touch, hint: () => guide(g, S, st), over(c) { if (show) S.nodes.forEach(n => count(c, S, n, 34, 19)); } };
    },
    g => { // the first graph anyone ever thought about
      const { S, N } = town(g), num = { a: 0 }, tags = [], flags = []; g.say('a real town, 1736. cross all seven bridges, each once.'); g.after(5, () => { if (!S.walker && !S.quit) g.say('tap a dot to start.'); });
      const st = trail(g, S, { onStuck: (s, k) => { g.say([k > 1 ? 'some bridges left. again?' : 'one bridge left. again?', 'hmm. another start?', 'the whole town tried for years.', 'if you think it cannot be done, ring the bell.'][Math.min(3, s.tries - 1)]); } });
      const pennant = (c, f) => { c.save(); c.translate(f.x, f.y); c.scale(f.s, f.s); c.rotate(-.06 + Math.sin(g.t * 3 + f.x) * .03); rope(c, [{ x: 0, y: 0 }, { x: 0, y: -84 }], { color: PAPER, w: 6, edge: 3 }); print(c, new Path2D('M-2 -90L-88 -90L-74 -69L-88 -48L-2 -48Z'), { fill: f.color, lw: 4 }); text(c, f.word, -38, -68, 25, { weight: 800 }); c.restore(); };
      return {
        ...st.touch, hint: () => { if (st.tries > 1) return [{ from: g.unit(centre('b-nope')) }]; if (!S.walker) return [{ from: N[1] }]; const at = S.walkerAt, e = st.live(at)[0]; return e ? [{ from: S.at(e, .1, at), to: S.at(e, .9, at) }] : null; }, under(c, t) { river(g, c, t); },
        over(c) { tags.forEach(({ e, into, color, k }) => { const p = S.at(e, .34, N[1]); c.save(); c.translate(p.x, p.y); c.scale(k, k); print(c, blob(0, 0, 29, { n: 12, seed: e.seed }), { fill: color, lw: 4, off: 0 }); text(c, into ? 'in' : 'out', 0, 1, 27, { weight: 800, color: color === '#ff5136' ? '#fff' : INK }); c.restore(); }); if (num.a) N.forEach(n => count(c, S, n, 46, 26 * num.a)); flags.forEach(f => pennant(c, f)); },
        nope: { truth: true, after: { say: 'leonhard euler rang this bell. graph theory began.', words: ['euler'] }, async proof() { // walk it: in, out, in, out, in, and there you are
          S.quit = true; const E = S.edges, isle = N[1], pay = (e, color) => { e.slack = false; e.line = undefined; e.dash = undefined; e.w = e.w0; e.color = color ?? e.was; };
          st.spent.clear(); E.forEach(e => pay(e)); N.forEach(n => { n.mood = 'calm'; }); S.putWalker(N[0], { speed: 330 }); S.on.step = S.on.stuck = null; let hues = ['#ffd400', '#ff5fa2'];
          const go = (e, to, color) => new Promise(ok => { S.walker.queue.push({ e, from: S.walkerAt, to, f: 0 }); const into = to === isle; if (into || e.a === isle || e.b === isle) { const q = { e, into, color, k: 0 }; tags.push(q); g.tween(q, { k: 1 }, .35, ease.back); pay(e, color); } else pay(e, '#a87440'); S.on.arrive = () => { S.on.arrive = null; if (into) S.boop(isle, 1.5); ok(); }; });
          g.say('every visit eats two bridges. one in, one out.'); await g.wait(.7);
          await go(E[0], N[1], hues[0]); await go(E[2], N[2], hues[0]); await g.wait(.5); await go(E[3], N[1], hues[1]); await go(E[1], N[0], hues[1]); await g.wait(.4);
          g.say('the fifth lets you in. nothing lets you out.'); await go(E[4], N[3], null); await go(E[6], N[1], '#ff5136'); S.walker.mood = 'sad'; isle.mood = 'wow'; g.sound.no(); S.shake(isle); await g.wait(2.4);
          g.say('so an odd one can only be a start, or an end.'); tags.length = 0; S.walker = null; E.forEach(e => pay(e)); g.tween(num, { a: 1 }, .5, ease.back); N.forEach((n, i) => g.after(i * .18, () => { n.mood = 'wow'; S.hop(n); g.sound.note(i * 2 + 3, .25); })); await g.wait(3);
          g.say('all four are odd. a walk has only two ends.'); const plant = (n, f) => { f.n = n; g.sound.pop(5); return g.tween(f, { x: n.hx - 30, y: n.hy - 14, s: 1 }, .45, ease.back); };
          flags.push({ x: 0, y: -g.hh * 1.3, s: 0, word: 'start', color: '#ffd400' }, { x: 0, y: -g.hh * 1.3, s: 0, word: 'end', color: '#fffdf6' });
          for (const [a, b] of [[0, 2], [1, 3], [1, 2]]) { plant(N[a], flags[0]); await plant(N[b], flags[1]); N.forEach((n, i) => { n.mood = i === a || i === b ? 'happy' : 'sad'; if (n.mood === 'sad') S.shake(n); }); g.sound.no(); await g.wait(1.15); }
          await g.wait(.6);
        } },
      };
    },
    g => { // so mend the town
      const { S, N } = town(g); S.opts.walk = false; S.opts.link = true; S.opts.unlink = false; g.say('build one bridge. then walk them all.'); let st = null;
      const nums = c => N.forEach(n => count(c, S, n, 46, 22)); g.ghost([{ from: N[0], to: N[2] }]);
      S.on.linked = e => { e.color = '#ff5fa2'; e.w = 17; if (e.a === N[0] && e.b === N[2] || e.a === N[2] && e.b === N[0]) e.curve = (e.a === N[0] ? 1 : -1) * Math.min(330, g.hw * .52); S.opts.link = false; S.opts.walk = true; g.sound.win(); g.say('only two red ones left. now walk all eight.'); st = trail(g, S, { onDone: () => g.win({ say: 'one bridge changed what was possible.' }), onStuck: s => { g.say('start on a red number.'); } }); };
      return { down: p => st?.touch.down(p), up: p => st?.touch.up(p), under: (c, t) => river(g, c, t), over: nums, hint: () => st ? guide(g, S, st) : [{ from: N[0], to: N[1] }] };
    },
    g => { // all even: a mandala you can enter anywhere
      const S = g.newStage({ walk: true, move: false, r: 26, edge: { w: 9 } }), A = G.make.cycle(6).pos, E = [], pos = [...A, ...A.map(([x, y]) => { const a = Math.atan2(y, x) + TAU / 12; return [Math.cos(a) * .5, Math.sin(a) * .5]; })]; for (let i = 0; i < 6; i++) E.push([i, (i + 1) % 6], [i, i + 6], [i + 6, (i + 1) % 6], [i + 6, (i + 1) % 6 + 6]);
      S.load({ n: 12, pos, edges: E }, { fit: 'square', scale: .9, dy: .06, edge: i => ({ color: pal.hues[i % 4 === 0 ? 2 : i % 4 === 3 ? 0 : 1] }) }); g.say('24 lines. start anywhere.');
      let show = 0; const st = trail(g, S, { loop: true, onDone: () => { show = 1; g.win({ say: 'home again. every dot here is even.', words: ['circuit'] }); }, onStuck: () => { g.say('home too soon. but a loop can start anywhere.'); g.after(1.2, () => { if (st.dry()) g.ghost(guide(g, S, st)); }); }, onTurn: () => g.say('same loop, new beginning. carry on.') });
      return { ...st.touch, hint: () => guide(g, S, st), over(c) { if (show) S.nodes.forEach(n => count(c, S, n, 26, 17)); } };
    },
  ],
};
