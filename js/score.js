// Ink. The dot is made of it, the world is drawn with it, and finding things out makes more.
// Nothing here is stored: the total is always counted again from what the dot remembers, so nothing can be earned twice or lost.
// No DOM in here, so that tests can import it.
import { found } from './company/books.js';

export const DROPS = { room: 10, own: 5, neat: 5, word: 2, bell: 10, world: 20, sticker: 10, secret: 20, far: 5, day: 5 };
export const FOUND = 1, OWN = 2, NEAT = 4; // the three marks a room can carry
export const drops = bits => (bits & FOUND ? DROPS.room : 0) + (bits & OWN ? DROPS.own : 0) + (bits & NEAT ? DROPS.neat : 0);
// A room solved before anybody was counting still counts as solved.
export const marksOf = (save, id, i) => (save.marks[id]?.[i] ?? 0) | (save.done[id]?.[i] ? FOUND : 0);
// A page of the day is remembered as 'yyyy-mm-dd:drops'. Drops add up over several tries, as in any other room, and are never taken back.
export const tear = (days, date, bits) => { const n = [FOUND, OWN, NEAT].filter(b => bits & b).length, old = days.find(s => s.startsWith(date + ':')); return old && dayDrops(old) >= n ? days : [...days.filter(s => s !== old), `${date}:${n}`]; };
export const dayDrops = s => Math.max(0, Math.min(3, +s.split(':')[1] || 0));
// worlds: {id: {rooms, words, deep}}. stickers: [{id, secret}]. Everything under the paper is worth twice as much.
export function ink(save, worlds, stickers = []) {
  let n = 0; const words = new Set(save.words), got = new Set(save.stickers);
  for (const [id, w] of Object.entries(worlds)) {
    const k = w.deep ? 2 : 1, R = w.rooms?.length ?? 0; let all = R > 0;
    for (let i = 0; i < R; i++) { const m = marksOf(save, id, i); n += drops(m) * k; all &&= !!(m & FOUND); }
    if (all) n += DROPS.world * k; for (const x of w.words ?? []) if (words.has(x.id)) n += DROPS.word * k;
    n += save.bells.filter(b => b.replace(/-\d+$/, '') === id).length * DROPS.bell * k;
  }
  for (const s of stickers) if (got.has(s.id)) n += s.secret ? DROPS.secret : DROPS.sticker;
  return n + save.far.length * DROPS.far + save.days.reduce((s, d) => s + dayDrops(d) * DROPS.day, 0);
}
// How full the bottle is: from the last thing that came out of it to the next. steps: ascending amounts.
export function level(n, steps) { let a = 0; for (const b of steps) { if (n < b) return { from: a, to: b, f: (n - a) / (b - a) }; a = b; } return { from: a, to: null, f: 1 }; }
// Does somebody own this? by: {} always · {ink} · {sticker} · {world} finished · {gift} the present of that world · {of, pages} so many pages in the notebook of that companion · {met} the first ending · {woken} the last one
export function owns(by, save, n, done) {
  if (by.ink !== undefined) return n >= by.ink; if (by.sticker) return save.stickers.includes(by.sticker); if (by.world) return !!done(by.world); if (by.of) return found(by.of, save) >= by.pages;
  if (by.met) return save.met; if (by.woken) return save.woken; return true;
}
