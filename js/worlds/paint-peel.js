// Why six paints always do. Tie everybody down (you cannot), take the drawing apart, and run the film backwards.
//   Flat paper holds at most 3n - 6 lines, six each would take 3n: so somebody always has five or fewer.
//   Take him off, then somebody else, until nobody is left. In reverse, everyone comes home to at most five painted neighbours.
import { TAU, clamp, cross, dist, ease, hash, lerp, toSegment } from '../util.js';
import { INK, PAPER, blob, boil, mix, print, rope, text } from '../ink.js';
import { critter, hero, traits } from '../critter.js';
import * as G from '../graph.js';
import { within } from './paint-map.js';

// Three corners on the rim (joined by three bows), everybody else inside; at most one dot beyond each straight corner-to-corner line.
// So any way of filling the gaps with straight lines ends at 3n - 6, and no bent line would fit either. (Why: the rim is the hull, so a full set of straight lines is 3n - 3 - 6 of them.
// The three bows add three. If a filling would like the straight twin of a bow, the four-sided gap it leaves is convex there (its two rim corners are under 180 degrees), so its other diagonal fits instead.) The spots were chosen so that lines keep clear of dots.
export const SPOTS = [[0, -1], [.538, -.666], [.866, .5], [.01, .827], [-.866, .5], [-.793, -.245], [.303, .431], [.425, -.175], [-.364, .485], [-.569, .169], [.223, -.545], [.046, .085], [-.313, -.388]];
const BOWS = [[0, 2], [2, 4], [4, 0]], RIM = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]];
const NET = [[8, 9], [5, 9], [8, 11], [3, 6], [6, 11], [9, 12], [7, 11], [3, 11], [11, 12], [10, 11], [7, 10], [3, 8], [0, 12], [2, 6]];
const SEEDS = []; for (let i = 1; SEEDS.length < SPOTS.length; i++) { const T = traits(i); if (T.top === 'none' && ['none', 'cheeks'].includes(T.mark) && T.eyes === 2 && T.y < -.1) SEEDS.push(i); } // two eyes, high up: there is a number to read underneath
const STONE = '#b8ab98', SAND = '#ffdba4', SIX = 6;

export const peelRoom = ({ studio, can, hooks, paints, ground }) => g => {
  const S = g.newStage({ link: true, unlink: false, move: false, quiet: true, edge: { w: 8 } }), N = SPOTS.length;
  const D = SPOTS.map((_, i) => S.node({ x: 0, y: 0, i, seed: SEEDS[i], shape: 'dot', color: PAPER, note: i }));
  const m = { sheet: 1, pots: 0, back: 0, sway: 0, map: 0 }, tower = [], air = [], marks = []; // air: dots on their way to the tower
  let act = 1, box = {}, faces = [], cur = null, cup = null, pull = null, keys = false, drawn = 0, painted = 0, squeezed = false, flash = null;

  // ── where things are. A tall screen turns the paper on its side.
  const spot = ([u, v]) => box.tall ? { x: box.x + v * box.rx, y: box.y + u * box.ry } : { x: box.x + u * box.rx, y: box.y + v * box.ry };
  const lay = () => {
    const tall = g.tall; box = tall ? { tall, x: -36, y: -66, rx: g.hw - 76, ry: g.hh - 108 } : { tall, x: -8, y: 0, rx: Math.min(g.hw - 180, 470), ry: g.hh - 48 };
    const r = clamp(Math.sqrt(box.rx * box.ry) / 10, 24, 37); D.forEach((n, i) => { const p = spot(SPOTS[i]); n.hx = p.x; n.hy = p.y; n.big = r; if (S.nodes.includes(n) && !n.fixed) { n.x = p.x; n.y = p.y; n.r = r; } }); S.edges.forEach(bow);
    box.tx = g.hw - (tall ? 54 : 62); box.ty = tall ? g.hh - 136 : g.hh - 12; box.step = Math.min(47, (box.ty + g.hh - 150) / (N - 1));
  };
  const bow = e => { if (e.bow) { const a = e.a, b = e.b, L = Math.hypot(b.hx - a.hx, b.hy - a.hy), nx = -(b.hy - a.hy) / L, ny = (b.hx - a.hx) / L, x = (a.hx + b.hx) / 2 - box.x, y = (a.hy + b.hy) / 2 - box.y; e.curve = Math.abs(nx) > .1 ? x / nx : 0; e.sag = y - ny * e.curve; } e.rest = Math.hypot(e.a.hx - e.b.hx, e.a.hy - e.b.hy); };
  const wire = (a, b, o = {}) => { const e = S.edge(a, b, { curve: 0, ...o }); bow(e); return e; };
  const still = n => ({ x: n.hx, y: n.hy }), slot = i => ({ x: box.tx + Math.sin(g.t * 1.7 - i * .3) * i * (1 + m.sway), y: box.ty - 100 - i * box.step });
  const board = () => D.filter(n => S.nodes.includes(n)), loose = n => S.degree(n) < SIX;

  // ── lines that would still fit
  const inWay = (a, b) => S.edges.find(e => !e.bow && e.a !== a && e.a !== b && e.b !== a && e.b !== b && cross(still(a), still(b), still(e.a), still(e.b)));
  const under = (a, b) => D.find(n => n !== a && n !== b && toSegment(still(n), still(a), still(b)).d < n.r + 4); // it would run under somebody and look like his
  const room = () => { const all = G.pairs(N).map(([a, b]) => [D[a], D[b]]).filter(([a, b]) => !S.linked(a, b) && !inWay(a, b)), clean = all.filter(([a, b]) => !under(a, b)); return clean.length ? clean : all; };
  const fits = (a, b) => room().some(([c, d]) => (c === a && d === b) || (c === b && d === a));

  // ── the paper between the lines: every closed triangle is coloured in, and white means there is room left
  const outline = E => { const P = []; let at = E[0].a === E[1].a || E[0].a === E[1].b ? E[0].b : E[0].a; for (const e of E) { const Q = e.bow ? S.pts(e) : [e.a, e.b]; P.push(...(e.a === at ? Q : [...Q].reverse()).slice(0, -1)); at = S.other(e, at); } return P; };
  const trace = P => { const Q = new Path2D(); P.forEach(p => Q.lineTo(p.x, p.y)); Q.closePath(); return Q; };
  const look = () => { const was = new Map(faces.map(f => [f.id, f])), I = board(), ix = new Map(I.map((n, i) => [n, i])), gr = { n: I.length, edges: S.edges.map(e => [ix.get(e.a), ix.get(e.b)]) };
    faces = G.triangles(gr).flatMap(T => { const A = T.map(i => I[i]), id = A.map(n => n.i).join(), E = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => S.between(A[a], A[b])[0]); if (was.has(id)) return [Object.assign(was.get(id), { E })]; const P = outline(E); if (I.some(n => !A.includes(n) && within(n, P))) return []; const f = { id, A, E, f: 0 }; g.tween(f, { f: 1 }, .4, ease.out); return [f]; }); };
  // Once painted, each dot owns the ground halfway to its neighbours: the drawing grows back into a map. Every triangle gives a kite to each corner.
  const kites = f => { const [a, b, c] = f.A, e = f.E.find(e => e.bow), far = e && f.A.find(n => n !== e.a && n !== e.b), top = e && S.at(e, .5), mid = e ? { x: (far.x + top.x) / 2, y: (far.y + top.y) / 2 } : { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 }; const coast = new Map(f.E.map(e => [e, border(S.at(e, .5), mid, e.seed * 40 + f.A[0].i + f.A[1].i + f.A[2].i)]));
    return { coast, own: f.A.map(n => { const [P, Q] = f.E.filter(e => e.a === n || e.b === n).map(e => { const L = S.pts(e); return [...(e.a === n ? L.slice(0, 7) : L.slice(6).reverse()), ...coast.get(e)]; }); return { n, P: [...P, mid, ...Q.reverse()] }; }) }; };
  const border = (a, b, id) => { const L = dist(a, b) || 1, w = Math.min(13, L * .14) * m.map; return [0, 1, 2, 3, 4].map(i => { const f = i / 5, q = i ? hash(id, i) * w : 0; return { x: lerp(a.x, b.x, f) - (b.y - a.y) / L * q, y: lerp(a.y, b.y, f) + (b.x - a.x) / L * q }; }).concat(b); }; // straight while it is a drawing, crooked once it is a country

  // ── one: hold them down
  const weigh = n => { const d = S.degree(n), was = n.stone; n.stone = act < 3 && d >= SIX; n.lines = d; if (n.stone && !was) { S.boop(n, 2); g.sound.note(0, .3); g.sound.noise(.12, 160, .3); g.sparks(n.x, n.y, 6, [STONE]); } if (!n.stone && was) { S.boop(n, 2); S.hop(n, 240); g.sound.boing(); g.sparks(n.x, n.y, 12, [STONE, '#d8cdbd']); n.wow = g.t + .9; } return was && !n.stone; };
  S.on.link = (a, b) => { if (fits(a, b)) return true; const e = inWay(a, b), n = !e && under(a, b); if (e) { flash = { e, t: g.t }; S.pluck(e, 1.6); g.say('lines may not cross.'); } else if (n) { S.shake(n); g.say('not through somebody.'); } return false; };
  S.on.linked = e => { bow(e); e.grow = 0; g.tween(e, { grow: 1 }, .16); drawn++; look(); weigh(e.a); weigh(e.b); const left = room().length; if (!left) full(); else if (drawn === 3) g.say('white means there is room for more.'); };
  const join = (a, b) => S.linked(a, b) ? S.pluck(S.between(a, b)[0], .6) : S.tryLink(a, b);
  async function full() {
    act = 2; S.sel = null; pull = null; S.opts.link = false; const L = S.edges.length, need = N * SIX / 2; g.tween(m, { sheet: 0 }, .5); g.say(`no room left: ${L} lines, however you draw. six each needs ${need}.`); g.sound.chord([0, 2, 4, 7]);
    board().filter(loose).forEach((n, i) => g.after(.5 + i * .09, () => { S.hop(n, 210); n.wow = g.t + .5; })); await g.wait(3); if (!tower.length) { g.say('so somebody is always loose. pull them off.'); g.ghost(hint()); }
  }

  // ── two: take it apart
  const count = n => { S.shake(n); g.sound.no(); S.around(n).forEach((e, i) => { g.after(.1 + i * .08, () => S.pluck(e, 1)); marks.push({ e, n, i: i + 1, t: g.t + .1 + i * .08 }); }); if (tower.length < 4) g.say('too many lines. try a loose one.'); };
  const recoil = (e, n) => { const P = S.pts(e), Q = e.a === n ? P.reverse() : P, w = e.w, seed = e.seed; S.fx.push({ t: 0, life: .3, draw: (c, q) => rope(c, Q.slice(0, Math.max(2, Math.ceil(13 * (1 - q)))), { color: PAPER, w: w * (1 - q * .5), seed, amp: 5 * q }) }); };
  function off(n) {
    if (act !== 2 || !S.nodes.includes(n)) return; if (!loose(n)) return count(n);
    const E = S.around(n), nb = E.map(e => S.other(e, n)); n.home = E.map(e => ({ n: S.other(e, n), bow: e.bow })); n.lines = E.length; E.forEach((e, i) => { recoil(e, n); g.sound.pluck(i * 2 + 2, .22, i * .04); S.drop(e); }); S.remove(n); look(); g.sound.pop(tower.length % 8);
    const i = tower.length; tower.push(n); const fly = { n, i, x: n.x, y: n.y, f: 0 }; air.push(fly); g.tween(fly, { f: 1 }, lerp(.62, .4, i / N), ease.inOut).then(() => { air.splice(air.indexOf(fly), 1); m.sway = 1.6; g.tween(m, { sway: 0 }, .8); g.sound.note(i, .24); if (tower.length === N && !air.length) rewind(); });
    const freed = nb.filter(weigh).length; if (keys) S.cursor = board().filter(loose).sort((a, b) => dist(a, n) - dist(b, n))[0] ?? null;
    if (i === 0) g.say('it took its lines along.'); else if (freed && !off.said && i < N - 3) { off.said = true; g.say('one leaves, and another comes loose.'); }
  }

  // ── three: the same film, backwards
  async function rewind() {
    act = 3; pull = null; S.sel = null; g.say('nobody left. now run the film backwards.'); g.sound.slide([700, 240, 900, 300, 1100], .7, .12, 'triangle'); g.tween(m, { back: 1 }, .5); await g.wait(1); st.pots.forEach(n => { n.ghost = false; }); g.sound.whoosh(.3); await g.tween(m, { pots: 1 }, .55, ease.back, st.layout); g.say('last off, first back. pour it a paint.'); come();
  }
  const shutBy = k => cur ? cur.home.filter(h => h.n.k === k).map(h => h.n) : [], open = k => cur && !shutBy(k).length, hurry = () => lerp(1, .55, clamp(painted / N));
  function come() {
    if (!tower.length) return finish(); const at = slot(tower.length - 1), n = cur = tower.pop(), q = { f: 0 }; Object.assign(n, { x: at.x, y: at.y, fixed: true, vx: 0, vy: 0, fly: 1 }); S.nodes.push(n); g.sound.pop(tower.length % 8);
    g.tween(q, { f: 1 }, .46 * hurry(), ease.inOut, () => { const e = ease.inOut(q.f); n.x = lerp(at.x, n.hx, e); n.y = lerp(at.y, n.hy, e) - Math.sin(e * Math.PI) * 90; n.r = lerp(box.tr, n.big, e); n.tilt = -e * TAU; }).then(() => {
      n.fixed = false; n.fly = 0; n.tilt = 0; n.x = n.hx; n.y = n.hy; n.r = n.big; S.boop(n, 1.6); n.home.forEach((h, i) => { const e = wire(h.n, n, { bow: h.bow, w: 10, color: paints[h.n.k], grow: 0 }); g.tween(e, { grow: 1 }, .16); S.boop(h.n, .6); g.sound.pluck(i * 2 + 2, .22, i * .04); }); look();
      const shut = new Set(n.home.map(h => h.n.k)).size; if (keys) S.cursor = st.pots.find((_, k) => open(k)); st.pots.forEach((p, k) => { if (open(k)) S.hop(p, 170); });
      if (painted === 2) g.say('each neighbour shuts one pot.'); else if (shut === 5) { squeezed = true; g.say('five lines, five pots shut. and one still open.'); } else if (painted === 5) g.say('be mean. try to run out of pots.'); else if (painted === 9 && !squeezed) g.say('five lines at most. six pots. never stuck.');
      if (n.want !== undefined) pour(n.want);
    });
  }
  function pour(k) {
    const n = cur, p = st.pots[k]; if (act !== 3 || !n || cup || !p) return; S.boop(p, 1.2);
    if (!open(k)) { S.shake(p); g.sound.no(); shutBy(k).forEach(x => { S.shake(x); S.hop(x, 170); }); return; }
    if (n.fly) { n.want = k; return; } cup = { k, x: p.x, y: p.y - p.r, f: 0 }; g.sound.sweep(300 + k * 60, 700 + k * 80, .14, .14);
    g.tween(cup, { f: 1 }, .24 * hurry(), ease.in).then(() => { cup = null; cur = null; painted++; n.glyph = undefined; st.set(n, k, { x: lerp(n.x, p.x, .06), y: lerp(n.y, p.y, .06) }); g.sound.note(k * 2 + 3, .28); g.sparks(n.x, n.y, 6, [paints[k]]); S.around(n).forEach(e => { e.color = PAPER; e.w = 8; S.pluck(e, .5, true); }); g.after(.16 * hurry(), come); });
  }
  async function finish() { act = 4; g.tween(m, { back: 0 }, .6); S.cursor = null; await g.wait(.5); g.sound.whoosh(.8); g.say('look. it is a map again.'); D.forEach((n, i) => g.after(i * .06, () => { S.hop(n); g.sound.note(i, .2); })); await g.tween(m, { map: 1 }, 1.1, ease.inOut, () => S.edges.forEach(e => { e.alpha = 1 - m.map; })); await g.wait(1.4); g.win({ say: 'that is why six always do. four took 124 years.', words: ['peeling'] }); }

  // ── studio: pots, splats, wet paint
  const st = studio(g, S, D, { paints, potR: 44, where: i => { const f = 1 - m.pots; return g.tall ? { x: (i - 2.5) * (g.hw * 2 - 104) / 5, y: g.hh - 56 + f * 260 } : { x: -g.hw + 56 - f * 260, y: (i - 2.5) * (g.hh * 2 - 112) / 5 }; } });
  st.pots.forEach(n => { n.ghost = true; n.lid = 0; }); lay(); BOWS.forEach(([a, b]) => wire(D[a], D[b], { bow: true })); [...RIM, ...NET].forEach(([a, b]) => wire(D[a], D[b])); look(); faces.forEach(f => { f.f = 1; }); D.forEach(n => { n.glyph = ''; n.lines = S.degree(n); n.stone = n.lines >= SIX; });
  g.say('six lines hold a dot down. hold them all down.');

  const gapAt = p => room().map(([a, b]) => ({ a, b, d: toSegment(p, still(a), still(b)).d })).sort((a, b) => a.d - b.d)[0];
  const free = () => Object.keys(paints).map(Number).filter(open), used = k => D.filter(n => n.k === k).length;
  function hint() {
    if (act === 1) { const s = room().map(([a, b]) => ({ a, b, d: dist(still(a), still(b)) })).sort((a, b) => a.d - b.d)[0]; return s ? [{ from: s.a, to: s.b }] : []; }
    if (act === 2) { const n = board().filter(loose).sort((a, b) => S.degree(b) - S.degree(a))[0]; return n ? [{ from: n }] : []; } // the most attached of the loose ones: more fun later
    if (act === 3 && cur && !cup && !cur.fly) { const k = free().sort((a, b) => used(a) - used(b))[0]; return [{ from: st.pots[k] }]; } return [];
  }
  g.ghost(hint());

  S.on.tap = n => { if (n.pot !== undefined) pour(n.pot); else if (act === 2) off(n); else if (act === 3 && n === cur) st.pots.forEach((p, k) => { if (open(k)) S.hop(p, 200); }); else if (act > 2) S.hop(n); };
  S.on.keyTap = () => { keys = true; };
  const number = (c, n, r = n.r) => text(c, n.lines, n.x, n.y - (n.hop ?? 0) + r * .47, r * .98, { weight: 800, rot: n.tilt ?? 0 }), face = c => n => { critter(c, n, g.t, { look: n === cur ? null : g.pointer }); if (n.glyph === '') number(c, n); }; // how many lines it holds, or held on leaving
  S.on.drawNode = (c, n) => {
    if (n.pot !== undefined) { if (m.pots > 0) { const x = { ...n, x: n.x + (n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0) }; can(c, x, g.t, act === 3 && open(n.pot), n.lid > .5); if (n.lid > .01) lid(c, x, n.lid); } return true; }
    const o = { ...n }; if (act < 3) { o.mood = n.wow > g.t ? 'wow' : n.stone ? 'grr' : 'calm'; if (n.stone) { o.shape = 'square'; o.color = STONE; } else if (n !== pull?.n) { o.hop += 5 + 5 * Math.sin(g.t * 3.4 + n.seed); o.tilt = Math.sin(g.t * 2.3 + n.seed * 2) * .13; } if (S.sel === n) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(n.x, n.y, n.r + 12 + Math.sin(g.t * 6) * 3, 0, TAU); c.stroke(); } } else if (n === cur) o.mood = 'wow';
    return st.dot(c, o, face(c));
  };
  const lid = (c, n, f) => { const r = n.r, y = n.y - n.hop - r * .66 - (1 - f) * 60; c.save(); c.globalAlpha = clamp(f * 2); print(c, blob(n.x, y, r * .98, { sy: .3, n: 18, seed: n.seed }), { fill: '#cfd6dc', lw: 4.5, off: 0 }); print(c, blob(n.x, y - r * .16, r * .24, { sy: .6, n: 10, seed: 2 }), { fill: '#cfd6dc', lw: 4, off: 0 }); c.restore(); };

  return hooks(st, {
    hint, resize() { lay(); st.layout(); },
    key(k) { if (act === 3 && k >= '1' && k <= '6') { pour(k - 1); return true; } },
    down(p) {
      keys = false; const n = S.hitNode(p); if (act === 3) { if (n) S.on.tap(n); return true; } if (act > 3) return; if (n) { S.boop(n, .7); g.sound.note(n.i, .16, 0, .35); } pull = { n, s: p, p, first: n, moved: false, last: g.t }; return true;
    },
    move(p) { // drawing: one stroke may run through many dots. Pulling: far enough and it is off
      if (act > 3) return; S.hover = null; const P = pull; if (!P) return true; P.p = p; if (dist(P.s, p) > 9 / g.s) P.moved = true; if (!P.moved) return true;
      if (act === 1) { const h = S.hitNode(p, 1.05); if (P.n && h && h !== P.n) { S.sel = null; const a = P.n; P.n = h; P.trail = true; join(a, h); } }
      else if (P.n) { if (loose(P.n) && dist(P.s, p) > 80) { const n = P.n; P.n = null; P.sweep = tower.length > N - 7; off(n); } }
      else if ((P.sweep || !P.first) && g.t - P.last > .09) { const h = S.hitNode(p, 1.1); if (h && loose(h)) { P.last = g.t; off(h); } } return true;
    },
    up(p) {
      const P = pull; pull = null; if (act > 3) return; if (!P || P.gone) return true;
      if (act === 1) { if (!P.moved && P.n) S.tap(P.n, null, p); else if (!P.moved) { S.sel = null; const q = gapAt(p); if (q && q.d < 70) join(q.a, q.b); } } // a tap in a white gap draws a line there
      else if (act === 2 && P.n && (!P.moved || !loose(P.n))) off(P.n); return true;
    },
    update(dt) {
      if (act === 2 && pull?.n) { const n = pull.n, k = loose(n) ? 1 : .1; n.x = n.hx + (pull.p.x - pull.s.x) * k; n.y = n.hy + (pull.p.y - pull.s.y) * k; n.vx = n.vy = 0; }
      st.pots.forEach((n, k) => { n.lid += ((act === 3 && cur && !cur.fly && !open(k) ? 1 : 0) - n.lid) * (1 - Math.exp(-dt * 22)); }); box.tr = D[0].big * .78;
    },
    under(c) {
      if (m.back > 0) { c.save(); c.globalAlpha = m.back; c.fillStyle = '#ffe2bb'; const s = box.ry * .5, x = box.x - (g.t * 60 % 40); for (const k of [-1, 0]) { const X = x + 20 + k * s * 1.05 + s * .5; c.beginPath(); c.moveTo(X - s * .5, box.y); c.lineTo(X + s * .5, box.y - s * .62); c.lineTo(X + s * .5, box.y + s * .62); c.closePath(); c.fill(); } c.restore(); }
      if (m.sheet > 0) { const E = S.edges.filter(e => e.bow); if (E.length === 3) { c.save(); c.globalAlpha = m.sheet; c.fillStyle = '#fffefb'; c.fill(trace(outline(E))); c.restore(); } }
      if (act < 3) st.under(c);
      if (act < 3) for (const f of faces) { const P = outline(f.E), x = (f.A[0].x + f.A[1].x + f.A[2].x) / 3, y = (f.A[0].y + f.A[1].y + f.A[2].y) / 3; c.fillStyle = SAND; c.fill(trace(f.f < 1 ? P.map(p => ({ x: lerp(x, p.x, f.f), y: lerp(y, p.y, f.f) })) : P)); }
      else { c.lineJoin = c.lineCap = 'round'; const all = faces.map(kites), bows = S.edges.filter(e => e.bow); if (m.map > 0 && bows.length === 3) { const sea = trace(outline(bows)); for (const [w, f] of [[100, '#e3f3f2'], [66, '#c4e8ec'], [32, '#9fdbe6']]) { c.strokeStyle = f; c.lineWidth = w * m.map; c.stroke(sea); } } st.under(c); all.flatMap(k => k.own).forEach(({ n, P }) => { if (n.k < 0) return; const q = ease.out(n.wash); c.fillStyle = c.strokeStyle = mix(n.color, ground, lerp(.6, 0, m.map)); c.lineWidth = 1.5; const T = trace(q < 1 ? P.map(p => ({ x: lerp(n.x, p.x, q), y: lerp(n.y, p.y, q) })) : P); c.fill(T); c.stroke(T); });
        if (m.map > 0) { c.strokeStyle = INK; c.lineWidth = 4.5 * m.map; const B = new Path2D(); for (const k of all) for (const L of k.coast.values()) L.forEach((p, i) => { const x = p.x + hash(i, L.length, boil.f) * boil.amp, y = p.y; i ? B.lineTo(x, y) : B.moveTo(x, y); }); c.stroke(B); bows.forEach(e => rope(c, S.pts(e), { color: null, edge: 2.4 * m.map, w: .01, seed: e.seed })); } }
    },
    over(c, t) {
      if (flash && t - flash.t < .8) { rope(c, S.pts(flash.e), { color: paints[0], w: 10, seed: 3 }); } else flash = null;
      if (act === 1 && pull?.n && pull.moved) { const a = pull.n, h = S.hitNode(pull.p, 1.05), q = h && h !== a ? h : pull.p; rope(c, [a, { x: (a.x + q.x) / 2, y: (a.y + q.y) / 2 + 12 }, q], { w: 7, amp: 3 }); print(c, blob(q.x, q.y, 9, { n: 10 }), { fill: PAPER, lw: 3.5, off: 0 }); face(c)({ ...a, mood: 'wow', shape: a.stone ? 'square' : 'dot', color: a.stone ? STONE : a.color }); }
      for (const k of [...marks]) { const f = (t - k.t) / 1.1; if (f > 1 || !S.edges.includes(k.e)) marks.splice(marks.indexOf(k), 1); else if (f > 0) { const p = S.at(k.e, clamp(98 / dist(k.e.a, k.e.b), .2, .5), k.n); text(c, k.i, p.x, p.y, 34 * Math.min(1, f * 8), { weight: 800, outline: PAPER }); } }
      const up = tower.length - air.length, load = tower.length / N; // the hero and his luggage
      hero(c, box.tx, box.ty - 46, 30, t, { mood: act === 4 ? 'happy' : load > .7 ? 'wow' : 'calm', look: act === 3 && cur ? cur : g.pointer, face: -1, gifts: g.gifts, squash: load * .16, hop: act === 4 ? Math.abs(Math.sin(t * 6)) * 16 : 0 });
      tower.forEach((n, i) => { if (!air.some(a => a.n === n)) { face(c)({ ...n, ...slot(i), r: box.tr, hop: 0, squash: 0, mood: 'happy', tilt: Math.sin(t * 1.7 - i * .3) * .08 }); } });
      for (const a of air) { const p = slot(a.i), f = a.f; face(c)({ ...a.n, x: lerp(a.x, p.x, f), y: lerp(a.y, p.y, f) - Math.sin(f * Math.PI) * 120, r: lerp(a.n.big, box.tr, f), tilt: f * TAU, hop: 0, mood: 'wow' }); }
      if (cup && cur) { const f = cup.f, x = lerp(cup.x, cur.x, f), y = lerp(cup.y, cur.y, f) - Math.sin(f * Math.PI) * 110; print(c, blob(x, y, 21, { shape: 'drop', seed: cup.k, rot: Math.atan2(cur.y - cup.y, cur.x - cup.x) - TAU / 4 + (f - .5) }), { fill: paints[cup.k], lw: 4, off: 0 }); }
    },
  });
};

// The word's little film: a wheel is peeled to a pile, and comes home in colour.
const W = G.make.wheel(6), ORDER = G.peel(W).order, HUE = (() => { const c = Array(7).fill(-1), A = G.adj(W); for (const v of [...ORDER].reverse()) { const no = A[v].map(x => c[x.to]); c[v] = [2, 0, 1, 3].find(k => !no.includes(k)); } return c; })();
export const peelMini = paints => (c, t) => {
  const f = t * 2.2 % 22, at = i => ({ x: -18 + W.pos[i][0] * 44, y: W.pos[i][1] * 44 + 2 }), away = i => { const j = ORDER.indexOf(i); return f < 9 ? clamp((f - 1 - j) * 1.7) : 1 - clamp((f - 10 - (6 - j)) * 1.7); };
  const P = W.pos.map((_, i) => { const a = at(i), q = ease.inOut(away(i)), j = ORDER.indexOf(i); return { x: lerp(a.x, 52, q), y: lerp(a.y, 50 - j * 16, q) - Math.sin(q * Math.PI) * 14, q, i, j }; });
  W.edges.forEach(([a, b], i) => { if (P[a].q < .02 && P[b].q < .02) rope(c, [P[a], P[b]], { color: PAPER, w: 4.5, edge: 2.6, seed: i }); });
  P.sort((a, b) => a.j - b.j).forEach(p => critter(c, { x: p.x, y: p.y, r: 12.5, seed: 21 + p.i, shape: 'dot', color: f > 9 && p.q < .3 ? paints[HUE[p.i]] : PAPER, mood: f > 9 && p.q < .3 ? 'happy' : p.q > 0 && p.q < 1 ? 'wow' : 'calm' }, t));
};
