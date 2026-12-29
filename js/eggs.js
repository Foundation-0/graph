// Things nobody mentions.
import { tell } from './feats.js';
import { g } from './game.js';

// Say his name.
let typed = ''; addEventListener('keydown', e => { if (e.key?.length === 1 && !e.metaKey && !e.ctrlKey) { typed = (typed + e.key.toLowerCase()).slice(-24); tell('type', { text: typed }); } });
// Somebody has opened the console. Be polite.
setTimeout(function hello() {
  if (!globalThis.dot) return setTimeout(hello, 200); /* everybody is still waking up */ globalThis.dot.knock = () => { tell('knock'); return g.t < 60 ? 'who is there?' : 'come in. mind the edges.'; };
  console.log('%c●%c\n\nhello. it is dark in here.\ndot.knock() if you would like to come in.', 'font-size:64px;color:#15110d', 'font:600 14px sans-serif');
}, 0);
