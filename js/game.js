// The game object `g`: screen, clock, voice, bell, transitions. Every room receives it.
import { TAU, clamp, ease, hash, lerp } from './util.js';
import { INK, PAPER, blob, boil, hand } from './ink.js';
import { Letters } from './letters.js';
import { Stage } from './stage.js';
import { sound } from './sound.js';
import { save } from './save.js';
import * as two from './two.js';

const $ = id => document.getElementById(id);
const canvas = $('c'), ctx = canvas.getContext('2d', { alpha: false });
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export const g = {
  t: 0, speed: 1, s: 1, hw: 300, hh: 300, pal: null, pointer: null, gifts: [], scene: null, stage: null, layer: null, // layer: something covering the scene, e.g. a word being caught
  sound, save, calm: false, turn: 0, // turn: goes up whenever the room changes
  two: false, hand: 0, // two people at this screen (js/two.js), and whose hand is moving just now
  // Fresh ground for a room. Returns the Stage (also g.stage).
  newStage(opts) { this.stage = new Stage(this, opts); return this.stage; },
  // u, v in -1..1 → units, inside the play area
  place(u, v) { return { x: u * (this.hw - 58), y: v * (this.hh - 58) }; },
  inside(p) { const mx = this.hw - 20, my = this.hh - 20; return { x: clamp(p.x, -mx, mx), y: clamp(p.y, -my, my) }; },
  get tall() { return this.hh > this.hw * 1.05; },
  // ── time. Promises made here simply never resolve once the room is left.
  jobs: new Set(),
  tween(o, to, sec = .5, fn = ease.inOut, step) {
    return new Promise(ok => { const from = {}; for (const k in to) from[k] = o[k] ?? 0; const job = { t: 0, run: dt => { job.t += dt; const f = sec > 0 ? clamp(job.t / sec) : 1; for (const k in to) o[k] = lerp(from[k], to[k], fn(f)); step?.(f); if (f >= 1) { this.jobs.delete(job); ok(); } } }; this.jobs.add(job); });
  },
  wait(sec) { return this.tween({}, {}, sec); },
  after(sec, fn) { this.wait(sec).then(fn); },
  // ── voice. One short line at a time. '' hides it.
  say(str = '') { const el = $('say'); this.spoke = this.t; if (el.textContent === str) return; el.textContent = str; el.classList.remove('in'); if (str) { void el.offsetWidth; el.classList.add('in'); } },
  // ── a hand that shows the move, looping until touched. steps: [{from, to?}] of nodes or points
  ghost(steps) { this.ghostly = steps?.length ? { steps, i: 0, t: 0 } : null; },
  // ── bits of paper
  bits: [],
  sparks(x, y, n = 10, colors) { const C = colors ?? this.pal.hues; for (let i = 0; i < n && this.bits.length < 260; i++) { const a = Math.random() * TAU, v = 120 + Math.random() * 420; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, r: 5 + Math.random() * 9, k: Math.floor(Math.random() * 4), c: C[i % C.length], t: 0, life: .7 + Math.random() * .7, a, w: (Math.random() - .5) * 14 }); } },
  party() { const F = this.full; for (let k = 0; k < 6; k++) this.after(k * .13, () => this.sparks(lerp(F.x + F.w * .12, F.x + F.w * .88, Math.random()), lerp(F.y + F.h * .2, F.y + F.h * .7, Math.random()), 18)); },
  // Grow a colour over everything, swap what is underneath, let go.
  iris(x, y, color, swap, { hold = 0 } = {}) { if (this.veil) return; this.veil = { x, y, r: 0, R: Math.hypot(this.full.w, this.full.h), color, a: 1, t: 0, hold, swap }; sound.whoosh(); },
  // Somebody has chosen where to go, and the colour is closing already. Whoever arrives only now, at the end of a slide or a walk, or because a file came late, stays where they are: the newest wish counts.
  get going() { return !!this.veil?.swap; },
  // Rich scenery on twos, like film: draw(ctx, t) fills a sheet of its own a few times a second, and the sheet is shown every frame. For whole-screen things that nobody drags.
  film(name, fps, draw) {
    const f = this.films[name] ??= { ctx: document.createElement('canvas').getContext('2d') }, c = f.ctx.canvas, k = this.dpr * this.s, { width: w, height: h } = canvas, at = Math.floor(this.t * fps), size = [w, h, k, this.ox, this.oy].join();
    if (f.at !== at || f.size !== size) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } f.at = at; f.size = size; f.ctx.setTransform(1, 0, 0, 1, 0, 0); f.ctx.clearRect(0, 0, w, h); f.ctx.setTransform(k, 0, 0, k, this.ox * this.dpr, this.oy * this.dpr); draw(f.ctx, this.t); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0); ctx.restore();
  },
  films: {},
  // Big springy letters over the scene for a moment.
  shout(str, { sec = 1.1, y = 0, color = PAPER, size = 170 } = {}) { const L = new Letters(str, Math.min(this.full.w * .86, 1000), this.full.h * .5, { top: size, color, line: this.pal.ink === INK ? INK : '#000' }); this.shouting = { L, y, t: 0, sec }; return this.wait(sec); },
  clear() { const v = this.veil; if (v?.swap) { v.swap = null; v.t = .42 + v.hold; } /* somebody went elsewhere meanwhile */ this.turn++; this.jobs.clear(); this.bits = []; this.ghostly = null; this.shouting = null; this.layer = null; },
  go(scene, ...args) { this.scene?.leave?.(); this.clear(); this.scene = scene; $('hud').hidden = true; $('b-nope').hidden = $('b-next').hidden = true; this.say(''); this.stage = null; scene.enter?.(...args); this.fitGround(); },
  setPal(p) { this.pal = p; this.fitGround(); },
  fitGround() { const c = this.pal?.ground ?? '#ffd400'; document.body.style.background = c; document.documentElement.style.setProperty('--ground', c); document.documentElement.style.setProperty('--pip', this.pal?.ink ?? INK); document.querySelector('meta[name=theme-color]').content = c; },
  resize() {
    const W = this.W = innerWidth, H = this.H = innerHeight, short = H < 500; this.sharp(Math.min(this.maxDpr, devicePixelRatio || 1));
    const top = (short ? 54 : 66) + (this.scene?.crown ?? 0) /* somebody has a second row up there */, bot = short ? 62 : 106, pw = W - 12, ph = H - top - bot, ow = this.hw, oh = this.hh;
    this.s = clamp(Math.min(pw, ph) / 700, .3, 1.6); this.ox = W / 2; this.oy = top + ph / 2; this.hh = ph / this.s / 2; this.hw = Math.min(pw / this.s / 2, this.hh * 1.75); this.hh = Math.min(this.hh, this.hw * 1.75);
    this.full = { x: -this.ox / this.s, y: -this.oy / this.s, w: W / this.s, h: H / this.s };
    this.stage?.resize(ow, oh, this.hw, this.hh); this.scene?.resize?.(); this.stage?.settle();
  },
  maxDpr: 2, sharp(d) { this.dpr = d; canvas.width = Math.round(this.W * d); canvas.height = Math.round(this.H * d); }, // pixels per css pixel. Moves nothing.
  unit(e) { return { x: (e.clientX - this.ox) / this.s, y: (e.clientY - this.oy) / this.s }; },
  pixel(p) { return { x: p.x * this.s + this.ox, y: p.y * this.s + this.oy }; }, // for tests and DOM placement
};

function drawBits(dt) {
  for (const b of g.bits) { b.t += dt; b.vy += 900 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; const k = clamp((b.life - b.t) * 4) * b.r; if (k <= 0) continue; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.fillStyle = b.c; ctx.strokeStyle = g.pal.ink; ctx.lineWidth = 2.5; ctx.beginPath(); if (b.k === 0) ctx.arc(0, 0, k * .8, 0, TAU); else if (b.k === 1) ctx.rect(-k * .7, -k * .7, k * 1.4, k * 1.4); else if (b.k === 2) { ctx.moveTo(0, -k); ctx.lineTo(k, k * .8); ctx.lineTo(-k, k * .8); ctx.closePath(); } else { ctx.moveTo(-k, 0); ctx.quadraticCurveTo(-k / 2, -k, 0, 0); ctx.quadraticCurveTo(k / 2, k, k, 0); } if (b.k < 3) ctx.fill(); ctx.stroke(); ctx.restore(); }
  g.bits = g.bits.filter(b => b.t < b.life);
}
function drawGhost(dt) {
  const G = g.ghostly; if (!G) return; G.t += dt; const S = G.steps[G.i], f = G.t / (S.hold ? 3.6 : 1.9); ghostHand(S, f); if (S.and) ghostHand(S.and, f); // and: what the other one does meanwhile
  if (f >= 1) { G.t = 0; G.i = (G.i + 1) % G.steps.length; }
}
function ghostHand(S, f) { // k: whose hand it is, if that matters. hold: press and stay; a ring goes round while the finger is down
  const q = p => typeof p === 'function' ? p() : p, a = q(S.from), b = q(S.to ?? S.from), m = ease.inOut(clamp((f - .22) / .5)), x = lerp(a.x, b.x, m), y = lerp(a.y, b.y, m), up = S.hold ? .9 : .78, down = f > .16 && f < up ? 1 : 0;
  ctx.globalAlpha = clamp(Math.min(f * 8, (1 - f) * 8)); if (down) { ctx.strokeStyle = g.pal.ink; ctx.lineWidth = 4; if (S.to) { ctx.setLineDash([3, 13]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); } else if (S.hold) { const R = 46, a0 = -TAU / 4; ctx.lineCap = 'round'; for (const [w, col, to] of [[4, g.pal.ink, 1], [13, g.pal.ink, clamp((f - .16) / .7)], [6, '#fffdf6', clamp((f - .16) / .7)]]) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, R, a0, a0 + TAU * to); ctx.stroke(); } } else { ctx.beginPath(); ctx.arc(x, y, 14 + (f - .16) * 60, 0, TAU); ctx.stroke(); } }
  hand(ctx, x, y + 6, .95, down, two.COLORS[S.k]); ctx.globalAlpha = 1;
}
// Quiet scenery used when a world draws none: a few enormous shapes, drifting.
export function drift(ctx, F, t, pal, seed = 1) {
  const C = pal.shade ?? [pal.ground];
  for (let i = 0; i < 5; i++) { const x = F.x + F.w * (.5 + .52 * hash(seed, i)) + Math.sin(t * .1 + i * 2) * 24, y = F.y + F.h * (.5 + .52 * hash(seed, i, 7)) + Math.cos(t * .13 + i) * 20, r = Math.min(F.w, F.h) * (.16 + .1 * (hash(seed, i, 3) + 1)); ctx.fillStyle = C[i % C.length]; const s = ['blob', 'dot', 'flower', 'tri', 'egg', 'cloud'][(i + seed) % 6]; ctx.save(); const a = boil.amp; boil.amp = 0; ctx.fill(blob(x, y, r, { shape: s, seed: i + seed, rot: t * .03 * (i % 2 ? 1 : -1), n: 40 })); boil.amp = a; ctx.restore(); }
}

// The curtain runs before everything else in a frame, so that nobody from the old room is halfway through a sentence when it is swapped.
function curtain(v, dt) {
  v.t += dt; if (v.swap && v.t < .42) v.r = v.R * ease.in(v.t / .42) + 20; else if (v.swap) { v.r = v.R * 1.1; v.t = .42; const f = v.swap; v.swap = null; f(); } else { v.a = 1 - clamp((v.t - .42 - v.hold) / .3); if (v.a <= 0) g.veil = null; }
}
// Too slow? Try fewer pixels. If that did not help (a phone saving its battery draws 30 pictures a second whatever we do), take them back.
let slow = 1 / 60, seen = 0, trial = null, vain = 0;
function pace(raw) {
  slow += (raw - slow) * Math.min(.2, raw * 2); if ((seen += raw) < 2.5) return; const d = g.dpr;
  if (trial) { if (slow > trial.slow * .88) { vain++; g.maxDpr = trial.was; g.sharp(trial.was); } trial = null; seen = 0; }
  else if (slow > .024 && d > 1 && vain < 2) { trial = { was: d, slow }; g.maxDpr = d > 1.5 ? 1.5 : 1; g.sharp(g.maxDpr); seen = 0; }
}
let last = 0, id = null; // id: the one finger we listen to
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
  const raw = (now - last) / 1000; last = now; const go = Math.min(raw, 1 / 24) * g.speed * (g.rush && (id !== null || (g.two && two.busy())) ? 3 : 1); // hold to hurry a proof along
  if (raw < .5) pace(raw); if (g.veil) curtain(g.veil, go);
  const dt = g.layer?.still ? 0 : go; // somebody is reading: everything in the room waits, also what was meant to happen in a second
  if (g.two) two.update(Math.min(raw, 1 / 24)); g.t += dt; boil.f = Math.floor(g.t * (g.calm ? 1.5 : 7)) % 997; boil.amp = g.calm ? .35 : 1;
  const sub = Math.ceil(dt / (1 / 50)); // none at all while the clock stands
  for (let i = 0; i < sub; i++) { for (const j of [...g.jobs]) if (g.jobs.has(j)) j.run(dt / sub); g.stage?.update(dt / sub); }
  g.scene?.update?.(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.fillStyle = g.pal.ground; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const k = g.dpr * g.s; ctx.setTransform(k, 0, 0, k, g.ox * g.dpr, g.oy * g.dpr);
  if (g.layer) { g.layer.update?.(dt); g.layer.draw(ctx, g.t); } else g.scene?.draw?.(ctx, g.t);
  drawBits(dt); drawGhost(dt); if (g.two) two.draw(ctx);
  const S = g.shouting; if (S) { S.t += dt; S.L.update(dt, null); const out = clamp((S.t - S.sec) / .25); S.L.draw(ctx, 0, S.y, { alpha: 1 - out, scale: 1 + out * .4 }); if (out >= 1) g.shouting = null; }
  const v = g.veil; if (v) { ctx.globalAlpha = v.a; ctx.fillStyle = v.color; ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, TAU); ctx.fill(); if (v.a === 1) { ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke(); } ctx.globalAlpha = 1; }
}
export function start(first) {
  g.calm = !!calm?.matches; calm?.addEventListener?.('change', e => { g.calm = e.matches; });
  // paper grain, once
  const n = document.createElement('canvas'); n.width = n.height = 180; const c = n.getContext('2d'), d = c.createImageData(180, 180); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 0; d.data[i + 3] = Math.random() ** 3 * 255; } c.putImageData(d, 0, 0); $('grain').style.backgroundImage = `url(${n.toDataURL()})`;
  addEventListener('resize', () => g.resize()); g.resize();
  const who = () => g.layer ?? g.scene;
  canvas.addEventListener('pointerdown', e => { if (e.button > 0 || (id !== null && !g.two)) return; e.preventDefault(); canvas.focus({ preventScroll: true }); if (g.two) { try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } return two.down(e); } id = e.pointerId; try { canvas.setPointerCapture(id); } catch { /* fine */ } g.pointer = g.unit(e); if (g.veil) return; g.ghostly = null; who()?.down?.(g.pointer); });
  canvas.addEventListener('pointermove', e => { const pair = g.two && e.pointerId !== id; if (id !== null && e.pointerId !== id && !pair) return; const L = e.getCoalescedEvents?.().slice(-6); for (const q of L?.length ? L : [e]) { if (pair) { two.move(e, g.unit(q)); continue; } g.pointer = g.unit(q); who()?.move?.(g.pointer); } });
  // lost: the phone took the finger away (a call, a system swipe, a palm). Put things down where they were last seen, but do not count it as a touch.
  const up = (e, lost) => { if (e.pointerId !== id) { if (g.two) return two.up(e, lost); if (id === null && e.pointerType !== 'mouse') g.pointer = null; return; } id = null; const p = lost ? g.pointer : g.unit(e); if (lost) g.stage?.cancel(); if (p && (!lost || !g.layer || g.layer.still)) who()?.up?.(p, lost); if (e.pointerType !== 'mouse') g.pointer = null; };
  canvas.addEventListener('pointerup', e => up(e)); for (const k of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(k, e => up(e, true)); canvas.addEventListener('pointerleave', () => { if (g.two) return two.leave(); if (id !== null) return; g.pointer = null; if (g.stage) g.stage.lastP = null; });
  // This is a toy, not a page: no menus, magnifying glasses, double-tap zoom or pull-to-refresh under the finger.
  canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault()); Object.assign(document.documentElement.style, { touchAction: 'manipulation', overscrollBehavior: 'none' });
  // Phones only let sound begin when a finger is lifted, others already when it lands. Ask every time.
  for (const k of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(k, () => sound.unlock(), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => sound.rest(document.hidden));
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || g.veil) return; if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return; if (g.two && !e.target.closest?.('input') /* a slider needs the arrows itself */ && two.key(e)) { e.preventDefault(); return; } if ((g.layer ?? g.scene)?.key?.(e.key)) { g.ghostly = null; e.preventDefault(); } });
  addEventListener('keyup', e => { if (g.two) two.keyup(e); }); addEventListener('blur', () => { if (g.two) two.drop(); });
  document.addEventListener('click', e => { if (e.detail && e.target.closest?.('#hud, #foot, #b-mute')) canvas.focus({ preventScroll: true }); }); // so the keyboard goes back to the game
  const mute = () => { sound.mute(save.muted); $('b-mute').setAttribute('aria-pressed', save.muted); }; mute();
  $('b-mute').onclick = () => { save.muted = !save.muted; import('./save.js').then(m => m.keep()); sound.unlock(); mute(); };
  first(); requestAnimationFrame(t => { last = t; frame(t); });
}
