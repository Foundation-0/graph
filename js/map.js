// The map is a graph. It starts as an ink drawing and floods with colour as worlds are finished.
import { g } from './game.js';
import { ATLAS, LINKS, worlds } from './worlds/index.js';
import { hero, critter } from './critter.js';
import { INK, PAPER, blob, boil, print, rope, smooth, squiggle, text } from './ink.js';
import { bfs } from './graph.js';
import { TAU, clamp, dist, lerp, ease, rng } from './util.js';
import { save, keep, url, worldDone, roomDone } from './save.js';
import { sound } from './sound.js';
import { wear } from './world.js';

const $ = id => document.getElementById(id), pal = { ground: '#fbf6ea', ink: INK, hues: ['#ff4f9a', '#3f6bff', '#ff5136', '#00b8a9', '#ffd400'] };
export const ix = id => ATLAS.findIndex(a => a.id === id), net = { n: ATLAS.length, edges: LINKS.map(([a, b]) => [ix(a), ix(b)]) };
const progress = id => worlds[id]?.rooms?.filter((_, i) => roomDone(id, i)).length ?? 0, done = id => worldDone(worlds[id] ?? {});
export const isOpen = id => !!worlds[id] && (save.open || id === 'dot' || id === 'playground' || progress(id) > 0 || LINKS.some(([a, b]) => (a === id && progress(b) >= 2) || (b === id && progress(a) >= 2)));
export const allDone = () => ATLAS.every(a => a.id === 'playground' || done(a.id));
const WAKE = .7; // seconds from the first twitch to wide awake

export const map = {
  awake: new Set(), waking: new Map(), flood: {},
  enter(at) {
    g.setPal(pal); $('maphud').hidden = false; $('b-end').hidden = !allDone(); wear(); this.at = Math.max(0, ix(at ?? save.at)); this.path = []; this.leg = this.target = this.way = null; this.step = 0; this.cur = this.at; this.key1 = false; this.idle = 0;
    this.awake = new Set(ATLAS.map(a => a.id).filter(id => isOpen(id) && (save.woke.includes(id) || progress(id) || id === 'dot' || id === 'playground'))); this.waking.clear(); this.pause = .9; // the rest wake up while you watch
    this.resize(); this.list(); url('#map');
    if (allDone() && !save.met) { save.met = true; keep(); g.after(2.4, () => g.scene === this && g.finale()); }
    else if (progress('dot') >= 2 && !ATLAS.some(a => a.id !== 'dot' && progress(a.id))) g.say('a map. dots and lines. you know what this is.');
  },
  leave() { $('maphud').hidden = true; $('c').style.cursor = ''; },
  // As large as the screen allows: r shrinks until no name, body or row of pips touches another.
  resize() {
    const F = g.full, px = 1 / g.s, tall = F.h > F.w * 1.05, top = (tall ? 62 : 8) * px, foot = (tall ? 70 : 8) * px; let r = Math.max(60, 56 * px), P;
    for (; r > 20 * px; r *= .97) { // u, v in -1..1 fill what is left once the margins are taken
      const x0 = F.x + r * 1.45 + 6 * px, x1 = F.x + F.w - r * 1.45 - 6 * px, y0 = F.y + top + r * 1.45, y1 = F.y + F.h - foot - r * 1.7;
      P = ATLAS.map(a => { const [u, v] = tall ? [a.at[1], a.at[0]] : a.at; return { x: lerp(x0, x1, (u + 1) / 2), y: lerp(y0, y1, (v + 1) / 2) }; });
      if (P.every((p, i) => P.every((q, j) => j >= i || Math.abs(p.x - q.x) > r * 2.25 || Math.abs(p.y - q.y) > r * 3))) break;
    }
    this.r = r; this.N = ATLAS.map((a, i) => ({ ...P[i], a, r, hop: 0 })); if (this.at !== undefined && !this.leg) { this.x = this.N[this.at].x; this.y = this.N[this.at].y; }
  },
  // The same map for people who listen to it, and for the Tab key.
  list() {
    const el = $('list'); if (!el.children.length) el.append(...ATLAS.map((a, i) => { const b = document.createElement('button'); b.onfocus = () => { this.cur = i; this.key1 = true; this.idle = 0; }; b.onclick = () => { if (!g.veil && g.scene === this) { sound.unlock(); this.visit(i); } }; return b; }));
    ATLAS.forEach((a, i) => { const b = el.children[i], n = worlds[a.id]?.rooms?.length ?? 0, open = isOpen(a.id); b.textContent = open ? `${a.name}${n ? `, ${progress(a.id)} of ${n} rooms` : ''}` : `${a.name}, asleep`; b.setAttribute('aria-disabled', !open); });
  },
  // Where one could go now: this world if it is unfinished, else the nearest open one that is.
  next() { const D = bfs(net, this.at).dist; let b = -1; ATLAS.forEach((a, i) => { if (worlds[a.id]?.rooms && isOpen(a.id) && !done(a.id) && (b < 0 || D[i] < D[b] || (D[i] === D[b] && progress(a.id) < progress(ATLAS[b].id)))) b = i; }); return b; },
  visit(i) {
    const n = this.N[i]; this.idle = 0; g.ghost(null);
    if (!isOpen(n.a.id)) { // show the way: a shortest path to it, from somewhere that can be played
      const b = bfs(net, i), from = ATLAS.map((_, j) => j).filter(j => isOpen(ATLAS[j].id) && worlds[ATLAS[j].id].rooms).sort((p, q) => b.dist[p] - b.dist[q])[0], way = []; for (let v = from; v >= 0 && v !== undefined && v !== i; v = b.prev[v]) way.push([v, b.prev[v]]);
      this.way = { E: way, t: 0 }; sound.no(); n.shake = .4; g.say(worlds[n.a.id] ? 'fast asleep. play next door to wake it.' : 'this one is ill today.'); return;
    }
    if (i === this.at && !this.leg) return this.dive(i);
    const open = { n: net.n, edges: net.edges.filter(([a, b]) => isOpen(ATLAS[a].id) && isOpen(ATLAS[b].id)) }, from = this.leg ? this.leg.b : this.at, b = bfs(open, from); this.target = i; sound.pop(i % 6);
    if (b.dist[i] === Infinity) { this.path = []; if (this.leg) this.after = i; else this.leg = { a: from, b: i, f: 0, leap: 1 }; return; } this.after = null; const out = []; for (let v = i; v !== from; v = b.prev[v]) out.unshift(v); this.path = out;
  },
  dive(i) { const n = this.N[i], w = worlds[n.a.id]; if (!w) return; let k = w.rooms?.findIndex((_, j) => !roomDone(w.id, j)) ?? 0; if (k < 0) k = 0; g.iris(n.x, n.y, w.pal.ground, () => g.open(w.id, k)); },
  rouse(dt) { // newly opened worlds wake one after another, each with its line
    if (this.pause > 0) { this.pause -= dt; return; }
    ATLAS.forEach((a, i) => { const id = a.id; if (!isOpen(id)) { this.awake.delete(id); this.waking.delete(id); } else if (!this.awake.has(id) && !this.waking.has(id)) this.waking.set(id, -(this.waking.size > 3 ? .15 : .4) * this.waking.size); });
    for (const [id, t] of this.waking) {
      const q = t + dt, i = ix(id), n = this.N[i]; this.waking.set(id, q); if (t < .1 && q >= .1) sound.tick();
      if (q >= WAKE) { this.waking.delete(id); this.awake.add(id); n.pop = 0; sound.pop(i % 6); sound.pluck(i % 12); g.sparks(n.x, n.y, 12, [n.a.ground, ...(worlds[id].pal.hues ?? [])]); if (!save.open && !save.woke.includes(id)) { save.woke.push(id); keep(); } this.list(); }
    }
  },
  update(dt) {
    this.rouse(dt); if (this.way && (this.way.t += dt) > 2.4) this.way = null;
    this.idle += dt; if (this.idle > 5 && !g.ghostly && !this.leg && !this.key1 && !this.waking.size) { const i = this.next(); if (i >= 0) g.ghost([{ from: this.N[i] }]); this.idle = 0; }
    for (const n of this.N) { if (n.shake > 0) n.shake -= dt; if (n.pop < 1) n.pop = Math.min(1, n.pop + dt * 1.4); const id = n.a.id, w = worlds[id], want = w?.rooms ? (worldDone(w) ? 1 : progress(id) / w.rooms.length * .55) : allDone() ? 1 : 0; this.flood[id] = (this.flood[id] ?? 0) + (want - (this.flood[id] ?? 0)) * Math.min(1, dt * 1.6); }
    if (!this.leg && this.path.length) { const b = this.path.shift(); this.leg = { a: this.at, b, f: 0 }; }
    if (this.leg) { const L = this.leg, a = this.N[L.a], b = this.N[L.b]; L.f = Math.min(1, L.f + dt * 780 / Math.max(80, dist(a, b))); this.x = lerp(a.x, b.x, L.f); this.y = lerp(a.y, b.y, L.f) - (L.leap ? Math.sin(L.f * Math.PI) * 160 : 0); this.step += dt * 16; if (L.f >= 1) { this.at = L.b; this.leg = null; sound.step(this.at); if (this.after != null) { const i = this.after; this.after = null; if (i !== this.at) { this.leg = { a: this.at, b: i, f: 0, leap: 1 }; return; } } if (!this.path.length && this.target === this.at) { this.target = null; this.dive(this.at); } } }
  },
  draw(ctx, t) {
    g.film('map', 12, (c, t) => { const F = g.full; c.fillStyle = pal.ground; c.fillRect(F.x, F.y, F.w, F.h); this.sheet(c, t); }); this.me(ctx, t); // the paper wobbles like stop motion, the hero moves smoothly
    if (this.key1) { const c = this.N[this.cur]; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.setLineDash([9, 9]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 1.36, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  },
  // Paper, lines and worlds: everything but the hero. The finale draws this inside itself.
  sheet(ctx, t, o = {}) {
    const N = this.N, k = this.r / 46, awake = n => o.all || this.awake.has(n.a.id), lit = new Set(), key = (a, b) => a < b ? a + ',' + b : b + ',' + a;
    if (!o.all) { if (this.leg && !this.leg.leap) lit.add(key(this.leg.a, this.leg.b)); this.path.forEach((b, i) => lit.add(key(i ? this.path[i - 1] : this.leg?.b ?? this.at, b))); this.way?.E.forEach(([a, b], i) => this.way.t * 6 > i && lit.add(key(a, b))); }
    this.page(ctx, t, o);
    net.edges.forEach(([a, b], i) => {
      const p = N[a], q = N[b], on = lit.has(key(a, b)), m = { x: (p.x + q.x) / 2 + (q.y - p.y) * .06 * (i % 2 ? 1 : -1), y: (p.y + q.y) / 2 + 10 * k }, up = awake(p) && awake(q), w = this.waking.get((awake(p) ? q : p).a.id);
      if (!up) rope(ctx, [p, m, q], { color: on ? '#ff4f9a' : '#15110d55', w: (on ? 8 : 3.5) * k, edge: 0, line: null, dash: [2 * k, 13 * k], seed: i });
      if (up || (w > 0 && (awake(p) || awake(q)))) { const s = awake(p) ? p : q, e = s === p ? q : p, f = up ? 1 : clamp(w / WAKE), P = [0, .25, .5, .75, 1].map(u => { const v = u * f, z = 1 - v; return { x: z * z * s.x + 2 * z * v * m.x + v * v * e.x, y: z * z * s.y + 2 * z * v * m.y + v * v * e.y }; }); rope(ctx, P, { color: on ? '#ff4f9a' : PAPER, w: (on ? 10 : 7) * k, edge: 3.5 * k, seed: i, amp: 1.6 }); }
    });
    N.forEach((n, i) => this.world(ctx, n, i, t, awake(n), o));
  },
  me(ctx, t) {
    const n = this.N[this.at], still = !this.leg, r = this.r * .43, F = g.full, side = n.x + n.r * 2.3 > F.x + F.w ? -1 : 1; // beside the world, or on the line
    hero(ctx, this.x + (still ? n.r * 1.16 * side : 0), this.y - (still ? n.r * .55 : r * 1.6) - (n.hop ?? 0), r, t, { walking: !still, step: this.step, face: this.leg && this.N[this.leg.b].x < this.N[this.leg.a].x ? -1 : 1, mood: this.leg ? 'happy' : 'calm', look: g.pointer, gifts: g.gifts });
  },
  // The colouring book: every world owns a patch of paper, outlined and doodled in ink. Colour rises in it like water.
  page(ctx, t, { all, small } = {}) {
    const amp = boil.amp, z0 = this.r / 46; boil.amp *= .5;
    this.N.forEach((n, i) => {
      const f = all ? 1 : this.flood[n.a.id] ?? 0, o = { shape: ['blob', 'cloud', 'flower', 'egg', 'petal'][i % 5], seed: i, amp: .006, n: 44, rot: Math.sin(t * .1 + i) * .12 }, C = worlds[n.a.id]?.pal?.hues ?? pal.hues;
      if (f > .02) { ctx.fillStyle = n.a.ground; ctx.fill(blob(n.x, n.y, (60 + 150 * ease.out(f)) * z0, o)); }
      ctx.strokeStyle = f > .9 ? INK : '#15110d2e'; ctx.lineWidth = (f > .9 ? 4 : 3) * z0; if (f <= .9) ctx.setLineDash([1, 11 * z0]); ctx.lineCap = 'round'; ctx.stroke(blob(n.x, n.y, 210 * z0, o)); ctx.setLineDash([]);
      if (small) return; const r = rng(i * 13 + 5); for (let k = 0; k < 11; k++) { // doodles
        const q = r() * TAU, d = (92 + r() * 96) * z0, x = n.x + Math.cos(q) * d, y = n.y + Math.sin(q) * d, z = (7 + r() * 13) * z0, kind = Math.floor(r() * 5), on = f > (k + 1) / 12.5, spin = t * (r() - .5) * .8 + r() * 6, hue = C[k % C.length];
        if (this.N.some((m, j) => j !== i && Math.hypot(m.x - x, m.y - y) < 84 * z0) || (Math.abs(y - n.y - n.r * 1.4) < 26 * z0 && Math.abs(x - n.x) < 90 * z0)) continue;
        const paint = { fill: on && hue !== n.a.ground ? hue : on ? PAPER : null, line: on ? n.a.id === 'crowds' ? PAPER : INK : '#15110d30', lw: 2.8 * z0, off: 2 };
        if (kind === 0) print(ctx, blob(x, y, z, { shape: 'star', seed: k, rot: spin, n: 30 }), paint); else if (kind === 1) print(ctx, blob(x, y, z * .8, { seed: k, n: 12 }), paint); else if (kind === 2) print(ctx, blob(x, y, z, { shape: 'flower', seed: k, rot: spin }), paint);
        else if (kind === 3) { ctx.strokeStyle = paint.fill ?? paint.line; ctx.lineWidth = (on ? 7 : 3) * z0; ctx.lineCap = 'round'; ctx.stroke(smooth(squiggle(x, y, z * 4, { waves: 2.5, amp: 7 * z0, rot: spin * .3, phase: t * 2 }))); } else print(ctx, blob(x, y, z, { shape: 'tri', seed: k, rot: spin }), paint);
      }
    });
    boil.amp = amp;
  },
  world(ctx, n, i, t, awake, { small, all, eye } = {}) {
    const { a } = n, w = worlds[a.id], k = n.r / 46, R0 = w?.rooms?.length ?? 0, fresh = !all && R0 && !progress(a.id), hov = awake && !all && g.pointer && dist(g.pointer, n) < n.r * 1.2, s = n.pop < 1 ? ease.elastic(n.pop) : 1, wake = this.waking.get(a.id);
    const x = n.x + (n.shake > 0 ? Math.sin(n.shake * 60) * 9 * n.shake * 2 : 0), y = n.y - n.hop - (fresh ? n.r * .3 * Math.max(0, Math.sin(t * 2.4 + i * 1.7)) ** 6 : 0), r = n.r * (hov ? 1.13 : 1) * s; // unvisited ones hop: pick me
    if (!awake) { const q = clamp((wake ?? -1) / WAKE); critter(ctx, { x: x + Math.sin(t * 50) * q * 5, y: n.y, r: n.r * (.72 + q * .25), color: q > .5 ? a.ground : '#e2d8c4', seed: i + 60, mood: q > .35 ? 'wow' : 'sleep' }, t); return; }
    const P = blob(x, y, r, { seed: i + 3, shape: 'blob', n: 26 }); if (!small) { ctx.strokeStyle = PAPER; ctx.lineWidth = 14 * k; ctx.stroke(P); } // cut out like a sticker, so it reads on any patch
    print(ctx, P, { fill: a.ground, lw: 4.5 * k, off: 4 }); ctx.save(); ctx.clip(P); ctx.translate(x, y); ctx.scale(r / 100, r / 100); try { w.face ? w.face(ctx, t, w.pal) : critter(ctx, { x: 0, y: 0, r: 60, color: w.pal.hues?.[0], seed: i }, t); } catch (e) { if (!n.bad) { n.bad = true; console.error(e); } } ctx.restore(); if (a.id === 'dot') eye?.(ctx); ctx.strokeStyle = INK; ctx.lineWidth = 4.5 * k; ctx.stroke(P);
    if (small) return; text(ctx, a.name, x, n.y + n.r + 20 * k, 24 * k, { weight: 800, color: INK, outline: PAPER });
    for (const [c, q] of [[PAPER, 9], [0, 5.4]]) for (let j = 0; j < R0; j++) { const f = -TAU / 4 + (j - (R0 - 1) / 2) * .33, px = x + Math.cos(f) * (r + 13 * k), py = y + Math.sin(f) * (r + 13 * k); ctx.beginPath(); ctx.arc(px, py, q * k, 0, TAU); ctx.fillStyle = c || (roomDone(a.id, j) ? INK : PAPER); ctx.fill(); if (!c) { ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * k; ctx.stroke(); } }
  },
  hit(p) { let b = -1, d = Infinity; this.N.forEach((n, i) => { const q = dist(p, n); if (q < Math.max(n.r * 1.25, 26 / g.s) && q < d) { d = q; b = i; } }); return b; },
  down(p) { this.key1 = false; this.idle = 0; const i = this.hit(p); if (i >= 0) { this.cur = i; g.say(''); this.visit(i); } else g.say(''); },
  move(p) { const i = this.hit(p); if (i !== this.hov) { this.hov = i; if (i >= 0 && this.awake.has(ATLAS[i].id)) sound.note(i, .1, 0, .3); } $('c').style.cursor = i >= 0 ? 'pointer' : ''; },
  key(k) {
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (D) { const was = this.key1, c = this.N[this.cur]; this.key1 = true; let b = -1, s = Infinity; this.N.forEach((n, i) => { const dx = n.x - c.x, dy = n.y - c.y, al = dx * D[0] + dy * D[1], off = Math.abs(dx * D[1]) + Math.abs(dy * D[0]); if (i !== this.cur && al > 4 && al + off * 2 < s) { s = al + off * 2; b = i; } }); if (b < 0 && !was) b = this.cur; if (b >= 0) { this.cur = b; sound.tick(); $('list').children[b]?.focus({ preventScroll: true }); } return true; }
    if (k === 'Enter' || k === ' ') { this.key1 = true; this.visit(this.cur); return true; }
  },
};
