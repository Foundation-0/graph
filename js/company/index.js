// Whoever comes along is not only there to be looked at. Each of the small ones has one habit, and the habit is a piece of mathematics: touch it, and it plays with you.
// Three rooms each. They are worlds like all others (js/world.js), only that nobody finds them on a map. One gets there by touching the animal, and back to where one was.
import { worlds } from '../worlds/index.js';
import { roomDone, save } from '../save.js';

export const CREW = [
  { id: 'duckling', name: 'duckling', ground: '#4cc3e8' },
  { id: 'caterpillar', name: 'long friend', ground: '#ff9ec7' },
  { id: 'mouse', name: 'mouse', ground: '#7a5bd6' },
  { id: 'bee', name: 'bee', ground: '#8fd46a' },
  { id: 'dog', name: 'dog', ground: '#ff9f68' },
  { id: 'octopus', name: 'octopus', ground: '#3f9fd8' },
  { id: 'ghost', name: 'ghost', ground: '#4b4a7d' },
  { id: 'dino', name: 'dino', ground: '#e9c46a' },
  { id: 'kitten', name: 'kitten', ground: '#ff9fb2' },
];
export const isFriend = id => CREW.some(a => a.id === id);
export const here = () => CREW.every(a => worlds[a.id]);
// Those one has played with, and the one that is there right now
export const friends = () => CREW.filter(a => worlds[a.id] && (save.look.pet === a.id || save.done[a.id]?.some(Boolean)));
// Which room it would like to play: the first one that is still new
export const turn = id => Math.max(0, worlds[id]?.rooms.findIndex((_, i) => !roomDone(id, i)) ?? 0);
let coming; export const gather = () => coming ??= Promise.all(CREW.map(async a => {
  if (worlds[a.id]) return; try { const w = (await import(`./${a.id}.js`)).default; worlds[a.id] = Object.assign(w, { id: a.id, name: a.name, company: true, drops: true }); w.pal = { ink: '#15110d', ground: a.ground, ...w.pal }; }
  catch (e) { console.error(`“${a.id}” would not come:`, e); }
})).then(() => { if (!here()) coming = undefined; }); // one hiccup of the network: next time somebody asks, try again
