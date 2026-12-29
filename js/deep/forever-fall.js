// König, 1927. A tree with no floor. At every fork only a few ways on; so if there is endlessly much below you, there is endlessly much below one of them.
// Stones are dropped into every way. A stone that lands says how deep it was. A stone that does not land says nothing: you have to work it out from the others.
import { TAU, clamp, ease, hash, lerp } from '../util.js';
import { INK, blob, smooth, text } from '../ink.js';
import { critter, hero } from '../critter.js';
import { ASH, BLOOD, SOOT, gaze, gouge, relief } from './cut.js';
import { BONE, BRASS, COAL, DUSK, HAZE, LAPIS, NIGHT, ROSE, STEEL, VERDIGRIS, bend, digits, night, tag, tube } from './forever-cut.js';

const FORKS = [[4, 0], [0, 23], [310, 0, 9], [0, 2604], [140, 52008, 0], [0, 0]]; // what is below each way: a number of dots, or 0 for no end. Always at least one 0, or it would not be this tree
const rate = 1.75, deep = t => t <= .25 ? 0 : Math.exp((t - .25) * rate); // how far the stones are

export function fall(g) {
  // world: y grows downwards for ever, but the camera forgets what is above. Every fork is at 0, 0 of its own.
  const st = { k: 0, t: 0, y: 0, x: 0, mode: 'in', depth: 0, fell: 0, from: 0, cam: 0, v: 0, ways: [], best: 0, tried: 0, shaft: 0, zoom: 0, cx: 0, path: [], busy: true, low: 0 };
  const W = () => Math.min(g.hw * (g.tall ? .98 : .62), 460), DROP = 420, top = () => -g.hh * .46, spread = n => n === 2 ? [-.56, .56] : [-.74, 0, .74], wide = 62;
  const fork = () => { const F = FORKS[st.k] ?? [0], X = spread(F.length); st.ways = F.map((L, i) => ({ L, i, x: X[i] * W(), shut: 0, n: 0, t0: .15 * i, seed: st.k * 7 + i })); st.t = 0; };
  const curve = w => bend({ x: 0, y: 34 }, { x: w.x * .3, y: 150 }, { x: w.x, y: 90 }, { x: w.x, y: DROP * .72 }, 12);
  fork();

  // Things in the walls, one for every so many units of the way down. They were here first.
  const NICHE = [
    (c, t, i) => gaze(c, 0, 0, 30, { t: t + i, look: { x: 0, y: 0 }, open: (t * .5 + i * .3) % 4 < .14 ? .02 : 1, iris: [BRASS, ROSE, VERDIGRIS][i % 3] }),
    c => { const P = Array.from({ length: 40 }, (_, k) => { const a = k * .42, r = 32 * .945 ** k; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; }); c.strokeStyle = BONE; c.lineWidth = 4; c.stroke(smooth(P)); const Q = new Path2D(); for (let k = 0; k < 18; k++) { const a = k * .42, r = 32 * .945 ** k; gouge(Q, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * r * .7, Math.sin(a) * r * .7, 1.6); } c.fillStyle = BONE; c.fill(Q); }, // an ammonite
    (c, t) => { relief(c, blob(0, 0, 30, { n: 24 }), { fill: BONE, lw: 4 }); c.strokeStyle = COAL; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); c.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); } c.moveTo(0, 0); c.lineTo(0, -18); c.moveTo(0, 0); c.lineTo(Math.cos(-t * 4) * 14, Math.sin(-t * 4) * 14); c.stroke(); }, // a clock, going the wrong way
    c => { c.fillStyle = BONE; c.fillRect(-46, 24, 92, 5); [[-40, 13, 40, LAPIS], [-24, 11, 48, ROSE], [-11, 15, 34, BRASS], [7, 10, 46, BONE], [20, 14, 42, VERDIGRIS]].forEach(([x, w, h, f]) => relief(c, new Path2D(`M${x} 24V${24 - h}h${w}V24Z`), { fill: f, lw: 3 })); }, // a shelf
    (c, t, i) => { critter(c, { x: 0, y: 4, r: 22, color: [ROSE, BRASS, '#5b7bff'][i % 3], seed: i % 50 + 3, mood: 'wow' }, t, { line: INK }); }, // somebody who lives here
    c => { const P = new Path2D(); gouge(P, -40, 0, 34, 0, 3.2); for (let i = 0; i < 7; i++) { const x = -22 + i * 8, h = 19 - i * 1.6; gouge(P, x, 0, x + 7, -h, 1.9); gouge(P, x, 0, x + 7, h, 1.9); } gouge(P, 32, 0, 46, -13, 2.6); gouge(P, 32, 0, 46, 13, 2.6); c.fillStyle = BONE; c.fill(P); relief(c, new Path2D('M-34 -13L-52 0L-34 13Q-26 0 -34 -13Z'), { fill: COAL, lw: 3 }); }, // a fish. it is a long story
    (c, t) => { relief(c, new Path2D('M-26 -8H20V16Q18 26 8 26H-14Q-24 26 -26 16Z'), { fill: LAPIS, lw: 3.5 }); c.strokeStyle = BONE; c.lineWidth = 4; c.beginPath(); c.arc(24, 6, 10, -1.4, 1.5); c.stroke(); const f = t % 1; c.globalAlpha = 1 - f; c.lineWidth = 3; c.beginPath(); c.moveTo(-4, -16 - f * 12); c.quadraticCurveTo(6, -24 - f * 12, -2, -34 - f * 12); c.stroke(); }, // tea
  ];

  const R0 = 84; // storeys of the grain
  function earth(c, F, t) { // long cuts, going down with the grain
    const H = 150, o = st.cam, P = [new Path2D(), new Path2D()], n = Math.ceil(F.w / 26) + 1, i0 = Math.floor((F.x + st.cx) / 26); c.fillStyle = NIGHT; c.fillRect(F.x, F.y, F.w, F.h);
    for (let r = Math.floor((F.y + o) / H) - 2; r * H - o < F.y + F.h; r++) for (let k = 0; k <= n; k++) { const i = i0 + k, q = hash(r, i, 2), x = i * 26 - st.cx + 10 * Math.sin(r * .9 + i * .35) - 13, x2 = i * 26 - st.cx + 10 * Math.sin((r + 1) * .9 + i * .35) - 13, y = (r + .5 * (i & 1) + q * .2) * H - o; gouge(P[hash(r, i, 8) > 0 ? 1 : 0], x, y, x2, y + H * (.9 + .3 * q), 2.6 + q, 5 * q); }
    c.fillStyle = DUSK; c.fill(P[0]); c.fillStyle = HAZE; c.fill(P[1]);
  }
  const shape = (x, y0, y1, w) => { const P = [], a = Math.floor((y0 + st.cam) / R0), b = Math.ceil((y1 + st.cam) / R0); for (let r = a; r <= b; r++) P.push({ x: x - w + hash(r, 11) * 5, y: clamp(r * R0 - st.cam, y0, y1) }); for (let r = b; r >= a; r--) P.push({ x: x + w + hash(r, 12) * 5, y: clamp(r * R0 - st.cam, y0, y1) }); return smooth(P, false); };
  function hollow(c, F, t) { // the tree is hollow, and red
    const y = st.y - st.cam, X = st.x - st.cx, far = F.y + F.h + 90, up = F.y - 90, A = [], end = Math.min(far, st.floor ? st.floor - st.cam : far), add = (...a) => { const P = shape(...a); A.push(P); };
    if (y > up - DROP * 2) { add(X, up, y, wide); for (const w of st.ways) { const q = curve(w).map(p => ({ x: X + p.x, y: y + p.y })); A.push(tube(q, f => lerp(40, wide, f ** .6))); add(X + w.x, y + DROP * .66, st.mode !== 'fall' || st.go === w ? end : y + DROP * 2, wide); } A.push(blob(X, y + 4, 100, { shape: 'blob', seed: st.k + 5, n: 26, sy: .88, amp: 0 })); }
    else add(X + (st.go?.x ?? 0), up, end, wide);
    c.lineJoin = 'round'; c.lineCap = 'butt'; const all = (w, col, dash) => { c.strokeStyle = col; c.lineWidth = w; if (dash) c.setLineDash(dash); for (const P of A) c.stroke(P); if (dash) c.setLineDash([]); };
    all(168, HAZE); all(160, NIGHT); all(132, HAZE); all(124, NIGHT); all(98, STEEL); all(90, NIGHT); // the grain parts around it
    const P = new Path2D(), T = new Path2D(), lane = st.y - st.cam > up - DROP * 2 && st.mode !== 'fall' ? X : X + (st.go?.x ?? 0); // small roots, feeling about in the dark
    for (let r = Math.floor((up + st.cam) / 165) - 1; r * 165 - st.cam < far; r++) { const yy = r * 165 - st.cam + hash(r, 21) * 30, s = r & 2 ? 1 : -1; if ((yy > y - 70 && yy < y + DROP * 2.1) || yy > end - 60 || (r & 1) === 0 && hash(r, 22) > .5) continue; twig(P, T, lane + s * (wide + 14), yy, TAU / 4 - s * (.95 + .3 * hash(r, 23)), 128 + 30 * hash(r, 24), 4, r * 7 + s, 8); }
    if (y > up - DROP * 2) for (const s of [-1, 1]) twig(P, T, X + s * 96, y - 8, TAU / 4 - s * 1.75, 150, 4, st.k * 9 + s, 9);
    c.strokeStyle = NIGHT; c.lineWidth = 15; c.stroke(P); c.strokeStyle = BONE; c.lineWidth = 4; c.stroke(P); c.fillStyle = BLOOD; c.fill(P); c.fillStyle = ROSE; c.fill(T);
    all(66, BONE); all(57, BLOOD); all(48, COAL, [3, 15]); all(36, BLOOD); all(9, BONE); c.fillStyle = COAL; for (const P of A) c.fill(P);
    const f = st.v / 2600; if (f > .1) { const P = new Path2D(), x0 = st.hx - st.cx; for (let i = 0; i < 16; i++) { const x = x0 + hash(i, 3) * wide * .8, L = 90 + 420 * f, s = (hash(i, 5) + 1.4) * .6, q = ((-st.cam * s + i * 311) % (F.h + L) + F.h + L) % (F.h + L); gouge(P, x, F.y + q - L, x, F.y + q, 1.8); } c.fillStyle = STEEL; c.fill(P); }
  }
  function walls(c, F, t) { // who looks out
    const H = 330, fy = st.y - st.cam; for (let r = Math.floor((F.y + st.cam) / H) - 1; r * H - st.cam < F.y + F.h + H; r++) { const y = r * H - st.cam + hash(r, 2) * 50, s = r % 2 ? 1 : -1, x = (st.go ? st.x + st.go.x : st.x) - st.cx + s * (wide + 172 + (hash(r, 4) + 1) * 20); if ((y > fy - 60 && y < fy + DROP * 2 + 90) || Math.abs(x) > F.w / 2 + 20) continue; c.save(); c.translate(x, y); const B = blob(0, 0, 70, { shape: 'blob', seed: r & 63, n: 24, amp: 0, sy: .85 }); c.strokeStyle = NIGHT; c.lineWidth = 26; c.stroke(B); c.strokeStyle = STEEL; c.lineWidth = 5; c.stroke(B); c.fillStyle = COAL; c.fill(B); NICHE[((r * 5 + (r >> 2)) % NICHE.length + NICHE.length) % NICHE.length](c, t, Math.abs(r)); c.restore(); }
  }
  // What the stones say so far.
  function plaques(c, t) {
    if (st.mode !== 'fork') return; const y = st.y - st.cam;
    for (const w of st.ways) { const x = st.x - st.cx + w.x, q = clamp((st.t - w.t0) * 3); if (q <= 0) continue; const Y = y + DROP * .68, s = g.tall ? 36 : 30;
      if (w.shut) { const k = ease.back(clamp((st.t - w.shut) * 3)); for (let i = 0; i < 3; i++) { c.save(); c.translate(x, y + DROP * .84 + i * 40 + (1 - k) * 260); c.rotate([-.13, .1, -.07][i]); const B = new Path2D(`M${-wide - 22} -14L${wide + 20} -12L${wide + 24} 12L${-wide - 20} 14Z`); relief(c, B, { fill: '#c9b48a', line: COAL, lw: 5, grain: { rot: .02, gap: 7, w: 1, color: COAL, from: -1 }, r: 90 }); c.fillStyle = COAL; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * (wide + 8), 0, 3.4, 0, TAU); c.fill(); } c.restore(); } tag(c, digits(w.L), x, Y, s, { fill: BONE, color: COAL, line: COAL }); }
      else { const n = w.n; for (let i = 0; i < 3; i++) { const f = (st.t * 1.6 + i / 3) % 1, P = blob(x + hash(i, w.seed) * 18, Y + 40 + f * f * (g.full.h - Y), 7 - i, { n: 8, seed: i + 1 }); c.fillStyle = BONE; c.fill(P); } tag(c, digits(n), x, Y, s, { fill: SOOT, line: BRASS, color: BRASS }); } }
  }
  function floor(c, t) { // the end of a way that has one
    if (!st.floor) return; const y = st.floor - st.cam, x = st.hx - st.cx; if (y > g.full.y + g.full.h + 100) return; const P = new Path2D(); for (let i = 0; i < 9; i++) gouge(P, x - wide + i * 3, y - 4 - i * 6, x + wide - i * 9, y - 3 - i * 5, 5 - i * .4, i % 2 ? 5 : -4); c.fillStyle = BONE; c.fill(P);
    critter(c, { x: x + 34, y: y - 66, r: 19, color: ROSE, seed: 21 + st.k, mood: st.mode === 'bottom' ? 'happy' : 'sleep' }, t, { line: INK });
  }
  // In the end: the whole of it from far away. Every storey is a bit smaller than the one above, so there is place for all of them; and so one can fall into it for ever, too.
  function whole(c, F, t) {
    const q = .76, z = st.fell * .55, yL = g.hh * .93, H = g.hh * 1.92, S = Math.min(g.hw * 1.25, 560), k0 = Math.floor(z) - 3, at = k => { const m = q ** (k - z); return { x: S * .3 * hash(k, 77) * m, y: yL - H * m, m }; };
    c.save(); c.globalAlpha = clamp(st.zoom * 1.6); c.fillStyle = NIGHT; c.fillRect(F.x, F.y, F.w, F.h); g.film('forever-night', 6, (q, t) => night(q, F, t, { x: 0, y: yL, turn: .02 })); c.globalAlpha = clamp(st.zoom * 2 - .6); const T = [[new Path2D(), new Path2D()], [new Path2D(), new Path2D()]], G = [];
    for (let k = k0; k < z + 22; k++) { const a = at(k), b = at(k + 1), h = b.y - a.y; for (let i = 0; i < 6; i++) { const f = i / 6, e = f * f * (3 - 2 * f); G.push({ x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, f), w: 15 * lerp(a.m, b.m, f) + .6 }); }
      for (const s of [-1, 1]) if (s === (k % 2 ? 1 : -1) || hash(k, 5) > -.3) twig(...T[k & 1], a.x, a.y, TAU / 4 - s * (1.12 + .16 * hash(k, s)), S * (.62 + .12 * hash(k, s + 4)) * a.m, 6, k * 31 + s, 11 * a.m); }
    T.forEach(([P, tips], i) => { c.fillStyle = BLOOD; c.strokeStyle = BONE; c.lineWidth = 2.4; c.stroke(P); c.fill(P); c.fillStyle = i ? BONE : ROSE; c.fill(tips); });
    const w = tube(G, G.map(p => p.w)); c.fillStyle = BRASS; c.strokeStyle = COAL; c.lineWidth = 12; c.stroke(w); c.strokeStyle = BONE; c.lineWidth = 5; c.stroke(w); c.fill(w); const P = new Path2D(); for (let i = 1; i < G.length; i++) if (G[i].w > 2) gouge(P, G[i - 1].x - G[i].w * .3, G[i - 1].y, G[i].x + G[i].w * .3, G[i].y, G[i].w * .12); c.fillStyle = COAL; c.fill(P);
    const k = z + 1.3, a = at(Math.floor(k)), b = at(Math.floor(k) + 1), f = k % 1, e = f * f * (3 - 2 * f); c.translate(lerp(a.x, b.x, e), lerp(a.y, b.y, f)); brolly(c, 30, t); hero(c, 0, 0, 30, t, { mood: 'happy', gifts: g.gifts }); c.restore();
  }
  const twig = (P, T, x, y, a, L, n, seed, w) => { if (L < 4 || n < 1) { const r = Math.min(9, w * 1.6 + 1); T.moveTo(x + r, y); T.arc(x, y, r, 0, TAU); return; } const l = L * (.5 + .1 * hash(seed, 1)), X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; gouge(P, x, y, X, Y, w, l * .1 * hash(seed, 2)); for (const s of [-1, 1]) if (n > 1 || s > 0) twig(P, T, X - Math.cos(a) * l * .12, Y - Math.sin(a) * l * .12, a + s * (.42 + .14 * hash(seed, s + 3)), L * .62, n - 1, seed * 3 + s, w * .72); };

  st.y = 0; st.cam = -g.hh * 4; st.hx = 0; st.hy = -g.hh * 4.2; st.v = 1500;
  g.say('a tree with no floor. you are falling down it.');
  // One long note going down, and another behind it, and another: it always falls and never gets lower.
  let hum = 0; const howl = dt => { hum -= dt; if (st.v > 500 && hum <= 0) { hum = .42; g.sound.slide([880, 620, 430, 300, 205], 1.5, .05, 'triangle'); g.sound.slide([440, 310, 215, 150, 102], 1.5, .05, 'triangle'); } };
  const land = () => { st.mode = 'fork'; st.t = 0; st.v = 0; st.cam = st.y - top(); st.busy = false; g.sound.boing(); for (const w of st.ways) g.sound.tick(); if (st.k === 0) g.say('a stone went down every way. listen.'); if (st.k === 1) g.say('a stone that never lands says nothing.'); if (st.k === 2) g.say('endlessly much below you. it has to be somewhere.'); if (st.k === 4) g.say('this may take a while. or you could think.'); if (st.k === 5) g.say(''); };
  const jump = async w => {
    if (st.busy || st.mode !== 'fork') return; if (w.shut) { g.sound.no(); g.say(`${digits(w.L)}, and then a floor.`); w.kick = 1; return; }
    st.busy = true; st.mode = 'fall'; st.go = w; const at = { x: st.x, y: st.y }, P = curve(w), o = { f: 0 }; g.sound.whoosh(.5); g.say(''); 
    st.v = 300; await g.tween(o, { f: 1 }, .55, ease.in, () => { const q = o.f * 12, i = Math.min(11, Math.floor(q)), a = P[i], b = P[i + 1]; st.hx = at.x + lerp(a.x, b.x, q - i); st.hy = at.y + lerp(a.y, b.y, q - i) - 10; st.cam = lerp(st.cam, st.hy - top() * .2, .12); });
    const sec = w.L ? 1.1 + Math.log10(w.L) * .3 : st.k === FORKS.length - 1 ? 4.4 : 1.2 + st.k * .14, D = sec * 1750, y0 = st.hy, d0 = st.depth, add = w.L || [12, 90, 1100, 9400, 210000, 6e13][st.k]; st.floor = w.L ? y0 + D + 60 : 0;
    const p = { f: 0 }; let was = y0; st.cam0 = st.cam - y0; await g.tween(p, { f: 1 }, sec, f => f < .25 ? f * f * 2 : f - .125 > .875 ? 1 : (f - .125) / .875 * 1.0, f => { const y = y0 + D * p.f; st.v = lerp(st.v, 2600, .1); st.hy = y; st.cam = y + lerp(st.cam0, -top() * .2, clamp(p.f * 5)); st.depth = d0 + Math.floor(w.L ? add * p.f : add ** p.f); was = y; });
    if (w.L) { // a floor
      st.v = 0; st.mode = 'bottom'; st.tried++; g.sound.noise(.12, 160, .5); g.sound.boing(); g.sparks(st.hx, st.floor - st.cam - 30, 12, [BONE, ASH]); g.say(`${digits(w.L)} down. a floor. up again.`); await g.wait(1.5);
      const b = { f: 0 }, y1 = st.hy; g.sound.slide([200, 380, 760], .7, .15, 'triangle'); await g.tween(b, { f: 1 }, .8, ease.inOut, () => { st.hy = lerp(y1, y0, b.f); st.cam = st.hy + lerp(-top() * .2, -top(), b.f); st.v = 0; }); await g.tween(st, { hx: at.x, hy: at.y, cam: at.y - top() }, .3); st.depth = d0; st.floor = 0; w.shut = w.shut || st.t; w.n = w.L; st.mode = 'fork'; st.go = null; st.busy = false; return;
    }
    st.path.push(w.i); st.k++;
    if (st.k < FORKS.length) { st.x = st.hx; st.y = st.hy + 900; fork(); st.go = null; const l = { y: st.hy }, c0 = st.cam - st.hy; await g.tween(l, { y: st.y - 14 }, .5, ease.linear, f => { st.hy = l.y; st.cam = st.hy + lerp(c0, 14 - top(), ease.inOut(f)); }); land(); return; }
    g.say('nobody is going to stop you.'); await g.wait(1.2); g.tween(st, { zoom: 1 }, 1.6); g.win({ say: 'there was always a way that never ends.', words: ['ray'] });
  };
  const way = p => { let b = null, q = 1e9; for (const w of st.ways) { const y = st.y - st.cam, d = Math.min(...curve(w).map(a => Math.hypot(st.x - st.cx + a.x - p.x, y + a.y - p.y)), p.y > y + DROP * .6 ? Math.abs(p.x - st.x + st.cx - w.x) : 1e9); if (d < q) { q = d; b = w; } } return q < 110 ? b : null; };
  const mid = w => ({ x: st.x - st.cx + w.x, y: st.y - st.cam + DROP * .68 }), sure = () => { const O = st.ways.filter(w => !w.shut); return O.length === 1 ? O[0] : null; };
  (async () => { const a = st.hy, o = { f: 0 }; await g.tween(o, { f: 1 }, 2.3, ease.linear, () => { st.hy = lerp(a, st.y - 14, o.f); st.cam = st.hy + lerp(-top() * .2, 14 - top(), ease.inOut(clamp(o.f * 3 - 2))); st.depth = Math.floor(o.f * 7); }); land(); })();
  return {
    par: 8,
    update(dt) {
      howl(dt); if (st.zoom) st.fell += dt; st.cx += (st.hx - st.cx) * (1 - Math.exp(-dt * 7)); if (st.mode !== 'fork' || g.layer) return; st.t += dt;
      for (const w of st.ways) { if (w.shut) continue; const t = st.t - w.t0; w.n = Math.floor(deep(t)); if (w.L && w.n >= w.L) { w.n = w.L; w.shut = st.t; g.sound.noise(.07, 300, .5); g.sound.note(2 + st.k, .3); if (sure() && st.k === 2) g.say('two have a floor. so the third…'); } else if (Math.floor(t * 5) !== w.beat) { w.beat = Math.floor(t * 5); if (t > 0 && t < 9) g.sound.note(w.beat % 12 + 6, .07 / (1 + t * .3), 0, .15); } }
      if (st.k === 5 && st.t > 6 && !st.both) { st.both = true; g.say('neither lands. maybe neither ever will. pick.'); }
    },
    under(c, t) { const F = g.full; if (st.zoom < 1) { earth(c, F, t); hollow(c, F, t); walls(c, F, t); floor(c, t); plaques(c, t); faller(c, t); gauge(c, F); } if (st.zoom > 0) whole(c, F, t); },
    down(p) { st.at = p; }, move(p) { if (st.mode === 'fork') st.over = way(p); }, up(p) { const w = way(p); if (w && st.mode === 'fork') jump(w); },
    key(k) { const O = st.ways; if (st.mode !== 'fork' || !O.length) return; const D = { ArrowLeft: -1, ArrowRight: 1 }[k]; if (D) { st.over = O[clamp((st.over ? O.indexOf(st.over) : D > 0 ? -1 : O.length) + D, 0, O.length - 1)]; g.sound.tick(); return true; } if (st.over && ['Enter', ' ', 'ArrowDown'].includes(k)) { jump(st.over); return true; } },
    hint() { if (st.mode !== 'fork' || st.busy) return null; const s = sure() ?? (st.k === 5 ? st.ways[0] : null); if (s) return [{ from: () => mid(s) }]; g.say('wait for a stone to land.'); return [{ from: () => mid(st.ways.reduce((a, b) => (a.L || 1e9) < (b.L || 1e9) ? a : b)) }].slice(0, 0); },
    st, mid, sure,
  };
  function faller(c, t) {
    const x = st.hx - st.cx, y = st.hy - st.cam, up = st.v > 200, r = 25; c.save(); c.translate(x, y);
    if (up) { c.rotate(Math.sin(t * 5) * .1); brolly(c, r, t); }
    hero(c, 0, up ? 0 : -r * 1.2, r, t, { mood: st.mode === 'bottom' ? 'sad' : up ? 'wow' : 'calm', look: up ? null : g.pointer, gifts: g.gifts }); c.restore();
    if (st.over && st.mode === 'fork' && !st.over.shut) { const q = curve(st.over), Y = st.y - st.cam; c.strokeStyle = BRASS; c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([2, 14]); c.lineDashOffset = -t * 40; c.stroke(smooth(q.map(p => ({ x: st.x - st.cx + p.x, y: Y + p.y })))); c.setLineDash([]); }
  }
  function gauge(c, F) { const y = -g.hh + 26; text(c, digits(st.depth), 0, y, Math.min(34, 190 / digits(st.depth).length), { color: BONE, weight: 800, outline: COAL }); }
  function brolly(c, r, t) { c.save(); c.scale(r / 25, r / 25); const o = 1 + Math.sin(t * 22) * .03; c.strokeStyle = COAL; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(22, 0); c.lineTo(22, -78); c.stroke(); c.strokeStyle = BONE; c.lineWidth = 5; c.stroke(); relief(c, new Path2D(`M${-34 * o} -74Q${-28 * o} -112 22 -116Q${72 * o} -112 ${78 * o} -74Q60 -86 46 -74Q22 -88 2 -74Q-16 -86 ${-34 * o} -74Z`), { fill: BRASS, lw: 4 }); c.restore(); }
}
