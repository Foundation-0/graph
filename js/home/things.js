// What the dot can have at home, and what brings it. Three kinds of things: the ones that come at a number of points and fit in any home, one for every world somebody knows by heart, which does at home what that world is about, and one for every full notebook, in which its owner lives.
// Whether something is there is counted from the points (js/mastery.js), like everything else. Only once it is unwrapped is it written down (seen: 'home:stool'), and then it stays, whatever becomes of the points.
// No DOM and no drawing in here, so that tests can import it. The pictures are in furniture.js, trophies.js and papers.js.
import { all, known, most, points } from '../mastery.js';
import { BOOKS, found } from '../company/books.js';

export const WALL = 560, FLOOR = 230, WIDE = 1600, WING = 700, UNIT = 56; // the home, in its own measure: x from the left wall, y from the line where the wall meets the floor (up is less). UNIT: how large a 1 is in the pictures
// on: where it can be. floor: stands on it (0,0 is under its feet). wall: hangs on it (0,0 is its middle). top: hangs from the ceiling (0,0 is up there). w, h: how much room it takes, in units. flat: one can walk on it. light: shines in the dark.
const at = (points, id, on, w, h, name, say, o) => ({ id, on, w, h, name, say, by: { points }, ...o }), heart = (world, id, on, w, h, name, say, o) => ({ id, on, w, h, name, say, by: { world }, ...o }), place = (book, id, on, w, h, name, say, o) => ({ id, on, w, h, name, say, by: { book }, ...o });
export const THINGS = [
  at(2, 'cushion', 'floor', 1.7, .8, 'a cushion', 'the first thing one needs.'),
  at(6, 'stool', 'floor', 1.5, 1.3, 'a stool', 'three legs. it never wobbles.'),
  at(14, 'clock', 'wall', 1.8, 1.8, 'a clock', 'it knows what time it really is.'),
  at(24, 'bulb', 'top', 1.6, 3.2, 'a lamp', 'on. off. on.', { light: true }),
  at(30, 'bed', 'floor', 4.4, 2.3, 'a bed', 'good night.'),
  at(44, 'window', 'wall', 3, 3, 'a window', 'the same weather as outside.'),
  at(52, 'table', 'floor', 3.2, 2.2, 'a table', 'round, so that nobody sits at the end.'),
  at(68, 'radio', 'floor', 1.8, 1.7, 'a radio', 'it knows six songs. they are all short.'),
  at(77, 'ball', 'floor', 1.2, 1.2, 'a ball', 'it comes down as often as it goes up.'),
  at(95, 'shelf', 'wall', 3.4, 1.8, 'a shelf', 'in order of size. for now.'),
  at(113, 'fish', 'floor', 2, 2.6, 'a fish', 'it thinks you are the one in the glass.'),
  at(131, 'stove', 'floor', 2.2, 3.2, 'a stove', 'there is always soup.', { light: true }),
  at(149, 'swing', 'top', 2, 6.6, 'a swing', 'high or low, it takes about the same time.'),
  at(158, 'telescope', 'floor', 2.4, 3, 'a telescope', 'everything up there is a dot, too.'),
  at(176, 'bath', 'floor', 3.6, 2.1, 'a bath', 'ink comes off. mostly.'),
  at(194, 'horse', 'floor', 2.8, 2.6, 'a horse', 'it goes on and on and stays here.'),
  at(204, 'piano', 'floor', 3.4, 3, 'a piano', 'any key will do.'),
  at(234, 'statue', 'floor', 1.8, 3.4, 'you, in gold', 'the paper map is full of points. this is what they weigh.'),
  at(262, 'moon', 'top', 2, 2.8, 'a small moon', 'found under the paper. nobody asked for it back.', { light: true }),
  at(290, 'snail', 'floor', 1.6, 1.1, 'a snail', 'it is on its way.'),
  at(320, 'door', 'floor', 2, 3.6, 'a door', 'you come out where you went in.'),
  at(354, 'friend', 'floor', 1.4, 1.7, 'somebody else', 'there was nothing left to win. so somebody moved in.'),

  heart('dot', 'lights', 'wall', 4.4, 1.3, 'a string of lights', 'one line missing, and half of it is dark.', { light: true }),
  heart('hands', 'hooks', 'wall', 4, 1.9, 'hooks that shake hands', 'every shake takes two. so they never count to an odd number.'),
  heart('disguises', 'mirror', 'wall', 2.6, 3.2, 'a mirror', 'it looks different every time. it is always the same.'),
  heart('walk', 'rug', 'floor', 5, 1.7, 'a rug', 'one thread, from end to end.', { flat: true }),
  heart('visits', 'train', 'floor', 5, 1.9, 'a train', 'every station once, and home again.', { flat: true }),
  heart('ripples', 'basin', 'floor', 2.8, 1.9, 'a basin', 'first the near ones, then the next, then the next.'),
  heart('trees', 'plant', 'floor', 2.4, 3.6, 'a plant', 'every new leaf brings one new line. never a loop.'),
  heart('tangle', 'cradle', 'wall', 2.6, 2.6, 'a picture of string', 'it only looked like a knot.'),
  heart('paint', 'glass', 'wall', 2.8, 2.8, 'a coloured window', 'five round one. with three colours it does not work.', { light: true }),
  heart('arrows', 'dominoes', 'floor', 4.6, 1.1, 'dominoes', 'each one waits for the one before.'),
  heart('pairs', 'socks', 'wall', 4.6, 1.7, 'socks on a line', 'everybody finds the other one.'),
  heart('rivers', 'fountain', 'floor', 2.8, 3, 'a fountain', 'what goes up comes down again. all of it.'),
  heart('sixes', 'lantern', 'top', 2.8, 4.2, 'a lantern with six corners', 'two colours, as you like. there is always a triangle.', { light: true }),
  heart('crowds', 'globe', 'floor', 2.2, 2.5, 'a snow globe', 'shake it. sooner or later they all hang together.'),
  heart('lamps', 'switches', 'wall', 4.2, 1.4, 'five lamps', 'every switch is also the neighbours’.', { light: true }),
  heart('chase', 'cat', 'floor', 3.6, 1.9, 'a cat and a mouse', 'round a ring, one cat is never enough.'),
  heart('sand', 'sandbox', 'wall', 2.6, 2.6, 'a tray of sand', 'four grains are too many. so they all move out.'),
  heart('drum', 'drum', 'floor', 2.4, 2.3, 'a drum', 'some places never move, however hard you hit.'),
  heart('doors', 'tiles', 'wall', 2.4, 2.4, 'nine tiles, one missing', 'every slide can be taken back.'),
  heart('forever', 'picture', 'wall', 3, 2.4, 'a picture of this room', 'with a picture in it.'),
  heart('nobody', 'chest', 'floor', 2.6, 2, 'a chest', 'nobody knows what is in it. yet.'),

  // for a full notebook (js/company/books.js). Its owner lives there, whenever it does not come along
  place('duckling', 'nest', 'floor', 2.7, 1.1, 'a nest', 'three rings round the middle: one step, two, three.'),
  place('caterpillar', 'branch', 'floor', 4, 2.1, 'a branch', 'without its leaves it is only a path.'),
  place('mouse', 'cheese', 'floor', 3.7, 1.7, 'cheese', 'an even number of tunnels at every hole.'),
  place('bee', 'hive', 'top', 2.6, 3.4, 'a hive', 'seven rooms, and one round through all of them.'),
  place('dog', 'kennel', 'floor', 2.8, 2.5, 'a kennel', 'five sticks. whichever you take, it still hangs together.'),
  place('octopus', 'pool', 'floor', 3.2, 1.1, 'a pool', 'from the middle it can reach all eight.'),
  place('ghost', 'sheet', 'floor', 3.6, 2.6, 'a bed sheet', 'what is there and what is not there look the same.'),
  place('dino', 'stones', 'floor', 3.4, 1.3, 'a ring of stones', 'whichever stone you lift, the others stay together.'),
  place('kitten', 'carton', 'floor', 2.2, 2, 'a box', 'eight corners, twelve edges, six sides. it has checked.'),
];
// What covers the wall and the floor, and one that makes the home wider. The first of each is always there.
const cover = (kind, id, points, name, say) => ({ kind, id, name, say, by: { points } });
export const PAPERS = [
  cover('wall', 'plain', 0, 'a bare wall', 'as it was.'), cover('wall', 'stripes', 10, 'stripes', 'parallel. they will never meet.'), cover('wall', 'dots', 37, 'dots', 'relatives, all of them.'), cover('wall', 'leaves', 86, 'leaves', 'a wall that would rather be a hedge.'), cover('wall', 'night', 140, 'stars', 'it stays up late.'), cover('wall', 'waves', 185, 'waves', 'the sea, folded and glued.'), cover('wall', 'squares', 214, 'squared paper', 'in case somebody has an idea.'),
  cover('floor', 'boards', 0, 'boards', 'as it was.'), cover('floor', 'checks', 19, 'checks', 'two colours are enough here.'), cover('floor', 'carpet', 60, 'a carpet', 'quiet.'), cover('floor', 'tiles', 122, 'six-sided tiles', 'three at every corner, and nothing left over.'), cover('floor', 'grass', 167, 'grass', 'the outside, inside.'),
];
export const MORE = { kind: 'more', id: 'wing', name: 'more room', say: 'the wall has moved over.', by: { points: 104 } };
export const GOODS = [...THINGS, ...PAPERS, MORE];

const mark = x => 'home:' + (x.kind ? `${x.kind}-` : '') + x.id;
export const seen = (save, x) => x.by.points === 0 || save.seen.includes(mark(x));
export const earned = (save, x, n = all(save)) => x.by.world ? known(save, x.by.world) : x.by.book ? found(x.by.book, save) >= BOOKS[x.by.book].pages.length : n >= x.by.points;
export const parcels = save => { const n = all(save); return GOODS.filter(x => !seen(save, x) && earned(save, x, n)); }; // here, but still wrapped
export const next = save => { const n = all(save); return GOODS.filter(x => x.by.points > n && !seen(save, x)).sort((a, b) => a.by.points - b.by.points)[0] ?? null; };
export const unwrap = (save, x) => { if (!seen(save, x)) save.seen.push(mark(x)); };
export const wide = save => WIDE + (seen(save, MORE) ? WING : 0);
export const far = (save, x) => x.by.book ? `${found(x.by.book, save)} of ${BOOKS[x.by.book].pages.length}` : x.by.world ? `${points(save, x.by.world)} of ${most(x.by.world)}` : `${x.by.points}`; // how far away it still is

// ── where things are
export const box = (x, p) => { const w = x.w * UNIT / 2, h = x.h * UNIT; return { l: p[0] - w, r: p[0] + w, t: x.on === 'top' ? -WALL : x.on === 'wall' ? p[1] - h / 2 : p[1] - h, b: x.on === 'top' ? -WALL + h : x.on === 'wall' ? p[1] + h / 2 : p[1] }; };
// As near to where somebody wants it as the home allows: nothing half in the wall, nothing on the ceiling that does not hang there.
export function settle(x, [px, py], W) {
  const w = Math.min(x.w * UNIT / 2 + 8, W / 2), h = x.h * UNIT / 2, c = (v, a, b) => Math.max(a, Math.min(b, v)); px = c(px, w, W - w);
  return [px, x.on === 'top' ? -WALL : x.on === 'wall' ? c(py, -WALL + h + 14, -h - 14) : c(py, x.flat ? x.h * UNIT + 6 : 34, FLOOR - 14)].map(Math.round);
}
const over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
// Between l and r: the free place that is nearest to the middle, and if there is none, the least crowded one. there: [{x, p}], what is there already.
// Where something is free there is also a place right beside a neighbour, so it is enough to look there, and at a few in between that look less squeezed.
export const ROWS = { top: [0], wall: [-.6, -.45, -.75, -.3].map(f => f * WALL), floor: [.45, .7, .25, .9].map(f => f * FLOOR) };
export function free(x, there, W, l = 0, r = W) {
  const near = there.filter(q => !x.flat === !q.x.flat).map(q => box(q.x, q.p)), mid = (l + r) / 2, w = x.w * UNIT / 2, X = [...Array.from({ length: 25 }, (_, i) => mid + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (r - l) / 26), ...near.flatMap(b => [Math.floor(b.l - w), Math.ceil(b.r + w)])].filter(v => v >= l && v <= r);
  let best = null, most = Infinity, away = Infinity;
  for (const y of ROWS[x.on]) for (const v of X) { const p = settle(x, [v, y], W), B = box(x, p), n = Math.round(near.reduce((s, b) => s + over(B, b), 0)), d = Math.abs(p[0] - mid); if (n < most || (n === most && d < away)) { most = n; away = d; best = p; } }
  return best;
}
