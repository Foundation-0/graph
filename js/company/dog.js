// The dog. It fetches sticks, and lines look very much like sticks. So it finds out which ones a net can do without, and how many.
import { clamp, lerp } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { PETS } from '../pets.js';
import { adj } from '../graph.js';
import { fetch, loop, pull, spare } from './maths.js';
import { Beast, NUMBER, centre, lay, puff } from './field.js';

const pal = { ground: '#ff9f68', shade: ['#ffae7e', '#f78f55', '#ffbb92'], hues: ['#ffd400', '#3fa7d6', '#57bf6d', '#ff5136', '#fffdf6'] }, WOOD = '#8a5230', LEASH = '#e0304f';
export const ONE = { n: 7, wish: 6, pos: [[-.85, -.1], [-.42, -.75], [-.32, .62], [0, -.05], [.45, -.7], [.48, .6], [.82, -.05]], edges: [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [1, 4], [3, 4], [3, 5], [2, 5], [4, 6], [5, 6]] };
export const TWO = { n: 10, home: 0, long: 6, bones: [7, 8, 9], pos: [[-.94, 0], [-.55, 0], [-.2, -.62], [.25, -.55], [.45, .05], [.12, .6], [-.3, .6], [.66, -.85], [.92, .1], [-.66, .82]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [3, 7], [4, 8], [6, 9]] };
export const THREE = { n: 8, pos: [[-.85, -.5], [-.36, -.82], [.18, -.5], [.8, -.72], [-.75, .55], [-.22, .12], [.3, .7], [.86, .28]], edges: [[0, 1], [1, 2], [2, 3], [3, 7], [7, 6], [6, 5], [5, 4]], want: [[5, 0], [5, 1], [5, 2], [5, 4], [2, 3], [2, 7], [5, 6]] };
const peg = (c, n, hot) => { print(c, blob(n.x, n.y, n.r * .62, { seed: n.seed, n: 14 }), { fill: hot ? '#ffd400' : '#fff0cf', lw: 4.5, off: 3 }); c.strokeStyle = '#c98552'; c.lineWidth = 2.5; c.stroke(blob(n.x, n.y, n.r * .3, { seed: n.seed + 1, n: 10 })); return true; };
const stick = (c, x, y, a, L = 62) => { const d = { x: Math.cos(a) * L / 2, y: Math.sin(a) * L / 2 }; rope(c, [{ x: x - d.x, y: y - d.y }, { x, y }, { x: x + d.x, y: y + d.y }], { color: WOOD, w: 11 }); }, bone = (c, x, y, k = 1) => { c.save(); c.translate(x, y); c.rotate(-.5); c.scale(k, k); const P = new Path2D('M-16-5Q-18-15-26-11Q-32-5-25 0Q-32 5-26 11Q-18 15-16 5H16Q18 15 26 11Q32 5 25 0Q32-5 26-11Q18-15 16-5Z'); c.lineJoin = 'round'; print(c, P, { fill: '#fffdf6', lw: 4, off: 2 }); c.restore(); };
const pair = ([a, b]) => a < b ? `${a},${b}` : `${b},${a}`;

// ── 1. it wants six sticks, and gets five. Whichever it takes
const sticks = g => {
  const S = g.newStage({ move: false }), N = lay(g, S, ONE, { edge: () => ({ color: WOOD, w: 11 }) }), all = [...S.edges], st = { gone: new Set(), got: [], full: 0, n: 0, x: 0, y: 0, face: 1, run: false, carry: null, jobs: 0 }; S.on.drawNode = (c, n) => peg(c, n);
  const home = () => ({ x: 0, y: g.hh - 40 }), heap = k => ({ x: (k - 2.5) * (g.tall ? 52 : 62), y: g.hh - 4 }), hide = e => Object.assign(e, { alpha: .35, dash: [2, 16], w: 5, color: PAPER }), back = e => Object.assign(e, { alpha: undefined, dash: undefined, w: 11, color: WOOD }); Object.assign(st, home());
  let chain = Promise.resolve(); const to = (p, v = 900) => { st.face = p.x >= st.x ? 1 : -1; st.run = true; return g.tween(st, { x: p.x, y: p.y }, clamp(Math.hypot(p.x - st.x, p.y - st.y) / v, .08, .5)).then(() => { st.run = false; }); };
  const get = e => { st.jobs++; chain = chain.then(async () => { const p = S.at(e, .5); await to(p); if (!st.gone.has(e.i)) { st.jobs--; return; } st.carry = e.i; await to(home()); st.carry = null; if (st.gone.has(e.i)) { st.got.push(e.i); g.sound.step(st.got.length); } st.jobs--; }); };
  S.on.tapEdge = e => {
    if (g.scene.won) return; if (st.gone.has(e.i)) { st.gone.delete(e.i); st.got = st.got.filter(i => i !== e.i); back(e); S.pluck(e, 1.2); g.sound.pop(2); return g.say('back again. and now another one?'); }
    st.n++; if (!spare(ONE, st.gone).includes(e.i)) { S.pluck(e, 1.6); S.shake(e.a); S.shake(e.b); g.sound.no(); return g.say(st.gone.size === 5 ? 'five, and nothing else can go. tap a gap to put one back.' : 'not that one. without it they fall apart.'); }
    st.gone.add(e.i); hide(e); g.sound.snip(); get(e); const k = st.gone.size, left = spare(ONE, st.gone).length; if (!left) { st.full++; g.say(st.full < 2 ? 'five sticks, and every other one is needed. try other ones?' : 'five again. whichever it takes.'); } else g.say(`${NUMBER[k]}. everything still hangs together.`);
  };
  g.say('the dog wants six sticks. but everything has to hang together.');
  return {
    over(c, t) { for (let k = 0; k < ONE.wish; k++) { const p = heap(k); c.save(); c.globalAlpha = .5; c.strokeStyle = INK; c.lineWidth = 2.5; c.setLineDash([4, 6]); const R = new Path2D(); R.roundRect(p.x - 20, p.y - 8, 40, 16, 8); c.stroke(R); c.restore(); } st.got.forEach((_, k) => { const p = heap(k); stick(c, p.x, p.y, -.08, 38); }); const y = st.y - 24; c.save(); c.translate(st.x, y); PETS.dog(c, 36, t, { face: st.face, mood: st.full && !st.jobs ? 'sad' : 'happy', walking: st.run }); c.restore(); if (st.carry !== null) stick(c, st.x + st.face * 20, y + 12, .15, 50); },
    hint() { if (S.locked) return []; if (st.full > 1) return [{ from: g.unit(centre('b-nope')) }]; const L = spare(ONE, st.gone); return [{ from: () => S.at(all[L[0] ?? [...st.gone][0]], .5) }]; },
    nope: { truth: true, after: { say: 'seven dots need six lines. the other five are to spare.', words: ['spare'] }, async proof() {
      await chain; st.gone.clear(); st.got = []; all.forEach(hide); const A = adj(ONE), on = new Set([0]); st.lit = on; S.on.drawNode = (c, n) => peg(c, n, on.has(n.i)); S.boop(N[0]); g.sound.note(0, .3); await g.wait(.5);
      for (let was = 0; on.size > was && on.size < ONE.n;) { was = on.size; for (const v of [...on]) { const e = A[v].find(e => !on.has(e.to)); if (!e) continue; on.add(e.to); back(all[e.i]); S.pluck(all[e.i]); S.boop(N[e.to]); puff(S, N[e.to].x, N[e.to].y - 24, `${on.size - 1}`); g.sound.note(on.size, .3); await g.wait(.5); break; } } // one more each time, and no more once nobody is left who can be reached
      for (const e of all) if (e.alpha) { st.got.push(e.i); g.sound.pop(st.got.length); await g.wait(.16); }
    } }, count: () => ({ n: st.n, par: 11, of: 'stick' }), st,
  };
};

// ── 2. on a leash. Where there is a ring, one can come back to the same place and still not be back
const leash = g => {
  const S = g.newStage({ move: false }), N = lay(g, S, TWO, { edge: () => ({ color: '#fff0cf', w: 9 }) }), D = new Beast(S, 'dog', N[TWO.home], { r: 32, speed: 620 }), st = { leash: [], laid: [], bones: new Set(TWO.bones), n: 0, hold: false }; S.on.drawNode = (c, n) => peg(c, n, n !== D.goal && S.linked(D.goal, n));
  const walked = () => { let v = TWO.home; return [v, ...st.leash.map(i => v = TWO.edges[i][0] === v ? TWO.edges[i][1] : TWO.edges[i][0])]; };
  const step = n => {
    if (g.scene.won || n === D.goal) return false; const from = D.goal, e = S.between(from, n)[0]; if (!e) return false; const M = pull(st.leash, e.i); if (M.length > TWO.long) { S.shake(from); g.sound.no(); D.hop = .4; g.say(walked().length > 6 && st.leash.length === 6 && [5, 6].includes(from.i) ? 'it went round the tree. only the same way back frees the leash.' : 'the leash ends here.'); return false; }
    st.leash = M; st.n++; D.go([from, n], { lines: [e], step() { st.laid = pull(st.laid, e.i); g.sound.step(st.laid.length); if (st.bones.delete(n.i)) { g.sound.pop(5 - st.bones.size); g.sparks(n.x, n.y, 10, [PAPER, '#ffd400']); D.hop = .5; g.say(st.bones.size ? `${NUMBER[st.bones.size]} more.` : 'that was the last one. and now home.'); } if (D.busy) return; if (n.i === TWO.home && !st.bones.size) { D.mood = 'happy'; g.win({ say: 'there and back, along every line twice. so the leash is free.', words: ['leash'] }); } } }); return true;
  };
  S.on.tap = n => { if (!step(n) && n !== D.goal && !S.linked(D.goal, n)) { S.shake(n); g.say('one line at a time, please.'); } };
  g.say('three bones. fetch them, and come home with the whole leash.');
  const mid = () => ({ x: (N[2].x + N[3].x + N[4].x + N[5].x + N[6].x + N[1].x) / 6, y: (N[2].y + N[3].y + N[4].y + N[5].y + N[6].y + N[1].y) / 6 });
  return {
    move(p) { if (!S.press?.moved) return; const n = S.hitNode(p, 1.3); if (n && n !== st.last && n !== D.goal) { st.last = n; if (step(n)) S.press.walked = true; } else if (!n) st.last = null; }, update(dt) { D.update(dt); },
    under(c, t) { const m = mid(), w = Math.sin(t) * 2; print(c, new Path2D(`M${m.x - 11} ${m.y + 48}V${m.y}H${m.x + 11}V${m.y + 48}Z`), { fill: WOOD, lw: 4, off: 3 }); print(c, blob(m.x + w, m.y - 22, 46, { shape: 'flower', seed: 5, n: 30 }), { fill: '#57bf6d', lw: 4, off: 4 }); },
    over(c, t) {
      const pts = [], L = D.leg, back = L && st.laid.at(-1) === L.e.i, keep = back ? st.laid.slice(0, -1) : st.laid; let v = TWO.home; pts.push(N[v]); for (const i of keep) { const e = S.edges[i], P = S.pts(e); if (e.a.i !== v) P.reverse(); pts.push(...P.slice(1)); v = e.a.i === v ? e.b.i : e.a.i; }
      if (L) { const P = S.pts(L.e); if (L.e.a.i !== v) P.reverse(); const f = back ? 1 - L.f : L.f; for (let k = 1; k <= 12 && k / 12 <= f; k++) pts.push(P[k]); } const O = pts.map(p => ({ x: p.x, y: p.y - 10 })); O.push({ x: D.x, y: D.y - 18 }); rope(c, O, { color: LEASH, w: 6 });
      const h = N[TWO.home]; print(c, blob(h.x, h.y - 12, 17, { seed: 3, n: 14 }), { fill: LEASH, lw: 4, off: 2 }); text(c, `${TWO.long - st.leash.length}`, h.x, h.y - 11, 25, { color: PAPER, weight: 800 }); for (const i of st.bones) bone(c, N[i].x, N[i].y - 4 + Math.sin(t * 2 + i) * 2); D.draw(c, t); },
    hint() { if (D.busy) return []; const f = fetch(TWO, D.at.i, st.leash, [...st.bones], TWO.long, TWO.home); return f ? [{ from: N[f.to] }] : []; }, count: () => ({ n: st.n, par: 16, of: 'step' }), st, D,
  };
};

// ── 3. one stick thrown, one stick fetched. In between there is a loop
const swap = g => {
  const S = g.newStage({ move: false, link: true, unlink: false }), N = lay(g, S, THREE, { edge: () => ({ color: WOOD, w: 11 }) }), want = new Set(THREE.want.map(pair)), D = new Beast(S, 'dog', N[5], { r: 32, speed: 560 }), st = { loop: null, n: 0, late: null }; S.on.drawNode = (c, n) => peg(c, n, S.sel === n);
  const key = e => pair([e.a.i, e.b.i]), net = () => ({ n: THREE.n, edges: S.edges.map(e => [e.a.i, e.b.i]) }), chase = () => { if (!st.loop || g.scene.won) return; D.go(st.loop.dots, { lines: st.loop.lines, step: () => g.sound.tick(), end: chase }); };
  S.on.link = () => { if (!st.loop) return true; g.say('first it takes one out of the loop. tap a yellow line.'); return false; };
  S.on.linked = e => {
    const G = net(), k = S.edges.indexOf(e), T = { n: G.n, edges: G.edges.filter((_, i) => i !== k) }, rest = S.edges.filter(x => x !== e), L = loop(T, e.a.i, e.b.i).map(i => rest[i]), dots = [e.a]; for (const x of [...L].reverse()) dots.push(S.other(x, dots.at(-1))); const ok = dots.at(-1) === e.b, way = ok ? [...L].reverse() : L; if (!ok) { dots.length = 1; for (const x of L) dots.push(S.other(x, dots.at(-1))); }
    st.loop = { dots: [...dots, e.a], lines: [...way, e], all: new Set([...L, e]) }; st.n++; for (const x of st.loop.all) Object.assign(x, { color: '#ffd400', w: 11 }); D.halt(); D.at = e.a; D.mood = 'happy'; D.hop = .5; chase(); g.say(`one line more, and there is a loop of ${NUMBER[st.loop.all.size]}. which one may it take?`);
  };
  S.on.tapEdge = e => {
    if (g.scene.won || S.locked) return; if (!st.loop) { S.shake(e.a); S.shake(e.b); return g.say('without that one it falls apart. throw one first: draw a line.'); } if (!st.loop.all.has(e)) { S.shake(e.a); S.shake(e.b); g.sound.no(); return g.say('that one is not in the loop. without it, somebody falls off.'); }
    for (const x of st.loop.all) x.color = WOOD; const p = S.at(e, .5); st.loop = null; S.snap(e); D.halt(); D.at = e.a; D.mood = 'calm'; st.carry = 1; g.after(.9, () => { st.carry = 0; }); g.sparks(p.x, p.y, 6, [WOOD]); const left = S.edges.filter(x => !want.has(key(x))).length; if (!left) { S.locked = true; D.mood = 'happy'; return g.win({ say: 'one in, one out of the loop. it was a tree every time.', words: ['exchange'] }); } g.say(`a tree again. ${NUMBER[left]} ${left === 1 ? 'line is' : 'lines are'} somewhere else.`);
  };
  g.say('turn the tree into its shadow. draw a line that belongs there.');
  return {
    under(c) { for (const [a, b] of THREE.want) rope(c, [N[a], N[b]].map(p => ({ x: p.x + 7, y: p.y + 10 })), { color: '#c95f2c', w: 17, edge: 0 }); }, update(dt) { D.update(dt); }, over(c, t) { D.draw(c, t); if (st.carry) stick(c, D.x + D.face * 18, D.y - 14, .15, 50); },
    hint() { if (S.locked) return []; if (st.loop) { const e = [...st.loop.all].find(e => !want.has(key(e))); return e ? [{ from: () => S.at(e, .5) }] : []; } const have = new Set(S.edges.map(key)), w = THREE.want.find(q => !have.has(pair(q))); return w ? [{ from: N[w[0]], to: N[w[1]] }] : []; }, count: () => ({ n: st.n, par: 4, of: 'throw' }), st, D,
  };
};

export default {
  pal, root: 47, bells: 1, pet: PETS.dog, thanks: 'you know it now: it takes what is to spare, and nothing else.',
  face(c, t) { c.fillStyle = pal.ground; c.fillRect(-120, -120, 240, 240); c.save(); c.translate(0, 4); PETS.dog(c, 64, t, {}); c.restore(); },
  words: [
    { id: 'spare', say: 'lines one can do without. however one picks, equally many.', ground: '#ffd400', mini(c, t) { const P = [[-44, -30], [40, -36], [48, 32], [-38, 34]].map(([x, y]) => ({ x, y })), k = Math.floor(t) % 5, L = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]]; L.forEach(([a, b], i) => { if (i === k || i === (k + 2) % 5) return; rope(c, [P[a], P[b]], { color: WOOD, w: 9 }); }); for (const p of P) print(c, blob(p.x, p.y, 12, { n: 12 }), { fill: '#fff0cf', lw: 3.5, off: 0 }); } },
    { id: 'leash', say: 'only the same way back frees it. a detour round a tree does not.', ground: '#ff9ec7', mini(c, t) { const f = clamp(Math.sin(t) * .9 + .5), a = -Math.PI + f * Math.PI * 1.7, P = [{ x: -62, y: 34 }]; for (let q = -Math.PI; q <= a; q += .15) P.push({ x: Math.cos(q) * 34, y: Math.sin(q) * 34 }); print(c, blob(0, 0, 17, { shape: 'flower', n: 24 }), { fill: '#57bf6d', lw: 4, off: 2 }); rope(c, P, { color: LEASH, w: 6 }); const e = P.at(-1); c.save(); c.translate(e.x, e.y - 6); PETS.dog(c, 17, t, { walking: true }); c.restore(); } },
    { id: 'exchange', say: 'one line in, one of the loop out. a tree stays a tree.', ground: '#a5f0c5', mini(c, t) { const P = [[-44, 30], [-30, -34], [34, -34], [48, 28]].map(([x, y]) => ({ x, y })), k = Math.floor(t * .9) % 4; for (let i = 0; i < 4; i++) if (i !== k) rope(c, [P[i], P[(i + 1) % 4]], { color: WOOD, w: 9 }); for (const p of P) print(c, blob(p.x, p.y, 12, { n: 12 }), { fill: '#fff0cf', lw: 3.5, off: 0 }); } },
  ],
  rooms: [sticks, leash, swap],
};
