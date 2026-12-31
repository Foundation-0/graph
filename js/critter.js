// The dots. A dot is somebody. Traits come from the seed, feelings from the mood.
import { TAU, clamp, hash, rng } from './util.js';
import { INK, PAPER, blob, boil, eye, eyesOf, pen, print, text } from './ink.js';

const cache = new Map();
export function traits(seed) {
  if (!cache.has(seed)) {
    const r = rng(seed + 77), pick = a => a[Math.floor(r() * a.length)];
    cache.set(seed, {
      shape: pick(['dot', 'dot', 'blob', 'blob', 'egg', 'flower', 'square', 'tri', 'cloud', 'petal']),
      eyes: pick([1, 2, 2, 2, 2, 3]), gap: .3 + r() * .14, size: .2 + r() * .1, odd: r() < .4 ? .72 : 1, y: -.18 + r() * .14,
      top: pick(['none', 'none', 'tuft', 'ears', 'antenna', 'horn', 'curl', 'none']), mark: pick(['none', 'none', 'cheeks', 'spots', 'belly', 'stripe']), phase: r() * 10, teeth: r() < .3,
    });
  }
  return cache.get(seed);
}
// n: {x, y, r, color, seed, mood, shape?, squash?, hop?, tilt?, face?, glyph?, alpha?, awake?}
//   mood: calm happy sad wow sleep dizzy grr love
//   glyph: a character drawn on the belly instead of a mouth
//   face: false hides the face (plain dot)
export function critter(ctx, n, t, { look, line = INK } = {}) {
  const T = traits(n.seed ?? 1), r = n.r, sq = n.squash ?? 0, mood = n.mood ?? 'calm';
  const breathe = Math.sin(t * 2.2 + T.phase) * .018 * boil.amp, sx = 1 + sq + breathe, sy = 1 - sq - breathe;
  ctx.save();
  if (n.alpha !== undefined) ctx.globalAlpha *= n.alpha;
  ctx.translate(n.x, n.y - (n.hop ?? 0)); ctx.rotate((n.tilt ?? 0) + (mood === 'happy' ? Math.sin(t * 9 + T.phase) * .07 * boil.amp : 0));
  ctx.scale(sx, sy);
  const lw = clamp(r * .11, 1.6, 5), shape = n.shape ?? T.shape, detail = r > 13;
  if (detail && n.face !== false) top(ctx, T.top, r, t + T.phase, n.color, line, lw);
  const body = blob(0, 0, r, { shape, seed: n.seed ?? 1, n: r < 12 ? 10 : 20, amp: pen.still ? 0 : .022 });
  if (pen.dot && r > 7 && n.color?.[0] === '#') pen.dot(ctx, body, { r, color: n.color, line, lw, seed: n.seed ?? 1, shape }); else print(ctx, body, { fill: n.color ?? PAPER, line, lw, off: clamp(r * .09, 0, 4) });
  if (n.face !== false && r > 7) {
    if (detail) mark(ctx, T.mark, r, body, line);
    face(ctx, n, T, r, t, mood, look, lw);
  }
  if (n.glyph != null) text(ctx, String(n.glyph), 0, r * (n.face === false ? .05 : .42), r * (n.face === false ? 1 : .62), { color: line, weight: 800 });
  ctx.restore();
}
function top(ctx, kind, r, t, color, line, lw) {
  ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const s = Math.sin(t * 3) * .12 * boil.amp;
  if (kind === 'tuft') for (const a of [-.35, 0, .35]) { ctx.beginPath(); ctx.moveTo(a * r * .5, -r * .9); ctx.quadraticCurveTo(a * r, -r * 1.2, (a * 1.5 + s) * r, -r * 1.38); ctx.stroke(); }
  if (kind === 'antenna') { ctx.beginPath(); ctx.moveTo(0, -r * .9); ctx.quadraticCurveTo(s * r, -r * 1.2, s * 2 * r, -r * 1.45); ctx.stroke(); print(ctx, blob(s * 2 * r, -r * 1.5, r * .15, { n: 8 }), { fill: color, line, lw, off: 0 }); }
  if (kind === 'horn') print(ctx, new Path2D(`M${-r * .22} ${-r * .85} L${s * r * .4} ${-r * 1.45} L${r * .22} ${-r * .85} Z`), { fill: PAPER, line, lw, off: 1 });
  if (kind === 'ears') for (const k of [-1, 1]) print(ctx, blob(k * r * .62, -r * .8, r * .3, { n: 10, seed: k + 3, sy: 1.25, rot: k * (.5 + s) }), { fill: color, line, lw, off: 1 });
  if (kind === 'curl') { ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU * 1.4, q = r * .3 * (1 - i / 18); ctx.lineTo(Math.sin(a) * q + s * r, -r * 1.18 + Math.cos(a) * q); } ctx.stroke(); }
}
function mark(ctx, kind, r, body, line) {
  ctx.save(); ctx.fillStyle = line; ctx.globalAlpha *= .85;
  if (kind === 'cheeks') { ctx.globalAlpha *= .35; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * r * .6, r * .2, r * .15, r * .1, 0, 0, TAU); ctx.fill(); } }
  if (kind === 'spots') { ctx.clip(body); for (let i = 0; i < 6; i++) { const a = i * 2.4 + .6; ctx.beginPath(); ctx.arc(Math.cos(a) * r * .8, Math.sin(a) * r * .8, r * (.06 + .035 * (hash(i, 3) + 1)), 0, TAU); ctx.fill(); } }
  if (kind === 'belly') { ctx.clip(body); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.ellipse(0, r * .95, r * .62, r * .5, 0, 0, TAU); ctx.fill(); }
  if (kind === 'stripe') { ctx.clip(body); ctx.globalAlpha *= .8; ctx.strokeStyle = line; ctx.lineWidth = r * .09; for (const y of [.62, .82]) { ctx.beginPath(); ctx.moveTo(-r, r * y); ctx.quadraticCurveTo(0, r * (y + .16), r, r * y); ctx.stroke(); } }
  ctx.restore();
}
function face(ctx, n, T, r, t, mood, look, lw) {
  const L = look ? { x: (look.x - n.x) / 160, y: (look.y - n.y) / 160 } : { x: Math.sin(t * .7 + T.phase), y: Math.cos(t * .9 + T.phase) * .5 };
  const blink = (t * .9 + T.phase) % 4.3 < .13 ? 1 : 0;
  const lid = mood === 'sleep' ? 1 : mood === 'love' ? 1 : blink || ({ sad: .3, grr: .35, happy: 0, wow: 0 }[mood] ?? .08), big = mood === 'wow' ? 1.25 : 1;
  const xs = T.eyes === 1 ? [0] : T.eyes === 2 ? [-T.gap, T.gap] : [-.46, 0, .46], er = r * T.size * (T.eyes === 1 ? 1.55 : T.eyes === 3 ? .82 : 1) * big;
  xs.forEach((x, i) => {
    const R = er * (i === 1 && T.eyes === 2 ? T.odd : 1), y = r * T.y - (T.eyes === 3 && i === 1 ? r * .12 : 0);
    if (mood === 'dizzy') { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, lw * .7); ctx.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU * 2 + t * 5, q = R * k / 14; ctx.lineTo(x * r + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.stroke(); return; }
    eye(ctx, x * r, y, R, L, lid);
    if (mood === 'grr') { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x * r - R, y - R * (x <= 0 ? 1.4 : .6)); ctx.lineTo(x * r + R, y - R * (x < 0 ? .6 : 1.4)); ctx.stroke(); }
  });
  if (n.glyph != null || r < 11) return;
  ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = Math.max(1.5, lw * .75); ctx.lineCap = 'round'; ctx.beginPath();
  const y = r * .42, w = r * .24;
  if (mood === 'happy' || mood === 'love') {
    ctx.moveTo(-w * 1.3, y - r * .06); ctx.quadraticCurveTo(0, y + r * .5, w * 1.3, y - r * .06); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (T.teeth) { ctx.fillStyle = '#fff'; ctx.fillRect(-r * .07, y - r * .05, r * .14, r * .12); }
  } else if (mood === 'sad') { ctx.arc(0, y + w * .9, w * .8, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke(); }
  else if (mood === 'wow') { ctx.ellipse(0, y + r * .06, r * .12, r * .17, 0, 0, TAU); ctx.fill(); }
  else if (mood === 'sleep') { ctx.arc(0, y, r * .07 * (1.5 + Math.sin(t * 2)), 0, TAU); ctx.stroke(); }
  else if (mood === 'grr' || mood === 'dizzy') { for (let i = 0; i <= 6; i++) ctx.lineTo(-w + i * w / 3, y + (i % 2 ? -1 : 1) * r * .05); ctx.stroke(); }
  else { ctx.arc(0, y - w * .5, w * .75, .2 * Math.PI, .8 * Math.PI); ctx.stroke(); }
}

// The hero: a black dot with legs. gifts = array of draw(ctx, r, t, feet) picked up along the way.
export function hero(ctx, x, y, r, t, { step = 0, walking = false, face: dir = 1, mood = 'calm', look, gifts = [], squash = 0, hop = 0, rot = 0 } = {}) {
  ctx.save(); ctx.translate(x, y - hop); ctx.rotate(rot);
  const bounce = walking ? Math.abs(Math.sin(step)) * r * .16 : Math.sin(t * 2.4) * r * .03 * boil.amp;
  // legs
  const L = [0, Math.PI].map(p => { const s = walking ? Math.sin(step + p) : 0, l = walking ? Math.max(0, Math.cos(step + p)) : 0; return { hx: (p ? 1 : -1) * r * .32, fx: (p ? 1 : -1) * r * .34 + s * r * .5 * dir, fy: r * 1.55 - l * r * .3 }; });
  for (const [c, w] of [[PAPER, r * .42], [INK, r * .17]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const l of L) { ctx.beginPath(); ctx.moveTo(l.hx, r * .7 - bounce); ctx.lineTo((l.hx + l.fx) / 2 + dir * r * .1, (r * .7 + l.fy) / 2); ctx.lineTo(l.fx, l.fy); ctx.lineTo(l.fx + dir * r * .26, l.fy); ctx.stroke(); } }
  ctx.translate(0, -bounce); ctx.scale(1 + squash, 1 - squash);
  const { who: W, hat, nose, hand } = gifts, dressed = f => { if (!f) return; ctx.save(); try { f(ctx, r, t, o); } catch { /* a gift must never break the hero */ } ctx.restore(); };
  ctx.save(); for (const g of gifts) { ctx.save(); try { g(ctx, r, t, L.map(l => ({ fx: l.fx, fy: l.fy + bounce })), !!hand); } catch { /* nor may a present */ } ctx.restore(); } ctx.restore();
  const lk = look ? { x: (look.x - x) / 160, y: (look.y - y) / 160 } : { x: dir * .8, y: Math.sin(t) * .3 }, lid = mood === 'sleep' ? 1 : (t * .8) % 3.9 < .12 ? 1 : 0, o = { mood, dir, lk, lid, walking, step }; // who: somebody else in the same shoes (js/wardrobe.js). hat, nose, hand: what is worn over that (js/closet.js)
  dressed(hand);
  const body = () => {
    if (W) return dressed(W); const b = blob(0, 0, r, { seed: 9, n: 18, amp: .02 });
    ctx.strokeStyle = PAPER; ctx.lineWidth = r * .26; ctx.stroke(b); ctx.fillStyle = INK; ctx.fill(b); heroFace(ctx, r, o);
  };
  if (nose) { o.eyes = eyesOf(ctx, body); dressed(nose); } else body();
  dressed(hat); ctx.restore();
}
// The hero's two uneven eyes and its mouth. color: of the mouth and of shut eyes.
export function heroFace(ctx, r, { mood = 'calm', dir = 1, lk = { x: 0, y: 0 }, lid = 0 } = {}, color = '#fff', rim = INK) {
  const k = mood === 'wow' ? 1.2 : 1;
  eye(ctx, -r * .3 + dir * r * .1, -r * .12, r * .36 * k, lk, lid, '#fff', lid ? color : rim);
  eye(ctx, r * .4 + dir * r * .06, -r * .16, r * .26 * k, lk, lid, '#fff', lid ? color : rim);
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = r * .09; ctx.lineCap = 'round'; ctx.beginPath();
  if (mood === 'happy') { ctx.arc(dir * r * .08, r * .34, r * .24, 0, Math.PI); ctx.closePath(); ctx.fill(); }
  else if (mood === 'wow') { ctx.ellipse(dir * r * .08, r * .5, r * .1, r * .15, 0, 0, TAU); ctx.fill(); }
  else if (mood === 'sad') { ctx.arc(dir * r * .08, r * .62, r * .18, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke(); }
  else { ctx.arc(dir * r * .08, r * .34, r * .17, .15 * Math.PI, .85 * Math.PI); ctx.stroke(); }
}
