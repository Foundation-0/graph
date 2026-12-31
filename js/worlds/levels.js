// Levels of one's own: a drawing, and something to do with it. What each of the six things asks for, whether it can be done at all, and where everybody stands.
// No drawing and no DOM in here, so that tests can import it. The rooms themselves are in level-rooms.js, the shelf they stand on in js/made.js.
import * as G from '../graph.js';
import * as M from './playground-maths.js';
import { WAS } from '../save.js';

// Each of them is named after the world it comes from, looks like it, and is judged by the same mathematics.
export const GOALS = {
  __proto__: null, // a goal comes out of a link, and “constructor” is not one
  walk: { name: 'every line once', ask: 'walk along every line. once is enough.', why: 'whoever passes through a dot comes in by one line and leaves by another. so every dot needs an even number of lines, except where the walk begins and where it stops.' },
  visits: { name: 'every dot once', ask: 'visit every dot. nobody twice.', why: 'for the lines there is a rule that tells at once whether it works. for the dots nobody has found one as good. so everybody has to try, and computers do too.' },
  hands: { name: 'fill every hand', ask: 'fill every hand.', why: 'every line is held at both ends, so it takes two hands. that is why all the hands together can always be counted in twos. there may be more than one way to fill them.' },
  trees: { name: 'cut the loops', ask: 'cut the loops. drop nobody.', why: 'a line on a loop can go, because there is another way round. when no loop is left, every line that is still there is needed.' },
  tangle: { name: 'untangle it', ask: 'move the dots until no lines cross.', why: 'where the dots are makes no difference to who holds whom. some drawings can always be pulled flat. others never can, and inside every one of those hides one of the same two small knots.' },
  paint: { name: 'paint it', ask: 'paint every dot. joined dots refuse to match.', why: 'a dot only minds its neighbours. so it is not the number of dots that counts, but how many of them all hold each other. everybody in such a crowd needs a colour of their own.' },
};
export const DOTS = 30, LINES = 60, POTS = 6; // as much as fits on a phone and can be judged at once

// What was drawn, as a graph. Arrows only mean something to whoever walks along the lines.
export function read(L) {
  const D = M.decode(L.code); if (!D || !D.dots.length) return null;
  return { n: D.dots.length, edges: D.lines.map(([a, b]) => [a, b]), dir: D.lines.map(l => L.goal === 'walk' && !!l[2]), dots: D.dots };
}
const apart = X => X.edges.some(([a, b], i) => X.edges.some(([c, d], j) => j > i && a !== c && a !== d && b !== c && b !== d)), loops = X => X.edges.length - X.n + G.components(X).count;
// Why this drawing is not good for that. '' if it is.
export function unfit(goal, X) {
  if (!X || X.n < 2 || !X.edges.length) return 'draw two dots and a line first.'; if (X.n > DOTS) return `too many dots. ${DOTS} at most.`; if (X.edges.length > LINES) return `too many lines. ${LINES} at most.`;
  if (goal === 'walk' && X.edges.length < 2) return 'one line is not much of a walk.'; if (goal === 'visits' && X.n < 3) return 'two dots are no trouble. draw one more.';
  if (goal === 'hands' && X.n > 14) return 'fourteen dots at most.'; if (goal === 'hands' && X.edges.length > 26) return 'twenty-six lines at most.'; if (goal === 'trees' && !loops(X)) return 'there is no loop to cut.'; if (goal === 'tangle' && !apart(X)) return 'nothing in it could ever cross.'; return '';
}
// Can it be done? truth: true, false, or null for “we cannot tell”. The rest is what the hand and the bell need to know.
export function know(goal, X, pots) {
  if (goal === 'walk') { const s = M.oneStroke(X); return { truth: !!s.walk, ...s }; }
  if (goal === 'visits') { const v = M.done(M.visitAll({ n: X.n, edges: X.edges })); return { truth: v.path ? true : v.sure ? false : null, path: v.path, gap: v.gap }; }
  if (goal === 'paint') { const f = M.done(M.fewest({ n: X.n, edges: X.edges })), least = Math.max(2, f.k); pots = Math.max(2, Math.min(POTS, pots ?? least)); return { truth: f.k <= pots ? true : f.sure ? false : null, few: f.k, paint: f.paint, pots, least }; }
  if (goal === 'tangle') { const flat = M.planar(X); return { truth: flat, knot: flat ? null : M.done(M.culprit(X)) }; }
  return { truth: true };
}
// How few touches count as neat. Nobody has measured these rooms, so it is what the best way takes and a quarter more.
export function par(goal, X, K) {
  if (K.truth === false) return 3; const m = X.edges.length, more = k => Math.max(k + 1, Math.ceil(k * 1.25));
  if (goal === 'walk') return more(m + 1); if (goal === 'visits') return more(X.n); if (goal === 'hands') return more(m); if (goal === 'trees') return more(loops(X)); if (goal === 'tangle') return Math.max(3, X.n);
  const size = Array(Math.max(K.pots, K.few)).fill(0); K.paint.forEach(k => { size[k]++; }); return more(size.sort((a, b) => b - a).reduce((s, k, i) => s + k * (i + 1), 0)); // the largest crowd gets the first colour
}
// The rest of the walk from here: which lines, in which order, and which dots they lead to. null if there is none.
export function onward(X, at, spent) {
  const left = X.edges.map((_, i) => i).filter(i => !spent.has(i)); if (!left.length) return null; const Y = { n: X.n, edges: left.map(i => X.edges[i]), dir: left.map(i => X.dir[i]) }, w = M.oneStroke(Y, at).walk; if (!w) return null;
  let { dots, lines } = w; if (dots[0] !== at) { // a round trip may begin anywhere on it
    const k = dots.indexOf(at); if (k < 0 || dots[0] !== dots[dots.length - 1]) return null; dots = [...dots.slice(k, -1), ...dots.slice(0, k + 1)]; lines = [...lines.slice(k), ...lines.slice(0, k)]; }
  return { dots, lines: lines.map(i => left[i]) };
}
// The drawing, on this screen: as large as the box allows, hardly stretched, and lying on its side where that fits better. box: {x, y, w, h}, x and y in the middle.
export function place(dots, box) {
  const X = dots.map(d => d.x), Y = dots.map(d => d.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), w = Math.max(x1 - x0, 1), h = Math.max(y1 - y0, 1), fit = (a, b) => Math.min(box.w / a, box.h / b, 2.2), turn = fit(h, w) > fit(w, h) * 1.25;
  const [a, b] = turn ? [h, w] : [w, h], k = fit(a, b), kx = Math.min(box.w / a, k * 1.3), ky = Math.min(box.h / b, k * 1.3), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return dots.map(d => { const x = d.x - mx, y = d.y - my, [u, v] = turn ? [-y, x] : [x, y]; return { x: box.x + u * kx, y: box.y + v * ky }; });
}
export const crowded = P => { let d = Infinity; for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) d = Math.min(d, Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y)); return d; }; // how close the closest two are

// ── keeping them. A level: {id, name, goal, code: the drawing (see encode in playground-maths.js), pots, rev: how often it was changed, was: what it has been before (see thumb), best, marks, came: somebody else made it}
const NAMES = ['the long way round', 'soup', 'a small disaster', 'left sock', 'the good chair', 'half a sandwich', 'almost a fish', 'the quiet one', 'mind the step', 'a door, perhaps', 'two left shoes', 'what the cat did', 'not a triangle', 'the last biscuit', 'under the table', 'somebody else', 'wet paint', 'a bit much', 'early monday', 'the wrong hat', 'nobody home', 'a spare button', 'more soup', 'the thing upstairs'];
export const christen = (had, r = Math.random()) => { const L = NAMES.filter(x => !had.includes(x)); return L.length ? L[Math.floor(r * L.length)] : `number ${had.length + 1}`; };
export const fresh = () => Array.from({ length: 10 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
export const alike = (a, b) => ['goal', 'code', 'pots'].every(k => a[k] === b[k]);
// A level's thumbprint: fourteen letters that come out the same wherever they are worked out, and differently for any other drawing or question.
export function thumb(L, salt = '') { let a = 0x9e3779b9, b = 0x41c6ce57; for (const ch of [salt, L.goal, L.pots ?? '', L.code].join('|')) { const k = ch.charCodeAt(0); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); a ^= b >>> 15; b ^= a >>> 13; } return [a, b].map(x => (x >>> 0).toString(36).padStart(7, '0').slice(-7)).join('').slice(0, 14); }
// Another drawing or another question makes it another level: whatever was reached in it before was reached in the old one. It remembers what it was, so that two machines can tell a later one from another one.
export const change = (L, o) => { const N = { ...L, ...o, rev: (L.rev ?? 0) + 1 }; return alike(L, N) ? N : { ...N, was: [...(L.was ?? []).filter(f => f !== thumb(L)), thumb(L)].slice(-WAS), best: null, marks: 0 }; };
