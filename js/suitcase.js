// The suitcase: everything the dot remembers, to carry to another phone, another laptop, another browser. (What goes in and how it is folded is in js/luggage.js.)
import { g } from './game.js';
import { sound } from './sound.js';
import { TAU, ease, clamp } from './util.js';
import { INK, PAPER, blob, print, rope } from './ink.js';
import { hero } from './critter.js';
import { save, before, stay, swap } from './save.js';
import { TAKE, WRAPPED, anything, blank, instead, light, merge, pack, rooms, toFile, unpack, weigh } from './luggage.js';
import { passFile, passLink, picker } from './handover.js';
import { ink as inkOf } from './score.js';
import { STICKERS } from './stickers.js';
import { worlds } from './worlds/index.js';
import { dig } from './deep/index.js';
import { today } from './day.js';
import * as art from './album-art.js';

const $ = id => document.getElementById(id), CROSS = '<svg viewBox="0 0 40 40"><path d="M10 10l20 20M30 10 10 30"/></svg>';
const OOPS = { torn: 'a piece of it is missing. copy the whole link, or use the file.', strange: 'that is not a suitcase of ours.', heavy: 'that is far too heavy. ours weigh next to nothing.', newer: 'it was packed by a newer game than this one. reload the page and try again.', old: 'this browser is too old for the link. the file will work.' };
const make = (tag, cls = '', txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const some = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
async function tale(s) { if (s.fell || Object.keys(s.done).length) await dig().catch(() => {}); /* worlds under the paper count double, but only once they are here */ return `${some(rooms(s), 'room')}, ${some(inkOf(s, worlds, STICKERS), 'drop')} of ink, ${some(s.words.length, 'word')}, ${some(s.stickers.length, 'sticker')}${s.made.length ? `, ${some(s.made.length, 'level')} of your own` : ''}`; }

const UNDER = ['maphud', 'album', 'c', 'hud', 'foot', 'pg'];
let A = null; // while it is open: {el, came, from, raf, was}
export const isOpen = () => !!A;
export function close(focus = true) { if (!A?.el) return; const { from, raf, was } = A; cancelAnimationFrame(raf); A = null; if (stay()) window.stop(); /* the browser's own stop button: the page was on its way, but not any more */ $('suitcase').hidden = true; $('suitcase').classList.remove('over'); $('suitcase').replaceChildren(); UNDER.forEach((id, i) => { if ($(id)) $(id).inert = !!was?.[i]; }); /* the album may still be open, and the map asleep under it */ if (focus) { sound.whoosh(.2); (from?.isConnected ? from : $('c')).focus({ preventScroll: true }); } }

// came: a memory from elsewhere that would like to come in. Without one, this is where ours is packed.
export async function open({ came = null, from = document.activeElement, oops = '' } = {}) {
  close(false); const el = $('suitcase'), box = make('div', 'lid'), pic = make('canvas'), h = make('h1'), p = make('p'), row = make('div', 'row'), low = make('div', 'low'), note = make('p', 'note', oops), back = make('button', 'b close'), me = A = { el, from, came, k: pic.getContext('2d'), born: performance.now(), at: 0, shut: 0 };
  back.innerHTML = CROSS; back.setAttribute('aria-label', 'Back'); back.onclick = () => close(); note.setAttribute('role', 'status'); pic.setAttribute('aria-hidden', 'true'); me.note = note; me.s = came ?? save;
  const button = (into, name, fn, cls = '') => { const b = make('button', cls, name); b.onclick = () => { sound.unlock(); sound.tick(); fn(b); }; into.append(b); return b; }, said = str => { note.textContent = str; note.classList.remove('in'); void note.offsetWidth; note.classList.add('in'); };
  const go = next => { if (!swap(next)) { sound.no(); return said('this browser does not let me remember anything. nothing was changed.'); } me.shut = performance.now(); history.replaceState(null, '', '#map'); setTimeout(() => A === me && said('it is taking a while. if you close this, everything stays as it was.'), 4e3); try { location.reload(); } catch { /* then it is said above */ } };
  if (came) {
    const empty = blank(save); h.textContent = 'somebody has arrived with a suitcase.'; button(row, empty ? 'unpack it here' : 'add it to what is here', () => { let both; try { both = light(merge(save, came)); } catch { sound.no(); return said('that would be too heavy to ever be carried again. nothing was changed.'); } go(both); }, 'yes'); if (!empty) button(row, 'use it instead', () => go(instead(save, came)));
    button(row, 'leave it closed', () => close()); if (!empty) low.append(make('p', '', 'adding loses nothing: whatever either of you did is done, and the better one counts.'));
  } else {
    h.textContent = 'take it with you.'; const full = !blank(save), stuck = () => { sound.no(); said('it does not shut any more. throw a few of your own levels away, and it will.'); }; // whatever leaves here has to come out again somewhere else
    if (full) { button(row, 'copy a link', async b => { b.disabled = true; let link; try { link = await pack(save); } catch { return stuck(); } finally { b.disabled = false; } const url = location.href.split('#')[0] + TAKE + link; me.shut = performance.now();
      const how = await passLink(url, low); if (how) said({ shared: 'open it over there, and carry on.', copied: 'copied. open it over there, and carry on.', shown: 'copy this, and open it over there.' }[how]); }, 'yes');
    button(row, 'save a file', () => { let text; try { text = toFile(save, today()); } catch { return stuck(); } passFile(text, `a-dot-went-for-a-walk-${today()}.json`); me.shut = performance.now(); said('saved. open it over there, on this same page.'); }); }
    const f = picker(read); const mouse = matchMedia('(pointer: fine)').matches ? ', drop the file here, or' : ''; low.append(make('p', '', (full ? 'and if you come from somewhere else' : 'nothing to pack yet. but if you come from somewhere else') + mouse + ':')); button(low, 'open a file', () => f.click()); low.append(f);
    const b = before(); if (b && (rooms(b) || full)) button(low, 'undo the last unpacking', () => go({ ...b }));
  }
  box.append(pic, h, p, row, note, low); el.replaceChildren(back, box); el.setAttribute('aria-label', h.textContent); el.hidden = false; me.was = UNDER.map(id => $(id)?.inert); for (const id of UNDER) if ($(id)) $(id).inert = true; el.scrollTop = 0; back.focus({ preventScroll: true }); sound.whoosh(.3); g.ghost(null);
  me.raf = requestAnimationFrame(tick); const line = await tale(me.s); if (A === me) p.textContent = came || !blank(save) ? line + '.' : ''; 
}
async function read(file) { const from = A?.from ?? document.activeElement; try { weigh(file.size, WRAPPED); const o = await anything(await file.text()); if (o.save) return void open({ came: o.save, from }); close(false); (await import('./made.js')).arrived(o.levels); /* levels to play, no suitcase */ } catch (e) { sound.no(); open({ from, oops: OOPS[e.why] ?? OOPS.strange }); } }
// Somebody opened a link. It is taken out of the address at once: a page that is loaded again should not ask again.
export async function arrive(hash) { history.replaceState(null, '', '#map'); try { await open({ came: await unpack(hash.slice(TAKE.length)), from: $('c') }); } catch (e) { sound.no(); open({ from: $('c'), oops: OOPS[e.why] ?? OOPS.torn }); } }
// While the suitcase is open, a file can also be dropped into it. Everywhere else a file that is dropped does nothing: it does not take the game off the screen either.
let over = 0;
addEventListener('dragover', e => { if (!e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); e.dataTransfer.dropEffect = A?.el ? 'copy' : 'none'; if (!A?.el) return; $('suitcase').classList.add('over'); clearTimeout(over); over = setTimeout(() => $('suitcase').classList.remove('over'), 700); /* it is said again and again for as long as the file is there */ });
addEventListener('drop', e => { const f = e.dataTransfer?.files[0]; if (!f) return; e.preventDefault(); $('suitcase').classList.remove('over'); if (A?.el) read(f); });

// ── the picture: the dot, dressed as it is, and a suitcase with the stickers it has earned
function tick(now) {
  const me = A; if (!me?.k) return; me.raf = requestAnimationFrame(tick); if (now - me.at < (g.calm ? 500 : 40)) return; me.at = now;
  const c = me.k, e = c.canvas, d = Math.min(2, devicePixelRatio || 1), W = e.clientWidth, H = e.clientHeight, t = (now - me.born) / 1000; if (!W) return; if (e.width !== Math.round(W * d)) { e.width = Math.round(W * d); e.height = Math.round(H * d); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, e.width, e.height); const k = Math.min(W / 420, H / 240) * d; c.setTransform(k, 0, 0, k, e.width / 2, e.height / 2);
  const land = g.calm ? 1 : clamp(t / .5), fall = (1 - ease.in(land)) * -260, bump = land < 1 ? 0 : Math.sin((t - .5) * 26) * .12 * Math.exp(-(t - .5) * 7), snap = me.shut ? Math.exp(-(now - me.shut) / 160) * .16 : 0;
  c.save(); c.translate(me.came ? 0 : 56, 98 + fall); c.scale(1 + bump + snap, 1 - bump - snap); bag(c, t, me.s); c.restore();
  if (!me.came) hero(c, -118, 38, 34, t, { gifts: g.gifts, face: 1, mood: me.shut ? 'happy' : 'calm', look: { x: 200, y: 60 }, hop: me.shut ? Math.abs(Math.sin(t * 9)) * 18 * Math.exp(-(now - me.shut) / 500) : 0 });
}
function bag(c, t, s) { // 250 wide, standing on 0,0
  rope(c, [{ x: -34, y: -132 }, { x: -30, y: -166 }, { x: 30, y: -166 }, { x: 34, y: -132 }], { color: '#d9a066', w: 11, edge: 4 });
  const B = blob(0, -68, 126, { shape: 'square', sy: .56, seed: 5, n: 60, amp: .008 }); print(c, B, { fill: '#ff5136', lw: 5, off: 5 }); c.save(); c.clip(B);
  c.fillStyle = '#d9a066'; for (const x of [-78, 78]) c.fillRect(x - 10, -150, 20, 160); c.strokeStyle = INK; c.lineWidth = 4; for (const x of [-88, -68, 68, 88]) { c.beginPath(); c.moveTo(x, -150); c.lineTo(x, 10); c.stroke(); } c.restore(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(B);
  for (const x of [-78, 78]) print(c, blob(x, -72, 13, { shape: 'square', n: 20 }), { fill: '#ffd400', lw: 4, off: 0 });
  const L = STICKERS.filter(x => s.stickers.includes(x.id)).slice(-5), at = [[0, -92, .4], [-32, -42, .34], [34, -44, .34], [106, -96, .26], [-106, -40, .26]];
  L.reverse().forEach((x, i) => { c.save(); c.translate(at[i][0], at[i][1]); c.rotate((i * 37 % 11 - 5) * .06); c.scale(at[i][2], at[i][2]); try { art.sticker(c, x, t, { have: true }); } catch { /* it fell off */ } c.restore(); });
  if (!L.length) print(c, blob(0, -68, 30, { shape: 'star', seed: 3, n: 34, rot: Math.sin(t) * .1 }), { fill: PAPER, lw: 4 });
}

// While it is open nobody else hears the keys.
addEventListener('keydown', e => {
  if (!A?.el) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); return close(); }
  if (e.key === 'Tab') { const L = [...A.el.querySelectorAll('button:not(:disabled), input:not([hidden])')], out = e.shiftKey ? L[0] : L[L.length - 1]; if (document.activeElement === out || !A.el.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? L[L.length - 1] : L[0]).focus(); } }
}, true);
