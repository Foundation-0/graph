// The bee. Once round all the flowers and home again, straight from one to the next. How long that is depends on the order, and on nothing else.
import { clamp, lerp } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { PETS } from '../pets.js';
import { band, best, knots, parents, round, untie } from './maths.js';
import { NUMBER, bar, field, puff } from './field.js';

const pal = { ground: '#8fd46a', shade: ['#9fdd7c', '#7fc85a', '#abe38a'], hues: ['#ffd400', '#ff6fae', '#ff9326', '#7a5bd6', '#fffdf6'] }, HONEY = '#ffb52e', PETALS = ['#ff6fae', '#fffdf6', '#ff9326', '#b48cff', '#ff5136'];
export const ONE = { P: [[1.17, -.57], [-.02, .49], [1.22, .22], [-1.19, -.08], [.11, -.82], [-.64, -.2], [-.3, .83], [.75, .55]], R: [3, 1, 2, 4, 7, 0, 5, 6] };
export const TWO = { P: [[-1.39, .7], [-1.33, -.01], [-.92, -.67], [.06, -.62], [.87, .65], [.37, -.09], [-.11, -.07], [-.73, -.05], [1.39, -.26]] };
const at = P => P.map(([x, y]) => ({ x, y })), flower = (c, n, t, lit = true) => { const { x, y, r } = n; print(c, blob(x, y, r, { shape: 'flower', seed: n.seed, n: 30, rot: Math.sin(t * .7 + n.seed) * .12 }), { fill: lit ? PETALS[n.seed % 5] : '#c5dfb4', lw: 4, off: 4 }); print(c, blob(x, y, r * .36, { seed: n.seed, n: 12 }), { fill: lit ? '#ffd400' : '#e4efd9', lw: 3.5, off: 0 }); };
// It flies along a round for ever. f: how far, in flowers
const flight = (N, R, f) => { const i = Math.floor(f) % R.length, a = N[R[i]], b = N[R[(i + 1) % R.length]], q = f % 1; return { x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q) - 24, face: b.x >= a.x ? 1 : -1, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
const fly = (c, t, N, R, st, dt = 1 / 60) => { const p = flight(N, R, st.f); c.save(); c.translate(p.x, p.y); PETS.bee(c, 25, t, { face: p.face, mood: 'happy', walking: true }); c.restore(); return p; };
const along = (N, R, st, dt, speed) => { st.f = (st.f + dt * speed / Math.max(60, flight(N, R, st.f).d)) % R.length; };

// ── 1. where it crosses itself
const loosen = g => {
  const S = g.newStage({ move: false, quiet: true }), N = field(g, S, ONE.P, { dy: 16 }), P = at(ONE.P), full = round(P, ONE.R), st = { R: [...ONE.R], K: [], n: 0, f: 0, long: full, show: full };
  const wire = (a, b) => S.edge(N[a], N[b], { w: 7, color: PAPER, curve: 0 }), tie = () => { S.edges = []; st.R.forEach((v, i) => wire(v, st.R[(i + 1) % st.R.length])); };
  // Every crossing is something to touch, also for the arrow keys
  const look = () => { S.nodes.filter(n => n.knot).forEach(n => S.remove(n)); st.K = knots(P, st.R); for (const k of st.K) { const q = (i, p) => { const a = P[st.R[i]], b = P[st.R[(i + 1) % st.R.length]]; return [a, b]; }, [a, b] = q(k[0]), [c, d] = q(k[1]), D = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x), s = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / D, [A, B] = [N[st.R[k[0]]], N[st.R[(k[0] + 1) % st.R.length]]], spot = () => ({ x: lerp(A.x, B.x, s), y: lerp(A.y, B.y, s) }); S.node({ ...spot(), spot, r: 19, knot: k, fixed: true, pop: 0 }); } };
  S.on.drawNode = (c, n, t) => { if (!n.knot) { flower(c, n, t ?? g.t); return true; } const k = clamp(n.pop ?? 1) * (1 + Math.sin(g.t * 4 + n.x) * .07); print(c, blob(n.x, n.y, n.r * k, { seed: 2, n: 12 }), { fill: '#ffd400', lw: 4, off: 2 }); c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(n.x - 6 * k, n.y - 6 * k * s); c.lineTo(n.x + 6 * k, n.y + 6 * k * s); } c.stroke(); return true; };
  S.on.tap = n => {
    if (g.scene.won) return; if (!n.knot) { S.shake(n); return g.say('tap a yellow cross. there its way crosses itself.'); } const had = st.K.length, was = st.long, [i, j] = n.knot, ends = [st.R[i], st.R[i + 1], st.R[j], st.R[(j + 1) % st.R.length]]; st.R = untie(st.R, n.knot); st.long = round(P, st.R); st.n++; st.f = 0; tie(); look();
    for (const [a, b] of [[ends[0], ends[2]], [ends[1], ends[3]]]) { const e = S.between(N[a], N[b])[0]; if (e) { e.color = '#ffd400'; S.pluck(e, 1.4); g.after(.7, () => { e.color = PAPER; }); } } g.sparks(n.x, n.y, 10, ['#ffd400', PAPER]); puff(S, n.x, n.y - 20, `−${Math.max(1, Math.round((was - st.long) / full * 100))}%`, '#1c7a34');
    if (!st.K.length) { S.locked = true; return g.win({ say: 'no crossing is left. a crossing is always a detour.', words: ['uncross'] }); } g.say(st.K.length >= had ? 'other crossings now. but it is shorter all the same.' : `shorter. ${NUMBER[st.K.length]} ${st.K.length === 1 ? 'crossing' : 'crossings'} left.`);
  };
  tie(); look(); g.say('once round all the flowers. tap where the way crosses itself.');
  return {
    update(dt) { st.show += (st.long - st.show) * Math.min(1, dt * 5); along(N, st.R, st, dt, g.scene.won ? 900 : 420); }, over(c, t) { fly(c, t, N, st.R, st); const w = Math.min(420, g.hw * 1.5); bar(c, -w / 2, -g.hh + 2, w, st.show / full, { color: HONEY, mark: false }); },
    hint() { const n = S.nodes.find(n => n.knot); return n ? [{ from: n }] : []; }, count: () => ({ n: st.n, par: 5, of: 'swap' }), st,
  };
};

// ── 2. a rubber band round everything, and then the ones inside
const stretch = g => {
  const S = g.newStage({ move: false, quiet: true }), N = field(g, S, TWO.P, { dy: 16 }), P = at(TWO.P), H = band(P), goal = best(P), st = { R: [...H], n: 0, sel: null, pull: null, f: 0, long: round(P, H), show: round(P, H) };
  const tie = () => { S.edges = []; st.R.forEach((v, i) => S.edge(N[v], N[st.R[(i + 1) % st.R.length]], { w: 8, color: '#ff6fae', curve: 0, i })); st.long = round(P, st.R); st.sel = null; };
  S.on.drawNode = (c, n) => { flower(c, n, g.t, st.R.includes(n.i)); return true; };
  const put = (i, v) => { st.R.splice(i + 1, 0, v); st.n++; st.f = 0; tie(); g.sound.slide([220, 440], .16, .14); g.sound.pop(st.R.length % 8); S.boop(N[v], 1.3); S.around(N[v]).forEach(e => S.pluck(e, 1.2, true)); check(); }, off = v => { st.R = st.R.filter(x => x !== v); st.f = 0; tie(); g.sound.pluck(3, .3); g.say('it lets go. which line should fetch that one?'); };
  const check = () => { const left = P.length - st.R.length; if (left) return g.say(left === 1 ? 'one more.' : `${NUMBER[left]} more.`); if (st.long < goal.d * 1.0005) { S.locked = true; return g.win({ say: 'no round is shorter. and the outer ones keep the order of the band.', words: ['hull'] }); } g.say('the honey does not last that far. tap one that should hang elsewhere.'); };
  S.on.tap = n => { if (g.scene.won) return; if (st.R.includes(n.i)) { if (H.includes(n.i)) { S.shake(n); g.sound.no(); return g.say('the outer ones hold the band by themselves.'); } return off(n.i); } if (st.sel === null) { S.shake(n); return g.say('pull a line of the band over to it.'); } put(st.sel, n.i); };
  S.on.tapEdge = e => { st.sel = st.sel === e.i ? null : e.i; S.edges.forEach(x => { x.color = x.i === st.sel ? '#ffd400' : '#ff6fae'; }); g.say(st.sel === null ? 'pull it to the ones inside.' : 'and which flower should it fetch?'); };
  tie(); g.say('a rubber band round the flowers. pull it to the ones inside.');
  return {
    down(p) { if (S.locked || g.scene.won || S.hitNode(p)) return; const e = S.hitEdge(p); if (e) { st.pull = { e, p, s: p, far: false }; S.pluck(e, .6); return true; } },
    move(p) { const L = st.pull; if (!L) return; L.p = p; L.far ||= Math.hypot(p.x - L.s.x, p.y - L.s.y) > 14; if (L.far) L.e.hidden = true; return true; },
    up(p) { const L = st.pull; if (!L) return; st.pull = null; L.e.hidden = false; if (!L.far) { S.on.tapEdge(L.e); return true; } const n = S.hitNode(p, 1.9); if (n && !st.R.includes(n.i)) put(L.e.i, n.i); else { S.pluck(L.e, 1.6); if (n) g.say('that one is on the band already.'); } return true; }, lost() { if (st.pull) st.pull.e.hidden = false; st.pull = null; return true; },
    update(dt) { st.show += (st.long - st.show) * Math.min(1, dt * 6); if (g.scene.won) along(N, st.R, st, dt, 700); },
    over(c, t) { const L = st.pull; if (L?.far) rope(c, [L.e.a, L.p, L.e.b], { color: '#ffd400', w: 7 }); if (g.scene.won) fly(c, t, N, st.R, st); else { const n = N[st.R[0]]; c.save(); c.translate(n.x, n.y - 30); PETS.bee(c, 25, t, { face: 1, mood: 'calm' }); c.restore(); } const w = Math.min(420, g.hw * 1.5); bar(c, -w / 2, -g.hh + 2, w, st.show / goal.d, { color: HONEY }); },
    hint() {
      if (S.locked) return []; const B = goal.R, near = (R, v) => { const L = B.filter(x => R.includes(x) || x === v), i = L.indexOf(v); return [L[(i + L.length - 1) % L.length], L[(i + 1) % L.length]]; }, ok = v => { const i = st.R.indexOf(v), q = [st.R[(i + st.R.length - 1) % st.R.length], st.R[(i + 1) % st.R.length]], w = near(st.R, v); return q.includes(w[0]) && q.includes(w[1]); };
      const bad = st.R.find(v => !H.includes(v) && !ok(v)); if (bad !== undefined) return [{ from: N[bad] }]; for (const v of P.keys()) if (!st.R.includes(v)) { const [a, b] = near(st.R, v), e = S.between(N[a], N[b])[0]; if (e) return [{ from: () => S.at(e, [.5, .35, .65, .25, .75].find(f => !S.hitNode(S.at(e, f))) ?? .5) /* where no flower is in the way */, to: N[v] }]; } return [];
    }, count: () => ({ n: st.n, par: 3, of: 'pull' }), st,
  };
};

// ── 3. his mother, and her mother and father, and so on
const TALL = 6, TREE = [[{ who: 'he' }]]; for (let r = 0; r < 5; r++) TREE.push(TREE[r].flatMap((b, kid) => parents([b.who]).map(who => ({ who, kid }))));
const CHIPS = [[6, 8, 10], [11, 13, 16], [18, 21, 24], [30, 34, 42]];
const family = g => {
  const S = g.newStage({ move: false, quiet: true }), rows = [], st = { ask: -1, nums: [1], n: 0, row: 0 }, y = r => g.hh - 62 - r * (g.hh * 2 - 130) / TALL, step = n => Math.min(150, (g.hw * 2 - 70) / n);
  const bee = (r, k, from) => { const { who } = TREE[r][k], n = TREE[r].length, spot = () => ({ x: (k - (n - 1) / 2) * step(n), y: y(r) }), p = spot(), b = S.node({ ...p, spot, r: Math.min(34, step(n) * .42), fixed: true, who, row: r, k, open: false, pop: 0, note: r * 2 + k }); if (from) S.edge(from, b, { w: 5, color: PAPER }); return b; };
  const hex = (c, x, y, r, fill) => { const H = new Path2D(); for (let i = 0; i < 6; i++) H[i ? 'lineTo' : 'moveTo'](x + Math.cos(i * Math.PI / 3 + Math.PI / 6) * r, y + Math.sin(i * Math.PI / 3 + Math.PI / 6) * r); H.closePath(); c.lineJoin = 'round'; print(c, H, { fill, lw: 4, off: 3 }); };
  S.on.drawNode = (c, n) => { const q = n.pop ?? 1, r = n.r * (q < 1 ? q * (1.6 - q * .6) : 1); if (r < 1) return true; if (n.chip) { hex(c, n.x, n.y, r, S.hover === n ? '#ffd400' : '#fffdf6'); text(c, `${n.chip}`, n.x, n.y + 2, r * .95, { color: INK, weight: 800 }); return true; } hex(c, n.x, n.y, r * 1.12, n.who === 'he' ? '#7ed9ff' : '#ff9ec7'); c.save(); c.translate(n.x, n.y); PETS.bee(c, r * .62, g.t, { face: n.who === 'he' ? 1 : -1, mood: n.open ? 'happy' : 'calm' }); c.restore(); if (!n.open && st.ask < 0) { c.globalAlpha = .5 + Math.sin(g.t * 4) * .3; c.strokeStyle = '#ffd400'; c.lineWidth = 4; c.stroke(blob(n.x, n.y, r * 1.35, { seed: 1, n: 16 })); c.globalAlpha = 1; } return true; };
  const open = b => { if (b.open) return; b.open = true; const r = b.row + 1; rows[r] ??= []; TREE[r].forEach(({ kid }, k) => { if (kid === b.k) rows[r].push(bee(r, k, b)); }); g.sound.pop(Math.min(7, r + b.k)); if (rows[r].length === TREE[r].length) { st.nums[r] = TREE[r].length; st.row = r; } };
  const ask = () => { st.ask++; S.nodes.filter(n => n.chip).forEach(n => S.remove(n)); CHIPS[st.ask % CHIPS.length].forEach((chip, i) => { const spot = () => ({ x: (i - 1) * 110, y: y(st.ask ? TALL : 5) }), p = spot(); S.node({ ...p, spot, r: 36, chip, fixed: true, pop: 0, note: 5 + i }); }); };
  const grown = () => { if (st.row < 4) return; S.locked = true; g.after(.5, () => { S.locked = false; ask(); g.say('1, 1, 2, 3, 5. how many will the next row have?'); }); };
  S.on.tap = n => {
    if (g.scene.won) return; if (n.chip) {
      const right = CHIPS[st.ask % CHIPS.length][1], hit = n.chip === right, first = st.ask === 0; st.n++; S.locked = true; S.nodes.filter(x => x.chip).forEach(x => S.remove(x)); if (first) rows[4].forEach((b, i) => g.after(i * .16, () => open(b))); else st.nums.push(right);
      return g.after(first ? 1.3 : .3, () => { if (hit) return g.win({ say: 'he has no father. so every row is the two before it, together.', words: ['drone'] }); S.locked = false; g.say(`${right}. look at the last two rows. and the one after that?`); ask(); });
    }
    if (n.open) { S.shake(n); return; } if (st.ask >= 0) return; const was = st.row; open(n); if (n.row === 0) g.say('he has a mother, but no father. tap her, too.'); else if (n.row === 1) g.say('she has both. pink is a mother, blue is a father.'); if (st.row > was) grown();
  };
  rows[0] = [bee(0, 0)]; g.say('he is a bee, too. tap him, and see where he comes from.');
  return {
    move(p) { if (!S.press || S.locked || st.ask >= 0) return; const n = S.hitNode(p); if (n?.who && !n.open && n !== S.press.n) { S.press.walked = true; S.on.tap(n); } }, // wipe over them
    over(c) { const x = Math.min(g.hw - 24, Math.max(330, step(8) * 4 + 50)) * (g.tall ? 0 : 1); st.nums.forEach((k, r) => { if (r <= 5) text(c, `${k}`, g.tall ? -g.hw + 16 : x, y(r) + 4, g.tall ? 26 : 38, { color: INK, weight: 800, outline: PAPER }); }); if (st.nums.length > 6) text(c, st.nums.slice(5).join(', '), 0, y(TALL) - 54, 30, { color: INK, weight: 800, outline: PAPER }); },
    hint() { if (S.locked) return []; const q = S.nodes.find(n => n.chip && n.chip === CHIPS[st.ask % CHIPS.length][1]) ?? rows.flat().find(b => !b.open); return q ? [{ from: q }] : []; }, count: () => ({ n: st.n, par: 1, of: 'guess' }), st,
  };
};

export default {
  pal, root: 57, pet: PETS.bee, thanks: 'you know it now: once round, and never across itself.',
  face(c, t) { c.fillStyle = pal.ground; c.fillRect(-120, -120, 240, 240); c.save(); c.translate(0, 2); PETS.bee(c, 64, t, {}); c.restore(); },
  words: [
    { id: 'uncross', word: 'two-opt', say: 'two lines cross? swap their ends. it is always shorter.', ground: '#ffd400', mini(c, t) { const on = t % 2.4 > 1.2, P = [[-46, -30], [46, -30], [-46, 34], [46, 34]].map(([x, y]) => ({ x, y })); rope(c, on ? [P[0], P[1]] : [P[0], P[3]], { color: on ? '#86d63f' : '#ff5136', w: 8 }); rope(c, on ? [P[2], P[3]] : [P[2], P[1]], { color: on ? '#86d63f' : '#ff5136', w: 8 }); P.forEach((p, i) => print(c, blob(p.x, p.y, 15, { shape: 'flower', n: 24, seed: i }), { fill: PETALS[i], lw: 3.5, off: 0 })); } },
    { id: 'hull', word: 'convex hull', say: 'a rubber band round everything. who is inside does not touch it.', ground: '#ff9ec7', mini(c, t) { const P = [[-52, -10], [-20, -44], [40, -36], [56, 12], [10, 46], [-36, 36]].map(([x, y]) => ({ x, y })), k = 1 + Math.max(0, Math.sin(t * 2)) * .12; rope(c, [...P, P[0]].map(p => ({ x: p.x * k, y: p.y * k })), { color: '#ff4f9a', w: 7 }); for (const p of [...P, { x: 4, y: -4 }, { x: -18, y: 8 }]) print(c, blob(p.x, p.y, 9, { n: 12 }), { fill: PAPER, lw: 3.5, off: 0 }); } },
    { id: 'drone', say: 'a bee without a father. look at his family: 1, 1, 2, 3, 5, 8.', ground: '#7ed9ff', mini(c, t) { const R = [['he'], ['she'], ['she', 'he'], ['she', 'he', 'she']], k = Math.floor(t * 1.2) % 5; R.forEach((L, r) => r <= k && L.forEach((w, i) => { const x = (i - (L.length - 1) / 2) * 42, y = 46 - r * 32; print(c, blob(x, y, 14, { n: 12, seed: i }), { fill: w === 'he' ? '#3f7fe0' : '#ff6fae', lw: 3.5, off: 0 }); })); } },
  ],
  rooms: [loosen, stretch, family],
};
