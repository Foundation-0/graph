// The scene that plays a world: room after room, then a present.
import { g, drift } from './game.js';
import { sound } from './sound.js';
import { hero } from './critter.js';
import { finish, add, roomDone, worldDone, save, keep, url } from './save.js';
import { ease, clamp } from './util.js';
import { blob, print } from './ink.js';
import { Letters } from './letters.js';
import { worlds } from './worlds/index.js';

const $ = id => document.getElementById(id);
const WORN = ['sixes', 'tangle', 'crowds', 'pairs', 'paint', 'ripples', 'trees', 'hands', 'arrows', 'visits', 'rivers', 'disguises', 'walk', 'dot']; // who goes over whom, back to front
const worn = keep => WORN.map(id => worlds[id]).filter(w => w?.gift && keep(w)).map(w => w.gift);
export const wear = () => { g.gifts = worn(worldDone); };

export const world = {
  enter(w, i = 0, { hello = i === 0 } = {}) { this.w = w; save.at = w.id; keep(); $('hud').hidden = false; wear(); this.room(i, hello); },
  leave() { this.ringing = g.rush = false; sound.scale = [0, 2, 4, 7, 9]; sound.root = 50; this.level = null; },
  room(i, hello) {
    const { w } = this; g.clear(); this.i = i; this.won = this.ringing = g.rush = false; this.next = null; g.setPal(w.pal); sound.scale = w.scale ?? [0, 2, 4, 7, 9]; sound.root = w.root ?? 50; g.seed = i * 31 + w.id.length * 7;
    $('b-next').hidden = $('b-nope').hidden = true; g.say(''); g.stage = null; this.level = null;
    const L = w.rooms[i](g) ?? {}; this.level = L; $('b-nope').hidden = !L.nope; $('b-hint').hidden = !L.hint; this.pips(); url(`#${w.id}-${i + 1}`);
    if (hello) g.shout(w.name, { sec: 1 });
  },
  pips() { const { w, i } = this; $('pips').replaceChildren(...w.rooms.map((_, k) => { const b = document.createElement('button'), done = roomDone(w.id, k); b.className = done ? 'done' : ''; if (k === i) b.setAttribute('aria-current', 'step'); b.disabled = !(done || k === i || save.open || (k && roomDone(w.id, k - 1))); b.setAttribute('aria-label', `Room ${k + 1}${done ? ', solved' : ''}`); b.onclick = () => g.iris(0, 0, w.pal.ground, () => this.room(k)); return b; })); },
  // A room calls g.win() when it is solved. say: closing line. words: ids to catch. quiet: skip the cheering.
  win({ say, words = [], quiet = false } = {}) {
    if (this.won) return; this.won = true; words.forEach(id => add('words', id)); const { w, i } = this, last = i === w.rooms.length - 1, was = worldDone(w); finish(w.id, i); this.pips(); g.ghost(null);
    if (say) g.say(say); $('b-nope').hidden = true; if (!quiet) { sound.win(); g.stage?.cheer(); g.party(); }
    this.next = () => {
      this.next = null; $('b-next').hidden = true; const list = words.map(id => w.words.find(x => x.id === id)).filter(Boolean);
      const go = () => { const x = list.shift(); if (x) reveal(w, x, go); else if (!was && w.gift && worldDone(w)) { wear(); present(w, () => this.home()); } else if (last) this.home(); else g.iris(0, 0, w.pal.ground, () => { g.layer = null; this.room(i + 1); }); }; go();
    };
    g.after(quiet ? .2 : .7, () => { $('b-next').hidden = false; });
  },
  home() { g.toMap(save.at); },
  // Ringing the bell: "this cannot be done".
  async nope() {
    const N = this.level?.nope; if (!N || this.won || g.layer || this.ringing) return; this.ringing = true; $('b-nope').hidden = true; sound.bell(); g.ghost(null); const at = this.level;
    if (N.truth) { if (g.stage) { g.stage.locked = true; g.stage.press = null; } g.say(''); add('bells', `${this.w.id}-${this.i + 1}`); await g.shout('nope!', { sec: .9 }); g.rush = true; await N.proof?.(g); this.ringing = g.rush = false; if (at === this.level) this.win(N.after ?? {}); }
    else { await g.shout('hmm', { sec: .5 }); this.ringing = false; g.say(N.tease ?? 'it can be done. promise.'); $('b-nope').hidden = this.won; }
  },
  hint() { if (this.ringing || g.layer) return; const h = this.level?.hint?.(); if (h?.length) g.ghost(h); else g.stage?.nodes.forEach((n, i) => { if (i < 40) g.stage.boop(n, .6); }); /* nothing to show: at least a wobble */ },
  update(dt) { if (!g.layer) this.level?.update?.(dt); },
  draw(ctx, t) { const { w, level: L } = this; w.backdrop ? w.backdrop(ctx, g.full, t, w.pal) : drift(ctx, g.full, t, w.pal, w.id.length); L?.under?.(ctx, t); g.stage?.draw(ctx); L?.over?.(ctx, t); },
  down(p) { if (this.level?.down?.(p) !== true) g.stage?.down(p); }, move(p) { if (this.level?.move?.(p) !== true) g.stage?.move(p); }, up(p) { if (this.level?.up?.(p) !== true) g.stage?.up(p); },
  key(k) { if (k === 'Escape' && !(g.stage?.carry || g.stage?.sel || g.stage?.cursor)) { this.home(); return true; } if (k === 'Enter' && this.next && !g.stage?.cursor) { this.next(); return true; } if (k === 'n' && !$('b-nope').hidden) { this.nope(); return true; } return this.level?.key?.(k) || this.grow(k) || g.stage?.key(k); },
  // By keyboard: a chosen dot, and an arrow towards nobody, pulls out a line with somebody new on it.
  grow(k) {
    const S = g.stage, a = S?.sel, D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!D || !a || !S.opts.birth || !S.opts.link || S.locked) return false;
    if (S.nodes.some(n => { const x = n.x - a.x, y = n.y - a.y, f = x * D[0] + y * D[1]; return n !== a && !n.ghost && f > 4 && Math.abs(x * D[1]) + Math.abs(y * D[0]) < f; })) return false;
    S.sel = null; S.press = { n: a, moved: true }; S.up({ x: a.x + D[0] * 170, y: a.y + D[1] * 170 }); return true;
  },
  resize() { this.level?.resize?.(); },
};
g.win = o => world.win(o);
$('b-map').onclick = () => { sound.unlock(); sound.tick(); g.layer?.close ? g.layer.close() : world.home(); };
$('b-again').onclick = () => { if (g.veil) return; sound.unlock(); sound.whoosh(.2); g.layer = null; world.room(world.i); };
$('b-hint').onclick = () => { sound.unlock(); sound.tick(); world.hint(); };
$('b-nope').onclick = () => { sound.unlock(); world.nope(); };
$('b-next').onclick = () => { sound.unlock(); $('c').focus({ preventScroll: true }); if (!g.veil) world.next?.(); };

// A word is caught: big springy letters, a living picture, one line.
export function reveal(w, x, done, { from = { x: 0, y: 0 } } = {}) {
  const pal = { ...w.pal, ground: x.ground ?? w.pal.hues[0] }, make = from => new Letters(x.word ?? x.id, g.full.w * .84, g.full.h * .2, { top: 130, from });
  g.iris(from.x, from.y, pal.ground, () => {
    g.jobs.clear(); $('hud').hidden = true; $('b-next').hidden = $('b-nope').hidden = true; g.say(x.say); let L = make(g.calm ? .1 : 1), W = g.full.w, over = false; const born = g.t;
    const end = () => { if (over || g.t - born < .5) return; over = true; sound.pop(4); $('b-next').hidden = true; $('hud').hidden = g.scene !== world; done(); };
    g.after(.9, () => { if (!over && g.layer === layer) { $('b-next').hidden = false; world.next = end; } });
    const layer = g.layer = {
      update(dt) { const p = g.pointer; if (W !== g.full.w) { W = g.full.w; L = make(0); } L.update(dt, p && { x: p.x, y: p.y + g.hh * .72 }); },
      draw(ctx, t) { ctx.fillStyle = pal.ground; const F = g.full; ctx.fillRect(F.x, F.y, F.w, F.h); const k = Math.min(g.hw * .8, g.hh * .62) / 100, f = ease.back(clamp((t - born) * 2)); ctx.save(); ctx.translate(0, g.hh * .24); ctx.scale(k * f, k * f); ctx.fillStyle = '#fffdf6'; ctx.fill(blob(0, 0, 100, { shape: 'blob', seed: 4, n: 40 })); try { x.mini?.(ctx, t - born, w.pal); } catch (e) { if (!layer.bad) { layer.bad = true; console.error(e); } } ctx.restore(); L.draw(ctx, 0, -g.hh * .72); },
      up: end, down() {}, move() {}, close: end, key(k) { if (['Enter', ' ', 'Escape', 'ArrowRight'].includes(k)) { end(); return true; } },
    };
    sound.chord([...sound.home(), sound.scale.length], .09);
  }, { hold: .05 });
}
// The end of a world: the hero grows something new.
function present(w, done) {
  g.iris(0, 0, w.pal.ground, () => {
    g.jobs.clear(); const old = worn(x => x !== w && worldDone(x)), all = worn(x => x === w || worldDone(x)), born = g.t; let on = false, over = false; $('hud').hidden = true; g.say('a present.');
    const end = () => { if (over || g.t - born < 1.6) return; over = true; $('b-next').hidden = true; done(); };
    g.after(1.1, () => { on = true; sound.win(); g.sparks(0, 0, 40); }); g.after(2, () => { $('b-next').hidden = false; world.next = end; });
    g.layer = {
      draw(ctx, t) { const F = g.full, q = t - born, r = Math.min(g.hw, g.hh) * .34; w.backdrop ? w.backdrop(ctx, F, t, w.pal) : drift(ctx, F, t, w.pal, 3); print(ctx, blob(0, r * 1.75, r * 1.3, { sy: .22, seed: 5 }), { fill: w.pal.shade?.[0] ?? '#0002', line: null, off: 0 });
        const fall = clamp(q / 1.1); if (!on) { ctx.save(); ctx.translate(0, -(1 - ease.in(fall)) * F.h); ctx.rotate((1 - fall) * 3); w.gift(ctx, r, t); ctx.restore(); }
        hero(ctx, 0, 0, r, t, { mood: on ? 'happy' : 'wow', look: g.pointer, gifts: on ? all : old, squash: on ? Math.exp(-(q - 1.1) * 5) * Math.sin((q - 1.1) * 26) * .22 : 0, hop: on ? Math.abs(Math.sin(q * 4)) * r * .16 : 0 }); },
      up: end, down() {}, move() {}, close: end, key(k) { if (['Enter', ' ', 'Escape'].includes(k)) { end(); return true; } },
    };
  });
}
