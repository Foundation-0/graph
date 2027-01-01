// What the dot remembers. Works without storage; then it just forgets.
const KEY = 'a-dot-went-for-a-walk', BEFORE = KEY + '-before', list = x => Array.isArray(x) ? [...new Set(x.filter(s => typeof s === 'string'))] : [];
// Some rooms were built later, between rooms that were already there. Whoever played before that keeps what they did: ticks and bells move along.
const NEW = { trees: [1], disguises: [3], arrows: [1], pairs: [3], paint: [3], tangle: [4, 5], sixes: [0] };
export const shift = (id, i) => (NEW[id] ?? []).reduce((k, at) => k + (k >= at), i);
export function older(o) {
  const done = Object.fromEntries(Object.entries(o.done ?? {}).map(([id, v]) => { if (!Array.isArray(v)) return [id, v]; const out = []; v.forEach((x, i) => { out[shift(id, i)] = x; }); return [id, [...out]]; }));
  return { ...o, done, bells: list(o.bells).map(b => { const [, id, k] = b.match(/^(\w+)-(\d+)$/) ?? []; return id ? `${id}-${shift(id, k - 1) + 1}` : b; }) };
}
// A home: {at: {stool: [x, y]}, wall, floor}. What nobody has here is kept all the same: it may be from a later game.
function rooms(o) { const word = x => typeof x === 'string' && /^[a-z]{1,20}$/.test(x); return { at: Object.fromEntries(Object.entries(o?.at ?? {}).filter(([k, p]) => word(k) && Array.isArray(p) && p.length === 2 && p.every(x => Number.isFinite(x) && Math.abs(x) < 1e4)).slice(0, 120)), wall: word(o?.wall) ? o.wall : 'plain', floor: word(o?.floor) ? o.floor : 'boards' }; }
// Levels of one's own (js/worlds/levels.js). They travel in links that anybody can write, so nothing is believed.
export const SHELF = 60; // with so many on it, no new one is made or taken in. Two shelves laid together may hold more, and there is no number at which one is dropped: whatever is missing after the first two were laid together is missing when the third one comes. How heavy a memory can be says js/luggage.js
// Which level it is: where it comes from, and what it asks. Once its drawing or its question is changed it is another one, also if it comes from the same place. This is its address as well (#mine-…), all of it: anything shorter could be the same for two of them, and somebody could draw a second one so that it is.
export const key = L => [L.id, L.goal, L.pots ?? '', L.code].join('-');
const levels = x => { const had = new Set(), int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi; return (Array.isArray(x) ? x : []).filter(l => l && typeof l === 'object' && /^[a-z0-9]{4,16}$/.test(l.id) && /^[a-z]{2,12}$/.test(l.goal) && typeof l.code === 'string' && /^[0-9a-v]{4,2000}$/.test(l.code))
  .map(l => { const won = int(l.marks, 0, 7) && !!(l.marks & 1); /* what it took belongs to a level that is solved */ return { id: l.id, name: (typeof l.name === 'string' ? l.name : '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 24), goal: l.goal, code: l.code, ...int(l.pots, 2, 6) ? { pots: l.pots } : {}, rev: int(l.rev, 0, 1e6) ? l.rev : 0, best: won && int(l.best, 0, 1e6) ? l.best : null, marks: won ? l.marks : 0, came: l.came === true }; }).filter(l => !had.has(key(l)) && had.add(key(l))); };
const real = o => Object.entries(o ?? {}).filter(([k, v]) => k !== 'mine' && Array.isArray(v)); // “mine” is only borrowed while somebody plays their own levels (js/made.js)
// Anything may be in there: keep only what makes sense, in the shape it has today. Also for what somebody carried here from elsewhere (js/luggage.js).
export function tidy(old) {
  old = old && typeof old === 'object' ? old : {}; if (!(Number(old.v) >= 2)) old = older(old); // a 2 is a 2, also when somebody wrote "2"
  // What it took to solve a room belongs to a room that is solved. A mark or a number without that would lift the first win, or somebody else's (see merge in js/luggage.js), to something nobody did.
  const has = (id, i) => old.done?.[id]?.[i] === true || !!(old.marks?.[id]?.[i] & 1);
  return {
  v: 2, // rooms as numbered since the late ones came
  done: Object.fromEntries(real(old.done).map(([k, v]) => [k, v.map(x => x === true)])),
  // 1 found the way, 2 nobody showed it, 4 in few touches. A bitmask per room (js/score.js)
  marks: Object.fromEntries(real(old.marks).map(([k, v]) => [k, v.map((x, i) => has(k, i) ? x & 7 : 0)])),
  best: Object.fromEntries(real(old.best).map(([k, v]) => [k, v.map((x, i) => Number.isFinite(x) && x >= 0 && has(k, i) ? x : null)])), // fewest touches. 0 is a number like any other: whoever rings the bell at once has touched nothing. null: nobody counted
  stickers: list(old.stickers), seen: list(old.seen), trod: list(old.trod), far: list(old.far), dug: list(old.dug), finds: list(old.finds), dress: list(old.dress), days: list(old.days), // seen: presents already unwrapped. trod: lines of the map the dot has walked. far: odd things met under the paper. dug: questions followed in the garden, 'from>to'. finds: pages of the notebooks, 'mouse:o4'. dress: what companions wear, 'mouse:cap:wool'. days: 'yyyy-mm-dd:drops'
  tally: Object.fromEntries(Object.entries(old.tally ?? {}).filter(([, v]) => Number.isFinite(v))), // small counts: steps, owls, ...
  look: { who: 'dot', hat: 'none', nose: 'none', hand: 'none', trail: 'none', paper: 'plain', voice: 'wood', pen: 'ink', pet: null, ...Object.fromEntries(Object.entries(old.look && typeof old.look === 'object' ? old.look : {}).filter(([, v]) => v === null || typeof v === 'string')), off: list(old.look?.off) }, // what the dot looks like. off: presents left at home
  day: typeof old.day === 'string' ? old.day : null, fell: old.fell === true, woken: old.woken === true, sown: old.sown === true, // has been under the paper; has seen the end of it; has been in the garden
  home: rooms(old.home), // where the things at home are, and what is on the wall and the floor (js/home/)
  made: levels(old.made),
  words: list(old.words), bells: list(old.bells), woke: list(old.woke), muted: old.muted === true, open: old.open === true, met: old.met === true, at: typeof old.at === 'string' ? old.at : 'dot',
  };
}
const recall = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const save = tidy(recall(KEY)); let moved = false, aside = null;
export const keep = () => { if (moved) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* fine */ } };
// Another memory in place of this one. The page has to be loaded again afterwards, and until then nobody writes over it. What was here is put aside. False: this browser does not let us remember anything.
export function swap(next) {
  try { const text = JSON.stringify(next); if (!moved) { aside = null; aside = localStorage.getItem(BEFORE); } moved = true; localStorage.setItem(BEFORE, JSON.stringify(save)); localStorage.setItem(KEY, text); if (localStorage.getItem(KEY) === text) return true; } catch { /* no room, or no memory at all */ }
  stay(); return false;
}
// The page was not loaded again after all. Everything goes back to where it was, and is written down again from here on. True: there was something to put back.
export function stay() { if (!moved) return false; moved = false; try { aside === null ? localStorage.removeItem(BEFORE) : localStorage.setItem(BEFORE, aside); } catch { /* fine */ } keep(); return true; }
export const before = () => { const b = recall(BEFORE); return b && tidy(b); };
export const roomDone = (w, i) => !!save.done[w]?.[i];
export const worldDone = w => !!w.rooms?.length && w.rooms.every((_, i) => roomDone(w.id, i));
export function finish(w, i) { (save.done[w] ??= [])[i] = true; keep(); }
export function mark(w, i, bits, touches) { const M = save.marks[w] ??= [], B = save.best[w] ??= [], was = M[i] ?? 0; M[i] = was | bits; if (Number.isFinite(touches)) B[i] = Math.min(B[i] ?? Infinity, touches); keep(); return M[i] & ~was; } // says what is new. touches: null where nobody counts them
export function count(k, by = 1) { save.tally[k] = (save.tally[k] ?? 0) + by; keep(); return save.tally[k]; }
export function add(list, x) { if (!save[list].includes(x)) { save[list].push(x); keep(); return true; } return false; }
// The address bar follows along: worlds are opened on top of a map, so the browser's own Back leads there. from: which of the two maps lies underneath.
export const url = (hash, push) => { try { if (push) history.pushState({ from: location.hash }, '', hash); else if (location.hash !== hash) history.state?.from === hash ? history.back() : history.replaceState(history.state, '', hash); } catch { /* fine */ } };
