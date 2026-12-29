// Fifty-seven hands: 3250 places. The mathematics allows it. Nobody has found it, and nobody has shown that it cannot be.
import { TAU, clamp, ease } from '../util.js';
import { rope, text } from '../ink.js';
import { hero } from '../critter.js';
import * as G from '../graph.js';
import * as M from './nobody-maths.js';
import { gouge } from './cut.js';
import { BONE, COAL, DIM, NIGHT, PINK, SMOKE, centre, chairBack, dot, eyes, guess, lighthouse, stars, stroke } from './nobody-things.js';

const FIFTY = M.fifty(M.TIMES); let lace; // the fifty of the room before, hung up as a moon

export function sea(g) {
  const S = g.newStage({ link: true, birth: true, move: false, r: 30, physics: { home: 60, damp: 9 } }), st = { lamp: 1, dark: 0, beam: -.9, stop: false, open: 1, mine: 0, said: 0, found: 0 }; let L = [], big = [], F, H, tower, me; lace ??= M.portrait(FIFTY).at(0);
  const many = 3250, lines = many * 57 / 2, nice = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
  const lay = () => { // the sea begins at the horizon and comes all the way to our feet
    F = g.full; H = g.tall ? -g.hh * .18 : -g.hh * .14; const h = F.y + F.h - H, w = F.w; me = { x: g.tall ? -g.hw * .56 : -g.hw * .74, y: g.tall ? g.hh * .74 : g.hh * .66, r: g.tall ? 40 : 32 }; tower = { x: g.tall ? g.hw * .3 : g.hw * .46, y: H + 6, h: g.tall ? 262 : 215 };
    L = M.places(w, h, { many, flat: g.tall ? 9 : 7, skip: (x, y, s) => pier(x + F.x + w / 2, y + H, s * .5) || (Math.abs(x + F.x + w / 2 - tower.x) < tower.h * .45 && y < 14) }).map(p => ({ x: p.x + F.x + w / 2, y: p.y + H, s: p.s })); big = L.filter(p => p.s > (g.tall ? 26 : 22) && p.y < g.hh + 20 && Math.abs(p.x) < g.hw - 10); };
  // The pier: planks from the lower left corner. Nobody can put a chair on it.
  const edge = y => me.x + me.r * 2.1 + (y - me.y - me.r * 1.7) * .16, pier = (x, y, pad = 0) => y - pad * .2 > me.y + me.r * 1.5 && x - pad < edge(y);
  lay(); g.say('fifty-seven hands each. 3250 chairs.'); g.after(3.6, () => { if (!S.nodes.length && !S.locked) g.say('only 2, 3, 7 and perhaps 57 can work. that is proved.'); }); g.after(8, () => { if (!S.nodes.length && !S.locked) { g.say('perhaps, then. put somebody down.'); g.ghost(hint()); } });
  const free = p => { let b = null, q = 1e9; for (const c of big) { if (c.who) continue; const d = Math.hypot(c.x - p.x, c.y - c.s * .5 - p.y); if (d < q) { q = d; b = c; } } return b; };
  const sit = (n, c) => { c.who = n; n.chair = c; n.r = clamp(c.s * .5, 24, 40); n.hx = n.x = c.x; n.hy = n.y = c.y - c.s * .62; n.seed = 3 + S.nodes.length * 5; n.pop = 0; };
  const count = () => { const k = S.nodes.length, e = S.edges.length; if (e) g.say(e === 1 ? `one line. ${nice(lines - 1)} to go.` : `${e} lines. ${nice(lines - e)} to go.`); else g.say(k === 1 ? 'one. 3249 to go.' : `${k}. ${many - k} to go.`); if (++st.mine > 4 && st.said++ < 2) g.after(2.2, () => { if (!S.locked) g.say('or ring the bell. if you are sure.'); }); };
  S.on.tapEmpty = p => { const c = free(p); if (!c || Math.hypot(c.x - p.x, c.y - c.s * .5 - p.y) > Math.max(c.s, 60)) return; if (S.nodes.length > 30) return; const n = S.node({ x: c.x, y: c.y, color: BONE }); sit(n, c); g.sound.pop(S.nodes.length % 6); count(); };
  S.on.birth = (a, q) => { const c = free(q); return !!c && S.nodes.length < 31 && Math.hypot(c.x - q.x, c.y - q.y) < 160; }; S.on.born = n => { const c = free(n); if (c) sit(n, c); count(); };
  S.on.link = (a, b) => { const ix = n => S.nodes.indexOf(n), P = M.shortcut(M.neighbours(S.nodes.length, S.graph().edges), ix(a), ix(b)); if (P) { g.say('a loop too small. in a crowd of 3250.'); return false; } }; S.on.linked = () => { g.bits = []; count(); }; S.on.unlink = () => {};
  // Where the light falls: a slice of the sea, sharp at the lamp. a: which way the lamp looks, 0 is straight at us.
  const slice = (a, w = .13) => { const P = new Path2D(), D = F.y + F.h - H + 40, at = v => clamp(tower.x + Math.tan(clamp(v, -1.5, 1.5)) * D, -9e3, 9e3); P.moveTo(tower.x, H + 4); P.lineTo(at(a - w), H + D); P.lineTo(at(a + w), H + D); P.closePath(); return P; };
  const facing = () => Math.abs(st.beam) < 1.5, inBeam = p => facing() && Math.abs(Math.atan2(p.x - tower.x, p.y - H) - st.beam) < .13 && st.lamp > .5;
  S.on.drawEdge = (c, e) => { const P = S.pts(e); rope(c, P, { color: NIGHT, w: 9, edge: 0, line: null }); rope(c, P, { color: BONE, w: 3.4, edge: 0, line: null, dash: [11, 10], seed: e.seed }); return true; };
  S.on.drawNode = (c, n) => { if (S.sel === n) { c.strokeStyle = PINK; c.lineWidth = 4; c.beginPath(); c.arc(n.x, n.y, n.r + 10, 0, TAU); c.stroke(); } if (inBeam({ x: n.chair?.x ?? n.x, y: n.chair?.y ?? n.y }) && !n.held) return true; const k = n.pop < 1 ? ease.back(clamp(n.pop)) : 1, sh = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0; guess(c, n.x + sh, n.y, n.r * k, g.t, { seed: n.seed, fill: NIGHT, lw: 4 }); return true; }; // when the light comes by, there is nobody
  const chairs = (c, col, w) => { const near = new Path2D(), mid = new Path2D(), far = new Path2D(); for (const p of L) chairBack(p.s > 34 ? near : p.s > 12 ? mid : far, p.x, p.y, p.s); const px = 1 / g.s; for (const [P, k] of [[far, .9], [mid, 1.6], [near, 3.4]]) { c.strokeStyle = col; c.lineWidth = Math.max(px * .8, k * w); c.lineCap = c.lineJoin = 'round'; c.stroke(P); } };
  const medal = (c, x, y, r, k, t) => { // the ones that are known hang over the sea. One hook is empty
    if (k === 3) { c.save(); c.setLineDash([r * .16, r * .14]); c.strokeStyle = BONE; c.lineWidth = 3.4; c.beginPath(); c.arc(x, y, r, t * .05, t * .05 + TAU); c.stroke(); c.restore(); return; }
    dot(c, x, y, r + 1); dot(c, x, y, r - 3, NIGHT); const pts = k === 2 ? lace.map(p => ({ x: x + p.x * r * .86, y: y + p.y * r * .86 })) : (k ? G.make.petersen() : G.make.cycle(5)).pos.map(([u, v]) => ({ x: x + u * r * .74, y: y + v * r * .74 })), E = k === 2 ? FIFTY : (k ? G.make.petersen() : G.make.cycle(5)).edges, P = new Path2D(); for (const [a, b] of E) { P.moveTo(pts[a].x, pts[a].y); P.lineTo(pts[b].x, pts[b].y); } c.strokeStyle = BONE; c.lineWidth = k === 2 ? .9 : 3; c.stroke(P); for (const p of pts) dot(c, p.x, p.y, k === 2 ? 2 : 5.5); };
  const sky = c => { const w = Math.min(g.hw, 420) * .92, r = g.tall ? 62 : 54, y = g.tall ? -g.hh + 96 : -g.hh + 62; [2, 3, 7, 57].forEach((n, k) => { const x = (g.tall ? 0 : -g.hw * .28) + (k - 1.5) * w * .5; medal(c, x, y, r, k, 0); text(c, n === 57 ? '57?' : n, x, y + r + 24, 30, { color: BONE, weight: 800 }); }); };
  const hint = () => { if (st.mine < 3 && S.nodes.length < 2) { const c = free({ x: (S.nodes.length ? .3 : -.05) * g.hw, y: g.hh * .5 }); return c ? [{ from: { x: c.x, y: c.y - c.s * .5 } }] : []; } if (!S.edges.length) return [{ from: S.nodes[0], to: S.nodes[1] }]; return [{ from: g.unit(centre('b-nope')) }]; };
  // One chair, not very far away, and the light on it.
  const show = () => { st.seat = big.map((p, i) => [Math.hypot(p.x - (g.tall ? 40 : 0), p.y - g.hh * .62) + (p.who ? 900 : 0), i]).sort((a, b) => a[0] - b[0])[0][1]; const p = big[st.seat]; st.beam = Math.atan2(p.x - tower.x, p.y - H); };
  const wood = c => { const P = new Path2D(), Y = me.y + me.r * 1.5, B = F.y + F.h; P.moveTo(F.x - 9, Y); P.lineTo(edge(Y), Y); P.lineTo(edge(B), B + 9); P.lineTo(F.x - 9, B + 9); P.closePath(); c.fillStyle = COAL; c.fill(P); stroke(c, P, 5); const W = new Path2D(); for (let y = Y + 18, k = 0; y < B; y += 17 + k * 2.4, k++) gouge(W, F.x, y, edge(y) - 7, y, 2.6); c.fillStyle = BONE; c.fill(W); dot(c, edge(Y) - 12, Y - 10, 9); stroke(c, `M${edge(Y) - 12} ${Y - 6}V${Y + 4}`, 11); };
  return {
    par: 6, hint, resize() { lay(); S.nodes.forEach(n => { const c = free(n) ?? n.chair; sit(n, c); n.pop = 1; }); if (st.seat !== undefined) show(); },
    key(k) { if ((k !== 'Enter' && k !== ' ') || S.nodes.length || S.locked) return false; S.on.tapEmpty(hint()[0].from); S.cursor = S.nodes[0]; return true; }, // without a finger, somebody has to be the first
    update(dt) { if (!st.stop) { st.beam += dt * (Math.abs(st.beam) > 1.45 ? 1.5 : .34); if (st.beam > 2.6) st.beam = -2.6; } },
    under(c, t) {
      c.fillStyle = NIGHT; c.fillRect(F.x, F.y, F.w, F.h); stars(c, { ...F, h: H - F.y }, t, g.tall ? 34 : 30, { low: .94, seed: 6 });
      const B = facing() && st.lamp > 0 && slice(st.beam, .13 * st.lamp); if (B) { c.fillStyle = SMOKE; c.fill(B); }
      g.film('chairs', 0, k => chairs(k, '#4d4553', .8)); if (B) { c.save(); c.clip(B); g.film('chairs-lit', 0, k => chairs(k, BONE, 1)); c.restore(); }
      stroke(c, `M${F.x} ${H}H${F.x + F.w}`, 2.4, DIM); lighthouse(c, tower.x, tower.y, tower.h, { lamp: st.lamp > .02 ? PINK : null }); if (facing() && st.lamp > .3) { const y = tower.y - tower.h * .81, P = new Path2D(), k = 1 - Math.abs(st.beam) / 1.5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2, r0 = 24, r1 = 24 + (26 + 34 * k) * (i % 2 ? .6 : 1) * k; gouge(P, tower.x + Math.cos(a) * r0, y + Math.sin(a) * r0, tower.x + Math.cos(a) * r1, y + Math.sin(a) * r1, 2.6); } c.fillStyle = BONE; c.fill(P); }
      g.film('known', 0, sky); if (st.found > 0) { c.save(); c.globalAlpha = clamp(st.found); const p = big[st.seat], P = new Path2D(); chairBack(P, p.x, p.y, p.s); stroke(c, P, 9, NIGHT); stroke(c, P, 5, PINK); c.restore(); } },
    over(c, t) {
      wood(c); hero(c, me.x, me.y, me.r, t, { look: g.pointer ?? { x: tower.x, y: H }, gifts: g.gifts }); if (g.gifts.pet) { c.save(); c.translate(me.x - me.r * 2.3, me.y + me.r * .85); try { g.gifts.pet(c, me.r * .7, t, { face: 1, mood: 'calm' }); } catch { /* shy */ } c.restore(); }
      if (st.dark > 0) { c.save(); c.globalAlpha = clamp(st.dark); c.fillStyle = '#060507'; c.fillRect(F.x, F.y, F.w, F.h); c.restore(); if (st.dark > .5) eyes(c, me.x, me.y, me.r, t, { open: st.open }); } },
    nope: { truth: null, after: { say: 'maybe you.', words: ['open'], quiet: true }, async proof() {
      // Nothing answers. So: nothing, for as long as one can bear it.
      st.stop = true; S.sel = null; g.ghost(null); for (const v of [.4, .75, .2, .5, 0]) { st.lamp = v; st.dark = 1 - v * .8; await g.wait(.09 + v * .12); } st.dark = 1; await g.wait(3.4);
      const blink = async () => { await g.tween(st, { open: 0 }, .07); await g.tween(st, { open: 1 }, .1); }; await blink(); await g.wait(.25); await blink(); await g.wait(2.6);
      g.say('nobody knows.'); await g.wait(3.2); g.say('people have looked since 1960.'); await g.wait(2.6); g.say(''); await g.wait(1.6);
      show(); g.sound.note(-3, .2, 0, 2.4); g.tween(st, { lamp: 1 }, 1.6); await g.tween(st, { dark: 0 }, 1.8); g.sound.note(4, .16, 0, 2); await g.tween(st, { found: 1 }, 1);
    } },
  };
}
