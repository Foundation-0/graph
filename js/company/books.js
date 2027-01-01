// The notebooks. Wherever somebody who comes along helps, it writes down what it sees: how many odd dots, how long a round, how many boxes. Nine pages each.
// Some of the pages stay empty for ever. The book does not say which, because that is the thing to find out: whoever thinks so rings the bell. So in the end every page holds either a net that somebody has drawn, or a reason why nobody can.
// No DOM in here. A page: {id, n (what stands on it, if it is a number), what, so (what follows from it), eg (a net that will do)} or {id, what, why (the reason), demo (the net it is shown on), also (pages with the same reason)}.
import { bipartite, complement, components, isTree, isomorphism, hamilton, degrees } from '../graph.js';
import { NUMBER } from '../garden/stars-maths.js';
import { add, save } from '../save.js';

const many = k => NUMBER[k] ?? `${k}`, s = (k, one, more = one + 's') => `${k ? many(k) : 'no'} ${k === 1 ? one : more}`, span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// ── nets to show. pos: -1..1
const ring = k => span(0, k - 1).map(i => [Math.sin(i / k * 2 * Math.PI) * .72, -Math.cos(i / k * 2 * Math.PI) * .72]), loop = k => span(0, k - 1).map(i => [i, (i + 1) % k]), chain = k => span(1, k - 1).map(i => [i - 1, i]), row = k => span(0, k - 1).map(i => [k < 2 ? 0 : i / (k - 1) * 1.6 - .8, i % 2 ? .28 : -.28]);
const star = k => ({ n: k + 1, edges: span(1, k).map(i => [0, i]), pos: [[0, 0], ...ring(k)] }), path = k => ({ n: k, edges: chain(k), pos: row(k) }), round = (k, more = []) => ({ n: k, edges: [...loop(k), ...more], pos: ring(k) }), all = k => ({ n: k, edges: span(0, k - 1).flatMap(a => span(a + 1, k - 1).map(b => [a, b])), pos: ring(k) }), few = (G, k) => ({ ...G, edges: G.edges.slice(0, k) });
const tail = (k, t = 1) => ({ n: k + t, edges: [...loop(k), ...span(0, t - 1).map(i => [i ? k + i - 1 : 0, k + i])], pos: [...ring(k).map(([x, y]) => [x * .8 - .25, y * .8 + .1]), ...span(1, t).map(i => [.1 + i * .6 / t, -.75 + i * .1])] });
const numbers = (a, b, id, what, eg) => span(a, b).map(n => ({ id: `${id}${n}`, n, what: what(n), eg: eg(n) }));

// ── two that say the same thing twice
const TWOS = { why: ['every new line changes two dots, one at each end.', 'so odd ones come in twos, or go in twos, or change places.'], demo: { n: 6, pos: [[-.8, -.5], [-.25, .55], [0, -.55], [.35, .5], [.8, -.45], [.85, .6]], edges: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2], [4, 5]] }, also: ['o1', 'o3', 'o5', 'o7'] };
const FAR = { why: ['look from any dot at the one furthest away. nobody has to go through it.', 'and from there, at the one furthest away. that makes two.'], demo: { n: 7, pos: [[-.85, .1], [-.45, -.35], [-.1, .2], [.3, -.3], [.85, -.1], [.1, .75], [-.5, .7]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]] }, also: ['one', 'all'] };

export const BOOKS = { __proto__: null, // looked up by names out of a save, which may be anything
  duckling: { ask: 'how many steps to the furthest dot?', pages: [
    ...numbers(1, 6, 'f', k => `somebody is ${s(k, 'step')} away, and nobody is further.`, k => path(k + 1)),
    { id: 'lost', what: 'a dot that gets no number.', so: 'no way leads there, however long.', eg: { n: 3, edges: [[0, 1]], pos: [[-.6, .2], [0, -.3], [.6, .3]] } },
    { id: 'same', what: 'two neighbours with the same number.', so: 'then there is a round with an odd number of lines.', eg: round(3) },
    { id: 'skip', what: 'two neighbours, and their numbers are two apart.', why: ['say one of them is a 2. to its neighbour it is one step more.', 'so the neighbour is a 3 at most, and never a 4.'], demo: { n: 5, from: 0, pos: [[-.85, .3], [-.5, -.35], [0, .25], [.45, -.35], [.85, .3]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 4]] } }] },
  caterpillar: { ask: 'how many leaves can a net have?', pages: [
    ...numbers(0, 5, 'l', k => `${k ? 'exactly ' : ''}${s(k, 'leaf', k ? 'leaves' : 'leaf')}${k ? '' : ' at all'}.`, k => k === 0 ? round(3) : k === 1 ? tail(3) : k === 2 ? path(3) : star(k)),
    { id: 'way', what: 'a tree with two leaves, and not one more.', so: 'then it is one long way, and the two are its ends.', eg: path(4) },
    { id: 'tree', what: 'a tree with only one leaf.', why: ['start at the leaf and walk on. never turn back.', 'a tree has no rounds, so one day you are stuck: at another leaf.'], demo: { n: 6, pos: [[-.85, 0], [-.4, -.3], [0, .2], [.4, -.35], [.8, .05], [.35, .7]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5]] } },
    { id: 'three', what: 'three leaves, and still one way through all the dots.', why: ['nobody passes through a leaf. a way begins there, or it ends there.', 'and a way has only two ends.'], demo: star(3) }] },
  mouse: { ask: 'how many odd dots can there be?', pages: span(0, 8).map(n => ({ id: `o${n}`, n, what: `${n ? 'exactly ' : ''}${s(n, 'odd dot')}${n ? '' : ' at all'}.`, ...n % 2 ? TWOS : { eg: n ? n === 2 ? path(2) : star(n - 1) : round(3) } })) },
  bee: { ask: 'how long is the shortest round from a dot?', pages: [
    ...numbers(3, 8, 'r', k => `a dot whose shortest round has ${many(k)} lines.`, k => round(k)),
    { id: 'none', what: 'a dot with two lines or more, and no round goes through it.', so: 'who leaves by one line never comes back by another.', eg: { ...path(3), from: 1 } },
    { id: 'leaf', what: 'a round that goes through a leaf.', why: ['it comes in by the only line there is.', 'to get out again it would need another one.'], demo: { ...tail(4), from: 4 } },
    { id: 'pair', what: 'two rounds that share a line, and no third round anywhere.', why: ['fly along the first one, and leave out what they share.', 'then back along the other one. that is the third.'], demo: { n: 6, from: 0, pos: [[-.8, -.5], [0, -.5], [0, .5], [-.8, .5], [.8, -.5], [.8, .5]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [4, 5], [5, 2]] } }] },
  dog: { ask: 'how many sticks are to spare?', pages: [
    ...numbers(0, 6, 's', k => k ? `${s(k, 'stick')} to spare.` : 'nothing to spare.', k => k === 0 ? path(3) : k < 4 ? few({ ...all(4), edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]] }, k + 3) : few({ ...all(5), edges: [...loop(5), [0, 2], [1, 3], [2, 4], [3, 0], [4, 1]] }, k + 4)),
    { id: 'tape', what: 'something to spare, and still a striped stick.', so: 'the striped one is a bridge. there is no way round it.', eg: tail(3) },
    { id: 'differ', what: 'one stick to spare, or two, as it happens to take them.', why: ['what is left hangs together and has no round: a tree.', 'a tree has one line fewer than dots. so the same number is left over.'], demo: { n: 4, pos: ring(4), edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]] } }] },
  octopus: { ask: 'how many hands does the busiest dot hold?', pages: [
    ...numbers(1, 6, 'h', k => `somebody holds ${s(k, 'hand')}, and nobody holds more.`, star),
    { id: 'same', what: 'everybody holds the same number of hands, three or more.', so: 'such a net is called regular.', eg: all(4) },
    { id: 'odd', what: 'an odd number of hands, all counted together.', why: ['every line is held by two hands, one at each end.', 'so there are always twice as many hands as lines.'], demo: { n: 5, pos: ring(5), edges: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 4]] } },
    { id: 'each', what: 'everybody holds a different number of hands.', why: ['then somebody holds everybody, and somebody nobody at all.', 'but whoever holds everybody holds that one, too.'], demo: { n: 5, pos: [[0, 0], [-.7, -.55], [.7, -.55], [.7, .55], [-.7, .55]], edges: [[0, 1], [0, 2], [0, 3], [1, 2], [0, 4]] } }] },
  ghost: { ask: 'how many lines are missing at a dot?', pages: [
    ...numbers(0, 5, 'm', k => k ? `a dot where ${s(k, 'line is', 'lines are')} missing.` : 'a dot that is joined to everybody.', k => ({ n: k + 2, edges: [[0, 1]], pos: ring(k + 2) })),
    { id: 'twin', what: 'a net that looks just like its own ghost.', so: 'as many lines are missing as are there, in the same shape.', eg: path(4) },
    { id: 'ring', what: 'a net whose ghost is one single ring.', so: 'then everybody misses exactly two.', eg: round(5) },
    { id: 'both', what: 'a net in pieces, and its ghost is in pieces, too.', why: ['in different pieces? then the ghost joins them at once.', 'in the same piece? then they meet over somebody in another one.'], demo: { n: 5, from: 0, pos: [[-.8, -.3], [-.35, .55], [-.3, -.6], [.5, -.35], [.75, .4]], edges: [[0, 1], [1, 2], [3, 4]] } }] },
  dino: { ask: 'how many dots hold the others together?', pages: [
    ...numbers(0, 5, 'c', k => k ? `${k === 1 ? 'one dot holds' : `${many(k)} dots hold`} the others together.` : 'nobody has to hold the others together.', k => k ? path(k + 2) : round(3)),
    { id: 'two', what: 'four dots or more, and all but two are needed.', so: 'then it is one long way. the two are its ends.', eg: path(4) },
    { id: 'one', what: 'all but one are needed.', ...FAR },
    { id: 'all', what: 'every single dot is needed.', ...FAR }] },
  kitten: { ask: 'how many walls can a box have?', pages: [
    ...numbers(3, 8, 'w', k => `a box with ${many(k)} walls.`, k => round(k)),
    { id: 'tiles', what: 'five dots or more, and three walls round every box, outside, too.', so: 'now not one more line would fit without a crossing.', eg: { n: 5, pos: [[0, -.85], [.9, .75], [-.9, .75], [0, -.1], [0, .42]], edges: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 1], [3, 2], [4, 1], [4, 2], [4, 3]] } },
    { id: 'four', what: 'four dots, everybody joined to everybody, and no crossing.', so: 'one of them has to sit inside.', eg: { n: 4, pos: [[0, -.8], [.85, .7], [-.85, .7], [0, .2]], edges: [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]] } },
    { id: 'five', what: 'five dots, everybody joined to everybody, and no crossing.', why: ['ten lines, five dots: that makes six boxes and the outside.', 'seven times three walls are 21 sides, or more.', 'ten lines have two sides each. that is only 20.'], demo: { ...all(5), edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [0, 3], [1, 3], [1, 4], [2, 4]] } }] },
};
export const page = (id, p) => BOOKS[id].pages.find(x => x.id === p);

// ── which pages fit what is there. v: what the animal sees, N and E: the dots and lines one can see, G: the same as {n, edges}. plain: no arrows, no loops, nothing double
const near = (E, v) => E.filter(e => e.a !== e.b).map(e => [v.k.get(e.a), v.k.get(e.b)]);
// A page nobody can draw has its rule here as well (three, with its way through every dot): that is how tests/books.test.js can look for it in every small net and find none.
const FITS = {
  duckling: ({ v, E, arrows }) => !v.from ? [] : [`f${Math.max(...v.k.values())}`, v.lost && E.length && 'lost', ...arrows ? [] : near(E, v).map(([a, b]) => a !== undefined && (a === b ? 'same' : Math.abs(a - b) > 1 && 'skip'))],
  caterpillar: ({ v, G, plain }) => !v.lines ? [] : [`l${v.tips.length}`, plain && isTree(G) && (v.tips.length === 2 && G.n > 2 ? 'way' : v.tips.length === 1 && 'tree'), plain && v.tips.length === 3 && G.n < 11 && hamilton(G, { limit: 4000 }) && 'three'],
  mouse: ({ v }) => [v.lines && `o${v.odd.length}`],
  bee: ({ v, E, arrows }) => { if (!v.from || arrows) return []; const k = E.reduce((n, e) => n + (e.a === v.from) + (e.b === v.from), 0); return [v.lines ? k < 2 ? 'leaf' : `r${v.lines.length}` : k > 1 && 'none']; },
  dog: ({ v }) => !v.lines ? [] : [`s${v.extra}`, v.extra && v.must.length && 'tape'],
  octopus: ({ v, plain }) => { const d = [...v.d.values()]; return !v.lines ? [] : [`h${Math.max(...d)}`, Math.min(...d) === Math.max(...d) && d[0] > 2 && 'same', d.reduce((a, b) => a + b, 0) % 2 && 'odd', plain && new Set(d).size === d.length && 'each']; },
  ghost: ({ v, G, plain }) => { if (!plain || !G.edges.length) return []; const C = G.n < 13 && complement(G), one = X => components(X).count === 1; return [v.from && `m${v.far.length}`, C && G.n < 10 && isomorphism(G, C) && 'twin', C && degrees(C).every(k => k === 2) && one(C) && 'ring', C && !one(G) && !one(C) && 'both']; },
  dino: ({ v, G }) => G.n < 3 || components(G).count > 1 ? [] : [`c${v.cut.length}`, G.n > 3 && v.cut.length === G.n - 2 && 'two', v.cut.length === G.n - 1 && 'one', v.cut.length === G.n && 'all'],
  kitten: ({ v, G, plain }) => v.X.length || !v.lines ? [] : [...v.F.map(f => `w${f.lines.length}`), plain && G.n > 4 && v.parts === 1 && v.lines === 3 * G.n - 6 && 'tiles', plain && G.n === 4 && v.lines === 6 && 'four', plain && G.n === 5 && v.lines === 10 && 'five'],
};
export function fits(id, v, { N, E }) {
  const ix = new Map(N.map((n, i) => [n, i])), L = E.filter(e => ix.has(e.a) && ix.has(e.b)), G = { n: N.length, edges: L.map(e => [ix.get(e.a), ix.get(e.b)]) }, arrows = L.some(e => e.arrow), plain = !arrows && G.edges.every(([a, b]) => a !== b) && new Set(G.edges.map(([a, b]) => Math.min(a, b) * 1e3 + Math.max(a, b))).size === L.length;
  const got = new Set(FITS[id]({ v, N, E: L, G, arrows, plain })); return BOOKS[id].pages.filter(p => got.has(p.id)).map(p => p.id);
}

// ── what is written down. 'mouse:o4' in the save, in the order it was found. A page nobody can fill is there once its bell has been rung
const line = (id, p) => `${id}:${p}`;
export const has = (id, p) => save.finds.includes(line(id, p)), found = (id, from = save) => BOOKS[id]?.pages.filter(p => from.finds.includes(line(id, p.id))).length ?? 0, full = id => !!BOOKS[id] && found(id) === BOOKS[id].pages.length;
// What is new of it. Nobody writes down what can not be, whatever a clumsy picture looks like
export const note = (id, pages) => pages.filter(p => !page(id, p).why && add('finds', line(id, p)));
// "This can not be." True: then it is written down, with everything else that has the same reason. Otherwise there is a net that will do, and it says how large one of them is
export function rings(id, p) { const P = page(id, p); return P.why ? { true: true, pages: (P.also ?? [p]).filter(q => add('finds', line(id, q))), P } : { true: false, dots: P.eg.n, P }; }
