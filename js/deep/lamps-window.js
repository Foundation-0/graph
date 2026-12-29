// The last room: a window with up to six thousand lamps in it, and one wheel. The keys that light all of it are found by arithmetic, not by anybody.
// Colour is how often a lamp changed its mind on the way: once, three times, five times. (Never an even number, or it would be dark.) A dark diamond is a key.
import { blob, boil, text } from '../ink.js';
import { hero } from '../critter.js';
import { TAU, clamp, dist, ease, lerp } from '../util.js';
import * as M from './lamps-maths.js';
import { BLOOD, BONE, BRASS, COAL, SOOT, burst } from './cut.js';
import { lamp, swarm } from './lamps-oil.js';

const LEAST = 1, MOST = 80, BIG = 20, NOTCH = TAU / 20, HUE = [BRASS, BLOOD, BONE], EDGE = '#6b5a45', STONE = '#241b11', DARK = '#1d1710', FLECK = '#4a3d2e';
const keysOf = k => k === 1 ? 'one key' : `${many(k)} keys`, many = x => String(x).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

export const windows = g => {
  const st = { n: 3, shape: 0, a: 0, spin: 0, ray: 0, wide: 0, runs: null, all: false, first: 0, won: false, icons: 0, grab: null, dirty: new Set(), flash: [], seed: 1, mood: 'calm', told: 0 };
  const glass = document.createElement('canvas'), c2 = glass.getContext('2d'), tiles = document.createElement('canvas'), t2 = tiles.getContext('2d'); let P, on, keys, count, hot, plan, cp = 0, B;
  // ── where things stand
  const lay = () => {
    const ratio = st.shape === 2 ? P.h / P.n : 1, tall = g.tall, side = tall ? 0 : Math.min(330, g.hw * .62), low = tall ? 296 : 0, w = Math.min(g.hw * 2 - 60 - side, (g.hh * 2 - (tall ? 56 : 84) - low) / ratio), x = tall ? 0 : -side / 2 - 6, y = tall ? -low / 2 : -12, h = w * ratio;
    const right = x + w / 2 + 30, D = tall ? { x: 0, y: g.hh - 154, r: 104 } : { x: (right + Math.min(g.hw, g.full.x + g.full.w)) / 2 + 4, y: 26, r: Math.min(112, side * .36) };
    B = { x: x - w / 2, y: y - h / 2, w, h, cx: x, cy: y, D, cell: w / P.n, icons: [0, 1, 2].map(i => tall ? { x: g.hw - 66, y: D.y + (i - 1) * 82, r: 30 } : { x: D.x + (i - 1) * 84, y: D.y - D.r - 96, r: 30 }), me: tall ? { x: -g.hw + 66, y: g.hh - 86, r: 25 } : { x: D.x - 20, y: g.hh - 52, r: 25 } };
  };
  const hole = (grow = 0, shape = st.shape) => { const Q = new Path2D(), { x, y, w, h, cx, cy } = B, l = x - grow, r = x + w + grow, b = y + h + grow; if (shape === 1) Q.arc(cx, cy, w / 2 + grow, 0, TAU); else if (shape === 0) Q.rect(l, y - grow, r - l, b - y + grow); else { const s = y + h - w * .62 - B.cell * .5 - (P.h - Math.round(P.n * 1.5)) * B.cell, R = w + grow; const top = Math.sqrt(R * R - (w / 2) ** 2); Q.moveTo(l, b); Q.lineTo(l, s); Q.arc(x + w, s, R, Math.PI, Math.PI + Math.acos((w / 2) / R)); Q.arc(x, s, R, -Math.acos((w / 2) / R), 0); Q.lineTo(r, b); Q.closePath(); void top; } return Q; };
  // ── panes. Every kind of pane is cut once, at the size it is needed; after that the window is only stamped.
  const cut = () => {
    const real = B.cell * g.s * g.dpr; cp = clamp(Math.round(real), 5, 600); if (cp * P.n > 1700) cp = Math.floor(1700 / P.n); glass.width = P.n * cp; glass.height = P.h * cp; tiles.width = cp * 9; tiles.height = cp; const was = boil.amp; boil.amp = 0;
    for (let k = 0; k < 9; k++) { // 0, 1: dark, dark with its key turned. 2…7: lit once, three, five times, without and with. 8: just now
      const lit = k > 1, key = k < 8 && k % 2, hue = HUE[(k >> 1) - 1], c = t2, s = cp, big = B.cell > 58, lead = big ? s * .035 : s * (B.cell > 14 ? .06 : .045); c.save(); c.translate(k * s, 0); c.beginPath(); c.rect(0, 0, s, s); c.clip(); c.fillStyle = COAL; c.fillRect(0, 0, s, s); c.fillStyle = k === 8 ? '#fff6dc' : lit ? hue : DARK; c.fillRect(lead, lead, s - 2 * lead, s - 2 * lead);
      if (big) { if (lit && k < 8) { burst(c, s / 2, s * .53, s * .3, s * .62, 28, { color: COAL, w: s * .012, rough: .2, seed: 3 }); } c.translate(s / 2, s * .53); if (k < 8) lampIn(c, s * .2, lit, key, hue); }
      else { const m = s / 2, q = s * (key ? B.cell > 13 ? .34 : .29 : lit ? 0 : .1); if (q > .4) { c.fillStyle = key ? lit ? COAL : BONE : FLECK; c.beginPath(); c.moveTo(m, m - q); c.lineTo(m + q, m); c.lineTo(m, m + q); c.lineTo(m - q, m); c.fill(); if (key && B.cell > 16) { c.fillStyle = lit ? hue : DARK; c.beginPath(); c.arc(m, m, q * .26, 0, TAU); c.fill(); } } if (lit && k < 8 && B.cell > 16) { c.fillStyle = COAL; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const u = a ? s : 0, v = b ? s : 0, z = s * .2; c.beginPath(); c.moveTo(u, v); c.lineTo(u + (a ? -z : z), v); c.lineTo(u, v + (b ? -z : z)); c.fill(); } } }
      c.restore(); }
    boil.amp = was; c2.clearRect(0, 0, glass.width, glass.height); for (let i = 0; i < P.on.length; i++) if (P.on[i]) stamp(i);
  };
  const lampIn = (c, r, lit, key, hue) => { lamp(c, 0, 0, r, 1, { glow: 0, key: key ? 1 : 0, soot: false, seed: 1 }); if (!lit) return; c.save(); c.scale(r, r); const F = new Path2D('M0 -.62C.12 -.3 .4 -.12 .34 .2C.3 .5 -.3 .5 -.34 .2C-.38 -.02 -.1 -.18 0 -.62Z'); c.fillStyle = hue === BONE ? BRASS : BONE; c.beginPath(); c.arc(0, .02, .66, 0, TAU); c.fill(); c.translate(0, .12); c.scale(1.05, 1.05); c.fillStyle = COAL; c.fill(F); c.restore(); };
  const stamp = (i, now) => { const k = now ? 8 : on[i] ? 2 + Math.min(2, count[i] >> 1) * 2 + keys[i] : keys[i], x = i % P.n * cp, y = Math.floor(i / P.n) * cp; c2.drawImage(tiles, k * cp, 0, cp, cp, x, y, cp, cp); };
  const fresh = (n = st.n, shape = st.shape) => { st.n = n; st.shape = shape; P = M.panes(n, shape); on = new Uint8Array(P.on.length); keys = on.slice(); count = on.slice(); hot = new Float64Array(on.length); plan = null; st.runs = null; st.all = false; st.flash = []; st.dirty.clear(); lay(); cut(); g.tween(st, { ray: 0 }, .25); };
  // ── lighting it
  const solve = () => { if (!plan) { const S = M.carpet(P); plan = { quiet: S.quiet, x: M.even(P, S) }; } return plan; };
  const light = (px, py, X) => { // these keys, in rings around the finger
    const L = []; for (let i = 0; i < X.length; i++) if (X[i]) L.push([Math.hypot(i % P.n - px, Math.floor(i / P.n) - py), i]); L.sort((a, b) => a[0] - b[0]); const far = L.length ? L[L.length - 1][0] : 1; st.runs = { L, at: 0, t: 0, pace: far / clamp(.5 + P.n * .035, .6, 2.6), beat: 0, far }; g.sound.pop(2); };
  const press = i => { const j = i % P.n; keys[i] ^= 1; const hit = k => { if (k < 0 || k >= on.length || !P.on[k]) return; on[k] ^= 1; count[k]++; st.dirty.add(k); if (on[k]) { if (!hot[k]) st.flash.push(k); hot[k] = g.t + .07; } }; hit(i); if (j) hit(i - 1); if (j < P.n - 1) hit(i + 1); hit(i - P.n); hit(i + P.n); };
  const tidy = () => { const T = M.turns(P, keys); for (let i = 0; i < T.length; i++) if (P.on[i]) { count[i] = T[i]; st.dirty.add(i); } }; // the carpet as if it had been laid in one go
  const ended = () => {
    st.runs = null; tidy(); st.all = on.every((x, i) => x || !P.on[i]); const k = keys.reduce((a, b) => a + b, 0), q = solve().quiet.length; if (!st.all) { g.sound.note(0, .25, 0, 1.4); g.say('twice is nothing.'); return; }
    g.tween(st, { ray: 1 }, .5, ease.back); st.wide = 1; g.sound.chord([0, 2, 5, 7, 10, 12, 15], .05, .22); g.sound.bell(.1); st.mood = 'wow'; st.first++; const askew = q === 1 && keys.some((x, i) => x !== keys[i - i % P.n + P.n - 1 - i % P.n]), ways = askew ? 'two ways, and each is the other in a mirror. touch it again.' : q === 64 ? 'as many ways as there is rice on the chessboard, and one more.' : q ? `${many(1n << BigInt(q))} ways to light ${st.n < 5 ? 'this' : 'these ' + many(P.on.reduce((a, b) => a + b, 0))}. touch it again.` : `${keysOf(k)}, and no other way.`;
    if (!st.won && P.n >= BIG) { st.won = true; g.win({ say: 'nobody drew this. it is what the rule looks like.', words: ['carpet'] }); g.after(3.4, () => { g.tween(st, { icons: 1 }, .5, ease.back); g.sound.pop(4); }); st.after = ways; } else g.say(st.won ? st.after === null && !st.told++ ? 'yellow changed its mind once. red three times. white five.' : ways : st.first === 1 ? `${keysOf(k)}. now turn the wheel.` : P.n < BIG ? `${keysOf(k)}. turn it further.` : ways);
  };
  const touch = p => { // a finger on the glass
    if (st.runs) return; const x = clamp(Math.floor((p.x - B.x) / B.cell), 0, P.n - 1), y = clamp(Math.floor((p.y - B.y) / B.cell), 0, P.h - 1), S = solve(); g.say('');
    if (st.all) { count.fill(0); if (S.quiet.length) return light(x, y, M.toss(S.quiet, st.seed++)); g.tween(st, { ray: 0 }, .5); st.all = false; return light(x, y, keys.slice()); } light(x, y, S.x); };
  // ── the wheel
  const turn = d => { const n = clamp(st.n + d, LEAST, MOST); if (n === st.n) { st.spin = 0; return; } g.sound.tick(); g.sound.note(n % 24 / 2 | 0, .08, 0, .2); fresh(n); g.say(''); };
  const wheel = q => { const old = Math.floor(st.a / NOTCH); st.a += q; if ((st.n <= LEAST && q < 0) || (st.n >= MOST && q > 0)) { st.a -= q; st.spin = 0; return; } const now = Math.floor(st.a / NOTCH); if (now !== old) turn(now - old); };
  const flies = swarm(g, 8, () => st.all && !st.runs ? [0, 1, 2, 3, 4, 5].map(i => ({ x: B.cx + Math.cos(i * 1.05 + g.t * .1) * B.w * .42, y: B.cy + Math.sin(i * 1.05 + g.t * .1) * B.h * .42, r: 30 })) : [], 6);
  fresh(); g.say('nine lamps. touch the glass.'); g.ghost([{ from: { get x() { return B.cx; }, get y() { return B.cy; } } }]);
  const stone = c => { // arches inside arches: a long way in
    const F = g.full, a = [SOOT, '#140f09']; for (let i = 7; i >= 1; i--) { const Q = arch(i * 74 + 26); c.fillStyle = a[i % 2]; c.fill(Q); c.save(); c.clip(Q); c.setLineDash([3, 30 + i * 9]); c.lineWidth = 58; c.strokeStyle = i % 2 ? '#2c2115' : '#241b11'; c.stroke(arch(i * 74 - 4)); c.restore(); c.setLineDash([]); c.strokeStyle = i < 3 ? EDGE : '#3b2f21'; c.lineWidth = i < 3 ? 3 : 2.4; c.stroke(Q); } void F; };
  const arch = d => { const Q = new Path2D(), w = B.w / 2 + d, y = B.cy + B.h / 2 + 400, s = B.cy + (st.shape === 2 ? B.h * .1 : -B.h * .12), R = w * 1.55; Q.moveTo(B.cx - w, y); Q.lineTo(B.cx - w, s); const q = Math.acos((R - w) / R); Q.arc(B.cx - w + R, s, R, Math.PI, Math.PI + q); Q.arc(B.cx + w - R, s, R, -q, 0); Q.lineTo(B.cx + w, y); Q.closePath(); return Q; };
  const cog = (c, t) => {
    const { x, y, r } = B.D, n = 20, Q = new Path2D(), a0 = st.a; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, w = TAU / n; for (const [f, k] of [[-.27, .88], [-.17, 1], [.17, 1], [.27, .88]]) { const u = x + Math.cos(a + f * w) * r * k, v = y + Math.sin(a + f * w) * r * k; i || f > -.27 ? Q.lineTo(u, v) : Q.moveTo(u, v); } } Q.closePath(); c.lineJoin = 'round'; c.strokeStyle = COAL; c.lineWidth = 16; c.stroke(Q); c.fillStyle = COAL; c.fill(Q); c.strokeStyle = BONE; c.lineWidth = 5; c.stroke(Q); burst(c, x, y, r * .66, r * .83, 40, { color: BONE, w: 2.6, rot: a0, rough: .2, seed: 2 }); c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * .62, 0, TAU); c.stroke();
    const kx = x + Math.cos(a0 - .9) * r * .76, ky = y + Math.sin(a0 - .9) * r * .76, K = blob(kx, ky, r * .17, { n: 12 }); c.fillStyle = BLOOD; c.fill(K); c.strokeStyle = COAL; c.lineWidth = 9; c.stroke(K); c.strokeStyle = BONE; c.lineWidth = 4; c.stroke(K); c.fill(K); text(c, st.n, x, y + r * .04, r * .72, { color: BONE, weight: 800 }); void t; };
  const icon = (c, i, k) => { const { x, y, r } = B.icons[i], me = st.shape === i, Q = new Path2D(), q = r * .5 * k; if (i === 0) Q.rect(x - q, y - q, q * 2, q * 2); else if (i === 1) Q.arc(x, y, q * 1.12, 0, TAU); else { Q.moveTo(x - q * .9, y + q * 1.2); Q.lineTo(x - q * .9, y - q * .1); Q.quadraticCurveTo(x - q * .8, y - q, x, y - q * 1.4); Q.quadraticCurveTo(x + q * .8, y - q, x + q * .9, y - q * .1); Q.lineTo(x + q * .9, y + q * 1.2); Q.closePath(); } const D = blob(x, y, r * k, { n: 18, seed: i }); c.fillStyle = COAL; c.fill(D); c.strokeStyle = BONE; c.lineWidth = 3.5; c.stroke(D); c.fillStyle = me ? BRASS : COAL; c.fill(Q); c.lineJoin = 'round'; c.lineWidth = 3.5; c.stroke(Q); };
  const inside = p => p.x > B.x - 24 && p.x < B.x + B.w + 24 && p.y > B.y - 24 && p.y < B.y + B.h + 24;
  return { par: 6, box: () => Object.assign(B, { n: () => P.n, go: fresh, shapes: () => st.icons > .9, busy: () => !!st.runs }), // for whoever plays this room by machine
    down(p) { if (dist(p, B.D) < B.D.r * 1.22) { st.grab = { a: Math.atan2(p.y - B.D.y, p.x - B.D.x), v: 0, t: g.t, s: p, far: 0 }; st.spin = 0; return true; } const i = st.icons > .5 ? B.icons.findIndex(q => dist(p, q) < q.r * 1.35) : -1; if (i >= 0) { g.sound.pop(i + 2); fresh(st.n, i); g.say(['a window.', 'a rose window.', 'who is that in there?'][i]); return true; } if (inside(p)) touch(p); return true; },
    move(p) { const G = st.grab; if (!G) return true; const a = Math.atan2(p.y - B.D.y, p.x - B.D.x); let d = a - G.a; d -= Math.round(d / TAU) * TAU; if (dist(p, B.D) < 14) return true; G.a = a; G.far += Math.abs(d); const h = Math.max(.008, g.t - G.t); if (h > .008) { G.v = lerp(G.v, d / h, .5); G.t = g.t; } wheel(d); return true; },
    up(p) { const G = st.grab; st.grab = null; if (!G) return true; if (G.far < .06 && dist(p, G.s) < 14) turn(p.x < B.D.x ? -1 : 1); else if (g.t - G.t < .09) st.spin = clamp(G.v, -14, 14); return true; },
    key(k) { if (k === 'ArrowRight' || k === 'ArrowUp') turn(1); else if (k === 'ArrowLeft' || k === 'ArrowDown') turn(-1); else if (k === 'Enter' || k === ' ') touch({ x: B.cx, y: B.cy }); else if (st.icons > .5 && k === 'Tab') return false; else return false; return true; },
    resize() { lay(); cut(); },
    hint: () => !st.runs && (st.first && P.n < BIG || st.all) ? [{ from: { x: B.D.x + B.D.r * .75, y: B.D.y - B.D.r * .3 }, to: { x: B.D.x - B.D.r * .1, y: B.D.y + B.D.r * .8 } }] : [{ from: { x: B.cx, y: B.cy } }],
    update(dt) {
      if (Math.abs(st.spin) > .3) { wheel(st.spin * dt); st.spin *= Math.exp(-dt * 1.9); } else st.spin = 0; const R = st.runs;
      if (R) { R.t += dt; const far = R.t * R.pace; let any = 0; while (R.at < R.L.length && R.L[R.at][0] <= far) { press(R.L[R.at++][1]); any = 1; } if (any && g.t - R.beat > .055) { R.beat = g.t; const f = far / R.far; g.sound.note(Math.floor(f * 15), .1 + .1 * f, 0, .5); } if (R.at >= R.L.length) ended(); }
      st.flash = st.flash.filter(i => { if (hot[i] > g.t) return true; hot[i] = 0; st.dirty.add(i); return false; }); for (const i of st.dirty) stamp(i, on[i] && hot[i]); st.dirty.clear(); st.wide *= Math.exp(-dt * 1.6); flies.update(dt); if (st.after && st.icons > .9) { g.say(st.after); st.after = null; } },
    under(c, t) {
      const F = g.full; g.film('lamps-nave' + st.shape, 0, c => { c.fillStyle = '#0c0906'; c.fillRect(F.x, F.y, F.w, F.h); stone(c); });
      if (st.ray > .02) { const far = Math.hypot(F.w, F.h) * .62, r = Math.max(B.w, B.h) * .5, k = clamp(st.ray, 0, 1.2); burst(c, B.cx, B.cy, r * .6, r * .6 + (far - r * .6) * (.34 + .26 * k * st.wide + .4 * k), 110, { color: '#7a5c05', w: 9, rough: .24, seed: 5, rot: t * .01 }); burst(c, B.cx, B.cy, r * .6, r * .6 + (far - r * .6) * (.12 + .5 * st.wide) * k + r * .35 * k, 74, { color: BRASS, w: 7, rough: .4, seed: 8, rot: -t * .013 }); }
      const Q = hole(); c.lineJoin = 'miter'; c.miterLimit = 2; c.strokeStyle = BONE; c.lineWidth = 58; c.stroke(Q); c.strokeStyle = STONE; c.lineWidth = 50; c.stroke(Q); c.setLineDash([3.4, 30]); c.lineDashOffset = 17; c.strokeStyle = '#a8946f'; c.stroke(Q); c.setLineDash([]); c.lineDashOffset = 0; c.strokeStyle = BONE; c.lineWidth = 16; c.stroke(Q); c.strokeStyle = COAL; c.lineWidth = 9; c.stroke(Q); c.fillStyle = COAL; c.fill(Q);
      c.save(); c.clip(Q); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(glass, B.x, B.y, B.w, B.h); c.restore(); c.lineJoin = 'round';
    },
    over(c, t) { const m = B.me; hero(c, m.x, m.y, m.r, t, { look: { x: B.cx, y: B.cy }, face: g.tall ? 1 : -1, mood: st.all ? 'wow' : 'calm', gifts: g.gifts }); if (g.gifts.pet) { c.save(); c.translate(m.x - m.r * 2.3, m.y + m.r * .75); try { g.gifts.pet(c, m.r * .75, t, { face: 1, mood: 'calm' }); } catch { /* shy */ } c.restore(); } cog(c, t); if (st.icons > .02) for (let i = 0; i < 3; i++) icon(c, i, st.icons); flies.draw(c, t); },
  };
};
