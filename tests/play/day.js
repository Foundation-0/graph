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
const todo = dates.flatMap(d => [[d, 1280, 800], [d, 390, 844]]); await Promise.all([0, 1].map(async () => { while (todo.length) await one(...todo.shift()); })); await shut();
