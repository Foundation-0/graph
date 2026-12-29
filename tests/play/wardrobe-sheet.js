// Contact sheets of everything in js/wardrobe.js and js/album-art.js, to LOOK at. Not a test: it only fails if a picture throws.
// SHOTS=dir node tests/play/wardrobe-sheet.js [who trail stickers ghosts looks small map strip speed]   ONLY=cat,owl shows a few, larger. T=3.2 sets the clock.
import { writeFileSync } from 'node:fs';
import { open, shut } from './lib.js';

const dir = process.env.SHOTS, // without it, nothing is kept: it only checks that every picture can be drawn
  only = process.env.ONLY?.split(','), T = +(process.env.T ?? 3.2), want = process.argv.slice(2), all = !want.length, has = k => all || want.includes(k);
const play = await open('#map', { width: 1280, height: 800 }); await play.wait(300);
// Draws in the page, on a canvas nobody sees, and hands the picture over.
const sheet = async (name, fn, arg = {}) => {
  const { url, errs, notes } = await play.eval(async ([src, arg]) => {
    const [ink, util, critter, W, A, L, S, idx, deep] = await Promise.all(['ink', 'util', 'critter', 'wardrobe', 'album-art', 'looks', 'stickers', 'worlds/index', 'deep/index'].map(f => import(`/js/${f}.js`))), errs = [];
    const c = document.createElement('canvas'), M = { ...ink, ...util, ...critter, ...W, ...A, ...L, ...S, ...idx, ...deep, c, errs, notes: [], size(w, h, bg = '#fbf6ea') { c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); return x; }, safe(what, f, x) { x.save(); try { f(); } catch (e) { errs.push(`${what}: ${e.stack.split('\n').slice(0, 3).join(' ')}`); } x.restore(); } };
    await (0, eval)(`(${src})`)(M, arg); return { url: c.toDataURL('image/png'), errs, notes: M.notes };
  }, [String(fn), { only, T, ...arg }]);
  dir && writeFileSync(`${dir}/sheet-${name}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log('sheet', name, errs.length ? '\n  ' + [...new Set(errs)].join('\n  ') : 'ok', ...notes.map(n => '\n  ' + n)); if (errs.length) process.exitCode = 1;
};

if (has('who')) {
  await sheet('who', (M, { only, T }) => { // every mood large, then real size on many grounds
    const L = M.LOOKS.filter(l => l.kind === 'who' && (!only || only.includes(l.id))), x = M.size(1500, L.length * 170), D = ['#fbf6ea', '#ffd400', '#0b090d', '#3f6bff'];
    L.forEach((l, i) => {
      const y = i * 170 + 74, gifts = Object.assign([], { who: M.WHO[l.id] });
      ['calm', 'happy', 'sad', 'wow', 'sleep'].forEach((mood, k) => { x.fillStyle = D[k % 4]; x.fillRect(k * 160, i * 170, 160, 170); M.safe(l.id, () => M.hero(x, k * 160 + 80, y, 46, T + k * .7, { mood, gifts, face: k % 2 ? -1 : 1, walking: k === 1, step: T * 9 }), x); });
      D.forEach((d, k) => { x.fillStyle = d; x.fillRect(800 + k * 90, i * 170, 90, 170); M.safe(l.id, () => { M.hero(x, 822 + k * 90, y - 20, 14, T, { gifts }); M.hero(x, 862 + k * 90, y - 20, 20, T + 1, { gifts, walking: true, step: T * 9, mood: 'happy', face: -1 }); M.hero(x, 840 + k * 90, y + 50, 10, T, { gifts }); }, x); });
      const on = ['sixes', 'tangle', 'crowds', 'pairs', 'paint', 'ripples', 'trees', 'hands', 'arrows', 'visits', 'rivers', 'disguises', 'walk', 'dot'].map(id => M.worlds[id].gift);
      x.fillStyle = '#fbf6ea'; x.fillRect(1160, i * 170, 170, 170); M.safe(l.id, () => M.hero(x, 1245, y - 4, 34, T, { gifts: Object.assign([...on], { who: M.WHO[l.id] }) }), x);
      x.fillStyle = '#0b090d'; x.fillRect(1330, i * 170, 170, 170); M.safe(l.id, () => M.hero(x, 1415, y - 4, 34, T, { gifts: Object.assign([...on], { who: M.WHO[l.id] }), walking: true, step: 2 }), x);
      M.text(x, l.id, 6, i * 170 + 158, 14, { align: 'left' });
    });
  });
}
if (has('trail')) await sheet('trail', (M, { only, T }) => {
  const L = M.LOOKS.filter(l => l.kind === 'trail' && l.id !== 'none' && (!only || only.includes(l.id))), x = M.size(1300, L.length * 200);
  L.forEach((l, i) => [['#fbf6ea', 0], ['#0b090d', 1]].forEach(([bg, dark], k) => { // the same walk, on paper and in the dark, at the sizes both maps use
    x.fillStyle = bg; x.fillRect(k * 650, i * 200, 650, 200); const r = dark ? 17 : 14, P = []; for (let q = 0; q < 44; q++) { const f = q / 43, a = f * 9; P.push({ x: k * 650 + 40 + f * 500, y: i * 200 + 100 + Math.sin(a) * 50, k: q, age: 1 - f }); }
    M.safe(l.id, () => { for (const p of P) { x.save(); M.TRAIL[l.id](x, p.x, p.y, r, { k: p.k, age: p.age, t: T, dir: 1, dark: !!dark }); x.restore(); } M.hero(x, k * 650 + 552, i * 200 + 100 + Math.sin(9) * 50 - 32, 20, T, { walking: true, step: 3, mood: 'happy' }); }, x); if (!k) M.text(x, l.id, 8, i * 200 + 16, 14, { align: 'left' });
  }));
});
if (has('stickers') || has('ghosts')) for (const have of [true, false]) if (has(have ? 'stickers' : 'ghosts')) await sheet(have ? 'stickers' : 'ghosts', (M, { only, T, have }) => {
  const L = M.STICKERS.filter(s => !only || only.includes(s.id)), big = L.length < 13, k = big ? 2.1 : 1.25, w = 160 * k, n = big ? 4 : 7, x = M.size(n * w, Math.ceil(L.length / n) * (w + 18), '#f3ead6');
  L.forEach((s, i) => { const X = (i % n + .5) * w, Y = Math.floor(i / n) * (w + 18) + w / 2; M.safe(s.id, () => { x.translate(X, Y); x.scale(k, k); M.sticker(x, s, T + i * .37, { have }); }, x); x.strokeStyle = '#0002'; x.beginPath(); x.arc(X, Y, 75 * k, 0, 7); x.stroke(); M.text(x, s.id, X, Y + w / 2 + 6, 14); });
}, { have });
if (has('small')) await sheet('small', (M, { T }) => { const x = M.size(1040, 700, '#f3ead6'); M.STICKERS.forEach((s, i) => M.safe(s.id, () => { x.translate(50 + (i % 11) * 92, 50 + Math.floor(i / 11) * 92); x.scale(.55, .55); M.sticker(x, s, T); }, x)); M.LOOKS.forEach((s, i) => M.safe(s.id, () => { x.translate(50 + (i % 14) * 72, 430 + Math.floor(i / 14) * 80); x.scale(.46, .46); M.look(x, s, T); }, x)); });
if (has('looks')) for (const have of [true, false]) await sheet(have ? 'looks' : 'looks-not', (M, { only, T, have }) => {
  const L = [...M.LOOKS, ...M.DEEP.map(a => ({ kind: 'pet', id: a.id })), ...M.ATLAS.filter(a => a.id !== 'playground').map(a => ({ kind: 'wear', id: a.id }))].filter(s => !only || only.includes(s.id) || only.includes(s.kind)), k = L.length < 13 ? 2 : 1.15, w = 160 * k, n = L.length < 13 ? 4 : 9, x = M.size(n * w, Math.ceil(L.length / n) * (w + 18), '#f3ead6');
  L.forEach((s, i) => { const X = (i % n + .5) * w, Y = Math.floor(i / n) * (w + 18) + w / 2; M.safe(s.kind + ':' + s.id, () => { x.translate(X, Y); x.scale(k, k); M.look(x, s, T + i * .37, { have }); }, x); x.strokeStyle = '#0002'; x.beginPath(); x.arc(X, Y, 75 * k, 0, 7); x.stroke(); M.text(x, `${s.kind}:${s.id}`, X, Y + w / 2 + 6, 13); });
}, { have });
// Eight moments of each, to see that it lives (and that no moment of it is ugly).
if (want.includes('strip')) await sheet('strip', (M, { only }) => { const L = [...M.STICKERS.map(s => [s, M.sticker]), ...M.LOOKS.map(l => [l, M.look])].filter(([s]) => only?.includes(s.id)), x = M.size(8 * 170, L.length * 164, '#f3ead6'); L.forEach(([s, f], i) => { for (let k = 0; k < 8; k++) M.safe(s.id, () => { x.translate(85 + k * 170, 82 + i * 164); x.scale(1.06, 1.06); f(x, s, k * .83 + .2); }, x); }); });
// What a whole page of them costs, a frame. With a processor doing all the painting, so a phone does better.
if (want.includes('speed')) await sheet('speed', (M) => { const x = M.size(900, 900), time = (name, L, f) => { const o = L.map(s => { const a = performance.now(); for (let i = 0; i < 20; i++) { x.save(); x.translate(200, 200); x.scale(1.2, 1.2); f(x, s, i * .31); x.restore(); } x.getImageData(0, 0, 1, 1); return [s.id, (performance.now() - a) / 20]; }).sort((a, b) => b[1] - a[1]); M.notes.push(`${name}: ${o.reduce((s, q) => s + q[1], 0).toFixed(1)} ms for all ${L.length}; slowest ${o.slice(0, 6).map(q => q[0] + ' ' + q[1].toFixed(2)).join(', ')}`); }; time('stickers', M.STICKERS, M.sticker); time('looks', M.LOOKS, M.look); time('heroes', M.LOOKS.filter(l => l.kind === 'who'), (c, l, t) => M.hero(c, 0, 0, 25, t, { gifts: Object.assign([], { who: M.WHO[l.id] }) })); time('sixty marks', M.LOOKS.filter(l => M.TRAIL[l.id]), (c, l, t) => { for (let k = 0; k < 60; k++) { c.save(); M.TRAIL[l.id](c, k * 14 - 100, Math.sin(k) * 20, 14, { k, age: 1 - k / 60, t, dir: 1 }); c.restore(); } }); });
// The real maps, on every paper, on a laptop and a phone: a few worlds awake, a hero with a trail.
if (has('map')) for (const [width, height] of [[1280, 800], [390, 844]]) {
  const p = await open('', { width, height }); await p.eval(() => { const m = dot.g.save; for (const [k, v] of Object.entries({ dot: [1, 1, 1, 1, 1, 1, 1], hands: [1, 1, 1], ripples: [1, 1] })) m.done[k] = v.map(Boolean); m.woke.push('dot', 'hands', 'ripples', 'walk', 'disguises', 'trees'); });
  await p.eval(() => { localStorage.setItem('a-dot-went-for-a-walk', JSON.stringify(dot.g.save)); }); await p.page.goto(p.page.url().replace(/#.*|$/, '#map')); await p.page.reload(); await p.page.waitForFunction(() => globalThis.dot?.map?.N); await p.wait(2500);
  for (const id of only ?? await p.eval(async () => Object.keys((await import('/js/wardrobe.js')).PAPERS))) { const ms = await p.eval(async id => { const { g, map } = dot; g.save.look.paper = id; map.repaper(); g.say(''); await new Promise(r => setTimeout(r, 400)); const F = g.full, c = document.createElement('canvas'); c.width = innerWidth * 2; c.height = innerHeight * 2; const x = c.getContext('2d'), k = g.s * 2; x.setTransform(k, 0, 0, k, g.ox * 2, g.oy * 2); let a = performance.now(); for (let i = 0; i < 10; i++) map.paper.back?.(x, F, g.t + i / 12); x.getImageData(0, 0, 1, 1); return (performance.now() - a) / 10; }, id); if (dir) await p.page.screenshot({ path: `${dir}/map-${id}-${width}.png` }); console.log('map', id, width, ms.toFixed(1) + ' ms a sheet'); }
  if (p.errors.length) { console.log(p.errors.slice(0, 5).join('\n')); process.exitCode = 1; } await p.close();
}
if (play.errors.length) { console.log(play.errors.slice(0, 5).join('\n')); process.exitCode = 1; }
await play.close(); await shut();
