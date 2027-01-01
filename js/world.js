// The scene that plays a world: room after room, then a present.
import { g, drift } from './game.js';
import { sound } from './sound.js';
import { together } from './two.js';
import { hero } from './critter.js';
import { finish, add, mark, count, roomDone, worldDone, save, keep, url } from './save.js';
import { ease, clamp, lerp, dist } from './util.js';
import { blob, print } from './ink.js';
import { Letters } from './letters.js';
import { worlds } from './worlds/index.js';
import { WHO } from './wardrobe.js';
import { INSTEAD, accessories, covered } from './closet.js';
import { PETS } from './pets.js';
import { take } from './pens.js';
import { PAR } from './par.js';
import { FOUND, OWN, NEAT, marksOf } from './score.js';
import { parcels } from './home/things.js';
import { TIERS, aim, known, least, medal, pace, smooth, swift, tier } from './mastery.js';
import { tell } from './feats.js';
import * as why from './why.js';
import { along } from './company/along.js';

const $ = id => document.getElementById(id);
const WORN = ['sixes', 'tangle', 'crowds', 'pairs', 'paint', 'ripples', 'trees', 'hands', 'arrows', 'visits', 'rivers', 'disguises', 'walk', 'dot']; // who goes over whom, back to front
const worn = keep => WORN.map(id => worlds[id]).filter(w => w?.gift && keep(w)).map(w => w.gift);
// Everything the dot has on. Who it is today and who comes along travel with the clothes, so that whoever draws the hero draws the whole of it.
// now: a present that has just arrived. It goes on whatever else is in its place.
const outfit = (keep, now) => { const L = { ...save.look, [INSTEAD[now]]: 'none' }; return Object.assign(worn(w => keep(w) && !L.off.includes(w.id) && !covered(w.id, L)), { who: WHO[L.who], pet: PETS[L.pet] ?? worlds[L.pet]?.pet }, accessories(L)); };
export const wear = () => { g.gifts = outfit(worldDone); sound.voice = save.look.voice; take(save.look.pen); };

const TRIES = 3, FIRST = ['', 'one more try of your own first.', 'two more tries of your own first.', 'three tries of your own first.']; // the pointing hand waits for this many touches, and after it has helped, for as many again
export const world = {
  whose(p) { return this.level?.whose?.(p); },
  get hands() { return this.level?.hands ?? true; }, // with two people here, the arrow keys are somebody's hand (js/two.js), unless the room wants the keys for itself
  // Can both of them hold something at once? Yes, where the Stage does all the touching. A room that listens to fingers itself says `both: true` if it remembers nothing between one touch and the next.
  get both() { const L = this.level, S = g.stage; return !!L && !!S && (L.both ?? S.both ?? !(L.down || L.move || L.up || S.on.move)); },
  enter(w, i = 0, { hello = i === 0 } = {}) { this.w = w; this.help = false; if (!w.guest && !w.company) { save.at = w.id; keep(); } $('hud').hidden = false; wear(); this.room(i, hello); },
  leave() { along.leave(); tally(null); $('pace').hidden = true; why.leave(); this.i = -1; this.due = this.ringing = g.rush = false; sound.scale = [0, 2, 4, 7, 9]; sound.root = 50; this.level = null; },
  room(i, hello) {
    const { w } = this; g.clear(); if (i !== this.i || this.won) { this.help = false; this.came = g.t; this.tries = 0; this.last = null; } /* beginning again is not a way to forget the hand, unless it is solved already */ this.i = i; this.touches = 0; this.since = g.t; tally(null); this.won = this.ringing = g.rush = false; this.next = null; g.setPal(w.pal); sound.scale = w.scale ?? [0, 2, 4, 7, 9]; sound.root = w.root ?? 50; g.seed = i * 31 + w.id.length * 7;
    $('b-next').hidden = $('b-nope').hidden = true; g.say(''); g.stage = null; this.level = null;
    const L = w.rooms[i](g) ?? {}; this.level = L; $('b-nope').hidden = !L.nope; $('b-hint').hidden = !L.hint; this.lock(); this.pips(); this.again = !w.guest && roomDone(w.id, i); this.told = 0; this.pace(); along.enter(w, L); why.enter(w, i, { solved: roomDone(w.id, i), bell: !!L.nope }); url(w.hash ?? `#${w.id}-${i + 1}`);
    if (hello) g.shout(w.name, { sec: 1 });
  },
  pips() { const { w, i } = this; $('pips').replaceChildren(...w.rooms.map((_, k) => { const b = document.createElement('button'), done = roomDone(w.id, k), t = tier(save, w.id, k); b.className = done ? `done ${TIERS[t] || (marksOf(save, w.id, k) === 7 ? 'full' : '')}` : ''; if (k === i) b.setAttribute('aria-current', 'step'); b.disabled = !(done || k === i || w.free || save.open || (w.may ? w.may(k) : k && roomDone(w.id, k - 1))); b.setAttribute('aria-label', `Room ${k + 1}${done ? `, ${TIERS[t] || 'solved'}` : ''}`); b.onclick = () => g.iris(0, 0, w.pal.ground, () => this.room(k)); return b; })); },
  // A room calls g.win() when it is solved. say: closing line. words: ids to catch. quiet: skip the cheering.
  win({ say, words = [], quiet = false } = {}) {
    if (this.won) return; this.won = true; along.leave(); this.lock(); const more = words.filter(id => add('words', id)), { w, i } = this, last = i === w.rooms.length - 1, was = worldDone(w), T = tier(save, w.id, i), knew = known(save, w.id), had = parcels(save); finish(w.id, i); this.pace(); g.ghost(null);
    const { n: used, par, of } = this.level.count?.() ?? { n: this.touches, par: this.par }, bits = FOUND | (this.help ? 0 : OWN) | ((w.neat ? w.neat(i) : used <= par) ? NEAT : 0) /* neat: a world may have a better idea than few touches */, fresh = mark(w.id, i, bits, w.garden ? null : used) /* nobody counts touches in the garden, so there is no best either. Not even 0, which is a number */, news = { id: w.id, room: i, bits, touches: used, // a room may count something else than touches: count: () => ({ n, par, of })
      secs: g.t - this.since, stayed: g.t - this.came, fresh, pair: together() }; this.pips(); w.won?.(marksOf(save, w.id, i)); const came = parcels(save).filter(x => !had.includes(x)); // something for the home
    if (w.guest); else if (this.help) { save.tally.streak = 0; keep(); } else if (fresh & OWN) count('streak');
    if (!was && worldDone(w)) { this.due = true; if (w.pet && !w.company) { save.look.pet = w.id; keep(); } } // a present is due: also to those who press again first
    g.after(quiet ? .4 : 1, () => !g.layer && this.next && (!w.home || w.drops) && tally({ bits, fresh, touches: used, par, of, best: least(save, w, i), tier: w.guest ? 0 : pace(w.id, i, used), was: T, aim: aim(w.id, i, pace(w.id, i, used)), known: !knew && known(save, w.id) && w.name, third: w.garden && ['you asked', 'now ask'], came })); if (!w.guest) tell('win', news); if (more.length) tell('word', { ids: more }); if (!was && worldDone(w)) tell('world', { id: w.id }); // at once: whoever hurries on must not lose it. The sticker itself waits for a quiet moment
    if (say) g.say(say); why.solved(); $('b-nope').hidden = true; if (!quiet) { sound.win(); g.stage?.cheer(); g.party(); }
    this.next = () => {
      this.next = null; g.ghost(null); $('b-next').hidden = true; const list = words.map(id => w.words.find(x => x.id === id)).filter(Boolean);
      const go = () => { const x = list.shift(); tally(null); if (x) reveal(w, x, go); else if (this.due && (w.gift || w.pet)) { this.due = false; wear(); present(w, () => this.home()); } else if (last || w.garden) this.home(); /* there the player says what comes next */ else g.iris(0, 0, w.pal.ground, () => { g.layer = null; this.room(i + 1); }); }; go();
    };
    g.after(quiet ? .2 : .7, () => { $('b-next').hidden = false; });
  },
  home() { this.w.home ? this.w.home() : g.toMap(save.at, this.w.guest); },
  get par() { return PAR[this.w.id]?.[this.i] ?? this.level?.par ?? Infinity; }, // how few touches count as swift
  // Ringing the bell: "this cannot be done".
  async nope() {
    const N = this.level?.nope; if (!N || this.won || g.layer || this.ringing) return; this.ringing = true; $('b-nope').hidden = true; g.ghost(null); const at = this.level;
    if (N.truth === null) { sound.noise(.08, 240, .3); tell('bell', { truth: null }); if (g.stage) { g.stage.locked = true; g.stage.press = null; } g.say(''); await g.wait(1); g.rush = true; await N.proof?.(g); this.ringing = g.rush = false; if (at === this.level) this.win(N.after ?? {}); return; } // a question nobody has answered: the bell makes no sound
    sound.bell();
    if (N.truth) { if (g.stage) { g.stage.locked = true; g.stage.press = null; } g.say(''); if (!this.w.guest) { add('bells', `${this.w.id}-${this.i + 1}`); tell('bell', { truth: true }); } await g.shout('nope!', { sec: .9 }); g.rush = true; await N.proof?.(g); this.ringing = g.rush = false; if (at === this.level) this.win(N.after ?? {}); }
    else { if (!this.w.guest) tell('bell', { truth: false, n: count('wolf') }); await g.shout('hmm', { sec: .5 }); this.ringing = false; this.tried(); g.say(N.tease ?? 'it can be done. promise.'); $('b-nope').hidden = this.won; }
  },
  // How many more tries before the hand will point. The button shows them as three dots that fill up.
  get wait() { return this.won ? 0 : Math.max(0, TRIES - this.tries); },
  lock() { const n = this.wait, b = $('b-hint'); b.dataset.wait = n; b.setAttribute('aria-disabled', n > 0); b.setAttribute('aria-label', n ? `Show me a move. Not yet: ${n} more ${n === 1 ? 'try' : 'tries'}` : 'Show me a move'); },
  notyet() { // says so for a moment, and then again what it said before
    const b = $('b-hint'), el = $('say'), str = FIRST[this.wait]; if (!FIRST.includes(el.textContent)) this.line = el.textContent; const was = this.line; sound.no(); b.classList.remove('shut'); void b.offsetWidth; b.classList.add('shut'); g.say(str); const n = this.nags = (this.nags ?? 0) + 1; g.after(2.4, () => { if (n === this.nags && el.textContent === str) g.say(was); });
  },
  hint() { if (this.ringing || g.layer) return; if (this.wait) return this.notyet(); const h = this.level?.hint?.(); if (h?.length) { if (!this.won) { this.help = true; this.tries = 0; this.lock(); } g.ghost(h); } else g.stage?.nodes.forEach((n, i) => { if (i < 40) g.stage.boop(n, .6); }); /* nothing to show: at least a wobble */ },
  update(dt) { if (g.layer) return; this.level?.update?.(dt); if (!this.ringing) why.update(dt); },
  draw(ctx, t) { const { w, level: L } = this; w.backdrop ? w.backdrop(ctx, g.full, t, w.pal) : drift(ctx, g.full, t, w.pal, w.id.length); L?.under?.(ctx, t); g.stage?.draw(ctx); L?.over?.(ctx, t); if (L) along.draw(ctx, t); },
  touch() { why.touched(); if (!this.won && !this.ringing) { this.touches++; this.pace(); } },
  // Whoever comes back to a room that is solved already sees how it is going: how many touches so far, and how many the best way still allows. The first time nobody is told that anybody counts.
  pace() {
    const el = $('pace'), { w, i, touches: n } = this, s = swift(w.id, i), t = pace(w.id, i, n); el.hidden = !this.again || this.won || !s; if (el.hidden) return;
    const of = t === 3 ? s : t === 2 ? smooth(s) : 0, b = document.createElement('b'); b.textContent = of ? `${n} / ${of}` : n; el.innerHTML = medal(t); el.append(b); el.className = TIERS[t]; el.setAttribute('aria-label', `${n} touches. ${of ? `${TIERS[t]} is ${of} or fewer` : TIERS[t]}`);
    if (t !== this.told) { this.told = t; hear(of ? `${TIERS[t]}: up to ${of} touches` : TIERS[t]); } // whoever only listens hears when it changes, not every touch
  },
  // One more try. Drumming on one spot is a single try, however long it goes on.
  tried(p) { if (this.won || this.ringing) return; const l = this.last, t = performance.now(); this.last = { p, t }; /* real time: the game's own clock is slow where the machine is */ if (p && l?.p && t - l.t < 1e3 && dist(p, l.p) < 40) return; this.tries++; this.lock(); },
  // Was that touch an attempt at something? A finger on bare ground is not, unless bare ground does something here, or the room looks after its own touching and nobody can tell.
  meant() { const S = g.stage, L = this.level ?? {}; if (!S || L.down || L.move || L.up || S.on.move) return true; const P = S.press; return !S.locked && !!P && !!(P.n || P.e || S.opts.cut || S.on.tapEmpty); },
  down(p) { this.touch(); along.touch(p); const own = this.level?.down?.(p) === true; if (!own) g.stage?.down(p); if (own || this.meant()) this.tried(p); }, move(p) { if (this.level?.move?.(p) !== true) g.stage?.move(p); },
  // lost: the finger was taken away, not lifted. A room that holds something itself, outside of the Stage, puts it back in `lost`, and nothing has happened.
  up(p, lost) { const L = this.level; if ((lost && L?.lost ? L.lost(p) : L?.up?.(p)) !== true) g.stage?.up(p); },
  key(k) { if (k === 'Escape' && !(g.stage?.carry || g.stage?.sel || g.stage?.cursor)) { this.home(); return true; } if (k === 'Enter' && this.next && !g.stage?.cursor) { this.next(); return true; } if (k === 'n' && !$('b-nope').hidden) { this.nope(); return true; } if (k === 'Enter' || k === ' ') { this.touch(); const n = g.stage?.cursor; this.tried({ x: n?.x ?? 0, y: n?.y ?? 0 }); } return this.level?.key?.(k) || this.grow(k) || g.stage?.key(k); },
  // By keyboard: a chosen dot, and an arrow towards nobody, pulls out a line with somebody new on it.
  grow(k) {
    const S = g.stage, a = S?.sel, D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!D || !a || !S.opts.birth || !S.opts.link || S.locked) return false;
    if (S.nodes.some(n => { const x = n.x - a.x, y = n.y - a.y, f = x * D[0] + y * D[1]; return n !== a && !n.ghost && f > 4 && Math.abs(x * D[1]) + Math.abs(y * D[0]) < f; })) return false;
    S.sel = null; S.press = { n: a, moved: true }; S.up({ x: a.x + D[0] * 170, y: a.y + D[1] * 170 }); return true;
  },
  resize() { this.level?.resize?.(); perch(); },
};
g.win = o => world.win(o);
$('b-map').onclick = () => { sound.unlock(); sound.tick(); g.layer?.close ? g.layer.close() : (g.scene?.buttons ?? world).home(); };
$('b-again').onclick = () => { if (g.veil) return; sound.unlock(); sound.whoosh(.2); g.layer = null; g.scene?.buttons ? g.scene.buttons.again() : world.room(world.i); }; // buttons: a scene that borrows them (js/company/sheet.js)
$('b-hint').onclick = () => { sound.unlock(); sound.tick(); world.hint(); };
$('b-nope').onclick = () => { sound.unlock(); (g.scene?.buttons ?? world).nope(); };
$('b-next').onclick = () => { sound.unlock(); $('c').focus({ preventScroll: true }); if (!g.veil) world.next?.(); };

// What it was worth, under the picture: how it went and what that adds, whether anybody helped, and how few touches the next one up takes. o: null hides it.
// A page of the day has no tiers. It has three drops of ink instead: found it, by yourself, in few touches.
const DROP = '<svg viewBox="0 0 30 38"><path d="M15 3C19 11 27 17 27 25a12 11 0 0 1-24 0C3 17 11 11 15 3Z"/></svg>';
const hear = s => { $('heard').textContent = s; };
const HOUSE = '<svg viewBox="0 0 30 38"><path d="M3 19 15 7l12 12M6 17v16h18V17"/></svg>';
export function tally(o) {
  const el = $('tally'); if (!o) { el.hidden = true; hear(''); return; }
  const { bits, fresh, touches, par, best, of = 'touch', tier = 0, was = 0, aim = 0, known, third, came = [] } = o, n = k => `${k} ${of}${k === 1 ? '' : of.endsWith('ch') ? 'es' : 's'}`, say = ['found it', bits & OWN ? 'by yourself' : 'with a hand', third ? third[bits & NEAT ? 0 : 1] : bits & NEAT ? n(touches) : `${n(touches)}. neat is ${par}`], more = tier ? Math.max(0, tier - was) : 0, up = more > 0;
  if (tier) { say[0] = TIERS[tier] + (up ? ` +${more}` : tier < was ? ' this time' : ''); say[2] = tier < was && best < touches ? `${n(touches)}. your best is ${best}` : aim ? `${n(touches)}. ${TIERS[tier + 1]} is ${aim}` : n(touches); if (known) say.push(`you know ${known} by heart`); if (came.length) say.push(`${came.length === 1 ? 'a parcel' : `${came.length} parcels`} for your home`); }
  hear(say.join(', ')); // drops as well as tiers
  el.replaceChildren(...say.map((str, k) => { const s = document.createElement('span'), i = document.createElement('i'), b = [FOUND, OWN, NEAT][k], home = came.length && k === say.length - 1, lit = tier && k !== 1 ? k ? k > 2 : up : fresh & b; s.className = (bits & b ? 'got' : '') + (lit ? ' new' : ''); s.style.setProperty('--k', k); s.innerHTML = home ? HOUSE : tier && k !== 1 ? k === 2 ? '' : medal(k ? 3 : tier) : DROP; i.textContent = str; s.append(i); return s; })); el.setAttribute('aria-label', say.join(', ')); el.title = best < touches ? `your best: ${n(best)}` : ''; perch(); el.hidden = false;
  for (let k = 0; k < (tier ? more : 3); k++) if (tier || fresh & [FOUND, OWN, NEAT][k]) g.after(.25 + k * .22, () => sound.drop(k)); // one for every point, or for every drop
  if (known) g.after(1.1, () => sound.chord([0, 2, 4, 7], .1));
}

// The drops sit on top of what is being said, however long that is, and however long the next thing is. (Not getBoundingClientRect: the bubble may be in the middle of its jump. The last bit: it is a little crooked.)
const perch = () => { const el = $('say'); $('tally').style.bottom = `${innerHeight - $('foot').offsetTop - $('line').offsetTop - el.offsetTop + 5 + el.offsetWidth * .006}px`; };
new ResizeObserver(perch).observe($('say'));

// A word is caught: big springy letters, a living picture, one line.
export function reveal(w, x, done, { from = { x: 0, y: 0 } } = {}) { // w needs only a pal: presents out of the bottle come this way too
  const pal = { ...w.pal, ground: x.ground ?? w.pal.hues[0] }, make = from => new Letters(x.word ?? x.id, g.full.w * .84, g.full.h * .2, { top: 130, from });
  g.iris(from.x, from.y, pal.ground, () => {
    g.jobs.clear(); g.ghost(null); $('hud').hidden = true; $('b-next').hidden = $('b-nope').hidden = true; g.say(x.say); let L = make(g.calm ? .1 : 1), W = g.full.w, over = false; const born = g.t;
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
    g.jobs.clear(); g.ghost(null); const old = outfit(x => x !== w && worldDone(x), w.id), all = outfit(x => x === w || worldDone(x), w.id), born = g.t; let on = false, over = false; $('hud').hidden = true; g.say(w.thanks ?? (w.pet ? 'something followed you.' : 'a present.'));
    const end = () => { if (over || g.t - born < 1.6) return; over = true; $('b-next').hidden = true; done(); };
    g.after(1.1, () => { on = true; sound.win(); g.sparks(0, 0, 40); }); g.after(2, () => { $('b-next').hidden = false; world.next = end; });
    g.layer = {
      draw(ctx, t) { const F = g.full, q = t - born, r = Math.min(g.hw, g.hh) * .34; w.backdrop ? w.backdrop(ctx, F, t, w.pal) : drift(ctx, F, t, w.pal, 3); print(ctx, blob(0, r * 1.75, r * 1.3, { sy: .22, seed: 5 }), { fill: w.pal.shade?.[0] ?? '#0002', line: null, off: 0 });
        const fall = clamp(q / 1.1); if (!w.pet && !on) { ctx.save(); ctx.translate(0, -(1 - ease.in(fall)) * F.h); ctx.rotate((1 - fall) * 3); w.gift(ctx, r, t); ctx.restore(); }
        hero(ctx, 0, 0, r, t, { mood: on ? 'happy' : 'wow', look: g.pointer, gifts: on ? all : old, squash: on ? Math.exp(-(q - 1.1) * 5) * Math.sin((q - 1.1) * 26) * .22 : 0, hop: on ? Math.abs(Math.sin(q * 4)) * r * .16 : 0 });
        if (w.pet) { const f = ease.back(clamp((q - .5) / .9)), hop = on ? Math.abs(Math.sin(q * 5 + 1)) * r * .2 : 0; ctx.save(); ctx.translate(lerp(F.x + F.w + r, r * 2.1, f), r * 1.2 - hop); try { w.pet(ctx, r * .7, t, { face: -1, mood: on ? 'happy' : 'calm' }); } catch { /* shy */ } ctx.restore(); } }, // in front, or fourteen presents would hide it
      up: end, down() {}, move() {}, close: end, key(k) { if (['Enter', ' ', 'Escape'].includes(k)) { end(); return true; } },
    };
  });
}
