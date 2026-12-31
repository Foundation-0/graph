// Plays the real game with a real pointer. Used by every playthrough in this folder.
import { createRequire } from 'node:module';
import { serve } from '../../tools/serve.js';

const browsers = createRequire(import.meta.url)('playwright'); // require, so a global install works too
export const WITH = process.env.WITH || 'chromium'; // WITH=firefox plays in that one
const SOUND = { chromium: { args: ['--autoplay-policy=no-user-gesture-required'] }, firefox: { firefoxUserPrefs: { 'media.autoplay.default': 0, 'media.autoplay.blocking_policy': 0 } } }; // music without being asked for

const SLOW = 3; // the game's clock counts at most 1/24 second a picture, so on a busy machine it runs behind ours. Waiting longer hides nothing: what never comes still fails
const H = new Date().getUTCHours() - 12, NOON = H ? `Etc/GMT${H < 0 ? '' : '+'}${H}` : 'UTC'; // it is noon when a playthrough starts, and it goes on from there: between midnight and five the map has something of its own to say
let shared; // one server and one browser per process
const engine = () => shared ??= (async () => { const { server, port } = await serve(), browser = await browsers[WITH].launch(SOUND[WITH]); return { server, port, browser }; })();
export async function shut() { if (!shared) return; const { server, browser } = await shared; shared = null; await browser.close(); server.closeAllConnections?.(); server.close(); }

export async function open(hash = '', { width = 1280, height = 800, touch = false, speed = 1, shots = process.env.SHOTS } = {}) {
  const { port, browser } = await engine(), context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, deviceScaleFactor: 1, timezoneId: NOON });
  const page = await context.newPage(), errors = [], mine = hash.match(/^#([a-z]+)/)?.[1];
  // Another world being broken is not this playthrough's problem; its own playthrough will say so.
  const other = m => { const w = m.match(/world "(\w+)" would not wake/)?.[1]; return w ? w !== mine : /Failed to load resource/.test(m); };
  page.on('pageerror', e => errors.push(String(e.stack ?? e))); page.on('console', m => { if (m.type() === 'error' && !other(m.text())) errors.push(m.text()); });
  await page.goto(`http://localhost:${port}/${hash}`); await page.waitForFunction(() => globalThis.dot?.g.scene); await page.evaluate(async ([s, pen]) => { dot.g.speed = s; if (!pen) return; dot.g.save.look.pen = pen; const { PENS, take } = await import('/js/pens.js'), hand = (await import('/js/ink.js')).pen; take(pen); /* the room is there already, and drawn with the old one */ if (!Object.hasOwn(PENS, pen) || hand.line !== (PENS[pen].line ?? null)) throw Error('not drawing with ' + pen); }, [speed, process.env.PEN]);
  const me = {
    page, errors,
    // expr: a function (as source) run in the page that returns a point {x, y} in game units, or a node
    async px(fn, arg) { const p = await page.evaluate(([f, a]) => { const q = (0, eval)(`(${f})`)(a, dot.g.stage, dot.g); if (!q) throw Error('no point from ' + f); return dot.g.pixel(q); }, [String(fn), arg]); if (!Number.isFinite(p.x)) throw Error('bad point from ' + fn); return p; },
    async tap(fn, arg) { const p = await me.px(fn, arg); if (second()) return finger([p]); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.waitForTimeout(25); await page.mouse.up(); await page.waitForTimeout(30); },
    async drag(from, to, arg, steps = 9) { const a = await me.px(from, arg); if (second()) return finger([a, ...Array.from({ length: steps }, () => [to, arg])], steps, a); await page.mouse.move(a.x, a.y); await page.mouse.down(); const b = await me.px(to, arg); await page.mouse.move(b.x, b.y, { steps }); await page.waitForTimeout(40); const c = await me.px(to, arg); await page.mouse.move(c.x, c.y); await page.mouse.up(); await page.waitForTimeout(40); },
    eval: (fn, arg) => page.evaluate(fn, arg),
    wait: ms => page.waitForTimeout(ms),
    until: (fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout: timeout * SLOW }),
    async bell() { await page.click('#b-nope'); },
    async won(timeout = 20000) { await page.waitForFunction(() => dot.world.won, null, { timeout: timeout * SLOW }); },
    async next() { await page.waitForSelector('#b-next:not([hidden])', { timeout: 20000 * SLOW }); await page.click('#b-next', { force: true }); await page.waitForTimeout(100); },
    async shot(name) { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); },
    async close() { await context.close(); },
  };
  // HANDS=2: two people play, turn and turn about. The second one is a finger (js/two.js)
  let n = 0; const pair = process.env.HANDS === '2', second = () => pair && n++ % 2 === 1; if (pair) await page.evaluate(async () => (await import('/js/two.js')).start(true));
  const send = (type, p) => page.evaluate(([type, p]) => { document.getElementById('c').dispatchEvent(new PointerEvent(type, { pointerId: 77, pointerType: 'touch', isPrimary: false, bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, button: type === 'pointermove' ? -1 : 0, buttons: 1 })); }, [type, p]);
  const finger = async ([p, ...way], steps = 0, a) => { await send('pointerdown', p); await page.waitForTimeout(25); if (way.length) { const b = await me.px(...way[0]); for (let i = 1; i <= steps; i++) await send('pointermove', { x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps }); await page.waitForTimeout(40); p = await me.px(...way[0]); await send('pointermove', p); } await send('pointerup', p); await page.waitForTimeout(way.length ? 40 : 30); };
  return me;
}
// Run {roomNumber: async play => {...}} for a world, each room fresh, on a laptop and a phone. Exits non-zero on failure.
// ROOM=2 plays one room. SHOTS=dir saves before/after pictures (<world>-<room>-<width>-a/b.png). JOBS sets how many play at once. PEN=chain draws everything with that pen (js/pens.js).
export async function playWorld(id, rooms, { sizes = [[1280, 800], [390, 844]], speed = 2 } = {}) {
  let bad = 0; const only = process.env.ROOM, todo = sizes.flatMap(([width, height]) => Object.entries(rooms).filter(([n]) => !only || only === n).map(([n, fn]) => ({ width, height, n, fn })));
  const one = async ({ width, height, n, fn }) => {
    const play = await open(`#${id}-${n}`, { width, height, speed }), tag = `${id}-${n} ${width}x${height}`;
    try { await play.wait(700); await play.shot(`${id}-${n}-${width}-a`); await fn(play); await play.won(); if (process.env.TOUCHES) console.log('touches', `${id}-${n}`, await play.eval(() => dot.world.touches)); await play.wait(500); await play.shot(`${id}-${n}-${width}-b`); if (play.errors.length) throw Error(play.errors.join('\n')); console.log('ok  ', tag); }
    catch (e) { bad++; console.log('FAIL', tag, '\n     ', e.message.split('\n').slice(0, 4).join('\n      '), play.errors.slice(0, 2).join('\n')); await play.shot(`${id}-${n}-${width}-FAIL`); }
    await play.close();
  };
  await Promise.all(Array.from({ length: +process.env.JOBS || 2 }, async () => { while (todo.length) await one(todo.shift()); }));
  await shut(); if (bad) process.exitCode = 1; return bad;
}
