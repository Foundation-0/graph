// Everybody who comes along has a wardrobe of its own, and anybody can wear what somebody else has earned. A full page in a notebook is worth more than itself: three of them bring something for the neck, six something for the head, and all nine a place at home (js/home/places.js).
// Saved as 'mouse:cap:wool'. No DOM and no drawing in here; the pictures are in fit.js.
import { LOOKS, key } from '../looks.js';
import { add, keep, save } from '../save.js';
import { found } from './books.js';

export function worn(id) { const W = { __proto__: null }; for (const s of save.dress) { const [who, kind, what] = s.split(':'); if (who === id) W[kind] = what; } return W; }
export function put(id, kind, what) { save.dress = [...save.dress.filter(s => !s.startsWith(`${id}:${kind}:`)), ...(what && what !== 'none' ? [`${id}:${kind}:${what}`] : [])]; keep(); }
// What the last pages have brought. before: how many were full until now. It puts it on at once, unless it is wearing something there already: then it lies in the bottle, as other presents do
export function gain(id, before) { const n = found(id), L = LOOKS.filter(l => l.by.of === id && l.by.pages > before && l.by.pages <= n); for (const l of L) if (!worn(id)[l.kind]) { put(id, l.kind, l.id); add('seen', key(l)); } return L; }
