// The whole walk, front door to finale, with a real pointer. Rooms other than the first are waved through; everything between them is not.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';

const scene = (p, name) => p.until(n => dot.g.scene === (n === 'title' ? dot.g.scene : dot[n]) && !dot.g.veil, name);
const room = (p, w, i) => p.until(([w, i]) => dot.g.scene === dot.world && dot.world.w.id === w && dot.world.i === i && !dot.g.layer && !dot.g.veil, [w, i]);
const word = async (p, id) => { await p.until(() => dot.g.layer && !dot.g.veil); await p.wait(200); assert(await p.eval(id => dot.g.save.words.includes(id), id), `${id} is kept`); await p.next(); };
const world = (p, id) => p.tap(id => dot.map.N.find(n => n.a.id === id), id);
const solve = p => p.eval(() => dot.world.win({ say: 'yes.' }));

async function journey(width, height) {
  const p = await open('', { width, height, speed: 2.5 }), size = `${width}x${height}`, shot = n => p.shot(`journey-${width}-${n}`);
  try {
    await p.page.waitForSelector('#b-next.door:not([hidden])'); await shot('a-title'); await p.next();
    // room one, by hand
    await room(p, 'dot', 0); for (let i = 0; i < 3; i++) { await p.drag((i, S) => S.nodes[0], (i, S) => ({ x: S.nodes[0].x + Math.cos(i * 2) * 220, y: S.nodes[0].y + Math.sin(i * 2) * 200 }), i); await p.wait(250); }
    await p.won(); await p.next(); await p.until(() => dot.g.layer && !dot.g.veil); await shot('b-word'); await word(p, 'graph'); await room(p, 'dot', 1);
    // away after one room: nobody has woken. A second room wakes the neighbours, and the browser's Back button is a way home too
    await p.page.click('#b-map'); await scene(p, 'map'); await world(p, 'hands'); await p.wait(200); assert.equal(await p.eval(() => dot.g.scene === dot.map && !dot.map.leg && !!dot.map.way), true, 'a sleeper stays asleep and shows the way');
    await world(p, 'dot'); await room(p, 'dot', 1); await solve(p); await p.wait(500); await p.page.goBack(); await scene(p, 'map'); await p.until(() => dot.map.awake.size === 5); await shot('c-map');
    // to the end of world one, and its present
    await world(p, 'dot'); for (const i of [2, 3]) { await room(p, 'dot', i); await solve(p); await p.next(); } await p.until(() => dot.g.layer && !dot.g.veil); await p.wait(700); await shot('d-present'); await p.next(); await scene(p, 'map'); assert.equal(await p.eval(() => dot.g.gifts.length), 1);
    // walk to a neighbour, reload half-way, the cabinet
    await world(p, 'ripples'); await room(p, 'ripples', 0); await solve(p); await p.next(); await room(p, 'ripples', 1); await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot?.g.scene); await p.eval(() => { dot.g.speed = 2.5; }); await room(p, 'ripples', 1);
    await p.page.click('#b-map'); await scene(p, 'map'); await p.page.click('#b-words'); await p.page.click('#words .all button:not(:disabled)'); await p.until(() => dot.g.layer && !dot.g.veil); await p.next(); await p.page.waitForSelector('#words:not([hidden])'); await p.page.click('#w-close');
    // every world but one room, the long way round to every present; then that room
    await p.eval(async () => { const { finish } = await import('/js/save.js'); for (const w of Object.values(dot.worlds)) !w.deep && w.rooms?.forEach((_, i) => { if (w.id !== 'sixes' || i < w.rooms.length - 1) finish(w.id, i); }); dot.g.go(dot.map, 'ripples'); });
    await p.until(() => dot.map.awake.size === dot.map.N.length); await world(p, 'sixes'); await p.until(() => dot.g.scene === dot.world && dot.world.w.id === 'sixes' && !dot.g.veil, null); await solve(p); await p.next(); await p.until(() => dot.g.layer && !dot.g.veil); await p.wait(900); await shot('e-present'); await p.next(); await scene(p, 'map'); await shot('f-map');
    // the finale comes by itself, ends with the first gesture of the game, and goes home
    await scene(p, 'finale'); await p.eval(() => { dot.g.speed = 5; }); await p.until(() => dot.finale.z > .3); await shot('g-finale'); await p.until(() => dot.finale.S, null, 30000); await p.wait(300); await shot('h-alone');
    await p.drag((_, S) => S.nodes[0], (_, S) => ({ x: S.nodes[0].x + 150, y: S.nodes[0].y + 130 })); await p.until(() => dot.finale.pulled); await p.page.waitForSelector('#b-next:not([hidden])', { timeout: 30000 }); await shot('i-crowd'); await p.next(); await scene(p, 'map');
    await p.page.click('#b-end', { force: true }); await scene(p, 'finale'); await p.page.keyboard.press('Escape'); await scene(p, 'map');
    assert.deepEqual(p.errors, []); console.log('ok   journey', size);
  } catch (e) { process.exitCode = 1; console.log('FAIL journey', size, '\n     ', e.stack.split('\n').filter(l => !/node_modules/.test(l)).slice(0, 7).join('\n      '), p.errors.slice(0, 2).join('\n')); await shot('FAIL'); }
  await p.close();
}
for (const s of [[1280, 800], [390, 844]]) await journey(...s);
await shut();
