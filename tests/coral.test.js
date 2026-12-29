// The dial of the coral room (nobody knows, 4), with only as much of the game around it as it needs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { coral } from '../js/deep/nobody-coral.js';

const no = () => {}, sound = new Proxy({}, { get: () => no });
function sit() {
  let said = ''; const g = { tall: false, hw: 640, hh: 400, t: 0, sound, say: s => { said = s || said; }, ghost: no, after: no, win: no, wait: () => new Promise(no), tween: (o, to) => { Object.assign(o, to); return Promise.resolve(); } }, room = coral(g);
  const type = (...K) => K.forEach(k => room.key(k)), go = () => { room.key('Enter'); for (let i = 0; i < 900 && !room.idle(); i++) room.update(.05); assert(room.idle(), 'it got home'); return said; };
  return { room, type, go };
}
test('noughts in front fall off, and the dial still turns', () => {
  const s = sit(); s.type('0', '0', '0'); assert.match(s.go(), /^nought/); s.type('ArrowUp'); assert.match(s.go(), /^one is home/); s.type('ArrowUp'); assert.match(s.go(), /^home\. 1 step\./);
});
test('the chosen digit stays chosen when the noughts before it fall off', () => {
  const s = sit(); s.type('0', '0', '1', '6', 'ArrowLeft'); assert.match(s.go(), /^home\. 4 steps/); s.type('ArrowUp'); assert.match(s.go(), /^home\. 10 steps/, '26, not 17');
});
test('when the room puts 11 there, the dial still turns', () => {
  const s = sit(); s.go(); s.type(...'12345'); assert.match(s.go(), /now try 27/); s.type('ArrowUp'); assert.match(s.go(), /^home\. 9 steps/, '12');
});
test('when the die throws a shorter number, the dial still turns', () => {
  const s = sit(), { die } = (s.type(...'123456789012345678901234'), s.room.spots()); s.room.down(die); s.room.up(die); s.type('ArrowUp'); assert.match(s.go(), /^home\. \d+ steps?/);
});
test('a finger on a digit that falls off turns nothing', () => {
  const s = sit(), y = -400 * .48; s.type('0', '0', '0'); s.room.down({ x: -240, y }); s.type('Enter'); s.room.move({ x: -240, y: y - 200 }); s.room.up({ x: -240, y: y - 200 }); assert.match(s.go(), /^nought/);
});
test('any keys in any order leave a number on the dial', () => {
  const K = ['0', '0', '7', 'Enter', 'Backspace', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']; let z = 7; const s = sit(); for (let i = 0; i < 4000; i++) { z = z * 48271 % 2147483647; s.type(K[z % K.length]); if (i % 3 === 0) s.room.update(3); } assert.match(s.go(), /\w/);
});
