// The front door. The title is a graph; the dot is really walking on it.
import { g } from './game.js';
import { Letters } from './letters.js';
import { hero } from './critter.js';
import { sound } from './sound.js';
import { dist, ease, lerp } from './util.js';
import { worlds } from './worlds/index.js';
import { blob, INK, PAPER } from './ink.js';

const pal = { ground: '#ffd400', ink: INK, hues: ['#ff4f9a', '#3f6bff', '#ff5136', '#00b8a9', PAPER] };
export const title = {
  enter(done) { this.done = done; g.setPal(pal); this.resize(); this.from = 0; this.trip = null; this.last = -1; this.step = 0; this.hop = 0; const show = () => { if (g.scene === this) { document.getElementById('b-next').hidden = false; } }; g.after(1.4, show); },
  resize() { this.L = new Letters('a dot went for a walk', g.full.w * .88, g.full.h * .62, { top: 190, from: this.L ? 0 : 1 }); this.adj = this.L.dots.map(() => []); this.L.lines.forEach(([a, b], i) => { this.adj[a].push([b, i]); this.adj[b].push([a, i]); }); this.from = 0; this.trip = null; },
  next() { // mostly along lines, now and then a leap to the next letter
    const opts = this.adj[this.from].filter(([, i]) => i !== this.last), D = this.L.dots, me = D[this.from];
    if (opts.length && this.hop++ < 7) { const [to, i] = opts[Math.floor(Math.random() * opts.length)]; this.last = i; return { a: this.from, b: to, leap: 0 }; }
    this.hop = 0; this.last = -1; const far = D.map((d, i) => [dist(d, me), i]).filter(([q, i]) => q > this.L.size * .5 && q < this.L.size * 2.4 && i !== this.from); const pick = far[Math.floor(Math.random() * far.length)] ?? [0, 0]; return { a: this.from, b: pick[1], leap: this.L.size * .7 };
  },
  update(dt) {
    this.L.update(dt, g.pointer); if (this.L.age < 1.2) return;
    if (!this.trip) { this.trip = this.next(); this.trip.t = 0; this.trip.d = Math.max(.16, dist(this.L.dots[this.trip.a], this.L.dots[this.trip.b]) / (this.trip.leap ? 420 : 190)); }
    const T = this.trip; T.t += dt / T.d; this.step += dt * 14; if (T.t >= 1) { this.from = T.b; const d = this.L.dots[T.b]; d.vy += T.leap ? 420 : 130; sound.note(T.b % 11, T.leap ? .14 : .07, 0, .4); this.trip = null; }
  },
  draw(ctx, t) {
    const F = g.full, R = Math.min(F.w, F.h); ctx.fillStyle = '#ffc400'; ctx.fill(blob(F.x + F.w * .9, F.y + F.h * .95, R * .55, { shape: 'flower', amp: 0, n: 48, rot: t * .04 })); ctx.fillStyle = '#ff4f9a'; ctx.fill(blob(F.x + F.w * .04, F.y + F.h * .98, R * .34, { shape: 'blob', amp: 0, n: 40, rot: -t * .03 })); ctx.fillStyle = '#ffe04a'; ctx.fill(blob(F.x + F.w * .16, F.y + F.h * .1, R * .3, { shape: 'cloud', amp: 0, n: 40, rot: t * .03 }));
    this.L.draw(ctx, 0, 0); const D = this.L.dots, T = this.trip, r = this.L.size * .16; if (this.L.age < 1.2) return;
    const a = D[T?.a ?? this.from], b = D[T?.b ?? this.from], f = T?.t ?? 0, x = lerp(a.x, b.x, T?.leap ? f : ease.linear(f)), y = lerp(a.y, b.y, f) - (T?.leap ? Math.sin(f * Math.PI) * T.leap : 0); this.x = x; this.y = y;
    hero(ctx, x, y - r * 1.9, r, t, { walking: true, step: this.step, face: b.x >= a.x ? 1 : -1, mood: T?.leap ? 'wow' : 'happy', gifts: g.gifts, rot: T?.leap ? f * Math.PI * 2 : 0 });
  },
  down(p) { const D = this.L.dots; let best = null, q = 60; for (const d of D) { const k = dist(d, p); if (k < q) { q = k; best = d; } } if (best) sound.pluck(D.indexOf(best) % 14); if (dist(p, { x: this.x, y: this.y }) < 60) this.out(); },
  out() { if (worlds.dot) this.done(); },
  key(k) { if (k === 'Enter' || k === ' ') { this.out(); return true; } },
};
