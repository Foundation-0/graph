// The other half of König: a dot with endlessly many ways on, and every one of them ends. Feather n has n eyes on it.
// There are endlessly many dots here, and no endless walk. A few ways at every dot, or the bird gets away with it.
import { TAU, clamp, ease, hash, lerp } from '../util.js';
import { blob, text } from '../ink.js';
import { hero } from '../critter.js';
import { gaze, gouge, relief, scales } from './cut.js';
import { BONE, BRASS, COAL, DUSK, HAZE, LAPIS, NIGHT, ROSE, STEEL, VERDIGRIS, digits, tag } from './forever-cut.js';

const Q = .915, LOG = Math.log(Q); // each feather gets this share of the room its left neighbour got. So they all fit
const centre = id => { const b = document.getElementById(id).getBoundingClientRect(); return { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; };

export function peacock(g) {
  const st = { z: 0, v: 0, run: null, tries: 0, lit: null, press: null, count: null, quit: false, nod: 0, cur: 0 };
  const box = () => { const y = g.hh * (g.tall ? .5 : .4), Ry = y + g.hh - 46, Rx = Math.min(g.hw - (g.tall ? 56 : 26), Ry * 1.16); return { y, Rx, Ry: Math.min(Ry, Rx * 2.7) }; };
  const arc = u => -Math.PI * Q ** u, at = (a, f, B) => ({ x: Math.cos(a) * B.Rx * f, y: B.y + Math.sin(a) * B.Ry * f }); // u: 0 is the left edge of feather number z + 1
  const spine = (n, B) => { const a = (arc(n - 1 - st.z) + arc(n - st.z)) / 2, p = at(arc(n - 1 - st.z), 1, B), q = at(arc(n - st.z), 1, B); return { a, h: Math.min(66, Math.hypot(p.x - q.x, p.y - q.y) * .47) }; };
  const u = (p, B) => { const a = Math.atan2((p.y - B.y) / B.Ry, (p.x - B.x || p.x) / B.Rx), f = a > 0 ? (p.x < 0 ? 1 : 1e-3) : clamp(-a / Math.PI, 1e-3, 1); return Math.log(f) / LOG; };
  const eyes = (n, k) => .34 + .6 * (k - (n > 1 ? 0 : 0)) / n, perch = B => ({ x: 0, y: B.y - 118 });

  function fan(c, B, t) {
    const hue = [LAPIS, VERDIGRIS], fill = [new Path2D(), new Path2D()], bone = new Path2D(), barb = new Path2D(), rings = [new Path2D(), new Path2D(), new Path2D()], thin = new Path2D(), dots = new Path2D(), nums = [], lo = Math.max(1, Math.floor(st.z - 3.2)); let big = null;
    for (let n = lo; n < st.z + 76; n++) {
      const { a, h } = spine(n, B), f0 = .2, wig = (st.run?.n === n ? 0 : Math.sin(t * 1.1 + n * .5) * .004), aa = a + wig, tip = at(aa, 1, B), base = at(aa, f0, B); if (aa < -Math.PI - .42) continue;
      if (h < 2.2) { gouge(thin, base.x, base.y, tip.x, tip.y, Math.max(.7, h * .7)); continue; }
      const L = Math.hypot(tip.x - base.x, tip.y - base.y), dx = (tip.x - base.x) / L, dy = (tip.y - base.y) / L, X = (r, s) => base.x + dx * r - dy * s, Y = (r, s) => base.y + dy * r + dx * s, P = new Path2D(), w = h * .96;
      P.moveTo(base.x, base.y); P.bezierCurveTo(X(L * .45, -w * .5), Y(L * .45, -w * .5), X(L * .78, -w * 1.02), Y(L * .78, -w * 1.02), X(L - w * .8, -w), Y(L - w * .8, -w)); P.bezierCurveTo(X(L + w * .36, -w), Y(L + w * .36, -w), X(L + w * .36, w), Y(L + w * .36, w), X(L - w * .8, w), Y(L - w * .8, w)); P.bezierCurveTo(X(L * .78, w * 1.02), Y(L * .78, w * 1.02), X(L * .45, w * .5), Y(L * .45, w * .5), base.x, base.y); P.closePath();
      (st.lit === n ? (big = new Path2D(P)) : fill[n % 2].addPath(P)); bone.addPath(P);
      if (h > 9) { const m = Math.round(L / 13); for (let i = 4; i < m; i++) { const r = i / m * L, ww = w * clamp(r / L * 1.15 - .12) * .86; for (const s of [-1, 1]) gouge(barb, X(r - 5, s * ww * .12), Y(r - 5, s * ww * .12), X(r + ww * .34, s * ww), Y(r + ww * .34, s * ww), 1.5); } }
      const gap = L * .75 / n; for (let k = 1; k <= n; k++) { const f = eyes(n, k), p = at(aa, f, B), wide = h * clamp((f - f0) / (1 - f0) * 1.05), r = Math.min(wide * .74, Math.max(1.1, gap * .43)); if (r < 2.6 || h < 5) { if (gap > 1.6) { dots.moveTo(p.x + 1.7, p.y); dots.arc(p.x, p.y, Math.min(1.7, h * .5), 0, TAU); } continue; } const hop = st.wave ? Math.max(0, Math.sin(t * 7 - k / n * 5 - n)) * .3 : 0; [1 + hop, .7, .4 + hop * .4].forEach((q, i) => { rings[i].moveTo(p.x + r * q, p.y); rings[i].arc(p.x, p.y, r * q, 0, TAU); }); }
      if (h > 12) nums.push([n, at(aa, 1 + (g.tall ? 13 + h * .4 : 24 + h * .1) / L * .8, B), Math.min(26, h * .75)]);
    }
    c.fillStyle = STEEL; c.fill(thin); c.lineJoin = 'round'; fill.forEach((P, i) => { c.fillStyle = hue[i]; c.fill(P); }); if (big) { c.fillStyle = ROSE; c.fill(big); } c.fillStyle = COAL; c.fill(barb); c.strokeStyle = BONE; c.lineWidth = 3; c.stroke(bone); if (big) { c.lineWidth = 6; c.stroke(big); }
    [BONE, COAL, BRASS].forEach((h, i) => { c.fillStyle = h; c.fill(rings[i]); }); c.fillStyle = BONE; c.fill(dots); for (const [n, p, s] of nums) text(c, digits(n), p.x, p.y, s, { color: st.lit === n ? ROSE : BONE, weight: 800, outline: NIGHT });
  }
  function bird(c, B, t) { // it knows it looks good
    const y = B.y, nod = Math.sin(t * 1.3) * 3, l = g.pointer; c.save(); c.translate(0, y);
    c.strokeStyle = BONE; c.lineWidth = 13; c.lineCap = 'round'; for (const pass of [0, 1]) { c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * 26, 118); c.lineTo(s * 30, 164); for (const k of [-1, 0, 1]) { c.moveTo(s * 30, 164); c.lineTo(s * 30 + k * 17, 177); } } c.stroke(); c.strokeStyle = BRASS; c.lineWidth = 6; }
    const P = new Path2D(`M-19 ${-52 + nod}C-22 -10 -88 20 -86 78C-84 122 -40 142 0 142C40 142 84 122 86 78C88 20 22 -10 19 ${-52 + nod}Z`); c.fillStyle = COAL; c.strokeStyle = COAL; c.lineWidth = 16; c.stroke(P); c.fillStyle = '#1d3bb0'; c.fill(P); c.save(); c.clip(P); scales(c, -100, -44, 200, 190, 17, { color: BONE, lw: 2.2, rings: 2 }); c.restore(); c.strokeStyle = BONE; c.lineWidth = 5; c.stroke(P);
    const hy = -72 + nod; relief(c, blob(0, hy, 31, { seed: 4, n: 22 }), { fill: LAPIS, lw: 5 }); for (const s of [-1, 1]) gaze(c, s * 15, hy - 4, 11.5, { look: l && { x: l.x, y: l.y - y }, t: t + 2, open: (t * .5) % 3 < .1 ? .02 : 1 }); relief(c, new Path2D(`M-8 ${hy + 7}H8L0 ${hy + 27}Z`), { fill: BRASS, lw: 3 }); c.restore();
  }
  const walk = async (n, sec, onStep) => { // out to the end of feather n, and there the feather ends
    const B0 = box(), R = st.run = { n, k: 0, f: 0, mode: 'go' }; st.lit = n; const T = sec ?? clamp(n * .17, .35, 2.4); let k = 0; g.sound.whoosh(.2); await g.tween(R, { f: 1 }, .3, ease.inOut); await g.tween(R, { k: n }, T, ease.linear, () => { const q = Math.floor(R.k + 1e-6); if (q !== k) { k = q; if (n < 40 || k % Math.ceil(n / 30) === 0) g.sound.step(k); onStep?.(k); } }); return R; };
  const drop = async R => { R.mode = 'off'; R.o = 0; g.sound.slide([700, 420, 180], .5, .16); await g.tween(R, { o: 1 }, .75, ease.linear); if (st.run !== R) return; st.run = null; st.lit = null; g.sound.boing(); };
  const go = async n => { if (st.run || st.quit || n < 1) return; const R = await walk(n); if (st.quit) return; st.tries++; g.say(n === 1 ? 'one step, and over.' : `${digits(n)} steps, and over.`); await g.wait(.35); if (st.quit) return; await drop(R); if (st.quit) return; if (st.tries === 2) g.say('a longer one? pull the fan. there are more.'); if (st.tries === 4) g.say('if there is no endless way, ring the bell.'); };
  const where = (R, B, t) => { const H = perch(B); if (R.mode === 'go') { const { a } = spine(R.n, B), e = at(a, R.k < 1 ? lerp(.24, eyes(R.n, 1), R.k) : eyes(R.n, R.k), B); if (R.k <= 0) return { x: lerp(H.x, e.x, R.f), y: lerp(H.y, e.y, R.f) - Math.sin(R.f * Math.PI) * 40 }; return { x: e.x, y: e.y - Math.abs(Math.sin(R.k * Math.PI)) * 7 }; } const { a } = spine(R.n, B), e = at(a, .94, B), f = R.o; return { x: lerp(e.x, H.x, f), y: lerp(e.y, H.y, f * f) - Math.sin(f * Math.PI) * 120, spin: f * TAU * (e.x < 0 ? 1 : -1) }; };

  g.say('endlessly many dots. is there an endless way?'); g.after(3.6, () => { if (!st.tries && !st.run && !st.quit) g.say('pick a feather. no turning back.'); });
  return {
    par: 3,
    update(dt) { if (!st.press && Math.abs(st.v) > .01) { st.z = Math.max(0, st.z + st.v * dt); st.v *= Math.exp(-1.5 * dt); if (Math.abs(st.v) < .05) st.v = 0; if (st.z === 0) st.v = 0; const k = Math.floor(st.z); if (k !== st.tick) { st.tick = k; g.sound.tick(); } } },
    under(c, t) {
      const B = box(), F = g.full; const G = new Path2D(); for (let i = 0; i < 8; i++) { const y = B.y + 172 + i * i * 2 + i * 10; gouge(G, -g.hw * (.7 + i * .12), y, g.hw * (.75 + i * .1), y + 4 * hash(i), 2 + i * .4, 5); } c.fillStyle = HAZE; c.fill(G);
      if (st.run || st.press || st.v || st.wave || st.quit || st.lit) fan(c, B, t); else g.film('forever-fan', 9, (q, t) => fan(q, B, t)); bird(c, B, t); const R = st.run, p = R ? where(R, B, t) : { ...perch(B), y: perch(B).y + Math.sin(t * 1.3) * 3 };
      hero(c, p.x, p.y - (R ? 14 : 22), 23, t, { walking: !!R && R.mode === 'go', step: t * 16, mood: R?.mode === 'off' ? 'wow' : R ? 'happy' : 'calm', look: R ? null : g.pointer, rot: p.spin ?? 0, gifts: g.gifts });
      if (st.count !== null) tag(c, digits(st.count), 0, B.y + 62, g.tall ? 66 : 58, { fill: COAL, line: BRASS, color: BRASS, lw: 5 });
    },
    down(p) { if (st.quit) return; st.press = { p, z: st.z, u: u(p, box()), moved: false, t: g.t, last: st.z }; st.v = 0; return true; },
    move(p) { const D = st.press; if (!D) return; if (!D.moved && Math.hypot(p.x - D.p.x, p.y - D.p.y) < 11 / g.s) return; D.moved = true; const z = Math.max(0, D.z + D.u - u(p, box())); if (Math.floor(z) !== Math.floor(st.z)) g.sound.tick(); const h = Math.max(.008, g.t - D.t); st.v = clamp(lerp(st.v, (z - st.z) / h, .4), -90, 90); st.z = z; D.t = g.t; return true; },
    up(p) { const D = st.press; st.press = null; if (!D || st.quit) return; if (D.moved) { if (g.t - D.t > .1) st.v = 0; if (st.z > 12 && !st.far) { st.far = true; g.say('there is no last feather.'); } return true; } const n = Math.floor(st.z + u(p, box())) + 1; go(Math.max(1, n)); return true; },
    key(k) { const D = { ArrowLeft: -1, ArrowRight: 1 }[k]; if (st.quit || (!D && k !== 'Enter' && k !== ' ')) return; if (D) { st.cur = Math.max(1, st.cur + D); if (!st.run) st.lit = st.cur; st.z = Math.max(0, lerp(st.z, st.cur - 5, .3)); g.sound.tick(); } else if (st.cur) go(st.cur); return true; },
    hint() { if (st.run) return null; if (st.tries > 1) return [{ from: g.unit(centre('b-nope')) }]; const tip = n => () => at(spine(n, box()).a, .82, box()); return [{ from: tip(Math.floor(st.z) + 3 + st.tries * 3) }]; },
    nope: {
      truth: true, after: { say: 'endlessly many dots. not one endless way.', words: ['konig'] },
      async proof() {
        st.quit = true; st.press = null; st.v = 0; if (st.run) { st.run = null; st.lit = null; } await g.tween(st, { z: 0 }, .7);
        g.say('to leave, you have to pick a feather.'); for (let i = 1; i < 14; i++) { st.lit = i; g.sound.note(i % 9, .16); await g.wait(.15); } st.lit = null; await g.wait(.4);
        g.say('whichever you pick, it has a number.'); await g.tween(st, { z: 58.2 }, 2, ease.inOut, () => { const k = Math.floor(st.z / 2); if (k !== st.tick) { st.tick = k; g.sound.tick(); } }); const n = 62; st.lit = n; st.count = n; g.sound.chord([0, 2, 4], .08); await g.wait(1.5);
        g.say('and the number is all the steps you get.'); const R = await walk(n, 3, k => { st.count = n - k; }); g.sound.no(); await g.wait(.9); await drop(R);
        g.say('endlessly many ways at one dot. that is the trick.'); st.count = null; await g.tween(st, { z: 0 }, 1.6); st.wave = true; g.sound.chord([0, 2, 4, 6, 8, 10, 12], .09); await g.wait(3); st.wave = false;
      },
    },
    st, tip: n => at(spine(n, box()).a, .82, box()),
  };
}
