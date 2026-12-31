// Cubes. A dot is pulled into a line, a line into a square, and it does not have to stop where the room stops.
import { TAU, clamp, dist, ease, lerp } from '../util.js';
import { INK, PAPER, blob, eye, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import { COLOR, THINGS, dressed, thing } from './dress.js';
import { bits, dots, edges, lines, rows, spots, tight } from './cube-maths.js';

const pal = { ground: '#d9367d', shade: ['#cb2d72', '#e4498c'], hues: ['#ffd400', '#7fe7ff', '#ff7a3d', '#b7f06b', '#c9a5ff'] }, SOFT = '#f08bb7';
const NUMBER = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 6: 'six', 8: 'eight', 16: 'sixteen', 32: 'thirty-two' }, EASY = [{ x: 1, y: .12 }, { x: -.1, y: -1 }, { x: .5, y: -.38 }, { x: -.42, y: -.3 }, { x: -.136, y: .267 }];
const box = P => { const X = P.map(p => p.x), Y = P.map(p => p.y); return { w: Math.max(...X) - Math.min(...X), h: Math.max(...Y) - Math.min(...Y) }; };
const net = (c, P, d, w, o = {}) => { for (const [a, b, i] of edges(d)) rope(c, [P[a], P[b]], { color: COLOR[i], w, seed: a + i, amp: .6, ...o }); };
const little = (c, x, y, s, d, t, o = {}) => { const V = EASY.slice(0, d).map((v, i) => { const a = Math.sin(t * .5 + i * 2) * .16; return { x: (v.x * Math.cos(a) - v.y * Math.sin(a)) * s, y: (v.x * Math.sin(a) + v.y * Math.cos(a)) * s }; }), P = spots(V).map(p => ({ x: x + p.x, y: y + p.y })); net(c, P, d, o.w ?? 5, { edge: o.edge ?? 3 }); for (const p of P) { c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = o.edge ?? 3; c.beginPath(); c.arc(p.x, p.y, o.r ?? 6, 0, TAU); c.fill(); c.stroke(); } };

// ── 1. pull
const pulled = g => {
  const S = g.newStage({ move: false }), st = { V: [], o: null, k: 1, d: null, busy: false, late: [0] }, C = () => g.tall ? { x: 0, y: -g.hh * .32, w: g.hw * 1.6, h: g.hh * 1.02 } : { x: -g.hw * .28, y: 0, w: g.hw * 1.2, h: g.hh * 1.62 }, MOST = 5;
  const sway = () => st.V.map((v, i) => { const a = Math.sin(g.t * .35 + i * 2.1) * .1 * Math.min(1, st.V.length / 3), f = 1 + Math.sin(g.t * .27 + i) * .05; return { x: (v.x * Math.cos(a) - v.y * Math.sin(a)) * f, y: (v.x * Math.sin(a) + v.y * Math.cos(a)) * f }; }), at = () => { const o = st.o ?? C(); return spots(sway()).map(p => ({ x: o.x + p.x * st.k, y: o.y + p.y * st.k })); }, size = () => clamp(46 - st.V.length * 7, 15, 40);
  const grow = () => { while (S.nodes.length < 2 ** st.V.length) { const m = S.nodes.length; S.node({ x: 0, y: 0, m, color: pal.hues[m * 7 % 5], seed: m * 3 + 1, fixed: true, note: m % 12, pop: 1 }); } }; grow(); g.say('a dot. pull it.');
  const fit = V => { const b = box(spots(V)), c = C(); return Math.min(1.3, c.w / Math.max(60, b.w + 40), c.h / Math.max(60, b.h + 40)); };
  const taken = v => st.V.some(u => Math.abs(u.x * v.y - u.y * v.x) < .17 * Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y)), after = v => { const V = [...st.V, { x: v.x / st.k, y: v.y / st.k }], k = fit(V); return { V, k, min: tight(spots(V)) * k }; }, room = n => n > 4 ? 26 : 40; // how near to each other they may stand
  function pull(v) { // v in units. Everything comes along, and leaves a line behind
    const { V, k, min } = after(v); if (Math.hypot(v.x, v.y) < 60) return back(v); if (taken(v)) { back(v); return g.say('that way is taken. pull another way.'); } if (min < room(V.length)) { back(v); return g.say('they would stand on each other. pull another way.'); }
    const o = st.o ?? C(); st.V = V; st.o = { x: o.x + v.x / 2, y: o.y + v.y / 2 }; st.d = null; st.busy = true; const n = st.V.length; st.late[n] = g.t; grow(); g.sound.chord([0, 2, 4, 6].slice(0, 1 + n), .06); for (let i = 0; i < 2 ** (n - 1); i++) g.after(i * .03, () => S.boop(S.nodes[i + 2 ** (n - 1)], .8)); const c = C(); g.tween(st.o, { x: c.x, y: c.y }, .8); g.tween(st, { k }, .8).then(() => { st.o = null; st.busy = false; });
    if (n === 4) return g.win({ say: 'sixteen corners. every pull makes two of everything.', words: ['cube'] }); g.say(['', 'two, and a line. pull them both.', 'a square. go on pulling.', 'a cube. is that where it stops?', '', 'thirty-two corners, and eighty lines.'][n]);
  }
  const back = v => { g.sound.boing(); st.d = { ...v }; const d = st.d; g.tween(d, { x: 0, y: 0 }, .35, ease.back).then(() => { if (st.d === d) st.d = null; }); }, ways = L => Array.from({ length: 180 }, (_, i) => { const a = (i % 36) / 36 * TAU / 2, r = L * (.25 + .15 * Math.floor(i / 36)); return { x: Math.cos(a) * r, y: Math.sin(a) * r }; }).filter(v => !taken(v)).map(v => ({ v, min: after(v).min })).sort((a, b) => b.min - a.min)[0]?.v,
    auto = () => { const n = st.V.length, L = Math.min(g.hw, g.hh) * .8; if (n >= MOST || st.busy) return; const e = { x: EASY[n].x * L, y: EASY[n].y * L }, v = taken(e) || after(e).min < room(n + 1) ? ways(L) ?? e : e /* after pulls of somebody's own the easy one may not fit: then the one with most room */, d = st.d = { x: 0, y: 0 }; g.sound.whoosh(.2); st.busy = true; g.tween(d, { x: v.x, y: v.y }, .5).then(() => { st.busy = false; pull(d); }); };
  S.on.tap = auto; S.on.drawNode = () => true;
  return {
    down(p) { if (st.busy || st.V.length >= MOST) return true; const near = Math.min(...at().map(q => dist(p, q))); if (near < 90 || dist(p, C()) < 170) { st.hold = p; st.d = { x: 0, y: 0 }; S.boop(S.nodes[0], .8); g.sound.pluck(st.V.length); } return true; },
    move(p) { if (st.hold && st.d) { st.d.x = p.x - st.hold.x; st.d.y = p.y - st.hold.y; } return true; },
    up(p) { if (!st.hold) return true; const v = { x: p.x - st.hold.x, y: p.y - st.hold.y }; st.hold = null; if (Math.hypot(v.x, v.y) < 14) { st.d = null; auto(); } else pull(v); return true; },
    lost() { const v = st.d; if (st.hold) { st.hold = null; if (v) back(v); } return true; },
    update() { const P = at(); S.nodes.forEach((n, i) => { n.x = n.hx = P[i].x; n.y = n.hy = P[i].y; n.r = Math.max(24, size()); }); },
    under(c, t) {
      const n = st.V.length, P = at(), w = lerp(9, 5.5, n / 5); net(c, P, n, w); if (st.d) { const Q = P.map(p => ({ x: p.x + st.d.x, y: p.y + st.d.y })); net(c, Q, n, w); P.forEach((p, i) => rope(c, [p, Q[i]], { color: COLOR[n], w, seed: i, amp: .6 })); Q.forEach((q, i) => who(c, q, i, t)); } P.forEach((p, i) => who(c, p, i, t));
      const all = g.scene.won ? 6 : 5; for (let i = 0; i < all; i++) { const f = i <= n ? ease.back(clamp((g.t - (st.late[i] ?? 1e9)) * 2.5)) : 0, q = g.tall ? { x: (i - (all - 1) / 2) * g.hw * 1.8 / all, y: g.hh * .4 } : { x: g.hw * .56, y: (i - (all - 1) / 2) * g.hh * 1.76 / all }, side = g.tall ? [[0, 78], [0, 128]] : [[100, 0], [180, 0]]; if (f > 0) { little(c, q.x, q.y, (g.tall ? 34 : 46) * f, i, t, { w: 4, edge: 2.4, r: i > 3 ? 3.5 : 5 }); text(c, dots(i), q.x + side[0][0], q.y + side[0][1], 40 * f, { color: PAPER, weight: 800 }); text(c, lines(i), q.x + side[1][0], q.y + side[1][1], 32 * f, { color: '#ffc7dd', weight: 800 }); } else text(c, '?', q.x, q.y, 34, { color: SOFT, weight: 800 }); }
      const H = g.tall ? [{ x: -g.hw * .97, y: g.hh * .4 + 78 }, { x: -g.hw * .97, y: g.hh * .4 + 128 }] : [{ x: g.hw * .56 + 100, y: -g.hh * .99 }, { x: g.hw * .56 + 180, y: -g.hh * .99 }]; if (n) { print(c, blob(H[0].x, H[0].y, 9, { n: 10 }), { fill: PAPER, lw: 3, off: 0 }); rope(c, [{ x: H[1].x - 13, y: H[1].y + 5 }, { x: H[1].x + 13, y: H[1].y - 5 }], { color: '#ffc7dd', w: 6, edge: 2.6 }); } // what is counted: dots, lines
    },
    hint() { if (st.busy || st.V.length >= 4) return []; const v = EASY[st.V.length], P = at(), a = P[P.length - 1], L = Math.min(g.hw, g.hh) * .7; return [{ from: () => at().at(-1), to: { x: a.x + v.x * L, y: a.y + v.y * L } }]; },
  };
  function who(c, p, i, t) { const r = size(); critter(c, { x: p.x, y: p.y - (S.nodes[i]?.hop ?? 0), r, color: pal.hues[i * 7 % 5], seed: i * 3 + 1, mood: st.hold ? 'wow' : 'happy', shape: r < 24 ? 'dot' : undefined }, t); }
};

// ── 2. every line changes one thing
const changing = g => {
  const S = g.newStage({ move: false }), st = { at: 0, leg: null, seen: new Map([[0, 0]]), wear: 0, step: 0 }, K = () => { const s = g.tall ? Math.min(g.hw * .92, g.hh * .66) : Math.min(g.hh * 1.05, g.hw * .7); return [{ x: s, y: s * .1 }, { x: s * .34, y: -s * .46 }, { x: -s * .08, y: -s * (g.tall ? 1.1 : .92) }]; }, spot = m => { const p = spots(K())[m]; return { x: p.x, y: p.y + (g.tall ? 0 : 26) }; }, E = edges(3);
  const N = Array.from({ length: 8 }, (_, m) => S.node({ ...spot(m), m, spot: () => spot(m), sx: spot(m).x, sy: spot(m).y, r: 44, fixed: true, note: m })); S.on.drawNode = () => true;
  const go = m => { if (st.leg || m === st.at) return; const x = m ^ st.at; if (bits(x) !== 1) { g.sound.no(); return g.say('only along a line.'); } st.leg = { a: st.at, b: m, i: Math.log2(x), f: 0 }; }; S.on.tap = n => go(n.m); g.say('walk along a line, and see what happens.');
  function land() { const { b, i } = st.leg; st.leg = null; st.at = b; const on = b >> i & 1, fresh = !st.seen.has(b); if (fresh) st.seen.set(b, g.t); const n = N[b]; g.sparks(n.x, n.y, fresh ? 12 : 5, [COLOR[i]]); g.sound.chord(fresh ? [i, i + 2, i + 4] : [i], .04); if (g.scene.won) return; if (st.seen.size === 8) return g.win({ say: 'three things, each on or off. that makes eight of you.', words: ['bit'] }); st.steps = (st.steps ?? 0) + 1; g.say(st.steps === 1 ? `${THINGS[i]} ${on ? 'on' : 'off'}. one line, one thing.` : st.steps === 4 ? 'try to be everybody who lives on this cube.' : st.seen.size === 7 && fresh ? 'one is still missing.' : ''); }
  return {
    move(p) { const P = S.press, h = P && S.hitNode(p); if (P?.moved && h && !st.leg && bits(h.m ^ st.at) === 1) go(h.m); return false; }, // or draw the way with a finger
    update(dt) { const L = st.leg; if (!L) return; L.f += dt * 1.9; st.step += dt * 15; if (L.f > .5 && !L.did) { L.did = true; st.wear ^= 1 << L.i; g.sound.pop(L.i * 2); } if (L.f >= 1) land(); },
    under(c, t) {
      for (const [a, b, i] of E) { const near = !st.leg && (a === st.at || b === st.at); rope(c, [N[a], N[b]], { color: COLOR[i], w: near ? 14 : 9, seed: a * 3 + i }); }
      for (const n of N) { print(c, blob(n.x, n.y, 47, { seed: n.m + 2, n: 24, amp: .012 }), { fill: st.seen.has(n.m) ? '#ffe3ee' : pal.shade[0], lw: 4.5, off: 0 }); if (n.m === st.at && !st.leg) continue; if (st.seen.has(n.m)) dressed(c, n.x, n.y + 3, 23 * ease.back(clamp((g.t - st.seen.get(n.m)) * 3 + .4)), n.m, t, { seed: 3, mood: 'sleep', color: '#ffc7dd' }); else text(c, '?', n.x, n.y + 2, 36, { color: SOFT, weight: 800 }); }
    },
    over(c, t) { const L = st.leg, f = L ? ease.inOut(clamp(L.f)) : 0, a = N[L?.a ?? st.at], b = N[L?.b ?? st.at], x = lerp(a.x, b.x, f), y = lerp(a.y, b.y, f); dressed(c, x, y - 6, 33, st.wear, t, { seed: 3, mood: 'happy', dir: L ? Math.sign(b.x - a.x) : 0, walking: !!L, step: st.step }); if (L) { const q = 1 - Math.abs(L.f - .5) * 2; if (q > 0) { c.save(); c.translate(x, y - 74 - q * 26); c.scale(1.1, 1.1); c.translate(0, [34, 4, -42][L.i]); thing[L.i](c, 28 * q, t); c.restore(); } } },
    hint() { if (st.leg) return []; const Q = [[st.at]]; for (const w of Q) { const m = w.at(-1); if (!st.seen.has(m)) return [{ from: N[w[0]], to: N[w[1]] }]; if (w.length < 6) for (const i of [0, 1, 2]) if (!w.includes(m ^ 1 << i)) Q.push([...w, m ^ 1 << i]); } return []; },
  };
};

// ── 3. hang it up by a corner
const hung = g => {
  const S = g.newStage({ physics: { home: 46, spring: 0, damp: 4.6 } }), st = { d: 2, top: null, tops: new Set(), rows: [[1], [1, 1]], late: [0, 0], busy: false, sw: 0 }, C = () => g.tall ? { x: 0, y: -g.hh * .3, w: g.hw * .92, h: g.hh * .62 } : { x: -g.hw * .3, y: 0, w: g.hw * .62, h: g.hh * .86 }, HOOK = () => { const c = C(); return { x: c.x, y: c.y - c.h }; };
  const lying = m => { const c = C(), s = Math.min(c.w, c.h) * (st.d > 3 ? .95 : 1.05), p = spots(EASY.map(v => ({ x: v.x * s, y: v.y * s })), st.d)[m]; return { x: c.x + p.x, y: c.y + p.y + c.h * .12 }; }, hanging = m => { const c = C(), R = rows(st.d, st.top), j = bits(m ^ st.top), L = R[j], i = L.indexOf(m), gap = Math.min(c.w * 2 / Math.max(L.length, 2.6), 170); return { x: c.x + (i - (L.length - 1) / 2) * gap, y: c.y - c.h + 26 + j * (c.h * 2 - 60) / st.d }; }, spot = m => st.top === null ? lying(m) : hanging(m);
  const settle = () => S.nodes.forEach(n => { n.hx = n.sx = spot(n.m).x; n.hy = n.sy = spot(n.m).y; });
  function lay(d) { for (const n of [...S.nodes]) S.remove(n); st.d = d; st.top = null; st.tops.clear(); st.busy = false; for (let m = 0; m < 2 ** d; m++) { const p = lying(m); S.node({ ...p, m, spot: () => spot(m), sx: p.x, sy: p.y, r: [0, 40, 38, 34, 26][d], color: pal.hues[m * 7 % 5], seed: m * 3 + 1, note: m % 12, pop: 0 }); } for (const [a, b, i] of edges(d)) S.edge(S.nodes[a], S.nodes[b], { color: COLOR[i], w: d > 3 ? 6 : 9 }); g.sound.pop(d); }
  lay(2); g.say('take a corner and hang it up on the hook.');
  function hang(n) {
    if (st.busy) return; const again = st.tops.has(n.m), second = st.tops.size > 0; st.top = n.m; st.tops.add(n.m); settle(); g.sound.whoosh(.3); st.busy = true; const R = rows(st.d, n.m), word = R.map(r => NUMBER[r.length]).join(', '); R.forEach((L, j) => g.after(.45 + j * .3, () => { g.sound.note(j * 2, .26); L.forEach(m => S.boop(S.nodes[m], .7)); }));
    g.after(.6 + R.length * .3, () => { st.busy = false; const fresh = !st.rows[st.d]; if (fresh) { st.rows[st.d] = R.map(r => r.length); st.late[st.d] = g.t; } const more = st.d === 3 && st.tops.size < 2; if (st.d === 4 && fresh) return g.win({ say: 'one, four, six, four, one. whoever is on top.', words: ['symmetry'] }); if (g.scene.won) return; g.say(again && second ? 'that corner again.' : second ? `another corner, and still ${word}.` : `${word}.`); if (more) g.after(2.2, () => { if (st.tops.size < 2 && !st.busy) g.say('now hang it up by a different corner.'); }); else if (st.d < 4) { st.busy = true; g.after(2.8, () => { lay(st.d + 1); g.say(st.d === 3 ? 'now a cube.' : 'and the one with sixteen.'); }); } });
  }
  const lost = () => { const P = S.press; if (!P?.n) return false; P.n.held = false; S.press = null; settle(); return true; }; // near the hook, putting it down would hang it up
  S.on.drop = n => { if (!st.busy && (dist(n, HOOK()) < 130 || n.y < HOOK().y + 60 || (st.top === null && dist(n, lying(n.m)) > 130))) hang(n); else settle(); }; S.on.keyTap = null; S.on.tap = n => { if (st.top !== n.m) hang(n); };
  return {
    lost,
    under(c, t) {
      const h = HOOK(); rope(c, [{ x: h.x, y: h.y - 240 }, { x: h.x, y: h.y - 26 }], { color: PAPER, w: 7, seed: 3 }); c.lineCap = 'round'; for (const [w, col] of [[15, INK], [7, PAPER]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(h.x, h.y - 8, 18, -TAU / 4, TAU * .42); c.stroke(); }
      if (st.top !== null) rows(st.d, st.top).forEach((L, j) => { const y = hanging(L[0]).y, cc = C(); c.strokeStyle = pal.shade[1]; c.lineWidth = 34; c.beginPath(); c.moveTo(cc.x - cc.w, y); c.lineTo(cc.x + cc.w, y); c.stroke(); });
      const B = g.tall ? { x: 0, y: g.hh * .46, w: 104, h: g.hh * .1 } : { x: g.hw * .66, y: -g.hh * .6, w: 84, h: g.hh * .29 }; for (let d = 0; d < 5; d++) for (let j = 0; j <= d; j++) { const x = B.x + (j - d / 2) * B.w, y = B.y + d * B.h, R = st.rows[d], f = R ? ease.back(clamp((g.t - st.late[d]) * 3 - j * .3)) : 0; print(c, blob(x, y, Math.min(B.w * .46, B.h * .47, 38), { seed: d * 5 + j, n: 18 }), { fill: R ? '#ffe3ee' : pal.shade[0], lw: 3.5, off: 0 }); text(c, R ? R[j] : '?', x, y + 1, R ? 34 * f + .1 : 26, { color: R ? INK : SOFT, weight: 800 }); }
    },
    hint() { if (st.busy) return []; const n = S.nodes.find(n => !st.tops.has(n.m) && n.m === (st.d === 3 && st.tops.size ? 5 : 2 ** st.d - 1)) ?? S.nodes.find(n => !st.tops.has(n.m)); return n && (st.top === null || st.d === 3) ? [{ from: n, to: HOOK() }] : []; },
  };
};

// ── the world
export default {
  pal, scale: [0, 2, 4, 7, 9], root: 53,
  backdrop(c, F, t) { const s = Math.max(F.w, F.h) * .3; c.lineCap = c.lineJoin = 'round'; for (const [x, y, k, d, q] of [[.06, .16, 1, 3, 0], [.96, .9, 1.25, 4, 1]]) { const V = EASY.slice(0, d).map((v, i) => { const a = Math.sin(t * .12 + i * 2 + q) * .2; return { x: (v.x * Math.cos(a) - v.y * Math.sin(a)) * s * k, y: (v.x * Math.sin(a) + v.y * Math.cos(a)) * s * k }; }), P = spots(V); c.strokeStyle = pal.shade[q]; c.lineWidth = s * .09; c.beginPath(); for (const [a, b] of edges(d)) { c.moveTo(F.x + F.w * x + P[a].x, F.y + F.h * y + P[a].y); c.lineTo(F.x + F.w * x + P[b].x, F.y + F.h * y + P[b].y); } c.stroke(); } },
  face(c, t) { little(c, -4, 12, 78, 3, t, { w: 9, edge: 4, r: 11 }); eye(c, -4, 12, 17, { x: Math.sin(t * .7), y: Math.cos(t * .9) }, t % 4.7 < .13 ? 1 : 0); },
  signs: [
    (c, t) => little(c, 0, 8, 78, 4, t, { w: 6, edge: 3.6, r: 8 }),
    (c, t) => { const G = [0, 1, 3, 2, 6, 7, 5, 4], m = G[Math.floor(t / 1.1) % 8]; dressed(c, 0, 2, 44, m, t, { seed: 3, mood: 'happy' }); },
    (c, t) => { const R = rows(3), P = []; R.forEach((L, j) => L.forEach((m, i) => { P[m] = { x: (i - (L.length - 1) / 2) * 50 + Math.sin(t * 1.3) * j * 5, y: -66 + j * 44 }; })); net(c, P, 3, 6, { edge: 3.4 }); for (const p of P) print(c, blob(p.x, p.y, 13, { n: 12 }), { fill: PAPER, lw: 4, off: 0 }); },
  ],
  words: [
    { id: 'cube', say: 'a dot, pulled three times. nobody says you have to stop.', ground: '#7fe7ff', mini(c, t) { const n = Math.floor(t / 1.3) % 5, f = ease.inOut(clamp(t % 1.3 * 1.6)), V = EASY.slice(0, n).map((v, i) => ({ x: v.x * 62 * (i === n - 1 ? f : 1), y: v.y * 62 * (i === n - 1 ? f : 1) })), P = spots(V).map(p => ({ x: p.x, y: p.y + 8 })); net(c, P, n, 6, { edge: 3 }); for (const p of P) print(c, blob(p.x, p.y, n > 3 ? 6 : 8, { n: 10 }), { fill: PAPER, lw: 3.4, off: 0 }); } },
    { id: 'bit', say: 'one yes or no. everything a computer knows is made of these.', ground: '#ffd400', mini(c, t) { for (let i = 0; i < 4; i++) { const on = Math.floor(t * 1.4) >> i & 1, x = (1.5 - i) * 34; print(c, blob(x, 0, 14, { seed: i + 1, n: 16 }), { fill: on ? '#d9367d' : PAPER, lw: 4, off: 0 }); eye(c, x, 0, 6.5, { x: 0, y: 0 }, on ? 0 : 1, '#fff'); } } },
    { id: 'symmetry', say: 'it looks the same from every corner.', ground: '#b7f06b', mini(c, t) { const a = ease.inOut(clamp(t % 1.6 * 1.4)) * TAU / 5 + Math.floor(t / 1.6) * TAU / 5, P = Array.from({ length: 5 }, (_, i) => ({ x: Math.cos(a + i * TAU / 5) * 52, y: Math.sin(a + i * TAU / 5) * 52 })); P.forEach((p, i) => { rope(c, [p, P[(i + 1) % 5]], { w: 7, seed: i }); rope(c, [p, P[(i + 2) % 5]], { w: 4, seed: i, color: '#ff7a3d' }); }); P.forEach((p, i) => critter(c, { ...p, r: 14, color: pal.hues[i], seed: i + 2, shape: 'dot' }, t)); } },
  ],
  rooms: [pulled, changing, hung],
};
