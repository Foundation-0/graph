// Somebody who does only what the pointing hand shows. No screen: the room, a finger, and a clock that is turned by hand.
import { any } from './nopage.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage } from '../js/stage.js';
import { coin } from '../js/deep/forever-coin.js';
import rivers from '../js/worlds/rivers.js';
import { tide } from '../js/deep/drum-tide.js';

function open(room) {
  let soon = []; const own = { t: 0, s: 1, speed: 1, tall: false, hw: 600, hh: 340, pal: { hues: ['#f00'] }, won: 0, say() {}, win() { own.won++; }, place: (u, v) => ({ x: u * 540, y: v * 282 }), after: (sec, f) => soon.push({ at: own.t + sec, f }), newStage: o => own.stage = new Stage(g, o) }, g = new Proxy(own, { get: (o, k) => k in o ? o[k] : any }), L = room(g);
  return { g, L, wait(sec, enough = () => false) { for (const end = g.t + sec; g.t < end && !enough();) { own.t += 1 / 60; const due = soon.filter(j => j.at <= g.t); soon = soon.filter(j => j.at > g.t); for (const j of due) j.f(); L.update(1 / 60); } } };
}

test('eight wishes: the hand holds the coin, and whoever does the same finds somebody', () => { // one in 256 fits, and a tap is only one try
  const { L, wait } = open(coin); Object.assign(L.st, { step: 3, W: [...Array(8).keys()].map(h => [h, h % 2 > 0]) }); const [h] = L.hint(); assert.equal(h.hold, true);
  L.down(h.from); wait(20, () => L.st.found >= 0); assert(L.st.found >= 0);
});
test('rivers, the saw: after the last cut the hand has nothing left to show, and the room is won', () => {
  const { g, L, wait } = open(rivers.rooms[2]); wait(1); let cuts = 0; for (let h; (h = L.hint()).length; cuts++) { assert(cuts < 9, 'it goes round in circles'); L.down(h[0].from); L.up(h[0].from); }
  assert(cuts > 1); assert.equal(g.won, 0, 'it was asked in the second before the bell'); wait(1.5); assert.equal(g.won, 1);
});
test('the drum: wrong lines grow back, whoever goes on guessing is shown where to look, and three right ones win', () => {
  const { g, L, wait } = open(tide), said = []; g.say = s => said.push(s); g.sound = any; wait(.1); const all = L.live().length, cut = e => { const p = L.middle(e)(); L.st.aim = null; assert.equal(L.pick(p), e); L.down(p); L.up(p); }, dull = () => L.live().filter(e => !L.torn().includes(e) && L.pick(L.middle(e)()) === e);
  for (let k = 1; k <= 6; k++) { cut(dull()[k]); assert.equal(L.live().length, all - 1); if (k % 3) assert.match(said.at(-1), /strike a dot first|same colour/); else assert.match(said.at(-1), new RegExp(`^${all} lines, .*who moves together`)); wait(1.5); assert.equal(L.live().length, all, 'it is back'); assert.equal(L.st.cuts, 0); if (k % 3 === 0) assert(L.st.pure > .95 && L.st.loud > .3, 'the slowest song, and nothing else'); }
  for (let k = 0; k < 3; k++) { cut(L.torn()[0]); wait(.5); } wait(3); assert.equal(g.won, 1);
});
