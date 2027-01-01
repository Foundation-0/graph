// The garden, cut open from the side: flowers above, and below them the roots, which are questions somebody has asked (js/garden/index.js).
// Stand on something you have solved and the ground comes closer: now it asks what you want to know. Nobody is sent anywhere, and nothing here is locked for long.
import { g } from '../game.js';
import { map, isOpen } from '../map.js';
import { worlds } from '../worlds/index.js';
import { hero, critter } from '../critter.js';
import { INK, PAPER, blob, boil, eye, print, rope, smooth, squiggle, text } from '../ink.js';
import { TAU, clamp, dist, ease, hash, lerp } from '../util.js';
import { save, keep, url } from '../save.js';
import { meet, petted, stands } from '../company/meet.js';
import { sound } from '../sound.js';
import { wear } from '../world.js';
import { tell } from '../feats.js';
import { badge } from '../home/badge.js';
import { TRAIL } from '../wardrobe.js';
import { ASKS, PLOT, asked, asks, isGarden, kind, known, part, solved, trail, wonder } from './index.js';
import { hills, soil } from './ground.js';

const $ = id => document.getElementById(id), pal = { ground: '#d9f0ea', ink: INK, hues: ['#ffd400', '#ff5fa2', '#3b49df', '#ff7a3d', '#00a38f'] }, ROOT = '#ffe9c4', HOT = '#ffd400';
const PIN = '<svg viewBox="0 0 40 40"><path d="M8 28 18 10 32 16 26 31Z"/><circle cx="8" cy="28" r="5"/><circle cx="18" cy="10" r="5"/><circle cx="32" cy="16" r="5"/><circle cx="26" cy="31" r="5"/></svg>', AGAIN = '<svg viewBox="0 0 40 40"><path d="M31 14A13 13 0 1 0 33 23"/><path d="M33 6v9h-9"/></svg>';
const world = id => worlds[part(id)[0]], here = id => !!PLOT[id] && !!world(id), offered = id => asks(id).filter(e => isGarden(part(e.to)[0]) ? here(e.to) : isOpen(part(e.to)[0])); // a question that leads to the map waits until that place is open there
export const plots = () => Object.keys(PLOT).filter(here);

export const garden = {
  live: true, at: null, // live: a sticker may come and sit here
  enter(at, { side = false, won = false } = {}) {
    g.setPal(pal); sound.scale = [0, 2, 4, 7, 9]; sound.root = 50; wear(); $('maphud').hidden = false; $('b-out').hidden = false; $('b-key').hidden = $('b-day').hidden = $('b-end').hidden = true; badge(); this.leaving = false; /* somebody may have gone elsewhere on the way out */ if (!save.sown) { save.sown = true; keep(); }
    this.at = here(at) ? at : here(this.at) ? this.at : plots()[0]; this.cur = this.at; this.key1 = false; this.path = []; this.leg = null; this.target = null; this.near = null; this.tale = null; this.step = 0; this.idle = 0; this.still = 0; this.prints = []; this.pokes = 0; this.touched = false; this.squash = 0; this.shake = null; this.openness ??= {}; this.slide = side && map.N ? 0 : 1; this.resize(); this.cam = this.whole(); this.goal = null; this.list(); url('#garden'); tell('map', { map: 'garden', hour: new Date().getHours() });
    if (!this.at) return; const n = this.N[this.at]; this.x = n.fx; this.y = n.fy;
    if (side) { this.x = g.full.x - 70; this.y = this.grass(this.x); g.tween(this, { slide: 1 }, g.calm ? .01 : 1.3); this.leg = this.stroll([{ x: this.x, y: this.y }, { x: n.fx, y: n.fy }], this.at); g.after(1.5, () => { if (!this.touched) g.say(this.fresh() ? 'the map goes on. here is a garden.' : ''); }); if (this.fresh()) g.after(4.6, () => { if (!this.touched && !g.veil) { g.say('touch a flower.'); this.point(); } }); return; }
    if (won && kind(this.at) === 'seed' && trail(this.at).length) this.recall(this.at); else if (solved(this.at)) this.lean(this.at); else if (this.fresh()) g.say('touch a flower.');
  },
  leave() { this.hush(); $('maphud').hidden = true; $('b-out').hidden = true; $('b-key').hidden = false; $('c').style.cursor = ''; },
  fresh: () => !plots().some(solved),
  out() { if (this.leaving || g.veil) return; this.leaving = true; this.hush(); g.ghost(null); g.say(''); this.near = null; this.goal = this.whole(); sound.whoosh(.4); if (!map.N) { this.leaving = false; return g.iris(0, 0, map.paper.ground, () => g.go(map, 'dot')); } map.repaper(); g.setPal(pal); g.tween(this, { slide: 0 }, g.calm ? .01 : 1.1).then(() => { if (g.going) return; this.leaving = false; g.go(map, null, { beside: true }); }); },
  // ── where things are
  grass(x) { const F = g.full; return this.G + Math.sin((x - F.x) / F.w * 9) * this.R * .16 + Math.sin((x - F.x) / F.w * 23 + 2) * this.R * .06; },
  resize() {
    const F = g.full, px = 1 / g.s, tall = F.h > F.w * 1.05, R = this.R = Math.min(F.w * .06, F.h * .078), top = F.y + 66 * px + R * 1.75, foot = F.y + F.h - 104 * px - R * .7; this.G = F.y + F.h * (tall ? .4 : .47); this.N = {}; this.wide = { ...F, w: tall ? F.w * clamp(plots().filter(id => kind(id) === 'flower').length * .32, 1, 2.3) : F.w }; // on a phone there is more garden than screen: drag it
    for (const id of plots()) { const q = PLOT[id], x = lerp(F.x + R * 1.5, F.x + this.wide.w - R * 1.5, q.x), k = kind(id), y = k === 'flower' ? lerp(this.G - R * 1.6, top, q.up) : lerp(this.G + R * 1.7, foot, q.down), r = R * (k === 'flower' ? .82 : k === 'seed' ? .84 : .74); this.N[id] = { id, x, y, r, kind: k, fx: k === 'flower' ? x + R * .55 : x + r * 1.05, fy: k === 'flower' ? this.grass(x + R * .55) : y + r * .1, seed: Object.keys(PLOT).indexOf(id) + 3 }; }
    this.cam = this.near ? this.fit(this.near) : this.whole(); this.goal = null; if (this.at && !this.leg) { const n = this.N[this.at]; this.x = n.fx; this.y = n.fy; } this.place();
  },
  whole(x = this.x) { const F = g.full; return { x: clamp(x ?? 0, F.x + F.w / 2, F.x + this.wide.w - F.w / 2), y: F.y + F.h / 2, k: 1 }; }, // as much as fits, round whoever stands there
  look(id) { this.goal = this.whole(this.N[id].x); },
  seen(n) { const p = this.put(n, this.goal ?? this.cam); return Math.abs(p.x - g.full.x - g.full.w / 2) < g.full.w * .46; },
  fit(id, more) { // near enough to read, far enough to see where the questions lead
    const F = g.full, tall = F.h > F.w * 1.05, L = [id, ...more ?? offered(id).filter(e => here(e.to)).map(e => e.to)].map(i => this.N[i]), xs = L.map(n => n.x), ys = L.map(n => n.y), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], k = clamp(Math.min(F.w * .6 / (x1 - x0 + this.R), F.h * .44 / (y1 - y0 + this.R)), 1, tall ? 2.3 : 1.75);
    const half = F.w / 2 / k, m = this.N[id]; return { k, x: clamp(clamp((x0 + x1) / 2, m.x - half + this.R * 1.8, m.x + half - this.R * 1.8), F.x + half, F.x + this.wide.w - half), y: clamp((y0 + y1) / 2 + F.h * .02 / k, F.y + F.h / 2 / k, F.y + F.h - F.h / 2 / k) };
  },
  put(p, c = this.cam) { const F = g.full; return { x: (p.x - c.x) * c.k + F.x + F.w / 2, y: (p.y - c.y) * c.k + F.y + F.h / 2 }; },
  pick(p, c = this.cam) { const F = g.full; return { x: (p.x - F.x - F.w / 2) / c.k + c.x, y: (p.y - F.y - F.h / 2) / c.k + c.y }; },
  hit(p, c = this.cam) { const q = this.pick(p, c), k = c.k; let b = null, d = Infinity; for (const n of Object.values(this.N)) { const s = Math.min(dist(q, n), n.kind === 'flower' ? dist(q, { x: n.x, y: this.G }) : 1e9); if (s < Math.max(n.r * 1.3, 25 / g.s / k) && s < d) { d = s; b = n.id; } } return b; },
  // A root from a to b: never quite straight.
  root(a, b) { const A = this.N[a], B = this.N[b], p = A.kind === 'flower' ? { x: A.x, y: this.G } : A, q = B.kind === 'flower' ? { x: B.x, y: this.G } : B, L = dist(p, q) || 1, nx = -(q.y - p.y) / L, ny = (q.x - p.x) / L, w = hash(A.seed, B.seed) * L * .12; return Array.from({ length: 9 }, (_, i) => { const f = i / 8, s = Math.sin(f * Math.PI) * w + Math.sin(f * 9 + A.seed) * this.R * .1 * Math.sin(f * Math.PI); return { x: lerp(p.x, q.x, f) + nx * s, y: lerp(p.y, q.y, f) + ny * s }; }); },
  // Where one can walk: along roots that somebody may ask about by now, and over the grass.
  lines() { const L = ASKS.filter(e => here(e.from) && here(e.to) && (solved(e.from) || asked(e))).map(e => [e.from, e.to]), F = plots().filter(id => kind(id) === 'flower').sort((a, b) => this.N[a].x - this.N[b].x); for (let i = 1; i < F.length; i++) L.push([F[i - 1], F[i], true]); return L; },
  route(a, b) { const from = new Map([[a, null]]), Q = [a], L = this.lines(); for (const v of Q) { if (v === b) break; for (const e of L) for (const [p, q] of [[e[0], e[1]], [e[1], e[0]]]) if (p === v && !from.has(q)) { from.set(q, [p, e]); Q.push(q); } } if (!from.has(b)) return null; const out = []; for (let v = b; from.get(v); v = from.get(v)[0]) out.unshift([from.get(v)[0], v, from.get(v)[1]]); return out; },
  stroll(P, to) { return { P, to, f: 0, len: P.reduce((s, p, i) => i ? s + dist(p, P[i - 1]) : 0, 0) || 1 }; },
  legTo([a, b, e]) { const A = this.N[a], B = this.N[b]; if (e[2]) return this.stroll(Array.from({ length: 9 }, (_, i) => { const x = lerp(A.fx, B.fx, i / 8); return { x, y: this.grass(x) }; }), b); const P = this.root(e[0], e[1]); if (e[0] !== a) P.reverse(); return this.stroll([{ x: this.x, y: this.y }, ...P.slice(1, -1), { x: B.fx, y: B.fy }], b); },
  // ── going there
  visit(id, e) { // e: the question that leads there
    this.idle = 0; g.ghost(null); if (!known(id)) { sound.no(); this.shake = { id, t: .4 }; g.say(kind(id) === 'seed' ? 'fast asleep. something up there grows from it.' : 'nobody has asked about that yet.'); return; }
    if (id === this.at && !this.leg) return this.near === id || !solved(id) ? this.dive(id) : this.lean(id);
    this.away(); g.say(e ? e.ask : ''); this.target = id; const way = this.route(this.leg ? this.leg.to : this.at, id); this.path = way ?? []; if (!way) { const n = this.N[id]; this.leg = { ...this.stroll([{ x: this.x, y: this.y }, { x: n.fx, y: n.fy }], id), leap: 1 }; } sound.pop(3);
  },
  dive(id) { const n = this.put(this.N[id]), [w, i] = part(id); this.hush(); g.iris(n.x, n.y, worlds[w].pal.ground, () => g.open(w, i)); },
  ask(e) { // the best thing one can do in here
    if (g.veil || this.leg) return; const { drop } = wonder(e); if (drop) { sound.drop(2); const p = this.put(this.N[e.from]); g.sparks(p.x, p.y, 12, [INK, HOT]); tell('ask', { from: e.from, to: e.to }); }
    if (here(e.to)) return this.visit(e.to, e); const [w, i] = part(e.to); this.hush(); g.iris(0, 0, worlds[w].pal.ground, () => g.open(w, i));
  },
  poke() { this.squash = 1; sound.boing(); this.pokes++; if (this.pokes === 3) g.say('that tickles.'); if (this.pokes === 7) g.say('stop it.'); tell('poke', { n: this.pokes }); },
  next() { const L = plots().filter(id => known(id) && !solved(id)); return L.sort((a, b) => dist(this.N[a], this) - dist(this.N[b], this))[0] ?? null; },
  point() { const id = this.next(); if (!id) return; if (!this.seen(this.N[id])) this.look(id); g.ghost([{ from: () => this.put(this.N[id]) }]); },
  // ── closer, and the questions
  lean(id) { this.tale = null; this.near = id; this.goal = this.fit(id); this.path = []; const L = offered(id), first = !save.dug.length; g.say(!L.length ? 'nothing more to ask here. for now.' : kind(id) === 'seed' ? 'what else grows from this?' : first ? 'what do you want to know?' : L.every(asked) ? 'you have asked all of it. ask again, if you like.' : 'and what do you want to know now?'); this.offer(L); sound.whoosh(.2); },
  away() { if (!this.near && !this.tale) return; this.near = this.tale = null; this.goal = this.whole(); this.hush(); g.say(''); },
  hush() { const el = $('asks'); el.hidden = true; el.replaceChildren(); },
  offer(L) {
    const el = $('asks'), id = this.near; el.replaceChildren(...L.map((e, i) => { const b = document.createElement('button'), far = !here(e.to); b.className = 'ask' + (far ? ' far' : '') + (asked(e) ? ' been' : ''); b.dataset.to = e.to; if (far) b.innerHTML = PIN; b.append(e.ask); b.style.setProperty('--k', i); b.onclick = () => { if (this.near === id) { sound.unlock(); this.ask(e); } }; b.onpointerenter = () => { this.hot = e; sound.note(i * 2 + 3, .1, 0, .3); }; b.onpointerleave = () => { this.hot = null; }; b.onfocus = () => { this.hot = e; }; b.onblur = () => { this.hot = null; }; return b; }), (() => { const b = document.createElement('button'); b.className = 'b replay'; b.innerHTML = AGAIN; b.setAttribute('aria-label', 'Play this room again'); b.style.setProperty('--k', L.length); b.onclick = () => { if (this.near === id && !this.leg && !g.veil) { sound.unlock(); this.dive(id); } }; return b; })());
    el.hidden = false; this.grow = 0; this.place(); L.forEach((_, i) => g.after(.35 + i * .12, () => sound.pluck(i * 2 + 2, .2)));
  },
  place() { // every question sits as close as it can to the thing it leads to, and on top of nothing that matters now
    const el = $('asks'); if (el.hidden || !this.near) return; const goals = new Set([...el.querySelectorAll('.ask')].map(b => b.dataset.to)), c = this.goal ?? this.cam, W = innerWidth, H = innerHeight, me = this.N[this.near], low = H - Math.max(92, $('foot').offsetHeight * .92), box = (n, f = 2) => ({ ...g.pixel(this.put(n, c)), w: n.r * c.k * g.s * f, h: n.r * c.k * g.s * f });
    const m = box(me, 2.3), side = m.x - m.w / 2 - 66 > 0 ? -1 : 1, again = { x: m.x + side * (m.w / 2 + 34), y: m.y - m.h * .22, w: 58, h: 58 }, taken = [m, again, ...Object.values(this.N).filter(n => n !== me && known(n.id)).map(n => ({ ...box(n), dull: !goals.has(n.id) }))], rep = el.querySelector('.replay'); rep.style.left = `${again.x}px`; rep.style.top = `${again.y}px`;
    if (me.kind !== 'flower') taken.push({ x: m.x + m.w * .7, y: m.y, w: m.w * .7, h: m.h * .9 }); // whoever stands there
    const over = (a, b) => Math.max(0, (a.w + b.w) / 2 + 7 - Math.abs(a.x - b.x)) * Math.max(0, (a.h + b.h) / 2 + 7 - Math.abs(a.y - b.y));
    this.tails = [...el.querySelectorAll('.ask')].map(b => { const n = this.N[b.dataset.to]; return { b, to: b.dataset.to, w: b.offsetWidth, h: b.offsetHeight, end: n ? (q => ({ ...q, x: clamp(q.x, 0, W) }))(box(n)) : { x: 0, y: m.y - 40, w: 0, h: 0 } }; }).sort((a, b) => b.end.y - a.end.y); // from the bottom up: it is tightest there
    for (const o of this.tails) { let best = Infinity; const x0 = o.w / 2 + 8, x1 = W - x0, y0 = 70 + o.h / 2, y1 = low - o.h / 2, e = o.end;
      for (let i = 0; i <= 30; i++) for (let j = 0; j <= 48; j++) { const t = { x: lerp(x0, x1, i / 30), y: lerp(y0, y1, j / 48), w: o.w, h: o.h }, dx = Math.max(0, Math.abs(t.x - e.x) - (o.w + e.w) / 2), dy = Math.max(0, Math.abs(t.y - e.y) - (o.h + e.h) / 2), v = Math.hypot(dx, dy) + Math.abs(t.y - e.y) * .3 + taken.reduce((s, b) => { const q = over(t, b); return q ? s + (b.dull ? 120 + q * .1 : 2000 + q * 5) : s; }, 0); if (v < best) { best = v; o.x = t.x; o.y = t.y; } }
      taken.push(o); o.b.style.left = `${o.x}px`; o.b.style.top = `${o.y}px`; }
  },
  // At the bottom. Now everything that was asked on the way down is answered on the way up.
  async recall(id) {
    const way = trail(id), mine = this.tale = { lit: [] }, on = () => this.tale === mine && g.scene === this, [w, i] = part(id); this.near = null; this.cam = this.goal = this.fit(id, way.map(e => e.from)); this.cam = { ...this.cam }; await g.wait(.7); if (!on()) return; mine.top = id; this.bump(id); g.say(worlds[w].truths?.[i] ?? ''); sound.note(0, .3, 0, 1.2); await g.wait(3.2);
    for (const [k, e] of way.entries()) { if (!on()) return; mine.lit.push(e); mine.t = g.t; mine.top = e.from; sound.note(k * 2 + 2, .28, 0, 1.2); sound.pluck(k * 2 + 2, .25, .1); g.after(.5, () => on() && this.bump(e.from)); g.say(e.because); await g.wait(3.6); }
    if (!on()) return; const p = this.put(this.N[way.at(-1).from]); sound.chord([0, 2, 4, 7], .08); g.sparks(p.x, p.y, 26); await g.wait(1); if (on()) this.lean(id);
  },
  bump(id) { this.N[id].sq = 1; },
  list() { const L = plots().filter(known); $('list').replaceChildren(...L.map(id => { const b = document.createElement('button'), [w, i] = part(id); b.textContent = `${worlds[w].name}, ${kind(id) === 'flower' ? 'a flower' : `room ${i + 1}`}${solved(id) ? ', solved' : ''}`; b.onfocus = () => { this.cur = id; this.key1 = true; this.idle = 0; }; b.onclick = () => { if (!g.veil && g.scene === this) { sound.unlock(); this.visit(id); } }; return b; })); },
  // ── time
  update(dt) {
    this.idle += dt; this.still += dt; if (this.shake && (this.shake.t -= dt) <= 0) this.shake = null; if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 1.6); this.grow = Math.min(1, (this.grow ?? 0) + dt * 1.5); for (const n of Object.values(this.N)) if (n.sq > 0) n.sq = Math.max(0, n.sq - dt * 1.8);
    for (const id of plots()) { const was = this.openness[id] ?? 0; this.openness[id] = was + ((solved(id) ? 1 : 0) - was) * Math.min(1, dt * 2.2); }
    if (this.goal && !this.pan) { const f = 1 - Math.exp(-dt * 5), c = this.cam, o = this.goal; for (const k of ['x', 'y', 'k']) c[k] += (o[k] - c[k]) * f; if (Math.abs(c.k - o.k) < .003 && dist(c, o) < .6) { this.cam = { ...o }; this.goal = null; } }
    if (this.leg && !this.near && !this.tale && !this.held && this.wide.w > g.full.w) { // whoever is dragging decides what is seen
      this.goal = null; const o = this.whole(), c = this.cam, f = 1 - Math.exp(-dt * 4); for (const k of ['x', 'y', 'k']) c[k] += (o[k] - c[k]) * f; }
    if (this.idle > 6 && !this.leg && !this.near && !this.tale && !g.ghostly && this.slide === 1) { this.point(); this.idle = 0; }
    if (!this.leg && this.path.length) this.leg = this.legTo(this.path.shift());
    if (this.leg) {
      const L = this.leg; L.f = Math.min(1, L.f + dt * (L.leap ? 900 : 640) / Math.max(90, L.len)); this.step += dt * 16; const q = L.f * (L.P.length - 1), i = Math.min(L.P.length - 2, Math.floor(q)), a = L.P[i], b = L.P[i + 1], x = lerp(a.x, b.x, q - i), y = lerp(a.y, b.y, q - i); if (Math.abs(x - this.x) > .3) this.face = x < this.x ? -1 : 1; this.x = x; this.y = y; const e = this.prints.at(-1); if (!e || dist(e, this) > this.R * .4) this.prints.push({ x, y, k: e ? e.k + 1 : 0, t: g.t, dir: this.face });
      if (L.f >= 1) { this.at = L.to; this.leg = null; sound.step(this.step | 0); if (!this.path.length && this.target === this.at) { this.target = null; solved(this.at) ? this.lean(this.at) : this.dive(this.at); } }
    }
    this.prints = this.prints.filter(e => g.t - e.t < 9);
  },
  // ── picture
  draw(ctx, t) {
    const F = g.full, s = this.slide; if (s < 1) { const X = F.w * (1 - ease.inOut(s)); ctx.save(); ctx.translate(X - F.w, 0); ctx.fillStyle = map.paper.ground; ctx.fillRect(F.x, F.y, F.w, F.h); ctx.save(); ctx.beginPath(); ctx.rect(F.x, F.y, F.w, F.h); ctx.clip(); map.sheet(ctx, t); ctx.restore(); ctx.translate(F.w, 0); ctx.save(); ctx.beginPath(); ctx.rect(F.x, F.y, F.w, F.h); ctx.clip(); this.scene(ctx, t); this.me(ctx, t); ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(F.x, F.y); ctx.lineTo(F.x, F.y + F.h); ctx.stroke(); ctx.restore(); return; }
    this.goal || this.tale || this.shake || this.pan || (this.leg && this.wide.w > g.full.w) ? this.scene(ctx, t) : g.film('garden', 12, (c, t) => this.scene(c, t)); this.view(ctx, () => { this.pointed(ctx, t); this.me(ctx, t); }); this.tail(ctx);
  },
  view(ctx, f) { const F = g.full, c = this.cam; ctx.save(); ctx.translate(F.x + F.w / 2, F.y + F.h / 2); ctx.scale(c.k, c.k); ctx.translate(-c.x, -c.y); try { f(); } finally { ctx.restore(); } },
  scene(ctx, t) {
    this.view(ctx, () => {
      hills(ctx, this.wide, t, this); soil(ctx, this.wide, t, this); const lit = new Set(this.tale?.lit), L = ASKS.filter(e => here(e.from) && here(e.to) && e.because), k = this.R / 60; // questions back up are the same roots, seen from below
      for (const e of L) { const on = asked(e), open = solved(e.from); if (!on && !open) continue; const P = this.root(e.from, e.to), hot = lit.has(e); if (on || solved(e.to)) rope(ctx, P, { color: hot ? HOT : ROOT, w: (hot ? 13 : 9) * k, edge: 3.4 * k, seed: this.N[e.to].seed }); else rope(ctx, P, { color: ROOT, w: 4.5 * k, edge: 0, line: null, dash: [2 * k, 11 * k], seed: this.N[e.to].seed }); }
      for (const n of Object.values(this.N)) n.kind === 'flower' ? this.flower(ctx, n, t) : this.bulb(ctx, n, t);
    });
  },
  // From a question to what it leads to, like the tail of a speech bubble.
  tail(ctx) { if ($('asks').hidden || this.goal || !this.tails) return; const f = ease.out(clamp((this.grow - .7) * 3.4)); for (const o of this.tails) { const n = this.N[o.to]; if (!n) continue; const a = g.unit({ clientX: o.x, clientY: o.y }), b = this.put(n), L = dist(a, b) || 1, r = n.r * this.cam.k * .86, e = { x: b.x - (b.x - a.x) / L * r, y: b.y - (b.y - a.y) / L * r }, p = { x: lerp(a.x, e.x, f), y: lerp(a.y, e.y, f) }, w = 13 / g.s, nx = -(b.y - a.y) / L * w, ny = (b.x - a.x) / L * w; const P = new Path2D(); P.moveTo(a.x + nx, a.y + ny); P.lineTo(p.x, p.y); P.lineTo(a.x - nx, a.y - ny); P.closePath(); print(ctx, P, { fill: this.hot?.to === o.to ? HOT : PAPER, lw: 3 / g.s, off: 0 }); } },
  pointed(ctx) { const e = this.hot; if (e && this.near === e.from && here(e.to)) rope(ctx, this.root(e.from, e.to), { color: HOT, w: this.R * .13, edge: this.R * .05, seed: 3 }); if (this.key1) { const c = this.N[this.cur]; ctx.strokeStyle = INK; ctx.lineWidth = 4 / this.cam.k; ctx.setLineDash([9, 9]); ctx.lineDashOffset = -g.t * 30; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 1.45, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } },
  wobble(n) { return (this.shake?.id === n.id ? Math.sin(this.shake.t * 60) * 7 : 0); },
  sign(ctx, n, x, y, r, t) { const w = world(n.id), [, i] = part(n.id); ctx.save(); ctx.translate(x, y); ctx.scale(r / 100, r / 100); try { (n.kind === 'flower' ? w.face : w.signs?.[i])?.(ctx, t, w.pal); } catch (e) { if (!n.bad) { n.bad = true; console.error(e); } } ctx.restore(); },
  // One petal for every room that grows from it, closed until somebody has been there.
  flower(ctx, n, t) {
    const w = world(n.id), [id] = part(n.id), k = this.R / 60, fresh = !solved(n.id), sway = Math.sin(t * .8 + n.seed) * 5 * k, x = n.x + sway + this.wobble(n), y = n.y - (fresh ? n.r * .16 * Math.max(0, Math.sin(t * 2.4 + n.seed)) ** 6 : 0), sq = Math.sin((n.sq ?? 0) * 20) * (n.sq ?? 0) * .14, r = n.r * (1 + sq), G = this.G, m = w.rooms.length, bend = (n.seed % 2 ? 1 : -1) * 16 * k;
    rope(ctx, [{ x: n.x, y: G + 10 * k }, { x: n.x + bend, y: lerp(G, y, .4) }, { x: x - bend * .3, y: lerp(G, y, .75) }, { x, y }], { color: '#2f9e57', w: 9 * k, edge: 3.4 * k, seed: n.seed }); for (const [f, d] of [[.28, 1], [.5, -1]]) { const p = { x: n.x + bend * .8, y: lerp(G, y, f) }; if (G - y > this.R * 2.4) print(ctx, blob(p.x + d * 21 * k, p.y - 7 * k, 20 * k, { sx: 1.1, sy: .5, rot: -d * .5 + Math.sin(t + f * 9) * .06, seed: f * 10 | 0 }), { fill: '#57bf6d', lw: 3.4 * k, off: 2 }); }
    for (let j = 0; j < m; j++) { const o = this.openness[`${id}-${j + 1}`] ?? 0, a = -TAU / 4 + j / m * TAU + Math.sin(t * .6 + n.seed) * .04, q = r * (1.02 + .3 * o), z = r * (.36 + .34 * o); print(ctx, blob(x + Math.cos(a) * q, y + Math.sin(a) * q, z, { shape: 'egg', sx: 1.12, sy: .78, rot: a, seed: j + n.seed }), { fill: o > .4 ? w.pal.hues[j % w.pal.hues.length] : '#8fcf86', lw: 4 * k, off: 3 * k }); }
    const P = blob(x, y, r, { seed: n.seed, shape: 'blob', n: 26 }); print(ctx, P, { fill: w.pal.ground, lw: 4.5 * k, off: 3 * k }); ctx.save(); ctx.clip(P); this.sign(ctx, n, x, y, r, t); ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5 * k; ctx.stroke(P); text(ctx, w.name, n.x, G + 25 * k, Math.max(20 * k, 13 / g.s / this.cam.k), { weight: 800, color: PAPER, outline: INK });
  },
  bulb(ctx, n, t) { // what lies in the ground: a room, or right at the bottom a seed
    const w = world(n.id), k = this.R / 60, up = known(n.id), done = solved(n.id), seed = n.kind === 'seed', x = n.x + this.wobble(n), hop = up && !done ? n.r * .12 * Math.max(0, Math.sin(t * 2.4 + n.seed)) ** 6 : 0, y = n.y - hop, r = n.r * (1 + Math.sin((n.sq ?? 0) * 20) * (n.sq ?? 0) * .16), o = { shape: seed ? 'egg' : 'blob', seed: n.seed, n: 26, amp: .014, sx: seed ? .86 : 1 };
    if (!up) { if (!seed) return; const P = blob(x, y, r * .8, o); ctx.fillStyle = '#7d3b2b'; ctx.fill(P); ctx.strokeStyle = '#5f2a1f'; ctx.lineWidth = 3.5 * k; ctx.stroke(P); for (const s of [-1, 1]) eye(ctx, x + s * r * .24, y, r * .15, null, 1, '#fff', '#5f2a1f'); return; }
    const P = blob(x, y, r, o); ctx.strokeStyle = INK; ctx.lineWidth = 13 * k; ctx.stroke(P); if (!done) { print(ctx, P, { fill: ROOT, lw: 4.5 * k, off: 0 }); text(ctx, '?', x, y + r * .06, r * 1.15, { weight: 800, color: INK }); return; }
    if (seed) { const s = Math.sin(t * 1.4 + n.seed) * .16; rope(ctx, [{ x, y: y - r }, { x: x + s * r, y: y - r * 1.25 }, { x: x + s * r * 2, y: y - r * 1.5 }], { color: '#57bf6d', w: 6 * k, edge: 3 * k }); for (const d of [-1, 1]) print(ctx, blob(x + s * r * 2 + d * r * .24, y - r * 1.56, r * .24, { sx: 1.1, sy: .6, rot: -d * .6, n: 10 }), { fill: '#57bf6d', lw: 3 * k, off: 0 }); }
    print(ctx, P, { fill: seed ? '#fff3c9' : w.pal.ground, lw: 4.5 * k, off: 0 }); ctx.save(); ctx.clip(P); this.sign(ctx, n, x, y + (seed ? r * .06 : 0), r * (seed ? .8 : .94), t); ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5 * k; ctx.stroke(P);
  },
  me(ctx, t) {
    if (!this.at) return; const T = TRAIL[save.look.trail]; if (T) for (const e of this.prints) { ctx.save(); T(ctx, e.x, e.y, this.R * .28, { k: e.k, age: (g.t - e.t) / 9, t, dir: e.dir, dark: e.y > this.G + this.R }); ctx.restore(); }
    const r = this.R * .36, y = this.y - r * 1.5 - (this.leg?.leap ? Math.sin(this.leg.f * Math.PI) * this.R * 1.6 : 0), q = this.squash > 0 ? Math.sin(this.squash * 26) * this.squash * .2 : 0; hero(ctx, this.x, y, r, t, { walking: !!this.leg, step: this.step, face: this.face ?? 1, mood: this.leg ? 'happy' : this.still > 40 ? 'sleep' : 'calm', look: g.pointer ? this.pick(g.pointer) : null, gifts: g.gifts, squash: q });
    if (g.gifts.pet) { const R = this.R * .27, e = this.prints[Math.max(0, this.prints.length - 3)], p = this.leg && e ? { x: e.x, y: e.y - R - Math.abs(Math.sin(this.step)) * R * .4 } : { x: this.x + r * 2.5, y: this.y - R * .9 }; { const s = this.put(p); stands(s.x, s.y, R * this.cam.k); } ctx.save(); ctx.translate(p.x, p.y); try { g.gifts.pet(ctx, R, t, { face: this.leg ? this.face ?? 1 : -1, mood: 'calm', walking: !!this.leg }); } catch { /* shy */ } ctx.restore(); }
  },
  // ── hands
  down(p) {
    this.key1 = false; this.idle = this.still = 0; if (this.slide < 1) return; this.touched = true; this.held = { p, cam: { ...this.cam } }; this.pan = false;
  },
  up(p, lost) { const H = this.held, was = this.pan; this.held = null; this.pan = false; if (H && !was && !lost) this.touch(H.p, H.cam); },
  touch(p, cam = this.cam) { // cam: what was under the finger when it landed. The garden may have moved on since
    if (this.tale) { const id = this.tale.top; this.tale = null; return this.lean(kind(this.at) === 'seed' ? this.at : id); } /* heard it before */ const q = this.pick(p, cam); if (!this.leg && petted(p)) return void meet(); if (!this.leg && dist(q, { x: this.x, y: this.y - this.R * .5 }) < this.R * .5) return this.poke();
    const id = this.hit(p, cam); if (id) { this.cur = id; if (this.near && this.near !== id) { const e = offered(this.near).find(e => e.to === id); if (e) return this.ask(e); } return this.visit(id); } this.away(); g.say('');
  },
  move(p) { if (this.slide < 1) return; const H = this.held; if (H && (this.pan || Math.abs(p.x - H.p.x) > 24) && this.wide.w > g.full.w) { if (!this.pan) { this.pan = true; g.ghost(null); this.away(); this.goal = null; this.cam = { ...this.whole(H.cam.x) }; } this.cam.x = this.whole(H.cam.x - (p.x - H.p.x)).x; return; } const id = this.hit(p); if (id !== this.hov) { this.hov = id; if (id && known(id)) sound.note(this.N[id].seed, .08, 0, .3); } $('c').style.cursor = id && known(id) ? 'pointer' : ''; },
  key(k) {
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; this.still = this.idle = 0; if (this.slide < 1) return true; if (this.tale && (k === 'Enter' || k === ' ')) { this.tale = null; this.lean(this.at); return true; }
    if (D) { const c = this.N[this.cur], was = this.key1; this.key1 = true; let b = null, s = Infinity; for (const n of Object.values(this.N)) { if (n.id === this.cur || !known(n.id)) continue; const dx = n.x - c.x, dy = n.y - c.y, al = dx * D[0] + dy * D[1], off = Math.abs(dx * D[1]) + Math.abs(dy * D[0]); const v = al + off * 2 + (off > al ? 1e4 : 0); /* first whatever really lies that way */ if (al > 4 && v < s) { s = v; b = n.id; } } if (b ?? !was) { this.cur = b ?? this.cur; sound.tick(); } return true; }
    if (k === 'Enter' || k === ' ') { this.key1 = true; this.visit(this.cur); return true; } if (k === 'Escape') { this.near ? this.away() : this.out(); return true; }
  },
};
