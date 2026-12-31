// Hats, glasses, and things to hold. Everything is drawn in shares of the hero's radius: the body is a circle of radius 1 around 0,0.
import { TAU, hash } from './util.js';
import { INK, PAPER } from './ink.js';

const P = {}, path = d => P[d] ??= new Path2D(d), PINK = '#ff4f9a', RED = '#ff5136', YEL = '#ffd400', TEAL = '#00b8a9', BLUE = '#3f6bff', SKY = '#7ed9ff', GRN = '#86d63f', LIL = '#b79cff', ORG = '#ff9326', BRN = '#a5602c';
const pen = (c, w, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; };
// Cut out of paper like everybody else: a pale edge outside the ink one, so that it reads on yellow and in the dark.
export function cut(c, d, fill, { lw = .09, edge = .13 } = {}) { const Q = typeof d === 'string' ? path(d) : d; if (edge) { pen(c, lw + edge, PAPER); c.stroke(Q); } if (fill) { c.fillStyle = fill; c.fill(Q); } pen(c, lw); c.stroke(Q); }
export const flat = (c, d, fill) => { c.fillStyle = fill; c.fill(typeof d === 'string' ? path(d) : d); }, line = (c, d, w, col) => { pen(c, w, col); c.stroke(typeof d === 'string' ? path(d) : d); }, round = (x, y, r, k = 1) => { const Q = new Path2D(); Q.ellipse(x, y, r, r * k, 0, 0, TAU); return Q; };
const star = (x, y, r, n = 5, f = .45, a = 0) => { const Q = new Path2D(); for (let i = 0; i < 2 * n; i++) { const q = a - TAU / 4 + i / (2 * n) * TAU, s = i % 2 ? r * f : r; Q[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * s, y + Math.sin(q) * s); } Q.closePath(); return Q; };

// ── hats. 0,0 is the top of the head, up is −y.
export const HATS = { __proto__: null, // looked up by names out of a save, which may be anything
  propeller(c, t) { // it helps nobody to fly. it is not for want of trying
    cut(c, 'M-.62 .16C-.6-.42 .6-.42 .62 .16Q0 .02-.62 .16Z', RED); flat(c, 'M-.2-.24C-.26-.1-.27 0-.27 .08Q0 .04 .27 .08C.27 0 .26-.1 .2-.24Q0-.3-.2-.24Z', YEL); line(c, 'M0-.28V-.5', .1); const w = Math.cos(t * 13); cut(c, round(w * .27, -.53, Math.abs(w) * .27 + .04, .09 / (Math.abs(w) * .27 + .04) + .1), SKY, { lw: .07, edge: .1 }); cut(c, round(-w * .27, -.53, Math.abs(w) * .27 + .04, .09 / (Math.abs(w) * .27 + .04) + .1), TEAL, { lw: .07, edge: .1 }); flat(c, round(0, -.53, .07), INK);
  },
  bowler(c) { cut(c, 'M-.56 .04C-.56-.8 .56-.8 .56 .04Z', '#3b3140'); flat(c, 'M-.55-.17H.55V.04H-.55Z', PINK); cut(c, 'M-.86-.04Q-.8 .16 0 .14Q.8 .16 .86-.04Q.7 .02 0 .01Q-.7 .02-.86-.04Z', '#3b3140'); },
  beret(c) { c.rotate(-.12); cut(c, 'M-.74 .02C-.98-.42-.2-.62 .3-.5C.86-.38 .92 0 .6 .1Q0 .22-.74 .02Z', BLUE); line(c, 'M.12-.5Q.12-.68 .24-.72', .1); line(c, 'M-.5-.14Q-.2-.32 .1-.32', .05, '#86a5ff'); },
  chef(c) { cut(c, 'M-.46 .1L-.5-.34C-.98-.4-.84-.98-.42-.86C-.3-1.24 .3-1.24 .42-.86C.84-.98 .98-.4 .5-.34L.46 .1Q0 .2-.46 .1Z', '#fff'); line(c, 'M-.48-.2Q0-.1 .48-.2M-.2-.44V-.62M.2-.44V-.62', .06, '#cabfa8'); },
  crown(c, t) { cut(c, 'M-.6 .1L-.7-.56L-.32-.24L0-.72L.32-.24L.7-.56L.6 .1Q0 .2-.6 .1Z', YEL); for (const [x, y, col, i] of [[-.7, -.6, PINK, 0], [0, -.77, SKY, 1], [.7, -.6, GRN, 2]]) cut(c, round(x, y, .1 + .015 * Math.sin(t * 4 + i * 2)), col, { lw: .06, edge: 0 }); flat(c, round(-.28, -.02, .07), RED); flat(c, round(0, 0, .08), BLUE); flat(c, round(.28, -.02, .07), RED); },
  wizard(c, t) { c.rotate(.06 + Math.sin(t * 1.6) * .03); cut(c, 'M-.5 .02L-.02-1.04Q.1-1.34 .42-1.2Q.2-1.1 .24-.92L.5 .02Q0 .12-.5 .02Z', '#7a45e0'); for (const [x, y, r] of [[-.12, -.3, .12], [.18, -.52, .09], [.06, -.86, .07], [.28, -.12, .07]]) flat(c, star(x, y, r, 5, .45, t * .6 + x), YEL); cut(c, 'M-.92-.02Q-.6 .22 0 .2Q.6 .22 .92-.02Q.5 .06 0 .05Q-.5 .06-.92-.02Z', '#7a45e0'); },
  pirate(c) { cut(c, 'M-.92-.02C-.7-.2-.6-.72 0-.78C.6-.72 .7-.2 .92-.02Q.5 .2 0 .1Q-.5 .2-.92-.02Z', '#2a2430'); line(c, 'M-.78-.06C-.56-.24-.5-.62 0-.67C.5-.62 .56-.24 .78-.06', .05, YEL); flat(c, round(0, -.36, .17), PAPER); flat(c, 'M-.1-.26H.1V-.12H-.1Z', PAPER); for (const s of [-1, 1]) flat(c, round(s * .07, -.37, .045), INK); },
  sprout(c, t) { // you stood still for a while
    const w = Math.sin(t * 2.2) * .12; cut(c, 'M-.44 .14L-.56-.42H.56L.44 .14Q0 .2-.44 .14Z', '#d9703a'); cut(c, 'M-.64-.6H.64V-.38H-.64Z', '#e98a52'); c.save(); c.translate(0, -.6); c.rotate(w); line(c, 'M0 0Q.04-.28 0-.5', .17, PAPER); line(c, 'M0 0Q.04-.28 0-.5', .09); cut(c, 'M0-.46C-.1-.86-.5-.86-.62-.78C-.56-.5-.26-.4 0-.46Z', GRN); cut(c, 'M0-.46C.06-.94 .46-1.02 .62-.94C.6-.62 .3-.4 0-.46Z', '#5fb52b'); c.restore();
  },
  duck(c, t) { // it was sitting there already
    c.translate(0, -.06); c.rotate(Math.sin(t * 2.4) * .06); cut(c, 'M-.62-.3C-.5-.2-.36-.3-.2-.32C-.12-.5-.2-.92 .16-.94C.5-.94 .54-.56 .36-.42C.66-.3 .62 .1 .2 .12H-.24C-.56 .1-.7-.1-.62-.3Z', YEL); cut(c, 'M.44-.76Q.76-.78 .74-.62Q.6-.52 .42-.58Z', ORG, { lw: .07, edge: 0 }); flat(c, round(.24, -.74, .06), INK); line(c, 'M-.28-.1Q-.02 .02 .16-.16', .07);
  },
  cowboy(c) { cut(c, 'M-.46 .02C-.5-.5-.44-.8-.22-.76Q0-.62 .22-.76C.44-.8 .5-.5 .46 .02Z', BRN); flat(c, 'M-.47-.16H.47V.02H-.47Z', '#5a2f12'); cut(c, 'M-1-.24C-.86 .1-.4 .2 0 .18C.4 .2 .86 .1 1-.24C.7-.02 .4 .02 0 .02C-.4 .02-.7-.02-1-.24Z', BRN); },
  acorn(c) { cut(c, 'M-.72 .12C-.78-.62 .78-.62 .72 .12Q.36 .24 0 .12Q-.36 .24-.72 .12Z', '#8a5a2b'); line(c, 'M0-.44Q.02-.66 .16-.7', .13); pen(c, .045, '#5f3a17'); for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * .2 - .1, .06); c.lineTo(i * .14 + .1, -.38 + Math.abs(i) * .07); c.moveTo(i * .2 + .1, .06); c.lineTo(i * .14 - .1, -.38 + Math.abs(i) * .07); c.stroke(); } },
  graph(c, t) { // five dots, ten lines, all of them on your head
    c.translate(0, -.5); c.rotate(Math.sin(t * .9) * .12); const V = Array.from({ length: 5 }, (_, i) => [Math.cos(-TAU / 4 + i * TAU / 5) * .52, Math.sin(-TAU / 4 + i * TAU / 5) * .52]), L = new Path2D(); V.forEach((a, i) => V.forEach((b, j) => { if (j > i) { L.moveTo(...a); L.lineTo(...b); } })); line(c, L, .2, PAPER); line(c, L, .1); line(c, L, .035, PAPER); V.forEach(([x, y], i) => cut(c, round(x, y, .14), [YEL, PINK, SKY, GRN, ORG][i], { lw: .06, edge: .07 }));
  },
};
// Where the head ends: [x, y, size, tilt]. Not everybody is round, some already wear something, and the box has a lid.
export const CROWN = { __proto__: null,
  any: [0, -.86, 1, 0], square: [0, -.88, 1.05, -.05], cat: [0, -.84, .8, 0], leonhard: (t, o) => [.1 * o.dir, -1.06, .8, .03], postman: [0, -1.04, .84, 0], peter: [0, -1.04, .5, 0], loop: (t, o) => [-.12 * o.dir, -.9, .66, -.04], fish: (t, o) => [.2 * o.dir, -.84, .6, .06 * o.dir], moon: (t, o) => [-.02 * o.dir, -.9, .8, -.06 * o.dir],
  twins: (t, o) => [-.66, -.36 - (o.walking ? Math.sin(o.step) : -1 + Math.sin(t * 1.3) * .22) * .3, .56, -.06], box: (t, o) => [0, -.5 - ({ happy: .36, wow: .5, sleep: .02, sad: .2 }[o.mood] ?? .3) - (o.walking ? Math.abs(Math.sin(o.step)) * .1 : Math.sin(t * 1.6) * .015), .8, -.02 * o.dir],
};

// ── glasses. E: every eye that has just been drawn, as [x, y, r], from left to right. Mostly two, and only two get a bridge between them. The one with ten heads says one for each head, so it wears ten lenses, or a single visor round all of them.
const frame = (c, E, shape, fill, col = INK, k = 1.3) => {
  const [a, b] = E; if (E.length === 2) { const y = (a[1] + b[1]) / 2 - .03, d = `M${a[0] + a[2] * k * .95} ${a[1]}Q${(a[0] + b[0]) / 2} ${y - .1} ${b[0] - b[2] * k * .95} ${b[1]}`; line(c, new Path2D(d), .2, PAPER); line(c, new Path2D(d), .1, col); }
  E.forEach((e, i) => { const Q = shape(e[0], e[1], e[2] * k, i); line(c, Q, .24, PAPER); if (fill) flat(c, Q, typeof fill === 'function' ? fill(i) : fill); line(c, Q, .11, col); });
};
const heart = (x, y, r) => { const s = r * 1.12; return new Path2D(`M${x} ${y + s * 1.02}C${x - s * 1.7} ${y - s * .1} ${x - s * .9} ${y - s * 1.35} ${x} ${y - s * .5}C${x + s * .9} ${y - s * 1.35} ${x + s * 1.7} ${y - s * .1} ${x} ${y + s * 1.02}Z`); };
export const GLASSES = { __proto__: null,
  round(c, t, E) { frame(c, E, (x, y, r) => round(x, y, r), '#7ed9ff33', INK, 1.22); },
  dark(c, t, E) { frame(c, E, (x, y, r) => new Path2D(`M${x - r * 1.1} ${y - r * .72}H${x + r * 1.1}Q${x + r * 1.14} ${y + r * .9} ${x} ${y + r * .92}Q${x - r * 1.14} ${y + r * .9} ${x - r * 1.1} ${y - r * .72}Z`), '#2a2430'); for (const [x, y, r] of E) line(c, new Path2D(`M${x - r * .6} ${y + r * .1}L${x - r * .05} ${y - r * .5}`), .06, '#fff'); },
  three(c, t, E) { frame(c, E, (x, y, r) => new Path2D(`M${x - r * 1.05} ${y - r * .85}H${x + r * 1.05}V${y + r * .85}H${x - r * 1.05}Z`), i => i ? '#3fc6ffaa' : '#ff4a4aaa', '#fffdf6', 1.15); },
  heart(c, t, E) { frame(c, E, heart, '#ff4f9a66', '#c4256b', 1.25); },
  star(c, t, E) { frame(c, E, (x, y, r, i) => star(x, y, r * 1.55, 5, .62, Math.sin(t * 1.5 + i) * .1), '#ffd40044', '#c98a00', 1.2); },
  goggles(c, t, E) { const X = E.map(e => [e[0] - e[2] * 1.3, e[0] + e[2] * 1.3]).flat(), Y = E.map(e => [e[1] - e[2] * 1.25, e[1] + e[2] * 1.25]).flat(), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), m = (y0 + y1) / 2, w = Math.sqrt(Math.max(.1, 1 - m * m)), B = new Path2D(); line(c, new Path2D(`M${-w} ${m}L${x0} ${m}M${x1} ${m}L${w} ${m}`), .22, ORG); B.roundRect?.(x0, y0, x1 - x0, y1 - y0, .22); line(c, B, .28, PAPER); flat(c, B, '#7ed9ff55'); line(c, B, .15); line(c, B, .07, ORG); line(c, new Path2D(`M${x0 + .14} ${m + .06}L${x0 + .32} ${y0 + .14}`), .07, '#fff'); },
  monocle(c, t, E) { const [x, y, r] = E.reduce((a, b) => b[2] > a[2] ? b : a), s = Math.sin(t * 2) * .04, d = `M${x - r * 1.1} ${y + r * .6}Q${x - r * 1.7 + s} ${y + r * 2.4} ${x - r * .7 + s} ${y + r * 2.9}`; line(c, new Path2D(d), .045, YEL); const Q = round(x, y, r * 1.24); line(c, Q, .25, PAPER); flat(c, Q, '#7ed9ff33'); line(c, Q, .13); line(c, Q, .055, YEL); },
};

// ── things to hold. 0,0 is the hand; the arm is there already.
export const THINGS = { __proto__: null,
  balloon(c, t) { const s = Math.sin(t * 1.3) * .12; line(c, new Path2D(`M0 0Q${.14 - s} -.7 ${s} -1.15`), .06); c.translate(s, -1.62); c.rotate(s * .6); cut(c, 'M0 .5C-.62 .2-.56-.56 0-.56C.56-.56 .62 .2 0 .5Z', RED); cut(c, 'M-.09 .6L0 .46L.09 .6Z', RED, { lw: .06, edge: 0 }); line(c, 'M-.28-.1Q-.26-.34-.06-.38', .08, '#fff'); },
  flag(c, t) { line(c, 'M0 .55V-1.5', .24, PAPER); line(c, 'M0 .55V-1.5', .12); const Q = new Path2D('M0-1.46'), w = i => Math.sin(t * 5 - i * 1.4) * .07 * (i / 4); for (let i = 1; i <= 4; i++) Q.lineTo(i * .24, -1.46 + w(i)); for (let i = 4; i >= 0; i--) Q.lineTo(i * .24, -.82 + w(i)); Q.closePath(); cut(c, Q, YEL); flat(c, round(.32, -1.14 + w(1.4), .1), INK); flat(c, round(.7, -1.14 + w(3), .1), INK); line(c, new Path2D(`M.32 ${-1.14 + w(1.4)}L.7 ${-1.14 + w(3)}`), .06); },
  pinwheel(c, t) { line(c, 'M0 .5V-.95', .2, PAPER); line(c, 'M0 .5V-.95', .09, BRN); c.translate(0, -.98); c.rotate(t * 2.6); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); cut(c, 'M0 0L0-.56Q.44-.5 .4-.2Z', [PINK, YEL, SKY, GRN][i], { lw: .06, edge: .06 }); } flat(c, round(0, 0, .09), INK); },
  cone(c, t) { cut(c, 'M-.26-.32H.26L0 .42Z', '#e0a25a'); line(c, 'M-.14-.26L.08 .14M.14-.26L-.08 .14', .04, '#a5602c'); cut(c, round(0, -.46, .32), PINK); cut(c, round(.02, -.86, .26), '#fff3d6'); flat(c, round(.02, -1.14, .08), RED); const f = t * .45 % 1; cut(c, round(.27, -.3 + f * f * .9, .06 * (1 - f) + .01), PINK, { lw: .04, edge: 0 }); },
  umbrella(c, t) { c.rotate(-.12 + Math.sin(t * 1.4) * .03); line(c, 'M0-1.3V.36Q.02 .58 .2 .5', .22, PAPER); line(c, 'M0-1.3V.36Q.02 .58 .2 .5', .1); cut(c, 'M-.98-.86C-.9-1.7 .9-1.7 .98-.86Q.8-1.02 .64-.88Q.48-1.02 .32-.88Q.16-1.02 0-.88Q-.16-1.02-.32-.88Q-.48-1.02-.64-.88Q-.8-1.02-.98-.86Z', TEAL); flat(c, 'M-.32-.9C-.3-1.2-.14-1.44 0-1.49C.14-1.44 .3-1.2 .32-.9Q.16-1.02 0-.88Q-.16-1.02-.32-.9Z', PAPER); line(c, 'M0-1.5V-1.64', .1); },
  lantern(c, t) { const w = Math.sin(t * 2) * .1, on = .8 + .2 * hash(Math.floor(t * 9)); line(c, 'M-.1-.5Q.2-.72 .42-.52', .2, PAPER); line(c, 'M0 0L-.1-.5Q.2-.72 .42-.52', .1); c.translate(.42, -.5); c.rotate(w); line(c, 'M0 0V.12', .07); cut(c, 'M-.26 .14H.26L.3 .72H-.3Z', '#3b3140'); flat(c, 'M-.17 .22H.17L.2 .64H-.2Z', on > .9 ? '#fff3a0' : YEL); flat(c, new Path2D(`M-.08 .6Q-.14 .44 0 ${.34 - on * .06}Q.14 .44 .08 .6Z`), RED); },
  sunflower(c, t) { line(c, 'M0 .5Q.06-.3 0-1', .22, PAPER); line(c, 'M0 .5Q.06-.3 0-1', .11, '#4f9a22'); cut(c, 'M.02-.2C.2-.5 .5-.46 .56-.38C.46-.14 .2-.08 .02-.2Z', GRN, { lw: .06, edge: 0 }); c.translate(0, -1.14); c.rotate(Math.sin(t) * .1); cut(c, star(0, 0, .52, 11, .72), YEL); flat(c, round(0, 0, .26), '#5f3a17'); for (const s of [-1, 1]) flat(c, round(s * .09, -.04, .045), PAPER); line(c, 'M-.08 .08Q0 .15 .08 .08', .04, PAPER); },
  net(c, t) { // for words, mostly
    c.rotate(.2 + Math.sin(t * 1.7) * .08); line(c, 'M0 .5V-.8', .22, PAPER); line(c, 'M0 .5V-.8', .1, BRN); const w = Math.sin(t * 2.3) * .1; cut(c, new Path2D(`M-.36-1.08C-.4-.5 ${.5 + w}-.36 ${.62 + w}-.72Q.44-.8 .36-1.08Z`), '#fffdf6aa'); line(c, new Path2D(`M-.12-1.02Q0-.62 ${.5 + w}-.62M.12-1.02Q.2-.74 ${.56 + w}-.7M-.3-.84Q.1-.92 .42-.86`), .035, '#8f8570'); const Q = round(0, -1.1, .37, .34); line(c, Q, .2, PAPER); line(c, Q, .1); },
};
// Two of the presents sit where a hat or a thing goes. One of the two stays at home: the present, until it is asked for.
export const INSTEAD = { dot: 'hat', disguises: 'hand' }, covered = (id, look) => !!INSTEAD[id] && (look[INSTEAD[id]] ?? 'none') !== 'none';
// What js/world.js puts on the hero. look: save.look, or as much of it as matters.
export function accessories({ hat: h, nose: n, hand: d, who } = {}) {
  const H = HATS[h], N = GLASSES[n], D = THINGS[d]; return { hat: H && ((c, r, t, o) => hat(c, r, t, H, who, o)), nose: N && ((c, r, t, o) => spectacles(c, r, t, N, o.eyes)), hand: D && ((c, r, t) => hold(c, r, t, D)) };
}
// One arm, out to the right, with a glove. thing: one of THINGS.
export function hold(c, r, t, thing) {
  c.save(); c.scale(r, r); const y = .16 + Math.sin(t * 2.2) * .04, A = new Path2D(`M.7 .34Q1.12 .72 1.38 ${y + .06}`); line(c, A, .4, PAPER); line(c, A, .17); c.save(); c.translate(1.4, y - .06); thing(c, t); c.restore(); cut(c, round(1.4, y, .17), '#fff', { lw: .08, edge: .08 }); c.restore();
}
export function hat(c, r, t, draw, who, o = {}) { const F = CROWN[who] ?? CROWN.any, [x, y, k, a] = typeof F === 'function' ? F(t, o) : F; c.save(); c.scale(r, r); c.translate(x, y); c.rotate(a); c.scale(k, k); draw(c, t); c.restore(); }
// seen: [x, y, r] of all the eyes there are (eyesOf in js/ink.js).
export function spectacles(c, r, t, draw, seen = []) { const E = [...seen].sort((a, b) => a[0] - b[0]).map(e => e.map(v => v / r)); if (!E.length) return; c.save(); c.scale(r, r); draw(c, t, E); c.restore(); }
