// Strike anything and it sings all its songs at once. The quick ones tire first. Wait, and only the slowest is left: one half of the
// crowd goes up while the other goes down, and where the tide turns is where the thing is thinnest. (Miroslav Fiedler, 1973.)
import { TAU, clamp, ease, hash, lerp, rng, shuffle, toSegment } from '../util.js';
import { isConnected } from '../graph.js';
import { blob, hand } from '../ink.js';
import { lovers, songsOf } from './drum-maths.js';
import { BLOOD, BONE, BRASS, COAL, burst, gaze, gouge, hatch } from './cut.js';
import { DOWN, LIFT, NIGHT, SKIN, UP, cutline, fringe, oval, sing, string, tint, trace, voice } from './drum-art.js';

const CUTS = 3, G0 = lovers();
export function tide(g) {
  const n = G0.n, x = new Float64Array(n), v = new Float64Array(n), N = [], E = G0.edges.map(([a, b], i) => ({ a, b, i, on: true, grow: 1, ring: 0 }));
  const st = { cuts: 0, tries: 0, env: 1, loud: 0, pure: 0, told: 0, struck: 0, aim: null, press: false, part: 0, done: false, wait: 0, cur: -1, locked: false, snips: [] }; let S, q, p, B, W;
  const lay = () => { const T = g.tall; B = T ? { rx: g.hw * .84, ry: g.hh * .73, y: -g.hh * .1, sun: [0, -g.hh * .5], moon: [0, g.hh * .4], R: 236 } : { rx: Math.min(g.hw * .62, 440), ry: g.hh * .86, y: -4, sun: [-Math.min(g.hw * .52, 330), 0], moon: [Math.min(g.hw * .52, 330), 0], R: Math.min(292, g.hh * .84) }; B.f = oval(B.rx, B.ry, 2.1); seat(); };
  // Nobody knows where they belong: thrown in, and pushed apart until nobody stands on anybody.
  const R = rng(23), mess = Array.from({ length: n }, (_, i) => { const a = i * 2.39996 + R() * .5, r = Math.sqrt((i + .5) / n); return { x: Math.cos(a) * r, y: Math.sin(a) * r }; }); let who;
  function mix(P) { let best, m = -1e9; const free = (o, [a, b]) => { const A = P[o[a]], C = P[o[b]]; let d = 70; P.forEach((q, i) => { if (i !== o[a] && i !== o[b]) d = Math.min(d, toSegment(q, A, C).d); }); return d + Math.min(260, Math.hypot(A.x - C.x, A.y - C.y)) * .3; }; const near = P.map((o, i) => P.map((q, j) => [Math.hypot(o.x - q.x, o.y - q.y), j]).filter(q => q[1] !== i).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => q[1])); for (let k = 0; k < 700; k++) { const o = shuffle(P.map((_, i) => i), R), k13 = o.map((w, i) => i).reduce((s, i) => (s[o[i]] = i < 13, s), []), v = near.reduce((s, L, i) => s + L.filter(j => k13[i] !== k13[j]).length, 0) + Math.min(...G0.waist.map(w => free(o, G0.edges[w]))) * .45; if (v > m) { m = v; best = o; } } return best; } // the two crowds as well stirred as they will go, and the three lines that matter lying free
  function seat() {
    const P = mess.map(m => ({ x: m.x * (B.rx - 60), y: m.y * (B.ry - 80) })), min = 112; for (let k = 0; k < 260; k++) { for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = P[j].x - P[i].x, dy = P[j].y - P[i].y, d = Math.hypot(dx, dy) || 1; if (d < min) { const s = (min - d) / d * .25; P[i].x -= dx * s; P[i].y -= dy * s; P[j].x += dx * s; P[j].y += dy * s; } } for (const o of P) { const d = Math.hypot(o.x / (B.rx - 52), o.y / (B.ry - 78)); if (d > 1) { o.x /= d; o.y /= d; } } }
    who ??= mix(P); for (let i = 0; i < n; i++) { const o = P[who[i]], [cx, cy] = i < 13 ? B.sun : B.moon, [u, w] = G0.pos[i]; N[i] = Object.assign(N[i] ?? { i }, { mx: o.x, my: o.y + B.y, gx: cx + u * B.R, gy: cy + w * B.R }); }
  }
  // live: who is there to be seen and cut. kept: who has not been cut for good. A wrong line is away for a moment only: it goes on sounding, and it goes on counting.
  const live = () => E.filter(e => e.on), kept = () => E.filter(e => !e.gone), graph = L => ({ n, edges: L.map(e => [e.a, e.b]) });
  const retune = () => { S = songsOf(graph(kept())); W = S.map(s => 2.3 * Math.sqrt(s.note / S0)); q = S.map(m => m.move.reduce((s, y, i) => s + y * x[i], 0)); p = S.map(m => m.move.reduce((s, y, i) => s + y * v[i], 0)); }, S0 = songsOf(G0)[1].note, HZ = k => 104 * Math.sqrt(S[k].note / S0);
  retune(); lay();
  const at = i => { const o = N[i], f = ease.inOut(st.part), y = st.done ? 0 : clamp(x[i] / st.env, -1, 1) * 30 * st.loud; return { x: lerp(o.mx, o.gx, f), y: lerp(o.my, o.gy, f) - y }; }, r = () => lerp(27, 25, st.part), level = i => st.done ? (i < 13 ? .72 : -.72) + .2 * Math.sin(g.t * 2.2) : clamp(x[i] / st.env, -1, 1) * st.loud;
  const strike = i => {
    st.struck++; st.wait = 0; S.forEach((m, k) => { if (k) p[k] += 900 * m.move[i]; }); g.sound.noise(.06, 150, .5); N[i].hit = 1;
    const loudest = S.map((m, k) => [Math.abs(m.move[i]) * (k === 1 ? 1.6 : 1), k]).slice(1).sort((a, b) => b[0] - a[0]).slice(0, 9); if (!loudest.some(l => l[1] === 1)) loudest.push([.12, 1]);
    if (g.sound.ok()) for (const [a, k] of loudest) { const f = HZ(k); if (f < 30) continue; const d = clamp(3.2 / S[k].note, .5, 8); g.sound.tone(f, a * .2, d, 0, .004); if (k === 1) for (const m of [2, 3, 4]) g.sound.tone(f * m, a * .22 / m, d * .8, 0, .02); } // the quick ones die quickly, to the ear as well
    if (st.told === 0) { st.told = 1; g.say('that was all its songs at once. now wait.'); } };
  // The slowest song by itself, without all the others that hide it at first.
  const alone = () => { q.fill(0); p.fill(0); p[1] = 190; st.wait = 0; st.told = 3; };
  // There is one way only to do it with three cuts (tests/drum.test.js counts them all), so a wrong line can grow back at once, and say why. Guessing costs nothing: the hand gives it all away after three tries anyway. But whoever goes on guessing is shown what there is to see.
  const wrong = e => { st.tries++; g.sound.no(); if (st.tries % 3 === 0) { alone(); g.say(`${kept().length} lines, and ${['', 'one of them counts', 'two of them count', 'three of them count'][CUTS - st.cuts]}. watch who moves together.`); } else g.say(st.told < 2 ? 'that one holds a crowd together. strike a dot first.' : 'same colour at both ends. they belong together.'); g.after(.35, () => { g.sound.boing(); e.on = true; e.grow = 0; g.tween(e, { grow: 1 }, .5, ease.back); }); };
  const cut = e => {
    st.aim = null; const good = torn().includes(e), A = at(e.a), C = at(e.b), old = HZ(1); st.snips.push({ A, C, t: 0, c: [tint(level(e.a)), tint(level(e.b))] }); e.on = false; g.sound.snip(); g.sparks((A.x + C.x) / 2, (A.y + C.y) / 2, 7, [BONE, BLOOD]); if (!good) return wrong(e); e.gone = true; st.cuts++; retune(); if (!isConnected(graph(kept()))) return finish(); const now = HZ(1); if (now > 1 && now < old - .5) { g.sound.slide([old * 2, now * 2], .8, .24, 'triangle', .1); g.sound.slide([old, now], .8, .2, 'sine', .1); } g.say(st.cuts === 1 ? 'yes. did you hear? it got slower.' : 'slower still. one more.'); };
  const finish = () => {
    st.done = true; st.locked = true; g.say(''); g.sound.whoosh(1); g.sound.noise(.5, 80, .7); for (let i = 0; i < 5; i++) { sing(g, 104 * [1, 1.5, 2, 3, 4][i], .2, 3, .5 + i * .16, .05); } g.tween(st, { part: 1 }, 1.9, ease.linear); g.after(2.3, () => g.win({ say: 'the slowest song knows where it is thinnest.', words: ['fiedler'] })); };
  const pick = pt => { if (st.locked) return null; let b = null, d = Math.max(34, 26 / g.s); for (const e of live()) { const A = at(e.a), C = at(e.b), k = toSegment(pt, A, C); if (k.f < .02 || k.f > .98) continue; const twist = level(e.a) * level(e.b) < -.02 ? 7 : 0; if (k.d - twist < d) { d = k.d - twist; b = e; } } return b; };
  const hit = pt => { let b = -1, d = 36; for (let i = 0; i < n; i++) { const o = at(i), k = Math.hypot(o.x - pt.x, o.y - pt.y); if (k < d) { d = k; b = i; } } return b; };
  const torn = () => { const sign = i => S[1].move[i] > 0; return live().filter(e => sign(e.a) !== sign(e.b)); };
  const middle = e => () => { const A = at(e.a), C = at(e.b), P = N.map((_, i) => at(i)); let best = null, m = -1; for (let f = .15; f < .86; f += .05) { const q = { x: lerp(A.x, C.x, f), y: lerp(A.y, C.y, f) }; let d = 60; for (const o of live()) if (o !== e) d = Math.min(d, toSegment(q, P[o.a], P[o.b]).d); for (const o of P) d = Math.min(d, Math.hypot(o.x - q.x, o.y - q.y) - 30); if (d > m) { m = d; best = q; } } return best; }; // where a finger can get at it
  g.say('somebody has tangled two crowds together. strike one dot.'); g.ghost([{ from: () => at(4) }]);
  return {
    par: 6, st, at, torn, middle, live, pick, resize: lay, hush() { q.fill(0); p.fill(0); },
    down(pt) { if (st.done || st.locked) return true; const i = hit(pt); st.cur = -1; if (i >= 0) { strike(i); return true; } st.press = true; st.aim = pick(pt); return true; },
    move(pt) { st.aim = st.press || (g.pointer && hit(pt) < 0) ? pick(pt) : null; return true; },
    up(pt) { if (!st.press) return true; st.press = false; const e = pick(pt); if (e) cut(e); st.aim = null; return true; }, lost() { st.press = false; st.aim = null; return true; },
    key(k) { // left and right go round the lines, those that are torn just now first; space strikes
      if (st.locked) return false; const T = live().filter(e => st.loud > .12 && x[e.a] * x[e.b] < 0), L = [...T, ...live().filter(e => !T.includes(e))]; if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'ArrowUp' || k === 'ArrowDown') { st.cur = (st.cur + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1) + L.length) % L.length; st.aim = L[st.cur]; g.sound.tick(); return true; } if (k === 'Enter' && st.aim) { cut(st.aim); st.cur = -1; return true; } if (k === ' ' || k === 'Enter') { strike(4); return true; } },
    hint() { if (st.done || st.locked) return []; if (st.pure < .7 || st.loud < .3) alone(); /* nobody waits for help twice */ st.told = 3; g.say('gold at one end, violet at the other. those.'); return torn().map(e => ({ from: middle(e) })); },
    update(dt) {
      if (st.done) { st.snips = st.snips.filter(s => (s.t += dt) < .5); return; } let e1 = 0, all = 1e-9, m = 0; x.fill(0); v.fill(0);
      for (let k = 1; k < n; k++) { const w = Math.max(.02, W[k]), c = Math.cos(w * dt), s = Math.sin(w * dt), a = q[k], b = p[k] / w, d = Math.exp(-dt * (.05 + .42 * Math.max(0, S[k].note - S0 * .9))); q[k] = (a * c + b * s) * d; p[k] = (b * c - a * s) * w * d; const z = q[k] ** 2 + (p[k] / w) ** 2; all += z; if (k === 1) e1 = z; const M = S[k].move; for (let i = 0; i < n; i++) { x[i] += q[k] * M[i]; v[i] += p[k] * M[i]; } }
      for (let i = 0; i < n; i++) { m = Math.max(m, Math.abs(x[i])); if (N[i].hit > 0) N[i].hit -= dt * 2.5; } st.env = Math.max(m, st.env * Math.exp(-dt * (m < st.env * .4 ? .55 : .9)), 1); st.loud = clamp(Math.sqrt(all) / 34); st.pure = e1 / all;
      if (st.told === 1 && st.pure > .93) { st.told = 2; g.say('one song is left. who moves together belongs together.'); g.after(3.4, () => { if (!st.done && !st.cuts && st.told === 2) g.say('three lines go from gold to violet. cut them.'); }); }
      if (st.told >= 2 && st.loud < .16 && (st.wait += dt) > 2 && !st.done) { st.wait = -9; g.say('gone quiet. strike again.'); }
      st.snips = st.snips.filter(s => (s.t += dt) < .5); },
    under(c, t) { scene(c, t); },
  };
  function scene(c, t) {
    const f = ease.inOut(st.part); g.film('egg', 7, (c, t) => { c.save(); if (f < 1) egg(c, f); if (f > 0) heavens(c, t, f); c.restore(); });
    const by = new Map(), add = (col, a, b, w) => cutline(by.get(col) ?? by.set(col, new Path2D()).get(col), a, b, w), P = N.map((_, i) => at(i)), L = N.map((_, i) => level(i));
    if (st.done) { const K = new Path2D(), Z = new Path2D(); for (const e of E) if (e.on) { cutline(Z, P[e.a], P[e.b], 9); cutline(K, P[e.a], P[e.b], 5); } c.fillStyle = BONE; c.fill(Z); c.fillStyle = COAL; c.fill(K); }
    else { const alone = st.told > 1 && st.pure > .9; /* now the lines inside a crowd step back */ for (const e of E) { if (!e.on || e === st.aim) continue; const A = P[e.a], C = P[e.b], b = e.grow < 1 ? { x: lerp(A.x, C.x, e.grow), y: lerp(A.y, C.y, e.grow) } : C, u = L[e.a], w = L[e.b]; if (st.loud < .12) { add('#7566a8', A, b, 6); continue; } if (u * w >= 0) { const z = Math.abs(u) > Math.abs(w) ? u : w; add(Math.abs(z) < .06 ? '#6a5c9c' : tint(z * (alone ? .5 : .8)), A, b, alone ? 4 : 6); } else { const k = Math.abs(u) / (Math.abs(u) + Math.abs(w)), M = { x: lerp(A.x, b.x, k), y: lerp(A.y, b.y, k) }; add(tint(Math.sign(u)), A, M, alone ? 11 : 7); add(tint(Math.sign(w)), b, M, alone ? 11 : 7); } } for (const [col, Q] of by) { c.fillStyle = col; c.fill(Q); } }
    if (st.aim) string(c, [P[st.aim.a], P[st.aim.b]], { w: 9, edge: 3.5, color: BLOOD, seed: st.aim.i });
    for (const s of st.snips) { const k = s.t / .5, m = { x: (s.A.x + s.C.x) / 2, y: (s.A.y + s.C.y) / 2 }; for (const [i, o] of [s.A, s.C].entries()) string(c, [o, { x: lerp(m.x, o.x, k), y: lerp(m.y, o.y, k) + 60 * k * k }], { w: 7 * (1 - k), edge: 2.5 * (1 - k), color: s.c[i], amp: 6 }); }
    for (let i = 0; i < n; i++) { const o = P[i], h = N[i].hit > 0 ? N[i].hit : 0; if (h) { c.strokeStyle = BONE; c.lineWidth = 6 * h; c.beginPath(); c.arc(o.x, o.y, r() * (1.3 + (1 - h) * 1.6), 0, TAU); c.stroke(); } voice(c, o.x, o.y, r() * (1 + .2 * h), L[i], { seed: i + 1, t, still: !st.done && st.loud < .12, lw: 3 }); }
    if (!st.done) for (let i = 0; i < CUTS; i++) blade(c, (i - 1) * 62, B.y + B.ry + (g.tall ? 74 : -6), i < CUTS - st.cuts, t); // what is left to cut with
  }
  function blade(c, x, y, on, t) { c.save(); c.translate(x, y); c.rotate(.5 + (on ? Math.sin(t * 1.5 + x) * .04 : 0)); c.lineJoin = 'round'; const P = new Path2D('M-5 8L-5 -30Q9 -24 7 8Z'), H = new Path2D('M-6 8H8V28H-6Z'); c.fillStyle = on ? BONE : NIGHT; c.strokeStyle = on ? COAL : '#5b4a86'; c.lineWidth = 3; c.fill(P); c.stroke(P); c.fillStyle = on ? BLOOD : NIGHT; c.fill(H); c.stroke(H); c.restore(); }
  function egg(c, f) { // one thing, as far as anybody can see
    const { f: o, y } = B, P = new Path2D(), Q = new Path2D(); c.globalAlpha = 1; const k = 1 + f * .5; if (f > .55) return; fringe(P, o, 150, 1.035 * k, 1.1 * k, 4, { y, seed: 3, rough: .6 }); c.fillStyle = '#5b4a86'; c.fill(P); if (f > .02) return;
    const O = trace(o, { y, n: 90 }); c.fillStyle = NIGHT; c.fill(O); c.strokeStyle = BONE; c.lineWidth = 6; c.stroke(O); c.lineWidth = 2; c.stroke(trace(o, { y, k: .965, n: 90 })); fringe(Q, o, 96, .9, .955, 5, { y, seed: 6, rough: .3 }); c.fillStyle = LIFT; c.fill(Q); hatch(c, O, 0, y, Math.max(B.rx, B.ry), { rot: .5, gap: 34, w: 3.2, color: SKIN, wave: 14, seed: 2 }); }
  function heavens(c, t, f) { // and what they were all along
    const R = B.R * f, [sx, sy] = B.sun, [mx, my] = B.moon, o = a => ({ x: Math.cos(a), y: Math.sin(a) }); if (R < 8) return;
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + t * .03, w = i % 2, P = new Path2D(), e = R * (w ? 1.2 : 1.13) + Math.sin(t * 3 + i) * 3, d = TAU / 24 * .42; P.moveTo(sx + Math.cos(a - d) * R * 1.0, sy + Math.sin(a - d) * R * 1.0); P.quadraticCurveTo(sx + Math.cos(a - d * (w ? 1.5 : 0)) * R * 1.09, sy + Math.sin(a - d * (w ? 1.5 : 0)) * R * 1.09, sx + Math.cos(a) * e, sy + Math.sin(a) * e); P.lineTo(sx + Math.cos(a + d) * R, sy + Math.sin(a + d) * R); P.closePath(); c.fillStyle = w ? BLOOD : UP; c.fill(P); c.strokeStyle = BONE; c.lineWidth = 2.5; c.stroke(P); }
    c.strokeStyle = BONE; c.lineWidth = 5; const D = blob(sx, sy, R * 1.0, { n: 60, amp: .004 }); c.fillStyle = '#c98a00'; c.fill(D); c.stroke(D); burst(c, sx, sy, R * .5, R * .95, 60, { color: UP, w: 7, seed: 4 });
    burst(c, mx, my, R * 1.05, R * 1.17, 70, { color: '#8f7fc4', w: 3.5, seed: 5, gap: .25, rot: -t * .03 }); const M = blob(mx, my, R * 1.0, { n: 60, amp: .004 }); c.fillStyle = '#5a34ad'; c.fill(M); c.stroke(M); hatch(c, M, mx, my, R, { rot: -.5, gap: 15, w: 3, color: DOWN, wave: 8, from: -1, to: .1 });
    const hx = mx + .26 * B.R * f, H = blob(hx, my, R * .3, { n: 40, amp: .004 }); c.fillStyle = NIGHT; c.fill(H); c.stroke(H); gaze(c, hx, my, R * .2, { t, open: clamp(f * 3 - 2.2) * .7, iris: DOWN });
  }
}
