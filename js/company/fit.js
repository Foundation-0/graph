// What companions wear, and where it sits on each of them. Every piece is a little net that can be put on, and tests/clothes.test.js counts whether it is the one its sentence talks about (js/looks.js).
// A neck: 0,0 is the middle of the throat, and the throat goes from -1 to 1. A cap: 0,0 is the top of the head, as for the hats in js/closet.js. k: how small it will be drawn, so that the ink stays as thick as on the animal.
import { TAU } from '../util.js';
import { INK, PAPER } from '../ink.js';
import { cut, flat, line, round } from '../closet.js';

const PINK = '#ff4f9a', RED = '#ff5136', YEL = '#ffd400', TEAL = '#00b8a9', BLUE = '#3f6bff', SKY = '#7ed9ff', GRN = '#86d63f', LIL = '#b79cff', ORG = '#ff9326', BRN = '#a5602c', GOLD = '#ffc21a';
const span = n => Array.from({ length: n }, (_, i) => i), chain = n => span(n - 1).map(i => [i, i + 1]), loop = n => [...chain(n), [n - 1, 0]], oval = (n, rx, ry, y) => span(n).map(i => [Math.sin((i + .5) / n * TAU) * rx, y - Math.cos((i + .5) / n * TAU) * ry]);
const sag = (n, d) => span(n).map(i => { const u = i / (n - 1) * 2 - 1; return [u, d * (1 - u * u)]; }); // along something that hangs between two shoulders
const inked = (c, d, fill, k, edge = .11) => cut(c, d, fill, { lw: .075 / k, edge: edge / k }), bead = (c, x, y, r, fill, k, edge = 0) => cut(c, round(x, y, r), fill, { lw: .038 / k, edge: edge / k }), thick = (c, d, w, col, k) => { line(c, d, w + .15 / k, INK); line(c, d, w, col); };
const way = P => new Path2D('M' + P.map(p => p.join(' ')).join('L')), leaf = (c, x, y, a, s, k) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); inked(c, 'M0 0C-.5-.28-.42-.86 0-1.1C.42-.86 .5-.28 0 0Z', GRN, k * s, 0); line(c, 'M0-.1V-.7', .05 / (k * s), '#4d9a1e'); c.restore(); };
const flower = (c, x, y, r, col, k) => { const Q = new Path2D(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; Q.moveTo(x + Math.cos(a) * r * .6 + r * .5, y + Math.sin(a) * r * .6); Q.arc(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .5, 0, TAU); } line(c, Q, .13 / k, INK); flat(c, Q, col); flat(c, round(x, y, r * .38), col === YEL ? ORG : YEL); };

// ── the nets
const side = s => [[-.28, -.28], [-.3, -.8], [-.66, -.46], [-.72, -.98], [-1.02, -.5]].map(([x, y]) => [x * s, y]);
export const NETS = { __proto__: null,
  scarf: { n: 4, edges: chain(4) }, // the throat, and three stripes down from it
  garland: { n: 8, edges: [...chain(4), [0, 4], [1, 5], [2, 6], [3, 7]], pos: [...span(4).map(i => { const u = i * .44 - .66; return [u, .7 * (1 - u * u)]; }), [-1, .62], [-.3, 1.2], [.32, 1.2], [1, .62]] },
  bow: { n: 5, edges: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4], [4, 0]] },
  wreath: { n: 8, edges: loop(8), pos: oval(8, .98, .46, .44) },
  collar: { n: 2, edges: [[0, 1]] },
  pearls: { n: 8, edges: loop(8), pos: sag(8, .9) },
  gap: { n: 2, edges: [] },
  chain: { n: 5, edges: chain(5), pos: sag(5, .55) },
  cloth: { n: 6, edges: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]] }, // boxes, and which of them touch
  ends: { n: 5, edges: chain(5), pos: [[-.6, .02], [-.32, -.1], [0, -.14], [.32, -.1], [.6, .02]] },
  wool: { n: 7, edges: chain(7), pos: [[-.46, -.02], [.44, -.12], [-.42, -.24], [.38, -.35], [-.28, -.45], [.16, -.53], [0, -.62]] },
  comb: { n: 6, edges: loop(6), pos: span(6).map(i => [Math.cos(i / 6 * TAU) * .6, -.46 + Math.sin(i / 6 * TAU) * .6]) },
  twigs: { n: 11, edges: [1, 6].flatMap(a => [[0, a], [a, a + 1], [a, a + 2], [a + 2, a + 3], [a + 2, a + 4]]), pos: [[0, 0], ...side(1), ...side(-1)] },
  captain: { n: 5, edges: [[0, 1], [0, 2], [0, 3], [0, 4]], pos: [[0, -.3], [-.24, -.46], [.24, -.46], [-.24, -.14], [.24, -.14]] },
  helmet: { n: 3, edges: chain(3), pos: [[-.34, -.22], [0, -.32], [.34, -.22]] },
  patches: { n: 4, edges: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]] }, // patches, and which of them touch
};
const small = (c, { pos, edges }, w, col, r, dots = col) => { for (const [a, b] of edges) line(c, way([pos[a], pos[b]]), w, col); for (const [x, y] of pos) flat(c, round(x, y, r), dots); };

export const NECKS = { __proto__: null, // looked up by names out of a save, which may be anything
  scarf(c, t, k) { const w = Math.sin(t * 2.1) * .05, C = [YEL, ORG, RED]; c.save(); c.translate(.46, .5); c.rotate(-.1 + w); line(c, 'M-.3 1.2V1.36M-.1 1.2V1.4M.1 1.2V1.4M.3 1.2V1.36', .045 / k, INK); inked(c, 'M-.38-.1H.38V1.2H-.38Z', PAPER, k); C.forEach((col, i) => flat(c, new Path2D(`M-.38 ${i * .4}H.38V${i * .4 + .4}H-.38Z`), col)); line(c, 'M-.38 .4H.38M-.38 .8H.38', .035 / k, INK); line(c, 'M-.38-.1H.38V1.2H-.38Z', .06 / k, INK); c.restore(); inked(c, 'M-1.04-.22Q0 .2 1.04-.22L1.04 .16Q0 .62-1.04 .16Z', SKY, k); },
  garland(c, t, k) { const { pos } = NETS.garland; thick(c, new Path2D('M-1 0Q0 1.4 1 0'), .07 / k, '#7a5a2a', k); for (let i = 0; i < 4; i++) { const [a, b] = [pos[i], pos[i + 4]]; leaf(c, a[0], a[1], Math.atan2(b[0] - a[0], a[1] - b[1]) + Math.sin(t * 2 + i) * .1, .74, k); } },
  bow(c, t, k) { const w = Math.sin(t * 3) * .05; inked(c, new Path2D(`M0 .3C-.5-.4-1.2 ${-.34 + w}-1.12 .3C-1.2 ${.96 + w}-.5 1 0 .3C.5-.4 1.2 ${-.34 - w} 1.12 .3C1.2 ${.96 - w} .5 1 0 .3Z`), PINK, k); bead(c, 0, .3, .24, '#ff9ec7', k); },
  wreath(c, t, k) { const P = NETS.wreath.pos, C = [PINK, YEL, PAPER, SKY]; line(c, round(0, .44, .98, .47), .1 / k, '#4d9a1e'); span(8).sort((a, b) => P[a][1] - P[b][1]).forEach(i => flower(c, P[i][0], P[i][1] + Math.sin(t * 2 + i) * .03, .34, C[i % 4], k)); },
  collar(c, t, k) { const w = Math.sin(t * 2.6) * .1; thick(c, 'M-1-.08Q0 .5 1-.08', .3, RED, k); c.save(); c.translate(0, .24); c.rotate(w); line(c, 'M0 0V.3', .08 / k, INK); for (const [q, col] of [[.15 / k, INK], [0, PAPER]]) { line(c, 'M-.46 .56H.46', .24 + q, col); for (const s of [-1, 1]) flat(c, round(s * .5, .56, .26 + q / 2), col); } c.restore(); },
  pearls(c, t, k) { const P = NETS.pearls.pos; line(c, 'M-1 0Q0 1.8 1 0', .05 / k, INK); P.forEach(([x, y], i) => { bead(c, x, y, .18, PAPER, k); flat(c, round(x + .05, y + .05, .08), Math.sin(t * 2 - i) > .8 ? YEL : LIL); }); },
  gap(c, t, k) { thick(c, 'M-1-.08Q0 .5 1-.08', .2, '#c8d4f5', k); line(c, 'M-.52 .74H.52', .3 + .2 / k, PAPER); for (const s of [-1, 1]) flat(c, round(s * .52, .74, .25), INK); c.setLineDash([.001, .19]); line(c, 'M-.1 .74H.12', .1, INK); c.setLineDash([]); },
  chain(c, t, k) { NETS.chain.pos.forEach(([x, y], i) => { const Q = new Path2D(); Q.ellipse(x, y, .32, .2, Math.atan(-1.1 * x) + (i % 2 ? .1 : -.1), 0, TAU); line(c, Q, .1 + .14 / k, INK); line(c, Q, .1 + .02 / k, GOLD); }); },
  cloth(c, t, k) { const Q = new Path2D('M-1.1-.22Q0 .24 1.1-.22L.06 1.3Z'); inked(c, Q, PAPER, k); c.save(); c.clip(Q); for (let y = -1; y < 4; y++) for (let x = -3; x < 3; x++) if ((x + y) % 2) flat(c, new Path2D(`M${x * .38} ${y * .38}h.38v.38h-.38Z`), RED); c.restore(); line(c, Q, .075 / k, INK); },
};

export const CAPS = { __proto__: null,
  shell(c, t, k) { inked(c, 'M-.62 .1C-.68-.92 .68-.92 .62 .1L.42-.1L.22 .1L0-.1L-.22 .1L-.42-.1Z', '#fff3d6', k); for (const [x, y, r] of [[-.24, -.34, .08], [.16, -.5, .06], [.3, -.24, .07]]) flat(c, round(x, y, r), '#e2c38c'); },
  ends(c, t, k) { const P = NETS.ends.pos; thick(c, way(P), .09, '#7a5a2a', k); P.slice(1, 4).forEach(([x, y]) => flat(c, round(x, y, .07), YEL)); leaf(c, ...P[0], -.5 + Math.sin(t * 2) * .08, .7, k); leaf(c, ...P[4], .5 - Math.sin(t * 2.2) * .08, .7, k); },
  wool(c, t, k) { const P = NETS.wool.pos; inked(c, 'M-.6 .08C-.66-.86 .66-.86 .6 .08Q0 .2-.6 .08Z', BLUE, k); c.lineJoin = 'round'; line(c, way(P), .055 / k, '#b8ccff'); const [x, y] = P[0]; line(c, new Path2D(`M${x} ${y}Q${x - .16} ${y + .16} ${x - .1 + Math.sin(t * 2) * .03} ${y + .36}`), .055 / k, '#b8ccff'); bead(c, 0, -.74, .2, PINK, k, .11); },
  comb(c, t, k) { const P = NETS.comb.pos, Q = new Path2D('M' + P.map(p => p.join(' ')).join('L') + 'Z'); c.rotate(Math.sin(t * 1.7) * .04); inked(c, Q, ORG, k); flat(c, new Path2D('M' + P.map(([x, y]) => `${x * .72} ${(y + .46) * .72 - .46}`).join('L') + 'Z'), GOLD); const d = (t * .3) % 1; flat(c, round(.18, -.02 + d * .18, .07, 1.3), ORG); for (const [x, y] of P) bead(c, x, y, .12, PAPER, k); },
  twigs(c, t, k) { const N = NETS.twigs; for (const [q, col] of [[.2 / k, PAPER], [.11 / k, INK], [.03 / k, '#c98a4b']]) for (const [a, b] of N.edges) line(c, way([N.pos[a], N.pos[b]]), .03 + q, col); },
  captain(c, t, k) { inked(c, 'M-.52-.02L-.66-.56Q0-.9 .66-.56L.52-.02Z', PAPER, k); inked(c, 'M-.56-.06Q0 .08 .56-.06L.56 .12Q0 .26-.56 .12Z', '#2b3a78', k, 0); inked(c, 'M-.1 .2Q.5 .24 .74 .06Q.72 .34 .3 .34Q0 .34-.1 .2Z', '#2b2438', k, 0); small(c, NETS.captain, .035 / k, BLUE, .075); },
  nohat(c, t, k) { const Q = new Path2D('M-.84 .08H.84M-.46 .04L-.5-.84Q0-.94 .5-.84L.46 .04M-.47-.14H.47'); c.setLineDash([.1, .15]); c.lineDashOffset = -t * .08; line(c, Q, .2 / k, PAPER); line(c, Q, .08 / k, INK); c.setLineDash([]); },
  helmet(c, t, k) { inked(c, 'M-.6 .04C-.64-.84 .64-.84 .6 .04Z', YEL, k); inked(c, 'M-.84 .02Q0-.12 .84 .02Q.84 .18 .7 .18Q0 .06-.7 .18Q-.84 .18-.84 .02Z', GOLD, k, 0); small(c, NETS.helmet, .03 / k, INK, .075); line(c, round(...NETS.helmet.pos[1], .17), .035 / k, RED); },
  patches(c, t, k) { const Q = new Path2D('M-.64 .1C-.7-.9 .7-.9 .64 .1Q0 .22-.64 .1Z'), M = [0, -.3], ray = a => [M[0] + Math.cos(a) * 2, M[1] + Math.sin(a) * 2], A = [-TAU / 4, TAU / 12, TAU * 5 / 12]; inked(c, Q, GRN, k); c.save(); c.clip(Q); [[GRN, 2, 3], [PINK, 0, 1], [SKY, 1, 2]].forEach(([col, a, b]) => flat(c, way([M, ray(A[a % 3]), ray((A[a % 3] + A[b % 3] + (b % 3 < a ? TAU : 0)) / 2), ray(A[b % 3]), M]), col)); for (const a of A) line(c, way([M, ray(a)]), .038 / k, INK); bead(c, ...M, .21, YEL, k); c.restore(); line(c, Q, .075 / k, INK); bead(c, 0, -.7, .1, RED, k); },
};

// Where it sits: [x, y, how small, how far it leans], on the animal as js/pets.js has just drawn it.
export const FIT = { __proto__: null,
  duckling: { cap: [.28, -.68, .6, .06], neck: [.19, 0, .36, .04] },
  caterpillar: { cap: [.74, .3, .46, .04], neck: [.7, .84, .34, 0] },
  mouse: { cap: [.17, -.33, .5, -.06], neck: [.36, .62, .32, -.3] },
  bee: { cap: [.22, -.34, .5, .3], neck: [.36, .46, .32, -.3] },
  dog: { cap: [.42, -.7, .5, .06], neck: [.24, .12, .32, 0] },
  octopus: { cap: [0, -.84, .78, 0], neck: [.02, .4, .6, 0] },
  ghost: { cap: [0, -.86, .72, 0], neck: [.02, .36, .62, 0] },
  dino: { cap: [.14, -.9, .6, .06], neck: [-.02, -.16, .44, .04] },
  kitten: { cap: [.2, -.62, .52, 0], neck: [.22, .2, .42, 0] },
};
// wear: {cap, neck}, by name
export function dress(c, id, wear, t) {
  for (const [kind, all] of [['neck', NECKS], ['cap', CAPS]]) { const draw = all[wear?.[kind]], at = FIT[id]?.[kind]; if (!draw || !at) continue; const [x, y, k, a] = at; c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); draw(c, t, k); c.restore(); }
}
