// The playground has nothing to win. This draws, cuts, performs, sings, shares and leaves, with a real pointer, and checks what the page knows.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';

const only = process.env.ROOM;
const know = p => p.until(() => dot.g.scene.F.done).then(() => p.eval(() => { const F = dot.g.scene.F; return { n: F.n, m: F.m, clumps: F.clumps.length, flat: F.flat, camps: !!F.camps.side, few: F.few.k, far: F.far.x, stroke: !!F.stroke.walk, visit: F.visit.path ? F.visit.loop ? 'loop' : 'path' : 'none', twins: F.twins.count }; }));
const size = p => p.eval(() => [dot.g.scene.S.nodes.length, dot.g.scene.S.edges.length]);
const at = (u, v) => `() => ({ x: ${u} * dot.g.hw, y: ${v} * dot.g.hh })`, node = i => `() => dot.g.scene.S.nodes[${i}]`, mid = i => `() => { const e = dot.g.scene.S.edges[${i}]; return { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 }; }`;
const face = async (p, id) => { await p.page.click('#pg-f-' + id); await p.until(i => dot.g.scene.act?.id === i, id); };
const take = async (p, name) => { await p.page.click('#pg-shelf'); await p.page.click(`#pg-drawer button[aria-label="Put down: ${name}"]`); await p.wait(500); };
const still = (p, ms = 900) => p.wait(ms);
const crossings = p => p.eval(async () => { const G = await import('/js/graph.js'), s = dot.g.scene; return G.crossings(s.graph(), s.S.nodes.map(n => ({ x: n.hx, y: n.hy }))).length; });
const clear = async p => { if (!await p.eval(() => document.getElementById('pg-clear').disabled)) await p.page.click('#pg-clear'); await p.wait(150); assert.deepEqual(await size(p), [0, 0]); };
// Everything it ever says must be short.
const listen = p => p.eval(() => { globalThis.SAID = new Set(); const el = document.getElementById('say'); new MutationObserver(() => el.textContent && dot.g.scene.S && SAID.add(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true }); });
const heard = async p => { const L = await p.eval(() => [...SAID]); for (const s of L) assert.ok(s.split(/\s+/).length <= 7, `too many words: ${s}`); return L; };

const parts = {
  async draw(p) {
    assert.deepEqual(await size(p), [18, 21]); assert.equal((await know(p)).clumps, 2); await p.shot(p.tag + 'open');
    for (const id of ['pips', 'b-again', 'b-hint']) assert.ok(await p.eval(i => document.getElementById(i).hidden, id));
    await p.drag(node(16), node(11)); assert.deepEqual(await size(p), [18, 22]); assert.equal((await know(p)).clumps, 1);
    await clear(p); await p.shot(p.tag + 'blank'); for (const id of ['dots', 'visit']) await p.page.click('#pg-f-' + id); assert.equal(await p.eval(() => dot.g.scene.act), null); // nothing to perform, nothing breaks
    await p.tap(at(-.6, -.5)); await p.tap(at(.6, -.5)); await p.tap(at(0, .5)); assert.deepEqual(await size(p), [3, 0]);
    await p.drag(node(0), node(1)); await p.drag(node(1), node(2)); await p.drag(node(2), node(0)); assert.deepEqual(await size(p), [3, 3]); // triangle
    await p.drag(node(2), at(.75, .75)); assert.deepEqual(await size(p), [4, 4]); // out into nothing: a new dot
    await p.drag(at(-.8, .75), node(2)); assert.deepEqual(await size(p), [5, 5]); // from nothing onto a dot
    await p.drag(at(-.8, 0), at(-.5, .3)); assert.deepEqual(await size(p), [7, 6]); // from nothing to nothing
    const f = await know(p); assert.deepEqual([f.clumps, f.few, f.camps, f.flat, f.far], [2, 3, false, true, Infinity]);
    await p.drag(node(0), node(1)); assert.deepEqual(await size(p), [7, 5]); await p.page.click('#pg-undo'); assert.deepEqual(await size(p), [7, 6]); // drawing a line twice lets go
    await p.tap(mid(0)); assert.ok(await p.eval(() => dot.g.scene.S.edges[0].arrow)); const a0 = await p.eval(() => dot.g.scene.S.edges[0].a.id); await p.tap(mid(0)); assert.notEqual(await p.eval(() => dot.g.scene.S.edges[0].a.id), a0); await p.shot(p.tag + 'arrow'); await p.tap(mid(0)); assert.ok(!await p.eval(() => dot.g.scene.S.edges[0].arrow));
    await p.page.click('#pg-scissors'); await p.drag(at(0, -.9), at(.02, .1)); assert.deepEqual(await size(p), [7, 5]); await p.tap(node(2)); assert.deepEqual(await size(p), [6, 1]);
    await p.page.click('#pg-hand'); const was = await p.eval(() => dot.g.scene.S.nodes[0].hx); await p.drag(node(0), at(.3, .1)); assert.notEqual(await p.eval(() => dot.g.scene.S.nodes[0].hx), was); assert.deepEqual(await size(p), [6, 1]); await p.tap(at(.9, -.9)); assert.deepEqual(await size(p), [6, 1]);
    let k = 0; while (!await p.eval(() => document.getElementById('pg-undo').disabled)) { await p.page.click('#pg-undo'); k++; } assert.ok(k > 10); assert.deepEqual(await size(p), [18, 21]); while (!await p.eval(() => document.getElementById('pg-redo').disabled)) await p.page.click('#pg-redo'); assert.deepEqual(await size(p), [6, 1]); await p.wait(300);
  },
  async perform(p) {
    const F = ['dots', 'lines', 'clumps', 'far', 'tree', 'stroke', 'visit', 'camps', 'colours', 'flat', 'rooms', 'twins'];
    for (const [name, want] of [['dodecahedron', { flat: true, camps: false, few: 3, far: 5, stroke: false, visit: 'loop', twins: 120 }], ['three wells', { flat: false, camps: true, few: 2, far: 2, stroke: false, visit: 'loop', twins: 72 }], ['star', { flat: true, camps: true, few: 2, far: 2, stroke: false, visit: 'none', twins: 40320 }], ['complete five', { flat: false, camps: false, few: 5, far: 1, stroke: true, visit: 'loop', twins: 120 }]]) {
      await take(p, name); const f = await know(p); for (const k in want) assert.equal(f[k], want[k], `${name}: ${k}`); await still(p); const homes = await p.eval(() => dot.g.scene.S.nodes.map(n => [n.hx, n.hy].map(Math.round)));
      for (const id of F) { await face(p, id); await p.wait(id === 'flat' || id === 'rooms' ? 5200 : 1500); await p.shot(`${p.tag}${name.replace(' ', '-')}-${id}`); if (id === 'flat' && want.flat) assert.equal(await crossings(p), 0, name); if (id === 'flat' && !want.flat) assert.equal(await crossings(p), 1, name); if (id === 'camps' || (id === 'flat' && !want.flat)) { await p.page.click('#pg-f-' + id); assert.ok(await p.eval(H => dot.g.scene.S.nodes.every((n, i) => Math.abs(n.hx - H[i][0]) < 2 && Math.abs(n.hy - H[i][1]) < 2), homes), 'everyone goes home'); } }
      await p.page.click('#pg-f-twins'); assert.equal(await p.eval(() => dot.g.scene.act), null);
    }
    // cut off in the middle, by drawing, by undo, by another face, by a new size
    await take(p, 'cube'); await know(p); await face(p, 'stroke'); await p.drag(node(0), node(6)); assert.equal(await p.eval(() => dot.g.scene.act), null); assert.deepEqual(await size(p), [8, 13]); await know(p); await face(p, 'tree'); await p.wait(2500); await p.page.click('#pg-undo'); assert.deepEqual(await size(p), [8, 12]);
    await know(p); await face(p, 'rooms'); await p.page.setViewportSize({ width: 844, height: 390 }); await p.wait(600); await p.shot(p.tag + 'landscape'); await p.page.setViewportSize(p.size); await p.wait(2500); await face(p, 'far'); await p.wait(400); await p.tap(node(3)); await p.until(() => dot.g.scene.act?.id === 'far' && dot.g.scene.act.last === dot.g.scene.S.nodes[3]); // touch another dot: ripple from there
  },
  async shelf(p) {
    for (const [name, n, m] of [['karate club', 34, 78], ['heawood', 14, 21], ['petersen', 10, 15], ['grid', 24, 38], ['binary tree', 15, 14], ['path', 6, 5], ['wheel', 8, 14], ['octahedron', 6, 12], ['ring', 9, 9], ['this map', 15, 21]]) { await take(p, name); assert.deepEqual((await size(p))[0], n); if (name !== 'this map') assert.equal((await size(p))[1], m); assert.ok(await p.eval(() => dot.g.scene.S.nodes.every(q => Math.abs(q.hx) <= dot.g.hw && Math.abs(q.hy) <= dot.g.hh))); }
    await take(p, 'random'); await know(p); await take(p, 'ring'); await p.page.click('#pg-shelf'); await p.wait(400); await p.shot(p.tag + 'shelf'); await p.tap(at(.2, -.98)); assert.equal(await p.eval(() => dot.g.scene.drawer), null); assert.deepEqual(await size(p), [9, 9]); // tapping the paper only shuts it
    await p.page.click('#pg-shelf'); await p.wait(500); const b = await p.page.locator('#pg-drawer button[aria-label="Put down: complete five"]').boundingBox(), q = await p.px(at(.1, -.2)); await p.page.mouse.move(b.x + 30, b.y + 30); await p.page.mouse.down(); await p.page.mouse.move(q.x, q.y, { steps: 8 }); await p.shot(p.tag + 'carry'); await p.page.mouse.up(); await p.wait(500); assert.deepEqual(await size(p), [14, 19]); assert.equal(await p.eval(() => document.getElementById('pg-carry')), null); await p.page.click('#pg-shake'); await still(p, 1600); await p.shot(p.tag + 'shaken'); assert.equal((await know(p)).clumps, 2);
  },
  async sing(p) {
    await take(p, 'petersen'); await p.page.click('#pg-sing'); await p.wait(2500); await p.shot(p.tag + 'sing'); assert.equal(await p.eval(() => dot.g.scene.song.band.length), 3); await p.page.click('#pg-song button[aria-label="One more walker"]'); assert.equal(await p.eval(() => dot.g.scene.song.band.length), 4); await p.page.focus('#pg-speed'); for (let i = 0; i < 6; i++) await p.page.keyboard.press('ArrowRight'); assert.equal(await p.eval(() => dot.g.scene.song.bpm), 110);
    await p.page.click('#pg-scissors'); await p.tap(node(0)); await p.tap(node(0)); await p.until(() => dot.g.scene.song.band.every(w => dot.g.scene.S.nodes.includes(w.to))); /* each of them notices with the next step, and some take long ones */ await clear(p); await p.wait(400); assert.ok(!await p.eval(() => dot.g.scene.song.on)); await p.page.click('#pg-sing'); assert.ok(!await p.eval(() => dot.g.scene.song.on));
  },
  async share(p) {
    await take(p, 'heawood'); await p.page.click('#pg-pencil'); await p.tap(mid(3)); await p.eval(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(Error('no')) } }); }); await p.page.click('#pg-share'); await p.page.waitForSelector('#pg-link input'); await p.shot(p.tag + 'link'); const url = await p.page.inputValue('#pg-link input'), hash = url.slice(url.indexOf('#')); assert.match(hash, /^#playground-[0-9a-z]+$/); await p.page.click('#pg-link button');
    await p.eval(() => { navigator.clipboard.writeText = t => { globalThis.COPIED = t; return Promise.resolve(); }; }); await p.page.click('#pg-share'); await p.until(() => globalThis.COPIED); assert.equal(await p.eval(() => COPIED), url); const want = await know(p);
    const q = await open(hash, { width: p.size.height > 600 ? 390 : 1280, height: 800 }); await q.wait(600); assert.deepEqual(await know(q), want); assert.equal(await q.eval(() => dot.g.scene.S.edges.filter(e => e.arrow).length), 1); assert.ok(await q.eval(() => dot.g.scene.S.nodes.every(n => Math.abs(n.hx) <= dot.g.hw && Math.abs(n.hy) <= dot.g.hh))); await q.tap(at(.95, -.95)); assert.equal(await q.eval(() => location.hash), '#playground'); await q.wait(900); await q.page.reload(); await q.page.waitForFunction(() => globalThis.dot?.g.scene?.S); assert.equal((await size(q))[0], want.n + 1); assert.deepEqual(q.errors, []); await q.close(); // and it remembers
    const r = await open('#playground-zzzz9'); await r.wait(300); assert.equal((await size(r))[0], 18); assert.equal(await r.eval(() => document.getElementById('say').textContent), 'that link got smudged.'); assert.deepEqual(r.errors, []); await r.close();
  },
  async keys(p) {
    await clear(p); const K = k => p.page.keyboard.press(k); await p.page.focus('#c'); await K('d'); await K('d'); assert.deepEqual(await size(p), [2, 1]); await K('Escape'); await K('d'); assert.deepEqual(await size(p), [3, 1]); await K('z'); assert.deepEqual(await size(p), [2, 1]); await K('y'); assert.deepEqual(await size(p), [3, 1]); await K('Delete'); assert.equal((await size(p))[0], 3); await K('ArrowLeft'); await K('Delete'); assert.equal((await size(p))[0], process.env.HANDS === '2' ? 3 : 2, 'the arrows walk from dot to dot, unless they are the hand of the second one'); await K('2'); await K('s'); await K('m'); await p.wait(300); await K('m');
    await K('Escape'); await K('Escape'); await p.until(() => dot.g.scene === dot.map, null, 8000); assert.equal(await p.eval(() => document.getElementById('pg')), null); await p.wait(600);
    await p.eval(() => { SAID.clear(); location.hash = '#walk-1'; }); await p.until(() => dot.g.scene === dot.world); await p.wait(300); for (const id of ['pips', 'b-again', 'b-hint', 'hud']) assert.ok(!await p.eval(i => document.getElementById(i).hidden, id), id); assert.ok(await p.eval(() => !document.getElementById('foot').className && Math.abs(dot.g.oy - (66 + (innerHeight - 172) / 2)) < 1)); await p.shot(p.tag + 'after'); // the frame is given back
    await p.eval(() => { SAID.clear(); location.hash = '#playground'; }); await p.until(() => dot.g.scene.S); await p.page.click('#b-map'); await p.until(() => dot.g.scene === dot.map, null, 8000);
  },
};
let bad = 0;
for (const [width, height] of [[1280, 800], [390, 844]]) for (const name of Object.keys(parts)) {
  if (only && only !== name) continue; const p = await open('#playground', { width, height }); p.size = { width, height }; p.tag = `playground-${width}-`;
  try { await p.wait(name === 'draw' ? 2300 : 500); await listen(p); await parts[name](p); await heard(p); assert.deepEqual(p.errors, []); console.log('ok  ', name, width); } catch (e) { bad++; console.log('FAIL', name, width, '\n', String(e.stack).split('\n').slice(0, 14).join('\n'), p.errors.slice(0, 2).join('\n')); await p.shot(p.tag + name + '-FAIL'); } await p.close();
}
await shut(); if (bad) process.exitCode = 1;
