// What somebody who comes along can show in any other room. It is always what that animal lives by, never what to do next: whoever wants the steps has to take the duckling along.
// see(net, from): what there is to be seen right now, without any drawing. It is looked at anew for every picture, so it follows every line that is drawn or cut.
import { INK, blob, print, rope, text } from '../ink.js';
import { clamp, dist } from '../util.js';
import { NUMBER } from './field.js';
import { leaf } from './worm.js';

// The dots and lines one can see. A ghost is no dot, and a hidden line is a secret of the room
export const net = S => ({ N: S.nodes.filter(n => !n.ghost), E: S.edges.filter(e => !e.hidden && !e.a.ghost && !e.b.ghost) });
const ends = (E, n) => E.reduce((s, e) => s + (e.a === n) + (e.b === n), 0);
const pop = (age, k) => { const q = clamp((age - k * .09) * 4); return q * (1 + Math.sin(q * Math.PI) * .25); }, many = k => NUMBER[k] ?? k;

export const TRICKS = {
  // How many steps, from the dot one stands on or touched last. Arrows only go one way
  duckling: {
    see({ N, E }, from) { const k = new Map(); if (!N.includes(from)) return { k }; k.set(from, 0); for (const [n, d] of k) for (const e of E) for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) if (x === n && !k.has(y) && !(e.arrow && x === e.b)) k.set(y, d + 1); return { from, k, lost: N.length - k.size }; },
    say: ({ from, lost }) => !from ? 'touch a dot, and it counts the steps from there.' : lost ? 'steps from here. where there is no number, no way leads.' : 'so many steps it is from here to every dot.',
    draw(c, { k }, { age }) { for (const [n, d] of k) { const q = pop(age, d * 2); if (q <= 0) continue; const r = clamp(n.r * .52, 13, 19) * q, x = n.x + n.r * .78, y = n.y - n.r * .78 - (n.hop ?? 0); print(c, blob(x, y, r, { seed: d + 2, n: 12 }), { fill: d ? '#ffd400' : '#fffdf6', lw: 3, off: 0 }); text(c, `${d}`, x, y + r * .06, r * 1.25, { fill: INK, lw: 0 }); } },
  },
  // Where a way has no choice: it ends where there is one line, and passes where there are two
  caterpillar: {
    see({ N, E }) { const L = E.filter(e => e.a !== e.b) /* nobody goes anywhere on a loop */, d = new Map(N.map(n => [n, ends(L, n)])), tips = N.filter(n => d.get(n) === 1), pass = N.filter(n => d.get(n) === 2); return { tips, pass, must: L.filter(e => pass.includes(e.a) || pass.includes(e.b)), least: Math.min(...d.values()), lines: L.length }; },
    say: ({ tips, pass, least, lines }) => tips.length && pass.length ? 'a way ends at a leaf. along green it passes, or ends.' : tips.length ? 'only one line: a way has to end at a leaf.' : pass.length ? 'only two lines: a way takes both, or it ends there.' : least > 2 ? 'three lines or more everywhere. nothing is certain.' : lines ? 'nothing is certain here.' : 'no lines yet. nothing is certain.',
    draw(c, { tips, must }, { age, t, S }) { must.forEach((e, i) => { const q = clamp(age * 3 - i * .12); if (q > 0) { const P = Array.from({ length: 25 }, (_, i) => S.at(e, i / 24)).filter(p => dist(p, e.a) > e.a.r * 1.15 && dist(p, e.b) > e.b.r * 1.15); /* not across anybody's face */ if (P.length < 2) return; rope(c, P.slice(0, Math.max(2, Math.ceil(P.length * q))), { color: '#57bf6d', w: Math.max(4, (e.w ?? 7) * .8) }); } }); tips.forEach((n, i) => { const q = pop(age, i); if (q > 0) leaf(c, n.x + n.r * .55, n.y - n.r * .75, q * clamp(n.r / 30, .7, 1.2), .5 + Math.sin(t * 2 + i) * .12); }); },
  },
  // Who holds an odd number of lines. Whoever comes in there once too often does not get out
  mouse: {
    see({ N, E }) { return { odd: N.filter(n => ends(E, n) % 2), arrows: E.some(e => e.arrow), lines: E.length }; },
    say: ({ odd, arrows, lines }) => odd.length ? `an odd number of lines: ${many(odd.length)} dots. always in twos.` : arrows || !lines ? 'no dot with an odd number of lines.' : 'no odd dot anywhere. from here it would always come home.',
    draw(c, { odd }, { age, t }) { odd.forEach((n, i) => { const q = pop(age, i), r = (n.r + 9 + Math.sin(t * 3 + i) * 1.5) * q; if (q <= 0) return; c.lineWidth = 11; c.strokeStyle = INK; const P = blob(n.x, n.y - (n.hop ?? 0), r, { seed: i + 3, n: 18 }); c.stroke(P); c.lineWidth = 5.5; c.strokeStyle = '#ffd400'; c.stroke(P); }); },
  },
};
// Is there anything to look at? Where lines can be drawn there will be
export const some = S => !!S && (S.opts.link || net(S).E.length > 1);
// The dot the steps are counted from: where the walker stands, or else whoever was touched last
export const stand = (S, last) => S.walker ? S.walkerAt : S.nodes.includes(last) ? last : null;
