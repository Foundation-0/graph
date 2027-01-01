// Whoever comes along is touched with a real pointer: on the map, in the garden, at home. It plays, and then one is back.
import { open, shut } from './lib.js';
import assert from 'node:assert/strict';

async function meeting(width, height) {
  const p = await open('#map', { width, height, touch: width < 500, speed: 1.6 }), shot = n => p.shot(`meet-${width}-${n}`), calm = () => p.until(() => !dot.g.veil && !dot.g.going);
  // the animal is wherever it says it is: look for the middle of everything that counts as touching it
  const touch = async () => { await calm(); await p.wait(500); await p.eval(async () => { globalThis.petted = (await import('/js/company/meet.js')).petted; }); await p.tap(() => { const g = dot.g, L = []; for (let y = -g.hh; y < g.hh; y += 5) for (let x = -g.hw; x < g.hw; x += 5) if (petted({ x, y })) L.push({ x, y }); if (!L.length) throw Error('there is nobody to touch'); return { x: L.reduce((s, q) => s + q.x, 0) / L.length, y: L.reduce((s, q) => s + q.y, 0) / L.length }; }); };
  const plays = async id => { await p.until(id => dot.g.scene === dot.world && dot.world.w.id === id, id); await calm(); }, back = async () => { await p.page.click('#b-map'); await p.until(() => dot.g.scene !== dot.world); await calm(); }, where = () => p.eval(() => Object.entries(dot).find(([, v]) => v === dot.g.scene)?.[0]), take = id => p.eval(async id => { dot.g.save.look.pet = id; (await import('/js/world.js')).wear(); }, id);
  try {
    await p.eval(async () => { Object.assign(dot.g.save, { met: true, sown: true, done: { dot: [true, true], hands: [true] } }); await (await import('/js/garden/index.js')).sow(); }); for (const id of ['duckling', 'caterpillar', 'mouse']) { await take(id); await p.wait(200); if (id === 'duckling') { await p.until(() => dot.worlds.duckling && !dot.map.waking.size); await p.eval(() => { dot.g.ghost(null); dot.map.asked = false; dot.map.idle = 6; }); await p.until(() => /would like to play/.test(document.getElementById('say').textContent)); await p.wait(700); await shot('map'); } await touch(); await plays(id); await back(); assert.equal(await where(), 'map'); }
    await p.eval(async () => { await (await import('/js/deep/index.js')).dig(); }); await take('chase'); await touch(); await p.until(() => /^hello\.$/.test(document.getElementById('say').textContent)); assert.equal(await where(), 'map', 'whoever has no game says hello');
    await take('mouse'); await p.eval(() => dot.g.go(dot.garden, 'stars-1')); await p.wait(900); await shot('garden'); await touch(); await plays('mouse'); await back(); assert.equal(await where(), 'garden');
    await p.eval(() => dot.g.go(dot.map)); await calm(); await p.wait(300); await p.page.click('#b-home', { force: true /* it wobbles while there is a parcel */ }); await p.until(() => dot.g.scene === dot.home); await p.wait(900); await shot('home'); await touch(); await plays('mouse'); await back(); assert.equal(await where(), 'home');
    assert.equal(await p.eval(() => dot.g.save.at), 'dot', 'and nobody has moved house'); assert.deepEqual(p.errors, []); console.log(`ok   meet ${width}x${height}`);
  } catch (e) { process.exitCode = 1; await shot('FAIL'); console.log(`FAIL meet ${width}x${height}\n     `, String(e.message).slice(0, 600), p.errors.join(' | ')); }
  await p.close();
}
const only = process.env.ROOM; await Promise.all([[1280, 800], [390, 844]].map((s, i) => (!only || +only === i + 1) && meeting(...s))); await shut();
