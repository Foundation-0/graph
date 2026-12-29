// A door with three bolts, then one with four. Every corner of a cube is one way to set them, every line slides one bolt. So: go for a walk.
import { ease, hash, lerp } from '../util.js';
import { rope } from '../ink.js';
import { ASH, BLOOD, BONE, BRASS, COAL, LAPIS, ROSE, SOOT, VERDIGRIS, burst, gaze, gouge, relief, teeth } from './cut.js';
import { FERN, MOSS, NIGHT, PINE, TAU, centre, clamp, cuts, keyhole, near, poly, split } from './doors-kit.js';
import { spread } from './doors-maths.js';

const HUE = [BLOOD, BRASS, VERDIGRIS, ROSE, LAPIS], arch = (w, h, up = 0) => { const P = new Path2D(); P.moveTo(-w, h); P.lineTo(-w, -h + w - up); P.arc(0, -h + w - up, w, Math.PI, 0); P.lineTo(w, h); P.closePath(); return P; };
const W = 150, H = 262, FRAME = arch(W + 44, H + 14, 30), HOLE = arch(W, H), stones = (() => { const L = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; L.push([Math.cos(a) * (W + 5), -H + W + Math.sin(a) * (W + 5), Math.cos(a) * (W + 40), -H + W - 14 + Math.sin(a) * (W + 46), 3]); } for (let i = 0; i < 7; i++) for (const k of [-1, 1]) L.push([k * (W + 5), -60 + i * 48, k * (W + 41), -60 + i * 48 + 5, 3]); for (let i = 0; i < 46; i++) { const k = i % 2 ? 1 : -1, y = -90 + i * 7.6; L.push([k * (W + 24 + 12 * hash(i)), y, k * (W + 40), y + 2, 1.7]); } return L; })();
const boltY = (i, n) => { const gap = Math.min(82, 330 / n); return 40 + (i - (n - 1) / 2) * gap + (n < 4 ? 8 : 22); };
// b: how far each bolt is slid, 0 to 1. open: 0 shut, 1 swung aside. inside: draws what is behind.
export function door(c, { b, open = 0, look, t = 0, eye = 1, rattle = 0, inside, lw = 1 }) {
  const n = b.length; relief(c, FRAME, { fill: SOOT, lw: 5 * lw }); cuts(c, stones, FERN); c.save(); c.clip(HOLE); c.fillStyle = '#050a07'; c.fillRect(-W, -H, W * 2, H * 2); if (open > 0) inside?.(c); c.restore(); c.strokeStyle = BONE; c.lineWidth = 5 * lw; c.stroke(HOLE);
  if (open > .97) return; const s = 1 - open; c.save(); c.translate(-W, Math.sin(rattle * 40) * rattle * 5); c.transform(Math.max(.02, s), open * -.1, 0, 1, 0, 0); c.translate(W, 0); relief(c, HOLE, { fill: NIGHT, lw: 5 * lw }); c.save(); c.clip(HOLE);
  const L = []; for (let i = 1; i < 6; i++) L.push([-W + i * 50, -H, -W + i * 50, H, 2.6]); for (let i = 0; i < 40; i++) { const x = -W + 25 + (i % 6) * 50 + hash(i) * 10, y = -H + (hash(i, 2) + 1) * H; L.push([x, y - 30, x + hash(i, 5) * 3, y + 34, 1.8]); } cuts(c, L, MOSS); burst(c, 0, -H + W, 56, 118, 34, { color: FERN, w: 5, rough: .12, seed: 4 }); c.restore();
  relief(c, keyhole(0, -H + W - 18, 31), { fill: '#050a07', lw: 5 }); c.save(); c.clip(keyhole(0, -H + W - 18, 31)); gaze(c, 0, -H + W - 12, 34, { look, t, open: eye, iris: BRASS, rot: 0 }); c.restore(); c.strokeStyle = BONE; c.lineWidth = 5; c.stroke(keyhole(0, -H + W - 18, 31));
  const bh = Math.min(21, 110 / n); for (let i = 0; i < n; i++) { const y = boltY(i, n), x = lerp(-34, 34, b[i]); for (const k of [-100, 0, 100]) relief(c, poly(k - 15, y - bh - 7, k + 15, y - bh - 7, k + 15, y + bh + 7, k - 15, y + bh + 7), { fill: COAL, lw: 3 }); const P = new Path2D(); P.rect(x - 106, y - bh, 212, bh * 2); relief(c, P, { fill: HUE[i % 5], lw: 4 }); const Q = []; for (let j = 0; j < 9; j++) Q.push([x - 88 + j * 22, y + bh * .55, x - 74 + j * 22, y - bh * .55, 2.4]); cuts(c, Q, COAL); relief(c, poly(x - 8, y - bh - 9, x + 8, y - bh - 9, x + 6, y + bh + 9, x - 6, y + bh + 9), { fill: BONE, line: COAL, lw: 3 }); }
  c.restore();
}

// Where four directions point when a cube of cubes is turned and looked at from the front. Both rows are at right angles, so it is a true picture.
const FLAT = [[.93, .3, 0], [0, -.95, 0], [-.52, .52, 0], [0, 0, 0]], q = Math.SQRT1_2, FLOWER = [[1, 0], [q, q], [0, 1], [-q, q]].map(([x, y]) => [x * Math.cos(.3) - y * Math.sin(.3), x * Math.sin(.3) + y * Math.cos(.3)]);
function rotated(a, b) { // the flower, carried round in two planes at once by a and b
  const V = FLOWER.map(v => [...v]), R = (i, k, a) => { const c = Math.cos(a), s = Math.sin(a), A = V[i], B = V[k]; [V[i], V[k]] = [[A[0] * c - B[0] * s, A[1] * c - B[1] * s], [A[0] * s + B[0] * c, A[1] * s + B[1] * c]]; }; R(0, 3, a); R(1, 2, b); R(0, 1, a * 0); return V;
}

export default g => {
  const S = g.newStage({ walk: true, move: false, physics: 'free', r: 36, quiet: true }), st = { n: 3, tried: new Set([0]), b: [0, 0, 0], open: 0, dim: 0, spin: 0, free: 0, eye: .5, rattle: 0, inner: null, zoom: 0, shut: false, deep: 0 }; let A, B, k;
  const lay = () => { [A, B] = split(g, g.tall ? .44 : .4); k = Math.min((A.h - 14) / 620, (A.w - 20) / 400, 1.08); }; lay();
  const vec = () => { const T = rotated(.05 * Math.sin(g.t * .33) + st.spin * TAU + st.free, .045 * Math.sin(g.t * .41 + 1) + st.spin * TAU + st.free * .6), f = st.dim, a = Math.min((B.w / 2 - 44) / 1.45, (B.h / 2 - 58) / 1.77), b = (B.m - 48) / 2.66; return [0, 1, 2, 3].map(i => [0, 1].map(j => lerp(FLAT[i][j] * a, T[i][j] * b, f))); };
  const place = () => { const V = vec(); for (const n of S.nodes) { let x = B.cx, y = B.cy + 4; for (let i = 0; i < 4; i++) { const s = n.i >> i & 1 ? 1 : -1; x += V[i][0] * s; y += V[i][1] * s; } n.x = n.hx = x; n.y = n.hy = y; n.r = lerp(36, 30, st.dim); } const w = S.walker; if (w?.leg) { w.leg.P = S.pts(w.leg.e); if (w.leg.from === w.leg.e.b) w.leg.P.reverse(); } else if (w) { w.x = w.node.x; w.y = w.node.y; } };
  const cube = n => { for (let i = S.nodes.length; i < 2 ** n; i++) S.node({ x: 0, y: 0, i, fixed: true, lit: 0, face: false, note: i }); for (let i = 0; i < 2 ** n; i++) for (let d = 0; d < n; d++) if (!(i >> d & 1) && !S.linked(S.nodes[i], S.nodes[i | 1 << d])) S.edge(S.nodes[i], S.nodes[i | 1 << d], { bit: d, color: HUE[d], w: 6, note: d * 3, curve: 0 }); };
  cube(3); S.nodes[0].lit = 1; place(); S.putWalker(S.nodes[0], { r: 23 }); g.say('walk. the door does as you do.');
  S.on.step = (e, from, to) => { const d = e.bit, v = to.i >> d & 1, o = { f: st.b[d] }; g.after(.12, () => { g.sound.noise(.12, 700, .22, 320); g.tween(o, { f: v }, .26, ease.back, () => { st.b[d] = o.f; }); g.after(.2, () => { g.sound.sweep(170 + d * 30, 90, .07, .3, 'square'); }); }); };
  S.on.arrive = n => {
    if (S.walker.queue.length && st.tried.has(n.i)) return; if (st.tried.has(n.i)) { g.sound.tick(); return; } st.tried.add(n.i); g.tween(n, { lit: 1 }, .3, ease.back); g.sound.note(st.tried.size + 2, .24);
    if (st.tried.size === 2 ** st.n) { unlock(); return; } st.rattle = .3; g.sound.noise(.05, 260, .3); if (st.n === 3 && st.tried.size === 2) g.say('one way to set them opens it. try them all.'); if (st.n === 3 && st.tried.size === 6) g.say(''); if (st.n === 4 && st.tried.size === 10) g.say(''); if (st.n === 4 && st.tried.size === 13) g.say('three to go.');
  };
  async function unlock() {
    S.locked = true; const last = st.n === 4; S.walker.mood = 'happy'; g.sound.slide([120, 70, 180], .5, .2, 'sawtooth'); g.tween(st, { eye: 1.1 }, .3); g.say(last ? '' : 'it is always the last one.'); await g.wait(last ? .3 : 1); g.sound.noise(.9, 180, .3, 420); st.inner = { b: Array(st.n + 1).fill(0) };
    if (last) { g.win({ say: 'sixteen dots: a cube made of cubes.', words: ['hypercube'] }); g.tween(st, { free: 40 }, 200, ease.linear); await g.tween(st, { open: 1 }, 1.1); for (let n = 5; n < 99; n++) { if (n === 5) { await g.wait(1.2); g.say('and behind it, a door with five.'); } await through(null, n > 7); await g.wait(n < 6 ? 2.4 : .7); g.tween(st, { eye: 1 }, .2); st.inner = { b: Array(Math.min(12, n + 1)).fill(0).map((_, i) => hash(n, i) > 0 ? 1 : 0) }; await g.tween(st, { open: 1 }, Math.max(.4, 1 - n * .06)); } return; }
    await g.tween(st, { open: 1 }, 1.1); await through(st.b); g.say('oh. a door with four.'); await g.wait(.9); st.n = 4; cube(4); /* what was tried stays tried: only the other cube is new */ for (const e of S.edges) if (e.bit === 3) { e.alpha = 0; g.tween(e, { alpha: 1 }, 1.4); }
    g.sound.slide([110, 220, 330, 660], 3, .07); g.tween(st, { spin: 1 }, 3.6); await g.tween(st, { dim: 1 }, 2.6); g.say('a cube, pulled out of itself. one half is still dark.'); await g.wait(.9); S.locked = false;
  }
  async function through(keep, hush) { st.zoom = 0; if (!hush) g.sound.whoosh(.6); /* there are ninety more of these */ await g.tween(st, { zoom: 1 }, .9, ease.inOut); st.b = keep ? [...keep, 0] : st.inner.b; st.open = 0; st.zoom = 0; st.eye = .5; st.inner = null; }
  const go = i => { const w = S.walker; if (w && !S.locked) S.tryStep(S.nodes[S.walkerAt.i ^ 1 << i]); };
  const onBolt = p => { const x = (p.x - A.cx) / k, y = (p.y - A.cy) / k; if (Math.abs(x) > W + 40 || S.locked) return -1; for (let i = 0; i < st.n; i++) if (Math.abs(y - boltY(i, st.n)) < Math.min(40, 165 / st.n)) return i; return -1; };
  S.on.drawNode = (c, n) => { const r = n.r, f = n.lit, here = S.walkerAt === n; c.save(); c.translate(n.x + (n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 20 : 0), n.y - n.hop); c.scale(r / 100 * (1 + n.squash), r / 100 * (1 - n.squash)); const P = arch(80, 104); c.strokeStyle = COAL; c.lineWidth = 34; c.lineJoin = 'round'; c.stroke(P); c.fillStyle = f > .5 ? BONE : COAL; c.fill(P); for (let i = 0; i < st.n; i++) { const y = -36 + (i + .5) * 128 / st.n, h = 78 / st.n, on = n.i >> i & 1; c.fillStyle = f > .5 ? HUE[i] : MOSS; c.fillRect(on ? -14 : -62, y - h / 2, 76, h); if (f > .5) { c.strokeStyle = COAL; c.lineWidth = 5; c.strokeRect(on ? -14 : -62, y - h / 2, 76, h); } } c.strokeStyle = here ? BRASS : f > .5 ? BONE : FERN; c.lineWidth = here ? 13 : 8; c.stroke(P); if (S.hover === n && !here) { c.strokeStyle = BONE; c.lineWidth = 8; c.stroke(P); } c.restore(); return true; };
  S.on.drawEdge = (c, e) => { const a = e.a, b = e.b, near = S.walkerAt === a || S.walkerAt === b; c.save(); c.globalAlpha *= e.alpha ?? 1; rope(c, S.pts(e), { color: e.color, w: near ? 9 : 4.5, edge: near ? 3 : 2, line: near ? BONE : COAL, seed: e.seed }); c.restore(); return true; };
  return {
    par: 19, resize() { lay(); place(); }, idle: () => !S.locked && !S.walker.leg && !S.walker.queue.length, st,
    update(dt) { st.rattle = Math.max(0, st.rattle - dt); place(); },
    down(p) { const i = onBolt(p); if (i >= 0) { go(i); return true; } }, key(e) { if (+e >= 1 && +e <= st.n) { go(e - 1); return true; } },
    under(c, t) {
      c.save(); c.translate(A.cx, A.cy + 6); c.scale(k, k); if (st.zoom > 0) { const z = lerp(1, 1 / .5, st.zoom); c.save(); const M = 1; c.beginPath(); c.rect(-W - 60, -H - 60, W * 2 + 120, H * 2 + 90); c.clip(); c.translate(0, lerp(0, -20 * z, st.zoom)); c.scale(z * M, z * M); }
      door(c, { b: st.b, open: st.open, look: g.pointer && { x: (g.pointer.x - A.cx) / k, y: (g.pointer.y - A.cy) / k }, t, eye: st.eye, rattle: st.rattle, inside: st.inner && (c => { burst(c, 0, 20, 100, 420, 44, { color: PINE, w: 9, seed: 3 }); c.save(); c.translate(0, 10); c.scale(.5, .5); door(c, { b: st.inner.b, t, eye: .5, lw: 1.6 }); c.restore(); }) }); if (st.zoom > 0) c.restore(); c.restore();
    },
    hint() { if (S.locked) return []; const at = S.walkerAt.i, N = 2 ** st.n, nx = v => Array.from({ length: st.n }, (_, d) => v ^ 1 << d); // a walk through everything that is left, or the nearest thing left
      let steps = 0; const rec = (v, left) => { if (!left.size) return []; if (++steps > 4000) return null; for (const u of nx(v).filter(u => left.has(u))) { left.delete(u); const r = rec(u, left); left.add(u); if (r) return [u, ...r]; } return null; }, left = new Set([...Array(N).keys()].filter(i => !st.tried.has(i))); let r = rec(at, left);
      if (!r) { const { d } = spread(N, at, nx), u = [...left].sort((a, b) => d[a] - d[b])[0], back = spread(N, u, nx).d; r = [nx(at).find(v => back[v] === back[at] - 1)]; } return [{ from: S.walker.node, to: S.nodes[r[0]] }]; },
  };
};
