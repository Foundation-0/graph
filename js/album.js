// The album: how much ink there is, what fell out of the bottle, who the dot is today, and what is still missing.
// Presents out of the bottle are unwrapped on the canvas, one at a time (reveal in js/world.js); after that it is a page like the cabinet of words.
import { g } from './game.js';
import { sound } from './sound.js';
import { TAU, clamp, ease, hash, lerp } from './util.js';
import { INK, PAPER, blob, boil, print, rope } from './ink.js';
import { critter, hero, heroFace } from './critter.js';
import { fitSpell } from './letters.js';
import { save, keep, add, roomDone, worldDone } from './save.js';
import { KINDS, LOOKS, STEPS, key } from './looks.js';
import { FOUND, NEAT, OWN, level, marksOf, owns } from './score.js';
import { TIERS, aim, all as total, known, least, medal, most, points, swift, tier } from './mastery.js';
import { STICKERS } from './stickers.js';
import { ink, onInk, tell } from './feats.js';
import { ATLAS, worlds } from './worlds/index.js';
import { DEEP } from './deep/index.js';
import { BEDS, known as sprung } from './garden/index.js';
import { CREW, friends, isFriend } from './company/index.js';
import { put, worn } from './company/clothes.js';
import { NUMBER } from './garden/stars-maths.js';
import { BOOKS, found as leaves, full } from './company/books.js';
import { PAPERS, TRAIL } from './wardrobe.js';
import { INSTEAD, covered } from './closet.js';
import { reveal, wear } from './world.js';
import { isOpen, map } from './map.js';
import { below, deepOpen } from './deep/map.js';
import { BONE } from './deep/cut.js';
import * as art from './album-art.js';
import { open as openSuitcase } from './suitcase.js';

const $ = id => document.getElementById(id), finished = id => worldDone(worlds[id] ?? {}), { look } = save;
for (const kind of ['who', 'hat', 'nose', 'hand', 'trail', 'pen', 'paper', 'voice']) if (!LOOKS.some(l => l.kind === kind && l.id === look[kind])) look[kind] = LOOKS.find(l => l.kind === kind).id; // nobody can wear what is not in the wardrobe
if (!DEEP.some(a => a.id === look.pet) && !LOOKS.some(l => l.kind === 'pet' && l.id === look.pet)) look.pet = null; if (!Array.isArray(look.off)) look.off = [];
export const mine = (l, n = ink()) => owns(l.by, save, n, finished);
export const unopened = () => { const n = ink(); return LOOKS.filter(l => Object.keys(l.by).length && !save.seen.includes(key(l)) && mine(l, n)); };

// ── the little bottle among the buttons of the map
function badge() { const n = ink(), L = level(n, STEPS), k = unopened().length; $('ink-level').setAttribute('transform', `translate(0 ${36 - 22 * L.f})`); $('b-ink').title = `${n} drops of ink`; $('b-ink').setAttribute('aria-label', `Ink, stickers and what to wear. ${n} drops${k ? `, ${k} new` : ''}`); $('ink-new').hidden = !k; $('ink-new').textContent = k; }
export function bottle() { onInk(() => { badge(); refresh(); }); badge(); }

// ── ink with some weight to it: a row of springs, each pulling at its neighbours, and a lean from side to side
class Sea {
  constructor(n = 26) { this.n = n; this.h = new Float32Array(n); this.v = new Float32Array(n); this.lean = this.lv = 0; this.cork = this.cv = 0; this.drops = []; this.wow = 0; }
  kick(x, p) { for (let i = 0; i < this.n; i++) this.v[i] -= p * Math.exp(-(((i / (this.n - 1) * 2 - 1) - x) ** 2) * 9); this.lv -= p * x * .012; } // x: -1..1 across the bottle
  slosh(p = 1) { this.lv += (Math.random() < .5 ? -1 : 1) * 3.4 * p; this.kick(Math.random() * 1.4 - .7, 420 * p); this.cv = -330 * p; this.wow = 1.2; for (let i = 0; i < 7; i++) this.drops.push({ x: (Math.random() - .5) * 30, y: -88, vx: (Math.random() - .5) * 260, vy: -(180 + Math.random() * 260) * p, r: 4 + Math.random() * 6 }); }
  step(dt) {
    const { h, v, n } = this, s = Math.max(1, Math.ceil(dt * 120)), d = dt / s; this.wow = Math.max(0, this.wow - dt);
    for (let k = 0; k < s; k++) { for (let i = 0; i < n; i++) v[i] = (v[i] + ((h[i ? i - 1 : 1] + h[i < n - 1 ? i + 1 : n - 2] - 2 * h[i]) * 1500 - h[i] * 60) * d) * (1 - 1.5 * d); for (let i = 0; i < n; i++) h[i] += v[i] * d; this.lv = (this.lv - this.lean * 70 * d) * (1 - 1.7 * d); this.lean += this.lv * d; this.cv += 1100 * d; this.cork += this.cv * d; if (this.cork > 0) { this.cork = 0; this.cv = this.cv > 90 ? -this.cv * .3 : 0; } }
    for (const p of this.drops) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } this.drops = this.drops.filter(p => p.y < 220);
  }
}
// The bottle, 200 high, round 0,0. f: how full. rot: how far it has fallen over; the ink inside stays level, as ink does.
function flask(c, t, sea, f, { rot = 0, look, mood, cork = true } = {}) {
  const w = (x, y, i) => [x + hash(i, 1, boil.f) * 1.3 * boil.amp, y + hash(i, 2, boil.f) * 1.3 * boil.amp], P = new Path2D(), top = lerp(30, -26, f), tip = clamp(Math.abs(rot) / 1.5), a = boil.amp;
  P.moveTo(...w(-27, -80, 1)); P.lineTo(...w(-26, -32, 2)); P.lineTo(...w(-75, 38, 3)); P.quadraticCurveTo(-94, 82, ...w(-49, 82, 4)); P.lineTo(...w(49, 82, 5)); P.quadraticCurveTo(94, 82, ...w(75, 38, 6)); P.lineTo(...w(26, -32, 7)); P.lineTo(...w(27, -80, 8)); P.closePath();
  c.save(); c.rotate(rot); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = PAPER; c.lineWidth = 19; c.stroke(P); c.beginPath(); c.moveTo(-34, -80); c.lineTo(34, -80); c.stroke();
  if (cork) { c.save(); c.translate(0, -84 + sea.cork * .5); c.rotate(sea.cork * .006 * Math.sin(t * 9)); print(c, new Path2D('M-19 12L-22-17Q0-23 22-17L19 12Z'), { fill: '#d9a066', lw: 6, off: 0 }); c.fillStyle = INK; for (const [x, y] of [[-9, -7], [4, -11], [10, -2]]) { c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); } c.restore(); }
  c.fillStyle = '#fffdf6'; c.fill(P); c.save(); c.clip(P); c.rotate(-rot);
  const n = sea.n, y0 = lerp(top, 34 - 34 * f, tip), Y = i => y0 + sea.h[i] * (1 - tip * .6) + sea.lean * (i / (n - 1) - .5) * 150 + Math.sin(t * 2.1 + i * .5) * 1.4 * a; c.beginPath(); c.moveTo(-130, 200); c.lineTo(-130, Y(0)); for (let i = 0; i < n; i++) c.lineTo((i / (n - 1) * 2 - 1) * 100, Y(i)); c.lineTo(130, Y(n - 1)); c.lineTo(130, 200); c.closePath(); c.fillStyle = INK; c.fill();
  c.fillStyle = '#fffdf6'; for (let i = 0; i < 5; i++) { const q = (t * (.16 + i * .03) + i * .37) % 1, y = lerp(86, y0 + 6, q), s = (1.5 + (i % 3)) * Math.min(1, (1 - q) * 6); c.beginPath(); c.arc(Math.sin(i * 2.4 + q * 5) * (24 + i * 9), y, s, 0, TAU); c.fill(); } // it is alive in there
  const m = Math.round(n / 2), bob = Y(m) - y0; c.translate(sea.lean * -26 + Math.sin(t * .6) * 5 - tip * 38 * Math.sign(rot), Math.min(y0 + lerp(33, 25, tip), 47) + bob * .5); c.rotate(sea.lean * .5); heroFace(c, lerp(42, 36, tip), { mood: mood ?? (sea.wow > 0 ? 'wow' : 'calm'), lk: look ?? { x: Math.sin(t * .7), y: Math.cos(t * .5) * .5 }, lid: (t * .8) % 4.1 < .12 ? 1 : 0 }, y0 > 50 ? INK : PAPER); c.restore(); // when there is next to nothing in it, somebody still looks out
  c.strokeStyle = INK; c.lineWidth = 7.5; c.stroke(P); c.beginPath(); c.moveTo(-35, -81); c.lineTo(35, -81); c.lineWidth = 10; c.stroke(); c.strokeStyle = '#cfc4ad'; c.lineWidth = 5; c.beginPath(); c.moveTo(-31, -10); c.lineTo(-56, 28); c.stroke(); c.restore();
}
const spill = (c, sea) => { for (const p of sea.drops) { c.fillStyle = PAPER; c.beginPath(); c.arc(p.x, p.y, p.r + 3, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); } };

// ── putting things on
const SLOTS = ['cap', 'neck'], called = id => CREW.find(a => a.id === id).name, ZOOM = { neck: 1.3, cap: 1.3, who: 1.5, hat: 1.3, nose: 1.7, hand: 1.2, trail: 1.24, pen: 1.16, paper: 1.14, voice: 1.24, pet: 1.3, wear: 1.3 }, show = (c, l, t, o) => { c.save(); c.scale(ZOOM[l.kind], ZOOM[l.kind]); c.translate(0, { who: 6, wear: 6, hat: 14, nose: 10, hand: 14, trail: -2 }[l.kind] ?? 0); try { art.look?.(c, l, t, o); } catch { /* still wet */ } c.restore(); }; // as large as a small card allows
const ASK = { neck: 'put it on now?', cap: 'put it on now?', who: 'be it now?', pet: 'take it along now?', hat: 'put it on now?', nose: 'look through it now?', hand: 'carry it now?', trail: 'leave it behind now?', pen: 'draw with it now?', paper: 'walk on it now?', voice: 'sound like it now?' }, DONE = { neck: 'just the right length.', cap: 'it can still see.', who: 'that is you, then.', pet: 'it was coming anyway.', hat: 'it fits.', nose: 'so that is what it looks like.', hand: 'do not let go.', trail: 'mind the floor.', pen: 'mind your sleeves.', paper: 'the map has changed its shirt.', voice: 'la.' };
const TUNE = [[5, 0], [6, .17], [8, .34], [7, .68], [6, .85], [5, 1.02], [3, 1.36], [5, 1.7]]; // a dot went for a walk. it came back.
let sung = -9;
function sing(id) { const was = sound.voice; sound.voice = id; for (const [i, at] of TUNE) sound.note(i, .32, at + .05, .6); sound.voice = was; sung = performance.now() / 1000; }
const changed = () => { keep(); wear(); tell('look'); };
const whose = l => isFriend(save.look.pet) ? save.look.pet : l.by.of; // whoever comes along puts it on. If nobody does, then the one that has earned it
function equip(l) { if (SLOTS.includes(l.kind)) { put(whose(l), l.kind, l.id); sound.pop(3); return changed(); } save.look[l.kind] = l.kind === 'pet' && l.id === 'none' ? null : l.id; if (l.kind === 'voice') sing(l.id); else sound.pop(3); changed(); if (l.kind === 'paper') map.repaper(); }

// ── unwrapping
const spaced = s => { const w = s.replaceAll(' ', '  '), L = fitSpell(w, g.full.w * .84, g.full.h * .2, 130); return L.h === L.size ? w : s; }; // on one line "a board" must not go aboard
const ORDER = ['pet', 'cap', 'neck', 'who', 'hat', 'nose', 'hand', 'voice', 'trail', 'pen', 'paper'], GROUND = { neck: '#ffd400', cap: '#00b8a9', pet: '#7ed9ff', who: '#ff4f9a', hat: '#86d63f', nose: '#ffd400', hand: '#ff5136', trail: '#00b8a9', pen: '#7ed9ff', paper: '#ff9326', voice: '#b79cff' }, fresh = new Set(); // fresh: things that still carry a label saying so
let run = null; // {list, l, gone}: what is being unwrapped
function best3(U) { // the dearest first, and not three of a kind if it can be helped
  const cost = l => l.by.ink ?? 5000, L = [...U].sort((a, b) => cost(b) - cost(a)), out = []; for (const twice of [0, 1]) for (const l of L) if (out.length < 3 && !out.includes(l) && (twice || !out.some(o => o.kind === l.kind))) out.push(l); return out.sort((a, b) => cost(a) - cost(b));
}
function ask(l) { // one small question, next to the picture. Nobody has to answer
  const b = document.createElement('button'); b.id = 'album-wear'; b.textContent = ASK[l.kind]; document.body.append(b); run.b = b; run.place = () => { const R = Math.min(g.hw * .8, g.hh * .62), under = g.tall, p = g.pixel({ x: under ? 0 : R, y: g.hh * .24 + (under ? R : 0) }); b.style.left = `${p.x + (under ? 0 : 26)}px`; b.style.top = `${under ? (p.y + $('say').getBoundingClientRect().top) / 2 : p.y}px`; b.classList.toggle('under', under); }; run.place();
  b.onclick = () => { if (b.disabled) return; sound.unlock(); b.disabled = true; b.textContent = DONE[l.kind]; run.on = g.t; equip(l); $('c').focus({ preventScroll: true }); };
}
function unwrap(U) {
  const three = best3(U), more = U.length - three.length, me = run = { list: three, from: { x: 0, y: 0 } }, r = $('b-ink').getBoundingClientRect(); hush(); $('maphud').hidden = true;
  const next = () => {
    if (run !== me) return; me.b?.remove(); me.b = null; me.on = 0; const l = me.skip ? null : me.list.shift();
    if (!l) { for (const q of unopened()) { add('seen', key(q)); fresh.add(key(q)); } run = null; g.layer = null; g.say(''); $('maphud').hidden = false; badge(); pages('looks'); if (more > 0 && !me.skip) speak('', `${more} more fell out. ${more > 1 ? 'they are' : 'it is'} marked new.`); return; }
    add('seen', key(l)); fresh.add(key(l)); let asked = false;
    reveal({ pal: { hues: [GROUND[l.kind]] } }, { id: l.id, word: spaced(l.name), say: l.say, ground: GROUND[l.kind], mini(c, t) { if (run !== me) return; wake(); if (!asked && t > .7) { asked = true; ask(l); if (l.kind === 'voice') sing(l.id); } const q = me.on ? g.t - me.on : 0; if (q) { c.translate(0, -Math.abs(Math.sin(q * 6)) * 14 * Math.exp(-q * 1.2)); c.rotate(Math.sin(q * 12) * .16 * Math.exp(-q * 1.6)); } try { art.look?.(c, l, t, { have: true }); } catch { /* still wet */ } } }, next, { from: me.from });
    me.from = { x: 0, y: g.hh * .24 };
  };
  if (g.calm) return next();
  // first it falls over
  const from = g.unit({ clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }), to = { x: g.full.x + g.full.w * (g.tall ? .4 : .42), y: g.hh * .18 }, K = Math.min(g.hw, g.hh) / 175, sea = new Sea(), f = Math.max(.6, level(ink(), STEPS).f), born = g.t, late = {}; let over = false, poured = false;
  const mouth = () => ({ x: to.x + 96 * K, y: to.y + 74 * K }), end = () => { if (over) return; over = true; me.from = mouth(); next(); };
  g.layer = {
    update(dt) { const t = g.t - born; wake(); sea.step(dt); if (t > .42 && !late.a) { late.a = true; sea.slosh(1.1); sound.boing(); } if (t > .95 && !late.b) { late.b = true; sea.lv += 5; sound.noise(.12, 300, .3); sound.note(1, .4); g.say('the bottle has tipped over.'); } if (t > 1.15 && !poured) { poured = true; sound.slide([520, 90], .8, .2); sound.whoosh(.6); } if (t > 2.05) end(); },
    draw(ctx, t0) {
      const t = t0 - born, q = clamp(t / .42), x = lerp(from.x, to.x, ease.out(q)), y = lerp(from.y, to.y, ease.in(q)) - Math.sin(q * Math.PI) * 60, k = lerp(.2, K, q), fall = clamp((t - .72) / .3), rot = 1.62 * (fall < 1 ? ease.in(fall) : 1 - .09 * Math.sin((t - 1.02) * 16) * Math.exp(-(t - 1.02) * 6)), sq = t > .42 ? Math.sin((t - .42) * 24) * .14 * Math.exp(-(t - .42) * 8) : 0, S = g.scene; S?.draw?.(ctx, t0);
      const p = clamp((t - 1.08) / .95); if (p > 0) { const m = mouth(), R = Math.hypot(g.full.w, g.full.h) * ease.in(p) + 34 * K * ease.out(clamp(p * 5)); ctx.fillStyle = INK; ctx.fill(blob(m.x + R * .1, m.y + 20 * K, R, { shape: 'cloud', seed: 3, n: 60, amp: .03, sy: lerp(.5, 1, p) })); }
      ctx.save(); ctx.translate(x, y + 82 * k); ctx.scale(k * (1 + sq), k * (1 - sq)); const a = Math.sin(clamp(rot / 1.62, 0, 1.2) * TAU / 4); ctx.translate(a * 82, -82 + a * 4); flask(ctx, t0, sea, f * (1 - p * .5), { rot, mood: t > .7 ? 'wow' : 'happy', cork: t < .8 }); spill(ctx, sea); ctx.restore();
      if (t >= .8) { const u = t - .8; ctx.save(); ctx.translate(to.x + u * 520 * K, to.y - (96 + u * 330 - u * u * 900) * K); ctx.rotate(u * 9); ctx.scale(K, K); print(ctx, new Path2D('M-19 12L-22-17Q0-23 22-17L19 12Z'), { fill: '#d9a066', lw: 6, off: 0 }); ctx.restore(); }
    },
    down() {}, move() {}, up: end, close: end, key(k) { if (['Enter', ' ', 'Escape', 'ArrowRight'].includes(k)) { if (k === 'Escape') me.skip = true; end(); return true; } },
  };
}
addEventListener('keydown', e => { if (run && e.key === 'Escape') run.skip = true; }, true); // enough of this: the rest is in the album anyway
addEventListener('resize', () => requestAnimationFrame(() => { if (run?.b) run.place(); })); // the game measures itself first

// ── the pages
const wake = () => { const S = g.scene; if (S && 'still' in S) S.still = 0; if (S && 'idle' in S) S.idle = 0; }; // reading is not sleeping, and nobody needs a pointing hand meanwhile
const DROP = '<svg viewBox="0 0 30 38" aria-hidden="true"><path d="M15 3C19 11 27 17 27 25a12 11 0 0 1-24 0C3 17 11 11 15 3Z"/></svg>', CROSS = '<svg viewBox="0 0 40 40"><path d="M10 10l20 20M30 10 10 30"/></svg>', BOOK = '<svg class="book" viewBox="0 0 40 40" aria-hidden="true"><path d="M9 6h22v28H9ZM15 6v28M20 14h6M20 20h6"/></svg>', TABS = ['looks', 'stickers', 'rooms'];
const make = (tag, cls = '', txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
let A = null, tab = 'looks', leaving = 0; // A: everything about the album while it is open
const BLANK = { draw(ctx, t) { if (performance.now() - A?.born < 700) g.scene.draw(ctx, t); }, update() {} }; // the map holds its breath meanwhile
function hush() { const S = g.scene; if (S?.path) { S.path = []; S.target = null; S.after = null; } g.ghost(null); g.say(''); } // whoever was on the way somewhere stops at the next dot

export function openAlbum(want) { if (A || run || g.veil || g.layer || g.scene?.leg?.b === -1) return; const U = want ? [] : unopened(); U.length ? unwrap(U) : pages(want); }
export function closeAlbum(focus = true) {
  if (run) { run.b?.remove(); run = null; if (g.layer) g.layer = null; } if (!A) return; const el = $('album'), me = A; A = null; cancelAnimationFrame(me.raf); me.see.disconnect(); if (g.layer === BLANK) g.layer = null; $('maphud').inert = $('c').inert = false; badge(); clearTimeout(leaving);
  const gone = () => { el.hidden = true; el.className = ''; el.replaceChildren(); }; if (focus) { $('b-ink').focus({ preventScroll: true }); sound.whoosh(.2); } if (!focus || g.calm) return gone(); el.classList.remove('still'); void el.offsetWidth; el.classList.remove('open'); el.inert = true; leaving = setTimeout(gone, 330);
}
function pages(want) {
  clearTimeout(leaving); tab = TABS.includes(want) ? want : tab; const el = $('album'), dark = g.scene === below, r = $('b-ink').getBoundingClientRect(); el.inert = false; el.className = dark ? 'dark' : ''; el.style.setProperty('--x', `${r.x + r.width / 2}px`); el.style.setProperty('--y', `${r.y + r.height / 2}px`); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'the album');
  const back = make('button', 'b close'), page = make('div', 'page'), top = make('header', 'top'), nav = make('div', 'tabs'), body = make('section', 'body'), tale = make('div', 'tale'); back.innerHTML = CROSS; back.setAttribute('aria-label', 'Back'); back.onclick = () => closeAlbum(); nav.setAttribute('role', 'tablist'); body.setAttribute('role', 'tabpanel'); body.id = 'album-body'; tale.setAttribute('role', 'status'); tale.hidden = true;
  page.append(top, nav, body); el.replaceChildren(back, page, tale);
  A = { el, page, top, nav, body, tale, dark, ink: dark ? BONE : INK, pics: [], sea: new Sea(), born: performance.now(), last: performance.now(), n: ink(), shown: g.calm ? ink() : 0, scene: g.scene, p: null };
  A.see = new IntersectionObserver(es => { for (const e of es) { const it = A?.pics.find(i => i.c === e.target); if (it) { it.vis = e.isIntersecting; if (it.vis) fit(it); } } }, { root: page, rootMargin: '60px' });
  TABS.forEach((id, i) => { const b = make('button', '', id); b.id = `album-${id}`; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'album-body'); b.onclick = () => turn(id); b.onkeydown = e => { const d = { ArrowLeft: 2, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); turn(TABS[(i + d) % 3]); $(`album-${TABS[(i + d) % 3]}`).focus(); } }; nav.append(b); });
  head(); turn(tab, false); el.hidden = false; $('maphud').inert = $('c').inert = true; hush(); page.scrollTop = 0;
  el.onpointermove = e => { A && (A.p = { x: e.clientX, y: e.clientY }); }; el.onpointerleave = () => { A && (A.p = null); }; el.onpointerup = e => { if (e.pointerType !== 'mouse' && A) A.p = null; };
  if (g.calm) el.classList.add('open', 'still'); else { void el.offsetWidth; el.classList.add('open'); setTimeout(() => A?.el === el && el.classList.add('still'), 700); A.sea.slosh(.7); }
  back.focus({ preventScroll: true }); sound.whoosh(.35); cancelAnimationFrame(A.raf); A.raf = requestAnimationFrame(tick); A.pics.forEach(fit);
}
// A living picture. draw(c, t) round 0,0, `span` units across.
function pic(parent, span, draw, { idle = false, label } = {}) { const c = make('canvas'); if (label) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); } else c.setAttribute('aria-hidden', 'true'); parent.append(c); const it = { c, k: c.getContext('2d'), span, draw, t: hash(A.pics.length, 9) * 2 + 3, at: 0, idle, vis: false, drawn: false }; A.pics.push(it); A.see.observe(c); return it; }
function fit(it) { const w = it.c.clientWidth, h = it.c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || (it.w === w && it.h === h && it.d === d)) return; Object.assign(it, { w, h, d, drawn: false }); it.c.width = Math.round(w * d); it.c.height = Math.round(h * d); }
function paint(it, now) { if (!it.w) fit(it); if (!it.w) return; it.t += Math.min(.1, (now - it.at) / 1000); it.at = now; it.drawn = true; const k = it.k, s = it.w * it.d / it.span; k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, it.c.width, it.c.height); k.setTransform(s, 0, 0, s, it.c.width / 2, it.c.height / 2); k.globalAlpha = 1; try { it.draw(k, it.t); } catch { /* somebody is still being drawn */ } }
function tick(now) {
  if (!A) return; if (g.scene !== A.scene) return closeAlbum(false); A.raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - A.last) / 1000); A.last = now; wake();
  g.layer ??= BLANK; if (A.shown !== A.n) { A.shown = now - A.born > 900 ? A.n : Math.round(A.n * ease.out(clamp((now - A.born) / 900))); A.num.textContent = A.shown; }
  A.sea.step(dt); if (A.page.scrollTop < A.top.offsetHeight) { A.odd = !A.odd; if (A.odd) stage(now / 1000); } A.glass?.(dt, now / 1000);
  const by = performance.now(), hot = document.activeElement, P = A.pics, wait = g.calm ? 1e9 : 32; for (let i = 0; i < P.length; i++) { const it = P[A.i = ((A.i ?? 0) + 1) % P.length]; if (!it.vis || (it.drawn && it.idle)) continue; const near = it.c.parentNode === hot || it.c.parentNode.matches(':hover') || it.eager; if (it.drawn && now - it.at < (near ? 32 : wait)) continue; paint(it, now); if (performance.now() - by > 6) break; } // whoever is not in time this time is first next time
}
// Something wants to be said. It is said at the bottom, with a picture, and goes away by itself.
function speak(name, say, draw, secs = 5) {
  if (!A) return; const el = A.tale; clearTimeout(A.hush); if (A.told) { A.pics = A.pics.filter(i => i !== A.told); A.see.unobserve(A.told.c); A.told = null; } el.replaceChildren(); if (draw) { A.told = pic(el, 168, draw); A.told.eager = A.told.vis = true; } const d = make('div'); if (name) d.append(make('b', '', name)); d.append(make('span', '', say)); el.append(d); el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); el.onclick = () => { el.hidden = true; }; A.hush = setTimeout(() => { el.hidden = true; }, secs * 1000);
}

// ── the top: the bottle, and the road to whatever falls out of it next
function head() {
  const { top, n } = A, L = LOOKS.filter(l => l.by.ink > n).sort((a, b) => a.by.ink - b.by.ink).slice(0, 3), h = make('h1'), jar = make('button', 'jar'), road = make('div', 'road'); A.road = L; A.num = make('span', '', A.shown); h.append(A.num, n === 1 ? ' drop of ink' : ' drops of ink'); h.setAttribute('aria-label', `${n} drops of ink`);
  A.sheet = make('canvas', 'sheet'); A.sheet.setAttribute('aria-hidden', 'true'); jar.setAttribute('aria-label', 'The ink bottle. Give it a shake'); jar.onpointermove = e => { const r = jar.getBoundingClientRect(); A?.sea.kick(((e.clientX - r.x) / r.width - .5) * 1.8, clamp(Math.abs(e.movementX ?? 0) * 3, 0, 34)); }; let shaken = 0; jar.onclick = () => { A.sea.slosh(); sound.pop(2); sound.slide([240, 520, 180, 330], .4, .16); shaken++; if (shaken % 5 === 0) speak('', ['it does not make more of it.', 'it is getting seasick.', 'that was somebody.'][(shaken / 5 - 1) % 3]); };
  L.forEach(l => { const b = make('button'), s = make('span'); s.innerHTML = DROP; s.append(l.by.ink); b.append(s); b.setAttribute('aria-label', `something that falls out at ${l.by.ink} drops`); b.onclick = () => { sound.tick(); b.pop = performance.now(); speak('', `falls out at ${l.by.ink}. ${l.by.ink - A.n} to go.`, (c, t) => show(c, l, t, { have: false })); }; road.append(b); });
  const p = make('p', '', !n ? 'an empty bottle. go and find something out.' : L.length ? 'it comes from finding things out. it never dries.' : 'it comes from finding things out. nothing is left in there but ink.'); const take = make('button', 'pack'); take.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 14h28v19H6ZM14 14V8h12v6M13 14v19M27 14v19"/></svg><span>take it with you</span>'; take.setAttribute('aria-label', 'Take it with you: save everything, or bring it here'); take.onclick = () => openSuitcase({ from: take }); top.replaceChildren(A.sheet, take, jar, h, p, road); road.hidden = !L.length; top.classList.toggle('last', !L.length);
}
function stage(t) {
  const { top, sheet, dark, sea } = A, W = top.clientWidth, H = top.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (sheet.width !== Math.round(W * d) || sheet.height !== Math.round(H * d)) { sheet.width = Math.round(W * d); sheet.height = Math.round(H * d); } const c = sheet.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
  const T = top.getBoundingClientRect(), at = e => { const r = e.getBoundingClientRect(); return { x: r.x - T.x + r.width / 2, y: r.y - T.y + r.height / 2, w: r.width, h: r.height, b: r.bottom - T.y }; }, J = at(top.querySelector('.jar')), k = J.h / 216, B = [...top.querySelectorAll('.road button')], S = B.map(b => { const q = at(b), r = Math.min(q.w * .46, (q.h - 34) / 2); return { x: q.x, y: q.y - q.h / 2 + r + 2, r, b }; });
  // quiet shapes, a shade off the ground
  const a = boil.amp; boil.amp = 0; c.fillStyle = dark ? '#1b1620' : '#e8ab00'; c.fill(blob(J.x, J.y + 10, J.h * .78, { shape: 'flower', rot: t * .03, n: 48 })); c.fill(blob(W * .93, H * .2, H * .42, { shape: 'star', rot: -t * .04, n: 48, seed: 3 })); c.fill(blob(W * .6, H * 1.02, H * .3, { shape: 'cloud', rot: t * .02, n: 48, seed: 5 })); boil.amp = a;
  if (S.length) { // the road is a line, and the things are dots on it
    const wide = S[0].x - J.x > S[0].r * 2.4, P = [wide ? { x: J.x + 100 * k, y: J.y + 74 * k } : { x: J.x, y: J.y + 78 * k }, ...S, { x: W + 40, y: S[S.length - 1].y - 26 }], f = clamp(level(A.n, STEPS).f) * ease.inOut(clamp((t - A.born / 1000 - .3) / 1.1)), e = S[0], s = P[0], mid = wide ? { x: (s.x + e.x) / 2, y: Math.max(s.y, e.y) + 16 } : { x: s.x + (e.x - s.x) * .2 - 14, y: (s.y + e.y) / 2 }, cut = wide ? 1 - (e.r + 24) / Math.hypot(e.x - s.x, e.y - s.y) : .5, U = u => { const z = 1 - u; return { x: z * z * s.x + 2 * z * u * mid.x + u * u * e.x, y: z * z * s.y + 2 * z * u * mid.y + u * u * e.y }; };
    const col = A.ink, dots = { color: col, w: 5.5, edge: 0, line: null, dash: [1, 13], amp: .6 }; rope(c, [0, .25, .5, .75, 1].map(U), dots); for (let i = 1; i < P.length - 1; i++) rope(c, [P[i], { x: (P[i].x + P[i + 1].x) / 2, y: (P[i].y + P[i + 1].y) / 2 + (i % 2 ? 15 : -15) }, P[i + 1]], dots);
    const u = f * cut, me = U(u); if (wide) rope(c, [0, .25, .5, .75, 1].map(v => U(v * u)), { color: PAPER, w: 7, edge: 3.5, amp: .6 });
    S.forEach((q, i) => { const jump = q.b.pop ? Math.max(0, 1 - (performance.now() - q.b.pop) / 500) : 0, near = q.b.matches(':hover') || q.b === document.activeElement, r = q.r * (1 + (near ? .06 : 0) + Math.sin(jump * 20) * jump * .12), Q = blob(q.x, q.y, r, { shape: 'blob', seed: i + 2, n: 30 }); c.strokeStyle = PAPER; c.lineWidth = 11; c.stroke(Q); print(c, Q, { fill: i ? '#f4e6c3' : PAPER, lw: 4, off: 0 }); c.save(); c.translate(q.x, q.y); c.scale(r / 100, r / 100); c.rotate(Math.sin(t * 1.4 + i * 2) * .05); show(c, A.road[i], t, { have: false }); c.restore(); });
    if (wide) hero(c, me.x, me.y - 25, 15, t, { gifts: g.gifts, walking: f < level(A.n, STEPS).f - .01, step: t * 13, look: { x: e.x * 9, y: me.y }, mood: 'happy' });
  }
  c.save(); c.translate(J.x, J.y); c.scale(k, k); const lk = A.p && { x: (A.p.x - T.x - J.x) / 150, y: (A.p.y - T.y - J.y) / 150 }; flask(c, t, sea, A.n ? level(A.n, STEPS).f : -.7, { look: lk }); spill(c, sea); c.restore();
}

// ── turning to another page
function turn(id, move = true) {
  const { page, nav, body } = A; tab = id; A.pics.forEach(i => A.see.unobserve(i.c)); A.pics = A.pics.filter(i => i === A.told); A.glass = null; A.el.dataset.tab = id; for (const b of nav.children) { const on = b.id === `album-${id}`; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } body.setAttribute('aria-labelledby', `album-${id}`);
  body.className = `body ${id}`; body.replaceChildren(); PAGE[id](body); if (move) { sound.whoosh(.16); sound.tick(); A.tale.hidden = true; page.scrollTop = Math.min(page.scrollTop, body.offsetTop - nav.offsetHeight); }
}
// Something happened while we were looking (all presents left at home, say).
function refresh() { if (!A) return; const n = ink(); if (n === A.n) return; A.n = n; const f = document.activeElement?.dataset?.key, y = A.page.scrollTop; A.shown = n; head(); A.sea.slosh(.5); again(f, y); }
function again(f = document.activeElement?.dataset?.key, y = A?.page.scrollTop) { if (!A) return; turn(tab, false); A.page.scrollTop = y; f && A.body.querySelector(`[data-key="${f}"]`)?.focus({ preventScroll: true }); }

const wayTo = l => { const { by } = l, S = by.sticker && STICKERS.find(s => s.id === by.sticker); return by.ink ? `falls out of the bottle at ${by.ink}. ${by.ink - A.n} to go.` : S ? S.secret ? 'a secret. one of the stickers is humming about it.' : S.how : by.of ? `comes with ${NUMBER[by.pages]} pages in the notebook of the ${called(by.of)}. ${leaves(by.of)} so far.` : by.world ? DEEP.some(d => d.id === by.world) && !save.fell ? 'a secret. it is not up here.' : `finish “${worlds[by.world]?.name ?? by.world}”, and it is yours.` : 'a secret. it is a long way down.'; };
// The sticker that is a name one has to type. Whoever has no keys can whisper it.
const touched = e => e.pointerType === 'touch' || matchMedia('(pointer: coarse)').matches;
function whisper(x, draw) {
  const text = prompt(x.how)?.toLowerCase().replace(/[^a-z]/g, ''); if (!text) return; tell('type', { text });
  if (save.stickers.includes(x.id)) { sound.sticker(); speak(x.name, x.say, draw); } else { sound.no(); speak('?', text.endsWith('leonhard') ? 'and the rest of it.' : 'nobody turned round.', draw); }
}
const PAGE = {
  // Who walks, and in what.
  looks(body) {
    const glass = make('div', 'mirror'), racks = make('div', 'racks'), cv = make('canvas'); glass.append(cv); body.append(glass, racks); mirror(cv);
    const n = A.n, all = [], rack = (kind, title, L, multi) => {
      all.push(...L); const s = make('section'), h = make('h2', '', title), box = make('div', 'rack'), have = L.filter(l => l.have).length; h.append(make('small', '', ` ${have} of ${L.length}`)); s.append(h, box); racks.append(s); box.setAttribute('role', 'group'); box.setAttribute('aria-label', title);
      for (const l of L) {
        const b = make('button', l.have ? 'have' : 'not'), name = make('span', '', l.have || l.show ? l.name : l.by?.of ? `${Math.min(leaves(l.by.of), l.by.pages)} of ${l.by.pages}` : l.by?.ink ?? '?'), k = `${kind}:${l.id}`; b.dataset.key = k; if (l.by?.ink && !l.have) name.innerHTML = DROP + l.by.ink; const it = pic(b, 172, l.draw ?? ((c, t) => show(c, l, t, { have: l.have, ink: A?.ink })), { idle: !l.have }); b.append(name); if (fresh.has(k)) { b.classList.add('new'); b.append(make('i', '', 'new')); }
        const on = () => l.have && (multi ? !save.look.off.includes(l.id) && !covered(l.id, save.look) : ((SLOTS.includes(kind) ? worn(save.look.pet)[kind] : save.look[kind]) ?? 'none') === l.id); l.b = b; l.lit = () => { if (l.have) b.setAttribute('aria-pressed', on()); }; l.lit(); b.setAttribute('aria-label', l.have ? `${l.name}. ${l.say}` : `something you do not have. ${l.way}`);
        b.onclick = () => {
          fresh.delete(k); b.classList.remove('new'); b.querySelector('i')?.remove(); if (!l.have) { sound.no(); b.classList.remove('shy'); void b.offsetWidth; b.classList.add('shy'); return speak('', l.way, it.draw); }
          if (multi) { const { look } = save, was = on(); look.off = look.off.filter(x => x !== l.id); if (was) look.off.push(l.id); else if (covered(l.id, look)) look[INSTEAD[l.id]] = 'none'; sound[was ? 'snip' : 'pop'](4); changed(); } else { equip(l); if (kind === 'pet') setTimeout(again); /* another one, and another wardrobe */ } for (const o of all) o.lit(); A?.react?.(kind); it.eager = true; setTimeout(() => { it.eager = false; }, 900); speak(l.name, multi ? on() ? 'back on.' : 'left at home.' : l.say, it.draw, 3.2);
        }; box.append(b);
      }
    };
    for (const kind of ['who', 'hat', 'nose', 'hand', 'trail', 'pen', 'voice', 'paper']) rack(kind, KINDS[kind], LOOKS.filter(l => l.kind === kind).map(l => { const have = mine(l, n); return { ...l, have, way: have ? '' : wayTo(l) }; }));
    rack('wear', KINDS.wear, ATLAS.filter(a => worlds[a.id]?.gift).map(a => ({ kind: 'wear', id: a.id, name: a.name, show: true, have: finished(a.id), say: `a present from “${a.name}”.`, way: `a present. finish “${a.name}”, and it is yours.` })), true);
    rack('pet', KINDS.pet, [{ kind: 'pet', id: 'none', name: 'nobody', have: true, say: 'just you, then.', draw(c, t) { const P = blob(0, 6, 44, { seed: 4, n: 26 }); c.setLineDash([9, 11]); c.lineDashOffset = -t * 6; c.strokeStyle = '#15110d66'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke(P); c.setLineDash([]); } }, ...LOOKS.filter(l => l.kind === 'pet').map(l => { const have = mine(l, n); return { ...l, have, way: have ? '' : wayTo(l) }; }), ...(save.fell ? DEEP : []).map(a => ({ kind: 'pet', id: a.id, name: a.name, have: finished(a.id) && !!worlds[a.id]?.pet, say: `it followed you home from “${a.name}”.`, way: `somebody lives in “${a.name}”. finish it, and see who follows.` }))]);
    const pet = save.look.pet; if (isFriend(pet)) for (const kind of SLOTS) rack(kind, `${kind === 'cap' ? 'on the head of' : 'round the neck of'} the ${called(pet)}`, LOOKS.filter(l => l.kind === kind).map(l => { const have = mine(l, n); return { ...l, have, way: have ? '' : wayTo(l) }; }));
  },
  // Pages with places for stickers.
  stickers(body) {
    const got = new Set(save.stickers), part = (L, title, cls) => {
      const s = make('section', cls), h = make('h2', '', title), box = make('div', 'sheet-of'); s.append(h, box); body.append(s); const dark = A.dark || cls === 'below';
      L.forEach((x, i) => { const have = got.has(x.id), b = make('button', have ? 'have' : 'not'), it = pic(b, 172, (c, t) => art.sticker?.(c, x, t, { have, ink: dark ? BONE : INK }), { idle: !have && !x.secret }); b.dataset.key = x.id; b.style.setProperty('--r', `${hash(i, 5) * 5}deg`); b.append(make('span', '', have ? x.name : x.secret ? '' : `no. ${i + 1}`)); b.setAttribute('aria-label', have ? `${x.name}. ${x.say}` : x.secret ? 'a secret sticker you do not have. Press for a clue' : `sticker ${i + 1}, not yet. ${x.how}`); b.onclick = e => { b.classList.remove('shy'); void b.offsetWidth; b.classList.add('shy'); have ? sound.sticker() : sound.tick(); it.eager = true; setTimeout(() => { it.eager = false; }, 1500); have ? speak(x.name, x.say, it.draw) : speak(x.secret ? '?' : 'not yet', x.how, it.draw); if (!have && x.on === 'type' && touched(e)) whisper(x, (c, t) => art.sticker?.(c, x, t, { have: save.stickers.includes(x.id), ink: dark ? BONE : INK })); }; box.append(b); });
    }, up = STICKERS.filter(s => !s.deep), down = STICKERS.filter(s => s.deep), num = L => `${L.filter(s => got.has(s.id)).length} of ${L.length}`;
    part(up, `${num(up)} stickers`, 'above'); if (save.fell) part(down, `${num(down)} under the paper`, 'below');
  },
  // The quiet page.
  rooms(body) {
    const key = make('p', 'key'), n = total(save), h = make('h2', '', 'every room so far'); for (const [pic, s] of [[medal(1), 'steady 1'], [medal(2), 'smooth 2'], [medal(3), 'swift 3'], [DROP, 'nobody showed it'], ...(save.sown ? [[DROP, 'in the garden: a question']] : []), ...(friends().length ? [[DROP, 'with the animals: swift']] : [])]) { const i = make('span'); i.innerHTML = pic; i.append(s); key.append(i); } h.append(make('small', '', ` ${n} ${n === 1 ? 'point' : 'points'}`)); const all = make('div', 'ledger'); body.append(h, key, all);
    for (const a of [...ATLAS.filter(a => isOpen(a.id)), ...(save.sown ? BEDS.filter(a => worlds[a.id]?.rooms.some((_, i) => sprung(`${a.id}-${i + 1}`))) : []), ...friends(), ...(save.fell ? DEEP.filter(a => deepOpen(a.id)) : [])]) {
      const w = worlds[a.id], R = w?.rooms?.length; if (!R) continue; const s = make('section', w.deep ? 'below' : ''), h3 = make('h3'), row = make('div', 'row'), M = w.rooms.map((_, i) => marksOf(save, a.id, i)), sum = points(save, a.id), wet = M.reduce((k, m) => k + !!(m & FOUND) + !!(m & OWN) + !!(m & NEAT), 0); s.style.setProperty('--w', w.pal.ground); const wide = R + !!(w.company && roomDone(a.id, 0)) /* and its notebook */; s.style.setProperty('--c', wide); s.style.setProperty('--p', wide > (w.garden ? 5 : 4) ? Math.ceil(wide / 2) : wide); if (lum(w.pal.ground) < .3) s.classList.add('dim');
      pic(h3, 216, (c, t) => { const P = blob(0, 0, 100, { seed: a.id.length, shape: 'blob', n: 26 }); c.strokeStyle = PAPER; c.lineWidth = 13; c.stroke(P); c.fillStyle = a.ground; c.fill(P); c.save(); c.clip(P); w.face?.(c, t, w.pal); c.restore(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(P); }); h3.append(make('span', '', a.name), make('small', '', w.garden || w.company ? wet === R * 3 ? 'every drop' : `${wet} of ${R * 3} drops` : known(save, a.id) ? 'known by heart' : most(a.id) ? `${sum} of ${most(a.id)}` : `${M.filter(m => m & FOUND).length} of ${R}`)); s.append(h3, row); all.append(s);
      M.forEach((m, i) => { const b = make('button'), d = make('span', 'drops'), can = !!(m & FOUND) || save.open || (w.garden ? sprung(`${a.id}-${i + 1}`) : i === 0 || roomDone(a.id, i - 1)), t = tier(save, a.id, i), up = aim(a.id, i, t), best = least(save, w, i), say = !can ? 'asleep' : !(m & FOUND) ? 'not yet' : best == null ? '' : `in ${best}`, next = t && up ? `${TIERS[t + 1]} ${up}` : ''; d.innerHTML = (swift(a.id, i) ? medal(t) : DROP) + DROP + (w.garden || w.company ? DROP : ''); if (m & FOUND && !t) d.firstChild.classList.add('got'); /* where nobody counts, a drop for being there will do */ if (m & OWN) d.children[1].classList.add('got'); if ((w.garden || w.company) && m & NEAT) d.lastChild.classList.add('got'); b.append(make('b', '', i + 1), d, make('small', '', say), make('small', 'next', next)); b.disabled = !can; b.dataset.key = `${a.id}-${i}`; if (t) b.className = TIERS[t];
        b.setAttribute('aria-label', `${a.name}, room ${i + 1}. ${!can ? 'asleep' : !(m & FOUND) ? 'not yet solved' : `${TIERS[t] || 'solved'}${m & OWN ? ', by yourself' : ', with a hand'}${m & NEAT ? w.garden ? ', and you asked' : w.company ? ', and swiftly' : '' : ''}${best == null ? '' : `, best ${best} touches`}${next ? `, ${TIERS[t + 1]} is ${up}` : ''}`}`); b.onclick = () => { if (g.veil) return; closeAlbum(false); $('c').focus({ preventScroll: true }); g.iris(0, 0, w.pal.ground, () => g.open(a.id, i)); }; row.append(b); });
      if (w.company && roomDone(a.id, 0)) { const b = make('button', full(a.id) ? 'swift' : ''), k = leaves(a.id), of = BOOKS[a.id].pages.length; b.innerHTML = BOOK; b.append(make('small', '', `${k} of ${of}`)); b.dataset.key = `${a.id}-book`; b.setAttribute('aria-label', `${a.name}, its notebook: ${k} of ${of} pages`); b.onclick = () => { if (g.veil) return; closeAlbum(false); $('c').focus({ preventScroll: true }); g.book(a.id); }; row.append(b); }
    }
  },
};
const lum = h => { const [r, q, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return .3 * r + .59 * q + .11 * b; };

// The mirror: a piece of the map with the dot on it, exactly as it goes out today. It walks on the spot, and the world goes by.
function mirror(cv) {
  const c = cv.getContext('2d'), M = { s: 0, v: 0, t: 3, go: 3.5, hop: 0, puff: 0, taps: 0 }, HUES = ['#ff4f9a', '#3f6bff', '#ffd400', '#00b8a9', '#ff5136', '#b79cff', '#86d63f'];
  A.react = kind => { M.hop = 1; M.go = kind === 'trail' ? 6 : Math.max(M.go, 1); if (kind === 'who') M.puff = 1; };
  cv.onclick = () => { M.hop = 1; M.go = 4; sound.boing(); speak('', ['that is me.', 'the other one is you.', 'left is right in here.', 'do i look like a point to you.', 'stop poking the mirror.'][M.taps++ % 5], null, 2.6); };
  A.glass = (dt, t) => {
    const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!W) return; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const p = PAPERS[save.look.paper] ?? PAPERS.plain, r = Math.min(W * .155, H * .165), size = r * .7, x = W * .05, y = Math.max(H * .12, r * 4.05 - H / 2), singing = t - sung < 2.2; M.go -= dt; if (M.go < -3) M.go = 5 + Math.random() * 3; M.v += ((M.go > 0 && !g.calm ? 1 : 0) - M.v) * Math.min(1, dt * 6); M.s += M.v * dt * r * 2.5; M.hop = Math.max(0, M.hop - dt * 1.8); M.puff = Math.max(0, M.puff - dt * 2.2);
    c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1; c.fillStyle = p.ground; c.fillRect(0, 0, W, H); c.translate(W / 2, H / 2); c.save(); try { p.back?.(c, { x: -W / 2, y: -H / 2, w: W, h: H }, t); } catch { /* plain, then */ } c.restore();
    const L = []; for (let i = 0; i <= 6; i++) L.push({ x: (i / 6 - .5) * (W + 40), y: y + Math.sin(i * 1.9) * 3 }); rope(c, L, { color: PAPER, w: r * .17, edge: r * .08 });
    const D = Math.max(W * .8, r * 5), k0 = Math.floor((M.s - W) / D); for (let k = k0; k <= k0 + 4; k++) { const X = k * D + D * .55 - M.s + W * .5; if (Math.abs(X) < W * .5 + r * 2) critter(c, { x: X, y, r: r * .95, color: HUES[((k % 7) + 7) % 7], seed: Math.abs(k) * 5 + 2, mood: Math.abs(X - x) < r * 2 ? 'happy' : 'calm' }, t, { look: { x, y } }); }
    const T = TRAIL[save.look.trail], n = Math.ceil((x + W / 2) / size) + 1, last = Math.floor((M.s + 1e4 * size) / size); if (T) for (let k = last - n; k <= last; k++) { c.save(); try { T(c, x - (M.s + 1e4 * size - k * size), y, size, { k, age: clamp((M.s + 1e4 * size - k * size) / (n * size)), t, dir: 1 }); } catch { /* fine */ } c.restore(); }
    const walking = M.v > .25, step = M.s / r * 2.9, lift = r * 1.6, look = A.p && (() => { const q = cv.getBoundingClientRect(); return { x: A.p.x - q.x - W / 2, y: A.p.y - q.y - H / 2 }; })(), up = Math.sin((1 - M.hop) * Math.PI) * (M.hop ? r * .7 : 0);
    hero(c, x, y - lift, r, t, { gifts: g.gifts, walking, step, look: look ?? undefined, hop: up, squash: M.hop ? Math.sin(M.hop * 22) * M.hop * .1 : 0, mood: M.puff > .3 ? 'wow' : singing ? Math.floor(t * 6) % 2 ? 'wow' : 'happy' : M.hop || walking ? 'happy' : 'calm' });
    if (g.gifts.pet) { c.save(); c.translate(x - r * 2.6, y - r * .62 - (walking ? Math.abs(Math.sin(step)) * r * .24 : 0)); try { g.gifts.pet(c, r * .66, t, { face: 1, mood: M.hop ? 'happy' : 'calm', walking }); } catch { /* shy */ } c.restore(); } // in front: behind fourteen presents nobody would see it
    if (M.puff) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 1, q = r * (.7 + (1 - M.puff) * 1.5); print(c, blob(x + Math.cos(a) * q, y - lift + Math.sin(a) * q, r * .3 * M.puff, { shape: 'cloud', seed: i }), { fill: PAPER, lw: 3, off: 0 }); }
    if (singing) TUNE.forEach(([i, at], k) => { const q = (t - sung - at) / 1.5; if (q > 0 && q < 1) { c.save(); TRAIL.notes?.(c, x + r * (1 + (k % 3) * .4) + q * r, y - lift - r * .2 - (i - 3) * r * .1, r * .55, { k, age: .04 + q * .9, t }); c.restore(); } });
  };
}

// While it is open the map hears nothing. Arrows go to the nearest button that way.
addEventListener('keydown', e => {
  if (!A) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return closeAlbum(); } const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], at = document.activeElement;
  if (e.key === 'Tab') { const L = [...A.el.querySelectorAll('button:not(:disabled):not([tabindex="-1"])')].filter(b => b.offsetParent), out = e.shiftKey ? L[0] : L[L.length - 1]; if (at === out || !A.el.contains(at)) { e.preventDefault(); (e.shiftKey ? L[L.length - 1] : L[0]).focus(); } } // round and round
  const side = at?.matches?.('[role=tab]') && D?.[0]; // the tabs see to left and right themselves
  if (D && !side && at?.closest?.('#album')) { const c = at.getBoundingClientRect(), x = c.x + c.width / 2, y = c.y + c.height / 2; let b = null, s = Infinity; for (const o of A.el.querySelectorAll('button:not(:disabled):not([tabindex="-1"])')) { if (o === at) continue; const r = o.getBoundingClientRect(), dx = r.x + r.width / 2 - x, dy = r.y + r.height / 2 - y, al = dx * D[0] + dy * D[1], off = Math.abs(dx * D[1]) + Math.abs(dy * D[0]); if (al > 6 && al + off * 2.4 < s) { s = al + off * 2.4; b = o; } } if (b) { b.focus(); sound.tick(); } e.preventDefault(); }
  if (!side) e.stopImmediatePropagation();
}, true);
addEventListener('resize', () => { A?.pics.forEach(fit); });
