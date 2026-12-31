// Against each other. Four games on graphs. A round is short, whoever wins gets a point, and who begins changes every round.
import { dist } from '../util.js';
import { INK, PAPER, text } from '../ink.js';
import { COLORS } from '../two.js';
import * as G from '../graph.js';
import { crossing, floe, garden, knot, reach, shores } from './rules.js';
import { Walkers, bound, person } from './walkers.js';

const pal = { ground: '#1f8f6a', shade: ['#1b8360', '#249a73', '#187657'], hues: ['#ffd400', '#fffdf6', '#ff9326', '#b79cff', '#86d63f'], line: PAPER }, NAME = ['pink', 'blue'];
const score = [], rounds = []; // of this sitting. Points are not written down anywhere: tomorrow it is nil all again
export const points = i => score[i] ?? [0, 0];

// What every game has around it: the two at their ends of the table, whose turn it is, the points, and once more.
function game(i, make) {
  score[i] = [0, 0]; rounds[i] = 0;
  return g => {
    const R = { round: rounds[i], turn: rounds[i] % 2, over: false, mood: ['calm', 'calm'], hop: [0, 0],
      say: (str, wait = 0) => g.after(wait, () => { if (!R.over) g.say(str); }),
      pass() { R.turn = 1 - R.turn; R.hop[R.turn] = .4; },
      // k has won. null: nobody
      win(k, why) {
        if (R.over) return; R.over = true; if (k !== null) { score[i][k]++; R.mood = k ? ['sad', 'happy'] : ['happy', 'sad']; } rounds[i]++; if (g.stage) g.stage.locked = true; g.shout(k === null ? 'nobody' : NAME[k], { sec: 1, color: COLORS[k] }); const W = g.scene; W.win({ say: why, quiet: k === null }); W.next = () => { W.next = null; g.iris(0, 0, pal.ground, () => W.room(i)); };
      } };
    const L = make(g, R), seat = k => { const s = (k ? 1 : -1); return g.tall ? { x: s * -g.hw * .8, y: s * (g.hh - 34) } : { x: s * (g.hw - 26), y: g.hh * .74 }; };
    return { ...L, par: Infinity,
      update(dt) { L.update?.(dt); R.hop = R.hop.map(h => Math.max(0, h - dt)); },
      under(c, t) { score[i].forEach((n, k) => { const s = k ? 1 : -1; text(c, String(n), g.tall ? 0 : s * g.hw * .5, g.tall ? s * g.hh * .5 : 0, Math.min(g.hw, g.hh) * (g.tall ? 1.1 : .95), { color: pal.shade[2], weight: 800 }); }); L.under?.(c, t); },
      over(c, t) { L.over?.(c, t); if (L.seats === false) return; for (const k of [0, 1]) { const s = seat(k), on = !R.over && L.turns && R.turn === k; person(c, k, s.x, s.y, 23, t, { mood: R.mood[k], face: k ? -1 : 1, hop: Math.sin(R.hop[k] / .4 * Math.PI) * 30 + (on ? Math.abs(Math.sin(t * 5)) * 13 : R.mood[k] === 'happy' ? Math.abs(Math.sin(t * 8)) * 20 : 0) }); } },
    };
  };
}

// ── 1. The same knot for both. Whoever has undone theirs first.
function untangle(g, R) {
  const K = knot(R.round) ?? knot(0) /* it has never failed yet, but it is thrown, and only so many times */, S = g.newStage({ physics: 'free' }), N = [0, 1].map(k => K.pos.map(([u, v], i) => { const s = k ? 1 : -1, p = g.tall ? { x: u * g.hw * .74, y: s * (g.hh * .5 + v * g.hh * .33) } : { x: s * (g.hw * .5 + u * g.hw * .34), y: v * g.hh * .74 }; return S.node({ ...p, r: 27, side: k, i, color: COLORS[k], seed: i + 1 }); })); // one is the mirror of the other
  N.forEach(L => K.edges.forEach(([a, b]) => S.edge(L[a], L[b], { w: 7 }))); let X = [[], []]; S.locked = true; const swap = R.round && !matchMedia('(any-pointer: coarse)').matches; /* a mouse is faster than the arrow keys */ g.after(.2, () => g.say(swap ? 'swap chairs first. ready?' : 'no two lines may cross. ready?')); g.after(swap ? 4 : 1.9, () => { S.locked = false; g.sound.bell?.(); g.say('go. each on your own side.'); });
  const count = () => { X = N.map(L => G.crossings(K, L)); }; count();
  return {
    both: true, whose: p => +((g.tall ? p.y : p.x) > 0), down(p) { const n = S.hitNode(p); if (!n || n.side === g.hand) return false; S.shake(n); g.sound.no(); return true; },
    update() { for (const n of S.nodes) { const s = n.side ? 1 : -1, k = g.tall ? 'y' : 'x', m = n.r + 14; if (n[k] * s < m) { n[k] = m * s; n['h' + k] = n[k]; } } if (S.locked && !R.over) return; if (R.over) return; const was = X.map(x => x.length); count(); X.forEach((x, k) => { if (x.length < was[k]) g.sound.note(7 - Math.min(7, x.length) + k * 2, .1, 0, .3); }); const done = X.findIndex((x, k) => !x.length && !S.hands.some(h => h.press?.n?.side === k)); if (done >= 0) R.win(done, 'flat. it was never a knot.'); },
    under(c) { c.strokeStyle = PAPER; c.lineWidth = 6; c.beginPath(); const F = g.full; if (g.tall) { c.moveTo(F.x, 0); c.lineTo(F.x + F.w, 0); } else { c.moveTo(0, F.y); c.lineTo(0, F.y + F.h); } c.stroke(); },
    over(c, t) { for (const L of X) for (const p of L) { const r = 9 + Math.sin(t * 6 + p.x) * 1.5; c.strokeStyle = INK; c.lineCap = 'round'; for (const [col, w] of [[INK, 11], ['#ff5136', 5.5]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p.x - r, p.y - r); c.lineTo(p.x + r, p.y + r); c.moveTo(p.x + r, p.y - r); c.lineTo(p.x - r, p.y + r); c.stroke(); } } },
  };
}

// ── 2. One keeps lines, the other cuts them.
function shore(g, R) {
  const B = shores(4), keeper = (R.round >> 1) % 2, S = g.newStage({ move: false }), N = B.pos.map(([u, v], i) => S.node({ ...(g.tall ? { u: v, v: u * .8 } : { u: u * .84, v: v * .86 }), r: i < 2 ? 46 : 17, color: i < 2 ? COLORS[keeper] : PAPER, mood: i < 2 ? 'wow' : 'calm', face: i < 2 ? undefined : false })), state = B.edges.map(() => 0);
  B.edges.forEach(([a, b], i) => S.edge(N[a], N[b], { w: 9, i })); const job = () => `${NAME[R.turn]} ${R.turn === keeper ? 'keeps a line' : 'cuts a line'}.`;
  R.say(`${NAME[keeper]} wants a way across. ${NAME[1 - keeper]} does not.`, .2); R.say(job(), 3.4);
  S.on.tapEdge = e => {
    if (R.over) return; if (state[e.i]) { S.pluck(e, .4); return g.sound.no(); } const keep = R.turn === keeper; state[e.i] = keep ? 1 : 2; const m = S.at(e, .5); if (keep) { Object.assign(e, { color: COLORS[keeper], w: 15 }); S.pluck(e, 1.3); g.sparks(m.x, m.y, 5, [COLORS[keeper]]); } else { Object.assign(e, { color: pal.shade[2], w: 4, dash: [2, 13], line: null }); g.sound.snip(); g.sparks(m.x, m.y, 6, [PAPER]); }
    const end = crossing(B, state); if (!end) { R.pass(); return g.say(job()); }
    if (end === 'across') { const on = reach(B, [0], i => state[i] === 1); N.forEach((n, i) => { if (on.has(i)) { n.color = COLORS[keeper]; S.hop(n); } }); R.win(keeper, 'there is always a way, or a cut. never both.'); } else { const on = reach(B, [0], i => state[i] !== 2); N.forEach((n, i) => { if (!on.has(i)) g.tween(n, g.tall ? { y: n.y + 34, hy: n.hy + 34 } : { x: n.x + 34, hx: n.hx + 34 }, .6); }); R.win(1 - keeper, 'there is always a way, or a cut. never both.'); }
  };
  return { turns: true, both: false, down: () => false };
}

// ── 3. Everybody cuts their own colour, and what hangs in the air comes down.
function cutting(g, R) {
  const B = garden(R.round), S = g.newStage({ move: false }), base = () => g.hh * (g.tall ? .52 : .72), tall = () => Math.min(g.hh * (g.tall ? 1.05 : 1.5), g.hw * 1.35), put = ([x, y]) => ({ x: x * g.hw * (g.tall ? .86 : .62), y: base() - y * tall() }), N = B.pos.map((p, i) => S.node({ ...put(p), r: B.ground.includes(i) ? 13 : 19, i, color: PAPER, face: B.ground.includes(i) ? false : undefined }));
  B.edges.forEach(([a, b], i) => S.edge(N[a], N[b], { w: 12, i, color: COLORS[B.side[i]], side: B.side[i] })); let told = 0; const left = k => S.edges.filter(e => e.side === k && !e.falls).length;
  R.say('cut your own colour. what hangs in the air falls.', .2); R.say(`whoever has nothing to cut has lost. ${NAME[R.turn]} begins.`, 3.2);
  S.on.tapEdge = e => {
    if (R.over || e.falls || S.locked) return; if (e.side !== R.turn) { S.pluck(e, 1, true); g.sound.no(); R.hop[R.turn] = .4; return; } const m = S.at(e, .5); g.sound.snip(); g.sparks(m.x, m.y, 8, [COLORS[e.side], PAPER]); S.drop(e);
    const live = new Set(S.edges.map(x => x.i)), ok = reach(B, B.ground, i => live.has(i)), air = S.nodes.filter(n => !ok.has(n.i) && !n.falls); S.edges.forEach(x => { if (!ok.has(x.a.i)) x.falls = true; });
    if (air.length) { S.locked = true; g.sound.sweep(420, 90, .5, .2); air.forEach(n => { n.falls = n.ghost = true; n.mood = 'wow'; g.tween(n, { y: n.y + g.hh * 2, hy: n.hy + g.hh * 2, tilt: n.x > m.x ? 2 : -2 }, .85, x => x * x); }); g.after(.9, () => { air.forEach(n => S.remove(n)); if (!R.over) S.locked = false; }); }
    R.pass(); if (!left(R.turn)) return g.after(air.length ? .95 : .3, () => R.win(1 - R.turn, R.round > 2 && ++told ? 'psst. go second, and answer in the mirror.' : `${NAME[R.turn]} has nothing left to cut.`)); g.say(`${NAME[R.turn]}. ${left(R.turn)} left.`);
  };
  return { turns: true, both: false, down: () => false, under(c) { const y = base() + 6, F = g.full; c.fillStyle = pal.shade[2]; c.fillRect(F.x, y, F.w, F.y + F.h - y); c.strokeStyle = PAPER; c.lineWidth = 6; c.beginPath(); c.moveTo(F.x, y); c.lineTo(F.x + F.w, y); c.stroke(); } };
}

// ── 4. Thin ice. Both at once.
const MELT = 2.8, KEYS = [{ a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }, { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }];
function ice(g, R) {
  const B = floe(R.round), S = g.newStage({ move: false }), N = B.pos.map(([x, y], i) => S.node({ ...(g.tall ? { u: y * .92, v: x * .94 } : { u: x * .9, v: y * .86 }), r: 26, i, color: '#d6f3ff', seed: i })); B.edges.forEach(([a, b]) => S.edge(N[a], N[b], { w: 7 })); S.locked = true; const keys = !matchMedia('(any-pointer: coarse)').matches;
  const melt = n => { if (n.ghost) return; n.ghost = true; n.mood = 'dizzy'; g.sound.pop(9); g.tween(n, { r: .1 }, .28).then(() => S.remove(n)); };
  const T = new Walkers(g, S, B.start.map(i => N[i]), { speed: 640, can: (k, e, from, to) => !to.ghost && bound(T.W[1 - k]) !== to, step: w => { w.since = 0; melt(w.at); } }); T.W.forEach(w => { w.since = 0; });
  g.after(.2, () => g.say('the ice melts behind you. do not get stuck.')); g.after(2.2, () => { S.locked = false; g.sound.bell?.(); g.say(keys ? 'go. arrows for blue. w, a, s, d for pink.' : 'go. drag yourself along.'); });
  return {
    walkers: T, seats: false, both: true, hands: !keys, whose: p => T.whose(p), down: p => T.down(p), move: p => T.move(p), up: () => T.up(),
    key(k) { const key = k.length === 1 ? k.toLowerCase() : k, w = T.W.find(w => KEYS[w.k][key]); if (!w) return false; if (w.leg || S.locked) return true; const [dx, dy] = KEYS[w.k][key]; let best = null, f = .6; for (const e of T.ways(w)) { const o = S.other(e, w.at), d = dist(o, w.at) || 1, q = ((o.x - w.at.x) * dx + (o.y - w.at.y) * dy) / d; if (q > f) { f = q; best = e; } } best ? T.go(w, best) : S.shake(w.at); return true; },
    update(dt) {
      T.update(dt); if (S.locked || R.over) return; for (const w of T.W) if (!w.leg) { w.since += dt; if (w.since > MELT * .55 && Math.random() < dt * 14) S.shake(w.at); }
      const lost = T.W.filter(w => !w.leg && (w.since > MELT || !T.ways(w).length)); if (!lost.length) return; T.W.forEach(w => { w.mood = lost.includes(w) ? 'sad' : 'happy'; }); lost.forEach(w => S.shake(w.at)); R.win(lost.length > 1 ? null : 1 - lost[0].k, lost.length > 1 ? 'both of you. at the same moment.' : lost[0].since > MELT ? 'too long on one spot.' : 'no way on from there.');
    },
    over(c, t) { T.draw(c, t); },
  };
}

export default {
  id: 'against', name: 'against', guest: true, free: true, pal, scale: [0, 3, 5, 7, 10], root: 50, words: [], bells: 0, // free: any game may be played first
  backdrop(c, F) { const m = Math.min(F.w, F.h) * .04; c.strokeStyle = pal.shade[1]; c.lineWidth = 9; c.strokeRect(F.x + m, F.y + m, F.w - m * 2, F.h - m * 2); }, // a table for a small white ball
  rooms: [untangle, shore, cutting, ice].map((f, i) => game(i, f)),
};
