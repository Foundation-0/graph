// Two people, one screen. Everybody has a hand of their own: two fingers on a phone; the mouse and the arrow keys on a laptop.
// Where a room leaves all the touching to the Stage, both can hold something at the same time (`both`, see js/world.js). Everywhere else one hand moves at a time, and the other waits its turn.
import { g } from './game.js';
import { TAU, clamp, lerp } from './util.js';
import { INK, PAPER, hand } from './ink.js';

export const COLORS = ['#ff4f9a', '#45b4ff'];
const fresh = k => ({ k, id: null, kind: null, at: null, on: false, wait: null, to: null, turn: -1 }); // kind: mouse, touch or keys. on: pressed. to: who felt it land, null if nobody did
export const H = [fresh(0), fresh(1)];
const held = new Set(), ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; let run = 0, thumb = null; // thumb: the key it presses with
const now = () => performance.now(), other = h => H[1 - h.k], who = () => g.layer ?? g.scene, room = () => g.layer?.still ? g.scene : who(), free = () => !g.layer && !!g.scene?.both;
export const together = () => g.two && H.every(h => h.turn === g.turn); // both of them have touched something in this room
const holds = h => h.on && !!h.to && h.to === room() && h.turn === g.turn; // whatever was picked up in one room is not put down in the next. While somebody reads (js/why.js) it is still the same room

function act(h, what, p, lost) { const S = g.stage; g.pointer = p; g.hand = h.k; if (S) S.by = h.k; try { who()?.[what]?.(p, lost); } finally { if (S) S.by = null; g.hand = 0; } }
function land(h, p) { h.wait = null; h.to = who(); h.turn = g.turn; g.ghostly = null; act(h, 'down', p); }
function press(h, p) { h.on = true; h.at = p; h.to = h.wait = null; if (g.veil) return; if (holds(other(h)) && !free()) h.wait = { p, t: now(), turn: g.turn, up: false }; else land(h, p); }
function slide(h, p) { h.at = p; if (h.wait || g.veil) return; if (h.on ? holds(h) : free() || !holds(other(h))) act(h, 'move', p); }
// lost: the finger was taken away, not lifted.
function lift(h, p, lost) {
  if (!h.on) return; const w = h.wait, had = holds(h); h.on = false; if (w) { if (lost || now() - w.t > 350) h.wait = null; else w.up = true; return; }
  if (had) { const S = g.stage; if (lost && S) { S.by = h.k; S.cancel(); S.by = null; } if (!lost || !g.layer || g.layer.still) act(h, 'up', p, lost); }
  h.to = null; if (h.kind === 'touch') g.pointer = other(h).on ? other(h).at : null; turn(other(h));
}
// The other one has let go. A short touch that came too early still counts, but not if it was long ago.
function turn(h) { const w = h.wait; h.wait = null; if (!w || g.veil || g.layer?.still || w.turn !== g.turn) return; /* and it does not shut the card somebody is reading */ if (!w.up) land(h, h.at); else if (now() - w.t < 900) { land(h, w.p); h.on = true; if (holds(h)) act(h, 'up', w.p); h.on = false; h.to = null; } }

// ── fingers and the mouse. Everybody touches their own half first, along the long side of the screen.
const half = p => +((g.tall ? p.y : p.x) > 0), owner = p => who()?.whose?.(p) ?? half(p); // a room may know better: what is touched there can belong to somebody
export function down(e) { const p = g.unit(e), open = h => h.id === null && !h.on, h = e.pointerType === 'mouse' ? open(H[0]) && H[0] : [H[owner(p)], H[1 - owner(p)]].find(open); if (!h) return; h.id = e.pointerId; h.kind = e.pointerType === 'mouse' ? 'mouse' : 'touch'; press(h, p); }
export function move(e, p) { const h = H.find(h => h.id === e.pointerId) ?? (e.pointerType === 'mouse' && H[0].id === null ? H[0] : null); if (!h) return; if (h.id === null) h.kind = 'mouse'; slide(h, p); }
export function up(e, lost) { const h = H.find(h => h.id === e.pointerId); if (!h) return; h.id = null; lift(h, lost ? h.at : g.unit(e), lost); }
export function leave() { const h = H[0]; if (h.id !== null || h.kind !== 'mouse') return; h.at = null; g.pointer = null; if (g.stage) g.stage.hands[0].lastP = null; }

// ── the arrow keys, with enter or the space bar to touch. True: that key was for the hand
const steers = () => !!g.scene?.hands && !g.layer && !g.veil, mine = () => { const h = H[1]; if (h.id !== null) return null; if (h.kind !== 'keys') { h.kind = 'keys'; h.at ??= { x: g.hw * .5, y: g.hh * .5 }; } return h; };
export function key(e) {
  if (!steers()) return false; const tap = e.key === 'Enter' || e.key === ' '; if (!ARROW[e.key] && !tap) return false; if (e.key === 'Enter' && g.scene.next) return false; // on to the next room
  const h = mine(); if (!h) return true; /* a finger has that hand just now. The key does nothing, rather than what it does for one person */ if (!tap) held.add(e.key); else if (!e.repeat && !h.on) { thumb = e.key; press(h, h.at); } return true;
}
export function keyup(e) { held.delete(e.key); if (e.key === thumb) { thumb = null; if (H[1].kind === 'keys') lift(H[1], H[1].at); } }
export function drop() { held.clear(); thumb = null; for (const h of H) { if (h.on) lift(h, h.at, true); h.id = null; } } // nobody is at the screen any more
export function start(on) { drop(); g.two = on; H.forEach((h, k) => Object.assign(h, fresh(k))); }

export const busy = () => H.some(h => h.on);
export function update(dt) {
  if (!held.size || !steers()) { run = 0; return; } const h = mine(); if (!h) return; let x = 0, y = 0; for (const k of held) { x += ARROW[k][0]; y += ARROW[k][1]; } if (!x && !y) return;
  run = Math.min(1, run + dt / .45); const F = g.full, v = lerp(230, 980, run * run) * dt / Math.hypot(x, y); slide(h, { x: clamp(h.at.x + x * v, F.x + 12, F.x + F.w - 12), y: clamp(h.at.y + y * v, F.y + 12, F.y + F.h - 12) }); // slowly at first, so that small steps are possible
}
export function draw(c) {
  if (g.layer) return;
  for (const h of H) {
    if (!h.at || (h.kind === 'touch' && !h.on)) continue; if (h.kind === 'keys' && !g.scene?.hands) continue; const { x, y } = h.at, r = (h.kind === 'touch' ? 44 : h.on ? 17 : 21) / g.s;
    c.save(); if (h.wait) { c.setLineDash([9, 9]); c.lineDashOffset = -g.t * 40; } c.beginPath(); c.arc(x, y, r, 0, TAU); for (const [col, w] of [[INK, 14], [PAPER, 10], [COLORS[h.k], 5.5]]) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); } c.restore(); // on white, because some worlds are as pink as a hand is
    if (h.kind === 'keys') hand(c, x, y + 6, .8, h.on ? 1 : 0, COLORS[h.k]);
  }
}
