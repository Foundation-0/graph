// Sand. A dot can hold fewer grains than it has lines; one more, and it gives one to each neighbour. That is the whole rule.
// Per Bak, Chao Tang and Kurt Wiesenfeld, 1987; Deepak Dhar, 1990, who saw that the order does not matter.
import { deepPal, BONE, BRASS, BLOOD, COAL, VERDIGRIS, burst } from './cut.js';
import { DUNE, OLD, crab, dunes, lozenge } from './sand-props.js';
import { WORDS } from './sand-words.js';
import { nought, mandala } from './sand-floor.js';
import { abelian, avalanche, perpetual } from './sand-dots.js';

const pal = deepPal('#0d1416', [BRASS, VERDIGRIS, BONE, BLOOD, '#e79a4c'], { shade: ['#132023', '#1b2c2f'] });
export default {
  pal, scale: [0, 1, 4, 5, 7, 8, 10], root: 43, bells: 2,
  backdrop(ctx, F, t) { dunes(ctx, F, t); },
  face(ctx, t) { // an hourglass, and what is left in it
    burst(ctx, 0, 0, 48, 128, 26, { color: DUNE, w: 7, rot: t * .05 }); const G = new Path2D('M-46 -62H46C46 -24 10 -16 10 0C10 16 46 24 46 62H-46C-46 24 -10 16 -10 0C-10 -16 -46 -24 -46 -62Z'), f = t * .12 % 1; ctx.lineJoin = ctx.lineCap = 'round'; ctx.fillStyle = COAL; ctx.fill(G); ctx.save(); ctx.clip(G); ctx.fillStyle = BRASS; ctx.beginPath(); ctx.moveTo(-50, -44 + f * 26); ctx.quadraticCurveTo(0, -34 + f * 34, 50, -44 + f * 26); ctx.lineTo(50, 2); ctx.lineTo(-50, 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-54, 64); ctx.quadraticCurveTo(0, 30 - f * 50, 54, 64); ctx.fill(); ctx.fillStyle = OLD; ctx.beginPath(); ctx.moveTo(0, 47 - f * 25); ctx.quadraticCurveTo(26, 48 - f * 20, 54, 64); ctx.lineTo(8, 64); ctx.fill(); ctx.restore();
    const P = new Path2D(); for (let i = 0; i < 3; i++) lozenge(P, 0, 4 + ((t * 1.6 + i / 3) % 1) * 38, 7); ctx.fillStyle = BONE; ctx.fill(P); ctx.strokeStyle = BONE; ctx.lineWidth = 7; ctx.stroke(G); ctx.strokeStyle = VERDIGRIS; ctx.lineWidth = 13; ctx.beginPath(); for (const y of [-66, 66]) { ctx.moveTo(-54, y); ctx.lineTo(54, y); } ctx.stroke();
  },
  pet: (ctx, r, t, o) => crab(ctx, r, t, o),
  words: WORDS,
  rooms: [avalanche, abelian, perpetual, nought, mandala],
};
