// Every lamp down there is lit, so now it can be seen from outside. The plane that never ends has a rim, the rim has two legs, and it is looking at us.
// Then the player may look closer: in the middle of it stands somebody, and inside that somebody there is a plane that never ends.
import { g } from '../game.js';
import { plane } from './map.js';
import { critter, hero, heroFace } from '../critter.js';
import { INK, PAPER, blob, boil, mix } from '../ink.js';
import { TAU, clamp, ease } from '../util.js';
import { flat, size } from './plane.js';
import { save, keep } from '../save.js';
import { sound } from '../sound.js';
import { world } from '../world.js';
import { tell } from '../feats.js';
import { BONE, COAL, SMOKE, burst } from './cut.js';

const $ = id => document.getElementById(id), HUES = ['#e8352b', '#f2b705', '#1fa58a', '#2b50e0', '#ff6f91'], DISC = .93, SMALL = .15, K = 1 / (DISC * SMALL), OUT = 5.5; // K: how much bigger the outer one is than the one inside it
let art; // the plane as seen from its middle, once, in a disc of radius 1
const cells = () => art ??= (() => {
  const by = HUES.map(() => new Path2D()), who = [], specks = new Path2D(); for (const v of plane()) { if (v.d > 5 || !v.cell) continue; const P = by[v.tint % 5]; v.cell.forEach((p, i) => { const q = flat(p); i ? P.lineTo(q.x, q.y) : P.moveTo(q.x, q.y); }); P.closePath(); const q = flat(v.p), s = size(q); if (v.d && v.d < 3) who.push({ ...q, r: s * .19, seed: v.i % 90 + 5, mood: ['calm', 'happy', 'wow', 'calm', 'love'][v.i % 5] }); else if (v.d) for (const k of [-1, 1]) { const e = s * .07; specks.moveTo(q.x + k * e * 1.5 + e, q.y); specks.arc(q.x + k * e * 1.5, q.y, e, 0, TAU); } } return { by, who, specks };
})();

export const waken = {
  enter() { cells(); this.t = 0; this.z = .98; this.v = 0; this.k = 0; this.hold = this.open = this.paper = false; this.hop = 0; this.deep = 0; this.beat = 0; this.steps = 0; this.shown = false; world.next = null; g.setPal({ ground: '#0b090d', ink: INK, hues: HUES }); sound.scale = [0, 2, 4, 6, 8, 10]; sound.root = 50; },
  leave() { sound.scale = [0, 2, 4, 7, 9]; sound.root = 50; },
  update(dt) {
    const was = this.t; this.t += dt; const t = this.t, at = (s, fn) => was < s && t >= s && fn();
    at(.8, () => g.say('every lamp is lit.')); at(3.4, () => { g.say('stand back.'); sound.slide([120, 480], 4.4, .1, 'triangle'); });
    if (t > 3.6 && t < 3.6 + OUT) this.z = .98 * (1 - ease.inOut((t - 3.6) / OUT)); at(3.6 + OUT, () => { this.z = 0; });
    if (t > 7 && !this.paper) { this.paper = true; g.setPal({ ground: '#fbf6ea', ink: INK, hues: HUES }); }
    at(3.9 + OUT, () => { sound.chord([0, 2, 4, 7, 9], .09); this.hop = 1; save.woken = true; keep(); tell('woken'); }); at(4.6 + OUT, () => g.say('oh. it was you.')); at(7.6 + OUT, () => g.say('all of it. the whole time.'));
    at(11 + OUT, () => { this.open = true; g.say('hold on, and look closer.'); g.ghost([{ from: { x: 0, y: this.y } }]); });
    if (this.hop > 0) this.hop = Math.max(0, this.hop - dt * .8);
    if (this.open) { this.v += ((this.hold ? g.calm ? .16 : .34 : 0) - this.v) * Math.min(1, dt * 2.4); this.z += this.v * dt; if (this.v > .02 && (this.beat += dt * (this.v / .34)) > .2) { this.beat = 0; this.steps++; for (let o = 0; o < 4; o++) { const p = ((400 - this.steps + o * 5) % 20) / 20; sound.note(Math.round(p * 20) - 5, .12 * Math.sin(p * Math.PI) ** 2, 0, .8); } } } // stairs that go down for ever and never get lower
    const d = Math.floor(this.z); if (d > this.deep) { this.deep = d; g.say(['', 'and in there...', 'there is no bottom.', 'go on, if you like. it does.'][d] ?? ''); if (d >= 2 && !this.shown) { this.shown = true; world.next = () => this.out(); $('b-next').hidden = false; } }
    if (this.open && t > 34 + OUT && !this.shown) { this.shown = true; world.next = () => this.out(); $('b-next').hidden = false; }
  },
  out() { if (!g.veil) g.toMap('dot'); },
  get y() { return -g.hh * .06; }, get r() { return Math.min(g.hw, g.hh) * .36; },
  draw(ctx, t) {
    const F = g.full, z = Math.max(0, this.z), j = Math.floor(z), f = z - j, day = clamp((.62 - z) / .4), r = this.r * K ** f; ctx.fillStyle = j ? COAL : mix('#0b090d', '#fbf6ea', this.t < 3 ? 0 : this.open ? 1 : day); ctx.fillRect(F.x, F.y, F.w, F.h);
    ctx.save(); ctx.translate(0, this.y * (1 - f * f)); if (j) this.inside(ctx, t, r * K, 1); else if (day < 1 && !this.open) burst(ctx, 0, 0, r * 1.06, r * 1.7, 110, { color: day ? mix(SMOKE, '#fbf6ea', day) : SMOKE, w: r * .012, rot: t * .02 }); this.one(ctx, t, r, 2); ctx.restore();
  },
  // Somebody of radius r, with everything inside. From near one sees through the face.
  one(ctx, t, r, left) {
    const px = r * g.s, big = Math.min(g.hw, g.hh), see = clamp((r / big - .4) / .5), show = Math.max(see, this.open || this.t < 4 ? clamp((px - 30) / 60) * .34 : see), hop = (this.hop > 0 ? Math.abs(Math.sin(this.hop * 9)) * this.hop * .3 : 0) * r, lid = this.open ? 0 : this.t < 4 + OUT ? 1 : 0;
    const body = (c, R, T, o) => { const P = blob(0, 0, R, { seed: 9, n: 30, amp: .012 }); c.strokeStyle = PAPER; c.lineWidth = R * .2; c.stroke(P); c.fillStyle = INK; c.fill(P); if (show > .01 && px > 14) { c.save(); c.globalAlpha = show; this.inside(c, T, R, left - 1); c.restore(); } if (see < 1) { c.save(); c.globalAlpha = 1 - see; heroFace(c, R, { ...o, lid: lid || o.lid, mood: this.t < 4 + OUT ? 'sleep' : this.hold ? 'wow' : 'happy' }); c.restore(); } };
    if (r > Math.hypot(g.full.w, g.full.h)) { this.inside(ctx, t, r, left - 1); return; } const legs = clamp(1 - see * 1.4); if (legs > 0) hero(ctx, 0, 0, r, t, { gifts: Object.assign(legs > .6 && left > 1 ? Object.assign([], g.gifts) : [], { who: body }), hop, look: this.hold ? { x: 0, y: 0 } : g.pointer && { x: g.pointer.x, y: g.pointer.y - this.y } }); else body(ctx, r, t, { mood: 'calm', dir: 1, lk: { x: 0, y: 0 }, lid: 0 });
  },
  inside(ctx, t, r, left) { // the plane, and in the middle of it, somebody
    const A = cells(), R = r * DISC, amp = boil.amp; ctx.save(); ctx.scale(R, R); ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fillStyle = COAL; ctx.fill(); A.by.forEach((P, i) => { ctx.fillStyle = HUES[i]; ctx.fill(P); ctx.strokeStyle = COAL; ctx.lineWidth = .009; ctx.stroke(P); }); ctx.fillStyle = COAL; ctx.fill(A.specks); ctx.restore();
    if (R * g.s > 60) for (const c of A.who) { const x = c.x * R, y = c.y * R; if (Math.abs(x) - c.r * R > g.full.w || Math.abs(y) - c.r * R > g.full.h) continue; critter(ctx, { x, y, r: c.r * R, color: BONE, seed: c.seed, mood: c.mood }, t + c.seed); }
    ctx.strokeStyle = BONE; ctx.lineWidth = R * .012; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); if (left >= 0 && R * SMALL * g.s > 2) this.one(ctx, t, R * SMALL, left); boil.amp = amp;
  },
  down() { this.hold = true; g.ghost(null); }, move() {}, up() { this.hold = false; },
  key(k) { if (k === 'Escape') { this.out(); return true; } if (k === 'Enter' || k === ' ') { if (this.shown && k === 'Enter') this.out(); else if (this.open) this.hold = !this.hold; return true; } },
};
