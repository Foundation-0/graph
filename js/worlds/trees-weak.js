// Weak points: a bird that is a pair of scissors, and a village that must not come apart in the wind.
import { TAU, clamp, dist, ease, hash, lerp, toSegment } from '../util.js';
import { INK, PAPER, blob, eye, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';

const STEEL = '#dcebf2', RED = '#ff5136', YELLOW = '#ffd400', FRIGHT = '#ffb0a3';
const HUES = ['#ff4f9a', '#7ed9ff', '#7a45e0', '#fffdf6', '#ff9326', '#3f6bff', '#e8b6ff', '#00b8a9', '#ffd400', '#ffb0a3', '#c23bd1'];
// One dot in the middle, four things hanging on to it: a triangle, a square, somebody alone, a pair in a row.
// Five weak lines, and two new ones cure them all; but whichever two you choose, the middle dot stays weak (four neighbours' clumps, two lines).
export const VILLAGE = { n: 11, edges: [[0, 1], [1, 2], [2, 3], [3, 1], [0, 4], [4, 5], [5, 6], [6, 7], [7, 4], [0, 8], [0, 9], [9, 10]] };
const SEATS = [[0, 0], [-.3, -.3], [-.7, -.36], [-.42, -.8], [.3, .28], [.4, .74], [.78, .7], [.68, .26], [.2, -.5], [-.3, .36], [-.62, .7]];

// The bird. Forward is down: the blades are her beak, and her eyes sit in the finger holes, so they part when she opens wide.
export function scissorbird(c, b, t, look) {
  const { mood = 'calm', open = 0 } = b, o = .07 + open * .52, z = mood === 'sleep', fl = z ? Math.sin(t * 2) * .12 + .9 : Math.sin(t * (b.busy ? 26 : 13)) * .55; c.save(); c.translate(b.x, b.y); c.rotate(b.a ?? 0); c.scale(b.s ?? 1, b.s ?? 1);
  for (const k of [-1, 1]) { c.save(); c.scale(k, 1); c.translate(19, -40); c.rotate(fl); print(c, new Path2D('M0 -8C16 -30 48 -38 64 -26C74 -18 66 -8 56 -9C60 0 50 7 41 3C42 12 31 16 24 10C16 14 6 12 0 7Z'), { fill: PAPER, lw: 4, off: 2 }); c.restore(); }
  for (const [a, l] of [[-.5, 24], [0, 32], [.5, 24]]) { c.save(); c.translate(0, -60); c.rotate(a + Math.sin(t * 5) * .06); print(c, new Path2D(`M-5 4L0 ${-l}L6 4Z`), { fill: '#7a45e0', lw: 3.5, off: 0 }); c.restore(); }
  print(c, blob(0, -41, 29, { seed: 4, sy: .92 }), { fill: RED, lw: 4.5, off: 2 });
  for (const k of [-1, 1]) { c.save(); c.rotate(k * o); print(c, new Path2D(`M${-k * 7} -8C${-k * 10} 20 ${-k * 8} 50 ${k * 3} 74C${k * 8} 50 ${k * 7} 14 ${k * 7} -8Z`), { fill: STEEL, lw: 4, off: 0 }); print(c, blob(k * 17, -36, 16.5, { n: 16, seed: 2 }), { fill: YELLOW, lw: 4, off: 0 });
    if (mood === 'dizzy') { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 15 * TAU * 2 + t * 6 * k, r = i / 15 * 11; c.lineTo(k * 17 + Math.cos(a) * r, -36 + Math.sin(a) * r); } c.stroke(); }
    else eye(c, k * 17, -36, 11.5, look && { x: (look.x - b.x) / 90, y: (look.y - b.y) / 90 }, z ? 1 : mood === 'sing' ? .6 : mood === 'laugh' ? .45 : (t + 1) % 4.3 < .12 ? 1 : 0); c.restore(); }
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill(); c.restore();
}
function plaster(c, x, y, a) { c.save(); c.translate(x, y); c.rotate(a); const P = new Path2D(); P.roundRect(-17, -9, 34, 18, 8); print(c, P, { fill: '#ffd9b0', lw: 3, off: 0 }); c.fillStyle = '#d98f5c'; for (const [i, j] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { c.beginPath(); c.arc(i, j, 1.6, 0, TAU); c.fill(); } c.restore(); }
function quaver(c, x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 9, 6.5, -.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(8, -2); c.lineTo(8, -30); c.quadraticCurveTo(12, -20, 21, -17); c.stroke(); c.restore(); }
function coil(c, x, y, full, t) { // a rope still to be used, or the place where it lay
  if (!full) { c.setLineDash([5, 9]); c.strokeStyle = '#4d9420'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.stroke(); c.setLineDash([]); return; }
  const P = Array.from({ length: 40 }, (_, i) => { const a = i / 39 * TAU * 2.4 + t * .3, r = 9 + i / 39 * 23; return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }; }); rope(c, P, { color: YELLOW, w: 7, edge: 3, seed: 3, amp: .6 });
}

export function weakRoom(g) {
  const S = g.newStage({ cut: true, multi: true, r: 36, physics: { spring: 24, len: 180, repel: 6500000, centre: 1.7, damp: 3.6 } });
  const N = SEATS.map(([u, v], i) => S.node({ u: g.tall ? -v * .8 : u * .75, v: g.tall ? u : v, color: HUES[i], seed: [177, 4, 12, 23, 8, 31, 2, 14, 49, 40, 17][i] }));
  for (const [a, b] of VILLAGE.edges) S.edge(N[a], N[b], { w: 9 });
  let act = 1, ropes = 0, own = [], touched = 0, busy = false, weakE = new Set(), weakN = new Set(), scolded = 0, cured = false, stiff = 1, pins = null; const glow = { path: null, k: 0 }, song = [];
  const seat = () => g.tall ? { x: g.hw - 95, y: -g.hh + 95 } : { x: g.hw - 100, y: -g.hh + 120 }, bird = { ...seat(), a: 0, open: 0, mood: 'calm', busy: false, s: 1.05 };
  const mid = () => g.tall ? { x: 0, y: -10 } : { x: 0, y: 0 }, turned = e => Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x), without = (n = null) => G.components(S.graph(e => e.a !== n && e.b !== n));
  const look = () => { const h = S.graph(); weakE = new Set(act > 1 ? G.bridges(h).map(i => S.edges[i]) : []); weakN = new Set(act > 2 ? G.cutDots(h).map(i => N[i]) : []); S.edges.forEach(e => { const w = weakE.has(e); e.w = w ? 6 : 9; e.color = w ? FRIGHT : own.includes(e) ? YELLOW : PAPER; }); };
  const lock = on => { busy = on; S.locked = on; if (on) { S.press = null; S.sel = null; S.carry = null; } }, calm = () => N.forEach(n => { n.mood = 'calm'; n.tilt = 0; });
  g.say('you are the scissors. one snip. split them.'); const nudge = a => g.after(9, () => { if (act === a && !busy && !touched) g.ghost(hint()); }); nudge(1); // a hand, but only for somebody who does nothing at all

  // She flies to a place that may still be moving.
  const fly = (to, sec, open = 0) => { const x = bird.x, y = bird.y, a = bird.a, o = bird.open; bird.busy = true; return g.tween({}, {}, sec, ease.linear, f => { const q = to(), k = ease.inOut(f); bird.x = lerp(x, q.x, k); bird.y = lerp(y, q.y, k) - Math.sin(f * Math.PI) * 26; bird.a = lerp(a, q.a ?? 0, k); bird.open = lerp(o, open, k); }); };
  const over = e => () => { const m = S.at(e, .5); let q = turned(e); if (Math.cos(q) < 0) q += Math.PI; return { x: m.x + Math.sin(q) * 44, y: m.y - Math.cos(q) * 44, a: q }; }; // astride the line, from above
  const above = n => () => ({ x: n.x + n.r * 1.8, y: n.y - n.r * 3.3, a: .5 });
  // The way that is left between two dots, as one long curve.
  const way = (a, b) => { const P = G.shortestPath(S.graph(), N.indexOf(a), N.indexOf(b)); return P && P.slice(1).map((v, i) => [S.between(N[P[i]], N[v])[0], N[P[i]]]); };
  const shine = (W, sec = .7) => { glow.path = W; glow.k = 0; W.forEach(([e], i) => { S.pluck(e, .7, true); g.sound.note(i + 2, .2, i * .09); }); return g.tween(glow, { k: 1 }, sec, ease.out); };

  // Pieces that nobody holds: the wind takes them once around the world.
  async function blown(comp, skip = -1) {
    const size = []; comp.forEach(k => { size[k] = (size[k] ?? 0) + 1; }); const stay = size.map((s, k) => k).filter(k => k !== skip).sort((a, b) => size[b] - size[a])[0], W = g.full.w; g.sound.noise(1.3, 500, .3, 1800);
    const flocks = size.map((_, k) => k).filter(k => k !== skip && k !== stay).map((k, i) => { const M = N.filter((_, v) => comp[v] === k), P = M.map(n => ({ x: n.x, y: n.y })), cx = P.reduce((s, p) => s + p.x, 0) / P.length, cy = P.reduce((s, p) => s + p.y, 0) / P.length; M.forEach(n => { n.fixed = true; n.mood = 'wow'; }); return { M, P, cx, cy, up: 50 + 40 * i, lag: i * .12 }; });
    const put = (F, dx, dy, a) => F.M.forEach((n, i) => { const x = F.P[i].x - F.cx, y = F.P[i].y - F.cy; n.x = F.cx + dx + x * Math.cos(a) - y * Math.sin(a); n.y = F.cy + dy + x * Math.sin(a) + y * Math.cos(a); n.tilt = a; });
    await Promise.all(flocks.map(F => g.wait(F.lag).then(() => g.tween({}, {}, 1.05, ease.linear, f => put(F, W * 1.15 * f * f, -F.up * Math.sin(f * 3), f * 4))))); flocks.forEach(F => F.M.forEach(n => { n.mood = 'grr'; })); g.sound.sweep(300, 700, .5, .07);
    await Promise.all(flocks.map(F => g.wait(F.lag).then(() => g.tween({}, {}, .95, ease.linear, f => { const q = 1 - ease.out(f); put(F, -W * 1.1 * q, -F.up * q, -2.4 * q); })))); flocks.forEach(F => F.M.forEach(n => { n.fixed = false; n.vx = n.vy = 0; n.tilt = 0; })); stiff = 0; g.sound.boing();
  }
  const pin = () => { pins = new Map(N.map(n => [n, { x: n.x, y: n.y }])); }; // while lines are missing nobody wanders off, or the others would come home into a knot
  const mend = (E, L) => { pins = null; S.edges = E; L.forEach(e => { S.fan(e.a, e.b); e.grow = 0; g.tween(e, { grow: 1 }, .18); }); };
  // One snip. Resolves to: did it come apart?
  async function snip(e, { pace = 1, wound = false } = {}) {
    await fly(over(e), .42 * pace, 1); const E = S.edges.slice(), a = e.a, b = e.b; bird.open = 0; pin(); S.snap(e); const { comp, count } = without(), hurt = count > 1;
    const { x, y, a: q } = bird; if (pace > .6) g.tween(bird, { x: x + Math.sin(q) * 70, y: y - Math.cos(q) * 70 }, .5, ease.out); // back a little, to admire it
    if (hurt) { bird.mood = 'laugh'; if (act === 1) g.say('gone. it was the only way across.'); await blown(comp); }
    else if (pace > .6) { await shine(way(a, b)); await g.wait(.9); glow.path = null; }
    else await g.wait(.5 * pace);
    e.bow = wound || e.bow; mend(E, [e]); return hurt;
  }
  // One nap. A sleeping dot lets go of everything.
  async function nap(n, { pace = 1 } = {}) {
    await fly(above(n), .5 * pace, .3); bird.mood = 'sing'; const E = S.edges.slice(), L = S.around(n), beats = Math.max(1, Math.round(4 * pace)); for (let i = 0; i < beats; i++) { song.push({ x: bird.x - 20, y: bird.y + 50, t: g.t, i, n }); g.sound.note([4, 2, 1, 0][i % 4] + (pace < .6 ? N.indexOf(n) : 5), .2); await g.wait(pace < .6 ? .17 : .3); }
    n.mood = 'sleep'; pin(); for (const e of L) { const P = S.pts(e); if (e.a === n) P.reverse(); S.fx.push({ t: 0, life: .5, draw: (c, q) => rope(c, P.slice(0, Math.max(2, Math.round(13 * (1 - q)))), { color: e.color, w: e.w }) }); } S.edges = S.edges.filter(e => !L.includes(e)); g.sound.sweep(420, 160, .3, .12);
    const { comp, count } = without(n), hurt = count > 2; if (hurt) { if (act === 2) g.say('one dot nodded off. it was the only way through.'); await g.wait(.45); bird.mood = 'laugh'; await blown(comp, comp[N.indexOf(n)]); } else await g.wait(pace > .6 ? 1 : .55 * pace); mend(E, L); if (n.mood === 'sleep') n.mood = 'calm'; return hurt;
  }
  const rest = () => { bird.busy = false; if (bird.mood !== 'sleep') bird.mood = 'calm'; };

  S.on.cut = e => { if (!busy && act === 1) first(e); return false; };
  async function first(e) {
    touched = 1; lock(true); g.say(''); const hurt = await snip(e); await g.wait(.3); rest();
    if (!hurt) { calm(); lock(false); if (act === 1) g.say('still one piece. there was a way round.'); return; }
    await g.wait(.7); calm(); act = 2; ropes = 2; Object.assign(S.opts, { cut: false, link: true }); look(); g.sound.slide([700, 500, 620, 420], .5, .1); lock(false); g.say('now protect them. two new lines. nothing may shiver.'); touched = 0; nudge(2);
  }
  S.on.tapEdge = e => { if (busy) return; if (act > 3) return again(() => snip(e)); if (own.includes(e)) { untie(e); look(); } };
  S.on.tap = n => { if (act > 3 && !busy) again(() => nap(n)); };
  const untie = e => { own.splice(own.indexOf(e), 1); S.snap(e); }, done = () => !weakE.size && !weakN.size;
  S.on.link = () => !busy && act < 4;
  S.on.linked = async e => {
    touched = 1; stiff = 0; const was = weakE.size + weakN.size, afraid = new Set([...weakE, ...weakN]); own.push(e); if (own.length > ropes) untie(own[0]); look(); const now = weakE.size + weakN.size; // a rope too many: the oldest lets go
    if (now < was) { S.drop(e); const W = way(e.b, e.a); S.edges.push(e); S.fan(e.a, e.b); if (W) { shine([[e, e.a], ...W]).then(() => g.wait(.5)).then(() => { glow.path = null; }); [...afraid].filter(x => !weakE.has(x) && !weakN.has(x)).forEach(x => g.sparks(x.a ? (x.a.x + x.b.x) / 2 : x.x, x.a ? (x.a.y + x.b.y) / 2 : x.y, 4, [PAPER, YELLOW])); if (!cured) { cured = true; g.say('a loop. nothing on it shivers.'); } } }
    if (done()) { lock(true); await g.wait(1.3); glow.path = null; return act === 2 ? everyLine() : everyDot(); }
    if (own.length === ropes && scolded < act) { scolded = act; lock(true); await g.wait(.8); glow.path = null; const n = [...weakN][0], x = [...weakE][0]; g.say(x ? 'that one still shivers.' : 'they still need this one.'); await (x ? snip(x) : nap(n)); calm(); rest(); lock(false); g.say('untie a yellow line. try elsewhere.'); }
  };
  async function everyLine() {
    g.say('now she tries every line.'); const L = S.edges.slice().sort((a, b) => a.a.x + a.b.x - b.a.x - b.b.x); let pace = .95; await g.wait(.5);
    for (const [i, e] of L.entries()) { pace = Math.max(.28, pace * .8); await snip(e, { pace: Math.min(.6, pace), wound: true }); g.sound.note(i, .2); }
    bird.mood = 'dizzy'; g.say('not one.'); N.forEach(n => { n.mood = 'happy'; S.hop(n, 230); }); g.sound.chord([0, 2, 4, 7]); await fly(seat, .7); await g.wait(1.1); calm(); g.say('so she sings.'); bird.mood = 'sing'; await g.wait(.9);
    const h = S.graph(), n = N[G.cutDots(h).sort((a, b) => without(N[b]).count - without(N[a]).count)[0]]; await nap(n, { pace: 1.2 }); await g.wait(1.6); calm(); act = 3; ropes = 3; look(); rest(); lock(false); g.say(finish(S.graph().edges, 1) ? 'one line more. then anyone may nap.' : 'one line more, one yellow to untie. then anyone may nap.'); // one pair in 36 cannot be finished by adding
  }
  async function everyDot() {
    calm(); g.say('she sings to everyone.'); let pace = .75; await g.wait(.4); const L = N.slice().sort((a, b) => a.x - b.x); for (const n of L) { pace = Math.max(.3, pace * .86); await nap(n, { pace: Math.min(.6, pace) }); n.mood = 'happy'; }
    g.say('and to herself.'); await fly(() => ({ x: seat().x, y: seat().y + 30, a: .35 }), .9); bird.mood = 'sleep'; bird.open = .25; g.sound.sweep(500, 140, .8, .1); await g.wait(1); act = 4; Object.assign(S.opts, { link: false, cut: false }); look(); lock(false); g.win({ say: 'any one line may snap. any one dot may nap.', words: ['bridge', 'cutdot'] });
  }
  async function again(f) { lock(true); bird.mood = 'calm'; await f(); N.forEach(n => { n.mood = 'happy'; }); bird.busy = false; bird.mood = 'sleep'; lock(false); } // afterwards she may be sent anywhere. Nothing helps

  // The next good move. Search: is there a way to finish with the ropes still in hand?
  const safe = E => { const h = { n: N.length, edges: E }; return !G.bridges(h).length && (act < 3 || !G.cutDots(h).length); };
  const finish = (E, left) => { if (safe(E)) return []; if (!left) return null; const D = G.pairs(N.length).filter(([a, b]) => !E.some(e => e[0] === a && e[1] === b || e[0] === b && e[1] === a)).sort((p, q) => dist(N[p[0]], N[p[1]]) - dist(N[q[0]], N[q[1]])); for (const d of D) { const r = left > 1 || safe([...E, d]) ? finish([...E, d], left - 1) : null; if (r) return [d, ...r]; } return null; };
  const plan = () => { const E = S.graph().edges, r = finish(E, ropes - own.length); if (r?.length) return [{ from: N[r[0][0]], to: N[r[0][1]] }]; const x = own.find(e => finish(S.graph(q => q !== e).edges, ropes - own.length + 1)) ?? own[0]; return x ? [{ from: () => S.at(x, .5) }] : null; };

  function hint() { if (busy || act > 3) return null; if (act > 1) return plan(); const e = S.edges[G.bridges(S.graph())[0]]; return [{ from: over(e), to: () => { const p = over(e)(), m = S.at(e, .5); return { x: 2 * m.x - p.x, y: 2 * m.y - p.y }; } }]; }
  return {
    both: true, up() { const P = S.press; if (act === 1 && !busy && P?.e && P.moved) { S.press = null; first(P.e); return true; } }, // the village sways: a swipe that began on a line means that line
    hint,
    nope: { truth: false, get tease() { return act === 1 ? 'one snip does it. promise.' : `${ropes === 2 ? 'two' : 'three'} lines are enough. promise.`; } },
    update(dt) {
      const m = mid(), F = S.phys; F.len = g.tall ? 168 : 182; for (const n of N) { if (n.fixed || n.held) continue; const q = pins?.get(n); if (q) { n.vx += ((q.x - n.x) * 40 + Math.sin(g.t * 5 + n.seed) * 60) * dt; n.vy += ((q.y - n.y) * 40 + Math.cos(g.t * 4 + n.seed) * 60) * dt; } n.vx += (m.x * F.centre + (g.tall ? -n.x * 1.6 : n.x * .9) + Math.sin(g.t * .9 + n.y * .006) * 26) * dt; n.vy += (m.y * F.centre + (g.tall ? n.y * .95 : -n.y * 1.5) + Math.cos(g.t * .7 + n.x * .006) * 16) * dt; } // as wide or as tall as the screen, and never quite still
      stiff = Math.min(1, stiff + dt * .6); for (const e of S.edges) if (!e.a.fixed && !e.b.fixed) for (const n of N) { if (n === e.a || n === e.b || n.fixed || n.held) continue; const q = toSegment(n, e.a, e.b), x = n.x - q.x || .1, y = n.y - q.y, d = Math.hypot(x, y); if (d > 74) continue; const k = (74 - d) * 70 * stiff * dt / d; n.vx += x * k; n.vy += y * k; for (const m of [e.a, e.b]) if (!m.fixed && !m.held) { m.vx -= x * k / 2; m.vy -= y * k / 2; } } // no line may run under a dot it does not touch: it would look tied. But first let them slip past each other, and let what flies fly
      weakE.forEach(e => { e.amp = Math.max(e.amp, 3.4 + 1.6 * Math.sin(g.t * 3 + e.seed)); }); if (!busy) weakN.forEach(n => { n.mood = 'sad'; n.shakeT = Math.max(n.shakeT ?? 0, .09); }); if (!busy) N.forEach(n => { if (n.mood === 'sad' && !weakN.has(n)) n.mood = 'happy'; });
      if (!bird.busy) { const p = act === 1 && g.pointer, q = p ? { x: p.x, y: p.y - 82 } : seat(), k = 1 - Math.exp(-dt * (p ? 14 : 4)), z = bird.mood === 'sleep'; bird.a += ((z ? .35 : clamp((q.x - bird.x) * -.004, -.6, .6)) - bird.a) * k; bird.x += (q.x - bird.x) * k; bird.y += (q.y + (z ? 30 : 0) + Math.sin(g.t * (z ? 1.6 : 2.6)) * 5 - bird.y) * k; const want = z ? .2 : act === 1 ? (p ? .75 : .3) + .2 * Math.sin(g.t * 9) : weakE.size + weakN.size ? .35 + .35 * Math.sin(g.t * 11) : 0; bird.open += (want - bird.open) * Math.min(1, dt * 12); }
    },
    under(c, t) {
      const F = g.full; c.strokeStyle = '#a6ea66'; c.lineCap = 'round'; c.lineWidth = 5; for (let i = 0; i < 9; i++) { const L = 130 + 60 * hash(i, 3), x = F.x - 260 + ((hash(i, 1) + 1) / 2 * (F.w + 500) + t * (90 + i * 13)) % (F.w + 500), y = F.y + F.h * (i + .5 + hash(i, 2) * .3) / 9; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + L * .3, y - 16, x + L * .6, y + 16, x + L, y); if (i % 3 === 0) c.bezierCurveTo(x + L + 34, y - 14, x + L + 22, y - 44, x + L, y - 30); c.stroke(); }
      if (glow.path) { const P = new Path2D(), n = glow.path.length; glow.path.forEach(([e, from], i) => { const f = clamp(glow.k * n - i); if (f <= 0) return; let Q = S.pts(e); if (from === e.b) Q = Q.reverse(); Q.slice(0, Math.max(2, Math.ceil(f * 13))).forEach((p, j) => j || i ? P.lineTo(p.x, p.y) : P.moveTo(p.x, p.y)); }); c.lineJoin = 'round'; for (const [q, w] of [[INK, 54], ['#fff09a', 46]]) { c.strokeStyle = q; c.lineWidth = w; c.stroke(P); } }
      for (let i = 0; i < ropes && act < 4; i++) { const p = g.tall ? { x: -g.hw + 56 + i * 84, y: g.hh - 34 } : { x: -g.hw + 60, y: (i - (ropes - 1) / 2) * 92 }; coil(c, p.x, p.y, i >= own.length, t); }
    },
    over(c, t) {
      for (const e of S.edges) if (weakE.has(e)) { const m = S.at(e, .5), q = turned(e); c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 6; i++) { const u = (i - 2.5) * 6, k = i % 2 ? 1 : -1, l = 11 + 4 * Math.sin(t * 9 + i * 2 + e.seed); c.moveTo(m.x + Math.cos(q) * u - Math.sin(q) * 5 * k, m.y + Math.sin(q) * u + Math.cos(q) * 5 * k); c.lineTo(m.x + Math.cos(q) * (u + 4) - Math.sin(q) * l * k, m.y + Math.sin(q) * (u + 4) + Math.cos(q) * l * k); } c.stroke(); } else if (e.bow) { const m = S.at(e, .5); plaster(c, m.x, m.y, turned(e) + .9); }
      weakN.forEach(n => { if (busy) return; for (let k = 0; k < 3; k++) { const f = (t * 1.1 + k / 3) % 1, a = -2.3 + k * .75; print(c, blob(n.x + Math.cos(a) * (n.r + 8 + f * 22), n.y + Math.sin(a) * (n.r + 8 + f * 22), 9 * (1 - f * .5), { shape: 'drop', n: 10 }), { fill: '#dff2ff', lw: 2.6, off: 0 }); } });
      for (const s of song) { const f = (g.t - s.t) / 1.1; if (f < 1) quaver(c, lerp(s.x, s.n.x + 14, f) + Math.sin(f * 7 + s.i) * 16, lerp(s.y, s.n.y - 30, f) - Math.sin(f * 3) * 24, 1 - f * .35, Math.sin(f * 6 + s.i) * .3); } while (song.length && g.t - song[0].t > 1.1) song.shift();
      N.forEach(n => { if (n.mood === 'sleep') zzz(c, n.x + n.r * .7, n.y - n.r, t); }); if (bird.mood === 'sleep') zzz(c, bird.x + 30, bird.y - 70, t);
      scissorbird(c, bird, t, weakE.size && !busy ? S.at([...weakE][Math.floor(t / 1.6) % weakE.size], .5) : g.pointer ?? N[0]);
    },
  };
}
function zzz(c, x, y, t) { for (let i = 0; i < 3; i++) { const f = (t * .6 + i / 3) % 1; c.globalAlpha = clamp((1 - f) * 3); text(c, 'z', x + f * 26 + Math.sin(f * 8) * 5, y - f * 46, 15 + f * 16, { weight: 800 }); c.globalAlpha = 1; } }

// ── the two words, as living pictures. Two loops; what is between them decides.
const tri = (x, k, t) => [0, 1, 2].map(i => ({ x: x + k * (i ? 25 : -12), y: i ? (i - 1.5) * 52 : 0 })).map((p, i) => ({ x: p.x, y: p.y + Math.sin(t * 2 + i + k) * 2 }));
const line = (c, a, b, color, w = 7, gap = 0) => { const f = .5 - gap / 2; if (!gap) rope(c, [a, b], { color, w, edge: 3 }); else for (const [p, q] of [[a, b], [b, a]]) rope(c, [p, { x: lerp(p.x, q.x, f), y: lerp(p.y, q.y, f) + gap * 12 }], { color, w, edge: 3 }); };
const beat = (t, a, b) => ease.inOut(clamp((t - a) * 3)) * ease.inOut(clamp((b - t) * 3));
export function bridgeMini(c, t) { // she tries a line of a loop: nothing. she tries the one between: apart
  const q = t % 6, one = beat(q, 1, 2.4), two = beat(q, 3.9, 5.7), A = tri(-29 - two * 10, -1, t), B = tri(29 + two * 10, 1, t); A.reverse(); c.save(); c.translate(0, 16); // A[2], B[0] face each other
  for (const [P, k] of [[A, 0], [B, 1]]) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) line(c, P[a], P[b], YELLOW, 7, k && a === 0 ? one * .5 : 0); line(c, A[2], B[0], RED, 8, two * .6);
  A.forEach((p, i) => critter(c, { ...p, r: 12, color: HUES[i], seed: i + 3, mood: two > .3 ? 'wow' : 'happy' }, t)); B.forEach((p, i) => critter(c, { ...p, r: 12, color: HUES[i + 4], seed: i + 8, mood: two > .3 ? 'wow' : 'happy' }, t));
  const f = ease.inOut(clamp((q - 2.6) / .9)) * (1 - ease.inOut(clamp((q - 5.6) / .4))), snap = q < 3 ? q > .95 && q < 1.5 : q > 3.85 && q < 5.4; scissorbird(c, { x: lerp(23, 0, f), y: lerp(-34, -26, f) - Math.sin(f * Math.PI) * 14, a: lerp(-.6, 0, f), s: .5, open: snap ? 0 : .5 + .4 * Math.sin(t * 9), mood: snap && q > 3 ? 'laugh' : 'calm', busy: true }, t, { x: 0, y: 40 }); c.restore();
}
export function cutDotMini(c, t) { // the one in the middle nods off
  c.save(); c.scale(.9, .9); const q = t % 4.6, z = beat(q, 1.4, 4.1), d = z * 12, A = tri(-34 - d, -1, t), B = tri(34 + d, 1, t), m = { x: 0, y: z * 5 }; for (const [P, k] of [[A, -1], [B, 1]]) { line(c, P[1], P[2], YELLOW); for (const i of [1, 2]) { const f = 1 - z * .62; line(c, P[i], { x: lerp(P[i].x, m.x, f), y: lerp(P[i].y, m.y, f) + z * 6 }, YELLOW); } }
  for (const [P, k] of [[A, 0], [B, 3]]) [1, 2].forEach(i => critter(c, { ...P[i], r: 14, color: HUES[i + k], seed: i + k + 3, mood: z > .4 ? 'wow' : 'happy' }, t)); critter(c, { ...m, r: 20, color: HUES[0], seed: 177, mood: z > .2 ? 'sleep' : 'calm' }, t); if (z > .3) zzz(c, 14, -18, t); c.restore();
}
