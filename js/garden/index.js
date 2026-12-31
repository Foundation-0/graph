// The map goes on to the side. Next to it is a garden: nothing in there is harder than on the map, there is only more to wonder about.
// Flowers are patterns to play with, open to everybody, in any order. Whoever has solved a room is asked back: every question is a root, and leads down to a smaller room that answers it.
// At the bottom are seeds, so simple that nobody needs to ask why. Many flowers grow from few seeds. That is the point of the place.
import { worlds } from '../worlds/index.js';
import { save, add, mark, roomDone } from '../save.js';
import { NEAT } from '../score.js';

export const BEDS = [
  { id: 'corners', name: 'corners', ground: '#12a594' },
  { id: 'stars', name: 'stars', ground: '#3b49df' },
  { id: 'marbles', name: 'marbles', ground: '#7a4fd3' },
  { id: 'cubes', name: 'cubes', ground: '#d9367d' },
  { id: 'seeds', name: 'seeds', ground: '#ffc861' },
];
// Where things grow. x: 0 left … 1 right. up: how tall the flower is. down: how deep it lies, 0 grass … 1 the bottom. A room is `world-number`, as in the address.
export const PLOT = {
  'corners-1': { x: .1, up: .5 }, 'corners-2': { x: .03, down: .42 }, 'corners-3': { x: .17, down: .28 }, 'corners-4': { x: .12, down: .6 },
  'stars-1': { x: .36, up: .74 }, 'stars-2': { x: .3, down: .3 }, 'stars-3': { x: .42, down: .5 },
  'marbles-1': { x: .7, up: .88 }, 'marbles-2': { x: .63, down: .34 }, 'marbles-3': { x: .7, down: .58 },
  'cubes-1': { x: .9, up: .62 }, 'cubes-2': { x: .82, down: .3 }, 'cubes-3': { x: .96, down: .4 },
  'seeds-1': { x: .5, down: .86 }, 'seeds-2': { x: .25, down: .84 }, 'seeds-3': { x: .06, down: .9 }, 'seeds-4': { x: .88, down: .86 }, 'seeds-5': { x: .62, down: .9 },
};
// The questions. ask: what somebody might wonder now. because: the same thing said on the way back up, from the seed to the flower; read one after the other they are an explanation.
// A question may also lead to a room on the paper map, which has the same root.
export const ASKS = [
  { from: 'corners-1', to: 'corners-4', ask: 'why do exactly six triangles fit?', because: 'three corners are half a turn, so six fit round a dot.' },
  { from: 'corners-1', to: 'corners-2', ask: 'what can i do with a gap?', because: 'with a gap it folds, without one it is a floor.' },
  { from: 'corners-1', to: 'corners-3', ask: 'what if i squeeze in one more?', because: 'so with too much it goes wavy.' },
  { from: 'corners-2', to: 'corners-4', ask: 'why are there only five?', because: 'big corners leave no gap, so only five can fold.' },
  { from: 'corners-2', to: 'corners-3', ask: 'and what if there is too much?' },
  { from: 'corners-3', to: 'corners-4', ask: 'how big is one corner?', because: 'seven corners are more than one turn has room for.' },
  { from: 'corners-3', to: 'corners-2', ask: 'and what if there is too little?' },
  { from: 'corners-4', to: 'seeds-3', ask: 'why is it always half a turn?', because: 'the turns outside take one, so half a turn stays inside.' },
  { from: 'corners-4', to: 'corners-1', ask: 'which corners fit round a dot?' },
  { from: 'stars-1', to: 'stars-2', ask: 'what about other numbers?', because: 'so every star of seven is one single thread.' },
  { from: 'stars-1', to: 'seeds-2', ask: 'why does the thread always come home?', because: 'so a thread can only close where it began.' },
  { from: 'stars-2', to: 'stars-3', ask: 'why do some stars fall into pieces?', because: 'no fair shares, no pieces.' },
  { from: 'stars-2', to: 'seeds-1', ask: 'what do five, seven and eleven have in common?', because: 'only a line, so no star of it can break.' },
  { from: 'stars-3', to: 'seeds-1', ask: 'which numbers can be shared out?', because: 'no full rows, no fair shares.' },
  { from: 'stars-3', to: 'stars-1', ask: 'what was it like with seven?' },
  { from: 'marbles-1', to: 'marbles-2', ask: 'why is there always a hill?', because: 'so the hill is where most ways end.' },
  { from: 'marbles-1', to: 'seeds-4', ask: 'how does a marble decide?', because: 'at every nail a marble has one yes or no.' },
  { from: 'marbles-2', to: 'marbles-3', ask: 'can i count them without walking?', because: 'row by row, the middle gets the most ways.' },
  { from: 'marbles-2', to: 'seeds-5', ask: 'how can i be sure i have them all?', because: 'every way comes from the left or from the right.' },
  { from: 'marbles-2', to: 'cubes-3', ask: 'where else is there one, three, three, one?' },
  { from: 'marbles-3', to: 'seeds-5', ask: 'why is it enough to add two?', because: 'so each number is the two above it, together.' },
  { from: 'marbles-3', to: 'marbles-1', ask: 'do the marbles know these numbers?' },
  { from: 'cubes-1', to: 'seeds-4', ask: 'why is it twice as many every time?', because: 'a pull is one more yes or no: stay, or come along.' },
  { from: 'cubes-1', to: 'cubes-2', ask: 'what do the coloured lines mean?', because: 'so a cube is three times yes or no.' },
  { from: 'cubes-1', to: 'cubes-3', ask: 'what if i hang it up by a corner?', because: 'so it hangs in rows of one, three, three and one.' },
  { from: 'cubes-2', to: 'seeds-4', ask: 'why are there exactly eight?', because: 'three things, each on or off. that makes eight.' },
  { from: 'cubes-2', to: 'cubes-3', ask: 'who is how far away from whom?' },
  { from: 'cubes-3', to: 'cubes-2', ask: 'why one, three, three, one?', because: 'one thing on: three ways. two things on: three ways.' },
  { from: 'cubes-3', to: 'cubes-1', ask: 'what would the next one look like?' },
  { from: 'seeds-1', to: 'dot-4', ask: 'can i count handshakes in rows, too?' },
  { from: 'seeds-1', to: 'stars-2', ask: 'which rings never fall to pieces?' },
  { from: 'seeds-2', to: 'walk-5', ask: 'is that how the walk got home?' },
  { from: 'seeds-2', to: 'stars-1', ask: 'where are the hands in a star?' },
  { from: 'seeds-5', to: 'marbles-2', ask: 'where else can one come from two sides?' },
  { from: 'seeds-5', to: 'marbles-3', ask: 'what if i go on adding?' },
  { from: 'seeds-4', to: 'marbles-1', ask: 'what if nobody knows the answer?' },
  { from: 'seeds-4', to: 'cubes-1', ask: 'what else is twice as much every time?' },
  { from: 'seeds-4', to: 'disguises-4', ask: 'can a drawing be only yes and no?' },
  { from: 'seeds-3', to: 'corners-1', ask: 'how much fits round a dot?' },
  { from: 'seeds-3', to: 'stars-1', ask: 'how many times does the needle turn in a star?' },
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
