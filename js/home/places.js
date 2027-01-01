// A full notebook brings its owner a place at home. Whoever does not come along at the moment is there. Touch it: then it comes along, or it lies down again, and the place does what its net is about.
// draw(c, t, q) and q as in trophies.js. FRONT: what is in front of whoever lies in it. REST: [x, y of the feet, how large, is it asleep] in there.
import { TAU, clamp, ease, hash, lerp, ring } from '../util.js';
import { INK, PAPER } from '../ink.js';
import { cut, flat, line, round } from '../closet.js';
import { BRN, CREAM, DARK, GRN, LIL, ORG, PINK, RED, SKY, TEAL, WOOD, YEL, path, rect } from './trophies.js';

const span = n => Array.from({ length: n }, (_, i) => i), loop = L => L.map((v, i) => [v, L[(i + 1) % L.length]]), busy = (q, d) => q.n > 0 && q.a < d, along = (P, f) => { const k = clamp(f) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)), z = k - i; return [lerp(P[i][0], P[i + 1][0], z), lerp(P[i][1], P[i + 1][1], z)]; };
const bead = (c, [x, y], r, fill = PAPER, w = .06) => { flat(c, round(x, y, r), fill); line(c, round(x, y, r), w, INK); }, stick = (c, a, b, w = .12, col = WOOD) => { const Q = path([a, b]); line(c, Q, w + .11, INK); line(c, Q, w, col); };
// Round, and seen from a little above
const low = (n, rx, ry, y, a = 0) => span(n).map(i => [Math.cos(a + i / n * TAU) * rx, y + Math.sin(a + i / n * TAU) * ry]);

const SPINE = [[-1.35, -.86], [-.68, -1], [0, -.94], [.68, -1.02], [1.35, -.9]], LEAVES = [[0, -1.75, -1.2], [0, -1.6, -.45], [1, -.95, -.42], [1, -.5, -1.6], [2, .05, -1.62], [3, .45, -.45], [3, 1, -1.62], [4, 1.75, -1.25], [4, 1.62, -.5]];
const HOLES = [[-.5, -.38], [-.12, -.98], [.32, -.32], [.62, -1.2], [1.12, -.36], [1.22, -1.02]], RUN = [0, 1, 2, 3, 4, 5, 1, 3, 5, 0];
const CELLS = [[0, 2.12], ...span(6).map(i => [Math.sin(i / 6 * TAU) * .76, 2.12 - Math.cos(i / 6 * TAU) * .76])], FLIGHT = [0, 1, 2, 3, 4, 5, 6, 0];
const GABLE = [[-1.1, -.06], [-1.1, -1.35], [0, -2.3], [1.1, -1.35], [1.1, -.06]], FIVE = ring(5, .6).map(([x, y]) => [x, y - 1.08]), GAPS = loop([0, 2, 4, 1, 3]);
const STONES = low(6, 1.25, .46, -.5, TAU / 12), SWIM = low(8, 1.32, .4, -.5, TAU / 16);
const BOX = [[-.95, -.06], [.55, -.06], [.55, -1.3], [-.95, -1.3]], DEEP = BOX.map(([x, y]) => [x + .42, y - .36]), CORNERS = [...BOX, ...DEEP], EDGES = [...loop([0, 1, 2, 3]), ...span(4).map(i => [i, i + 4]), ...loop([4, 5, 6, 7])];
// What each of them is, for whoever wants to count (tests/clothes.test.js)
export const NETS = { __proto__: null,
  branch: { n: 14, edges: [...span(4).map(i => [i, i + 1]), ...LEAVES.map(([v], i) => [v, 5 + i])] }, cheese: { n: 6, edges: RUN.slice(1).map((v, i) => [RUN[i], v]) }, hive: { n: 7, edges: [...span(6).map(i => [0, i + 1]), ...loop([1, 2, 3, 4, 5, 6])], flight: FLIGHT },
  kennel: { n: 5, edges: loop([0, 1, 2, 3, 4]) }, pool: { n: 9, edges: span(8).map(i => [0, i + 1]) }, sheet: { n: 5, edges: loop([0, 1, 2, 3, 4]), gaps: GAPS }, stones: { n: 6, edges: loop([0, 1, 2, 3, 4, 5]) }, carton: { n: 8, edges: EDGES, pos: CORNERS },
};

const stone = (c, i, q) => { const k = (q.n - 1) % 6, up = i === k && busy(q, 1.2) ? Math.sin(q.a / 1.2 * Math.PI) * 1.1 : 0, [x, y] = STONES[i]; cut(c, new Path2D(`M${x - .34} ${y - up + .06}C${x - .4} ${y - up - .34} ${x - .1} ${y - up - .5} ${x + .12} ${y - up - .42}C${x + .42} ${y - up - .34} ${x + .42} ${y - up} ${x + .3} ${y - up + .1}Q${x} ${y - up + .2} ${x - .34} ${y - up + .06}Z`), ['#b9b3c9', '#cfc6d8', '#a59fb8'][i % 3]); };
const ropes = (c, q, L) => { const k = busy(q, 1.2) ? (q.n - 1) % 6 : -1; for (const i of L) { const j = (i + 1) % 6; if (i === k || j === k) continue; line(c, path([STONES[i], STONES[j]]), .1, k < 0 ? WOOD : YEL); } };
const water = (c, t, q) => { const f = busy(q, 1.4) ? q.a / 1.4 : 1; for (const P of SWIM) { const [x, y] = along([[0, -.5], P], ease.out(clamp(f * 2))); line(c, path([[0, -.5], P]), .05, '#dff4ff'); if (f < 1) flat(c, round(x, y, .1), YEL); } };
export const PLACES = { __proto__: null,
  nest(c, t, q) { const k = q.n && q.a < 2 ? Math.floor(q.a / .45) : -1; cut(c, 'M-1.28-.5C-1.2 .1-.7 .02 0 .02S1.2 .1 1.28-.5Z', BRN); cut(c, round(0, -.52, 1.28, .42), '#c98a4b'); [1.06, .7, .34].forEach((r, i) => { const on = 2 - i === k; line(c, round(0, -.52, r, .42), .17, INK); line(c, round(0, -.52, r, .42), .09, on ? PAPER : [RED, ORG, YEL][i]); }); },
  branch(c, t, q) { // without its leaves it is only a path
    const f = busy(q, 3) ? q.a : 9, off = clamp(f / 1.3), grow = f < 2 ? 0 : clamp((f - 2) * 1.6); line(c, 'M0-.94V-.04M-.5-.04H.5', .28, INK); line(c, 'M0-.94V-.06M-.46-.05H.46', .15, WOOD);
    LEAVES.forEach(([v, x, y], i) => { const [a, b] = SPINE[v], there = f >= 3 || grow > 0, k = f >= 3 ? 1 : grow; if (there) line(c, path([[a, b], [lerp(a, x, k), lerp(b, y, k)]]), .1, INK); c.save(); there ? c.translate(lerp(a, x, k), lerp(b, y, k)) : c.translate(x + Math.sin(off * 7 + i) * .18, lerp(y, -.08, off ** 1.5)); c.rotate(there ? Math.atan2(x - a, b - y) + Math.sin(t * 1.7 + i) * .08 : hash(i, 2) * 2 + off * 3); c.scale(there ? k : 1, there ? k : 1); cut(c, 'M0 .2C-.26 .06-.22-.28 0-.42C.22-.28 .26 .06 0 .2Z', GRN, { lw: .07, edge: 0 }); c.restore(); });
    for (const [w, col] of [[.3, INK], [.17, '#8a5a2b']]) line(c, path(SPINE), w, col); for (const P of SPINE) bead(c, P, .13, YEL);
  },
  cheese(c, t, q) { // an even number of tunnels at every hole
    c.translate(.35, 0); cut(c, 'M-1-.04L-1-.42Q.1-1.5 1.5-1.62V-.04Z', YEL); const P = RUN.map(i => HOLES[i]); line(c, path(P), .17, '#d9a400'); HOLES.forEach(([x, y]) => { flat(c, round(x, y, .17, .9), '#a87400'); flat(c, round(x + .02, y + .04, .12, .8), '#c98f00'); });
    if (busy(q, 3)) { const f = q.a / 2.7, [x, y] = along(P, f); line(c, path([...P.slice(0, Math.floor(clamp(f) * 9) + 1), [x, y]]), .07, PAPER); bead(c, [x, y], .1, PINK, .05); }
  },
  hive(c, t, q) { // seven rooms, and one round through all of them
    c.rotate(Math.sin(t * .9) * .02 + (busy(q, 2) ? Math.sin(q.a * 8) * .05 * (1 - q.a / 2) : 0)); line(c, 'M0 0V1', .1, INK); const k = busy(q, 2.8) ? q.a / .4 : -1; CELLS.forEach(([x, y], i) => cut(c, path(ring(6, .44, .5).map(([a, b]) => [x + a, y + b]), true), i ? ORG : '#ffc21a')); CELLS.forEach(([x, y], i) => { flat(c, path(ring(6, .28, .5).map(([a, b]) => [x + a, y + b]), true), Math.floor(k) >= 0 && FLIGHT[Math.floor(k)] === i ? '#fff6c9' : i ? '#a85a10' : '#7a3d08'); });
    if (k >= 0) { const P = FLIGHT.map(i => CELLS[i]); line(c, path([...P.slice(0, Math.floor(clamp(k / 7) * 7) + 1), along(P, k / 7)]), .06, PAPER); }
  },
  kennel(c, t, q) { // five sticks. whichever you take, it still hangs together
    const k = busy(q, 1.8) ? (q.n - 1) % 5 : -1, f = k < 0 ? 0 : Math.sin(q.a / 1.8 * Math.PI); flat(c, path(GABLE, true), '#d9703a'); flat(c, 'M-.6-.06V-.9C-.6-1.6 .6-1.6 .6-.9V-.06Z', DARK); NETS.kennel.edges.forEach(([a, b], i) => { const A = GABLE[a], B = GABLE[b], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 1.1], l = Math.hypot(...m) || 1, d = i === k ? f * .6 : 0, s = P => [P[0] + m[0] / l * d, P[1] + m[1] / l * d]; stick(c, s(A), s(B), .17, k < 0 ? WOOD : i === k ? RED : YEL); }); for (const P of GABLE) bead(c, P, .17, CREAM);
  },
  pool(c, t, q) { cut(c, 'M-1.5-.5C-1.5 .1-1 .04 0 .04S1.5 .1 1.5-.5Z', TEAL); cut(c, round(0, -.5, 1.5, .36), SKY); water(c, t, q); },
  sheet(c) { for (const s of [-1, 1]) { line(c, `M${s * 1.45}-2.5V-.04M${s * 1.45 - .3}-.04H${s * 1.45 + .3}`, .2, INK); line(c, `M${s * 1.45}-2.5V-.06`, .09, WOOD); } },
  stones(c, t, q) { flat(c, round(0, -.42, 1.3, .36), 'rgba(21, 17, 13, .12)'); const L = span(6).filter(i => STONES[i][1] < -.5); ropes(c, q, [3, 4, 2]); L.sort((a, b) => STONES[a][1] - STONES[b][1]).forEach(i => stone(c, i, q)); },
  carton(c) { flat(c, path(DEEP, true), '#8a5a2b'); flat(c, path([CORNERS[0], CORNERS[1], CORNERS[5], CORNERS[4]], true), '#a5713a'); line(c, path(DEEP, true), .07, INK); for (const i of [0, 3]) line(c, path([BOX[i], DEEP[i]]), .07, INK); },
};
export const INFRONT = { __proto__: null,
  nest(c) { const Q = new Path2D('M-1.28-.5C-1.2 .1-.7 .02 0 .02S1.2 .1 1.28-.5Q.9-.16 0-.14T-1.28-.5Z'); flat(c, Q, BRN); line(c, 'M-1.28-.5C-1.2 .1-.7 .02 0 .02S1.2 .1 1.28-.5M-1.28-.5Q-.9-.14 0-.12T1.28-.5', .08, INK); line(c, 'M-.9-.12L-.6-.02M-.3-.06L0-.04M.5-.1L.8-.08', .05, '#d9a86a'); },
  pool(c) { const Q = new Path2D('M-1.5-.5C-1.5 .1-1 .04 0 .04S1.5 .1 1.5-.5Q1.1-.13 0-.13T-1.5-.5Z'); flat(c, Q, TEAL); line(c, 'M-1.5-.5C-1.5 .1-1 .04 0 .04S1.5 .1 1.5-.5M-1.5-.5Q-1.1-.13 0-.13T1.5-.5', .08, INK); SWIM.forEach(([x, y]) => { if (y > -.5) bead(c, [x, y + .06], .09, YEL, .05); }); },
  sheet(c, t, q) { // what is there and what is not there look the same
    const w = Math.sin(t * 1.3) * .05, turn = q.n % 2, f = busy(q, .7) ? q.a / .7 : 1; line(c, 'M-1.45-2.1Q0-1.95 1.45-2.1', .07, INK); cut(c, new Path2D(`M-1.05-2.04Q0-1.94 1.05-2.04L${1.05 + w}-.2Q.5 ${-.08 + w} 0-.2T${-1.05 + w}-.2Z`), PAPER); for (const x of [-.85, .85]) line(c, `M${x}-2.18V-1.9`, .1, PINK);
    c.save(); c.translate(0, -1.08); c.rotate((1 - f) * TAU / 5); c.translate(0, 1.08); const lines = (E, on, col) => { c.setLineDash(on ? [] : [.001, .16]); for (const [a, b] of E) line(c, path([FIVE[a], FIVE[b]]), on ? .09 : .08, on ? INK : col); c.setLineDash([]); }; lines(NETS.sheet.edges, !turn, '#7f95d6'); lines(GAPS, !!turn, '#7f95d6'); for (const P of FIVE) bead(c, P, .12, LIL); c.restore();
  },
  stones(c, t, q) { ropes(c, q, [0, 1, 5]); span(6).filter(i => STONES[i][1] >= -.5).sort((a, b) => STONES[a][1] - STONES[b][1]).forEach(i => stone(c, i, q)); },
  carton(c, t, q) { // eight corners, twelve edges, six sides
    flat(c, path([CORNERS[1], CORNERS[5], CORNERS[6], CORNERS[2]], true), '#b9793a'); flat(c, path(BOX, true), '#d9a066'); line(c, path(BOX, true), .09, INK); line(c, path([CORNERS[1], CORNERS[5], CORNERS[6], CORNERS[2]], true), .09, INK); line(c, 'M-.75-.3H-.35M-.75-.48H-.5', .06, '#8a5a2b'); const k = busy(q, 3) ? Math.floor(q.a / .2) : -1; if (k >= 0) { EDGES.slice(0, k + 1).forEach(([a, b]) => line(c, path([CORNERS[a], CORNERS[b]]), .07, YEL)); CORNERS.forEach(P => bead(c, P, .1, k > 11 ? YEL : PAPER, .05)); }
  },
};
export const REST = { __proto__: null, nest: [0, -.24, .62, true], branch: [0, -.98, .7, true], cheese: [-1.02, -.02, .55, false], hive: [.66, 3.34, .5, false], kennel: [0, -.06, .6, true], pool: [0, -.3, .62, false], sheet: [0, -1.58, .62, false], stones: [0, -.36, .62, false], carton: [-.02, -.64, .62, false] };
