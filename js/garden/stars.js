// Stars. A ring of dots, and a needle that always jumps equally far. Everything here follows from how far it jumps and how many dots there are.
import { TAU, clamp, dist, ease, lerp, toSegment } from '../util.js';
import { INK, PAPER, blob, eye, print, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import { NUMBER, gcd, jumps, threads, whole, widths } from './stars-maths.js';

const pal = { ground: '#3b49df', shade: ['#3441cf', '#4653ea'], hues: ['#ffd400', '#ff5fa2', '#7fe7ff', '#ff9a3d', '#a5f0c5'] }, THREAD = ['#ffd400', '#ff5fa2', '#7fe7ff', '#ff9a3d', '#a5f0c5', PAPER];
const round = (i, n, r, x = 0, y = 0, turn = 0) => { const a = -TAU / 4 + (i / n + turn) * TAU; return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }; };
// A star at any size: ink first, so that it reads on every ground.
export function tiny(c, x, y, r, n, k, { w = 4, turn = 0, colors = THREAD } = {}) {
  c.save(); c.lineJoin = c.lineCap = 'round'; for (const [j, L] of threads(n, k).entries()) { const P = new Path2D(); L.forEach((i, m) => { const p = round(i, n, r, x, y, turn); m ? P.lineTo(p.x, p.y) : P.moveTo(p.x, p.y); }); P.closePath(); c.strokeStyle = INK; c.lineWidth = w * 2.1; c.stroke(P); c.strokeStyle = colors[j % colors.length]; c.lineWidth = w; c.stroke(P); } c.restore();
}
const beads = (c, x, y, r, n, q, color) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i < n; i++) { const p = round(i, n, r, x, y); c.moveTo(p.x + q, p.y); c.arc(p.x, p.y, q, 0, TAU); } c.fill(); };
const needle = (c, p, a, s) => { c.save(); c.translate(p.x, p.y); c.rotate(a); c.beginPath(); c.moveTo(s * 1.5, 0); c.quadraticCurveTo(-s * .2, s * .24, -s, s * .15); c.quadraticCurveTo(-s * 1.2, 0, -s, -s * .15); c.quadraticCurveTo(-s * .2, -s * .24, s * 1.5, 0); c.lineWidth = 4; c.strokeStyle = INK; c.fillStyle = '#dfe4ff'; c.fill(); c.stroke(); c.beginPath(); c.ellipse(-s * .78, 0, s * .16, s * .05, 0, 0, TAU); c.stroke(); c.restore(); };

// The ring and its thread. place: () => ({x, y, R}). ended(k, runs): the last thread is home. k as it was jumped, 1 … n-1.
function loom(g, S, { place, ended, begun }) {
  const st = { n: 0, N: [], runs: [], k: 0, fly: null, busy: false, beat: .28, steps: 0 } /* busy: also for the breath between two threads */, spot = i => { const { x, y, R } = place(); return round(i, st.n, R, x, y); };
  st.send = (n, to) => { const p = to(); n.spot = to; n.hx = n.sx = p.x; n.hy = n.sy = p.y; }; // it goes there by itself
  st.home = n => st.send(n, () => spot(n.i));
  st.clear = () => { st.runs = []; st.fly = null; st.busy = false; for (const n of st.N) { n.mood = 'calm'; n.color = PAPER; } };
  st.ring = n => {
    if (n === st.n) return st.clear(); for (const q of st.N) S.remove(q); st.n = n; st.runs = []; st.fly = null; st.busy = false; st.beat = n > 8 ? .19 : .28;
    st.N = Array.from({ length: n }, (_, i) => { const p = spot(i); return S.node({ ...p, i, spot: () => spot(i), sx: p.x, sy: p.y, color: PAPER, seed: i * 3 + n, r: Math.min(32, place().R * 2.3 / n), pop: 0, note: i }); });
  };
  const start = i => { st.runs.push({ c: THREAD[st.runs.length % THREAD.length], P: [i], shut: false }); st.N[i].color = st.runs.at(-1).c; st.fly = { a: i, b: (i + st.k) % st.n, f: 0 }; };
  st.pull = (a, b) => { st.clear(); st.k = (b - a + st.n) % st.n; st.steps = 0; st.busy = true; begun?.(); start(a); };
  st.update = dt => {
    const F = st.fly; if (!F) return; F.f += dt / st.beat; if (F.f < 1) return; const run = st.runs.at(-1), n = st.N[F.b]; S.boop(n, 1.2); g.sound.note(st.steps++ % 12, .26); n.mood = 'happy';
    if (F.b !== run.P[0]) { run.P.push(F.b); n.color = run.c; st.fly = { a: F.b, b: (F.b + st.k) % st.n, f: F.f - 1 }; return; }
    run.shut = true; st.fly = null; g.sparks(n.x, n.y, 8, [run.c]); const left = st.N.find(q => !st.runs.some(r => r.P.includes(q.i))), at = st.runs; if (!left) { st.busy = false; return ended(st.k, st.runs); }
    for (const q of st.N) if (!st.runs.some(r => r.P.includes(q.i))) q.mood = 'sad'; g.after(.45, () => { if (st.runs === at && !st.fly) start(left.i); }); // somebody was left out
  };
  st.under = (c, w = 9) => {
    for (const r of st.runs) { const L = r.shut ? [...r.P, r.P[0]] : r.P; for (let i = 1; i < L.length; i++) if (!(r.rows && i === L.length - 1)) rope(c, [st.N[L[i - 1]], st.N[L[i]]], { color: r.c, w, seed: i }); }
    if (st.fly) { const F = st.fly, a = st.N[F.a], b = st.N[F.b], f = ease.inOut(clamp(F.f)), p = { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) }; rope(c, [a, p], { color: st.runs.at(-1).c, w }); st.tip = [p, Math.atan2(b.y - a.y, b.x - a.x)]; } else st.tip = null;
  };
  st.over = c => { if (st.tip) needle(c, ...st.tip, 40); };
  S.on.link = (a, b) => a.i !== undefined && b.i !== undefined; S.on.linked = e => { S.drop(e); st.pull(e.a.i, e.b.i); }; // the line itself goes, the needle takes over
  return st;
}
const slot = (c, x, y, r, seed) => print(c, blob(x, y, r, { seed, shape: 'blob', n: 26, amp: .01 }), { fill: pal.shade[0], line: INK, lw: 4, off: 0 });

// ── 1. seven dots, and all of their stars
const seven = g => {
  const S = g.newStage({ move: false, link: true, unlink: false }), got = new Set(), backwards = new Set(), t0 = {}, place = () => g.tall ? { x: 0, y: -g.hh * .2, R: Math.min(g.hw * .78, g.hh * .5) } : { x: -g.hw * .2, y: 0, R: Math.min(g.hh * .82, g.hw * .6) };
  const L = loom(g, S, { place, ended(k) {
    const q = Math.min(k, 7 - k), fresh = !got.has(q); got.add(q); if (fresh) t0[q] = g.t;
    if (fresh && got.size === 3) return g.win({ say: 'seven dots, three stars. there are no more.', words: ['star'] });
    if (g.scene.won) return; g.say(fresh ? q === 1 ? 'a very lazy star.' : got.size === 1 ? 'a star. what if the needle jumps further?' : 'another one.' : k !== q && !backwards.has(q) ? 'the same star. the needle went backwards.' : 'that one again.'); if (k !== q) backwards.add(q);
  } });
  L.ring(7); g.say('seven dots and a needle.');
  return {
    update: L.update, over: L.over,
    under(c) { L.under(c); for (let q = 1; q < 4; q++) { const [x, y, r] = g.tall ? [(q - 2) * g.hw * .62, g.hh * .74, g.hw * .24] : [g.hw * .76, (q - 2) * g.hh * .62, g.hh * .25], f = ease.back(clamp((g.t - (t0[q] ?? 1e9)) * 2.5)); slot(c, x, y, r, q); beads(c, x, y, r * .7, 7, 5, '#7f8af2'); if (f > 0) tiny(c, x, y, r * .7 * f, 7, q, { w: 6 }); } },
    hint() { const q = [2, 3, 1].find(q => !got.has(q)); return L.busy || !q ? [] : [{ from: L.N[0], to: L.N[q] }]; },
  };
};

// ── 2. any number of dots. The table on the side is where the pattern shows
const any = g => {
  const ROWS = [5, 6, 7, 8, 9, 10, 11, 12], S = g.newStage({ move: false, link: true, unlink: false }), got = {}, late = {}, full = n => jumps(n).every(k => got[n + '/' + k]), kept = () => ROWS.filter(n => whole(n) && full(n));
  const T = () => { const c = g.tall ? Math.min(g.hw * 2 / 6.3, g.hh * .98 / 8) : Math.min(g.hh * 2 / 8.2, g.hw * .92 / 6); return g.tall ? { c, x: -c * 3, y: g.hh - c * 8 } : { c, x: g.hw * .98 - c * 6, y: -c * 4 }; };
  const place = () => { const t = T(); return g.tall ? { x: 0, y: (t.y - g.hh) / 2 - 4, R: Math.min(g.hw * .72, (t.y + g.hh) / 2 - 44) } : { x: (t.x - g.hw) / 2, y: 0, R: Math.min(g.hh * .8, (t.x + g.hw) / 2 - 40) }; };
  const names = ROWS.map((n, i) => { const at = () => { const t = T(); return { x: t.x + t.c * .5, y: t.y + t.c * (i + .5) }; }, p = at(); return S.node({ ...p, spot: at, sx: p.x, sy: p.y, label: n, r: T().c * .36, color: '#c9d0ff', seed: n, shape: 'dot', glyph: n, face: false, fixed: true, note: i }); });
  const L = loom(g, S, { place, ended(k, runs) {
    const n = L.n, q = Math.min(k, n - k); if (q > 1 && !got[n + '/' + q]) { got[n + '/' + q] = true; late[n + '/' + q] = g.t; }
    if (full(n) && whole(n) && !late[n]) { late[n] = g.t; const b = names[ROWS.indexOf(n)]; b.color = '#ffd400'; b.shape = 'flower'; S.hop(b); g.sound.chord([0, 2, 4], .08); if (kept().length === 3) return g.win({ say: 'five, seven and eleven. no star can break them.' }); return g.say(`${NUMBER[n]} holds together, however far you jump.`); }
    if (!g.scene.won) g.say(q === 1 ? 'only the ring.' : runs.length > 1 ? `${NUMBER[runs.length]} pieces.` : full(n) ? `${NUMBER[n]} is done. some of its stars broke.` : 'in one piece.');
  } });
  const choose = n => { if (n !== L.n) { L.ring(n); g.sound.pop(n - 5); } }, row = p => { const t = T(), i = Math.floor((p.y - t.y) / t.c); return p.x > t.x - 8 && p.x < t.x + t.c * 6 && i >= 0 && i < 8 ? ROWS[i] : 0; }; L.ring(6); g.say('now with any number of dots.');
  S.on.tap = n => { if (n.label) { S.sel = null; choose(n.label); } };
  return {
    update: L.update, over: L.over, both: true, // nothing is remembered between two touches
    down(p) { const n = row(p); if (n) { S.sel = null; choose(n); return true; } },
    under(c) {
      L.under(c, 8); const t = T(); ROWS.forEach((n, i) => {
        const y = t.y + t.c * (i + .5); if (n === L.n) { c.fillStyle = '#5a67f5'; c.beginPath(); c.roundRect(t.x - 6, y - t.c * .48, t.c * (jumps(n).length + 1) + 12, t.c * .96, t.c * .4); c.fill(); }
        jumps(n).forEach((k, j) => { const x = t.x + t.c * (j + 1.5), f = ease.back(clamp((g.t - (late[n + '/' + k] ?? 1e9)) * 2.5)); if (f > 0) tiny(c, x, y, t.c * .37 * f, n, k, { w: 3 }); else beads(c, x, y, t.c * .3, n, 2.8, '#97a1ff'); });
      });
    },
    hint() { const n = [7, 5, 11].find(n => !full(n)); if (!n || L.busy) return []; if (L.n !== n) return [{ from: names[ROWS.indexOf(n)] }]; const k = jumps(n).find(k => !got[n + '/' + k]); return [{ from: L.N[0], to: L.N[k] }]; },
  };
};

// ── 3. the pieces of a star come apart, and lie down in rows
const apart = g => {
  const S = g.newStage({ move: false, link: true, unlink: false }), made = new Map(), st = { mode: 'sew', hold: null, out: 0 };
  const place = () => g.tall ? { x: 0, y: -g.hh * .5, R: Math.min(g.hw * .72, g.hh * .4) } : { x: -g.hw * .48, y: 0, R: Math.min(g.hh * .78, g.hw * .42) };
  const box = () => { const c = g.tall ? Math.min(g.hw * 1.8 / 6, (g.hh * .98 - 118) / 6, 80) : Math.min(g.hw * .9 / 6, (g.hh * 2 - 130) / 6, 80); return g.tall ? { c, x: 0, y: (g.hh * .98 - 118) / 2 + 10 } : { c, x: g.hw * .5, y: -56 }; }; // where the rows lie down
  const cell = (rows, long, i, j) => () => { const b = box(); return { x: b.x + (j - (long - 1) / 2) * b.c, y: b.y + (i - (rows - 1) / 2) * b.c }; }, slots = widths(12), strip = i => g.tall ? { x: (i - 1.5) * g.hw * .46, y: g.hh - 50 } : { x: g.hw * .5 + (i - 1.5) * 118, y: g.hh - 56 };
  const L = loom(g, S, { place, begun() { st.mode = 'sew'; }, ended(k, runs) { if (runs.length < 2) { L.N.forEach(n => { n.mood = 'calm'; }); return g.say(gcd(k, 12) === 1 && k !== 1 && k !== 11 ? 'one single thread. nothing to pull apart.' : 'only the ring. jump further.'); } st.mode = 'pull'; st.out = 0; if (!g.scene.won) g.say(`${NUMBER[runs.length]} pieces. pull one out.`); } });
  L.ring(12); g.say('twelve dots.');
  const near = p => L.runs.filter(r => !r.rows).map(r => ({ r, d: Math.min(...r.P.map((a, i) => toSegment(p, L.N[a], L.N[r.P[(i + 1) % r.P.length]]).d)) })).sort((a, b) => a.d - b.d)[0];
  function lay(r) { // one piece becomes one row, and the others follow
    const rows = L.runs.length, i = st.out++; r.rows = true; st.mode = 'rows'; r.P.forEach((d, j) => { L.send(L.N[d], cell(rows, r.P.length, i, j)); g.after(j * .05, () => g.sound.note(i * 2 + j, .18)); }); g.sound.whoosh(.2);
    const next = L.runs.find(q => !q.rows), at = L.runs; g.after(next ? .42 : .9, () => { if (L.runs !== at) return; next ? lay(next) : full(rows, r.P.length); });
  }
  function full(rows, long) {
    const key = long, fresh = !made.has(key); if (fresh) made.set(key, g.t); g.sound.chord([0, 2, 4, 7], .07); L.N.forEach(n => { n.mood = 'happy'; S.hop(n, 200); }); const line = `${NUMBER[rows]} rows of ${NUMBER[long]}`, back = () => { L.clear(); L.N.forEach(L.home); g.after(.7, () => { st.mode = 'sew'; }); }; // once everybody is home
    if (fresh && made.size === 3) { g.win({ say: 'every piece is as long as the others.', words: ['divisor'] }); g.after(3, back); return; } if (!g.scene.won) g.say(fresh ? made.size === 1 ? `${line}. which other rows can twelve make?` : `${line}.` : `${line}, again.`); g.after(2, back);
  }
  return {
    update: L.update, over: L.over,
    down(p) { if (st.mode === 'sew') return; if (st.mode === 'pull') { const q = near(p); if (q && q.d < 46) { st.hold = { r: q.r, p, x: 0, y: 0 }; q.r.P.forEach(d => S.boop(L.N[d], .7)); g.sound.pluck(3); } } return true; },
    move(p) { const H = st.hold; if (!H) return st.mode !== 'sew'; H.x = p.x - H.p.x; H.y = p.y - H.p.y; for (const d of H.r.P) { const n = L.N[d]; n.hx = n.sx + H.x; n.hy = n.sy + H.y; } return true; },
    up() { const H = st.hold; st.hold = null; if (!H) return st.mode !== 'sew'; lay(H.r); return true; }, // a tap is enough, too
    lost() { const H = st.hold; st.hold = null; for (const d of H?.r.P ?? []) { const n = L.N[d]; n.hx = n.sx; n.hy = n.sy; } return st.mode !== 'sew'; }, // it springs back into the star
    under(c) {
      const b = box(); c.strokeStyle = '#6975f0'; c.lineWidth = 4; c.setLineDash([3, 13]); c.lineCap = 'round'; c.beginPath(); c.roundRect(b.x - b.c * 3.05, b.y - b.c * 3.05, b.c * 6.1, b.c * 6.1, 40); c.stroke(); c.setLineDash([]);
      slots.forEach((long, i) => { const { x, y } = strip(i), rows = 12 / long, f = ease.back(clamp((g.t - (made.get(long) ?? 1e9)) * 2.5)); slot(c, x, y, 46, i + 2); for (let a = 0; a < rows; a++) for (let j = 0; j < long; j++) { if (f <= 0) continue; c.fillStyle = THREAD[a % 6]; c.beginPath(); c.arc(x + (j - (long - 1) / 2) * 11.5, y + (a - (rows - 1) / 2) * 11.5, 4.6 * f, 0, TAU); c.fill(); } if (f <= 0) text(c, '?', x, y + 2, 34, { color: '#7f8af2', weight: 800 }); }); L.under(c, 9);
    },
    hint() { if (L.busy || st.mode === 'rows') return []; if (st.mode === 'pull') { const r = L.runs[0], a = L.N[r.P[0]], b = box(); return [{ from: a, to: { x: b.x, y: b.y } }]; } const long = [4, 3, 6, 2].find(k => !made.has(k)) ?? 4; return [{ from: L.N[0], to: L.N[12 / long] }]; },
  };
};

// ── the world
const spin = t => t * .05;
export default {
  pal, scale: [0, 2, 4, 7, 9, 11], root: 50,
  backdrop(c, F, t) { const R = Math.max(F.w, F.h) * .42; c.save(); c.lineJoin = 'round'; for (const [x, y, r, n, k, q, s] of [[.12, .2, .8, 7, 3, 60, 1], [.9, .85, 1, 5, 2, 80, -1], [.85, .05, .45, 9, 4, 34, 1]]) { const P = new Path2D(); threads(n, k)[0].forEach((i, m) => { const p = round(i, n, R * r, F.x + F.w * x, F.y + F.h * y, spin(t) * .3 * s); m ? P.lineTo(p.x, p.y) : P.moveTo(p.x, p.y); }); P.closePath(); c.strokeStyle = pal.shade[0]; c.lineWidth = q; c.stroke(P); } c.restore(); },
  face(c, t) { tiny(c, 0, 0, 76, 7, 3, { w: 12, turn: spin(t) }); print(c, blob(0, 0, 27, { seed: 3 }), { fill: '#ff5fa2', lw: 5 }); eye(c, 0, -2, 17, { x: Math.sin(t * .7), y: Math.cos(t * .9) }, t % 4.1 < .13 ? 1 : 0); },
  signs: [ // what each room looks like from outside, inside a circle of about 100
    (c, t) => tiny(c, 0, 0, 74, 7, 2, { w: 11, turn: spin(t) }),
    (c, t) => { const n = 5 + Math.floor(t / 1.2) % 8, k = jumps(n).at(-1); tiny(c, 0, 0, 74, n, k, { w: 9 }); },
    (c, t) => { const f = clamp(Math.sin(t) * 1.5) * 26; for (let j = 0; j < 3; j++) { const a = -TAU / 4 + j * TAU / 3 + .3; tiny(c, Math.cos(a) * f, Math.sin(a) * f, 62, 12, 3, { w: 8, turn: j / 12, colors: ['#0000'] }); const P = new Path2D(); for (let i = 0; i < 4; i++) { const p = round(j + i * 3, 12, 62, Math.cos(a) * f, Math.sin(a) * f); i ? P.lineTo(p.x, p.y) : P.moveTo(p.x, p.y); } P.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 17; c.stroke(P); c.strokeStyle = THREAD[j]; c.lineWidth = 8; c.stroke(P); } },
  ],
  words: [
    { id: 'star', say: 'a ring of dots, and always the same jump.', ground: '#ffd400', mini(c, t) { const k = 2 + Math.floor(t / 2.4) % 3; tiny(c, 0, 0, 66, 9, k, { w: 9, turn: spin(t), colors: ['#3b49df', '#ff5fa2', '#00b8a9'] }); } },
    { id: 'divisor', say: 'a number that shares another one out fairly.', ground: '#ff9a3d', mini(c, t) { const w = [2, 3, 4, 6][Math.floor(t / 1.6) % 4], f = clamp(t % 1.6 * 3), was = [6, 2, 3, 4][Math.floor(t / 1.6) % 4], at = (i, w) => { const h = 12 / w; return { x: (i % w - (w - 1) / 2) * 21, y: (Math.floor(i / w) - (h - 1) / 2) * 21 }; }; for (let i = 0; i < 12; i++) { const a = at(i, was), b = at(i, w), q = ease.inOut(f); critter(c, { x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), r: 8.6, color: ['#3b49df', '#ff5fa2', '#ffd400', '#00b8a9', '#ff5136', '#b79cff'][Math.floor(i / w)], seed: i, shape: 'dot' }, t); } } },
  ],
  rooms: [seven, any, apart],
};
