// Machinery for the night world: towns that grow their own popular people, a way to lay them out, and small props.
// The top half is pure (tests import it from node); the bottom half draws.
import { TAU, clamp, hash, rng, toSegment } from '../util.js';
import { INK, PAPER, blob, print, text } from '../ink.js';
import { adj, components, crossings, degrees } from '../graph.js';

// ── who holds whom
// Newcomers grab a random free hand. Popular people have more hands out, so they get grabbed more. two = chance of grabbing a second.
export function town(n, two, seed) {
  const r = rng(seed), edges = [[0, 1], [1, 2], [2, 0]], hands = [0, 1, 1, 2, 2, 0];
  for (let v = 3; v < n; v++) { const got = new Set(), k = r() < two ? 2 : 1; while (got.size < k) got.add(hands[Math.floor(r() * hands.length)]); for (const u of got) { edges.push([u, v]); hands.push(u, v); } }
  return { n, edges };
}
// Newcomers ask a stranger to name a friend, and hold on to that friend. `start` people begin in a ring.
export function gossip(n, seed, start = 4, two = 0) {
  const r = rng(seed), A = Array.from({ length: start }, (_, i) => [(i + 1) % start, (i + start - 1) % start]), edges = A.map((_, i) => [i, (i + 1) % start]);
  for (let v = start; v < n; v++) { const w = Math.floor(r() * v), u = A[w][Math.floor(r() * A[w].length)]; A.push([u]); A[u].push(v); edges.push([u, v]); }
  for (let k = 0; k < two; k++) { const a = start + Math.floor(r() * (n - start)), b = start + Math.floor(r() * (n - start)); if (a !== b && !A[a].includes(b)) { A[a].push(b); A[b].push(a); edges.push([a, b]); } }
  return { n, edges };
}
// For each dot: how many friends it has, and how many its friends have on average.
export function popularity(g) { const d = degrees(g), A = adj(g); return d.map((mine, i) => ({ mine, theirs: A[i].reduce((s, q) => s + d[q.to], 0) / mine })); }
// Someone yawns in the worst possible place. Who catches it, if `cups` never do? Returns the biggest clump left over.
export function catches(g, cups) {
  const up = new Set(cups), { comp, size } = components({ n: g.n, edges: g.edges.filter(([a, b]) => !up.has(a) && !up.has(b)) });
  let best = -1; comp.forEach((c, i) => { if (!up.has(i) && (best < 0 || size[c] > size[best])) best = c; });
  return comp.map((c, i) => c === best && !up.has(i) ? i : -1).filter(i => i >= 0);
}
const CLEAR = 40;
// Let a graph find its own shape in a box of half-size w × h. Returns points in -1..1.
export function settle(g, w, h, seed = 1, rounds = 420) {
  const r = rng(seed), P = Array.from({ length: g.n }, () => ({ x: (r() * 2 - 1) * w * .5, y: (r() * 2 - 1) * h * .5, dx: 0, dy: 0, in: 1 - r() * .16 })), grow = Math.floor(rounds * .55); let k = Math.sqrt(4 * w * h / g.n) * .6;
  const fit = () => { const lo = c => Math.min(...P.map(p => p[c])), hi = c => Math.max(...P.map(p => p[c])), x0 = lo('x'), x1 = hi('x'), y0 = lo('y'), y1 = hi('y'); for (const p of P) { p.x = ((p.x - x0) / (x1 - x0) * 2 - 1) * w; p.y = ((p.y - y0) / (y1 - y0) * 2 - 1) * h; } };
  for (let t = 0; t < rounds; t++) { // first grow freely, then get squeezed into the box and make elbow room
    const late = t >= grow, heat = (late ? .5 * (1 - (t - grow) / (rounds - grow)) : 1.4 * (1 - t / grow)) * k + 1; if (t === grow) { fit(); k *= .9; }
    for (const p of P) { p.dx = late ? 0 : -p.x * .22 * Math.max(1, h / w); p.dy = late ? 0 : -p.y * .22 * Math.max(1, w / h); }
    for (let i = 0; i < g.n; i++) for (let j = i + 1; j < g.n; j++) { const a = P[i], b = P[j], x = a.x - b.x || .1, y = a.y - b.y || .1, q = x * x + y * y, f = k * k / Math.max(q, 25) * (late && q < 5600 ? 2.5 : 1); a.dx += x * f; a.dy += y * f; b.dx -= x * f; b.dy -= y * f; }
    for (const [i, j] of g.edges) { const a = P[i], b = P[j], x = a.x - b.x, y = a.y - b.y, f = Math.hypot(x, y) / k * (late ? .55 : 1); a.dx -= x * f; a.dy -= y * f; b.dx += x * f; b.dy += y * f; }
    if (late) for (let i = 0; i < g.n; i++) for (const [a, b] of g.edges) if (a !== i && b !== i) { const p = P[i], q = toSegment(p, P[a], P[b]); if (q.d < CLEAR) { const f = (CLEAR - q.d) * 2.2 / (q.d || 1), x = (p.x - q.x || .1) * f, y = (p.y - q.y || .1) * f; p.dx += x; p.dy += y; P[a].dx -= x / 2; P[a].dy -= y / 2; P[b].dx -= x / 2; P[b].dy -= y / 2; } } // no line may run through a stranger
    for (const p of P) { const L = Math.hypot(p.dx, p.dy) || 1, s = Math.min(L, heat) / L; p.x += p.dx * s; p.y += p.dy * s; if (late) { p.x = clamp(p.x, -w * p.in, w * p.in); p.y = clamp(p.y, -h * p.in, h * p.in); } }
  }
  fit(); return P.map(p => [p.x / w, p.y / h]);
}
// How bad does it look? Crossings, dots too close, lines too close to strangers.
export function mess(g, pos, w, h) {
  const P = pos.map(([x, y]) => ({ x: x * w, y: y * h })); let near = 1e9, graze = 1e9;
  for (let i = 0; i < g.n; i++) { for (let j = i + 1; j < g.n; j++) near = Math.min(near, Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y)); for (const [a, b] of g.edges) if (a !== i && b !== i) graze = Math.min(graze, toSegment(P[i], P[a], P[b]).d); }
  const cross = crossings(g, P).length; return { cross, near, graze, bad: cross * 2 + Math.max(0, 58 - near) + Math.max(0, 28 - graze) };
}
// The best of a few tries.
export function tidy(g, w, h, tries = 3) { let best = null, bad = Infinity; for (let s = 1; s <= tries && bad > 10; s++) { const pos = settle(g, w, h, s), b = mess(g, pos, w, h).bad; if (b < bad) { bad = b; best = pos; } } return best; }

// ── the night
export const pal = { ground: '#17131f', ink: '#fffdf6', shade: ['#221b30', '#1e182a', '#2a2240'], hues: ['#ffd400', '#ff4f9a', '#35d6bd', '#ff6a3d', '#8f8bff'] };
export const HUSH = '#3a3158';
// Roofs of a town that was drawn after midnight. Kept as one path per screen size, because it never moves.
let roofs = null;
function skyline(F) {
  const key = F.w + '|' + F.h; if (roofs?.key === key) return roofs;
  const P = new Path2D(), win = [], y0 = F.y + F.h, U = Math.max(F.w, F.h) / 14; let x = F.x - 10, i = 0; P.moveTo(x, y0);
  while (x < F.x + F.w) {
    const w = U * (.62 + .3 * hash(i, 1)), h = U * (1.75 + .8 * hash(i, 2)), top = y0 - h, k = ((i * 7 + 3) % 5), m = x + w / 2; P.lineTo(x, top);
    if (k === 0) { P.lineTo(m, top - w * .8); P.lineTo(x + w, top); } // a gable
    else if (k === 1) { P.bezierCurveTo(x - w * .35, top - w * .6, m - w * .1, top - w * .7, m, top - w * 1.5); P.bezierCurveTo(m + w * .1, top - w * .7, x + w * 1.35, top - w * .6, x + w, top); } // an onion
    else if (k === 2) { P.lineTo(x, top - w * .3); P.lineTo(x + w * .25, top - w * .3); P.lineTo(x + w * .25, top); P.lineTo(x + w, top); } // a chimney
    else if (k === 3) P.arc(m, top, w / 2, Math.PI, 0); else P.lineTo(x + w, top - w * .5); // a dome, a shed
    P.lineTo(x + w, y0); for (let q = 0; q < 3; q++) if (hash(i, q, 5) > -.1) win.push([x + w * (.28 + .4 * (q % 2)), top + U * (.3 + q * .42), i * 3 + q]); x += w; i++;
  }
  P.closePath(); return roofs = { key, P, win, U };
}
export function backdrop(ctx, F, t) {
  const R = Math.min(F.w, F.h) * .15, mx = F.x + F.w * .87, my = F.y + F.h * .27 + Math.sin(t * .2) * 8; ctx.fillStyle = '#261e39'; ctx.beginPath(); ctx.arc(mx, my, R, 0, TAU); ctx.fill(); // the moon is asleep too
  ctx.strokeStyle = '#17131f'; ctx.lineWidth = R * .07; ctx.lineCap = 'round'; ctx.beginPath(); for (const k of [-.42, .3]) { ctx.moveTo(mx + (k - .2) * R, my - R * .08); ctx.quadraticCurveTo(mx + k * R, my + R * .16, mx + (k + .2) * R, my - R * .08); } const o = R * (.09 + .04 * Math.sin(t)); ctx.moveTo(mx - R * .06 + o, my + R * .42); ctx.arc(mx - R * .06, my + R * .42, o, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#453a63'; for (let i = 0; i < 80; i++) { if (Math.sin(t * (.6 + i % 5 * .3) + i * 2.1) < -.55) continue; const s = 2.4 + i % 3; ctx.fillRect(F.x + F.w * (hash(i, 1) + 1) / 2, F.y + F.h * .86 * (hash(i, 2) + 1) / 2, s, s); }
  const S = skyline(F); ctx.fillStyle = '#221b30'; ctx.fill(S.P); const w = S.U * .16; for (const [x, y, k] of S.win) { ctx.fillStyle = Math.sin(t * .23 + k * 1.7) > .1 ? '#4d3f55' : '#1b1526'; ctx.fillRect(x, y, w, w * 1.3); }
}
// A bubble with a number in it, readable in the dark.
export function badge(ctx, str, x, y, r, { fill = '#ffd400', color = INK, seed = 3 } = {}) { print(ctx, blob(x, y, r, { n: 12, seed }), { fill, line: INK, lw: r * .16, off: 0 }); text(ctx, String(str), x, y + r * .06, r * (String(str).length > 2 ? .95 : 1.25), { color, weight: 800 }); }
export function mug(ctx, x, y, s, t = 0, full = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(15, 2, 8, -1.3, 1.3); ctx.stroke(); ctx.strokeStyle = PAPER; ctx.lineWidth = 5; ctx.stroke();
  print(ctx, new Path2D('M-16 -12 H15 L12 13 Q-1 18 -13 13 Z'), { fill: PAPER, line: INK, lw: 3.5, off: 0 }); if (full) { ctx.fillStyle = '#ff6a3d'; ctx.fillRect(-13, -4, 25, 7); }
  if (full) { ctx.strokeStyle = PAPER; ctx.lineWidth = 3; for (const k of [-7, 5]) { ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(k + Math.sin(i * 1.2 + t * 5 + k) * 3, -19 - i * 3.4); ctx.stroke(); } }
  ctx.restore();
}
export function crown(ctx, x, y, s, { fill = '#ffd400', line = INK, rot = 0 } = {}) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); print(ctx, new Path2D('M-17 9 L-20 -12 L-9 -2 L0 -17 L9 -2 L20 -12 L17 9 Z'), { fill, line, lw: 4, off: 0 }); ctx.restore(); }
export function cloud(ctx, x, y, r, { fill = PAPER, line = INK, wet = false, asleep = false } = {}) {
  ctx.save(); ctx.translate(x, y); const P = new Path2D(); P.moveTo(-r, r * .3); P.bezierCurveTo(-r * 1.5, -r * .3, -r * .8, -r * .8, -r * .5, -r * .5); P.bezierCurveTo(-r * .3, -r * 1.2, r * .5, -r * 1.1, r * .5, -r * .5); P.bezierCurveTo(r * 1.1, -r * .8, r * 1.5, -r * .1, r, r * .3); P.closePath(); print(ctx, P, { fill, line, lw: 3.5, off: 0 });
  ctx.fillStyle = ctx.strokeStyle = INK; ctx.lineWidth = r * .08; for (const k of [-.3, .3]) { ctx.beginPath(); asleep ? ctx.arc(k * r, -r * .22, r * .12, .15 * Math.PI, .85 * Math.PI) : ctx.arc(k * r, -r * .16, r * .1, 0, TAU); asleep ? ctx.stroke() : ctx.fill(); } ctx.lineWidth = r * .09; ctx.lineCap = 'round'; ctx.beginPath(); wet ? ctx.arc(0, r * .1, r * .1, 0, TAU) : ctx.arc(0, -r * .04, r * .16, .4, Math.PI - .4); ctx.stroke(); ctx.restore();
}
// Hundreds of eyes in four strokes. each(i) → [x, y, r, open] ; look = pointer or null.
export function eyes(ctx, n, each, look, t) {
  const A = new Path2D(), B = new Path2D(), C = new Path2D();
  for (let i = 0; i < n; i++) { const e = each(i); if (!e) continue; const [x, y, r, open] = e, blink = (t * .7 + i * .37) % 5 < .12;
    if (!open || blink) { C.moveTo(x - r * .55, y); C.quadraticCurveTo(x, y + r * .75, x + r * .55, y); if (open) { A.moveTo(x + r, y); A.arc(x, y, r, 0, TAU); } continue; }
    A.moveTo(x + r, y); A.arc(x, y, r, 0, TAU); let dx = look ? look.x - x : Math.sin(t * .8 + i) * 60, dy = look ? look.y - y : Math.cos(t * .6 + i * 2) * 60; const L = Math.max(60, Math.hypot(dx, dy)); dx *= r * .42 / L; dy *= r * .42 / L; B.moveTo(x + dx + r * .5, y + dy); B.arc(x + dx, y + dy, r * .5, 0, TAU); }
  ctx.fillStyle = PAPER; ctx.fill(A); ctx.fillStyle = INK; ctx.fill(B); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke(C);
}
