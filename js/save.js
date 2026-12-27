// What the dot remembers. Works without storage; then it just forgets.
const KEY = 'a-dot-went-for-a-walk', list = x => Array.isArray(x) ? [...new Set(x.filter(s => typeof s === 'string'))] : [];
let old; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* fine */ }
old = old && typeof old === 'object' ? old : {}; // anything may be in there: keep only what makes sense
export const save = {
  done: Object.fromEntries(Object.entries(old.done ?? {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.map(x => x === true)])),
  words: list(old.words), bells: list(old.bells), woke: list(old.woke), muted: old.muted === true, open: old.open === true, met: old.met === true, at: typeof old.at === 'string' ? old.at : 'dot',
};
export const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* fine */ } };
export const roomDone = (w, i) => !!save.done[w]?.[i];
export const worldDone = w => !!w.rooms?.length && w.rooms.every((_, i) => roomDone(w.id, i));
export function finish(w, i) { (save.done[w] ??= [])[i] = true; keep(); }
export function add(list, x) { if (!save[list].includes(x)) { save[list].push(x); keep(); return true; } return false; }
// The address bar follows along: worlds are opened on top of the map, so the browser's own Back leads there.
export const url = (hash, push) => { try { if (push) history.pushState({ room: 1 }, '', hash); else if (location.hash !== hash) hash === '#map' && history.state?.room ? history.back() : history.replaceState(history.state, '', hash); } catch { /* fine */ } };
