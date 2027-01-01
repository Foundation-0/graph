// Small company, for those who have not been under the paper yet. pet(ctx, r, t, {face, mood, walking}): around 0,0, inside radius r, feet at y = r.
// The ones from below are drawn by their own worlds (js/deep/*).
import { TAU } from './util.js';
import { INK, PAPER } from './ink.js';
import { cut, flat, line, round } from './closet.js';
import { dress } from './company/fit.js';
import { worn } from './company/clothes.js';

const YEL = '#ffd400', ORG = '#ff9326', PINK = '#ff4f9a', GRN = '#86d63f', LIL = '#b79cff', SKY = '#7ed9ff';
const thin = (c, d, w) => { line(c, d, w + .11, PAPER); line(c, d, w, INK); }; // feelers and hair, also in the dark
const wink = t => (t * .7) % 4.1 < .13;
// One eye: x, y, size. sleepy or blinking: a small arc.
function look(c, x, y, r, t, o) { if (wink(t) || o.mood === 'sleep') { const Q = new Path2D(); Q.arc(x, y - r * .2, r * .8, .15 * Math.PI, .85 * Math.PI); return line(c, Q, r * .45, INK); } c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = r * .32; c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x + r * .28, y + Math.sin(t * .9) * r * .12, r * .5, 0, TAU); c.fill(); flat(c, round(x + r * .42, y - r * .22, r * .16), '#fff'); }
const smile = (c, x, y, w, o, col = INK) => { const Q = new Path2D(); if (o.mood === 'happy') { Q.arc(x, y, w, 0, Math.PI); Q.closePath(); flat(c, Q, col); } else { Q.arc(x, y - w * .4, w, .15 * Math.PI, .85 * Math.PI); line(c, Q, .07, col); } };
// Feet under a body: xs, from height y, down to 1.
function legs(c, xs, y, t, o, { w = .11, toe = .14, col = INK } = {}) { const L = xs.map((x, i) => { const p = t * 13 + (i % 2) * Math.PI + (i >> 1) * .5; return [x, x + (o.walking ? Math.sin(p) * .14 : 0), 1 - w / 2 - (o.walking ? Math.max(0, Math.cos(p)) * .14 : 0)]; }); for (const [k, q] of [[.17, PAPER], [0, INK], ...(col === INK ? [] : [[-.06, col]])]) for (const [x, a, b] of L) line(c, new Path2D(`M${x} ${y}L${a} ${b}H${a + toe}`), w + k, q); }
const bob = (t, o, h = .06) => o.walking ? -Math.abs(Math.sin(t * 13)) * h * 1.6 : Math.sin(t * 2.4) * h * .3;

export const PETS = { __proto__: null, // looked up by names out of a save, which may be anything
  duckling(c, t, o) {
    legs(c, [-.16, .14], .6, t, o, { w: .13, toe: .18, col: ORG }); c.translate(0, bob(t, o)); if (o.walking) c.rotate(Math.sin(t * 13) * .06); cut(c, 'M-.86 .02C-.7 .2-.5 .06-.34 .08C-.2-.1-.18-.16-.16-.34C-.12-.94 .72-.94 .7-.32C.68-.06 .5 .02 .52 .16C.6 .66 .2 .78-.14 .76C-.62 .74-.9 .44-.86 .02Z', YEL); cut(c, 'M.62-.42Q.98-.46 1-.26Q.8-.1 .58-.2Z', ORG, { lw: .07, edge: .1 }); line(c, 'M-.42 .3Q-.14 .5 .12 .24', .08, '#d9a400'); look(c, .36, -.46, .15, t, o); thin(c, 'M.2-.86Q.16-1 .04-1.02M.26-.87Q.3-1 .24-1.06', .06);
  },
  caterpillar(c, t, o) { // a path, with legs
    const n = 5, X = i => -.82 + i * .39, Y = i => .52 + Math.sin(t * (o.walking ? 9 : 2.2) - i * 1.1) * (o.walking ? .13 : .035); for (let i = 0; i < n; i++) for (const [w, col] of [[.24, PAPER], [.08, INK]]) line(c, new Path2D(`M${X(i) - .08} ${Y(i)}V.95M${X(i) + .08} ${Y(i)}V.95`), w, col);
    const B = Array.from({ length: n }, (_, i) => round(X(i), Y(i), i === n - 1 ? .36 : .27)); B.forEach(Q => line(c, Q, .24, PAPER)); B.forEach((Q, i) => { flat(c, Q, [GRN, YEL, GRN, YEL, GRN][i]); line(c, Q, .1, INK); }); const x = X(n - 1), y = Y(n - 1); thin(c, new Path2D(`M${x - .1} ${y - .34}Q${x - .18} ${y - .6} ${x - .3} ${y - .66}M${x + .12} ${y - .34}Q${x + .14} ${y - .62} ${x + .28} ${y - .7}`), .07); for (const [a, b] of [[-.3, -.67], [.28, -.71]]) flat(c, round(x + a, y + b, .08), PINK); look(c, x + .02, y - .08, .12, t, o); look(c, x + .24, y - .1, .09, t, o); smile(c, x + .14, y + .12, .09, o); c.translate(0, y - .52);
  },
  mouse(c, t, o) {
    const w = Math.sin(t * 4) * .08; for (const [k, col] of [[.22, PAPER], [.09, INK]]) line(c, new Path2D(`M-.6 .7C-.9 .8-1.06 .5-.9 ${.26 + w}`), k, col); legs(c, [-.3, .2], .74, t, o, { w: .1 }); c.translate(0, bob(t, o, .05)); cut(c, round(.02, -.12, .27), '#cfc6d8'); cut(c, 'M-.7 .62C-.74 .02-.2-.14 .2-.02C.56 .08 .96 .4 .94 .58C.92 .76 .5 .82 .1 .82H-.4C-.6 .82-.7 .76-.7 .62Z', '#cfc6d8'); cut(c, round(.3, -.16, .25), '#cfc6d8'); flat(c, round(.31, -.14, .14), '#ffb3cf'); look(c, .5, .3, .12, t, o); flat(c, round(.94, .55, .09), PINK); line(c, 'M.72 .6L.98 .76M.7 .64L.88 .86', .035);
  },
  bee(c, t, o) { // flies, and never quite straight
    c.translate(Math.sin(t * 2.7) * .08, -.12 + Math.sin(t * 5.3) * .1); c.rotate(-.12); const f = Math.sin(t * 40) * .16; for (const [a, k] of [[-.5, .9], [-.95, 1]]) { c.save(); c.translate(-.04, -.24); c.rotate(a + f * k); cut(c, 'M0 0C-.3-.3-.3-.8 0-.82C.3-.8 .3-.3 0 0Z', '#dff4ff'); c.restore(); }
    thin(c, 'M-.74 .14L-.96 .2', .1); const B = round(-.06, .12, .72, .68); cut(c, B, YEL); c.save(); c.clip(B); line(c, 'M-.42-.6Q-.3 .1-.42 .8M-.06-.6Q.06 .1-.06 .8', .17); c.restore(); line(c, B, .09); thin(c, 'M.38-.3Q.44-.62 .64-.64M.24-.36Q.24-.7 .4-.8', .06); flat(c, round(.66, -.64, .07), INK); flat(c, round(.42, -.81, .07), INK); look(c, .3, .02, .16, t, o); look(c, .54, -.02, .11, t, o); smile(c, .42, .3, .1, o);
  },
  dog(c, t, o) {
    const w = Math.sin(t * (o.mood === 'happy' ? 18 : 7)) * .16; for (const [k, col] of [[.3, PAPER], [.15, INK], [.06, '#c98a4b']]) line(c, new Path2D(`M-.66 .22Q-.86 .04 ${-.84 + w}-.24`), k, col); legs(c, [-.5, -.24, .16, .42], .56, t, o, { w: .15, toe: .06, col: '#c98a4b' }); c.translate(0, bob(t, o, .04)); cut(c, 'M-.72 .5C-.78 .06-.5 .06-.1 .1H.3C.56 .14 .6 .4 .54 .62Q0 .74-.6 .66Q-.7 .62-.72 .5Z', '#e0a566'); cut(c, 'M.02-.5C.06-.78 .56-.82 .7-.56C.96-.52 1.04-.3 .94-.16C.8 .04 .56 .06 .36 .06C.06 .04-.02-.2 .02-.5Z', '#e0a566'); cut(c, 'M.1-.6C-.16-.62-.24-.2-.1 .06C.06 .14 .18-.1 .2-.34Z', '#a5602c', { edge: .06 }); flat(c, round(.95, -.36, .1), INK); look(c, .5, -.44, .13, t, o); line(c, 'M.92-.26Q.86-.08 .66-.1', .06); if (o.mood === 'happy') cut(c, 'M.68-.1Q.72 .14 .82 .1Q.9 .04 .82-.12Z', PINK, { lw: .05, edge: 0 }); line(c, 'M.04 .1Q.24 .2 .46 .1', .13, '#ff5136');
  },
  octopus(c, t, o) { // eight arms: count them
    for (const [k, col] of [[.3, PAPER], [.17, INK], [.07, LIL]]) for (let i = 0; i < 8; i++) { const x = (i - 3.5) * .15, a = Math.sin(t * (o.walking ? 9 : 2.6) + i * 1.3) * .1; line(c, new Path2D(`M${x} .3Q${x * 1.5} .72 ${x * 1.9 + a} .86Q${x * 2.2 + a} .96 ${x * 2.2 + a + Math.sign(x) * .1} .82`), k, col); }
    c.translate(0, bob(t, o)); cut(c, 'M-.62 .36C-.62 .1-.74-.14-.7-.4C-.62-1.06 .62-1.06 .7-.4C.74-.14 .62 .1 .62 .36Q0 .56-.62 .36Z', LIL); flat(c, round(-.36, -.62, .1), '#d8c9ff'); flat(c, round(-.16, -.76, .06), '#d8c9ff'); look(c, -.06, -.14, .2, t, o); look(c, .36, -.18, .16, t, o); smile(c, .16, .18, .11, o); flat(c, round(-.34, .1, .08), '#ff9ec7'); flat(c, round(.58, .06, .07), '#ff9ec7');
  },
  ghost(c, t, o) {
    c.translate(0, Math.sin(t * 1.9) * .08 - .06); const w = i => Math.sin(t * 5 + i * 1.7) * .06, Q = new Path2D('M-.64 .7C-.7 .2-.72-.16-.62-.42C-.44-1.08 .44-1.08 .62-.42C.72-.16 .7 .2 .64 .7'); for (let i = 0; i < 4; i++) { const x = .64 - i * .32; Q.quadraticCurveTo(x - .08, .96 + w(i), x - .16, .74 + w(i)); Q.quadraticCurveTo(x - .24, .58, x - .32, i === 3 ? .7 : .72 + w(i + 1)); } cut(c, Q, '#eef4ff', { edge: .2 }); look(c, .02, -.3, .17, t, o); look(c, .4, -.33, .13, t, o); const M = new Path2D(); M.ellipse(.2, .06, .1, o.mood === 'happy' ? .16 : .11, 0, 0, TAU); flat(c, M, INK); flat(c, round(-.2, .0, .08), '#ffb3cf'); flat(c, round(.54, -.04, .06), '#ffb3cf'); line(c, new Path2D(`M-.6 .06Q-.86 0 ${-.9} ${-.2 + w(2)}`), .3, PAPER); line(c, new Path2D(`M-.6 .06Q-.86 0 ${-.9} ${-.2 + w(2)}`), .16, INK); line(c, new Path2D(`M-.58 .07Q-.86 0 ${-.9} ${-.2 + w(2)}`), .05, '#eef4ff');
  },
  dino(c, t, o) {
    legs(c, [-.24, .12], .56, t, o, { w: .2, toe: .1, col: '#4fae3a' }); c.translate(0, bob(t, o, .05)); cut(c, 'M-.36-.5L-.56-.62L-.5-.36L-.72-.34L-.58-.12L-.8-.02L-.6 .14Z', ORG, { lw: .07 }); cut(c, 'M.9-.62C.94-.36 .7-.3 .44-.3C.36-.2 .42 0 .4 .24C.38 .6 .1 .72-.2 .7C-.56 .68-.72 .62-1.02 .84C-1-.02-.56 .1-.48-.2C-.44-.42-.44-.56-.36-.74C-.22-1.04 .3-1.02 .5-.92C.76-.9 .88-.8 .9-.62Z', '#6fce5a'); flat(c, 'M.32-.08C.36 .1 .34 .42 .12 .58C-.06 .5-.04 .1 .1-.06Z', '#d9f5b8'); line(c, new Path2D(`M.34 .08Q.52 .14 ${.58} ${.02 + Math.sin(t * 6) * .04}`), .1); look(c, .2, -.7, .16, t, o); line(c, 'M.88-.52Q.66-.46 .48-.5', .06); flat(c, round(.78, -.72, .035), INK); for (const x of [.6, .72]) flat(c, new Path2D(`M${x}-.48L${x + .04}-.38L${x + .09}-.49Z`), '#fff');
  },
  kitten(c, t, o) {
    const w = Math.sin(t * 2.6) * .14; for (const [k, col] of [[.32, PAPER], [.17, INK], [.06, '#6d6172']]) line(c, new Path2D(`M-.5 .6C-.94 .66-.98 .2 ${-.8 + w}-.1`), k, col); legs(c, [-.34, -.14, .14, .34], .6, t, o, { w: .14, toe: .05 }); c.translate(0, bob(t, o, .04)); cut(c, 'M-.58 .6C-.62 .16-.3 .06 0 .1C.4 .12 .56 .3 .5 .66Q0 .82-.58 .6Z', '#3b3140'); cut(c, 'M-.3-.3L-.34-.86L.02-.66Q.2-.7 .4-.66L.76-.88L.74-.3C.76 .1 .46 .2 .22 .2C-.04 .2-.32 .08-.3-.3Z', '#3b3140'); flat(c, 'M-.24-.7L-.22-.5L-.08-.62Z', '#ff9ec7'); flat(c, 'M.68-.72L.66-.5L.5-.62Z', '#ff9ec7'); for (const [x, q] of [[.04, .15], [.44, .13]]) { if (wink(t) || o.mood === 'sleep') { const Q = new Path2D(); Q.arc(x, -.28, q * .8, .15 * Math.PI, .85 * Math.PI); line(c, Q, .06, '#d9f26b'); } else { flat(c, round(x, -.24, q), '#d9f26b'); flat(c, round(x + .03, -.24, q * .4, 1.9), INK); } } flat(c, 'M.19-.06H.33L.26 .03Z', '#ff9ec7'); line(c, 'M.26 .03Q.2 .12 .12 .06M.26 .03Q.32 .12 .4 .06', .045, PAPER); line(c, 'M-.12-.06L-.36-.1M-.12 .02L-.34 .06M.64-.06L.88-.1M.64 .02L.86 .06', .035, PAPER);
  },
};
for (const [id, draw] of Object.entries(PETS)) PETS[id] = (c, r, t, { face = 1, mood = 'calm', walking = false, wear = worn(id) } = {}) => { c.save(); c.scale(r * face, r); draw(c, t, { mood, walking }); dress(c, id, wear, t); /* where it is now: every one of them has moved the paper along with its head */ c.restore(); };
