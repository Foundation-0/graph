// Everybody tosses a coin with everybody else: sun, they know each other; moon, they do not. Name some friends and some strangers.
// Whoever comes next fits with a chance of one in 2^k. That is never nothing, and there is always a next one.
import { TAU, clamp, ease, hash, lerp } from '../util.js';
import { INK, blob, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import { burst, relief, teeth } from './cut.js';
import { BONE, BRASS, COAL, DUSK, HAZE, LAPIS, NIGHT, ROSE, STEEL, digits, moon, sun, twinkle } from './forever-cut.js';
import { crowd } from './forever-maths.js';

const HOST = 10, FIRST = 12, GOLD = 2.399963, PLAIN = '#7486cc', MANY = 8; // MANY: how many wishes make it difficult
const A = [[1, true], [4, true], [7, false]], B = [[0, true], [5, true], [3, false], [8, false]];

export function coin(g) {
  // A crowd in which the first wish has one answer among those already here, and the second has none yet.
  let knows, seed = 1 + Math.floor(Math.random() * 1e6); const fits = (x, W) => W.every(([h, y]) => knows(h, x) === y), here = (W, n) => Array.from({ length: n }, (_, i) => HOST + i).filter(x => fits(x, W));
  for (; ; seed++) { knows = crowd(seed); const n = here(B, FIRST + 14); if (here(A, FIRST).length === 1 && n.length && n[0] >= HOST + FIRST + 4) break; }
  const st = { step: 1, n: FIRST, M: FIRST, W: A.slice(), flip: 0, face: 0, hold: false, rate: 0, acc: 0, found: -1, pop: 0, seen: HOST + FIRST - 1, asked: 0, busy: false, show: 0, tick: 0, shake: -1 };
  const lay = () => g.tall ? { x: 0, y: -g.hh * .36, R: Math.min(g.hw * .95, g.hh * .6), cx: -g.hw * .52, cy: g.hh * .73, r: 104, wx: g.hw * .36, wy: g.hh * .62, ww: g.hw * .92 } : { x: g.hw * .3, y: 2, R: g.hh * .93, cx: -g.hw * .62, cy: g.hh * .36, r: 112, wx: -g.hw * .62, wy: -g.hh * .42, ww: g.hw * .56 };
  const IN = 150, host = (i, L) => { const a = i < 3 ? i / 3 * TAU - .4 : (i - 3) / 7 * TAU + .1, q = i < 3 ? 44 : 109; return { x: L.x + Math.cos(a) * q, y: L.y + Math.sin(a) * q }; };
  const seat = (i, L) => { const q = Math.sqrt(lerp((IN + 24) ** 2, (L.R - 20) ** 2, (i + .5) / Math.max(st.M, i + 1))), a = i * GOLD + .7; return { x: L.x + Math.cos(a) * q, y: L.y + Math.sin(a) * q }; };
  const size = L => Math.min(25, .37 * Math.sqrt(Math.PI * ((L.R - 20) ** 2 - (IN + 24) ** 2) / st.M)), spot = (x, L) => x < HOST ? host(x, L) : seat(x - HOST, L);
  const mark = h => st.W.find(w => w[0] === h);

  // One more person. Every coin with everybody is tossed; we only look at the ones we asked about.
  const come = quiet => { const x = HOST + st.n++; st.seen = x; st.asked++; st.face = knows(st.W[0]?.[0] ?? 0, x) ? 0 : 1; if (!quiet) { g.sound.tick(); st.W.forEach(([h, y], i) => { if (knows(h, x) === y) g.sound.note(3 + i * 2, .1, i * .03, .3); }); } return st.W.length && fits(x, st.W) ? x : -1; };
  const there = async (x, was) => {
    st.busy = true; st.hold = false; st.rate = 0; st.found = x; st.seen = x; st.pop = 0; const L = lay(), p = spot(x, L); g.tween(st, { pop: 1 }, .6, ease.back); g.sound.chord([0, 2, 4, 6, 8], .06); g.sparks(p.x, p.y, 22, [BRASS, BONE, ROSE]); const k = st.W.length;
    if (st.step === 1) { g.say('that one. but was that luck?'); await g.wait(2.2); st.step = 2; st.W = B.slice(); st.found = -1; st.asked = 0; st.seen = -1; g.say('and now? nobody here fits.'); await g.wait(1.9); g.say('toss for a new one. hold to be impatient.'); st.busy = false; return; }
    if (st.step === 2) { g.say(`somebody came. it took ${st.asked}.`); await g.wait(2.6); st.step = 3; st.asked = 0; g.say('your turn. who must they know, who not?'); g.after(2.6, () => { if (st.step === 3 && !st.busy) g.say(`make it difficult. ${['', '', '', '', '', '', '', 'seven', 'eight'][MANY]} wishes at least.`); }); st.busy = false; return; }
    g.say(was ? 'already here. nobody had asked.' : `one in ${digits(2 ** k)}. number ${digits(x - HOST + 1)} is the one.`); st.busy = false; if (k >= MANY) g.win({ say: was ? 'already here. ask for anything, somebody fits.' : `one in ${digits(2 ** k)}. it took ${digits(st.asked)}. somebody always comes.`, words: ['witness'] }); st.asked = 0;
  };
  const ready = () => st.step === 2 || st.step === 3 && st.W.length >= 3;
  const toss = () => { if (st.busy || st.step < 2) { g.sound.no(); if (st.step === 1 && !st.busy) g.say('no need. somebody here fits already.'); return false; } if (st.found >= 0 && st.step === 3) { g.say('change the wishes first.'); g.sound.no(); return false; } if (!ready()) { g.say('a wish or two more.'); g.sound.no(); return false; } if (st.step === 3 && !st.asked) { const old = here(st.W, st.n)[0]; if (old !== undefined) { there(old, true); return false; } } return true; };
  // A key held down says so by coming again and again. As good as a finger that stays.
  const press = () => { const again = g.t - (st.key ?? -9) < .25 * g.speed; st.key = g.t; if (!again) { if (toss()) one(); } else if (!st.hold && !st.busy && st.found < 0 && ready()) { st.hold = true; st.wait = 1; st.rate = 2; st.acc = 0; } };
  const one = () => { st.flip = 1; g.sound.slide([700, 1300], .12, .09); const x = come(); if (x >= 0) { st.hold = false; g.after(.35, () => there(x)); st.busy = true; } };

  function people(c, L) { // hundreds of them: one path
    const r = size(L); if (r > 8.5) return; const P = new Path2D(), n = st.n; for (let i = 0; i < n; i++) { const p = seat(i, L), q = Math.max(1.1, r * (1 + .25 * hash(i, 3))); P.moveTo(p.x + q, p.y); P.arc(p.x, p.y, q, 0, TAU); } c.fillStyle = BONE; c.fill(P); if (r > 3) { const E = new Path2D(); for (let i = 0; i < n; i++) { const p = seat(i, L), e = r * .2; for (const s of [-1, 1]) { E.moveTo(p.x + s * r * .36 + e, p.y - r * .1); E.arc(p.x + s * r * .36, p.y - r * .1, e, 0, TAU); } } c.fillStyle = COAL; c.fill(E); }
  }
  const tie = (c, a, b, yes, w = 7) => { const mx = (a.x + b.x) / 2 + (b.y - a.y) * .1, my = (a.y + b.y) / 2 - (b.x - a.x) * .1; rope(c, [a, { x: lerp(a.x, mx, .7), y: lerp(a.y, my, .7) }, { x: lerp(b.x, mx, .7), y: lerp(b.y, my, .7) }, b], { color: yes ? BRASS : ROSE, w, edge: 2.6, line: COAL, amp: .8, seed: a.x | 0 }); };
  function guest(c, x, L, t, big) { const p = spot(x, L), r = big ?? size(L), on = st.shake === x && st.shakeT > 0; critter(c, { x: p.x + (on ? Math.sin(st.shakeT * 60) * 7 : 0), y: p.y, r, color: big ? BRASS : BONE, seed: x % 97 + 3, mood: big ? 'love' : on ? 'sad' : ['calm', 'calm', 'happy', 'sleep'][x % 4] }, t, { line: INK }); }

  g.say('sun: they know each other. moon: they do not.'); g.after(3.4, () => { if (st.step === 1 && !st.busy) g.say('find who knows both suns, but not the moon.'); });
  return {
    par: 9,
    update(dt) {
      st.M += (Math.max(FIRST, st.n) - st.M) * (1 - Math.exp(-dt * 6)); if (st.flip > 0) st.flip = Math.max(0, st.flip - dt * 2.4); if (st.shakeT > 0) st.shakeT -= dt; st.show += (1 - st.show) * Math.min(1, dt * 3);
      if (st.hold && st.on !== 'coin' && g.t - st.key > .25 * g.speed) { st.hold = false; st.rate = 0; }
      if (st.hold && !st.busy) { st.wait += dt; if (st.wait > .4) { st.rate = Math.min(st.step === 2 ? 9 : 900, st.rate + dt * (3 + st.rate * 1.1)); st.acc += dt * st.rate; st.flip = 1; let k = 0; while (st.acc >= 1) { st.acc--; k++; const x = come(k > 1 || st.rate > 26); if (x >= 0) { there(x); break; } } if (st.rate > 26 && Math.floor(g.t * 14) !== st.tick) { st.tick = Math.floor(g.t * 14); g.sound.note(st.tick % 13 + Math.floor(Math.log2(st.n)), .09, 0, .2); } } }
    },
    under(c, t) {
      const L = lay(), F = g.full, r = size(L); burst(c, L.x, L.y, L.R * 1.03, L.R * 1.13, 90, { color: STEEL, w: 3.4, rough: .5, rot: t * .01 }); teeth(c, L.x, L.y, L.R + 2, 84, 11, { color: BONE, rot: -t * .008 }); c.fillStyle = NIGHT; c.strokeStyle = BONE; c.lineWidth = 5; c.beginPath(); c.arc(L.x, L.y, L.R, 0, TAU); c.fill(); c.stroke();
      if (st.n > 260 && !st.hold) g.film('forever-crowd', 3, q => people(q, L)); else people(c, L); c.fillStyle = DUSK; c.beginPath(); c.arc(L.x, L.y, IN, 0, TAU); c.fill(); c.strokeStyle = STEEL; c.lineWidth = 4; c.setLineDash([4, 10]); c.stroke(); c.setLineDash([]);
      const S = st.step === 1 && st.found < 0 ? Array.from({ length: st.n }, (_, i) => HOST + i) : st.found >= 0 ? [st.found] : st.seen >= HOST && st.asked && st.rate < 26 ? [st.seen] : []; for (const x of S) for (const [h, y] of st.W) if (knows(h, x)) tie(c, host(h, L), spot(x, L), y, S.length > 1 ? 5 : 8);
      if (r > 8.5) for (let i = 0; i < st.n; i++) if (HOST + i !== st.found) guest(c, HOST + i, L, t); if (S.length === 1 && st.found < 0) { const p = spot(S[0], L); c.strokeStyle = BONE; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, Math.max(12, r + 9), 0, TAU); c.stroke(); }
      if (st.found >= 0) { const p = spot(st.found, L), k = st.pop; burst(c, p.x, p.y, 34 * k, 62 * k, 18, { color: BONE, w: 4, rot: t * .5 }); guest(c, st.found, L, t, Math.max(1, 30 * k)); }
      for (let h = 0; h < HOST; h++) { const p = host(h, L), m = mark(h); if (m?.[1]) burst(c, p.x, p.y, 29, 43, 12, { color: BRASS, w: 5, rough: 0, rot: t * .3 }); else if (m) { c.fillStyle = ROSE; c.beginPath(); c.arc(p.x, p.y, 38, .5, TAU - .5, false); c.arc(p.x + 14, p.y, 31, TAU - .7, .7, true); c.fill(); } critter(c, { x: p.x, y: p.y, r: 25, color: !m ? PLAIN : m[1] ? BRASS : BONE, seed: 40 + h * 3, mood: st.found >= 0 && m ? (m[1] ? 'happy' : 'calm') : 'calm' }, t, { look: g.pointer, line: INK }); }
      // the coin
      const f = st.flip, sp = f > 0 ? Math.cos(f * TAU * 2) : 1, lift = Math.sin(clamp(f) * Math.PI) * (st.hold ? 16 : 60), side = f > 0 ? sp > 0 === (st.face === 0) : st.face === 0, dim = st.step < 2; c.save(); c.translate(L.cx, L.cy - lift); c.scale(1, Math.max(.06, Math.abs(sp))); if (dim) c.globalAlpha = .9; (side ? sun : moon)(c, 0, 0, L.r * .78, t, { rays: f <= 0 || Math.abs(sp) > .7 }); c.restore();
      wishes(c, L, t);
    },
    down(p) { const L = lay(); st.at = p; if (Math.hypot(p.x - L.cx, p.y - L.cy) < L.r * 1.15) { if (toss()) { st.hold = true; st.wait = 0; st.rate = 2; st.acc = 0; one(); } st.on = 'coin'; return; } st.on = 'crowd'; },
    up(p) { const L = lay(); st.hold = false; st.rate = 0; const o = st.on; st.on = null; if (o !== 'crowd' || st.busy || Math.hypot(p.x - st.at.x, p.y - st.at.y) > 40) return; let b = -1, q = 40; for (let h = 0; h < HOST; h++) { const s = host(h, L), d = Math.hypot(s.x - p.x, s.y - p.y); if (d < q) { q = d; b = h; } } if (b < 0 && st.step === 1) for (let i = 0; i < st.n; i++) { const s = seat(i, L), d = Math.hypot(s.x - p.x, s.y - p.y); if (d < q) { q = d; b = HOST + i; } } if (b >= 0) touch(b); },
    key(k) { const L = lay(), D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], all = [...Array(HOST + (st.step === 1 ? st.n : 0)).keys()].map(i => ({ i, ...spot(i, L) })); all.push({ i: -1, x: L.cx, y: L.cy }); if (D) { const o = st.cur ?? all[0]; let b = null, s = 1e9; for (const q of all) { const x = q.x - o.x, y = q.y - o.y, a = x * D[0] + y * D[1], z = Math.abs(x * D[1]) + Math.abs(y * D[0]); if (a > 4 && a + z * 2 < s) { s = a + z * 2; b = q; } } st.cur = b ?? o; g.sound.tick(); return true; } if ((k === 'Enter' || k === ' ') && st.cur) { if (st.cur.i < 0) press(); else if (!st.busy) touch(st.cur.i); return true; } },
    over(c, t) { if (!st.cur) return; c.strokeStyle = BONE; c.lineWidth = 4; c.setLineDash([9, 9]); c.lineDashOffset = -t * 30; c.beginPath(); c.arc(st.cur.x, st.cur.y, st.cur.i < 0 ? lay().r * 1.1 : 46, 0, TAU); c.stroke(); c.setLineDash([]); },
    hint() {
      if (st.busy) return null; const L = lay(); if (st.step === 1) return [{ from: () => spot(here(A, st.n)[0], lay()) }]; if (st.step === 2) return [{ from: { x: L.cx, y: L.cy } }];
      if (st.W.length >= MANY && st.found < 0) { g.say('press the coin, and do not let go.'); return [{ from: { x: L.cx, y: L.cy }, hold: true }]; /* one in 256: with single taps that takes all night */ } const h = [...Array(HOST).keys()].find(h => !mark(h)); return h === undefined ? null : [{ from: host(h, L) }]; },
    st, spot: x => spot(x, lay()), coin: () => ({ x: lay().cx, y: lay().cy }), answer: () => here(st.W, st.n)[0], HOST,
  };
  function touch(b) {
    if (b >= HOST) { if (fits(b, st.W)) return there(b); st.shake = b; st.shakeT = .4; g.sound.no(); g.say(!st.W.every(([h, y]) => !y || knows(h, b)) ? 'does not know both suns.' : 'knows the moon. not this one.'); return; }
    if (st.step < 3) { g.sound.note(b, .2); return; } const m = mark(b); if (st.found >= 0) { st.found = -1; st.asked = 0; } st.asked = 0; st.seen = -1; if (!m) { st.W.push([b, true]); g.sound.note(8, .25); } else if (m[1]) { m[1] = false; g.sound.note(3, .25); } else { st.W.splice(st.W.indexOf(m), 1); g.sound.pop(0); } st.W = st.W.map(w => w.slice());
  }
  function wishes(c, L, t) { // what is wanted, and under it what the last one brought
    const k = st.W.length, gap = Math.min(62, L.ww / Math.max(1, k)), r = Math.min(23, gap * .42), x0 = L.wx - (k - 1) / 2 * gap; if (!k) return; st.W.forEach(([h, y], i) => { const x = x0 + i * gap; medal(c, x, L.wy, r, y, t); if (st.step === 1 && st.found < 0) return; const s = st.found >= 0 ? st.found : st.asked ? st.seen : -1, Y = L.wy + r * 2 + 16; if (s < 0) { c.strokeStyle = STEEL; c.lineWidth = 3; c.setLineDash([4, 6]); c.beginPath(); c.arc(x, Y, r * .8, 0, TAU); c.stroke(); c.setLineDash([]); return; } const got = knows(h, s); medal(c, x, Y, r * .86, got, t, got === y); });
    if (st.step > 1) text(c, `one in ${digits(2 ** k)}`, L.wx, L.wy - r - 22, 26, { color: BONE, weight: 700 });
    if (st.step > 1 && st.asked) text(c, digits(st.asked), L.wx, L.wy + r * 3.6 + 26, 34, { color: BRASS, weight: 800 });
  }
  function medal(c, x, y, r, s, t, ok) { c.save(); if (ok === false) c.globalAlpha = .45; if (s) { burst(c, x, y, r * .72, r * 1.05, 10, { color: BRASS, w: r * .14, rough: 0 }); c.fillStyle = BRASS; c.beginPath(); c.arc(x, y, r * .62, 0, TAU); c.fill(); } else { c.fillStyle = ROSE; c.beginPath(); c.arc(x, y, r * .85, .6, TAU - .6); c.arc(x + r * .34, y, r * .66, TAU - .85, .85, true); c.fill(); } c.restore(); if (ok) { c.strokeStyle = BONE; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, r * 1.12, 0, TAU); c.stroke(); } }
}
