// The four games against each other: played until somebody wins, and then once more.
import assert from 'node:assert/strict';
import { open, shut } from './lib.js';
delete process.env.HANDS;

const send = (p, type, id, q) => p.eval(([type, id, q]) => { document.getElementById('c').dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true, clientX: q.x, clientY: q.y, button: 0, buttons: 1 })); }, [type, id, q]);
const tap = async (p, q, id = 7) => { await send(p, 'pointerdown', id, q); await p.wait(25); await send(p, 'pointerup', id, q); await p.wait(40); }, say = p => p.eval(() => document.getElementById('say').textContent);
const points = (p, i) => p.eval(async i => [...(await import('/js/duet/against.js')).points(i)], i), won = p => p.eval(() => dot.world.won), ready = p => p.until(() => !dot.g.veil && !dot.g.stage.locked && dot.g.stage.nodes.length > 1);
const again = async (p, i) => { await p.page.waitForSelector('#b-next:not([hidden])'); assert.equal(await p.eval(i => dot.g.save.done.against[i], i), true); await p.page.click('#b-next', { force: true }); await p.until(() => !dot.world.won); assert.equal(await p.eval(() => dot.world.i), i, 'the same game again'); };
const line = (p, i) => p.eval(i => { const S = dot.g.stage, e = S.edges.find(e => e.i === i); return e && !e.falls && dot.g.pixel(S.at(e, .5)); }, i), rand = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(5);

const GAMES = [
  async (p, shot, w) => {
    const undo = async k => { const n = await p.eval(async k => { const { knot } = await import('/js/duet/rules.js'), B = dot.g.stage.nodes.filter(n => n.side === k); const all = Array.from({ length: 9 }, (_, i) => knot(i)), E = JSON.stringify(dot.g.stage.edges.filter(e => e.a.side === k).map(e => [e.a.i, e.b.i])); globalThis.K = all.find(g => JSON.stringify(g.edges) === E); return B.length; }, k);
      for (let i = 0; i < n && !await won(p); i++) { const [a, b] = await p.eval(([k, i]) => { const g = dot.g, n = g.stage.nodes.find(n => n.side === k && n.i === i), [u, v] = K.flat[i], s = k ? 1 : -1; return [n, g.tall ? { x: u * g.hw * .74, y: s * (g.hh * .5 + v * g.hh * .33) } : { x: s * (g.hw * .5 + u * g.hw * .34), y: v * g.hh * .74 }].map(q => g.pixel(q)); }, [k, i]); await send(p, 'pointerdown', 7 + k, a); for (let q = 1; q <= 5; q++) { await send(p, 'pointermove', 7 + k, { x: a.x + (b.x - a.x) * q / 5, y: a.y + (b.y - a.y) * q / 5 }); await p.wait(16); } await send(p, 'pointerup', 7 + k, b); await p.wait(40); } };
    await ready(p); if (w > 500) { const [a, x] = await p.eval(() => { const n = dot.g.stage.nodes.find(n => n.side === 1); return [dot.g.pixel(n), n.x]; }); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down(); await p.page.mouse.move(a.x + 60, a.y + 60, { steps: 4 }); await p.page.mouse.up(); assert(Math.abs(await p.eval(() => dot.g.stage.nodes.find(n => n.side === 1).x) - x) < 12, 'pink does not touch what is blue'); }
    await undo(0); await p.won(); await shot('won'); assert.deepEqual(await points(p, 0), [1, 0]); await again(p, 0); await ready(p); await undo(1); await p.won(); assert.deepEqual(await points(p, 0), [1, 1]);
  },
  async (p, shot) => {
    let sum = [0, 0]; for (let r = 0; r < 2; r++) { await ready(p); await p.wait(300); const L = Array.from({ length: 25 }, (_, i) => i).sort(() => rand() - .5); let moves = 0; for (const i of L) { if (await won(p)) break; const q = await line(p, i); await tap(p, q); moves++; if (moves === 1) { await tap(p, q); assert.equal(await p.eval(() => dot.g.stage.edges.filter(e => e.w !== 9).length), 1, 'a line that is taken is taken'); } if (moves === 9) await shot(`mid${r}`); } await p.won(); assert(moves >= 4 && moves <= 25); await shot(`won${r}`); const s = await points(p, 1); assert.equal(s[0] + s[1], r + 1); sum = s; if (!r) await again(p, 1); } assert.equal(sum[0] + sum[1], 2);
  },
  async (p, shot) => { // whoever goes second answers in the mirror, and wins. So the points go to and fro
    for (let r = 0; r < 2; r++) {
      await ready(p); const m = await p.eval(() => dot.g.stage.edges.length), half = m / 2, side = await p.eval(() => Object.fromEntries(dot.g.stage.edges.map(e => [e.i, e.side]))), first = r % 2; const wrong = Object.keys(side).map(Number).find(i => side[i] !== first); await tap(p, await line(p, wrong)); assert.equal(await p.eval(() => dot.g.stage.edges.length), m, 'nobody cuts what is not theirs');
      for (let k = 0; k < m && !await won(p); k++) { const mine = []; for (const i of Object.keys(side).map(Number)) if (side[i] === first && await line(p, i)) mine.push(i); if (!mine.length) break; const i = mine[Math.floor(rand() * mine.length)]; await tap(p, await line(p, i)); await p.wait(150); if (k === 0) await shot(`fall${r}`); await p.until(() => !dot.g.stage.locked || dot.world.won); if (await won(p)) break; const q = await line(p, (i + half) % m); assert(q, 'the answer in the mirror is still there'); await tap(p, q); await p.wait(100); await p.until(() => !dot.g.stage.locked || dot.world.won); }
      await p.won(); await shot(`won${r}`); assert.deepEqual(await points(p, 2), r ? [1, 1] : [0, 1]); if (!r) await again(p, 2);
    }
  },
  async (p, shot, w) => {
    await ready(p); const way = k => p.eval(k => { const T = dot.world.level.walkers, w = T.W[k], S = dot.g.stage, far = e => T.ways({ ...w, at: S.other(e, w.at) }).length, [e] = T.ways(w).sort((a, b) => far(b) - far(a)); if (!e) return null; const o = S.other(e, w.at), x = o.x - w.at.x, y = o.y - w.at.y; return { q: dot.g.pixel(o), d: Math.abs(x) > Math.abs(y) ? +(x > 0) : 2 + (y > 0) }; }, k), KEY = [['a', 'd', 'w', 's'], ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']];
    for (let i = 0; i < 40 && !await won(p); i++) { for (const k of [0, 1]) { const m = await way(k); if (m) w > 500 ? await p.page.keyboard.press(KEY[k][m.d]) : await tap(p, m.q, 7 + k); } if (i === 3) await shot('mid'); await p.wait(120); } await p.won(); await shot('won'); const s = await points(p, 3); assert(s[0] + s[1] <= 1);
    await again(p, 3); await ready(p); const n = await p.eval(() => dot.g.stage.nodes.length); assert.equal(n, 24, 'new ice'); await p.until(() => dot.world.won, null, 15000); assert.match(await say(p), /same moment|too long/); await shot('melted'); // nobody moves
  },
];
let bad = 0; const only = process.env.ROOM, todo = [[1280, 800], [390, 844]].flatMap(s => GAMES.map((fn, i) => ({ s, fn, i }))).filter(t => !only || +only === t.i + 1);
async function play({ s: [width, height], fn, i }) {
  const p = await open(`#against-${i + 1}`, { width, height, speed: 1.4 }), tag = `against-${i + 1} ${width}x${height}`, shot = n => p.shot(`against-${i + 1}-${width}-${n}`);
  try { await p.wait(500); await fn(p, shot, width); assert.equal(await p.eval(() => dot.g.save.bells.length + Object.keys(dot.g.save.best).filter(k => k !== 'against').length), 0); if (p.errors.length) throw Error(p.errors.slice(0, 2).join('\n')); console.log('ok  ', tag); }
  catch (e) { bad++; console.log('FAIL', tag, '\n     ', (e.stack ?? String(e)).split('\n').filter(l => !/node_modules|playwright-core/.test(l)).slice(0, 7).join('\n      '), p.errors.slice(0, 2).join('\n')); await shot('FAIL'); } await p.close();
}
await Promise.all(Array.from({ length: +process.env.JOBS || 2 }, async () => { while (todo.length) await play(todo.shift()); })); await shut(); process.exitCode = +!!bad;
