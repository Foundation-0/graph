// The map goes on to the side. Next to it is a garden: nothing in there is harder than on the map, there is only more to wonder about.
// Flowers are patterns to play with, open to everybody, in any order. Whoever has solved a room is asked back: every question is a root, and leads down to a smaller room that answers it.
// At the bottom are seeds, so simple that nobody needs to ask why. Many flowers grow from few seeds. That is the point of the place.
import { worlds } from '../worlds/index.js';
import { save, add, mark, roomDone } from '../save.js';
import { NEAT } from '../score.js';

export const BEDS = [
  { id: 'stars', name: 'stars', ground: '#3b49df' },
  { id: 'seeds', name: 'seeds', ground: '#ffc861' },
];
// Where things grow. x: 0 left … 1 right. up: how tall the flower is. down: how deep it lies, 0 grass … 1 the bottom. A room is `world-number`, as in the address.
export const PLOT = {
  'stars-1': { x: .36, up: .74 }, 'stars-2': { x: .3, down: .3 }, 'stars-3': { x: .42, down: .5 },
  'seeds-1': { x: .5, down: .86 }, 'seeds-2': { x: .22, down: .84 },
};
// The questions. ask: what somebody might wonder now. because: the same thing said on the way back up, from the seed to the flower; read one after the other they are an explanation.
// A question may also lead to a room on the paper map, which has the same root.
export const ASKS = [
  { from: 'stars-1', to: 'stars-2', ask: 'what about other numbers?', because: 'so every star of seven is one single thread.' },
  { from: 'stars-1', to: 'seeds-2', ask: 'why does the thread always come home?', because: 'so a thread can only close where it began.' },
  { from: 'stars-2', to: 'stars-3', ask: 'why do some stars fall into pieces?', because: 'no fair shares, no pieces.' },
  { from: 'stars-2', to: 'seeds-1', ask: 'what do five, seven and eleven have in common?', because: 'only a line, so no star of it can break.' },
  { from: 'stars-3', to: 'seeds-1', ask: 'which numbers can be shared out?', because: 'no full rows, no fair shares.' },
  { from: 'stars-3', to: 'stars-1', ask: 'what was it like with seven?' },
  { from: 'seeds-1', to: 'dot-4', ask: 'can i count handshakes in rows, too?' },
  { from: 'seeds-1', to: 'stars-2', ask: 'which rings never fall to pieces?' },
  { from: 'seeds-2', to: 'walk-5', ask: 'is that how the walk got home?' },
  { from: 'seeds-2', to: 'stars-1', ask: 'where are the hands in a star?' },
];
export const isGarden = id => BEDS.some(b => b.id === id);
export const part = id => { const k = id.lastIndexOf('-'); return [id.slice(0, k), id.slice(k + 1) - 1]; }; // 'stars-2' → world, room
export const kind = id => PLOT[id]?.up ? 'flower' : id.startsWith('seeds-') ? 'seed' : 'root';
export const solved = id => roomDone(...part(id));
export const asks = id => ASKS.filter(e => e.from === id);
const line = e => `${e.from}>${e.to}`;
export const asked = e => save.dug.includes(line(e));
// A room is open if it can be seen from above, or if somebody has solved a room that asks for it.
export const known = id => kind(id) === 'flower' || solved(id) || save.open || ASKS.some(e => e.to === id && solved(e.from));
// Somebody wants to know. That is worth the third drop: other rooms give it for few touches, but here there is nothing to hurry for.
export function wonder(e) { const [w, i] = part(e.from), fresh = add('dug', line(e)); return { fresh, drop: mark(w, i, NEAT) & NEAT }; }
export const curious = id => asks(id).some(asked);
// How somebody got down to this seed: the questions they asked, from the seed up to the flower. The latest way counts.
export function trail(id) {
  const way = [], seen = new Set([id]); let at = id;
  while (kind(at) !== 'flower') { const e = save.dug.map(s => ASKS.find(e => line(e) === s)).filter(e => e?.to === at && e.because && !seen.has(e.from)).at(-1) ?? ASKS.find(e => e.to === at && e.because && solved(e.from) && !seen.has(e.from)); if (!e) break; way.push(e); seen.add(at = e.from); }
  return way;
}
export const planted = () => BEDS.every(b => worlds[b.id]);
let sown; export const sow = () => sown ??= Promise.all(BEDS.map(async a => {
  if (worlds[a.id]) return; try { const w = (await import(`./${a.id}.js`)).default; worlds[a.id] = Object.assign(w, { id: a.id, name: a.name, garden: true, neat: i => curious(`${a.id}-${i + 1}`), may: i => known(`${a.id}-${i + 1}`) }); w.pal = { ink: '#15110d', ground: a.ground, ...w.pal }; }
  catch (e) { console.error(`world "${a.id}" would not wake up:`, e); }
})).then(() => { if (!planted()) sown = undefined; }); // one hiccup of the network: next time somebody asks, try again
