// What is this room about? A small “?” sits on the speech line. It opens a card with what to do, and once the room is solved, with why it is so (js/notes.js).
// Whoever is new in a room is also told aloud what to do, after the room has said its own first words; and again if nobody has touched anything for a while.
import { g } from './game.js';
import { sound } from './sound.js';
import { NOTES } from './notes.js';

const $ = id => document.getElementById(id), FIRST = 4.6, IDLE = 22, HUSH = 9, make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let R = null, card = null; // R: the room we are in
const STILL = { still: true, draw: (c, t) => g.scene?.draw(c, t), down: () => close(), up: (p, lost) => g.scene?.up?.(p, lost), /* a finger that was in the room already may let go */ key: k => { if (k === 'Escape' || k === 'Enter' || k === ' ') close(); return true; } }; // the room goes on being there, but its clock stands (see frame() in js/game.js)

export function enter(w, i, { solved = false, bell = false } = {}) { close(false); const note = (w.notes ?? NOTES[w.id])?.[i], b = $('b-why'); R = note ? { w, i, bell, solved, todo: note[0], why: note[1], told: solved, idle: 0 } : null; b.hidden = !R; face(solved); }
const face = now => { const b = $('b-why'); b.textContent = now ? 'why?' : '?'; b.classList.toggle('now', now); b.setAttribute('aria-label', now ? 'Why is that so?' : 'What is this room about?'); };
export function solved() { if (!R) return; R.solved = R.won = true; face(true); if (card) fill(); } // letting go of a line can solve a room while the card is open
export function leave() { close(false); R = null; $('b-why').hidden = true; }
export const touched = () => { if (R) R.idle = 0; };

export function update(dt) { // busy: a proof is going on, or somebody holds something
  if (!R || R.won || g.stage?.locked) return; R.idle += dt; const quiet = g.t - (g.spoke ?? 0), said = $('say').textContent; if (said === R.todo) { R.told = true; return; }
  if (!R.told ? quiet > FIRST : !R.solved && R.idle > IDLE && quiet > HUSH) { R.told = true; R.idle = 0; g.say(R.todo); }
}

function fill() { // whoever has solved it, today or long ago, is told why first
  const el = $('note'), box = make('div', 'card'), x = make('button', 'b close'); x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 40 40"><path d="M11 11l18 18M29 11 11 29"/></svg>'; x.onclick = () => close();
  const part = (title, cls, ...text) => { const s = make('section', cls); s.append(make('h2', '', title), ...text.map(t => make('p', '', t))); return s; }, todo = part('what to do', 'todo', R.todo, ...R.bell ? ['if you are sure that it cannot be done, ring the bell.'] : []);
  box.append(x, make('p', 'place', R.w.title ?? (R.w.name ? `${R.w.name}, ${R.i + 1}` : '')), ...R.solved ? [part('why', 'why', R.why), todo] : [todo, part('why', 'why shut', 'solve it first. then it says so here.')]); el.replaceChildren(box); el.hidden = false; x.focus({ preventScroll: true });
}
export function open() {
  if (!R || card || (g.layer && g.layer !== STILL) || g.veil) return; sound.unlock(); sound.whoosh(.15); card = { from: document.activeElement }; g.layer = STILL; fill();
}
export function close(focus = true) { if (!card) return; const { from } = card; card = null; $('note').hidden = true; $('note').replaceChildren(); if (g.layer === STILL) g.layer = null; if (focus) { sound.tick(); (from?.isConnected && from !== document.body ? from : $('c')).focus({ preventScroll: true }); } }

$('b-why').onclick = open; $('say').onclick = open;
$('note').addEventListener('pointerdown', e => { if (e.target === $('note')) close(); });
$('note').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Tab') { e.preventDefault(); } /* there is only one button in there */ });
