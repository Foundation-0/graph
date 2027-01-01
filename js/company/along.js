// Whoever comes along sits on the speech line and, if one has played with it, helps: touch it, and it shows what it knows. Touch it again, and it stops.
import { g } from '../game.js';
import { sound } from '../sound.js';
import { PETS } from '../pets.js';
import { count, roomDone, save } from '../save.js';
import { CREW } from './index.js';
import { TRICKS, net, some, stand } from './tricks.js';

const $ = id => document.getElementById(id); const FROM = ['duckling', 'bee', 'ghost']; /* they begin where one is */ let on = false, since = 0, last = null, may = false, was = '', shown = '';
// Its first room is where one learns what it does. After that it does it everywhere
export const learned = () => { const id = save.look.pet; return Object.hasOwn(TRICKS, id ?? '') && roomDone(id, 0) ? id : null; };
const view = () => TRICKS[may].see(net(g.stage), stand(g.stage, last));
export const along = {
  get on() { return on; }, get view() { return may && g.stage ? view() : null; },
  // w: the world, L: the room. A room can say `trick: false` if its lines are not what it seems
  enter(w, L) { on = false; last = null; may = w.company || L.trick === false ? null : learned(); this.show(); },
  leave() { on = false; may = null; this.show(); },
  show() { const b = $('b-pal'), ok = !!may && some(g.stage); b.hidden = !ok; if (!ok) { on = false; return; } const name = CREW.find(a => a.id === may).name; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `Ask the ${name}`); b.classList.toggle('on', on); b.classList.toggle('new', !save.tally.trick); },
  // What it says stays until it is said otherwise, or it stops
  tell() { const s = TRICKS[may].say(view()); if (s !== shown) { shown = s; g.say(s); } },
  press() { if (!may || g.layer || g.veil) return; on = !on; since = g.t; sound.pop(on ? 6 : 2); if (on) { count('trick'); was = $('say').textContent; shown = ''; this.tell(); } else if ($('say').textContent === shown) g.say(was); this.show(); },
  touch(p) { const n = g.stage?.hitNode(p); if (n && n !== last) { last = n; if (on && FROM.includes(may) && !g.stage.walker) { since = g.t; } } },
  draw(c, t) {
    const b = $('b-pal'); if (may && !b.hidden !== some(g.stage)) this.show(); if (b.hidden || !may) return; const k = b.firstElementChild, x = k.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, k.width, k.height); x.translate(k.width / 2, k.height * .6 - (on ? Math.abs(Math.sin(t * 5)) * 7 : 0)); try { PETS[may](x, k.width * .36, t, { face: 1, mood: on ? 'happy' : 'calm' }); } catch { /* shy */ }
    if (on) { if ($('say').textContent === shown) this.tell(); /* a line more, and the sentence is another one. But it never talks over the room */ c.save(); TRICKS[may].draw(c, view(), { age: g.t - since, t, S: g.stage }); c.restore(); }
  },
};
$('b-pal').onclick = () => { sound.unlock(); along.press(); };
