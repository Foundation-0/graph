// News travels through here. Anybody may `tell` what happened; stickers listen, and the bottle fills.
import { ATLAS, LINKS, worlds } from './worlds/index.js';
import { DEEP } from './deep/index.js';
import { STICKERS } from './stickers.js';
import { save, add, worldDone } from './save.js';
import { sound } from './sound.js';
import * as score from './score.js';
import { g } from './game.js';
import { world } from './world.js';

const $ = id => document.getElementById(id), x = { save, worlds, atlas: ATLAS, links: LINKS, deep: DEEP, done: id => worldDone(worlds[id] ?? {}) };
export const ink = () => score.ink(save, worlds, STICKERS);
let queue = [], busy = false, art = null; const later = [];
export function tell(on, d = {}) {
  const down = DEEP.every(a => worlds[a.id]); // nothing can be said about all of the worlds down there before they are here
  for (const s of STICKERS) if ((down || !s.deep) && s.on.split(' ').includes(on) && !save.stickers.includes(s.id)) { let yes = false; try { yes = s.when(d, x); } catch (e) { console.error(`sticker "${s.id}"`, e); } if (yes) earn(s); }
  for (const f of later) f();
}
export const onInk = f => later.push(f); // somebody shows how much there is
export function earn(s) { if (!add('stickers', s.id)) return; queue.push(s); if (!busy) show(); }
// A sticker slides in from above, sits for a breath, and leaves. It never takes a touch away from the game.
// It also waits for its moment: not over a win, a word, a proof or a fall.
const busyScene = () => g.veil || g.layer || world.ringing || (g.scene === world ? world.won : !(g.scene?.awake || g.scene?.live)); // awake: a map. live: the empty page
async function show() {
  if (queue.length && busyScene()) { busy = true; return void setTimeout(show, 250); }
  const s = queue.shift(), el = $('toast'); if (!s) { busy = false; return; } busy = true; art ??= await import('./album-art.js').catch(() => ({ ART: {} }));
  const c = document.createElement('canvas'), b = document.createElement('b'), i = document.createElement('span'), box = document.createElement('div'); c.width = c.height = 144; b.textContent = s.name; i.textContent = s.say; box.append(b, i); el.replaceChildren(c, box); el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); sound.sticker();
  const k = c.getContext('2d'), born = performance.now(); let raf; const tick = now => { raf = requestAnimationFrame(tick); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, 144, 144); k.setTransform(.86, 0, 0, .86, 72, 72); try { art.sticker?.(k, s, (now - born) / 1000); } catch { /* a sticker must never break the game */ } }; raf = requestAnimationFrame(tick);
  setTimeout(() => { cancelAnimationFrame(raf); el.classList.remove('in'); el.classList.add('out'); setTimeout(() => { el.classList.remove('out'); el.hidden = true; show(); }, 320); }, queue.length > 2 ? 1500 : 3300);
}
