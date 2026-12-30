// Pack on one machine, unpack on another: by link, by file, on top of what is there or instead of it, and back again.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { open, shut } from './lib.js';

const KEY = 'a-dot-went-for-a-walk', yes = n => Array(n).fill(true), dir = await mkdtemp(join(tmpdir(), 'suitcase-'));
const played = { v: 2, met: true, fell: true, done: { dot: yes(4), hands: yes(5), lamps: yes(3) }, marks: { dot: [7, 7, 3, 7] }, best: { dot: [4, 8, 30, 2] }, words: ['graph'], bells: ['hands-4'], stickers: ['line', 'nope', 'owl', 'fell'], seen: ['trail:prints', 'paper:squared', 'voice:box', 'who:square', 'paper:night', 'who:moon'], look: { who: 'square', trail: 'prints' }, at: 'hands' };
const other = { v: 2, done: { dot: yes(2), walk: yes(2) }, marks: { dot: [1, 3] }, best: { dot: [3, 9] }, words: ['walk'], look: { paper: 'squared' }, at: 'walk' };
const ready = p => p.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.map), put = async (p, o) => { await p.eval(([k, o]) => localStorage.setItem(k, JSON.stringify(o)), [KEY, o]); await p.page.reload(); await ready(p); }, save = p => p.eval(() => JSON.parse(JSON.stringify(dot.g.save)));
const press = (p, name) => p.page.getByRole('button', { name, exact: true }).click(), shown = p => p.page.waitForSelector('#suitcase:not([hidden])'), gone = p => p.until(() => document.getElementById('suitcase').hidden && dot.g.scene === dot.map);
const fits = async p => assert.deepEqual(await p.eval(() => { const bad = [], W = innerWidth; for (const b of document.querySelectorAll('#suitcase button, #suitcase h1, #suitcase p')) { const r = b.getBoundingClientRect(); if (r.left < 0 || r.right > W + 1 || b.scrollWidth > b.clientWidth + 1) bad.push(b.textContent); if (b.tagName === 'BUTTON' && (r.width < 44 || r.height < 44)) bad.push(`${b.textContent || b.ariaLabel} is too small`); } return bad; }), []);
const pack = async p => { await p.page.click('#b-ink', { force: true }); await p.wait(500); if (await p.eval(() => document.getElementById('album').hidden)) await p.page.keyboard.press('Escape'); await p.page.waitForSelector('#album.still'); };

async function trip(width, height) {
  const size = `${width}x${height}`, touch = width < 500, a = await open('#map', { width, height, touch }), b = await open('#map', { width, height, touch }), shot = (p, n) => p.shot(`suitcase-${width}-${n}`), errors = () => assert.deepEqual([...a.errors, ...b.errors], []);
  try {
    // nothing to pack yet, but something could come
    await pack(b); await b.wait(300); await shot(b, 'a-handle'); await b.page.click('#album .pack'); await shown(b); await b.wait(900); await shot(b, 'b-empty'); await fits(b); assert.equal(await b.page.getByRole('button', { name: 'copy a link' }).count(), 0);
    await b.page.keyboard.press('Escape'); await b.until(() => document.getElementById('suitcase').hidden); assert.deepEqual(await b.eval(() => [document.getElementById('album').hidden, document.getElementById('maphud').inert, document.activeElement.className]), [false, true, 'pack'], 'the album is still open, and the map still asleep under it');
    // pack on one machine: a link
    await a.page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async s => { globalThis.copied = s; } } }); }); await put(a, played); await pack(a); await a.page.click('#album .pack'); await shown(a); await a.until(() => /12 rooms/.test(document.querySelector('#suitcase p').textContent)); await a.wait(900); await shot(a, 'c-pack'); await fits(a);
    await press(a, 'copy a link'); await a.until(() => globalThis.copied); const link = await a.eval(() => copied); assert.match(link, /^http:\/\/localhost:\d+\/#take-1[\w-]+$/); assert(link.length < 1500, `${link.length} letters`);
    // and a file
    const [d] = await Promise.all([a.page.waitForEvent('download'), press(a, 'save a file')]), file = join(dir, `${width}.json`); assert.match(d.suggestedFilename(), /^a-dot-went-for-a-walk-\d{4}-\d\d-\d\d\.json$/); await d.saveAs(file); assert.equal(JSON.parse(await readFile(file, 'utf8')).save.done.hands.length, 5); await a.wait(200); await shot(a, 'd-saved');
    // unpack on another where nobody has played: one question, and everything is there
    await b.page.goto(link); await shown(b); await b.until(() => /12 rooms/.test(document.querySelector('#suitcase p').textContent)); await b.wait(900); await shot(b, 'e-arrives'); await fits(b); assert.equal(await b.eval(() => location.hash), '#map', 'the link has left the address'); assert.equal(await b.page.getByRole('button', { name: 'use it instead' }).count(), 0);
    await Promise.all([b.page.waitForEvent('load'), press(b, 'unpack it here')]); await ready(b); let s = await save(b); for (const k of ['done', 'marks', 'best', 'words', 'bells', 'stickers', 'seen']) assert.deepEqual(k === 'stickers' ? s[k].slice(0, 4) : s[k], played[k], k); assert.deepEqual([s.look.who, s.look.trail, s.at, s.fell], ['square', 'prints', 'hands', true]); await b.wait(900); await shot(b, 'f-home'); assert.equal(await b.eval(() => !!dot.worlds.lamps?.rooms), true);
    await b.page.reload(); await ready(b); assert.equal(await b.eval(() => document.getElementById('suitcase').hidden), true, 'it does not ask again');
    // somebody has played here already: leave it closed, then add it, by file
    await put(b, other); await b.page.goto(link); await shown(b); await b.wait(900); await shot(b, 'g-both'); await fits(b); await press(b, 'leave it closed'); await gone(b); assert.deepEqual((await save(b)).done, other.done);
    await pack(b); await b.page.click('#album .pack'); await shown(b); await b.page.setInputFiles('#suitcase input[type=file]', file); await b.page.getByRole('button', { name: 'add it to what is here' }).waitFor(); await Promise.all([b.page.waitForEvent('load'), press(b, 'add it to what is here')]); await ready(b);
    s = await save(b); assert.deepEqual(s.done, { dot: yes(4), walk: yes(2), hands: yes(5), lamps: yes(3) }); assert.deepEqual(s.best.dot, [3, 8, 30, 2]); assert.deepEqual(s.words.sort(), ['graph', 'walk']); assert.deepEqual([s.look.who, s.look.paper], ['square', 'squared']);
    // change your mind
    await pack(b); await b.page.click('#album .pack'); await shown(b); await b.wait(700); await shot(b, 'h-undo'); await fits(b); await Promise.all([b.page.waitForEvent('load'), press(b, 'undo the last unpacking')]); await ready(b); assert.deepEqual((await save(b)).done, other.done);
    await b.page.goto(link); await shown(b); await Promise.all([b.page.waitForEvent('load'), press(b, 'use it instead')]); await ready(b); assert.deepEqual((await save(b)).done, played.done);
    // half a link, a file about something else, a file from tomorrow; nothing is changed
    const kept = async () => { const { done, marks, best, words, look } = await save(b); return { done, marks, best, words, look }; }, same = await kept(), say = () => b.page.locator('#suitcase .note').innerText(); await b.page.goto(link.slice(0, -40)); await shown(b); assert.match(await say(), /piece of it is missing/); await b.wait(900); await shot(b, 'i-torn'); await fits(b);
    for (const [name, text, r] of [['odd', '{"name":"package"}', /not a suitcase/], ['late', '{"v":9,"done":{}}', /newer game/]]) { const f = join(dir, `${name}.json`); await writeFile(f, text); await b.page.setInputFiles('#suitcase input[type=file]', f); await b.until(r => new RegExp(r).test(document.querySelector('#suitcase .note').textContent), r.source); } await b.page.click('#suitcase .close'); await gone(b); assert.deepEqual(await kept(), same);
    // a link pasted into a page that is already open, in the middle of a room
    await b.eval(() => { location.hash = '#walk-1'; }); await b.until(() => dot.g.scene === dot.world); await b.eval(h => { location.hash = h; }, link.slice(link.indexOf('#'))); await shown(b); assert.equal(await b.eval(() => dot.g.scene === dot.map), true); await b.page.keyboard.press('Escape'); await gone(b);
    errors(); console.log('ok   suitcase', size);
  } catch (e) { process.exitCode = 1; console.log('FAIL suitcase', size, '\n     ', e.stack.split('\n').filter(l => !/node_modules/.test(l)).slice(0, 9).join('\n      '), [...a.errors, ...b.errors].slice(0, 2).join('\n')); await shot(a, 'FAIL-a'); await shot(b, 'FAIL-b'); }
  await a.close(); await b.close();
}
const only = process.env.ROOM; for (const [i, s] of [[1280, 800], [390, 844]].entries()) if (!only || +only === i + 1) await trip(...s);
await shut(); await rm(dir, { recursive: true, force: true });
