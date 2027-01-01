// A blank page, and whoever comes along sits beside it and looks. One draws whatever one likes: it sees in it what it always sees, and writes down what is new.
// The nine pages of its notebook are at the top (js/company/books.js). Touch an empty one, and it says what is missing there: that is something to draw, or something nobody can draw. Then the bell is right.
import { g, drift } from '../game.js';
import { sound } from '../sound.js';
import { INK, PAPER, blob, print, rope } from '../ink.js';
import { dist } from '../util.js';
import { count, keep, url } from '../save.js';
import { world } from '../world.js';
import { worlds } from '../worlds/index.js';
import { along } from './along.js';
import { BOOKS, found, full, has, page, rings } from './books.js';
import { gain } from './clothes.js';
import { CREW } from './index.js';
import { NUMBER } from './field.js';

const $ = id => document.getElementById(id), MOST = 12, lum = h => [1, 3, 5].reduce((s, i, k) => s + parseInt(h.slice(i, i + 2), 16) / 255 * [.3, .59, .11][k], 0), make = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); e.append(...kids); return e; };
const BELL = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 6v5M12 44c6-5 4-14 6-21 3-15 21-15 24 0 2 7 0 16 6 21Z"/><path d="M24 44a6 6 0 0 0 12 0"/></svg>';
// A net, small
export function small(cv, G) { const d = Math.min(2, devicePixelRatio || 1), c = cv.getContext('2d'), k = 40 * d; cv.width = cv.height = k; c.scale(k / 2.3, k / 2.3); c.translate(1.15, 1.15); const P = G.pos.map(([x, y]) => ({ x, y })); G.edges.forEach(([a, b]) => { c.beginPath(); c.moveTo(P[a].x, P[a].y); c.lineTo(P[b].x, P[b].y); c.lineWidth = .1; c.strokeStyle = INK; c.stroke(); }); P.forEach(p => { c.beginPath(); c.arc(p.x, p.y, .2, 0, 7); c.fillStyle = INK; c.fill(); }); }

export const sheet = {
  hands: true, both: true, // two people draw on the same page (js/two.js)
  get crown() { return this.id && innerWidth < 700 ? 54 : 0; }, // on a narrow screen the pages have a row of their own
  // home: where it goes afterwards
  enter(id, home) {
    count('book'); this.id = id; this.out = home; this.want = null; this.busy = false; this.name = CREW.find(a => a.id === id).name; const w = worlds[id]; g.setPal(w.pal); sound.scale = w.scale ?? [0, 2, 4, 7, 9]; sound.root = w.root ?? 50; $('hud').hidden = false; this.was = ['pips', 'b-hint', 'pace'].map(k => [$(k), $(k).hidden]); this.was.forEach(([e]) => { e.hidden = true; }); $('b-why').hidden = true;
    $('way').append(this.row = make('div', { id: 'book', role: 'group', 'aria-label': `The notebook of the ${this.name}` })); url(`#book-${id}`); this.row.classList.toggle('dim', lum(w.pal.ground) < .45); g.resize(); this.clear(); this.pages(); along.enter({ book: id }, {}); along.wrote = (P, got) => this.wrote(P, got); g.say(full(id) ? 'the book is full. there is always more to draw.' : BOOKS[id].ask);
    g.after(2.2, () => { const [n] = g.stage.nodes; if (g.stage.nodes.length === 1 && !this.busy && !this.want) g.ghost([{ from: n, to: { x: n.x + 170, y: n.y - 30 } }]); });
  },
  leave() { along.leave(); along.wrote = null; this.row.remove(); this.was.forEach(([e, h]) => { e.hidden = h; }); this.id = null; sound.scale = [0, 2, 4, 7, 9]; sound.root = 50; g.resize(); },
  // One dot to begin with
  clear() {
    along.away = false; const S = g.newStage({ link: true, birth: true, cut: true, r: 27, physics: { home: 60, spring: 9, damp: 7.5 } }); this.drawn(S.node({ u: 0, v: 0 })); along.from(null); const full = () => { if (S.nodes.length < MOST) return false; sound.no(); g.say(`${NUMBER[MOST]} dots. that is all it can keep an eye on.`); return true; };
    S.on.birth = (n, q) => dist(n, q) > n.r * 1.7 && !full(); S.on.born = n => this.drawn(n); S.on.change = () => this.changed();
    S.on.tapEmpty = p => { if (full()) return; const n = this.drawn(S.node(g.inside(p))); n.pop = 0; sound.pop(S.nodes.length % 8); this.changed(); };
    S.on.tap = n => { if (!S.sel && !S.around(n).length && S.nodes.length > 1) { S.remove(n); g.sparks(n.x, n.y, 5); sound.pop(1); this.changed(); } }; // touched twice, and it had nobody: then it goes
  },
  drawn(n) { n.hx = n.x; n.hy = n.y; n.sx = n.x; n.sy = n.y; return n; },
  // As soon as something is different the animal speaks again
  changed() { g.ghost(null); if (this.busy) return; along.away = false; this.bell(); along.tell(); },
  bell() { $('b-nope').hidden = !this.want || this.busy; },

  // ── its pages
  pages(news = []) {
    const { id, row } = this; row.replaceChildren(...BOOKS[id].pages.map(p => {
      const got = has(id, p.id), b = make('button', { 'aria-pressed': this.want === p, class: [got ? p.why ? 'never' : 'got' : 'not', news.includes(p) && 'new'].filter(Boolean).join(' '), 'aria-label': `${got ? p.why ? 'nobody can draw this: ' : 'found: ' : 'an empty page: '}${p.what}` });
      if (p.n !== undefined) b.append(make('b', {}, `${p.n}`)); else if (got && p.eg) { const cv = make('canvas', { 'aria-hidden': 'true' }); small(cv, p.eg); b.append(cv); } else if (!got) b.append(make('b', {}, '?')); if (got && p.why) b.insertAdjacentHTML('beforeend', BELL); b.onclick = () => { sound.unlock(); this.touch(p); }; return b;
    }));
  },
  touch(p) {
    if (this.busy || g.veil) return; const { id } = this; if (has(id, p.id)) { this.want = null; this.pages(); this.bell(); sound.pop(5); return p.why ? this.why(p) : g.say(p.so ? `${p.what.replace(/\.$/, '')}: ${p.so}` : p.what); }
    this.want = this.want === p ? null : p; sound.tick(); this.pages(); this.bell(); this.want ? g.say(`draw this: ${p.what}`) : along.tell();
  },
  why(p) { const on = this.say = {}; p.why.forEach((s, i) => i ? g.after(i * 3.4, () => this.say === on && g.say(s)) : g.say(s)); },
  wrote(P, got) {
    const was = this.want; if (P.includes(was)) this.want = null; this.pages(P); this.bell(); const S = g.stage; S.cheer(); P.forEach((p, i) => g.after(i * .15, () => g.sparks(0, -g.hh * .9, 10))); const so = P.find(p => p.so) ?? (P.includes(was) && { so: 'there it is.' });
    this.gift(got); if (full(this.id)) return this.done(); if (so) g.say(so.so);
  },
  // Three pages, or six: something to wear. It has put it on already, unless it was wearing something there
  gift(got) { for (const [i, l] of got.entries()) { const S = g.stage, { id } = this; g.after(2.6 + i * 4, () => { if (g.scene !== this || this.id !== id || g.stage !== S || this.busy) return; sound.sticker(); g.party(); g.say(`${NUMBER[l.by.pages]} pages. for the ${this.name}: ${l.name}. ${l.say}`); along.bubble(l.name); }); } },
  done() { sound.win(); g.party(); g.say(`every page is filled: with a net, or with a reason. there is a parcel for the ${this.name} at home.`); },

  // ── "this can not be"
  async nope() {
    const p = this.want, { id } = this; if (!p || this.busy || g.layer) return; this.busy = true; this.bell(); g.ghost(null); g.stage.locked = true; g.stage.press = null; sound.bell(); const before = found(id), R = rings(id, p.id), got = gain(id, before), here = () => g.scene === this && this.id === id;
    if (!R.true) { await g.shout('hmm', { sec: .5 }); if (!here()) return; this.busy = false; g.stage.locked = false; this.bell(); return g.say(`it can be done. ${NUMBER[R.dots]} dots are enough.`); }
    g.say(''); await g.shout('nope!', { sec: .9 }); if (!here()) return; this.want = null; await this.show(p); if (!here()) return; this.busy = false; g.stage.locked = false; this.pages(R.pages.map(q => page(id, q))); this.gift(got); full(id) ? this.done() : (sound.win(), g.stage.cheer());
  },
  // The reason, drawn line by line, while the animal looks at it. Afterwards it stays there, so that one can try to do better
  async show({ why, demo }) {
    this.clear(); along.away = true; const S = g.stage, on = S; S.locked = true; S.remove(S.nodes[0]); const N = demo.pos.map(([u, v]) => { const n = this.drawn(S.node(g.tall ? { u: v * .95, v: u * .8 } : { u: u * .7, v: v * .8 })); n.pop = 0; return n; }); along.from(N[demo.from ?? 0]); g.say(why[0]); await g.wait(1); const each = Math.max(.5, (why.length * 3.2 - 1) / demo.edges.length); let k = 0, s = 0;
    for (const [a, b] of demo.edges) { if (g.stage !== on) return; const q = Math.floor(++k / (demo.edges.length + 1) * why.length); if (q > s) g.say(why[s = q]); const e = S.edge(N[a], N[b], { grow: 0 }); g.tween(e, { grow: 1 }, .25); S.pluck(e, .8); await g.wait(each); } await g.wait(1.2);
  },

  get buttons() { return { home: () => this.home(), again: () => { if (this.busy) return; this.clear(); along.enter({ book: this.id }, {}); along.tell(); this.bell(); }, nope: () => this.nope() }; },
  home() { keep(); this.out(); },
  update() {},
  draw(c, t) { drift(c, g.full, t, g.pal, this.id.length); g.stage.draw(c); along.draw(c, t); },
  down(p) { along.touch(p); g.stage.down(p); }, move(p) { g.stage.move(p); }, up(p) { g.stage.up(p); },
  key(k) { const S = g.stage; if (k === 'Escape' && !(S.carry || S.sel || S.cursor)) { this.home(); return true; } if (k === 'n' && !$('b-nope').hidden) { this.nope(); return true; } if ((k === 'Enter' || k === ' ') && S.cursor && !S.cursor.a) along.from(S.cursor); return world.grow(k) || S.key(k); },
};
