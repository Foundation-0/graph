// Through the hole. Sheet after sheet goes by, each a little further from paper; then there are no more sheets.
import { g } from '../game.js';
import { map } from '../map.js';
import { below } from './map.js';
import { hero } from '../critter.js';
import { blob, boil } from '../ink.js';
import { TAU, clamp, ease, hash, lerp } from '../util.js';
import { save, keep } from '../save.js';
import { sound } from '../sound.js';
import { dig } from './index.js';
import { wear } from '../world.js';
import { ASH, BONE, COAL, SMOKE, burst, gaze } from './cut.js';

// What the world lies on. Each sheet: its colour, the colour of its torn edge, and what is on it.
const SHEETS = [['#fbf6ea', '#ffffff', 'map'], ['#ffd400', '#fffdf6', 'dots'], ['#ff5fa2', '#fffdf6', 'rays'], ['#3f6bff', '#fffdf6', 'rings'], ['#00b8a9', '#fffdf6', 'dots'], ['#ff5136', '#fffdf6', 'rays'], ['#7a45e0', '#e9dfff', 'rings'], ['#5a2f6b', '#cdb6d6', 'dots'], ['#38203f', '#a58ba9', 'rays'], ['#221527', '#8a7590', 'rings'], ['#150e19', '#6d6172', 'rays'], ['#100d13', BONE, 'eyes']], LONG = 9.4;
export const fall = {
  enter({ x = 0, y = 0 } = {}) { this.t = 0; this.x = x; this.y = y; this.n = 0; this.hurry = 1; this.gone = false; wear(); g.setPal({ ground: '#100d13', ink: BONE, hues: [BONE, '#ffd400', '#ff5fa2', '#3f6bff'] }); if (!map.N) map.resize(); sound.scale = [0, 2, 4, 6, 8, 10]; sound.root = 62; sound.slide([700, 90], 1.4, .16, 'triangle'); },
  leave() { sound.scale = [0, 2, 4, 7, 9]; sound.root = 50; },
  update(dt) {
    this.t += dt * this.hurry; const f = clamp(this.t / LONG), k = Math.floor(this.z()); if (k > this.n && k < SHEETS.length) { this.n = k; sound.whoosh(.25); sound.note(9 - k, .22, 0, 1.2); } // the whole-tone stairs, downwards
    if (this.t > 1.2 && this.said !== 1 && this.t < 3) { this.said = 1; g.say('oh.'); } if (this.t > 3 && this.said === 1) { this.said = 2; g.say(''); }
    if (f >= 1 && !this.gone) { this.gone = true; this.said = 0; save.fell = true; keep(); sound.root = 38; sound.chord([0, 3, 5], .02, .3); sound.noise(.5, 160, .4, 60); dig().then(() => g.scene === this && g.go(below, 'lamps', { fell: true })); }
  },
  z() { const f = clamp(this.t / LONG); return (f < .12 ? f * f / .24 : f - .06) / .94 * (SHEETS.length - .1); }, // how many sheets have gone by
  draw(ctx, t) {
    const F = g.full, R = Math.hypot(F.w, F.h) / 2, z = this.z(), q = ease.inOut(clamp(this.t / 1.6)), cx = lerp(this.x, F.x + F.w / 2, q), cy = lerp(this.y, F.y + F.h / 2, q); ctx.fillStyle = COAL; ctx.fillRect(F.x, F.y, F.w, F.h); burst(ctx, cx, cy, 20, R * .5, 60, { color: SMOKE, w: 4, rot: t * .3 });
    for (let i = SHEETS.length - 1; i >= 0; i--) { // the hole in sheet i, as big as it looks from here
      const d = i - z, r = d > 5.4 ? 0 : R * 1.25 * Math.exp(-(d + .55) * 1.15); if (r > R * 1.5) continue; const [col, edge, kind] = SHEETS[i], wob = { shape: 'blob', seed: i * 3 + 2, n: 40, amp: .03, rot: hash(i, 4) * 3 + t * .1 * (i % 2 ? 1 : -1) }; if (!r) continue;
      const hole = blob(cx, cy, r, wob), P = new Path2D(); P.rect(F.x - 40, F.y - 40, F.w + 80, F.h + 80); P.addPath(hole); ctx.save(); ctx.clip(P, 'evenodd'); ctx.fillStyle = col; ctx.fillRect(F.x, F.y, F.w, F.h);
      if (kind === 'map') { const s = lerp(1, 1.35, clamp(z)); ctx.translate(this.x, this.y); ctx.scale(s, s); ctx.translate(-this.x, -this.y); map.sheet(ctx, t, {}); }
      else if (kind === 'rays') burst(ctx, cx, cy, r * 1.05, r * 2.6, 44, { color: edge + '66', w: r * .03, seed: i }); else if (kind === 'rings') { ctx.strokeStyle = edge + '55'; ctx.lineWidth = r * .05; for (let k = 1; k < 7; k++) ctx.stroke(blob(cx, cy, r * (1 + k * .2), { ...wob, amp: .01 })); }
      else if (kind === 'dots') { ctx.fillStyle = edge + '66'; for (let k = 0; k < 46; k++) { const a = k * 2.4 + i, w = r * (1.1 + (k % 9) * .17); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * w, cy + Math.sin(a) * w, r * .035, 0, TAU); ctx.fill(); } } else for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + .2, w = r * (1.28 + (k % 2) * .3); gaze(ctx, cx + Math.cos(a) * w, cy + Math.sin(a) * w, r * .11, { t: t + k, look: { x: cx, y: cy }, open: clamp((z - 8.6) * 1.6 - (k % 5) * .4) }); }
      ctx.restore(); ctx.strokeStyle = edge; ctx.lineWidth = Math.min(26, r * .06); ctx.lineJoin = 'round'; ctx.stroke(hole); ctx.strokeStyle = i > 7 ? ASH : COAL; ctx.lineWidth = Math.min(7, r * .02); ctx.stroke(blob(cx, cy, r * .965, wob));
    }
    const r = Math.min(g.hw, g.hh) * .12, f = clamp(this.t / LONG), amp = boil.amp; hero(ctx, cx + Math.sin(t * 1.7) * r * .8, cy + Math.cos(t * 1.3) * r * .5, r * (1 - .35 * f), t, { rot: this.t * 1.5, walking: true, step: t * 13, mood: this.t < 3.4 || z > 9.6 ? 'wow' : 'happy', gifts: g.gifts }); boil.amp = amp;
  },
  down() { this.hurry = 3; }, up() { this.hurry = 1; }, move() {}, key(k) { if (['Enter', ' ', 'Escape'].includes(k)) { this.hurry = 4; return true; } },
};
