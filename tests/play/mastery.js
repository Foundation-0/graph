// Steady, smooth, swift, with a real pointer: a room is solved badly, then better, then as well as it can be, and the map, the album and a reload all agree.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';

const KEY = 'a-dot-went-for-a-walk';
async function mastery(width, height) {
  const p = await open('#map', { width, height, speed: 2.5 }), size = `${width}x${height}`, shot = n => p.shot(`mastery-${width}-${n}`), text = s => p.eval(s => { const e = document.querySelector(s); return e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed' ? null : e.textContent; }, s);
  const inside = s => p.eval(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }), s);
  // A room is played with a number of idle touches on bare ground, and then waved through: here it is only the counting that matters. (That every room can be done swiftly is what tools/par.js measures.)
  const walk = async (id, i, n) => { await p.eval(([id, i]) => { location.hash = `#${id}-${i + 1}`; }, [id, i]); await p.until(([id, i]) => dot.g.scene === dot.world && dot.world.w.id === id && dot.world.i === i && !dot.world.won && !dot.g.veil, [id, i]); await p.wait(120); for (let k = 0; k < n; k++) await p.eval(() => dot.world.touch()); };
  const win = async () => { await p.eval(() => dot.world.win({ say: 'yes.' })); await p.page.waitForSelector('#tally:not([hidden])', { timeout: 30000 }); await p.wait(500); };
  try {
    const { par, wide } = await p.eval(async () => { const m = await import('/js/mastery.js'); return { par: m.swift('hands', 0), wide: m.smooth(m.swift('hands', 0)) }; });
    // the first time nobody says that anybody counts
    await walk('hands', 0, wide + 3); assert.equal(await text('#pace'), null, 'no numbers the first time'); await win(); assert.match(await text('#tally'), new RegExp(`steady \\+1by yourself${wide + 3} touches\\. smooth is ${wide}$`)); assert(await inside('#tally span')); await shot('a-steady');
    // and again: now one can see how it is going
    await p.page.click('#b-again'); await p.until(() => !dot.world.won); assert.equal(await text('#pace'), `0 / ${par}`); assert.equal(await p.eval(() => document.querySelector('#tally').hidden), true);
    for (let k = 0; k < par + 1; k++) await p.eval(() => dot.world.touch()); assert.equal(await text('#pace'), `${par + 1} / ${wide}`); assert(await inside('#pace')); await shot('b-pace'); await win(); assert.equal(await text('#pace'), null); assert.match(await text('#tally'), new RegExp(`smooth \\+1by yourself${par + 1} touches\\. swift is ${par}$`)); await shot('c-smooth');
    await walk('hands', 1, 0); await walk('hands', 0, par); assert.equal(await text('#pace'), `${par} / ${par}`); await win(); assert.match(await text('#tally'), new RegExp(`^swift \\+1by yourself${par} touches$`)); await shot('d-swift');
    // a worse walk takes nothing away
    await walk('hands', 1, 0); await walk('hands', 0, wide + 5); assert.equal(await text('#pace'), `${wide + 5}`); await win(); assert.match(await text('#tally'), new RegExp(`^steady this timeby yourself${wide + 5} touches\\. your best is ${par}$`)); assert.equal(await p.eval(async () => (await import('/js/mastery.js')).points(dot.g.save, 'hands')), 3);
    // the rest of the world, swiftly, by the way a real pointer would touch the ground: the last one says that it is known by heart
    for (const i of [1, 2, 3, 4]) { await walk('hands', i, 1); await win(); assert.match(await text('#tally'), /^swift \+3/); assert.equal(/you know hands by heart/.test(await text('#tally')), i === 4); } assert(await inside('#tally span')); await shot('e-heart');
    assert.deepEqual(await p.eval(() => [...document.querySelectorAll('#pips button')].map(b => b.className)), Array(5).fill('done swift'));
    // one more room in between, so that all three colours are on the map
    await walk('dot', 0, 1); await win(); await walk('dot', 1, 99); await win(); const d = await p.eval(async () => { const m = await import('/js/mastery.js'); return m.swift('dot', 2) + 1; }); await walk('dot', 2, d); await win(); await p.eval(() => { location.hash = '#map'; }); await p.until(() => dot.g.scene === dot.map && !dot.g.veil); await p.wait(1500); await shot('f-map'); assert.match(await p.eval(() => document.getElementById('list').textContent), /hands, 5 of 5 rooms, 15 of 15 points/);
    // the album has it in writing
    const look = async () => { await p.eval(async () => (await import('/js/album.js')).openAlbum('rooms')); await p.page.waitForSelector('#album.still'); await p.wait(400); const q = s => p.page.locator(`#album ${s}`).innerText(); assert.match(await q('.rooms > h2'), /21 points/); assert.match(await q('.ledger section:nth-child(2) h3'), /known by heart/); assert.match(await q('.ledger section:nth-child(1) h3'), /6 of 12/); return [await q('[data-key="dot-0"]'), await q('[data-key="dot-1"]'), await q('[data-key="dot-2"]')]; };
    const [a, b, c] = await look(); assert.match(a, /in 1$/); assert.match(b, /in 99\s+smooth \d+/); assert.match(c, /swift \d+/); assert.equal(await p.page.locator('#album [data-key="dot-1"] .medal path').count(), 1); assert.equal(await p.page.locator('#album [data-key="hands-4"] .medal path').count(), 3); await shot('g-rooms');
    // tomorrow, and for somebody who comes from before there were tiers
    await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.map); assert.deepEqual(await look(), [a, b, c]);
    await p.eval(([k]) => localStorage.setItem(k, JSON.stringify({ done: { dot: [true, true] }, marks: { dot: [7, 3] }, best: { dot: [4, 10] } })), [KEY]); await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.map); assert.equal(await p.eval(async () => (await import('/js/mastery.js')).all(dot.g.save)), 5);
    assert.deepEqual(p.errors, []); console.log('ok   mastery', size);
  } catch (e) { process.exitCode = 1; console.log('FAIL mastery', size, '\n     ', e.stack.split('\n').filter(l => !/node_modules/.test(l)).slice(0, 9).join('\n      '), p.errors.slice(0, 2).join('\n')); await shot('FAIL'); }
  await p.close();
}
const only = process.env.ROOM; await Promise.all([[1280, 800], [390, 844]].map((s, i) => (!only || +only === i + 1) && mastery(...s))); await shut();
