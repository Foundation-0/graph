// Two walkers on one graph, each following its own person: pink the first hand, blue the second. (The Stage has a walker too, but only one.)
import { clamp, dist, ease, lerp } from '../util.js';
import { INK, PAPER, blob } from '../ink.js';
import { hero, heroFace } from '../critter.js';
import { COLORS, H } from '../two.js';

// Dressed from head to foot in one colour, so that nobody has to ask who is who.
const COAT = COLORS.map(color => Object.assign([], { who(c, r, t, o) { const b = blob(0, 0, r, { seed: 9, n: 18, amp: .02 }); for (const [col, w] of [[PAPER, r * .62], [INK, r * .3]]) { c.strokeStyle = col; c.lineWidth = w; c.stroke(b); } c.fillStyle = color; c.fill(b); heroFace(c, r, o, INK); } }));
export const person = (c, k, x, y, r, t, o = {}) => hero(c, x, y, r, t, { ...o, gifts: COAT[k] });

export const bound = w => w.leg?.to ?? w.at; // where somebody is, or will be in a moment

export class Walkers {
  // start: two dots, or nulls to let them choose. can(k, e, from, to): may k take that line? step(w, e, to) on leaving, land(w, e) on arriving, begin(w) when somebody chose where to start.
  // plan: a chosen step is not walked at once, but kept in w.plan. calls: what a wrong hand hears about.
  constructor(g, S, start, { can = () => true, step, land, begin, plan = false, speed = 520, r = 23 } = {}) {
    Object.assign(this, { g, S, can, step, land, begin, planned: plan, speed });
    this.W = [0, 1].map(k => ({ k, at: start[k] ?? null, r, leg: null, plan: null, f: 0, walk: 0, dir: k ? -1 : 1, mood: 'calm', hop: 0, squash: 0, side: 0, grab: false }));
  }
  get walking() { return this.W.some(w => w.leg); }
  feet(w) { const { S } = this, L = w.leg, q = L ? S.at(L.e, ease.inOut(w.f), L.from) : w.at; return q && { x: q.x + w.side, y: q.y - (w.at?.r ?? 30) * .62 }; }
  ways(w) { return w.at && !w.leg ? this.S.around(w.at).filter(e => this.can(w.k, e, w.at, this.S.other(e, w.at))) : []; }
  to(w, n) { return this.ways(w).find(e => this.S.other(e, w.at) === n); }
  go(w, e) {
    w.poke = false; const to = this.S.other(e, w.at); if (this.planned) { w.plan = w.plan?.e === e ? null : { e, to }; this.g.sound.note(w.k ? 9 : 5, .12, 0, .3); return; }
    this.leave(w, e);
  }
  leave(w, e) { const from = w.at, to = this.S.other(e, from); w.leg = { e, from, to }; w.f = 0; w.dir = to.x < from.x ? -1 : 1; w.mood = 'calm'; this.S.pluck(e, .5); this.step?.(w, e, to); }
  // Which of the two does this touch belong to? The one who stands there, or who could go there. null: either.
  whose(p) { const late = this.W.filter(w => !w.at); if (late.length) return late.length === 1 ? late[0].k : null; /* one has begun: now the other */ const d = this.W.map(w => { const f = this.feet(w); if (!f) return Infinity; return Math.min(dist(p, f) - 12, ...this.ways(w).map(e => dist(p, this.S.other(e, w.at)))); }); return Math.min(...d) > 60 || Math.abs(d[0] - d[1]) < 14 ? null : +(d[1] < d[0]); }
  on(w, p) { const f = this.feet(w); return !!f && dist(p, f) < Math.max(w.r * 1.7, 26 / this.g.s); }
  down(p) {
    const { S, g } = this, w = this.W[g.hand], o = this.W[1 - g.hand]; if (S.locked) return true; const n = S.hitNode(p), e = n ? null : S.hitEdge(p, 26);
    if (!w.at) { if (n) { w.at = n; w.grab = true; w.hop = 60; g.sound.boing(); S.boop(n, 1); this.begin?.(w); } return true; }
    if (w.leg) return true; const line = n && n !== w.at ? this.to(w, n) : e && this.ways(w).includes(e) ? e : null;
    if (line) { w.grab = true; this.go(w, line); return true; }
    if (this.on(w, p) || n === w.at) { w.grab = w.poke = true; w.squash = .25; g.sound.pop(w.k * 4); return true; }
    if (this.on(o, p) || (n && this.to(o, n)) || (e && this.ways(o).includes(e))) { o.squash = .3; o.mood = 'wow'; g.after(.6, () => { if (o.mood === 'wow') o.mood = 'calm'; }); g.sound.no(); return true; } // that one belongs to the other
    if (n) { S.shake(n); g.sound.no(); } return true;
  }
  // Held, a walker follows the finger from dot to dot.
  move(p) { const w = this.W[this.g.hand]; if (!w.grab || w.leg || this.S.locked) return true; const n = this.S.hitNode(p, 1.1); if (!n || n === w.at || n === w.plan?.to) return true; w.poke = false; const e = this.to(w, n); if (e) this.go(w, e); return true; }
  // A finger that only taps somebody, and does not pull: then the other one is asked to come here. (A mouse always means its own walker.)
  up() { const w = this.W[this.g.hand], o = this.W[1 - this.g.hand], come = w.poke && H[this.g.hand].kind === 'touch' && !w.leg && !this.S.locked && this.to(o, w.at); w.grab = w.poke = false; if (come) this.go(o, come); return true; }
  update(dt) {
    const [a, b] = this.W, same = a.at && a.at === b.at && !a.leg && !b.leg;
    for (const w of this.W) {
      w.side = lerp(w.side, same ? (w.k ? 1 : -1) * w.r * 1.05 : 0, 1 - Math.exp(-9 * dt)); w.squash *= Math.exp(-7 * dt); w.hop = Math.max(0, w.hop - 240 * dt); if (!w.leg) continue;
      w.walk += dt * 15; w.f += dt * this.speed / Math.max(90, dist(w.leg.from, w.leg.to)); if (w.f < 1) continue; const { e, to } = w.leg; w.at = to; w.leg = null; w.f = 0; this.S.boop(to, .8); this.g.sound.note(w.k ? 9 : 5, .14, 0, .35); this.land?.(w, e);
    }
  }
  draw(c, t) {
    const { S } = this; for (const w of this.W) if (w.plan) { const a = this.feet(w), b = w.plan.to, d = dist(a, b) || 1, f = (d - b.r - 10) / d, x = lerp(a.x, b.x, f), y = lerp(a.y, b.y, f), r = Math.atan2(y - a.y, x - a.x); for (const [col, q] of [[INK, 14], [COLORS[w.k], 7]]) { c.strokeStyle = col; c.lineWidth = q; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(lerp(a.x, x, .3), lerp(a.y, y, .3)); c.lineTo(x, y); for (const s of [-.6, .6]) { c.moveTo(x, y); c.lineTo(x - Math.cos(r + s) * 22, y - Math.sin(r + s) * 22); } c.stroke(); } }
    for (const w of [...this.W].sort((p, q) => (this.feet(p)?.y ?? 0) - (this.feet(q)?.y ?? 0))) { const f = this.feet(w); if (f) person(c, w.k, f.x, f.y, w.r, t, { step: w.walk, walking: !!w.leg, face: w.dir, mood: w.mood, squash: w.squash, hop: w.hop + (w.mood === 'happy' ? Math.abs(Math.sin(t * 7 + w.k)) * 12 : 0) }); }
  }
}
