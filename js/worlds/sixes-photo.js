// A party photographed at night, and the negative it was printed from: where the photograph has a line the film has none, and the other way round.
// So a bunch of friends in the one is a bunch of strangers in the other. Slide the film across and see.
import { TAU, clamp, dist, ease, lerp, rng } from '../util.js';
import { INK, PAPER, blob, mix, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';

const RED = '#ff3d2e', BLUE = '#2f5bff', NIGHT = '#1d3a73', DUSK = ['#27488a', '#17305f'], AMBER = '#c97a3c', RUST = '#8f4a22';
const SKIN = ['#ffd400', '#ff8ec2', '#fffdf6', '#b18cff', '#ffa63d', '#d3f24b', '#7fdcd2'], NUM = ['nobody', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const read = s => s.split(' ').map(e => [...e].map(x => parseInt(x, 36))), inv = h => '#' + [1, 3, 5].map(i => (255 - parseInt(h.slice(i, i + 2), 16)).toString(16).padStart(2, '0')).join('');
// Nine guests: one best bunch of friends (four), one best bunch of strangers (five), and half the pairs on each side. No face stands on a line, seen or unseen.
export const NINE = { n: 9, edges: read('01 02 03 04 07 08 14 15 23 34 35 37 38 45 46 48 56 57'), pos: [[-.573, -.926], [.904, .138], [.682, -.555], [.089, -.939], [-.973, .2], [.633, .695], [-.673, .645], [-.943, -.517], [.237, .907]] };
// Twenty guests: one bunch of six, hidden. Every other one stops at four, and so does whoever begins with the popular guests.
export const TWENTY = { n: 20, edges: read('01 02 05 07 09 0b 0c 0e 0f 13 14 15 19 1a 1c 1d 1f 1g 1j 25 26 27 28 2b 2c 2d 2j 36 38 3d 3e 3f 3h 3j 48 4a 4d 4f 4j 57 58 5b 5c 5h 5i 68 6d 6f 6g 6h 78 7a 7b 7c 7f 7h 89 8a 8d 8f 8i 9b 9c 9e 9f 9h 9i 9j ab ac ad ah ai aj bc bh de dg ef fg fh gj hi hj ij'), pos: [[.203, -.886], [-.893, -.456], [-1, .049], [-.243, .853], [-.932, .498], [-.412, -.822], [-.526, 1], [.238, 1], [-.089, -1], [.892, -.026], [-.765, -.921], [.983, .458], [.825, .969], [-.591, .564], [.438, -1], [.294, -.367], [-.807, 1], [-.027, .987], [.405, .153], [-.525, -.003]] };
const mates = g => { const A = Array.from({ length: g.n }, () => new Set()); for (const [a, b] of g.edges) { A[a].add(b); A[b].add(a); } return A; };
const around = P => { const o = { x: P.reduce((s, p) => s + p.x, 0) / P.length, y: P.reduce((s, p) => s + p.y, 0) / P.length }, a = p => Math.atan2(p.y - o.y, p.x - o.x); return P.slice().sort((p, q) => a(p) - a(q)); };

const hull = P => { const L = P.slice().sort((a, b) => a.x - b.x || a.y - b.y), half = L => { const H = []; for (const p of L) { while (H.length > 1 && turn(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); return H; }; return [...half(L), ...half(L.slice().reverse())]; }, turn = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
// When everybody holds everybody, the lines close into a stone, cut along every line.
function gem(c, P, t, ink = x => x) {
  if (P.length < 3) return; let F = [hull(P)]; const slice = (a, b) => { F = F.flatMap(f => { const L = [], R = []; f.forEach((p, i) => { const q = f[(i + 1) % f.length], u = turn(a, b, p), v = turn(a, b, q); if (u >= -1) L.push(p); if (u <= 1) R.push(p); if ((u > 1 && v < -1) || (u < -1 && v > 1)) { const k = u / (u - v), m = { x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) }; L.push(m); R.push(m); } }); return [L, R].filter(x => x.length > 2); }); };
  if (P.length > 3) for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) slice(P[i], P[j]); else { const o = { x: (P[0].x + P[1].x + P[2].x) / 3, y: (P[0].y + P[1].y + P[2].y) / 3 }; F = P.map((p, i) => [p, P[(i + 1) % 3], o]); }
  c.save(); c.globalAlpha *= .96; F.forEach((f, k) => { c.fillStyle = c.strokeStyle = ink(ICE[(k * 3 + Math.floor(t * .8)) % ICE.length]); c.lineWidth = 1; trace(c, f); c.fill(); c.stroke(); }); c.restore();
}
const STRANGE = 'here, lines join strangers. find the biggest bunch.';
const ICE = ['#fffdf6', '#ffd9ea', '#cfe6ff', '#fff0a8', '#ffc2d9', '#a9d0ff', '#ffe36b'];
const trace = (c, P) => { c.beginPath(); P.forEach(p => c.lineTo(p.x, p.y)); c.closePath(); };

export function photograph(g) {
  const S = g.newStage({ move: false, physics: { home: 60, damp: 9, unbound: true } }); S.on.drawEdge = S.on.drawNode = () => true; // the photograph draws its own: some of it twice
  const st = { act: 1, bunch: [], neg: false, f: -.4, film: false, moving: false, grab: null, frozen: false, white: 1, miss: [], tried: new Set(), dead: new Set(), left: 0, ends: 0, help: 0, tick: 0, gone: 0, sum: 0, big: 0, small: 0 };
  let P, A, N, tab = null, friends, strangers;
  // ── the paper: outer edge in capitals, picture in small letters
  const box = () => { const X0 = 4 - g.hw, X1 = g.hw - 4, Y0 = 2 - g.hh, Y1 = g.hh + 8; return { X0, X1, Y0, Y1, x0: X0 + 18, x1: X1 - 18, y0: Y0 + 18, y1: Y1 - 50, W: X1 - X0 }; }, edge = () => { const B = box(); return lerp(B.X1, B.X0, st.f); };
  const foot = B => (B.y1 - B.y0) * (g.tall ? .2 : .28); // room for the stone below the number
  const where = n => { const B = box(), cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; if (n.hex) { const f = st.small, H = foot(B), R = lerp(Math.min(B.x1 - B.x0, B.y1 - B.y0) * .36, H * .33, f), a = n.hex.a - TAU / 4; return { x: cx + Math.cos(a) * R, y: lerp(cy, B.y1 - H * .56, f) + Math.sin(a) * R }; } const [u, v] = g.tall ? [P.pos[n.i][1], P.pos[n.i][0]] : P.pos[n.i], m = n.r + 14; return { x: cx + u * ((B.x1 - B.x0) / 2 - m), y: cy + v * ((B.y1 - B.y0) / 2 - m) }; };
  const seat = jump => { for (const n of N) { const p = where(n); n.hx = p.x; n.hy = p.y; if (jump) { n.x = p.x; n.y = p.y; n.vx = n.vy = 0; } } hang(); }, hang = () => { if (tab) { tab.x = tab.hx = clamp(edge(), 40 - g.hw, g.hw - 40); tab.y = tab.hy = box().Y1 - 22; } };
  const invite = (party, r) => {
    g.ghost(null); S.nodes.length = S.edges.length = 0; S.cursor = S.press = S.hover = null; P = party; A = mates(P); S.opts.quiet = P.n > 9; st.bunch = []; st.left = 2 ** P.n - 1; st.ends = 0; st.tried.clear(); st.dead.clear();
    N = Array.from({ length: P.n }, (_, i) => S.node({ x: 0, y: 0, i, r: r * (g.tall ? 1.08 : 1), color: SKIN[(i * 3 + (P.n > 9 ? 1 : 0)) % 7], seed: (P.n > 9 ? 300 : 40) + i * 7, mood: null, dim: 0 })); seat(true);
    for (const [a, b] of P.n > 9 ? P.edges : G.pairs(P.n)) S.edge(N[a], N[b], { near: A[a].has(b), i: a, j: b, hidden: !A[a].has(b) });
    [friends, strangers] = [P, G.complement(P)].map(x => { const C = G.cliques(x); return C.filter(b => b.length === C[0].length); });
  };
  // ── who holds whom, in the picture that is showing
  const holds = (i, j, neg = st.neg) => A[i].has(j) !== neg, whole = (I, neg = st.neg) => I.every((a, k) => I.slice(k + 1).every(b => holds(a, b, neg))), still = () => st.f <= 0 || st.f >= 1;
  const fits = b => N.map(n => n.i).filter(i => !b.includes(i) && b.every(j => holds(i, j))), goal = () => st.act === 2 ? strangers : friends;
  const bump = () => { const key = st.bunch.slice().sort((a, b) => a - b).join(); if (!key || st.tried.has(key)) return; st.tried.add(key); st.left--; st.tick = 1; g.tween(st, { tick: 0 }, .25); };
  const pick = n => {
    if (n === tab) return slide(st.neg ? 0 : 1); if (st.frozen || !still()) { S.hop(n, 160); return; } const was = whole(st.bunch) ? st.bunch : []; let out = [];
    if (was.includes(n.i)) { st.bunch = was.filter(i => i !== n.i); g.sound.pop(0); } else { out = was.filter(i => !holds(i, n.i)); st.bunch = [...was.filter(i => holds(i, n.i)), n.i]; S.hop(n, 200); g.sound.note(3 + st.bunch.length * 2, .28); }
    st.touched = true; bump(); S.edges.forEach(e => { if (st.bunch.includes(e.i) && st.bunch.includes(e.j) && !e.hidden) S.pluck(e, .8, true); });
    if (out.length) { g.sound.snip(); for (const i of out) { st.miss.push({ a: N[i], b: n, t: g.t }); S.shake(N[i]); } if (!st.told?.[st.neg]) { (st.told ??= {})[st.neg] = true; g.say(st.neg ? 'no line here: those two know each other.' : 'those two are strangers. it has to be one or the other.'); } }
    const k = st.bunch.length, more = fits(st.bunch).length; if (st.neg === (st.act === 2) && k === goal()[0].length) return found(); if (more || k < 2 || !n || !st.bunch.includes(n.i)) return;
    g.after(.12, () => { g.sound.boing(); st.bunch.forEach(i => S.boop(N[i], .8)); }); const key = st.bunch.slice().sort().join(); if (st.dead.has(key)) return; st.dead.add(key); st.ends++;
    if (st.act < 3) { if (st.neg === (st.act === 2)) g.say(`${NUM[k]}. nobody else fits. but there is a bigger bunch.`); }
    else { const line = { 1: `stuck at ${NUM[k]}. everybody else is a stranger to somebody.`, 4: 'the popular ones lead you astray.' }[st.ends]; if (line) g.say(line); if (st.ends >= 8 && st.ends % 3 === 2) st.help++; } // after a while, some of the six start waving
  };
  S.on.tap = pick;
  const mine = () => st.bunch.map(i => N[i]), glad = () => { const n = g.sound.scale.length; g.sound.chord([0, 2, 4, n, n + 2, n + 4].slice(0, st.bunch.length + 1), .07); mine().forEach((v, i) => { g.after(i * .07, () => S.hop(v, 300)); g.sparks(v.x, v.y, 5); }); };
  const talk = async (act, lines) => { const neg = st.neg, last = lines.length - 1; for (let i = 0; i <= last; i++) { if (st.touched) i = last; if (st.act !== act || st.neg !== neg || st.frozen || st.ends) return; g.say(lines[i][0]); await g.wait(lines[i][1]); } }; // whoever starts early still hears what to look for
  async function found() {
    st.frozen = true; const k = st.bunch.length; glad();
    if (st.act === 1) { g.say(`${NUM[k]}. everybody in it knows everybody.`); await g.wait(2.3); st.act = 1.5; st.film = true; tab = S.node({ tab: true, fixed: true, r: 38, x: 0, y: 0 }); hang(); g.sound.whoosh(.4); g.say('here is a strip of film. slide it across.'); await g.tween(st, { f: 0 }, .7, ease.out, hang); g.ghost(hint()); }
    else if (st.act === 2) { st.act = 2.5; g.say(`${NUM[k]} strangers. now pull the film away again.`); g.after(.9, () => { if (st.act === 2.5) g.ghost(hint()); }); }
    else crown();
  }
  async function turned() { // the film has come to rest at the other end
    S.edges.forEach(e => { e.hidden = e.near === st.neg; });
    if (st.act === 1.5 && st.neg) { st.act = 2; st.ends = 0; st.touched = false; st.frozen = false; talk(2, [['every line is gone. every missing line is here.', 2.6], ['your four friends came apart. not one line left.', 2.8], [STRANGE, 9]]); }
    else if (st.act === 2) g.say(st.neg ? STRANGE : 'friends again. slide it back for the strangers.');
    else if (st.act === 2.5 && !st.neg) { st.act = 2.8; g.say(`${NUM[st.bunch.length]} who never met. you were looking right at them.`); mine().forEach((v, i) => g.after(i * .12, () => { S.hop(v, 220); g.sound.note(i, .22); })); await g.wait(3.4); crowd(); }
  }
  async function crowd() { // another party, another flash
    st.film = false; g.tween(st, { f: -.4 }, .5, ease.in); await g.wait(.45); g.sound.noise(.05, 4200, .4); await g.tween(st, { white: 1 }, .12); st.act = 3; st.f = -.4; st.frozen = st.touched = false; tab = null; st.miss = []; invite(TWENTY, 31); S.edges.forEach(e => { e.hidden = false; });
    g.sound.sweep(1400, 200, .3, .12); g.tween(st, { white: 0 }, 1.3, ease.out); talk(3, [['a bigger party. twenty guests.', 1.9], [`${NUM[friends[0].length]} of them all know each other. find them.`, 9]]);
  }
  async function crown() {
    S.locked = g.rush = true; /* hold to hurry */ const n = st.bunch.length, at = around(mine()); at.forEach((v, i) => { v.hex = { a: i / n * TAU }; }); // walk the short way round into a tidy ring
    const a0 = Math.atan2(at[0].y - (at.reduce((s, v) => s + v.y, 0) / n), at[0].x - at.reduce((s, v) => s + v.x, 0) / n) + TAU / 4, turn = Math.round(a0 / TAU * n); at.forEach((v, i) => { v.hex.a = (i + turn) / n * TAU; });
    g.say(`${NUM[n]} of them. one bunch in ${(2 ** P.n - 1).toLocaleString('en')}.`); g.tween(st, { gone: 1 }, .8); await g.wait(.5); seat(); g.sound.win(); await g.wait(2.6);
    g.say('invite more guests, and count the bunches.'); at.forEach(v => g.tween(v, { r: g.tall ? 26 : 22 }, .8)); await g.tween(st, { small: 1 }, .8, ease.inOut, () => seat()); st.big = P.n; g.sound.pop(3); await g.wait(1); let last = 0; await g.tween(st, { sum: 1 }, 4.5, ease.inOut, () => { st.big = Math.round(lerp(P.n, 300, st.sum ** 1.3)); const d = String(2n ** BigInt(st.big)).length; if (d !== last) { last = d; g.sound.note(d % 17, .12, 0, .2); } }); await g.wait(.5);
    g.say('more than the atoms in every star you can see.'); st.stars = 1; await g.wait(3.6); st.act = 4; S.locked = g.rush = false; g.win({ say: 'a quick way that always works? nobody knows one.', words: ['clique', 'negative', 'np'] }); N.forEach(v => { v.mood = null; });
  }
  // ── the film
  const slid = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); if (Math.floor(lo / 46) !== Math.floor(hi / 46)) g.sound.tick(); N.forEach(n => { if (n.x > lo && n.x <= hi) { S.boop(n, .8); g.sound.note(n.i + (b < a ? 0 : 4), .2, 0, .4); } }); hang(); };
  const slide = async to => { if (!st.film || st.moving) return; st.moving = true; st.grab = null; let x = edge(); await g.tween(st, { f: to }, .18 + Math.abs(to - st.f) * .8, ease.inOut, () => { const y = edge(); slid(x, y); x = y; }); st.moving = false; g.sound.pop(to * 3); if (st.neg !== (to === 1)) { st.neg = to === 1; g.sound.chord(st.neg ? [7, 5, 3] : [3, 5, 7], .05, .2); turned(); } };
  const near = p => { const B = box(), x = edge(); return st.film && !st.moving && (dist(p, tab) < 60 || (Math.abs(p.x - x) < 28 && p.y > B.Y0 && p.y < B.Y1 && !N.some(n => dist(n, p) < n.r * 1.2))); };

  // ── hints: towards the best bunch that shares most with yours
  function hint() {
    const T = tab, pull = to => [{ from: T, to: () => ({ x: lerp(box().X1, box().X0, to ? .8 : .2), y: T.y }) }]; if (st.act === 1.5 || (st.act === 2 && !st.neg)) return pull(1); if (st.act === 2.5) return pull(0); if (![1, 2, 3].includes(st.act) || st.frozen) return [];
    const b = whole(st.bunch) ? st.bunch : [], best = goal().slice().sort((p, q) => q.filter(i => b.includes(i)).length - p.filter(i => b.includes(i)).length)[0], left = best.filter(i => !b.includes(i)), i = left.find(i => b.every(j => holds(i, j))) ?? left[0]; return i === undefined ? [] : [{ from: N[i] }];
  }
  // ── drawing. The film side is painted in opposite colours and then turned inside out, so that it is a real negative.
  const stars = (() => { const R = rng(12); return Array.from({ length: 46 }, () => [R(), R(), 1.4 + R() * 2.6, R() * 9]); })();
  function scene(c, B, t) {
    const w = B.x1 - B.x0, h = B.y1 - B.y0, m = Math.min(w, h); c.fillStyle = NIGHT; c.fillRect(B.x0 - 2, B.y0 - 2, w + 4, h + 4); c.fillStyle = DUSK[0]; c.beginPath(); c.arc(B.x0 + w * .78, B.y0 + h * .3, m * .3, 0, TAU); c.fill(); c.fillStyle = NIGHT; c.beginPath(); c.arc(B.x0 + w * .78 - m * .13, B.y0 + h * .3 - m * .07, m * .25, 0, TAU); c.fill();
    c.fillStyle = DUSK[1]; c.beginPath(); c.moveTo(B.x0, B.y1); for (let i = 0; i <= 12; i++) c.lineTo(B.x0 + w * i / 12, B.y1 - h * (.2 + .06 * Math.sin(i * 1.3 + 1))); c.lineTo(B.x1, B.y1); c.fill();
    c.fillStyle = st.stars ? PAPER : '#7c9bd6'; c.beginPath(); for (const [u, v, r, q] of stars) { const x = B.x0 + u * w, y = B.y0 + v * h * .72, z = r * (1 + .3 * Math.sin(t * 2 + q)) * (st.stars ? 1.5 : 1); c.moveTo(x + z, y); c.arc(x, y, z, 0, TAU); } c.fill();
  }
  function digits(c, B) { // every bunch there is, counted out in full
    const s = String(2n ** BigInt(st.big) - 1n), w = B.x1 - B.x0 - 30, h = B.y1 - B.y0 - 14 - foot(B) * st.small, n = s.length; let z = Math.min(230, Math.sqrt(w * h / (n * .72))), cols, rows; for (; ; z *= .97) { cols = Math.floor(w / (z * .66)); rows = Math.ceil(n / cols); if (cols > 0 && rows * z * 1.02 <= h && (n > 9 || rows < 2)) break; }
    c.font = `800 ${z}px "Shantell Sans", "Comic Sans MS", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const y0 = B.y0 + 10 + h / 2 - (rows - 1) / 2 * z * 1.02, x0 = (B.x0 + B.x1) / 2 - (Math.min(cols, n) - 1) / 2 * (n > cols ? w / cols : z * .66), step = n > cols ? w / cols : z * .66;
    for (let i = 0; i < n; i++) { c.fillStyle = SKIN[+s[i] % 7]; c.fillText(s[i], x0 + i % cols * step, y0 + Math.floor(i / cols) * z * 1.02); }
  }
  function side(c, B, t, neg, a, b) {
    a = Math.max(a, B.x0); b = Math.min(b, B.x1); if (b - a < .5) return; const ink = neg ? inv : x => x, ok = st.bunch.length > 0 && whole(st.bunch, neg), rest = still() && ok && !st.frozen, can = rest ? fits(st.bunch) : null, K = mine(), big = P.n > 9, line = ink(neg ? BLUE : RED);
    c.save(); c.beginPath(); c.rect(a, B.y0, b - a, B.y1 - B.y0); c.clip(); scene(c, B, t); if (st.sum || st.big) digits(c, B); const fade = 1 - st.gone, inn = i => st.bunch.includes(i), warm = e => !can || (inn(e.i) && can.includes(e.j)) || (inn(e.j) && can.includes(e.i)), held = [];
    if (fade > .01) { c.globalAlpha = fade; const cold = [], hot = [], lay = (L, color, w) => { c.strokeStyle = color; c.lineWidth = w; for (const e of L) { c.beginPath(); c.moveTo(e.a.x, e.a.y); c.lineTo(e.b.x, e.b.y); c.stroke(); } }; // one by one: far quicker than one long path that keeps crossing itself
      for (const e of S.edges) { if (e.near === neg) continue; if (ok && inn(e.i) && inn(e.j)) { held.push(e); continue; } const lit = warm(e); if (big && !e.amp) (lit ? hot : cold).push(e); else rope(c, S.pts(e), lit ? { color: line, w: 8, edge: 3, seed: e.seed } : { color: ink(neg ? '#8c9ad0' : '#8a3a5c'), w: 4, edge: 0, line: null, seed: e.seed }); if (neg && lit) rope(c, S.pts(e), { color: ink('#bcd2ff'), w: 2.4, edge: 0, line: null, dash: [3, 13], seed: e.seed }); }
      if (big) { c.lineCap = 'round'; lay(cold, '#86365a', 2.6); lay(hot, INK, can ? 9 : 5.5); lay(hot, can ? RED : '#e2453c', can ? 5 : 3); } c.globalAlpha = 1; }
    else if (ok) for (const e of S.edges) if (e.near !== neg && inn(e.i) && inn(e.j)) held.push(e);
    if (ok) { gem(c, K, t, ink); for (const e of held) { rope(c, S.pts(e), { color: line, w: 13 - 7 * st.small, edge: 4 - 1.6 * st.small, seed: e.seed }); if (neg) rope(c, S.pts(e), { color: ink('#bcd2ff'), w: 3.4, edge: 0, line: null, dash: [3, 13], seed: e.seed }); else rope(c, S.pts(e), { color: '#ffb59c', w: 3 - 1.6 * st.small, edge: 0, line: null, seed: e.seed }); } }
    else if (K.length > 2) { trace(c, around(K)); c.strokeStyle = ink(neg ? INK : PAPER); c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([2, 15]); c.lineDashOffset = -t * 12; c.stroke(); c.setLineDash([]); } // where the stone was
    for (const m of st.miss) { const q = (t - m.t) / .95; if (q > 1 || neg !== st.neg) continue; const o = Math.sin(q * 40) * 7 * (1 - q), M = { x: (m.a.x + m.b.x) / 2 + o, y: (m.a.y + m.b.y) / 2 - o }; c.globalAlpha = Math.min(1, (1 - q) * 3); rope(c, [m.a, M, m.b], { color: ink(neg ? RED : '#7fa0ff'), w: 6, edge: 3, dash: [4, 17], line: ink(neg ? '#ffd9c9' : INK) }); c.globalAlpha = 1; }
    const C = S.cursor; for (const n of N) { const on = inn(n.i), al = on ? 1 : fade; if (al < .02) continue; const wave = !on && st.help && friends[0].slice(0, st.help).includes(n.i) && st.act === 3, asleep = n.dim > .5 && !wave, sh = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0; c.globalAlpha = al;
      if (on) { c.fillStyle = ink(neg ? INK : PAPER); c.beginPath(); c.arc(n.x, n.y - n.hop, n.r + 8 + (ok ? Math.sin(t * 5 + n.i) * 1.5 : 0), 0, TAU); c.fill(); } if (C === n) { c.strokeStyle = ink(PAPER); c.lineWidth = 9; c.beginPath(); c.arc(n.x, n.y, n.r + 14, 0, TAU); c.stroke(); }
      critter(c, { ...n, x: n.x + sh, r: n.r * (1 - .14 * n.dim), color: n.dim > .02 ? mix(n.color, NIGHT, n.dim * .55) : n.color, mood: n.mood ?? (on ? ok ? 'happy' : 'sad' : asleep ? 'sleep' : wave ? 'wow' : 'calm') }, t, { look: g.pointer }); c.globalAlpha = 1; }
    if (neg) { c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(a - 1, B.y0 - 1, b - a + 2, B.y1 - B.y0 + 2); } c.restore();
  }
  function film(c, B, t) {
    const x = edge(), F = g.full, end = Math.min(x + B.W, F.x + F.w + 20), y0 = B.Y0 - 7, y1 = B.Y1 + 7; if (x > F.x + F.w + 80) return; c.fillStyle = AMBER; c.fillRect(x, y0, end - x, B.y0 - y0); c.fillRect(x, B.y1, end - x, y1 - B.y1); if (end > B.x1) c.fillRect(Math.max(x, B.x1), y0, end - Math.max(x, B.x1), y1 - y0);
    if (end > B.X1 + 4) { c.fillStyle = RUST; const w = B.W * .3; for (let i = 0; i < 4; i++) { const l = Math.max(x + 24 + i * (w + 22), B.X1 + 10), r = x + 24 + i * (w + 22) + w; if (r > l && l < end) c.fillRect(l, B.y0 + 14, r - l, B.y1 - B.y0 - 28); } }
    c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); for (let h = x + 18; h < end; h += 34) { c.roundRect(h, y0 + 5, 15, 13, 4); c.roundRect(h, y1 - 19, 15, 13, 4); } c.fill(); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(end, y0); c.lineTo(x, y0); c.lineTo(x, y1); c.lineTo(end, y1); c.stroke(); c.strokeStyle = AMBER; c.lineWidth = 7; c.beginPath(); c.moveTo(x + 5, B.y0); c.lineTo(x + 5, B.y1); c.stroke(); c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + 9.5, B.y0); c.lineTo(x + 9.5, B.y1); c.stroke();
    if (!tab) return; const s = 1 + (tab.squash ?? 0) + (st.grab ? .12 : Math.sin(t * 4) * .03), k = st.neg ? 1 : -1; c.save(); c.translate(tab.x, tab.y); c.scale(s, s); print(c, blob(0, 0, 39, { shape: 'square', seed: 4, n: 34, sy: .84 }), { fill: '#ffd400', lw: 5, off: 3 }); c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; for (const d of [-8, 9]) { const q = k * (d + 3 * Math.sin(t * 5)); c.beginPath(); c.moveTo(q - k * 5, -11); c.lineTo(q + k * 6, 0); c.lineTo(q - k * 5, 11); c.stroke(); } c.restore();
  }
  invite(NINE, 40); g.sound.noise(.05, 4200, .3); g.tween(st, { white: 0 }, 1.5, ease.out); talk(1, [['a red line: two who know each other.', 2.6], ['find the biggest bunch where everybody knows everybody.', 9]]);
  g.after(2.6, () => { if (!st.touched) { const [a, b] = G.cliques(P).find(b => b.length < friends[0].length); g.ghost([{ from: N[a] }, { from: N[b] }]); } }); // tap two friends: not the best two
  return {
    hint, resize: () => seat(true),
    update(dt) { const can = still() && !st.frozen && st.bunch.length && whole(st.bunch) ? new Set([...fits(st.bunch), ...st.bunch]) : null; for (const n of N) n.dim += ((can && !can.has(n.i) ? 1 : 0) - n.dim) * Math.min(1, dt * 9); st.miss = st.miss.filter(m => g.t - m.t < 1); if (st.help && st.act === 3 && !st.frozen) { const b = Math.floor(g.t / 2.6); if (b !== st.beat) { st.beat = b; friends[0].slice(0, st.help).forEach((i, k) => { if (!st.bunch.includes(i)) g.after(k * .15, () => S.hop(N[i], 260)); }); } } },
    down(p) { if (!near(p)) return false; st.grab = { x: p.x, f: st.f, far: 0 }; S.boop(tab, .6); g.sound.tick(); return true; },
    move(p) { const G = st.grab; if (!G) return false; const x = edge(); G.far = Math.max(G.far, Math.abs(p.x - G.x)); st.f = clamp(G.f - (p.x - G.x) / box().W); slid(x, edge()); return true; },
    up() { const G = st.grab; if (!G) return false; slide(G.far < 12 ? +!st.neg : st.neg ? +(st.f > .75) : +(st.f > .25)); return true; },
    under(c, t) {
      const B = box(), x = edge(); c.fillStyle = INK; c.fillRect(B.X0 - 4, B.Y0 - 4, B.W + 8, B.Y1 - B.Y0 + 8); c.fillStyle = PAPER; c.fillRect(B.X0, B.Y0, B.W, B.Y1 - B.Y0); side(c, B, t, false, B.x0, x); side(c, B, t, true, x, B.x1); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0);
      if (P.n > 9) { const y = (B.y1 + B.Y1) / 2, k = friends[0].length, s = 1 + st.tick * .12; if (st.big) text(c, `${st.big} guests`, 0, y, 30, { weight: 800 }); else { for (let i = 0; i < k; i++) { c.beginPath(); c.arc(B.x0 + 20 + i * 30, y, 10, 0, TAU); c.fillStyle = i < st.bunch.length ? RED : '#e6dfcf'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); } text(c, `${st.left.toLocaleString('en')} bunches left to try`, B.x1 - 6, y, 27 * s, { weight: 700, align: 'right' }); } }
      if (st.white > .01) { c.globalAlpha = st.white; c.fillStyle = PAPER; c.fillRect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); c.globalAlpha = 1; } film(c, B, t);
    },
  };
}

// ── the words
const at = (g, k, ky = k) => g.pos.map(([x, y]) => ({ x: x * k, y: y * ky }));
export const words = [
  { id: 'clique', say: 'a bunch where everybody knows everybody.', ground: '#ffd400', mini(c, t) { // one more, and one more: each must take every hand
    const q = t % 7.2 / 1.2, k = Math.min(6, 1 + Math.floor(q)), f = q < 5 ? ease.back(clamp(q % 1 * 2.2)) : 1, spot = (i, n) => n < 2 ? { x: 0, y: 0 } : { x: Math.sin(i / n * TAU) * 54, y: -Math.cos(i / n * TAU) * 54 }, P = Array.from({ length: k }, (_, i) => { const b = spot(i, k), a = i < k - 1 ? spot(i, k - 1) : { x: b.x * 1.6, y: b.y * 1.6 }; return k < 2 ? b : { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) }; });
    gem(c, f < .95 ? P.slice(0, -1) : P, t); G.pairs(k).forEach(([a, b], i) => { const z = b === k - 1 ? clamp(f * 1.2 - .1) : 1; if (z > 0) rope(c, [P[b], { x: lerp(P[b].x, P[a].x, z), y: lerp(P[b].y, P[a].y, z) }], { color: RED, w: 5, edge: 2, seed: i }); }); P.forEach((p, i) => critter(c, { ...p, r: 13, color: SKIN[i], seed: 40 + i * 7, mood: q > 5 ? 'happy' : i === k - 1 ? 'wow' : 'calm' }, t)); } },
  { id: 'negative', say: 'every line gone, every missing line there.', ground: '#c97a3c', mini(c, t) {
    const W = 62, H = 44, x = W * Math.cos(t * 1.1) * 1.12, g5 = NINE, P = at(g5, 50, 34), A = mates(g5); c.fillStyle = INK; c.fillRect(-W - 5, -H - 5, 2 * W + 10, 2 * H + 10); c.fillStyle = PAPER; c.fillRect(-W - 3, -H - 3, 2 * W + 6, 2 * H + 6);
    for (const neg of [false, true]) { const a = neg ? clamp(x, -W, W) : -W, b = neg ? W : clamp(x, -W, W); if (b - a < .5) continue; c.save(); c.beginPath(); c.rect(a, -H, b - a, 2 * H); c.clip(); c.fillStyle = NIGHT; c.fillRect(-W - 1, -H - 1, 2 * W + 2, 2 * H + 2); c.strokeStyle = neg ? inv(BLUE) : RED; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); for (const [i, j] of G.pairs(9)) if (A[i].has(j) !== neg) { c.moveTo(P[i].x, P[i].y); c.lineTo(P[j].x, P[j].y); } c.stroke(); P.forEach((p, i) => critter(c, { ...p, r: 8.5, color: SKIN[i * 3 % 7], seed: 40 + i * 7 }, t)); if (neg) { c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(-W - 1, -H - 1, 2 * W + 2, 2 * H + 2); } c.restore(); }
    c.fillStyle = AMBER; c.strokeStyle = INK; c.lineWidth = 2; if (Math.abs(x) < W + 4) { c.beginPath(); c.rect(x - 3, -H - 9, 6, 2 * H + 18); c.fill(); c.stroke(); } } },
  { id: 'np', word: 'p=np?', say: 'quick to check, slow to find. always? nobody knows.', ground: '#b18cff', mini(c, t) { // guess after guess, and then the one that needs no second look
    const q = t % 6.4, hunt = q < 3.9, A = MATES, P = at(TWENTY, 60, 46), R = rng(Math.floor(t / 6.4) * 40 + Math.floor(q / .28) + 2), I = hunt ? Array.from({ length: 6 }, () => Math.floor(R() * 20)).filter((x, i, L) => L.indexOf(x) === i) : SIX, z = hunt ? 1 : clamp((q - 3.9) / .9); c.strokeStyle = '#d9d2c2'; c.lineWidth = 1.2; c.beginPath(); for (const [a, b] of TWENTY.edges) { c.moveTo(P[a].x, P[a].y); c.lineTo(P[b].x, P[b].y); } c.stroke();
    if (!hunt && z >= 1) gem(c, I.map(i => P[i]), t); const L = G.pairs(I.length); L.forEach(([a, b], i) => { if (i > z * L.length) return; const yes = A[I[a]].has(I[b]); rope(c, [P[I[a]], P[I[b]]], { color: yes ? RED : BLUE, w: yes ? 3.4 : 2.4, edge: yes ? 1.4 : 0, dash: yes ? null : [1, 6], line: yes ? INK : null, seed: i }); }); P.forEach((p, i) => { const on = I.includes(i); if (on) critter(c, { ...p, r: 8, color: SKIN[(i * 3 + 1) % 7], seed: 300 + i * 7, mood: hunt ? 'calm' : 'happy' }, t); else { c.fillStyle = INK; c.beginPath(); c.arc(p.x, p.y, 3, 0, TAU); c.fill(); } }); } },
];
const MATES = mates(TWENTY), SIX = G.cliques(TWENTY)[0];
