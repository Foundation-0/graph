// Over the edge of the map, down a root by asking, up again with the reasons, and home. Rooms are waved through; stars.js and seeds.js play them.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';

const room = (p, id) => p.until(id => dot.g.scene === dot.world && !dot.g.veil && !dot.g.layer && `${dot.world.w.id}-${dot.world.i + 1}` === id, id), solve = p => p.eval(() => dot.world.win({ say: 'yes.' }));
const leant = (p, id) => p.until(id => dot.g.scene === dot.garden && !dot.g.veil && dot.garden.near === id && !dot.garden.goal && !dot.garden.leg && document.querySelectorAll('#asks .ask').length > 0, id), said = (p, re) => p.until(s => new RegExp(s).test(document.getElementById('say').textContent), re), tap = async (p, id) => { if (!await p.eval(id => dot.garden.seen(dot.garden.N[id]), id)) { await p.eval(id => dot.garden.look(id), id); await p.until(() => !dot.garden.goal); } await p.tap(id => dot.garden.put(dot.garden.N[id]), id); };
const tidy = async p => { // every question can be read and pressed: on the screen, not under another one, and not on top of anything in the ground
  await p.until(() => document.getElementById('asks').getAnimations({ subtree: true }).every(a => a.playState === 'finished')); const bad = await p.eval(() => { const B = [...document.querySelectorAll('#asks button')].map(b => ({ t: b.textContent, r: b.getBoundingClientRect(), top: (r => document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))(b.getBoundingClientRect()), b })), { garden: G, g } = dot, out = []; for (const { t, r, top, b } of B) { if (r.x < 0 || r.y < 56 || r.right > innerWidth || r.bottom > innerHeight - 60) out.push(`off the screen: ${t}`); if (!b.contains(top)) out.push(`covered: ${t}`); for (const o of B) if (o.b !== b && Math.min(r.right, o.r.right) - Math.max(r.x, o.r.x) > 8 && Math.min(r.bottom, o.r.bottom) - Math.max(r.y, o.r.y) > 8) out.push(`${t} on ${o.t}`); for (const n of Object.values(G.N)) { if (!G.root || ![G.near, ...B.map(o => o.b.dataset.to)].includes(n.id)) continue; const c = g.pixel(G.put(n)); if (c.x > r.x && c.x < r.right && c.y > r.y && c.y < r.bottom && b.classList.contains('ask')) out.push(`${t} hides ${n.id}`); } } return out; }); assert.deepEqual(bad, []);
};
const ask = async (p, to) => { await tidy(p); await p.page.click(`#asks [data-to="${to}"]`); };

async function visit(width, height) {
  const p = await open('#map', { width, height, speed: 2.5 }), size = `${width}x${height}`, shot = n => p.shot(`garden-${width}-${n}`);
  try {
    // one world is not enough. After the second something looks round the edge
    await p.eval(async () => { const { finish } = await import('/js/save.js'); dot.worlds.dot.rooms.forEach((_, i) => finish('dot', i)); dot.g.go(dot.map); }); await p.wait(600); assert.equal(await p.eval(() => dot.map.vine), -1);
    await p.eval(async () => { const { finish } = await import('/js/save.js'); dot.worlds.hands.rooms.forEach((_, i) => finish('hands', i)); dot.g.go(dot.map); }); await said(p, 'grows in from the side'); await p.until(() => dot.map.vine === 1); await shot('a-edge');
    await p.tap(() => dot.map.side); await p.until(() => dot.g.scene === dot.garden && dot.garden.slide > .3); await shot('b-slide'); await p.until(() => dot.garden.slide === 1 && !dot.garden.leg); assert.equal(await p.eval(() => location.hash), '#garden');
    // whoever sleeps down there stays asleep until somebody asks
    await tap(p, 'seeds-1'); await said(p, 'asleep'); await tap(p, 'stars-1'); await room(p, 'stars-1'); await solve(p); await p.until(() => /now ask/.test(document.getElementById('tally').textContent)); await p.next(); await leant(p, 'stars-1'); await shot('c-ask');
    assert.equal(await p.eval(() => dot.g.save.marks.stars[0] & 4), 0); await ask(p, 'stars-2'); assert.equal(await p.eval(() => dot.g.save.marks.stars[0] & 4), 4); await room(p, 'stars-2'); await solve(p); await p.next(); await leant(p, 'stars-2'); await ask(p, 'stars-3'); await room(p, 'stars-3');
    // away in the middle: the garden remembers, and so does the browser's Back button
    await p.page.goBack(); await p.until(() => dot.g.scene === dot.garden && dot.garden.at === 'stars-3' && !dot.g.veil); assert.equal(await p.eval(() => dot.garden.near), null); await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot && dot.g.scene === dot.garden); await p.eval(() => { dot.g.speed = 2.5; });
    await tap(p, 'stars-3'); await room(p, 'stars-3'); await solve(p); await p.next(); await leant(p, 'stars-3'); await ask(p, 'seeds-1'); await room(p, 'seeds-1'); await solve(p);
    // at the bottom: the reasons, from the seed up to the flower, one after the other
    const L = ['never make full rows', 'no full rows, no fair shares', 'no fair shares, no pieces', 'one single thread'].reduce((L, re) => [...L, L.length ? L.at(-1).then(() => said(p, re)) : said(p, re)], []); L.forEach(q => q.catch(() => {})); await p.next(); await L[2]; await shot('d-because'); await Promise.all(L); await leant(p, 'seeds-1'); await shot('e-seed');
    // a question that leads back to the paper map, and the way out over the edge
    await ask(p, 'dot-4'); await room(p, 'dot-4'); await p.page.click('#b-map'); await p.until(() => dot.g.scene === dot.map && !dot.g.veil); await p.tap(() => dot.map.side); await p.until(() => dot.g.scene === dot.garden && dot.garden.slide === 1 && !dot.garden.leg); await p.page.click('#b-out'); await p.until(() => dot.g.scene === dot.map && !dot.map.leg); assert.equal(await p.eval(() => location.hash), '#map');
    // by keyboard alone: in, down a root, out
    await p.eval(() => dot.map.aside()); await p.until(() => dot.g.scene === dot.garden && dot.garden.slide === 1 && !dot.garden.leg); await p.eval(() => { dot.garden.cur = 'stars-1'; }); await p.page.keyboard.press('ArrowDown'); assert.equal(await p.eval(() => dot.garden.cur), 'stars-2'); await p.page.keyboard.press('Enter'); await leant(p, 'stars-2'); await p.page.keyboard.press('Escape'); assert.equal(await p.eval(() => dot.garden.near), null); await p.page.keyboard.press('Escape'); await p.until(() => dot.g.scene === dot.map);
    // on a phone there is more garden than screen
    await p.eval(() => dot.map.aside()); await p.until(() => dot.g.scene === dot.garden && dot.garden.slide === 1 && !dot.garden.leg); if (width < height) { const x = await p.eval(() => { dot.garden.away(); dot.garden.cam = dot.garden.whole(-1e9); return dot.garden.cam.x; }); await p.drag((_, S, g) => ({ x: g.hw * .7, y: g.hh * .55 }), (_, S, g) => ({ x: -g.hw * .7, y: g.hh * .55 })); assert(await p.eval(() => dot.garden.cam.x) > x + 100, 'drag it'); await shot('g-far'); assert.equal(await p.eval(() => dot.g.scene === dot.garden && !dot.garden.leg), true); }
    // everything solved: the questions of every single room can be read and pressed
    await p.eval(async () => { const { finish } = await import('/js/save.js'), { PLOT, part } = await import('/js/garden/index.js'); for (const id of Object.keys(PLOT)) finish(...part(id)); }); for (const id of await p.eval(async () => Object.keys((await import('/js/garden/index.js')).PLOT))) { await p.eval(id => dot.g.go(dot.garden, id), id); await p.until(id => dot.garden.near === id && !dot.garden.goal, id); try { await tidy(p); } catch (e) { await shot(`x-${id}`); e.message = `${id}: ${e.message}`; throw e; } }
    // a hard room below, left alone after a while: nobody is told off, and the ladder is green
    await p.eval(() => { location.hash = '#lamps-4'; }); await room(p, 'lamps-4'); await p.eval(() => { dot.world.touches = 9; }); await p.page.click('#b-map'); await said(p, 'it will wait for you'); await p.until(() => document.querySelector('#b-up.leaf:not([hidden])')); await shot('f-below'); await p.wait(500); await p.page.click('#b-up', { force: true }); await p.until(() => dot.g.scene === dot.map && dot.map.vine === 1 && !dot.g.veil);
    assert.deepEqual(p.errors, []); console.log('ok   garden', size);
  } catch (e) { process.exitCode = 1; console.log('FAIL garden', size, '\n     ', e.stack.split('\n').filter(l => !/node_modules/.test(l)).slice(0, 7).join('\n      '), p.errors.slice(0, 2).join('\n')); await shot('FAIL'); }
  await p.close();
}
await Promise.all([[1280, 800], [390, 844]].map(s => visit(...s)));
await shut();
