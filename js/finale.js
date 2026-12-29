// When everything is coloured in, the camera steps back. The map is what the very first dot sees in its eye,
// and that dot lives on a map, which is what the very first dot sees in its eye. At the end: one dot, all alone. We know what to do.
import { g } from './game.js';
import { ATLAS, LINKS, worlds } from './worlds/index.js';
import { map, ix } from './map.js';
import { critter, hero, traits } from './critter.js';
import { INK, PAPER, blob } from './ink.js';
import { bfs } from './graph.js';
import { TAU, clamp, ease } from './util.js';
import { sound } from './sound.js';
import { world } from './world.js';
import { tell } from './feats.js';

const $ = id => document.getElementById(id), SEED = 177, T = traits(SEED), PINK = '#ff4f9a', BIG = 52, WAVE = 4, ZOOM = 17, LOOPS = 2;
// The part of a dot of radius r at x, y in which the map is reflected.
const pupil = (x, y, r) => ({ x, y: y + r * T.y, r: r * T.size * 1.55 * .84 });
const LINES = [[.5, 'you coloured every dot.'], [WAVE + 2, 'the map was a graph.'], [WAVE + 8, 'every map is a dot in a bigger one.'], [WAVE + ZOOM - 1.5, 'a dot. all alone.']];

export const finale = {
  enter() {
    tell('finale');
    this.t = 0; this.z = 0; this.k = 0; this.beat = 0; this.S = null; this.pulled = 0; this.hurry = 1; this.steps = 0; map.at = Math.max(0, map.at ?? 0); map.leg = null; map.resize(); this.resize();
    g.setPal({ ground: '#fbf6ea', ink: INK, hues: worlds.dot.pal.hues }); const D = bfs({ n: ATLAS.length, edges: LINKS.map(([a, b]) => [ix(a), ix(b)]) }, map.at).dist; this.late = D.map(d => .5 + d * .42); this.hopped = new Set(); world.next = null;
  },
  leave() { map.N.forEach(n => { n.hop = 0; }); this.S = null; },
  resize() {
    if (!g.scene || g.scene !== this) { if (!map.N) return; } map.resize(); const F = g.full; this.c = { x: F.x + F.w / 2, y: F.y + F.h / 2 }; this.R = Math.hypot(F.w, F.h) / 2 * 1.03;
    const h = map.N[ix('dot')], p = pupil(h.x, h.y, h.r * .62); this.inner = { x: p.x - this.c.x, y: p.y - this.c.y, r: p.r }; const q = pupil(0, 0, BIG); this.last = { x: q.x - this.c.x, y: q.y - this.c.y, r: q.r }; // where each picture sits in the next, seen from the middle of the screen
  },
  // ── time
  update(dt) {
    dt *= this.hurry; const was = this.t; this.t += dt; const q = this.t; while (this.k < LINES.length && q > LINES[this.k][0]) g.say(LINES[this.k++][1]);
    if (q < WAVE + 2) map.N.forEach((n, i) => { const f = q - this.late[i]; if (f > 0 && !this.hopped.has(i)) { this.hopped.add(i); sound.note(this.hopped.size - 1, .22, 0, .9); g.sparks(n.x, n.y, 9, [n.a.ground, ...(worlds[n.a.id]?.pal.hues ?? [])]); } n.hop = f > 0 ? Math.abs(Math.sin(f * 6)) * n.r * .55 * Math.exp(-f * 1.1) : 0; });
    const z = clamp((q - WAVE) / ZOOM); this.z = g.calm ? [0, .16, .34, .5, .67, .84, 1][Math.floor(z * 6.01)] : z < .12 ? z * z / .24 / .88 : z > .88 ? 1 - (1 - z) ** 2 / .24 / .88 : (z - .06) / .88; // in calm mode: stills instead of a flight
    if (z > 0 && z < 1 && (this.beat += dt) > .26) { this.beat = 0; this.steps++; for (let o = 0; o < 4; o++) { const p = ((this.steps + o * 5) % 20) / 20; sound.note(Math.round(p * 20) - 3, .13 * Math.sin(p * Math.PI) ** 2, 0, .8); } } // a scale that climbs for ever and never gets higher
    if (z >= 1 && !this.S) this.alone(); if (this.S && !this.pulled && q > WAVE + ZOOM + 1.2 && !g.ghostly && !this.S.press?.moved) g.ghost(this.pull());
    if (was < 3 && q >= 3) world.next = null;
  },
  pull() { const n = this.S.nodes[0]; return [{ from: n, to: () => ({ x: n.x + 210, y: n.y + (g.tall ? 160 : -60) }) }]; },
  alone() { // room one of world one, again
    g.setPal(worlds.dot.pal); const S = this.S = g.newStage({ link: true, birth: true, unlink: false, physics: { spring: 14, len: 170, repel: 700000, centre: 1.2, damp: 5 } }); this.one = S.node({ x: 0, y: 0, r: BIG, color: PINK, seed: SEED, shape: 'dot', mood: 'sad' });
    S.on.born = n => { g.ghost(null); n.mood = 'happy'; if (this.pulled++) { n.r = 20 + Math.random() * 14; n.color = this.hue(S.nodes.length); return; } this.you = n; n.r = 40; this.one.mood = 'love'; g.say(''); this.crowd(); };
    S.on.drawNode = (c, n) => { if (n !== this.you) return; hero(c, n.x, n.y - n.hop, n.r * .9, g.t, { mood: 'happy', look: this.one, gifts: g.gifts, squash: n.squash, hop: 0 }); return true; };
  },
  hue: i => { const w = Object.values(worlds)[i % ATLAS.length]; return w.pal.hues?.[i % 4] ?? PINK; },
  async crowd() { // one line is enough. everybody comes
    const S = this.S, many = g.tall ? 34 : 40; g.sparks(0, 0, 40); sound.win(); await g.wait(1.3); g.say('never was.'); Object.assign(S.phys, { len: 125, repel: 2600000, centre: g.tall ? 1 : .8 });
    for (let i = 0; i < many; i++) {
      const L = S.nodes, p = L[Math.floor(Math.random() ** 1.6 * L.length)], a = Math.random() * TAU, n = S.node({ x: p.x + Math.cos(a) * 30, y: p.y + Math.sin(a) * 30, r: 15 + Math.random() * 13, color: this.hue(i * 3 + 1), mood: Math.random() < .25 ? 'love' : 'happy' }); n.pop = 0;
      const e = S.edge(p, n); e.rest = 125; e.grow = 0; g.tween(e, { grow: 1 }, .25); S.pluck(e, 1, true); sound.note(i % 15, .16, 0, .5); S.boop(p, .6); if (i % 4 === 3) { const z = L[Math.floor(Math.random() * (L.length - 1))]; if (z !== n && !S.linked(z, n)) S.edge(z, n, { rest: 160 }); }
      await g.wait(Math.max(.05, .28 - i * .012));
    }
    S.cheer(); g.party(); sound.chord([0, 4, 7, 9, 12, 14], .1); world.next = () => this.out(); $('b-next').hidden = false;
  },
  out() { if (g.veil) return; g.toMap('dot'); },
  // ── picture
  draw(ctx, t) {
    const F = g.full;
    if (this.S) { worlds.dot.backdrop(ctx, F, t, worlds.dot.pal); this.S.draw(ctx); const n = this.one, k = 1 + n.squash; if (n.mood === 'sad' && (t * .9 + T.phase) % 4.3 > .13) { const p = pupil(n.x, n.y - n.hop, n.r); this.disc(ctx, t, { ...p, r: p.r * Math.min(k, 2 - k) }, 0); } return; }
    if (!this.z) { ctx.fillStyle = '#fbf6ea'; ctx.fillRect(F.x, F.y, F.w, F.h); map.sheet(ctx, t, { all: true }); map.me(ctx, t); return; }
    // distance is counted in logarithms, so the flight feels steady
    const K = this.R / this.inner.r, Kl = this.R / this.last.r, a = Math.log(K), whole = a * LOOPS + Math.log(Kl), q = this.z * whole, j = Math.min(LOOPS, Math.floor(q / a)), end = j === LOOPS, f = q - j * a, I = end ? this.last : this.inner, k = end ? Kl : K, s = k / Math.exp(f), x = I.x / (1 - 1 / k), y = I.y / (1 - 1 / k);
    ctx.save(); ctx.translate(this.c.x + x * (1 - s), this.c.y + y * (1 - s)); ctx.scale(s, s); ctx.translate(-this.c.x, -this.c.y); // the one point that never moves is x, y
    if (end) { ctx.fillStyle = worlds.dot.pal.ground; ctx.fillRect(F.x, F.y, F.w, F.h); worlds.dot.backdrop(ctx, F, t, worlds.dot.pal); this.dot(ctx, t, 0, 0, BIG, j, 'sad'); } else { ctx.fillStyle = '#fbf6ea'; ctx.fillRect(F.x, F.y, F.w, F.h); this.sheet(ctx, t, s, j); } ctx.restore();
  },
  // Picture number j: a map, with picture j - 1 in its first dot's eye. Number -1 is the map we came from.
  sheet(ctx, t, s, j) { const h = map.N[ix('dot')]; map.sheet(ctx, t, { all: true, small: s < .16, eye: c => this.dot(c, t, h.x, h.y, h.r * .62, j) }); if (j < 0) map.me(ctx, t); },
  dot(ctx, t, x, y, r, j, mood = 'calm') { critter(ctx, { x, y, r, color: PINK, seed: SEED, shape: 'dot', mood }, t, { look: { x, y } }); this.disc(ctx, t, pupil(x, y, r), j); },
  disc(ctx, t, p, j) {
    const s = p.r / this.R, M = ctx.getTransform(), px = p.r * Math.hypot(M.a, M.b); ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, p.r / .84, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = p.r * .2; ctx.stroke(); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); if (px < 5) { ctx.fillStyle = INK; ctx.fill(); ctx.restore(); return; }
    ctx.save(); ctx.clip(); ctx.fillStyle = '#fbf6ea'; ctx.fill(); ctx.translate(p.x, p.y); ctx.scale(s, s); ctx.translate(-this.c.x, -this.c.y); this.sheet(ctx, t, px / this.R / g.s, j - 1); ctx.restore(); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = p.r * .09; ctx.stroke(); ctx.restore();
  },
  // ── hands. Holding on hurries the flight; Escape leaves at any time.
  down(p) { if (this.S) this.S.down(p); else this.hurry = 3; }, move(p) { this.S?.move(p); }, up(p) { this.hurry = 1; this.S?.up(p); },
  key(k) { if (k === 'Escape') { this.out(); return true; } if (k !== 'Enter' && k !== ' ') return this.S?.key(k); if (!this.S) return true; if (!$('b-next').hidden) this.out(); else if (!this.pulled) { const [{ from, to }] = this.pull(), q = to(); this.S.press = { n: from, moved: true }; this.S.up(q); } return true; },
};
