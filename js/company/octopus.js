// The octopus. Eight hands, and all of them free. It holds whoever is next to it, so it asks how few of it are enough.
import { clamp, lerp } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { PETS } from '../pets.js';
import { bfs, components } from '../graph.js';
import { grips, held } from './maths.js';
import { NUMBER, centre, lay } from './field.js';

const pal = { ground: '#3f9fd8', shade: ['#4fabdf', '#338fc8', '#62b8e8'], hues: ['#ffd400', '#ff9ec7', '#ff9326', '#86d63f', '#fffdf6'] }, ARM = '#a98bff', SAND = '#ffe9bd';
export const ONE = { n: 9, lines: 8, pos: [[-.85, -.45], [-.45, .15], [-.8, .72], [-.15, -.72], [.02, .12], [-.1, .8], [.45, -.5], [.6, .6], [.9, -.1]], edges: [] };
export const TWO = [
  { n: 9, few: 2, pos: [[-.85, -.2], [-.5, .65], [-.35, -.7], [-.02, .05], [.3, .75], [.38, -.72], [.62, .1], [.92, -.5], [.9, .7]], edges: [[0, 2], [1, 2], [1, 3], [2, 3], [2, 5], [3, 4], [3, 5], [3, 6], [4, 6], [5, 7], [6, 7], [6, 8], [7, 8]] },
  { n: 13, few: 3, pos: [[-.95, .1], [-.72, -.7], [-.62, .75], [-.38, -.02], [-.22, -.85], [-.1, .6], [.1, -.25], [.3, .85], [.38, -.85], [.52, .15], [.75, -.5], [.82, .75], [.97, 0]], edges: [[0, 2], [0, 3], [1, 3], [1, 4], [2, 5], [4, 5], [4, 6], [4, 8], [5, 6], [5, 7], [6, 7], [6, 8], [6, 10], [7, 11], [9, 10], [9, 11], [10, 11], [11, 12]] },
];
const ring = (n, few) => ({ n, few, pos: Array.from({ length: n }, (_, i) => [Math.sin(i / n * Math.PI * 2) * .82, -Math.cos(i / n * Math.PI * 2) * .82]), edges: Array.from({ length: n }, (_, i) => [i, (i + 1) % n]) });
// Nine in a ring, a cube seen from above, and eight in a ring
export const THREE = [ring(9, 3), { n: 8, few: 2, pos: [[-.72, -.85], [.72, -.85], [.72, .85], [-.72, .85], [-.3, -.33], [.3, -.33], [.3, .33], [-.3, .33]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]] }, ring(8, 3)];

const shell = (c, n, fill = SAND) => { const { x, y, r } = n; print(c, blob(x, y, r, { seed: n.seed, n: 18 }), { fill, lw: 4, off: 4 }); c.strokeStyle = '#00000022'; c.lineWidth = 3; c.beginPath(); for (const k of [.35, .62]) c.arc(x, y + r * .3, r * k, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); return true; };
// An arm along a line, from a to b as far as f, with suckers
const arm = (c, S, e, from, f, t, color = ARM) => { if (f <= 0) return; const P = S.pts(e).map(p => ({ ...p })); if (e.a !== from) P.reverse(); const k = Math.max(2, Math.ceil(P.length * f)), L = P.slice(0, k).map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(12, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = Math.sin(i * .9 - t * 3) * 3.5 * Math.sin(i / 12 * Math.PI); return { x: p.x - (b.y - a.y) / d * w, y: p.y + (b.x - a.x) / d * w }; }); rope(c, L, { color, w: 13 }); L.forEach((p, i) => { if (i > 1 && i % 2) { c.fillStyle = '#ffffff99'; c.beginPath(); c.arc(p.x, p.y, 2.6, 0, 7); c.fill(); } }); };
const octo = (c, n, r, t, mood = 'calm') => { c.save(); c.translate(n.x, n.y - r * .35); PETS.octopus(c, r, t, { face: 1, mood }); c.restore(); };

// ── 1. eight lines for nine of them, and nobody further than two steps from anybody
const middle = g => {
  const S = g.newStage({ move: false, link: true }), N = lay(g, S, ONE, { node: () => ({ r: 32 }) }), st = { n: 0, far: [], in: 0, x: 0, y: 0, hub: null }; S.on.drawNode = (c, n) => shell(c, n, S.sel === n || st.far.includes(n.i) ? '#ffd400' : SAND); const net = () => ({ n: ONE.n, edges: S.edges.map(e => [e.a.i, e.b.i]) });
  const home = () => ({ x: g.hw - 46, y: g.hh - 20 }); Object.assign(st, home());
  S.on.link = (a, b) => { if (S.edges.length < ONE.lines || S.linked(a, b)) return true; g.say('eight lines, like eight arms. let one go first.'); return false; };
  S.on.change = () => {
    st.n++; const G = net(), m = G.edges.length, D = N.map((_, i) => bfs(G, i).dist); st.far = []; if (m < ONE.lines) return g.say(`${NUMBER[ONE.lines - m]} ${ONE.lines - m === 1 ? 'line' : 'lines'} left.`); let top = 0, who = []; D.forEach((L, i) => L.forEach((d, j) => { if (d > top) { top = d; who = [i, j]; } }));
    if (top === Infinity) { const C = components(G); st.far = who; return g.say(`they hang in ${NUMBER[C.count]} pieces. pull a line again to let it go.`); } if (top > 2) { st.far = who; return g.say(`from one yellow dot to the other it is ${NUMBER[top]} steps.`); }
    S.locked = true; const h = st.hub = N.find(n => S.degree(n) === 8); g.sound.whoosh(.2); g.tween(st, { x: h.x, y: h.y }, .6).then(() => g.tween(st, { in: 1 }, .7)).then(() => g.win({ say: 'one in the middle, eight arms. nobody is further than two steps.', words: ['diameter'] }));
  };
  g.say('join all nine with eight lines. nobody more than two steps apart.');
  return {
    over(c, t) { if (st.in) for (const e of S.edges) arm(c, S, e, st.hub, st.in, t); octo(c, st, st.hub ? 42 : 34, t, st.hub ? 'happy' : 'calm'); text(c, `${ONE.lines - S.edges.length}`, st.x + 40, st.y - 38, 30, { color: INK, weight: 800, outline: PAPER }); },
    hint() { if (S.locked) return []; const h = N.reduce((a, b) => S.degree(b) > S.degree(a) ? b : a, N[4]), bad = S.edges.find(e => e.a !== h && e.b !== h); if (bad && S.edges.length >= ONE.lines - 2) return [{ from: bad.a, to: bad.b }]; const o = N.find(n => n !== h && !S.linked(n, h)); return o ? [{ from: h, to: o }] : []; }, count: () => ({ n: st.n, par: 10, of: 'line' }), st,
  };
};

// Setting them down and calling them back. Each holds its dot and everybody next to it. once: and nobody may be held twice
const sitting = (g, boards, { once, start, done, next, nope }) => {
  const st = { k: 0, on: [], n: 0 }; let S, N, G;
  const build = () => { G = boards[st.k]; S = g.newStage({ move: false }); N = lay(g, S, G, { node: () => ({ r: G.n > 12 ? 29 : 32 }) }); st.on = []; S.on.drawNode = (c, n) => { const h = count()[n.i]; return shell(c, n, h > 1 && once ? '#ff7a6b' : h ? '#ffd400' : SAND); }; S.on.tap = tap; }, count = () => held(G, st.on.map(o => o.n.i));
  const tap = n => {
    if (g.scene.won || S.locked) return; const i = st.on.findIndex(o => o.n === n); if (i >= 0) { st.on.splice(i, 1); g.sound.pop(1); return g.say('back it comes.'); } if (st.on.length === G.few) { S.shake(n); g.sound.no(); return g.say('all of them are sitting. tap one to call it back.'); }
    st.on.push({ n, f: 0 }); st.n++; g.sound.pop(4 + st.on.length); S.boop(n, 1.2); const H = count(), two = H.filter(x => x > 1).length, free = H.filter(x => !x).length;
    if (!free && !(once && two)) { S.locked = true; if (st.k === boards.length - 1) return g.after(.7, () => g.win(done)); g.sound.chord([0, 2, 4], .08); g.say(next[st.k]); return g.after(1.8, () => { st.k++; build(); g.say(start[st.k]); }); }
    if (once && two) { N.forEach((n, i) => { if (H[i] > 1) S.shake(n); }); return g.say(two === 1 ? 'two are pulling at the same one.' : 'some are held twice.'); } g.say(st.on.length < G.few ? `${NUMBER[free] ?? free} are still waiting.` : `${NUMBER[free] ?? free} ${free === 1 ? 'is' : 'are'} not held. move somebody.`);
  };
  build(); g.say(start[0]); let L = null;
  return {
    update(dt) { for (const o of st.on) o.f = Math.min(1, o.f + dt * 3.2); }, over(c, t) { for (const o of st.on) for (const e of S.around(o.n)) arm(c, S, e, o.n, o.f * .96, t + o.n.i); for (const o of st.on) octo(c, o.n, 33, t, g.scene.won || S.locked ? 'happy' : 'calm'); for (let k = st.on.length; k < G.few; k++) octo(c, { x: g.hw - 40 - (k - st.on.length) * 62, y: g.hh - 4 }, 25, t + k); },
    hint() { if (S.locked) return []; const all = grips(G, once); if (!all.length) return [{ from: g.unit(centre('b-nope')) }]; const on = st.on.map(o => o.n.i); L = all.sort((a, b) => b.filter(v => on.includes(v)).length - a.filter(v => on.includes(v)).length)[0]; const bad = on.find(v => !L.includes(v)), v = L.find(v => !on.includes(v)); return [{ from: N[bad !== undefined && st.on.length === G.few ? bad : v ?? bad] }]; },
    count: () => ({ n: st.n, par: boards.reduce((s, G) => s + G.few, 0) + 2, of: 'try', }), st, ...nope && { nope: nope(st, () => ({ S, N, G })) }, resize() {},
  };
};
const few = g => sitting(g, TWO, { start: ['two of them should hold everybody. each holds its neighbours.', 'thirteen now, and three of them.'], next: ['two are enough.'], done: { say: 'three hold thirteen. the busiest dot was not one of them.', words: ['dominating'] } });
const exact = g => sitting(g, THREE, { once: true, start: ['hold everybody once. nobody twice.', 'a cube, seen from above. two of them.', 'and eight in a ring?'], next: ['three times three.', 'twice four. in opposite corners.'], done: {},
  nope: (st, now) => ({ get truth() { return st.k === 2; }, tease: 'it can be done here. everybody once.', after: { say: 'each one holds three. and eight is not made of threes.', words: ['perfectcode'] }, async proof() { const { S, N } = now(); st.on = []; await g.wait(.3); for (const v of [0, 3]) { st.on.push({ n: N[v], f: 0 }); g.sound.note(v, .3); await g.wait(.8); } for (const v of [5, 6]) { S.shake(N[v]); S.boop(N[v]); g.sound.no(); await g.wait(.45); } await g.wait(.4); } }) });

export default {
  pal, root: 45, bells: 1, pet: PETS.octopus, thanks: 'you know it now: a few in the right place hold everybody.',
  face(c, t) { c.fillStyle = pal.ground; c.fillRect(-120, -120, 240, 240); c.save(); c.translate(0, -4); PETS.octopus(c, 62, t, {}); c.restore(); },
  words: [
    { id: 'diameter', say: 'how many steps the two are apart that are furthest apart.', ground: '#ffd400', mini(c, t) { const k = t % 3 > 1.5, P = Array.from({ length: 6 }, (_, i) => k ? i ? { x: Math.cos(i * 1.2566) * 46, y: Math.sin(i * 1.2566) * 44 } : { x: 0, y: 0 } : { x: -60 + i * 24, y: Math.sin(i * 1.7) * 14 }); for (let i = 1; i < 6; i++) rope(c, [P[k ? 0 : i - 1], P[i]], { color: PAPER, w: 6 }); P.forEach((p, i) => print(c, blob(p.x, p.y, 10, { n: 12 }), { fill: (k ? [1, 3] : [0, 5]).includes(i) ? '#ff5136' : ARM, lw: 3.5, off: 0 })); text(c, k ? 2 : 5, 50, 50, 30, { color: INK, weight: 800 }); } },
    { id: 'dominating', word: 'dominating set', say: 'a few, and everybody else is next to one of them.', ground: '#a5f0c5', mini(c, t) { const P = [[-50, -30], [-10, -10], [-46, 26], [14, -48], [30, 20], [56, -18], [8, 50]].map(([x, y]) => ({ x, y })), H = [[1, 0], [1, 2], [1, 3], [4, 5], [4, 6], [4, 1]]; for (const [a, b] of H) rope(c, [P[a], P[b]], { color: ARM, w: 8 }); P.forEach((p, i) => print(c, blob(p.x, p.y, i === 1 || i === 4 ? 17 + Math.sin(t * 3 + i) : 10, { n: 12 }), { fill: i === 1 || i === 4 ? ARM : '#ffd400', lw: 3.5, off: 0 })); } },
    { id: 'perfectcode', word: 'perfect code', say: 'everybody held once. phones mend broken messages with it.', ground: '#ff9ec7', mini(c, t) { const P = Array.from({ length: 9 }, (_, i) => ({ x: Math.sin(i * .698) * 48, y: -Math.cos(i * .698) * 46 })); for (let i = 0; i < 9; i++) rope(c, [P[i], P[(i + 1) % 9]], { color: i % 3 === 1 ? '#00000033' : ARM, w: i % 3 === 1 ? 4 : 9, edge: i % 3 === 1 ? 0 : undefined }); P.forEach((p, i) => print(c, blob(p.x, p.y, i % 3 ? 9 : 15 + Math.sin(t * 3 + i), { n: 12 }), { fill: i % 3 ? '#ffd400' : ARM, lw: 3.5, off: 0 })); } },
  ],
  rooms: [middle, few, exact],
};
