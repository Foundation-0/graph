// Erdős and Rényi 1963, Rado 1964. Two endless crowds, tossed with two different coins, on two different planets. You pick somebody, here or there;
// the other side answers with a partner who has the same ties to everybody matched so far. It can always answer (that was the room before this one),
// so going back and forth nobody is ever left over, and the two crowds are one and the same. With luck like that there is no other luck.
import { TAU, clamp, ease, hash, lerp } from '../util.js';
import { INK, blob, rope, text } from '../ink.js';
import { critter } from '../critter.js';
import { burst, hatch, relief } from './cut.js';
import { BONE, BRASS, COAL, NIGHT, ROSE, digits, tag } from './forever-cut.js';
import { crowd, seek } from './forever-maths.js';

const FRONT = 12, SEATS = 24, LAST = 14, SKIN = [ROSE, '#7f9bff', '#3fcfae', '#c09bff', '#ff7a5c', '#fffdf6', '#c9dd55'], GOLD = 2.399963, DARK = '#15110d';
const centre = id => { const b = document.getElementById(id).getBoundingClientRect(); return { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; };

export function twins(g) {
  const base = 11 + Math.floor(Math.random() * 1e6), K = [crowd(base, .5), crowd(base + 77, 1 / 3)], st = { pairs: [], busy: false, picks: 0, turn: 0, near: 0, ring: 0, dark: 0, look: null, count: null, new: null, done: false };
  // Everybody one can see. x: number in the crowd, k: which pair, or -1. The seats of the two planets are dealt differently.
  const seats = [0, 1].map(s => Array.from({ length: SEATS }, (_, i) => i).sort((a, b) => hash(a, base & 255, s) - hash(b, base & 255, s))), who = [0, 1].map(s => Array.from({ length: FRONT }, (_, x) => ({ s, x, k: -1, seat: seats[s][x], in: 1, fade: 0, hop: 0 }))), free = [FRONT, FRONT];
  const lay = () => { const R = g.tall ? Math.min(g.hw * .8, g.hh * .44) : Math.min(g.hw * .43, g.hh * .8), far = [g.tall ? { x: -g.hw * .1, y: -g.hh * .5 } : { x: -g.hw * .52, y: -8 }, g.tall ? { x: g.hw * .1, y: g.hh * .5 } : { x: g.hw * .52, y: -8 }], f = ease.inOut(st.near); return { R: R * (1 + .14 * f), at: far.map(p => ({ x: p.x * (1 - f), y: lerp(p.y, -6, f) })) }; };
  const pos = (w, L) => { const C = L.at[w.s], q = Math.sqrt((w.seat + .6) / SEATS) * L.R * .87, a = w.seat * GOLD * (w.s ? -1 : 1) + w.s * 2; let x = Math.cos(a) * q, y = Math.sin(a) * q; if (st.ring && w.k >= 0) { const b = -TAU / 4 + w.k / LAST * TAU, f = ease.inOut(clamp(st.ring * 1.6 - w.k * .04)); x = lerp(x, Math.cos(b) * L.R * .74, f); y = lerp(y, Math.sin(b) * L.R * .74, f); } if (w.in < 1) { const f = 1 - ease.out(w.in), d = g.tall ? [0, w.s ? 1 : -1] : [w.s ? 1 : -1, 0]; x += d[0] * f * 700; y += d[1] * f * 700 - Math.sin(w.in * Math.PI) * 90; } return { x: C.x + x, y: C.y + y - w.hop }; };
  const hue = w => w.k < 0 ? DARK : SKIN[w.k % SKIN.length], mate = (s, k) => who[s].find(w => w.k === k);

  // Match somebody. The other planet looks through everybody it has, from the first, until one fits.
  async function match(w, quick) {
    const s = w.s, o = 1 - s, k = st.pairs.length, want = st.pairs.map(p => [p[o], K[s](p[s], w.x)]), used = new Set(st.pairs.map(p => p[o])); st.busy = true; st.new = { w, f: 0 }; w.k = k; w.hop = 0; g.tween(w, { hop: 16 }, .1).then(() => g.tween(w, { hop: 0 }, .16)); g.sound.note(k + 2, .25);
    const look = seek(K[o], want, { ok: x => !used.has(x) }); let y; while ((y = look(16000)) < 0) await g.wait(.001);
    if (!quick) { for (let i = 0; i < k; i++) { st.new.f = i + 1; want[i][1] ? g.sound.pluck(i + 3, .25) : g.sound.tick(); await g.wait(.09); } st.new.f = k; if (y > 2) { st.count = { s: o, n: 0 }; const c = { f: 0 }; await g.tween(c, { f: 1 }, clamp(Math.log10(y + 1) * .4, .2, 1.3), ease.linear, () => { const n = Math.floor((y + 1) ** c.f) - 1; if (n !== st.count.n && Math.random() < .4) g.sound.note(n % 9 + 6, .05, 0, .1); st.count.n = n; }); } } else st.new.f = k;
    let p = who[o].find(v => v.x === y); if (!p) { p = { s: o, x: y, k: -1, seat: seats[o][free[o]++ % SEATS], in: 0, fade: 0, hop: 0 }; who[o].push(p); g.tween(p, { in: 1 }, quick ? .3 : .6, ease.linear); }
    p.k = k; st.pairs.push(s ? [y, w.x] : [w.x, y]); st.new = { w, p, f: k, t: g.t }; if (!quick) { g.sound.whoosh(.3); await g.wait(y < FRONT ? .15 : .5); st.count = null; want.forEach(([, a], i) => a && g.sound.pluck(i + 3, .16, i * .04)); g.sound.chord([k, k + 2], .05, .2); const L = lay(), q = pos(p, L); g.sparks(q.x, q.y, 9, [hue(p), BONE]); await g.wait(.25); } else g.sound.note(k + 4, .2);
    st.busy = false; return y;
  }
  const pick = async w => {
    if (st.busy || st.done) return; if (w.k >= 0) { st.look = w.k; g.sound.note(w.k + 2, .2); g.say(st.picks < 3 ? 'has a partner. try another.' : 'taken care of.'); return; } if (st.pairs.length >= 10) { g.say('you could do this for ever. or ring the bell.'); g.sound.no(); return; }
    st.look = null; const y = await match(w); st.picks++; g.say(y < FRONT ? ['nobody knows anybody yet. anyone will do.', 'a partner: same ties to the first one.', 'same friends, same strangers.', 'and there.'][Math.min(3, st.picks - 1)] : `a partner: number ${digits(y)}. further out, but there.`);
    if (st.picks === 3) g.after(2.2, () => !st.busy && !st.done && g.say('find somebody with no partner. either planet.')); if (st.picks === 6) g.after(2.4, () => !st.busy && !st.done && g.say('if they cannot be made to differ, ring the bell.'));
  };

  function planet(c, s, L, t) {
    const { x, y } = L.at[s], R = L.R, D = blob(x, y, R, { n: 60, seed: s + 3, amp: .004 }), night = s ? st.dark : 0;
    if (!s) { const k = 1 + st.dark * .5; burst(c, x, y, R * 1.06, R * (1.3 * k), 28, { color: BRASS, w: R * .055, rot: t * .04, rough: .16 }); burst(c, x, y, R * 1.08, R * (1.2 + st.dark * .75), 84, { color: BONE, w: 3.6 + st.dark * 2, rot: -t * .03, rough: .5, seed: 6 }); }
    else if (night < 1) { c.save(); c.globalAlpha = 1 - night; burst(c, x, y, R * 1.05, R * 1.15, 70, { color: BONE, w: 3, rough: .5, seed: 8 }); c.restore(); }
    if (night) { c.fillStyle = COAL; c.fill(D); } c.save(); c.globalAlpha = 1 - night; relief(c, D, { fill: s ? BONE : BRASS, line: s ? BONE : BONE, lw: 7 }); hatch(c, D, x, y, R, { rot: s ? 2.3 : .8, gap: 10, w: 2.4, from: .34, to: 1, color: s ? '#d3c6a2' : '#d79c00', wave: s ? 14 : 0 });
    const P = new Path2D(); for (let i = 0; i < 260; i++) { const a = i * GOLD + s, q = Math.sqrt((i + .5) / 260) * R * .95, z = 1.6 + hash(i, s) * .7; P.moveTo(x + Math.cos(a) * q + z, y + Math.sin(a) * q); P.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, z, 0, TAU); } c.fillStyle = s ? '#b9ab86' : '#b98300'; c.fill(P); c.restore(); if (night) { c.strokeStyle = BONE; c.lineWidth = 6; c.stroke(D); } // everybody else, too far away to wave
  }
  const lines = (c, s, L) => { // the ties. Those among matched people are cut deep; they are the ones that have to agree
    const V = who[s].map(w => ({ w, p: pos(w, L) })), thin = new Path2D(), thick = new Path2D(), k0 = K[s], N = st.new, bendy = s ? .16 * (1 - clamp(st.ring * 1.5)) : 0, go = (P, a, b) => { P.moveTo(a.x, a.y); P.quadraticCurveTo((a.x + b.x) / 2 - (b.y - a.y) * bendy, (a.y + b.y) / 2 + (b.x - a.x) * bendy, b.x, b.y); };
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const a = V[i], b = V[j]; if (!k0(a.w.x, b.w.x) || a.w.fade > .9 || b.w.fade > .9) continue; if (a.w.k >= 0 && b.w.k >= 0) { const M = N && N.p === undefined && (N.w === a.w || N.w === b.w) ? (N.w === a.w ? b.w.k : a.w.k) >= N.f : false; if (!M) go(thick, a.p, b.p); } else if (!st.ring) go(thin, a.p, b.p); }
    const ink = st.dark * s > .5 ? BONE : COAL; c.lineCap = 'round'; c.strokeStyle = s ? '#c2b48d' : '#c38b00'; c.lineWidth = 2.4; c.stroke(thin); if (st.dark < .5 || s) { c.strokeStyle = ink; c.lineWidth = st.dark * s > .5 ? 4 : 6; c.stroke(thick); }
  };
  const folk = (c, s, L, t) => { for (const w of who[s]) { if (w.fade >= 1) continue; const p = pos(w, L), hot = st.look !== null && w.k === st.look || st.new?.w === w && !st.new.p; if (hot) { c.strokeStyle = s ? COAL : BONE; c.lineWidth = 5; c.beginPath(); c.arc(p.x, p.y, 33 + Math.sin(t * 8) * 2, 0, TAU); c.stroke(); } critter(c, { ...p, r: 23 * (1 - w.fade) + .1, color: hue(w), seed: w.k >= 0 && st.ring > .9 ? w.k + 31 : w.x % 83 + 5 + s * 40, shape: w.k >= 0 && st.ring > .9 ? 'dot' : undefined, mood: w.k >= 0 ? 'happy' : 'calm', glyph: w.k >= 0 ? w.k + 1 : undefined }, t, { look: g.pointer, line: w.k < 0 ? (s ? DARK : BONE) : INK }); } };

  g.say('the sun people tossed a coin, everybody with everybody.'); g.after(3.4, () => !st.picks && !st.busy && !st.done && g.say('so did the moon people. but their coin is bent.')); g.after(6.8, () => !st.picks && !st.busy && !st.done && g.say('show that they differ. find somebody with no partner.'));
  const hitting = p => { const L = lay(); let b = null, q = 42; for (const w of [...who[0], ...who[1]]) { const z = pos(w, L), d = Math.hypot(z.x - p.x, z.y - p.y); if (d < q) { q = d; b = w; } } return b; };
  return {
    par: 4,
    under(c, t) {
      const L = lay(); planet(c, 0, L, t); if (st.near > .02) { lines(c, 0, L); folk(c, 0, L, t); } planet(c, 1, L, t); // once they move, the moon goes in front
      if (st.near <= .02) { lines(c, 0, L); lines(c, 1, L); if (st.ring < .8) threads(c, L, t); folk(c, 0, L, t); folk(c, 1, L, t); } else { lines(c, 1, L); folk(c, 1, L, t); }
      if (st.near < .05 && !st.ring) for (const s of [0, 1]) { const x = g.tall ? (s ? -1 : 1) * g.hw * .74 : (s ? 1 : -1) * 62, y = g.tall ? (s ? 1 : -1) * g.hh * .06 : g.hh * .9; text(c, s ? '1 in 3' : '1 in 2', x, y, 27, { color: s ? BONE : BRASS, weight: 800, outline: NIGHT }); }
      const N = st.count; if (N) { const C = L.at[N.s]; tag(c, digits(N.n), C.x, C.y, 58, { fill: COAL, line: BRASS, color: BRASS, lw: 5 }); }
    },
    over(c, t) { const w = st.cur; if (!w) return; const p = pos(w, lay()); c.strokeStyle = COAL; c.lineWidth = 9; c.beginPath(); c.arc(p.x, p.y, 36, 0, TAU); c.stroke(); c.strokeStyle = BONE; c.lineWidth = 4; c.setLineDash([9, 9]); c.lineDashOffset = -t * 30; c.stroke(); c.setLineDash([]); },
    up(p) { const w = hitting(p); if (w) pick(w); },
    key(k) { const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], L = lay(); if (D) { const all = [...who[0], ...who[1]], o = st.cur ? pos(st.cur, L) : { x: 0, y: 0 }; let b = null, s = 1e9; for (const w of all) { if (w === st.cur) continue; const q = pos(w, L), x = q.x - o.x, y = q.y - o.y, a = x * D[0] + y * D[1], z = Math.abs(x * D[1]) + Math.abs(y * D[0]); if (a > 4 && a + z * 2 < s) { s = a + z * 2; b = w; } } st.cur = b ?? st.cur ?? all[0]; g.sound.tick(); return true; } if ((k === 'Enter' || k === ' ') && st.cur) { pick(st.cur); return true; } },
    hint() { if (st.busy || st.done) return null; if (st.picks > 2) return [{ from: g.unit(centre('b-nope')) }]; const w = who[st.picks % 2].find(w => w.k < 0); return w ? [{ from: () => pos(w, lay()) }] : null; },
    nope: {
      truth: true, after: { say: 'two coins, two planets. one endless crowd.', words: ['rado'] },
      async proof() {
        st.done = true; st.cur = null; st.look = null; while (st.busy) await g.wait(.05); const next = s => who[s].filter(w => w.k < 0).sort((a, b) => a.x - b.x)[0];
        g.say('whoever you pick only asks for friends and strangers.'); const a = next(0); await g.wait(.6); if (st.pairs.length < LAST - 2) await match(a); await g.wait(1.3);
        g.say('and somebody like that always comes. you have tossed for it.'); if (st.pairs.length < LAST - 2) await match(next(1)); await g.wait(1.6);
        g.say('left, right, left, right. nobody will be left out.'); for (let i = 0; st.pairs.length < LAST; i++) { const w = next(i % 2); await match(w, true); await g.wait(Math.max(.05, .42 - i * .05)); } st.new = null; await g.wait(1.3);
        g.say('now let partners stand in the same place.'); for (const w of [...who[0], ...who[1]]) if (w.k < 0) g.tween(w, { fade: 1 }, .5); g.sound.slide([200, 300, 450], 1.6, .14); await g.tween(st, { ring: 1 }, 2, ease.linear); for (let i = 0; i < LAST; i++) g.after(i * .06, () => { g.sound.note(i, .16); }); await g.wait(1.4); g.say('look left. look right.'); await g.wait(2.6);
        g.say(''); g.sound.slide([160, 120, 80], 2.6, .22); g.tween(st, { near: 1 }, 2.6, ease.linear); await g.wait(1.6); await g.tween(st, { dark: 1 }, .9); g.sound.chord([0, 2, 4, 6, 8, 10, 12, 14], .12, .22); await g.wait(1.2);
        g.say('toss for ever, anywhere, any coin. you will never get another.'); await g.wait(3.4);
      },
    },
    st, who, seat: (s, x) => pos(who[s].find(w => w.x === x), lay()), agree: () => st.pairs.every(([a, b], i) => st.pairs.every(([p, q], j) => i === j || K[0](a, p) === K[1](b, q))),
  };
  function threads(c, L, t) { st.pairs.forEach(([a, b], k) => { const u = who[0].find(w => w.x === a), v = who[1].find(w => w.x === b); if (!u || !v || v.in < 1 || u.in < 1) return; const p = pos(u, L), q = pos(v, L), hot = st.new?.w.k === k || st.look === k, m = { x: (p.x + q.x) / 2 + (g.tall ? (k % 2 ? 40 : -40) : 0), y: (p.y + q.y) / 2 + (g.tall ? 0 : k % 2 ? 60 : -60) }; rope(c, [p, { x: lerp(p.x, m.x, .6), y: lerp(p.y, m.y, .6) }, m, { x: lerp(q.x, m.x, .6), y: lerp(q.y, m.y, .6) }, q], { color: SKIN[k % SKIN.length], w: hot ? 7 : 2.5, edge: hot ? 2.6 : 1.6, line: COAL, seed: k + 1 }); }); }
}
