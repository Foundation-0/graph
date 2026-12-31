// Degree: how many hands you are holding. And the first theorem of graph theory, which is about hands.
import { TAU, clamp, dist, ease, hash, lerp } from '../util.js';
import { INK, PAPER, blob, boil, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';
import { Arms, clasp, fill, glove } from './hands-arms.js';

const pal = { ground: '#ff5fa2', shade: ['#ff4f98', '#ff72ae', '#fa5499'], hues: ['#ffd400', '#3f52ff', '#fffdf6', '#19cfa5', '#ff7a3d'] };
export const SKIN = ['#ffd400', '#5b86ff', '#19cfa5', '#fffdf6', '#a56bff', '#ff7a3d', '#7ed9ff', '#c6f135'];
const centre = id => { const b = document.getElementById(id).getBoundingClientRect(); return { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; };

// A room where everybody has a fixed number of hands. Tells you when all are held, or when nothing more can be.
export function party(g, S, A, { onFull, onStuck } = {}) {
  const st = { stuck: 0 }, need = () => S.nodes.map(n => A.free(n).length), has = () => S.graph().edges;
  st.look = () => { S.nodes.forEach(n => { if (n.mood !== 'wow') n.mood = A.free(n).length || !A.of(n).length ? 'calm' : 'happy'; }); };
  st.can = () => { const d = need(), N = S.nodes; return G.pairs(N.length).filter(([a, b]) => d[a] && d[b] && !S.linked(N[a], N[b])); };
  S.on.change = () => { st.look(); if (A.shut) return; if (!A.idle) return onFull?.(); if (!st.can().length) { st.stuck++; onStuck?.(st.stuck, A.idle); } };
  st.hint = bell => {
    const d = need(), E = has(), N = S.nodes, go = fill(d, E); if (go?.length) return go.slice(0, 2).map(([a, b]) => ({ from: N[a], to: N[b] }));
    if (bell) { const c = st.can()[0]; return c ? [{ from: N[c[0]], to: N[c[1]] }] : [{ from: g.unit(centre('b-nope')) }]; }
    for (let i = 0; i < E.length; i++) { const q = d.slice(); q[E[i][0]]++; q[E[i][1]]++; if (fill(q, E.filter((_, j) => j !== i))) return [{ from: () => S.at(S.edges[i], .5) }]; } // let go of this one
    return S.edges.length ? [{ from: () => S.at(S.edges[0], .5) }] : [];
  };
  return st;
}
export const hooks = (A, o = {}) => ({ ...o, update(dt) { A.update(dt); o.update?.(dt); }, under(c, t) { o.under?.(c, t); A.under(c); }, over(c, t) { A.over(c); o.over?.(c, t); } });
// Bellies show how many hands are held.
export const count = (g, S) => S.nodes.forEach((n, i) => g.after(.25 + i * .13, () => { n.glyph = S.degree(n); S.boop(n, 1.5); g.sound.note(n.glyph * 2, .25); }));

// The proof. Every glove leaves its arm and lines up in twos; somebody is left over. st.row describes what is drawn.
async function parade(g, S, A, st, { quick = 1, y = 0, line } = {}) {
  A.shut = true; for (const e of [...S.edges]) A.letGo(e, true); S.nodes.forEach(n => { n.mood = 'wow'; }); A.calm = true; await g.wait(.45);
  const H = A.all.filter(h => !h.gone), m = Math.ceil(H.length / 2), W = g.hw * 2 - 40, per = W / m > 62 ? m : Math.ceil(m / 2), rows = Math.ceil(m / per), gap = Math.min(96, W / per), size = Math.min(1.5, gap / 56), row = st.row = { m: [], n: H.length, size }, band = (rows - 1) * 95 + 75 * size + 84; // the crowd steps back to make room
  S.nodes.forEach(n => { if (Math.abs(n.hy - y) < band) g.tween(n, { hy: clamp(y + (n.hy < y ? -1 : 1) * band, 58 - g.hh, g.hh - 58) }, .5); });
  H.forEach((h, i) => { const k = i >> 1, r = Math.floor(k / per), inRow = Math.min(per, m - r * per), top = i % 2 === 0, x = (k % per - (inRow - 1) / 2) * gap, cy = y + (r - (rows - 1) / 2) * 190; g.after(i * .05 * quick, () => { h.loose = size; h.at = { x, y: cy + (top ? -46 : 46) * size }; h.turn = top ? TAU / 4 : -TAU / 4; h.flip = 1; g.sound.pop(i % 9); }); if (top) row.m[k] = { x, y: cy, h, on: 0 }; else row.m[k].o = h; });
  await g.wait(H.length * .05 * quick + .9); if (line) g.say(line);
  for (const [i, p] of row.m.entries()) {
    if (!p.o) { p.h.lone = true; p.h.at.y = p.y; p.h.turn = -TAU / 4; g.sound.no(); g.sparks(p.x, p.y, 5, [PAPER]); break; }
    p.h.at.y = p.y - 13 * size; p.o.at.y = p.y + 13 * size; g.after(.12, () => { p.on = 1; p.h.away = p.o.away = true; g.sound.note(i + 1, .3); g.sound.noise(.04, 1800, .3); g.sparks(p.x, p.y, 5); g.tween(p, { sq: 1 }, .3); }); await g.wait(.42 * quick);
  }
  S.nodes.forEach(n => { n.mood = 'sad'; });
}
const paradeOver = (c, st) => st.row?.m.forEach((p, i) => { const z = st.row.size, up = p.y - 58 * z, f = clamp(z, .9, 1.2);
  if (p.on) { const q = 1 + .35 * Math.sin((p.sq ?? 0) * Math.PI); for (const [k, h] of [[-1, p.h], [1, p.o]]) rope(c, [{ x: p.x, y: p.y + k * 30 * z }, { x: p.x, y: p.y + k * 40 * z }], { color: h.n.color, w: 11 * z, edge: 3.4, cap: 'butt' }); clasp(c, p.x, p.y, TAU / 4 - .001, z * q * .95); text(c, 2 * i + 2, p.x, up, 27 * f, { color: PAPER, weight: 800, outline: INK }); }
  else if (p.h.lone) text(c, st.row.n, p.x, up, 36 * f, { color: '#ffd400', weight: 800, outline: INK }); });

// Clones. What you look like depends only on how many friends you have.
const LOOK = [{ color: '#fffdf6', shape: 'egg', seed: 359 }, { color: '#ffd400', shape: 'square', seed: 33 }, { color: '#19cfa5', shape: 'tri', seed: 209 }, { color: '#5b86ff', shape: 'flower', seed: 380 }, { color: '#a56bff', shape: 'gem', seed: 144 }];

function hugeHand(c, x, y, s, a, color) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.strokeStyle = color; c.lineCap = 'round'; for (const [p, q, r, z, w] of [[4, -7, 21, -17, 9], [6, 0, 28, -3, 9.5], [4, 7, 23, 13, 9], [-4, -6, 0, -25, 9], [-5, 0, 3, 0, 21], [-60, 4, -8, 0, 15]]) { c.lineWidth = w; c.beginPath(); c.moveTo(p, q); c.lineTo(r, z); c.stroke(); } c.restore(); }

export default {
  pal, scale: [0, 2, 4, 5, 7, 9], root: 48,
  backdrop(ctx, F, t) { // two enormous hands that have not found each other yet
    const R = Math.min(F.w, F.h) / 62; hugeHand(ctx, F.x + F.w * .16, F.y + F.h * .74, R * 1.25, -.62 + Math.sin(t * .4) * .06, '#ff72ae'); hugeHand(ctx, F.x + F.w * .88, F.y + F.h * .2, R, 2.5 + Math.sin(t * .33 + 2) * .07, '#ff4f98');
  },
  face(ctx, t) { // an open hand, looking at you
    ctx.save(); ctx.translate(0, 18); ctx.rotate(-TAU / 4 + Math.sin(t * 2.4) * .14); rope(ctx, [{ x: -80, y: 0 }, { x: -44, y: 0 }], { color: '#ffd400', w: 24, edge: 5 }); glove(ctx, 0, 0, 0, 2.5); ctx.restore(); ctx.save(); ctx.translate(0, 18); ctx.rotate(Math.sin(t * 2.4) * .14); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(0, 0, 23, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 21, t % 3.4 < .14 ? 2 : 14, 0, 0, TAU); ctx.stroke(); if (t % 3.4 > .14) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(Math.sin(t * .9) * 8, 1, 9, 0, TAU); ctx.fill(); } ctx.restore();
  },
  gift(ctx, r, t, feet, busy) { for (const k of busy ? [-1] : [-1, 1]) { const w = Math.sin(t * 3 + k) * .12, x = k * r * 1.78, y = r * (-.28 + w), P = [{ x: k * r * .7, y: r * .12 }, { x: k * r * 1.5, y: r * .52 }, { x, y: y + r * .3 }]; rope(ctx, P, { color: INK, w: r * .2, edge: r * .11, line: PAPER, amp: r * .015 }); glove(ctx, x, y, -TAU / 4 + k * (.25 + w * 1.6), r / 52, { flip: k }); } }, // somebody to hold
  words: [
    { id: 'degree', say: 'how many lines a dot is holding.', ground: '#3f6bff', mini(c, t) { const k = Math.floor(t * 1.1) % 6, n = 1 + k; for (let i = 0; i < n; i++) { const a = -TAU / 4 + (i - (n - 1) / 2) * Math.min(1.1, TAU / n), f = i === n - 1 ? ease.back(clamp(t * 1.1 % 1 * 3)) : 1, R = 28 + 28 * f; rope(c, [{ x: 0, y: 8 }, { x: Math.cos(a + .2) * R * .6, y: 8 + Math.sin(a + .2) * R * .6 }, { x: Math.cos(a) * R * .88, y: 8 + Math.sin(a) * R * .88 }], { color: '#ffd400', w: 6, edge: 2.6 }); glove(c, Math.cos(a) * R, 8 + Math.sin(a) * R, a + Math.sin(t * 6 + i) * .2, .62); } critter(c, { x: 0, y: 8, r: 25, color: '#ffd400', seed: 72, glyph: n }, t); } },
    { id: 'handshake', say: 'count every hand that is held. always even.', ground: '#ffd400', mini(c, t) { const f = clamp((t % 2.6) * 2.4), s = Math.abs(Math.sin(t * 7)) * (f === 1 ? 6 : 0), q = 1 - ease.out(f); for (const k of [-1, 1]) { rope(c, [{ x: k * 62, y: 14 }, { x: k * 40, y: 20 - s }, { x: k * (18 + q * 26), y: 2 - s }], { color: k < 0 ? '#19cfa5' : '#ff5fa2', w: 13, edge: 4 }); if (f < 1) glove(c, k * (14 + q * 28), -s, k < 0 ? 0 : Math.PI, 1, { pose: 'grab', flip: -k }); } if (f === 1) { clasp(c, 0, -s, 0, 1.25); text(c, '2', 0, -46, 30, { weight: 800 }); } } },
    { id: 'pigeonhole', word: 'pigeon hole', say: 'more pigeons than holes? somebody has to share.', ground: '#19cfa5', mini(c, t) { const B = i => ({ x: -26 + (i % 2) * 52, y: -14 + (i >> 1) * 48 }), q = t % 5; for (let i = 0; i < 4; i++) { const b = B(i); print(c, new Path2D(`M${b.x - 23} ${b.y + 20}V${b.y - 6}A23 20 0 0 1 ${b.x + 23} ${b.y - 6}V${b.y + 20}Z`), { fill: '#6b4a3a', lw: 3.5, off: 0 }); } for (let i = 0; i < 5; i++) { const f = ease.inOut(clamp(q * 1.6 - i * .6)); if (f <= 0) continue; const b = B(i % 4), x = lerp(i % 2 ? 80 : -80, b.x + (i === 4 ? 10 : q > 3 && i === 0 ? -9 : 0), f), y = lerp(-70, b.y + 5, f) - Math.sin(f * Math.PI) * 14, w = f < 1 ? Math.sin(t * 30) : 0; print(c, blob(x, y, 12, { n: 10, seed: i, sx: 1.15 }), { fill: i === 4 ? '#ff5fa2' : '#cfd6ff', lw: 3, off: 1 }); print(c, blob(x, y - 11, 7.5, { n: 9, seed: i }), { fill: i === 4 ? '#ff5fa2' : '#cfd6ff', lw: 3, off: 0 }); c.fillStyle = INK; c.beginPath(); c.arc(x + 2, y - 12, 1.8, 0, TAU); c.fill(); print(c, new Path2D(`M${x + 6} ${y - 13}l8 3l-8 2z`), { fill: '#ffd400', lw: 2, off: 0 }); if (w) { c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x - 20, y - w * 13); c.stroke(); } } } },
    { id: 'regular', say: 'everybody holding equally many hands.', ground: '#8a4be8', mini(c, t) { const M = [G.make.cycle(5), G.make.complete(4), G.make.petersen(), G.make.octahedron()][Math.floor(t / 2.2) % 4], P = M.pos.map(([x, y]) => { const a = t * .5, X = x * 54, Y = y * 54; return { x: X * Math.cos(a) - Y * Math.sin(a), y: X * Math.sin(a) + Y * Math.cos(a) }; }); M.edges.forEach(([a, b], i) => rope(c, [P[a], P[b]], { color: '#19cfa5', w: 5, edge: 2.4, seed: i })); P.forEach((p, i) => critter(c, { ...p, y: p.y - Math.abs(Math.sin(t * 5 + i)) * 5, r: M.n > 6 ? 10 : 13, color: '#ffd400', seed: 12, mood: 'happy' }, t)); } },
  ],
  bells: 3,
  rooms: [
    g => { // hello, hand
      const S = g.newStage({ r: g.tall ? 56 : 48 }), A = new Arms(g, S), at = [[-.34, -.42], [.62, -.2], [.12, .66], [g.tall ? -.64 : -.8, .52]], N = [S.node({ u: -.42, v: 0, color: SKIN[0], seed: 72 }), S.node({ u: .42, v: 0, color: SKIN[1], seed: 80 })]; let act = 0; g.say('two empty hands.'); A.grow(N[0], 1, .3); A.grow(N[1], 1, .5);
      const st = party(g, S, A, { onFull() {
        if (act === 1) return; if (act === 2) { count(g, S); return g.win({ say: 'every hand held.', words: ['degree'] }); }
        act = 1; g.sound.win(); N.forEach(n => S.hop(n)); g.say('there.');
        g.after(1.2, () => { act = 2; g.say('more friends. more hands.'); for (const [i, c, s] of [[2, 2, 370], [3, 3, 9]]) { const p = g.place(...at[i]); N.push(S.node({ u: at[i][0], v: at[i][1], color: SKIN[c], seed: s })); N[i].y = -g.hh; N[i].x = p.x; g.sound.whoosh(.3); } N.forEach((n, i) => { const p = g.place(...at[i]); n.hx = p.x; n.hy = p.y; }); S.edges.forEach(e => { e.rest = dist({ x: e.a.hx, y: e.a.hy }, { x: e.b.hx, y: e.b.hy }); }); A.grow(N[0], 2, .5); A.grow(N[1], 1, .7); A.grow(N[2], 2, .9); A.grow(N[3], 1, 1.1); st.look(); });
      }, onStuck(k) { g.say(k === 1 ? 'nobody left to hold. tap a grip to let go.' : 'who has the most hands? start there.'); } });
      g.ghost([{ from: N[0], to: N[1] }]); return hooks(A, { hint: () => act === 1 ? [] : st.hint() });
    },
    g => { // two very needy ones
      const W = [5, 5, 3, 3, 2, 2, 2], P = g.tall ? [[-.12, -.3], [.14, .2], [-.84, -.68], [.86, -.56], [.1, -.92], [-.72, .7], [.6, .86]] : [[-.3, -.02], [.32, .06], [-.86, -.62], [.88, -.5], [.02, -.9], [-.72, .74], [.62, .84]], S = g.newStage({ r: 40 }), big = g.tall ? 1.15 : 1, A = new Arms(g, S, { len: 30 }), N = P.map(([u, v], i) => S.node({ u, v, r: (i < 2 ? 56 : 40) * big, color: SKIN[[5, 4, 0, 1, 3, 2, 6][i]], seed: [375, 144, 72, 80, 9, 370, 380][i] })); N.forEach((n, i) => A.grow(n, W[i], .2 + i * .1));
      g.say('some want more than others. fill every hand.');
      const st = party(g, S, A, { onFull() { count(g, S); g.win({ say: 'eleven grips. twenty-two hands.' }); }, onStuck(k, left) { g.say(['left hanging. tap a grip to let go.', 'the greedy ones first, maybe.', 'the greedy ones need almost everybody.'][Math.min(2, k - 1)]); } });
      return hooks(A, { hint: () => st.hint(), nope: { truth: false, tease: 'it can be done. feed the greedy ones first.' } });
    },
    g => { // eleven hands
      const W = [3, 3, 2, 2, 1], S = g.newStage({ r: g.tall ? 54 : 48 }), A = new Arms(g, S), P = [[-.05, -.86], [g.tall ? .66 : .84, -.3], [.6, .8], [-.62, .8], [g.tall ? -.62 : -.86, -.28]], N = P.map(([u, v], i) => S.node({ u, v, color: SKIN[[1, 0, 6, 2, 4][i]], seed: [66, 12, 25, 41, 57][i] })), show = {}; N.forEach((n, i) => A.grow(n, W[i], .2 + i * .1)); g.say('same again. fill every hand.');
      const st = party(g, S, A, { onStuck(k, left) { A.all.forEach(h => { h.lone = !h.e; }); g.say(left > 1 ? 'left hanging. let go, try another way.' : ['so close. one hand left.', 'one hand left. again?', 'always one.', 'if you think it cannot be done, ring the bell.'][Math.min(3, k - 1)]); } }), ch = S.on.change; S.on.change = () => { A.all.forEach(h => { h.lone = false; }); ch(); };
      return hooks(A, { hint: () => st.hint(true), over: c => paradeOver(c, show), nope: { truth: true, after: { say: 'every line has two ends. hands only come in twos.', words: ['handshake'] }, async proof() {
        g.say('every grip takes two hands.'); for (const e of [...S.edges]) { S.pluck(e, 1.6); S.boop(e.a); S.boop(e.b); await g.wait(.22); } await g.wait(1);
        await parade(g, S, A, show, { line: 'so count them in twos.', y: g.tall ? 0 : 20 }); await g.wait(.7); g.say('eleven. somebody waves at nobody.'); await g.wait(3);
      } } });
    },
    g => { // five clones, five different lives
      const S = g.newStage({ r: g.tall ? 56 : 48 }), A = new Arms(g, S, { open: true, len: 26 }), N = G.make.cycle(5).pos.map(([u, v]) => S.node({ u: u * .82, v: v * .86, ...LOOK[0] })), pr = { a: 0, sit: [], gone: -1 }; g.say('make everyone different.');
      const dress = () => { const d = N.map(n => S.degree(n)); N.forEach((n, i) => { if (n.d !== d[i]) { n.d = d[i]; Object.assign(n, LOOK[d[i]]); n.glyph = d[i]; S.boop(n, 1.8); g.sound.note(d[i] * 2, .22); g.sparks(n.x, n.y, 4, [LOOK[d[i]].color]); } n.mood = d.filter(x => x === d[i]).length > 1 ? (d[i] ? 'calm' : 'sleep') : 'happy'; }); return new Set(d).size; }; dress(); let best = 1;
      S.on.change = () => { const k = dress(); if (k > best) { best = k; if (k === 3) g.say('you look like how many you hold.'); if (k === 4) g.say('four kinds! one pair of twins to go.'); } else if (k === 4 && ++best > 7) g.say('stubborn twins. can it be done at all?'); }; g.ghost([{ from: N[0], to: N[1] }]);
      const stool = i => ({ x: (i - 2) * Math.min(165, g.hw / 2.55), y: g.hh * (g.tall ? .66 : .62) });
      return hooks(A, {
        hint() { // head for the half-way staircase: 0 1 2 2 3 (or any four kinds), then the bell
          if (new Set(N.map(n => S.degree(n))).size >= 4) return [{ from: g.unit(centre('b-nope')) }]; const want = [[0, 1], [0, 2], [0, 3], [1, 2]], miss = want.find(([a, b]) => !S.linked(N[a], N[b])), extra = S.edges.find(e => !want.some(([a, b]) => (e.a === N[a] && e.b === N[b]) || (e.b === N[a] && e.a === N[b]))); return extra ? [{ from: () => S.at(extra, .5) }] : miss ? [{ from: N[miss[0]], to: N[miss[1]] }] : []; },
        over(c, t) { if (!pr.a) return; for (let i = 0; i < 5; i++) { const f = ease.back(clamp(pr.a * 5 - i)); if (f <= 0) continue; const p = stool(i), out = pr.gone === i ? Math.max(0, pr.fall) : 0; c.save(); c.translate(p.x, p.y + 38 + out * 130); c.rotate(out * 1.3); c.scale(f, f); c.globalAlpha = 1 - out; for (const k of [-1, 1]) rope(c, [{ x: k * 20, y: 0 }, { x: k * 33, y: 50 }], { color: '#8d2f60', w: 8, edge: 3.5 }); print(c, blob(0, 0, 50, { sy: .34, n: 16, seed: i }), { fill: LOOK[i].color, lw: 4, off: 2 }); text(c, i, 0, 32, 36, { color: PAPER, outline: INK, weight: 800 }); c.restore(); }
          for (const s of pr.sit) critter(c, { ...LOOK[s.d], ...s, y: s.y - s.up, r: 36, mood: s.mood ?? 'calm' }, t); },
        nope: { truth: true, after: { say: 'at every party, two people have equally many friends there.', words: ['pigeonhole'] }, async proof() {
          A.shut = true; for (const e of [...S.edges]) A.letGo(e, true); dress(); const m = Math.min(g.hw, g.hh) * (g.tall ? .66 : .46), cy = g.hh * (g.tall ? -.32 : -.4); N.forEach((n, i) => { const [x, y] = G.make.cycle(5).pos[i]; g.tween(n, { hx: x * m, hy: cy + y * m, r: g.tall ? 48 : 38 }, .7); });
          g.say('five dots. how many friends can a dot have?'); g.tween(pr, { a: 1.2 }, 1.2, ease.linear); for (let i = 0; i < 5; i++) g.after(.25 + i * .22, () => g.sound.note(i * 2, .3)); await g.wait(2.9);
          const sit = (d, k = 0) => { const p = stool(d), s = { d, x: p.x + k, y: p.y, up: 420, seed: LOOK[d].seed }; pr.sit.push(s); g.sound.whoosh(.2); return g.tween(s, { up: 0 }, .45, ease.in).then(() => g.sound.pop(d)); };
          g.say('number four holds everyone.'); sit(4); for (let i = 1; i < 5; i++) { A.shut = false; const e = S.edge(N[0], N[i]); A.hold(e); A.shut = true; S.pluck(e); dress(); await g.wait(.28); } await g.wait(1.4);
          g.say('number zero holds no one.'); await sit(0); await g.wait(.9); g.say('but number four is holding everyone!'); pr.sit.forEach(s => { s.mood = 'grr'; }); for (let k = 0; k < 4; k++) { const n = N[1 + k]; S.shake(n); Object.assign(n, LOOK[0], { glyph: 0, mood: 'wow' }); g.after(.3, () => { Object.assign(n, LOOK[1], { glyph: 1, mood: 'dizzy' }); S.boop(n, 1.6); }); S.pluck(S.edges[k], 2); g.sound.no(); await g.wait(.42); } await g.wait(1);
          g.say('they can never be at the same party.'); // one of the two has to go; it does not matter which
          const [four, z] = [4, 0].map(d => pr.sit.find(s => s.d === d)), out = s => { pr.gone = s.d; pr.fall = 0; s.mood = 'wow'; g.sound.sweep(700, 90, .7, .2, 'triangle'); g.tween(s, { up: -260 }, .8, ease.in); return g.tween(pr, { fall: 1 }, .8, ease.in); };
          await out(four); z.mood = 'happy'; await g.wait(.5); g.sound.boing(); z.mood = 'grr'; four.mood = 'grr'; g.tween(four, { up: 0 }, .35, ease.back); await g.tween(pr, { fall: 0 }, .35, ease.back); await g.wait(.3); await out(z); four.mood = 'happy'; await g.wait(.9);
          g.say('four stools. five dots.'); pr.sit = pr.sit.filter(s => s !== z); for (const d of [1, 2, 3]) { sit(d); await g.wait(.2); } await g.wait(.7); const s4 = pr.sit.find(s => s.d === 2); g.tween(s4, { x: s4.x - 25 }, .3); await sit(2, 25); pr.sit.filter(s => s.d === 2).forEach(s => { s.mood = 'wow'; }); g.sound.boing(); await g.wait(2.2);
        } },
      });
    },
    g => { // the last dance
      const S = g.newStage({ r: g.tall ? 50 : 46 }), A = new Arms(g, S, { len: 30 }), show = {}, floor = { on: 0, beat: 0 }, guest = (u, v, i) => S.node({ u, v, color: SKIN[i % 8], seed: [12, 20, 41, 9, 57, 31, 66, 25, 4, 33, 71, 83, 5, 18, 90, 102, 44, 61, 77, 38][i] }); let act = 0, spin = 0, step = 0;
      const N = S.nodes; G.make.cycle(6).pos.forEach(([u, v], i) => A.grow(guest(u * .8, v * .84, i), 3, .2 + i * .12)); g.say('three hands each. nobody may be left out.');
      const dance = (n = N.length) => { const len = clamp(Math.sqrt(g.hw * g.hh * 4 / n) * .66, 90, 250); S.phys = { home: 0, spring: 9, len, repel: 5 * len ** 3, centre: 0, damp: 4, fall: 0 }; g.tween(floor, { on: 1 }, .6); spin = 1; A.calm = false; N.forEach(m => { m.mood = 'happy'; }); };
      const halt = () => { spin = 0; g.tween(floor, { on: 0 }, .3); S.phys = { home: 0, spring: 0, repel: 0, centre: 0, damp: 8, fall: 0 }; };
      const come = (i, p) => { const n = guest(0, 0, i); n.x = p.x; n.y = p.y; n.hx = p.x; n.hy = p.y; n.r = N[0].r; n.pop = 0; A.grow(n, 3, .25); return n; };
      const door = k => ({ x: (k % 2 ? 1 : -1) * g.hw * .9, y: -g.hh * .85 });
      const st = party(g, S, A, { onFull() { if (act) return; act = 1; g.say('everybody holds three. dance!'); g.sound.win(); g.party(); dance();
        g.after(4.2, async () => { halt(); g.sound.sweep(900, 60, .5, .3, 'sawtooth'); g.say(''); await g.wait(.8); g.sound.noise(.05, 300, .5); await g.wait(.25); g.sound.noise(.05, 300, .5); await g.wait(.5); const n = come(6, { x: g.hw * .1, y: -g.hh * .1 }); N.forEach(m => { m.mood = m === n ? 'calm' : 'wow'; }); g.sound.pop(7); G.make.cycle(7).pos.forEach(([u, v], i) => { const p = g.place(u * .84, v * .86), order = [n, ...[...N].filter(m => m !== n).sort((a, b) => ((Math.atan2(a.y, a.x) + TAU / 4 + TAU * 2) % TAU) - ((Math.atan2(b.y, b.x) + TAU / 4 + TAU * 2) % TAU))]; order[i].tx = p.x; order[i].ty = p.y; }); N.forEach(m => { m.hx = m.x; m.hy = m.y; g.tween(m, { x: m.tx, y: m.ty, hx: m.tx, hy: m.ty }, .7); }); await g.wait(.8); S.phys = { home: 55, spring: 0, repel: 0, centre: 0, damp: 7, fall: 0 }; S.edges.forEach(e => { e.curve = A.around(e); }); act = 2; S.on.change(); g.say('a latecomer! with three hands. let them in.'); }); },
      onStuck(k, left) { if (act === 0) g.say(k === 1 ? 'left hanging. tap a grip to let go.' : 'let go of one. try another.'); else if (act === 2 && k > 1) g.say(left === 1 ? 'one hand left. where have you seen that?' : 'left hanging. let go, try another way.'); } });
      const cutIn = async (a, b) => { // two newcomers hold each other, and each steps between a couple
        const E = S.edges.filter(e => e.a !== a && e.b !== a && e.a !== b && e.b !== b), e = E[Math.floor(hash(N.length, 1) * .5 * E.length + E.length / 2) % E.length], f = E.find(x => x !== e && ![x.a, x.b].some(v => v === e.a || v === e.b)) ?? E.find(x => x !== e), join = (x, y) => { const q = S.edge(x, y); A.hold(q); S.pluck(q); };
        const [p, q, r, s] = [e.a, e.b, f.a, f.b]; A.letGo(e, true); A.letGo(f, true); join(a, b); await g.wait(.12); join(a, p); join(a, q); await g.wait(.12); join(b, r); join(b, s); };
      return hooks(A, {
        hint: () => act === 1 ? [] : st.hint(act === 2),
        under(c, t) { if (floor.on < .01) return; const F = g.full, q = 118, k = floor.beat | 0; c.globalAlpha = floor.on; const nx = Math.ceil(F.w / q) + 1, ny = Math.ceil(F.h / q) + 1; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const v = hash(i, j, k); if (v < .1) continue; c.fillStyle = v > .82 ? '#ff93c1' : v > .5 ? '#ff72ae' : '#ff4f98'; c.fillRect(F.x + i * q + 3, F.y + j * q + 3, q - 6, q - 6); } c.globalAlpha = 1; },
        over: c => paradeOver(c, show),
        update(dt) { if (!spin) return; const was = floor.beat | 0; floor.beat += dt * 2.6; for (const n of N) { const L = Math.hypot(n.x, n.y) || 1; n.vx -= n.x * 3 * Math.min(1, (g.hh / g.hw) ** 1.6) * dt; n.vy -= n.y * 3 * Math.min(1, (g.hw / g.hh) ** 1.6) * dt; n.vx += -n.y / L * 170 * dt * spin * clamp(L / 120); n.vy += n.x / L * 170 * dt * spin * clamp(L / 120); }
          if ((floor.beat | 0) !== was) { step = floor.beat | 0; N.forEach((n, i) => { if (i % 2 === step % 2) S.hop(n, 230); }); g.sound.note([0, 3, 4, 3, 5, 4, 3, 1][step % 8], .2, 0, .3); if (step % 2) g.sound.noise(.03, 5000, .1); else g.sound.sweep(120, 50, .1, .25); } },
        nope: { get truth() { return act > 0; }, tease: 'eighteen hands. that is even. keep trying.', after: { say: 'three hands each? then guests must come in pairs.', words: ['regular'] }, async proof() {
          while (act < 2) await g.wait(.2); act = 3; const keep = []; g.say('seven guests, three hands each. twenty-one.'); await g.wait(1.6); await parade(g, S, A, show, { quick: .42 }); await g.wait(.4); g.say('odd. somebody is always left over.'); await g.wait(2.2);
          g.say('unless...'); g.sound.noise(.05, 300, .5); await g.wait(.25); g.sound.noise(.05, 300, .5); await g.wait(.9); show.row = null; A.all.forEach(h => { h.at = null; h.loose = h.lone = h.away = false; h.turn = undefined; }); const b = come(7, { x: 0, y: 0 }); g.sound.pop(8); g.sparks(0, 0, 20); N.forEach(n => { n.mood = 'wow'; }); g.say('another latecomer!'); await g.wait(1.2);
          const R = [...N].sort((p, q) => Math.atan2(p.y, p.x + 1) - Math.atan2(q.y, q.x + 1)); for (const [x, y] of [...R.map((_, i) => [i, (i + 1) % 8]), [0, 4], [1, 5], [2, 6], [3, 7]]) { const e = S.edge(R[x], R[y]); A.hold(e); S.pluck(e, 1); await g.wait(.09); } g.sound.win(); g.say('twenty-four. dance!'); dance(8); await g.wait(2.6);
          g.say('and two more. and two more. and'); for (let i = 8; i < (g.tall ? 18 : 20); i += 2) { const r = clamp(170 / Math.sqrt(i + 2), 34, 46); N.forEach(n => { g.tween(n, { r }, .4); }); const x = come(i, door(0)), y = come(i + 1, door(1)); x.mood = y.mood = 'happy'; await g.wait(.45); await cutIn(x, y); dance(N.length); await g.wait(.5); }
          await g.wait(1.2);
        } },
      });
    },
  ],
};
