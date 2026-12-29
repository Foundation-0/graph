// Spectral graph theory, for the ears. A graph has as many pure songs as it has dots, and whatever happens to it is a chord of those.
// Six rooms: push in time · find the notes · wait for the slowest · the same notes twice · let the songs say where to stand · one direction more.
import { hash } from '../util.js';
import { DUSK, pal, singer, snail } from './drum-art.js';
import { minis } from './drum-minis.js';
import { throat } from './drum-throat.js';
import { plate } from './drum-plate.js';
import { tide } from './drum-tide.js';
import { comb } from './drum-comb.js';
import { fourth, unfold } from './drum-choir.js';

let far = {}; // the echo never changes, so it is cut only once for every size of screen
export default {
  pal, scale: [0, 2, 3, 7, 8], root: 43,
  backdrop(ctx, F) { // a sound, seen from very far away
    const key = [F.w, F.h].join(); if (far.key !== key) { const R = Math.hypot(F.w, F.h), P = new Path2D(), x = F.x + F.w * .5, y = F.y + F.h * 1.12; for (let k = 0; k < 13; k++) { const r = R * (.1 + k * .088), n = Math.round(10 + k * 9); for (let i = 0; i < n; i++) { const s = Math.PI + (i + .1) / n * Math.PI, e = Math.PI + (i + .92) / n * Math.PI, m = (s + e) / 2, b = r / Math.cos((e - s) / 2), w = R * .0075 * (1 + .5 * hash(k, i)); P.moveTo(x + Math.cos(s) * r, y + Math.sin(s) * r); P.quadraticCurveTo(x + Math.cos(m) * (b + w), y + Math.sin(m) * (b + w), x + Math.cos(e) * r, y + Math.sin(e) * r); P.quadraticCurveTo(x + Math.cos(m) * (b - w), y + Math.sin(m) * (b - w), x + Math.cos(s) * r, y + Math.sin(s) * r); } } far = { key, P }; }
    ctx.fillStyle = DUSK; ctx.fill(far.P);
  },
  face: singer, pet: snail,
  words: [
    { id: 'resonance', say: 'push in time, and small becomes enormous.', ground: '#f2b705', mini: minis.resonance },
    { id: 'eigenvector', say: 'a way to move in which everybody keeps time.', ground: '#8a55f0', mini: minis.eigenvector },
    { id: 'fiedler', say: 'the slowest song of a graph. it shows where to cut.', ground: '#ff6f91', mini: minis.fiedler },
    { id: 'spectrum', say: 'all the notes a graph can sing. not quite a fingerprint.', ground: '#e8352b', mini: minis.spectrum },
    { id: 'embedding', say: 'a place for every dot. the slowest songs know where.', ground: '#5a34ad', mini: minis.embedding },
    { id: 'dimension', say: 'one more direction in which to be apart.', ground: '#2a1d57', mini: minis.dimension },
  ],
  bells: 1,
  rooms: [throat, plate, tide, comb, unfold, fourth],
};
