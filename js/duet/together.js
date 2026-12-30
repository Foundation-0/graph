// With each other. Rooms that one person cannot play: every rule needs a hand from each side.
import { TAU, clamp, dist, ease, lerp, ring } from '../util.js';
import { INK, PAPER, blob, checker, print, rope, text } from '../ink.js';
import { COLORS, H } from '../two.js';
import { Walkers, bound, person } from './walkers.js';
import * as M from './maths.js';
import { FIELD, HOTEL, HOUSE, LOBBY, PRISM, SEVEN, WANT } from './boards.js';
import * as G from '../graph.js';

const pal = { ground: '#ffe3b8', shade: ['#ffd9a3', '#ffecd0', '#ffcf8f'], hues: ['#ffd400', '#00b8a9', '#fffdf6', '#ff9326', '#86d63f'], line: PAPER };
const turned = (g, [u, v]) => g.tall ? [-v, u] : [u, v]; // drawn for a wide screen, and laid on its side for a tall one
const other = (e, n) => e.a === n ? e.b : e.a;
const button = (g, id) => () => { const b = document.getElementById(id).getBoundingClientRect(); return g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }); }; // for a hint that is not on the board

// ── a line is held at both ends. Pink dots here, blue dots there; one hand on each, and there is a line between them. The same again, and it is gone.
function hold(g) {
  const S = g.newStage({ move: false }), col = WANT.map((L, k) => L.map((want, i) => { const [u, v] = turned(g, [k ? .72 : -.72, L.length > 1 ? lerp(-.78, .78, i / (L.length - 1)) : 0]); return S.node({ u, v, r: 38, color: COLORS[k], want, side: k, i, mood: 'calm' }); }));
  let f = 0, pair = null, spent = false; const name = e => { const [p, b] = e.a.side ? [e.b, e.a] : [e.a, e.b]; return `${p.i}-${b.i}`; }, left = n => n.want - S.degree(n);
  const both = () => { const [a, b] = H.map((_, k) => S.hands[k].press?.n); return a && b && a.side !== b.side ? (a.side ? [b, a] : [a, b]) : null; };
  const check = () => { for (const n of S.nodes) n.mood = left(n) < 0 ? 'grr' : left(n) ? 'calm' : 'happy'; if (S.nodes.every(n => !left(n))) g.win({ say: 'every line has two ends. so do you.' }); };
  g.after(.2, () => g.say('one hand on a pink dot, one on a blue one. hold.'));
  return {
    par: 12, both: true,
    whose: p => { const n = S.hitNode(p); return n ? n.side : null; },
    update(dt) {
      const q = both(); if (!q) { pair = null; f = 0; spent = false; return; } if (pair && (pair[0] !== q[0] || pair[1] !== q[1])) { f = 0; spent = false; } pair = q; if (spent || S.locked || g.scene.won) return;
      if (!f) g.sound.sweep(170, 420, .5, .1, 'triangle'); f = Math.min(1, f + dt / .55); if (f < 1) return; spent = true; const [e] = S.between(...q);
      if (e) { S.drop(e); g.sound.snip(); } else { const l = S.edge(...q, { w: 10 }); S.pluck(l, 1.2); g.sparks((q[0].x + q[1].x) / 2, (q[0].y + q[1].y) / 2, 9, COLORS); } check();
    },
    under(c) { if (!pair || spent) return; const [a, b] = pair, gone = S.between(a, b).length > 0, k = ease.inOut(f) / 2; for (const [s, e, i] of [[a, b, 0], [b, a, 1]]) rope(c, [s, { x: lerp(s.x, e.x, k), y: lerp(s.y, e.y, k) }], { color: gone ? INK : COLORS[i], w: gone ? 14 : 10, seed: i }); },
    over(c) { // one ring for every line it would like, full when there is one
      for (const n of S.nodes) { const m = Math.max(n.want, S.degree(n)), [ox, oy] = g.tall ? [0, n.side ? 1 : -1] : [n.side ? 1 : -1, 0], has = S.degree(n); for (let i = 0; i < m; i++) { const s = (i - (m - 1) / 2) * 24, x = n.x + ox * (n.r + 22) + (g.tall ? s : 0), y = n.y + oy * (n.r + 22) + (g.tall ? 0 : s); c.beginPath(); c.arc(x, y, 8.5, 0, TAU); c.fillStyle = i >= n.want ? '#ff5136' : i < has ? INK : PAPER; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke(); } }
    },
    hint() { const have = new Set(S.edges.map(name)), want = M.please(WANT[0], WANT[1], have), off = [...have].find(x => !want.includes(x)), next = off ?? want.find(x => !have.has(x)); if (!next) return []; const [p, b] = next.split('-').map(Number); return [{ from: col[0][p], k: 0, and: { from: col[1][b], k: 1 } }]; },
  };
}

// ── every line once, by two walkers.
function trails(shape, { hello, done, nope, par }) {
  return g => {
    const S = g.newStage({ move: false }), N = shape.pos.map(p => { const [u, v] = turned(g, p); return S.node({ u, v, r: 34, color: '#fffdf6' }); }); shape.edges.forEach(([a, b], i) => S.edge(N[a], N[b], { w: 10, i, was: PAPER }));
    const spent = new Set(), live = () => S.edges.filter(e => !spent.has(e)); let tries = 0;
    const T = new Walkers(g, S, [null, null], { can: (k, e) => !spent.has(e), step: (w, e) => { spent.add(e); e.by = w.k; }, land(w, e) {
      Object.assign(e, { color: COLORS[w.k], w: 6, dash: [2, 13], line: null }); w.at.mood = 'happy'; if (T.walking) return; const L = live(); if (!L.length) { S.edges.forEach(x => { Object.assign(x, { w: 10, dash: undefined, line: undefined }); S.pluck(x, .8, true); }); T.W.forEach(x => { x.mood = 'happy'; }); return g.win(done); }
      if (T.W.some(x => !x.at || T.ways(x).length)) return; tries++; S.locked = true; g.sound.no(); T.W.forEach(x => { x.mood = 'sad'; }); L.forEach(x => { x.color = '#ff5136'; S.pluck(x, 1.6, true); }); g.say(L.length === 1 ? 'one line left. nobody can reach it.' : `${L.length} lines left. nobody can reach them.`); g.after(1.7, () => { if (!g.scene.ringing) reset(); });
    } });
    const reset = () => { spent.clear(); S.locked = false; S.edges.forEach(e => { Object.assign(e, { color: PAPER, w: 10, dash: undefined, line: undefined }); S.pluck(e, .6, true); }); N.forEach(n => { n.mood = 'calm'; }); T.W.forEach(w => Object.assign(w, { at: null, leg: null, mood: 'calm', side: 0 })); g.sound.boing(); g.say(tries > 1 && !nope ? 'every walk has two ends. where are the odd dots?' : hello); };
    g.after(.2, () => g.say(hello));
    return {
      par, both: true, whose: p => T.whose(p), down: p => T.down(p), move: p => T.move(p), up: () => T.up(), update: dt => T.update(dt),
      over(c, t) { // before they begin: a pair of empty shoes for whoever has not chosen a dot yet
        T.draw(c, t); for (const w of T.W) if (!w.at) person(c, w.k, (w.k ? 1 : -1) * (g.tall ? 60 : 70) + (g.tall ? 0 : g.hw * .42), g.hh - 46 + Math.sin(t * 3 + w.k) * 4, 21, t, { mood: 'calm', face: w.k ? -1 : 1 }); },
      hint() { const at = T.W.map(w => w.at ? N.indexOf(bound(w)) : null), way = M.twoTrails(shape, S.edges.map(e => !spent.has(e)), at[0], at[1]); if (!way) return nope?.truth ? tries ? [{ from: button(g, 'b-nope') }] : [] : [{ from: button(g, 'b-again') }];
        const free = T.W.find(w => !w.at); if (free) return [{ from: N[way.from[free.k]], k: free.k }]; const k = way.a.length ? 0 : 1, L = k ? way.b : way.a, a = bound(T.W[k]), b = other(S.edges[L[0]], a), step = { from: a, to: b, k }, twin = !k && way.b.length ? { from: bound(T.W[1]), to: other(S.edges[way.b[0]], bound(T.W[1])), k: 1 } : undefined; return [{ ...step, and: twin }]; },
      nope: nope && { ...nope, proof: g => nope.proof(g, { S, N, T, reset, spent }) },
    };
  };
}
async function sixEnds(g, { S, N, T, reset }) { // every walk has two ends; everywhere else it goes in and out
  T.W.forEach(w => { w.at = w.leg = null; }); S.edges.forEach(e => Object.assign(e, { color: PAPER, w: 10, dash: undefined, line: undefined })); await g.say('look at one dot. three lines.'); const n = N[2]; S.boop(n, 1.4); for (const e of S.around(n)) { S.pluck(e, 1.2); await g.wait(.35); } await g.wait(1);
  g.say('in, out, and in again. somebody has to stop here. or start.'); n.mood = 'wow'; await g.wait(2.6); g.say('it is like that at every dot.'); for (const m of N) { m.mood = 'wow'; m.glyph = 'x'; S.boop(m, 1); g.sound.note(N.indexOf(m), .15, 0, .4); await g.wait(.28); } await g.wait(1.1);
  g.say('two walks have four ends.'); for (const [i, m] of [0, 1, 3, 4].entries()) { N[m].color = COLORS[i >> 1]; N[m].glyph = null; N[m].mood = 'happy'; S.boop(N[m], 1); g.sound.pop(i); await g.wait(.35); } await g.wait(1); g.say('two dots are left with nobody.'); for (const m of [N[2], N[5]]) { m.mood = 'sad'; S.shake(m); } g.sound.no(); await g.wait(2);
}

// ── both step at every beat, or nobody does.
function meet(shape, { hello, done, nope, par }) {
  return g => {
    const S = g.newStage({ move: false }), N = shape.pos.map((p, i) => { const [u, v] = turned(g, p); return S.node({ u, v, r: 31, color: pal.hues[i % 5] }); }); shape.edges.forEach(([a, b]) => S.edge(N[a], N[b], { w: 8 })); let beats = 0, close = 0;
    const T = new Walkers(g, S, shape.start.map(i => N[i]), { plan: true, speed: 420, land(w) {
      if (T.walking) return; const [a, b] = T.W; if (a.at === b.at) { a.mood = b.mood = 'happy'; g.sparks(a.at.x, a.at.y, 26, COLORS); S.locked = true; return g.win(done); }
      if (S.between(a.at, b.at).length && ++close === 2) g.say('so close. it is always so close.'); w.at.mood = 'calm';
    } });
    g.after(.2, () => g.say(hello));
    return {
      par, both: true, count: () => ({ n: beats, par, of: 'beat' }), whose: p => T.whose(p), down: p => T.down(p), move: p => T.move(p), up: () => T.up(),
      update(dt) { T.update(dt); const [a, b] = T.W; if (a.plan && b.plan && !T.walking && !S.locked) { beats++; g.sound.tick(); for (const w of T.W) { const { e } = w.plan; w.plan = null; T.leave(w, e); } } },
      over(c, t) { T.draw(c, t); },
      hint() { const way = M.meet(shape, ...T.W.map(w => N.indexOf(bound(w)))); if (!way) return beats > 3 ? [{ from: button(g, 'b-nope') }] : []; if (way.length < 2) return []; const [a, b] = way[1].map(i => N[i]), [p, q] = T.W, L = []; if (p.plan?.to !== a) L.push({ from: bound(p), to: a, k: 0 }); if (q.plan?.to !== b) L.push({ from: bound(q), to: b, k: 1 }); return L.length === 2 ? [{ ...L[0], and: L[1] }] : L; },
      nope: nope && { ...nope, proof: g => nope.proof(g, { S, N, T, shape }) },
    };
  };
}
async function chess(g, { S, N, T, shape }) { // two colours, and a step always changes yours
  const side = G.bipartite(shape).side, DARK = '#3a3350', LIGHT = '#fffdf6'; T.W.forEach(w => { w.plan = null; }); g.say('paint the dots like a chessboard.'); for (const [i, n] of N.entries()) { n.color = side[i] ? DARK : LIGHT; n.mood = 'calm'; S.boop(n, .8); g.sound.note(side[i] ? 2 : 7, .1, 0, .3); await g.wait(.13); } await g.wait(1);
  g.say('every line goes from dark to light.'); S.edges.forEach(e => S.pluck(e, 1, true)); g.sound.pluck(6); await g.wait(2.2); g.say('one of you stands on dark, one on light.'); T.W.forEach(w => { w.hop = 70; }); await g.wait(2.2);
  g.say('you both change. every time.'); for (let k = 0; k < 3; k++) { for (const w of T.W) { const [e] = T.ways(w); if (e) T.leave(w, e); } await g.wait(1.05); } await g.wait(.4); g.say('so never the same colour. so never the same dot.'); T.W.forEach(w => { w.mood = 'sad'; }); await g.wait(2.4);
}

// ── doors. One stands on the plate, the other one walks through.
const KEYS = ['#ffd400', '#00b8a9', '#ff5136'], MARK = ['dot', 'tri', 'square']; // a colour and a shape, for those who mix colours up
function doors(L, { hello, done, par, tease }) {
  return g => {
    const S = g.newStage({ move: false }), N = L.pos.map(p => { const [u, v] = turned(g, p); return S.node({ u, v, r: 30, color: PAPER }); }), E = L.edges.map(([a, b], i) => S.edge(N[a], N[b], { w: 9, i, key: L.doors[i], lift: 0 })); let steps = 0, told = false;
    const at = w => N.indexOf(bound(w)), stands = w => w.leg ? -1 : N.indexOf(w.at); // on the way nobody is standing on anything
    const T = new Walkers(g, S, L.start.map(i => N[i]), { can: (k, e) => M.passes(L, e.i, stands(T.W[1 - k])), step: () => { steps++; }, land(w) {
      const p = L.plates[at(w)]; if (p !== undefined) { g.sound.chord([p * 2, p * 2 + 4], .1); if (!told) { told = true; g.say('stay there. somebody needs the door.'); } } if (T.W.every(x => !x.leg && N.indexOf(x.at) === L.goal[x.k])) { T.W.forEach(x => { x.mood = 'happy'; }); S.locked = true; g.win(done); }
    } });
    const down = p => { const w = T.W[g.hand], n = S.hitNode(p), q = !w.leg && (n ? S.between(w.at, n)[0] : S.hitEdge(p, 26)); if (q && q.key !== undefined && (q.a === w.at || q.b === w.at) && !T.can(w.k, q)) { S.pluck(q, 1.4, true); g.sound.noise(.09, 260, .4); w.squash = .3; return true; } return T.down(p); }; // knock, knock
    g.after(.2, () => g.say(hello));
    return {
      par, both: true, count: () => ({ n: steps, par, of: 'step' }), whose: p => T.whose(p), down, move: p => T.move(p), up: () => T.up(),
      update(dt) { T.update(dt); for (const e of E) if (e.key !== undefined) { const up = T.W.some(w => L.plates[stands(w)] === e.key) || T.W.some(w => w.leg?.e === e); if (up !== e.up) { e.up = up; if (g.t > .5) g.sound.sweep(up ? 200 : 380, up ? 380 : 200, .12, .09, 'square'); } e.lift = lerp(e.lift, up ? 1 : 0, 1 - Math.exp(-14 * dt)); } },
      under(c, t) {
        N.forEach((n, i) => { const p = L.plates[i], h = L.goal.indexOf(i); if (p !== undefined) { c.fillStyle = KEYS[p]; c.strokeStyle = INK; c.lineWidth = 4; const b = blob(n.x, n.y, 47, { shape: MARK[p], seed: 3, amp: 0, n: 30 }); c.fill(b); c.stroke(b); } if (h >= 0) { const y = n.y - n.r - 6; print(c, new Path2D(`M${n.x + 24} ${y + 22}V${y - 58}L${n.x + 70} ${y - 44}L${n.x + 24} ${y - 28}`), { fill: COLORS[h], lw: 4, off: 0 }); } }); },
      over(c, t) {
        for (const e of E) if (e.key !== undefined) { const m = S.at(e, .5), r = Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x); c.save(); c.translate(m.x, m.y); c.save(); c.rotate(r); const w = 30 * (1 - e.lift * .82); for (const s of [-1, 1]) print(c, new Path2D(`M-9 ${s * 34}H9V${s * (34 - w)}H-9Z`), { fill: KEYS[e.key], lw: 4, off: 0 }); c.restore(); if (e.lift < .5) { const b = blob(0, 0, 13, { shape: MARK[e.key], seed: 3, amp: 0, n: 24 }); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3.5; c.fill(b); c.stroke(b); } c.restore(); }
        T.draw(c, t);
      },
      hint() { const way = M.through(L, T.W.map(at)); if (!way?.length) return []; const m = way[0], w = T.W[m.k]; return [{ from: bound(w), to: N[m.to], k: m.k }]; },
      nope: { truth: false, tease },
    };
  };
}

export default {
  id: 'together', name: 'together', guest: true, pal, scale: [0, 2, 4, 7, 9], root: 53, words: [], bells: 2,
  backdrop(c, F) { // the tablecloth
    const s = Math.min(F.w, F.h) / 7, n = Math.ceil(F.w / s / 2) + 1, m = Math.ceil(F.h / s / 2) + 1; c.fillStyle = pal.shade[0]; for (let i = -n; i <= n; i += 2) c.fillRect(i * s, F.y, s, F.h); c.globalAlpha = .55; for (let j = -m; j <= m; j += 2) c.fillRect(F.x, j * s, F.w, s); c.globalAlpha = 1;
  },
  rooms: [
    hold,
    trails(SEVEN, { par: 11, hello: 'one walker cannot cross every bridge once. two?', done: { say: 'four odd dots. two walkers. four ends.' } }),
    trails(PRISM, { par: 14, hello: 'every line once, the two of you.', nope: { truth: true, proof: sixEnds, after: { say: 'half as many walkers as odd dots. no fewer.' } } }),
    meet(HOUSE, { par: 5, hello: 'find each other. you step together, or not at all.', done: { say: 'a round trip of three lines made you even.' }, nope: { truth: false, tease: 'you can. try a detour.' } }),
    meet(FIELD, { par: 8, hello: 'find each other again.', nope: { truth: true, proof: chess, after: { say: 'on a chessboard you can miss somebody for ever.' } } }),
    doors(LOBBY, { par: 4, hello: 'pink to the pink flag, blue to the blue one.', done: { say: 'after you. no, after you.' }, tease: 'every door opens for somebody.' }),
    doors(HOTEL, { par: 20, hello: 'both flags at the same time.', done: { say: 'nobody gets home alone.' }, tease: 'it can be done. somebody has to wait.' }),
  ],
};
