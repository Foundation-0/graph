// The postman's round. Not every line: every dot, once. It sounds the same as Euler's walk. It is a different planet.
import { TAU, clamp, cross, dist, ease, hash, lerp, ring } from '../util.js';
import { INK, PAPER, blob, eye, mix, print, rope, smooth, text } from '../ink.js';
import { critter, hero } from '../critter.js';
import * as G from '../graph.js';
import { solid, still, rotate, look } from './disguises-solid.js';

const GOLD = '#ffd400', BLUE = '#2434cf', MINT = '#7ff0d4', PINK = '#ffb3d6', SKY = '#7f93ff', DARK = '#b3261b';
const pal = { ground: '#ff5136', shade: ['#f4462c', '#ff664d', '#ea3f27'], hues: [GOLD, PAPER, MINT, PINK, BLUE] };
const at = (a, i) => a[a.length + i], commas = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

// ── drawing the town
function envelope(c, x, y, w, rot = 0, seal = '#ff5136') { const h = w * .66; c.save(); c.translate(x, y); c.rotate(rot); print(c, new Path2D(`M${-w / 2} ${-h / 2}H${w / 2}V${h / 2}H${-w / 2}Z`), { fill: PAPER, lw: clamp(w * .09, 2, 5), off: 0 }); c.stroke(new Path2D(`M${-w / 2} ${-h / 2}L0 ${h * .12}L${w / 2} ${-h / 2}`)); c.fillStyle = seal; c.beginPath(); c.arc(0, h * .1, w * .1, 0, TAU); c.fill(); c.restore(); }
// A house has eyes for windows. Asleep means: letter delivered.
export function house(c, n, t, look) {
  const r = n.r, k = n.seed % 3, got = n.got, sway = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0, wall = got ? mix(n.color, DARK, .45) : n.color, roof = got ? '#7d1a13' : [BLUE, INK, BLUE][k];
  c.save(); c.translate(n.x + sway, n.y - n.hop); c.scale(1 + n.squash, 1 - n.squash); const lw = clamp(r * .11, 2, 4.5);
  print(c, new Path2D(`M${r * .34} ${-r * .5}V${-r * 1.12}H${r * .62}V${-r * .3}`), { fill: wall, lw, off: 0 });
  const R = k === 0 ? new Path2D(`M${-r} ${-r * .12}L0 ${-r * 1.1}L${r} ${-r * .12}Z`) : k === 1 ? new Path2D(`M${-r * .95} ${-r * .12}C${-r * .9} ${-r * 1.25} ${r * .9} ${-r * 1.25} ${r * .95} ${-r * .12}Z`) : new Path2D(`M${-r} ${-r * .12}L${-r * .62} ${-r * .85}H${r * .62}L${r} ${-r * .12}Z`);
  print(c, new Path2D(`M${-r * .8} ${-r * .14}L${-r * .76} ${r * .95}H${r * .78}L${r * .8} ${-r * .14}Z`), { fill: wall, lw, off: r * .07 }); print(c, R, { fill: roof, lw, off: 0 });
  const L = look ? { x: (look.x - n.x) / 160, y: (look.y - n.y) / 160 } : { x: Math.sin(t * .7 + n.seed), y: .2 }; for (const s of [-1, 1]) eye(c, s * r * .36, r * .24, r * .24, L, got ? 1 : (t * .8 + n.seed) % 4.1 < .12 ? 1 : 0, '#fff6c9');
  if (got) envelope(c, r * .06, r * .72, r * .72, -.12, wall); else { c.fillStyle = INK; c.beginPath(); c.arc(0, r * .78, r * .16, Math.PI, 0); c.lineTo(r * .16, r * .95); c.lineTo(-r * .16, r * .95); c.fill(); }
  c.restore(); if (got && !n.here) for (let i = 0; i < 2; i++) { const f = (t * .4 + n.seed * .3 + i * .5) % 1; text(c, 'z', n.x + r * (.7 + f * .3), n.y - r * (.8 + f), r * (.35 + f * .25), { color: INK, weight: 800 }); }
  return true;
}
// ── the rule: never to a dot you have been to, except straight back, which undoes.
export function round(g, S, { start = null, loop = false, spend, onDone, onDead, onStep } = {}) {
  const st = { path: [], used: [], dead: 0, over: false }, N = () => S.nodes.length;
  const paint = () => { S.nodes.forEach(n => { n.got = st.path.includes(n); n.here = n === at(st.path, -1); n.mood = n.here ? 'happy' : n.got ? 'sleep' : 'calm'; }); S.edges.forEach(e => { const on = st.used.includes(e); e.on = on; e.color = on ? GOLD : e.was ?? PAPER; e.w = on ? (e.w1 ?? 13) : (e.w0 ?? 7); if (e.shy) e.hidden = !on; }); };
  const ok = to => at(st.path, -2) === to || !st.path.includes(to) || (loop && to === st.path[0] && st.path.length === N());
  st.begin = n => { st.path = [n]; st.used = []; st.over = false; S.putWalker(n, { lift: n.r * 1.05 + 34 }); S.walker.y -= 80; g.sound.boing(); S.boop(n, 1.5); paint(); };
  st.ways = () => { const v = at(st.path, -1); return S.around(v).filter(e => { const u = S.other(e, v); return u !== at(st.path, -2) && ok(u) && (!spend || spend(e, false) !== false); }); };
  S.on.canWalk = (e, from, to) => !st.over && ok(to);
  S.on.step = (e, from, to) => { if (to === at(st.path, -2)) { st.path.pop(); st.used.pop(); g.sound.pop(0); } else { if (spend?.(e, true) === false) return false; st.path.push(to); st.used.push(e); g.sound.note(st.path.length, .22); } if (st.path.length > N()) st.over = true; paint(); onStep?.(); };
  S.on.stuck = (from, to) => { if (!st.over && st.path.includes(to)) g.say(!loop ? 'asleep already. one letter each.' : to === st.path[0] ? 'home comes last. everyone else first.' : 'been there already. nobody twice.'); };
  S.on.arrive = n => {
    S.walker.mood = 'calm'; if (n.got && n.here && st.path.length > 1) g.sparks(n.x, n.y, 4); if (S.walker.queue.length) return;
    if (loop ? st.over : st.path.length === N()) { st.over = true; S.walker.mood = 'happy'; onDone?.(st); } else if (!st.ways().length) { st.dead++; S.walker.mood = 'sad'; g.sound.no(); onDead?.(st); }
  };
  st.hint = () => { if (!S.walker || st.over) return []; const ix = n => S.nodes.indexOf(n), w = G.hamilton({ n: N(), edges: S.edges.map(e => [ix(e.a), ix(e.b)]) }, { loop, prefix: st.path.map(ix) }), k = st.path.length, here = at(st.path, -1); if (!w) return [{ from: here, to: at(st.path, -2) }]; const L = [...w, ...(loop ? [w[0]] : [])].slice(k - 1, k + 2).map(i => S.nodes[i]); return L.slice(1).map((n, i) => ({ from: L[i], to: n })); };
  st.paint = paint; if (start) st.begin(start); return st;
}
const lay = (g, S, P, o = {}) => P.map(([u, v], i) => S.node({ u: g.tall ? v : u, v: g.tall ? u : v, color: pal.hues[i % 4], seed: i + 3, r: 40, ...o }));

// ── the horse
function horse(c, x, y, k, f, t, gallop) { c.save(); c.translate(x, y); c.scale(f * k, k); c.rotate(.12 + (gallop ? Math.sin(t * 24) * .12 : Math.sin(t * 2) * .04)); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.moveTo(0, 0); c.lineTo(-34, 58); c.stroke(); c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 4; i++) print(c, blob(-13 - i * 3, -34 + i * 12, 9, { n: 8, seed: i }), { fill: BLUE, lw: 3, off: 0 });
  print(c, new Path2D('M-14 8C-18-18-14-40 4-46L6-58L15-46C26-42 40-26 44-16C46-8 36-4 30-8C22-12 18-12 14-8C14 0 14 6 14 10Z'), { fill: PAPER, lw: 4, off: 2 }); c.fillStyle = INK; c.beginPath(); c.arc(15, -32, 3.6, 0, TAU); c.arc(38, -14, 2, 0, TAU); c.fill(); c.restore(); }
const square = (x, y, r, m) => { const P = new Path2D(), p = lerp(9, 2, m); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = r / (Math.abs(Math.cos(a)) ** p + Math.abs(Math.sin(a)) ** p) ** (1 / p); P.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } P.closePath(); return P; };
// Boards: which squares, and where each one goes when the lines are allowed to pull it straight.
const RING8 = { squares: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]], w: 3, h: 3 };
const BOARD = { squares: Array.from({ length: 12 }, (_, i) => [i % 4, i >> 2]), w: 4, h: 3 };
for (const B of [RING8, BOARD]) { B.n = B.squares.length; B.edges = G.pairs(B.n).filter(([a, b]) => { const [x, y] = B.squares[a], [X, Y] = B.squares[b]; return Math.abs((x - X) * (y - Y)) === 2; }); }
{ const loop = G.hamilton(RING8, { loop: true }), P = ring(8, 1); RING8.graph = []; loop.forEach((v, i) => { RING8.graph[v] = P[i].map(x => x * .86); });
  // twelve squares are two rings of six, joined by two lines
  const hex = [[.5, -.866], [1, 0], [.5, .866], [-.5, .866], [-1, 0], [-.5, -.866]]; BOARD.graph = []; [9, 7, 1, 8, 6, 0].forEach((v, i) => { BOARD.graph[v] = [hex[i][0] * .56 - .88, hex[i][1] * .6]; }); [2, 4, 10, 3, 5, 11].forEach((v, i) => { BOARD.graph[v] = [-hex[i][0] * .56 + .88, hex[i][1] * .6]; }); }

// ── the town that cannot be done: four by four, two opposite corners missing
const TOWN = (() => { const g = G.make.grid(4, 4), keep = g.pos.map((_, i) => i).filter(i => i && i < 15); return { n: 14, cells: keep.map(i => [i % 4, i >> 2]), edges: g.edges.filter(e => e.every(i => keep.includes(i))).map(e => e.map(i => keep.indexOf(i))) }; })();

// ── every loop through n towns, each once: fix the first, and never count one backwards
const loops = n => { const out = [], go = (p, rest) => { if (!rest.length) { if (p[1] < at(p, -1)) out.push(p); return; } rest.forEach((x, i) => go([...p, x], [...rest.slice(0, i), ...rest.slice(i + 1)])); }; go([0], Array.from({ length: n - 1 }, (_, i) => i + 1)); return out; };
const lengthOf = (L, P) => L.reduce((s, v, i) => s + dist(P[v], P[L[(i + 1) % L.length]]), 0);
const countLoops = n => { let f = 1n; for (let i = 2n; i < BigInt(n); i++) f *= i; return f / 2n; };
const EIGHT = [[-.37, .38], [-.99, -.06], [.33, -.25], [-.77, -.39], [.87, .4], [.96, -.14], [.17, -.75], [.28, .91]];
const TIMES = { 9: 'nearly six hours', 10: 'two days', 11: 'three weeks', 12: 'eight months', 13: 'seven and a half years', 14: 'ninety-nine years', 15: 'since before the vikings', 16: 'since the ice age', 17: 'older than our species', 18: 'six million years', 19: 'since the dinosaurs', 20: 'two billion years', 21: '38 billion years' };

export default {
  pal, scale: [0, 2, 4, 5, 7, 9, 11], root: 48,
  backdrop(ctx, F, t) { // the biggest postmark in the world, and the edge of an airmail envelope
    const R = Math.min(F.w, F.h), x = F.x + F.w * .84, y = F.y + F.h * .24; ctx.strokeStyle = '#f4462c'; ctx.lineWidth = R * .035; for (const k of [.5, .38]) { ctx.beginPath(); ctx.arc(x, y, R * k, 0, TAU); ctx.stroke(); } ctx.fillStyle = '#f4462c'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .03; ctx.beginPath(); ctx.arc(x + Math.cos(a) * R * .44, y + Math.sin(a) * R * .44, R * .022, 0, TAU); ctx.fill(); }
    ctx.lineCap = 'round'; ctx.lineWidth = R * .028; for (let i = 0; i < 5; i++) { ctx.beginPath(); for (let k = 0; k <= 14; k++) { const u = x - R * .3 - k / 14 * F.w, v = y + (i - 2) * R * .09 + Math.sin(k * 1.4 + t * .35) * R * .025; k ? ctx.lineTo(u, v) : ctx.moveTo(u, v); } ctx.stroke(); }
    const s = R * .1, h = R * .07, by = F.y + F.h - h; for (let i = -1; i * s < F.w + s; i++) { ctx.fillStyle = i % 2 ? '#ff664d' : '#ea3f27'; ctx.beginPath(); ctx.moveTo(F.x + i * s, by + h); ctx.lineTo(F.x + i * s + s * .55, by + h); ctx.lineTo(F.x + i * s + s * .95, by); ctx.lineTo(F.x + i * s + s * .4, by); ctx.fill(); }
  },
  face(ctx, t) { ctx.save(); ctx.translate(0, -2 + Math.abs(Math.sin(t * 5)) * -5); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 18, 30); ctx.lineTo(s * 18 + Math.sin(t * 5 + s) * 9, 62); ctx.lineTo(s * 18 + Math.sin(t * 5 + s) * 9 + 9, 62); ctx.stroke(); } print(ctx, new Path2D('M-62-42L62-46L60 38L-60 36Z'), { fill: PAPER, lw: 6, off: 4 }); ctx.stroke(new Path2D('M-62-42L0 14L62-46')); eye(ctx, -24, -4, 15, { x: Math.sin(t), y: .3 }); eye(ctx, 24, -6, 12, { x: Math.sin(t), y: .3 }); ctx.restore(); },
  gift(ctx, r, t) { // a satchel at the right hip, with one letter too many
    ctx.save(); ctx.translate(r * 1.16, r * .98); ctx.rotate(-.12 + Math.sin(t * 2.6) * .04); envelope(ctx, -r * .08, -r * .42, r * .5, -.3); const w = r * .46, lw = r * .085;
    print(ctx, new Path2D(`M${-w} ${-r * .3}H${w}L${w * .92} ${r * .36}Q0 ${r * .5} ${-w * .92} ${r * .36}Z`), { fill: '#a8581f', lw, off: 0 }); print(ctx, new Path2D(`M${-w} ${-r * .3}H${w}Q${w * .8} ${r * .14} 0 ${r * .16}Q${-w * .8} ${r * .14} ${-w} ${-r * .3}Z`), { fill: '#d07a35', lw, off: 0 }); print(ctx, blob(0, r * .15, r * .085, { n: 8 }), { fill: GOLD, lw: lw * .8, off: 0 }); ctx.restore();
  },
  words: [
    { id: 'path', say: 'a walk that never visits a dot twice.', ground: BLUE, mini(c, t) { const g = G.make.grid(3, 3), P = g.pos.map(([x, y], i) => ({ x: x * 46 + hash(i, 1) * 8, y: y * 46 + hash(i, 2) * 8 })), W = [0, 1, 4, 3, 6, 7, 8, 5, 2], k = t * 1.7 % 11; g.edges.forEach(([a, b], i) => rope(c, [P[a], P[b]], { color: '#e6ddcb', w: 3, edge: 0, line: null, seed: i })); W.slice(0, 8).forEach((v, i) => { const f = clamp(k - i), a = P[v], b = P[W[i + 1]]; if (f > 0) rope(c, [a, { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) }], { color: GOLD, w: 7, edge: 3, seed: i }); }); P.forEach((p, i) => critter(c, { ...p, r: 12, color: pal.hues[[0, 2, 3, 4][i % 4]], seed: i + 2, mood: W.indexOf(i) < k ? 'sleep' : 'calm' }, t)); } },
    { id: 'hamilton', say: 'visit every dot once, then come home.', ground: GOLD, mini(c, t) { const D = G.make.dodecahedron(), W = HOME(), P = D.pos.map(([x, y]) => ({ x: x * 68, y: y * 68 + 3 })), k = t * 5 % 26; D.edges.forEach(([a, b], i) => rope(c, [P[a], P[b]], { color: '#d8cfbd', w: 2.5, edge: 0, line: null, seed: i })); W.forEach((v, i) => { const f = clamp(k - i), a = P[v], b = P[W[(i + 1) % 20]]; if (f > 0) rope(c, [a, { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) }], { color: '#ff5136', w: 5, edge: 2.2, seed: i }); }); P.forEach((p, i) => { c.fillStyle = INK; c.fill(blob(p.x, p.y, 4.6, { n: 8, seed: i })); }); } },
    { id: 'salesman', say: 'nobody knows a quick way. nobody knows there is none.', ground: MINT, mini(c, t) { const P = EIGHT.map(([x, y]) => ({ x: x * 62, y: y * 58 })), k = Math.floor(t % 7 / 5 * 2520), at = clamp(k, 1, 2520); TRY ??= loops(8); BEST ??= TRY.reduce((o, L) => { const l = lengthOf(L, P), z = o.length ? o[o.length - 1] : { l: Infinity }; o.push(l < z.l ? { l, L } : z); return o; }, []); const draw = L => { c.beginPath(); L.forEach(i => c.lineTo(P[i].x, P[i].y)); c.closePath(); c.stroke(); }; c.lineJoin = 'round'; if (k < 2520) { c.strokeStyle = '#b9b2ff'; c.lineWidth = 2.5; draw(TRY[at - 1]); } c.strokeStyle = INK; c.lineWidth = 8.5; draw(BEST[at - 1].L); c.strokeStyle = GOLD; c.lineWidth = 5; draw(BEST[at - 1].L); P.forEach((p, i) => critter(c, { ...p, r: 10, color: pal.hues[[0, 2, 3, 4][i % 4]], seed: i + 3 }, t)); } },
  ],
  rooms: [
    g => { // one letter each
      const S = g.newStage({ walk: true, move: false }), P = [[-.92, -.5], [-.1, -.86], [.86, -.62], [-.8, .22], [.06, -.06], [.95, .1], [-.55, .92], [.1, .82], [.8, .74]].map(([u, v], i) => g.tall ? [u, v * .96] : [u, v]), N = lay(g, S, P);
      [[0, 1], [0, 3], [1, 2], [1, 4], [2, 5], [3, 4], [4, 7], [5, 8], [6, 7], [7, 8], [0, 4], [2, 4], [4, 6]].forEach(([a, b]) => S.edge(N[a], N[b])); S.on.drawNode = (c, n) => house(c, n, g.t, g.pointer); g.say('a letter for every house. visit nobody twice.');
      const st = round(g, S, { start: N[0], onDead: s => g.say(s.dead < 2 ? 'dead end. step back the way you came.' : 'someone has no letter. step back.'), onDone: () => g.win({ say: 'never mind the lines. only the dots count here.', words: ['path'] }) }); g.ghost(st.hint());
      return { hint: st.hint };
    },
    g => { // Hamilton's toy, and the world it is a map of
      const S = g.newStage({ walk: true, move: false, r: 25 }), D = G.make.dodecahedron(), N = S.load(D, { fit: 'square', scale: .8, node: i => ({ color: pal.hues[[0, 2, 3, 1][Math.floor(i / 5)]], seed: i + 4 }), edge: () => ({ w0: 6, w1: 12 }) }), X = solid('ball'), to = G.isomorphism(D, X), E = [...S.edges], ball = { v: 0 }; let R = still, grab = null, spin = [.5, .12];
      const flat = () => { const m = Math.min(g.hw, g.hh) * .8; return D.pos.map(([x, y]) => ({ x: x * m, y: y * m + 22 })); }; let F = flat(); g.say('a toy from 1857. visit twenty towns, then come home.');
      const st = round(g, S, { start: N[0], loop: true, onDead: s => g.say(s.path.length === 20 ? 'everyone visited, but home is not next door.' : s.dead < 3 ? 'dead end. step back, as far as you like.' : 'an empty corner is hard to come back to.'), onDone: async () => {
        S.edges.forEach((e, i) => e.on && g.after(i * .02, () => S.pluck(e, 1, i % 3))); g.win({ say: 'home. every town once.', words: ['hamilton'] }); await g.wait(1.5); S.walker = null; N.forEach(n => { n.mood = 'happy'; n.got = false; }); g.sound.whoosh(1); S.locked = true; await g.tween(ball, { v: 1 }, 1.6, ease.inOut); g.say('all along it was a trip round the world.');
      } }); g.ghost(st.hint());
      return {
        hint: st.hint, resize() { F = flat(); }, down(p) { if (ball.v) { grab = p; return true; } }, move(p) { if (grab) { spin = [(p.x - grab.x) * .06, (p.y - grab.y) * .06]; grab = p; return true; } }, up() { if (grab) { grab = null; return true; } },
        update(dt) {
          if (ball.v) { const q = Math.hypot(...spin); if (q > .001) R = rotate(R, [-spin[1], spin[0], 0], q * dt * 1.1 * ball.v); if (!grab) { const f = Math.exp(-dt * 1.5); spin = [lerp(.5, spin[0], f), lerp(.12, spin[1], f)]; } else spin = spin.map(v => v * Math.exp(-dt * 6)); }
          const L = ball.v ? look(R, X, 3.4, Math.min(g.hw, g.hh) * 2.75) : null; N.forEach((n, i) => { const q = L?.[to[i]] ?? F[i], f = ball.v; n.x = lerp(F[i].x, q.x, f); n.y = lerp(F[i].y, q.y, f); n.z = L ? q.z : 0; n.r = lerp(25, 24 + 7 * n.z, f); n.alpha = n.z < 0 ? lerp(1, .25, f * clamp(-n.z * 4)) : 1; }); if (ball.v) { S.nodes.sort((a, b) => a.z - b.z); S.edges.sort((a, b) => a.a.z + a.b.z - b.a.z - b.b.z); E.forEach(e => { e.alpha = (e.a.z + e.b.z) < 0 ? lerp(1, .22, ball.v) : 1; }); }
        },
        under(c, t) { const m = Math.min(g.hw, g.hh), r = lerp(m * .93, m * .8, ball.v), P = blob(0, lerp(20, 0, ball.v), r, { n: 44, amp: .004 }); print(c, P, { fill: ball.v > .5 ? BLUE : '#e9a35f', lw: 5, off: 6 }); c.save(); c.clip(P); if (ball.v > .5) { c.strokeStyle = '#4757ea'; c.lineWidth = 9; for (let i = -3; i < 4; i++) { c.beginPath(); c.ellipse(0, i * r * .26, r * Math.sqrt(Math.max(0, 1 - (i * .26) ** 2)), r * .09, 0, 0, Math.PI); c.stroke(); } } else { c.strokeStyle = '#d98f4a'; c.lineWidth = 5; for (let i = 0; i < 9; i++) { c.beginPath(); for (let k = 0; k <= 8; k++) c.lineTo(-r + k * r / 4, -r + (i + .5) * r * .23 + Math.sin(k * .9 + i * 1.7) * 13); c.stroke(); } } c.restore(); },
      };
    },
    g => { // a horse on a board. The board is a graph wearing squares.
      const S = g.newStage({ walk: true, move: false, r: 60 }), L = { v: 0 }, M = { v: 0 }; let B, st, busy = false, open = false, second = false;
      const shape = () => g.tall ? ([x, y]) => [y, x] : p => p, tile = () => second ? (g.tall ? 196 : 198) : 210, cy = () => g.tall && second ? -84 : 0;
      const spot = i => { const f = shape(), [x, y] = f(B.squares[i]), [w, h] = f([B.w, B.h]), T = tile(), a = { x: (x - (w - 1) / 2) * T, y: (y - (h - 1) / 2) * T + cy() }, m = second ? (g.tall ? 330 : 345) : Math.min(g.hw, g.hh) * .95, [u, v] = f(B.graph[i]), q = ease.inOut(clamp(M.v)); return { x: lerp(a.x, u * m, q), y: lerp(a.y, v * m * (second && !g.tall ? 1.24 : 1) + cy(), q) }; };
      const stamp = () => g.tall ? { x: 0, y: g.hh - 74 } : { x: g.hw - 78, y: -g.hh + 104 };
      const setup = b => { B = b; S.nodes = []; S.edges = []; S.walker = null; L.v = M.v = 0; open = false; B.squares.forEach(([x, y], i) => S.node({ ...spot(i), dark: (x + y) % 2, seed: i + 2, i })); B.edges.forEach(([a, c]) => S.edge(S.nodes[a], S.nodes[c], { w0: 9, w1: 13, was: PAPER })); };
      const unfold = async o => { if (busy || o === open) return; busy = true; open = o; g.sound.whoosh(.5); if (o) { await g.tween(L, { v: 1 }, .7); g.sound.chord([0, 1, 2, 3, 4], .08); await g.wait(.5); await g.tween(M, { v: 1 }, 1.5); } else { await g.tween(M, { v: 0 }, 1); await g.tween(L, { v: 0 }, .4); } busy = false; };
      const play = o => { st = round(g, S, o); }; setup(RING8); g.say('a horse jumps two along, one across. visit every square.');
      play({ start: S.nodes[0], onDone: async () => {
        await g.wait(.7); g.say('now look at the jumps, not the squares.'); await unfold(true); g.say('it was only a ring.'); S.nodes.forEach((n, i) => g.after(i * .07, () => S.hop(n))); await g.wait(2.8); g.sound.whoosh();
        second = true; setup(BOARD); g.say('a bigger board. every square once.'); play({ start: S.nodes[0], onDead: s => g.say(s.dead < 2 ? 'stuck. step back.' : open ? 'round one ring. cross. round the other.' : 'hard? press the stamp.'), onDone: async () => { const was = open; await g.wait(.6); await unfold(true); g.win({ say: was ? 'the puzzle never changed. the picture did.' : 'two rings and two bridges. that is all it was.' }); } });
      } }); g.ghost(st.hint());
      S.on.drawNode = (c, n) => { const q = clamp(M.v), r = lerp(tile() * .475, 40, q), P = square(0, 0, r, q), got = n.got, base = n.dark ? BLUE : PAPER; c.save(); c.translate(n.x + (n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0), n.y - n.hop * q); const s = 1 + n.squash * (q ? 1 : .3); c.scale(s, 2 - s); print(c, P, { fill: got ? mix(base, DARK, .55) : base, lw: 4.5, off: 4 }); const e = lerp(13, 11, q), Y = lerp(-4, -4, q); for (const k of [-1, 1]) eye(c, k * e * 1.25, Y, e, g.pointer ? { x: (g.pointer.x - n.x) / 160, y: (g.pointer.y - n.y) / 160 } : { x: Math.sin(g.t + n.seed), y: 0 }, got ? 1 : (g.t * .8 + n.seed) % 4.3 < .12 ? 1 : .1, '#fff', got ? PAPER : INK); if (got && !n.here) envelope(c, 0, r * .5, r * .55, hash(n.seed, 5) * .3, base === PAPER ? '#ff5136' : base); c.restore(); return true; };
      S.on.drawEdge = () => true; // the jumps stay secret until the board unfolds
      return { trick: false, // where the horse can go is what one finds out here
        hint: () => { if (busy || S.walker?.queue.length) return []; const h = st.hint(); return second && !open && st.dead > 1 ? [{ from: stamp() }] : h; },
        down(p) { if (second && Math.hypot(p.x - stamp().x, p.y - stamp().y) < 84) { unfold(!open); return true; } }, key(k) { if (second && k === 's') { unfold(!open); return true; } },
        update() { S.nodes.forEach((n, i) => { Object.assign(n, spot(i)); n.r = lerp(tile() * .42, 40, clamp(M.v)); }); const w = S.walker; if (w) { const s = w.leg ? Math.sin(w.leg.f * Math.PI) : 0; w.lift = (lerp(26, 70, clamp(M.v)) + s * 95) / (1 - s * .55); if (w.leg && M.v > 0 && M.v < 1) w.leg.f = 1; } },
        over(c, t) {
          const w = S.walker, order = S.edges; if (L.v > 0) { c.globalAlpha = L.v; for (const e of order) if (!(e.on && M.v < .001 && L.v < .5)) { rope(c, [e.a, { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 }, e.b], { color: e.on ? GOLD : PINK, w: e.on ? 12 : 8, seed: e.seed }); } c.globalAlpha = 1; if (M.v > .3) for (const n of S.nodes) S.on.drawNode(c, n); }
          if (w) { const up = (w.lift ?? 0) * (w.leg ? 1 - Math.sin(w.leg.f * Math.PI) * .55 : 1); if (!w.leg && !st.over && M.v < .5) for (const e of st.ways()) { const a = at(st.path, -1), b = S.other(e, a), long = Math.abs(a.x - b.x) > Math.abs(a.y - b.y), mid = long ? { x: b.x, y: a.y } : { x: a.x, y: b.y }; c.lineCap = c.lineJoin = 'round'; c.lineDashOffset = -t * 26; for (const [col, w] of [[INK, 14], [GOLD, 8]]) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash([.1, 21]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(mid.x, mid.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); c.lineWidth = w * .75; c.beginPath(); c.arc(b.x, b.y, 50 + Math.sin(t * 5) * 4, 0, TAU); c.stroke(); } }
            hero(c, w.x - w.face * 8, w.y - up, 34, t, { step: w.step, walking: !!w.leg, face: w.face, mood: w.mood, look: w.leg ? null : g.pointer, gifts: g.gifts }); horse(c, w.x + w.face * 30, w.y - up - 2, 1.05, w.face, t, !!w.leg); }
          if (second) { const q = stamp(), a = Math.sin(t * 2.2) * .04; c.save(); c.translate(q.x, q.y); c.rotate(a - .06); const P = new Path2D(); for (let i = 0; i < 44; i++) { const f = i / 11 % 1, k = Math.floor(i / 11), z = [[-1 + 2 * f, -1], [1, -1 + 2 * f], [1 - 2 * f, 1], [-1, 1 - 2 * f]][k], b = i % 2 ? .93 : 1; P.lineTo(z[0] * 68 * b, z[1] * 62 * b); } P.closePath(); print(c, P, { fill: PAPER, lw: 4, off: 4 }); c.fillStyle = open ? GOLD : MINT; c.fillRect(-52, -46, 104, 92);
            if (open) for (let i = 0; i < 12; i++) { c.fillStyle = (i + (i >> 2)) % 2 ? BLUE : PAPER; c.fillRect(-44 + i % 4 * 22, -33 + (i >> 2) * 22, 22, 22); } else { const p = i => ({ x: BOARD.graph[i][0] * 33, y: BOARD.graph[i][1] * 52 }); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); for (const [i, j] of BOARD.edges) { c.moveTo(p(i).x, p(i).y); c.lineTo(p(j).x, p(j).y); } c.stroke(); c.fillStyle = '#ff5136'; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(p(i).x, p(i).y, 5, 0, TAU); c.fill(); } } c.restore(); }
        },
      };
    },
    g => { // fourteen houses, and always one letter left
      const S = g.newStage({ walk: true, move: false, physics: 'free' }), side = G.bipartite(TOWN).side, big = side.filter(x => x).length > 7 ? 1 : 0, form = { v: 0 }, line = { v: 0 }, tint = { v: 0 }; let beads = null, best = 0; // side `big` has eight
      const cell = i => { const [x, y] = TOWN.cells[i], px = g.tall ? 176 : Math.min(262, (g.hw - 84) / 1.5), py = g.tall ? 250 : 178, w = 1 - form.v, q = g.tall ? 165 : 150, s = 1, qx = lerp(px, q, form.v), qy = lerp(py, q, form.v); return { x: (x - 1.5) * qx * s + hash(i, 4) * (g.tall ? 26 : 42) * w, y: (y - 1.5) * qy * s + hash(i, 9) * 40 * w + 20 }; };
      const slot = k => g.tall ? { x: (k % 2 ? 1 : -1) * 120, y: (k - 6.5) * Math.min(78, (g.hh - 60) / 7) } : { x: (k - 6.5) * Math.min(84, (g.hw - 40) / 7), y: (k % 2 ? 1 : -1) * 62 };
      TOWN.cells.forEach((_, i) => S.node({ ...cell(i), r: 36, seed: i + 4, color: pal.hues[i % 4] })); TOWN.edges.forEach(([a, b]) => S.edge(S.nodes[a], S.nodes[b], { w0: 7 })); const N = S.nodes; S.on.drawNode = (c, n) => house(c, n, g.t, g.pointer);
      g.say('fourteen houses. tap one to begin.');
      const st = round(g, S, { onStep: () => { best = Math.max(best, st.path.length); }, onDead: s => g.say(s.dead > 2 ? (s.path.length === 13 ? 'thirteen. always thirteen? you may ring the bell.' : 'if it cannot be done, ring the bell.') : s.path.length === 13 ? 'one letter left. so close.' : 'stuck. step back, or tap a new start.') });
      S.on.tap = n => { if (!S.walker) { st.begin(n); g.say('one letter each. nobody twice.'); } }; const no = S.on.stuck; S.on.stuck = (from, to) => { if (!st.ways().length && !S.walker.leg) { st.begin(to); return; } no(from, to); };
      const count = [0, 0];
      return {
        hint: () => form.v ? [] : !S.walker ? [{ from: N[2] }] : st.dead > 2 ? [{ from: bellAt(g) }] : (() => { const v = at(st.path, -1), w = st.ways().map(e => S.other(e, v)).sort((a, b) => S.around(a).filter(e => !S.other(e, a).got).length - S.around(b).filter(e => !S.other(e, b).got).length)[0]; return [{ from: v, to: w ?? at(st.path, -2) }]; })(),
        update(dt) { N.forEach((n, i) => { const a = cell(i), b = beads ? slot(beads[i]) : a; n.x = lerp(a.x, b.x, line.v); n.y = lerp(a.y, b.y, line.v) - Math.sin(line.v * Math.PI) * (40 + i * 6); n.r = lerp(36, 32, line.v); }); },
        under(c) { if (form.v > 0) { c.globalAlpha = form.v * (1 - line.v); const s = g.tall ? 165 : 150; N.forEach((n, i) => { const p = cell(i); c.fillStyle = mix('#ff5136', side[i] === big ? '#ffb800' : BLUE, tint.v * .92); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.rect(p.x - s / 2, p.y - s / 2, s, s); c.fill(); c.stroke(); }); c.globalAlpha = 1; } if (line.v > .6) { for (let k = 0; k < 12; k++) rope(c, [slot(k), slot(k + 1)], { color: PAPER, w: 9, seed: k }); const a = slot(12), b = slot(13); rope(c, [a, b], { color: PAPER, w: 4, edge: 0, line: null, dash: [3, 13] }); } },
        over(c, t) { if (count[0] === 8) { const p = slot(13); envelope(c, p.x + (g.tall ? 92 : 6), p.y + (g.tall ? 4 : 84) + Math.sin(t * 5) * 5, 62, Math.sin(t * 5) * .12 - .1); } if (count[0]) for (const [k, v, col] of [[-1, count[0], GOLD], [1, count[1], BLUE]]) { const p = g.tall ? { x: k * 90, y: -g.hh + 24 } : { x: k * 90, y: -g.hh * .62 }; print(c, blob(p.x, p.y, 52, { seed: 3 + k, shape: 'blob' }), { fill: col, lw: 4.5 }); text(c, v, p.x, p.y + 3, 66, { color: k < 0 ? INK : '#fff', weight: 800 }); } },
        nope: { truth: true, after: { say: 'a letter always comes back. no route can fix that.' }, async proof() {
          S.walker = null; st.path = []; st.used = []; st.over = true; st.paint(); S.on.canWalk = () => true; S.on.step = S.on.arrive = null; g.say('straighten the streets.'); g.sound.whoosh(.6); await g.tween(form, { v: 1 }, 1.1); await g.wait(1);
          g.say('every street joins gold and blue.'); g.tween(tint, { v: 1 }, .8); N.forEach((n, i) => g.after(i * .05, () => { n.color = side[i] === big ? GOLD : SKY; S.boop(n); g.sound.note(side[i] === big ? 6 : 2, .2); })); await g.wait(2.6);
          g.say('so any walk goes gold, blue, gold, blue.'); const w = longest(TOWN), first = N[w[0]]; S.putWalker(first, { lift: 70, speed: 900 }); for (let k = 0; k < 8; k++) { g.sound.note(side[w[k]] === big ? 7 : 2, .3); S.hop(N[w[k]], 200); if (k < 7) S.stepAlong(S.between(N[w[k]], N[w[k + 1]])[0], N[w[k]], N[w[k + 1]]); await g.wait(.4); } await g.wait(.5); S.walker = null;
          g.say('thread them on a string: gold, blue, gold...'); let y = 0, b = 1; beads = side.map(s => { if (s === big) { const k = y; y += 2; return Math.min(k, 13); } const k = b; b += 2; return k; }); S.edges.forEach(e => { e.hidden = true; }); g.sound.whoosh(.6); await g.tween(line, { v: 1 }, 1.4); for (let k = 0; k < 13; k++) { const n = N[beads.indexOf(k)]; S.hop(n, 220); g.sound.note(k % 2 ? 2 : 7, .25); count[k % 2]++; await g.wait(.17); }
          await g.wait(.5); const last = N[beads.indexOf(13)]; count[0] = 8; g.say('eight golds, six blues. two golds would have to touch.'); last.mood = 'sad'; S.shake(last); S.hop(last); g.sound.no(); await g.wait(3.2);
        } },
      };
    },
    g => { // the shortest way round eight towns. Then twenty-one.
      const S = g.newStage({ walk: true, move: false, physics: 'free' }), N = lay(g, S, EIGHT.map(([u, v]) => g.tall ? [u * .86 + .1, v] : [u, v * .9 + .06]), { r: 36 }), all = loops(8); G.pairs(8).forEach(([a, b]) => S.edge(N[a], N[b], { shy: true, hidden: true, w1: 11, note: Math.abs(a - b) })); S.on.drawNode = (c, n) => house(c, n, g.t, g.pointer);
      let bestLoop, best, phase = 'play', sweep = null, king = null, digits = null; const plan = () => { best = Infinity; for (const L of all) { const l = lengthOf(L, N); if (l < best) { best = l; bestLoop = L; } } }; plan();
      const rope0 = () => best * 1.025, spent = () => st ? st.used.reduce((s, e) => s + dist(e.a, e.b), 0) : 0, shown = { v: 0 }; let st = null; g.say('one loop through every house. this is all the rope.');
      const lay0 = { v: 0 }, short = { v: 1, from: N[0], to: N[0] }; g.after(1.3, () => g.tween(lay0, { v: 1 }, .9, ease.inOut)); // the rope first lies about as one loop, at its true length, then is reeled in
      const tooFar = () => { const U = st.used, knot = U.some((e, i) => U.some((f, j) => j > i + 1 && cross(e.a, e.b, f.a, f.b))); g.say(knot && st.dead % 2 ? 'your rope crosses itself. that always wastes some.' : 'not enough rope. step back, try another way.'); };
      st = round(g, S, { start: N[0], loop: true, spend: (e, real) => { const okay = spent() + dist(e.a, e.b) <= rope0(); if (!okay && real) { g.sound.boing(); st.dead++; const v = at(st.path, -1); Object.assign(short, { v: 0, from: v, to: S.other(e, v) }); g.tween(short, { v: 1 }, .7, ease.linear); tooFar(); } return okay; }, onDead: tooFar, onDone: async () => {
        const mine = st.path.slice(0, 8).map(n => N.indexOf(n)), l = lengthOf(mine, N); phase = 'sweep'; S.nodes.forEach(n => { n.got = false; }); g.sound.chord([0, 2, 4, 6]); g.sparks(N[0].x, N[0].y, 20); g.say('home. is there a shorter loop? try them all.'); S.walker = null; S.locked = true; await g.wait(2); S.edges.forEach(e => { e.hidden = true; });
        sweep = { i: 0, top: Infinity }; await g.tween(sweep, { i: all.length }, 5, ease.linear, () => { const a = Math.floor(sweep.i), from = sweep.last ?? 0; for (let i = from; i < a; i++) { const q = lengthOf(all[i], N); if (q < sweep.top) { sweep.top = q; king = all[i]; g.sound.note(6 + Math.random() * 6 | 0, .18); } } sweep.last = a; if (Math.random() < .3) g.sound.tick(); });
        g.say(l < best * 1.0005 ? 'all 2,520 loops. yours is the shortest.' : 'all 2,520 loops. one was a hair shorter than yours.'); g.sound.win(); g.party(); await g.wait(3.4); phase = 'grow'; S.edges = []; S.opts.walk = false; S.locked = false; N.forEach(n => { n.r = 27; }); g.say('one loop a second: 42 minutes. now add a town.'); digits = { v: 1 }; g.ghost(hint());
      } });
      const room = () => { let b = null, d = -1; for (let i = 0; i < 60; i++) { const p = { x: hash(i, S.nodes.length, 1) * (g.hw - 50), y: lerp(-g.hh + 185, g.hh - 50, (hash(i, S.nodes.length, 2) + 1) / 2) }, q = Math.min(...S.nodes.map(n => dist(n, p))); if (q > d) { d = q; b = p; } } return b; };
      const add = p => { if (phase !== 'grow') return; const q = g.inside({ x: p.x, y: Math.max(p.y, -g.hh + 165) }), n = S.node({ x: q.x, y: q.y, r: 24, seed: S.nodes.length * 5 + 2, color: pal.hues[S.nodes.length % 4] }), k = S.nodes.length; S.boop(n, 2); S.hop(n); g.sparks(n.x, n.y, 8); g.sound.note(k - 6, .35); digits.v = 1.25; g.tween(digits, { v: 1 }, .35);
        g.say(`${k} towns: ${TIMES[k]}.`); if (k === 21) { phase = 'end'; g.after(1.6, () => g.win({ say: '21 towns: longer than the universe has existed.', words: ['salesman'] })); } };
      S.on.tapEmpty = add; S.on.tap = () => phase === 'grow' && add(room());
      const hint = () => { if (phase === 'grow') return [{ from: room() }]; if (phase !== 'play') return []; const p = st.path.map(n => N.indexOf(n)), k = p.length, i = bestLoop.indexOf(0), F = [...bestLoop.slice(i), ...bestLoop.slice(0, i)], back = [0, ...F.slice(1).reverse()], L = [F, back].find(l => p.every((v, j) => l[j] === v)); return L ? [{ from: N[L[k - 1]], to: N[L[k % 8]] }] : [{ from: at(st.path, -1), to: at(st.path, -2) }]; }; g.after(2.6, () => { if (st.path.length === 1) g.ghost(hint()); });
      const path = (c, L) => { c.beginPath(); for (const i of L) c.lineTo(S.nodes[i].x, S.nodes[i].y); c.closePath(); c.stroke(); };
      return {
        hint, resize() { if (phase === 'play') plan(); }, update(dt) { shown.v += (spent() - shown.v) * Math.min(1, dt * 9); },
        under(c, t) {
          c.lineJoin = c.lineCap = 'round'; if (phase === 'play' && !S.walker.leg && lay0.v > .5) { // where the rope could go next: a dotted line to every house it still reaches
            const v = at(st.path, -1), left = rope0() - spent(), all = st.path.length === 8 ? [N[0]] : N.filter(n => !n.got), aim = g.pointer && S.hitNode(g.pointer); c.strokeStyle = PAPER; c.lineDashOffset = -t * 22;
            for (const n of all) { const d = dist(v, n), on = n === aim, f = Math.min(1, left / d); if (f < 1 && !on) continue; c.globalAlpha = on ? 1 : .8; c.lineWidth = on ? 8 : 5; c.setLineDash(on ? [2, 15] : [1, 14]); c.beginPath(); c.moveTo(v.x, v.y); c.lineTo(lerp(v.x, n.x, f), lerp(v.y, n.y, f)); c.stroke(); } c.setLineDash([]); c.globalAlpha = 1; }
          if (short.v < 1) { const f = Math.sin(short.v * Math.PI) * Math.min(.8, (rope0() - spent()) / dist(short.from, short.to)), q = { x: lerp(short.from.x, short.to.x, f), y: lerp(short.from.y, short.to.y, f) }; rope(c, [short.from, { x: (short.from.x + q.x) / 2, y: (short.from.y + q.y) / 2 - 20 * short.v }, q], { color: GOLD, w: 11 }); } // thrown, and it falls short
          if (phase === 'sweep' && sweep) { c.strokeStyle = PAPER; c.lineWidth = 6; if (sweep.i < all.length) for (let k = 0; k < 3; k++) { c.globalAlpha = 1 - k * .3; path(c, all[Math.max(0, Math.min(all.length - 1, Math.floor(sweep.i) - k * 9))]); } c.globalAlpha = 1; if (king) { c.strokeStyle = INK; c.lineWidth = 18; path(c, king); c.strokeStyle = GOLD; c.lineWidth = 11; path(c, king); } }
          if (phase === 'grow' || phase === 'end') { const n = S.nodes.length, ix = [...S.nodes.keys()]; c.strokeStyle = PAPER; c.lineWidth = 3; for (let k = 0; k < 3; k++) { const f = Math.floor(t * (g.calm ? 2 : 11)) - k; c.globalAlpha = .75 - k * .24; path(c, ix.map(i => [hash(i, f), i]).sort((a, b) => a[0] - b[0]).map(x => x[1])); } c.globalAlpha = 1; }
        },
        over(c, t) {
          if (phase === 'play') { const w = Math.min(g.hw - 60, 560), y = -g.hh + 8, left = clamp(1 - shown.v / rope0()), P = f => Array.from({ length: 61 }, (_, i) => ({ x: -w + 2 * w * f * i / 60, y: y + Math.sin(i * f * 1.5) * 9 })); c.strokeStyle = DARK; c.lineWidth = 5; c.setLineDash([2, 14]); c.lineCap = 'round'; c.stroke(smooth(P(1))); c.setLineDash([]); if (lay0.v < 1) { // a true loop: the ellipse whose girth is the rope
              const f = lay0.v, k = rope0() / TAU, a = Math.min(k * .8, g.hw * .84, g.hh * .8), b = Math.sqrt(2 * k * k - a * a), [A, B] = g.tall ? [a, b] : [b, a], Q = P(1); rope(c, Q.map((p, i) => { const q = -TAU / 4 + (i / 60 - .5) * TAU, wob = 1 + .025 * Math.sin(i * 1.3 + t * 5) * (i % 60 ? 1 : 0); return { x: lerp(Math.cos(q) * A * wob, p.x, f), y: lerp(Math.sin(q) * B * wob + 10, p.y, f) }; }), { color: GOLD, w: 11, edge: 3.5, seed: 4, amp: 1 }); }
            else if (left > .01) rope(c, P(left), { color: GOLD, w: 11, edge: 3.5, seed: 4, amp: 1 }); print(c, blob(-w - 16, y, 20, { n: 12 }), { fill: BLUE, lw: 4, off: 0 }); print(c, blob(-w - 16, y, 7, { n: 8 }), { fill: PAPER, lw: 3, off: 0 }); }
          const home = N[0]; if (phase === 'play') { const x = home.x - home.r * .55, y = home.y - home.r * .8; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 46); c.stroke(); print(c, smooth([[0, -46], [16, -50 + Math.sin(t * 5) * 3], [34, -42 + Math.sin(t * 5 + 1) * 3], [34, -26 + Math.sin(t * 5 + 1) * 3], [16, -32], [0, -26]].map(([a, b]) => ({ x: x + a, y: y + b })), true), { fill: BLUE, lw: 3.5, off: 0 }); }
          const n = phase === 'sweep' && sweep ? Math.floor(sweep.i) : digits ? countLoops(S.nodes.length) : null; if (n !== null) { const s = commas(n), z = Math.min(104, 2 * g.hw * .92 / (s.length * .56)) * (digits?.v ?? 1); text(c, s, 0, -g.hh + 54, z, { weight: 800, color: PAPER, outline: INK }); text(c, 'loops', 0, -g.hh + 54 + Math.min(z, 104) * .5 + 22, 30, { weight: 800, outline: pal.ground }); }
        },
      };
    },
  ],
  bells: 1,
};
const bellAt = g => { const b = document.getElementById('b-nope').getBoundingClientRect(); return g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }); };
let TRY, BEST; // for the travelling salesman's picture
let home; const HOME = () => home ??= G.hamilton(G.make.dodecahedron(), { loop: true });
// A path as long as this graph allows.
function longest(g) { const A = G.adj(g).map(l => l.map(x => x.to)); let best = []; const go = p => { if (best.length === g.n - 1) return; if (p.length > best.length) best = [...p]; for (const u of A[at(p, -1)]) if (!p.includes(u)) go([...p, u]); }; for (let s = 0; s < g.n && best.length < g.n - 1; s++) go([s]); return best; }
