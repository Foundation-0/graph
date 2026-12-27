// The map is a graph. It starts as an ink drawing and floods with colour as worlds are finished.
import { g } from './game.js';
import { ATLAS, LINKS, worlds } from './worlds/index.js';
import { hero, critter } from './critter.js';
import { INK, PAPER, blob, boil, print, rope, smooth, squiggle, text } from './ink.js';
import { bfs } from './graph.js';
import { TAU, dist, lerp, ease, rng } from './util.js';
import { save, keep, worldDone, roomDone } from './save.js';
import { sound } from './sound.js';
import { wear } from './world.js';

const $ = id => document.getElementById(id), pal = { ground: '#fbf6ea', ink: INK, hues: ['#ff4f9a', '#3f6bff', '#ff5136', '#00b8a9', '#ffd400'] };
const ix = id => ATLAS.findIndex(a => a.id === id), net = { n: ATLAS.length, edges: LINKS.map(([a, b]) => [ix(a), ix(b)]) };
const progress = id => worlds[id]?.rooms?.filter((_, i) => roomDone(id, i)).length ?? 0;
export const isOpen = id => !!worlds[id] && (save.open || id === 'dot' || id === 'playground' || progress(id) > 0 || LINKS.some(([a, b]) => (a === id && progress(b) >= 2) || (b === id && progress(a) >= 2)));
export const allDone = () => ATLAS.every(a => a.id === 'playground' || worldDone(worlds[a.id] ?? {}));

export const map = {
  enter(at) {
    this.go = null; g.setPal(pal); $('maphud').hidden = false; wear(); this.at = ix(at ?? save.at); if (this.at < 0) this.at = 0; this.path = []; this.leg = null; this.step = 0; this.cur = this.at; this.flood = this.flood ?? {}; this.resize();
    const [x, y] = this.P(this.at); this.x = x; this.y = y; if (location.hash) history.replaceState(null, '', '#map');
    if (allDone() && !save.met) { save.met = true; keep(); g.after(1.6, () => g.scene === this && finale()); }
    else if (progress('dot') >= 2 && !ATLAS.some(a => a.id !== 'dot' && progress(a.id))) g.say('a map. dots and lines. you know what this is.');
  },
  leave() { $('maphud').hidden = true; },
  resize() { this.N = ATLAS.map(a => { const [u, v] = g.tall ? [a.at[1], a.at[0]] : a.at; const p = g.place(u * .97, v * .93 - .02); return { ...p, a, r: g.tall ? 47 : 45 }; }); if (this.at !== undefined && !this.leg) { this.x = this.N[this.at].x; this.y = this.N[this.at].y; } },
  P(i) { return [this.N[i].x, this.N[i].y]; },
  visit(i) {
    const n = this.N[i]; if (!isOpen(n.a.id)) { sound.no(); n.shake = .4; return; } if (i === this.at && !this.leg) return this.dive(i);
    const open = { n: net.n, edges: net.edges.filter(([a, b]) => isOpen(ATLAS[a].id) && isOpen(ATLAS[b].id)) }, from = this.leg ? this.leg.b : this.at, b = bfs(open, from); this.target = i; sound.pop(i % 6);
    if (b.dist[i] === Infinity) { this.path = []; this.leg = { a: from, b: i, f: 0, leap: 1 }; return; } const out = []; for (let v = i; v !== from; v = b.prev[v]) out.unshift(v); this.path = out;
  },
  dive(i) { const n = this.N[i], w = worlds[n.a.id]; if (!w) return; let k = w.rooms?.findIndex((_, j) => !roomDone(w.id, j)) ?? 0; if (k < 0) k = 0; g.iris(n.x, n.y, w.pal.ground, () => g.open(w.id, k)); },
  update(dt) {
    for (const n of this.N) { if (n.shake > 0) n.shake -= dt; const id = n.a.id, w = worlds[id], want = w?.rooms ? (worldDone(w) ? 1 : progress(id) / w.rooms.length * .55) : 0; this.flood[id] = (this.flood[id] ?? 0) + (want - (this.flood[id] ?? 0)) * Math.min(1, dt * 1.6); }
    if (!this.leg && this.path.length) { const b = this.path.shift(); this.leg = { a: this.at, b, f: 0 }; }
    if (this.leg) { const L = this.leg, a = this.N[L.a], b = this.N[L.b]; L.f = Math.min(1, L.f + dt * 780 / Math.max(80, dist(a, b))); this.x = lerp(a.x, b.x, L.f); this.y = lerp(a.y, b.y, L.f) - (L.leap ? Math.sin(L.f * Math.PI) * 160 : 0); this.step += dt * 16; if (L.f >= 1) { this.at = L.b; this.leg = null; sound.step(this.at); if (!this.path.length && this.target === this.at) { this.target = null; this.dive(this.at); } } }
  },
  draw(ctx, t) {
    const N = this.N, F = g.full; ctx.fillStyle = pal.ground; ctx.fillRect(F.x, F.y, F.w, F.h);
this.page(ctx, t);
    const on = new Set(); if (this.leg) on.add(this.leg.a + ',' + this.leg.b); this.path.forEach((b, k) => on.add((k ? this.path[k - 1] : this.leg?.b ?? this.at) + ',' + b));
    net.edges.forEach(([a, b], i) => { const p = N[a], q = N[b], open = isOpen(p.a.id) && isOpen(q.a.id), lit = on.has(a + ',' + b) || on.has(b + ',' + a), m = { x: (p.x + q.x) / 2 + (q.y - p.y) * .06 * (i % 2 ? 1 : -1), y: (p.y + q.y) / 2 + 10 }; if (open) rope(ctx, [p, m, q], { color: lit ? '#ff4f9a' : PAPER, w: lit ? 10 : 7, edge: 3.5, seed: i, amp: 1.6 }); else rope(ctx, [p, m, q], { color: '#15110d55', w: 3.5, edge: 0, line: null, dash: [2, 13], seed: i }); });
    N.forEach((n, i) => this.world(ctx, n, i, t));
    const n = N[this.at], on2 = !this.leg, r = 19; hero(ctx, this.x + (on2 ? n.r * .95 : 0), this.y - (on2 ? n.r * .72 : r * 1.6), r, t, { walking: !!this.leg, step: this.step, face: this.leg && N[this.leg.b].x < N[this.leg.a].x ? -1 : 1, mood: this.leg ? 'happy' : 'calm', look: g.pointer, gifts: g.gifts });
    if (this.key1) { const c = N[this.cur]; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.setLineDash([9, 9]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 15, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  },
  // The colouring book: every world owns a patch of paper, outlined and doodled in ink. Colour rises in it like water.
  page(ctx, t) {
    const amp = boil.amp; boil.amp *= .5;
    this.N.forEach((n, i) => {
      const f = this.flood[n.a.id] ?? 0, o = { shape: ['blob', 'cloud', 'flower', 'egg', 'petal'][i % 5], seed: i, amp: .006, n: 44, rot: Math.sin(t * .1 + i) * .12 }, C = worlds[n.a.id]?.pal?.hues ?? pal.hues;
      if (f > .02) { ctx.fillStyle = n.a.ground; ctx.fill(blob(n.x, n.y, 60 + 150 * ease.out(f), o)); }
      ctx.strokeStyle = f > .9 ? INK : '#15110d2e'; ctx.lineWidth = f > .9 ? 4 : 3; if (f <= .9) ctx.setLineDash([1, 11]); ctx.lineCap = 'round'; ctx.stroke(blob(n.x, n.y, 210, o)); ctx.setLineDash([]);
      const r = rng(i * 13 + 5); for (let k = 0; k < 11; k++) { // doodles
        const q = r() * TAU, d = 92 + r() * 96, x = n.x + Math.cos(q) * d, y = n.y + Math.sin(q) * d, z = 7 + r() * 13, kind = Math.floor(r() * 5), on = f > (k + 1) / 12.5, spin = t * (r() - .5) * .8 + r() * 6, hue = C[k % C.length];
        if (this.N.some((m, j) => j !== i && Math.hypot(m.x - x, m.y - y) < 84) || Math.abs(y - n.y - n.r - 18) < 26 && Math.abs(x - n.x) < 90) continue;
        const paint = { fill: on && hue !== n.a.ground ? hue : on ? PAPER : null, line: on ? n.a.id === 'crowds' ? PAPER : INK : '#15110d30', lw: 2.8, off: 2 };
        if (kind === 0) print(ctx, blob(x, y, z, { shape: 'star', seed: k, rot: spin, n: 30 }), paint); else if (kind === 1) print(ctx, blob(x, y, z * .8, { seed: k, n: 12 }), paint); else if (kind === 2) print(ctx, blob(x, y, z, { shape: 'flower', seed: k, rot: spin }), paint);
        else if (kind === 3) { ctx.strokeStyle = paint.fill ?? paint.line; ctx.lineWidth = on ? 7 : 3; ctx.lineCap = 'round'; ctx.stroke(smooth(squiggle(x, y, z * 4, { waves: 2.5, amp: 7, rot: spin * .3, phase: t * 2 }))); } else print(ctx, blob(x, y, z, { shape: 'tri', seed: k, rot: spin }), paint);
      }
    });
    boil.amp = amp;
  },
  world(ctx, n, i, t) {
    const { a } = n, w = worlds[a.id], open = isOpen(a.id), hov = open && g.pointer && dist(g.pointer, n) < n.r * 1.2, r = n.r * (hov ? 1.13 : 1) * (open && !progress(a.id) ? 1 + Math.sin(t * 3 + i) * .035 : 1), x = n.x + (n.shake > 0 ? Math.sin(n.shake * 60) * 9 * n.shake * 2 : 0);
    if (!open) { critter(ctx, { x, y: n.y, r: r * .72, color: '#e2d8c4', seed: i + 60, mood: 'sleep' }, t); return; }
    const P = blob(x, n.y, r, { seed: i + 3, shape: 'blob', n: 26 }); print(ctx, P, { fill: a.ground, lw: 4.5, off: 4 }); ctx.save(); ctx.clip(P); ctx.translate(x, n.y); ctx.scale(r / 100, r / 100); try { w.face ? w.face(ctx, t, w.pal) : critter(ctx, { x: 0, y: 0, r: 60, color: w.pal.hues?.[0], seed: i }, t); } catch (e) { if (!n.bad) { n.bad = true; console.error(e); } } ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke(P);
    const full = worldDone(w), dark = full && (a.id === 'crowds' || a.id === 'rivers'); text(ctx, a.name, x, n.y + r + 19, 24, { weight: 800, color: dark ? PAPER : INK, outline: full ? a.ground : pal.ground });
    const R = w.rooms?.length ?? 0; for (let k = 0; k < R; k++) { const q = -TAU / 4 + (k - (R - 1) / 2) * .33, px = x + Math.cos(q) * (r + 12), py = n.y + Math.sin(q) * (r + 12); ctx.beginPath(); ctx.arc(px, py, 5.4, 0, TAU); ctx.fillStyle = roomDone(a.id, k) ? INK : PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke(); }
  },
  hit(p) { let b = -1, d = Infinity; this.N.forEach((n, i) => { const q = dist(p, n); if (q < Math.max(n.r * 1.25, 26 / g.s) && q < d) { d = q; b = i; } }); return b; },
  down(p) { this.key1 = false; const i = this.hit(p); if (i >= 0) { this.cur = i; this.visit(i); } else if (g.say) g.say(''); },
  move(p) { const i = this.hit(p); if (i !== this.hov) { this.hov = i; if (i >= 0 && isOpen(ATLAS[i].id)) sound.note(i, .1, 0, .3); } document.getElementById('c').style.cursor = i >= 0 ? 'pointer' : ''; },
  key(k) {
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; this.key1 = true;
    if (D) { const c = this.N[this.cur]; let b = -1, s = Infinity; this.N.forEach((n, i) => { const dx = n.x - c.x, dy = n.y - c.y, al = dx * D[0] + dy * D[1], off = Math.abs(dx * D[1]) + Math.abs(dy * D[0]); if (i !== this.cur && al > 4 && al + off * 2 < s) { s = al + off * 2; b = i; } }); if (b >= 0) { this.cur = b; sound.tick(); g.say(isOpen(ATLAS[b].id) ? ATLAS[b].name : 'asleep. finish a neighbour first.'); } return true; }
    if (k === 'Enter' || k === ' ') { this.visit(this.cur); return true; }
  },
};
// When everything is coloured in: the map was a dot all along. And so was that map.
export function finale() {
  const born = g.t, N = map.N, R = Math.max(...N.map(n => Math.hypot(n.x, n.y))) + 90, home = N[ix('dot')], K = R / home.r; let over = false; $('maphud').hidden = true; sound.win(); g.say('');
  const lines = [[2, 'you coloured every dot.'], [7, 'the map was a graph.'], [12, 'every map is a dot in a bigger one.'], [18, 'so are you.']]; let k = 0;
  const pic = (c, t, depth) => { c.fillStyle = pal.ground; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.save(); c.clip(); N.forEach(n => { c.fillStyle = n.a.ground; c.beginPath(); c.arc(n.x, n.y, 165, 0, TAU); c.fill(); }); c.restore(); c.strokeStyle = INK; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); net.edges.forEach(([a, b]) => { c.moveTo(N[a].x, N[a].y); c.lineTo(N[b].x, N[b].y); }); c.stroke();
    N.forEach(n => { c.save(); c.translate(n.x, n.y); c.beginPath(); c.arc(0, 0, n.r, 0, TAU); c.fillStyle = n.a.ground; c.fill(); c.lineWidth = R / 110; c.stroke(); if (n === home && depth) { c.save(); c.scale(1 / K, 1 / K); pic(c, t, depth - 1); c.restore(); } else if (depth) { c.save(); c.scale(n.r / 100, n.r / 100); try { worlds[n.a.id]?.face?.(c, t, worlds[n.a.id].pal); } catch { /* fine */ } c.restore(); } c.restore(); }); c.strokeStyle = INK; c.lineWidth = K * R / 110; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); };
  const end = () => { if (over || g.t - born < 3) return; over = true; $('b-next').hidden = true; g.go(map); };
  g.layer = {
    draw(c, t) { const q = t - born; while (k < lines.length && q > lines[k][0]) g.say(lines[k++][1]); if (q > 21 && $('b-next').hidden) { $('b-next').hidden = false; import('./world.js').then(m => { m.world.next = end; }); }
      const z = Math.max(0, q - 1.5) / 6, f = z % 1; // one full zoom every six seconds
      const F = g.full; c.fillStyle = z < 1 ? pal.ground : home.a.ground; c.fillRect(F.x, F.y, F.w, F.h); const s = K ** -f, px = home.x * (1 - s) / (1 - 1 / K), py = home.y * (1 - s) / (1 - 1 / K); c.save(); c.translate(px, py); c.scale(K * s, K * s); c.translate(-home.x, -home.y); // camera slides from home's inside to the whole
      pic(c, t, 2); c.restore(); },
    up() { if (g.t - born > 21) end(); }, down() {}, move() {}, close: end, key(k2) { if (['Enter', 'Escape', ' '].includes(k2)) { end(); return true; } },
  };
}
