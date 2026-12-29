// The map under the map. `way` says how to walk to a world from the middle of the plane (js/deep/plane.js); `from` says who has to be played to wake it.
import { ATLAS, worlds } from '../worlds/index.js';
import { deepPal } from './cut.js';

export const DEEP = [
  { id: 'lamps', name: 'lamps', ground: '#17110a', way: [], from: [] },
  { id: 'chase', name: 'chase', ground: '#1d0b10', way: [6], from: ['lamps'] },
  { id: 'sand', name: 'sand', ground: '#0d1416', way: [2], from: ['lamps'] },
  { id: 'drum', name: 'drum', ground: '#120d24', way: [6, 4], from: ['chase'] },
  { id: 'doors', name: 'doors', ground: '#0b1710', way: [2, 3], from: ['sand'] },
  { id: 'forever', name: 'forever', ground: '#0b0f22', way: [4, 3], from: ['drum', 'doors'] },
  { id: 'nobody', name: 'nobody knows', ground: '#0c0a0e', way: [4, 3, 3], from: ['forever'] },
];
export const isDeep = id => DEEP.some(a => a.id === id);
let dug; export const dig = () => dug ??= Promise.all(DEEP.map(async a => {
    if (worlds[a.id]) return; try { const w = (await import(`./${a.id}.js`)).default; worlds[a.id] = Object.assign(w, { id: a.id, name: a.name, deep: true }); w.pal = { ...deepPal(a.ground, ['#e8352b', '#f2b705', '#1fa58a', '#2b50e0', '#ff6f91']), ...w.pal }; }
    catch (e) { console.error(`world "${a.id}" would not wake up:`, e); }
  })).then(() => { if (!DEEP.every(a => worlds[a.id])) dug = undefined; }); // one hiccup of the network: next time somebody asks, try again
export const everyWorld = [...ATLAS, ...DEEP];
