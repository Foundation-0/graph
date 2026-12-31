// Draw something, make it a level, play it, give it away, bring it in somewhere else, change it, throw it away. On a laptop and on a phone.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { open, shut } from './lib.js';

const dir = await mkdtemp(join(tmpdir(), 'levels-')), mine = p => p.eval(() => JSON.parse(JSON.stringify(dot.g.save.made))), kept = p => p.eval(() => JSON.parse(localStorage.getItem('a-dot-went-for-a-walk')));
const press = (p, name) => p.page.getByRole('button', { name, exact: true }).click(), shelf = p => p.page.waitForSelector('#made.shelf:not([hidden])'), making = p => p.page.waitForSelector('#made.make:not([hidden])'), names = p => p.eval(() => [...document.querySelectorAll('#made article h2')].map(h => h.textContent)), say = p => p.eval(() => document.querySelector('#made .note').textContent);
const fits = async p => assert.deepEqual(await p.eval(() => { const bad = [], W = innerWidth; for (const b of document.querySelectorAll('#made button, #made h1, #made h2, #made p, #made input:not([hidden])')) { const r = b.getBoundingClientRect(); if (!r.width) continue; if (r.left < 0 || r.right > W + 1 || (b.tagName !== 'INPUT' && b.scrollWidth > b.clientWidth + 1)) bad.push(b.textContent || b.ariaLabel); if (b.tagName === 'BUTTON' && (r.width < 43 || r.height < 43)) bad.push(`${b.textContent || b.ariaLabel} is too small`); } return bad; }), []);
const draw = (p, P) => p.eval(P => { const s = dot.worlds.playground.scene; s.wipe(); const D = P.map(([u, v], i) => s.dot({ ...dot.g.place(u, v), seed: i * 9 + 2 })); for (let i = 0; i < D.length; i++) s.dress(s.S.edge(D[i], D[(i + 1) % D.length])); s.commit(); }, P); // a ring. Drawing by hand is played in playground.js
const make = async (p, goal, name) => { await p.page.click('#pg-level'); await making(p); await p.page.click(`#made button[data-goal=${goal}]`); if (name) await p.page.fill('#made .name input', name); };
// Do what the hand shows until it is done.
async function follow(p) {
  for (let k = 0; k < 24 && !await p.eval(() => dot.world.won); k++) {
    await p.until(() => dot.world.won || dot.world.level?.hint?.().length); if (await p.eval(() => dot.world.won)) break;
    const two = await p.eval(() => !!dot.world.level.hint()[0].to), from = () => { const f = dot.world.level.hint()[0].from; return typeof f === 'function' ? f() : { x: f.x, y: f.y }; }, end = await p.eval(() => { const h = dot.world.level.hint()[0], t = h.to && (typeof h.to === 'function' ? h.to() : h.to); return t && { x: t.x, y: t.y }; });
    if (two) await p.drag(from, e => e, end); else await p.tap(from); await p.wait(500);
  } await p.won(8000);
}

async function round(width, height) {
  const size = `${width}x${height}`, touch = width < 500, a = await open('#playground', { width, height, touch, speed: 2 }), shot = (p, n) => p.shot(`levels-${width}-${n}`); let b;
  const quiet = p => p.page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async s => { globalThis.copied = s; } } }); });
  try {
    await quiet(a); await a.page.reload(); await a.page.waitForSelector('#pg-level'); await a.wait(400);
    // an empty page is no level
    await a.eval(() => dot.worlds.playground.scene.wipe()); await a.page.click('#pg-level'); assert.match(await a.eval(() => document.getElementById('say').textContent), /two dots and a line/); assert.equal(await a.eval(() => document.getElementById('made').hidden), true);
    // a ring of five: what suits it can be chosen, and it says whether it can be done
    const ring = Array.from({ length: 5 }, (_, i) => [Math.cos(i * 1.2566 + .4) * .7, Math.sin(i * 1.2566 + .4) * .7]); await draw(a, ring); await make(a, 'walk', '  the <b>ring</b> road  '); await a.wait(200); assert.match(await say(a), /walk along every line.*it can be done/); await shot(a, 'a-make'); await fits(a);
    await a.page.click('#made button[data-goal=paint]'); assert.match(await say(a), /it can be done/); assert.match(await a.page.innerText('#made .pots'), /3 colours/); await press(a, 'One colour fewer'); assert.match(await say(a), /cannot be done, so the bell/); await a.page.click('#made button[data-goal=walk]');
    await press(a, 'put it on the shelf'); await shelf(a); await a.wait(200); await shot(a, 'b-shelf'); await fits(a); let L = await mine(a); assert.deepEqual([L.length, L[0].name, L[0].goal, L[0].best], [1, 'the <b>ring</b> road', 'walk', null]); assert.deepEqual(await names(a), ['the <b>ring</b> road'], 'a name is a name'); assert.equal(await a.eval(() => document.querySelectorAll('#made b').length), 0);
    // play it. It is judged like every other room, and nothing of it is written down among them
    await press(a, 'Play the <b>ring</b> road'); await a.until(() => dot.g.scene === dot.world); assert.equal(await a.eval(() => location.hash), '#mine-1'); await a.wait(500); await shot(a, 'c-play'); await a.page.click('#b-why'); assert.match(await a.page.innerText('#note'), /ring.*what to do.*walk along every line/s); await a.page.keyboard.press('Escape');
    await follow(a); L = await mine(a); assert.equal(L[0].marks & 1, 1); assert.equal(L[0].best, await a.eval(() => dot.world.touches)); assert.deepEqual([(await kept(a)).done.mine, (await kept(a)).made[0].best], [undefined, L[0].best]); await a.until(() => !document.getElementById('tally').hidden); await shot(a, 'd-won');
    await a.next(); await shelf(a); assert.equal(await a.eval(() => location.hash), '#mine'); assert.match(await a.page.innerText('#made article'), /your best: \d+ touches/); assert.equal(await a.page.locator('#made .solved').count(), 1);
    // one that cannot be done: the bell is the answer
    await a.page.keyboard.press('Escape'); await a.until(() => document.getElementById('made').hidden); assert.equal(await a.eval(() => location.hash), '#playground'); await make(a, 'paint', 'two pots'); await press(a, 'One colour fewer'); await press(a, 'make it another one'); await shelf(a); assert.equal((await mine(a)).length, 2);
    await press(a, 'Play two pots'); await a.until(() => dot.g.scene === dot.world); await a.wait(400); await a.bell(); await a.won(); assert.match(await a.eval(() => document.getElementById('say').textContent), /takes 3 colours. there are only 2 pots/); await a.page.goBack(); await shelf(a); // the browser's own Back leads to the shelf as well
    // change it: the drawing comes back to the page, and the level keeps its place, but not its best
    await press(a, 'Change the <b>ring</b> road'); await a.until(() => document.getElementById('made').hidden && dot.worlds.playground.scene.S.nodes.length === 5); await a.eval(() => { const s = dot.worlds.playground.scene, [x, y] = s.S.nodes; s.dress(s.S.edge(x, s.S.nodes[2])); s.commit(); }); await a.page.click('#pg-level'); await making(a); assert.equal(await a.page.inputValue('#made .name input'), 'the <b>ring</b> road'); await press(a, 'put it back on the shelf'); await shelf(a);
    L = await mine(a); assert.deepEqual([L.length, L[0].rev, L[0].best, L[0].marks], [2, 1, null, 0]);
    // a famous graph in its place is another drawing: it does not take the place of the level. undo gets the old one back, and then it is that level again
    await a.page.keyboard.press('Escape'); await a.until(() => document.getElementById('made').hidden); await a.page.click('#pg-shelf'); await a.page.click('#pg-drawer button[aria-label="Put down: ring"]'); await a.wait(400); await a.page.click('#pg-level'); await making(a); assert.equal(await a.page.getByRole('button', { name: 'put it back on the shelf', exact: true }).count(), 0); assert.notEqual(await a.page.inputValue('#made .name input'), 'the <b>ring</b> road'); await a.page.keyboard.press('Escape');
    await a.page.click('#pg-undo'); await a.wait(300); await a.page.click('#pg-level'); await making(a); assert.equal(await a.page.inputValue('#made .name input'), 'the <b>ring</b> road'); await a.page.keyboard.press('Escape'); await a.page.click('#pg-mine'); await shelf(a); assert.deepEqual(await mine(a), L);
    // throw it away, and think again
    await press(a, 'Throw two pots away'); assert.equal((await mine(a)).length, 1); assert.match(await say(a), /gone/); await press(a, 'put it back'); assert.deepEqual((await mine(a)).map(l => l.name), ['the <b>ring</b> road', 'two pots']);
    // give one away as a link, all of them as a file
    await press(a, 'Give the <b>ring</b> road away'); await a.until(() => globalThis.copied); const link = await a.eval(() => copied); assert.match(link, /^http:\/\/localhost:\d+\/#level-1[\w-]+$/); assert(link.length < 400, `${link.length} letters`); await a.wait(200); await shot(a, 'e-given');
    const [d] = await Promise.all([a.page.waitForEvent('download'), press(a, 'save a file')]), file = join(dir, `${width}.json`); assert.match(d.suggestedFilename(), /^levels-\d{4}-\d\d-\d\d\.json$/); await d.saveAs(file); const F = JSON.parse(await readFile(file, 'utf8')); assert.deepEqual([F.levels.length, 'best' in F.levels[0]], [2, false]);
    await a.page.reload(); await shelf(a); assert.equal((await mine(a)).length, 2, 'still there tomorrow');
    // somebody opens the link who has never been here
    b = await open(link.slice(link.indexOf('#')), { width, height, touch, speed: 2 }); await quiet(b); await shelf(b); await b.wait(300); await shot(b, 'f-arrived'); await fits(b); assert.equal(await b.page.innerText('#made h1'), 'somebody sent you a level.'); assert.equal(await b.page.locator('#made .new').count(), 1); assert.equal(await b.eval(() => location.hash), '#mine'); L = await mine(b); assert.deepEqual([L.length, L[0].came, L[0].marks], [1, true, 0]);
    // the same again: once is enough. Then the file with both, a pasted link, and things that are no levels
    await b.page.fill('#made input[type=text]', link); await b.until(() => /have that one already/.test(document.querySelector('#made .note').textContent)); assert.equal((await mine(b)).length, 1);
    await b.page.setInputFiles('#made input[type=file]', file); await b.until(() => dot.g.save.made.length === 2); assert.deepEqual((await mine(b)).map(l => l.name).sort(), ['the <b>ring</b> road', 'two pots']);
    for (const [i, [text, r]] of [['{"name":"package"}', /no level in that/], ['{"levels":[{"id":"zz","goal":"walk"}]}', /no level in that/], [link.slice(0, -20), /piece of it is missing/]].entries()) { const f = join(dir, `odd-${width}-${i}.json`); await writeFile(f, text); await b.eval(() => document.querySelector('#made .note').replaceChildren()); await b.page.setInputFiles('#made input[type=file]', f); await b.until(r => new RegExp(r).test(document.querySelector('#made .note').textContent), r.source); } assert.equal((await mine(b)).length, 2);
    await b.eval(l => { const d = new DataTransfer(); d.setData('text', l); document.getElementById('made').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, link); await b.until(() => /have that one already/.test(document.querySelector('#made .note').textContent));
    // a link that asks for something that is no thing to do: it stands there, cannot be played, and everything else works
    const evil = await b.eval(async () => { const { give, LEVEL } = await import('/js/luggage.js'); return LEVEL + await give([{ ...dot.g.save.made[0], id: 'evil1', name: 'evil', goal: 'constructor' }]); }); await b.page.fill('#made input[type=text]', evil); await b.until(() => dot.g.save.made.length === 3); await shelf(b); assert.match(await b.page.innerText('#made article[data-id=evil1]'), /made by a newer game/); assert.equal(await b.page.locator('#made article[data-id=evil1] .play').evaluate(e => e.tagName), 'DIV'); await press(b, 'Throw evil away'); assert.equal((await mine(b)).length, 2);
    // the suitcase carries them too, and hands a levels file over to the shelf
    await b.page.keyboard.press('Escape'); await b.until(() => document.getElementById('made').hidden); await b.eval(() => { dot.g.save.made = []; location.hash = '#map'; }); await b.until(() => dot.g.scene === dot.map); await b.eval(() => dot.suitcase.open()); await b.page.waitForSelector('#suitcase:not([hidden])'); await b.page.setInputFiles('#suitcase input[type=file]', file); await shelf(b); assert.equal((await mine(b)).length, 2);
    const code = await a.eval(async () => (await import('/js/luggage.js')).pack(dot.g.save)); await b.eval(() => { dot.g.save.made = []; }); await b.eval(c => { location.hash = '#take-' + c; }, code); await b.page.waitForSelector('#suitcase:not([hidden])'); await b.until(() => /2 levels of your own/.test(document.querySelector('#suitcase p').textContent)); await Promise.all([b.page.waitForEvent('load'), b.page.locator('#suitcase .yes').click()]); await b.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.map); assert.equal((await mine(b)).length, 2);
    // straight to the second one, and the way out by the map button leads to the shelf
    await b.page.goto('about:blank'); await b.page.goto(link.slice(0, link.indexOf('#')) + '#mine-2'); await b.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.world); assert.equal(await b.eval(() => dot.world.w.title), 'two pots'); await b.page.click('#b-map'); await shelf(b);
    assert.deepEqual([...a.errors, ...b.errors], []); console.log('ok  ', 'levels', size);
  } catch (e) { process.exitCode = 1; console.log('FAIL', 'levels', size, '\n', e.stack.split('\n').slice(0, 6).join('\n'), [...a.errors, ...(b?.errors ?? [])].slice(0, 3).join('\n')); await shot(a, 'FAIL'); if (b) await shot(b, 'FAIL-b'); }
  await a.close(); await b?.close();
}
await Promise.all([round(1280, 800), round(390, 844)]); await shut(); await rm(dir, { recursive: true, force: true });
