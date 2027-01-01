import { g, start } from './game.js';
import { ATLAS, load, worlds } from './worlds/index.js';
import { title } from './title.js';
import { map } from './map.js';
import { finale } from './finale.js';
import { world, wear } from './world.js';
import { openWords, close } from './words.js';
import { sound } from './sound.js';
import { start as sit } from './two.js';
import { DUETS, play, table } from './duet/table.js';
import { save, keep, roomDone, url } from './save.js';
import { dig, isDeep } from './deep/index.js';
import { below, plane } from './deep/map.js';
import { fall } from './deep/fall.js';
import { waken } from './deep/waken.js';
import { PLOT, isGarden, planted, sow } from './garden/index.js';
import { garden } from './garden/map.js';
import { bottle, openAlbum, closeAlbum } from './album.js';
import { day } from './day.js';
import { earn, tell } from './feats.js';
import * as suitcase from './suitcase.js';
import { home } from './home/index.js';
import { gather, here, isFriend, turn } from './company/index.js';
import { sheet } from './company/sheet.js';
import './eggs.js';

const $ = id => document.getElementById(id);
// Two maps. A world under the paper leads back to the one down there, and so does a number: a dot of it that may have no name. A plant of the garden leads back to that plant.
g.toMap = (at, guest) => { if (guest) at = ATLAS[map.at]?.id ?? (isDeep(at) || isGarden(at) ? 'dot' : at); /* a guest is always met on paper */ if (isGarden(at) || Object.hasOwn(PLOT, at ?? '')) { const id = isGarden(at) ? plot() : at, won = g.scene === world && world.won; return g.iris(0, 0, '#d9f0ea', () => g.go(garden, id, { won })); } if (isDeep(at) || Number.isInteger(at)) { const p = below.M && g.scene !== below ? { x: below.c.x, y: below.c.y } : { x: 0, y: 0 }; const left = g.scene === world && !world.won && world.touches > 7; g.iris(p.x, p.y, '#0b090d', () => g.go(below, at, { left })); return; } /* left: somebody tried, and it was too much for today */ const n = at ? map.N?.[ATLAS.findIndex(a => a.id === at)] : null; g.iris(n?.x ?? 0, n?.y ?? 0, map.paper.ground, () => g.go(map, at)); };
// A world is either rooms, or a scene of its own (like the playground).
g.open = (id, room = 0, o) => { const w = worlds[id]; if (!w) return g.go(map); if (!w.company) save.at = id; /* nobody lives with the animal one plays with */ keep(); wear(); if ((g.scene === map || g.scene === below || g.scene === garden || g.scene === home) && !location.hash.startsWith('#' + id)) url(w.scene ? '#' + id : `#${id}-${room + 1}`, true); w.scene ? g.go(w.scene, w) : g.go(world, w, Math.min(room, w.rooms.length - 1), o); };
g.finale = () => g.iris(0, 0, '#fbf6ea', () => g.go(finale));
// Home is only a visit: from there it goes back to the same map or the garden, and to where one stood. Whoever comes by a link has none, and goes back to the world they were in last.
const visit = () => g.go(home, g.scene === map ? { on: map, at: ATLAS[map.at].id } : g.scene === below ? { on: below, at: below.at } : g.scene === garden ? { on: garden, at: garden.at } : undefined), stood = on => g.scene === home && home.from?.on === on ? home.from.at : undefined;
// Somebody wants to play with whoever comes along. Afterwards it goes on where one was.
let was = null; const back = () => { const q = was; was = null; q?.home ? g.iris(0, 0, '#ffe3b8', () => g.go(home, q.from)) : g.toMap(q?.at ?? save.at); }, leaves = () => { if (g.scene !== sheet || !was) was = g.scene === home ? { home: true, from: home.from } : { at: g.scene === map ? ATLAS[map.at].id : g.scene === below ? below.at : g.scene === garden ? garden.at : save.at }; };
g.meet = (id, p = { x: 0, y: 0 }) => { const w = worlds[id]; if (!w?.company || g.going) return; leaves(); w.home = back; g.iris(p.x, p.y, w.pal.ground, () => g.open(id, turn(id))); };
// Its notebook, and a blank page to fill it (js/company/sheet.js)
g.book = (id, p = { x: 0, y: 0 }) => { const w = worlds[id]; if (!w?.company || g.going) return; leaves(); g.iris(p.x, p.y, w.pal.ground, () => { url(`#book-${id}`, true); g.go(sheet, id, back); }); };
// Down through the hole (the first time there is something to see on the way), up the ladder, and what happens when every lamp is lit.
g.fall = (x = 0, y = 0) => g.going ? undefined : save.fell ? g.iris(x, y, '#0b090d', () => g.go(below, isDeep(save.at) ? save.at : 'lamps')) : g.go(fall, { x, y });
g.climb = () => { save.fell = true; keep(); /* whichever way one got there */ const h = map.N && map.hole; g.iris(h?.x ?? 0, h?.y ?? 0, map.paper.ground, () => g.go(map, null, { up: true })); };
// Next door. The paper goes on to the side, so nothing closes and opens: it slides.
g.beside = () => sow().then(() => { if (g.scene === map && !g.going) g.go(garden, null, { side: true }); });
g.waken = () => g.iris(below.c.x, below.c.y, '#0b090d', () => g.go(waken));
// #table, #together-3: only for two, so whoever comes this way is two.
const seated = () => { const [, id, n] = location.hash.match(/^#([a-z]+)(?:-(\d+))?/) ?? []; if (id !== 'table' && !DUETS[id]) return false; pair(true); if (DUETS[id]) play(id, Math.max(0, (+n || 1) - 1), { hello: false }); else if (g.scene !== table) g.go(table); return true; };
const front = () => seated() || g.go(title, () => { const fresh = !Object.keys(save.done).length; g.iris(0, 0, fresh ? worlds.dot.pal.ground : isDeep(save.at) ? '#0b090d' : isGarden(save.at) ? '#d9f0ea' : map.paper.ground, () => { g.go(isDeep(save.at) ? below : isGarden(save.at) ? garden : map); if (fresh) g.open('dot', 0, { hello: false }); }); });
let made = null; // the shelf of one's own levels. It comes with the playground
// Which plant in the garden belongs to the room we are in.
const plot = () => world.w?.garden && world.i >= 0 ? `${world.w.id}-${world.i + 1}` : null, beside = () => at() === 'garden' || isGarden(at());
// #walk-3, #mine, #map, #playground-…, or nothing. Whatever was going on is dropped, a half-closed iris included.
const at = () => location.hash.match(/^#([a-z]+)/)?.[1], route = () => { if (at() === 'take') { const link = location.hash; g.veil = null; closeAlbum(false); g.go(map); return void suitcase.arrive(link); } suitcase.close(false); if (at() === 'mine') { const which = location.hash.match(/^#mine-([\w-]+)$/)?.[1]; closeAlbum(false); if (!$('words').hidden) close(false); return void made?.route(which); } made?.close(false); if (at() === 'level') { const link = location.hash; g.veil = null; closeAlbum(false); return void made?.arrive(link); } if (isDeep(at()) && !worlds[at()]?.rooms) { g.veil = null; return void dig().then(() => { if (isDeep(at()) && !g.going) worlds[at()] ? route() : front(); }); } const book = location.hash.match(/^#book-([a-z]+)$/)?.[1]; if (book) { g.veil = null; if (!$('words').hidden) close(false); closeAlbum(false); return void gather().then(() => { if (location.hash !== `#book-${book}` || g.scene === sheet && sheet.id === book) return; isFriend(book) && (roomDone(book, 0) || save.open) && worlds[book] ? g.go(sheet, book, back) : front(); }); } if (isFriend(at()) && !worlds[at()]) { g.veil = null; return void gather().then(() => { if (isFriend(at()) && !g.going) worlds[at()] ? route() : front(); }); } if (beside() && !planted()) { g.veil = null; return void sow().then(() => { if (beside() && !g.going) planted() ? route() : front(); }); } const [, id, n] = location.hash.match(/^#([a-z]+)(?:-(\d+))?/) ?? []; if ((id === 'garden' && g.scene === garden) || (id === 'map' && g.scene === map) || (id === 'deep' && g.scene === below) || (id === 'day' && g.scene === day) || (id === 'home' && g.scene === home)) return; g.veil = null; if (!$('words').hidden) close(false); closeAlbum(false); worlds[id]?.pal ? g.open(id, Math.max(0, (+n || 1) - 1), { hello: false }) : id === 'map' ? g.go(map, stood(map)) : id === 'garden' ? g.go(garden, stood(garden) ?? plot()) : id === 'deep' && (save.fell || save.open) ? g.go(below, stood(below)) : id === 'day' ? g.go(day) : id === 'home' ? visit() : front(); };
addEventListener('hashchange', route);
$('b-words').onclick = () => { sound.unlock(); openWords(); };
$('b-ink').onclick = () => { sound.unlock(); openAlbum(); };
$('b-day').onclick = () => { sound.unlock(); g.iris(0, 0, day.ground, () => { url('#day-1', true); g.go(day); }); };
$('b-home').onclick = () => { sound.unlock(); const b = $('b-home').getBoundingClientRect(), p = g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }); g.iris(p.x, p.y, '#ffe3b8', () => { url('#home', true); visit(); }); };
$('b-out').onclick = () => { sound.unlock(); garden.out(); };
$('b-up').onclick = () => { sound.unlock(); g.climb(); };
$('b-end').onclick = () => { sound.unlock(); g.scene === below ? g.waken() : g.finale(); };
// Two people? A finger each, or the mouse for one and the arrow keys for the other.
function pair(on) { sit(on); $('b-two').setAttribute('aria-pressed', on); }
$('b-two').onclick = () => { sound.unlock(); pair(!g.two); g.two ? sound.chord([0, 4], .12) : sound.tick(); if (g.two) { const b = $('b-two').getBoundingClientRect(), p = g.unit({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }); return g.iris(p.x, p.y, table.ground, () => { url('#table', true); g.go(table); }); } g.say('one is fine, too.'); };
const key = () => $('b-key').setAttribute('aria-pressed', save.open);
$('b-key').onclick = () => { sound.unlock(); save.open = !save.open; keep(); key(); save.open ? sound.win() : sound.no(); g.say(save.open ? 'every door is open.' : 'doors open as you go.'); map.list(); map.pry(); }; key();

// An untouched canvas is black. Yellow, then, until everybody is here.
{ const c = $('c').getContext('2d'); c.fillStyle = '#ffd400'; c.fillRect(0, 0, 9999, 9999); }
// What is under the paper is only fetched first if somebody has been there, or is on the way.
const near = save.sown || beside() || isGarden(save.at), soon = save.fell || isDeep(at()) || at() === 'deep' || Object.keys(save.done).some(isDeep); await Promise.all([load(), soon && dig(), near && sow(), (isFriend(at()) || isFriend(save.look.pet)) && gather()]); made = await import('./made.js').catch(() => null); wear(); bottle(); start(route); if (!soon) setTimeout(dig, 1500); if (!near) setTimeout(sow, 1200); if (!here()) setTimeout(gather, 1400);
globalThis.dot = { g, worlds, world, map, finale, below, plane, fall, waken, garden, day, home, suitcase, tell, earn, get made() { return made; } }; // for tests, and for the curious who open the console
