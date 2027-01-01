// The dino. Nobody told it how heavy it is. A dot it steps on is gone, and all its lines with it. So with the dino one learns who holds the others together.
import { clamp, lerp } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { PETS } from '../pets.js';
import { components, cutDots } from '../graph.js';
import { Beast, NUMBER, centre, lay } from './field.js';

const pal = { ground: '#e9c46a', shade: ['#efcf7f', '#dfb856', '#f4dc9c'], hues: ['#ff5136', '#3fa7d6', '#57bf6d', '#7a5bd6', '#fffdf6'] }, CLAY = '#c9784a', PAIR = ['#7ed9ff', '#ff9ec7', '#a5f0c5', '#fffdf6'];
export const ONE = { n: 9, pos: [[-.92, .1], [-.55, -.1], [-.2, -.75], [-.12, .35], [.25, -.1], [.6, -.7], [.68, .35], [.95, .8], [.97, -.35]], edges: [[0, 1], [1, 2], [2, 3], [1, 3], [3, 4], [4, 5], [5, 6], [4, 6], [6, 7], [5, 8]] };
export const TWO = { n: 7, lines: 2, pos: [[-.85, -.6], [-.42, 0], [0, .1], [.42, 0], [.85, -.6], [-.8, .65], [.8, .65]], edges: [[0, 1], [5, 1], [1, 2], [2, 3], [3, 4], [3, 6]] };
export const THREE = [
  { n: 10, eggs: [1, 8], pos: [[-.92, 0], [-.55, -.7], [-.5, .65], [-.2, -.05], [.1, -.8], [.12, .75], [.35, -.1], [.62, -.75], [.68, .62], [.94, -.05]], edges: [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [4, 7], [3, 6], [6, 7], [5, 8], [6, 8], [7, 9], [8, 9]] },
  { n: 10, eggs: [1, 8], pos: [[-.92, 0], [-.55, -.7], [-.5, .65], [-.33, .06], [.02, .3], [-.1, .85], [.4, -.35], [.62, -.85], [.55, .7], [.94, -.05]], edges: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [2, 5], [5, 4], [1, 4], [4, 6], [6, 7], [4, 8], [7, 9], [8, 9], [6, 8]] },
];
const egg = (c, x, y, k = 1, t = 0, seed = 1) => { c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2.4) * .08); c.scale(k, k); print(c, blob(0, 0, 19, { shape: 'egg', sy: 1.18, seed, n: 16 }), { fill: '#fffdf6', lw: 4, off: 2 }); c.fillStyle = '#7ed9ff'; for (const [x, y, r] of [[-6, -5, 4], [6, 2, 3.4], [-3, 9, 3]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.restore(); };
const clod = (c, n, fill = CLAY) => { print(c, blob(n.x, n.y, n.r, { seed: n.seed, n: 18 }), { fill, lw: 4, off: 4 }); c.strokeStyle = '#00000022'; c.lineWidth = 3; c.stroke(blob(n.x, n.y, n.r * .62, { seed: n.seed + 2, n: 12 })); return true; }, crater = (c, x, y, r, seed) => { c.save(); c.globalAlpha = .5; print(c, blob(x, y + 3, r * .9, { seed, sy: .6, n: 16 }), { fill: '#a98432', lw: 3, off: 0 }); c.restore(); };
const net = (S, off) => { const N = S.nodes.filter(n => n !== off), ix = new Map(N.map((n, i) => [n, i])); return { N, n: N.length, edges: S.edges.filter(e => ix.has(e.a) && ix.has(e.b)).map(e => [ix.get(e.a), ix.get(e.b)]) }; };
// It jumps in a high arc, comes down, and everything wobbles
const Jumper = (g, x, y) => ({ x, y, up: 0, face: 1, mood: 'calm', busy: false, async to(p, sec = .45) { this.busy = true; this.face = p.x >= this.x ? 1 : -1; const a = { x: this.x, y: this.y }, o = { f: 0 }; g.sound.whoosh(.12); await g.tween(o, { f: 1 }, sec, q => q, () => { this.x = lerp(a.x, p.x, o.f); this.y = lerp(a.y, p.y, o.f); this.up = Math.sin(o.f * Math.PI) * 90; }); this.x = p.x; this.y = p.y; this.up = 0; g.sound.noise(.16, 90, .35); this.busy = false; }, draw(c, t) { c.save(); c.globalAlpha = .2; c.fillStyle = INK; c.beginPath(); c.ellipse(this.x, this.y + 4, 24, 8, 0, 0, 7); c.fill(); c.restore(); c.save(); c.translate(this.x, this.y - 28 - this.up); PETS.dino(c, 38, t, { face: this.face, mood: this.mood, walking: this.up > 4 }); c.restore(); } });

// ── 1. one after the other, and the rest stays in one piece
const tread = g => {
  const S = g.newStage({ move: false }), N = lay(g, S, ONE, { edge: () => ({ color: '#fff3d1', w: 8 }) }), D = Jumper(g, -g.hw + 40, g.hh - 14), st = { n: 0, holes: [], parts: null }; S.on.drawNode = (c, n) => clod(c, n, st.parts ? PAIR[st.parts.get(n) % 4] ?? CLAY : CLAY);
  S.on.tap = async n => {
    if (g.scene.won || S.locked) return; S.locked = true; st.n++; await D.to(n); if (!S.nodes.includes(n)) return; const R = net(S, n), C = components(R), lines = S.around(n);
    if (C.count > 1) { st.parts = new Map(R.N.map((m, i) => [m, C.comp[i]])); lines.forEach(e => { e.alpha = .15; }); n.alpha = .3; g.sound.no(); S.nodes.forEach(m => S.shake(m)); g.say(`not that one. without it there are ${NUMBER[C.count]} pieces.`); await g.wait(1.3); st.parts = null; lines.forEach(e => { e.alpha = undefined; }); n.alpha = undefined; await D.to({ x: -g.hw + 40, y: g.hh - 14 }, .4); S.locked = false; return; }
    st.holes.push({ n, x: n.x, y: n.y, seed: n.seed }); lines.forEach(e => S.snap(e)); S.remove(n); g.sparks(n.x, n.y, 12, [CLAY, '#a98432']); S.nodes.forEach(m => S.boop(m, .5)); const k = S.nodes.length; if (k === 1) { D.mood = 'happy'; return g.win({ say: 'however few there are: two of them can always go.' }); } S.locked = false; const safe = k - cutDots(net(S)).length; g.say(`crunch. still one piece. ${k > 2 ? `${NUMBER[safe]} of them could go now.` : 'two left.'}`);
  };
  g.say('the dino breaks what it steps on. the rest has to stay in one piece.');
  return { under(c) { for (const h of st.holes) crater(c, h.n.x, h.n.y, h.n.r, h.seed); }, over(c, t) { D.draw(c, t); }, hint() { if (S.locked) return []; const R = net(S), cut = cutDots(R), i = R.N.findIndex((_, i) => !cut.includes(i)); return i < 0 ? [] : [{ from: R.N[i] }]; }, count: () => ({ n: st.n, par: 9, of: 'step' }), st, D };
};

// ── 2. two more lines, and it may step wherever it likes
const sturdy = g => {
  const S = g.newStage({ move: false, link: true }), N = lay(g, S, TWO, { edge: () => ({ color: '#fff3d1', w: 8, old: true }) }), rest = { x: 0, y: g.hh - 14 }, D = Jumper(g, rest.x, rest.y), st = { n: 0, off: null, parts: null, test: false }; S.on.drawNode = (c, n) => { if (n === st.off) { crater(c, n.x, n.y, n.r, n.seed); return true; } return clod(c, n, st.parts ? PAIR[st.parts.get(n) % 4] : S.sel === n ? '#ffd400' : CLAY); };
  const mine = () => S.edges.filter(e => !e.old); S.on.unlink = e => { if (e.old) { g.say('that one was there before.'); return false; } return true; }; S.on.link = () => { if (mine().length < TWO.lines) return true; g.say('two lines, no more. pull one of them again to let it go.'); return false; };
  S.on.linked = async e => {
    e.color = '#ffd400'; e.w = 9; st.n++; if (mine().length < TWO.lines) return g.say('one more. then it tries every dot.'); S.locked = st.test = true; g.say('and now it tries them all.'); await g.wait(.5);
    for (const n of N) { await D.to(n, .34); st.off = n; const R = net(S, n), C = components(R), L = S.around(n); L.forEach(e => { e.alpha = .12; }); S.nodes.forEach(m => S.boop(m, .4)); if (C.count > 1) { st.parts = new Map(R.N.map((m, i) => [m, C.comp[i]])); g.sound.no(); R.N.forEach(m => S.shake(m)); g.say('there. without this one they fall apart.'); await g.wait(1.6); } else { g.sound.note(n.i, .25); await g.wait(.12); } L.forEach(e => { e.alpha = undefined; }); st.off = st.parts = null; if (C.count > 1) { await D.to(rest, .4); S.locked = st.test = false; return; } }
    await D.to(rest, .4); D.mood = 'happy'; g.win({ say: 'whichever it steps on, the others go round.', words: ['twoconnected'] });
  };
  g.say('draw two lines, so that the dino may step on any one dot.');
  return { over(c, t) { D.draw(c, t); }, hint() { if (S.locked) return []; const want = [[0, 4], [5, 6]], on = ([a, b]) => S.linked(N[a], N[b]), bad = mine().find(e => !want.some(([a, b]) => [e.a.i, e.b.i].includes(a) && [e.a.i, e.b.i].includes(b))); if (bad) return [{ from: bad.a, to: bad.b }]; const w = want.find(x => !on(x)); return [{ from: N[w[0]], to: N[w[1]] }]; }, count: () => ({ n: st.n, par: 2, of: 'line' }), st, D };
};

// ── 3. past two eggs and home, and no dot twice
const nests = g => {
  const st = { k: 0, n: 0, way: [] }; let S, N, G, D;
  const build = () => { G = THREE[st.k]; S = g.newStage({ move: false }); N = lay(g, S, G, { edge: () => ({ color: '#fff3d1', w: 8 }) }); D = new Beast(S, 'dino', N[G.eggs[0]], { r: 34, speed: 800 }); st.way = [G.eggs[0]]; S.on.drawNode = (c, n) => clod(c, n, st.hot?.has(n.i) ? '#ff7a6b' : st.way.includes(n.i) ? '#ffd400' : CLAY); S.on.tap = n => step(n.i); };
  const step = v => {
    if (g.scene.won || S.locked) return false; const L = st.way, at = L.at(-1), e = S.between(N[at], N[v])[0]; if (v === at) return false; if (!e) { S.shake(N[v]); g.say('along the lines, please.'); return false; }
    if (v === L.at(-2)) { L.pop(); D.go([N[at], N[v]], { lines: [e], step: () => g.sound.step(L.length) }); return true; }
    if (v === L[0] && L.length > 2) { if (!L.includes(G.eggs[1])) { S.shake(N[G.eggs[1]]); g.say('a round, but it does not come past the other egg.'); return false; } S.locked = true; L.push(v); D.go([N[at], N[v]], { lines: [e], end() { D.mood = 'happy'; g.sound.chord([0, 2, 4], .08); g.say('there one way, and back another one.'); g.after(1.7, () => { st.k++; build(); g.say('and here? past both eggs, and no dot twice.'); }); } }); return true; }
    if (L.includes(v)) { S.shake(N[v]); g.sound.no(); g.say('it has been there. that dot is gone.'); return false; } L.push(v); st.n++; D.go([N[at], N[v]], { lines: [e], step: n => { g.sound.step(L.length); S.boop(n); if (n.i === G.eggs[1]) { g.sound.pop(5); g.say('the other egg. and now home, by another way.'); } } }); return true;
  };
  build(); g.say('go past both eggs and back home. no dot twice.');
  const ring = (() => { const A = Array.from({ length: THREE[0].n }, (_, v) => THREE[0].edges.flatMap(([a, b]) => a === v ? [b] : b === v ? [a] : [])), [a, b] = THREE[0].eggs; let top = null; const go = L => { if (top && L.length >= top.length) return; for (const w of A[L.at(-1)]) if (w === a && L.length > 2 && L.includes(b)) { top = [...L]; return; } else if (!L.includes(w)) go([...L, w]); }; return start => { top = null; go(start); return top; }; })();
  return {
    move(p) { if (!S.press?.moved) return; const n = S.hitNode(p, 1.3); if (n && n.i !== st.last) { st.last = n.i; if (step(n.i)) S.press.walked = true; } else if (!n) st.last = null; }, update(dt) { D.update(dt); },
    under() { const on = new Set(st.way.slice(1).map((v, i) => S.between(N[st.way[i]], N[v])[0])); for (const e of S.edges) { e.color = on.has(e) ? '#ffd400' : '#fff3d1'; e.w = on.has(e) ? 11 : 8; } }, over(c, t) { for (const i of G.eggs) egg(c, N[i].x, N[i].y - 6, 1, t + i, i); D.draw(c, t); },
    hint() { if (S.locked) return []; if (st.k) return [{ from: g.unit(centre('b-nope')) }]; const R = ring(st.way); if (!R) return [{ from: N[st.way.at(-2)] }]; return [{ from: N[R[st.way.length] ?? G.eggs[0]] }]; },
    nope: { get truth() { return st.k === 1; }, tease: 'here it can be done. there one way, back another one.', after: { say: 'both ways would have to go through the same dot.', words: ['menger'] }, async proof() { const [v] = cutDots(G); D.halt(); st.way = []; st.hot = new Set([v]); S.boop(N[v], 2); g.sound.note(0, .3); await g.wait(.7); S.around(N[v]).forEach(e => { e.alpha = .12; }); const R = net(S, N[v]), C = components(R); N[v].r *= .6; S.on.drawNode = (c, n) => clod(c, n, n === N[v] ? '#ff7a6b' : PAIR[C.comp[R.N.indexOf(n)] % 4]); R.N.forEach(n => S.shake(n)); g.sound.no(); await g.wait(1.4); } },
    count: () => ({ n: st.n, par: 9, of: 'step' }), st, get D() { return D; },
  };
};

export default {
  pal, root: 41, bells: 1, pet: PETS.dino, thanks: 'you know it now: some dots carry more than others.',
  face(c, t) { c.fillStyle = pal.ground; c.fillRect(-120, -120, 240, 240); c.save(); c.translate(0, 4); PETS.dino(c, 64, t, {}); c.restore(); },
  words: [
    { id: 'twoconnected', word: 'two-connected', say: 'any one dot may break, and the others still hang together.', ground: '#a5f0c5', mini(c, t) { const P = Array.from({ length: 6 }, (_, i) => ({ x: Math.sin(i * 1.047) * 50, y: -Math.cos(i * 1.047) * 46 })), off = Math.floor(t * 1.2) % 6; for (let i = 0; i < 6; i++) if (i !== off && (i + 1) % 6 !== off) rope(c, [P[i], P[(i + 1) % 6]], { color: '#fff3d1', w: 8 }); P.forEach((p, i) => i === off ? crater(c, p.x, p.y, 14, 3) : print(c, blob(p.x, p.y, 13, { n: 12 }), { fill: CLAY, lw: 3.5, off: 0 })); } },
    { id: 'menger', word: 'two ways', say: 'karl menger, 1927: no weak dot, and there are always two ways.', ground: '#7ed9ff', mini(c, t) { const A = { x: -56, y: 0 }, B = { x: 56, y: 0 }, U = [A, { x: -20, y: -40 }, { x: 24, y: -38 }, B], D = [A, { x: -14, y: 38 }, { x: 28, y: 36 }, B]; rope(c, U, { color: '#ffd400', w: 9 }); rope(c, D, { color: '#ff6fae', w: 9 }); for (const p of [...U, ...D]) print(c, blob(p.x, p.y, 10, { n: 12 }), { fill: CLAY, lw: 3.5, off: 0 }); for (const p of [A, B]) egg(c, p.x, p.y - 3, .8, t, 1); } },
  ],
  rooms: [tread, sturdy, nests],
};
