// Steady, smooth, swift: three ways to walk through a room, for one, two and three points. It only matters how few touches it took.
// Nothing here is stored: it is all counted again from the fewest touches the dot remembers, so whoever played before there were points has theirs already.
// No DOM in here, so that tests can import it.
import { PAR } from './par.js';
import { FOUND, NEAT, marksOf } from './score.js';

export const TIERS = ['', 'steady', 'smooth', 'swift']; // the place in the list is what it is worth
export const swift = (id, i) => PAR[id]?.[i] ?? 0; // rooms without a number (the page of the day, the table for two) have no tiers
export const smooth = n => n && Math.max(n + 2, Math.ceil(n * 1.5)); // half as many again, and where there is next to nothing to touch, two more
export const pace = (id, i, used) => !swift(id, i) ? 0 : used <= swift(id, i) ? 3 : used <= smooth(swift(id, i)) ? 2 : 1; // what a walk of so many touches is worth
// The fewest touches somebody needed in a room. In the garden nobody counts, also when a save that was carried here says otherwise.
export const least = (save, w, i) => w.garden ? undefined : save.best[w.id]?.[i] ?? undefined;
// The best somebody has done in a room so far. 0: not been there. Whoever was neat once stays swift, also when the number is measured again later. Only swift is kept like that: when a number gets smaller, somebody's smooth may be steady again.
export function tier(save, id, i) { const m = marksOf(save, id, i), b = save.best[id]?.[i]; return !(m & FOUND) || !swift(id, i) ? 0 : m & NEAT ? 3 : b == null ? 1 : pace(id, i, b); } // b may be 0: the bell, at once
export const aim = (id, i, t) => t >= 3 ? 0 : t === 2 ? swift(id, i) : smooth(swift(id, i)); // how few touches the next one up takes

export const most = id => 3 * (PAR[id]?.length ?? 0);
export const points = (save, id) => (PAR[id] ?? []).reduce((n, _, i) => n + tier(save, id, i), 0);
export const all = save => Object.keys(PAR).reduce((n, id) => n + points(save, id), 0);
export const known = (save, id) => most(id) > 0 && points(save, id) === most(id); // every room of it, swiftly: this one knows its way

// A dot on the move, with a line behind it for every point.
export const HUE = ['none', '#d98b52', '#c9d6df', '#ffd400'];
export const medal = t => `<svg class="medal" viewBox="0 0 46 32" aria-hidden="true">${[[2, 11, 9], [1, 13, 16], [2, 11, 23]].slice(...[[0, 0], [1, 2], [0, 2], [0, 3]][t]).map(([x, w, y]) => `<path d="M${x} ${y}h${w}"/>`).join('')}<circle cx="31" cy="16" r="12.5"${t ? '' : ' stroke-dasharray="5 5"'} fill="${HUE[t]}"/>${t ? '<circle class="eye" cx="31" cy="14" r="2.4"/><circle class="eye" cx="38" cy="14" r="2.4"/>' : ''}</svg>`;
