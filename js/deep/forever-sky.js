// Everything is in there. The endless crowd holds a copy of every graph there is, with the right lines and no wrong ones: go through the dots one by one,
// and for each ask for somebody who knows these and not those. Somebody always comes (room four), so nothing one can draw is missing.
// The stars stand where they stand and know whom they know. Nothing below is moved or added to please the player; forever-maths.js really looks.
import { TAU, clamp, ease, hash, lerp } from '../util.js';
import { blob, text } from '../ink.js';
import { hero } from '../critter.js';
import { spell } from '../letters.js';
import * as G from '../graph.js';
import { ATLAS, LINKS } from '../worlds/index.js';
import { burst, gouge, hatch, relief } from './cut.js';
import { BONE, BRASS, COAL, DUSK, HAZE, NIGHT, ROSE, STEEL, digits, twinkle } from './forever-cut.js';
import { hunt, same, sky } from './forever-maths.js';

const C = 48, LEAST = 4, MOST = 9, S = sky(1964, C), DEEPER = sky(1963, 6), TINT = [BRASS, ROSE, '#7f9bff', '#3fcfae', BONE];
const word = w => { const L = spell(w, 1), m = Math.max(L.w, L.h) / 1.8; return { n: L.dots.length, edges: L.lines, pos: L.dots.map(d => [d.x / m, d.y / m]) }; };
const GAME = { n: ATLAS.length, edges: LINKS.map(l => l.map(x => ATLAS.findIndex(a => a.id === x))), pos: ATLAS.map(a => a.at) };
const tree = { n: 15, edges: Array.from({ length: 14 }, (_, i) => [i + 1, i >> 1]), pos: Array.from({ length: 15 }, (_, i) => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d; return [((k + .5) / 2 ** d - .5) * 1.9, d * .6 - .9]; }) };
const LIB = [G.make.petersen(), word('hi'), tree, G.make.cube(), word('you'), G.make.complete(6), word('me'), G.make.grid(4, 3), G.make.octahedron(), G.make.dodecahedron(), G.make.cycle(9)]; // letters are graphs too, so every word is in there

// What goes by at the end is looked up beforehand, a bit in every frame, while somebody is still drawing. NO: how far down the crowd one had to go for the last dot of it.
const NO = new Map(), asked = []; const look4 = D => { if (!asked.some(a => a.D === D)) asked.push({ D, h: hunt(DEEPER, D, D.pos.map(([u, v]) => ({ u: clamp(u * .4 + .5, 0, .99), v: clamp(v * .4 + .5, 0, .99) }))) }); };
const ahead = () => { const a = asked.find(a => !NO.has(a.D)); if (!a) return; const r = a.h(5000); if (r && same(DEEPER.knows, a.D, r)) NO.set(a.D, Math.max(...r)); };
[GAME, ...LIB].forEach(look4);

export function everything(g) {
  const st = { round: 0, phase: 'draw', found: [], zoom: 0, z: 0, items: [], next: 0, due: 0, big: 0, eye: 0, late: 0, ask: 0, nums: 0, mine: [] };
  const side = () => Math.max(g.full.w, g.full.h), toSky = p => ({ u: (p.x - g.full.x - g.full.w / 2) / side() + .5, v: (p.y - g.full.y - g.full.h / 2) / side() + .5 }), toHere = q => ({ x: (q.u - .5) * side() + g.full.x + g.full.w / 2, y: (q.v - .5) * side() + g.full.y + g.full.h / 2 });
  const hill = () => g.hh * (g.tall ? .8 : .76), glass = () => ({ x: -g.hw * (g.tall ? .55 : .5), y: hill() - 34 });
  let B; const board = () => {
    B = g.newStage({ link: true, birth: true, physics: 'free', r: 27 }); const n = B.node({ u: 0, v: g.tall ? -.3 : -.2, color: TINT[st.round * 2 % 5] }); st.phase = 'draw';
    B.on.birth = (a, q) => { if (q.y > hill() - 60) { g.say('up, into the sky.'); g.sound.no(); return false; } if (B.nodes.length >= MOST) { g.say(`${MOST} is plenty. for me. not for the sky.`); g.sound.no(); return false; } };
    B.on.born = v => { v.color = TINT[B.nodes.length % 5]; }; B.on.change = () => { if (B.nodes.length >= LEAST && !st.told) { st.told = true; g.after(1.2, () => st.phase === 'draw' && g.say('whenever you like: look for it up there.')); } }; return n;
  };
  board(); g.say('draw something. anything at all.'); g.after(1.4, () => { if (B.nodes.length === 1 && st.phase === 'draw') g.ghost(tips()); });
  const tips = () => { const a = B.nodes[B.nodes.length - 1], n = B.nodes.length; if (n >= LEAST) return [{ from: glass() }]; const t = [[190, -90], [60, 170], [-210, 30]][n - 1] ?? [120, 0], o = B.nodes[0]; return [{ from: a, to: { x: o.x + t[0] * .9, y: o.y + t[1] * .9 } }]; };

  // Look for D, standing at the points P of the screen. Gives numbers of stars; and checks them, because one should.
  const seekAll = async (D, P, near = .012) => { const h = hunt(S, D, P.map(toSky), near); let r; while (!(r = h(24000))) await g.wait(.001); if (!same(S.knows, D, r)) throw Error('the sky is wrong'); return r; };
  const put = (D, at, o = {}) => { const e = { D, at, grow: 0, dim: 0, lw: 5, r: 15, col: BRASS, ...o }; st.found.push(e); return e; };
  async function look() {
    if (st.phase !== 'draw' || B.nodes.length < LEAST) { g.sound.no(); if (st.phase === 'draw') g.say(B.nodes.length === 1 ? 'that is one dot. there are plenty of those.' : 'a bit more of it.'); return; }
    st.phase = 'look'; B.locked = true; B.sel = B.press = B.cursor = null; g.ghost(null); const D = B.graph(), P = B.nodes.map(n => ({ x: n.x, y: n.y })), at = await seekAll(D, P); { const M = { ...D, pos: norm(P) }; st.mine.push(M); look4(M); }
    g.say('looking…'); g.tween(st, { eye: 1 }, .5); const E = put(D, at, { k: 0, big: true, col: st.round ? ROSE : BRASS }); await g.wait(.6);
    for (let k = 0; k < D.n; k++) { E.k = k + 1; const q = toHere(S.spot(at[k])); g.sound.note(k + 3, .25); g.sparks(q.x, q.y, 5, [BONE, BRASS]); B.nodes[k].alpha = .12; await g.wait(.34); }
    B.edges.forEach(e => { e.hidden = true; }); await g.tween(E, { grow: 1 }, .9); B.nodes.forEach(n => { n.alpha = 0; n.ghost = true; }); g.stage = null; g.sound.chord([0, 2, 4, 6, 8, 10], .07); g.say(st.round ? 'that, too. every line, and no line too many.' : 'there. it was always there.'); await g.wait(2.8); g.tween(st, { eye: 0 }, .6);
    // Not once. In every corner of the sky, at every size, turned every way.
    g.say(st.round ? 'and everywhere else.' : 'and there. and there. there is no end of them.'); g.tween(E, { dim: .45, r: 9, lw: 3 }, 1); E.big = false; const many = (g.tall ? 22 : 34) >> st.round, N = norm(P), F = g.full;
    for (let i = 0; i < many; i++) { const s = lerp(120, 34, (i / many) ** .5) * (1 + .2 * hash(i, st.round)), a = hash(i, 3, st.round) * Math.PI, f = (i * .7548777 + .13) % 1, x = F.x + F.w * lerp(.05, .95, f), y = lerp(F.y + 80, hill() - 90, (i * .5698403 + .4) % 1), Q = N.map(([u, v]) => ({ x: x + (u * Math.cos(a) - v * Math.sin(a)) * s, y: y + (u * Math.sin(a) + v * Math.cos(a)) * s })); const r = await seekAll(D, Q, Math.max(.006, s * .13 / side())), e = put(D, r, { col: TINT[(i + st.round) % 5], r: s * .07 + 2.5, lw: s * .028 + 1 }); g.tween(e, { grow: 1 }, .35); if (i % 2 === 0) g.sound.note(i % 17 + 2, .1); await g.wait(Math.max(.03, .3 - i * .02)); }
    await g.wait(1.5); if (++st.round < 2) { for (const e of st.found) g.tween(e, { dim: .82 }, .8); g.say('another one. try to draw something that is not in there.'); st.told = false; board(); return; }
    // The biggest thing at hand.
    for (const e of st.found) g.tween(e, { dim: 1 }, .8); g.after(.8, () => { st.found = st.found.filter(e => e.dim < 1); }); g.say('hm. something bigger.'); await g.wait(1.4);
    const sc = g.tall ? { x: g.hw * .84, y: g.hh * .62, o: -g.hh * .12 } : { x: g.hw * .72, y: g.hh * .74, o: -g.hh * .13 }, Q = GAME.pos.map(([u, v]) => ({ x: u * sc.x, y: v * sc.y + sc.o })), r = await seekAll(GAME, Q), M = put(GAME, r, { k: 0, r: 17, lw: 5, col: BONE, hues: ATLAS.map(a => a.id === 'crowds' ? '#5b4a7a' : a.ground), names: 0 }); g.tween(st, { eye: 1 }, .5);
    for (let k = 0; k < GAME.n; k++) { M.k = k + 1; g.sound.note(k, .2); await g.wait(.13); } g.tween(M, { grow: 1 }, 1.4); await g.wait(1); g.tween(M, { names: 1 }, .5); g.say(`${GAME.n} worlds and their lines. this game is in there.`); g.sound.chord([0, 2, 4, 6, 8, 10, 12], .1); await g.wait(4); M.names = 0; g.tween(st, { eye: 0 }, .5);
    st.phase = 'zoom'; g.say('everything is.'); g.tween(st, { zoom: 1 }, 3, ease.in); g.after(4.5, () => g.say('every map. every family. every word.')); g.after(7.5, () => g.win({ say: 'it was all in there before you came.', words: ['universal'], quiet: false }));
  }
  const norm = P => { const x0 = Math.min(...P.map(p => p.x)), x1 = Math.max(...P.map(p => p.x)), y0 = Math.min(...P.map(p => p.y)), y1 = Math.max(...P.map(p => p.y)), m = Math.max(x1 - x0, y1 - y0, 1) / 2; return P.map(p => [(p.x - (x0 + x1) / 2) / m, (p.y - (y0 + y1) / 2) / m]); };

  // A constellation. P: where its stars are on the screen. grow: how much of its lines is there.
  function figure(c, D, P, { r, lw, col, hues, grow = 1, k = D.n, big, dim = 0 }) {
    if (dim >= 1) return; const L = new Path2D(), m = D.edges.length; D.edges.forEach(([a, b], i) => { const f = clamp(grow * 1.6 - i / m * .6); if (f <= 0) return; const p = P[a], q = P[b], d = Math.hypot(q.x - p.x, q.y - p.y) || 1, g = Math.min(.4, r * (big ? 1.5 : 1.15) / d), x = lerp(p.x, q.x, g), y = lerp(p.y, q.y, g), X = lerp(p.x, q.x, lerp(g, 1 - g, f)), Y = lerp(p.y, q.y, lerp(g, 1 - g, f)); if (lw > 1.5) gouge(L, x, y, X, Y, lw * .75); else { L.moveTo(x, y); L.lineTo(X, Y); L.lineTo(X + lw, Y + lw * .3); L.lineTo(x + lw, y + lw * .3); } });
    c.save(); c.globalAlpha *= 1 - dim; if (lw > 2.4) { c.strokeStyle = NIGHT; c.lineWidth = 5; c.stroke(L); } c.fillStyle = hues || big ? BONE : col; c.fill(L); const X = new Path2D(), R = new Path2D(); for (let i = 0; i < k; i++) { const p = P[i]; if (big || hues) for (let j = 0; j < 8; j++) { const a = j / 8 * TAU + .2, q = r * (j % 2 ? 1.5 : 1.9); gouge(X, p.x + Math.cos(a) * r * .8, p.y + Math.sin(a) * r * .8, p.x + Math.cos(a) * q, p.y + Math.sin(a) * q, r * .13); } R.moveTo(p.x + r * .8, p.y); R.arc(p.x, p.y, r * .8, 0, TAU); }
    if (big || hues) { c.fillStyle = BONE; c.fill(X); } if (hues) for (let i = 0; i < k; i++) { c.fillStyle = hues[i]; c.beginPath(); c.arc(P[i].x, P[i].y, r * .8, 0, TAU); c.fill(); if (r > 5) { c.strokeStyle = BONE; c.lineWidth = Math.min(3.5, r * .22); c.stroke(); } } else { c.fillStyle = col; c.fill(R); } c.restore();
  }
  const field = (c, F) => { const P = [new Path2D(), new Path2D(), new Path2D()]; for (let i = 0; i < C * C; i++) { const p = toHere(S.spot(i)); if (p.x < F.x || p.x > F.x + F.w || p.y < F.y || p.y > F.y + F.h) continue; const q = (hash(i, 6) + 1) / 2, r = q > .97 ? 13 : q > .85 ? 7 : 3.2; if (r > 4) twinkle(P[2], p.x, p.y, r * (1 + .25 * Math.sin(g.t * 1.4 + i))); else speck(P[q > .4 ? 1 : 0], p.x, p.y, 1.3 + q); } [HAZE, STEEL, BONE].forEach((h, i) => { c.fillStyle = h; c.fill(P[i]); }); }; // the first 2304 of them
  const speck = (P, x, y, r) => { P.moveTo(x + r, y); P.arc(x, y, r, 0, TAU); };

  function planet(c, t, k) { // where we are standing. Seen from far enough away it is round
    const R = Math.max(900, g.full.w * .8), y = hill(), P = blob(0, y + R, R, { n: 120, seed: 4, amp: 0 }), G = glass(), top = x => y + R - Math.sqrt(R * R - x * x); c.save(); c.scale(k, k); if (k < .012) return c.restore(); c.globalAlpha = clamp((k - .012) * 60); relief(c, P, { fill: COAL, line: BONE, lw: 6 + 1.5 / k }); hatch(c, P, 0, y + R, R, { rot: .1, gap: 24, w: 3.4, from: -1, to: 1, color: DUSK }); const Q = new Path2D(); if (k > .05) { for (let i = 0; i < 70; i++) { const x = (i / 69 - .5) * R * 1.5 + hash(i, 2) * 12, z = top(x); gouge(Q, x, z + 5, x + 9 * hash(i, 4), z - 13 - 11 * (hash(i, 3) + 1), 2.6, 3); } c.fillStyle = BONE; c.fill(Q); }
    if (k > .02) { const on = st.phase === 'draw' && B.nodes.length >= LEAST, gy = top(G.x), q = { x: G.x, y: gy - 62 }, aim = -.75 + Math.sin(t * .5) * .05 * (1 - st.eye); if (on) burst(c, q.x + 20, q.y - 16, 78, 104, 26, { color: BRASS, w: 4, rot: t * .4 }); c.strokeStyle = BONE; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); for (const s of [-1, 0, 1]) { c.moveTo(q.x, q.y); c.lineTo(q.x + s * 34, gy + 6); } c.stroke(); c.save(); c.translate(q.x, q.y); c.rotate(aim); relief(c, new Path2D('M-58 -11H-6V11H-58Z'), { fill: BRASS, lw: 4.5 }); relief(c, new Path2D('M-8 -16H44V16H-8Z'), { fill: BRASS, lw: 4.5, grain: { rot: 0, gap: 8, w: 1.4, color: COAL }, x: 20, y: 0, r: 34 }); relief(c, new Path2D('M42 -23H84V23H42Z'), { fill: ROSE, lw: 4.5 }); relief(c, blob(84, 0, 23, { sx: .36, n: 20, seed: 2 }), { fill: st.eye > .4 ? BONE : NIGHT, lw: 4.5 }); c.restore();
      hero(c, q.x - 62, gy - 34, 23, t, { mood: st.eye > .5 ? 'happy' : st.zoom ? 'wow' : 'calm', face: 1, look: st.phase === 'draw' ? g.pointer : { x: 0, y: -400 }, gifts: g.gifts }); if (g.gifts.pet) { c.save(); c.translate(q.x - 122, top(q.x - 122) - 17); try { g.gifts.pet(c, 20, t, { face: 1, mood: 'calm' }); } catch { /* shy */ } c.restore(); } }
    c.restore();
  }
  // Further out, and further out. Whatever fills the sky now is one dot of what comes next.
  const spawn = big => { const D = big ? [GAME, LIB[0], st.mine[1], LIB[3], LIB[9], st.mine[0]][st.big++ % 6] : LIB[st.next++ % LIB.length], n = st.next + st.big * 7, a = n * 2.4, e = { D, big, z: st.z, a, hold: big ? Math.floor((hash(n) + 1) / 2 * D.n) : -1, col: big ? BONE : TINT[n % 5], hues: D === GAME ? ATLAS.map(a => a.id === 'crowds' ? '#5b4a7a' : a.ground) : null }; st.items.push(e); };
  function beyond(c, t) {
    const far = Math.hypot(g.full.w, g.full.h) / 2, P = new Path2D(), Q = new Path2D(); for (let i = 0; i < 900; i++) { const w = 4.6, f = Math.exp(-((st.z + (hash(i, 1) + 1) / 2 * w) % w)), a = hash(i, 2) * Math.PI, d = far * 1.3 * f * (.35 + .65 * Math.sqrt((hash(i, 3) + 1) / 2)), r = Math.max(.9, 6 * f); i % 5 ? speck(P, Math.cos(a) * d, Math.sin(a) * d, r * .6) : twinkle(Q, Math.cos(a) * d, Math.sin(a) * d, r * 3); } c.save(); c.globalAlpha = clamp(st.zoom * 2); c.fillStyle = STEEL; c.fill(P); c.fillStyle = BONE; c.fill(Q); c.restore();
    for (const e of st.items) { const num = NO.get(e.D); if (num === undefined) continue; const f = Math.exp(e.z - st.z), s = (e.big ? far * 3.4 : Math.min(230, far * .36)) * f, o = e.big ? { x: -e.D.pos[e.hold][0] * s, y: -e.D.pos[e.hold][1] * s } : { x: Math.cos(e.a) * far * 1.5 * f, y: Math.sin(e.a) * far * 1.5 * f }; if (s < 2.5) continue; const r = Math.min(26, s * (e.D.n > 12 ? .055 : .08)); figure(c, e.D, e.D.pos.map(([u, v]) => ({ x: o.x + u * s, y: o.y + v * s })), { r, lw: clamp(s * .022, .8, 8), col: e.col, hues: e.hues, big: e.big && s > 60 }); if (!e.big && s > 70 && s < 200) text(c, `no. ${digits(num)}`, o.x, o.y + s * 1.25, 20, { color: '#8b99dd', weight: 700 }); }
  }
  return {
    par: 11,
    update(dt) { ahead(); if (!st.zoom) return; st.z += dt * .62 * st.zoom; if (st.z > st.due) { st.due = st.z + .21; spawn(false); } if (st.z > (st.dueBig ?? .15)) { st.dueBig = st.z + 2.1; spawn(true); g.sound.note(st.big % 5, .16, 0, 1.6); } st.items = st.items.filter(e => st.z - e.z < 8); if (Math.floor(st.z * 4) !== st.tick) { st.tick = Math.floor(st.z * 4); g.sound.note(16 - st.tick % 12, .045, 0, .6); } },
    under(c, t) {
      const F = g.full, k = Math.exp(-st.z); if (st.zoom) beyond(c, t); c.save(); c.scale(k, k); if (st.zoom) c.globalAlpha = clamp(1.4 - st.z * .4); if (!st.zoom) g.film('forever-field', 5, q => field(q, F)); else if (st.z < 2.5) field(c, F); c.restore();
      if (k > .004) { c.save(); c.scale(k, k); for (const e of st.found) { const P = e.at.map(i => toHere(S.spot(i))); figure(c, e.D, P, e); if (e.big) P.slice(0, e.k ?? 99).forEach((p, i) => text(c, digits(e.at[i]), p.x, p.y + 38, 21, { color: BONE, weight: 700, outline: NIGHT })); if (e.names > .5) P.forEach((p, i) => text(c, ATLAS[i].name, p.x, p.y + 36, 22, { color: BONE, weight: 700, outline: NIGHT })); } c.restore(); } planet(c, t, k);
    },
    down(p) { const q = glass(); if (st.phase === 'draw' && Math.hypot(p.x - q.x - 14, p.y - q.y + 40) < 92) { st.at = true; return true; } if (st.phase !== 'draw') return true; },
    up() { if (st.at) { st.at = false; look(); return true; } },
    key(k) { const C = B.cursor, low = C && !B.sel && !B.nodes.some(n => n.y > C.y + 4); if (st.phase === 'draw' && k === 'ArrowDown' && (low || st.aim)) { B.cursor = null; st.aim = true; g.sound.tick(); return true; } if (k.startsWith('Arrow')) st.aim = false; // below the lowest dot there is the telescope
      if ((k === 'Enter' || k === ' ') && st.phase === 'draw' && !B.cursor && !B.sel) { look(); return true; } },
    hint: () => st.phase === 'draw' ? tips() : null,
    over(c, t) { if (!st.aim || st.phase !== 'draw') return; const q = glass(); c.strokeStyle = BONE; c.lineWidth = 4; c.setLineDash([9, 9]); c.lineDashOffset = -t * 30; c.beginPath(); c.arc(q.x + 14, q.y - 40, 92, 0, TAU); c.stroke(); c.setLineDash([]); },
    resize() { for (const n of B?.nodes ?? []) if (n.y > hill() - 60) n.y = n.hy = hill() - 60; },
    st, glass, check: () => st.found.every(e => same(S.knows, e.D, e.at)), // for the playthrough
  };
}
