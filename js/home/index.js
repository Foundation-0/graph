// Where the dot lives. What it has earned stands on the shelf at the bottom. From there it goes into the room, and in the room it can stand, hang and lie wherever the player likes.
// Everything in here is measured in the home's own units (js/home/things.js): z of them make one unit of the game, and the line where the wall meets the floor is y = 0.
import { g } from '../game.js';
import { hero } from '../critter.js';
import { INK, PAPER, blob, mix } from '../ink.js';
import { TAU, clamp, dist, ease, hash, lerp } from '../util.js';
import { keep, save, url } from '../save.js';
import { meet, petted, stands } from '../company/meet.js';
import { sound } from '../sound.js';
import { wear } from '../world.js';
import { all } from '../mastery.js';
import { worlds } from '../worlds/index.js';
import { isOpen } from '../map.js';
import { isDeep } from '../deep/index.js';
import { FLOOR, GOODS, THINGS, UNIT, WALL, box, far, free, next, parcels, seen, settle, unwrap, wide } from './things.js';
import { FRONT, FURNITURE, SEAT } from './furniture.js';
import { TROPHIES } from './trophies.js';
import { paper } from './papers.js';
import { badge } from './badge.js';
import { INFRONT, PLACES, REST } from './places.js';
import { PETS } from '../pets.js';
import { CREW } from '../company/index.js';
import { found } from '../company/books.js';

const $ = id => document.getElementById(id), ART = { ...FURNITURE, ...TROPHIES, ...PLACES }, OVER = { ...FRONT, ...INFRONT }, called = id => CREW.find(a => a.id === id).name, R = 34, NEVER = -1e9, BY = { __proto__: null, ...Object.fromEntries(THINGS.map(x => [x.id, x])) }, key = x => (x.kind ? x.kind + '-' : '') + x.id;
const make = (tag, cls, str) => { const e = document.createElement(tag); if (cls) e.className = cls; if (str !== undefined) e.textContent = str; return e; };
// What it sounds like. n: how often it was touched.
const SONGS = [[0, 2, 4, 2, 0], [4, 4, 3, 2, 1, 0], [0, 4, 3, 4, 7], [7, 5, 4, 2, 4], [0, 1, 2, 4, 2, 1], [4, 2, 0, 2, 4, 4, 4]], tune = (L, gap = .2, vol = .22) => L.forEach((i, k) => sound.note(i, vol, k * gap, .5));
const VOICE = {
  clock: () => sound.bell(), bulb: () => sound.tick(), radio: n => tune(SONGS[n % 6], .3), piano: n => tune(Array.from({ length: 8 }, (_, i) => Math.floor((hash(n, i) + 1) * 6)), .2), ball: () => { sound.boing(); [.74, 1.23, 1.57].forEach((at, i) => sound.note(3 - i, .12, at, .15)); }, cushion: () => sound.noise(.12, 400, .2), stove: () => sound.noise(.9, 600, .12, 900), bath: () => sound.noise(.5, 1400, .16, 500), fish: () => [0, 1, 2].forEach(i => sound.sweep(400 + i * 120, 900, .06, .1, 'sine', i * .16)), swing: () => sound.whoosh(.5), statue: () => sound.chord([0, 4, 7, 11], .09),
  hooks: n => { sound.note(n * 2 % 12, .25); sound.note(n * 2 % 12 + 2, .2, .12); }, dominoes: () => { for (let i = 0; i < 11; i++) sound.note(i, .16, i * .13, .2); }, basin: () => [0, 1, 2, 3, 4].forEach(i => sound.note(8 - i * 2, .24 - i * .04, i / 2.6, .8)), train: () => { sound.slide([700, 720, 690], .3, .12, 'triangle'); for (let i = 0; i < 14; i++) sound.noise(.03, 700, .1, 700, .2 + i * .34); }, rug: () => [0, 1, 2, 3, 4, 2, 0, 3, 1].forEach((i, k) => sound.note(i * 2, .16, k * .32, .35)), drum: n => { sound.noise(.12, 160, .5); sound.note([-5, -3, 0, -1][n % 4], .35, 0, .9); }, chest: () => { [0, .12, .24].forEach(at => sound.sweep(500, 300, .04, .16, 'triangle', at)); sound.slide([90, 140, 110], .5, .16, 'triangle', .4); }, globe: () => { sound.noise(.5, 900, .14, 2200); [0, 1, 2, 4, 5, 7, 9].forEach((i, k) => sound.note(i, .1, .6 + k * .7, .5)); }, cat: () => { sound.slide([500, 760, 420], .3, .1, 'triangle'); sound.sweep(1500, 1900, .05, .08, 'sine', .35); }, plant: n => sound.pluck(n % 9), lights: n => n % 2 ? sound.chord([0, 2, 4, 7], .05) : sound.snip(), glass: () => sound.chord([4, 7, 9], .05), lantern: () => sound.chord([0, 4, 7], .1), sandbox: () => sound.noise(.4, 2600, .12, 900), mirror: () => sound.slide([300, 520, 420], .4, .12, 'sine'), cradle: () => sound.pluck(6), friend: () => sound.chord([4, 7], .1),
};
const sky = h => h < 6 || h >= 20 ? { ground: '#232a5c', hill: '#2f4a46', turf: '#26403a', night: true } : h < 8 || h >= 18 ? { ground: '#ffc9a3', hill: '#9dbb6a', turf: '#7fa355' } : { ground: '#a9e2ff', hill: '#a6d977', turf: '#86c659' };
let timer = 0;

export const home = {
  live: true, q: {}, // live: a sticker may come and sit here. q: when each thing was last touched, and how often
  enter(from) { // from: the map somebody came from, and where they stood on it (js/main.js)
    this.from = from; const d = new Date(); this.hour = d.getHours() + d.getMinutes() / 60; this.air = sky(this.hour); g.setPal({ ground: this.air.ground, ink: INK, hues: ['#ff4f9a', '#ffd400', '#00b8a9', '#ff9326', '#7ed9ff'] }); sound.scale = [0, 2, 4, 7, 9]; sound.root = 53; wear(); url('#home');
    this.W = wide(save); this.cam = this.W / 2; this.carry = this.press = this.cur = null; this.landed = {}; this.still = 0; this.me = { x: this.W / 2, y: 120, on: null, step: 0, face: 1, mood: 'calm' }; this.build(); this.resize();
    const P = parcels(save).length, empty = !this.there().length; g.after(.4, () => this.tell(P ? P === 1 ? 'a parcel. open it.' : `${P} parcels. open one.` : empty ? 'home. nothing in it yet, but it is warm.' : 'home.'));
  },
  leave() { this.pull?.(); this.carry = this.press = null; /* what was in the hand is where it was */ clearTimeout(timer); document.body.classList.remove('home'); $('home').hidden = true; $('home').replaceChildren(); $('c').style.cursor = ''; badge(); },
  tell(str) { g.say(str); clearTimeout(timer); timer = setTimeout(() => { if (g.scene === this && !g.layer) g.say(''); }, 5200); },
  // ── the page around it: back, how many points there are, and the shelf
  build() {
    const el = $('home'), back = make('button', 'b'), sum = make('p', 'sum'), bar = this.bar = make('div', 'bar'); back.id = 'home-map'; back.setAttribute('aria-label', 'Back to the map'); back.innerHTML = $('b-map').innerHTML; back.onclick = () => { sound.unlock(); sound.tick(); this.out(); };
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'What you have, and what may still come'); this.sum = sum; el.replaceChildren(back, sum, bar); el.hidden = false; document.body.classList.add('home'); this.stock(); bar.scrollLeft = 0;
    bar.onpointerdown = e => this.reach(e); bar.addEventListener('focusin', () => { this.cur = null; }); // whoever goes to the shelf has let go of the thing in the room: there is only ever one that enter is for
  },
  // Pulled up out of the shelf, straight into the room. pull: gives up, for whoever leaves in the middle of it.
  reach(e) {
    const b = e.target.closest('.it'), x = b && this.goods.get(b.dataset.key), id = e.pointerId; if (this.pull?.id === id) { this.pull(); this.drop(null); } /* it comes down again, so it was lifted in between, wherever that was */ if (this.pull || e.button > 0 || !x || x.kind || !seen(save, x)) return; const p = { x: e.clientX, y: e.clientY }; let on = false;
    const over = P => { this.pull(); if (!on) return; this.drop(P); this.dragged = true; setTimeout(() => { this.dragged = false; }); /* the click that comes after it is none */ };
    const move = f => { if (f.pointerId !== id) return; if (f.pointerType !== 'touch' && !(f.buttons & 1)) return over(null); /* a mouse that nobody presses: it was let go where the page could not see it */ const up = p.y - f.clientY; if (!on && up > 16 && (up > Math.abs(f.clientX - p.x) || f.clientY < this.bar.getBoundingClientRect().top)) { /* sideways is for looking along the shelf */ on = true; this.dragged = true; this.take(x, g.unit(f), true); } if (on) this.haul(g.unit(f)); };
    const end = f => { if (f.pointerId === id) over(f.type === 'pointerup' ? g.unit(f) : null); }, L = [['pointermove', move], ['pointerup', end], ['pointercancel', end], ['blur', () => over(null)]];
    try { b.setPointerCapture(id); } catch { /* fine */ } for (const [k, h] of L) addEventListener(k, h); this.pull = () => { for (const [k, h] of L) removeEventListener(k, h); this.pull = null; this.dragged = false; }; this.pull.id = id;
  },
  // What lies on the shelf: parcels, what one has, and what is not here yet, as a shadow.
  stock() {
    const wrapped = new Set(parcels(save)), books = THINGS.filter(x => x.by.book && !seen(save, x) && !wrapped.has(x) && found(x.by.book)), there = x => !!save.home.at[x.id], mine = GOODS.filter(x => seen(save, x) && x.kind !== 'more'), n = next(save), hearts = THINGS.filter(x => x.by.world && !seen(save, x) && !wrapped.has(x) && worlds[x.by.world]?.rooms && (isDeep(x.by.world) ? save.fell : isOpen(x.by.world))), focus = document.activeElement?.dataset?.key;
    const list = [...wrapped, ...mine.filter(x => !x.kind && !there(x)), ...mine.filter(x => !x.kind && there(x)), ...mine.filter(x => x.kind), ...(n ? [n] : []), ...books.sort((a, b) => parseInt(far(save, b)) - parseInt(far(save, a))), ...hearts.sort((a, b) => parseInt(far(save, b)) - parseInt(far(save, a)))]; this.goods = new Map(list.map(x => [key(x), x]));
    this.bar.replaceChildren(...list.map(x => {
      const b = make('button', 'it'), c = make('canvas'), have = seen(save, x), on = have && (x.kind ? save.home[x.kind] === x.id : there(x)), name = x.name; c.width = c.height = 144; b.dataset.key = key(x); b.append(c); if (wrapped.has(x)) { b.classList.add('new'); this.parcel(c.getContext('2d'), x); b.setAttribute('aria-label', 'a parcel. open it'); } else { this.thumb(c.getContext('2d'), x); if (have) { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', x.kind ? `${name}, ${x.kind}` : `${name}, ${on ? 'in the room' : 'on the shelf'}`); } else { b.classList.add('not'); b.append(make('small', '', x.by.points ?? far(save, x).replace(' of ', '/'))); b.setAttribute('aria-label', x.by.book ? `not here yet. for a full notebook of the ${called(x.by.book)}: ${far(save, x)} pages` : x.by.world ? `not here yet. for whoever knows ${worlds[x.by.world].name} by heart: ${far(save, x)} points` : `not here yet. it comes at ${x.by.points} points`); } }
      b.onclick = () => { if (this.dragged || g.veil) return; sound.unlock(); this.pick(x); }; return b;
    })); if (focus) this.bar.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
    const s = all(save); this.sum.textContent = `${s} ${s === 1 ? 'point' : 'points'}${n ? `. more at ${n.by.points}` : ''}`;
  },
  thumb(c, x) {
    c.save(); if (x.kind === 'more') { c.translate(72, 72); c.lineWidth = 9; c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D('M-34-30H34V34H-34ZM-6 2H52M38-12L52 2L38 16')); return c.restore(); }
    if (x.kind) { const Q = new Path2D(); Q.roundRect(12, 12, 120, 120, 30); c.save(); c.clip(Q); const P = paper(x.kind, x.id); c.fillStyle = P.ground; c.fillRect(0, 0, 144, 144); if (x.kind === 'wall') { c.scale(.62, .62); P.draw(c, 0, 0, 240, 240, 1); } else { c.scale(.62, .62); P.draw(c, 0, 20, 240, 232, 1); } c.restore(); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(Q); return c.restore(); }
    const k = 118 / Math.max(x.w, x.h, 1.6); c.translate(72, x.on === 'floor' ? 72 + x.h * k / 2 : x.on === 'wall' ? 72 : 72 - x.h * k / 2); c.scale(k, k); if (x.id === 'swing') { c.translate(0, -1.5); } this.art(c, x, 1.2, { a: 1e9, n: this.q[x.id]?.n ?? 0 }); c.restore();
  },
  parcel(c, x) { const C = [['#ff4f9a', '#ffd400'], ['#00b8a9', '#fffdf6'], ['#ffd400', '#ff5136'], ['#7a45e0', '#a5f0c5'], ['#ff9326', '#fffdf6']][(x.name.length + x.id.length) % 5]; c.save(); c.translate(72, 76); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 7; const Q = new Path2D(); Q.roundRect(-46, -30, 92, 78, 9); c.fillStyle = C[0]; c.fill(Q); c.fillStyle = C[1]; c.fillRect(-11, -30, 22, 78); c.fillRect(-46, 0, 92, 17); c.stroke(Q); for (const s of [-1, 1]) { const B = new Path2D(`M0-31C${s * 8}-66 ${s * 44}-62 ${s * 38}-42C${s * 34}-31 ${s * 12}-30 0-31Z`); c.fill(B); c.stroke(B); } c.restore(); },
  art(c, x, t, q, lives) { const o = { hour: this.hour, night: this.air?.night, wall: paper('wall', save.home.wall).ground, floor: paper('floor', save.home.floor).ground }; c.save(); ART[x.id](c, t, q, o); c.restore(); if (lives) this.lodger(c, x, t, q); if (!this.front) { c.save(); OVER[x.id]?.(c, t, q, o); c.restore(); } },
  // Whoever lives there, if it does not come along today
  lodger(c, x, t, q) { const id = x.by.book; if (!id || save.look.pet === id) return; const [a, b, r, naps] = REST[x.id], up = q.a < 1 ? Math.abs(Math.sin(q.a * TAU)) * .3 * (1 - q.a) : 0; c.save(); c.translate(a, b - r - up); try { PETS[id](c, r, t, { mood: q.a < 4 ? 'happy' : naps || this.air?.night ? 'sleep' : 'calm' }); } catch { /* shy */ } c.restore(); },
  pick(x) {
    this.still = 0; if (!seen(save, x)) {
      if (!parcels(save).includes(x)) { sound.no(); return this.tell(x.by.book ? `for a full notebook of the ${called(x.by.book)}. ${far(save, x)} pages so far.` : x.by.world ? `for whoever knows ${worlds[x.by.world].name} by heart. ${far(save, x)} points so far.` : `it comes at ${x.by.points} points.`); }
      unwrap(save, x); sound.sticker(); this.tell(`${x.name}. ${x.say}`); if (x.kind === 'more') { g.tween(this, { W: wide(save) }, 1.6, ease.inOut, () => { this.cam = Math.max(this.cam, this.W - this.vw / 2); this.look(); }); } else if (x.kind) save.home[x.kind] = x.id; else this.place(x); keep(); return this.stock();
    }
    if (x.kind) { save.home[x.kind] = x.id; sound.pop(3); this.tell(`${x.name}. ${x.say}`); } else if (save.home.at[x.id]) { delete save.home.at[x.id]; if (this.me.on === x.id) this.off(); sound.sweep(700, 260, .14, .2); this.tell(`${x.name} is back on the shelf.`); } else { this.place(x); sound.pop(1); this.tell(`${x.name}. ${x.say}`); } keep(); this.stock();
  },
  // Into the part of the home one can see, where there is room.
  place(x) { const [l, r] = [Math.max(0, this.cam - this.vw / 2), Math.min(this.W, this.cam + this.vw / 2)], p = free(x, this.there().map(x => ({ x, p: save.home.at[x.id] })), this.W, l, r), b = box(x, p); save.home.at[x.id] = p; this.landed[x.id] = g.t; const s = this.out2({ x: p[0], y: (b.t + b.b) / 2 }); g.sparks(s.x, s.y, 14); if (!this.me.on) this.visit(x, true); },
  there() { return THINGS.filter(x => save.home.at[x.id] && seen(save, x) && x !== this.carry?.x); },
  out() { g.toMap(this.from?.at ?? save.at); },

  // ── from the screen into the home, and back
  resize() {
    const F = g.full, px = 1 / g.s, short = innerHeight < 500, bar = short ? 66 : 92, top = F.y + (short ? 6 : 60) * px, foot = F.y + F.h - (bar + 6) * px, A = foot - top, z = this.z = Math.min(A / (WALL + FLOOR + 40), F.w / 720); this.low = foot; this.y0 = top + (A - (WALL + FLOOR) * z) * .62 + WALL * z; this.vw = F.w / z; document.documentElement.style.setProperty('--bar', `${bar}px`); this.look();
  },
  look() { const h = this.vw / 2, m = 46; this.cam = this.vw >= this.W + m * 2 ? this.W / 2 : clamp(this.cam, h - m, this.W - h + m); this.x0 = g.full.x + g.full.w / 2 - this.cam * this.z; },
  into(p) { return { x: (p.x - this.x0) / this.z, y: (p.y - this.y0) / this.z }; }, out2(p) { return { x: this.x0 + p.x * this.z, y: this.y0 + p.y * this.z }; },
  // Who is where the finger is: the one in front. If nobody is, a small one next to it will do.
  hit(p) { const L = this.row(), m = Math.max(0, 14 / g.s / this.z), under = (x, m) => { const b = box(x, save.home.at[x.id]); return p.x > b.l - m && p.x < b.r + m && p.y > b.t - m && p.y < b.b + m; }; return L.findLast(x => under(x, 0)) ?? L.findLast(x => x.w * UNIT < 130 && under(x, m)) ?? null; },
  row() { const o = x => x.on === 'wall' ? 0 : x.on === 'top' ? 1 : x.flat ? 2 : 3; return this.there().sort((a, b) => o(a) - o(b) || save.home.at[a.id][1] - save.home.at[b.id][1]); }, // from the back to the front

  // ── hands
  down(P) { this.still = 0; this.cur = null; const p = this.into(P), me = this.spot(), x = this.hit(p), front = !x || me.x1 || x.on !== 'floor' || x.flat || save.home.at[x.id][1] <= this.me.y; this.press = { P, p, x, cam: this.cam, pet: petted(P), me: front && Math.hypot(p.x - me.x, p.y - me.y) < R * 1.2 }; }, // me: a tap is for the dot. But whoever pulls there means the thing behind it
  move(P) {
    const Q = this.press; if (this.carry) return this.haul(P); if (!Q?.P) { $('c').style.cursor = this.hit(this.into(P)) ? 'grab' : ''; return; } if (!Q.moved && dist(P, Q.P) < 9 / g.s) return; Q.moved = true;
    if (Q.x) return this.take(Q.x, P); this.cam = Q.cam - (P.x - Q.P.x) / this.z; this.look();
  },
  up(P, lost) { const Q = this.press; this.press = null; if (this.carry) return this.drop(lost ? null : P); if (lost || !Q?.P || Q.moved) return; if (Q.pet) return void meet(s => this.tell(s)); if (Q.me) { this.me.hop = .5; sound.boing(); return; } if (Q.x) return this.use(Q.x); const { x, y } = Q.p; if (y > -20 && y < FLOOR + 30 && x > 0 && x < this.W) { sound.step(3); this.go(x, y); } },
  take(x, P, fresh) { const p = this.into(P), at = save.home.at[x.id], q = this.press?.p ?? p; this.press = null; this.carry = { x, P, dx: fresh || !at ? 0 : at[0] - q.x, dy: fresh || !at ? x.on === 'floor' ? x.h * UNIT * .5 : 0 : (x.on === 'top' ? 0 : at[1] - q.y), from: at ? [...at] : null }; if (this.me.on === x.id) this.off(); sound.pop(4); $('c').style.cursor = 'grabbing'; this.haul(P); },
  haul(P) { const C = this.carry; if (!C) return; C.P = P; const p = this.into(P); C.at = [p.x + C.dx, p.y + C.dy]; C.to = settle(C.x, C.at, this.W); C.away = P.y > this.low; this.bar?.classList.toggle('open', C.away); },
  drop(P) { // null: the finger was taken away. Then it goes back to where it was
    const C = this.carry; if (!C) return; if (P) this.haul(P); this.carry = null; this.bar?.classList.remove('open'); $('c').style.cursor = ''; const id = C.x.id; if (!P) { if (C.from) save.home.at[id] = C.from; } else if (C.away) { delete save.home.at[id]; sound.sweep(700, 260, .14, .2); } else { save.home.at[id] = C.to; this.landed[id] = g.t; C.x.on === 'wall' ? sound.tick() : sound.step(1); } keep(); this.stock();
  },
  // It was touched: it does what it does, and the dot comes to see.
  use(x, quiet) {
    const Q = this.q[x.id] ??= { t: NEVER, n: 0 }; Q.t = g.t; Q.n++; if (!quiet) { (VOICE[x.id] ?? (n => sound.pop(n % 6)))(Q.n); this.tell(x.by.book ? `${this.swap(x.by.book)} ${x.say}` : x.say); }
    if (this.me.on !== x.id) this.visit(x);
  },
  // It gets up and comes along, or it lies down again. Whoever came along until now goes to its own place, if it has one
  swap(id) { const home = save.look.pet === id; save.look.pet = home ? null : id; wear(); keep(); return home ? `the ${called(id)} stays here.` : `the ${called(id)} comes along.`; },
  visit(x, look) { // look: it only comes to see, and sits down another time
    const [px, py] = save.home.at[x.id], w = x.w * UNIT / 2; if (SEAT[x.id] && !look) return this.go(px, x.on === 'top' ? 60 : Math.min(FLOOR - 12, py + 8), () => { if (save.home.at[x.id]) this.me.on = x.id; }); if (x.flat) return this.go(px, py - x.h * UNIT * .4); const s = this.me.x < px ? -1 : 1, X = px + s * (w + R + 6); this.go(X < R || X > this.W - R ? px - s * (w + R + 6) : X, x.on === 'floor' ? py + 2 : 40, () => { this.me.face = this.me.x < px ? 1 : -1; this.me.glad = 1.4; });
  },
  go(x, y, then) { this.off(); Object.assign(this.me, { to: { x: clamp(x, R, this.W - R), y: clamp(y, 24, FLOOR - 8) }, then }); },
  off() { const M = this.me; if (M.on) { const s = this.spot(); M.x = clamp(s.x, R, this.W - R); M.y = clamp(M.y, 24, FLOOR - 8); M.on = null; M.hop = .4; } M.to = M.then = null; },
  spot() { const M = this.me, x = M.on && BY[M.on], at = x && save.home.at[M.on]; if (!at) return { x: M.x, y: M.y - R * 1.55, a: 0, mood: M.glad > 0 ? 'happy' : 'calm' }; const [dx, dy, a, mood] = SEAT[M.on](g.t, this.state(x)); return { x: at[0] + dx * UNIT, y: at[1] + dy * UNIT, a, mood, x1: x }; },
  state(x) { const Q = this.q[x.id]; return { a: Q ? g.t - Q.t : 1e9, n: Q?.n ?? 0 }; },

  // ── keys: arrows go from thing to thing, enter touches, space picks up and puts down, delete puts away
  key(k) {
    this.still = 0; const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], C = this.carry; if (D) $('c').focus({ preventScroll: true }); /* away from the shelf: enter and space are for the thing in the room now */ if (k === 'Escape') { if (C) { this.drop(null); return true; } this.out(); return true; }
    if (C && D) { const s = this.out2({ x: C.to[0] + D[0] * 40 - C.dx, y: (C.x.on === 'top' ? -WALL + 40 : C.to[1]) + D[1] * 30 - C.dy }); this.haul(s); this.cam = clamp(this.cam, C.to[0] - this.vw / 2 + 120, C.to[0] + this.vw / 2 - 120); this.look(); return true; }
    const L = this.there(), mid = x => { const b = box(x, save.home.at[x.id]); return { x: (b.l + b.r) / 2, y: (b.t + b.b) / 2 }; }, now = L.find(x => x.id === this.cur);
    if (D) { if (!L.length) return true; const from = now ? mid(now) : { x: this.cam - D[0] * 1e-3, y: 0 }, best = L.filter(x => x !== now).map(x => { const m = mid(x), u = (m.x - from.x) * D[0] + (m.y - from.y) * D[1], v = Math.abs((m.x - from.x) * D[1]) + Math.abs((m.y - from.y) * D[0]); return { x, d: u > 1 ? u + v * 1.6 : Infinity }; }).sort((a, b) => a.d - b.d)[0]; const to = !now ? L.map(x => ({ x, d: dist(mid(x), from) })).sort((a, b) => a.d - b.d)[0].x : best?.d < Infinity ? best.x : now; this.cur = to.id; const m = mid(to); this.cam = clamp(this.cam, m.x - this.vw / 2 + 120, m.x + this.vw / 2 - 120); this.look(); sound.note(L.indexOf(to) % 10, .1, 0, .2); this.tell(to.name); return true; }
    if (k === 'Enter' && now && !C) { this.use(now); return true; } if (k === ' ') { if (C) { const id = C.x.id; this.drop(this.out2({ x: C.to[0] - C.dx, y: (C.x.on === 'top' ? -WALL + 40 : C.to[1]) - C.dy })); this.cur = id; return true; } if (now) { const at = save.home.at[now.id]; this.take(now, this.out2({ x: at[0], y: now.on === 'top' ? -WALL + 40 : at[1] })); this.carry.dx = this.carry.dy = 0; this.tell('the arrows move it. space puts it down.'); return true; } }
    if ((k === 'Delete' || k === 'Backspace') && now) { this.pick(now); this.cur = null; return true; } return false;
  },

  update(dt) {
    const M = this.me, C = this.carry; this.still += dt; M.glad = Math.max(0, (M.glad ?? 0) - dt); M.hop = Math.max(0, (M.hop ?? 0) - dt);
    if (C && C.P && !C.away) { const F = g.full, edge = F.w * .09, d = C.P.x < F.x + edge ? -1 : C.P.x > F.x + F.w - edge ? 1 : 0; if (d && this.vw < this.W + 92) { this.cam += d * dt * 620; this.look(); this.haul(C.P); } } // at the edge the home moves along
    if (M.to) { const d = Math.hypot(M.to.x - M.x, M.to.y - M.y), v = 430 * dt; if (Math.abs(M.to.x - M.x) > 2) M.face = M.to.x < M.x ? -1 : 1; if (d <= v) { Object.assign(M, M.to); M.to = null; const f = M.then; M.then = null; f?.(); } else { M.x += (M.to.x - M.x) / d * v; M.y += (M.to.y - M.y) / d * v; M.step += dt * 15; } }
    if (this.still > 9 && !g.calm && !C && !M.to) { this.still = 1.5; const L = this.there().filter(x => !x.light); /* it leaves the lamps alone */ if (L.length && Math.random() < .7) this.use(L[Math.floor(Math.random() * L.length)], true); else this.go(this.W * Math.random(), 40 + Math.random() * 160); } // it lives here, also when nobody plays
  },

  // ── the picture
  draw(ctx, t) {
    const F = g.full, { z } = this, W = this.W, P = paper('wall', save.home.wall), Q = paper('floor', save.home.floor), sig = [this.x0, this.y0, z, W, save.home.wall, save.home.floor, !!save.home.at.stove].join(), f = g.films.home; if (f && this.sig !== sig) f.at = -1; this.sig = sig;
    g.film('home', 5, (c, t) => { c.fillStyle = this.air.ground; c.fillRect(F.x, F.y, F.w, F.h); c.save(); c.translate(this.x0, this.y0); c.scale(z, z); this.shell(c, t, W, P, Q); c.restore(); });
    ctx.save(); ctx.translate(this.x0, this.y0); ctx.scale(z, z); const row = this.row(), me = this.spot(), dark = save.home.at.bulb && this.state(BY.bulb).n % 2 && row.some(x => x.id === 'bulb'); let shown = !!me.x1; const flats = row.filter(x => x.on !== 'floor' || x.flat), stand = row.filter(x => x.on === 'floor' && !x.flat);
    for (const x of flats) this.thing(ctx, x, t, me); for (const x of stand) { if (!shown && save.home.at[x.id][1] > this.me.y) { this.dot(ctx, t, me); shown = true; } this.thing(ctx, x, t, me); } if (!shown) this.dot(ctx, t, me);
    if (dark) { ctx.fillStyle = 'rgba(18, 12, 46, .62)'; ctx.fillRect(0, -WALL, W, WALL + FLOOR); for (const x of row) if (x.light) this.thing(ctx, x, t, me, true); }
    const now = BY[this.cur], C = this.carry; if (now && save.home.at[now.id] && !C) { const b = box(now, save.home.at[now.id]); this.ring(ctx, b, t); }
    if (C) { if (!C.away) { ctx.globalAlpha = .45; this.ring(ctx, box(C.x, C.to), t); ctx.globalAlpha = 1; } const [x, y] = C.away ? C.at : [lerp(C.at[0], C.to[0], .4), lerp(C.at[1], C.to[1], .4)]; this.thing(ctx, C.x, t, null, true, [x, (C.x.on === 'top' && !C.away ? C.to[1] : y) - 8], 1.05); }
    ctx.restore();
  },
  ring(c, b, t) { c.strokeStyle = INK; c.lineWidth = 5; c.setLineDash([12, 12]); c.lineDashOffset = -t * 30; const Q = new Path2D(); Q.roundRect(b.l - 6, b.t - 6, b.r - b.l + 12, b.b - b.t + 12, 22); c.stroke(Q); c.setLineDash([]); },
  thing(c, x, t, me, bare, at = save.home.at[x.id], k = 1) {
    const q = this.state(x), l = g.t - (this.landed[x.id] ?? NEVER), s = l < .45 ? Math.sin(l / .45 * TAU) * .12 * (1 - l / .45) : 0, D = me?.x1 === x; if (x.on === 'floor' && !x.flat && !bare) { c.fillStyle = 'rgba(21, 17, 13, .16)'; c.beginPath(); c.ellipse(at[0], at[1] - 2, x.w * UNIT * .5, 13, 0, 0, TAU); c.fill(); }
    c.save(); c.translate(at[0], at[1]); c.scale(UNIT * k * (1 + s), UNIT * k * (1 - s)); this.front = D; try { this.art(c, x, t, q, true); if (D) { c.save(); c.scale(1 / UNIT, 1 / UNIT); c.translate(-at[0], -at[1]); this.dot(c, t, me); c.restore(); c.save(); OVER[x.id]?.(c, t, q); c.restore(); } } finally { this.front = false; } c.restore();
  },
  dot(c, t, me) {
    const M = this.me, walking = !!M.to; if (!me.x1) { c.fillStyle = 'rgba(21, 17, 13, .16)'; c.beginPath(); c.ellipse(M.x, M.y, R * .95, 8, 0, 0, TAU); c.fill(); } hero(c, me.x, me.y, R, t, { walking, step: M.step, face: M.face, mood: walking ? 'happy' : me.mood, look: this.carry?.P ? this.into(this.carry.P) : g.pointer ? this.into(g.pointer) : null, gifts: g.gifts, hop: Math.sin(clamp(M.hop / .5) * Math.PI) * 46, rot: me.a });
    if (g.gifts.pet) { const r = 25, x = clamp(M.x - M.face * 74, r, this.W - r); { const s = this.out2({ x, y: M.y - r }); stands(s.x, s.y, r * this.z); } c.save(); c.translate(x, M.y - r); try { g.gifts.pet(c, r, t, { face: M.face, mood: me.mood === 'sleep' ? 'sleep' : 'calm', walking }); } catch { /* shy */ } c.restore(); }
  },
  // The house, cut open: roof, walls, what is on them, and the ground it stands on.
  shell(c, t, W, P, Q) {
    const A = this.air, l = (g.full.x - this.x0) / this.z, r = l + g.full.w / this.z, top = (g.full.y - this.y0) / this.z, end = (g.full.y + g.full.h - this.y0) / this.z; if (A.night) for (let i = 0; i < 60; i++) { c.fillStyle = '#fff'; c.globalAlpha = .4 + .3 * Math.sin(t * 2 + i); c.beginPath(); c.arc(lerp(l, r, (hash(i, 1) + 1) / 2), lerp(top, 0, (hash(i, 2) + 1) / 2), 3, 0, TAU); c.fill(); } c.globalAlpha = 1;
    for (const [y, col, k] of [[FLOOR - 190, A.hill, .006], [FLOOR - 14, A.turf, .011]]) { c.fillStyle = col; c.beginPath(); c.moveTo(l, end); for (let i = 0; i <= 40; i++) { const x = lerp(l, r, i / 40); c.lineTo(x, y + Math.sin(x * k) * 26); } c.lineTo(r, end); c.fill(); }
    const L = (d, w, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(d instanceof Path2D ? d : new Path2D(d)); }, up = 190; const chim = new Path2D(`M${W * .2}-${WALL + up * .3}V-${WALL + up + 70}H${W * .2 + 84}V-${WALL + up * .3}Z`); c.fillStyle = '#c9574a'; c.fill(chim); L(chim, 9); if (save.home.at.stove) for (let i = 0; i < 4; i++) { const z = (t * .22 + i / 4) % 1; c.globalAlpha = (1 - z) * .9; c.fillStyle = '#fff'; c.fill(blob(W * .2 + 42 + z * 90 + Math.sin(z * 6 + i) * 14, -WALL - up - 90 - z * 170, 18 + z * 40, { shape: 'cloud', seed: i, n: 30 })); c.globalAlpha = 1; }
    const roof = new Path2D(`M-74-${WALL - 4}L70-${WALL + up}H${W - 70}L${W + 74}-${WALL - 4}Z`); c.fillStyle = '#ff5136'; c.fill(roof); c.save(); c.clip(roof); for (let y = 0; y < 4; y++) for (let x = -80; x < W + 80; x += 76) L(`M${x + y % 2 * 38} ${-WALL - up + y * 50}q38 44 76 0`, 5, '#d63a22'); c.restore(); L(roof, 10);
    const base = P.dark ? '#26234f' : mix(P.ground, '#7a4a2a', .45); c.save(); c.beginPath(); c.rect(0, -WALL, W, WALL); c.clip(); c.fillStyle = P.ground; c.fillRect(0, -WALL, W, WALL); P.draw(c, 0, -WALL, W, 0, t); c.restore(); c.save(); c.beginPath(); c.rect(0, 0, W, FLOOR); c.clip(); c.fillStyle = Q.ground; c.fillRect(0, 0, W, FLOOR); Q.draw(c, 0, 0, W, FLOOR, t); c.restore(); c.fillStyle = base; c.fillRect(0, -20, W, 20); L(`M0-20H${W}`, 3.5); L(`M0 0H${W}`, 6);
    const wall = new Path2D(); wall.rect(-12, -WALL - 6, W + 24, WALL + FLOOR + 18); L(wall, 30); L(wall, 14, PAPER);
  },
};
g.home = home;
