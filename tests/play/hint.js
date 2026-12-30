// The pointing hand waits: three tries of your own first, and three more after every time it helped.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';

async function wait(width, height) {
  const p = await open('#tangle-2', { width, height, touch: width < 500 }), size = `${width}x${height}`, shot = n => p.shot(`hint-${width}-${n}`);
  const press = () => p.page.click('#b-hint', { force: true }), state = () => p.eval(() => ({ wait: dot.world.wait, dots: +document.getElementById('b-hint').dataset.wait, off: document.getElementById('b-hint').getAttribute('aria-disabled'), ghost: !!dot.g.ghostly, help: dot.world.help })), said = () => p.eval(() => document.getElementById('say').textContent);
  const up = () => p.until(() => dot.g.stage?.nodes.length > 2); const lift = i => p.tap((i, S) => S.nodes[i], i), shut3 = { wait: 3, dots: 3, off: 'true' };
  try {
    await p.wait(700); await p.eval(() => dot.g.ghost(null)); const line = await said(); await shot('a'); assert.deepEqual(await state(), { ...shut3, ghost: false, help: false });
    for (let k = 0; k < 6; k++) await press(); assert.deepEqual(await state(), { ...shut3, ghost: false, help: false }, 'pressing it is not trying'); assert.equal(await said(), 'three tries of your own first.'); await shot('b'); await p.until(l => document.getElementById('say').textContent === l, line);
    for (const [x, y] of [[.5, .97], [.02, .5], [.98, .6]]) await p.page.mouse.click(width * x, height * y); assert.equal((await state()).wait, 3, 'bare ground is not a try'); for (let i = 0; i < 5; i++) await lift(0); assert.equal((await state()).wait, 2, 'drumming on one dot is one try'); await lift(1); assert.equal((await state()).wait, 1); await shot('c'); await press(); assert.equal(await said(), 'one more try of your own first.'); assert.equal((await state()).ghost, false);
    await p.page.click('#b-again', { force: true }); await p.wait(200); assert.equal((await state()).wait, 1, 'beginning again forgets nothing'); await p.eval(() => dot.g.ghost(null));
    await lift(2); assert.deepEqual(await state(), { wait: 0, dots: 0, off: 'false', ghost: false, help: false }); await p.wait(250); const three = () => p.eval(() => [...document.querySelectorAll('#b-hint i')].map(i => { const c = getComputedStyle(i); return [c.backgroundColor, +c.opacity]; })); { const L = await three(); assert.equal(new Set(L.map(x => x[0])).size, 1, 'the third one is full, too'); assert(L.every(x => x[1] === 1)); } await shot('d'); await p.wait(900); assert((await three()).every(x => x[1] === 0), 'and then they are gone'); await press(); assert.deepEqual(await state(), { ...shut3, ghost: true, help: true }); await shot('e');
    await press(); assert.deepEqual(await state(), { ...shut3, ghost: true, help: true }, 'one at a time, and what it showed stays'); for (let i = 0; i < 3; i++) await lift(i); assert.equal((await state()).wait, 0, 'three more, and it helps again'); await press(); assert.equal((await state()).ghost, true); assert.equal((await state()).wait, 3);
    await p.eval(() => { dot.g.save.open = true; dot.world.room(3); }); assert.equal((await state()).wait, 3, 'a new room, three new tries'); await up(); for (let i = 0; i < 2; i++) await lift(i); await p.eval(() => dot.world.room(1)); assert.equal((await state()).wait, 3, 'going away and coming back is not trying');
    await up(); for (let i = 0; i < 3; i++) { await p.page.keyboard.press('ArrowRight'); await p.page.keyboard.press('Enter'); await p.wait(1100); /* up and down again at once would be one try, like dragging */ } assert.equal((await state()).wait, 0, 'trying with the keyboard is trying'); await p.eval(() => dot.g.win({})); assert.equal((await state()).wait, 0);
    if (p.errors.length) throw Error(p.errors.join('\n')); console.log('ok   hint', size);
  } catch (e) { process.exitCode = 1; console.log('FAIL hint', size, '\n     ', e.stack.split('\n').filter(l => !/node_modules/.test(l)).slice(0, 6).join('\n      '), p.errors.slice(0, 2).join('\n')); await shot('FAIL'); }
  await p.close();
}
for (const s of [[1280, 800], [390, 844]]) await wait(...s);
await shut();
