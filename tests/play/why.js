// The question mark: says what to do to whoever is new, opens a card, keeps the reason until the room is solved, and does all that in every room.
import assert from 'node:assert/strict';
import { NOTES } from '../../js/notes.js';
import { open, shut } from './lib.js';
delete process.env.HANDS;

const say = p => p.eval(() => document.getElementById('say').textContent), card = p => p.eval(() => { const n = document.getElementById('note'); return n.hidden ? null : [...n.querySelectorAll('section')].map(s => [s.className, ...[...s.querySelectorAll('p')].map(q => q.textContent)]); }), badge = p => p.eval(() => { const b = document.getElementById('b-why'); return b.hidden ? null : b.textContent; });
const TESTS = {
  async 'new here: told what to do, once the room has had its say'(p) {
    await p.eval(() => dot.g.open('pairs', 6)); await p.until(() => !dot.g.veil && dot.world.i === 6); const own = await say(p); assert.notEqual(own, NOTES.pairs[6][0]); await p.until(t => document.getElementById('say').textContent === t, NOTES.pairs[6][0]);
    // somebody who has nothing in their hands for a long time is told again
    await p.eval(() => dot.g.say('something else.')); await p.until(t => document.getElementById('say').textContent === t, NOTES.pairs[6][0], 25000);
    // whoever has solved it is left in peace
    await p.eval(() => { dot.g.save.done.pairs = [1, 1, 1, 1, 1, 1, 1].map(Boolean); dot.world.room(6); }); await p.wait(300); await p.eval(() => dot.g.say('something else.')); await p.wait(3500); assert.equal(await say(p), 'something else.');
  },
  async 'the card: what to do now, why afterwards'(p) {
    await p.eval(() => dot.g.open('walk', 2)); await p.until(() => !dot.g.veil && dot.world.i === 2); await p.wait(400); assert.equal(await badge(p), '?'); await p.page.click('#b-why'); let C = await card(p); assert.deepEqual(C[0], ['todo', NOTES.walk[2][0], 'if you are sure that it cannot be done, ring the bell.']); assert.equal(C[1][0], 'why shut'); assert(!JSON.stringify(C).includes('königsberg')); await p.wait(300); await p.shot(`why-${p.width}-todo`);
    const t = await p.eval(() => dot.world.tries); await p.page.mouse.click(p.width / 2, 90); await p.wait(60); assert.equal(await card(p), null, 'a touch beside it shuts it'); assert.deepEqual(await p.eval(() => [dot.world.tries, !!dot.g.layer]), [t, false], 'and is no try');
    await p.page.click('#b-why'); await p.page.keyboard.press('Escape'); assert.equal(await card(p), null); assert.equal(await p.eval(() => dot.g.scene === dot.world && dot.world.i), 2, 'escape shuts the card and does not leave the room');
    await p.bell(); await p.won(40000); await p.until(() => document.getElementById('b-why').textContent === 'why?'); await p.wait(900); await p.shot(`why-${p.width}-won`); await p.page.click('#say'); C = await card(p); assert.deepEqual(C[0], ['why', NOTES.walk[2][1]]); await p.wait(300); await p.shot(`why-${p.width}-why`); await p.page.click('#note .close'); assert.equal(await card(p), null); for (let k = 0; k < 4 && await p.eval(() => dot.world.i) !== 3; k++) { await p.next(); await p.wait(900); } /* a word is caught on the way */ await p.until(() => dot.world.i === 3); assert.equal(await badge(p), '?');
  },
  async 'the room waits while somebody reads'(p) {
    await p.eval(() => { location.hash = '#against-4'; }); await p.until(() => dot.g.stage?.nodes.length === 24 && !dot.g.veil && !dot.g.stage.locked); await p.page.click('#b-why'); await p.wait(3000); assert.equal(await p.eval(() => dot.world.won), false, 'the ice waits as well'); await p.page.click('#note .close'); await p.until(() => dot.world.won);
    await p.page.click('#b-map').catch(() => {}); await p.until(() => dot.g.scene !== dot.world); assert.equal(await badge(p), null, 'there is no question mark outside');
  },
  async 'what was going to happen in a second waits as well'(p) {
    // rivers 3: the last cut is made, and the room is about to say so
    await p.eval(() => { location.hash = '#rivers-3'; }); await p.until(() => dot.world.w?.id === 'rivers' && dot.world.i === 2 && !dot.g.veil); await p.wait(1500); const saw = async () => { const [x, y] = await p.eval(() => { const q = dot.world.level.hint()[0].from, r = document.getElementById('c').getBoundingClientRect(); return [r.x + dot.g.ox + q.x * dot.g.s, r.y + dot.g.oy + q.y * dot.g.s]; }); await p.page.mouse.click(x, y); await p.wait(120); };
    const cuts = await p.eval(async () => { const { NETS, solve } = await import('/js/worlds/rivers.js'); return solve(NETS.three.P.length, NETS.three.E).cut.length; }); for (let i = 1; i < cuts; i++) await saw(); assert.equal(await p.eval(() => dot.world.won), false); await p.eval(() => { dot.g.speed = .4; }); await saw(); await p.page.click('#b-why'); const at = await p.eval(() => { dot.g.speed = 2; return [dot.g.t, dot.g.jobs.size]; }); assert(at[1] > 0, 'something is on its way');
    await p.wait(2500); assert.deepEqual(await p.eval(() => [dot.world.won, dot.g.t, dot.g.jobs.size]), [false, ...at], 'no time goes by'); let C = await card(p); assert.deepEqual([C[0][0], C[1][0]], ['todo', 'why shut']); assert.equal(await badge(p), '?');
    await p.page.click('#note .close'); await p.until(() => dot.world.won); assert.equal(await badge(p), 'why?'); await p.page.click('#b-why'); C = await card(p); assert.deepEqual(C[0], ['why', NOTES.rivers[2][1]]); await p.page.click('#note .close');
    // a room about to begin again does not do so behind the card either
    await p.eval(() => dot.world.room(1)); await p.wait(300); await p.eval(() => { dot.again = 0; dot.g.after(.5, () => { dot.again++; }); document.getElementById('b-why').click(); }); await p.wait(1200); assert.equal(await p.eval(() => dot.again), 0); await p.page.click('#note .close'); await p.until(() => dot.again === 1);
    // should a room be solved all the same, the open card knows
    await p.page.click('#b-why'); await p.eval(() => dot.g.win({ say: 'done.' })); C = await card(p); assert.deepEqual([C.length, ...C[0]], [2, 'why', NOTES.rivers[1][1]]); assert.equal(await badge(p), 'why?'); await p.page.click('#note .close'); assert.equal(await p.eval(() => dot.g.layer), null);
    // back in a room that was solved before: the reason first, and the mark says so
    await p.eval(() => dot.world.room(1)); await p.wait(200); assert.deepEqual([await p.eval(() => dot.world.won), await badge(p)], [false, 'why?']); await p.page.click('#b-why'); C = await card(p); assert.deepEqual(C.map(c => c[0]), ['why', 'todo']); await p.page.click('#note .close');
    // somewhere else, straight from the card: the curtain does not wait
    await p.eval(() => dot.world.room(3)); await p.wait(200); await p.page.click('#b-why'); await p.eval(() => { location.hash = '#walk-1'; }); await p.until(() => dot.world.w?.id === 'walk' && !dot.g.veil && !dot.g.layer); assert.equal(await card(p), null); assert.equal(await badge(p), '?');
  },
  async 'every room has one, and it fits'(p) {
    await p.eval(async () => { const { dig } = await import('/js/deep/index.js'); await dig(); }); const bad = [];
    for (const [id, L] of Object.entries(NOTES)) { await p.eval(id => { location.hash = `#${id}-1`; }, id); await p.until(id => dot.g.scene === dot.world && dot.world.w?.id === id && !dot.g.veil, id); const n = await p.eval(() => dot.world.w.rooms.length); assert.equal(n, L.length, id);
      for (let i = 0; i < n; i++) { const r = await p.eval(async ([i, todo]) => { dot.world.room(i); dot.g.say(todo); await new Promise(f => setTimeout(f, 60)); document.getElementById('b-why').click(); const s = document.getElementById('say'), c = document.querySelector('#note .card')?.getBoundingClientRect(), t = document.querySelector('#note .todo p')?.textContent, q = parseFloat(getComputedStyle(s).fontSize); const out = { t, lines: Math.round((s.clientHeight - 15) / (q * 1.25)), h: c?.height ?? 0, W: innerHeight }; document.querySelector('#note .close')?.click(); return out; }, [i, L[i][0]]); if (r.t !== L[i][0] || r.lines > 4 || r.h > r.W - 20) bad.push([id, i + 1, r]); } }
    assert.deepEqual(bad, []);
  },
};
let bad = 0; const only = process.env.ROOM, todo = [[1280, 800], [390, 844]].flatMap(s => Object.entries(TESTS).map(([name, fn], i) => ({ s, name, fn, i }))).filter(t => !only || +only === t.i + 1);
async function play({ s: [width, height], name, fn, i }) {
  const p = await open(i === 2 ? '#table' : '#map', { width, height, speed: 2 }), tag = `why: ${name} ${width}`; p.width = width;
  try { await p.wait(700); await fn(p); if (p.errors.length) throw Error(p.errors.slice(0, 2).join('\n')); console.log('ok  ', tag); }
  catch (e) { bad++; console.log('FAIL', tag, '\n     ', (e.stack ?? String(e)).split('\n').filter(l => !/node_modules|playwright-core/.test(l)).slice(0, 14).join('\n      '), p.errors.slice(0, 2).join('\n')); await p.shot(`why-${width}-${i + 1}-FAIL`); } await p.close();
}
await Promise.all(Array.from({ length: +process.env.JOBS || 2 }, async () => { while (todo.length) await play(todo.shift()); })); await shut(); process.exitCode = +!!bad;
