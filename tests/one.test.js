// One finger, and a page that takes it away again: the real listeners of js/game.js on a canvas that only remembers who listens.
import { any } from './nopage.js';
import test from 'node:test';
import assert from 'node:assert/strict';
const heard = {}, on = (type, f) => { (heard[type] ??= []).push(f); }, canvas = { addEventListener: on, getContext: () => any, setPointerCapture() {}, focus() {}, getBoundingClientRect: () => ({ x: 0, y: 0, width: 800, height: 700 }) };
globalThis.document = new Proxy({}, { get: (_, k) => k === 'getElementById' ? id => id === 'c' ? canvas : any : any }); Object.assign(globalThis, { addEventListener: on, requestAnimationFrame() {}, innerWidth: 800, innerHeight: 700, devicePixelRatio: 1 });
const { g, start } = await import('../js/game.js'), two = await import('../js/two.js'), why = await import('../js/why.js');

let S, ups; const scene = { enter() {}, draw() {}, resize() {}, down: p => S.down(p), move: p => S.move(p), up: p => { ups++; S.up(p); }, key: () => false }; start(() => { g.scene = scene; }); g.unit = e => ({ x: e.x, y: e.y });
const send = (type, x, y, more) => { for (const f of heard[type]) f({ pointerId: 1, pointerType: 'mouse', button: 0, x, y, preventDefault() {}, ...more }); };
function hold() { Object.assign(g, { two: false, veil: null, layer: null, scene, hw: 400, hh: 340, pal: { hues: ['#f00'] } }); ups = 0; S = g.newStage({ physics: 'free' }); const n = S.node({ x: -200, y: 0 }); why.enter({ id: 'tangle', name: 'tangle' }, 0); send('pointerdown', -200, 0); send('pointermove', -140, 60); assert.equal(n.held, true); return n; }
const free = n => assert.deepEqual([!!S.press, n.held, ups], [false, false, 1], 'put down, once');

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) test(`${type}: what was held is put down, with the card open or not`, () => {
  for (const reads of [false, true]) { const n = hold(); if (reads) { why.open(); assert(g.layer?.still); } send(type, -140, 60); send('lostpointercapture', -140, 60); /* a browser says that after every touch */ free(n); assert.equal(!!g.layer?.still, reads, 'the card stays as it was'); why.close(); }
});
test('while a word is caught, a finger that is taken away counts for nothing', () => { hold(); let caught = 0; g.layer = { up: () => caught++ }; send('pointercancel', -140, 60); assert.deepEqual([caught, ups], [0, 0]); g.layer = null; });
test('with two people, the arrows are a hand, but not while a slider has them', () => {
  hold(); send('pointerup', -140, 60); two.start(true); scene.hands = true; const key = target => { let kept = false; for (const f of heard.keydown) f({ key: 'ArrowRight', target, preventDefault() { kept = true; } }); for (const f of heard.keyup) f({ key: 'ArrowRight' }); return kept; };
  assert.equal(key({ closest: () => null }), true); assert.equal(two.H[1].kind, 'keys'); assert.equal(key({ closest: q => q === 'input' }), false); two.start(false);
});
