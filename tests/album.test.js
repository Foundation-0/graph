// The page with every room so far, as it is heard: each of its marks has words, and the key above explains each of them.
import { any } from './nopage.js';
import { world } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeAlbum, openAlbum } from '../js/album.js';
import { gather } from '../js/company/index.js';
import { sow } from '../js/garden/index.js';
import { save, tidy } from '../js/save.js';

globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} };
const list = () => ({ add() {}, remove() {}, toggle() {} }), page = async more => { // opened, and everything that was made for it
  Object.assign(save, tidy({ v: 2, ...more })); const made = [], real = globalThis.document, el = () => { const e = { attrs: {}, kids: [], dataset: {}, style: { setProperty() {} }, classList: list(), append(...K) { e.kids.push(...K); e.children = e.kids; e.firstChild = e.kids[0]; e.lastChild = e.kids.at(-1); }, replaceChildren(...K) { e.kids = []; e.append(...K); }, setAttribute(k, v) { e.attrs[k] = v; }, getContext: () => any, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, focus() {} }, drop = Array.from({ length: 3 }, () => ({ classList: list() })); e.children = drop; [e.firstChild, , e.lastChild] = drop; made.push(e); return e; };
  globalThis.document = new Proxy(real, { get: (d, k) => k === 'createElement' ? el : d[k] }); try { openAlbum('rooms'); } finally { globalThis.document = real; } closeAlbum(false);
  return { rooms: made.map(e => e.attrs['aria-label']).filter(s => /, room \d/.test(s)), key: made.flatMap(e => e.kids).filter(k => typeof k === 'string') };
};
await Promise.all([gather(), sow()]); assert(world);

test('what the third drop is for is said with the animals and in the garden, and nowhere that has none', async () => {
  const { rooms, key } = await page({ sown: true, done: { dot: [true], mouse: [true, true], stars: [true] }, marks: { dot: [7], mouse: [7, 3], stars: [7] } }), says = s => rooms.find(r => r.startsWith(s));
  assert.match(says('mouse, room 1'), /by yourself, and swiftly/); assert.doesNotMatch(says('mouse, room 2'), /swiftly|asked/); assert.equal(rooms.filter(r => /and you asked/.test(r)).length, 1); assert.equal(rooms.filter(r => /and swiftly/.test(r)).length, 1); for (const r of rooms) assert.doesNotMatch(r, /undefined|NaN/);
  assert(key.includes('in the garden: a question')); assert(key.includes('with the animals: swift'));
});
test('and the key explains only what there is', async () => { const { key } = await page({ done: { dot: [true] }, marks: { dot: [7] } }); assert(key.includes('nobody showed it')); assert(!key.some(k => /garden|animals/.test(k))); });
