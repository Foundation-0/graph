// Touching whoever comes along: on the map, in the garden, under the paper, at home. Whoever draws it says where it is, and asks here first when a finger comes down.
import { g } from '../game.js';
import { sound } from '../sound.js';
import { dist } from '../util.js';
import { save, worldDone } from '../save.js';
import { LOOKS } from '../looks.js';
import { worlds } from '../worlds/index.js';
import { gather, isFriend } from './index.js';

let at = null; // where it was drawn last, in units
export const stands = (x, y, r) => { at = { on: g.scene, x, y, r }; };
export const petted = p => !!g.gifts.pet && at?.on === g.scene && dist(p, at) < Math.max(at.r * 1.3, 22 / g.s);
export const name = () => LOOKS.find(l => l.kind === 'pet' && l.id === save.look.pet)?.name ?? worlds[save.look.pet]?.name ?? '';
// Nobody has played with it yet: then it hops, and the map says so once per visit
export const eager = () => !!worlds[save.look.pet]?.company && !save.done[save.look.pet]?.some(Boolean);
export const hop = t => eager() ? Math.max(0, Math.sin(t * 2.6)) ** 8 : 0;
export const spot = () => at;
// It plays with you, if it knows how. The others say hello. say: where words go in this place
export function meet(say = s => g.say(s)) {
  const id = save.look.pet; if (!id || g.veil) return false; sound.unlock(); sound.pop(5); if (at?.on === g.scene) g.sparks(at.x, at.y, 8); const on = g.scene, from = at?.on === on ? at : undefined, hello = () => say(LOOKS.find(l => l.kind === 'pet' && l.id === id)?.say ?? 'hello.'), play = () => { if (g.scene !== on || g.veil || g.going || save.look.pet !== id) return; /* somebody has gone on meanwhile */ worlds[id]?.company ? worldDone(worlds[id]) ? g.book(id, from) /* all its rooms are known: now the notebook */ : g.meet(id, from) : hello(); };
  if (isFriend(id) && !worlds[id]) gather().then(play); /* its rooms may still be on their way */ else play(); return true;
}
