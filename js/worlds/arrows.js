// Lines that only go one way. From this alone: before and after, loops nobody can start, line-ups, and fame.
import { TAU, clamp, dist, ease, hash, lerp } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { critter, hero } from '../critter.js';
import * as G from '../graph.js';
import { ICON, cake, house, somebody } from './arrows-closet.js';

const pal = { ground: '#7ed9ff', shade: ['#6fcff8', '#92e1ff', '#63c6f0'], hues: ['#ff4f5e', '#ffd400', '#3b55e6', '#fffdf6', '#ff8fd0'] };
const RED = '#ff4f5e', YEL = '#ffd400', BLUE = '#3b55e6';
const upright = (g, P) => P.map(([u, v]) => g.tall ? [v, u] : [u, v]);
const badge = (c, x, y, s, { r = 20, fill = YEL, color = INK } = {}) => { print(c, blob(x, y, r, { n: 11, seed: 3 }), { fill, lw: 3.5, off: 0 }); text(c, s, x, y + 1.5, r * 1.15, { color, weight: 800 }); };

// An arrow you can read from anywhere along it: chevrons march the way it goes.
function march(c, P, t, { color = PAPER, w = 15, ink = INK, from = 0, to = 0, speed = 46, gap = 30, still = false } = {}) {
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + dist(P[i], P[i - 1])); const L = S[S.length - 1], at = s => { let i = 1; while (i < P.length - 1 && S[i] < s) i++; const f = clamp((s - S[i - 1]) / (S[i] - S[i - 1] || 1)); return { x: lerp(P[i - 1].x, P[i].x, f), y: lerp(P[i - 1].y, P[i].y, f), a: Math.atan2(P[i].y - P[i - 1].y, P[i].x - P[i - 1].x) }; };
  rope(c, P, { color, w, edge: 3.5, seed: Math.round(P[0].x) }); c.strokeStyle = ink; c.lineWidth = Math.max(2.5, w * .26); c.lineCap = c.lineJoin = 'round'; c.beginPath(); const h = w * .3;
  for (let s = from + 8 + (still ? gap / 2 : t * speed % gap); s < L - to - 4; s += gap) { const p = at(s), x = Math.cos(p.a), y = Math.sin(p.a); c.moveTo(p.x - x * h + y * h, p.y - y * h - x * h); c.lineTo(p.x + x * h * .5, p.y + y * h * .5); c.lineTo(p.x - x * h - y * h, p.y - y * h + x * h); } c.stroke();
}
// A plain arrow between two points, stopping short of both.
function shaft(c, a, b, { color = INK, w = 7, ra = 34, rb = 40, bow = 0, line = INK, alpha = 1, head = w + 11 } = {}) {
  const L = dist(a, b) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L, m = { x: (a.x + b.x) / 2 + nx * bow, y: (a.y + b.y) / 2 + ny * bow }, q = (p, o, r) => { const d = dist(p, o) || 1; return { x: p.x + (o.x - p.x) * r / d, y: p.y + (o.y - p.y) * r / d }; }, s = q(a, m, ra), e = q(b, m, rb), h = head, an = Math.atan2(e.y - m.y, e.x - m.x), n = { x: e.x - Math.cos(an) * h * 1.2, y: e.y - Math.sin(an) * h * 1.2 };
  c.save(); c.globalAlpha *= alpha; const P = Array.from({ length: 9 }, (_, i) => { const f = i / 8, g = 1 - f; return { x: g * g * s.x + 2 * g * f * m.x + f * f * n.x, y: g * g * s.y + 2 * g * f * m.y + f * f * n.y }; }); rope(c, P, { color, w, edge: line ? head < 14 ? 2.4 : 3.5 : 0, line, amp: .7 });
  const H = new Path2D(); H.moveTo(e.x, e.y); H.lineTo(n.x - Math.sin(an) * h * .75, n.y + Math.cos(an) * h * .75); H.lineTo(n.x + Math.sin(an) * h * .75, n.y - Math.cos(an) * h * .75); H.closePath(); c.lineJoin = 'round'; if (line) { c.strokeStyle = line; c.lineWidth = head < 14 ? 4 : 7; c.stroke(H); } c.fillStyle = color; c.fill(H); c.restore();
}

// ── found by search. The way there is 4, the way back is 9; the lower right corner is a mistake.
const TOWN = { n: 14, pos: [[-.95, .05], [-.62, -.8], [-.6, .82], [-.38, -.02], [-.12, -.9], [-.1, .62], [.16, -.18], [.42, -.88], [.95, -.02], [.55, .2], [.28, .95], [.8, .95], [.6, .6], [.95, -.85]], edges: [[0, 1], [2, 0], [0, 3], [1, 3], [4, 1], [3, 4], [3, 2], [2, 5], [3, 5], [4, 6], [7, 4], [6, 7], [5, 6], [6, 9], [9, 5], [7, 8], [8, 9], [6, 8], [10, 11], [11, 12], [12, 10], [5, 10], [9, 12], [8, 11], [7, 13]] };
// Wearing: x before y. The hat has no arrows at all.
const WEAR = { ids: ['pants', 'trousers', 'socks', 'shoes', 'shirt', 'tie', 'jacket', 'hat'], edges: [[0, 1], [1, 3], [2, 3], [4, 5], [5, 6], [4, 1]], pos: [[.04, .36], [.5, .42], [.2, .02], [.96, .24], [.04, .76], [.42, .93], [.9, .8], [.72, -.06]] };
const MORNING = { ids: ['slippers', 'bread', 'toast', 'glasses', 'kettle', 'coffee', 'awake', 'egg', 'bag'], say: ['slippers', 'bread', 'toast', 'glasses', 'a kettle', 'coffee', 'waking up', 'breakfast', 'work'], edges: [[0, 4], [1, 2], [2, 7], [3, 4], [4, 5], [5, 6], [6, 3], [5, 7], [7, 8]], pos: [[-.93, .62], [-.3, .95], [.28, .9], [-.62, -.62], [-.42, .22], [.12, .0], [.1, -.88], [.6, .28], [.95, -.4]] };
const FAME = { n: 10, me: 5, edges: [[6, 3], [0, 7], [9, 6], [9, 5], [7, 4], [1, 0], [5, 6], [5, 8], [5, 4], [4, 8], [8, 9], [2, 6], [4, 1], [5, 1], [3, 2]], pos: [[-.92, -.55], [-.35, -.9], [.3, -.85], [.92, -.5], [-.55, .05], [.1, -.05], [.62, .2], [-.9, .75], [-.15, .85], [.55, .92]] };
// How many legal orders? Count ways to finish from every set of things already done.
function orders({ ids, edges }) { const n = ids.length, W = Array(1 << n).fill(0); W[(1 << n) - 1] = 1; for (let s = (1 << n) - 2; s >= 0; s--) for (let i = 0; i < n; i++) if (!(s >> i & 1) && edges.every(([a, b]) => b !== i || s >> a & 1)) W[s] += W[s | 1 << i]; return W[0]; }
const thing = (g, S) => (c, n) => { if (!n.id2) return false; const y = n.y - n.hop, sh = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0; c.save(); c.translate(n.x + sh, y); c.scale(1 + n.squash, 1 - n.squash); print(c, blob(0, 0, n.r, { seed: n.seed, shape: 'blob' }), { fill: n.off ? '#a9e6ff' : n.done ? YEL : PAPER, lw: 4.5 }); if (!n.off) { c.scale(n.r / 38, n.r / 38); ICON[n.id2](c, g.t); } c.restore(); return true; };

export default {
  pal, scale: [0, 2, 4, 5, 7, 9, 11], root: 48,
  backdrop(ctx, F, t) { // the weather, pointing at things
    const R = Math.min(F.w, F.h), point = (x, y, k, rot, f) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(-90, -34); ctx.quadraticCurveTo(-40, -46, 0, -34); ctx.lineTo(96, -30); ctx.quadraticCurveTo(116, -20, 96, -8); ctx.lineTo(24, -6); ctx.quadraticCurveTo(44, 8, 26, 18); ctx.quadraticCurveTo(36, 32, 14, 38); ctx.quadraticCurveTo(-30, 56, -90, 36); ctx.fill(); ctx.fillRect(-190, -26, 86, 54); ctx.restore(); };
    point(F.x + F.w * .16, F.y + F.h * .2, R / 380, .25 + Math.sin(t * .3) * .12, '#92e1ff'); point(F.x + F.w * .86, F.y + F.h * .74, R / 330, Math.PI + .3 + Math.sin(t * .24 + 1) * .12, '#6fcff8');
    for (const [u, v, r, s, f] of [[.62, .12, .13, 9, '#92e1ff'], [.2, .82, .16, 6, '#6fcff8'], [.98, .3, .11, 12, '#92e1ff']]) { const x = F.x + ((F.w * u + t * s) % (F.w + R * .8)) - R * .1, y = F.y + F.h * v, q = R * r; ctx.fillStyle = f; ctx.beginPath(); for (const [a, b, k] of [[0, 0, 1], [1.1, .22, .7], [-1.1, .25, .66], [.45, -.5, .7]]) { ctx.moveTo(x + a * q + q * k, y + b * q); ctx.arc(x + a * q, y + b * q, q * k, 0, TAU); } ctx.fill(); }
  },
  face(ctx, t) { ouroboros(ctx, 0, 0, 62, 23, t, RED); },
  gift(ctx, r, t) { // someone has been shot by a fact
    const w = Math.sin(t * 3.1) * r * .04, a = { x: r * .3, y: r * .12 }, b = { x: r * 1.86, y: r * .42 + w }, L = dist(a, b), x = (b.x - a.x) / L, y = (b.y - a.y) / L; rope(ctx, [a, b], { color: '#e0a05a', w: r * .13, edge: r * .07 });
    for (const [s, col] of [[1, RED], [-1, RED]]) for (let i = 0; i < 3; i++) { const o = L - r * (.02 + i * .2), px = a.x + x * o, py = a.y + y * o, P = new Path2D(); P.moveTo(px - x * r * .2, py - y * r * .2); P.lineTo(px + x * r * .1 - y * s * r * .32, py + y * r * .1 + x * s * r * .32); P.lineTo(px + x * r * .26 - y * s * r * .28, py + y * r * .26 + x * s * r * .28); P.lineTo(px, py); P.closePath(); print(ctx, P, { fill: i === 1 ? PAPER : col, lw: r * .07, off: 0 }); }
  },
  words: [
    { id: 'directed', say: 'lines that only go one way. like falling.', ground: YEL, mini(c, t) { const A = { x: -46, y: -34 }, B = { x: 46, y: 34 }; march(c, [A, { x: 8, y: -12 }, B], t, { w: 13, color: '#7ed9ff', gap: 20, speed: 30 }); critter(c, { ...A, r: 15, color: '#ff8fd0', seed: 5 }, t); critter(c, { ...B, r: 15, color: RED, seed: 8, mood: 'happy' }, t); const q = t * .7 % 2.4, f = q < 1 ? ease.inOut(q) : 1 - Math.max(0, Math.sin(clamp((q - 1.2) / .9) * Math.PI)) * .2; hero(c, lerp(A.x, B.x, f), lerp(A.y, B.y, f) - 24, 10, t, { walking: q < 1 || (q > 1.2 && q < 2.1), step: t * 13, face: q < 1.2 ? 1 : -1, mood: q > 1.4 ? 'sad' : 'happy' }); } },
    { id: 'topological', say: 'a line-up in which every arrow points forward.', ground: '#ff8fd0', mini(c, t) { const E = [[0, 2], [1, 2], [2, 4], [1, 3], [3, 4]], k = ease.inOut(clamp(Math.sin(t * 1.3) * 1.4 + .5)), R = [[-30, -42], [44, 30], [-48, 20], [38, -34], [2, 54]], P = R.map(([x, y], i) => ({ x: lerp(x, -56 + i * 28, k), y: lerp(y, 14, k) })); for (const [a, b] of E) shaft(c, P[a], P[b], { color: k > .97 ? YEL : PAPER, w: 4.5, head: 9, ra: 10, rb: 13, bow: -k * (b - a) * 34 }); P.forEach((p, i) => critter(c, { ...p, r: 11, color: pal.hues[i], seed: i + 3, mood: k > .97 ? 'happy' : 'calm' }, t)); } },
    { id: 'cycle', say: 'a walk that bites its own tail.', ground: RED, mini(c, t) { ouroboros(c, 0, 0, 50, 17, t, '#00b8a9'); } },
    { id: 'tournament', say: 'everyone meets everyone. a line-up always exists.', ground: '#7a45e0', mini(c, t) { const B = [[0, 1], [1, 2], [2, 0], [0, 3], [3, 1], [2, 3]], L = [2, 0, 3, 1], k = ease.inOut(clamp(Math.sin(t * 1.2) * 1.5 + .5)), R = [[-40, -40], [42, -38], [40, 42], [-42, 40]], P = R.map(([x, y], i) => ({ x: lerp(x, -54 + L.indexOf(i) * 36, k), y: lerp(y, 14, k) })); for (const [a, b] of B) { const d = L.indexOf(b) - L.indexOf(a); shaft(c, P[a], P[b], { color: d === 1 ? YEL : PAPER, w: d === 1 ? 5 : 3, head: d === 1 ? 9 : 8, ra: 11, rb: d === 1 ? 14 : 16, bow: k * (d === 1 ? 0 : -d * 34) }); } P.forEach((p, i) => critter(c, { ...p, r: 11, color: pal.hues[i], seed: i + 30, mood: 'happy' }, t)); } },
    { id: 'pagerank', say: 'important if important ones point at you. google began here.', ground: YEL, mini(c, t) { const P = [[0, 0], [-52, -34], [50, -40], [54, 32], [-46, 42]].map(([x, y]) => ({ x, y })), E = [[1, 0], [2, 0], [3, 0], [4, 0], [0, 2]]; for (const [a, b] of E) shaft(c, P[a], P[b], { color: '#7ed9ff', w: 4.5, head: 10, ra: a ? 8 : 24, rb: b ? 14 : 27, bow: 12 }); P.forEach((p, i) => critter(c, { ...p, r: i ? i === 2 ? 14 : 8 : 26, color: i ? '#c9c2b4' : RED, seed: i + 3, mood: i ? 'calm' : 'happy' }, t)); c.fillStyle = INK; for (let i = 0; i < 44; i++) { const e = E[i % 5], f = (t * .5 + (hash(i, 2) + 1) / 2) % 1, a = P[e[0]], b = P[e[1]], h = Math.abs(Math.sin(f * 14 + i)) * 6; c.fillRect(lerp(a.x, b.x, f) + hash(i, 3) * 5, lerp(a.y, b.y, f) - h + hash(i, 4) * 5, 3, 3); } } },
  ],
  bells: 1, rooms: [errand, dressing, morning, tournament, fame],
};
function ouroboros(c, x, y, R, w, t, color) { // an arrow with a head, an eye, and a tail it cannot leave alone
  c.save(); c.translate(x, y); c.rotate(t * .8); const G0 = .52, P = Array.from({ length: 32 }, (_, i) => { const a = i / 31 * (TAU - G0); return { x: Math.cos(a) * R, y: Math.sin(a) * R }; }), chomp = .1 + Math.abs(Math.sin(t * 4)) * .2; c.lineCap = 'round';
  const body = m => { for (const [col, ex] of [[INK, w * .4], [color, 0]]) for (let i = 1; i < m; i++) { c.strokeStyle = col; c.lineWidth = w * (.26 + .74 * Math.min(1, i / 12)) + ex; c.beginPath(); c.moveTo(P[i - 1].x, P[i - 1].y); c.lineTo(P[i].x, P[i].y); c.stroke(); } };
  const jaw = s => { c.save(); c.translate(P[30].x, P[30].y); c.rotate(-G0 + TAU / 4 + .16 + s * chomp); print(c, new Path2D(`M${-w * .5} ${s * w * .1}L${-w * .35} ${s * w * 1.02}Q${w * .9} ${s * w * .95} ${w * 1.9} ${s * w * .12}Z`), { fill: color, lw: w * .2, off: 0 }); if (s < 0) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = w * .15; c.beginPath(); c.arc(w * .3, -w * .62, w * .36, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(w * .42, -w * .58, w * .17, 0, TAU); c.fill(); } c.restore(); };
  body(32); jaw(1); c.save(); c.beginPath(); c.arc(P[0].x, P[0].y, w * 1.1, 0, TAU); c.clip(); body(12); c.restore(); c.fillStyle = PAPER; for (let i = 6; i < 28; i += 4) { c.beginPath(); c.arc(P[i].x, P[i].y, w * .17, 0, TAU); c.fill(); } jaw(-1); c.restore();
}

// 1 ── there and back again are different questions.
function errand(g) {
  const gr = TOWN, S = g.newStage({ walk: true, move: false, r: 29 }), N = S.load({ ...gr, pos: upright(g, gr.pos) }, { node: i => ({ color: ['#fffdf6', '#ff8fd0', '#ffd400', '#ff4f5e'][(i * 7 + 1) % 4], seed: i + 41, ...(i === 0 || i === 8 ? { r: 40 } : {}) }), edge: () => ({ arrow: true }) }), D = Array.from({ length: gr.n }, (_, i) => G.bfs(gr, i, true).dist);
  const HOME = 0, SHOP = 8, lost = i => D[i][HOME] === Infinity, used = new Map(); let goal = SHOP, got = false, steps = 0, there = 0, stuck = 0, sky = 0, over = false; S.phys.spring = 0;
  const put = i => { S.putWalker(N[i], { r: 21 }); S.walker.y -= 70; S.locked = false; stuck = sky = 0; g.sound.boing(); N.forEach((n, k) => { if (lost(k)) n.mood = 'calm'; }); }; put(HOME); g.say('get the cake. mind the arrows.'); g.ghost([{ from: N[0], to: N[3] }]);
  S.on.canWalk = e => !over; S.on.stuck = (a, b) => { if (S.linked(a, b)) { S.pluck(S.between(a, b)[0]); g.say('that one only goes the other way.'); } };
  const rescue = async () => { S.locked = true; const w = S.walker; w.queue.length = 0; w.mood = 'sad'; await g.wait(.7); w.lift ??= 40; g.sound.whoosh(.8); sky = 1; await g.tween(w, { lift: g.hh * 2.6 }, 1.5, ease.in); [...used].forEach(([e, k]) => k === goal && used.delete(e)); steps = 0; put(got ? SHOP : HOME); g.say(got ? 'back at the shop. another way home.' : 'again. some streets never lead out.'); };
  S.on.arrive = (n, e) => {
    steps++; used.set(e, goal); const i = n.i, w = S.walker; if (lost(i)) { stuck++; if (stuck === 1) { w.mood = 'wow'; g.sound.no(); g.say(S.edges.some(x => x.a === n) ? 'you can walk. can you leave?' : 'a street into nowhere.'); N.forEach((m, k) => { if (D[i][k] < Infinity) m.mood = 'grr'; }); } if (stuck >= 4 || !S.edges.some(x => x.a === n)) rescue(); return; }
    if (i !== goal || w.queue.length) return; if (!got) { got = true; there = steps; steps = 0; goal = HOME; g.sparks(n.x, n.y, 18); g.sound.chord([0, 2, 4, 7], .07); w.mood = 'happy'; g.say('now carry it home.'); return; }
    over = true; const home = steps; g.say(`${there} steps there. ${home} steps back.`); g.sparks(n.x, n.y, 24); g.after(2, () => g.win({ say: 'with arrows, the way back is its own question.', words: ['directed'] }));
  };
  const col = e => used.get(e) === SHOP ? YEL : used.get(e) === HOME ? '#ff8fd0' : PAPER;
  S.on.drawEdge = (c, e) => { march(c, S.pts(e), g.t, { color: col(e), from: e.a.r, to: e.b.r }); return true; };
  S.on.drawNode = (c, n) => { if (n.i === HOME) { house(c, n.x, n.y - n.hop, 1.25 + n.squash); return true; } if (n.i === SHOP) { print(c, blob(n.x, n.y, 42, { shape: 'flower', seed: 2 }), { fill: YEL, lw: 4.5 }); if (!got) cake(c, n.x, n.y - n.hop - 2, 1, g.t); return true; } return false; };
  return {
    over(c, t) { const w = S.walker; if (!w) return; const y = w.y - (w.lift ?? w.node.r * .9 + w.r * .6); if (got) cake(c, w.x, y - 42, .85, t); if (sky) { const by = y - (got ? 130 : 96); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(w.x, y - 18); c.lineTo(w.x, by + 36); c.stroke(); print(c, blob(w.x, by, 40, { shape: 'egg', seed: 3, sy: 1.1 }), { fill: RED, lw: 4.5 }); } },
    hint() { if (!S.walker || S.locked || over) return []; const at = S.walkerAt.i, p = G.shortestPath(gr, at, goal, { directed: true }); if (!p) { const e = S.edges.find(x => x.a.i === at); return e ? [{ from: e.a, to: e.b }] : null; } return p.slice(1, 4).map((v, i) => ({ from: N[p[i]], to: N[v] })); }, // trapped: keep walking, somebody will come
  };
}

// 2 ── six legs, eight garments. An arrow means before.
function dressing(g) {
  const T = WEAR, n = T.ids.length, all = orders(T), S = g.newStage({ move: false, r: 40 }), spot = ([u, v]) => g.tall ? { x: lerp(-g.hw + 62, g.hw - 62, u), y: lerp(g.hh * .16, g.hh - 60, v) } : { x: lerp(-g.hw * .06, g.hw - 62, u), y: lerp(-g.hh + 86, g.hh - 60, v) };
  const N = T.ids.map((id, i) => S.node({ ...spot(T.pos[i]), id2: id, i, seed: i + 4 })), worn = []; T.edges.forEach(([a, b]) => S.edge(N[a], N[b])); S.phys.spring = 0; const fly = [], fling = []; let from = null, mood = 'calm', oops = 0, row = 0;
  const place = () => g.tall ? { x: -8, y: -g.hh * .5, k: Math.min(g.hw * 2 / 400, g.hh / 450) } : { x: -g.hw * .57, y: 24, k: Math.min(g.hw * .86 / 400, g.hh * 2 / 440) };
  g.say('dress somebody. an arrow means: before.'); g.ghost([{ from: N[0] }]);
  const need = i => T.edges.filter(([a, b]) => b === i && !N[a].done).map(e => e[0]), JOKE = { pants: 'superman.', shirt: i => T.ids[i] === 'tie' ? 'where did the tie go?' : 'very summer.', socks: 'socks outside. bold.', tie: 'the tie wants to be seen.', trousers: 'over the shoes? ambitious.' };
  const send = async (i, fat) => { const f = { i, t: 0, fat, from: fat ? null : from }; from = null; fly.push(f); g.sound.whoosh(.2); await g.wait(.34); fly.splice(fly.indexOf(f), 1); worn.push({ id: T.ids[i], t: 0, fat, i }); g.sound.pop(worn.length); return worn[worn.length - 1]; };
  S.on.tap = async m => {
    if (m.done || m.off || row) { from = null; return; } const i = m.i, miss = need(i);
    if (!miss.length) { m.done = m.off = true; if (oops) g.say(''); await send(i); mood = 'happy'; g.sound.note(worn.length + 2, .3); g.after(.7, () => { mood = 'calm'; }); if (N.every(x => x.done) && worn.length === n) finish(); return; }
    oops++; S.locked = true; const bad = [i, ...miss]; bad.forEach(k => { N[k].off = true; }); await send(i); for (const k of miss) await send(k, true); mood = 'dizzy'; g.sound.boing(); const J = JOKE[T.ids[miss[0]]]; g.say(typeof J === 'function' ? J(i) : J); S.edges.forEach(e => { if (e.b.i === i && miss.includes(e.a.i)) e.hot = g.t; });
    await g.wait(1.3); g.sound.no(); for (const k of bad) { const w = worn.findIndex(x => x.i === k); fling.push({ ...worn[w], t: 0, s: k % 2 ? 1 : -1 }); worn.splice(w, 1); } mood = 'calm'; await g.wait(.45); bad.forEach(k => { N[k].off = false; S.boop(N[k]); }); S.locked = false;
  };
  S.on.drop = (m, p) => { from = p; S.on.tap(m); }; // dragged on is as good as tapped
  async function finish() { // the wardrobe lines up in the order it was put on
    row = 1; mood = 'love'; g.sparks(place().x, place().y, 26); await g.wait(.9); g.say('your order, in a line. every arrow points forward.'); const order = worn.map(w => w.i), line = () => order.forEach((k, j) => { const f = j / (n - 1), a = g.tall ? { x: lerp(-g.hw + 48, g.hw - 48, f), y: g.hh * .62 } : { x: lerp(-g.hw * .1, g.hw - 48, f), y: g.hh * .24 }; N[k].hx = a.x; N[k].hy = a.y; }); lined = line; line(); N.forEach(x => { x.off = false; }); const at = k => order.indexOf(k); g.tween({ k: 0 }, { k: 1 }, .8, ease.inOut, f => { N.forEach(x => { x.r = lerp(40, 33, f); }); S.edges.forEach(e => { e.bow = f * (at(e.b.i) - at(e.a.i)); }); row = 1 + f; }); g.sound.chord([0, 2, 4, 6, 8, 10, 12], .08); await g.wait(2.7);
    const tot = [...Array(n)].reduce((p, _, i) => p * (i + 1), 1); g.win({ say: `${all} right ways to get dressed. ${(tot - all).toLocaleString('en')} wrong ones.`, words: ['topological'] });
  }
  let lined = null; S.on.drawNode = thing(g, S);
  S.on.drawEdge = (c, e) => { const hot = e.hot && g.t - e.hot < 2, gone = e.a.done && !row; if (e.bow) { const f = row - 1, s = g.tall ? .62 : 1, up = (n, d) => ({ x: n.x + d * f, y: n.y - n.r * .8 * f }); shaft(c, up(e.a, 7), up(e.b, -5), { color: YEL, w: 7, ra: lerp(e.a.r - 4, 3, f), rb: lerp(e.b.r + 8, 5, f), bow: -f * s * (22 + e.bow * 36) }); return true; } shaft(c, e.a, e.b, { color: hot ? RED : gone ? '#bfeeff' : row > 1.9 ? YEL : PAPER, w: hot ? 12 : 8, ra: e.a.r - 4, rb: e.b.r + 8, line: gone ? '#5fa9c9' : INK }); return true; };
  return {
    update(dt) { for (const w of worn) w.t += dt; for (const f of fly) f.t += dt; for (const f of fling) f.t += dt; while (fling[0]?.t > 1) fling.shift(); },
    under(c, t) { const p = place(), hop = mood === 'love' ? Math.abs(Math.sin(t * 6)) * 14 : 0; c.fillStyle = '#5fc0ea'; c.beginPath(); c.ellipse(p.x, p.y + 204 * p.k, 190 * p.k, 20 * p.k, 0, 0, TAU); c.fill(); c.save(); c.translate(p.x + 20 * p.k, p.y - hop); c.scale(p.k, p.k); somebody(c, worn, t, mood === 'love' ? 'happy' : mood); c.restore(); },
    over(c, t) { const p = place(), P = S.press, d = P?.moved && P.n; if (d && !d.done && !d.off) { c.save(); c.translate(P.p.x, P.p.y - 10); c.scale(1.7, 1.7); ICON[d.id2](c, t); c.restore(); } for (const f of fly) { const a = f.from ?? N[f.i], q = ease.inOut(clamp(f.t / .34)); c.save(); c.translate(lerp(a.x, p.x, q), lerp(a.y, p.y, q) - Math.sin(q * Math.PI) * 90); c.rotate(q * TAU); c.scale(1 + q * 1.4, 1 + q * 1.4); ICON[T.ids[f.i]](c, t); c.restore(); } for (const f of fling) { const a = N[f.i], q = clamp(f.t / .45); if (q < 1) { c.save(); c.translate(lerp(p.x, a.x, q), lerp(p.y, a.y, q) - Math.sin(q * Math.PI) * 160); c.rotate(f.t * 14 * f.s); c.scale(2.2 - q * 1.2, 2.2 - q * 1.2); ICON[f.id](c, t); c.restore(); } } },
    hint() { const m = N.find(x => !x.done && !need(x.i).length); return m && !row ? [{ from: m }] : []; }, resize() { if (lined) lined(); else N.forEach((x, i) => { const p = spot(T.pos[i]); x.hx = p.x; x.hy = p.y; }); },
  };
}

// 3 ── BELL. A morning in which nothing can go first.
function morning(g) {
  const T = MORNING, S = g.newStage({ move: false, r: 40 }), N = S.load({ n: T.ids.length, edges: T.edges, pos: upright(g, T.pos) }, { node: i => ({ id2: T.ids[i], seed: i + 9 }) }); S.phys.spring = 0; let hits = 0, walk = null; const red = new Set();
  const need = i => T.edges.filter(([a, b]) => b === i && !N[a].done).map(e => e[0]);
  g.say('monday. do everything on the list.'); g.ghost([{ from: N[0] }]);
  S.on.tap = m => { if (m.done || walk) return; const miss = need(m.i); if (!miss.length) { m.done = true; S.hop(m); g.sparks(m.x, m.y, 10); g.sound.note(N.filter(x => x.done).length * 2, .3); return; }
    hits++; g.sound.no(); S.shake(m); const a = N[miss[0]]; S.hop(a); const e = S.between(a, m)[0]; e.hot = g.t; S.pluck(e, 1, true); g.say(`no ${T.say[m.i].replace(/^a /, '')} before ${T.say[miss[0]].replace(/^a /, 'the ')}.`); if (hits === 6) g.after(1.8, () => g.say('cannot be done? then ring the bell.')); }; S.on.drop = m => S.on.tap(m); // a wobbly tap is still a tap
  S.on.drawNode = thing(g, S);
  S.on.drawEdge = (c, e) => { const hot = e.hot && g.t - e.hot < 1.2, gone = e.a.done; shaft(c, e.a, e.b, { color: red.has(e) || hot ? RED : gone ? '#bfeeff' : PAPER, w: red.has(e) ? 14 : hot ? 12 : 8, ra: e.a.r - 4, rb: e.b.r + 8, line: gone ? '#5fa9c9' : INK }); return true; };
  const back = i => { const L = need(i); return L.length ? L[L.length - 1] : -1; }; // somebody who has to come first, and has not
  return {
    over(c, t) { if (walk) hero(c, walk.x, walk.y - 52, 22, t, { walking: walk.go, step: t * 16, face: walk.f, mood: walk.m ?? 'calm', gifts: g.gifts }); },
    hint: () => { const m = N.find(x => !x.done && !need(x.i).length); if (m) return [{ from: m }]; const b = document.getElementById('b-nope').getBoundingClientRect(); return [{ from: g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }) }]; },
    nope: { truth: true, after: { say: 'a loop of befores has no first. nobody in it can start.', words: ['cycle'] }, async proof() {
      let at = 8; walk = { x: N[at].x, y: N[at].y, go: false, f: -1 }; g.say('walk backwards. what must come before this?'); g.sound.boing(); await g.wait(1.7);
      const step = async (sec, k) => { const p = back(at), e = S.between(N[p], N[at])[0]; walk.go = true; walk.f = N[p].x < N[at].x ? -1 : 1; await g.tween(walk, { x: N[p].x, y: N[p].y }, sec, ease.inOut); walk.go = false; at = p; S.boop(N[p]); g.sound.note(12 - k % 9, .25); return e; };
      const seen = new Map([[8, 0]]); let k = 1; for (;; k++) { await step(.55, k); if (seen.has(at)) break; seen.set(at, k); if (k === 2) g.say('and before that?'); await g.wait(.18); }
      walk.m = 'wow'; S.hop(N[at], 420); g.say(`${T.say[at]} again. we have been here.`); await g.wait(1.9); const len = k - seen.get(at);
      walk.m = 'dizzy'; for (let r = 0; r < len * 3; r++) { const e = await step(Math.max(.13, .42 - r * .035), r); red.add(e); if (r === len) g.say('round and round. there is no first one.'); }
      N.forEach((n, i) => { if (need(i).length) S.shake(n); }); await g.wait(1.6);
    } },
  };
}

// 4 ── everyone has fought everyone. Find the gap.
function tournament(g) {
  const TOTAL = 7, S = g.newStage({ r: 36 }), beat = Array.from({ length: TOTAL }, () => Array(TOTAL).fill(false)), who = [['#a7a29a', 7, 'blob'], [PAPER, 16, 'square'], [RED, 4, 'dot'], ['#ffd400', 23, 'flower'], ['#7a45e0', 25, 'tri'], ['#00b8a9', 31, 'cloud'], ['#ff8fd0', 38, 'egg']];
  for (const [a, b] of G.pairs(TOTAL)) { const w = Math.random() < .5; beat[a][b] = w; beat[b][a] = !w; } for (const [a, b] of [[0, 2], [2, 1], [1, 0]]) { beat[a][b] = true; beat[b][a] = false; } // the first three are stone, paper, scissors
  const add = i => { const n = S.node({ x: 0, y: 0, i, color: who[i][0], seed: who[i][1], shape: who[i][2] }); return n; }, row = [0, 2, 1].map(add); let wait = null, held = null, gap = -1, busy = true, demo = null, tries = 0, done = false; const all = { k: 0 }, round = { k: 0 };
  const N = () => S.nodes, slot = (k, m) => { const f = m > 1 ? k / (m - 1) * 2 - 1 : 0, w = Math.min(1, m / 6.4); return g.tall ? { x: -g.hw * .48, y: f * (g.hh - 64) * w } : { x: f * (g.hw - 64) * w, y: -g.hh * .34 }; }, home = () => g.tall ? { x: g.hw * .56, y: 0 } : { x: 0, y: g.hh * .62 };
  const lay = () => { const inRow = row.filter(n => n !== held), m = inRow.length + (gap >= 0 ? 1 : 0); inRow.forEach((n, k) => { const p = slot(gap >= 0 && k >= gap ? k + 1 : k, m); n.hx = p.x; n.hy = p.y; }); if (wait && wait !== held) { const p = home(); wait.hx = p.x; wait.hy = p.y; } }; lay(); N().forEach(n => { n.x = n.hx; n.y = n.hy; n.mood = 'happy'; });
  const good = () => row.every((n, k) => !k || beat[row[k - 1].i][n.i]);
  const arrive = async () => { // walks in, fights everybody, sits down. The very last one loses twice first, so there is something to watch
    busy = true; const n = add(N().length), last = N().length === TOTAL; if (last) row.forEach((m, k) => { if (k < 3) { beat[n.i][m.i] = k === 2; beat[m.i][n.i] = k < 2; } }); const p = home(); n.x = g.tall ? g.hw + 90 : p.x; n.y = g.tall ? p.y : g.hh + 160; n.hx = p.x; n.hy = p.y; n.known = 0; wait = n; lay(); g.sound.whoosh(.3); await g.wait(.55); for (const m of row) { const w = beat[n.i][m.i]; n.x += (m.x - n.x) * .3; n.y += (m.y - n.y) * .3; S.boop(m, 1.6); S.boop(n, 1.4); n.known++; (w ? m : n).shakeT = .3; g.sound.note(w ? 9 : 2, .28); await g.wait(.2); } busy = false;
  };
  g.say('stone beats scissors beats paper beats stone.'); g.tween(round, { k: 1 }, .8, ease.out); g.after(3.2, async () => { g.tween(round, { k: 0 }, .5); await arrive(); g.say('someone new. squeeze them in: each must beat the next.'); g.ghost(hint()); });
  S.on.move = n => { if (busy || done) return; held = n; const m = row.filter(x => x !== n).length, p = g.pointer ?? n, L = g.tall ? p.y : p.x, off = g.tall ? Math.abs(p.x - slot(0, 1).x) : Math.abs(p.y - slot(0, 1).y); if (off > (g.tall ? 150 : 150)) gap = -1; else { gap = 0; for (let k = 0; k < m; k++) { const q = slot(k, m); if ((g.tall ? q.y : q.x) < L) gap = k + 1; } } lay(); };
  S.on.drop = async n => {
    if (busy || done) { held = null; gap = -1; lay(); return; } const was = row.indexOf(n), into = gap; held = null; gap = -1; if (into < 0) { lay(); return; } if (was >= 0) row.splice(was, 1); row.splice(into, 0, n); if (n === wait) wait = null; lay(); g.sound.pop(into);
    N().forEach(x => { x.mood = 'calm'; }); if (!good()) { tries++; g.sound.no(); row.forEach((x, k) => { if (k && !beat[row[k - 1].i][x.i]) { row[k - 1].mood = 'sad'; x.mood = 'grr'; S.shake(row[k - 1]); } }); if (tries % 3 === 1) g.say('a red arrow is backwards. try another gap.'); if (tries % 3 === 0) g.say('after someone who beats them. before someone they beat.'); return; }
    if (wait || all.k) return; row.forEach((x, k) => { x.mood = 'happy'; g.after(k * .07, () => { S.hop(x); g.sound.note(k * 2, .25); }); }); await next();
  };
  const next = async () => { busy = true; await g.wait(1); const k = N().length; if (k < TOTAL - 1) { await arrive(); g.say(['and another.', 'there seems to be room every time.'][(k - 4) % 2] ?? 'and another.'); return; }
    g.say('one more. will there always be a gap? watch.'); await arrive(); busy = true; done = true; demo = { at: 0 }; await g.wait(1); const n = wait; let j = 0; for (; j < row.length; j++) { demo.at = j; const lose = beat[row[j].i][n.i]; g.sound.note(lose ? 2 : 11, .3); S.boop(row[j], 1.5); g.say(lose ? j ? 'they lose to the next one too.' : 'the newcomer loses to the first.' : j ? 'here they win. so: just before this one.' : 'they beat the first. so: front of the line.'); await g.wait(lose && j ? .9 : 1.7); if (!lose) break; }
    if (j === row.length) { g.say('loses to everyone? then last. that works too.'); await g.wait(1.8); } row.splice(j, 0, n); wait = null; demo = null; lay(); g.sound.win(); await g.wait(.8); g.tween(all, { k: 1 }, 1.4, ease.out); g.sound.chord([0, 2, 4, 6, 8, 10], .1); await g.wait(1.4); done = false; busy = false; g.win({ say: `${TOTAL} fighters, ${TOTAL * (TOTAL - 1) / 2} fights, and always a line-up.`, words: ['tournament'] }); };
  const prop = (c, n) => { if (n.i > 2) return; const x = n.x, y = n.y - n.hop; c.save(); c.translate(x, y); if (n.i === 2) { c.rotate(Math.sin(g.t * 3) * .08); const q = .16 + Math.abs(Math.sin(g.t * 4)) * .16; for (const s of [1, -1]) { c.save(); c.translate(0, -26); c.rotate(s * q); print(c, new Path2D('M-6 0L-3 -54Q0 -62 4 -54L7 0Z'), { fill: '#dfe9ef', lw: 3.5, off: 0 }); c.restore(); } } if (n.i === 1) { c.strokeStyle = '#8fb7d9'; c.lineWidth = 3; for (const l of [-22, 24]) { c.beginPath(); c.moveTo(-24, l); c.lineTo(24, l); c.stroke(); } } c.restore(); };
  function hint() { // whoever is new; or whoever, moved once, mends the row; or the first misfit, put back among those who do fit
    if (busy) return []; const fits = R => R.every((x, k) => !k || beat[R[k - 1].i][x.i]), aim = (x, R, j) => { const m = R.length, a = slot(Math.max(0, j - 1), m), b = slot(Math.min(m - 1, j), m), o = j === 0 ? -50 : j === m ? 50 : 0; return [{ from: x, to: { x: (a.x + b.x) / 2 + (g.tall ? 0 : o), y: (a.y + b.y) / 2 + (g.tall ? o : 0) } }]; }, gapFor = (x, R) => { for (let j = 0; j <= R.length; j++) if (fits([...R.slice(0, j), x, ...R.slice(j)])) return j; return -1; };
    if (fits(row)) return wait ? aim(wait, row, gapFor(wait, row)) : []; for (const x of [...row].sort((a, b) => b.i - a.i)) { const R = row.filter(y => y !== x), j = gapFor(x, R); if (j >= 0) return aim(x, R, j); }
    const k = row.findIndex((x, k) => k && !beat[row[k - 1].i][x.i]), x = row[k]; return aim(x, row.filter(y => y !== x), gapFor(x, row.slice(0, k)));
  }
  return {
    under(c, t) {
      if (all.k && !held) for (let i = 0; i < row.length; i++) for (let j = i + 2; j < row.length; j++) { const a = row[i], b = row[j], d = j - i, up = beat[a.i][b.i], W = (g.tall ? -1 : 1) * d * (g.tall ? 86 : 88) * all.k; up ? shaft(c, a, b, { color: PAPER, w: 4, line: null, ra: 40, rb: 42, bow: W, alpha: all.k }) : shaft(c, b, a, { color: BLUE, w: 4, line: null, ra: 40, rb: 42, bow: -W, alpha: all.k }); } // every other fight, for the record
      if (round.k > .01 && !all.k) { const [a, , b] = row; shaft(c, b, a, { color: PAPER, w: 8, ra: 40, rb: 46, bow: 180, alpha: round.k }); } // paper beats stone: no strongest one, and still a line
      const n = held ?? wait; const V = row.filter(x => x !== held); // who beats whom, for whoever is being placed
      if (n && gap >= 0) for (const [m, before] of [[V[gap - 1], 1], [V[gap], 0]]) { if (!m) continue; const w = beat[n.i][m.i], ok = w !== !!before; w ? shaft(c, n, m, { color: ok ? YEL : RED, w: 11, ra: 40, rb: 46 }) : shaft(c, m, n, { color: ok ? YEL : RED, w: 11, ra: 40, rb: 46 }); }
      else if (n) V.forEach((m, k) => { if (n.known !== undefined && n === wait && k >= n.known) return; const w = beat[n.i][m.i], dim = demo && demo.at !== k; w ? shaft(c, n, m, { color: YEL, w: 8, ra: 40, rb: 46, alpha: dim ? .35 : 1 }) : shaft(c, m, n, { color: BLUE, w: 8, ra: 40, rb: 46, alpha: dim ? .35 : 1 }); });
      for (let k = 1; k < row.length; k++) { const a = row[k - 1], b = row[k]; if (a === held || b === held || (gap >= 0 && V.indexOf(b) === gap)) continue; beat[a.i][b.i] ? shaft(c, a, b, { color: PAPER, w: 11, ra: 38, rb: 44 }) : shaft(c, b, a, { color: RED, w: 11, ra: 38, rb: 44 }); }
      if (gap >= 0) { const p = slot(gap, V.length + 1); c.strokeStyle = INK; c.lineWidth = 4; c.setLineDash([9, 10]); c.lineDashOffset = -t * 30; c.beginPath(); c.arc(p.x, p.y, 46, 0, TAU); c.stroke(); c.setLineDash([]); }
    },
    over(c) { row.forEach(n => prop(c, n)); },
    hint, resize: lay, nope: { truth: false, tease: 'there is always a gap. look where losing turns to winning.' },
  };
}

// 5 ── four hundred fleas decide who matters.
function fame(g) {
  const n = FAME.n, me = FAME.me, S = g.newStage({ move: false, r: 26 }), N = S.load({ ...FAME, pos: upright(g, FAME.pos) }, { node: i => ({ color: i === me ? '#b9b4aa' : [RED, YEL, PAPER, '#ff8fd0', '#7a45e0', '#00b8a9'][i % 6], seed: i === me ? 50 : i + 61, mood: i === me ? 'sad' : 'calm' }) }), LIMIT = 2; S.phys.spring = 0; S.edges.forEach(e => { e.was = e.a; e.turn = 0; });
  let rank = G.pagerank(S.graph()), won = false, tries = 0; const flipped = () => S.edges.filter(e => e.a !== e.was), size = p => 15 + Math.sqrt(p) * 82; N.forEach((x, i) => { x.r = size(rank[i]); });
  let out = []; const wire = () => { out = N.map(x => S.edges.filter(e => e.a === x)); }; wire();
  // A flea sits, picks an arrow at random, runs along it. One time in seven it simply jumps somewhere else.
  const F = Array.from({ length: 420 }, (_, i) => ({ at: Math.floor(Math.random() * n), q: Math.random(), e: null, to: 0, a: Math.random() * TAU, r: Math.random(), h: i })), go = f => { const L = out[f.at]; f.q = 0; if (!L.length || Math.random() < .15) { f.e = null; f.to = Math.floor(Math.random() * n); } else { f.e = L[Math.floor(Math.random() * L.length)]; f.to = f.e.b.i; } f.sp = .8 + Math.random() * .5; };
  F.forEach(go); g.say('fleas follow arrows. few ever visit the grey one.'); g.after(4, () => { if (!tries) g.say('turn two arrows around. make it the most famous.'); }); g.after(1, () => { if (!tries) g.ghost([{ from: () => S.at(S.edges[9], .5) }]); });
  const best = () => { let b = 0; rank.forEach((p, i) => { if (p > rank[b]) b = i; }); return b; }, flip = (G0, k) => ({ n, edges: G0.edges.map(([a, b], i) => k.includes(i) ? [b, a] : [a, b]) }), tops = p => p.every((x, i) => i === me || p[me] > x * 1.02);
  function hint() { // the two best flips that agree with what is already turned; otherwise undo one
    const T = flipped().map(e => S.edges.indexOf(e)), base = flip(S.graph(), T), m = S.edges.length; for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) if (T.every(k => k === i || k === j) && tops(G.pagerank(flip(base, [i, j]), .85, 50))) { const e = S.edges[[i, j].find(k => !T.includes(k)) ?? i]; return [{ from: () => S.at(e, .5) }]; } return T.length ? [{ from: S.at(S.edges[T[0]], .5) }] : []; }
  S.on.tapEdge = e => {
    if (won) { turn(e); return; } const back = e.a !== e.was; if (!back && flipped().length >= LIMIT) { g.sound.no(); S.pluck(e, 1.2, true); g.say('two only. turn one back first.'); flipped().forEach(x => { x.hot = g.t; }); return; } turn(e); tries++;
    const T = flipped().length; if (tops(rank)) { won = true; S.locked = true; N[me].mood = 'wow'; g.say('oh. oh.'); g.after(3, () => { S.locked = false; N[me].mood = 'love'; N[me].color = '#ff8a1f'; g.win({ say: 'one famous friend can beat many unknown ones.', words: ['pagerank'] }); }); } else if (T === LIMIT) g.say(best() === me ? 'nearly. it is almost a tie.' : ['still not the one. turn one back, try another.', 'who is already famous? get them to point at you.', 'or make a friend famous first.'][Math.min(2, Math.floor(tries / 3) % 3)]);
  };
  const turn = e => { [e.a, e.b] = [e.b, e.a]; e.curve = -(e.curve ?? 0); e.turn = 1; S.pluck(e, 1, true); g.sound.boing(); wire(); const was = rank; rank = G.pagerank(S.graph()); for (const f of F) if (f.e === e && f.q < 1) { f.to = e.b.i; f.at = e.a.i; f.q = 1 - f.q; } g.sound.note(rank[me] > was[me] ? 9 : 2, .25, .12); };
  S.on.drawEdge = (c, e) => { const hot = e.a !== e.was, P = S.pts(e), m = P[6], q = ease.inOut(1 - e.turn), a = Math.PI * (1 - q), Q = e.turn > 0 ? P.map(p => ({ x: m.x + (p.x - m.x) * Math.cos(a) - (p.y - m.y) * Math.sin(a), y: m.y + (p.x - m.x) * Math.sin(a) + (p.y - m.y) * Math.cos(a) })) : P, bad = e.hot && g.t - e.hot < .8; march(c, Q, g.t, { color: hot ? '#ff8fd0' : '#d8f4ff', w: hot ? 17 : 12, from: e.a.r, to: e.b.r, gap: 26, speed: bad ? 200 : 40, ink: hot ? INK : '#2b7ea3' }); return true; };
  return {
    update(dt) { for (const e of S.edges) e.turn = Math.max(0, e.turn - dt * 3); N.forEach((x, i) => { x.r += (size(rank[i]) - x.r) * Math.min(1, dt * 1.4); if (!won || i !== me) x.mood = i === best() ? 'happy' : i === me ? 'sad' : 'calm'; }); for (const f of F) { f.q += dt / 1.15 * f.sp; if (f.q >= 1.45) { f.at = f.to; go(f); } } },
    up() { const P = S.press; if (P?.e && P.moved) { S.press = null; if (!S.locked) S.on.tapEdge(P.e); return true; } }, // an arrow dragged round is an arrow turned
    over(c, t) {
      const pts = S.edges.map(e => S.pts(e)), ix = new Map(S.edges.map((e, i) => [e, i])); c.fillStyle = INK; c.beginPath();
      for (const f of F) { let x, y; const a = N[f.at], b = N[f.to], w = Math.sin(f.h * 7.3) * 7; if (f.q >= 1) { const R = b.r * (.35 + f.r * .95); x = b.x + Math.cos(f.a + f.r * 9) * R; y = b.y + Math.sin(f.a + f.r * 9) * R - Math.abs(Math.sin(t * 9 + f.h)) * 9; } else if (f.e) { const P = pts[ix.get(f.e)], q = clamp(f.q) * 12, i = Math.min(11, Math.floor(q)); x = lerp(P[i].x, P[i + 1].x, q - i) + w; y = lerp(P[i].y, P[i + 1].y, q - i) - Math.abs(Math.sin(f.q * 16 + f.h)) * 15 + w * .5; } else { x = lerp(a.x, b.x, f.q); y = lerp(a.y, b.y, f.q) - Math.sin(f.q * Math.PI) * 170; } c.moveTo(x + 3.6, y); c.arc(x, y, 3.6, 0, TAU); } c.fill();
      const b = N[best()], y = b.y - b.r - 13 + Math.sin(t * 3) * 3; print(c, new Path2D(`M${b.x - 23} ${y + 8}L${b.x - 27} ${y - 18}L${b.x - 11} ${y - 5}L${b.x} ${y - 25}L${b.x + 11} ${y - 5}L${b.x + 27} ${y - 18}L${b.x + 23} ${y + 8}Z`), { fill: YEL, lw: 4, off: 2 });
      const T = LIMIT - flipped().length, q = g.place(.93, .9); if (!won) for (let i = 0; i < LIMIT; i++) { const x = q.x - 24 + (g.tall ? 0 : i * 54), y2 = q.y - (g.tall ? i * 54 : 0), on = i < T; print(c, blob(x, y2, 22, { seed: i + 5, n: 10 }), { fill: on ? '#ff8fd0' : '#6fcff8', lw: on ? 4 : 2.5, off: on ? 2 : 0 }); c.strokeStyle = on ? INK : '#3f9cc4'; c.lineWidth = 4.5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.arc(x, y2, 10, -.4, TAU - 1.5); c.moveTo(x - 7, y2 - 16); c.lineTo(x + 2, y2 - 10); c.lineTo(x - 6, y2 - 3); c.stroke(); } // two turns, as coins
    },
    hint,
  };
}
