// The ink bottle and everything behind it, with a real pointer: unwrap, put things on and take them off, read a clue, go back for a missing drop, and find it all again after a reload.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';

const KEY = 'a-dot-went-for-a-walk', yes = n => Array(n).fill(true), R = { dot: 4, hands: 5, ripples: 5, disguises: 6, walk: 5 };
// Somebody who has done half the paper map and been under it once: enough ink for a dozen things, two of them already unwrapped.
const played = { v: 2, met: true, fell: true, done: { ...Object.fromEntries(Object.entries(R).map(([k, n]) => [k, yes(n)])), trees: [true, true], lamps: yes(8) }, marks: { dot: [7, 7, 3, 7], hands: [1, 3, 5, 7, 7], trees: [7, 1] }, best: { dot: [4, 8, 30, 2], hands: [12, 17, 5, 5, 11], trees: [14, 41] }, words: ['graph'], bells: ['hands-4'], stickers: ['line', 'nope', 'owl', 'fell'], seen: ['trail:prints', 'paper:squared'], look: { pet: 'lamps' }, at: 'hands' };

async function album(width, height) {
  const touch = width < 500, p = await open('#map', { width, height, touch }), size = `${width}x${height}`, shot = n => p.shot(`album-${width}-${n}`), save = f => p.eval(f), $ = s => p.page.locator(`#album ${s}`);
  const click = async (s, o) => { const L = $(s).first(); await L.evaluate(e => e.scrollIntoView({ block: 'center' })); touch ? await L.tap({ force: true, ...o }) : await L.click({ force: true, ...o }); await p.wait(60); }, on = s => $(s).first().getAttribute('aria-pressed'), said = () => $('.tale').innerText();
  const shown = () => p.page.waitForSelector('#album.still'), away = () => p.until(() => document.getElementById('album').hidden), start = async o => { await p.eval(([k, o]) => localStorage.setItem(k, JSON.stringify(o)), [KEY, o]); await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.map); await p.wait(400); };
  const clear = () => p.eval(() => { // no two things on top of each other: every card inside its page, every word inside its card
    const bad = [], W = innerWidth; for (const b of document.querySelectorAll('#album .body button, #album .road button')) { const r = b.getBoundingClientRect(); if (r.left < 0 || r.right > W + 1) bad.push(`${b.textContent} sticks out`); if (r.width < 44 || r.height < 44) bad.push(`${b.textContent} is too small to touch: ${r.width}x${r.height}`); for (const s of b.querySelectorAll('span:not(.drops), small, b')) if (s.scrollWidth > b.clientWidth + 1) bad.push(`${s.textContent} is wider than its card`); }
    if (document.querySelector('#album .page').scrollWidth > W) bad.push('scrolls sideways'); return bad; });
  try {
    // a clean slate: an empty bottle, and nobody falls over
    await p.page.click('#b-ink'); await shown(); assert.equal(await $('h1').getAttribute('aria-label'), '0 drops of ink'); await shot('a-empty'); assert.deepEqual(await clear(), []); await p.page.click('#album .close'); await away(); assert.equal(await p.eval(() => dot.g.layer), null);
    // the bottle tips over. Three things are unwrapped: one is put on at once, one is ignored, and then it has been enough
    await start(played); const n = await p.eval(() => +document.getElementById('ink-new').textContent); assert(n > 3, `${n} things are waiting`); await p.page.click('#b-ink', { force: true }); await p.wait(1300); await shot('b-tipped');
    await p.page.waitForSelector('#album-wear', { timeout: 15000 }); await p.wait(500); await shot('c-unwrapped'); const first = await p.eval(() => dot.g.save.seen[2]); await p.page.click('#album-wear', { force: true }); assert.equal(await p.eval(k => { const [kind, id] = k.split(':'); return dot.g.save.look[kind] === id; }, first), true, `${first} is on`); await p.wait(400); await shot('d-worn');
    await p.next(); await p.page.waitForSelector('#album-wear:not(:disabled)', { timeout: 15000 }); assert.equal(await p.eval(() => dot.g.save.seen.length), 4); await p.page.keyboard.press('Escape'); await shown(); await p.wait(500); await shot('e-looks');
    assert.equal(await p.eval(() => document.getElementById('album-wear')), null); assert.equal(await p.eval(() => document.getElementById('ink-new').hidden), true, 'nothing is waiting any more'); assert.equal(await $('.rack .new').count(), n, 'but it still says new'); assert.deepEqual(await clear(), []);
    // the bottle can be shaken, and the road says what is next
    await click('.jar'); await click('.road button'); assert.match(await said(), /falls out at \d+\. \d+ to go\./); await p.wait(300); await shot('f-road');
    // everything can be changed, and is at once
    for (const [k, v] of [['who', 'square'], ['trail', 'flowers'], ['voice', 'box'], ['paper', 'blue']]) { await click(`[data-key="${k}:${v}"]`); assert.equal(await p.eval(([k, v]) => dot.g.save.look[k] === v, [k, v]), true, `${k} is ${v}`); assert.equal(await on(`[data-key="${k}:${v}"]`), 'true'); assert.equal(await $(`[data-key^="${k}:"][aria-pressed=true]`).count(), 1); }
    assert.equal(await p.eval(() => !!dot.g.gifts.who && dot.g.sound.voice === 'box'), true); await p.wait(900); await shot('g-dressed');
    const worn = await p.eval(() => dot.g.gifts.length); await click('[data-key="wear:hands"]'); assert.equal(await p.eval(() => dot.g.gifts.length), worn - 1); assert.equal(await on('[data-key="wear:hands"]'), 'false'); assert.match(await said(), /left at home/); await click('[data-key="wear:dot"]'); await click('[data-key="wear:dot"]'); assert.deepEqual(await p.eval(() => dot.g.save.look.off), ['hands']);
    assert.equal(await p.eval(() => !!dot.g.gifts.pet), true); await click('[data-key="pet:none"]'); assert.equal(await p.eval(() => dot.g.save.look.pet === null && !dot.g.gifts.pet), true); await click('[data-key="pet:lamps"]'); assert.equal(await p.eval(() => dot.g.save.look.pet), 'lamps'); await p.wait(500); await shot('h-pet');
    // what one does not have says how to get it, and does not go on
    await click('[data-key="who:cat"]'); assert.match(await said(), /falls out of the bottle at 1950/); await click('[data-key="who:peter"]'); assert.match(await said(), /secret/); await click('[data-key="wear:crowds"]'); assert.match(await said(), /finish/); await click('[data-key="pet:sand"]'); assert.match(await said(), /follows/); assert.equal(await p.eval(() => dot.g.save.look.who), 'square');
    // stickers: one that is here, one that is not, one that is secret
    await click('#album-stickers'); await p.wait(700); await shot('i-stickers'); await click('[data-key="nope"]'); assert.match(await said(), /you were right/); await click('[data-key="mule"]'); assert.match(await said(), /do not give up/); await click('[data-key="postman"]'); assert.match(await said(), /visit everybody/); assert.equal(await $('.sheet-of button').count(), await p.eval(async () => (await import('/js/stickers.js')).STICKERS.length)); await p.wait(300); await shot('j-clue'); assert.deepEqual(await clear(), []);
    // by keyboard: arrows, and the tabs
    if (!touch) { await p.page.keyboard.press('ArrowRight'); assert.equal(await p.eval(() => document.activeElement.dataset.key), 'surveyor'); await $('#album-stickers').focus(); await p.page.keyboard.press('ArrowRight'); assert.equal(await p.eval(() => document.activeElement.id), 'album-rooms'); } else await click('#album-rooms');
    // the records, and back for a missing drop
    await p.wait(700); await shot('k-rooms'); assert.deepEqual(await clear(), []); assert.equal(await $('.ledger section').count(), await p.eval(async () => { const m = await import('/js/map.js'), d = await import('/js/deep/map.js'); return ['dot', 'hands', 'disguises', 'walk', 'visits', 'ripples', 'trees', 'tangle', 'paint', 'arrows', 'pairs', 'rivers', 'sixes', 'crowds'].filter(m.isOpen).length + ['lamps', 'chase', 'sand', 'drum', 'doors', 'forever', 'nobody'].filter(d.deepOpen).length; }));
    assert.match(await $('[data-key="hands-0"]').innerText(), /in 12[\s\S]*neat 5/); assert.equal(await $('[data-key="hands-0"] .got').count(), 1); assert.equal(await $('[data-key="trees-4"]').isDisabled(), true); await click('[data-key="hands-1"]'); await p.until(() => dot.g.scene === dot.world && dot.world.w.id === 'hands' && dot.world.i === 1 && !dot.g.veil); assert.equal(await p.eval(() => document.getElementById('album').hidden && !document.getElementById('c').inert && location.hash), '#hands-2'); await p.wait(400); await shot('l-room');
    await p.page.click('#b-map'); await p.until(() => dot.g.scene === dot.map && !dot.g.veil); await p.wait(600); await shot('m-map');
    // tomorrow
    await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.map); assert.deepEqual(await p.eval(() => { const { who, trail, voice, paper, pet, off } = dot.g.save.look; return [who, trail, voice, paper, pet, ...off]; }), ['square', 'flowers', 'box', 'blue', 'lamps', 'hands']);
    await p.page.click('#b-ink'); await shown(); assert.equal(await on('[data-key="who:square"]'), 'true'); assert.equal(await on('[data-key="wear:hands"]'), 'false'); assert.equal(await $('.rack .new').count(), 0); await p.page.keyboard.press('Escape'); await away(); assert.equal(await p.eval(() => document.activeElement.id), 'b-ink');
    // under the paper it is dark, and the browser's Back closes it as well
    await p.eval(() => dot.g.go(dot.below)); await p.page.click('#b-ink'); await shown(); await p.wait(500); await shot('n-below'); assert.equal(await p.eval(() => document.getElementById('album').classList.contains('dark')), true); await p.eval(() => { location.hash = '#walk-1'; }); await away(); await p.until(() => dot.g.scene === dot.world);
    // a save full of nonsense starts, and wears something
    await p.eval(() => { location.hash = '#map'; }); await p.until(() => dot.g.scene === dot.map && !dot.g.veil);
    await start({ met: true, done: { dot: yes(4) }, stickers: ['line'], seen: ['trail:prints', 'paper:squared', 'who:square'], look: { who: 'nobody at all', trail: 7, paper: {}, voice: 'constructor', pet: 'toString', off: null } }); await p.page.click('#b-ink', { force: true }); await p.wait(600); if (await p.eval(() => document.getElementById('album').hidden)) await p.page.keyboard.press('Escape'); await shown();
    for (const k of ['who:dot', 'trail:none', 'paper:plain', 'voice:wood', 'pet:none']) if (await $(`[data-key="${k}"]`).count()) assert.equal(await on(`[data-key="${k}"]`), 'true', `${k} is on`);
    // a name can be typed on a keyboard and only said on a phone
    await click('#album-stickers'); let asked = 0; const names = ['nobody', 'Leonhard', null, 'Leonhard Euler.']; p.page.on('dialog', d => { asked++; const x = names.shift(); x === null ? d.dismiss() : d.accept(x); });
    if (touch) { for (const r of [/nobody turned round/, /the rest of it/, /\?/]) { await click('[data-key="leonhard"]'); assert.match(await said(), r); assert.equal(await p.eval(() => dot.g.save.stickers.includes('leonhard')), false); } await click('[data-key="leonhard"]'); assert.match(await said(), /^leonhard/); assert.equal(await p.eval(() => dot.g.save.stickers.includes('leonhard')), true); }
    await click('[data-key="leonhard"]'); assert.equal(asked, touch ? 4 : 0, 'asked too often, or not at all');
    assert.deepEqual(p.errors, []); console.log('ok   album', size);
  } catch (e) { process.exitCode = 1; console.log('FAIL album', size, '\n     ', e.stack.split('\n').filter(l => !/node_modules/.test(l)).slice(0, 9).join('\n      '), p.errors.slice(0, 2).join('\n')); await shot('FAIL'); }
  await p.close();
}
const only = process.env.ROOM; for (const [i, s] of [[1280, 800], [390, 844]].entries()) if (!only || +only === i + 1) await album(...s); // one after the other: the machine is shared
await shut();
