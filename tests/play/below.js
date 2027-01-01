// Under the paper: through the hole, across the plane, into a world and out again, back up, down again, and to the end of it. Rooms are waved through; everything between them is not.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';

const DEEP = ['lamps', 'chase', 'sand', 'drum', 'doors', 'forever', 'nobody'];
const scene = (p, n, ms = 20000) => p.until(n => dot.g.scene === dot[n] && !dot.g.veil, n, ms), solve = p => p.eval(() => dot.world.win({ say: 'yes.' }));
const seat = (p, id) => p.tap(id => dot.below.put(dot.plane()[dot.below.seat(id)].p), id), still = p => p.until(() => !dot.below.leg && !dot.below.path.length);

async function below(width, height) {
  const p = await open('#map', { width, height, speed: 2.5 }), size = `${width}x${height}`, shot = n => p.shot(`below-${width}-${n}`);
  try {
    // nobody is told about the hole before the first ending
    assert.equal(await p.eval(() => dot.map.gap), -1); await p.eval(async () => { const { save, keep } = await import('/js/save.js'); save.met = true; keep(); dot.g.go(dot.map); });
    await p.until(() => dot.map.gap === 1); await shot('a-hole'); await p.tap(() => dot.map.hole); await scene(p, 'fall'); await scene(p, 'below', 30000); await p.until(() => dot.below.grow === 1); assert.equal(await p.eval(() => dot.g.save.fell), true); await shot('b-first');
    // the dark can be dragged, and lets go of where it was
    const before = await p.eval(() => [...dot.below.M].join()); await p.drag(() => ({ x: dot.below.c.x + 60, y: dot.below.c.y + 90 }), () => ({ x: dot.below.c.x - 120, y: dot.below.c.y + 10 })); await p.wait(300); assert.notEqual(await p.eval(() => [...dot.below.M].join()), before);
    // however far one drags, there is somebody; and one tap leads home
    for (let k = 0; k < 6; k++) { await p.drag(() => ({ x: dot.below.c.x - dot.below.R * .6, y: dot.below.c.y }), () => ({ x: dot.below.c.x + dot.below.R * .6, y: dot.below.c.y + 10 })); await p.wait(120); } await p.wait(400); assert(await p.eval(() => dot.below.M[8] > 1000 && dot.below.shown.size > 120)); await p.tap(() => ({ x: dot.below.c.x + 20, y: dot.below.c.y })); await p.until(() => dot.below.M[8] < 1.1);
    // walk to an odd thing, and it is remembered
    await p.eval(() => { const b = dot.below; b.visit(dot.plane().find(v => v.odd >= 0 && v.d <= 2).i); }); await still(p); await p.until(() => dot.g.save.far.length === 1); await p.wait(700); await shot('c-odd');
    // into the first world; a sleeper stays asleep
    await p.eval(() => dot.below.visit(dot.below.seat('chase'))); assert.equal(await p.eval(() => dot.below.path.length), 0); await p.eval(() => dot.below.visit(dot.below.seat('lamps'))); await p.until(() => dot.g.scene === dot.world && dot.world.w.id === 'lamps' && !dot.g.veil); await p.wait(400); await shot('d-room');
    await solve(p); await p.page.click('#b-map'); await scene(p, 'below'); await p.page.click('#b-up', { force: true }); /* green, it never stands still */ await scene(p, 'map'); await p.wait(900); assert.equal(await p.eval(() => dot.g.scene === dot.map && dot.map.gap), 1);
    // everything in order: nothing missing, nothing twice, nothing out of reach
    const odd = await p.eval(async DEEP => {
      const out = [], { PAR } = await import('/js/par.js'), { STICKERS } = await import('/js/stickers.js'), { STEPS } = await import('/js/looks.js'), score = await import('/js/score.js'), ids = new Set(); let bells = 0;
      for (const [id, w] of Object.entries(dot.worlds)) { for (const x of w.words ?? []) { if (ids.has(x.id)) out.push(`word ${x.id} twice`); ids.add(x.id); } const n = w.rooms?.length ?? 0; if (n && id !== 'playground' && !w.garden && !w.company /* nobody counts there */ && w.rooms.some((r, i) => !(PAR[id]?.[i] > 0))) out.push(`${id}: par ${PAR[id]} for ${n} rooms`); }
      for (const id of DEEP) { const w = dot.worlds[id]; if (!w?.rooms?.length) out.push(`${id} is empty`); else { if (!w.pet) out.push(`${id} has no pet`); bells += w.bells ?? 0; } }
      const all = { ...dot.g.save, done: {}, marks: {}, bells: [], words: [...ids], stickers: STICKERS.map(s => s.id), far: Array(12).fill('x'), days: [] }; for (const [id, w] of Object.entries(dot.worlds)) { all.done[id] = w.rooms?.map(() => true) ?? []; all.marks[id] = all.done[id].map(() => 7); for (let i = 1; i <= (w.bells ?? 0); i++) all.bells.push(`${id}-${i}`); }
      const most = score.ink(all, dot.worlds, STICKERS), last = STEPS[STEPS.length - 1]; if (last > most * .8) out.push(`the last bottle at ${last} of ${most}`); return { out, most, last, bells };
    }, DEEP); console.log(`     ${odd.most} drops in the world, the last bottle at ${odd.last}`); assert.deepEqual(odd.out, []);
    // all but one room; then that room, and the end
    await p.eval(async DEEP => { const { finish } = await import('/js/save.js'); for (const id of DEEP) dot.worlds[id].rooms.forEach((_, i, R) => { if (id !== 'nobody' || i < R.length - 1) finish(id, i); }); dot.g.fall(0, 0); }, DEEP);
    await scene(p, 'below'); await p.until(() => dot.below.awake.size === 7, null, 30000); await p.wait(1500); await shot('e-lit'); await p.eval(() => dot.below.visit(dot.below.seat('nobody'))); await p.until(() => dot.g.scene === dot.world && dot.world.w.id === 'nobody' && !dot.g.veil);
    await solve(p); await p.next(); await p.until(() => dot.g.layer && !dot.g.veil); await p.wait(700); await shot('f-pet'); await p.next(); await scene(p, 'below'); await scene(p, 'waken', 30000); await p.eval(() => { dot.g.speed = 4; }); await p.until(() => dot.waken.open, null, 40000); await shot('g-woken');
    await p.page.mouse.move(width / 2, height * .45); await p.page.mouse.down(); await p.page.waitForSelector('#b-next:not([hidden])', { timeout: 40000 }); await p.page.mouse.up(); await shot('h-closer'); await p.next(); await scene(p, 'map'); await p.eval(() => dot.g.go(dot.waken)); assert.equal(await p.eval(() => dot.waken.open || dot.waken.hold || dot.g.pal.ground === '#fbf6ea'), false); await p.page.keyboard.press('Escape'); await scene(p, 'map'); /* and once more, from the start */ assert.equal(await p.eval(() => dot.g.save.woken && dot.g.save.stickers.includes('inside')), true);
    await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot?.g.scene); assert.equal(await p.eval(() => dot.g.save.woken && dot.g.save.fell), true);
    assert.deepEqual(p.errors, []); console.log('ok   below', size);
  } catch (e) { process.exitCode = 1; console.log('FAIL below', size, '\n     ', e.stack.split('\n').filter(l => !/node_modules/.test(l)).slice(0, 9).join('\n      '), p.errors.slice(0, 2).join('\n')); await shot('FAIL'); }
  await p.close();
}
await Promise.all([below(1280, 800), below(390, 844)]); await shut();
