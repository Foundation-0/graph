// Every room says what it asks and why it is so: briefly, plainly, and none is forgotten.
import { any } from './nopage.js'; // rooms are drawn on a canvas, but reading what they say needs none
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { NOTES } from '../js/notes.js';
import { PAR } from '../js/par.js';
import { isDeep } from '../js/deep/index.js';
import { BEDS } from '../js/garden/index.js';
import { CREW } from '../js/company/index.js';
import { Stage } from '../js/stage.js';

const all = Object.entries(NOTES).flatMap(([id, L]) => L.map(([todo, why], i) => ({ at: `${id}-${i + 1}`, todo, why }))), words = s => s.split(/\s+/).length;

test('no room is without a note, and no note without a room', () => {
  for (const [id, L] of Object.entries(PAR)) assert.equal(NOTES[id]?.length, L.length, id);
  const rooms = f => readFileSync(new URL(`../js/duet/${f}.js`, import.meta.url), 'utf8'); assert.ok(rooms('together').includes("id: 'together'") && NOTES.together.length === 7); assert.ok(rooms('against').includes('[untangle, shore, cutting, ice]') && NOTES.against.length === 4);
  assert.deepEqual(Object.keys(NOTES).filter(id => !PAR[id]).sort(), ['against', 'together', ...BEDS.map(b => b.id), ...CREW.map(a => a.id)].sort()); // nobody counts touches in the garden, or while playing with an animal
});
// The third part of a note is a few words that only its room says. Files do not always list rooms in the order in which they were written, and a note must not end up next door.
const tied = (id, says) => { assert.equal(says.length, NOTES[id].length, id); NOTES[id].forEach(([,, own], i) => { assert.ok(own?.length > 4, `${id}-${i + 1}: which room is it?`); assert.deepEqual(says.flatMap((s, k) => s.includes(own) ? [k + 1] : []), [i + 1], `${id}: the note on place ${i + 1} belongs to the room that says “${own}”`); }); };
test('every note belongs to the room it stands in', async () => { for (const id of Object.keys(PAR)) tied(id, (await import(`../js/${isDeep(id) ? 'deep' : 'worlds'}/${id}.js`)).default.rooms.map(String)); for (const [dir, L] of [['garden', BEDS], ['company', CREW]]) for (const { id } of L) tied(id, (await import(`../js/${dir}/${id}.js`)).default.rooms.map(String)); });
// Rooms for two are often built by the same function, so their source tells nothing. They are opened instead, and what they say in the first seconds is written down.
test('the same for every room for two', async () => {
  for (const id of ['together', 'against']) { const { default: w } = await import(`../js/duet/${id}.js`);
    tied(id, w.rooms.map(open => { const said = [], soon = [], own = { say: s => said.push(s), after: (_, f) => soon.push(f), pal: w.pal, tall: false, two: true, hand: 0, t: 0, s: 1, seed: 0, hw: 600, hh: 340, place: (u, v) => ({ x: u * 540, y: v * 282 }), inside: p => p, newStage(o) { return this.stage = new Stage(this, o); } }; open(new Proxy(own, { get: (o, k) => k in o ? o[k] : any })); for (const f of soon) f(); return said.join('\n'); })); }
});
test('numbers in a task are the numbers of the room', async () => {
  const { NETS, WISH, BITS, solve } = await import('../js/worlds/rivers.js'), N = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], [a, b, c, d, e] = NOTES.rivers.map(n => n.join(' ')), most = k => solve(NETS[k].P.length, NETS[k].E).value, v = k => N[most(k)];
  assert.ok(a.includes(`${v('one')} stripes`)); assert.ok(b.includes(`${v('two')} stripes`)); assert.ok(c.includes(`${v('three')} lanes`)); assert.ok(d.includes(`only ${v('four')} lanes`) && d.includes(`${N[most('four') + 1]} stripes`)); assert.ok(e.includes(`${N[WISH]} stripes`) && e.includes(`${N[BITS]} bits`));
});
test('the bell is mentioned once: the card says it by itself', () => { for (const { at, todo } of all) assert.doesNotMatch(todo, /\bbell\b/, at); });
test('what to do fits on the speech line, and why stays short', () => {
  for (const { at, todo, why } of all) { assert.ok(todo.length <= 72 && words(todo) <= 15, `${at}: ${todo}`); assert.ok(why.length <= 260 && words(why) <= 54, `${at}: ${why.length}, ${words(why)} words`); assert.ok(why.split(/[.?!:](?:\s|$)/).every(s => words(s) <= 26), `${at}: a sentence is too long`); }
});
test('they speak like the rest of the game', () => {
  for (const { at, todo, why } of all) for (const s of [todo, why]) { assert.equal(s, s.toLowerCase(), at); assert.match(s, /[.?]$/, at); assert.doesNotMatch(s, /!|\s{2}|—|'/, at); }
  for (const { at, todo } of all) assert.doesNotMatch(todo, /impossible|cannot|never be done/, `${at} gives it away`);
});
