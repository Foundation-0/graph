// The map is a graph. It starts as an ink drawing and floods with colour as worlds are finished.
import { g } from './game.js';
import { ATLAS, LINKS, worlds } from './worlds/index.js';
import { hero, critter } from './critter.js';
import { INK, PAPER, blob, boil, eye, print, rope, smooth, squiggle, text } from './ink.js';
import { bfs } from './graph.js';
import { TAU, clamp, dist, lerp, ease, rng, toSegment } from './util.js';
import { save, keep, url, add, count, worldDone, roomDone } from './save.js';
import { learned } from './company/along.js';
import { eager, hop, meet, name, petted, spot, stands } from './company/meet.js';
import { HUE, known, most, points, tier } from './mastery.js';
import { tell } from './feats.js';
import { TRAIL, PAPERS } from './wardrobe.js';
import { sound } from './sound.js';
import { wear } from './world.js';
import { badge } from './day.js';
import { badge as parcels, fresh } from './home/badge.js';
import { burst, gaze } from './deep/cut.js';
import { BEDS } from './garden/index.js';

const HOT = '#ffd400', $ = id => document.getElementById(id), pal = { ground: '#fbf6ea', ink: INK, hues: ['#ff4f9a', '#3f6bff', '#ff5136', '#00b8a9', '#ffd400'] };
export const ix = id => ATLAS.findIndex(a => a.id === id), net = { n: ATLAS.length, edges: LINKS.map(([a, b]) => [ix(a), ix(b)]) };
const progress = id => worlds[id]?.rooms?.filter((_, i) => roomDone(id, i)).length ?? 0, done = id => worldDone(worlds[id] ?? {});
export const isOpen = id => !!worlds[id] && (save.open || id === 'dot' || id === 'playground' || progress(id) > 0 || LINKS.some(([a, b]) => (a === id && progress(b) >= 2) || (b === id && progress(a) >= 2)));
export const allDone = () => ATLAS.every(a => a.id === 'playground' || done(a.id));
export const grown = () => save.sown || save.open || ATLAS.filter(a => done(a.id)).length >= 2; // something comes over the edge of the paper: the way to the garden
const WAKE = .7; // seconds from the first twitch to wide awake

export const map = {
  awake: new Set(), waking: new Map(), flood: {},
  get paper() { return PAPERS[save.look.paper] ?? PAPERS.plain; }, // what the map is drawn on: { ground, faint: the ink of everything still asleep, dark?, back?(ctx, F, t) }
  repaper() { pal.ground = this.paper.ground; if (g.scene === this) g.setPal(pal); },
  enter(at, { up = false, beside = false } = {}) { // up: out of the hole. beside: back from next door
    if (beside) at = ATLAS[this.at]?.id;
    this.repaper(); g.setPal(pal); this.past = []; this.prints = []; this.pokes = 0; this.asked = false; this.lead = null; this.sunk = false; $('b-key').hidden = false; badge(); $('b-day').hidden = !save.met && ATLAS.filter(a => done(a.id)).length < 2; $('maphud').hidden = false; $('b-end').hidden = !allDone(); wear(); this.at = Math.max(0, ix(at ?? save.at)); this.path = []; this.leg = this.target = this.way = null; this.step = 0; this.cur = this.at; this.key1 = false; this.idle = 0; this.still = 0; this.past.push(this.at); parcels();
    this.awake = new Set(ATLAS.map(a => a.id).filter(id => isOpen(id) && (save.woke.includes(id) || progress(id) || id === 'dot' || id === 'playground'))); this.waking.clear(); this.pause = .9; // the rest wake up while you watch
    this.resize(); this.list(); url('#map'); tell('map', { map: 'above', hour: new Date().getHours() });
    const down = save.fell || save.met || save.open; this.gap = down ? save.fell || save.open || save.woke.includes('hole') || g.t < 5 ? 1 : 0 : -1; if (up && this.hole) { this.x = this.hole.x; this.y = this.hole.y; this.leg = { a: -1, b: this.at, f: 0, leap: 1 }; sound.boing(); }
    const last = allDone() && !save.met, sprout = grown() && !save.sown && !save.open && !save.woke.includes('garden'); this.vine = grown() ? sprout ? 0 : 1 : -1; if (beside) { this.leg = { a: -2, b: this.at, f: 0, leap: 1 }; this.x = this.side.x; this.y = this.side.y; sound.boing(); }
    if (sprout && !last) g.after(1.6, () => { if (g.scene !== this) return; add('woke', 'garden'); g.tween(this, { vine: 1 }, 1.4, ease.back); sound.slide([140, 220, 180, 420], .9, .2, 'triangle'); g.say('something grows in from the side.'); g.after(3, () => { if (g.scene === this && !this.leg) g.ghost([{ from: () => this.side }]); }); });
    if (allDone() && !save.met) { const show = () => { if (g.scene !== this || g.veil) return; if ($('maphud').inert || g.layer) return g.after(1, show); save.met = true; keep(); g.finale(); }; g.after(2.4, show); } // whoever hurries off meanwhile gets it next time
    else if (progress('dot') >= 2 && !ATLAS.some(a => a.id !== 'dot' && progress(a.id))) g.say('a map. dots and lines. you know what this is.');
    else if (this.gap === 0) g.after(sprout ? 7 : 1.6, () => { if (g.scene === this) { add('woke', 'hole'); g.tween(this, { gap: 1 }, 1.2, ease.back); sound.slide([90, 60, 210], .7, .3, 'triangle'); g.say('that dot was not there before.'); } });
    else g.after(sprout ? 7 : 1.4, () => { if (g.scene === this && !g.veil && !g.layer && !$('say').textContent && fresh()) g.say('a parcel came for you. look at home, up there.'); });
  },
  leave() { $('b-day').hidden = true; $('maphud').hidden = true; $('c').style.cursor = ''; },
  // As large as the screen allows: r shrinks until no name, body or row of pips touches another.
  resize() {
    const F = g.full, px = 1 / g.s, tall = F.h > F.w * 1.05, top = (tall ? 62 : 8) * px, foot = (tall ? 70 : 8) * px; let r = Math.max(60, 56 * px), P;
    for (; r > 20 * px; r *= .97) { // u, v in -1..1 fill what is left once the margins are taken
      const x0 = F.x + r * 1.45 + 6 * px, x1 = F.x + F.w - r * 1.45 - 6 * px, y0 = F.y + top + r * 1.45, y1 = F.y + F.h - foot - r * 1.7;
      P = ATLAS.map(a => { const [u, v] = tall ? [a.at[1], a.at[0]] : a.at; return { x: lerp(x0, x1, (u + 1) / 2), y: lerp(y0, y1, (v + 1) / 2) }; });
      if (P.every((p, i) => P.every((q, j) => j >= i || Math.abs(p.x - q.x) > r * 2.25 || Math.abs(p.y - q.y) > r * 3))) break;
    }
    // the hole goes where there is most paper: far from worlds, lines, names and buttons
    let best = -1; for (let u = 1; u < 24; u++) for (let v = 1; v < 24; v++) { const p = { x: F.x + F.w * u / 24, y: F.y + F.h * v / 24 }, edge = Math.min(p.x - F.x, F.x + F.w - p.x, p.y - F.y - top, F.y + F.h - p.y - 60 * px) - r * .5, d = Math.min(edge, ...P.map(n => Math.hypot(n.x - p.x, (n.y + r * .2 - p.y) * .9) - r * 1.3), ...net.edges.map(([a, b]) => toSegment(p, P[a], P[b]).d)); if (d > best) { best = d; this.hole = { ...p, r: r * .62 }; } }
    // and next to it, on the right, something may grow in from outside: as far from everything as the edge allows
    let far = -1; for (let v = 0; v <= 40; v++) { const p = { x: F.x + F.w - r * .62, y: lerp(F.y + 62 * px + r, F.y + F.h - 96 * px - r, v / 40) }, d = Math.min(...P.map(n => Math.hypot(n.x - p.x, (n.y + r * .2 - p.y) * .9) - r * 1.3), Math.hypot(this.hole.x - p.x, this.hole.y - p.y) - r * .8, ...net.edges.map(([a, b]) => toSegment(p, P[a], P[b]).d)); if (d > far) { far = d; this.side = { ...p, r: r * .6 }; } }
    this.r = r; this.N = ATLAS.map((a, i) => ({ ...P[i], a, r, hop: 0 })); if (this.at !== undefined && !this.leg) { this.x = this.N[this.at].x; this.y = this.N[this.at].y; }
  },
  // The same map for people who listen to it, and for the Tab key.
  list() {
    const el = $('list'); if (el.children.length !== ATLAS.length + 3) el.replaceChildren(...ATLAS.map((a, i) => { const b = document.createElement('button'); b.onfocus = () => { this.cur = i; this.key1 = true; this.idle = 0; }; b.onclick = () => { if (!g.veil && g.scene === this) { sound.unlock(); this.visit(i); } }; return b; }), Object.assign(document.createElement('button'), { onclick: () => { if (!g.veil && g.scene === this) { sound.unlock(); this.aside(); } } }), Object.assign(document.createElement('button'), { onclick: () => { if (!g.veil && g.scene === this) meet(); } }), Object.assign(document.createElement('button'), { onclick: () => { if (!g.veil && g.scene === this) { sound.unlock(); this.jump(); } } }));
    el.lastChild.hidden = !(save.fell || save.met || save.open); el.lastChild.textContent = 'a hole in the map'; el.children[ATLAS.length].hidden = !grown(); el.children[ATLAS.length].textContent = 'the garden next door'; const pal = el.children[ATLAS.length + 1]; pal.hidden = !save.look.pet; pal.textContent = `play with the ${name()}`;
    ATLAS.forEach((a, i) => { const b = el.children[i], n = worlds[a.id]?.rooms?.length ?? 0, open = isOpen(a.id); b.textContent = open ? `${a.name}${n ? `, ${progress(a.id)} of ${n} rooms, ${points(save, a.id)} of ${most(a.id)} points` : ''}` : `${a.name}, asleep`; b.setAttribute('aria-disabled', !open); });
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
  // That was not a dot.
  jump() { if (this.leg?.b === -1) return; this.path = []; this.target = this.after = null; g.say(''); g.ghost(null); this.leg = { a: this.leg ? this.leg.b : this.at, b: -1, f: 0, leap: 1, from: { x: this.x, y: this.y } }; sound.boing(); },
  // Over the edge of the paper.
  aside() { if (this.leg?.b < 0) return; this.path = []; this.target = this.after = null; g.say(''); g.ghost(null); this.leg = { a: this.leg ? this.leg.b : this.at, b: -2, f: 0, leap: 1, from: { x: this.x, y: this.y } }; sound.boing(); },
  // The key opens this as well.
  pry() { this.vine = grown() ? 1 : -1; const down = save.fell || save.met || save.open; if (down && this.gap < 0) { this.gap = 0; g.tween(this, { gap: 1 }, 1.2, ease.back); } else if (!down) this.gap = -1; },
  spot(i) { return i === -2 ? this.side : i < 0 ? this.hole : this.N[i]; },
  poke() { this.squash = 1; sound.boing(); this.pokes++; if (this.pokes === 3) g.say('hey.'); if (this.pokes === 7) g.say('stop it.'); tell('poke', { n: this.pokes }); },
  // Walked from a to b. The map is a graph as well, and it remembers which of its lines have been used.
  walked(a, b) { this.still = 0; if (a === b || a < 0 || b < 0) return; const real = net.edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a)); if (real) { const [p, q] = [ATLAS[a].id, ATLAS[b].id].sort(); add('trod', `${p}-${q}`); count('steps'); if (this.past[this.past.length - 1] !== a) this.past = [a]; } else this.past = []; this.past.push(b); tell('step', { map: 'above', past: this.past.map(i => ATLAS[i].id) }); },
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
    this.still = $('maphud').inert ? 0 : this.still + dt; doze(this); if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 1.6); this.prints = this.prints.filter(e => g.t - e.t < 9);
    this.rouse(dt); if (this.way && (this.way.t += dt) > 2.4) this.way = null;
    this.idle += dt; if (this.idle > 5 && !g.ghostly && !this.leg && !this.key1 && !this.waking.size) { const i = this.next(); if (!this.asked && eager() && spot()?.on === this) { this.asked = true; g.ghost([{ from: spot }]); g.say(`the ${name()} would like to play. touch it.`); } else if (!this.asked && learned() && !save.tally.trick) { this.asked = true; g.say(`the ${name()} helps now. touch it when you are in a room.`); if (i >= 0) g.ghost([{ from: this.N[i] }]); } else if (!this.asked && learned() && worldDone(worlds[save.look.pet]) && !save.tally.book && spot()?.on === this) { this.asked = true; g.ghost([{ from: spot }]); g.say(`the ${name()} keeps a notebook. touch it, and look inside.`); } else if (i >= 0) g.ghost([{ from: this.N[i] }]); else if (this.vine > 0 && BEDS.some(b => !done(b.id))) g.ghost([{ from: () => this.side }]); /* everything is done here, but not next door */ this.idle = 0; }
    for (const n of this.N) { if (n.shake > 0) n.shake -= dt; if (n.pop < 1) n.pop = Math.min(1, n.pop + dt * 1.4); const id = n.a.id, w = worlds[id], want = w?.rooms ? (worldDone(w) ? 1 : progress(id) / w.rooms.length * .55) : allDone() ? 1 : 0; this.flood[id] = (this.flood[id] ?? 0) + (want - (this.flood[id] ?? 0)) * Math.min(1, dt * 1.6); }
    if (!this.leg && this.path.length) { const b = this.path.shift(); this.leg = { a: this.at, b, f: 0 }; }
    if (this.leg) { const L = this.leg, a = L.from ?? this.spot(L.a), b = this.spot(L.b), e = this.prints[this.prints.length - 1]; if (!L.leap && (!e || dist(e, this) > this.r * .3)) this.prints.push({ x: this.x, y: this.y, k: e ? e.k + 1 : 0, t: g.t, dir: b.x < a.x ? -1 : 1 }); L.f = Math.min(1, L.f + dt * 780 / Math.max(80, dist(a, b))); this.x = lerp(a.x, b.x, L.f); this.y = lerp(a.y, b.y, L.f) - (L.leap ? Math.sin(L.f * Math.PI) * 160 : 0); this.step += dt * 16; if (L.f >= 1 && L.b === -2) { this.leg = null; this.at = L.a; return g.beside(); } if (L.f >= 1 && L.b < 0) { this.leg = null; this.at = L.a; this.x = this.hole.x; this.y = this.hole.y; this.sunk = true; g.fall(this.hole.x, this.hole.y); return; } if (L.f >= 1) { this.walked(L.a, L.b); this.at = L.b; this.leg = null; sound.step(this.at); if (this.after != null) { const i = this.after; this.after = null; if (i !== this.at) { this.leg = { a: this.at, b: i, f: 0, leap: 1 }; return; } } if (!this.path.length && !this.lead && this.target === this.at) { this.target = null; this.dive(this.at); } } }
  },
  draw(ctx, t) {
    g.film('map', 12, (c, t) => { const F = g.full; c.fillStyle = pal.ground; c.fillRect(F.x, F.y, F.w, F.h); this.sheet(c, t); }); if (this.gap > 0) this.pit(ctx, t); if (this.vine > 0) this.sprout(ctx, t); const T = TRAIL[save.look.trail]; if (T) for (const e of this.prints) { ctx.save(); T(ctx, e.x, e.y, this.r * .3, { k: e.k, age: (g.t - e.t) / 9, t, dir: e.dir, dark: this.paper.dark }); ctx.restore(); } if (this.lead && this.lead.length > 1) rope(ctx, this.lead.map(i => this.N[i]), { color: '#ff4f9a', w: this.r * .12, edge: 0, line: null, dash: [2, this.r * .3] }); this.me(ctx, t); // the paper wobbles like stop motion, the hero moves smoothly
    if (this.key1) { const c = this.N[this.cur]; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.setLineDash([9, 9]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 1.36, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  },
  // A hole, with somebody in it. It looks back.
  pit(ctx, t) {
    const { x, y, r } = this.hole, q = this.gap, near = g.pointer && dist(g.pointer, this.hole) < r * 2.2, R = r * q * (near ? 1.12 : 1), wide = near ? 1 : clamp(Math.sin(t * .7) * 3 + 1.4); ctx.fillStyle = this.paper.dark ? '#5d5263' : '#fffdf6'; ctx.fill(blob(x, y, R * 1.3, { shape: 'star', seed: 7, n: 40, amp: .05 })); ctx.strokeStyle = INK; ctx.lineWidth = r * .05; ctx.stroke(blob(x, y, R * 1.3, { shape: 'star', seed: 7, n: 40, amp: .05 }));
    const P = blob(x, y, R, { seed: 12, n: 30, amp: .035 }); ctx.fillStyle = '#0b090d'; ctx.fill(P); ctx.save(); ctx.clip(P); burst(ctx, x, y, R * .55, R * 1.02, 30, { color: '#3b3440', w: R * .03, rot: t * .1 }); for (const k of [-1, 1]) gaze(ctx, x + k * R * .3, y - R * .02 + Math.sin(t * 1.3) * R * .04, R * .23, { look: g.pointer ?? this, open: wide, t }); ctx.restore();
  },
  // Something from next door, looking round the edge.
  sprout(ctx, t) {
    const { x, y, r } = this.side, near = g.pointer && dist(g.pointer, this.side) < r * 2, q = clamp(this.vine) * (near ? 1.15 : 1), k = r / 40, F = g.full, X = F.x + F.w + 30 * k, s = Math.sin(t * 1.1) * 6 * k, h = { x: lerp(X + r, x, clamp(this.vine)) + s * .4, y: y + s }, R = r * q; if (R <= 0) return;
    rope(ctx, [{ x: X, y: y + r * 3.1 }, { x: X - r * .9, y: y + r * 2.5 }, { x: h.x - r * .5, y: y + r * 1.5 }, h], { color: '#57bf6d', w: 9 * k, edge: 3.5 * k, seed: 8 }); for (const [a, b, c] of [[.35, 2.35, -.5], [-.7, 1.55, .5]]) print(ctx, blob(h.x + r * a, y + r * b, r * .42, { sx: 1.15, sy: .55, rot: c + s * .02, n: 14 }), { fill: '#57bf6d', lw: 3.2 * k, off: 2 });
    ctx.strokeStyle = PAPER; ctx.lineWidth = 9 * k; for (const draw of [P => ctx.stroke(P), P => print(ctx, P, { fill: '#ff5fa2', lw: 4 * k, off: 0 })]) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + s * .02; draw(blob(h.x + Math.cos(a) * R * .72, h.y + Math.sin(a) * R * .72, R * .44, { shape: 'egg', sx: 1.1, sy: .8, rot: a, seed: i })); }
    print(ctx, blob(h.x, h.y, R * .62, { seed: 3 }), { fill: HOT, lw: 4 * k, off: 0 }); const L = g.pointer ?? this; eye(ctx, h.x, h.y, R * .36, { x: (L.x - h.x) / 160, y: (L.y - h.y) / 160 }, t % 4.7 < .14 ? 1 : 0);
  },
  // Paper, lines and worlds: everything but the hero. The finale draws this inside itself.
  sheet(ctx, t, o = {}) {
    const N = this.N, k = this.r / 46, awake = n => o.all || this.awake.has(n.a.id), lit = new Set(), key = (a, b) => a < b ? a + ',' + b : b + ',' + a;
    if (!o.all) { if (this.leg && !this.leg.leap) lit.add(key(this.leg.a, this.leg.b)); this.path.forEach((b, i) => lit.add(key(i ? this.path[i - 1] : this.leg?.b ?? this.at, b))); this.way?.E.forEach(([a, b], i) => this.way.t * 6 > i && lit.add(key(a, b))); }
    if (!o.all) { ctx.save(); this.paper.back?.(ctx, g.full, t); ctx.restore(); } this.page(ctx, t, o); if (!o.all && this.paper.back) { ctx.save(); ctx.globalAlpha *= .3; this.paper.back(ctx, g.full, t); ctx.restore(); } // the colour soaks in, the paper still shows through
    net.edges.forEach(([a, b], i) => {
      const p = N[a], q = N[b], on = lit.has(key(a, b)), m = { x: (p.x + q.x) / 2 + (q.y - p.y) * .06 * (i % 2 ? 1 : -1), y: (p.y + q.y) / 2 + 10 * k }, up = awake(p) && awake(q), w = this.waking.get((awake(p) ? q : p).a.id);
      if (!up) rope(ctx, [p, m, q], { color: on ? '#ff4f9a' : this.paper.faint + '55', w: (on ? 8 : 3.5) * k, edge: 0, line: null, dash: [2 * k, 13 * k], seed: i });
      if (up || (w > 0 && (awake(p) || awake(q)))) { const s = awake(p) ? p : q, e = s === p ? q : p, f = up ? 1 : clamp(w / WAKE), P = [0, .25, .5, .75, 1].map(u => { const v = u * f, z = 1 - v; return { x: z * z * s.x + 2 * z * v * m.x + v * v * e.x, y: z * z * s.y + 2 * z * v * m.y + v * v * e.y }; }); rope(ctx, P, { color: on ? '#ff4f9a' : PAPER, w: (on ? 10 : 7) * k, edge: 3.5 * k, seed: i, amp: 1.6 }); }
    });
    N.forEach((n, i) => this.world(ctx, n, i, t, awake(n), o));
  },
  me(ctx, t) {
    if (this.sunk) return;
    const n = this.N[this.at], still = !this.leg, r = this.r * .43, F = g.full, side = n.x + n.r * 2.3 > F.x + F.w ? -1 : 1; // beside the world, or on the line
    hero(ctx, this.x + (still ? n.r * 1.16 * side : 0), this.y - (still ? n.r * .55 : r * 1.6) - (n.hop ?? 0), r, t, { walking: !still, step: this.step, face: this.leg && this.spot(this.leg.b).x < this.spot(this.leg.a).x ? -1 : 1, mood: this.leg ? 'happy' : this.still > 30 ? 'sleep' : 'calm', look: g.pointer, gifts: g.gifts, squash: this.squash > 0 ? Math.sin(this.squash * 26) * this.squash * .2 : 0 });
    if (g.gifts.pet && this.leg?.b !== -1) { const R = this.r * .32, e = this.prints[Math.max(0, this.prints.length - 3)], S = this.N[this.at], d = S.x + S.r * 3.2 > g.full.x + g.full.w ? -1 : 1, q = this.leg ? e ?? this : { x: this.x + (S.r * 1.16 + this.r * 1.35) * d, y: this.y - S.r * .05 }; stands(q.x, q.y - (this.leg ? R * 1.6 : 0), R); ctx.save(); ctx.translate(q.x, q.y - (this.leg ? R * 1.6 + Math.abs(Math.sin(this.step)) * R * .4 : hop(t) * R * .7)); try { g.gifts.pet(ctx, R, t, { face: this.leg ? 1 : -d, mood: 'calm', walking: !!this.leg }); } catch { /* shy */ } ctx.restore(); } // in front, or fourteen presents would hide it
    if (this.still > 40 && still) this.dream(ctx, this.x + n.r * 1.16 * side, this.y - n.r * .55, r, t, side);
  },
  // Left alone long enough, it falls asleep on its feet, and dreams of a map.
  dream(ctx, x, y, r, t, d) { const f = clamp((this.still - 40) / 2), k = r * 2.3 * ease.back(f); for (const [a, b, q] of [[1.1, 1.3, .16], [1.7, 2, .26]]) { ctx.beginPath(); ctx.arc(x - d * r * a, y - r * b, r * q * f, 0, TAU); ctx.fillStyle = PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = r * .1; ctx.stroke(); } const X = x - d * r * 3.4, Y = y - r * 4.4, P = blob(X, Y, k, { shape: 'cloud', seed: 5, n: 40 }); ctx.fillStyle = '#100d13'; ctx.fill(P); ctx.strokeStyle = INK; ctx.lineWidth = r * .24; ctx.stroke(P); ctx.strokeStyle = PAPER; ctx.lineWidth = r * .1; ctx.stroke(P); const p = i => ({ x: X + Math.cos(i / 7 * TAU + t * .3) * k * .56, y: Y + Math.sin(i / 7 * TAU + t * .3) * k * .56 }); ctx.lineWidth = r * .08; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = p(i), b = p(i + 1); ctx.moveTo(X, Y); ctx.lineTo(a.x, a.y); ctx.lineTo(b.x, b.y); } ctx.stroke(); for (let i = 0; i < 8; i++) { const a = i ? p(i) : { x: X, y: Y }; ctx.beginPath(); ctx.arc(a.x, a.y, r * .22, 0, TAU); ctx.fillStyle = i ? ['#e8352b', '#f2b705', '#1fa58a', '#ff6f91'][i % 4] : PAPER; ctx.fill(); } },
  // The colouring book: every world owns a patch of paper, outlined and doodled in ink. Colour rises in it like water.
  page(ctx, t, { all, small } = {}) {
    const amp = boil.amp, z0 = this.r / 46; boil.amp *= .5;
    this.N.forEach((n, i) => {
      const f = all ? 1 : this.flood[n.a.id] ?? 0, o = { shape: ['blob', 'cloud', 'flower', 'egg', 'petal'][i % 5], seed: i, amp: .006, n: 44, rot: Math.sin(t * .1 + i) * .12 }, C = worlds[n.a.id]?.pal?.hues ?? pal.hues;
      if (f > .02) { ctx.fillStyle = n.a.ground; ctx.fill(blob(n.x, n.y, (60 + 150 * ease.out(f)) * z0, o)); }
      ctx.strokeStyle = f > .9 ? INK : this.paper.faint + '2e'; ctx.lineWidth = (f > .9 ? 4 : 3) * z0; if (f <= .9) ctx.setLineDash([1, 11 * z0]); ctx.lineCap = 'round'; ctx.stroke(blob(n.x, n.y, 210 * z0, o)); ctx.setLineDash([]);
      if (small) return; const r = rng(i * 13 + 5); for (let k = 0; k < 11; k++) { // doodles
        const q = r() * TAU, d = (92 + r() * 96) * z0, x = n.x + Math.cos(q) * d, y = n.y + Math.sin(q) * d, z = (7 + r() * 13) * z0, kind = Math.floor(r() * 5), on = f > (k + 1) / 12.5, spin = t * (r() - .5) * .8 + r() * 6, hue = C[k % C.length];
        if (this.N.some((m, j) => j !== i && Math.hypot(m.x - x, m.y - y) < 84 * z0) || (Math.abs(y - n.y - n.r * 1.4) < 26 * z0 && Math.abs(x - n.x) < 90 * z0)) continue;
        const paint = { fill: on && hue !== n.a.ground ? hue : on ? PAPER : null, line: on ? n.a.id === 'crowds' ? PAPER : INK : this.paper.faint + '30', lw: 2.8 * z0, off: 2 };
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
    const P = blob(x, y, r, { seed: i + 3, shape: 'blob', n: 26 }); if (!small) { ctx.strokeStyle = !all && known(save, a.id) ? HOT : PAPER; ctx.lineWidth = 14 * k; ctx.stroke(P); } // cut out like a sticker, so it reads on any patch. From golden paper, if every room of it is known by heart
    print(ctx, P, { fill: a.ground, lw: 4.5 * k, off: 4 }); ctx.save(); ctx.clip(P); ctx.translate(x, y); ctx.scale(r / 100, r / 100); try { w.face ? w.face(ctx, t, w.pal) : critter(ctx, { x: 0, y: 0, r: 60, color: w.pal.hues?.[0], seed: i }, t); } catch (e) { if (!n.bad) { n.bad = true; console.error(e); } } ctx.restore(); if (a.id === 'dot') eye?.(ctx); ctx.strokeStyle = INK; ctx.lineWidth = 4.5 * k; ctx.stroke(P);
    if (small) return; text(ctx, a.name, x, n.y + n.r + 20 * k, 24 * k, { weight: 800, color: INK, outline: PAPER });
    for (const [c, q] of [[PAPER, 9], [0, 5.4]]) for (let j = 0; j < R0; j++) { const f = -TAU / 4 + (j - (R0 - 1) / 2) * .33, px = x + Math.cos(f) * (r + 13 * k), py = y + Math.sin(f) * (r + 13 * k); ctx.beginPath(); ctx.arc(px, py, q * k, 0, TAU); ctx.fillStyle = c || (!roomDone(a.id, j) ? PAPER : HUE[tier(save, a.id, j)]); ctx.fill(); if (!c) { ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * k; ctx.stroke(); } }
  },
  hit(p) { let b = -1, d = Infinity; this.N.forEach((n, i) => { const q = dist(p, n); if (q < Math.max(n.r * 1.25, 26 / g.s) && q < d) { d = q; b = i; } }); return b; },
  down(p) { if (this.leg?.b < 0) return; /* in the air */ this.key1 = false; this.idle = this.still = 0; const still = !this.leg, side = this.N[this.at].x + this.r * 2.3 > g.full.x + g.full.w ? -1 : 1, me = still ? { x: this.x + this.r * 1.16 * side, y: this.y - this.r * .55 } : this;
    if (this.gap > 0 && dist(p, this.hole) < Math.max(this.hole.r * 1.2, 24 / g.s)) return this.jump(); if (this.vine > 0 && dist(p, this.side) < Math.max(this.side.r * 1.4, 26 / g.s)) return this.aside(); if (still && petted(p)) return void meet(); if (still && dist(p, me) < Math.max(this.r * .5, 18 / g.s)) { this.lead = [this.at]; this.led = false; return; } // take it by the hand and lead it along the lines
    const i = this.hit(p); if (i >= 0) { this.cur = i; g.say(''); this.visit(i); } else g.say(''); },
  up() { const L = this.lead; this.lead = null; if (L && !this.led) this.poke(); },
  move(p) { const i = this.hit(p); if (this.lead) { const last = this.lead[this.lead.length - 1]; if (i >= 0 && i !== last && isOpen(ATLAS[i].id) && net.edges.some(([a, b]) => (a === last && b === i) || (b === last && a === i))) { this.led = true; this.lead.push(i); this.path.push(i); this.target = null; sound.pop(i % 6); } return; } if (i !== this.hov) { this.hov = i; if (i >= 0 && this.awake.has(ATLAS[i].id)) sound.note(i, .1, 0, .3); } $('c').style.cursor = i >= 0 ? 'pointer' : ''; },
  key(k) {
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; this.still = 0;
    if (D) { const was = this.key1, c = this.N[this.cur]; this.key1 = true; let b = -1, s = Infinity; this.N.forEach((n, i) => { const dx = n.x - c.x, dy = n.y - c.y, al = dx * D[0] + dy * D[1], off = Math.abs(dx * D[1]) + Math.abs(dy * D[0]); if (i !== this.cur && al > 4 && al + off * 2 < s) { s = al + off * 2; b = i; } }); if (b < 0 && !was) b = this.cur; if (b >= 0) { this.cur = b; sound.tick(); $('list').children[b]?.focus({ preventScroll: true }); } return true; }
    if (k === 'Enter' || k === ' ') { this.key1 = true; this.visit(this.cur); return true; }
  },
};
// Doing nothing is news too, once a second.
let beat = 0; function doze(m) { const s = Math.floor(m.still); if (s !== beat) { beat = s; if (s >= 40) tell('idle', { secs: s }); if (+$('day-n').textContent !== new Date().getDate()) badge(); /* midnight */ } }
