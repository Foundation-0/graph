// placeholder
import { save } from './save.js';
import { LOOKS, STEPS, key } from './looks.js';
import { owns, level } from './score.js';
import { ink, onInk } from './feats.js';
import { worlds } from './worlds/index.js';
import { worldDone } from './save.js';
const $ = id => document.getElementById(id);
export const mine = (l, n = ink()) => owns(l.by, save, n, id => worldDone(worlds[id] ?? {}));
export const unopened = () => LOOKS.filter(l => Object.keys(l.by).length && mine(l) && !save.seen.includes(key(l)));
export function bottle() { const show = () => { const n = ink(), L = level(n, STEPS), k = unopened().length; $('ink-level').setAttribute('transform', `translate(0 ${36 - 22 * L.f})`); $('b-ink').title = `${n} drops of ink`; $('ink-new').hidden = !k; $('ink-new').textContent = k; }; onInk(show); show(); }
export function openAlbum() {}
export function closeAlbum() {}
