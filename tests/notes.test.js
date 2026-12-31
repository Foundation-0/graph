// Every room says what it asks and why it is so: briefly, plainly, and none is forgotten.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { NOTES } from '../js/notes.js';
import { PAR } from '../js/par.js';
import { isDeep } from '../js/deep/index.js';

const all = Object.entries(NOTES).flatMap(([id, L]) => L.map(([todo, why], i) => ({ at: `${id}-${i + 1}`, todo, why }))), words = s => s.split(/\s+/).length;

test('no room is without a note, and no note without a room', () => {
  for (const [id, L] of Object.entries(PAR)) assert.equal(NOTES[id]?.length, L.length, id);
  const rooms = f => readFileSync(new URL(`../js/duet/${f}.js`, import.meta.url), 'utf8'); assert.ok(rooms('together').includes("id: 'together'") && NOTES.together.length === 7); assert.ok(rooms('against').includes('[untangle, shore, cutting, ice]') && NOTES.against.length === 4);
  assert.deepEqual(Object.keys(NOTES).filter(id => !PAR[id]).sort(), ['against', 'together']);
});
// The third part of a note is a few words that only its room says. Files do not always list rooms in the order in which they were written, and a note must not end up next door.
test('every note belongs to the room it stands in', async () => {
  // rooms are drawn on a canvas, but reading what they say needs none: any page will do
  const any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : any, set: () => true, apply: () => any, construct: () => any }); const was = {};
  for (const [k, v] of Object.entries({ document: any, Path2D: any, ResizeObserver: any, matchMedia: () => any, addEventListener() {} })) if (!(k in globalThis)) { was[k] = 1; globalThis[k] = v; }
  try {
    for (const id of Object.keys(PAR)) { const { default: w } = await import(`../js/${isDeep(id) ? 'deep' : 'worlds'}/${id}.js`), says = w.rooms.map(String); assert.equal(says.length, NOTES[id].length, id); NOTES[id].forEach(([,, own], i) => { assert.ok(own?.length > 4, `${id}-${i + 1}: which room is it?`); assert.deepEqual(says.flatMap((s, k) => s.includes(own) ? [k + 1] : []), [i + 1], `${id}: the note on place ${i + 1} belongs to the room that says “${own}”`); }); }
  } finally { for (const k in was) delete globalThis[k]; }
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
