// The theorem. Draw any graph you like, however cruel: out of the dark, all of it can be lit. (Klaus Sutner, 1989)
// Why: only a quiet set could forbid it, a set that every touch meets evenly. Look at one from inside: each member meets itself, so it holds an odd number
// of the others. Dots with an odd number of lines come in pairs (the hands knew that). So the set is even, and going from none of it to all of it is allowed.
import { blob, text } from '../ink.js';
import { TAU, dist, ease, hash } from '../util.js';
import * as G from '../graph.js';
import * as M from './lamps-maths.js';
import { BONE, BRASS, COAL, LAPIS, SMOKE, burst, gaze, gouge, hatch, teeth } from './cut.js';
import { house, seat, sheet, swarm, watchman } from './lamps-oil.js';

const STARS = [[-.1, -.77], [.52, -.58], [.79, .06], [.44, .63], [-.17, .78], [-.7, .47], [-.8, -.17], [-.52, -.62], [.1, .04]], LINES = [[7, 0], [0, 8], [8, 2], [8, 5], [1, 2]], NIGHT = '#1c2f8f', MOST = 12;
const many = x => String(x).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

export const sky = g => {
  const S = g.newStage({ link: true, birth: true, r: 28 }), D = () => g.tall ? { R: g.hw - 14, x: 0, y: -g.hh + g.hw - 6 } : (R => ({ R, x: Math.max(R + 16 - g.hw, -170), y: 0 }))(Math.min(g.hh - 12, g.hw - 130)), spot = () => g.tall ? { x: -g.hw * .5, y: g.hh * .69, r: 60 } : { x: Math.min(g.hw - 90, D().x + D().R + 170), y: g.hh * .5, r: 58 };
  STARS.forEach(([u, v], i) => S.node({ ...seat(() => { const d = D(); return { x: d.x + u * d.R, y: d.y + v * d.R }; }), seed: i + 3 })); LINES.forEach(([a, b]) => S.edge(S.nodes[a], S.nodes[b]));
  const man = S.node({ ...seat(() => { const p = spot(); return { x: p.x, y: p.y + 10 }; }), r: 66, man: true, note: 3 }), st = { n: 0, seen: new Set(), busy: false, fresh: false, tip: null, f: 0, big: 0, tag: 0, Q: null, mood: 'calm', hinted: 0 };
  const H = house(g, S, { only: n => !n.man, face: (c, n) => { if (!n.man) return false; const p = spot(); watchman(c, g, p.x, p.y, p.r, g.t, { to: st.tip, f: st.f, face: g.tall ? 1 : -1, mood: st.mood }); return true; }, onTouch() { if (!st.busy && H.now() === H.all) lit(true); } });
  const flies = swarm(g, 6, () => H.N.filter(n => n.show), 3), name = () => H.N.length + '|' + H.G.edges.map(([a, b]) => Math.min(a, b) + '-' + Math.max(a, b)).sort().join();
  g.say('nine stars. draw any lines you like between them.'); g.ghost([{ from: S.nodes[6], to: S.nodes[5] }]);
  const changed = () => { H.wire(); H.K = 0n; H.settle(); st.fresh = true; if (!st.hinted++) g.after(.9, () => { if (!st.busy && !st.n) g.say('now make him light it. he says he can light anything.'); }); };
  S.on.link = (a, b) => !(a.man || b.man); S.on.linked = S.on.change = changed; const room = (n, p) => !n.man && H.N.length < MOST && dist(p, D()) < D().R * .88 && S.nodes.every(q => dist(p, q) > 80); S.on.birth = (n, p) => { const ok = room(n, p); if (!ok) g.sound.no(); return ok; }; S.on.born = n => { const d = D(), u = (n.x - d.x) / d.R, v = (n.y - d.y) / d.R; Object.assign(n, { r: 28, seed: S.nodes.length + 2 }, seat(() => { const d = D(); return { x: d.x + u * d.R, y: d.y + v * d.R }; })); };
  const tap = S.on.tap; S.on.keyTap = n => { st.keyed = g.t; if (n.man) S.sel = null; }; S.on.tap = n => { if (S.sel === n && !n.man && st.keyed === g.t) return; S.sel = null; // by keyboard, the first Enter takes hold of a star and the second one lights it
    if (n.man) go(); else if (!st.busy) tap(n); };
  // He looks at the sky, does his sums in a base with two numbers, and reaches up.
  const go = async () => {
    if (st.busy || g.layer) return; st.busy = S.locked = true; g.ghost(null); st.mood = 'wow'; if (H.K) { H.wipe(); g.sound.whoosh(.3); await g.wait(.5); } S.shake(man); g.sound.pop(2); await g.wait(.35); st.mood = 'happy';
    let at = { x: man.x, y: man.y }; const keys = [], left = H.todo(); while (left.length) { left.sort((a, b) => dist(a, at) - dist(b, at)); at = left.shift(); keys.push(at); }
    for (const n of keys) { if (!st.tip) st.tip = { x: n.x, y: n.y }; else g.tween(st.tip, { x: n.x, y: n.y }, .16, ease.inOut); await g.tween(st, { f: 1 }, .17, ease.out); H.touch(n, { quiet: true, gap: .08 }); await g.wait(Math.max(.12, .34 - keys.length * .02)); } await g.wait(.25); g.tween(st, { f: 0 }, .4).then(() => { st.tip = null; }); lit(false, keys.length);
  };
  const lit = async (alone, k = H.turned()) => {
    st.busy = S.locked = true; H.blaze(); g.sound.chord([0, 2, 4, 5, 7], .07); const id = name(), again = st.seen.has(id), n = H.N.length, all = H.G.edges.length === n * (n - 1) / 2; if (!again) { st.seen.add(id); st.n++; } st.fresh = false; await g.wait(1.1);
    if (st.n >= 3 && !st.why) { st.why = true; await why(); } else { g.say(again ? 'the same sky. change something.' : all ? 'everybody holds everybody. one key was enough.' : !H.G.edges.length ? 'no lines at all. that is only a lot of errands.' : alone ? 'you did it yourself. now a harder one.' : st.why ? 'and that one.' : st.n === 1 ? `${k} key${k === 1 ? '' : 's'}. draw one that he cannot light.` : `there are ${many(1n << BigInt(n * (n - 1) / 2))} such skies. try another.`); }
    st.busy = S.locked = false; st.mood = 'calm';
  };
  const inside = e => st.Q?.has(e.a) && st.Q.has(e.b), why = async () => {
    document.getElementById('b-nope').hidden = true; g.rush = true; g.say('every one of them. why?'); await g.wait(2); let Q = M.solve(H.R, H.all).quiet; H.wipe(); g.sound.whoosh(.4); await g.wait(.6);
    if (!Q.length) for (const [a, b] of G.pairs(H.N.length)) { const u = H.N[a], v = H.N[b]; if (S.linked(u, v)) continue; const R = H.R.slice(); R[a] ^= 1n << BigInt(b); R[b] ^= 1n << BigInt(a); if (!M.solve(R, H.all).quiet.length) continue; g.say('lend me one line.'); const e = S.edge(u, v); e.grow = 0; g.sound.pluck(5); await g.tween(e, { grow: 1 }, .5); H.wire(); Q = M.solve(H.R, H.all).quiet; await g.wait(.5); break; }
    const odd = x => new Set(H.set(x).map(n => M.weight(H.R[H.ix.get(n)] & x))).size, q = M.span(Q.slice(0, 8)).slice(1).sort((a, b) => odd(b) - odd(a) || M.weight(b) - M.weight(a)).find(x => M.weight(x) < 7) ?? Q[0];
    if (q) { st.Q = new Set(H.set(q)); g.say('only a quiet set could stop him. this is one.'); for (const n of st.Q) { g.tween(n, { eye: 1 }, .3, ease.back); S.boop(n); g.sound.note(st.Q.size, .2); await g.wait(.2); } await g.wait(1.9);
      g.say('in there, everybody holds an odd number of hands.'); S.edges.forEach(e => { if (!inside(e)) g.tween(Object.assign(e, { alpha: 1 }), { alpha: .22 }, .4); else { e.color = BRASS; S.pluck(e, 1); } }); await g.tween(st, { tag: 1 }, .5, ease.back); await g.wait(2.4);
      g.say('odd ones come in pairs. you shook hands on that once.'); { const L = [...st.Q]; for (let i = 0; i < L.length; i += 2) { for (const n of L.slice(i, i + 2)) { S.hop(n, 300); n.flare = 0; } g.sound.chord([i, i + 2], .02); await g.wait(.5); } } await g.wait(1.7);
      g.say(`so there are ${st.Q.size}. from none to all is an even step.`); await g.tween(st, { tag: 0 }, .3); S.edges.forEach(e => { e.color = undefined; g.tween(e, { alpha: 1 }, .3); }); await g.wait(1); for (const n of H.todo()) { H.touch(n, { quiet: true, gap: .06 }); await g.wait(.2); } H.blaze(); await g.wait(1.2); H.N.forEach(n => g.tween(n, { eye: 0 }, .4)); }
    g.rush = false; st.Q = null; g.win({ say: 'nobody can draw a graph that must stay dark.', words: ['sutner'] });
  };
  const draw = (c, t) => {
    const F = g.full, d = D(), p = spot(), R = d.R, far = Math.hypot(F.w, F.h); burst(c, d.x, d.y, R * 1.1, far * .9, 80, { color: SMOKE, w: 7, rough: .1, seed: 5 }); const B = blob(d.x, d.y, R, { n: 70, amp: .002 }); c.fillStyle = LAPIS; c.fill(B); c.save(); c.clip(B);
    c.fillStyle = NIGHT; c.beginPath(); c.arc(d.x + R * .62, d.y - R * .5, R * 1.05, 0, TAU); c.arc(d.x + R * .22, d.y - R * .2, R * .98, 0, TAU, true); c.fill('evenodd'); c.strokeStyle = NIGHT; c.lineWidth = 2.5; for (const q of [.3, .6]) { c.beginPath(); c.arc(d.x, d.y, R * q, 0, TAU); c.stroke(); } c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .1; c.moveTo(d.x + Math.cos(a) * R * .3, d.y + Math.sin(a) * R * .3); c.lineTo(d.x + Math.cos(a) * R, d.y + Math.sin(a) * R); } c.stroke();
    const W = new Path2D(); for (let i = 0; i < 90; i++) { const a = hash(i, 1) * TAU, r = Math.sqrt((hash(i, 2) + 1) / 2) * R * .92, x = d.x + Math.cos(a) * r, y = d.y + Math.sin(a) * r, s = (2.4 + 3.4 * Math.max(0, hash(i, 3)) ** 2) * (hash(i, Math.floor(t * 2)) > .86 ? 1.7 : 1); gouge(W, x - s, y, x + s, y, s * .4); gouge(W, x, y - s * 1.3, x, y + s * 1.3, s * .4); } c.fillStyle = '#a9b8f5'; c.fill(W); c.restore();
    teeth(c, d.x, d.y, R * .955, 108, -R * .028, { color: BONE }); c.strokeStyle = BONE; c.lineWidth = 6; c.stroke(B); c.lineWidth = 2.5; c.beginPath(); c.arc(d.x, d.y, R * .957, 0, TAU); c.stroke(); burst(c, d.x, d.y, R * 1.025, R * 1.075, 72, { color: BONE, w: 3.4, rough: .3, seed: 2 });
    const y = p.y + p.r * 1.5, H = new Path2D(), top = g.tall ? 14 : 22; H.moveTo(F.x, F.y + F.h); if (g.tall) { H.lineTo(F.x, y + 6); H.quadraticCurveTo(p.x, y - top, F.x + F.w * .7, y + 34); H.quadraticCurveTo(F.x + F.w * .86, y + 48, F.x + F.w, y + 30); } else { H.moveTo(p.x - 330, F.y + F.h); H.quadraticCurveTo(p.x - 90, y - 4, p.x, y - 2); H.quadraticCurveTo(p.x + 150, y, F.x + F.w, y + 56); } H.lineTo(F.x + F.w, F.y + F.h); H.closePath();
    c.fillStyle = COAL; c.fill(H); c.save(); c.clip(H); const X = new Path2D(); for (let j = 0; j < 7; j++) for (let i = 0; i < 46; i++) { const u = F.x + F.w * (i + .5 + hash(i, j) * .4) / 46, v = y + 6 + j * 30 + Math.abs(u - p.x) * .1; gouge(X, u, v + 13, u + 5 + hash(i, j, 2) * 5, v - 8, 3.4); } c.fillStyle = '#5b4a35'; c.fill(X); c.restore(); c.strokeStyle = BONE; c.lineWidth = 4; c.stroke(H);
    const m = g.tall ? { x: g.hw * .62, y: p.y - 76, r: 88 } : { x: p.x + 40, y: -g.hh * .58, r: 92 }, C = new Path2D(); C.arc(m.x, m.y, m.r, 0, TAU); burst(c, m.x, m.y, m.r * 1.12, m.r * 1.42, 34, { color: '#5b4a35', w: 4, seed: 8 }); c.fillStyle = BONE; c.fill(C); hatch(c, C, m.x, m.y, m.r, { rot: .9, gap: 11, w: 2.6, color: COAL, from: -.95, to: .3 }); c.save(); c.clip(C); c.fillStyle = COAL; c.beginPath(); c.arc(m.x + m.r * .5, m.y, m.r * .86, 0, TAU); c.fill(); c.restore(); c.strokeStyle = '#a8946f'; c.lineWidth = 3; c.stroke(C); gaze(c, m.x - m.r * .56, m.y - m.r * .1, m.r * .2, { t, open: Math.sin(t * .5) > -.8 ? .8 : .03, line: COAL });
  };
  return { par: 9, resize() { S.nodes.forEach(n => { if (n.man) { const p = n.spot(); n.x = n.hx = p.x; n.y = n.hy = p.y; } }); }, update(dt) { H.update(dt); flies.update(dt); }, under(c) { sheet(g, 'lamps-sky', draw); },
    key(k) { const a = S.sel, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; return !!a && !!d && !room(a, { x: a.x + d[0] * 170, y: a.y + d[1] * 170 }) && S.key(k); }, // no place for a new star there: then it is only looking for an old one
    nope: { truth: false, get tease() { if (!st.busy) g.after(.7, go); else return 'wait. watch.'; return st.n ? 'he heard that.' : 'watch.'; } },
    hint: () => { if (st.busy) return []; if (st.fresh || st.why) return [{ from: man }]; const [a, b] = G.pairs(H.N.length).map(([a, b]) => [H.N[a], H.N[b]]).filter(([a, b]) => !S.linked(a, b)).sort((p, q) => dist(...p) - dist(...q))[0] ?? []; return a ? [{ from: a, to: b }] : [{ from: man }]; },
    over(c, t) { flies.draw(c, t); if (S.sel) { c.strokeStyle = BONE; c.lineWidth = 5; c.beginPath(); c.arc(S.sel.x, S.sel.y, S.sel.r + 12 + Math.sin(t * 6) * 3, 0, TAU); c.stroke(); } if (st.tag > .02 && st.Q) for (const n of st.Q) { const k = S.edges.filter(e => inside(e) && (e.a === n || e.b === n)).length, x = n.x + n.r * 1.25, y = n.y - n.r * 1.2, r = 21 * st.tag; c.fillStyle = COAL; const B = blob(x, y, r, { n: 14, seed: n.seed }); c.fill(B); c.strokeStyle = BONE; c.lineWidth = 3.5; c.stroke(B); text(c, k, x, y + 1, r * 1.35, { color: BONE, weight: 800 }); } } };
};
