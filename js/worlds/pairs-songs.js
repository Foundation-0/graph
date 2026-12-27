// Everyone dances with everyone. The floor is a gramophone record: guests ride it round, the couples' places stay where they are.
import { TAU, clamp, dist, ease, lerp } from '../util.js';
import { INK, PAPER, blob, eye, mix, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';
import { PLUM, TEAL, SUN, RED, SKY, LEAF } from './pairs-props.js';

export const PAINT = [RED, SUN, TEAL, SKY, PLUM], TUNE = [[0, 2, 4], [2, 4, 6], [5, 7, 9], [1, 3, 5], [4, 6, 8]]; // a song is a colour and a chord; every couple sings one note of it
const FLOOR = '#ffe6de', GROOVE = '#ffccc0', key = ([a, b]) => a < b ? a * 9 + b : b * 9 + a, WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
// Guests 0..4 ride the rim, guest 5 stands in the middle. After d turns, the places of a couple belong to these two:
export const turned = ([a, b], d) => [a, b].map(i => i > 4 ? i : ((i - d) % 5 + 5) % 5);
// How many turns in a row bring only couples who have never danced? Five means: set it once and the night runs by itself.
export function lasts(couples, danced = new Set(), way = 1) { const seen = new Set(danced); for (let d = 0; d < 5; d++) for (const c of couples) { const k = key(turned(c, d * way)); if (seen.has(k)) return d; seen.add(k); } return 5; }
// Every way to make as many couples as possible, at once, out of these lines.
export function ways(lines) { let best = []; const go = (i, L, used) => { if (L.length > (best[0]?.length ?? 0)) best = []; if (L.length && L.length >= (best[0]?.length ?? 0)) best.push(L); for (let j = i; j < lines.length; j++) if (!lines[j].some(x => used.includes(x))) go(j + 1, [...L, lines[j]], [...used, ...lines[j]]); }; go(0, [], []); return best; }

const arc = (c, x, y, r, a, b) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
// A small record. Before its song is played it has no colour of its own.
function disc(c, x, y, r, color, t, spin) {
  print(c, blob(x, y, r, { n: 20, seed: 3 }), { fill: color ? INK : '#ff9988', lw: 4, off: 0 }); c.strokeStyle = color ? '#5b4a44' : '#ffb7ab'; c.lineWidth = 2.5; for (const k of [.66, .82]) arc(c, x, y, r * k, spin * t, spin * t + 5.2);
  print(c, blob(x, y, r * .48, { n: 12, seed: 5 }), { fill: color ?? '#ffb0a3', lw: 3, off: 0 }); c.fillStyle = INK; c.beginPath(); c.arc(x + Math.cos(t * spin) * r * .28 * !!color, y + Math.sin(t * spin) * r * .28 * !!color, r * .07, 0, TAU); c.fill(); }

export function songs(g, theBell) {
  const S = g.newStage({ link: true, move: false, physics: 'free', r: 44 }), N = [], C = { x: 0, y: 0 }, st = { q: 0, whirl: 0, five: 0, empty: 0, eyes: 0, grow: 1, sing: 0 };
  let act = 1, k = 0, m = 4, R = 300, rack = 3, song = -1, cur = [], rods = null, dir = 0, grab = null, aim = null, busy = false, jam = null, fails = 0, full = 0, tags = false, sat = [], coast = 0;
  const guest = (i, o) => Object.assign(S.node({ x: 0, y: 0, i, color: ['#ffe98a', '#9fe8dc', '#ffc2e6', PAPER, '#d5f08a', '#c9b6ff'][i], seed: [21, 40, 14, 71, 33, 58][i], f: 1, ...o }), {});
  for (let i = 0; i < 4; i++) N.push(guest(i)); const knob = S.node({ x: 0, y: 0, r: 30, ghost: true, f: 1 }); S.phys.unbound = true;
  const connect = () => { for (const [a, b] of G.pairs(N.length)) if (!S.linked(N[a], N[b])) S.edge(N[a], N[b], { paint: -1, wet: 1, p: [N[a].i, N[b].i] }); }; connect();

  // ── where everybody is
  const notch = TAU / 5, slot = (i, turns) => -TAU / 4 + (m === 4 ? (i - .5) * TAU / 4 : (i + turns) * notch), rim = (a, r = R * .69) => ({ x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r }), seat = i => i > 4 ? C : rim(slot(i, k + st.q)), handle = (q = 0) => rim(slot(.5, k + st.q + q), R * 1.01);
  const put = (n, p) => { const f = ease.inOut(clamp(n.f)), z = n.from ?? p; n.x = n.hx = lerp(z.x, p.x, f); n.y = n.hy = lerp(z.y, p.y, f); }, resit = (n, sec = .7) => { n.from = { x: n.x, y: n.y }; n.f = 0; return g.tween(n, { f: 1 }, sec, ease.linear); };
  function lay() {
    R = Math.min(g.hh - 36, g.hw - 28); C.y = g.tall ? -40 : 4; N.forEach(n => { n.r = R * .142; put(n, seat(n.i)); }); knob.r = 30 * (knob.ghost ? .01 : st.five); put(knob, handle());
    if (st.whirl) for (const e of cur) { const M = { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 }, b = Math.sin(st.whirl * Math.PI), L = dist(e.a, e.b), s = lerp(1, Math.max(62, dist(M, C) < 30 ? 108 : 0) * 2 / L, Math.min(1, b * 1.6)), q = ease.inOut(st.whirl) * TAU, c = Math.cos(q) * s, z = Math.sin(q) * s; for (const n of [e.a, e.b]) { const x = n.x - M.x, y = n.y - M.y; n.x = M.x + x * c - y * z; n.y = M.y + x * z + y * c; } } // hug, once round, let go
  }
  const line = ([a, b]) => S.edges.find(e => key(e.p) === key([a, b])), bare = () => S.edges.filter(e => e.paint < 0), who = i => N.find(n => n.i === i), here = d => rods.map(p => line(turned(p, d))).filter(Boolean), sort = () => S.edges.sort((a, b) => cur.includes(a) - cur.includes(b) || a.paint - b.paint);
  const mood = () => N.forEach(n => { const on = cur.some(e => e.a === n || e.b === n); n.mood = on ? 'happy' : act > 2 && rods ? 'sleep' : 'calm'; }), ink = () => PAINT[clamp(song + (rods ? 0 : 1), 0, 4)];
  const chord = (s, L = 3, at = 0, v = .3) => { g.sound.pluck(TUNE[s][0], v, at); for (let j = 0; j < L; j++) g.sound.note(TUNE[s][j] + 7, v, at + j * .05, 1.1); if (!at) { const q = mouth(); st.sing = 1; g.sparks(q.x, q.y, 5, [PAINT[s], PAPER]); } };
  // Paint comes off in one piece and slides under the carpet.
  const wipe = () => { S.edges.forEach(e => { if (e.paint < 0) return; const P = S.pts(e), color = PAINT[e.paint]; S.fx.push({ t: 0, life: .7, draw: (c, q) => { c.globalAlpha = 1 - q; c.translate(0, q * q * 420); c.rotate(q * (e.seed % 5 - 2) * .06); rope(c, P, { color, w: 10, seed: e.seed }); } }); e.paint = -1; e.wet = 1; e.tag = 0; }); song = -1; cur = []; rods = null; dir = 0; aim = null; sat = []; };

  // ── one song
  function play(L, hop = true) { // everybody listed dances now; their lines take the colour of the song
    song++; cur = L; L.forEach(e => { e.paint = song; e.wet = 0; g.tween(e, { wet: 1 }, .28, ease.out); if (hop) { S.hop(e.a, 260); S.hop(e.b, 260); } g.sparks((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, 5, [PAINT[song], PAPER]); }); sort(); mood(); chord(song, L.length); const z = N.find(n => !L.some(e => e.a === n || e.b === n)); if (z) sat.push({ n: z, song });
  }
  function couple(e) { // two guests take hands. Whoever held them before is let go
    if (busy || jam || act > 3) return; S.sel = null; if (act > 1 && (rack === song + 1 || (act === 2 && rods))) { const keep = act === 2 ? cur : []; wipe(); cur = [...keep]; if (act === 2) g.say('a new night. pair up all six.'); }
    if (e.paint >= 0) { S.shake(e.a); S.shake(e.b); S.pluck(e, 1.6, true); g.sound.no(); g.say('they have danced already.'); return; }
    if (rods) { cur = []; rods = null; dir = 0; }
    if (cur.includes(e)) { cur = cur.filter(x => x !== e); g.sound.boing(); mood(); sort(); return; }
    cur = [...cur.filter(x => ![x.a, x.b].some(n => n === e.a || n === e.b)), e]; sort(); mood(); S.pluck(e, 1.4, true); S.boop(e.a, 1.4); S.boop(e.b, 1.4); g.sound.note(TUNE[song + 1][cur.length - 1] + 7, .32); g.sparks((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, 5, [PAINT[song + 1], PAPER]);
    if (bare().some(x => !cur.some(y => [y.a, y.b].some(n => n === x.a || n === x.b)))) { if (act === 1 && song < 0) g.say('and the other two.'); return; } // somebody can still join in
    act === 1 ? waltz() : ready();
  }
  async function waltz() { // four guests, by hand
    busy = true; await g.wait(.25); play(cur); chord(song, 2, .35, .2); chord(song, 3, .7, .2); await g.tween(st, { whirl: 1 }, 1.15, ease.linear); st.whirl = 0; cur = []; mood(); sort();
    if (song < 2) { busy = false; g.say(['that was one song. now somebody new.', 'one more song.'][song]); return; }
    S.edges.forEach((e, i) => g.after(i * .06, () => S.pluck(e, 1))); N.forEach(n => { n.mood = 'happy'; S.hop(n, 300); }); g.sound.chord([7, 9, 11, 14]); g.say('three songs. everyone met everyone.'); await g.wait(2.4); six();
  }
  async function six() {
    g.say('two more guests.'); wipe(); g.sound.whoosh(.5); N.forEach(n => { n.from = { x: n.x, y: n.y }; n.f = 0; }); m = 5; act = 2; rack = 5; for (const i of [4, 5]) { const n = guest(i, { from: { x: i > 4 ? -g.hw - 200 : g.hw + 200, y: -g.hh } , f: 0, mood: 'wow' }); N.push(n); S.nodes.splice(S.nodes.indexOf(n), 1); S.nodes.splice(i, 0, n); } lay();
    N.forEach(n => g.tween(n, { f: 1 }, .9, ease.linear)); g.after(.9, () => { for (const i of [4, 5]) S.boop(who(i), 2.4); g.sound.boing(); }); knob.ghost = false; await g.tween(st, { five: 1 }, 1, ease.back); connect(); st.grow = 0; g.tween(st, { grow: 1 }, .6); busy = false; mood(); g.say('pair them up once. then only turn the floor.');
  }
  function ready() { // all hands are taken: the places stay, clunk, and the first song plays
    rods = cur.map(e => turned(e.p, -k)); if (!dir) aim = null; play(cur); g.sound.boing(); if (act === 2) { g.say('now turn the floor.'); if (!fails) g.ghost(spin()); } count(); }
  function count() { // the third act runs out of records
    if (act !== 3 || song + 1 < rack) return; full++; const L = bare(); g.after(.7, () => { if (act !== 3 || busy || song + 1 < rack) return; L.forEach(e => { S.pluck(e, 2, true); S.shake(e.a); S.shake(e.b); }); g.sound.no(); g.say(full > 1 ? `${WORD[L.length]} left bare. again, or ring the bell.` : `four songs gone. ${WORD[L.length]} lines still bare.`); }); }
  // The floor has moved on by one place, and everybody on it.
  function arrive(s) {
    k += s; st.q -= s; g.sound.tick(); if (act > 3) { sing(); return; } if (!rods) { cur.forEach(e => S.pluck(e, .5, true)); if (act === 2) { N.filter(n => !cur.some(e => e.a === n || e.b === n)).forEach(n => S.shake(n)); g.say('nobody may be left alone. pair up all six.'); } return; }
    const L = here(k), old = L.filter(e => e.paint >= 0); if (act === 3 && song + 1 >= rack) { back(s); g.say(full > 1 ? 'no more records. again, or ring the bell.' : 'no more records. pair them up to start again.'); return; }
    if (old.length) { clash(old, s); return; } dir = s; play(L, !grab); count(); if (act === 2 && song === 4) all();
  }
  const back = s => { k -= s; st.q += s; grab = null; aim = 0; g.sound.no(); };
  async function clash(old, s) { // one line, asked for two songs
    grab = null; aim = null; jam = old; fails++; cur = old; sort(); g.sound.no(); g.sound.boing(); old.forEach(e => { S.pluck(e, 2, true); for (const n of [e.a, e.b]) { S.shake(n); n.mood = 'grr'; } });
    if (act === 3) { g.say('those two have danced already.'); await g.wait(.8); if (busy) return; jam = null; back(s); cur = here(k); sort(); mood(); return; }
    st.q = 0; g.say(fails > 1 ? 'lines of the same length meet again. mix them.' : 'those two have danced already. pair them another way.'); await g.wait(1.7); jam = null; wipe(); g.sound.whoosh(.4); mood(); }
  const sing = () => { song = ((song + 1) % 5 + 5) % 5; cur = S.edges.filter(e => e.paint === song); cur.forEach(e => { S.pluck(e, .6, true); }); sort(); if (!coast) chord(song, cur.length); };
  async function all() { // clockwork: the same three couples of places, five colours, round and round
    busy = st.show = true; grab = null; aim = null; st.q = 0; g.say('set once, turned four times. everyone met everyone.'); await g.wait(.7); const s = dir;
    for (let i = 0; i < 11; i++) { await g.tween(st, { q: s }, Math.max(.2, .5 - i * .045), i ? ease.linear : ease.in); k += s; st.q = 0; song = (song + 1) % 5; cur = here(k); sort(); cur.forEach(e => S.pluck(e, 1, true)); chord(song, 3, 0, .26); if (i === 5) N.forEach(n => { n.mood = n.i > 4 ? 'dizzy' : 'wow'; }); g.sparks(C.x, C.y, 4, [PAINT[song]]); }
    N.forEach(n => { S.hop(n, 360); n.mood = n.i > 4 ? 'dizzy' : 'happy'; }); g.sound.win(); await g.wait(1.7); five(); }
  async function five() {
    g.say('the dizzy one goes home.'); const x = who(5); st.show = false; wipe(); mood(); x.mood = 'dizzy'; S.around(x).forEach(e => S.drop(e)); N.splice(N.indexOf(x), 1); S.remove(x); x.fixed = true; const o = { x: x.x, y: x.y, a: 0 }; S.fx.push({ t: 0, life: 1.1, draw: (c, q) => critter(c, { ...x, x: o.x - ease.in(q) * (g.full.w / 2 + 100), y: o.y + Math.sin(q * 26) * 30 - q * 120 }, g.t) }); g.sound.sweep(520, 160, .9, .16, 'triangle');
    g.tween(st, { empty: 1 }, .6); rack = 4; await g.wait(1.7); act = 3; busy = false; mood(); g.say('five guests, four lines each. are four songs enough?'); }

  // ── what a wise friend would do now
  const spin = () => { const d = dir || 1; return [{ from: knob, to: () => handle(d) }]; };
  function hint() {
    if (busy || jam) return []; if (act > 3) return spin(); if (act === 3 && song + 1 >= rack) return theBell(g); const used = new Set(S.edges.filter(e => e.paint >= 0).map(e => key(e.p)));
    if (rods) { const d = dir || 1, ok = (act === 2 ? lasts(rods, new Set(), d) === 5 : here(k + d).every(e => e.paint < 0)); if (ok) return spin(); }
    const fresh = rods && act === 2, mine = rods && act === 3 ? [] : cur, W = ways((fresh ? S.edges : bare()).map(e => e.p)), score = L => (act > 1 ? lasts(L, fresh ? new Set() : used) * 10 : 0) + L.filter(p => mine.some(e => e.p === p)).length, best = W.sort((a, b) => score(b) - score(a))[0], next = best?.find(p => !mine.some(e => e.p === p)); return next ? [{ from: who(next[0]), to: who(next[1]) }] : [];
  }

  // ── fingers
  S.on.unlink = e => { couple(e); return false; }; S.on.link = () => false; S.on.tap = n => { if (n === knob) { S.sel = null; if (!busy && !jam) nudge(); } else if (busy) S.sel = null; };
  const nudge = () => { aim = act > 3 ? 1 : dir || 1; }, swing = p => Math.atan2(p.y - C.y, p.x - C.x);
  const hooks = {
    hint, resize: lay,
    down(p) {
      const n = S.hitNode(p); if (busy || jam) { if (n && n !== knob) S.boop(n, .7); return true; } if (n && n !== knob && act < 4) return false; S.sel = null; S.cursor = null;
      grab = { p, a: swing(p), raw: st.q, far: 0, line: n ? null : S.hitEdge(p), knob: n === knob, held: act > 1 && (n === knob || dist(p, C) < R + 80) }; if (grab.held) { aim = null; S.boop(knob, .8); } return true; },
    move(p) {
      if (!grab) return; if (dist(p, grab.p) > 9 / g.s) grab.moved = true; if (!grab.held || !grab.moved) return true; let d = swing(p) - grab.a; d -= Math.round(d / TAU) * TAU; grab.a = swing(p); if (dist(p, C) < 34) return true; // too near the middle to mean anything
      grab.raw += d / notch; const w = Math.floor(st.q * 5), lock = dir && act < 4 && Math.sign(grab.raw) === -dir; st.q = lock ? clamp(grab.raw * .1, -.12, .12) : grab.raw; if (Math.floor(st.q * 5) !== w) g.sound.tick(); while (grab && Math.abs(st.q) >= 1) { const s = Math.sign(st.q); arrive(s); if (grab) grab.raw -= s; } return true; },
    up(p) {
      const z = grab, n = S.press?.n; grab = null; if (!z) { if (n && rods && act === 2 && S.press.moved && !S.hitNode(p)) g.say('hold the red knob, or the floor itself.'); return; } if (!z.moved) { if (z.line) couple(z.line); else if (z.knob) nudge(); return true; } if (z.held && !jam) aim = Math.abs(st.q) > .3 ? Math.sign(st.q) : 0; return true; },
    update(dt) {
      if (!grab && !busy && !jam && aim !== null) { const d = aim - st.q, v = Math.sign(d) * dt * (3 + Math.abs(d) * 4); if (Math.abs(d) <= Math.abs(v) + 1e-4) { st.q = aim; const s = aim; aim = null; if (s) arrive(s); } else st.q += v; }
      if (act > 3 && !grab && aim === null && !busy) { coast = 1; st.q += dt * .22; if (st.q >= 1) { k++; st.q--; sing(); } coast = 0; }
      st.sing = Math.max(0, st.sing - dt * 1.6); lay(); },

    // ── the look of it
    under(c, t) {
      horn(c, t); const spinA = slot(0, k + st.q), W = Array.from({ length: rack }, (_, i) => shelf(i)); W.forEach((q, i) => { const on = i === song + (rods || busy ? 0 : 1) && song + 1 <= rack; disc(c, q.x, q.y + (q.dy ?? 0), 33 * (on ? 1.12 : 1), i <= song || act > 3 || st.show ? PAINT[i] : null, t, i === song ? 5 : 0); });
      print(c, blob(C.x, C.y, R, { n: 48, seed: 8, amp: .004 }), { fill: FLOOR, lw: 6, off: 6 }); c.lineCap = 'round'; c.strokeStyle = GROOVE; c.lineWidth = 4; for (const [f, o] of [[.93, 0], [.84, 2], [.55, 4], [.45, 1]]) { arc(c, C.x, C.y, R * f, spinA + o, spinA + o + 2.6); arc(c, C.x, C.y, R * f, spinA + o + 3, spinA + o + 5.9); }
      c.fillStyle = GROOVE; for (let i = 0; i < 15; i++) { const p = rim(spinA + (i + .5) * TAU / 15, R * .93); c.beginPath(); c.arc(p.x, p.y, i % 3 === 1 ? 0 : 6, 0, TAU); c.fill(); }
      c.fillStyle = '#ffd3c8'; c.beginPath(); c.arc(C.x, C.y, R * .24, 0, TAU); c.fill(); if (st.empty > 0) { c.strokeStyle = '#e07f70'; c.lineWidth = 4; c.setLineDash([9, 11]); c.lineDashOffset = -t * 12; arc(c, C.x, C.y, R * .142 * st.empty, 0, TAU); c.setLineDash([]); }
      if (rods && act < 4) { // the places: they lie still while the floor carries people from one to the next
        const f = Math.abs(st.q), P = (i) => i > 4 ? C : rim(slot(i, 0)), color = f > .02 ? mix(FLOOR, PAINT[(song + 1) % 5], act === 3 && song + 1 >= rack ? 0 : f * .8) : '#ffffff';
        for (const [a, b] of rods) { const A = P(a), B = P(b), r = R * .142 + 15; c.strokeStyle = INK; c.lineWidth = 41; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke(); for (const q of [A, B]) { c.lineWidth = 3.5; c.fillStyle = color; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.fill(); c.stroke(); } c.strokeStyle = color; c.lineWidth = 34; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke(); } }
      if (tags || act > 3) sat.forEach(({ n, song: s }) => { const L = dist(n, C) || 1, f = 1 + st.eyes * .8; rope(c, [{ x: C.x + (n.x - C.x) * R * .15 / L, y: C.y + (n.y - C.y) * R * .15 / L }, n], { color: PAINT[s], w: 5 * f, edge: 0, line: null, dash: [2, 13 * f], seed: n.i }); });
      if (st.eyes > 0) for (const x of [-1, 1]) eye(c, C.x + x * R * .052, C.y - R * .012, R * .04 * st.eyes, g.pointer ? { x: (g.pointer.x - C.x) / 160, y: (g.pointer.y - C.y) / 160 } : { x: Math.sin(t), y: 0 }, t * .8 % 3.7 < .13 ? 1 : 0);
    },
    over(c, t) {
      const z = S.press?.n && S.press.moved && !S.locked ? S.press.n : null; if (z && z !== knob) { const p = S.press.p, h = S.hitNode(p), q = h && h !== z && h !== knob ? h : p, L = dist(z, q), e = h && S.between(z, h)[0]; if (L > z.r * 1.6) { const at = (n, r) => ({ x: n.x + ((n === z ? q.x : z.x) - n.x) * r / L, y: n.y + ((n === z ? q.y : z.y) - n.y) * r / L }); rope(c, [at(z, z.r), h === q ? at(q, z.r) : p], { color: e?.paint >= 0 ? PAPER : PAINT[Math.min(song + 1, 4)], w: 15, amp: 3, dash: e?.paint >= 0 ? [10, 16] : undefined }); } }
      if (tags) S.edges.forEach(e => { if (!e.tag) return; const p = S.at(e, .5), f = ease.back(clamp(e.tagged ?? 1)); print(c, blob(p.x, p.y, 21 * f, { n: 12, seed: e.tag }), { fill: e.paint < 0 ? SUN : PAPER, lw: 4, off: 0 }); text(c, e.tag, p.x, p.y + 1, 25 * f, { weight: 800 }); });
    },
    nope: { get truth() { return act === 3; }, get tease() { return act < 2 ? 'three songs will do. promise.' : act < 3 ? 'one good set does it all. promise.' : ''; }, after: { say: 'five guests, five songs. the empty place danced too.', words: ['edgecolour', 'robin'] }, async proof() {
      busy = true; grab = null; aim = null; jam = null; S.cursor = S.sel = null; await g.tween(st, { q: Math.round(st.q) }, .2); k += st.q; st.q = 0; wipe(); mood(); g.sound.whoosh(.4); await g.wait(.5); tags = true; let n = 0; const sit = [[1, 4], [2, 3]], tag = L => L.forEach((e, i) => { e.tag = ++n; e.tagged = 0; g.tween(e, { tagged: 1 }, .3, ease.linear); });
      const turn = async sec => { await g.tween(st, { q: 1 }, sec); k++; st.q = 0; const L = here(k); play(L); tag(L); }; k = ((k % 5) + 5) % 5; rods = sit; play(here(k)); g.say('five is odd. somebody always sits out.'); await g.wait(.5); const lone = sat[0].n; S.shake(lone); S.boop(lone, 2); await g.wait(2.3);
      g.say('so one song paints two lines, never three.'); tag(cur); g.sound.note(7, .3); g.sound.note(9, .3, .15); await g.wait(2.4); g.say('four songs: eight lines.'); for (let i = 0; i < 3; i++) { await turn(.75); await g.wait(.35); } await g.wait(1);
      const L = bare(); g.say('but there are ten.'); L.forEach((e, i) => g.after(i * .35, () => { tag([e]); S.pluck(e, 2, true); S.shake(e.a); S.shake(e.b); g.sound.no(); })); await g.wait(2.6);
      rack = 5; st.drop = -g.hh * 2; g.say('one more song, then.'); g.after(.35, () => { g.sound.boing(); }); await g.tween(st, { drop: 0 }, .5, ease.in); n = 8; await turn(1); S.edges.forEach(e => S.pluck(e, 1, true)); await g.wait(2.2);
      g.say('and everybody sat out exactly once.'); for (const { n: x, song: s } of sat) { S.hop(x, 300); S.boop(x, 1.6); x.mood = 'wow'; g.sound.note(TUNE[s][2] + 7, .3); await g.wait(.3); } await g.wait(.5); g.sound.pop(5); await g.tween(st, { eyes: 1 }, .6, ease.back); await g.wait(1); N.forEach(x => { x.mood = 'happy'; }); act = 4; busy = false; tags = false; S.locked = false;
    } },
  };
  const shelf = i => { const d = i === 4 && act > 2 ? st.drop ?? 0 : 0, s = Math.min(98, g.tall ? (g.hw * 2 - 90) / 5 : 98); return g.tall ? { x: (i - (rack - 1) / 2) * s, y: C.y - R - 88 + d } : { x: R + 150, y: C.y + (i - (rack - 1) / 2) * s - 10 + d }; };
  const mouth = () => g.tall ? { x: -g.hw + 128, y: C.y + R + 134 } : { x: -R - 175, y: C.y - 40 };
  // The horn opens its mouth in the colour of the song that is on.
  function horn(c, t) { const u = g.tall ? 1.1 : 1.25, { x, y } = mouth(), s = st.sing, r = (g.tall ? 98 : 104) * (1 + Math.sin(s * 14) * s * .09), a = g.tall ? { x: C.x - R * .1, y: C.y + R * .94 } : { x: C.x - R * .8, y: C.y + R * .62 }, m = g.tall ? { x: x + 190, y: y + 60 } : { x: x + 20, y: y + 270 };
    const L = []; for (let i = 0; i <= 12; i++) { const f = i / 12, h = 1 - f; L.push({ x: h * h * a.x + 2 * h * f * m.x + f * f * x, y: h * h * a.y + 2 * h * f * m.y + f * f * y }); } for (const [e, f] of [[7, INK], [0, '#ff8877']]) { c.fillStyle = f; for (let i = 0; i < 48; i++) { const q = i / 48 * 12, j = Math.floor(q), z = q - j; c.beginPath(); c.arc(lerp(L[j].x, L[j + 1].x, z), lerp(L[j].y, L[j + 1].y, z), 7 * u + (i / 48) ** 3 * 42 + e, 0, TAU); c.fill(); } }
    print(c, blob(x, y, r, { shape: 'flower', n: 40, seed: 2, rot: Math.sin(t * .8) * .06 }), { fill: '#ff9988', lw: 6, off: 5 }); print(c, blob(x, y, r * .62, { shape: 'flower', n: 36, seed: 4, rot: .5 }), { fill: song >= 0 ? PAINT[Math.min(song, 4)] : '#ffc4b8', lw: 4, off: 0 }); print(c, blob(x, y, r * (.2 + s * .16), { n: 14, seed: 6 }), { fill: INK, lw: 0, off: 0 }); }
  S.on.drawEdge = (c, e) => {
    const P = S.pts(e), on = cur.includes(e), a = S.sel ?? (S.press?.moved ? S.press.n : null), near = a && (e.a === a || e.b === a), w = on ? 17 : near ? 9 : 5; if (e.paint < 0 && !on) { const f = st.grow; if (f <= 0) return true; const A = e.a, B = { x: lerp(A.x, e.b.x, f), y: lerp(A.y, e.b.y, f) }; rope(c, f < 1 ? [A, B] : P, { color: PAPER, w, edge: near ? 3.5 : 2.6, seed: e.seed }); return true; }
    if (jam?.includes(e)) { rope(c, P, { color: PAINT[e.paint], w: 19, edge: 4, seed: e.seed }); rope(c, P, { color: PAINT[(song + 1) % 5], w: 19, edge: 0, line: null, seed: e.seed, dash: [16, 34], cap: 'butt' }); return true; }
    if (e.paint < 0) { rope(c, P, { color: PAINT[(song + 1) % 5], w: 13, edge: 3.5, seed: e.seed, dash: undefined }); return true; }
    if (e.wet < 1) rope(c, P, { color: PAPER, w: 5, edge: 2.6, seed: e.seed }); const M = 6, h = Math.max(1, Math.ceil(M * e.wet)); rope(c, P.slice(M - h, M + h + 1), { color: PAINT[e.paint], w: on ? lerp(27, 17, e.wet) : 10, edge: on ? 4 : 3.2, seed: e.seed }); return true; };
  S.on.drawNode = (c, n) => { if (n !== knob) return false; if (knob.ghost) return true; const f = st.five, wait = !busy && !jam && !grab && (rods || act > 3), A = slot(.5, k + st.q); c.save(); c.globalAlpha = clamp(f); if (wait && act < 4 && song + 1 < rack) for (const s of dir ? [dir] : [-1, 1]) { const b = Math.sin(g.t * 5) * .03 + .24, r = R * 1.01, e = rim(A + s * (b + .2), r), u = A + s * (b + .2) + s * TAU / 4; c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; arc(c, C.x, C.y, r, Math.min(A + s * .15, A + s * (b + .2)), Math.max(A + s * .15, A + s * (b + .2))); c.beginPath(); c.moveTo(e.x + Math.cos(u + 2.5) * 20, e.y + Math.sin(u + 2.5) * 20); c.lineTo(e.x, e.y); c.lineTo(e.x + Math.cos(u - 2.5) * 20, e.y + Math.sin(u - 2.5) * 20); c.stroke(); }
    c.translate(n.x, n.y); c.scale(1 + n.squash, 1 - n.squash); print(c, blob(0, 0, 30 * f, { n: 16, seed: 7 }), { fill: RED, lw: 5, off: 0 }); c.fillStyle = PAPER; c.beginPath(); c.ellipse(-9, -10, 7, 5, -.7, 0, TAU); c.fill(); c.restore(); return true; };
  lay(); mood(); g.say('everyone wants to dance with everyone. drag one to another.'); g.ghost(hint()); return hooks;
}

// ── two living pictures
const CUBE = G.make.cube(), COATS = G.kColour(G.lineGraph(CUBE), 3);
export const songWords = [
  { id: 'edgecolour', word: 'edge colouring', say: 'paint the lines. where lines meet, colours differ.', ground: '#ff9326', mini(c, t) { const q = t * 5 % 32, look = q > 13 && q < 29 ? Math.floor((q - 13) / 2) : -1, P = CUBE.pos.map(([x, y]) => ({ x: x * 62, y: y * 62 })), order = [0, 1, 2].flatMap(k => COATS.map((x, i) => x === k ? i : -1).filter(i => i >= 0)); CUBE.edges.forEach(([a, b]) => rope(c, [P[a], P[b]], { color: '#e6ddcf', w: 3, edge: 0, line: null })); order.forEach((i, j) => { const f = clamp(q - j), [a, b] = CUBE.edges[i]; if (f > 0) rope(c, [P[a], { x: lerp(P[a].x, P[b].x, f), y: lerp(P[a].y, P[b].y, f) }], { color: PAINT[COATS[i]], w: a === look || b === look ? 12 : 7, edge: 2.6, seed: i }); }); P.forEach((p, i) => print(c, blob(p.x, p.y, i === look ? 15 : 9, { n: 10, seed: i }), { fill: PAPER, lw: 3.4, off: 0 })); } },
  { id: 'robin', word: 'round robin', say: 'everyone meets everyone. one stays, the rest turn. ask any football league.', ground: LEAF, mini(c, t) { const k = Math.floor(t * .9), q = ease.inOut(clamp((t * .9 % 1) * 1.7)), A = i => -TAU / 4 + i * TAU / 5, at = i => ({ x: Math.cos(A(i)) * 56, y: Math.sin(A(i)) * 56 }), O = { x: 0, y: 0 }, L = [[O, at(0)], [at(1), at(4)], [at(2), at(3)]]; for (const [a, b] of L) { rope(c, [a, b], { color: '#efe6d8', w: 17, edge: 2, seed: 1, amp: 0 }); } if (q > .9 || t < .9) for (const [a, b] of L) rope(c, [a, b], { color: PAINT[k % 5], w: 9, edge: 3, seed: 2 }); for (let i = 0; i < 5; i++) critter(c, { ...at(i + k - 1 + q), r: 14, color: ['#ffe98a', '#9fe8dc', '#ffc2e6', '#d5f08a', '#c9b6ff'][i], seed: [21, 40, 14, 33, 58][i], mood: 'happy', shape: 'dot' }, t);
    print(c, blob(0, 0, 16, { n: 14 }), { fill: PAPER, lw: 3.4, off: 0 }); c.fillStyle = INK; c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(Math.cos(A(i) + t) * 6.5, Math.sin(A(i) + t) * 6.5); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(Math.cos(A(i) + t) * 6, Math.sin(A(i) + t) * 6); c.lineTo(Math.cos(A(i) + t) * 15, Math.sin(A(i) + t) * 15); c.stroke(); } } },
];
