// The table for two. This is where two people decide what to play: anything on the map, or something nobody can play alone.
import { TAU, clamp, dist } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import { g } from '../game.js';
import { world } from '../world.js';
import { save, roomDone } from '../save.js';
import { sound } from '../sound.js';
import { COLORS } from '../two.js';
import { tell } from '../feats.js';
import { person } from './walkers.js';
import together from './together.js';
import against from './against.js';

export const DUETS = { together, against }; // guests: they are on no map, and make no ink
const pal = { ground: '#00b8a9', shade: ['#00a99b', '#14c7b8', '#00a093'], hues: ['#ffd400', '#ff5fa2', '#fffdf6', '#ff7a3d', '#2f3bd6'], line: PAPER };
for (const w of Object.values(DUETS)) { w.home = () => g.iris(0, 0, pal.ground, () => { history.replaceState(null, '', '#table'); g.go(table, w.id); }); w.won = () => tell('duet', { id: w.id, done: w.rooms.every((_, i) => roomDone(w.id, i)) }); }
export const play = (id, i = 0, o) => g.go(world, DUETS[id], Math.min(i, DUETS[id].rooms.length - 1), o);
const next = id => { const w = DUETS[id], i = w.rooms.findIndex((_, k) => !roomDone(id, k)); return i < 0 ? 0 : i; };

// What lies on the table. face: drawn inside a circle of about 80. go: what happens when it is picked.
const PLATES = [
  { id: 'map', name: 'the map', say: 'everything on the map, by the two of you.', color: '#ffd400', face(c, t) { const P = [[-46, 22], [-10, -34], [40, -14], [18, 38]].map(([x, y]) => ({ x, y })); for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [1, 3]]) rope(c, [P[a], P[b]], { w: 7, seed: a + b }); P.forEach((p, i) => critter(c, { ...p, r: 15, color: ['#ff5136', '#3f6bff', '#fffdf6', '#86d63f'][i], seed: i + 3 }, t)); }, go() { g.toMap(save.at); } },
  { id: 'together', name: 'together', say: 'seven rooms that need two.', color: '#ffe3b8', face(c, t) { const y = Math.sin(t * 2) * 5; rope(c, [{ x: -44, y }, { x: 0, y: 16 + y * .4 }, { x: 44, y: -y }], { w: 9 }); critter(c, { x: -46, y, r: 25, color: COLORS[0], seed: 4, mood: 'happy' }, t); critter(c, { x: 46, y: -y, r: 25, color: COLORS[1], seed: 9, mood: 'happy' }, t); } },
  { id: 'against', name: 'against', say: 'four games. somebody wins, and then again.', color: '#1f8f6a', face(c, t) { const p = Math.sin(t * 2.6), x = p * 34, y = -Math.abs(Math.cos(t * 2.6)) * 26 + 8; c.strokeStyle = PAPER; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -60); c.lineTo(0, 60); c.stroke(); critter(c, { x: -50, y: 8, r: 21, color: COLORS[0], seed: 4, mood: p < -.6 ? 'wow' : 'grr' }, t); critter(c, { x: 50, y: 8, r: 21, color: COLORS[1], seed: 9, mood: p > .6 ? 'wow' : 'grr' }, t); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.stroke(); } },
];
export const table = {
  ground: pal.ground, live: true, // live: a sticker may come and sit here
  enter(at) { g.setPal(pal); sound.scale = [0, 2, 4, 7, 9]; sound.root = 50; this.at = Math.max(0, PLATES.findIndex(p => p.id === at)); if (!at) this.at = 1; this.off = this.pressed = false; this.hop = [0, 0]; this.resize();
    const how = matchMedia('(any-pointer: coarse)').matches ? 'two now. a finger each.' : 'two now. mouse for one, arrows and enter for the other.'; g.after(.3, () => g.say(at ? 'one more?' : how)); },
  resize() { const n = PLATES.length, k = this.r = Math.min(g.tall ? 118 : 150, (g.tall ? g.hh : g.hw) * 1.5 / n / 2.7), gap = k * 2.7; this.P = PLATES.map((p, i) => { const s = (i - (n - 1) / 2) * gap; return g.tall ? { x: 0, y: s - 10 } : { x: s, y: -10 }; }); this.seat = g.tall ? [{ x: 0, y: this.P[0].y - k * 2 }, { x: 0, y: this.P[n - 1].y + k * 2.15 }] : [{ x: this.P[0].x - k * 2, y: 0 }, { x: this.P[n - 1].x + k * 2, y: 0 }]; },
  hit(p) { return this.P.findIndex(q => dist(p, q) < this.r * 1.12); },
  pick(i) { if (this.off) return; this.off = true; this.at = i; const { id, go, color } = PLATES[i], q = this.P[i]; sound.chord([i * 2, i * 2 + 4], .12); if (go) return go(); g.iris(q.x, q.y, color, () => { this.off = false; play(id, next(id)); }); },
  update(dt) { this.hop = this.hop.map(h => Math.max(0, h - dt)); },
  draw(c, t) {
    const F = g.full, { r, P, seat } = this; c.fillStyle = pal.shade[0]; for (let i = -9; i <= 9; i++) c.fillRect(F.x, i * 96 - 20, F.w, 40);
    const a = P[0], b = P.at(-1), T = new Path2D(), m = r * 1.42; T.roundRect(a.x - m, a.y - m, b.x - a.x + m * 2, b.y - a.y + m * 2.14, r * .7); print(c, T, { fill: '#ff9326', lw: 6, off: 0 }); // the table, from above
    PLATES.forEach((p, i) => {
      const { x, y } = P[i], on = i === this.at, k = on ? 1.05 + Math.sin(t * 4) * .012 : 1; c.save(); c.translate(x, y); c.scale(k, k); const B = blob(0, 0, r, { seed: i + 2, amp: .008 }); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = on ? 9 : 5; c.fill(B); c.stroke(B); c.fillStyle = p.color; c.fill(blob(0, 0, r * .82, { seed: i + 5, amp: .008 })); c.scale(r / 100, r / 100); p.face(c, t); c.restore();
      text(c, p.name, x, y + r * 1.24, Math.max(20, r * .27), { weight: 800 }); const w = DUETS[p.id]; if (w) w.rooms.forEach((_, j) => { const s = (j - (w.rooms.length - 1) / 2) * r * .19; c.beginPath(); c.arc(x + s, y - r * 1.2, r * .062, 0, TAU); c.fillStyle = roomDone(p.id, j) ? INK : PAPER; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); });
    });
    seat.forEach((s, k) => person(c, k, s.x, s.y, r * .34, t, { look: g.pointer ?? P[this.at], mood: 'happy', hop: Math.sin(this.hop[k] * Math.PI / .4) * 30, face: k ? -1 : 1 }));
  },
  move(p) { const i = this.hit(p); if (i >= 0 && i !== this.at) { this.at = i; sound.note(i * 2, .08, 0, .25); g.say(PLATES[i].say); } },
  down(p) { const i = this.hit(p); if (i >= 0) { this.at = i; this.pressed = true; sound.tick(); return; } const k = this.seat.findIndex(s => dist(p, s) < this.r * .6); if (k >= 0) { this.hop[k] = .4; sound.boing(); } },
  up(p) { const i = this.hit(p); if (this.pressed && i >= 0) this.pick(i); this.pressed = false; },
  key(k) { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[k]; if (d) { this.at = clamp(this.at + d, 0, PLATES.length - 1); sound.note(this.at * 2, .08, 0, .25); g.say(PLATES[this.at].say); return true; } if (k === 'Enter' || k === ' ') { this.pick(this.at); return true; } if (k === 'Escape') { g.toMap(save.at); return true; } },
};
g.table = table;
