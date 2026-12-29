import { g, start } from './game.js';
import { ATLAS, load, worlds } from './worlds/index.js';
import { title } from './title.js';
import { map } from './map.js';
import { finale } from './finale.js';
import { world, wear } from './world.js';
import { openWords, close } from './words.js';
import { sound } from './sound.js';
import { save, keep, url } from './save.js';

const $ = id => document.getElementById(id), PAGE = '#fbf6ea';
g.toMap = at => { const n = at ? map.N?.[ATLAS.findIndex(a => a.id === at)] : null; g.iris(n?.x ?? 0, n?.y ?? 0, PAGE, () => g.go(map, at)); };
// A world is either rooms, or a scene of its own (like the playground).
g.open = (id, room = 0, o) => { const w = worlds[id]; if (!w) return g.go(map); save.at = id; keep(); wear(); if (g.scene === map && !location.hash.startsWith('#' + id)) url(w.scene ? '#' + id : `#${id}-${room + 1}`, true); w.scene ? g.go(w.scene, w) : g.go(world, w, Math.min(room, w.rooms.length - 1), o); };
g.finale = () => g.iris(0, 0, PAGE, () => g.go(finale));
const front = () => g.go(title, () => { const fresh = !Object.keys(save.done).length; g.iris(0, 0, fresh ? worlds.dot.pal.ground : PAGE, () => { g.go(map); if (fresh) g.open('dot', 0, { hello: false }); }); });
// #walk-3, #map, #playground-…, or nothing. Whatever was going on is dropped, a half-closed iris included.
const route = () => { const [, id, n] = location.hash.match(/^#([a-z]+)(?:-(\d+))?/) ?? []; if (id === 'map' && g.scene === map) return; g.veil = null; if (!$('words').hidden) close(false); worlds[id] ? g.open(id, Math.max(0, (+n || 1) - 1), { hello: false }) : id === 'map' ? g.go(map) : front(); };
addEventListener('hashchange', route);
$('b-words').onclick = () => { sound.unlock(); openWords(); };
$('b-end').onclick = () => { sound.unlock(); g.finale(); };
const key = () => $('b-key').setAttribute('aria-pressed', save.open);
$('b-key').onclick = () => { sound.unlock(); save.open = !save.open; keep(); key(); save.open ? sound.win() : sound.no(); g.say(save.open ? 'every door is open.' : 'doors open as you go.'); map.list(); }; key();

await load(); wear(); start(route);
globalThis.dot = { g, worlds, world, map, finale }; // for tests, and for the curious who open the console
