// How many parcels are waiting at home, on the button that leads there.
import { save, add } from '../save.js';
import { all } from '../mastery.js';
import { parcels } from './things.js';

const $ = id => document.getElementById(id);
export function badge() { const b = $('b-home'), n = parcels(save).length; b.hidden = !all(save) && !n; $('home-new').textContent = n || ''; $('home-new').hidden = !n; b.setAttribute('aria-label', `The dot at home${n ? `. ${n} ${n === 1 ? 'parcel' : 'parcels'}` : ''}`); return n; }
// Said once, by the map, when the first one is there. True: there is something to say.
export const fresh = () => parcels(save).length > 0 && add('woke', 'home');
