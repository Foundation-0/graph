// The page of the day. Everybody who tears it off today finds the same graph on it, and the same question: what is the best you can do?
// Nobody is told how good the best is. When you think that nobody could do better, you ring the bell. (The mathematics is in js/day-maths.js.)
import { g } from './game.js';
import { world } from './world.js';
import { INK, PAPER, blob, boil, mix, print, text } from './ink.js';
import { critter } from './critter.js';
import { TAU, ease } from './util.js';
import { save, keep } from './save.js';
import { sound } from './sound.js';
import { tell } from './feats.js';
import { best, better, draft, ok, value } from './day-maths.js';

const $ = id => document.getElementById(id);
const LOOK = { // ground, hues, and how each question is put
  cats: { ground: '#ffb0a3', hues: ['#7a45e0', '#ffd400', '#fffdf6', '#3f6bff'], ask: 'seat as many cats as you can. neighbours fight.', bad: 'those two are fighting.', more: 'one more cat fits. somehow.', unit: 'cat', say: n => `${n} cats, and peace. nobody can seat more.` },
  lamps: { ground: '#2b3a8f', ink: PAPER, line: '#1d2a6b', hues: ['#ffd400', '#ff5fa2', '#7ed9ff', '#fffdf6'], ask: 'a lamp lights its neighbours too. use as few as you can.', bad: 'somebody is still in the dark.', more: 'fewer would do.', unit: 'lamp', say: n => `${n} lamps. fewer would leave somebody in the dark.` },
  camps: { ground: '#a5f0c5', hues: ['#ff5136', '#3f6bff', '#ffd400', '#fffdf6'], ask: 'a line is happy between red and blue. please as many as you can.', bad: '', more: 'more of them could be happy.', unit: 'happy line', say: (n, m) => n === m ? 'every single line is happy.' : `${n} happy lines out of ${m}. there is no pleasing the rest.` },
  walk: { ground: '#ffd400', hues: ['#ff4f9a', '#3f6bff', '#00b8a9', '#fffdf6'], ask: 'the longest walk you can. no dot twice.', bad: 'take a step first.', more: 'there is a longer one.', unit: 'step', say: n => `${n} steps. no walk here is longer.` },
  loops: { ground: '#d9c6ff', hues: ['#ff5136', '#00b8a9', '#ffd400', '#fffdf6'], ask: 'pop as few dots as you can, until no loop is left.', bad: 'there is still a loop.', more: 'fewer pops would do.', unit: 'pop', say: n => `${n} pops, no loops. nobody does it with fewer.` },
};
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const got = date => save.days.find(s => s.startsWith(date + ':'));

// A world with one room in it, made fresh. guest: it is not on any map.
function page(date) {
  const D = draft(date), L = LOOK[D.kind], [y, m, d] = date.split('-').map(Number), pal = { ink: INK, shade: [mix(L.ground, '#ffffff', .18), mix(L.ground, '#15110d', .07)], ...L }, tries = { n: 0 }; // claims that were good, but not the best. Beginning again does not take them back
  return { id: 'day', name: '', guest: true, pal, scale: [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 4, 5, 7, 9, 11]][D.seed % 3], root: 48 + D.seed % 7, words: [], rooms: [g => room(g, D, L, tries)],
    won(bits) { const n = (bits & 1) + (bits & 2 ? 1 : 0) + (bits & 4 ? 1 : 0), old = got(date), was = +old?.split(':')[1] || 0; if (n > was) { save.days = save.days.filter(s => s !== old); save.days.push(`${date}:${n}`); keep(); } tries.n = 0; tell('day', { drops: n, date }); badge(); },
    backdrop(ctx, F, t) { // the page itself: enormous numerals, as on a kitchen calendar
      const R = Math.min(F.w, F.h), a = boil.amp; boil.amp = 0; ctx.fillStyle = pal.shade[1]; ctx.fill(blob(F.x + F.w * .12, F.y + F.h * .9, R * .5, { shape: 'flower', n: 48, rot: t * .02 })); boil.amp = a;
      text(ctx, String(d), F.x + F.w * .5, F.y + F.h * .53, R * 1.12, { color: pal.shade[0], weight: 800, rot: -.05 }); text(ctx, ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'][m - 1] + ' ' + y, F.x + F.w * .5, F.y + F.h * .93, R * .07, { color: pal.shade[0], weight: 800 });
    } };
}
function room(g, D, L, tries) {
  const walk = D.kind === 'walk', S = g.newStage({ r: 32, move: false, walk, edge: { w: 8 } }), N = S.load(D.graph, { scale: .93, dy: .05 }), st = { on: N.map(() => 0), way: [] }, goal = best(D), E = D.graph.edges, camps = D.kind === 'camps';
  N.forEach((n, i) => { n.i = i; n.seed = D.seed % 60 + i; }); if (camps) st.on = N.map((_, i) => i % 3 === 0 ? 1 : 0); g.say(L.ask);
  const mine = () => walk ? st.way : st.on, now = () => value(D, mine()), fine = () => ok(D, mine());
  const feel = () => { // everybody shows how it is going
    N.forEach((n, i) => { const near = E.filter(e => e[0] === i || e[1] === i).map(e => e[0] === i ? e[1] : e[0]); n.mood = D.kind === 'cats' ? st.on[i] ? near.some(j => st.on[j]) ? 'grr' : 'happy' : 'calm' : D.kind === 'lamps' ? st.on[i] ? 'happy' : near.some(j => st.on[j]) ? 'calm' : 'sleep' : D.kind === 'loops' ? 'calm' : walk ? st.way.includes(i) ? 'happy' : 'calm' : near.filter(j => st.on[j] !== st.on[i]).length * 2 >= near.length ? 'happy' : 'sad'; if (camps) n.color = L.hues[st.on[i]]; });
    S.edges.forEach((e, k) => { const [a, b] = E[k]; e.dash = undefined; e.alpha = 1; e.color = L.line ?? PAPER; e.w = 8; if (D.kind === 'cats' && st.on[a] && st.on[b]) e.color = '#ff5136'; if (D.kind === 'lamps' && (st.on[a] || st.on[b])) e.color = L.hues[0]; if (camps) { const h = st.on[a] !== st.on[b]; e.color = h ? L.hues[2] : '#6fae8b'; e.w = h ? 10 : 5; } if (D.kind === 'loops' && (st.on[a] || st.on[b])) { e.alpha = .22; e.dash = [2, 13]; } if (walk) { const i = st.way.indexOf(a), j = st.way.indexOf(b); if (i >= 0 && j >= 0 && Math.abs(i - j) === 1) { e.color = L.hues[0]; e.w = 12; } } });
  };
  const flip = i => { st.on[i] = 1 - st.on[i]; S.boop(N[i], 1.5); if (D.kind === 'loops' && st.on[i]) g.sparks(N[i].x, N[i].y, 8); sound.note(now() + 2, .24); if (D.kind === 'cats' && N[i] && E.some(([a, b]) => (a === i || b === i) && st.on[a] && st.on[b])) sound.no(); feel(); };
  if (walk) {
    S.on.tap = n => { if (S.walker) return; st.way.push(n.i); S.putWalker(n); sound.boing(); feel(); }; S.on.canWalk = (e, a, b) => !st.way.includes(b.i) || b.i === st.way[st.way.length - 2]; S.on.step = (e, a, b) => { if (b.i === st.way[st.way.length - 2]) st.way.pop(); else st.way.push(b.i); sound.note(st.way.length, .2); feel(); };
  } else S.on.tap = n => flip(n.i);
  S.on.drawNode = (c, n) => { const on = st.on[n.i], y = n.y - n.hop; if (D.kind === 'cats') { if (!on) { print(c, blob(n.x, y + 2, n.r * 1.12, { sy: .62, seed: n.seed }), { fill: L.hues[n.i % 3], lw: 3.5 }); return true; } cat(c, n, y, g.t, L.hues[n.i % 3]); return true; }
    if (D.kind === 'lamps') { if (on) { c.fillStyle = '#ffd40038'; c.fill(blob(n.x, y, n.r * 2.2, { shape: 'star', n: 44, seed: n.i, rot: g.t * .2 })); } const lit = on || n.mood === 'calm'; critter(c, { ...n, y, hop: 0, color: on ? L.hues[0] : lit ? '#b98a2e' : '#3b4a9e' }, g.t, { line: INK, look: g.pointer }); return true; }
    if (D.kind === 'loops' && on) { c.strokeStyle = INK; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + n.i; c.moveTo(n.x + Math.cos(a) * 9, y + Math.sin(a) * 9); c.lineTo(n.x + Math.cos(a) * 19, y + Math.sin(a) * 19); } c.stroke(); return true; } };
  feel(); let shown = now(), pulse = 0;
  return {
    count: () => ({ n: tries.n + 1, par: 1, of: 'claim' }), update(dt) { const v = now(); if (v !== shown) { shown = v; pulse = 1; } pulse = Math.max(0, pulse - dt * 3); },
    over(c) { const v = now(), x = -g.hw + 54, y = -g.hh + 44, k = 1 + ease.out(pulse) * .3; c.save(); c.translate(x, y); c.scale(k, k); print(c, blob(0, 0, 40, { seed: 4, n: 20 }), { fill: PAPER, lw: 4 }); text(c, v, 0, 2, 46, { weight: 800 }); c.restore();},
    hint() { // one touch towards the nearest best answer
      const w = better(D, mine()); if (!w) return [{ from: g.unit({ clientX: innerWidth - 54, clientY: innerHeight - 54 }) }]; if (walk) return w.back !== undefined ? [{ from: N[w.back] }] : w.again ? [{ from: g.unit(mid('b-again')) }] : [{ from: N[w.next] }]; return [{ from: N[w.next] }]; },
    nope: { get truth() { return fine() && now() === goal; }, get tease() { tries.n += fine() ? 1 : 0; return fine() ? L.more : L.bad; },
      get after() { return { say: L.say(goal, E.length) }; }, async proof() { S.nodes.forEach((n, i) => g.after(i * .05, () => S.hop(n, 260))); sound.chord([0, 2, 4, 5, 7], .08); await g.wait(1.1); } },
  };
}
const mid = id => { const b = $(id).getBoundingClientRect(); return { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; };
function cat(c, n, y, t, color) { const r = n.r * 1.05, k = 1 + n.squash; c.save(); c.translate(n.x, y); c.scale(k, 2 - k); c.strokeStyle = INK; c.lineWidth = 13; c.lineCap = 'round'; const w = Math.sin(t * 2 + n.i) * 9; c.beginPath(); c.moveTo(r * .6, r * .5); c.quadraticCurveTo(r * 1.5, r * .5, r * 1.3 + w, -r * .3); c.stroke(); c.strokeStyle = color; c.lineWidth = 6.5; c.stroke(); for (const s of [-1, 1]) print(c, new Path2D(`M${s * r * .82} ${-r * .3}L${s * r * .78} ${-r * 1.22}L${s * r * .15} ${-r * .85}Z`), { fill: color, lw: 3.5, off: 1 }); c.restore(); critter(c, { ...n, y, hop: 0, r, color, shape: 'dot' }, t, { look: g.pointer }); }

export function badge() { $('day-n').textContent = new Date().getDate(); $('b-day').classList.toggle('done', !!got(today())); $('b-day').setAttribute('aria-label', `The page of the day${got(today()) ? ', done' : ''}`); }
export const day = {
  get ground() { return LOOK[draft(this.date ?? today()).kind].ground; }, date: null, // tests may pick another date
  enter() { const date = this.date ?? today(); if (save.day !== date) { save.day = date; for (const k of ['done', 'marks', 'best']) delete save[k].day; keep(); } g.go(world, page(date), 0, { hello: false }); }, draw() {},
};
