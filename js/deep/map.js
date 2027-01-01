// Under the paper. The map down here is a graph too, but no sheet could hold it: seven hands at every dot (js/deep/plane.js).
// Drag the dark and more of it comes. Finish a world and the ground around it is cut and coloured; finish them all and it never stops.
import { g } from '../game.js';
import { DEEP } from './index.js';
import { worlds } from '../worlds/index.js';
import { hero, critter } from '../critter.js';
import { blob, text } from '../ink.js';
import { TAU, clamp, dist, lerp } from '../util.js';
import { save, keep, url, add, count, worldDone, roomDone } from '../save.js';
import { meet, petted, stands } from '../company/meet.js';
import { HUE, known, most, points, tier } from '../mastery.js';
import { badge as parcels } from '../home/badge.js';
import { sound } from '../sound.js';
import { wear } from '../world.js';
import { tell } from '../feats.js';
import { TRAIL } from '../wardrobe.js';
import { ODD } from './odd.js';
import * as P from './plane.js';
import { ASH, BONE, BRASS, COAL, SMOKE, SOOT, burst, deepPal, gaze, gouge, teeth } from './cut.js';

const $ = id => document.getElementById(id), pal = deepPal('#0b090d', ['#e8352b', '#f2b705', '#1fa58a', '#2b50e0', '#ff6f91']), LOW = 7, END = 6, OUT = Math.cosh(9.5), WAKE = .8; // LOW: how deep it is woven at first. END: how far one can walk. OUT: how far one can look; beyond that the numbers get too big to be true
const progress = id => worlds[id]?.rooms?.filter((_, i) => roomDone(id, i)).length ?? 0, done = id => worldDone(worlds[id] ?? {});
export const deepOpen = id => { const a = DEEP.find(d => d.id === id); return !!worlds[id] && (save.open || !a.from.length || progress(id) > 0 || a.from.some(f => progress(f) >= 2)); };
export const deepDone = () => DEEP.every(a => done(a.id));
const lap = (V, i) => V[i].N; let V = null, base = 0, seats; // the plane, woven when somebody first falls into it, and further wherever somebody looks
function weave() {
  if (V) return V; V = P.weave(LOW); base = V.length; seats = DEEP.map(a => P.follow(V, a.way)); const odd = ODD.map(o => P.follow(V, o.way)); V.forEach((v, i) => settle(v, i, odd.indexOf(i))); V.forEach(v => { if (v.d < LOW) v.cell = corners(v); }); return V;
}
function settle(v, i, odd = -1) { // whose ground is it, and what colour
  v.i = i; let q = Infinity; seats.forEach((s, k) => { const d = P.far(v.p, V[s].p); if (d < q) { q = d; v.own = k; v.near = d; } }); v.world = seats.indexOf(i); v.odd = odd;
  const used = new Set(v.N.map(j => V[j].tint)); v.tint = 0; while (used.has(v.tint)) v.tint++; // neighbours differ, first come first served: five paints are plenty
}
const corners = v => v.N.map((j, k) => { const a = v.p, b = V[j].p, c = V[v.N[(k + 1) % 7]].p, s = [0, 1, 2].map(n => a[n] + b[n] + c[n]), m = Math.sqrt(s[2] ** 2 - s[0] ** 2 - s[1] ** 2); return s.map(n => n / m); }); // the seven corners of the ground around it
export const plane = weave;
// The lines that worlds hang on, as one set of pairs: carved deeper than the rest.
let roads; const road = (a, b) => a < b ? a + ',' + b : b + ',' + a;
const paths = () => roads ??= new Set(DEEP.flatMap(a => a.way.map((_, k) => road(P.follow(weave(), a.way.slice(0, k)), P.follow(V, a.way.slice(0, k + 1))))));

export const below = {
  awake: new Set(), waking: new Map(), flood: {}, all: 0,
  seat: id => P.follow(weave(), DEEP.find(a => a.id === id)?.way ?? []),
  enter(id, { fell = false, left = false } = {}) { // id: a world, or the number of the dot one stood on
    weave(); g.setPal(pal); sound.scale = [0, 1, 5, 7, 8]; sound.root = 45; wear(); $('maphud').hidden = false; parcels(); $('b-up').hidden = false; $('b-key').hidden = $('b-day').hidden = true; $('b-end').hidden = !save.woken;
    const w = DEEP.find(a => a.id === (id ?? save.at)); this.at = V[id] ? id : this.seat(w?.id ?? 'lamps'); this.cur = this.at; this.key1 = false; this.path = []; this.leg = null; this.target = null; this.past = [this.at]; this.idle = 0; this.step = 0; this.prints = []; this.spin = null; this.way = null; this.pokes = 0;
    this.M = P.from(V[this.at].p); this.p = V[this.at].p; this.follow = true; this.drift = null; this.pause = fell ? 2.2 : .8;
    this.awake = new Set(DEEP.map(a => a.id).filter(k => deepOpen(k) && (save.woke.includes(k) || progress(k) || k === 'lamps'))); this.waking.clear(); this.resize(); this.list(); url('#deep'); tell('map', { map: 'below', hour: new Date().getHours() });
    if (fell) { this.grow = 0; g.after(1.2, () => g.say('under the paper.')); g.after(4.4, () => g.say('every dot here holds seven hands. count them.')); g.after(9, () => { if (!this.panned) { g.say('drag the dark. there is always more of it.'); g.ghost([{ from: { x: 0, y: this.R * .5 }, to: { x: this.R * .45, y: this.R * .15 } }]); } }); } else this.grow = 1;
    $('b-up').classList.toggle('leaf', left || (!fell && !save.sown)); if (left) g.after(.7, () => { if (!this.leg) g.say(save.sown ? 'it will wait for you. so does the garden, upstairs.' : 'it will wait for you. upstairs, something is growing.'); }); // nothing down here is lost by going up
    this.due = deepDone() && !save.woken ? 3 : 0;
  },
  leave() { $('maphud').hidden = true; $('b-up').hidden = true; $('b-key').hidden = false; $('c').style.cursor = ''; sound.scale = [0, 2, 4, 7, 9]; sound.root = 50; },
  resize() { const F = g.full, tall = F.h > F.w * 1.05; this.c = { x: F.x + F.w / 2, y: F.y + F.h / 2 + (tall ? 6 / g.s : 0) }; this.R = tall ? Math.min(F.h * .43, F.w * .72) : Math.min(F.h * .485, F.w * .5); },
  list() {
    const el = $('list'); el.replaceChildren(...DEEP.map(a => { const b = document.createElement('button'), n = worlds[a.id]?.rooms?.length ?? 0, open = deepOpen(a.id); b.textContent = open ? `${a.name}, ${progress(a.id)} of ${n} rooms, ${points(save, a.id)} of ${most(a.id)} points` : `${a.name}, asleep`; b.setAttribute('aria-disabled', !open); b.onfocus = () => { this.cur = this.seat(a.id); this.key1 = true; this.idle = 0; }; b.onclick = () => { if (!g.veil && g.scene === this) { sound.unlock(); this.visit(this.seat(a.id)); } }; return b; }));
  },
  // ── where things are
  put(p) { const f = P.flat(P.move(this.M, p)), k = this.R * this.grow; return { x: this.c.x + f.x * k, y: this.c.y + f.y * k, s: P.size(f) }; }, // from the plane to the screen. s: how small it is there
  disc(p) { return { x: (p.x - this.c.x) / this.R, y: (p.y - this.c.y) / this.R }; },
  spread(near) { // more of it, wherever somebody looks. Once back home the far parts are forgotten
    if (V.length > base + 20000 && this.M[8] < 3) { P.less(V, base); return; } let n = 0; for (let k = near.length - 1; k >= 0 && near[k].s > .035 && n < 60; k--) { const v = near[k].v; if (v.N.length > 6) continue; n++; for (let j = P.more(V, v.i); j < V.length; j++) settle(V[j], j); v.cell = corners(v); }
  },
  hit(p) { let b = -1, q = Infinity; const z = this.disc(p); if (Math.hypot(z.x, z.y) > .97) return -1; const here = P.move(inverse(this.M), P.lift(z)); for (const v of V) { const d = P.far(v.p, here); if (d < q) { q = d; b = v.i; } } const v = V[b], s = this.put(v.p); return s.s * this.R > 26 / g.s ? b : -1; /* all the ground belongs to somebody */ },
  route(a, b, ok = () => true) { const from = new Map([[a, -1]]), Q = [a]; for (const v of Q) { if (v === b) break; for (const u of V[v].N) if (!from.has(u) && (u === b || ok(u))) { from.set(u, v); Q.push(u); } } if (!from.has(b)) return []; const out = []; for (let v = b; v !== a; v = from.get(v)) out.unshift(v); return out; },
  next() { let b = null, q = Infinity; for (const a of DEEP) if (deepOpen(a.id) && !done(a.id)) { const d = this.route(this.at, this.seat(a.id)).length; if (d < q) { q = d; b = a.id; } } return b; },
  // ── going there
  visit(i) {
    if (i < 0) return; const v = V[i], a = DEEP[v.world]; this.idle = 0; g.ghost(null); this.drift = null;
    if (a && !deepOpen(a.id)) { const W = DEEP.filter(d => a.from.includes(d.id) && deepOpen(d.id))[0]; sound.no(); this.shake = { i, t: .4 }; g.say(!worlds[a.id] ? 'this one is ill today.' : 'not yet. something nearer has to light up first.'); if (W) this.way = { L: [this.seat(W.id), ...this.route(this.seat(W.id), i)], t: 0 }; return; }
    if (v.d > END) { this.follow = true; sound.no(); g.say('even the lines are tired out here.'); return; }
    if (i === this.at && !this.leg) { if (a) return this.dive(i); if (v.odd >= 0) return this.meet(v.odd); return this.poke(); }
    this.target = i; this.path = this.route(this.leg ? this.leg.b : this.at, i); this.follow = true; sound.pop(v.d);
  },
  poke() { sound.boing(); this.squash = 1; tell('poke', { n: ++this.pokes }); if (this.pokes === 7) g.say('stop it.'); },
  meet(k) { const o = ODD[k], fresh = add('far', o.id); g.say(o.say); o.act?.(g); if (fresh) { sound.chord([0, 3, 5, 8], .11, .2); const p = this.put(V[this.at].p); g.sparks(p.x, p.y, 16, [BONE, BRASS]); tell('far', { id: o.id, all: ODD.length }); } else sound.pluck(k % 9); },
  dive(i) { const a = DEEP[V[i].world], w = worlds[a.id], p = this.put(V[i].p); if (!w) return; let k = w.rooms.findIndex((_, j) => !roomDone(w.id, j)); if (k < 0) k = 0; g.iris(p.x, p.y, w.pal.ground, () => g.open(w.id, k)); },
  arrive() {
    const L = this.leg; this.at = L.b; this.leg = null; const v = V[this.at]; this.past.push(this.at); if (this.past.length > 40) this.past.shift(); sound.note(v.d * 2 + (v.i % 3), .14, 0, .5); sound.noise(.035, 240, .2); count('steps');
    const ring = this.past.slice(-8), hub = ring.length === 8 && ring[0] === ring[7] && new Set(ring).size === 7 && V[ring[0]].N.find(h => ring.every(r => V[h].N.includes(r))) !== undefined; // seven steps round one dot
    if (hub) g.say('you walked in a circle. look which way is up.'); tell('step', { map: 'below', past: this.past, out: v.d, round: hub });
    if (v.d === END) g.say(`${V.filter(u => u.d === END).length} dots are this far out.`);
    if (!this.path.length) { const go = this.target === this.at; this.target = null; if (go && v.world >= 0) this.dive(this.at); else if (v.odd >= 0) this.meet(v.odd); else if (v.world >= 0 || v.d === END) return; else if (!hub) g.say(''); }
  },
  // ── time
  update(dt) {
    if (this.due > 0 && !this.leg && !this.press && !g.veil && !g.layer && !$('maphud').inert && (this.due -= dt) <= 0) g.waken(); // whoever is on the way somewhere may finish walking, or reading
    if (this.grow < 1) this.grow = Math.min(1, this.grow + dt * .7);
    this.rouse(dt); this.idle += dt; if (this.shake && (this.shake.t -= dt) <= 0) this.shake = null; if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 1.6); if (this.way && (this.way.t += dt) > 3) this.way = null;
    if (this.idle > 6 && !this.leg && !this.waking.size && !this.press && !g.ghostly) { const id = this.next(); this.idle = 0; if (this.put(this.p).s < .1) this.follow = true; else if (id) { const i = this.seat(id), p = this.put(V[i].p); if (p.s > .25) g.ghost([{ from: () => this.put(V[i].p) }]); else this.way = { L: [this.at, ...this.route(this.at, i)], t: 0 }; } }
    for (const a of DEEP) { const n = worlds[a.id]?.rooms?.length || 1, want = done(a.id) ? 2.75 : progress(a.id) / n * 1.3, was = this.flood[a.id] ?? 0; this.flood[a.id] = was + clamp(want - was, -dt * 2, dt * 1.1); } this.all = deepDone() ? Math.min(16, this.all + dt * 1.6) : 0;
    if (!this.leg && this.path.length) this.leg = { a: this.at, b: this.path.shift(), f: 0 };
    if (this.leg) { const L = this.leg; L.f = Math.min(1, L.f + dt * (2.3 + this.path.length * .25)); this.step += dt * 15; this.p = P.between(V[L.a].p, V[L.b].p, L.f); const q = this.put(this.p), e = this.prints[this.prints.length - 1]; if (!e || P.far(e.p, this.p) > .2) this.prints.push({ p: this.p, k: this.prints.length ? e.k + 1 : 0, t: g.t, dir: this.face ?? 1 }); const b = this.put(V[L.b].p); if (Math.abs(b.x - q.x) > 4) this.face = b.x < q.x ? -1 : 1; if (L.f >= 1) this.arrive(); }
    this.prints = this.prints.filter(e => g.t - e.t < 9);
    if (this.drift) { const D = this.drift, k = Math.exp(-3.4 * dt); D.x *= k; D.y *= k; this.pan({ x: 0, y: 0 }, { x: D.x * dt, y: D.y * dt }); if (Math.hypot(D.x, D.y) < .02) this.drift = null; }
    if (this.follow && !this.press?.moved) { const q = P.move(this.M, this.p), d = Math.acosh(Math.max(1, q[2])); if (d > 1e-4) this.M = P.tidy(P.mul(P.from(P.between([0, 0, 1], q, 1 - Math.exp(-dt * 3.4))), this.M)); }
  },
  rouse(dt) {
    if (this.pause > 0) { this.pause -= dt; return; } DEEP.forEach(({ id }) => { if (!deepOpen(id)) { this.awake.delete(id); this.waking.delete(id); } else if (!this.awake.has(id) && !this.waking.has(id)) { this.waking.set(id, -.35 * this.waking.size); const L = [this.at, ...this.route(this.at, this.seat(id))]; if (!save.open) this.way = { L, t: 0 }; } });
    for (const [id, t] of this.waking) { const q = t + dt; this.waking.set(id, q); if (t < .1 && q >= .1) sound.tick(); if (q >= WAKE) { this.waking.delete(id); this.awake.add(id); const p = this.put(V[this.seat(id)].p); sound.pop(3); sound.chord([0, 3, 5], .06, .16); if (p.s > .1) g.sparks(p.x, p.y, 14, worlds[id].pal.hues); if (!save.open && !save.woke.includes(id)) { save.woke.push(id); keep(); } this.list(); } }
  },
  pan(a, b) { const A = P.lift(a), B = P.lift(b), M = P.tidy(P.mul(P.mul(P.to(B), P.from(A)), this.M)); if (M[8] > OUT && M[8] > this.M[8]) { this.drift = null; g.say('even the lines are tired out here.'); } else this.M = M; },
  // ── picture
  draw(ctx, t) {
    const F = g.full, { x, y } = this.c, R = this.R * this.grow; ctx.fillStyle = pal.ground; ctx.fillRect(F.x, F.y, F.w, F.h);
    if (this.grow >= 1) g.film('deep', 8, (c, t) => this.rim(c, t)); else this.rim(ctx, t); ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.clip(); const calm = this.grow >= 1 && !this.leg && !this.press && !this.drift && (!this.follow || P.move(this.M, this.p)[2] < 1.0002); if (calm) g.film('plane', 14, (c, t) => { c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip(); this.plane(c, t); c.restore(); }); else this.plane(ctx, t); this.over(ctx, t); ctx.restore(); ctx.strokeStyle = BONE; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
  },
  rim(c, t) { // what is outside a place that has no outside: a woodcut sun with nobody in it
    const F = g.full, { x, y } = this.c, R = this.R * this.grow, far = Math.hypot(F.w, F.h) / 2; c.fillStyle = pal.ground; c.fillRect(F.x, F.y, F.w, F.h);
    burst(c, x, y, R * 1.075, far * 1.05, 150, { color: SMOKE, w: 5, rough: .1, rot: t * .006 }); burst(c, x, y, R * 1.06, R * 1.2, 150, { color: ASH, w: 3.4, rough: .5, rot: .021 + t * .006, seed: 4 }); teeth(c, x, y, R * 1.012, 126, R * .032, { color: BONE, rot: -t * .012 });
  },
  lit(v) { const k = v.own; return v.near < (this.flood[DEEP[k].id] ?? 0) || P.far(v.p, [0, 0, 1]) < this.all; },
  plane(ctx, t, { quiet = false } = {}) {
    const R = this.R * this.grow, near = [], S = this.shown = new Map(), tiny = 1.5 / g.s / R; // whoever can be seen at all
    for (const v of V) { const q = P.move(this.M, v.p); if (q[2] > 34) continue; const f = P.flat(q), s = P.size(f); if (s * .22 < tiny) continue; S.set(v.i, { v, x: this.c.x + f.x * R, y: this.c.y + f.y * R, s, r: s * R }); } for (const o of S.values()) near.push(o); near.sort((a, b) => a.s - b.s); this.spread(near);
    // ground: every dot owns seven corners of it. Lit ones are cut and coloured
    const lights = near.filter(o => o.v.cell && this.lit(o.v)); const by = new Map();
    for (const o of lights) { const H = worlds[DEEP[o.v.own].id]?.pal.hues ?? pal.hues, col = H[o.v.tint % H.length]; o.col = col; const A = o.v.cell.map(p => this.put(p)), path = by.get(col) ?? by.set(col, new Path2D()).get(col); A.forEach((p, i) => i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y)); path.closePath(); }
    ctx.lineJoin = 'round'; for (const [col, path] of by) { ctx.fillStyle = col; ctx.fill(path); ctx.strokeStyle = COAL; ctx.lineWidth = 2.2; ctx.stroke(path); }
    // lines, thinner the further out; roads are carved deeper
    const thin = [new Path2D(), new Path2D(), new Path2D()], deep = [], W = paths();
    for (const o of near) for (const j of o.v.N) { if (j < o.v.i) continue; const q = S.get(j); if (!q) continue; const s = Math.min(o.s, q.s), m = this.put(P.between(o.v.p, q.v.p, .5)), cx = 2 * m.x - (o.x + q.x) / 2, cy = 2 * m.y - (o.y + q.y) / 2; if (W.has(road(o.v.i, j))) { deep.push([o, q, cx, cy, s]); continue; } const T = thin[s > .3 ? 0 : s > .09 ? 1 : 2]; T.moveTo(o.x, o.y); T.quadraticCurveTo(cx, cy, q.x, q.y); }
    ctx.lineCap = 'round'; thin.forEach((T, i) => { ctx.strokeStyle = ['#5d5263', '#4b4252', '#3a3340'][i]; ctx.lineWidth = [3, 2, 1.1][i]; ctx.stroke(T); });
    for (const [a, b, cx, cy, s] of deep) { const w = clamp(s * R * .045, 1.5, 15), up = this.open(a.v.i) && this.open(b.v.i); for (const [col, k] of [[up ? BONE : '#6d6172', w + 5 * s + 1.5], [COAL, w]]) { ctx.strokeStyle = col; ctx.lineWidth = k; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cx, cy, b.x, b.y); ctx.stroke(); } }
    if (this.way) this.way.L.forEach((b, i, L) => { if (!i || this.way.t * 6 < i) return; const p = this.put(V[L[i - 1]].p), q = this.put(V[b].p), m = this.put(P.between(V[L[i - 1]].p, V[b].p, .5)); ctx.strokeStyle = BRASS; ctx.lineWidth = clamp(q.s * 12, 2, 9); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(2 * m.x - (p.x + q.x) / 2, 2 * m.y - (p.y + q.y) / 2, q.x, q.y); ctx.stroke(); });
    // whoever lives out there
    const dots = new Path2D(), specks = new Path2D(), px = 1 / g.s, F = g.full, here = near.filter(o => o.x + o.r * .4 > F.x && o.x - o.r * .4 < F.x + F.w); // on a tall screen the sides are cut off
    for (const o of here) {
      const { v, r } = o; if (v.world >= 0 || (v.odd >= 0 && !quiet)) continue;
      if (o.col) { if (r * .24 > 9 * px) critter(ctx, { x: o.x, y: o.y, r: r * .2, color: BONE, seed: v.i % 90 + 5, mood: ['calm', 'happy', 'calm', 'wow', 'calm', 'sleep', 'love'][v.i % 7] }, t + v.i, { look: g.pointer }); else { const e = r * .075; for (const k of [-1, 1]) { specks.moveTo(o.x + k * e * 1.5 + e, o.y); specks.arc(o.x + k * e * 1.5, o.y, e, 0, TAU); } } }
      else { const e = r * .045 * (1 + .25 * Math.sin(t * 1.3 + v.i)); dots.moveTo(o.x + e, o.y); dots.arc(o.x, o.y, e, 0, TAU); }
    }
    ctx.fillStyle = '#9a8c86'; ctx.fill(dots); ctx.fillStyle = COAL; ctx.fill(specks); if (quiet) return;
    for (const o of here) if (o.v.odd >= 0) this.odd(ctx, o, t);
    for (const o of here) if (o.v.world >= 0) this.world(ctx, o, t);
    for (const o of here) if (o.v.world >= 0 && this.awake.has(DEEP[o.v.world].id)) { const r = o.r * .205; if (r >= 15 * px) text(ctx, DEEP[o.v.world].name, o.x, o.y + r * 1.3, Math.max(r * .36, 15 * px), { weight: 800, color: BONE, outline: COAL }); } // names last, so that nobody stands on them
  },
  over(ctx, t) { // whoever moves, moves smoothly
    const R = this.R * this.grow;
    for (const e of this.prints) { const p = this.put(e.p), T = TRAIL[save.look.trail]; if (T && p.s > .04) { ctx.save(); T(ctx, p.x, p.y, p.s * R * .1, { k: e.k, age: (g.t - e.t) / 9, t, dir: e.dir, dark: true }); ctx.restore(); } }
    this.me(ctx, t);
    if (this.key1) { const c = this.put(V[this.cur].p), r = Math.max(14, c.s * R * .26); ctx.strokeStyle = BONE; ctx.lineWidth = 4; ctx.setLineDash([9, 9]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  },
  open(i) { const w = V[i].world; return w < 0 ? true : this.awake.has(DEEP[w].id); },
  me(ctx, t) {
    const p = this.put(this.p), R = this.R * this.grow, still = !this.leg, on = still && (V[this.at].world >= 0 || V[this.at].odd >= 0), r = p.s * R * .085, x = p.x - (on ? p.s * R * .285 : 0), y = p.y - (on ? 0 : r * 1.35) /* beside a thing, not in front of it */, sq = this.squash > 0 ? Math.sin(this.squash * 26) * this.squash * .2 : 0; if (r < 2 / g.s) return;
    hero(ctx, x, y, r, t, { walking: !still, step: this.step, face: this.face ?? 1, mood: this.leg ? 'happy' : this.idle > 30 ? 'sleep' : 'calm', look: g.pointer, gifts: g.gifts, squash: sq });
    if (g.gifts.pet) { const e = this.prints[Math.max(0, this.prints.length - 4)], q = this.leg && e ? this.put(e.p) : { x: x + r * (on ? -1.9 : 2.5), y: y + r * (on ? .8 : 1.3) }; stands(q.x, q.y, r * .62); ctx.save(); ctx.translate(q.x, q.y + (this.leg ? -r * .4 - Math.abs(Math.sin(this.step)) * r * .4 : 0)); try { g.gifts.pet(ctx, r * .62, t, { face: this.face ?? 1, mood: 'calm', walking: !still }); } catch { /* shy */ } ctx.restore(); }
  },
  world(ctx, o, t) {
    const a = DEEP[o.v.world], w = worlds[a.id], up = this.awake.has(a.id), wake = this.waking.get(a.id), r = o.r * .205, x = o.x + (this.shake?.i === o.v.i ? Math.sin(this.shake.t * 60) * 7 : 0), n = w?.rooms?.length ?? 0, fresh = up && n && !progress(a.id), y = o.y - (fresh ? r * .16 * Math.max(0, Math.sin(t * 2.4 + o.v.i)) ** 6 : 0), px = 1 / g.s;
    const Q = blob(x, y, r, { seed: o.v.world + 3, shape: 'blob', n: 26, amp: .014 }); ctx.strokeStyle = COAL; ctx.lineWidth = r * .34; ctx.stroke(Q);
    if (!up || !w) { const q = clamp((wake ?? -1) / WAKE); ctx.fillStyle = q > .5 ? a.ground : SOOT; ctx.fill(Q); ctx.strokeStyle = q > .5 ? BONE : '#6d6172'; ctx.lineWidth = Math.max(1.4, r * .05); ctx.stroke(Q); if (r > 7 * px) gaze(ctx, x, y, r * .55, { open: q > 0 ? q : .02, t, line: q > .3 ? BONE : '#8b7d88' }); return; }
    ctx.fillStyle = w.pal.ground; ctx.fill(Q); if (r > 5 * px) { ctx.save(); ctx.clip(Q); ctx.translate(x, y); ctx.scale(r / 100, r / 100); try { w.face?.(ctx, t, w.pal); } catch (e) { if (!o.v.bad) { o.v.bad = true; console.error(e); } } ctx.restore(); } ctx.strokeStyle = BONE; ctx.lineWidth = Math.max(1.6, r * .065); ctx.stroke(Q); if (r < 15 * px) return;
    burst(ctx, x, y, r * 1.08, r * 1.24, 40, { color: known(save, a.id) ? BRASS : BONE, w: r * .02, seed: o.v.world, rot: t * .05, a0: TAU * .02, a1: TAU * .48 });
    for (let j = 0; j < n; j++) { const f = -TAU / 4 + (j - (n - 1) / 2) * .34, qx = x + Math.cos(f) * r * 1.2, qy = y + Math.sin(f) * r * 1.2, m = tier(save, a.id, j); ctx.beginPath(); ctx.arc(qx, qy, r * .1, 0, TAU); ctx.fillStyle = m ? HUE[m] : COAL; ctx.fill(); ctx.strokeStyle = BONE; ctx.lineWidth = Math.max(1.2, r * .045); ctx.stroke(); }
  },
  odd(ctx, o, t) { // something lies there. From afar only a glint
    const k = o.v.odd, met = save.far.includes(ODD[k].id), r = o.r * .16, px = 1 / g.s; if (r < 9 * px) { const f = .5 + .5 * Math.sin(t * 2 + k * 2); const q = new Path2D(), L = Math.max(5 * px, r * 1.6) * (.6 + f * .6); gouge(q, o.x - L, o.y, o.x + L, o.y, L * .16); gouge(q, o.x, o.y - L, o.x, o.y + L, L * .16); ctx.fillStyle = met ? '#9a8c86' : BRASS; ctx.fill(q); return; }
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(r / 60, r / 60); try { ODD[k].draw(ctx, t, { met, look: g.pointer }); } catch (e) { if (!o.v.bad) { o.v.bad = true; console.error(e); } } ctx.restore();
  },
  // ── hands
  down(p) { this.key1 = false; this.idle = 0; this.drift = null; const z = this.disc(p); this.press = { s: p, z, moved: false, at: g.t, last: z, t: g.t, v: { x: 0, y: 0 } }; },
  move(p) {
    const D = this.press; if (!D) { const i = this.hit(p); $('c').style.cursor = i >= 0 && (V[i].world >= 0 || V[i].odd >= 0) ? 'pointer' : 'grab'; if (i !== this.hov) { this.hov = i; if (i >= 0 && V[i].d < 7) sound.note(V[i].d * 2 + i % 3, .05, 0, .3); } return; }
    if (!D.moved && dist(D.s, p) > 9 / g.s) { D.moved = true; this.follow = false; this.panned = true; $('c').style.cursor = 'grabbing'; } if (!D.moved) return;
    let z = this.disc(p); const q = Math.hypot(z.x, z.y); if (q > .93) z = { x: z.x / q * .93, y: z.y / q * .93 }; const l = Math.hypot(D.last.x, D.last.y); if (l < .95) { this.pan(D.last, z); const h = Math.max(.008, g.t - D.t); D.v = { x: lerp(D.v.x, (z.x - D.last.x) / h, .4), y: lerp(D.v.y, (z.y - D.last.y) / h, .4) }; } D.last = z; D.t = g.t;
  },
  up(p) { const D = this.press; this.press = null; $('c').style.cursor = 'grab'; if (!D) return; if (D.moved) { if (g.t - D.t < .08) this.drift = { x: clamp(D.v.x, -2, 2), y: clamp(D.v.y, -2, 2) }; return; } if (!this.leg && petted(p)) return void meet(); const i = this.hit(p); if (i >= 0) { this.cur = V[i].d > END ? this.at : i; this.visit(i); } else if (this.put(this.p).s < .1) this.follow = true; },
  key(k) {
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (k === 'Escape') { g.climb(); return true; }
    if (D) { this.key1 = true; this.idle = 0; $('c').focus({ preventScroll: true }); /* or Enter would press whatever Tab last stood on */ const c = this.put(V[this.cur].p); if (c.s < .1) { this.follow = true; return true; } let b = -1, s = -Infinity; for (const j of lap(V, this.cur)) { const q = this.put(V[j].p), L = Math.hypot(q.x - c.x, q.y - c.y) || 1, f = ((q.x - c.x) * D[0] + (q.y - c.y) * D[1]) / L; if (f > s) { s = f; b = j; } } if (b >= 0 && V[b].d <= END) { this.cur = b; sound.tick(); const q = this.put(V[b].p); if (q.s < .3) { this.follow = false; const z = this.disc(q); this.pan(z, { x: z.x * .5, y: z.y * .5 }); } } else { sound.no(); g.say('even the lines are tired out here.'); } return true; }
    if (k === 'Enter' || k === ' ') { this.key1 = true; this.visit(this.cur); return true; }
  },
};
// The way back out of a frame: for these matrices, a matter of signs.
const inverse = M => [M[0], M[3], -M[6], M[1], M[4], -M[7], -M[2], -M[5], M[8]];
