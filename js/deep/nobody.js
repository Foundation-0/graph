// What nobody knows. The last world stands at the end of a pier at night. Every room is a question somebody asked long ago, or one step before it. All of them can be played; not all of them can be finished.
// Six views of one place: the pier from above, the lamp from the front, the sea in its light, what grows under it, the moon, and then nothing.
import { TAU, clamp, ease, lerp } from '../util.js';
import { INK, PAPER } from '../ink.js';
import * as G from '../graph.js';
import * as M from './nobody-maths.js';
import { deepPal, gouge } from './cut.js';
import { club, fifty } from './nobody-club.js';
import { sea } from './nobody-sea.js';
import { coral, feathers } from './nobody-coral.js';
import { moon, page, trees } from './nobody-moon.js';
import { BONE, NIGHT, PINK, chairBack, dot, lighthouse, stars, stroke } from './nobody-things.js';

const pal = deepPal(NIGHT, [PINK, '#57505c', '#3b3440', '#8b7d88', '#292230']), GREY = '#57505c';
const path = L => { const P = new Path2D(); L.forEach(([x, y], i) => P[i ? 'lineTo' : 'moveTo'](x, y)); return P; };
// It has been seen three times, and it was a different animal each time. Feet at y = 60. The two numbers say where the eyes are.
const BEASTS = [
  [new Path2D('M-46 58C-50 40 -50 26 -46 14C-62 10 -66 -8 -54 -16C-52 -6 -44 -4 -34 -8C-22 -22 -4 -22 6 -8C10 -26 10 -44 24 -54C40 -62 60 -50 58 -38C56 -28 42 -30 38 -26C36 -12 38 0 34 14C32 30 34 44 34 58L20 58L18 34L-28 34L-32 58Z'), 32, -42],
  [new Path2D('M-26 58C-48 50 -58 24 -46 2C-58 -10 -60 -34 -46 -52C-36 -44 -30 -32 -28 -22C-10 -30 8 -30 22 -22C26 -34 34 -46 46 -52C58 -34 54 -10 42 0C50 12 62 14 64 30C64 40 54 40 52 32C48 48 40 54 28 58L22 48L4 48L0 58L-12 58L-16 50Z'), 2, -4],
  [new Path2D('M-8 58L-10 36C-34 38 -52 24 -62 -2C-46 4 -36 2 -26 -10C-14 -26 0 -28 10 -30C12 -44 20 -56 34 -56C46 -56 52 -46 52 -38L66 -30L50 -26C48 -8 46 26 16 36L16 58L30 58L26 50M-8 58L6 58L2 50'), 34, -42],
];

export default {
  pal, scale: [0, 2, 3, 7, 8], root: 45,
  backdrop(ctx, F, t) { ctx.fillStyle = NIGHT; ctx.fillRect(F.x, F.y, F.w, F.h); stars(ctx, F, t, 22); },
  face(ctx, t) { // a light that goes round. For whom?
    const a = Math.sin(t * .7) * .9, P = new Path2D(), at = v => Math.tan(clamp(v, -1.35, 1.35)) * 90; P.moveTo(0, 26); P.lineTo(at(a - .3), 110); P.lineTo(at(a + .3), 110); P.closePath(); ctx.fillStyle = BONE; ctx.fill(P); lighthouse(ctx, 0, 34, 118, {}); const y = 34 - 118 * .81, Z = new Path2D(); for (let i = 0; i < 10; i++) { const b = i / 10 * TAU + .3; gouge(Z, Math.cos(b) * 22, y + Math.sin(b) * 20, Math.cos(b) * (38 + i % 2 * 12), y + Math.sin(b) * (34 + i % 2 * 10), 3); } ctx.fillStyle = BONE; ctx.fill(Z); },
  pet(ctx, r, t, { face = 1, walking } = {}) { // only an outline, as far as anybody can tell. Whenever it blinks it is something else
    const every = 3.1, k = Math.floor(t / every), q = t % every, shut = q < .1 || q > every - .1, [B, ex, ey] = BEASTS[((k % 3) + 3) % 3], hop = walking ? Math.abs(Math.sin(t * 11)) * 5 : 0; ctx.save(); ctx.scale(face * r / 60, r / 60 * (1 + Math.sin(t * 2.2) * .02)); ctx.translate(0, -hop);
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineDashOffset = -t * 7; ctx.fillStyle = ctx.strokeStyle = INK; ctx.fill(B); ctx.lineWidth = 16; ctx.stroke(B); ctx.setLineDash([15, 10]); ctx.strokeStyle = BONE; ctx.lineWidth = 7.5; ctx.stroke(B); ctx.setLineDash([]);
    for (const [dx, s] of [[-9, 7.5], [9, 6]]) { if (shut) { for (const [col, w] of [[INK, 9], [BONE, 4]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(ex + dx - s * .8, ey); ctx.lineTo(ex + dx + s * .8, ey); ctx.stroke(); } } else { dot(ctx, ex + dx, ey, s + 3, INK); dot(ctx, ex + dx, ey, s, BONE); dot(ctx, ex + dx + 2 + Math.sin(t * .9), ey, s * .5, INK); } } ctx.restore(); },
  bells: 0, // the one bell in here makes no sound
  words: [
    { id: 'moore', word: 'moore graph', say: 'everybody two steps away, and not one chair to spare.', ground: GREY, mini(c, t) { // one, three, six; and then the lines that close it
      const q = t % 6, P = [[0, 0], ...G.make.cycle(3).pos.map(([x, y]) => [x * 30, y * 30]), ...Array.from({ length: 6 }, (_, i) => { const a = (Math.floor(i / 2) + (i % 2 - .5) * .44) / 3 * TAU - TAU / 4; return [Math.cos(a) * 63, Math.sin(a) * 63]; })], E = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [2, 7], [3, 8], [3, 9], [4, 6], [4, 8], [6, 9], [8, 7], [7, 5], [5, 9]]; c.save(); c.rotate(t * .12);
      E.forEach(([a, b], i) => { const f = ease.out(clamp((q - (i < 3 ? .3 : i < 9 ? .9 : 1.6 + (i - 9) * .18)) * 3)); if (f > 0) stroke(c, path([P[a], [lerp(P[a][0], P[b][0], f), lerp(P[a][1], P[b][1], f)]]), i < 9 ? 5 : 4, i < 9 ? INK : PINK); }); P.forEach(([x, y], i) => { const f = ease.back(clamp((q - (i ? i < 4 ? .4 : 1 : 0)) * 3)); if (f > 0) { dot(c, x, y, 10 * f, INK); dot(c, x - 2.6, y - 1.5, 2.4 * f, PAPER); dot(c, x + 3, y - 1.5, 2 * f, PAPER); } }); c.restore(); } },
    { id: 'hosi', word: 'hoffman singleton', say: 'fifty dots, seven hands, no small loops. there is only one.', ground: '#3b3440', mini(c, t) { const L = LACE(), k = Math.floor(t / 2.6), f = ease.inOut(clamp((t % 2.6) * 1.1)), A = L.at(k * 17 % 50), B = L.at((k + 1) * 17 % 50), P = A.map((p, i) => [lerp(p.x, B[i].x, f) * 70, lerp(p.y, B[i].y, f) * 70]), Q = new Path2D(), Z = new Path2D(), mid = (k + 1) * 17 % 50; c.save(); c.rotate(t * .08); for (const [a, b] of L.E) { const R = a === mid || b === mid ? Z : Q; R.moveTo(...P[a]); R.lineTo(...P[b]); } stroke(c, Q, .8, INK); stroke(c, Z, 3.4, PINK); P.forEach(([x, y], i) => dot(c, x, y, i === mid ? 6 : 3, i === mid ? PINK : INK)); c.restore(); } },
    { id: 'open', word: 'open question', say: 'asked, and not answered yet. most questions are.', ground: PINK, mini(c, t) { // a chair, and whoever sits on it when nobody is looking
      const P = new Path2D(); chairBack(P, 0, 58, 84); stroke(c, P, 7, INK); const q = t % 5; if (q > 1.4 && q < 4.2) { const f = ease.back(clamp((q - 1.4) * 4)) * clamp((4.2 - q) * 8), y = -30; c.save(); c.setLineDash([9, 7]); c.lineDashOffset = -t * 9; dot(c, 0, y, 29 * f, PAPER); c.strokeStyle = PINK; c.lineWidth = 5; c.beginPath(); c.arc(0, y, Math.max(0, 29 * f), 0, TAU); c.stroke(); c.restore(); if (f > .9) for (const s of [-1, 1]) if (q % 1.3 > .12) dot(c, s * 9, y - 2, 4.6, INK); else stroke(c, `M${s * 9 - 5} ${y - 2}h10`, 3, INK); } } },
    { id: 'collatz', say: 'half, or three times and one. does everybody come home?', ground: GREY, mini(c, t) { const F = FEATHERS(), k = Math.floor(t / 3), q = clamp((t % 3) / 2.2), P = new Path2D(); for (const L of F.L) P.addPath(L); stroke(c, P, .9, INK); const W = F.W[(k * 53 + 26) % F.W.length], n = Math.max(1, Math.round(W.length * q)); stroke(c, path(W.slice(0, n + 1)), 4, PINK); const e = W[Math.min(n, W.length - 1)]; dot(c, e[0], e[1], 6, PINK); dot(c, -30, 66, 8, INK); } },
    { id: 'graceful', say: 'no two lines wear the same number.', ground: '#3b3440', mini(c, t) { const W = trees.goals(), k = Math.floor(t / 2), q = t % 2, L = W[k * 7 % W.length], P = trees.TREE.at.map(([x, y]) => [x * 80, y * 80 - 5]), num = i => q < .3 ? Math.floor(t * 23 + i * 5) % 7 : L[i]; for (const [a, b] of trees.TREE.E) stroke(c, path([P[a], P[b]]), 5, INK); for (const [a, b] of trees.TREE.E) { const x = (P[a][0] + P[b][0]) / 2, y = (P[a][1] + P[b][1]) / 2, d = Math.abs(L[a] - L[b]), on = q > .4 + d * .12; dot(c, x, y, 11, INK); dot(c, x, y, 9.2, on ? PINK : PAPER); if (on) label(c, d, x, y, 14, INK); } P.forEach(([x, y], i) => { dot(c, x, y, 14, INK); label(c, num(i), x, y, 18, PAPER); }); } },
  ],
  rooms: [club, fifty, sea, coral, moon, page],
};
const label = (c, s, x, y, size, col) => { c.fillStyle = col; c.font = `800 ${size}px "Shantell Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + .6); };
let lace, feather; // made when somebody first looks
const LACE = () => { if (!lace) { const E = M.fifty(M.TIMES), P = M.portrait(E), memo = new Map(); lace = { E, at: v => memo.get(v) ?? (memo.set(v, P.at(v)), memo.get(v)) }; } return lace; };
const FEATHERS = () => { if (!feather) { const W = feathers(400); feather = { W: W.filter(w => w.length > 40), L: W.map(path) }; } return feather; };
