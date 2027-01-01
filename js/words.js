// The cabinet: every word you caught, still moving.
import { g } from './game.js';
import { ATLAS, worlds } from './worlds/index.js';
import { save } from './save.js';
import { reveal } from './world.js';
import { DEEP } from './deep/index.js';
import { BEDS } from './garden/index.js';
import { friends } from './company/index.js';
import { blob } from './ink.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id), BELL = '<path d="M20 4v3M8 29c4-3 3-9 4-14 2-10 14-10 16 0 1 5 0 11 4 14Z"/><path d="M16 29a4 4 0 0 0 8 0"/>';
let live = [], raf = 0, seen;
export function openWords(back) { // back: {id, top}, the word we have just looked at
  if (g.scene?.path) { g.scene.path = []; g.scene.target = null; } // whoever was on the way stops at the next dot and waits
  const places = [...ATLAS, ...(save.sown ? BEDS : []), ...friends(), ...(save.fell ? DEEP : [])], all = places.flatMap(a => (worlds[a.id]?.words ?? []).map(x => ({ w: worlds[a.id], x }))), got = new Set(save.words), have = all.filter(o => got.has(o.x.id)).length, el = $('words');
  const bells = places.reduce((s, a) => s + (worlds[a.id]?.bells ?? 0), 0);
  el.innerHTML = `<button class="b close" id="w-close" aria-label="Back"><svg viewBox="0 0 40 40"><path d="M10 10l20 20M30 10 10 30"/></svg></button><h1></h1><p class="bells" role="img"></p><div class="all"></div>`;
  el.querySelector('h1').textContent = have ? `${have} of ${all.length} words caught` : 'no words yet. go and catch some.';
  const B = el.querySelector('.bells'); B.setAttribute('aria-label', `${save.bells.length} impossible things proved impossible`); B.innerHTML = Array.from({ length: Math.max(bells, save.bells.length) }, (_, i) => `<svg viewBox="0 0 40 40" class="${i < save.bells.length ? 'got' : 'not'}">${BELL}</svg>`).join('');
  const box = el.querySelector('.all'); live = [];
  for (const { w, x } of all) { const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span'), ok = got.has(x.id); if (w.deep) b.className = 'under'; c.width = c.height = 320; b.append(c, n); n.textContent = ok ? x.word ?? x.id : '?'; b.disabled = !ok; if (!ok) b.setAttribute('aria-label', 'a word you have not caught'); box.append(b); const it = { b, c, x, w, ok, vis: true, t: Math.random() * 3 }; live.push(it); b.onclick = () => { if (g.veil) return; sound.unlock(); const top = el.scrollTop; close(false); $('maphud').hidden = true; reveal(w, x, () => { g.layer = null; g.say(''); $('maphud').hidden = false; openWords({ id: x.id, top }); }); }; }
  seen?.disconnect(); seen = new IntersectionObserver(es => es.forEach(e => { const it = live.find(i => i.b === e.target); if (it) it.vis = e.isIntersecting; }), { root: el }); live.forEach(i => seen.observe(i.b));
  el.hidden = false; $('maphud').inert = true; $('w-close').onclick = () => close(); el.scrollTop = back?.top ?? 0; (live.find(i => i.x.id === back?.id)?.b ?? $('w-close')).focus({ preventScroll: true }); sound.whoosh(.3); let last = performance.now(); cancelAnimationFrame(raf);
  const tick = now => { raf = requestAnimationFrame(tick); if (g.scene && 'idle' in g.scene) g.scene.idle = 0; const dt = Math.min(.05, (now - last) / 1000); if (now - last < 30) return; last = now; for (const i of live) if (i.vis) { i.t += dt; const c = i.c.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 320, 320); c.setTransform(1.8, 0, 0, 1.8, 160, 160); if (i.ok) { try { i.x.mini?.(c, i.t, i.w.pal); } catch { /* fine */ } } else { c.fillStyle = '#15110d22'; c.fill(blob(0, 0, 34, { seed: i.x.id.length })); } } }; raf = requestAnimationFrame(tick);
}
export function close(focus = true) { cancelAnimationFrame(raf); seen?.disconnect(); $('words').hidden = true; $('maphud').inert = false; if (focus) $('b-words').focus(); }
addEventListener('keydown', e => { if ($('words').hidden) return; e.stopImmediatePropagation(); if (e.key === 'Escape') close(); }, true); // while it is open the map hears nothing
