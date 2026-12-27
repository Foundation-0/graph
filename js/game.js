// The game object `g`: screen, clock, voice, bell, transitions. Every room receives it.
import { TAU, clamp, ease, hash, lerp } from './util.js';
import { INK, PAPER, blob, boil, hand } from './ink.js';
import { Letters } from './letters.js';
import { Stage } from './stage.js';
import { sound } from './sound.js';
import { save } from './save.js';

const $ = id => document.getElementById(id);
const canvas = $('c'), ctx = canvas.getContext('2d', { alpha: false });
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export const g = {
  t: 0, speed: 1, s: 1, hw: 300, hh: 300, pal: null, pointer: null, gifts: [], scene: null, stage: null, layer: null, // layer: something covering the scene, e.g. a word being caught
  sound, save, calm: false,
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
  say(str = '') { const el = $('say'); if (el.textContent === str) return; el.textContent = str; el.classList.remove('in'); if (str) { void el.offsetWidth; el.classList.add('in'); } },
  // ── a hand that shows the move, looping until touched. steps: [{from, to?}] of nodes or points
  ghost(steps) { this.ghostly = steps?.length ? { steps, i: 0, t: 0 } : null; },
  // ── bits of paper
  bits: [],
  sparks(x, y, n = 10, colors) { const C = colors ?? this.pal.hues; for (let i = 0; i < n && this.bits.length < 260; i++) { const a = Math.random() * TAU, v = 120 + Math.random() * 420; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, r: 5 + Math.random() * 9, k: Math.floor(Math.random() * 4), c: C[i % C.length], t: 0, life: .7 + Math.random() * .7, a, w: (Math.random() - .5) * 14 }); } },
  party() { const F = this.full; for (let k = 0; k < 6; k++) this.after(k * .13, () => this.sparks(lerp(F.x + F.w * .12, F.x + F.w * .88, Math.random()), lerp(F.y + F.h * .2, F.y + F.h * .7, Math.random()), 18)); },
  // Grow a colour over everything, swap what is underneath, let go.
  iris(x, y, color, swap, { hold = 0 } = {}) {
    if (this.veil) return; const R = Math.hypot(this.full.w, this.full.h), v = this.veil = { x, y, r: 0, color, a: 1 }; sound.whoosh();
    const job = { t: 0, run: dt => { job.t += dt; if (job.t < .42) v.r = R * ease.in(job.t / .42) + 20; else if (!job.done) { v.r = R * 1.1; job.done = true; swap(); this.jobs.add(job); } else { v.a = 1 - clamp((job.t - .42 - hold) / .3); if (v.a <= 0) { this.veil = null; this.jobs.delete(job); } } } };
    this.jobs.add(job);
  },
  // Big springy letters over the scene for a moment.
  shout(str, { sec = 1.1, y = 0, color = PAPER, size = 170 } = {}) { const L = new Letters(str, Math.min(this.full.w * .86, 1000), this.full.h * .5, { top: size, color, line: this.pal.ink === INK ? INK : '#000' }); this.shouting = { L, y, t: 0, sec }; return this.wait(sec); },
  clear() { this.jobs.clear(); this.bits = []; this.ghostly = null; this.shouting = null; this.layer = null; },
  go(scene, ...args) { this.scene?.leave?.(); this.clear(); this.scene = scene; $('hud').hidden = true; $('b-nope').hidden = $('b-next').hidden = true; this.say(''); this.stage = null; scene.enter?.(...args); this.fitGround(); },
  setPal(p) { this.pal = p; this.fitGround(); },
  fitGround() { const c = this.pal?.ground ?? '#ffd400'; document.body.style.background = c; document.documentElement.style.setProperty('--ground', c); document.documentElement.style.setProperty('--pip', this.pal?.ink ?? INK); document.querySelector('meta[name=theme-color]').content = c; },
  resize() {
    const W = innerWidth, H = innerHeight, short = H < 500; this.dpr = Math.min(this.maxDpr ?? 2, devicePixelRatio || 1);
    canvas.width = Math.round(W * this.dpr); canvas.height = Math.round(H * this.dpr); this.W = W; this.H = H;
    const top = short ? 54 : 66, bot = short ? 62 : 106, pw = W - 12, ph = H - top - bot, ow = this.hw, oh = this.hh;
    this.s = clamp(Math.min(pw, ph) / 700, .3, 1.6); this.ox = W / 2; this.oy = top + ph / 2; this.hh = ph / this.s / 2; this.hw = Math.min(pw / this.s / 2, this.hh * 1.75); this.hh = Math.min(this.hh, this.hw * 1.75);
    this.full = { x: -this.ox / this.s, y: -this.oy / this.s, w: W / this.s, h: H / this.s };
    this.stage?.resize(ow, oh, this.hw, this.hh); this.scene?.resize?.(); this.stage?.settle();
  },
  unit(e) { return { x: (e.clientX - this.ox) / this.s, y: (e.clientY - this.oy) / this.s }; },
  pixel(p) { return { x: p.x * this.s + this.ox, y: p.y * this.s + this.oy }; }, // for tests and DOM placement
};

function drawBits(dt) {
  for (const b of g.bits) { b.t += dt; b.vy += 900 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; const k = clamp((b.life - b.t) * 4) * b.r; if (k <= 0) continue; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.fillStyle = b.c; ctx.strokeStyle = g.pal.ink; ctx.lineWidth = 2.5; ctx.beginPath(); if (b.k === 0) ctx.arc(0, 0, k * .8, 0, TAU); else if (b.k === 1) ctx.rect(-k * .7, -k * .7, k * 1.4, k * 1.4); else if (b.k === 2) { ctx.moveTo(0, -k); ctx.lineTo(k, k * .8); ctx.lineTo(-k, k * .8); ctx.closePath(); } else { ctx.moveTo(-k, 0); ctx.quadraticCurveTo(-k / 2, -k, 0, 0); ctx.quadraticCurveTo(k / 2, k, k, 0); } if (b.k < 3) ctx.fill(); ctx.stroke(); ctx.restore(); }
  g.bits = g.bits.filter(b => b.t < b.life);
}
function drawGhost(dt) {
  const G = g.ghostly; if (!G) return; G.t += dt; const S = G.steps[G.i], q = p => typeof p === 'function' ? p() : p, a = q(S.from), b = q(S.to ?? S.from), T = 1.9;
  const f = G.t / T, m = ease.inOut(clamp((f - .22) / .5)), x = lerp(a.x, b.x, m), y = lerp(a.y, b.y, m), down = f > .16 && f < .78 ? 1 : 0;
  ctx.globalAlpha = clamp(Math.min(f * 8, (1 - f) * 8)); if (down) { ctx.strokeStyle = g.pal.ink; ctx.lineWidth = 4; if (S.to) { ctx.setLineDash([3, 13]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); } else { ctx.beginPath(); ctx.arc(x, y, 14 + (f - .16) * 60, 0, TAU); ctx.stroke(); } }
  hand(ctx, x, y + 6, .95, down); ctx.globalAlpha = 1; if (f >= 1) { G.t = 0; G.i = (G.i + 1) % G.steps.length; }
}
// Quiet scenery used when a world draws none: a few enormous shapes, drifting.
export function drift(ctx, F, t, pal, seed = 1) {
  const C = pal.shade ?? [pal.ground];
  for (let i = 0; i < 5; i++) { const x = F.x + F.w * (.5 + .52 * hash(seed, i)) + Math.sin(t * .1 + i * 2) * 24, y = F.y + F.h * (.5 + .52 * hash(seed, i, 7)) + Math.cos(t * .13 + i) * 20, r = Math.min(F.w, F.h) * (.16 + .1 * (hash(seed, i, 3) + 1)); ctx.fillStyle = C[i % C.length]; const s = ['blob', 'dot', 'flower', 'tri', 'egg', 'cloud'][(i + seed) % 6]; ctx.save(); const a = boil.amp; boil.amp = 0; ctx.fill(blob(x, y, r, { shape: s, seed: i + seed, rot: t * .03 * (i % 2 ? 1 : -1), n: 40 })); boil.amp = a; ctx.restore(); }
}

let last = 0, slow = 0, frames = 0, id = null; // id: the one finger we listen to
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
  const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, 1 / 24) * g.speed * (g.rush && id !== null ? 3 : 1); // hold to hurry a proof along
  if (raw < .2) { slow = slow * .97 + raw * .03; if (++frames > 200 && slow > .03 && g.dpr > 1) { g.maxDpr = 1; frames = 0; g.resize(); } }
  g.t += dt; boil.f = Math.floor(g.t * (g.calm ? 1.5 : 7)) % 997; boil.amp = g.calm ? .35 : 1;
  const sub = Math.max(1, Math.ceil(dt / (1 / 50)));
  for (let i = 0; i < sub; i++) { for (const j of [...g.jobs]) j.run(dt / sub); g.stage?.update(dt / sub); }
  g.scene?.update?.(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.fillStyle = g.pal.ground; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const k = g.dpr * g.s; ctx.setTransform(k, 0, 0, k, g.ox * g.dpr, g.oy * g.dpr);
  if (g.layer) { g.layer.update?.(dt); g.layer.draw(ctx, g.t); } else g.scene?.draw?.(ctx, g.t);
  drawBits(dt); drawGhost(dt);
  const S = g.shouting; if (S) { S.t += dt; S.L.update(dt, null); const out = clamp((S.t - S.sec) / .25); S.L.draw(ctx, 0, S.y, { alpha: 1 - out, scale: 1 + out * .4 }); if (out >= 1) g.shouting = null; }
  const v = g.veil; if (v) { ctx.globalAlpha = v.a; ctx.fillStyle = v.color; ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, TAU); ctx.fill(); if (v.a === 1) { ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke(); } ctx.globalAlpha = 1; }
}
export function start(first) {
  g.calm = !!calm?.matches; calm?.addEventListener?.('change', e => { g.calm = e.matches; });
  // paper grain, once
  const n = document.createElement('canvas'); n.width = n.height = 180; const c = n.getContext('2d'), d = c.createImageData(180, 180); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 0; d.data[i + 3] = Math.random() ** 3 * 255; } c.putImageData(d, 0, 0); $('grain').style.backgroundImage = `url(${n.toDataURL()})`;
  addEventListener('resize', () => g.resize()); g.resize();
  canvas.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); canvas.focus({ preventScroll: true }); id = e.pointerId; try { canvas.setPointerCapture(id); } catch { /* fine */ } sound.unlock(); g.pointer = g.unit(e); if (g.veil) return; g.ghostly = null; (g.layer ?? g.scene)?.down?.(g.pointer); });
  canvas.addEventListener('pointermove', e => { if (id !== null && e.pointerId !== id) return; for (const q of e.getCoalescedEvents?.().slice(-6) ?? []) if (id !== null) { g.pointer = g.unit(q); (g.layer ?? g.scene)?.move?.(g.pointer); } g.pointer = g.unit(e); (g.layer ?? g.scene)?.move?.(g.pointer); });
  const up = e => { if (e.pointerId !== id) return; id = null; (g.layer ?? g.scene)?.up?.(g.unit(e)); if (e.pointerType !== 'mouse') g.pointer = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { if (id === null) g.pointer = null; });
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || g.veil) return; if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return; sound.unlock(); if ((g.layer ?? g.scene)?.key?.(e.key)) { g.ghostly = null; e.preventDefault(); } });
  document.addEventListener('click', e => { if (e.detail && e.target.closest?.('#hud, #foot, #b-mute')) canvas.focus({ preventScroll: true }); }); // so the keyboard goes back to the game
  const mute = () => { sound.mute(save.muted); $('b-mute').setAttribute('aria-pressed', save.muted); }; mute();
  $('b-mute').onclick = () => { save.muted = !save.muted; import('./save.js').then(m => m.keep()); sound.unlock(); mute(); };
  first(); requestAnimationFrame(t => { last = t; frame(t); });
}
