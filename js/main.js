import { g, start } from './game.js';
import { ATLAS, load, worlds } from './worlds/index.js';
import { title } from './title.js';
import { map, finale } from './map.js';
import { world, wear } from './world.js';
import { openWords } from './words.js';
import { sound } from './sound.js';
import { save, keep } from './save.js';

const $ = id => document.getElementById(id);
g.toMap = at => { const n = at ? map.N?.[ATLAS.findIndex(a => a.id === at)] : null; g.iris(n?.x ?? 0, n?.y ?? 0, '#f4ecdc', () => g.go(map, at)); };
// A world is either rooms, or a scene of its own (like the playground).
g.open = (id, room = 0, o) => { const w = worlds[id]; if (!w) return g.go(map); save.at = id; keep(); wear(); w.scene ? g.go(w.scene, w) : g.go(world, w, Math.min(room, w.rooms.length - 1), o); };
g.finale = finale;
const route = () => { const m = location.hash.match(/^#([a-z]+)(?:-(\d+))?/); if (m && worlds[m[1]]) { g.open(m[1], Math.max(0, (+m[2] || 1) - 1), { hello: false }); return true; } if (m?.[1] === 'map') { g.go(map); return true; } return false; };
addEventListener('hashchange', route);
$('b-words').onclick = () => { sound.unlock(); openWords(); };
$('b-key').onclick = () => { sound.unlock(); save.open = !save.open; keep(); $('b-key').setAttribute('aria-pressed', save.open); save.open ? sound.win() : sound.no(); g.say(save.open ? 'every door is open.' : 'doors open as you go.'); };
$('b-key').setAttribute('aria-pressed', save.open);

await load(); wear();
start(() => { if (!route()) { g.go(title, () => { const fresh = !Object.keys(save.done).length; g.iris(0, 0, fresh ? worlds.dot.pal.ground : '#f4ecdc', () => fresh ? g.open('dot', 0, { hello: false }) : g.go(map)); }); world.next = () => title.out(); } });
globalThis.dot = { g, worlds, world, map }; // for tests, and for the curious who open the console
