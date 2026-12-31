// Two hands and a card: the real hands, the real board and the real question mark, without a screen.
import './nopage.js';
import test from 'node:test';
import assert from 'node:assert/strict';
const { g } = await import('../js/game.js'), two = await import('../js/two.js'), why = await import('../js/why.js');

const at = (x, y, id) => ({ pointerId: id, pointerType: 'touch', x, y }), ups = [];
function room(both) { // two dots, pink's on the left and blue's on the right
  Object.assign(g, { two: true, layer: null, veil: null, unit: e => ({ x: e.x, y: e.y }), hw: 400, hh: 340, pal: { hues: ['#f00'] }, t: 0 }); why.close(); two.start(true); g.turn++; ups.length = 0; const S = g.newStage({ physics: 'free' }), N = [-200, 200].map(x => S.node({ x, y: 0 })); S.on.drop = n => ups.push(N.indexOf(n));
  g.scene = { both, down: p => S.down(p), move: p => S.move(p), up: p => S.up(p) }; why.enter({ id: 'tangle', name: 'tangle' }, 0); return { S, N, held: () => S.hands.map(h => !!h.press) };
}
const drag = (x, id) => { two.down(at(x, 0, id)); two.move(at(x, 60, id), { x, y: 60 }); };

for (const both of [true, false]) test(`a finger that lets go while the card is open has let go (${both ? 'both at once' : 'in turn'})`, () => {
  const { S, N, held } = room(both); drag(-200, 1); assert.deepEqual([held(), N[0].held], [[true, false], true]); why.open(); assert(g.layer?.still); two.up(at(-200, 60, 1)); assert.deepEqual([held(), N[0].held, ups], [[false, false], false, [0]]); assert(g.layer?.still, 'and the card stays open');
  why.close(); assert.equal(g.layer, null); two.down(at(N[0].x, N[0].y, 2)); two.down(at(200, 0, 3)); assert.equal(S.hands.some(h => h.press?.n === N[0]), true, 'anybody can pick that dot up again'); two.up(at(N[0].x, N[0].y, 2)); two.up(at(200, 0, 3));
});
test('the other hand can take what was put down behind the card', () => { // pink carries it over to blue's side
  const { S, N } = room(true); two.down(at(-200, 0, 1)); two.move(at(120, 150, 1), { x: 120, y: 150 }); why.open(); two.up(at(120, 150, 1)); why.close(); two.down(at(N[0].x, N[0].y, 5)); assert.equal(S.hands[1].press?.n, N[0]);
});
test('whoever holds on while the card is open still has it afterwards', () => {
  const { N, held } = room(true); drag(-200, 1); drag(200, 2); why.open(); two.up(at(200, 60, 2)); assert.deepEqual([held(), ups], [[true, false], [1]]); why.close(); two.move(at(-150, 90, 1), { x: -150, y: 90 }); assert.deepEqual([held(), N[0].held], [[true, false], true]); two.up(at(-150, 90, 1)); assert.deepEqual([held(), ups], [[false, false], [1, 0]]);
});
test('a finger that is taken away while the card is open leaves nothing in the air', () => { const { N, held } = room(true); drag(-200, 1); why.open(); two.up(at(0, 0, 1), true); assert.deepEqual([held(), N[0].held], [[false, false], false]); why.close(); });
test('a hand that was waiting does not shut the card', () => { const { held } = room(false); drag(-200, 1); two.down(at(200, 0, 2)); assert(two.H[1].wait); why.open(); two.up(at(-200, 60, 1)); assert(g.layer?.still); assert.deepEqual(held(), [false, false]); two.up(at(200, 0, 2)); why.close(); two.down(at(200, 0, 2)); assert.deepEqual(held(), [false, true]); });
