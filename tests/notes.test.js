// Every room says what it asks and why it is so: briefly, plainly, and none is forgotten.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { NOTES } from '../js/notes.js';
import { PAR } from '../js/par.js';

const all = Object.entries(NOTES).flatMap(([id, L]) => L.map(([todo, why], i) => ({ at: `${id}-${i + 1}`, todo, why }))), words = s => s.split(/\s+/).length;

test('no room is without a note, and no note without a room', () => {
  for (const [id, L] of Object.entries(PAR)) assert.equal(NOTES[id]?.length, L.length, id);
  const rooms = f => readFileSync(new URL(`../js/duet/${f}.js`, import.meta.url), 'utf8'); assert.ok(rooms('together').includes("id: 'together'") && NOTES.together.length === 7); assert.ok(rooms('against').includes('[untangle, shore, cutting, ice]') && NOTES.against.length === 4);
  assert.deepEqual(Object.keys(NOTES).filter(id => !PAR[id]).sort(), ['against', 'together']);
});
test('what to do fits on the speech line, and why stays short', () => {
  for (const { at, todo, why } of all) { assert.ok(todo.length <= 72 && words(todo) <= 15, `${at}: ${todo}`); assert.ok(why.length <= 260 && words(why) <= 54, `${at}: ${why.length}, ${words(why)} words`); assert.ok(why.split(/[.?!:](?:\s|$)/).every(s => words(s) <= 26), `${at}: a sentence is too long`); }
});
test('they speak like the rest of the game', () => {
  for (const { at, todo, why } of all) for (const s of [todo, why]) { assert.equal(s, s.toLowerCase(), at); assert.match(s, /[.?]$/, at); assert.doesNotMatch(s, /!|\s{2}|—|'/, at); }
  for (const { at, todo } of all) assert.doesNotMatch(todo, /impossible|cannot|never be done/, `${at} gives it away`);
});
