// Steady, smooth, swift, with a real pointer: a room is solved badly, then better, then as well as it can be, and the map, the album and a reload all agree.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';

const KEY = 'a-dot-went-for-a-walk';
async function mastery(width, height) {
  const touch = width < 500, p = await open('#map', { width, height, touch, speed: 2.5 }), size = `${width}x${height}`, shot = n => p.shot(`mastery-${width}-${n}`), text = s => p.eval(s => { const e = document.querySelector(s); return e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed' ? null : e.textContent; }, s);
  const inside = s => p.eval(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }), s);
  // A room is played with a number of idle touches on bare ground, with the real pointer (the mouse on the large page, a finger on the small one), and then waved through: here it is only the counting that matters. (That every room can be done swiftly is what tools/par.js measures.)
  // Bare ground is looked for inside the play area. Below it stands what the room says, and when it says something longer, ground that was bare is under the words, and a finger there opens the explanation.
  const bare = () => p.eval(() => { const F = dot.g.full; let best = null, far = 0; for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const q = { x: F.x + F.w * i / 16, y: F.y + F.h * j / 16 }, s = dot.g.pixel(q), d = Math.min(...dot.g.stage.nodes.map(n => Math.hypot(n.x - q.x, n.y - q.y))); if (Math.abs(q.y) < dot.g.hh && document.elementFromPoint(s.x, s.y)?.id === 'c' && d > far) { far = d; best = s; } } return best; });
  const poke = async n => { if (!n) return; const q = await bare(), was = await p.eval(() => dot.world.touches); for (let k = 0; k < n; k++) await p.page[touch ? 'touchscreen' : 'mouse'][touch ? 'tap' : 'click'](q.x, q.y); assert.equal(await p.eval(() => dot.world.touches), was + n, 'every touch counts once'); };
  const walk = async (id, i, n) => { await p.eval(([id, i]) => { location.hash = `#${id}-${i + 1}`; }, [id, i]); await p.until(([id, i]) => dot.g.scene === dot.world && dot.world.w.id === id && dot.world.i === i && !dot.world.won && !dot.g.veil, [id, i]); await p.wait(120); await poke(n); };
  const heard = () => p.eval(() => document.getElementById('heard').textContent);
  const win = async () => { await p.eval(() => dot.world.win({ say: 'yes.' })); await p.page.waitForSelector('#tally:not([hidden])', { timeout: 30000 }); await p.wait(500); };
  try {
    const { par, wide } = await p.eval(async () => { const m = await import('/js/mastery.js'); return { par: m.swift('hands', 0), wide: m.smooth(m.swift('hands', 0)) }; });
    // the first time nobody says that anybody counts
    await walk('hands', 0, wide + 3); assert.equal(await text('#pace'), null, 'no numbers the first time'); assert.equal(await heard(), ''); await win(); assert.match(await heard(), /^steady \+1, by yourself, /); assert.match(await text('#tally'), new RegExp(`steady \\+1by yourself${wide + 3} touches\\. smooth is ${wide}(a parcel for your home)?$`)); assert(await inside('#tally span')); await shot('a-steady');
    // and again: now one can see how it is going
    await p.page.click('#b-again'); await p.until(() => !dot.world.won); assert.equal(await text('#pace'), `0 / ${par}`); assert.equal(await p.eval(() => document.querySelector('#tally').hidden), true); assert.equal(await heard(), `swift: up to ${par} touches`);
    await poke(par); assert.equal(await heard(), `swift: up to ${par} touches`, 'nothing is said while nothing changes'); await poke(1); assert.equal(await heard(), `smooth: up to ${wide} touches`); assert.equal(await text('#pace'), `${par + 1} / ${wide}`); assert(await inside('#pace')); await shot('b-pace'); await win(); assert.equal(await text('#pace'), null); assert.match(await text('#tally'), new RegExp(`smooth \\+1by yourself${par + 1} touches\\. swift is ${par}(a parcel for your home)?$`)); await shot('c-smooth');
    await walk('hands', 1, 0); await walk('hands', 0, par); assert.equal(await text('#pace'), `${par} / ${par}`); await win(); assert.match(await text('#tally'), new RegExp(`^swift \\+1by yourself${par} touches(a parcel for your home)?$`)); await shot('d-swift');
    // a worse walk takes nothing away
    await walk('hands', 1, 0); await walk('hands', 0, wide + 5); assert.equal(await text('#pace'), `${wide + 5}`); await win(); assert.match(await text('#tally'), new RegExp(`^steady this timeby yourself${wide + 5} touches\\. your best is ${par}$`)); assert.equal(await p.eval(async () => (await import('/js/mastery.js')).points(dot.g.save, 'hands')), 3);
    // the rest of the world, swiftly: the last one says that it is known by heart
    for (const i of [1, 2, 3, 4]) { await walk('hands', i, 1); await win(); assert.match(await text('#tally'), /^swift \+3/); assert.equal(/you know hands by heart/.test(await text('#tally')), i === 4); } assert(await inside('#tally span')); await shot('e-heart');
    assert.deepEqual(await p.eval(() => [...document.querySelectorAll('#pips button')].map(b => b.className)), Array(5).fill('done swift'));
    // the bell, at once: nothing was touched, and nothing is better than that
    const ring = async n => { await walk('dot', 0, 0); await walk('arrows', 3, n); await p.bell(); await p.until(() => dot.world.won); await p.page.waitForSelector('#tally:not([hidden])', { timeout: 30000 }); await p.wait(500); return text('#tally'); };
    assert.equal(await ring(0), 'swift +3by yourself0 touches'); assert.match(await ring(30), /^steady this timeby yourself30 touches\. your best is 0$/); await shot('e2-bell'); await p.eval(() => { delete dot.g.save.done.arrows; delete dot.g.save.marks.arrows; delete dot.g.save.best.arrows; });
    // one more room in between, so that all three colours are on the map
    await walk('dot', 0, 1); await win(); await walk('dot', 1, 99); await win(); const d = await p.eval(async () => { const m = await import('/js/mastery.js'); return m.swift('dot', 2) + 1; }); await walk('dot', 2, d); await win(); await p.eval(() => { location.hash = '#map'; }); await p.until(() => dot.g.scene === dot.map && !dot.g.veil); await p.wait(1500); await shot('f-map'); assert.match(await p.eval(() => document.getElementById('list').textContent), /hands, 5 of 5 rooms, 15 of 15 points/);
    // the album has it in writing
    const look = async () => { await p.eval(async () => (await import('/js/album.js')).openAlbum('rooms')); await p.page.waitForSelector('#album.still'); await p.wait(400); const q = s => p.page.locator(`#album ${s}`).innerText(); assert.match(await q('.rooms > h2'), /21 points/); assert.match(await q('.ledger section:nth-child(2) h3'), /known by heart/); assert.match(await q('.ledger section:nth-child(1) h3'), /6 of 12/); return [await q('[data-key="dot-0"]'), await q('[data-key="dot-1"]'), await q('[data-key="dot-2"]')]; };
    const [a, b, c] = await look(); assert.match(a, /in 1$/); assert.match(b, /in 99\s+smooth \d+/); assert.match(c, /swift \d+/); assert.equal(await p.page.locator('#album [data-key="dot-1"] .medal path').count(), 1); assert.equal(await p.page.locator('#album [data-key="hands-4"] .medal path').count(), 3); await shot('g-rooms');
    // a world where nobody counts touches: rooms, and nothing about knowing it by heart
    await p.eval(async () => { (await import('/js/album.js')).closeAlbum(); }); await p.until(() => document.getElementById('album').hidden); await p.eval(async () => { const { PAR } = await import('/js/par.js'); globalThis.kept = PAR.hands; delete PAR.hands; await (await import('/js/album.js')).openAlbum('rooms'); }); await p.page.waitForSelector('#album.still'); await p.wait(400);
    const bed = p.page.locator('#album .ledger section:nth-child(2)'); assert.match(await bed.locator('h3').innerText(), /hands\s+5 of 5$/); assert.equal(await bed.locator('.medal').count(), 0); assert.equal(await bed.locator('button .drops svg.got').count(), 10); assert(!/by heart/.test(await bed.innerText())); await shot('h-uncounted'); await p.eval(async () => { (await import('/js/par.js')).PAR.hands = globalThis.kept; });
    // tomorrow, and for somebody who comes from before there were tiers
    await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.map); assert.deepEqual(await look(), [a, b, c]);
    await p.eval(([k]) => localStorage.setItem(k, JSON.stringify({ done: { dot: [true, true] }, marks: { dot: [7, 3] }, best: { dot: [4, 10] } })), [KEY]); await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.map); assert.equal(await p.eval(async () => (await import('/js/mastery.js')).all(dot.g.save)), 5);
    assert.deepEqual(p.errors, []); console.log('ok   mastery', size);
  } catch (e) { process.exitCode = 1; console.log('FAIL mastery', size, '\n     ', e.stack.split('\n').filter(l => !/node_modules/.test(l)).slice(0, 9).join('\n      '), p.errors.slice(0, 2).join('\n')); await shot('FAIL'); }
  await p.close();
}
const only = process.env.ROOM; await Promise.all([[1280, 800], [390, 844]].map((s, i) => (!only || +only === i + 1) && mastery(...s))); await shut();
