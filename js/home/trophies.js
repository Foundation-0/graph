// For whoever knows a world by heart: one thing from every world, and at home it still does what that world is about. Touch it.
// draw(c, t, q): in units (js/home/things.js). q: {a: seconds since it was touched, n: how often}. Nothing here remembers anything else, so a picture of it can be drawn anywhere.
import { TAU, clamp, ease, hash, lerp, ring, rng } from '../util.js';
import { INK, PAPER } from '../ink.js';
import { cut, flat, line, round } from '../closet.js';
import { bfs, make, pairs, triangles } from '../graph.js';

const PINK = '#ff4f9a', RED = '#ff5136', YEL = '#ffd400', TEAL = '#00b8a9', BLUE = '#3f6bff', SKY = '#7ed9ff', GRN = '#86d63f', LIL = '#b79cff', ORG = '#ff9326', BRN = '#a5602c', WOOD = '#c98a4b', CREAM = '#fff3e2', DARK = '#2b2438';
export const path = (P, shut) => { const Q = new Path2D(); P.forEach(([x, y], i) => Q[i ? 'lineTo' : 'moveTo'](x, y)); if (shut) Q.closePath(); return Q; }, rect = (x, y, w, h, r = .08) => { const Q = new Path2D(); Q.roundRect(x, y, w, h, r); return Q; };
export const glow = (c, x, y, r, col, a = .5) => { const G = c.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, col); G.addColorStop(1, col + '00'); c.save(); c.globalAlpha *= a; c.fillStyle = G; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); };
const dot = (c, x, y, r, fill, lw = .07) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); };
const thread = (c, P, w = .1, col = PAPER, rim = .07) => { const Q = path(P); if (rim) line(c, Q, w + rim * 2, INK); line(c, Q, w, col); };
const digits = (c, s, x, y, size, col = INK) => { c.save(); c.translate(x, y); c.scale(.01, .01); c.font = `800 ${size * 100}px "Shantell Sans", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); };
const between = (A, B, f) => A.map((p, i) => [lerp(p[0], B[i][0], f), lerp(p[1], B[i][1], f)]), along = (P, f) => { const k = clamp(f) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)), z = k - i; return [lerp(P[i][0], P[i + 1][0], z), lerp(P[i][1], P[i + 1][1], z)]; };
const frame = (c, w, h, fill, wood = WOOD, m = .22) => { cut(c, rect(-w / 2, -h / 2, w, h, .12), wood); c.fillStyle = fill; const Q = rect(-w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m, .05); c.fill(Q); line(c, Q, .06, INK); return Q; };
const once = f => { let v; return (...a) => v ??= f(...a); };

// ── walk: the house of santa claus, in one line
const HOUSE = [[-1, .8], [1, .8], [1, -.2], [-1, -.2]], CLAUS = [0, 1, 2, 3, 4, 2, 0, 3, 1], RUG = CLAUS.map(i => i === 4 ? [0, -.8] : HOUSE[i]);
// ── visits: once to every station (a cube, squashed), and home
const CUBE = [[-2, 0], [-1.35, -.62], [0, -.74], [1.35, -.62], [2, 0], [1.35, .62], [0, .74], [-1.35, .62]];
// ── ripples: a little net of dots, and how far everybody is from the middle one
const net = once(() => { const P = []; for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) { const x = (i + (j % 2 ? .5 : 0)) * .36, y = j * .17; if ((x / 1.14) ** 2 + (y / .4) ** 2 < 1) P.push([x, y]); } const E = pairs(P.length).filter(([a, b]) => Math.hypot(P[a][0] - P[b][0], (P[a][1] - P[b][1]) * 2) < .45); return { P, E }; });
// ── trees: who hangs on whom
const TREE = once(() => { const r = rng(5), N = [[0, -.95, -1]]; while (N.length < 14) { const k = Math.floor(r() * N.length), [x, y] = N[k], up = -.5 - r() * .3, dx = (r() - .5) * 1.7, p = [clamp(x + dx, -1.05, 1.05), Math.max(-3.4, y + up), k]; if (k >= N.length - 6 && N.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > .46)) N.push(p); } return N; });
// ── tangle: a cube of string. As it was found, and as it is
const KNOT = [[-.7, -.7], [.7, .55], [-.5, .75], [.6, -.75], [.1, -.35], [-.75, .15], [.75, -.1], [0, .35]], NEAT = [...ring(4, .98, TAU / 8), ...ring(4, .42, TAU / 8)], STRING = [0, 1, 2, 3].flatMap(i => [[i, (i + 1) % 4], [i + 4, (i + 1) % 4 + 4], [i, i + 4]]);
// ── sixes: fifteen lines, two colours, as they fall. There is always a triangle in one of them
const SIX = ring(6, 1.05), ALL = pairs(6), mono = n => { const r = rng(n * 7 + 3), C = ALL.map(() => r() < .5 ? 0 : 1); for (const k of [0, 1]) { const T = triangles({ n: 6, edges: ALL.filter((_, i) => C[i] === k) }); if (T.length) return { C, k, T: T[Math.floor(r() * T.length)] }; } };
// ── crowds: one line after another, thrown like dice
const crowd = once(() => { const r = rng(11), P = []; while (P.length < 22) { const a = r() * TAU, d = Math.sqrt(r()) * .78, p = [Math.cos(a) * d, Math.sin(a) * d]; if (P.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > .2)) P.push(p); } return P; });
const throws = n => { const r = rng(n * 13 + 1), E = pairs(22).map(e => [r(), e]).sort((a, b) => a[0] - b[0]).slice(0, 40).map(x => x[1]); return E; };
// ── sand: n handfuls in the middle, and whoever has four gives one to each neighbour
const piles = new Map([[0, new Uint8Array(121)]]); function pile(n) { if (piles.has(n)) return piles.get(n); const A = Uint16Array.from(pile(n - 1)), D = []; A[60] += 12; const Q = [60]; while (Q.length) { const i = Q.pop(); if (A[i] < 4) continue; A[i] -= 4; if (A[i] > 3) Q.push(i); const x = i % 11, y = i / 11 | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + u, b = y + v; if (a < 0 || b < 0 || a > 10 || b > 10) continue; const j = a + b * 11; if (++A[j] > 3) Q.push(j); } } if (piles.size > 60) piles.clear(), piles.set(0, new Uint8Array(121)); piles.set(n, A); return A; }
// ── paint: five panes round one, and nobody next to the same colour
const HUES = [RED, YEL, BLUE, GRN], pane = (n, i) => (i < 5 ? [0, 1, 0, 1, 2][(i + n) % 5] + n : 3 + n) % 4;
// ── doors: the hole walks about in the square, there and back again
const HOLE = [8, 7, 4, 5, 2, 1, 0, 3, 4, 7, 8, 5, 4, 1, 2, 5, 8], slid = once(() => { const out = [[1, 2, 3, 4, 5, 6, 7, 8, 0]]; for (let i = 1; i < HOLE.length; i++) { const A = [...out[i - 1]]; A[HOLE[i - 1]] = A[HOLE[i]]; A[HOLE[i]] = 0; out.push(A); } return [...out, ...out.slice(1, -1).reverse()]; });
// ── lamps: which of the five are lit after n switches
const lit = n => { const L = [1, 0, 0, 1, 1]; for (let k = 0; k < n % 30; k++) for (const d of [-1, 0, 1]) { const i = k * 2 % 5 + d; if (i >= 0 && i < 5) L[i] ^= 1; } return L; };
const eyes = (c, x, y, r, dx = 0, dy = 0, gap = 1.1) => { for (const s of [-1, 1]) { dot(c, x + s * r * gap, y, r, '#fff', r * .32); flat(c, round(x + s * r * gap + dx * r * .4, y + dy * r * .4, r * .48), INK); } };
const mitt = (c, x, y, k, turn, col = '#fff') => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(k, k); cut(c, 'M-.26 .3C-.5-.1-.62-.3-.5-.42C-.4-.5-.28-.36-.22-.24C-.3-.62-.28-.9-.14-.9C0-.9 0-.62 .02-.44C.06-.7 .14-.94 .28-.9C.42-.86 .32-.56 .28-.36C.42-.5 .56-.52 .6-.4C.66-.24 .42 .02 .28 .3Z', col, { lw: .13, edge: .14 }); c.restore(); };

export const TROPHIES = {
  lights(c, t, q) {
    const n = 8, P = Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * 2 - 1; return [u * 2, -.42 + (1 - u * u) * .62 + Math.sin(t * 1.4 + i) * .02]; }), torn = q.n % 2 === 0, gap = torn ? ease.out(clamp(q.n ? q.a * 4 : 1)) : 1 - ease.back(clamp(q.a * 4));
    const D = P.map(([x, y], i) => [x + (i < 4 ? -1 : 1) * gap * .05, y + (i === 3 || i === 4 ? gap * .3 : 0)]); thread(c, D.slice(0, 4), .06, GRN); thread(c, D.slice(4), .06, GRN); if (!torn) thread(c, [D[3], D[4]], .06, GRN);
    D.forEach(([x, y], i) => { const on = i < 4 || !torn, col = [YEL, PINK, SKY, ORG][i % 4]; if (on) glow(c, x, y + .16, .62, col, .55 + Math.sin(t * 3 + i * 2) * .12); cut(c, round(x, y + .16, .19, 1.15), on ? col : '#8d8798', { edge: .08 }); }); for (const s of [-1, 1]) flat(c, round(s * 2.05, -.44, .07), INK);
  },
  hooks(c, t, q) {
    cut(c, rect(-1.95, .3, 3.9, .46, .1), WOOD); line(c, 'M-1.6 .44H.2M.6 .62H1.7', .04, '#8d5a2b'); const S = [[0, 1], [2, 3], [1, 2], [0, 3]][Math.max(0, q.n - 1) % 4], on = q.n && q.a < 1.3, f = on ? Math.min(1, q.a * 5, (1.3 - q.a) * 5) : 0, X = [-1.45, -.5, .5, 1.45], w = Math.sin(q.a * 16) * .07 * f;
    X.forEach((x, i) => { const k = S.indexOf(i), mate = k < 0 ? 0 : (X[S[1 - k]] - x) / 2, far = Math.abs(mate) > 1, hx = x + mate * f * (far ? .92 : .86), hy = -.18 - (k < 0 ? 0 : far ? f * .5 : f * .16) + w; thread(c, [[x, .5], [x, .2], [hx, hy + .16]], .11, INK, 0); thread(c, [[x, .5], [x, .2], [hx, hy + .16]], .06, INK, .02); mitt(c, hx, hy, .5, (k < 0 ? Math.sin(t * 2 + i) * .08 : Math.sign(mate) * f * 1.15), [YEL, PINK, SKY, GRN][i]); });
    cut(c, rect(-.36, .52, .72, .42, .1), '#fff', { edge: .06 }); digits(c, String(q.n * 2 % 1000), 0, .75, .32);
  },
  mirror(c, t, q) {
    const Q = frame(c, 2.5, 3.1, '#dff4ff', YEL); c.save(); c.clip(Q); line(c, 'M-1.1 .2L.3-1.6M-.7 1.2L1.2-1.1', .2, '#ffffffaa'); const A = [[...ring(5, .78), [0, 0]], [[-.75, 1], [-.75, 0], [0, -.95], [.75, 0], [.75, 1], [0, .45]], [[-.8, -.9], [.8, -.9], [.1, -.3], [.8, .95], [-.8, .95], [-.25, .3]]], k = q.n % 3, f = q.n ? ease.inOut(clamp(q.a * 1.3)) : 1, P = between(A[(k + 2) % 3], A[k], f);
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5], [2, 5], [3, 5]]) thread(c, [P[a], P[b]], .08, PAPER, .06); P.forEach(([x, y], i) => dot(c, x, y + Math.sin(t * 2 + i) * .02, .19, [PINK, YEL, TEAL, ORG, BLUE, LIL][i])); c.restore();
  },
  rug(c, t, q) {
    c.save(); c.translate(0, -.85); c.scale(1, .42); const fringe = []; for (let i = -9; i <= 9; i++) { const y = i / 9 * 1.65; fringe.push(`M-2.2 ${y}H-2.48M2.2 ${y}H2.48`); } line(c, fringe.join(''), .07, INK); cut(c, rect(-2.25, -1.85, 4.5, 3.7, .2), TEAL, { lw: .1 }); line(c, rect(-1.98, -1.58, 3.96, 3.16, .15), .14, YEL);
    const f = q.n ? clamp(q.a / 2.6) * 8 : 8, P = RUG.slice(0, Math.floor(f) + 1); if (f < 8) P.push(along(RUG, f / 8)); const R = P.map(([x, y]) => [x * 1.35, y * 1.35]); if (R.length > 1) { line(c, path(R), .3, INK); line(c, path(R), .17, PINK); } if (f < 8) dot(c, ...R.at(-1), .2, YEL, .09); for (const p of [R[0], R.at(-1)]) if (f >= 8) dot(c, ...p, .17, PAPER, .09); c.restore();
  },
  train(c, t, q) {
    c.save(); c.translate(0, -.92); const at = f => { const a = (f % 1 + 1) % 1 * 8, i = Math.floor(a), z = a - i, p = CUBE[i], n = CUBE[(i + 1) % 8]; return [lerp(p[0], n[0], z), lerp(p[1], n[1], z)]; }, L = path(CUBE, true); line(c, L, .3, INK); line(c, L, .18, WOOD); c.setLineDash([.05, .17]); c.lineCap = 'butt'; line(c, L, .3, INK); c.setLineDash([]); line(c, L, .05, '#cfc6d8');
    const run = q.n ? clamp(q.a / 5.2) : 0, f = ease.inOut(run), seen = Math.floor(f * 8 + .02); CUBE.forEach(([x, y], i) => dot(c, x * 1.13, y * 1.32 + (y < 0 ? -.02 : .05), .13, q.n && (i <= seen || run >= 1) ? YEL : PAPER)); const cars = [0, 1, 2].map(k => at(f - k * .045)).map((p, k) => ({ p, k })).sort((a, b) => a.p[1] - b.p[1]);
    for (const { p: [x, y], k } of cars) { const b = q.n && run < 1 ? Math.sin(t * 30 + k) * .015 : 0; if (k) cut(c, rect(x - .2, y - .32 + b, .4, .3, .06), k === 1 ? PINK : SKY, { lw: .07, edge: .06 }); else { cut(c, rect(x - .22, y - .46 + b, .26, .44, .05), RED, { lw: .07, edge: .06 }); cut(c, rect(x - .04, y - .3 + b, .32, .28, .06), RED, { lw: .07, edge: .06 }); cut(c, rect(x + .1, y - .46 + b, .1, .18, .02), INK, { lw: .05, edge: .04 }); if (q.n && run < 1) for (let s = 0; s < 3; s++) { const z = (t * 1.6 + s / 3) % 1; c.globalAlpha = 1 - z; dot(c, x + .15 - z * .5, y - .56 - z * .5, .06 + z * .1, '#fff', .04); c.globalAlpha = 1; } } dot(c, x - .1, y, .07, INK, .02); dot(c, x + .12, y, .07, INK, .02); }
    c.restore();
  },
  basin(c, t, q) {
    cut(c, 'M-.42-.1C-.5 .02 .5 .02 .42-.1L.2-.9H-.2Z', '#cfc6d8'); cut(c, 'M-1.32-1.2C-1.2-.5-.6-.48 0-.48S1.2-.5 1.32-1.2Z', '#cfc6d8'); c.save(); c.translate(0, -1.22); const B = round(0, 0, 1.34, .4); cut(c, B, SKY); c.save(); c.clip(B); const { P, E } = net(), from = q.n ? (q.n * 7 + 5) % P.length : P.length >> 1, d = bfs({ n: P.length, edges: E }, from).dist, w = q.n ? q.a * 2.6 : 99;
    for (const [a, b] of E) line(c, path([P[a], P[b]]), .035, '#ffffffcc'); P.forEach(([x, y], i) => { const on = clamp(1 - Math.abs(w - d[i] - .5) * 1.1), up = on * .1, k = w > d[i] ? [PINK, YEL, ORG, GRN, LIL, TEAL][d[i] % 6] : PAPER, fade = w > 9; dot(c, x, y - up, .075 + on * .05, fade ? PAPER : k, .04); }); c.restore(); c.restore();
  },
  plant(c, t, q) {
    const N = TREE(), many = 8 + q.n % 7, g = q.n ? ease.back(clamp(q.a * 2.4)) : 1, n = Math.min(N.length, many), s = i => Math.sin(t * 1.1 + i * .6) * .03 * -N[i][1], X = i => N[i][0] + s(i), Y = i => N[i][1]; line(c, 'M0-.6V-1', .2, INK); line(c, 'M0-.6V-1', .1, BRN);
    for (let i = 1; i < n; i++) { const [, , k] = N[i], f = i === n - 1 ? g : 1, x = lerp(X(k), X(i), f), y = lerp(Y(k), Y(i), f); thread(c, [[X(k), Y(k)], [x, y]], .08, BRN, .06); } for (let i = 0; i < n; i++) { const f = i === n - 1 && i ? g : 1, k = N[i][2], x = i ? lerp(X(k), X(i), f) : X(0), y = i ? lerp(Y(k), Y(i), f) : Y(0); if (f > .05) cut(c, round(x, y, .2 * f), [GRN, '#57bf6d', '#c4e84f'][i % 3], { edge: .07 }); }
    cut(c, 'M-.62-.74H.62L.46-.04H-.46Z', ORG); cut(c, rect(-.72, -.92, 1.44, .26, .06), ORG); digits(c, `${n} − ${n - 1}`, 0, -.4, .26);
  },
  cradle(c, t, q) {
    const Q = frame(c, 2.5, 2.5, CREAM); c.save(); c.clip(Q); const on = q.n % 2, f = q.n ? ease.inOut(clamp(q.a * 1.1)) : 1, P = between(on ? KNOT : NEAT, on ? NEAT : KNOT, q.n ? f : 1), R = q.n ? P : KNOT; for (const [a, b] of STRING) thread(c, [R[a], R[b]], .055, on ? TEAL : RED, .045); R.forEach(([x, y]) => dot(c, x, y, .1, PAPER, .06)); c.restore();
  },
  glass(c, t, q) {
    const shade = i => HUES[pane(q.n, i)], f = q.n ? clamp(q.a * 2) : 1; glow(c, 0, 0, 1.9, '#fff6c8', .35); cut(c, round(0, 0, 1.32), INK);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - TAU / 4, Q = new Path2D(); Q.arc(0, 0, 1.24, a, a + TAU / 5); Q.arc(0, 0, .52, a + TAU / 5, a, true); Q.closePath(); c.globalAlpha = .55 + .45 * f; flat(c, Q, shade(i)); c.globalAlpha = 1; line(c, Q, .1, INK); } flat(c, round(0, 0, .5), shade(5)); line(c, round(0, 0, .5), .1, INK); c.save(); c.clip(round(0, 0, 1.24)); line(c, 'M-1.3 .1L.1-1.3M-1 .6L.6-1', .13, '#ffffff66'); c.restore();
  },
  dominoes(c, t, q) {
    const n = 11, X = i => -2 + i * .4, down = i => { const s = q.a - i * .13, back = 4.2; return !q.n || s < 0 ? 0 : s < back - i * .05 ? Math.min(1, (s * 5) ** 2) * (i === n - 1 ? 1 : .8) : clamp(1 - (s - back + i * .05) * 3) * .8; };
    for (let i = 0; i < n; i++) { c.save(); c.translate(X(i) + .07, -.04); c.rotate(down(i) * (i === n - 1 ? 1.45 : 1.12)); cut(c, rect(-.09, -.86, .18, .86, .04), i % 2 ? PAPER : PINK, { lw: .07, edge: .06 }); for (let k = 0; k <= i % 3; k++) flat(c, round(0, -.66 + k * .22, .045), INK); c.restore(); }
  },
  socks(c, t, q) {
    const Y = x => -.62 + (1 - (x / 2.2) ** 2) * .16, n = q.n % 4, orders = [[0, 1, 2, 0, 2, 1], [0, 0, 2, 1, 2, 1], [0, 0, 2, 2, 1, 1], [0, 1, 0, 2, 2, 1]], ids = [[0, 1, 2, 3, 4, 5], [0, 3, 2, 1, 4, 5], [0, 3, 2, 4, 1, 5], [0, 1, 3, 4, 2, 5]], f = q.n ? ease.inOut(clamp(q.a * 1.6)) : 1, was = ids[(n + 3) % 4], is = ids[n], X = k => -1.65 + k * .66; thread(c, [-2.2, -1.1, 0, 1.1, 2.2].map(x => [x, Y(x)]), .05, PAPER, .05);
    is.forEach((id, k) => { const from = was.indexOf(id), x = lerp(X(from), X(k), f), y = Y(x) + (from === k ? 0 : -Math.sin(f * Math.PI) * .3 * (from < k ? 1 : -.4)), kind = orders[0][id], col = [PINK, SKY, YEL][kind]; c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.7 + id) * .06); cut(c, 'M-.17 .02H.17V.7C.17 .82 .46 .86 .44 1.04C.42 1.2-.17 1.22-.17 .92Z', col, { edge: .08 }); c.save(); c.clip(new Path2D('M-.17 .02H.17V.7C.17 .82 .46 .86 .44 1.04C.42 1.2-.17 1.22-.17 .92Z')); if (kind === 0) line(c, 'M-.3 .22H.3M-.3 .44H.3', .09, PAPER); if (kind === 1) for (const y of [.2, .42, .64]) flat(c, round(0, y, .06), INK); if (kind === 2) line(c, 'M-.2 .2L0 .36L.2 .2M-.2 .46L0 .62L.2 .46', .07, RED); c.restore(); cut(c, rect(-.05, -.12, .1, .24, .03), WOOD, { lw: .05, edge: 0 }); c.restore(); });
    if (n === 2 && f >= 1) for (const x of [-1.32, 0, 1.32]) { const b = 1 + Math.sin(t * 5) * .1; flat(c, new Path2D(`M${x} ${.36 + .1 * b}l${-.12 * b} ${-.12 * b}a${.08 * b} ${.08 * b} 0 0 1 ${.12 * b} ${-.1 * b}a${.08 * b} ${.08 * b} 0 0 1 ${.12 * b} ${.1 * b}Z`), RED); }
  },
  fountain(c, t, q) {
    const hard = q.n ? clamp(1 - (q.a - 2) / 2) : 0, k = 1 + hard * .35; cut(c, 'M-1.3-.62C-1.2 .02-.7 0 0 0S1.2 .02 1.3-.62Z', '#cfc6d8'); cut(c, round(0, -.62, 1.3, .2), SKY); cut(c, 'M-.12-.6L-.09-1.5H.09L.12-.6Z', '#cfc6d8', { edge: .06 }); cut(c, 'M-.62-1.52C-.5-1.2 .5-1.2 .62-1.52Z', '#cfc6d8'); cut(c, round(0, -1.52, .62, .18), SKY);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = (.22 + i * .12) * k, h = (.75 - i * .14) * k, P = Array.from({ length: 9 }, (_, j) => { const f = j / 8; return [s * f * w * 1.6, -1.6 - Math.sin(f * Math.PI * .92) * h + f * .12]; }); line(c, path(P), .1, INK); line(c, path(P), .055, '#fff'); } // up in the middle, down on both sides, and all of it arrives
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, f = (t * (.7 + hard * .5) + i * .083 * 1.7) % 1, x = s * (.62 + f * .16), y = -1.5 + f * f * .82; dot(c, x, y, .055, '#fff', .035); } for (let i = 0; i < 2; i++) { const z = (t * .6 + i / 2) % 1; c.globalAlpha = 1 - z; line(c, round(0, -.6, .3 + z * .8, .16), .04, '#fff'); c.globalAlpha = 1; }
  },
  lantern(c, t, q) {
    const { C, k, T } = mono(q.n), f = q.n ? clamp(q.a * 1.4) : 1, s = Math.sin(t * .9) * .04, Y = 2.6; c.rotate(s); line(c, 'M0 0V1.5', .1, INK); glow(c, 0, Y, 1.9, k ? '#9fc0ff' : '#ff9ab0', .4 + f * .15); cut(c, path(SIX.map(([x, y]) => [x * 1.18, Y + y * 1.18]), true), '#fff8dc'); const P = SIX.map(([x, y]) => [x * .95, Y + y * .95]);
    ALL.forEach(([a, b], i) => { if (i < f * 15) line(c, path([P[a], P[b]]), .055, C[i] ? BLUE : RED); }); if (f >= 1) { const p = .16 + Math.sin(t * 4) * .02, Q = path(T.map(i => P[i]), true); c.globalAlpha = .3; flat(c, Q, k ? BLUE : RED); c.globalAlpha = 1; line(c, Q, p + .07, INK); line(c, Q, p, k ? BLUE : RED); } P.forEach(p => dot(c, ...p, .12, PAPER)); cut(c, rect(-.3, 1.3, .6, .16, .04), INK, { edge: .05 }); line(c, 'M0 3.86V4.1M-.1 3.9V4.05M.1 3.9V4.05', .05, INK);
  },
  globe(c, t, q) {
    const P = crowd(), E = throws(q.n), s = q.n ? clamp(1 - q.a / .8) * Math.sin(q.a * 40) * .06 : 0, m = q.n ? clamp((q.a - .5) / 6) * 34 : 34, L = E.slice(0, Math.floor(m)), up = Array.from({ length: 22 }, (_, i) => i), root = i => up[i] === i ? i : up[i] = root(up[i]); for (const [a, b] of L) up[root(a)] = root(b); const size = P.map((_, i) => up.reduce((n, _, j) => n + (root(j) === root(i)), 0)), big = Math.max(...size);
    c.translate(s, 0); cut(c, 'M-.9-.02L-.74-.6H.74L.9-.02Z', RED); const B = round(0, -1.46, 1); cut(c, B, '#dff4ff'); c.save(); c.clip(B); c.translate(0, -1.46); for (const [a, b] of L) line(c, path([P[a], P[b]]), .045, size[a] === big && big > 2 ? PINK : '#9aa7b8'); P.forEach(([x, y], i) => dot(c, x + s * 2 * hash(i, 2), y + s * 2 * hash(i, 3), .085, size[i] === big && big > 2 ? PINK : PAPER, .045)); if (q.n && q.a < 7) for (let i = 0; i < 16; i++) { const z = (q.a * .32 + i / 16) % 1; flat(c, round(hash(i, 5) * .9 + Math.sin(t + i) * .06, -1 + z * 2, .035), '#fff'); } c.restore(); line(c, 'M-.7-1.75Q-.55-2.1-.25-2.2', .1, '#ffffffdd'); digits(c, `${Math.floor(m)}`, 0, -.21, .27, '#fff');
  },
  switches(c, t, q) {
    const L = lit(q.n), k = (q.n - 1) * 2 % 5; cut(c, rect(-2.05, -.1, 4.1, .72, .14), DARK); line(c, 'M-1.6-.3H1.6', .16, INK); line(c, 'M-1.6-.3H1.6', .08, PAPER);
    L.forEach((on, i) => { const x = -1.6 + i * .8; if (on) glow(c, x, -.32, .72, YEL, .7); cut(c, round(x, -.32, .27), on ? YEL : '#6b6478', { edge: .08 }); const p = q.n && i === k ? clamp(1 - q.a * 3) : 0; cut(c, round(x, .28 + p * .04, .15), i === k && q.n ? PINK : PAPER, { edge: 0, lw: .06 }); });
  },
  cat(c, t, q) {
    c.save(); c.translate(0, -.72); const R = round(0, 0, 1.22, .4); line(c, R, .3, INK); line(c, R, .18, CREAM); const step = q.n ? q.n - 1 + ease.out(clamp(q.a * 2.2)) : 0, at = k => { const a = (k + step) / 6 * TAU; return [Math.cos(a) * 1.22, Math.sin(a) * .49, a]; }; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; dot(c, Math.cos(a) * 1.22, Math.sin(a) * .49, .12, YEL); }
    const cat = ([x, y, a]) => { const d = Math.sin(a) > 0 ? -1 : 1; c.save(); c.translate(x, y); c.scale(d, 1); thread(c, [[-.32, -.2], [-.56, -.4], [-.5, -.7 + Math.sin(t * 3) * .05]], .1, INK, .02); cut(c, 'M-.4 0C-.46-.4-.2-.48 .04-.48C.3-.48 .44-.3 .4 0Z', INK, { edge: .1 }); cut(c, 'M.08-.4L.1-.82L.26-.7H.44L.6-.82L.62-.44C.6-.24 .1-.24 .08-.4Z', INK, { edge: .1 }); for (const e of [.24, .47]) { flat(c, round(e, -.52, .08), YEL); flat(c, round(e + .02, -.52, .035), INK); } c.restore(); };
    const mouse = ([x, y, a]) => { const d = Math.sin(a) > 0 ? -1 : 1; c.save(); c.translate(x, y); c.scale(d, 1); thread(c, [[-.2, -.08], [-.44, -.04], [-.6, -.14]], .05, PINK, .02); cut(c, 'M-.26 0C-.28-.3 0-.36 .14-.26C.28-.2 .36-.06 .32 0Z', '#cfc6d8', { edge: .08 }); cut(c, round(.02, -.3, .1), PINK, { edge: .05, lw: .06 }); flat(c, round(.18, -.14, .035), INK); c.restore(); }; const both = [[at(0), cat], [at(3), mouse]].sort((a, b) => a[0][1] - b[0][1]); for (const [p, f] of both) f(p); c.restore();
  },
  sandbox(c, t, q) {
    const Q = frame(c, 2.5, 2.5, '#0d1416', WOOD), A = pile(q.n % 40 + 6), s = 2.06 / 11, f = q.n ? clamp(q.a * 1.6) : 1; c.save(); c.clip(Q); for (let i = 0; i < 121; i++) { const x = (i % 11 - 5) * s, y = ((i / 11 | 0) - 5) * s, d = Math.hypot(x, y); if (!A[i]) continue; const k = clamp((f * 2.2 - d) * 4 + .3); c.fillStyle = ['', '#7a5a2a', '#e0a53a', '#ffe08a'][A[i]]; c.fillRect(x - s * .46 * k, y - s * .46 * k, s * .92 * k, s * .92 * k); } c.restore();
  },
  drum(c, t, q) {
    const m = q.n % 4, hit = q.n ? Math.exp(-q.a * .9) : 0; cut(c, 'M-1.1-1.62V-.42C-1-.02 1-.02 1.1-.42V-1.62Z', BLUE); line(c, 'M-1.1-1.3L-.66-.28L-.2-1.2L.2-.2L.62-1.24L1.1-.44', .13, INK); line(c, 'M-1.1-1.3L-.66-.28L-.2-1.2L.2-.2L.62-1.24L1.1-.44', .06, YEL); const T = round(0, -1.64, 1.12, .34); cut(c, T, CREAM); c.save(); c.clip(T); c.translate(0, -1.64); c.scale(1.12, .38);
    if (q.n) for (let j = 0; j < 7; j++) for (let i = 0; i < 24; i++) { const r = (j + .5) / 7, a = i / 24 * TAU, v = [Math.cos(2 * a) * Math.sin(r * Math.PI), Math.cos(a) * Math.sin(r * Math.PI), Math.cos(r * Math.PI * 1.5), Math.cos(3 * a) * Math.sin(r * Math.PI)][m] * Math.sin(q.a * 14), z = Math.abs(v) * hit; if (z < .04) { flat(c, round(Math.cos(a) * r, Math.sin(a) * r, .02), '#00000022'); continue; } flat(c, round(Math.cos(a) * r, Math.sin(a) * r - v * hit * .22, .03 + z * .05), v > 0 ? RED : TEAL); } c.restore(); for (const s of [-1, 1]) { c.save(); c.translate(s * .75, -2); c.rotate(s * (.75 - (q.n && q.n % 2 === (s > 0 ? 1 : 0) ? clamp(1 - q.a * 5) * .5 : 0))); line(c, 'M0 .1V-.5', .13, INK); line(c, 'M0 .1V-.5', .06, WOOD); cut(c, round(0, .12, .12), PAPER, { edge: .05, lw: .06 }); c.restore(); }
  },
  tiles(c, t, q) {
    const Q = frame(c, 2.3, 2.3, DARK), S = slid(), n = q.n % S.length, A = S[n], B = S[(n + S.length - 1) % S.length], f = q.n ? ease.out(clamp(q.a * 5)) : 1, s = 1.8 / 3; A.forEach((v, i) => { if (!v) return; const o = B.indexOf(v), x = lerp(o % 3, i % 3, f) * s - .9 + s / 2, y = lerp(o / 3 | 0, i / 3 | 0, f) * s - .9 + s / 2; cut(c, rect(x - s * .46, y - s * .46, s * .92, s * .92, .08), v % 2 ? GRN : CREAM, { lw: .06, edge: 0 }); digits(c, String(v), x, y + .02, .34); });
  },
  picture(c, t, q, home) {
    frame(c, 2.9, 2.3, CREAM); const z = q.n ? ease.inOut(clamp(q.a / 1.6)) : 0; c.save(); c.clip(rect(-1.23, -.93, 2.46, 1.86, .05)); // the same room again, smaller: and in it hangs this picture
    const room = d => { flat(c, rect(-1.24, -.94, 2.48, 1.9, 0), home?.wall ?? '#ffe3b8'); flat(c, rect(-1.24, .4, 2.48, .56, 0), home?.floor ?? WOOD); line(c, 'M-1.24 .4H1.24', .05, INK); cut(c, 'M-1.02 .66C-1.06 .4-.44 .4-.48 .66Z', PINK, { lw: .05, edge: .03 }); dot(c, .8, .42, .19, INK, .02); eyes(c, .8, .38, .05, -1, -.4); line(c, 'M.73 .6V.74M.87 .6V.74', .05, INK); if (d < 6) { c.save(); c.translate(-.08, -.24); c.scale(.36, .36); cut(c, rect(-1.45, -1.15, 2.9, 2.3, .12), WOOD, { lw: .1 }); c.save(); c.clip(rect(-1.23, -.93, 2.46, 1.86, .05)); room(d + 1); c.restore(); line(c, rect(-1.23, -.93, 2.46, 1.86, .05), .07, INK); c.restore(); } };
    const S = .36 ** -z, X = -.08 / (1 - .36), Y = -.24 / (1 - .36); c.translate(X, Y); c.scale(S, S); c.translate(-X, -Y); room(0); c.restore(); line(c, rect(-1.23, -.93, 2.46, 1.86, .05), .06, INK); // walk into it, and nothing has changed
  },
  chest(c, t, q) {
    const s = q.n ? clamp(1 - q.a / 1.1) : 0, up = q.n && q.a > .35 && q.a < 2.4 ? Math.min(1, (q.a - .35) * 6, (2.4 - q.a) * 6) : 0; c.translate(Math.sin(q.a * 46) * .05 * s, 0); if (up > 0) { cut(c, rect(-1.16, -1.36, 2.32, .5, .02), '#0c0a0e', { edge: 0 }); eyes(c, Math.sin(t * 2) * .4, -1.12, .12, Math.sin(t * 2), -.2); } cut(c, rect(-1.2, -1.02, 2.4, 1, .08), BRN); line(c, 'M-1.2-.52H1.2', .06, INK); c.save(); c.translate(0, -1 - up * .3); c.rotate(-up * .05); cut(c, 'M-1.24 0C-1.3-.86-.9-.9 0-.9S1.3-.86 1.24 0Z', WOOD); c.restore(); for (const x of [-.8, .8]) { flat(c, rect(x - .11, -1, .22, .98, .02), YEL); line(c, rect(x - .11, -1, .22, .98, .02), .06, INK); }
    for (const x of [-.32, 0, .32]) { c.save(); c.translate(x, -.86); c.rotate(Math.sin(q.a * 30 + x * 9) * .3 * s); line(c, 'M-.07 .02V-.1A.07 .07 0 0 1 .07-.1V.02', .06, INK); cut(c, rect(-.12, 0, .24, .22, .04), '#cfc6d8', { lw: .06, edge: 0 }); flat(c, round(0, .1, .035), INK); c.restore(); }
  },
};
export const RULES = { RUG, CLAUS, CUBE, KNOT, NEAT, STRING, TREE, mono, ALL, pile, slid, lit, throws, pane }; // what the things are made of, so that tests can check that they keep their word
export { dot, digits, eyes, frame, thread, PINK, RED, YEL, TEAL, BLUE, SKY, GRN, LIL, ORG, BRN, WOOD, CREAM, DARK };
