// What the dot remembers. Works without storage; then it just forgets.
const KEY = 'a-dot-went-for-a-walk';
let data = { done: {}, words: [], bells: [], muted: false, open: false, met: false, at: 'dot' };
try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { /* fine */ }
export const save = data;
export const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* fine */ } };
export const roomDone = (w, i) => !!data.done[w]?.[i];
export const worldDone = w => !!w.rooms?.length && w.rooms.every((_, i) => roomDone(w.id, i));
export function finish(w, i) { (data.done[w] ??= [])[i] = true; keep(); }
export function add(list, x) { if (!data[list].includes(x)) { data[list].push(x); keep(); return true; } return false; }
