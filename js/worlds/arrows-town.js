// A town of one-way streets, its houses, and everybody who lives there. When can nobody be trapped?
import { TAU, clamp, dist, ease, hash, lerp } from '../util.js';
import { INK, PAPER, blob, eye, print, rope } from '../ink.js';
import { critter, hero } from '../critter.js';
import { world } from '../world.js';
import * as G from '../graph.js';
import { march } from './arrows-closet.js';

const RED = '#ff4f5e', YEL = '#ffd400', PINK = '#ff8fd0', WOOD = '#ffb45e', P2 = d => new Path2D(d);
// u runs along the long side of the screen, v along the short one. First cloud: every street leads to house 4, and three turns mend it.
const A = { at: [[-.88, .1], [-.34, -.66], [.36, -.74], [.88, -.02], [.44, .74], [-.32, .76]], edges: [[0, 1], [1, 2], [3, 2], [3, 4], [5, 4], [0, 5], [5, 1], [2, 4]] };
const B = { at: [[.4, .04], [.68, -.72], [.95, .06], [.66, .76]], edges: [[6, 7], [7, 8], [8, 9], [9, 6]] }, BRIDGE = [3, 6];
const COLOUR = [RED, YEL, '#3b55e6', PINK, '#00b8a9', '#ff8a1f', '#7a45e0', PAPER, '#86d63f', '#b5713a'], KIND = ['snail', 'drum', 'pram', 'umbrella', 'duck', 'wheel', 'umbrella', 'pram', 'snail', 'wheel'];

// ── the people, feet at 0,0, about 36 high, looking right. go: they are moving
const line = (c, d, w = 3.5, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(P2(d)); }, put = (c, p, fill, lw = 3) => print(c, p, { fill, lw, off: 1 });
const legs = (c, t, go, y = -10, x = 0) => { const s = go ? Math.sin(t * 14) * 7 : 3; line(c, `M${x - 3} ${y}L${x - 2 - s} 0h4M${x + 3} ${y}L${x + 2 + s} 0h4`, 3.5); }, wheel = (c, x, r, t, go) => { put(c, blob(x, -r, r, { n: 12 }), PAPER); const a = go ? t * 11 : .5, X = Math.cos(a) * r, Y = Math.sin(a) * r; line(c, `M${x - X} ${-r - Y}L${x + X} ${-r + Y}M${x + Y} ${-r - X}L${x - Y} ${-r + X}`, 2); };
const lid = m => m === 'sad' ? .4 : 0;
const FOLK = {
  snail(c, col, t, go, m) { const s = go ? Math.sin(t * 9) * 3 : 0; line(c, `M16 -14L${22 + s} -30M12 -14L${12 + s} -29`, 3); put(c, P2(`M${-24 - s} 0Q-14 -9 0 -9Q8 -10 9 -18Q18 -24 23 -14Q25 -1 14 0Z`), '#ffe9c4'); put(c, blob(-5, -18, 15, { n: 16 }), col); const q = []; for (let i = 0; i < 15; i++) q.push({ x: -5 + Math.cos(i * .75) * i * .72, y: -18 + Math.sin(i * .75) * i * .72 }); c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); q.forEach(p => c.lineTo(p.x, p.y)); c.stroke(); eye(c, 12 + s, -31, 4.5, { x: 1, y: 0 }, lid(m)); eye(c, 23 + s, -32, 5, { x: 1, y: 0 }, lid(m)); },
  pram(c, col, t, go, m) { line(c, 'M-14 -16L-26 -27', 3.5); put(c, P2('M-17 -20H18Q17 -5 2 -5Q-15 -5 -17 -20Z'), col); critter(c, { x: 8, y: -24, r: 9, seed: 12, color: '#ffd9c2', shape: 'dot', mood: m }, t); put(c, P2('M-17 -20Q-17 -40 2 -39L0 -20Z'), col); wheel(c, -10, 6, t, go); wheel(c, 12, 6, t, go); },
  drum(c, col, t, go, m) { legs(c, t, go); critter(c, { x: -3, y: -24, r: 13, seed: 7, color: '#fffdf6', shape: 'dot', mood: m }, t); const h = Math.abs(Math.sin(t * 9)) * 7; line(c, `M4 -22L${16} ${-28 - h}M4 -20L${20} ${-21 + h * .4}`, 3); put(c, blob(12, -13, 11, { n: 14 }), col); put(c, blob(14, -13, 6, { n: 10 }), PAPER, 2.4); put(c, P2('M-14 -34Q-3 -40 8 -34L5 -46Q-3 -42 -11 -46Z'), col); },
  umbrella(c, col, t, go, m) { const s = Math.sin(t * 4) * 2; legs(c, t, go); critter(c, { x: 0, y: -19, r: 11, seed: 31, color: '#d7f7ec', shape: 'egg', mood: m }, t); line(c, `M8 -14L${6 + s} -42`, 3); put(c, P2(`M${-20 + s} -30Q${-16 + s} -52 ${5 + s} -53Q${26 + s} -52 ${30 + s} -30Q${22 + s} -36 ${14 + s} -30Q${5 + s} -36 ${-4 + s} -30Q${-12 + s} -36 ${-20 + s} -30Z`), col); },
  duck(c, col, t, go, m) { const s = go ? Math.sin(t * 10) * 2 : 0; put(c, P2(`M-22 -24Q-14 -20 -6 -22Q0 -28 ${2 + s} -36Q${14 + s} -48 ${20 + s} -34Q20 -26 16 -20Q18 -7 -2 -7Q-20 -8 -22 -24Z`), col); put(c, P2(`M${19 + s} -36L${31 + s} -31L${18 + s} -28Z`), '#ff8a1f', 2.6); eye(c, 12 + s, -35, 4.6, { x: 1, y: 0 }, lid(m)); wheel(c, -9, 5.5, t, go); wheel(c, 9, 5.5, t, go); },
  wheel(c, col, t, go, m) { const s = Math.sin(t * 6) * (go ? 3 : 1.5); line(c, `M0 -9L${s} -24`, 3.5); wheel(c, 0, 10, t, go); line(c, `M${s} -26L${s - 15} ${-24 - s * 2}M${s} -26L${s + 15} ${-28 + s * 2}`, 3); critter(c, { x: s, y: -33, r: 13, seed: 18, color: col, shape: 'dot', mood: m }, t); },
};
// A house that waits for somebody. Its windows are eyes, and they follow whoever lives there.
function abode(c, n, k, color, { mood, look, t }) {
  c.save(); c.translate(n.x + (n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0), n.y - n.hop); c.scale(k * (1 + n.squash + (n.load ?? 0)), k); c.translate(0, 34); c.scale(1, 1 - n.squash - (n.load ?? 0)); c.translate(0, -34); const v = n.i % 3;
  if (mood === 'home') for (let i = 0; i < 3; i++) { const f = (t * .5 + i / 3) % 1; c.globalAlpha = 1 - f; c.fillStyle = PAPER; c.beginPath(); c.arc(20 + Math.sin(f * 7 + i) * 6 * f, -36 - f * 42, 4 + f * 7, 0, TAU); c.fill(); c.globalAlpha = 1; }
  print(c, P2('M14 -14V-38H27V-6Z'), { fill: '#d9cdb8', off: 0 }); print(c, P2('M-32 34V-8H32V34Z'), { fill: mood === 'lost' ? '#c3dfea' : PAPER });
  print(c, P2(['M-41 -4L0 -42L41 -4Q0 4 -41 -4Z', 'M-41 -4Q-38 -38 0 -39Q38 -38 41 -4Q0 4 -41 -4Z', 'M-41 -4L-24 -33Q0 -38 24 -33L41 -4Q0 4 -41 -4Z'][v]), { fill: color });
  const l = mood === 'home' ? 1 : mood === 'lost' ? .28 : 0; for (const x of [-14, 14]) eye(c, x, 9, 9, look, l); c.fillStyle = c.strokeStyle = INK; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath();
  if (mood === 'home') { c.moveTo(-9, 21); c.quadraticCurveTo(0, 33, 9, 21); c.closePath(); c.fill(); } else if (mood === 'glad') { c.arc(0, 20, 8, .1 * Math.PI, .9 * Math.PI); c.stroke(); } else if (mood === 'lost') { c.arc(0, 32, 8, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); } else { c.moveTo(-6, 25); c.lineTo(6, 25); c.stroke(); }
  c.restore();
}

export function town(g) {
  const S = g.newStage({ move: false, link: false, unlink: false, multi: true, r: 42 }), N = [], folk = [], see = { join: 0, gap: 0 }; S.phys.spring = 0; S.phys.home = 0; // houses do not wobble
  let phase = 1, gr, D, gates, strong, leans = [], told = false, tries = 0, crossings = 0, bridge = null, extra = null, rush = false, cross = 0, storm = false, parade = null, built = null;

  // ── where things are. The first cloud makes room when the second arrives.
  const spot = i => { let [u, v] = i < 6 ? A.at[i] : B.at[i - 6]; const k = see.join; if (i < 6) u = lerp(u, u * .5 - .48, k) - see.gap * .05; else u += (1 - k) * 1.6 + see.gap * .05; return g.tall ? g.place(v, u) : g.place(u, v); };
  const size = () => lerp(1.12, .9, see.join), lay = () => { N.forEach((n, i) => { const p = spot(i); n.x = n.hx = p.x; n.y = n.hy = p.y; n.r = 38 * size(); }); };
  const build = (C, from) => { C.at.forEach((_, k) => { const n = S.node({ i: from + k, color: COLOUR[from + k] }); N.push(n); folk.push({ i: from + k, at: from + k, mode: 'in', wait: 1 + k * .28, goal: from + k, q: 0, x: 0, y: 0, f: 1, v: .85 + (hash(from + k, 5) + 1) * .2, tryq: -1, free: 0 }); }); lay(); C.edges.forEach(([a, b]) => S.edge(N[a], N[b], { inner: from, turn: 0 })); };

  // ── who can get where
  const wire = () => {
    gr = S.graph(); D = Array.from({ length: gr.n }, (_, i) => G.bfs(gr, i, true).dist); const { comp, count } = G.strongComponents(gr); strong = count === 1; gates = [];
    for (let c = 0; c < count; c++) if (!strong && !gr.edges.some(([a, b]) => comp[a] === c && comp[b] !== c)) { let best = comp.indexOf(c), top = -1; comp.forEach((x, i) => { const k = x === c ? gr.edges.filter(([a, b]) => b === i && comp[a] !== c).length : -1; if (k > top) { top = k; best = i; } }); gates.push(best); } leans = N.map(lean); // no street leads out of these. People gather where most lead in
  };
  // A tower of lost people leans, if it would otherwise hide a street: as little as will do.
  const lean = n => { const k = size(), Q = [1, 2, 3, 4, 5].map(s => s * 44 * k), R = S.edges.flatMap(e => S.pts(e).slice(1, 12)), room = l => Math.min(46, ...Q.flatMap(q => { const x = n.x + q * l, y = n.y - 34 * k - q; return [g.hw - 20 - Math.abs(x), ...R.map(p => dist(p, { x, y }))]; })); return [0, .3, -.3, .6, -.6, .9, -.9].reduce((m, l) => room(l) > room(m) + 6 ? l : m); };
  const lost = p => D[p.at][p.i] === Infinity, gate = p => gates.reduce((b, i) => D[p.at][i] < (b < 0 ? Infinity : D[p.at][b]) ? i : b, -1), pile = i => folk.filter(p => p.mode === 'pile' && p.at === i).sort((a, b) => a.since - b.since);
  const takes = (p, to) => { const L = S.edges.filter(e => e.a.i === p.at && D[e.b.i][to] === D[p.at][to] - 1), e = L[Math.floor(Math.random() * L.length)]; if (!e) return; p.mode = 'road'; p.e = e; p.q = 0; p.at = e.b.i; };
  const decide = p => { // standing at a door: what now?
    if (p.goal !== p.i && (p.at === p.goal || D[p.at][p.goal] === Infinity)) p.goal = p.i;
    if (p.goal !== p.i) return takes(p, p.goal); if (p.at === p.i) { if (p.mode !== 'in') { p.mode = 'in'; p.wait = .7 + Math.random() * 1.8; S.boop(N[p.i], rush ? 1.4 : .6); g.sound.note(4 + p.i % 10, rush ? .26 : .09); if (rush) g.sparks(N[p.i].x, N[p.i].y - 30, 7); } return; }
    if (!lost(p)) return takes(p, p.i); const w = gate(p); if (w === p.at) { p.mode = 'pile'; p.since = g.t; p.free = 0; p.tryq = -1; g.sound.note(6 - Math.min(6, pile(w).length), .16); S.boop(N[w], .8); } else takes(p, w);
  };
  const turn = e => {
    [e.a, e.b] = [e.b, e.a]; e.curve = -(e.curve ?? 0); e.turn = 1; S.pluck(e, 1, true); g.sound.boing(); wire();
    for (const p of folk) { if (p.mode === 'road' && p.e === e) { p.q = 1 - p.q; p.at = e.b.i; } if (p.tryq >= 0 && p.te === e) { p.mode = 'road'; p.e = e; p.q = push(p.tryq); p.at = e.b.i; p.tryq = -1; } }
  };
  const push = q => q < .6 ? .4 * Math.sin(q / .6 * Math.PI / 2) : .4 * (1 - ease.in((q - .6) / .4)); // running up a street that runs down
  const all = f => folk.every(f), until = async (f, max) => { for (let s = 0; s < max && !f(); s += .1) await g.wait(.1); };

  // The fewest streets to turn, as indices. Every way of pointing them all is somewhere in this search.
  const mend = (h, may = h.edges.map((_, i) => i)) => { for (let k = 0; k <= may.length; k++) { const pick = (from, F) => { if (F.length === k) return G.isStrong({ n: h.n, edges: h.edges.map(([a, b], i) => F.includes(i) ? [b, a] : [a, b]) }) ? F : null; for (let i = from; i < may.length; i++) { const r = pick(i + 1, [...F, may[i]]); if (r) return r; } return null; }, r = pick(0, []); if (r) return r; } return null; };
  const side = i => i < 6 ? 0 : 1, mid = e => () => S.at(e, .5);
  function hint() {
    if (S.locked) return []; if (phase === 2) { const b = document.getElementById('b-nope').getBoundingClientRect(); return [{ from: g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }) }]; }
    if (phase === 3 && !extra) { const back = side(bridge.a.i) ? 0 : 1, pairs = N.flatMap(a => N.map(b => [a, b])).filter(([a, b]) => side(a.i) === back && side(b.i) !== back && !(a === bridge.b && b === bridge.a)), [a, b] = pairs.reduce((m, p) => dist(...p) < dist(...m) ? p : m); return [{ from: a, to: b }]; }
    const F = strong ? [] : mend(gr) ?? []; return F.slice(0, 1).map(i => ({ from: mid(S.edges[i]) }));
  }

  // ── what the finger does
  S.on.tapEdge = e => {
    turn(e); if (parade) disband(); if (phase === 4) return; tries++; if (strong) { phase === 1 ? second() : phase === 3 && last(); return; }
    if (phase === 1) { if (tries === 1) g.say(''); if (tries === 5) g.say('every house needs a way in, and a way out.'); if (tries === 11) g.say('stuck? the little hand knows a street.'); }
    if (phase === 2) { if (e === bridge) crossings++; if (e === bridge && !told && G.strongComponents(gr).count === 2) { told = true; g.say('they come home. now the others do not.'); } if (crossings === 3 || tries === 7) g.say('cannot be done? then ring the bell.'); }
    if (phase === 3 && extra && e.inner === undefined) g.say(side(bridge.a.i) === side(extra.a.i) ? 'two ways over. no way back.' : '');
  };
  S.on.tap = n => { const p = folk[n.i]; S.hop(n); if (p.mode !== 'in') p.wave = g.t; }; // a house calls; its owner jumps
  S.on.link = (a, b) => { if (side(a.i) !== side(b.i)) return true; g.say('from one cloud to the other.'); return false; };
  S.on.linked = e => { extra = e; e.turn = 0; S.opts.link = false; S.sel = null; bend(); wire(); g.sound.chord([0, 2, 4], .05); if (strong) last(); else g.say(side(bridge.a.i) === side(e.a.i) ? 'two ways over. no way back. turn one.' : 'nearly. somebody is still lost.'); };
  const bend = () => { if (!extra || S.between(extra.a, extra.b).length > 1) return; const clear = c => { extra.curve = c; const P = S.pts(extra); return Math.min(...N.filter(n => n !== extra.a && n !== extra.b).flatMap(n => P.map(p => dist(p, n)))) - Math.abs(c) * .15; }; extra.curve = [0, 45, -45, 90, -90, 140, -140].reduce((m, c) => clear(c) > clear(m) + 12 ? c : m); }; // a new street goes round the houses

  // ── the story
  build(A, 0); wire(); g.say('everyone goes out. will everyone come home?');
  (async () => { await until(() => folk.filter(p => p.mode === 'pile').length > 3, 7); if (tries || phase > 1) return; g.say('no. tap a street to turn it round.'); await g.wait(.6); if (!tries) g.ghost(hint()); })();
  const everyoneHome = async () => { rush = true; await until(() => all(p => p.mode === 'in'), 9); N.forEach((n, i) => { g.after(i * .05, () => S.hop(n, 300)); }); g.sound.chord([0, 2, 4, 7], .07); };
  async function second() { // all is well, so here is more town
    phase = 1.5; S.locked = true; tries = 0; g.ghost(null); g.say('every way out has a way back.'); await g.wait(.5); await everyoneHome(); await g.wait(1.5); g.say('here comes another cloud.'); build(B, 6); wire(); g.sound.whoosh(.9);
    await g.tween(see, { join: 1 }, 1.7, ease.inOut, lay); await g.wait(.3); bridge = S.edge(N[BRIDGE[0]], N[BRIDGE[1]], { turn: 0, grow: 0 }); g.sound.slide([300, 140], .5, .2, 'triangle'); await g.tween(bridge, { grow: 1 }, .6, ease.in); S.pluck(bridge, 1.6); S.boop(bridge.a); S.boop(bridge.b); wire();
    phase = 2; rush = false; cross = .8; folk.forEach(p => { p.wait = .2 + Math.random() * 1.6; }); S.locked = false; g.say('one bridge. can everyone still come home?');
  }
  async function proof() {
    phase = 2.5; const inner = S.edges.filter(e => e !== bridge), ix = k => S.edges.map((e, i) => e.inner === k ? i : -1).filter(i => i >= 0), F = [];
    for (const [k, n0, n1] of [[0, 0, 6], [6, 6, 10]]) { const I = ix(k), h = { n: n1 - n0, edges: I.map(i => [S.edges[i].a.i - n0, S.edges[i].b.i - n0]) }; F.push(...mend(h).map(i => S.edges[I[i]])); }
    if (F.length) { g.say('mend each cloud first. it will not help.'); for (const e of F) { await g.wait(.3); turn(e); } await g.wait(1); }
    inner.forEach((e, i) => { g.after(i * .06, () => { e.lit = true; g.sound.note(i, .16); }); }); g.say('inside a cloud, you can go round.'); await g.wait(2);
    bridge.hot = true; g.sound.pluck(0, .4); S.pluck(bridge, 1.6); g.say('between them, one street. only one.'); await g.tween(see, { gap: 1 }, 1.1, ease.inOut, lay); storm = true; cross = 1; for (const p of folk) if (p.mode === 'in') p.wait = Math.random() * .7;
    const over = () => folk.filter(p => side(p.i) === side(bridge.a.i)), stuck = () => over().filter(p => p.mode === 'pile').length >= Math.min(3, over().length); await until(stuck, 6); await g.wait(.8);
    g.say('the way home is that same street, backwards.'); folk.filter(p => p.mode === 'pile').forEach((p, i) => { g.after(i * .28, () => { if (p.mode === 'pile') attempt(p); }); }); await g.wait(3.2);
    turn(bridge); g.say('turn it? they go home, and the others are lost.'); await g.wait(1.2); await until(stuck, 6); await g.wait(1.1);
    g.say('one street goes there, or back. never both.'); await g.wait(.5); for (let i = 0; i < 4; i++) { bridge.turn = 1; S.pluck(bridge, 1); g.sound.note(i % 2 ? 2 : 9, .25); await g.wait(.42); } await g.wait(.9);
    inner.forEach(e => { e.lit = false; }); await g.tween(see, { gap: 0 }, .7, ease.inOut, lay); storm = false; cross = .8; bridge.hot = false;
    phase = 3; S.opts.link = true; S.locked = false; g.rush = world.ringing = false; // the player's turn again, so the little hand must answer
    g.say('so, one more street. draw it, cloud to cloud.'); g.after(6, () => { if (!extra && !S.press && !S.sel) g.ghost(hint()); }); await new Promise(ok => { built = ok; });
  }
  async function last() {
    phase = 3.5; S.locked = true; S.opts.link = false; g.rush = true; g.ghost(null); g.say('over by one, back by the other.'); await g.wait(.4); await everyoneHome(); await g.wait(.7); g.say('one parade, every street, and home again.');
    const w = G.roundTrip(gr, 0); let s = 0; const legs = w.lines.map(i => { const e = S.edges[i], P = S.pts(e), len = P.reduce((q, p, k) => k ? q + dist(p, P[k - 1]) : 0, 0), l = { e, s, len }; s += len; return l; }), first = i => legs[w.dots.indexOf(i)]?.s ?? 0;
    parade = { legs, total: s, s: 0, lag: new Map([...folk].sort((a, b) => first(a.i) - first(b.i)).map((p, k) => [p, { lag: 74 + k * 58, from: first(p.i) }])), beat: -1 }; await until(() => parade.s >= parade.total, 40);
    phase = 4; S.locked = false; built();
  }
  const along = s => { const { legs, total } = parade, q = ((s % total) + total) % total, l = legs.findLast(l => l.s <= q); return { e: l.e, q: (q - l.s) / l.len }; };
  const disband = () => { for (const [p, l] of parade.lag) { const s = parade.s - l.lag; if (s < l.from) continue; const { e, q } = along(s); p.mode = 'road'; p.e = e; p.q = q; p.at = e.b.i; p.goal = p.i; } parade = null; rush = false; cross = .5; S.edges.forEach(e => { e.lit = false; }); };
  const attempt = p => { const L = S.edges.filter(e => e.b.i === p.at && D[p.at][e.a.i] === Infinity); if (!L.length) return; const far = G.bfs(gr, p.i).dist; p.te = L.reduce((m, e) => far[e.a.i] < far[m.a.i] ? e : m); p.tryq = 0; };

  // ── every frame
  const speed = () => rush ? 520 : storm ? 380 : phase === 1 && !tries ? 270 : 200;
  function update(dt) {
    for (const e of S.edges) e.turn = Math.max(0, e.turn - dt * 3);
    if (parade) { parade.s += dt * 640; const k = Math.floor(parade.s / 105); if (k !== parade.beat) { parade.beat = k; if (phase < 4) g.sound.note([0, 4, 2, 4, 5, 4, 2, 1][k % 8] + (k % 16 > 7 ? 3 : 0), .2); } along(parade.s).e.lit = true; }
    const counts = new Map(); for (const i of new Set(folk.filter(p => p.mode === 'pile').map(p => p.at))) { const L = pile(i); let k = 0; for (const p of L) { p.slot = p.tryq < 0 ? k++ : k; } counts.set(i, k); if (!storm && L.length && !L.some(p => p.tryq >= 0) && g.t - (N[i].tried ?? 0) > 1.3 && g.t - L.at(-1).since > .7) { N[i].tried = g.t; attempt(L.at(-1)); } }
    N.forEach(n => { n.load = lerp(n.load ?? 0, Math.min(.2, (counts.get(n.i) ?? 0) * .04), Math.min(1, dt * 8)); });
    for (const p of folk) {
      const l = parade?.lag.get(p); if (l) { const s = parade.s - l.lag, inn = s < l.from; p.mode = inn ? 'in' : 'parade'; if (!inn) { const { e, q } = along(s); follow(p, S.at(e, q), dt, 30, true); } else home(p); continue; }
      if (p.mode === 'in') { home(p); p.goal = p.i; if (rush || (p.wait -= dt) > 0) continue; let R = N.filter(n => n.i !== p.i && D[p.i][n.i] < Infinity); const O = R.filter(n => side(n.i) !== side(p.i)); if (O.length && Math.random() < cross) R = O; if (!R.length) { p.wait = 1; continue; } p.goal = R[Math.floor(Math.random() * R.length)].i; p.at = p.i; decide(p); g.sound.tick(); }
      else if (p.mode === 'road') { if (rush) p.goal = p.i; const P = S.pts(p.e), len = Math.max(60, dist(P[0], P[6]) + dist(P[6], P[12])); p.q += dt * speed() * p.v / len; if (p.q >= 1) { p.q = 1; follow(p, S.at(p.e, 1), dt, 16, true); decide(p); } else follow(p, S.at(p.e, p.q), dt, 16, true); }
      else if (p.mode === 'pile') {
        if (!lost(p)) { if ((p.free += dt) > p.slot * .1) { p.tryq = -1; decide(p); } } else if (gate(p) !== p.at) { p.tryq = -1; decide(p); }
        if (p.mode !== 'pile') continue; if (p.tryq >= 0) { p.tryq += dt / 2.1; if (p.tryq >= 1) p.tryq = -1; }
        if (p.tryq >= 0) follow(p, S.at(p.te, push(p.tryq), p.te.b), dt, 14, true, p.tryq < .6 ? 1 : 0); else { const n = N[p.at], h = (counts.get(p.at) ?? 1), k = size(), top = n.y - 34 * k, room = top - (g.full.y + 78), gap = Math.min(44 * k, (room - 40) / h); follow(p, { x: n.x + (p.slot + .4) * gap * leans[n.i] + Math.sin(g.t * 1.6 + p.slot * .5) * p.slot * 2.4, y: top - p.slot * gap }, dt, 12, false); }
      }
    }
  }
  const home = p => { p.x = N[p.i].x; p.y = N[p.i].y + 20; }, follow = (p, to, dt, k, go, face) => { const f = Math.min(1, dt * k), x = p.x; p.x += (to.x - p.x) * f; p.y += (to.y - p.y) * f; p.go = go; if (face === undefined) { if (Math.abs(p.x - x) > .5) p.f = p.x > x ? 1 : -1; } else if (face && Math.abs(p.x - x) > .5) p.f = p.x > x ? 1 : -1; };

  const onRoad = c => { // drawn before the houses: in at one door, out at the other
    for (const p of folk.filter(p => p.mode === 'road' || p.mode === 'parade' || (p.mode === 'pile' && p.tryq >= 0)).sort((a, b) => a.y - b.y)) person(c, p, g.t);
    if (parade) { const { e, q } = along(parade.s), a = S.at(e, q), b = S.at(e, Math.min(1, q + .05)), y = a.y - 30, d = b.x < a.x ? -1 : 1; rope(c, [{ x: a.x + 14 * d, y: y + 5 }, { x: a.x + 34 * d, y: y - 30 + Math.sin(g.t * 12) * 14 }], { color: YEL, w: 6, edge: 3 }); hero(c, a.x, y, 24, g.t, { walking: true, step: g.t * 15, face: d, mood: 'happy', gifts: g.gifts }); }
  };
  S.on.drawNode = (c, n) => { if (n === N[0]) onRoad(c); const p = folk[n.i], L = Math.hypot(p.x - n.x, p.y - n.y) || 1; if (S.sel === n) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(n.x, n.y, n.r + 14 + Math.sin(g.t * 6) * 3, 0, TAU); c.stroke(); } abode(c, n, size(), COLOUR[n.i], { mood: p.mode === 'in' ? 'home' : p.mode === 'pile' || (p.mode !== 'parade' && lost(p)) ? 'lost' : parade ? 'glad' : 'out', look: { x: (p.x - n.x) / L, y: (p.y - n.y) / L }, t: g.t + n.i }); return true; };
  S.on.drawEdge = (c, e) => {
    let P = S.pts(e); if (e.turn > 0) { const m = P[6], a = Math.PI * (1 - ease.inOut(1 - e.turn)), x = Math.cos(a), y = Math.sin(a); P = P.map(p => ({ x: m.x + (p.x - m.x) * x - (p.y - m.y) * y, y: m.y + (p.x - m.x) * y + (p.y - m.y) * x })); } if (e.grow < 1) { const k = 12 * e.grow, i = Math.floor(k), f = k - i; P = [...P.slice(0, i + 1), { x: lerp(P[i].x, P[Math.min(12, i + 1)].x, f), y: lerp(P[i].y, P[Math.min(12, i + 1)].y, f) }]; }
    march(c, P, g.t, { color: e.hot ? RED : e.lit ? YEL : e === bridge ? WOOD : e === extra ? PINK : PAPER, w: 23 * size() + (e === bridge ? 4 : 0), from: e.a.r * .8, to: e.b.r * .8, gap: 34, speed: e.hot ? 110 : 60 }); return true;
  };
  const person = (c, p, t) => { const k = size() * 1.34, w = p.wave && t - p.wave < .5 ? Math.sin((t - p.wave) / .5 * Math.PI) * 34 : 0, sad = p.mode === 'pile' || (p.mode === 'road' && lost(p)); c.save(); c.translate(p.x, p.y + (p.mode === 'pile' && p.tryq < 0 ? 0 : 9) - w); c.scale(p.f * k, k); if (p.mode === 'pile' && p.tryq >= 0 && p.tryq < .6) c.rotate(.16); FOLK[KIND[p.i]](c, COLOUR[p.i], t + p.i * 3, p.go, sad ? 'sad' : 'happy'); c.restore(); };
  return {
    get nope() { return phase === 2 ? { truth: true, proof, after: { say: 'a loop can go round. a lone street cannot.', words: ['strong'] } } : { truth: false, tease: phase === 1 ? 'it can be done. nobody has to be lost.' : 'wait. look.' }; },
    update, hint, resize() { lay(); bend(); leans = N.map(lean); folk.forEach(p => { if (p.mode === 'in') home(p); }); if (parade) { let s = 0; for (const l of parade.legs) { const P = S.pts(l.e); l.s = s; l.len = P.reduce((q, x, k) => k ? q + dist(x, P[k - 1]) : 0, 0); s += l.len; } parade.s *= s / parade.total; parade.total = s; } },
    both: true, up() { const P = S.press; if (P?.e && P.moved) { S.press = null; if (!S.locked) S.on.tapEdge(P.e); return true; } }, // a street dragged round is a street turned
    under(c) { const k = size(); for (const [col, dy] of [['#5cc3ec', 26], ['#a8eaff', 0]]) { c.fillStyle = col; c.beginPath(); for (const n of N) { const r = (88 + hash(n.i, 4) * 12) * k; c.moveTo(n.x + r, n.y + dy); c.arc(n.x, n.y + dy, r, 0, TAU); } for (const e of S.edges) if (e.inner !== undefined) { const m = { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 }, r = (104 + hash(e.note, 3) * 14) * k; c.moveTo(m.x + r, m.y + dy); c.arc(m.x, m.y + dy, r, 0, TAU); } c.fill(); } },
    over(c, t) { for (const p of folk.filter(p => p.mode === 'pile' && p.tryq < 0).sort((a, b) => a.slot - b.slot)) person(c, p, t); },
  };
}

// ── the word, as a picture
const LOOP = { n: 5, edges: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 1]] }, TRIP = G.roundTrip(LOOP), AT = [[-54, 20], [-14, -46], [-4, 38], [48, 40], [48, -28]].map(([x, y]) => ({ x, y }));
export const strongMini = (c, t) => { // round and round, along every arrow
  LOOP.edges.forEach(([a, b]) => march(c, [AT[a], AT[b]], t, { w: 11, gap: 17, speed: 22, color: '#7ed9ff', from: 9, to: 9 })); const n = TRIP.lines.length, q = t * 1.5 % n; AT.forEach((p, i) => critter(c, { ...p, r: 12, color: COLOUR[i], seed: i + 11, mood: 'happy', hop: Math.max(0, 1 - Math.abs(((q - TRIP.dots.indexOf(i) + n * 1.5) % n) - n / 2) * 3) * 9 }, t));
  for (let k = 2; k >= 0; k--) { const s = (q - k * .46 + n) % n, i = Math.floor(s), a = AT[TRIP.dots[i]], b = AT[TRIP.dots[i + 1]], x = lerp(a.x, b.x, s - i), y = lerp(a.y, b.y, s - i); if (!k) hero(c, x, y - 13, 9, t, { walking: true, step: t * 13, face: b.x < a.x ? -1 : 1, mood: 'happy' }); else { c.save(); c.translate(x, y + 3); c.scale((b.x < a.x ? -1 : 1) * .52, .52); FOLK[k > 1 ? 'snail' : 'drum'](c, k > 1 ? RED : YEL, t, true, 'happy'); c.restore(); } }
};
