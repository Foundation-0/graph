// What somebody who comes along can show in any other room. It is always what that animal lives by, never what to do next: whoever wants the steps has to take the duckling along.
// see(net, from): what there is to be seen right now, without any drawing. It is looked at anew for every picture, so it follows every line that is drawn or cut.
import { INK, blob, print, rope, text } from '../ink.js';
import { clamp, cross, dist } from '../util.js';
import { PETS } from '../pets.js';
import { components, cutDots } from '../graph.js';
import { boxes, roomy, spare } from './maths.js';
import { NUMBER } from './field.js';
import { leaf } from './worm.js';

// The dots and lines one can see. A ghost is no dot, a pot of paint is none either, and a hidden line is a secret of the room
export const net = S => ({ N: S.nodes.filter(n => !n.ghost && n.pot === undefined), E: S.edges.filter(e => !e.hidden && !e.a.ghost && !e.b.ghost), S });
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
  // The shortest round through the dot one stands on or touched last, no line twice. In a tree there is none, and that is what a tree is
  bee: {
    see({ N, E }, from) {
      if (!N.includes(from)) return {}; let top = null; for (const first of E) { if (first.a !== from && first.b !== from || first.arrow && first.a !== from) continue; if (first.a === first.b) { top = [first]; break; } const s = first.a === from ? first.b : first.a, via = new Map([[s, null]]); for (const [n] of via) { if (n === from) break; for (const e of E) if (e !== first) for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) if (x === n && !via.has(y) && !(e.arrow && x === e.b)) via.set(y, { e, n }); } if (!via.has(from)) continue; const L = [first]; for (let q = via.get(from); q; q = via.get(q.n)) L.push(q.e); if (!top || L.length < top.length) top = L; }
      const way = [from]; if (top) { const L = [top[0], ...top.slice(1).reverse()]; for (const e of L) way.push(e.a === way.at(-1) ? e.b : e.a); return { from, way, lines: L }; } return { from };
    },
    say: ({ from, lines }) => !from ? 'touch a dot, and it looks for a round from there.' : lines ? `the shortest round from here: ${many(lines.length)} ${lines.length === 1 ? 'line' : 'lines'}.` : 'no round goes through here. only there and back.',
    draw(c, { way, lines }, { age, t, S }) { if (!lines) return; lines.forEach((e, i) => { const q = clamp(age * 4 - i * .5); if (q <= 0) return; let P = Array.from({ length: 25 }, (_, k) => S.at(e, k / 24, way[i])); P = P.slice(0, Math.ceil(25 * q)).filter(p => dist(p, e.a) > e.a.r * 1.1 && dist(p, e.b) > e.b.r * 1.1); if (P.length > 1) rope(c, P, { color: '#ffb52e', w: Math.max(4, (e.w ?? 7) * .8) }); }); const f = Math.max(0, age - .5) * 1.6 % lines.length, i = Math.floor(f), p = S.at(lines[i], f % 1, way[i]); c.save(); c.translate(p.x, p.y - 16); PETS.bee(c, 15, t, { face: way[i + 1].x >= way[i].x ? 1 : -1, walking: true }); c.restore(); },
  },
  // What everybody hangs on, behind striped tape. Of the others it could fetch some, and always equally many
  dog: {
    see({ N, E }) { const ix = new Map(N.map((n, i) => [n, i])), G = { n: N.length, edges: E.map(e => [ix.get(e.a), ix.get(e.b)]) }, can = new Set(spare(G)); return { must: E.filter((_, i) => !can.has(i)), extra: E.length - N.length + components(G).count, lines: E.length }; },
    say: ({ must, extra, lines }) => !lines ? 'no sticks yet.' : !extra ? 'no stick to spare. without any of them something falls apart.' : `${many(extra)} to spare, whichever it takes.${must.length ? ' never a striped one.' : ''}`,
    draw(c, { must }, { age, S }) { must.forEach((e, i) => { const q = clamp(age * 3 - i * .1); if (q <= 0 || e.a === e.b) return; const P = Array.from({ length: 25 }, (_, k) => S.at(e, k / 24)).slice(0, Math.ceil(25 * q)).filter(p => dist(p, e.a) > e.a.r * 1.15 && dist(p, e.b) > e.b.r * 1.15); if (P.length < 2) return; const w = Math.max(6, (e.w ?? 7) * .95); rope(c, P, { color: '#fffdf6', w }); rope(c, P, { color: '#ff5136', w, edge: 0, dash: [9, 9], cap: 'butt' }); }); },
  },
  // How many hands everybody holds. Every line is held by two
  octopus: {
    see({ N, E }) { return { d: new Map(N.map(n => [n, ends(E, n)])), lines: E.length }; },
    say: ({ lines }) => lines ? `${lines} ${lines === 1 ? 'line' : 'lines'}, ${lines * 2} hands. always twice as many.` : 'nobody holds a hand yet.',
    draw(c, { d }, { age }) { let i = 0; for (const [n, k] of d) { const q = pop(age, i++ * .6); if (q <= 0) continue; const r = clamp(n.r * .52, 13, 19) * q, x = n.x - n.r * .78, y = n.y - n.r * .78 - (n.hop ?? 0); print(c, blob(x, y, r, { seed: k + 2, n: 12 }), { fill: '#c9b6ff', lw: 3, off: 0 }); text(c, `${k}`, x, y + r * .06, r * 1.25, { fill: INK, lw: 0 }); } },
  },
  // Who is not joined to the dot one stands on or touched last. It only goes where no line is
  ghost: {
    see({ N, E }, from) { return N.includes(from) ? { from, far: N.filter(n => n !== from && !E.some(e => e.a === from && e.b === n || e.b === from && e.a === n)) } : { far: [] }; },
    say: ({ from, far }) => !from ? 'touch a dot, and it shows who is not joined to it.' : far.length ? far.length === 1 ? 'one line is missing here. that is its only way.' : `${many(far.length)} lines are missing here. those are its ways.` : 'joined to everybody here. it is stuck.',
    draw(c, { from, far }, { age, t }) { far.forEach((n, i) => { const q = clamp(age * 3 - i * .12), d = dist(from, n), A = from.r * 1.2 / d, B = 1 - n.r * 1.2 / d; if (q <= 0 || B <= A) return; const at = f => ({ x: from.x + (n.x - from.x) * f, y: from.y + (n.y - from.y) * f }), P = [at(A), at(A + (B - A) * q)]; for (const [w, col] of [[9, INK], [5, '#eef4ff']]) rope(c, P, { color: col, w, edge: 0, dash: [1, 15] }); }); if (far.length) { const k = Math.floor(t * .5) % far.length, f = t * .5 % 1, n = far[k]; c.save(); c.globalAlpha = .9 * Math.min(1, 5 * f, 5 - 5 * f); c.translate(from.x + (n.x - from.x) * f, from.y + (n.y - from.y) * f - 12); PETS.ghost(c, 14, t, { face: n.x >= from.x ? 1 : -1 }); c.restore(); } },
  },
  // Who holds the others together: without a red one there are more pieces than before
  dino: {
    see({ N, E }) { const ix = new Map(N.map((n, i) => [n, i])); return { cut: cutDots({ n: N.length, edges: E.map(e => [ix.get(e.a), ix.get(e.b)]) }).map(i => N[i]), lines: E.length }; },
    say: ({ cut, lines }) => !lines ? 'nothing hangs together here yet.' : cut.length ? `better not on ${cut.length === 1 ? 'the red one. it holds' : 'a red one. they hold'} the others together.` : 'whichever dot it steps on, the others still hang together.',
    draw(c, { cut }, { age, t }) { cut.forEach((n, i) => { const q = pop(age, i), r = n.r * 1.1 * q, y = n.y - (n.hop ?? 0); if (q <= 0) return; const P = blob(n.x, y, r + 7, { seed: i + 5, n: 18 }); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(P); c.lineWidth = 5.5; c.strokeStyle = '#ff5136'; c.stroke(P); const R = new Path2D(); for (let k = 0; k < 3; k++) { const a = i + k * 2.1, at = (f, b) => `${n.x + Math.cos(a + b) * (r + f)} ${y + Math.sin(a + b) * (r + f)}`; R.addPath(new Path2D(`M${at(9, 0)}L${at(16, .12)}L${at(21, -.06)}L${at(28, .07)}`)); } c.lineJoin = c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = INK; c.stroke(R); }); },
  },
  // How many boxes there are, and how many walls each of them has. Where lines cross there are no whole walls, and so no boxes
  kitten: {
    see({ N, E, S }) {
      const ix = new Map(N.map((n, i) => [n, i])), W = E.map(e => { const P = S ? S.pts(e) : [e.a, e.b]; return { a: ix.get(e.a), b: ix.get(e.b), pts: e.a === e.b ? P : e.curve || e.both ? [0, 3, 6, 9, 12].map(i => P[i] ?? P.at(-1)) : [e.a, e.b] }; }), X = [];
      for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) { const p = W[i], q = W[j], end = [p.a, p.b].some(v => v === q.a || v === q.b); for (let u = 1; u < p.pts.length; u++) for (let v = 1; v < q.pts.length; v++) { const x = cross(p.pts[u - 1], p.pts[u], q.pts[v - 1], q.pts[v]); if (x && !(end && [N[p.a], N[p.b]].some(n => dist(n, x) < 3))) X.push({ x: x.x, y: x.y }); } } return { X, F: X.length ? [] : boxes(N.length, W), lines: E.length, dots: N.length, parts: components({ n: N.length, edges: W.map(w => [w.a, w.b]) }).count };
    },
    say: ({ X, F, lines, dots, parts }) => X.length ? `${X.length === 1 ? 'one crossing' : `${many(X.length)} crossings`}. a box needs whole walls.` : F.length ? `${many(F.length)} ${F.length === 1 ? 'box' : 'boxes'}: ${lines} lines minus ${dots} dots plus ${parts}.` : lines ? 'no box anywhere. nothing is closed.' : 'no lines, no boxes.',
    draw(c, { X, F }, { age }) { X.slice(0, 40).forEach((p, i) => { const q = pop(age, i * .5) * 8; if (q <= 0) return; for (const [w, col] of [[8, INK], [4, '#ffd400']]) { c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(p.x - q, p.y - q); c.lineTo(p.x + q, p.y + q); c.moveTo(p.x + q, p.y - q); c.lineTo(p.x - q, p.y + q); c.stroke(); } }); F.forEach((f, i) => { const q = pop(age, i), m = roomy(f.pts), r = clamp(m.r * .62, 9, 19) * q; if (q <= 0) return; print(c, blob(m.x, m.y, r, { seed: i + 2, n: 12 }), { fill: '#ffc0cc', lw: 3, off: 0 }); text(c, `${f.lines.length}`, m.x, m.y + r * .06, r * 1.25, { fill: INK, lw: 0 }); }); },
  },
};
// Is there anything to look at? Where lines can be drawn there will be
export const some = S => !!S && (S.opts.link || net(S).E.length > 1);
// The dot the steps are counted from: where the walker stands, or else whoever was touched last
export const stand = (S, last) => S.walker ? S.walkerAt : S.nodes.includes(last) ? last : null;
