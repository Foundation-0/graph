// What the dot remembers. Works without storage; then it just forgets.
const KEY = 'a-dot-went-for-a-walk', list = x => Array.isArray(x) ? [...new Set(x.filter(s => typeof s === 'string'))] : [];
let old; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* fine */ }
old = old && typeof old === 'object' ? old : {}; // anything may be in there: keep only what makes sense
// Some rooms were built later, between rooms that were already there. Whoever played before that keeps what they did: ticks and bells move along.
const NEW = { trees: [1], disguises: [3], arrows: [1], pairs: [3], paint: [3], tangle: [4, 5], sixes: [0] };
export const shift = (id, i) => (NEW[id] ?? []).reduce((k, at) => k + (k >= at), i);
export function older(o) {
  const done = Object.fromEntries(Object.entries(o.done ?? {}).map(([id, v]) => { if (!Array.isArray(v)) return [id, v]; const out = []; v.forEach((x, i) => { out[shift(id, i)] = x; }); return [id, [...out]]; }));
  return { ...o, done, bells: list(o.bells).map(b => { const [, id, k] = b.match(/^(\w+)-(\d+)$/) ?? []; return id ? `${id}-${shift(id, k - 1) + 1}` : b; }) };
}
if (old.v !== 2) old = older(old);
export const save = {
  v: 2, // rooms as numbered since the late ones came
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
