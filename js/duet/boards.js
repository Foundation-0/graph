// The boards of the rooms for two. Nothing is drawn here, so that tests/duet.test.js can prove which of them can be solved.
import { lerp } from '../util.js';

// how many lines every pink and every blue dot would like
export const WANT = [[3, 1, 2], [2, 2, 1, 1]];
export const SEVEN = { n: 4, pos: [[-.12, -.86], [-.2, .02], [-.12, .88], [.78, .06]], edges: [[0, 1], [0, 1], [2, 1], [2, 1], [0, 3], [2, 3], [1, 3]] }; // Königsberg, as in js/worlds/walk.js
export const PRISM = { n: 6, pos: [[-.86, -.8], [-.86, .8], [-.3, 0], [.86, -.8], [.86, .8], [.3, 0]], edges: [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5], [0, 3], [1, 4], [2, 5]] };
export const TRAILS = { SEVEN, PRISM };
// two who step together: start is where they stand
export const HOUSE = { n: 9, pos: [[.92, .5], [.92, -.5], [.46, 0], [0, -.62], [0, .62], [-.46, 0], [-.92, -.62], [-.92, .62], [0, 0]], edges: [[0, 1], [1, 2], [0, 2], [2, 3], [2, 4], [3, 5], [4, 5], [5, 6], [5, 7], [8, 3], [8, 4]], start: [6, 8] };
export const FIELD = { n: 12, pos: Array.from({ length: 12 }, (_, i) => [lerp(-.9, .9, i % 4 / 3), lerp(-.78, .78, Math.floor(i / 4) / 2)]), edges: Array.from({ length: 12 }, (_, i) => [...(i % 4 < 3 ? [[i, i + 1]] : []), ...(i < 8 ? [[i, i + 4]] : [])]).flat(), start: [0, 6] };
export const MEETS = { HOUSE, FIELD };
// doors: {line: key}, plates: {dot: key}. A door is open while the other one stands on a plate with its key
export const LOBBY = { n: 6, pos: [[-.9, -.6], [0, -.6], [.9, -.6], [-.9, .6], [0, .6], [.9, .6]], edges: [[0, 1], [1, 2], [3, 4], [4, 5]], doors: { 1: 0, 3: 1 }, plates: { 4: 0, 2: 1 }, start: [0, 3], goal: [2, 5] };
export const HOTEL = { n: 12, pos: FIELD.pos, edges: [[0, 1], [0, 4], [1, 5], [2, 3], [3, 7], [4, 5], [4, 8], [5, 6], [6, 7], [6, 10], [7, 11], [8, 9], [9, 10]], doors: { 6: 1, 7: 2, 12: 0 }, plates: { 1: 1, 2: 1, 5: 2, 7: 0 }, start: [0, 8], goal: [3, 11] };
export const DOORS = { LOBBY, HOTEL };
