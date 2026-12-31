// Stickers: small proofs that you were here. Some say how to get them. The secret ones only hum.
// on: which bits of news to listen to (see tell in js/feats.js). Whatever the save alone can prove listens at the map as well, for those who did it before there were stickers. when(d, x): d is the news, x = {save, G, done, atlas, links, deep, worlds}.
// say: what it says once you have it. how: the clue before. No DOM and no drawing in here; the pictures are in js/album-art.js.
import * as G from './graph.js';
import { tier } from './mastery.js';

const twins = (g, h) => g.n === h.n && g.edges.length === h.edges.length && !!G.isomorphism(g, h), drawn = make => (d) => d.own && twins(d.graph, make());
const HOUSE = () => ({ n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [4, 2]] }), FISH = () => ({ n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [5, 0]] });
const K33 = () => G.make.bipartite(3, 3), full = (x, id, bit) => x.worlds[id]?.rooms?.length > 0 && x.worlds[id].rooms.every((_, i) => (x.save.marks[id]?.[i] ?? 0) & bit);
const swift = (x, id) => (x.worlds[id]?.rooms ?? []).map((_, i) => tier(x.save, id, i) === 3); // by the tier and not by the third drop, which means something else where nobody counts touches
const here = (x, L) => L.every(a => x.worlds[a.id]); // nothing can be said about all of them while one is ill
const bells = (x, L) => L.reduce((s, a) => s + (x.worlds[a.id]?.bells ?? 0), 0), rung = (x, L) => x.save.bells.filter(b => L.some(a => a.id === b.replace(/-\d+$/, ''))).length;
const words = L => x => here(x, L(x)) && L(x).every(a => (x.worlds[a.id]?.words ?? []).every(w => x.save.words.includes(w.id)));
const upper = x => x.atlas.filter(a => a.id !== 'playground');

export const STICKERS = [
  // ── above
  { id: 'line', name: 'a line', say: 'where it all started.', how: 'solve any room.', on: 'win', when: () => true },
  { id: 'nope', name: 'nope', say: 'you said no, and you were right.', how: 'ring the bell when something cannot be done.', on: 'bell', when: d => d.truth === true },
  { id: 'chorus', name: 'a chorus of no', say: 'every impossible thing up here, proved impossible.', how: 'ring every bell on the paper map.', on: 'bell map', when: (d, x) => here(x, upper(x)) && rung(x, upper(x)) >= bells(x, upper(x)) },
  { id: 'barehand', name: 'bare hands', say: 'ten rooms in a row, and nobody showed you.', how: 'ten rooms in a row without the pointing hand.', on: 'win', when: (d, x) => (x.save.tally.streak ?? 0) >= 10 },
  { id: 'feather', name: 'feather', say: 'twenty-five rooms, hardly touched.', how: 'be swift in twenty-five rooms.', on: 'win', when: (d, x) => Object.keys(x.worlds).flatMap(id => swift(x, id)).filter(Boolean).length >= 25 },
  { id: 'spotless', name: 'spotless', say: 'one world, and not a drop left in it.', how: 'swift in every room of one world, and nobody showed you.', on: 'win', when: (d, x) => full(x, d.id, 2) && swift(x, d.id).every(Boolean) },
  { id: 'mule', name: 'mule', say: 'you stayed until it gave in.', how: 'do not give up on a room for a long time.', on: 'win', when: d => d.stayed > 420 },
  { id: 'blink', name: 'blink', say: 'it was over before it began.', how: 'solve a room in seven seconds.', on: 'win', when: d => d.secs < 7 && d.touches > 0 },
  { id: 'pair', name: 'four hands', say: 'a line needs two.', how: 'solve a room with somebody next to you.', on: 'win', when: d => d.pair === true },
  { id: 'table', name: 'a table for two', say: 'nobody got here alone.', how: 'finish every room for two, together.', on: 'duet', when: d => d.id === 'together' && d.done === true },
  { id: 'rematch', name: 'once more', say: 'somebody won. nobody minded.', how: 'play every game against each other.', on: 'duet', when: d => d.id === 'against' && d.done === true },
  { id: 'wardrobe', name: 'overdressed', say: 'fourteen presents, one dot.', how: 'finish every world on the paper map.', on: 'world map', when: (d, x) => upper(x).every(a => x.done(a.id)) },
  { id: 'dictionary', name: 'dictionary', say: 'every word up here, still wriggling.', how: 'catch every word on the paper map.', on: 'word map', when: (d, x) => words(upper)(x) },
  { id: 'eye', name: 'the big picture', say: 'a dot, in a map, in a dot.', how: 'colour in everything.', on: 'finale', when: () => true },
  { id: 'miles', name: 'worn shoes', say: 'fifty lines walked, up here and down there.', how: 'walk far on the map.', on: 'step', when: (d, x) => (x.save.tally.steps ?? 0) >= 50 },
  { id: 'morning', name: 'good morning', say: 'one page torn off.', how: 'solve the page of the day.', on: 'day', when: d => d.drops > 0 },
  { id: 'week', name: 'seven mornings', say: 'not in a row. who is counting.', how: 'solve seven pages of the day. any seven.', on: 'day', when: (d, x) => x.save.days.length >= 7 },
  { id: 'perfect', name: 'not one too many', say: 'nobody could have done it better.', how: 'all three drops from one page of the day.', on: 'day', when: d => d.drops >= 3 },
  { id: 'crowd', name: 'party', say: 'forty dots, all your doing.', how: 'draw a very big graph on the empty page.', on: 'draw', when: d => d.own && d.graph.n >= 40 },
  // ── above, and secret
  { id: 'postman', name: 'the postman', secret: true, say: 'every world once. there is only one way, and its mirror.', how: 'the map is a graph too. visit everybody, once.', on: 'step', when: (d, x) => d.map === 'above' && d.past.length >= x.atlas.length && new Set(d.past.slice(-x.atlas.length)).size === x.atlas.length },
  { id: 'surveyor', name: 'the surveyor', secret: true, say: 'every line on the map has felt your shoes.', how: 'lines are for walking. all of them.', on: 'step', when: (d, x) => x.links.every(([a, b]) => x.save.trod.includes(a < b ? `${a}-${b}` : `${b}-${a}`)) },
  { id: 'tickle', name: 'ticklish', secret: true, say: 'seven is too many.', how: 'the dot has feelings. and ribs.', on: 'poke', when: d => d.n >= 7 },
  { id: 'owl', name: 'night owl', secret: true, say: 'it is late. the map knows.', how: 'some things only come out when you should be asleep.', on: 'map', when: d => d.hour < 5 },
  { id: 'wolf', name: 'wolf', secret: true, say: 'next time nobody will come.', how: 'cry it three times.', on: 'bell', when: d => d.truth === false && d.n >= 3 },
  { id: 'nap', name: 'a nap', secret: true, say: 'it dreamt of a bigger map.', how: 'do nothing. keep doing it.', on: 'idle', when: d => d.secs >= 45 },
  { id: 'strings', name: 'every string', secret: true, say: 'the title is an instrument.', how: 'the front door can be played.', on: 'title', when: d => d.all },
  { id: 'leonhard', name: 'leonhard', secret: true, say: 'as far as anybody knows, he never went to königsberg.', how: 'somebody started all this in 1736. say his name.', on: 'type', when: d => d.text.endsWith('euler') },
  { id: 'console', name: 'behind the curtain', secret: true, say: 'you knocked. good manners.', how: 'where the machine talks to itself, knock.', on: 'knock', when: () => true },
  { id: 'fish', name: 'it is a fish', secret: true, say: 'a square and a triangle, sharing a dot.', how: 'you met it at the ball. draw it yourself.', on: 'draw', when: drawn(FISH) },
  { id: 'house', name: 'the house', secret: true, say: 'every child draws it. in one stroke.', how: 'one stroke, five dots, eight lines. on your own page.', on: 'draw', when: drawn(HOUSE) },
  { id: 'peter', name: 'troublemaker', secret: true, say: 'ten dots, three hands each. drawn from memory.', how: 'ten dots, many faces. draw one by hand.', on: 'draw', when: drawn(G.make.petersen) },
  { id: 'culprits', name: 'three wells', secret: true, say: 'one of the two that will never lie flat.', how: 'three cats, three wishes. on your own page.', on: 'draw', when: drawn(K33) },
  { id: 'cube', name: 'a box', secret: true, say: 'the inside is included.', how: 'eight corners. on your own page.', on: 'draw', when: drawn(G.make.cube) },
  { id: 'mapmap', name: 'a map of the map', secret: true, say: 'now draw the map of that one.', how: 'draw where you are.', on: 'draw', when: (d, x) => d.own && twins(d.graph, { n: x.atlas.length, edges: x.links.map(([a, b]) => [x.atlas.findIndex(q => q.id === a), x.atlas.findIndex(q => q.id === b)]) }) },
  { id: 'naked', name: 'as drawn', secret: true, say: 'one dot. two legs. enough.', how: 'go as you came. no presents, no company.', on: 'look', when: (d, x) => upper(x).some(a => x.done(a.id)) && upper(x).every(a => !x.done(a.id) || x.save.look.off.includes(a.id)) && !x.save.look.pet && x.save.look.who === 'dot' && ['hat', 'nose', 'hand'].every(k => (x.save.look[k] ?? 'none') === 'none') },
  // ── under the paper
  { id: 'fell', name: 'mind the gap', deep: true, say: 'that was not a dot.', how: 'there is a hole in the map.', on: 'map', when: d => d.map === 'below' },
  { id: 'crumbs', name: 'far from home', deep: true, secret: true, say: 'six lines out. a thousand other dots are just as far.', how: 'walk until even the lines get tired.', on: 'step', when: d => d.map === 'below' && d.out >= 6 },
  { id: 'cabinet', name: 'odd things', deep: true, secret: true, say: 'you looked in every corner of a place that has no corners.', how: 'somebody left things lying about in the dark.', on: 'far', when: (d, x) => x.save.far.length >= d.all },
  { id: 'coil', name: 'dizzy', deep: true, secret: true, say: 'you walked round one dot, and north had moved.', how: 'go round one dot, all seven of its friends, and look up.', on: 'step', when: d => d.map === 'below' && d.round },
  { id: 'silence', name: 'the silent bell', deep: true, say: 'some bells cannot be rung yet.', how: 'find a question nobody has answered.', on: 'bell', when: d => d.truth === null },
  { id: 'deepbells', name: 'no, all the way down', deep: true, say: 'every bell in the dark.', how: 'ring every bell under the paper.', on: 'bell map', when: (d, x) => here(x, x.deep) && rung(x, x.deep) >= bells(x, x.deep) },
  { id: 'zoo', name: 'followed', deep: true, say: 'seven of them. they do not eat much.', how: 'finish every world under the paper.', on: 'world map', when: (d, x) => x.deep.every(a => x.done(a.id)) },
  { id: 'lexicon', name: 'the other dictionary', deep: true, say: 'words for things without edges.', how: 'catch every word under the paper.', on: 'word map', when: (d, x) => words(q => q.deep)(x) },
  { id: 'inside', name: 'it was you', deep: true, say: 'there was room for all of it.', how: 'light every lamp there is.', on: 'woken', when: () => true },
];
