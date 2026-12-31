// A seed: yes or no. Somebody is guessed out of eight, sixteen, thirty-two, and it hardly takes any longer.
import { TAU, clamp, dist, ease, lerp } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { THINGS, dressed, thing } from './dress.js';

const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], CROWD = { 8: 'eight', 16: 'sixteen', 32: 'thirty-two' }, ASK = ['hat, or no hat?', 'glasses, or none?', 'shoes, or bare feet?', 'bow tie, or none?', 'balloon, or none?'];
export const yesno = pal => g => {
  const S = g.newStage({ move: false }), st = { d: 3, P: [], in: [], q: 0, phase: '', guess: 0, r: 30, t0: 0 }, LAMPS = 8;
  const F = () => ({ x0: -g.hw * .97, x1: g.hw * .97, y0: -g.hh * .72, y1: g.hh * .98 }), half = s => { const f = F(), m = 26; return s === null ? f : g.tall ? s ? { ...f, y1: (f.y0 + f.y1) / 2 - m } : { ...f, y0: (f.y0 + f.y1) / 2 + m } : s ? { ...f, x1: -m } : { ...f, x0: m }; }, mid = s => { const b = half(s); return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }; };
  const lamp = i => ({ x: (i - (LAMPS - 1) / 2) * Math.min(76, g.hw * .25), y: -g.hh * .9 }), icon = s => { const b = half(s); return g.tall ? { x: b.x0 + 34, y: (b.y0 + b.y1) / 2 } : { x: (b.x0 + b.x1) / 2, y: b.y0 + 26 }; };
  const L = Array.from({ length: LAMPS }, (_, i) => S.node({ ...lamp(i), spot: () => lamp(i), sx: lamp(i).x, sy: lamp(i).y, r: 30, fixed: true, ghost: true, lamp: i + 1, label: i + 1, note: i })), two = [true, false].map(s => S.node({ ...mid(s), spot: () => mid(s), sx: mid(s).x, sy: mid(s).y, r: 60, fixed: true, ghost: true, side: s, label: s ? 'yes' : 'no' })), all = S.node({ x: 0, y: 0, r: 60, fixed: true, ghost: true, ready: true, label: 'ready' }); S.on.drawNode = () => true;
  // n of them in a box, as large as they fit
  function stand(who, s) { const b = half(s), pad = s === null ? 0 : g.tall ? 70 : 60, x0 = b.x0 + (g.tall ? pad : 0), y0 = b.y0 + (g.tall ? 0 : pad), w = b.x1 - x0, h = b.y1 - y0; let best = { v: 0 }; for (let c = 1; c <= who.length; c++) { const R = Math.ceil(who.length / c), r = Math.min(w / c / 2.9, h / R / 3.7, 46), v = r - Math.abs(Math.log(c * 2.9 / (R * 3.7) * h / w)) - (who.length % c ? 3 : 0); if (v > best.v) best = { v, r, c, R }; } const { r, c, R } = best; who.forEach((p, i) => { const row = Math.floor(i / c), n = row === R - 1 ? who.length - c * (R - 1) : c; p.tx = (x0 + b.x1) / 2 + (i % c - (n - 1) / 2) * Math.min(w / c, r * 4.2); p.ty = (y0 + b.y1) / 2 + (row - (R - 1) / 2) * Math.min(h / R, r * 4.6) + r * .1; p.tr = r; }); }
  const place = () => { if (st.phase === 'ask') for (const s of [true, false]) stand(st.in.filter(p => (p.b >> st.q & 1) === +s), s); else if (st.phase !== 'found') stand(st.in, null); };
  const phase = p => { st.phase = p; L.forEach(n => { n.ghost = p !== 'guess'; }); two.forEach(n => { n.ghost = p !== 'ask'; }); all.ghost = p !== 'pick'; S.cursor = null; place(); };
  function crowd(d) { st.d = d; st.q = 0; st.t0 = g.t; st.P = Array.from({ length: 2 ** d }, (_, i) => { const b = (i * 5 + 3) % 2 ** d; return { b, seed: b * 3 + 2, color: pal.hues[(b * 7 + (b >> 2)) % 5], x: 0, y: g.hh * .2, r: 1, wait: i * .02 }; }); st.in = [...st.P]; phase('pick'); }
  crowd(3); g.say('pick one of them, in your head. then tap.');
  function ready() { phase('ask'); g.sound.whoosh(.2); g.say(st.d === 3 ? `${ASK[0]} touch the side where yours is.` : ASK[0]); }
  function answer(s) {
    const out = st.in.filter(p => (p.b >> st.q & 1) !== +s), f = g.full; st.in = st.in.filter(p => !out.includes(p)); for (const p of out) { p.gone = true; p.tx = g.tall ? p.x + (p.x < 0 ? -1 : 1) * f.w * .7 : p.x + (s ? 1 : -1) * f.w * .9; p.ty = p.y; } g.sound.note(st.q * 2 + 1, .3); g.sound.chord([st.q, st.q + 2], .05); st.q++; st.lit = g.t;
    if (st.in.length > 1) { phase('wait'); g.after(.75, () => { phase('ask'); g.say(ASK[st.q]); }); return; }
    phase('found'); const [p] = st.in, c = mid(null); p.tx = c.x; p.ty = c.y; p.tr = Math.min(120, g.hh * .24); g.after(.7, () => { g.sound.chord([0, 2, 4, 7], .07); g.sparks(p.x, p.y, 26); const n = st.q; if (st.d === 5) return g.win({ say: 'five. twice as many of them, and only one question more.', words: ['half'] }); if (!g.scene.won) g.say(st.d === 3 ? 'it is this one. three questions.' : st.guess === n ? 'this one. four questions, just as you said.' : `this one. only four questions. you said ${NUMBER[st.guess]}.`); g.after(3, () => { if (st.phase !== 'found') return; crowd(st.d + 1); phase('guess'); st.guess = 0; g.say(`${CROWD[2 ** st.d]} of them. how many questions will it take?`); }); });
  }
  const guess = n => { st.guess = n; g.sound.pop(n); g.after(.5, () => { phase('pick'); g.say('we will see. pick one, then tap.'); }); };
  S.on.tap = n => n.lamp && st.phase === 'guess' && !st.guess ? guess(n.lamp) : n.ready && st.phase === 'pick' ? ready() : n.side !== undefined && st.phase === 'ask' ? answer(n.side) : null;
  return {
    down(p) { if (st.phase === 'guess' && !st.guess) { const i = L.findIndex((n, i) => dist(p, lamp(i)) < 46); if (i >= 0) guess(i + 1); } else if (st.phase === 'pick' && g.t - st.t0 > .5) ready(); else if (st.phase === 'ask') { const f = F(), s = g.tall ? p.y < (f.y0 + f.y1) / 2 : p.x < 0; answer(s); } return true; },
    resize: place,
    update(dt) { const f = 1 - Math.exp(-dt * 6); for (const p of st.P) { if ((p.wait -= dt) > 0) continue; p.vx = p.tx - p.x; p.x += p.vx * f * (p.gone ? .5 : 1); p.y += (p.ty - p.y) * f; p.r += ((p.tr ?? p.r) - p.r) * f; } },
    under(c, t) {
      const ask = st.phase === 'ask'; if (ask) { for (const s of [true, false]) { const b = half(s), P = new Path2D(); P.roundRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, 44); c.fillStyle = st.over === s ? pal.shade[1] : pal.shade[2]; c.fill(P); const i = icon(s); c.save(); c.translate(i.x, i.y); print(c, blob(0, 0, 29, { seed: 4 }), { fill: PAPER, lw: 3.5, off: 0 }); c.save(); c.translate([0, 0, -2, 0, -14][st.q], [23, 2, -29, -14, 14][st.q]); thing[st.q](c, [19, 24, 20, 20, 15][st.q], t); c.restore(); if (!s) rope(c, [{ x: -23, y: 23 }, { x: 23, y: -23 }], { color: '#e8443a', w: 7, edge: 3, seed: 2 }); c.restore(); } }
      for (let i = 0; i < LAMPS; i++) { const p = lamp(i), on = i < st.q, pick = st.phase === 'guess' && !st.guess, said = st.guess === i + 1; if (!pick && !on && !said && i >= st.guess) continue; print(c, blob(p.x, p.y + (pick ? Math.sin(t * 4 + i) * 3 : 0), 24, { seed: i + 2, n: 16 }), { fill: on ? '#e8443a' : pick ? PAPER : pal.shade[1], lw: 4, off: 0 }); if (on || pick || said) text(c, on ? '?' : i + 1, p.x, p.y + 1 + (pick ? Math.sin(t * 4 + i) * 3 : 0), 27, { color: on ? PAPER : INK, weight: 800 }); if (said) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, 34, 0, TAU); c.stroke(); } }
      for (const p of [...st.P].sort((a, b) => a.y - b.y)) if (p.wait <= 0 && !(p.gone && Math.abs(p.tx - p.x) < 60)) dressed(c, p.x, p.y, p.r, p.b, t, { seed: p.seed, color: p.color, mood: p.gone ? 'sad' : 'happy', walking: Math.abs(p.vx ?? 0) > 12, step: t * 14 + p.seed, dir: Math.sign(p.vx ?? 0) * (Math.abs(p.vx ?? 0) > 12) });
    },
    move(p) { const f = F(); st.over = st.phase === 'ask' ? g.tall ? p.y < (f.y0 + f.y1) / 2 : p.x < 0 : null; return true; },
    hint() { return st.phase === 'pick' ? [{ from: { x: 0, y: g.hh * .1 } }] : st.phase === 'guess' && !st.guess ? [{ from: lamp(st.d - 1) }] : st.phase === 'ask' ? [{ from: mid(true) }] : []; },
  };
};
