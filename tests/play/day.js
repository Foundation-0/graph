// The page of the day: one of every kind, played to the best answer by following the hand, on both screens.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';
import { KINDS, draft } from '../../js/day-maths.js';

const dates = KINDS.map(k => Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2027, 0, 4 + i)).toISOString().slice(0, 10)).find(d => draft(d).kind === k));
async function one(date, width, height) {
  const kind = draft(date).kind, p = await open('#map', { width, height, speed: 2.5 }), tag = `day ${kind} ${width}x${height}`, step = async () => p.eval(async () => { const h = dot.world.level.hint(), q = typeof h[0].from === 'function' ? h[0].from() : h[0].from; return q.i ?? -1; });
  try {
    await p.eval(d => { dot.day.date = d; dot.g.go(dot.day); }, date); await p.until(() => dot.g.scene === dot.world && dot.world.w.id === 'day'); await p.wait(500); await p.shot(`day-${kind}-${width}-a`);
    await p.bell(); await p.until(() => !dot.world.ringing); assert.equal(await p.eval(() => dot.world.won), false, 'an empty claim is refused');
    for (let k = 0; k < 40; k++) { const i = await step(); if (i < 0) break; await p.tap((i, S) => S.nodes[i], i); await p.wait(kind === 'walk' ? 320 : 40); if (k === 2) await p.shot(`day-${kind}-${width}-m`); }
    await p.bell(); await p.won(); await p.wait(900); await p.shot(`day-${kind}-${width}-b`); await p.until(() => dot.g.save.days.length === 1); await p.next(); await p.until(() => dot.g.scene === dot.map); assert.notEqual(await p.eval(() => dot.g.save.at), 'day'); assert.deepEqual(p.errors, []); console.log('ok  ', tag);
  } catch (e) { process.exitCode = 1; console.log('FAIL', tag, '\n     ', e.message.split('\n').slice(0, 4).join('\n      '), p.errors.slice(0, 2).join('\n')); await p.shot(`day-${kind}-${width}-FAIL`); } await p.close();
}
// One page, two tries: first right at once but with help, then alone but not at once. The page remembers all three drops, like the row of drops under it.
async function twice(width, height) {
  const date = dates[KINDS.indexOf('lamps')], p = await open('#map', { width, height, speed: 2.5 }), tag = `day twice ${width}x${height}`;
  const enter = async () => { await p.eval(d => { dot.day.date = d; dot.g.go(dot.day); }, date); await p.until(() => dot.g.scene === dot.world && dot.world.w.id === 'day'); await p.wait(400); }, kept = () => p.eval(() => dot.g.save.days.join()), full = () => p.page.locator('#pips .full').count();
  const solve = async () => { for (let k = 0; k < 40; k++) { const i = await p.eval(() => { const [h] = dot.world.level.hint(), q = typeof h.from === 'function' ? h.from() : h.from; return q.i ?? -1; }); if (i < 0) break; await p.tap((i, S) => S.nodes[i], i); await p.wait(40); } await p.bell(); await p.won(); };
  try {
    await enter(); for (const i of [0, 1, 0, 1]) await p.tap((i, S) => S.nodes[i], i); /* the hand waits for three tries. To and fro, because drumming on one spot (less than 40 units, js/world.js) is a single try */ await p.page.click('#b-hint'); assert.equal(await p.eval(() => dot.world.help), true); await solve(); assert.equal(await kept(), `${date}:2`); assert.equal(await full(), 0); await p.wait(700);
    await p.page.click('#b-again'); await p.until(() => !dot.world.won); await p.wait(300); for (let i = 0, n = await p.eval(() => dot.g.stage.nodes.length); i < n; i++) await p.tap((i, S) => S.nodes[i], i); await p.bell(); await p.until(() => !dot.world.ringing); assert.equal(await p.eval(() => dot.world.won), false, 'every lamp is too many');
    await solve(); assert.equal(await p.eval(() => dot.world.help), false); assert.equal(await kept(), `${date}:3`); assert.equal(await full(), 1); await p.wait(700); await p.shot(`day-twice-${width}`); await p.next(); await p.until(() => dot.g.scene === dot.map); await p.until(() => dot.g.save.stickers.includes('perfect'));
    await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot?.g.scene); assert.equal(await kept(), `${date}:3`); assert(await p.eval(() => dot.g.save.stickers.includes('perfect'))); await enter(); assert.equal(await full(), 1); assert.deepEqual(p.errors, []); console.log('ok  ', tag);
  } catch (e) { process.exitCode = 1; console.log('FAIL', tag, '\n     ', e.message.split('\n').slice(0, 4).join('\n      '), p.errors.slice(0, 2).join('\n')); await p.shot(`day-twice-${width}-FAIL`); } await p.close();
}
const todo = [...dates.flatMap(d => [[one, d, 1280, 800], [one, d, 390, 844]]), [twice, 1280, 800], [twice, 390, 844]]; await Promise.all([0, 1].map(async () => { while (todo.length) { const [f, ...a] = todo.shift(); await f(...a); } })); await shut();
