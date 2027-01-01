// The quilt: a graph sewn as yes and no, and hung by one corner.
// The dots stand on the seam in the middle. From each, two straight tracks run down and two run up; the tracks of two dots meet
// once on the left and once on the right. If those two dots hold a line, both meeting places get a patch. So: always mirrored,
// nothing on the seam but the dots themselves, and everything is drawn from one number per dot, its place on the seam.
import { TAU, clamp, dist, ease, hash, lerp, ring, rng, shuffle } from '../util.js';
import { INK, PAPER, blob, boil, eye, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import * as G from '../graph.js';
import { EYE, PATTERNS, calm, carry, face, key, mess, orders, pairset, tidy } from './disguises-maths.js';

const PINK = '#ff2f7d', GOLD = '#ffd400', BLUE = '#2f35d8', TEAL = '#00b8a0', ORANGE = '#ff7a1a', SHADOW = '#7c5fe0', CLOTH = '#a283f5', SEAM = '#b79cff', SPINE = '#8f6eee', TRACK = '#dccfff';
const EIGHT = [PINK, GOLD, TEAL, ORANGE, BLUE, '#ffb3cf', '#8ee4ff', PAPER];
const HOUSE = { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 4]] };
const diamond = (P, x, y, h) => { P.moveTo(x, y - h); P.lineTo(x + h, y); P.lineTo(x, y + h); P.lineTo(x - h, y); P.closePath(); };

// The cloth: q = {x, y, H: half its diagonal, n: how many places (may be in between)}.
const pitch = q => 2 * q.H / q.n, seamY = (q, s) => q.y - q.H + (s + .5) * pitch(q), meet = (q, a, b, side = 1) => ({ x: q.x + side * (b - a) / 2 * pitch(q), y: seamY(q, (a + b) / 2) });
function cloth(c, q, t) {
  const { x, y, H } = q, p = pitch(q), P = new Path2D(), rim = Math.min(9, H * .05), hair = Math.min(24, H * .14); diamond(P, x, y, H + rim);
  for (const s of [-1, 1]) { const a = Math.sin(t * 1.7 + s) * .12, X = x + s * (H + rim); c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = Math.min(3, hair * .2); for (const k of [-.35, 0, .35]) { c.beginPath(); c.moveTo(X, y); c.lineTo(X + Math.sin(a + k) * hair, y + Math.cos(a + k) * hair); c.stroke(); } }
  print(c, P, { fill: CLOTH, lw: clamp(H / 50, 2.5, 6), off: clamp(H / 60, 2, 5) }); c.save(); const Q = new Path2D(); diamond(Q, x, y, H); c.clip(Q); c.fillStyle = CLOTH; c.fill(Q);
  c.strokeStyle = SPINE; c.lineWidth = p * .72; c.lineCap = 'butt'; c.beginPath(); for (let s = 0; s < q.n; s++) { const v = seamY(q, s); c.moveTo(x - p * .36, v); c.lineTo(x, v - p * .36); } c.fillStyle = SPINE; const D = new Path2D(); for (let s = 0; s < q.n; s++) diamond(D, x, seamY(q, s), p / 2); c.fill(D);
  c.strokeStyle = SEAM; c.lineWidth = clamp(p * .05, 1.2, 4); c.beginPath(); for (let s = 0; s <= q.n; s++) for (const k of [-1, 1]) { const v = y - H + s * p; c.moveTo(x + k * H, v + H); c.lineTo(x - k * H, v - H); } c.stroke(); c.restore();
}
// All the places where dot at s meets somebody: a cross, straight through the cloth.
function tracks(c, q, s, color, a = 1) {
  const p = pitch(q) / 2, v = seamY(q, s), Q = new Path2D(); diamond(Q, q.x, q.y, q.H); c.save(); c.clip(Q); c.globalAlpha *= a; c.fillStyle = color; c.beginPath();
  for (const k of [-1, 1]) { const L = 2 * q.H; c.moveTo(q.x - L, v - k * L - p); c.lineTo(q.x + L, v + k * L - p); c.lineTo(q.x + L, v + k * L + p); c.lineTo(q.x - L, v - k * L + p); c.closePath(); } c.fill('nonzero'); c.restore();
}
// One patch: two triangles of cloth, one from each dot.
function patch(c, x, y, h, up, down, seed, stitch) {
  const w = i => hash(seed, i, boil.f) * boil.amp * 1.1, A = [x + w(0), y - h + w(1)], B = [x + h + w(2), y + w(3)], C = [x + w(4), y + h + w(5)], D = [x - h + w(6), y + w(7)], o = Math.min(3, h * .06);
  c.fillStyle = up; c.beginPath(); c.moveTo(D[0] + o, D[1] + o); c.lineTo(A[0] + o, A[1] + o); c.lineTo(B[0] + o, B[1] + o); c.closePath(); c.fill(); c.fillStyle = down; c.beginPath(); c.moveTo(D[0] + o, D[1] + o); c.lineTo(C[0] + o, C[1] + o); c.lineTo(B[0] + o, B[1] + o); c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineJoin = 'round'; c.lineWidth = clamp(h * .09, 1.5, 4.5); c.beginPath(); for (const p of [A, B, C, D]) c.lineTo(...p); c.closePath(); if (up !== down) { c.moveTo(...D); c.lineTo(...B); } c.stroke();
  if (stitch) { c.lineWidth = 2.2; c.setLineDash([h * .13, h * .11]); c.beginPath(); diamond(c, x, y, h * .76); c.stroke(); c.setLineDash([]); }
}
const pin = (c, q) => { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(q.x, q.y - q.H - 14, 9, 0, TAU); c.stroke(); };
function iron(c, x, y, k, t, busy) {
  c.save(); c.translate(x, y); c.scale(k, k); if (busy) for (let i = 0; i < 4; i++) { const f = (t * 1.6 + i / 4) % 1; c.globalAlpha = 1 - f; print(c, blob((i - 1.5) * 34 + Math.sin(f * 5 + i) * 8, 22 + f * 16, 6 + f * 13, { shape: 'cloud', seed: i }), { fill: PAPER, lw: 3, off: 0 }); } c.globalAlpha = 1; c.rotate(Math.sin(t * (busy ? 9 : 2)) * .05);
  c.lineCap = 'round'; for (const [s, w] of [[INK, 21], [ORANGE, 13]]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(-34, -30); c.bezierCurveTo(-46, -78, 24, -76, 22, -34); c.stroke(); }
  print(c, new Path2D('M-64 22C-62-14-50-36-20-38C22-40 58-18 72 22Z'), { fill: TEAL, lw: 5, off: 3 }); print(c, new Path2D('M-68 20L76 20L74 32L-66 32Z'), { fill: PAPER, lw: 5, off: 0 }); for (const s of [0, 1]) eye(c, -4 + s * 28, -8, 10, { x: Math.sin(t), y: .8 }); c.restore();
}

export function quilt(g) {
  const S = g.newStage({ physics: 'free', move: false, link: true, r: 34 }), n = { v: 5 }, dots = [], pairs = new Map(), house = { shadow: 0, up: 0 };
  let order = [], act = 1, rounds = ['gangs', 'ring', 'camps'], round = -1, graph = null, goals = [], moves = 0, before = null /* the order when a dot was picked up */, last = null, look = null, tune = 0, busy = false, big = null, seen = false;
  // Where things hang: the quilt takes the right half, or the bottom one; the same graph stands beside it, its seam bent into a ring.
  const q = { get n() { return n.v; }, get H() { return g.tall ? Math.min(g.hw - 12, g.hh * .555) : Math.min(g.hh - 10, g.hw * .565); }, get x() { return g.tall ? 0 : g.hw - this.H - 4; }, get y() { return g.tall ? g.hh - this.H - 4 : 0; } };
  const hub = () => { const w = g.hw, h = g.hh, H = q.H; return g.tall ? { x: 0, y: -H - 4, r: Math.min(w * .62, (h - H) * .76) } : { x: -H - 18, y: 0, r: Math.min(h * .64, (w - H) * .76) }; };
  const onRing = (s, out = 0) => { const h = hub(), a = -TAU / 4 + s * TAU / n.v; return { x: h.x + Math.cos(a) * (h.r + out), y: h.y + Math.sin(a) * (h.r + out) }; };
  const slot = d => order.indexOf(d.i), pair = (a, b) => pairs.get(key(a.i ?? a, b.i ?? b)), spot = (p, side) => meet(q, Math.min(p.a.s, p.b.s), Math.max(p.a.s, p.b.s), side), pitchNote = s => s * 2;
  const add = i => { // one dot, in two places at once
    const o = { color: EIGHT[i], seed: i * 5 + 3, note: pitchNote(i) }, d = { i, s: order.length }; order.push(i); d.ring = S.node({ ...o, d, fixed: true, r: 34 }); d.seam = S.node({ ...o, d, spine: true, r: 34 }); for (const e of dots) { const p = { a: e, b: d, f: 0, k: 0, kv: 0 }; pairs.set(key(e.i, i), p); } dots.push(d); return d;
  };
  for (let i = 0; i < 5; i++) add(i);
  const cells = [...pairs.values()].flatMap(p => [-1, 1].map(side => S.node({ cell: p, side, color: CLOTH }))); // while sewing, the squares can be reached by keyboard too
  const strike = (d, vol = .3) => { const friends = dots.filter(e => e !== d && S.linked(d.ring, e.ring)); look = { d, t: g.t }; S.boop(d.ring); S.boop(d.seam); friends.forEach(e => { pair(d, e).kv += 5; S.pluck(S.between(d.ring, e.ring)[0], .5, true); g.sound.note(pitchNote(slot(e)), vol / Math.sqrt(friends.length || 1)); }); return friends; };
  const point = p => { look = { p, t: g.t }; p.kv += 6; };
  const joined = p => S.linked(p.a.ring, p.b.ring);
  // From the top of the seam to the bottom, each dot sounds its friends, low places low, high places high.
  const play = async (sec, vol) => { const me = ++tune; for (const i of [...order]) { if (me !== tune) return false; const d = dots[i]; strike(d, vol); if (sec > .15) { S.hop(d.ring, 190); S.hop(d.seam, 150); } await g.wait(sec); } return me === tune; };

  // ── one: sew a house
  const read = () => {
    if (act !== 1) return; const want = pairset(HOUSE); let right = 0, wrong = 0; for (const e of S.edges) { const ok = want.has(key(e.a.d.i, e.b.d.i)); e.color = !house.shadow || ok ? GOLD : PINK; e.off = house.shadow && !ok; ok ? right++ : wrong++; }
    if (right === HOUSE.edges.length && !wrong) built();
  };
  S.on.link = (a, b) => !!a.d && !!b.d && !a.spine && !b.spine; S.on.linked = e => { e.w = 9; e.note = e.a.d.i + e.b.d.i; point(pair(e.a.d, e.b.d)); if (!seen) { seen = true; g.after(.9, () => { if (act !== 1) return; g.tween(house, { shadow: 1 }, .6).then(read); g.say('one line. now sew this house.'); }); } }; S.on.change = read;
  S.on.tapEdge = e => point(pair(e.a.d, e.b.d)); S.on.drawNode = (c, m) => !!m.cell; S.on.drawEdge = (c, e) => { if (e.off) e.amp = Math.max(e.amp, 3.5); return false; };
  const sew = p => { if (busy) return; point(p); S.tryLink(p.a.ring, p.b.ring); };
  async function built() {
    act = 0; busy = true; S.opts.link = false; S.sel = S.cursor = null; g.ghost(null); g.sound.chord([0, 2, 4, 6]); dots.forEach((d, i) => { d.ring.mood = d.seam.mood = 'happy'; g.after(i * .06, () => S.hop(d.ring)); }); g.tween(house, { up: 1 }, .5, ease.back); g.say('every line is sewn twice: once from each end.'); await g.wait(.9); await play(.3, .3); await g.wait(1.6);
    g.tween(house, { up: 0, shadow: 0 }, .4); dots.forEach(d => { d.ring.mood = d.seam.mood = 'calm'; }); for (const c of cells) S.remove(c); S.edges = []; look = null; for (let i = 5; i < 8; i++) { const d = add(i); d.ring.pop = d.seam.pop = 0; g.sound.pop(i); g.tween(n, { v: i + 1 }, .35); await g.wait(.3); } deal();
  }

  // ── two: a mess, three times. Drag dots along the seam; the ring, the lines and the patches all follow.
  async function deal() {
    act = 0; const P = PATTERNS[rounds[++round]]; graph = P[0]; goals = orders(graph, P); moves = 0; order = mess(graph, P); look = null; g.sound.whoosh(.4); dots.forEach(d => { d.ring.color = d.seam.color = EIGHT[d.i]; d.ring.mood = d.seam.mood = 'calm'; });
    S.edges = []; await g.wait(.4); for (const [k, [a, b]] of shuffle(graph.edges, rng(3)).entries()) { const e = S.edge(dots[a].ring, dots[b].ring, { w: 6, note: a + b, grow: 0 }); g.tween(e, { grow: 1 }, .3); if (k % 2) g.sound.pluck(pitchNote(slot(dots[a])), .12); await g.wait(.7 / graph.edges.length); }
    busy = false; act = 2; S.opts.move = true; g.say(['a mess. drag the dots along the seam.', 'same dots, new lines. find the pattern.', 'one more mess.'][round]); if (!round) g.ghost(hint());
  }
  S.on.move = d => { if (!d.spine || act !== 2) return; before ??= [...order]; last = d; tune++; look = { d: d.d, t: g.t }; };
  S.on.drop = d => {
    if (act !== 2 || !d.spine) return; settle(d); before = null; moves++; const k = calm(graph, order, PATTERNS[rounds[round]]); if (k >= 0) return found(k);
    play(.085, .16); if (tidy(graph, order)) g.say('a pattern, too! now find a calmer one.'); else if (moves === 4 + round) g.say('try dots that share a line side by side.');
  };
  const settle = m => { const d = m.d, to = clamp(Math.round((m.y - q.y + q.H) / pitch(q) - .5), 0, order.length - 1), was = slot(d); if (to !== was) { order.splice(was, 1); order.splice(to, 0, d.i); g.sound.tick(); g.sound.note(pitchNote(to), .14); } };
  async function found(k) {
    act = 0; busy = true; S.opts.move = false; S.cursor = null; g.ghost(null); g.sound.chord([0, 2, 4, 6, 7]); const name = rounds[round], side = name === 'gangs' ? G.components(graph).comp : name === 'camps' ? G.bipartite(graph).side : order.map(() => 0), C = { gangs: [PINK, GOLD], ring: [TEAL], camps: [BLUE, GOLD] }[name];
    g.say(name === 'gangs' ? 'two gangs. they never met.' : name === 'ring' ? 'a stripe. the two far tips close the ring.' : k ? 'two camps, face to face.' : 'two camps, taking turns: oom, pah.'); order.forEach((i, s) => g.after(.1 + s * .06, () => { const d = dots[i]; d.ring.color = d.seam.color = C[side[i]]; d.ring.mood = d.seam.mood = 'happy'; S.boop(d.ring, 1.4); S.boop(d.seam, 1.4); for (const p of pairs.values()) if (p.a === d) p.kv += 3; }));
    await g.wait(1.3); await play(.25, .34); if (name === 'camps') await play(.25, .34); await g.wait(.7); if (round < 2) deal(); else grand();
  }

  // ── three: thirty dots, and an iron. Neighbours in the wrong order change places, again and again; that is all it does.
  function grand() {
    const f = face(30), start = shuffle(Array.from({ length: f.n }, (_, i) => i), rng(11)), at = []; start.forEach((d, p) => { at[d] = p; }); act = 3; look = null; S.nodes = []; S.edges = []; S.opts.link = false;
    big = { ...f, order: start, s: [...at], color: [null, PINK, GOLD, BLUE], dark: [null, '#d11862', '#dfa900', '#1f2499'], work: 0, turn: 0, wake: 0, iron: { x: q.x, y: q.y + q.H * .3, a: 0 }, lit: null, col: shuffle(at, rng(2)).map(i => [PAPER, TEAL, ORANGE][i % 3]) }; g.sound.whoosh(.6); g.tween(n, { v: f.n }, 1.6, ease.inOut); for (let i = 0; i < 11; i++) g.after(.1 + i * .12, () => g.sound.pop(i)); g.tween(big.iron, { a: 1 }, .5, ease.back); g.say('thirty dots, as a computer sees them. iron them.'); g.after(1.6, () => { if (!big.work) g.ghost(hint()); });
  }
  const pass = () => { // one stroke's worth: every other pair of neighbours looks at each other
    const o = big.order; let k = 0; for (let i = big.turn++ % 2; i + 1 < o.length; i += 2) if (o[i] > o[i + 1]) { [o[i], o[i + 1]] = [o[i + 1], o[i]]; k++; } if (k) g.sound.note(4 + big.turn % 14 + Math.floor(big.turn / 5), .13, 0, .25);
    if (o.every((d, i) => d === i) && !big.done) { big.done = true; reveal(); }
  };
  const press = amount => { if (!big || big.done) return; big.work += amount; while (big.work > big.turn && !big.done) pass(); };
  async function reveal() {
    g.ghost(null); g.sound.chord([0, 2, 4, 6, 7, 9]); g.say(''); g.tween(big.iron, { a: 0 }, .4); g.sparks(big.iron.x, big.iron.y, 20); await g.wait(.9); g.tween(big, { wake: 1 }, .5, ease.back); g.sound.boing(); await g.wait(.7); g.win({ say: 'hang any graph by its corner: both halves match.', words: ['matrix'] }); await g.wait(2.2);
    for (let i = 0; i < big.n && !big.hold; i++) { row(i); await g.wait(.13); } big.lit = null;
  }
  const row = i => { big.lit = i; const L = big.edges.filter(e => e[0] === i || e[1] === i).map(e => e[0] === i ? e[1] : e[0]); L.filter((_, k) => k % Math.ceil(L.length / 4 || 1) === 0).forEach(j => g.sound.note(j, .13, 0, .5)); };
  const over = p => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < q.H, seamAt = p => clamp(Math.floor((p.y - q.y + q.H - Math.abs(p.x - q.x)) / pitch(q)), 0, big.n - 1);

  const hint = () => {
    if (act === 1) { const want = pairset(HOUSE), bad = S.edges.find(e => house.shadow && !want.has(key(e.a.d.i, e.b.d.i))), [a, b] = bad ? [bad.a.d.i, bad.b.d.i] : HOUSE.edges.find(([a, b]) => !S.linked(dots[a].ring, dots[b].ring)) ?? []; return a === undefined ? [] : [{ from: () => spot(pair(a, b), 1) }]; }
    if (act === 2) { const c = carry(before ?? order, goals); return c ? [{ from: dots[c.dot].seam, to: () => ({ x: q.x, y: seamY(q, c.to) }) }] : []; }
    if (act === 3 && !big.done) return [{ from: () => ({ x: q.x - q.H * .45, y: q.y - q.H * .1 }), to: () => ({ x: q.x + q.H * .45, y: q.y + q.H * .1 }) }]; return [];
  };
  g.say('touch a square.'); g.ghost([{ from: () => spot(pair(1, 3), 1) }]);

  let down = null;
  return { trick: false, // these dots are seams, and no lines are theirs
    hint, resize() { if (big) { big.iron.x = q.x; big.iron.y = q.y + q.H * .3; } },
    down(p) {
      down = p; if (big) { if (!big.done) { if (n.v > 29) { press(.6); big.iron.hot = true; } return true; } if (over(p)) { big.hold = true; row(seamAt(p)); } return true; }
      const h = S.hitNode(p); if (h?.cell) { sew(h.cell); return true; } if (h?.d && (h.spine ? act !== 2 : act !== 1)) { if (!busy) { tune++; strike(h.d); } return true; } if (h) { if (act === 2) strike(h.d); return; }
      if (act === 2) for (const e of pairs.values()) for (const k of [-1, 1]) { const m = spot(e, k); if (Math.abs(m.x - p.x) + Math.abs(m.y - p.y) < pitch(q) / 2) { tune++; point(e); if (joined(e)) S.pluck(S.between(e.a.ring, e.b.ring)[0]); else g.sound.tick(); return true; } } // who meets here?
    },
    move(p) { if (!big) return; if (big.done) { if (down && over(p) && seamAt(p) !== big.lit) row(seamAt(p)); } else if (down && n.v > 29) { press(dist(p, down) / 75); down = p; } return true; },
    up() { down = null; if (big) { big.iron.hot = false; if (big.done) big.lit = null; return true; } },
    key(k) {
      const A = k.startsWith('Arrow'), go = k === 'Enter' || k === ' ', v = { ArrowUp: -1, ArrowDown: 1 }[k], C = S.cursor; if (!A && !go) return false;
      if (big) { if (big.done) return false; if (n.v > 29) { const I = big.iron, D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k] ?? [0, 0]; I.x = q.x + clamp(I.x - q.x + D[0] * 60, -.55 * q.H, .55 * q.H); I.y = q.y + clamp(I.y - q.y + D[1] * 60, -.45 * q.H, .45 * q.H); press(3); } return true; }
      if (S.carry) { if (A) { if (v) { const d = S.carry; d.y = seamY(q, clamp(slot(d.d) + v, 0, order.length - 1)); S.on.move(d); settle(d); /* now: two quick presses may land in one frame */ } return true; } return false; }
      if (go && C?.cell) { sew(C.cell); return true; } if (go && C?.d && (C.spine ? act !== 2 : act !== 1)) { if (!busy) strike(C.d); return true; } return false;
    },
    update(dt) {
      const f = 1 - Math.exp(-dt * 13), p = pitch(q), h = hub();
      if (big) { const e = 1 - Math.exp(-dt * 11); big.order.forEach((d, i) => { big.s[d] += (i - big.s[d]) * e; }); const I = big.iron; if (down && !big.done) { I.x += (down.x - I.x) * f; I.y += (down.y - 16 - I.y) * f; press(dt * 2.2); } big.eyes = g.pointer; return; }
      for (const d of dots) {
        const m = d.seam, up = m.held || m === S.carry; if (up && act === 2) { m.y = clamp(m.y, seamY(q, -.15), seamY(q, order.length - .85)); d.s = (m.y - q.y + q.H) / p - .5; settle(m); look = { d, t: g.t }; } else { d.s += (slot(d) - d.s) * f; m.y = seamY(q, d.s); }
        m.x = q.x; m.r = d.ring.r = Math.min(34, p * .345); d.ring.r = Math.min(36, h.r * .16); const r = onRing(d.s, up ? 14 : 0); d.ring.x = r.x; d.ring.y = r.y; m.vx = m.vy = d.ring.vx = d.ring.vy = 0;
      }
      if (before && !last.held && last !== S.carry) S.on.drop(last); // let go of by Escape
      if (act === 1) for (const c of cells) { const m = spot(c.cell, c.side); c.x = m.x; c.y = m.y; c.r = p * .36; }
      const on = new Set(S.edges.map(e => key(e.a.d.i, e.b.d.i))); for (const [k, x] of pairs) { x.f += ((on.has(k) ? 1 : 0) - x.f) * (1 - Math.exp(-dt * 16)); x.kv += -x.k * 420 * dt; x.kv *= Math.exp(-9 * dt); x.k = clamp(x.k + x.kv * dt, -.3, .3); }
    },
    under(c, t) {
      if (house.shadow > 0 && !big) { c.save(); c.globalAlpha = house.shadow; c.strokeStyle = SHADOW; c.lineCap = 'round'; c.lineWidth = 26; c.beginPath(); for (const [a, b] of HOUSE.edges) { c.moveTo(dots[a].ring.x, dots[a].ring.y); c.lineTo(dots[b].ring.x, dots[b].ring.y); } c.stroke(); c.restore(); }
      if (house.up > 0 && !big) home(c, dots.map(d => d.ring), house.up, t);
      pin(c, q); cloth(c, q, t); if (big) return grandly(c, g, q, big, onRing, t);
      const a = look ? clamp(1 - (g.t - look.t - .5) * 3) : 0, hot = S.hover?.cell && !g.ghostly ? S.hover.cell : null;
      if (look?.d && a > 0) tracks(c, q, look.d.s, TRACK, a);
      if (hot && !busy) for (const k of [-1, 1]) { const m = spot(hot, k), D = new Path2D(); diamond(D, m.x, m.y, pitch(q) / 2 - 5); c.fillStyle = SEAM; c.fill(D); }
      const held = look?.d; for (const w of [0, 1]) for (const p of pairs.values()) { if (p.f < .02 || (held === p.a || held === p.b ? 1 : 0) !== w) continue; const [u, d] = p.a.s < p.b.s ? [p.a, p.b] : [p.b, p.a], e = S.between(p.a.ring, p.b.ring)[0], z = pitch(q) / 2 * p.f * (1 + p.k + (e?.amp ?? 0) * .006 * Math.sin(e?.ph ?? 0)); for (const k of [-1, 1]) { const m = spot(p, k); patch(c, m.x, m.y, z, u.seam.color, d.seam.color, p.a.i * 9 + p.b.i + k, pitch(q) > 60); } }
      if (look?.p && a > 0) { const { a: A, b: B } = look.p, L = [A.seam, spot(look.p, 1), B.seam, spot(look.p, -1), A.seam], f = clamp((g.t - look.t) * 5); c.globalAlpha = a; for (let i = 0; i < 4; i++) { const from = i % 2 ? L[i + 1] : L[i], to = i % 2 ? L[i] : L[i + 1]; rope(c, [from, { x: lerp(from.x, to.x, f), y: lerp(from.y, to.y, f) }], { w: 6, edge: 3, seed: i + 5 }); } c.globalAlpha = 1; }
    },
    over(c, t) { if (big && big.iron.a > 0) iron(c, big.iron.x, big.iron.y - 6, big.iron.a * (g.tall ? 1.1 : 1), t, big.iron.hot); },
  };
}

// Somebody moves in.
function home(c, P, f, t) {
  const mid = P.reduce((s, p) => ({ x: s.x + p.x / 5, y: s.y + p.y / 5 }), { x: 0, y: 0 }), at = p => ({ x: lerp(mid.x, p.x, f), y: lerp(mid.y, p.y, f) }), [a, b, d, e, h] = P.map(at), w = dist(d, e), poly = (L, col) => { c.fillStyle = col; c.beginPath(); for (const p of L) c.lineTo(p.x, p.y); c.closePath(); c.fill(); };
  const X = lerp(a.x, b.x, .55), Y = lerp(a.y, b.y, .55); for (let i = 0; i < 3; i++) { const k = (t * .4 + i / 3) % 1; c.globalAlpha = (1 - k) * clamp(f); print(c, blob(X + Math.sin(k * 5) * 12, Y - w * .3 - k * w * .4, w * (.05 + k * .08), { shape: 'cloud', seed: i }), { fill: PAPER, lw: 3.5, off: 0 }); } c.globalAlpha = 1;
  print(c, new Path2D(`M${X - w * .08} ${Y + w * .08}V${Y - w * .24}H${X + w * .08}V${Y + w * .16}Z`), { fill: PINK, lw: 4 }); poly([h, b, d, e], PAPER); poly([a, b, h], ORANGE); const m = { x: (d.x + e.x) / 2, y: d.y };
  print(c, new Path2D(`M${m.x - w * .15} ${m.y}V${m.y - w * .4}A${w * .15} ${w * .15} 0 0 1 ${m.x + w * .15} ${m.y - w * .4}V${m.y}Z`), { fill: BLUE, lw: 4 });
}
// Too many to be critters: flat patches, thin strings, beads for dots. Strings and cloth are kept on film, and redrawn only while somebody is on the move.
function grandly(c, g, q, B, onRing, t) {
  const p = pitch(q), shown = i => clamp(q.n - B.s[i] + .4), N = B.s.map(s => onRing(s)), lit = B.lit, moving = q.n % 1 > 0 || B.order.some((d, i) => Math.abs(B.s[d] - i) > .004);
  const sew = (P, [a, b], h) => { const s = Math.min(B.s[a], B.s[b]), u = Math.max(B.s[a], B.s[b]); for (const w of [-1, 1]) { const m = meet(q, s, u, w); diamond(P, m.x, m.y, h); } }, paths = () => [0, 1, 2, 3].map(() => new Path2D());
  g.film('quilt-strings', moving ? 15 : 0, c => { const L = paths(); for (const [a, b, k] of B.edges) if (Math.min(shown(a), shown(b)) > 0) { L[k].moveTo(N[a].x, N[a].y); L[k].lineTo(N[b].x, N[b].y); } c.lineCap = 'round'; for (const k of [2, 1, 3]) { c.strokeStyle = INK; c.lineWidth = 3.8; c.stroke(L[k]); c.strokeStyle = B.color[k]; c.lineWidth = 2.6; c.stroke(L[k]); } });
  if (lit !== null) tracks(c, q, B.s[lit], TRACK);
  g.film('quilt-patches', moving ? 30 : 0, c => { const Q = paths(); for (const e of B.edges) { const f = Math.min(shown(e[0]), shown(e[1])); if (f > 0) sew(Q[e[2]], e, p / 2 * f); } c.lineJoin = 'round'; for (const k of [1, 2, 3]) { c.strokeStyle = INK; c.lineWidth = clamp(p * .16, 1.4, 5); c.stroke(Q[k]); } for (const k of [1, 2, 3]) { c.fillStyle = B.color[k]; c.fill(Q[k]); c.strokeStyle = B.dark[k]; c.lineWidth = 1.2; c.stroke(Q[k]); } });
  if (lit !== null) for (const e of B.edges) if (e[0] === lit || e[1] === lit) { const P = new Path2D(); sew(P, e, p * .66); print(c, P, { fill: B.color[e[2]], lw: 2.5, off: 0 }); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(N[e[0]].x, N[e[0]].y); c.lineTo(N[e[1]].x, N[e[1]].y); c.stroke(); c.strokeStyle = PAPER; c.lineWidth = 3; c.stroke(); }
  B.s.forEach((s, i) => { const f = shown(i); if (f <= 0) return; const r = Math.min(13, p * .38) * f, big = i === lit ? 1.7 : 1; for (const m of [N[i], { x: q.x, y: seamY(q, s) }]) print(c, blob(m.x, m.y, (m === N[i] ? Math.max(r, 8) : r) * big, { n: 9, seed: i }), { fill: B.col[i], lw: 3, off: 1 }); });
  if (B.wake > 0) for (const w of [-1, 1]) { const x = q.x + w * EYE.x * q.H, y = q.y + EYE.y * q.H, r = EYE.b * q.H * .86 * B.wake; eye(c, x, y, r, B.eyes ? { x: (B.eyes.x - x) / 120, y: (B.eyes.y - y) / 120 } : { x: Math.sin(t * .8), y: Math.cos(t * .6) * .5 }, (t * .8 + .3) % 4 < .13 ? 1 : .06); }
}

// The word: a small quilt that tidies itself, then reads itself out as yes and no.
const TWINS = { n: 6, edges: G.pairs(6).filter(([a, b]) => (a < 3) === (b < 3)) }, FROM = [3, 0, 4, 1, 5, 2];
export function mini(c, t) {
  const u = t % 6.4, f = ease.inOut(clamp(u - 1.1)) * (1 - ease.inOut(clamp(u - 5.4))), read = clamp((u - 2.8) * 3) * (1 - clamp((u - 5) * 3)), q = { x: 0, y: 0, H: 72, n: 6 }, p = pitch(q), s = FROM.map((_, i) => lerp(FROM.indexOf(i), i, f)), on = pairset(TWINS), C = i => i < 3 ? PINK : GOLD; cloth(c, q, t);
  for (const [a, b] of G.pairs(6)) { const yes = on.has(key(a, b)), [u, v] = s[a] < s[b] ? [a, b] : [b, a]; for (const k of [-1, 1]) { const m = meet(q, s[u], s[v], k); if (yes) patch(c, m.x, m.y, p / 2, C(u), C(v), a * 7 + b + k); if (read > 0) { c.globalAlpha = read; text(c, yes ? 1 : 0, m.x, m.y + 1, 13, { weight: 800, color: yes ? INK : PAPER }); c.globalAlpha = 1; } } }
  s.forEach((x, i) => critter(c, { x: 0, y: seamY(q, x), r: 8.5, color: C(i), seed: i + 3 }, t));
}
