// What the pointing hand does when there is nothing to point at any more. The real rooms, with a finger and a clock that is turned by hand.
import { enter, finger, g, run, world } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import night from '../js/worlds/crowds.js';
import { reveal } from '../js/world.js';
const crowds = { ...night, id: 'crowds', name: 'crowds' };

test('a cloud that is only tapped shows how long a finger can stay, until the room is won', async () => {
  const cloud = crowds.rooms.findIndex(r => /200 sleepers/.test(r)); assert(cloud >= 0); await enter(crowds, cloud); await run(1); g.ghost(null); finger.tap({ x: 0, y: 0 }); await run(1.3); assert(g.ghostly, 'press, and keep holding');
  g.ghost(null); world.win({ say: 'about half as many lines as dots. every time.', words: ['giant'] }); await run(1); finger.tap({ x: 0, y: 0 }); await run(.7); assert.equal(typeof world.next, 'function'); world.next(); await run(1.5); assert(g.layer, 'the word is there'); assert.equal(g.ghostly, null, 'and no hand lies on it');
});
test('a hand that was pointing somewhere is gone when a card comes', async () => { await enter(crowds, 0); reveal(crowds, { ...crowds.words[0] }, () => {}); g.ghost([{ from: { x: 0, y: 0 } }]); await run(1, () => g.layer); assert(g.layer); assert.equal(g.ghostly, null); });
