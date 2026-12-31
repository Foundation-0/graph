// The last two rooms: floors. The same rule, four sides to every tile, and nobody to push but the grains.
import { TAU, clamp, dist, ease, hash, lerp } from '../util.js';
import { text } from '../ink.js';
import { BLOOD, BONE, BRASS, COAL, VERDIGRIS, burst, gaze, gouge } from './cut.js';
import { CRAB, Floor, SIDE, TRAYS, ZERO, film, slant } from './sand-maths.js';
import { DARK, DIM, DUNE, DUSK, OLD, TILE, crab, grain, lozenge } from './sand-props.js';

const RGB = [...TILE, BLOOD].map(h => (255 << 24 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0); // as the screen wants them: back to front
const sheet = (W, T) => { const c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'), d = x.createImageData(W, W), p = new Uint32Array(d.data.buffer); if (T) for (let i = 0; i < p.length; i++) p[i] = RGB[Math.min(4, T[i])]; x.putImageData(d, 0, 0); return { c, x, d, p }; };
const minis = new Map(), mini = T => { if (!minis.has(T)) minis.set(T, sheet(SIDE, T).c); return minis.get(T); };
const PIPS = [[], [[0, 0]], [[-.17, 0], [.17, 0]], [[0, -.17], [-.2, .16], [.2, .16]]];
// Tiles with their grains on them: x, y is the top left corner, s one tile.
export function tiles(c, T, n, x, y, s, { gap = 1.6, pips = true } = {}) {
  const P = [0, 1, 2, 3, 4].map(() => new Path2D()), D = new Path2D(), L = new Path2D(); for (let i = 0; i < T.length; i++) { const v = Math.min(4, T[i]), u = x + i % n * s, w = y + Math.floor(i / n) * s; P[v].rect(u + gap / 2, w + gap / 2, s - gap, s - gap); if (pips && v && v < 4) for (const [a, b] of PIPS[v]) lozenge(D, u + (.5 + a) * s, w + (.5 + b) * s, s * .13); if (v > 3) lozenge(L, u + s / 2, w + s / 2, s * .34); }
  P.forEach((p, v) => { c.fillStyle = [DARK, BONE, VERDIGRIS, BRASS, BLOOD][v]; c.fill(p); }); c.fillStyle = COAL; c.fill(D); c.fillStyle = BONE; c.fill(L);
}
// A border of teeth between two cuts, with an eye-shaped nail in every corner.
function frame(c, x, y, w, h, b, fill = OLD) {
  c.fillStyle = COAL; c.fillRect(x - b, y - b, w + b * 2, h + b * 2); const P = new Path2D(), k = Math.round(w / (b * .95)), m = Math.round(h / (b * .95)); for (let i = 0; i < k; i++) for (const [v, d] of [[y - 3, -1], [y + h + 3, 1]]) { P.moveTo(x + i * w / k, v); P.lineTo(x + (i + .5) * w / k, v + d * (b - 7)); P.lineTo(x + (i + 1) * w / k, v); P.closePath(); } for (let i = 0; i < m; i++) for (const [u, d] of [[x - 3, -1], [x + w + 3, 1]]) { P.moveTo(u, y + i * h / m); P.lineTo(u + d * (b - 7), y + (i + .5) * h / m); P.lineTo(u, y + (i + 1) * h / m); P.closePath(); } c.fillStyle = fill; c.fill(P);
  c.strokeStyle = BONE; c.lineJoin = 'miter'; c.lineWidth = 5; c.strokeRect(x - b, y - b, w + b * 2, h + b * 2); c.lineWidth = 3; c.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);
}

// ── the pile that does nothing
export function nought(g) {
  const n = SIDE, S = g.newStage({ move: false, physics: { home: 160, damp: 9 } }), st = { T: CRAB.slice(), busy: false, reel: null, rain: [], drip: [], diff: null, tries: 0, tried: new Set(), flip: null, fast: 1, toy: false, slant: 0 };
  const L = () => { const T = g.tall, side = T ? g.hw * 1.72 : g.hh * 1.78, s = side / n; return { side, s, x: 0, y: T ? -g.hh + side / 2 + 24 : -4, tray: T ? 146 : 156, r: T ? 50 : 56 }; };
  const seat = k => { const q = L(), T = g.tall, room = g.full.w / 2 - q.side / 2 - 24; return T ? { x: (k % 2 ? 1 : -1) * g.hw * .5, y: lerp(q.y + q.side / 2 + 52, g.hh, [.245, .765][k >> 1]) } : { x: (k % 2 ? 1 : -1) * (q.side / 2 + 24 + room * .5), y: (k >> 1 ? 1 : -1) * g.hh * .47 }; };
  const N = TRAYS.map((_, k) => { const p = seat(k); return S.node({ ...p, spot: () => seat(k), sx: p.x, sy: p.y, k, r: 84, note: k * 2, fed: 1, tip: 0 }); });
  const corner = () => { const q = L(); return { x: q.x - q.side / 2, y: q.y - q.side / 2, s: q.s }; }, cell = i => { const q = corner(); return { x: q.x + (i % n + .5) * q.s, y: q.y + (Math.floor(i / n) + .5) * q.s }; };
  // Waves are worked out beforehand, so the last ones can be slow.
  const run = async Z => { const R = film(n, st.T, Z), M = R.frames.length; st.reel = { F: R.frames, at: 0, f: 0 }; const T = clamp(M * .075, .3, 7.5); let was = 0; while (st.reel.f < 1) { await g.wait(1 / 60); st.reel.f = Math.min(1, st.reel.f + st.fast / 60 / T); const f = st.reel.f, at = Math.min(M - 1, Math.floor((f * f * (3 - 2 * f)) * M)); if (at === was) continue; st.reel.at = at; const A = R.frames[at], hot = A.reduce((s, v) => s + (v > 3), 0); if (hot && at % 2) { g.sound.note(hot * 7 % 11 - 3, clamp(.05 + hot / 300, 0, .17), 0, .22); } if (at % 3 === 0) g.sound.noise(.09, 900 + hot * 25, .05, 2200); spill(R.frames[was], A); was = at; } const E = R.frames[M - 1]; st.reel = null; return E; };
  const spill = (A, B) => { const lost = Math.min(9, Math.ceil((A.reduce((s, v) => s + v, 0) - B.reduce((s, v) => s + v, 0)) / 3)), q = L(), h = q.side / 2 + 16; for (let i = 0; i < lost && st.drip.length < 70; i++) { const u = (Math.random() * 2 - 1) * h, k = Math.floor(Math.random() * 4), [x, y, a, b] = [[u, -h, 0, -1], [u, h, 0, 1], [-h, u, -1, 0], [h, u, 1, 0]][k]; st.drip.push({ x: q.x + x, y: q.y + y, vx: a * 160 + (Math.random() - .5) * 60, vy: b * 160 - 40, t: 0 }); } };
  const pour = async nd => {
    if (st.busy) return; st.busy = true; st.fast = 1; const k = nd.k, Z = TRAYS[k], q = seat(k), t = L().tray / n, was = st.T; if (!st.toy) g.say(''); S.boop(nd, 1.2); g.tween(nd, { tip: 1 }, .25, ease.back); nd.fed = 0; g.sound.noise(.8, 3600, .16, 1200);
    for (let i = 0; i < Z.length; i++) if (Z[i]) { const b = cell(i); st.rain.push({ ax: q.x + (i % n - 7) * t, ay: q.y - L().r * .9 + (Math.floor(i / n) - 7) * t, bx: b.x, by: b.y, f: -hash(i, k) * .25 - .25, r: 5 + Z[i] * 1.6 }); } await g.wait(1.05); st.rain = []; g.tween(nd, { tip: 0 }, .3);
    const E = await run(Z), D = []; E.forEach((v, i) => { if (v !== was[i]) D.push(i); }); st.T = E;
    if (!D.length) { await g.wait(st.toy ? .2 : 1.1); if (!st.toy) for (const w of [.13, .1, .13, .3]) { st.wink = !st.wink; if (st.wink) g.sound.tick(); await g.wait(w); } /* the carpet knows */ N.forEach(m => { m.mood = 'wow'; }); nd.fed = 1; st.busy = false; if (st.toy) { g.say('nothing. again.'); g.after(1.2, () => N.forEach(m => { m.mood = 'calm'; })); return; } st.toy = true; N.forEach(m => { m.fed = 1; }); g.sound.chord([-7, -3, 0, 4], .16); g.win({ say: `${ZERO.reduce((a, b) => a + b)} grains went in. nothing happened.`, words: ['identity'] }); g.after(5, () => g.say('it works on any pile. tap the carpet, then pour.')); return; }
    if (st.toy) { nd.fed = 1; st.busy = false; g.say('that one did something.'); return; }
    st.diff = { D, f: 0 }; st.tries++; st.tried.add(k); nd.mood = 'sad'; g.sound.no(); g.say([`${D.length} tiles changed. not that one.`, `${D.length} changed. another.`, `${D.length} changed. there is one left.`][Math.min(2, st.tries - 1)]); await g.tween(st.diff, { f: 1 }, .4); await g.wait(1.7); st.diff = null; // and the crabs put it back
    for (let y = 0; y < n; y++) { for (let i = y * n; i < y * n + n; i++) st.T[i] = CRAB[i]; g.sound.tick(); await g.wait(.035); } nd.mood = 'calm'; st.busy = false; g.tween(st, { slant: 1 }, .8); if (st.tries < 3) g.say(['whatever falls: a long diagonal stays odd, or even.', 'so what changes nothing has an even one.'][st.tries - 1]);
  };
  S.on.tap = pour; S.on.drop = nd => pour(nd); S.on.keyTap = null;
  S.on.tapEmpty = p => { if (!st.toy || st.busy) return; const q = corner(), x = Math.floor((p.x - q.x) / q.s), y = Math.floor((p.y - q.y) / q.s); if (x < 0 || y < 0 || x >= n || y >= n) return; const Z = new Uint8Array(n * n); Z[y * n + x] = 1; st.busy = true; g.sound.pop(3); run(Z).then(E => { st.T = E; st.busy = false; }); };
  S.on.drawNode = (c, m) => { // a crab with a tray over its head
    const q = L(), s = q.tray, y = m.y - q.r * .9 - m.tip * 14 - m.squash * 40, spent = st.tried.has(m.k); c.save(); c.translate(m.x, m.y + s / 2 + q.r * .14); crab(c, q.r, g.t, { up: 1, mood: st.busy && m.mood === 'calm' ? (st.reel ? 'wow' : 'calm') : m.mood, face: m.k % 2 ? -1 : 1, look: st.reel ? { x: (m.k % 2 ? -1 : 1) * 300, y: -40 } : undefined }); c.restore();
    c.save(); c.translate(m.x, y); c.rotate(m.tip * .34 * (m.k % 2 ? -1 : 1)); c.fillStyle = COAL; c.fillRect(-s / 2 - 11, -s / 2 - 11, s + 22, s + 22); c.strokeStyle = BONE; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeRect(-s / 2 - 11, -s / 2 - 11, s + 22, s + 22); if (m.fed && !(spent && !st.toy)) { c.imageSmoothingEnabled = false; const T = TRAYS[m.k], k = st.toy ? 0 : st.slant; if (k) { c.fillStyle = DARK; c.fillRect(-s / 2, -s / 2, s, s); } c.globalAlpha = 1 - .72 * k; c.drawImage(mini(T), -s / 2, -s / 2, s, s); c.globalAlpha = 1; if (k) for (let i = 0; i < n * k; i++) { const b = s / n, d = b * 1.3, p = (i - 7) * b - d / 2; c.fillStyle = TILE[T[i * n + i]]; c.fillRect(p, p, d, d); } } else { c.fillStyle = DARK; c.fillRect(-s / 2, -s / 2, s, s); if (spent) { const X = new Path2D(), r = s * .34; gouge(X, -r, -r, r, r, 12); gouge(X, r, -r, -r, r, 12); c.fillStyle = BLOOD; c.fill(X); } } c.restore(); return true; };
  g.say('four trays of sand. one of them changes nothing.'); g.after(4.5, () => { if (!st.busy && !st.tries && !st.toy) g.say('tap a crab. it pours over the carpet.'); });
  return {
    par: 3, hint: () => st.busy ? [] : [{ from: N[2], to: () => ({ x: L().x, y: L().y }) }],
    down() { if (st.reel) { st.fast = 2.5; return true; } }, up() { st.fast = 1; },
    update(dt) { for (const q of st.rain) q.f += dt / .8; for (const q of st.drip) { q.t += dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } st.drip = st.drip.filter(q => q.t < 1.1); },
    under(c, t) {
      g.film('temple', 6, (c, t) => temple(g, c, t, L())); const q = corner(), A = st.reel ? st.reel.F[st.reel.at] : st.T; tiles(c, st.wink ? A.map((v, i) => v || (CRAB[i] ? v : 2)) : A, n, q.x, q.y, q.s);
      if (st.slant && !st.toy) { const P = new Path2D(); for (let i = 0; i < n * st.slant; i++) P.rect(q.x + i * q.s, q.y + i * q.s, q.s, q.s); c.lineJoin = 'miter'; c.strokeStyle = COAL; c.lineWidth = 9; c.stroke(P); c.strokeStyle = BONE; c.lineWidth = 4; c.stroke(P); }
      if (st.diff) { const P = new Path2D(), r = q.s * .36 * st.diff.f; for (const i of st.diff.D) { const p = cell(i); gouge(P, p.x - r, p.y - r, p.x + r, p.y + r, 7); gouge(P, p.x + r, p.y - r, p.x - r, p.y + r, 7); } c.fillStyle = BLOOD; c.fill(P); c.strokeStyle = COAL; c.lineWidth = 2; c.stroke(P); }
    },
    over(c) { if (st.slant && !st.toy) { const q = L(), x = q.x + q.side / 2 + 16, y = q.y + q.side / 2 + 16; c.fillStyle = COAL; c.strokeStyle = BONE; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 34 * st.slant, 0, TAU); c.fill(); c.stroke(); if (st.slant > .8) text(c, slant(n, st.reel ? st.reel.F[st.reel.at] : st.T), x, y + 2, 36, { color: BONE, weight: 800 }); } // how much lies on it
      const P = new Path2D(); for (const q of st.rain) { const f = clamp(q.f); if (q.f < 0) continue; lozenge(P, lerp(q.ax, q.bx, f), lerp(q.ay, q.by, f) - Math.sin(f * Math.PI) * 150, q.r * (f < 1 ? 1 : 0)); } for (const q of st.drip) lozenge(P, q.x, q.y, 9 * (1 - q.t / 1.1)); c.strokeStyle = COAL; c.lineWidth = 4; c.stroke(P); c.fillStyle = BRASS; c.fill(P); },
  };
}
function temple(g, c, t, q) { // two pillars, a rod, and a carpet that has seen things
  const F = g.full, h = q.side / 2, x = q.x - h, y = q.y - h, b = 20; burst(c, q.x, q.y, h * 1.12, Math.hypot(F.w, F.h) * .62, 90, { color: DUNE, w: 7, rough: .1, rot: t * .004 });
  if (!g.tall) for (const k of [-1, 1]) { const u = k * (h + 24 + (F.w / 2 - h - 24) * .5), w = (F.w / 2 - h) * .36, P = new Path2D(); c.fillStyle = DUSK; c.fillRect(u - w, F.y, w * 2, F.h); for (let i = 0; i < 7; i++) gouge(P, u - w + (i + .5) * w * 2 / 7, F.y - 20, u - w + (i + .5) * w * 2 / 7, F.y + F.h + 20, 5); c.fillStyle = DUNE; c.fill(P); }
  const P = new Path2D(); for (let i = 0; i < 46; i++) { const u = x - b + (i + .5) * (q.side + b * 2) / 46; gouge(P, u, y + q.side + b, u + Math.sin(t * 1.2 + i * .5) * 3, y + q.side + b + (i % 2 ? 24 : 32), 4.4); } c.fillStyle = BONE; c.fill(P); frame(c, x, y, q.side, q.side, b, BLOOD);
}

// ── one rule, one spot
const LINES = [[5, 'four is too many. off they go.'], [90, 'the same rule. keep holding.'], [1600, 'nobody is drawing this.'], [9000, 'every grain does one thing. it cannot see the others.'], [26000, 'and it does not matter in which order.'], [70000, 'nobody knows exactly what shape this is becoming.']];
export function mandala(g) {
  const st = { k: 40, zoom: null, cx: 0, cy: 0, n: 0, owe: 0, hold: null, held: 0, bg: 0, said: 0, clock: 0, won: false, key: 0, eyes: [], hiss: 0, lens: null }, S = g.newStage({ move: false, physics: { home: 160, damp: 9, unbound: true } });
  let W = 0, F, I, SP = 0; // SP: the floor's side in real pixels. A tile is always a whole number of them, or the weave would shimmer.
  const L = () => { const T = g.tall, side = T ? g.hw * 2 - 44 : g.hh * 2 - 44; const y = T ? -g.hh * .06 : 0, b = y + side / 2 + 19; return { side, x: 0, y, foot: T ? lerp(b, g.hh, .68) : g.hh * .7 }; }, px = () => g.dpr * g.s, least = () => Math.max(1, Math.floor(SP / W / .9)); // the sand stops short of the edge, so a tenth of the floor may lie under the frame
  const fit = () => { SP = Math.floor(L().side * px() / 2) * 2; if (!W) { W = Math.min(361, Math.floor(SP / Math.max(1, Math.round(SP / 271)))); W -= 1 - W % 2; F = new Floor(W); I = sheet(W); st.k = first(); I.p.fill(RGB[0]); I.x.putImageData(I.d, 0, 0); } st.k = Math.max(least(), Math.round(st.k)); st.bricks = null; }, first = () => Math.max(least(), Math.floor(SP / 9)); fit();
  const mid = () => { const q = L(); return { x: q.x, y: q.y }; }, where = p => { const q = mid(), k = st.k / px(), m = (W - 1) / 2; return { x: clamp(Math.round((p.x - q.x) / k + m + st.cx), 0, W - 1), y: clamp(Math.round((p.y - q.y) / k + m + st.cy), 0, W - 1) }; }, spot = v => { const q = mid(), k = st.k / px(), m = (W - 1) / 2; return { x: q.x + (v.x - m - st.cx) * k, y: q.y + (v.y - m - st.cy) * k }; };
  const onFloor = p => { const q = L(); return Math.abs(p.x - q.x) < q.side / 2 && Math.abs(p.y - q.y) < q.side / 2; };
  const begin = p => { let v = where(p); if (!st.n) { const m = (W - 1) / 2, k = st.k / px(), q = mid(); st.cx = -Math.round((p.x - q.x) / k); st.cy = -Math.round((p.y - q.y) / k); v = { x: m, y: m }; g.tween(st, { cx: 0, cy: 0 }, 2.4, ease.inOut); } st.hold = { v, s: p, loose: false }; st.held = 0; }; // wherever you begin is the middle of the world
  const paint = all => { const { w, h } = F, x0 = all ? 1 : clamp(F.x0, 1, W), x1 = all ? W : clamp(F.x1, 1, W), y0 = all ? 1 : clamp(F.y0, 1, W), y1 = all ? W : clamp(F.y1, 1, W), p = I.p; for (let y = y0; y <= y1; y++) { let i = y * w + x0, o = (y - 1) * W + x0 - 1; for (let x = x0; x <= x1; x++, i++, o++) { const v = h[i]; p[o] = RGB[v > 3 ? 4 : v]; } } I.x.putImageData(I.d, 0, 0, x0 - 1, y0 - 1, Math.max(1, x1 - x0 + 1), Math.max(1, y1 - y0 + 1)); };
  // Another floor: what was there before the sand decides what the sand becomes.
  const N = [0, 1, 2].map(i => S.node({ x: 0, y: 0, r: 46, i, note: i * 2, ghost: true, spot: () => perch(i) })), perch = i => { const q = L(); return g.tall ? { x: g.hw * (.16 + i * .33), y: q.foot } : { x: q.side / 2 + 19 + (Math.min(g.full.w / 2, g.hw * 1.2) - q.side / 2 - 19) * (.19 + i * .31), y: q.foot }; }, settleN = () => N.forEach(n => { const p = perch(n.i); Object.assign(n, { x: p.x, y: p.y, hx: p.x, hy: p.y, sx: p.x, sy: p.y }); }); settleN();
  const wipe = b => { st.bg = b; F.wipe(b); st.n = 0; st.owe = 0; st.hold = null; st.k = first(); st.cx = st.cy = 0; st.zoom = null; paint(true); g.sound.whoosh(.4); g.say(['an empty floor.', 'one on every tile already. pour.', 'two on every tile. it runs further.'][b]); };
  S.on.tap = n => wipe(n.i); S.on.drawNode = (c, n) => { if (!st.won) return true; c.save(); c.translate(n.x, n.y + 18); crab(c, 38, g.t + n.i, { up: 1, mood: st.bg === n.i ? 'happy' : 'calm', face: -1 }); c.restore(); const s = 21; c.fillStyle = TILE[n.i]; c.strokeStyle = COAL; c.lineWidth = 13; c.lineJoin = 'round'; c.strokeRect(n.x - s, n.y - 52, s * 2, s * 2); c.fillRect(n.x - s, n.y - 52, s * 2, s * 2); c.strokeStyle = BONE; c.lineWidth = 5; c.strokeRect(n.x - s, n.y - 52, s * 2, s * 2); return true; };
  const win = () => { st.won = true; g.win({ say: 'one rule, one spot, and a lot of sand.', words: ['sandpile'] }); N.forEach((n, i) => { g.after(1.5 + i * .2, () => { n.ghost = false; S.boop(n); g.sound.pop(i); }); }); g.after(5, () => g.say('pour in two places. or try another floor.')); };
  g.say('put a finger down, and hold it there.'); g.ghost([{ from: mid, hold: true }]);
  return {
    par: 2, hint: () => [{ from: mid, hold: true }], resize() { fit(); settleN(); if (st.zoom) st.zoom = null; },
    down(p) { if (onFloor(p)) { begin(p); return true; } }, move(p) { const H = st.hold; if (!H) return; if (!H.loose && dist(H.s, p) > 26) H.loose = true; if (H.loose && onFloor(p)) { H.v = where(p); st.cx = Math.round(st.cx); st.cy = Math.round(st.cy); } return true; }, up() { if (!st.hold) return; st.hold = null; const n = st.n; if (!st.won && n < 40000) g.after(2.2, () => { if (!st.hold && st.n === n) { g.say('there is a lot more sand. hold on.'); g.ghost([{ from: mid, hold: true }]); } }); return true; },
    key(k) { if (!st.won && k.startsWith('Arrow')) return true; /* the crabs are not there yet */ if (k !== ' ' && k !== 'Enter' || S.cursor) return; if (!st.hold) begin(mid()); st.key = .6; return true; },
    update(dt) {
      if (st.key > 0 && (st.key -= dt) <= 0) st.hold = null; const H = st.hold, slow = st.n < 260 && !st.bg;
      if (H && !st.won && (st.n > 130000 || (st.k <= least() && W / 2 - F.x0 > W * .45))) st.hold = null; // the glass is empty; let it settle, and look
      else if (H) { st.held += dt; const at = F.h[F.i(H.v.x, H.v.y)]; st.owe += at > 900 ? 0 : dt * Math.min(11000, 5 + st.n * .6); const q = Math.floor(st.owe); if (q) { st.owe -= q; F.pour(H.v.x, H.v.y, q); st.n += q; } st.hiss -= dt; if (st.hiss < 0) { st.hiss = .11; g.sound.noise(.17, 3000 + Math.random() * 900, .035 + Math.min(.05, st.n / 4e5), 1600); if (st.n > 20) g.sound.note(Math.floor(Math.random() * 5) * 2 - 4 + Math.min(8, Math.floor(Math.log2(st.n) / 2)), .06, 0, .5); } }
      if (slow) { if ((st.clock -= dt) < 0) { st.clock = .055; const m = F.wave(); if (m) g.sound.note(3 + m % 5, .08, 0, .2); } } else { const t0 = performance.now(); while (F.sweep() && performance.now() - t0 < 6.5); }
      paint(); const s = LINES[st.said]; if (s && st.n >= s[0] && !st.won) { g.say(s[1]); st.said++; }
      const m = (W + 1) / 2, far = Math.max(m - F.x0, F.x1 - m, m - F.y0, F.y1 - m), half = SP / st.k / 2; if (!st.zoom && st.n && far > half * (st.k > 2 ? .86 : .98) && st.k > least()) { const to = Math.max(least(), Math.min(st.k - 1, Math.round(st.k * .66))); st.zoom = to; g.sound.slide([190, 120], .5, .05); g.tween(st, { k: to }, .8, ease.inOut).then(() => { st.k = to; st.zoom = null; }); }
      if (!st.won && (st.n > 40000 && !H && !F.busy)) win();
    },
    under(c, t) {
      const q = L(), look = st.hold ? spot(st.hold.v) : g.pointer ?? undefined; g.film('stones', 1, (c, t) => { stones(g, c, t, st, q); frame(c, q.x - q.side / 2, q.y - q.side / 2, q.side, q.side, 19, OLD); }); g.film('eyes', 10, (c, t) => eyes(c, t, st, look));
      const D = g.dpr, X = Math.round((g.ox + q.x * g.s) * D), Y = Math.round((g.oy + q.y * g.s) * D), k = st.k, m = W / 2, whole = !st.zoom; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(X - SP / 2, Y - SP / 2, SP, SP); c.clip(); c.fillStyle = TILE[st.bg]; c.fillRect(X - SP / 2, Y - SP / 2, SP, SP); c.imageSmoothingEnabled = !whole && k < 4; const dx = X - (m + st.cx) * k, dy = Y - (m + st.cy) * k; c.drawImage(I.c, whole ? Math.round(dx) : dx, whole ? Math.round(dy) : dy, W * k, W * k); c.restore();
      const u = st.k / px(); if (u > 17) { const a = where({ x: q.x - q.side / 2, y: q.y - q.side / 2 }), b = where({ x: q.x + q.side / 2, y: q.y + q.side / 2 }), P = new Path2D(), G = new Path2D(), B = new Path2D(); c.save(); c.beginPath(); c.rect(q.x - q.side / 2, q.y - q.side / 2, q.side, q.side); c.clip(); for (let y = a.y; y <= b.y; y++) for (let x = a.x; x <= b.x; x++) { const v = F.h[F.i(x, y)], p = spot({ x, y }); G.rect(p.x - u / 2, p.y - u / 2, u, u); if (v > 3) lozenge(B, p.x, p.y, u * .36); else for (const [i, j] of PIPS[v]) lozenge(P, p.x + i * u, p.y + j * u, u * .13); } c.globalAlpha = clamp((u - 17) / 12); c.strokeStyle = COAL; c.lineWidth = 2; c.stroke(G); c.strokeStyle = DUNE; c.lineWidth = 1; if (!st.bg) c.stroke(G); c.fillStyle = COAL; c.fill(P); c.fillStyle = BONE; c.fill(B); c.restore(); }
    },
    over(c, t) { if (st.hold) glass(c, spot(st.hold.v), t, st); tally(g, c, st, L()); },
  };
}
// The hourglass that stands on your finger.
function glass(c, p, t, st) {
  const y = p.y - 96, a = Math.sin(t * 9) * .05, P = new Path2D(); for (let i = 0; i < 4; i++) { const f = (t * 3.4 + i / 4) % 1; lozenge(P, p.x + Math.sin(i * 5 + t * 20) * 2, lerp(y + 52, p.y, f), 7); } c.strokeStyle = COAL; c.lineWidth = 5; c.stroke(P); c.fillStyle = BRASS; c.fill(P);
  c.save(); c.translate(p.x, y); c.rotate(a); c.lineJoin = 'round'; const G = new Path2D('M-30 -50H30C30 -18 7 -12 7 0C7 12 30 18 30 50H-30C-30 18 -7 12 -7 0C-7 -12 -30 -18 -30 -50Z'); c.strokeStyle = COAL; c.lineWidth = 16; c.stroke(G); c.fillStyle = COAL; c.fill(G); c.save(); c.clip(G); c.fillStyle = BRASS; const f = t * .23 % 1; c.fillRect(-32, -44 + f * 36, 64, 46 - f * 36); c.beginPath(); c.moveTo(-32, 52); c.quadraticCurveTo(0, 46 - f * 46, 32, 52); c.fill(); c.restore(); c.strokeStyle = BONE; c.lineWidth = 5; c.stroke(G); c.beginPath(); c.moveTo(-36, -51); c.lineTo(36, -51); c.moveTo(-36, 51); c.lineTo(36, 51); c.lineWidth = 9; c.stroke(); c.restore();
}
function tally(g, c, st, q) { // how many so far, on a stone
  if (st.n < 4) return; const T = g.tall, w = T ? 232 : Math.min(236, g.full.w / 2 - q.side / 2 - 50), h = 104, x = T ? -g.hw + w / 2 + 16 : -(q.side / 2 + 19 + (Math.min(g.full.w / 2, g.hw * 1.2) - q.side / 2 - 19) * .5), y = q.foot, P = new Path2D(); P.roundRect(x - w / 2, y - h / 2, w, h, 14); c.fillStyle = COAL; c.fill(P); c.strokeStyle = BONE; c.lineWidth = 5; c.stroke(P); const s = st.n.toLocaleString('en'); text(c, s, x, y - 12, Math.min(46, w * 1.55 / s.length), { color: BRASS, weight: 800 }); text(c, 'grains', x, y + 28, 24, { color: BONE });
}
// Stones with an eye in each. They wake up one after another, and look where the sand falls.
function stones(g, c, t, st, q) {
  const F = g.full, T = g.tall, bw = T ? 158 : 150; burst(c, q.x, q.y, 10, Math.hypot(F.w, F.h) * .7, 80, { color: DUSK, w: 13, rough: .05, rot: t * .006 });
  st.bricks ??= (() => { // rows above the floor and below it on a tall screen, steps to both sides of it on a wide one. The foot stays clear for the count and the crabs
    const B = [], h = q.side / 2 + 19, top = q.y - h, end = q.y + h, add = (x, y, bh, n) => B.push({ x, y, h: bh, open: 0, seed: B.length, bare: n || Math.abs(y + bh / 2 - q.foot) < 74, far: Math.hypot(x - q.x, y + bh / 2 - q.y) });
    if (T) { const up = Math.max(1, Math.round((top + g.hh - 4) / 90)), bh = (top + g.hh - 4) / up; for (let j = 0; j < up; j++) for (let i = 0; i <= j; i++) add((i - j / 2) * bw, -g.hh + 4 + j * bh, bh); for (let y = end + 3, j = 0; y < F.y + F.h; y += 96, j++) for (let i = -3; i <= 3; i++) add((i + (j % 2) / 2) * bw, y, 96, y > g.hh - 40); }
    else for (let y = -g.hh + 4, j = 0; y < F.y + F.h; y += 88, j++) for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const x = h + 3 + (i + .5 - (j % 2) / 2) * bw; if (x - bw / 2 > F.w / 2 || x + bw / 2 > h + bw * 1.2 + j * bw * .36) continue; add(k * x, y, 88, x - h < bw * .4 || y > g.hh - 40); }
    const V = B.filter(b => !b.bare).sort((a, b) => a.far - b.far); V.forEach((b, i) => { b.at = 10 ** (.9 + 3.9 * i / V.length); }); return B; })();
  const bricks = new Path2D(), nick = new Path2D(); for (const b of st.bricks) { const bh = b.h; bricks.rect(b.x - bw / 2 + 2, b.y + 2, bw - 4, bh - 4); for (let k = 0; k < 3; k++) { gouge(nick, b.x - bw / 2 + 6, b.y + 14 + k * 9, b.x - bw / 2 + 26 - k * 6, b.y + 14 + k * 9, 2); gouge(nick, b.x + bw / 2 - 6, b.y + bh - 14 - k * 9, b.x + bw / 2 - 26 + k * 6, b.y + bh - 14 - k * 9, 2); } } c.fillStyle = '#0f191b'; c.fill(bricks); c.strokeStyle = '#2b4347'; c.lineWidth = 3; c.stroke(bricks); c.fillStyle = '#2b4347'; c.fill(nick);
}
function eyes(c, t, st, look) {
  for (const b of st.bricks ?? []) if (!b.bare) { b.open += ((st.n > b.at ? 1 : 0) - b.open) * .3; const blink = (t * .6 + b.seed * .37) % 4.1 < .12 ? .02 : 1; gaze(c, b.x, b.y + b.h / 2, 38, { open: Math.max(.03, b.open * .9 * blink), look, t: t + b.seed, iris: b.seed % 3 ? VERDIGRIS : BRASS, line: b.open > .5 ? BONE : DIM }); }
}
