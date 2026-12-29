// A hopeless tangle. But its slowest song is higher on one side than on the other: so let it say who stands left and who stands right.
// The next song says up and down, the one after that near and far. Nobody is told where to stand. (Kenneth Hall, 1970.)
import { TAU, clamp, ease, hash, lerp, rng } from '../util.js';
import { answer, chords, football, hoops, net, songsOf } from './drum-maths.js';
import { BLOOD, BONE, BRASS, COAL, burst, gaze, gouge } from './cut.js';
import { DOWN, LIFT, NIGHT, SKIN, UP, cutline, hum, sing, voice } from './drum-art.js';
import { mix } from '../ink.js';

const HUE = [BRASS, DOWN, '#ff6f91', BONE], WAYS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// The first few moves of a graph as directions. Where one note has several moves, take them square to each other, the first as seen from dot 0.
export function ways(G, many) {
  const out = []; for (const c of chords(songsOf(G)).slice(1)) { const own = [answer(c, 0), ...c.moves].reduce((L, m) => { const v = Float64Array.from(m); for (const u of L) { const d = u.reduce((s, x, i) => s + x * v[i], 0); v.forEach((x, i) => { v[i] = x - d * u[i]; }); } const l = Math.hypot(...v); if (l > 1e-6) L.push(v.map(x => x / l)); return L; }, []); for (const v of own) if (out.length < many) out.push({ note: c.note, v }); if (out.length === many) break; } return out;
}
const fit = (W, how, flat = W.length) => { const top = Math.max(...W[0].v.map((_, i) => Math.hypot(...W.slice(0, flat).map((w, j) => w.v[i] * how[j])))); return W.map((w, j) => ({ note: w.note, v: w.v.map(x => x * how[j] / top) })); };
export const THINGS = {
  board: () => { const G = net(8, 6); return { ...G, way: fit(ways(G, 3), [1, .8, .42], 2), faces: G.four.map((f, k) => ({ f, hue: (k + Math.floor(k / 7)) % 2 })), ink: [['#f2b705', '#b98500'], ['#4a2f94', '#33206b']], both: true }; },
  ball: () => { const G = football(); return { ...G, way: fit(ways(G, 3), [1, 1, 1]), faces: [...G.five.map(f => ({ f, hue: 0 })), ...G.six.map(f => ({ f, hue: 1 }))], ink: [['#ff5a48', BLOOD, '#a81f1c'], ['#fffaf0', '#e3d3ee', '#9d86cf']], both: false }; },
  ring: () => { const G = hoops(12, 8); return { ...G, way: fit(ways(G, 4), [1, 1, 1, 1]), faces: G.four.map((f, k) => ({ f, hue: (Math.floor(k / 8) + k % 8) % 2 })), ink: [['#f2b705', '#b98500'], ['#7a48e0', '#4a2c96']], both: true }; },
};

export function choir(g, { acts, four = false }) {
  const nh = four ? 4 : 3, st = { act: 0, open: Array(nh).fill(0), yaw: 0, pitch: 0, spin: 0, solid: 0, drag: null, cur: -1, calm: 0, busy: false, inside: 0, turned: 0, tw: 0, awake: four ? 0 : 1, told: 0, jolt: 0, done: false }, J = Array.from({ length: nh }, () => ({})); let T, A, B, X, Y, Z, D, P;
  const lay = () => { const t = g.tall; B = t ? { x: 0, y: -g.hh + 340, R: 300, W: four ? 74 : 92, U: 150, V: 62, go: 112, top: g.hh - 356, hx: Array.from({ length: nh }, (_, j) => (j - (nh - 1) / 2) * (four ? 171 : 222)) } : { x: -g.hw + (four ? 326 : 338), y: 2, R: four ? 292 : 300, W: four ? 62 : 80, U: 200, V: 76, go: 140, top: -214, hx: Array.from({ length: nh }, (_, j) => (g.hw - 254) + (j - (nh - 1) / 2) * (four ? 143 : 192) + (four ? 6 : 0)) }; }; lay();
  const load = () => { T = THINGS[acts[st.act].what](); const R = rng(acts[st.act].what.length * 7 + 3); A = Array.from({ length: T.n }, (_, i) => { const a = i * 2.39996 + R(), r = Math.sqrt((i + .5) / T.n) * .98; return [Math.cos(a) * r, Math.sin(a) * r]; }); const o = A.map((_, i) => i).sort((a, b) => hash(a, 3) - hash(b, 3)); A = o.map(i => A[i]); X = new Float32Array(T.n); Y = new Float32Array(T.n); Z = new Float32Array(T.n); D = new Float32Array(T.n); P = A.map(() => ({ x: 0, y: 0 })); }; load();
  const HZ = j => 250 * Math.sqrt(T.way[j].note) * [1, 2, 4, 3][j], full = () => st.open.every(o => o > .985);
  const pull = (j, to) => { const o = st.open[j]; g.tween(st.open, { [j]: to }, .25 + Math.abs(to - o) * .7, ease.out); if (to === 1) for (let i = 0; i < 3; i++) sing(g, HZ(j) * (i + 1), .13 / (i + 1), 1.8, .2 + i * .07, .05); else g.sound.noise(.05, 400, .3); if (four && to && j < 3 && !st.awake) g.after(.9, () => { const i = [0, 1, 2].find(i => st.open[i] < .7 && st.drag?.j !== i); if (i >= 0) pull(i, 1); }); }; // by the third tangle one yawn is enough
  const chin = j => ({ x: B.hx[j], y: B.top + B.U + B.V * .5 + st.open[j] * B.go });
  const onHead = p => { let b = -1; for (let j = 0; j < nh; j++) if ((j < 3 || st.awake > .5) && Math.abs(p.x - B.hx[j]) < B.W * 1.16 && p.y > B.top - 50 && p.y < B.top + B.U + B.V + B.go + 26) b = j; return b; };
  const say = L => { let t = 0; for (const [s, d] of L) { g.after(t, () => g.say(s)); t += d; } return t; };
  const whole = async () => { // every mouth is open: it is what it is
    st.busy = true; const a = acts[st.act], last = st.act === acts.length - 1; g.sound.chord([0, 2, 5, 7, 10], .1, .2); st.jolt = 1; g.tween(st, { solid: 1 }, a.slow ?? 1.6, ease.inOut); g.say(a.then); await g.wait(four ? 1.2 : 4.4);
    if (four) { st.busy = false; g.say('take hold of it, and turn.'); g.ghost(turnGhost()); return; }
    if (last) { st.done = true; st.busy = false; g.win({ say: a.win, words: a.words }); return; }
    await g.tween(st, { solid: 0 }, .7); g.sound.snip(); for (let j = 0; j < nh; j++) g.tween(st.open, { [j]: 0 }, .22, ease.in); await g.wait(.24); g.sound.noise(.09, 300, .7); st.jolt = 1.6; st.act++; st.yaw = st.pitch = st.spin = 0; load(); g.say(acts[st.act].say); st.busy = false; };
  const turnGhost = () => [{ from: { x: B.x - B.R * .5, y: B.y + 20 }, to: { x: B.x + B.R * .5, y: B.y - 10 } }];
  g.say(acts[0].say); g.after(1.2, () => { if (!st.told && st.open.every(o => !o)) g.ghost([{ from: () => chin(0), to: () => ({ x: chin(0).x, y: chin(0).y + B.go }) }]); });
  return {
    par: four ? 7 : 8, st, chin, resize: lay, get B() { return B; }, get P() { return P; },
    down(p) { st.cur = -1; if (st.done && !four && onHead(p) < 0) { st.drag = { obj: true, p }; return true; } const j = onHead(p); if (j >= 0) { if (!st.busy && !st.done && !(four && st.solid)) { st.drag = { j, y: p.y, o: st.open[j], moved: false }; g.sound.tick(); } else sing(g, HZ(j), .2, 1); } else st.drag = { obj: true, p }; return true; },
    move(p) { const d = st.drag; if (!d) return true; if (d.obj) { const dx = (p.x - d.p.x) / B.R, dy = (p.y - d.p.y) / B.R; d.p = p; if (four && st.solid > .5) { st.inside += dx * 1.5; st.turned += Math.abs(dx) * 1.5 + Math.abs(dy); st.tw += dy * 1.2; st.spin = 0; } else { st.yaw += dx * 1.4; st.pitch = clamp(st.pitch + dy * 1.2, -1.3, 1.3); } return true; } if (Math.abs(p.y - d.y) > 9 / g.s) d.moved = true; if (d.moved) { const was = st.open[d.j]; st.open[d.j] = clamp(d.o + (p.y - d.y) / B.go); if (Math.floor(was * 6) !== Math.floor(st.open[d.j] * 6)) g.sound.noise(.02, 700, .18); } return true; },
    up() { const d = st.drag; st.drag = null; if (!d || d.obj) return true; const o = st.open[d.j]; if (!d.moved) pull(d.j, o > .5 ? 0 : 1); else if (o > .7) pull(d.j, 1); else if (o < .16) pull(d.j, 0); return true; },
    key(k) { if (k === 'ArrowLeft' || k === 'ArrowRight') { if (four && st.solid > .5) { st.inside += k === 'ArrowLeft' ? -.3 : .3; st.turned += .3; return true; } const n = st.awake > .5 ? nh : 3; st.cur = ((st.cur < 0 ? (k === 'ArrowRight' ? -1 : n) : st.cur) + (k === 'ArrowRight' ? 1 : -1) + n) % n; g.sound.tick(); return true; } if ((k === 'Enter' || k === ' ') && st.cur >= 0 && !st.busy && !st.done && !(four && st.solid)) { pull(st.cur, st.open[st.cur] > .5 ? 0 : 1); return true; } },
    hint() { if (four && st.solid > .5) return turnGhost(); const j = st.open.findIndex((o, j) => o < .9 && (j < 3 || st.awake > .5)); return j < 0 ? [] : [{ from: () => chin(j), to: () => ({ x: chin(j).x, y: B.top + B.U + B.V * .5 + B.go }) }]; },
    update(dt) {
      const o = st.open, deep = ease.inOut(clamp(o[2])), w4 = four ? ease.inOut(o[3]) : 0; st.jolt *= Math.exp(-dt * 3); if (!st.drag?.obj || !st.solid) st.spin += dt * .42 * deep; if (four && st.solid > .5 && !st.drag) st.inside += dt * .32;
      for (let j = 0; j < nh; j++) hum(g, J[j], HZ(j), .15 * o[j] * (nh > 3 ? .8 : 1) * (j ? .7 : 1), { every: .16 });
      const n = o.filter(x => x > .95).length; if (n > st.told) { st.told = n; const L = acts[st.act].lines?.[n - 1]; if (L) g.say(L); }
      if (four && !st.awake && o[0] > .97 && o[1] > .97 && o[2] > .97 && !st.drag) { st.awake = .01; say([['a barrel. but 96 dots live here. count.', 3.6], ['some stand on top of each other. there is no room left.', 3.6], ['there is a fourth voice.', 0]]); g.after(7.2, () => { g.sound.boing(); g.tween(st, { awake: 1 }, .8, ease.back); g.after(1.4, () => { if (o[3] < .1) g.ghost([{ from: () => chin(3), to: () => ({ x: chin(3).x, y: chin(3).y + B.go }) }]); }); }); }
      if (full() && !st.busy && !st.done && !st.solid && !st.drag) { if ((st.calm += dt) > .35) { st.calm = 0; st.told = 0; whole(); } } else st.calm = 0;
      if (four && st.solid > .9 && !st.done && st.turned > 2.6 && !st.drag) { st.done = true; g.win({ say: acts[0].win, words: acts[0].words }); }
      // where everybody is
      const a = ease.inOut(o[0]), b = ease.inOut(o[1]), W = T.way, yaw = (st.yaw + st.spin) * deep, pit = (st.pitch + .42) * deep, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), ci = Math.cos(st.inside), si = Math.sin(st.inside), ct = Math.cos(st.tw * .6), sT = Math.sin(st.tw * .6);
      for (let i = 0; i < T.n; i++) {
        const sh = (1 - Math.min(a, b)) * .012 + st.jolt * .1; let x = lerp(A[i][0], W[0].v[i], a) + hash(i, g.t * 20 | 0) * sh * (1 - a + st.jolt), y = lerp(A[i][1], W[1].v[i], b) + hash(i, g.t * 20 | 0, 5) * sh * (1 - b + st.jolt), z = W[2].v[i] * deep, s = 1;
        if (four && w4) { let w = W[3].v[i] * w4; const x2 = x * ci - w * si; w = x * si + w * ci; x = x2; const z2 = z * ct - w * sT; w = z * sT + w * ct; z = z2; s = lerp(1, 1.2 / (1.6 - w), w4); } // the fourth direction goes the way the third one goes in a drawing: what is nearer looks bigger
        x *= s; y *= s; z *= s; const u = x * cy + z * sy, v = z * cy - x * sy, m = y * cp - v * sp, d = y * sp + v * cp, q = 1 / (1 - d * .24); P[i].x = B.x + u * q * B.R * .93; P[i].y = B.y + m * q * B.R * .93; D[i] = d; }
    },
    under(c, t) { g.film('sky', 7, (c, t) => sky(c, t)); thing(c, t); for (let j = 0; j < nh; j++) head(c, j, t); },
  };
  function sky(c, t) { // three ways to be apart, drawn as they are found
    const { x, y, R } = B; c.fillStyle = '#5b4a86'; burst(c, x, y, R * 1.075, R * 1.15, 96, { color: '#5b4a86', w: 4, rough: .5, rot: t * .02 }); c.fillStyle = NIGHT; c.strokeStyle = BONE; c.lineWidth = 5; c.beginPath(); c.arc(x, y, R * 1.05, 0, TAU); c.fill(); c.stroke();
    c.save(); c.beginPath(); c.arc(x, y, R * 1.05, 0, TAU); c.clip(); for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? '#1c1238' : '#150d2b'; c.lineWidth = R * .085; c.beginPath(); c.arc(x, y, R * (.97 - i * .17), 0, TAU); c.stroke(); }
    const L = st.open; for (const [j, a] of [[0, 0], [1, TAU / 4]]) if (L[j] > .02) { const Q = new Path2D(), k = R * 1.03 * L[j]; for (let i = -9; i <= 9; i++) gouge(Q, x + Math.cos(a) * k * i / 9.6 - Math.sin(a) * 9, y + Math.sin(a) * k * i / 9.6 - Math.cos(a) * 9, x + Math.cos(a) * k * i / 9.6 + Math.sin(a) * 9, y + Math.sin(a) * k * i / 9.6 + Math.cos(a) * 9, 2.4); c.fillStyle = mix('#120d24', HUE[j], .5); c.fill(Q); }
    for (const j of [2, 3]) if (L[j] > .02) { const Q = new Path2D(), n = j === 2 ? 40 : 56, r = R * (j === 2 ? .52 : .94) * L[j]; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * (j === 2 ? .05 : -.05); gouge(Q, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * (r + 18), y + Math.sin(a) * (r + 18), 3); } c.fillStyle = mix('#120d24', HUE[j], .5); c.fill(Q); } c.restore();
  }
  function thing(c, t) {
    const S = st.solid, deep = st.open[2], n = T.n, small = lerp(1, .42, S), base = n > 80 ? 11.6 : n > 50 ? 15 : 17; c.lineJoin = 'round';
    if (S > .01) { const F = T.faces, stud = d => Math.max(3, base * small * (1 + d * .42)), L = F.map((q, k) => { let d = 0; for (const i of q.f) d += D[i]; const [a, b, e] = q.f.map(i => P[i]), turn = (b.x - a.x) * (e.y - a.y) - (b.y - a.y) * (e.x - a.x); return { q, k, d: d / q.f.length, turn }; }); if (S > .6 && T.both) for (let i = 0; i < n; i++) L.push({ i, d: D[i] + .05 }); L.sort((a, b) => a.d - b.d);
      for (const { q, k, d, turn, i } of L) { if (!q) { c.fillStyle = BONE; c.strokeStyle = COAL; c.lineWidth = 3; c.beginPath(); c.arc(P[i].x, P[i].y, stud(d), 0, TAU); c.stroke(); c.fill(); continue; } const f = clamp(S * 2.2 - hash(k, 8) * .6 - .6); if (f <= 0) continue; const Q = new Path2D(); let mx = 0, my = 0; for (const i of q.f) { mx += P[i].x / q.f.length; my += P[i].y / q.f.length; } q.f.forEach((i, j) => { const x = lerp(mx, P[i].x, f), y = lerp(my, P[i].y, f); j ? Q.lineTo(x, y) : Q.moveTo(x, y); }); Q.closePath(); const I = T.ink[q.hue], back = T.both ? turn < 0 : d < 0, far = clamp(.5 - d * .5), tone = T.both ? (back ? 1 : 0) : clamp(Math.floor(clamp((mx - B.x) * .75 + (my - B.y), -B.R, B.R) / B.R * 1.5 + 1.1), 0, 2); c.fillStyle = I[tone]; c.fill(Q); c.strokeStyle = COAL; c.lineWidth = lerp(7, 4, far); c.stroke(Q); c.strokeStyle = BONE; c.lineWidth = lerp(2.6, 1.4, far); c.stroke(Q); } }
    if (S < .98) { const G = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], col = ['#4d3d80', '#7a68b0', '#b9a9d8', BONE]; for (const [a, b] of T.edges) { const d = (D[a] + D[b]) / 2, k = deep < .05 ? 1 : clamp(Math.floor((d + 1) * 2), 0, 3); cutline(G[k], P[a], P[b], [4, 5, 6, 8][k]); } c.globalAlpha = 1 - S; G.forEach((q, k) => { c.fillStyle = col[k]; c.fill(q); }); c.globalAlpha = 1; }
    const O = Array.from({ length: n }, (_, i) => i).sort((a, b) => D[a] - D[b]); for (const i of S > .6 && T.both ? [] : O) { if (S > .5 && D[i] < -.12) continue; const v = clamp(T.way[0].v[i] * st.open[0] * Math.sin(t * 2.6) * 1.1, -1, 1) * (1 - S), r = base * small * (1 + D[i] * .42); if (S > .6) { c.fillStyle = BONE; c.strokeStyle = COAL; c.lineWidth = 3; c.beginPath(); c.arc(P[i].x, P[i].y, Math.max(3, r), 0, TAU); c.stroke(); c.fill(); } else voice(c, P[i].x, P[i].y, Math.max(5, r), v, { seed: i + 1, t, lw: 2.4 }); }
  }
  function head(c, j, t) { // pull its chin down and it sings
    const { W, U, V, go, top } = B, o = st.open[j], hue = HUE[j], up = j < 3 ? 1 : clamp(st.awake, 0, 1.2), x = B.hx[j], y = top + (j === 3 ? (1 - up) * (g.full.y + g.full.h - top + 80) : 0), dy = o * go + (o > .9 ? Math.sin(t * 13 + j) * 3 : 0), dark = j === 1 ? BONE : COAL; if (j === 3 && up < .01) return;
    c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; const flat = (Q, fill, lw = 5) => { c.fillStyle = fill; c.strokeStyle = BONE; c.lineWidth = lw; if (j === 3) { c.strokeStyle = COAL; c.lineWidth = lw + 6; c.stroke(Q); c.strokeStyle = DOWN; c.lineWidth = lw; } c.fill(Q); c.stroke(Q); };
    if (o > .5) burst(c, 0, U + dy * .5, W * 1.3, W * (1.42 + .1 * Math.sin(t * 14 + j)), 30, { color: hue, w: 4, seed: j });
    // what grows out of it says which way it sings: sideways, upwards, towards you, or somewhere else
    if (j === 0) for (const s of [-1, 1]) flat(new Path2D(`M${s * W * .8} ${U * .2}L${s * W * 1.17} ${U * .3}L${s * W * .8} ${U * .56}Z`), BLOOD, 4);
    if (j === 1) for (const s of [-.56, -.28, 0, .28, .56]) flat(new Path2D(`M${s * W - 11} ${U * .12}L${s * W * 1.12} ${-U * (.24 - Math.abs(s) * .16)}L${s * W + 11} ${U * .12}Z`), BLOOD, 4);
    if (j === 2) burst(c, 0, U * .42, W * .98, W * 1.2, 26, { color: BLOOD, w: 9, seed: 3, a0: Math.PI * .9, a1: Math.PI * 2.1 });
    if (j === 3) for (const s of [-1, 1]) flat(new Path2D(`M${s * W * .3} ${U * .06}Q${s * W * .34} ${-U * .3} ${s * W * .86} ${-U * .22}Q${s * W * .7} ${-U * .1} ${s * W * .74} ${U * .16}Z`), DOWN, 4);
    // throat
    const hole = new Path2D(); hole.rect(-W * .84, U * .8, W * 1.68, dy + V * .6 + U * .2); flat(hole, NIGHT, 4); if (dy > 12) { c.save(); c.clip(hole); c.fillStyle = BLOOD; c.beginPath(); c.ellipse(0, U + dy + V * .16, W * .5, 26 + dy * .22 + Math.sin(t * 15 + j) * 4 * o, 0, 0, TAU); c.fill(); c.strokeStyle = COAL; c.lineWidth = 4; c.stroke(); c.restore(); }
    const fangs = (y0, h, n) => { const Q = new Path2D(); for (let i = 0; i < n; i++) { const a = -W * .8 + i * W * 1.6 / n, b = a + W * 1.6 / n; Q.moveTo(a, y0); Q.lineTo((a + b) / 2, y0 + h); Q.lineTo(b, y0); Q.closePath(); } c.fillStyle = j === 3 ? hue : BONE; c.strokeStyle = COAL; c.lineWidth = 3; c.fill(Q); c.stroke(Q); };
    // jaw
    c.save(); c.translate(0, dy); fangs(U + 3, -Math.min(24, 5 + dy * .3), 4); const K = new Path2D(`M${-W * .92} ${U - 10}Q${-W * .98} ${U + V} ${-W * .4} ${U + V}Q0 ${U + V * 1.16} ${W * .4} ${U + V}Q${W * .98} ${U + V} ${W * .92} ${U - 10}L${W * .7} ${U + 6}H${-W * .7}Z`); flat(K, hue); const G = new Path2D(); for (let i = -3; i <= 3; i++) gouge(G, i * W * .19, U + V * .36, i * W * .15, U + V * (.92 - Math.abs(i) * .05), 5); c.fillStyle = dark; c.fill(G); c.restore();
    fangs(U - 6, Math.min(28, 6 + dy * .3), 5); const M = new Path2D(`M${-W} ${U}V${U * .3}Q${-W} 0 0 0Q${W} 0 ${W} ${U * .3}V${U}Q${W * .5} ${U - 14} 0 ${U - 4}Q${-W * .5} ${U - 14} ${-W} ${U}Z`); flat(M, hue);
    // forehead, nose, cheeks
    const E = new Path2D(); for (let i = -4; i <= 4; i++) gouge(E, i * W * .16, U * .06 + Math.abs(i) * U * .012, i * W * .19, U * (.24 - Math.abs(i) * .006), 5); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) gouge(E, s * W * .94, U * (.62 + i * .075), s * W * (.42 + i * .05), U * (.7 + i * .06), 5); c.fillStyle = dark; c.fill(E); const N = new Path2D(`M${-W * .08} ${U * .36}L${-W * .2} ${U * .72}Q0 ${U * .8} ${W * .2} ${U * .72}L${W * .08} ${U * .36}Z`); c.fillStyle = dark; c.fill(N);
    const look = j === 0 ? { x: Math.sin(t * 2.2) * 200, y: 0 } : j === 1 ? { x: 0, y: Math.sin(t * 2.2) * 300 } : { x: 0, y: 1 }; for (const s of [-1, 1]) { const ex = s * W * .47, ey = U * .43, r = W * .33 * (j === 2 && o > .3 ? 1 + .16 * Math.sin(t * 2.2) : 1); if (o < .06 && !st.drag) { c.strokeStyle = dark; c.lineWidth = 5; c.beginPath(); c.moveTo(ex - r, ey); c.quadraticCurveTo(ex, ey + r * .7, ex + r, ey); c.stroke(); } else gaze(c, ex, ey, r, { look: { x: ex + look.x, y: ey + look.y }, open: clamp(.3 + o), iris: j === 1 ? UP : BLOOD, t, line: COAL }); }
    if (st.cur === j) { c.strokeStyle = BONE; c.lineWidth = 4; c.setLineDash([9, 9]); c.strokeRect(-W - 14, -14, 2 * W + 28, U + V + dy + 28); c.setLineDash([]); } c.restore();
  }
}
export const unfold = g => choir(g, { acts: [
  { what: 'board', say: 'forty-eight lost dots. pull down a chin.', lines: ['its slowest song: who is left, who is right.', 'the next one: who is up, who is down.', 'and the third: who is near.'], then: 'a chessboard. slightly bent, but who is not.' },
  { what: 'ball', say: 'sixty this time. nobody has a clue.', lines: ['left and right.', 'up and down. a shadow of something.', 'and now...'], then: 'three songs on one and the same note. so it is round.', slow: 2.6, win: 'nobody told them where to stand.', words: ['embedding'] },
] });
export const fourth = g => choir(g, { four: true, acts: [{ what: 'ring', say: 'one more tangle. they know what to do.', lines: ['left, right.', 'up, down.'], then: 'there you all are.', win: 'that was a turn in a direction we do not have.', words: ['dimension'] }] });
