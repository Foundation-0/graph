// Whoever comes along helps in other rooms: asked with a real pointer, and it follows what one does there.
import { open, shut } from './lib.js';
import assert from 'node:assert/strict';

async function helping(width, height) {
  const p = await open('#map', { width, height, touch: width < 500, speed: 1.6 }), shot = n => p.shot(`tricks-${width}-${n}`), said = () => p.eval(() => document.getElementById('say').textContent);
  const into = async (pet, id, i) => { await p.eval(async ([pet, id, i]) => { dot.g.save.look.pet = pet; dot.g.go(dot.world, dot.worlds[id], i, { hello: false }); }, [pet, id, i]); await p.wait(700); }, ask = async () => { const was = await said(); await p.page.click('#b-pal', { force: true /* it hops */ }); await p.until(was => document.getElementById('b-pal').getAttribute('aria-pressed') === 'true' && document.getElementById('say').textContent !== was, was); await p.wait(900); }, view = fn => p.eval(async fn => { const { along } = await import('/js/company/along.js'); return (0, eval)(`(${fn})`)(along.view); }, String(fn));
  try {
    await p.until(() => dot.worlds.mouse && dot.worlds.duckling && dot.worlds.caterpillar); await p.eval(() => { Object.assign(dot.g.save, { met: true, open: true, done: { dot: [true] } }); });
    await into('mouse', 'walk', 1); assert.equal(await p.page.isVisible('#b-pal'), false, 'nobody helps before one knows them'); await p.eval(() => { for (const id of ['duckling', 'caterpillar', 'mouse']) dot.g.save.done[id] = [true]; });
    await into('mouse', 'walk', 1); await shot('asks'); await ask(); assert.equal(await said(), 'an odd number of lines: two dots. always in twos.'); assert.equal(await view(v => v.odd.length), 2); await shot('mouse');
    const box = await p.page.locator('#b-pal').boundingBox(), dots = await p.eval(() => dot.g.stage.nodes.map(n => { const q = dot.g.pixel(n); return [q.x, q.y]; })); for (const [x, y] of dots) assert(x < box.x || x > box.x + box.width || y < box.y || y > box.y + box.height, 'it sits on nobody'); await p.page.click('#b-pal', { force: true }); assert.equal(await p.page.getAttribute('#b-pal', 'aria-pressed'), 'false');
    await into('mouse', 'hands', 1); await ask(); assert.match(await said(), /no dot/); await p.drag((_, S) => S.nodes[0], (_, S) => S.nodes[1]); await p.wait(300); assert.equal(await view(v => v.odd.length), 2, 'one line more, and two are odd'); await p.until(() => /two dots/.test(document.getElementById('say').textContent)); await shot('hands');
    await into('caterpillar', 'visits', 0); await ask(); assert(await view(v => v.pass.length) > 2); await shot('long'); await into('duckling', 'ripples', 1); await ask(); const from = await view(v => v.from.i); await shot('steps'); const to = await p.eval(() => { const S = dot.g.stage, e = S.edges.find(e => e.a === S.walkerAt || e.b === S.walkerAt), n = S.other(e, S.walkerAt); return S.nodes.indexOf(n); }); await p.tap((i, S) => S.nodes[i], to); await p.until(i => dot.g.stage.walkerAt === dot.g.stage.nodes[i], to); assert.notEqual(await view(v => v.from.i), from, 'it counts from where one is now');
    await into('mouse', 'visits', 2); assert.equal(await p.page.isVisible('#b-pal'), false, 'it gives no secret away'); assert.deepEqual(p.errors, []); console.log(`ok   tricks ${width}x${height}`);
  } catch (e) { process.exitCode = 1; await shot('FAIL'); console.log(`FAIL tricks ${width}x${height}\n     `, String(e.message).slice(0, 600), p.errors.join(' | ')); }
  await p.close();
}
const only = process.env.ROOM; await Promise.all([[1280, 800], [390, 844]].map((s, i) => (!only || +only === i + 1) && helping(...s))); await shut();
