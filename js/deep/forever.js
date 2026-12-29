// Infinite graphs. A hotel, a fall, a bird, a coin, two planets, and everything else. Nothing in here has a last one.
import { g } from '../game.js';
import { BONE, BRASS, COAL, LAPIS, night, pal, shell } from './forever-cut.js';
import { snail, words } from './forever-words.js';
import { hotel } from './forever-hotel.js';
import { fall } from './forever-fall.js';
import { peacock } from './forever-fan.js';
import { coin } from './forever-coin.js';
import { twins } from './forever-twins.js';
import { everything } from './forever-sky.js';

export default {
  pal, scale: [0, 2, 4, 6, 8, 10], root: 43, // whole tones: a scale without a home, going up as easily as it goes down
  backdrop(ctx, F, t) { g.film('forever-night', 5, (c, t) => night(c, F, t)); },
  face(ctx, t) { ctx.fillStyle = COAL; ctx.fillRect(-100, -100, 200, 200); shell(ctx, 4, 2, 236, t, { n: 10, shrink: .46, a: BRASS, b: LAPIS, line: BONE, lw: 7, z: t * 1.1, turns: 5 }); },
  pet: snail,
  words, bells: 2,
  rooms: [hotel, fall, peacock, coin, twins, everything],
};
