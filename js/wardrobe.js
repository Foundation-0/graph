// The pictures of everything in js/looks.js: who walks, what is left behind, what the map is drawn on.
import { TAU, clamp, hash, lerp, rng } from './util.js';
import { INK, PAPER, blob, boil, eye, saw, text } from './ink.js';
import * as P from './deep/plane.js';
import { BLOOD, BONE, BRASS, COAL, LAPIS, ROSE, VERDIGRIS } from './deep/cut.js';

const once = f => { let v; return () => v ??= f(); }; // things worked out the first time somebody looks

// ── who walks. (ctx, r, t, o): the body and face, in place of the black circle. The legs under it belong to hero(); so do the shoes.
// Everybody is cut out of paper: a pale edge outside the ink one, so that they read on yellow, on blue and in the dark.
const pen = (c, w, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; };
function skin(c, r, B, fill, { lw = .1, line = INK, paper = PAPER } = {}) { pen(c, r * (lw + .26), paper); c.stroke(B); if (fill) { c.fillStyle = fill; c.fill(B); } pen(c, r * lw, line); c.stroke(B); }
// Legs start at the hips of a round body. Whoever is thinner there grows them a little further up: [x, y] for the left one and the right one.
function hips(c, r, ...L) { for (const [col, w, y0] of [[PAPER, .42, .56], [INK, .17, .82]]) { pen(c, r * w, col); L.forEach(([x, y], i) => { c.beginPath(); c.moveTo((i ? .32 : -.32) * r, r * y0); c.lineTo(x * r, y * r); c.stroke(); }); } }
// Any number of eyes, anywhere, and a mouth. E: [x, y, size]. droop: lids that hang. All in shares of r.
function mug(c, r, o, E, [mx, my, mw], { color = INK, rim = INK, droop = 0, fat = 0 } = {}) {
  const { mood, lk, lid } = o, shut = mood === 'sleep' || lid > .85, wide = mood === 'wow' ? 1.2 : 1, l = shut ? 1 : Math.max(droop * (mood === 'wow' ? 0 : 1), mood === 'sad' ? .3 : 0);
  for (const [x, y, s] of E) eye(c, x * r, y * r, s * r * wide, lk, l, '#fff', shut ? color : rim);
  if (!mw) return; const x = mx * r, y = my * r, w = mw * r; pen(c, Math.max(r * .085, w * .22) + r * fat, color); c.fillStyle = color; c.beginPath();
  if (mood === 'happy') { c.moveTo(x - w, y - w * .2); c.quadraticCurveTo(x, y + w * 1.9, x + w, y - w * .2); c.closePath(); c.fill(); c.stroke(); }
  else if (mood === 'wow') { c.ellipse(x, y + w * .3, w * .45, w * .62, 0, 0, TAU); c.fill(); if (fat) c.stroke(); }
  else if (mood === 'sad') { c.arc(x, y + w * .8, w * .8, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); }
  else if (mood === 'sleep') { c.arc(x, y, w * .3, 0, TAU); c.stroke(); }
  else { c.arc(x, y - w * .6, w * .85, .2 * Math.PI, .8 * Math.PI); c.stroke(); }
}
const WOOL = once(() => Array.from({ length: 5 }, (_, k) => { const W = new Path2D(), a = [.3, 1.5, 2.5, .9, 2][k], q = Math.cos(a), s = Math.sin(a); for (let i = -4; i <= 4; i++) { const v = i * .21, h = 1.1, b = (1 - v * v) * .34; W.moveTo(-h * q - v * s, -h * s + v * q); W.quadraticCurveTo(-(v + b) * s, (v + b) * q, h * q - v * s, h * s + v * q); } return W; }));
// Everything there is, flat, once: three steps of the plane under the paper. Turning it round is all that is left to do.
const PLANE = once(() => {
  const V = P.weave(4), at = V.map(v => P.flat(v.p)), lines = new Path2D(), faces = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()], dots = new Path2D(), mid = L => { const s = [0, 1, 2].map(n => L.reduce((a, p) => a + p[n], 0)), m = Math.sqrt(s[2] ** 2 - s[0] ** 2 - s[1] ** 2); return P.flat(s.map(n => n / m)); };
  V.forEach((v, i) => {
    const used = new Set(v.N.filter(j => j < i).map(j => V[j].tint)); v.tint = 0; while (used.has(v.tint)) v.tint++;
    for (const j of v.N) if (j > i) { const m = P.flat(P.between(v.p, V[j].p, .5)), a = at[i], b = at[j]; lines.moveTo(a.x, a.y); lines.quadraticCurveTo(2 * m.x - (a.x + b.x) / 2, 2 * m.y - (a.y + b.y) / 2, b.x, b.y); }
    if (v.d > 0 && v.d < 4) { const F = faces[v.tint % 5]; v.N.forEach((j, k) => { const p = mid([v.p, V[j].p, V[v.N[(k + 1) % v.N.length]].p]); k ? F.lineTo(p.x, p.y) : F.moveTo(p.x, p.y); }); F.closePath(); }
    if (v.d < 4) { const s = P.size(at[i]) * .07; dots.moveTo(at[i].x + s, at[i].y); dots.arc(at[i].x, at[i].y, s, 0, TAU); }
  });
  return { lines, faces, dots };
});
// Painted once, large and small, and from then on only turned.
const stamp = (px, r, f) => { const S = document.createElement('canvas'), x = S.getContext('2d'); S.width = S.height = px; x.setTransform(px / 2 / r, 0, 0, px / 2 / r, px / 2, px / 2); f(x); return S; }; // a picture of everything within r of the middle
const plane = fine => stamp(fine ? 640 : 128, 1, c => { const E = PLANE(); E.faces.forEach((F, i) => { c.fillStyle = [BLOOD, BRASS, VERDIGRIS, LAPIS, ROSE][i]; c.fill(F); }); if (fine) { pen(c, .012, COAL); c.stroke(E.lines); } pen(c, fine ? .03 : .045, COAL); for (const F of E.faces) c.stroke(F); if (fine) { c.fillStyle = BONE; c.fill(E.dots); } }), FINE = once(() => plane(true)), COARSE = once(() => plane(false));
function everything(c, r, turn) { c.save(); c.rotate(turn); c.drawImage(r > 24 ? FINE() : COARSE(), -r, -r, 2 * r, 2 * r); c.restore(); }

const HEADS = ['#ff5136', '#ffd400', '#00b8a9', '#ff5fa2', '#3f6bff', '#86d63f', '#ff9326', '#b79cff', '#7ed9ff', '#fffdf6'];
export const WHO = { __proto__: null, // looked up by names out of a save, which may be anything
  // Kasimir painted one in 1915. It has cracked a little since, and is not amused.
  square(c, r, t, o) {
    c.rotate(-.05 + (o.walking ? Math.sin(o.step) * .1 : Math.sin(t * 1.1) * .02)); const w = i => hash(i, boil.f) * r * .02 * boil.amp, q = r * .9, B = new Path2D(`M${-q + w(1)} ${-q + w(2)}L${q + w(3)} ${-q * .96 + w(4)}L${q * .97 + w(5)} ${q * .93 + w(6)}L${-q * .96 + w(7)} ${q * .9 + w(8)}Z`); skin(c, r, B, INK);
    if (r > 18) { pen(c, r * .025, '#5a4d44'); c.stroke(new Path2D(`M${-q * .9} ${q * .2}l${q * .2} ${q * .1}l${-q * .02} ${q * .24}l${q * .22} ${q * .14}M${q * .95} ${-q * .7}l${-q * .2} ${q * .08}l${-q * .04} ${-q * .22}M${q * .9} ${q * .5}l${-q * .18} ${q * .06}l${-q * .05} ${q * .2}`)); }
    // square eyes with square ideas in them, and a lid to say so
    const m = Math.max(1, Math.hypot(o.lk.x, o.lk.y)), shut = o.lid > .85, big = o.mood === 'wow', L = shut ? 1 : { calm: .34, sad: .5, happy: .2 }[o.mood] ?? 0;
    for (const [x, y, s] of [[-.34 + o.dir * .08, -.2, .31], [.4 + o.dir * .05, -.22, .24]]) {
      const X = x * r, Y = y * r, S = s * r * (big ? 1.14 : 1); saw(c, X, Y, S); if (shut) { pen(c, r * .09, '#fff'); c.beginPath(); c.moveTo(X - S, Y); c.lineTo(X + S, Y); c.stroke(); continue; }
      c.fillStyle = '#fff'; c.fillRect(X - S, Y - S + 2 * S * L, 2 * S, 2 * S * (1 - L)); c.save(); c.beginPath(); c.rect(X - S, Y - S + 2 * S * L, 2 * S, 2 * S * (1 - L)); c.clip(); c.fillStyle = INK; c.fillRect(X + o.lk.x / m * S * .42 - S * .5, Y + S * .12 + o.lk.y / m * S * .4 - S * .5, S, S); c.fillStyle = '#fff'; c.fillRect(X + o.lk.x / m * S * .42 + S * .06, Y + S * .12 + o.lk.y / m * S * .4 - S * .36, S * .26, S * .26); c.restore();
    }
    const x = o.dir * r * .08, y = r * .45, k = r * .24; pen(c, r * .09, '#fff'); c.lineJoin = 'miter'; c.beginPath(); c.fillStyle = '#fff'; if (o.mood === 'happy') { c.rect(x - k, y - k * .4, 2 * k, k * .95); c.fill(); } else if (big) { c.rect(x - k * .4, y - k * .2, k * .8, k * .8); c.fill(); } else if (o.mood === 'sad') { c.moveTo(x - k, y + k * .5); c.lineTo(x - k, y); c.lineTo(x + k, y); c.lineTo(x + k, y + k * .5); c.stroke(); } else { c.moveTo(x - k, y); c.lineTo(x + k, y); c.stroke(); }
  },
  // The negative. Black eyes, white pupils, and the light left on inside.
  hollow(c, r, t, o) {
    const B = blob(0, 0, r * .93, { seed: 9, n: 18, amp: .02 }), m = Math.max(1, Math.hypot(o.lk.x, o.lk.y)), k = o.mood === 'wow' ? 1.2 : 1; skin(c, r, B, PAPER, { lw: .17 }); pen(c, r * .045, '#d8cbb0'); c.beginPath(); c.arc(0, 0, r * .72, 2.5, 3.6); c.stroke(); c.beginPath(); c.arc(0, 0, r * .72, 3.8, 4.1); c.stroke();
    for (const [x, y, s] of [[-.3 + o.dir * .1, -.12, .36], [.4 + o.dir * .06, -.16, .26]]) { const X = x * r, Y = y * r, S = s * r * k; saw(c, X, Y, S); if (o.lid > .85) { pen(c, r * .1); c.beginPath(); c.arc(X, Y - S * .3, S * .8, .2 * Math.PI, .8 * Math.PI); c.stroke(); continue; } c.fillStyle = INK; c.beginPath(); c.arc(X, Y, S, 0, TAU); c.fill(); c.fillStyle = PAPER; c.beginPath(); c.arc(X + o.lk.x / m * S * .42, Y + o.lk.y / m * S * .42, S * .44, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(X + o.lk.x / m * S * .42 - S * .14, Y + o.lk.y / m * S * .42 - S * .14, S * .13, 0, TAU); c.fill(); }
    mug(c, r, { ...o, lid: 0 }, [], [o.dir * .08, .42, .2]);
  },
  // A line, and whoever is at the ends of it. One leg each, so it goes up and down.
  twins(c, r, t, o) {
    const s = o.walking ? Math.sin(o.step) : -1 + Math.sin(t * 1.3) * .22, a = { x: -.66, y: .1 - s * .3 }, b = { x: .64, y: .06 + s * .3 }, R = .46; hips(c, r, [a.x * .8, a.y], [b.x * .8, b.y]);
    const wire = L => { for (const [col, w] of L) { pen(c, r * w, col); c.beginPath(); c.moveTo(a.x * r, a.y * r); c.quadraticCurveTo(0, (a.y + b.y) / 2 * r + r * .1, b.x * r, b.y * r); c.stroke(); } }; wire([[PAPER, .52], [INK, .3], ['#ffd400', .13]]);
    c.fillStyle = PAPER; for (const p of [a, b]) { c.beginPath(); c.arc(p.x * r, p.y * r, r * (R + .17), 0, TAU); c.fill(); } wire([[INK, .3], ['#ffd400', .13]]);
    [[a, INK, PAPER, 1], [b, '#ff4f9a', INK, .86]].forEach(([p, fill, ink, k], i) => { c.save(); c.translate(p.x * r, p.y * r); skin(c, r, blob(0, 0, r * R * k, { seed: 9 + i, n: 14, amp: .03 }), fill, { lw: .09, paper: 'transparent' }); mug(c, r, i && o.lid && o.mood !== 'sleep' ? { ...o, lid: 0 } : o, [[o.dir * .06, -.1, .23 * k + .02]], [o.dir * .05, .24, .13], { color: ink }); c.restore(); });
  },
  // Began somewhere, went round, and bit its own tail to be sure.
  loop(c, r, t, o) {
    const R = r * .69, d = o.dir, wag = Math.sin(t * (o.mood === 'happy' ? 14 : 3)) * .05, B = new Path2D(), n = 26, A = [], C = [], a0 = -2.1, a1 = a0 + TAU - .5 + wag; // from the neck round to the tip of the tail, thinner and thinner
    c.save(); c.scale(d, 1); for (let i = 0; i <= n; i++) { const f = i / n, a = lerp(a0, a1, f), w = r * (f > .8 ? lerp(.2, .06, (f - .8) / .2) : .22) * (1 + .03 * boil.amp * hash(i, 5, boil.f)); A.push([Math.cos(a) * (R + w), Math.sin(a) * (R + w)]); C.unshift([Math.cos(a) * (R - w), Math.sin(a) * (R - w)]); } [...A, ...C].forEach(([x, y], i) => i ? B.lineTo(x, y) : B.moveTo(x, y)); B.closePath();
    skin(c, r, B, '#00b8a9'); c.fillStyle = PAPER; for (let i = 2; i < 11; i++) { const a = lerp(a0, a1, i / 13); c.beginPath(); c.ellipse(Math.cos(a) * R, Math.sin(a) * R, r * .055, r * .12 * (1 - i / 22), a - TAU / 4, 0, TAU); c.fill(); }
    // the head comes last and holds on
    const H = new Path2D(`M${-r * .66} ${-r * .3}C${-r * .82} ${-r * .86} ${-r * .3} ${-r * 1.02} ${r * .06} ${-r * .94}C${r * .42} ${-r * .88} ${r * .46} ${-r * .5} ${r * .16} ${-r * .36}C${-r * .1} ${-r * .2} ${-r * .5} ${-r * .02} ${-r * .66} ${-r * .3}Z`); skin(c, r, H, '#00b8a9'); c.restore();
    mug(c, r, o, [[-d * .36, -.62, .24], [d * .06, -.72, .19]], [d * .14, -.44, .1]);
  },
  // Nobody has seen the cat under it for years.
  cat(c, r, t, o) {
    const tw = (t * .7) % 5 < .15 ? .1 : 0, E = new Path2D(`M${-r * .9} ${-r * .3}L${-r * (.86 + tw)} ${-r * 1.24}L${-r * .2} ${-r * .84}ZM${r * .9} ${-r * .3}L${r * .86} ${-r * 1.24}L${r * .2} ${-r * .84}Z`), B = blob(0, r * .03, r * .93, { seed: 5, n: 20, amp: .03 }); skin(c, r, E, '#ff9326'); c.fillStyle = '#ffb3cf'; c.fill(new Path2D(`M${-r * .74} ${-r * .66}L${-r * .77} ${-r * 1.02}L${-r * .46} ${-r * .82}ZM${r * .74} ${-r * .66}L${r * .77} ${-r * 1.02}L${r * .46} ${-r * .82}Z`));
    skin(c, r, B, '#ff9326'); c.save(); c.clip(B); c.scale(r, r); WOOL().forEach((W, i) => { if (r < 18 && i % 2) return; c.save(); c.beginPath(); c.arc([-.5, .5, 0, .1, -.3][i], [-.5, -.3, .5, -.8, .1][i], [.8, .75, .9, .5, .5][i], 0, TAU); c.clip(); c.fillStyle = '#ff9326'; c.fillRect(-2, -2, 4, 4); pen(c, r < 18 ? .07 : .045, i % 2 ? '#d9620a' : '#e8730f'); c.stroke(W); c.restore(); }); c.restore(); pen(c, r * .1); c.stroke(B);
    // a loose end
    pen(c, r * .19); const s = Math.sin(t * 2) * r * .08, Z = new Path2D(`M${r * .56} ${r * .72}q${r * .4} ${r * .02} ${r * .36} ${r * .3 + s}q${-r * .06} ${r * .24} ${r * .28} ${r * .2}`); c.stroke(Z); pen(c, r * .08, '#ff9326'); c.stroke(Z);
    const m = Math.max(1, Math.hypot(o.lk.x, o.lk.y)), shut = o.lid > .85, up = o.mood === 'happy', big = o.mood === 'wow';
    for (const d of [-1, 1]) { const x = d * r * .38 + o.dir * r * .05, y = -r * .1, e = r * (big ? .33 : .27); saw(c, x, y, e); pen(c, r * .08); if (shut || up) { c.beginPath(); c.arc(x, y + (up && !shut ? e * .4 : -e * .3), e * .8, (up && !shut ? 1.15 : .15) * Math.PI, (up && !shut ? 1.85 : .85) * Math.PI); c.stroke(); continue; } c.fillStyle = '#d9f26b'; c.beginPath(); c.ellipse(x, y, e, e * (o.mood === 'sad' ? .7 : 1), 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.ellipse(x + o.lk.x / m * e * .4, y + o.lk.y / m * e * .25, e * (big ? .5 : .24), e * .7, 0, 0, TAU); c.fill(); }
    const x = o.dir * r * .06; c.fillStyle = INK; c.beginPath(); c.moveTo(x - r * .1, r * .2); c.lineTo(x + r * .1, r * .2); c.lineTo(x, r * .32); c.fill(); pen(c, r * .06); c.beginPath(); if (big) c.ellipse(x, r * .5, r * .08, r * .12, 0, 0, TAU); else if (o.mood === 'sad') c.arc(x, r * .6, r * .15, 1.2 * Math.PI, 1.8 * Math.PI); else { c.moveTo(x - r * .2, r * .38); c.quadraticCurveTo(x - r * .1, r * .52, x, r * .34); c.quadraticCurveTo(x + r * .1, r * .52, x + r * .2, r * .38); } c.stroke();
    if (r > 18) { pen(c, r * .035); for (const d of [-1, 1]) for (const i of [0, 1]) { c.beginPath(); c.moveTo(d * r * .6, r * (.24 + i * .14)); c.lineTo(d * r * 1.12, r * (.14 + i * .26 + Math.sin(t * 3 + i) * .03)); c.stroke(); } }
  },
  // A square and a triangle, sharing a dot. Seven lines and one opinion.
  fish(c, r, t, o) {
    c.scale(o.dir, 1); const w = Math.sin(o.walking ? o.step : t * 3.2) * .13, Q = [[1.06, .04], [.2, -.92], [-.5, .03], [.16, .92], [-1.16, -.56 + w], [-1.1, .62 + w]].map(([x, y]) => [x * r, y * r]), way = (...I) => new Path2D('M' + I.map(i => Q[i].join(' ')).join('L') + 'Z'); hips(c, r, [-.12, .3], [.34, .5]);
    const T = way(2, 4, 5), S = way(0, 1, 2, 3); skin(c, r, T, '#ffd400'); skin(c, r, S, '#ff7a1a'); c.save(); c.clip(S); pen(c, r * .05, '#d9560a'); for (let i = 0; i < 3; i++) for (let k = -2; k < 3; k++) { c.beginPath(); c.arc((-.28 + i * .2) * r, (k * .26 + i % 2 * .13) * r, r * .12, -1.2, 1.2); c.stroke(); } c.restore(); pen(c, r * .1); c.stroke(S);
    c.fillStyle = INK; for (const [x, y] of Q) { c.beginPath(); c.arc(x, y, r * .125, 0, TAU); c.fill(); } const l = { ...o, lk: { x: o.lk.x * o.dir, y: o.lk.y } }; mug(c, r, l, [[.4, -.14, .3]], [.66, .32, .13]);
  },
  // Basel, Saint Petersburg, Berlin, and never once Königsberg. One eye was enough; he said there would be fewer distractions.
  leonhard(c, r, t, o) {
    const B = blob(0, r * .02, r * .93, { seed: 4, n: 18, amp: .015 }), d = o.dir, x = d * .08; skin(c, r, B, '#ffcfa5'); c.save(); c.clip(B); c.fillStyle = '#3f6bff'; c.fill(new Path2D(`M${-r * 1.2} ${r * .5}Q${-r * .3} ${r * .56} ${x * r} ${r * .84}Q${r * .4} ${r * .54} ${r * 1.2} ${r * .5}V${r * 1.3}H${-r * 1.2}Z`)); c.fillStyle = '#ff8f7a'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse((x + k * .52) * r, r * .26, r * .17, r * .11, 0, 0, TAU); c.fill(); } c.restore(); pen(c, r * .1); c.stroke(B);
    // the cap he wore at home, and in the portrait
    c.save(); c.scale(d, 1); const w = Math.sin(t * 2) * r * .02, H = new Path2D(`M${r * .9} ${-r * .5}C${r * .86} ${-r * 1.0} ${r * .3} ${-r * 1.2} ${-r * .24} ${-r * 1.16}C${-r * .84} ${-r * 1.2} ${-r * 1.4} ${-r * .98 + w} ${-r * 1.36} ${-r * .56 + w}C${-r * 1.32} ${-r * .28 + w} ${-r * 1.02} ${-r * .24} ${-r * .8} ${-r * .4}Z`), K = new Path2D(`M${-r * .98} ${-r * .62}Q0 ${-r * .98} ${r * .96} ${-r * .66}Q${r * 1.12} ${-r * .44} ${r * .97} ${-r * .24}Q0 ${-r * .54} ${-r * .98} ${-r * .2}Q${-r * 1.12} ${-r * .42} ${-r * .98} ${-r * .62}Z`);
    skin(c, r, H, '#fff3dc'); pen(c, r * .06, '#d9c6a0'); c.stroke(new Path2D(`M${-r * .2} ${-r * 1.0}Q${-r * .8} ${-r * 1.0} ${-r * 1.12} ${-r * .66}M${r * .3} ${-r * .98}Q0 ${-r * 1.02} ${-r * .1} ${-r * 1.04}`)); skin(c, r, K, '#fff3dc'); c.save(); c.clip(K); pen(c, r * .12, '#6f9bea'); c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo((-1.15 + i * .42) * r, -r * .1); c.lineTo((-.8 + i * .42) * r, -r); } c.stroke(); c.restore(); pen(c, r * .09); c.stroke(K); c.restore();
    const n = { ...o, mood: o.mood }; mug(c, r, n, [[x + .32 * d, -.08, .25]], [x + d * .02, .5, .16], { rim: INK }); mug(c, r, { ...n, lk: { x: 0, y: .6 } }, [[x - .32 * d, -.06, .24]], [0, 0, 0], { droop: .62 }); if (r > 12) { pen(c, r * .06); c.beginPath(); c.arc((x - .32 * d) * r, r * .12, r * .16, .2 * Math.PI, .8 * Math.PI); c.stroke(); c.beginPath(); c.arc((x + .33 * d) * r, -r * .3, r * .2, 1.25 * Math.PI, 1.75 * Math.PI); c.stroke(); }
    pen(c, r * .07); c.beginPath(); c.moveTo((x + .02 * d) * r, -r * .04); c.quadraticCurveTo((x + .26 * d) * r, r * .3, (x - .02 * d) * r, r * .27); c.stroke();
  },
  // Petersen's ten. They take turns to blink, and all look the same way because nobody wants to miss anything.
  peter(c, r, t, o) {
    const at = (i, q = i < 5 ? .86 : .42) => { const a = -TAU / 4 + (i % 5) * TAU / 5, b = o.walking ? Math.abs(Math.sin(o.step + i * 1.3)) * .06 : Math.sin(t * 2 + i * 1.7) * .02; return [Math.cos(a) * q * r, (Math.sin(a) * q - b + .02) * r]; }, L = new Path2D(), Q = Array.from({ length: 10 }, (_, i) => at(i)); for (let i = 0; i < 5; i++) for (const [a, b] of [[i, (i + 1) % 5], [i, i + 5], [i + 5, (i + 2) % 5 + 5]]) { L.moveTo(...Q[a]); L.lineTo(...Q[b]); }
    hips(c, r, [-.5, .68], [.5, .68]); pen(c, r * .36, PAPER); c.stroke(L); pen(c, r * .12); c.stroke(L); const m = Math.max(1, Math.hypot(o.lk.x, o.lk.y)), wow = o.mood === 'wow' ? 1.25 : 1;
    Q.forEach(([x, y], i) => { const q = r * (i < 5 ? .265 : .215), shut = o.mood === 'sleep' || (t * .8 + i * .43) % 4.3 < .16; saw(c, x + o.dir * q * .08, y - q * .12, q * .6); /* one for the whole head, and also where the heads are too small for eyes: nobody takes their glasses off to walk away */ c.beginPath(); c.arc(x, y, q + r * .1, 0, TAU); c.fillStyle = i < 5 ? PAPER : INK; if (i < 5) c.fill(); c.beginPath(); c.arc(x, y, q, 0, TAU); c.fillStyle = HEADS[i]; c.fill(); pen(c, r * .07); c.stroke(); if (r < 13) return; for (const k of [-1, 1]) { const X = x + k * q * .42 + o.dir * q * .08, Y = y - q * .12; if (shut) { pen(c, r * .035); c.beginPath(); c.moveTo(X - q * .24, Y); c.lineTo(X + q * .24, Y); c.stroke(); continue; } c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y, q * .36 * wow, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(X + o.lk.x / m * q * .14, Y + o.lk.y / m * q * .14, q * .22, 0, TAU); c.fill(); } if (r > 22) { pen(c, r * .035); c.beginPath(); if (o.mood === 'happy') c.arc(x, y + q * .35, q * .32, 0, Math.PI); else if (o.mood === 'wow') c.arc(x, y + q * .6, q * .14, 0, TAU); else if (o.mood === 'sad') c.arc(x, y + q * .8, q * .28, 1.2 * Math.PI, 1.8 * Math.PI); else c.arc(x, y + q * .3, q * .26, .2 * Math.PI, .8 * Math.PI); c.stroke(); } });
  },
  // Half asleep, which for a moon is the right amount.
  moon(c, r, t, o) {
    c.save(); c.scale(-o.dir, 1); c.rotate(.08); const B = new Path2D(); B.moveTo(r * .1, -r * .97); B.bezierCurveTo(-r * 1.34, -r * .98, -r * 1.3, r * 1.0, r * .12, r * .96); B.bezierCurveTo(r * .5, r * .94, r * .78, r * .72, r * .9, r * .46); B.bezierCurveTo(r * .5, r * .66, r * .16, r * .5, r * .14, r * .3); B.quadraticCurveTo(r * .22, r * .16, r * .42, r * .06); B.quadraticCurveTo(r * .28, -r * .02, r * .1, -r * .1); B.bezierCurveTo(-r * .06, -r * .46, r * .24, -r * .74, r * .62, -r * .78); B.quadraticCurveTo(r * .42, -r * .96, r * .1, -r * .97); B.closePath();
    // a star on a thread, for company
    const s = Math.sin(t * 1.7) * .16, X = .56 * r, Y = -.8 * r; c.save(); c.translate(X, Y); c.rotate(s); for (const [col, w] of [[PAPER, .2], [INK, .06]]) { pen(c, r * w, col); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r * .36); c.stroke(); } skin(c, r, blob(0, r * .5, r * .17, { shape: 'star', seed: 3, n: 30 }), '#ff9326', { lw: .06 }); c.restore();
    skin(c, r, B, '#ffe375'); c.fillStyle = '#f2c63c'; for (const [x, y, q] of [[-.62, -.44, .13], [-.72, .3, .1], [-.36, .66, .15], [-.1, -.76, .08]]) { c.beginPath(); c.ellipse(x * r, y * r, q * r, q * r * .8, .4, 0, TAU); c.fill(); }
    const l = { ...o, lk: { x: -o.lk.x * o.dir, y: o.lk.y } }; mug(c, r, l, [[-.26, -.12, .29]], [.06, .4, .13], { droop: .46 }); if (o.lid < .85) { pen(c, r * .09); c.beginPath(); c.moveTo(-r * .58, -r * .15); c.lineTo(r * .05, -r * .13); c.stroke(); } c.restore();
  },
  // Six walls and a tenant. The lid is the only way to tell how he is.
  box(c, r, t, o) {
    c.scale(o.dir, 1); const up = r * ({ happy: .36, wow: .5, sleep: .02, sad: .2 }[o.mood] ?? .3) + (o.walking ? Math.abs(Math.sin(o.step)) * r * .1 : Math.sin(t * 1.6) * r * .015), q = L => new Path2D('M' + L.map(([x, y]) => `${x * r} ${y * r}`).join('L') + 'Z'), F = q([[-.92, -.26], [.42, -.26], [.42, .86], [-.92, .86]]), D = q([[.42, -.26], [.94, -.56], [.94, .52], [.42, .86]]), IN = q([[-.92, -.26], [-.38, -.56], [.94, -.56], [.42, -.26]]), hole = new Path2D(`M${-.92 * r} ${-.24 * r}L${-.92 * r} ${-.26 * r - up}L${-.38 * r} ${-.56 * r - up}L${.94 * r} ${-.56 * r - up}L${.94 * r} ${-.54 * r}L${.42 * r} ${-.24 * r}Z`);
    pen(c, r * .36, PAPER); for (const p of [F, D, hole]) c.stroke(p); c.fillStyle = INK; c.fill(hole); c.fill(IN);
    // whoever is in there
    c.save(); const peep = new Path2D(`M${-.92 * r} ${-.26 * r}V${-.3 * r - up * 1.1}L${-.38 * r} ${-.62 * r - up}H${.94 * r}V${-.5 * r}L${.42 * r} ${-.26 * r}Z`); c.clip(peep); const l = { ...o, lk: { x: o.lk.x * o.dir, y: o.lk.y } }, y = -.3 - up / r * .42; for (const [x, s] of [[-.36, .27], [.24, .21]]) eye(c, x * r, y * r, s * r, l.lk, o.lid > .85 ? 1 : .1, '#fff', o.lid > .85 ? '#fff' : INK); c.restore();
    c.fillStyle = '#7ed9ff'; c.fill(F); c.fillStyle = '#3f86d6'; c.fill(D); pen(c, r * .09); c.stroke(F); c.stroke(D);
    c.save(); c.translate(-.92 * r, -.27 * r - up); c.rotate(-.02 - up / r * .22); const T = q([[-.05, 0], [.52, -.32], [1.92, -.32], [1.38, 0]]), R = q([[-.05, 0], [1.38, 0], [1.38, .13], [-.05, .13]]), S = q([[1.38, 0], [1.92, -.32], [1.92, -.19], [1.38, .13]]); pen(c, r * .34, PAPER); c.save(); c.beginPath(); c.rect(-r, -r, 4 * r, r * 1.02); c.clip(); c.stroke(T); c.restore(); for (const [p, col] of [[T, '#ffd400'], [R, '#ffb800'], [S, '#e09a00']]) { c.fillStyle = col; c.fill(p); pen(c, r * .08); c.stroke(p); } c.restore();
    const m = r * .3; pen(c, r * .08); c.beginPath(); const mx = -.25 * r, my = .3 * r; c.fillStyle = INK; if (o.mood === 'happy') { c.arc(mx, my, m * .8, 0, Math.PI); c.closePath(); c.fill(); } else if (o.mood === 'wow') { c.ellipse(mx, my + m * .3, m * .3, m * .42, 0, 0, TAU); c.fill(); } else if (o.mood === 'sad') { c.arc(mx, my + m * .8, m * .7, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); } else { c.moveTo(mx - m * .7, my + m * .2); c.lineTo(mx + m * .7, my + m * .2); c.stroke(); }
    c.fillStyle = INK; for (const [x, yy] of [[-.92, .86], [.42, .86], [.94, .52]]) { c.beginPath(); c.arc(x * r, yy * r, r * .11, 0, TAU); c.fill(); }
  },
  // Rain, dogs, and one street that leads nowhere twice.
  postman(c, r, t, o) {
    const B = blob(0, 0, r * .96, { seed: 9, n: 18, amp: .02 }), d = o.dir, x = d * r * .08; skin(c, r, B, INK, { lw: .02 }); c.save(); c.clip(B); c.fillStyle = '#ff5136'; c.fill(new Path2D(`M${-r * 1.2} ${r * .5}Q0 ${r * .72} ${r * 1.2} ${r * .5}V${r * 1.2}H${-r * 1.2}Z`)); c.fillStyle = '#ffd400'; c.beginPath(); c.arc(x, r * .8, r * .09, 0, TAU); c.fill(); c.restore();
    mug(c, r, o, [[-.3 + d * .1, -.1, .32], [.38 + d * .06, -.13, .24]], [0, 0, 0], { color: '#fff' });
    if (o.mood === 'happy' || o.mood === 'wow') { c.fillStyle = '#ff4f9a'; c.beginPath(); c.ellipse(x, r * .56, r * .15, r * (o.mood === 'wow' ? .17 : .12), 0, 0, TAU); c.fill(); }
    const w = (o.mood === 'happy' ? -.12 : o.mood === 'sad' ? .14 : 0) + Math.sin(t * 2.4) * .02, M = new Path2D(`M${x} ${r * .26}C${x + r * .2} ${r * .12} ${x + r * .5} ${r * .36} ${x + r * .74} ${r * (.24 + w)}C${x + r * .6} ${r * .62} ${x + r * .16} ${r * .56} ${x} ${r * .4}C${x - r * .16} ${r * .56} ${x - r * .6} ${r * .62} ${x - r * .74} ${r * (.24 + w)}C${x - r * .5} ${r * .36} ${x - r * .2} ${r * .12} ${x} ${r * .26}Z`); c.fillStyle = PAPER; c.fill(M);
    const K = new Path2D(`M${-r * .94} ${-r * .44}C${-r * 1.04} ${-r * .98} ${-r * .5} ${-r * 1.12} 0 ${-r * 1.1}C${r * .5} ${-r * 1.12} ${r * 1.04} ${-r * .98} ${r * .94} ${-r * .44}Q0 ${-r * .66} ${-r * .94} ${-r * .44}Z`), V = new Path2D(d > 0 ? `M${-r * .1} ${-r * .56}Q${r * .7} ${-r * .62} ${r * .94} ${-r * .44}Q${r * 1.3} ${-r * .3} ${r * 1.24} ${-r * .16}Q${r * .6} ${-r * .46} ${-r * .1} ${-r * .56}Z` : `M${r * .1} ${-r * .56}Q${-r * .7} ${-r * .62} ${-r * .94} ${-r * .44}Q${-r * 1.3} ${-r * .3} ${-r * 1.24} ${-r * .16}Q${-r * .6} ${-r * .46} ${r * .1} ${-r * .56}Z`);
    skin(c, r, K, '#ff5136'); c.save(); c.clip(K); pen(c, r * .15, '#ffd400'); c.beginPath(); c.moveTo(-r, -r * .46); c.quadraticCurveTo(0, -r * .7, r, -r * .46); c.stroke(); c.restore(); pen(c, r * .09); c.stroke(K); skin(c, r, V, INK, { lw: .04 }); c.fillStyle = '#ffd400'; c.beginPath(); c.arc(x * 1.6, -r * .86, r * .11, 0, TAU); c.fill();
  },
  // An outline, two eyes, and the benefit of the doubt.
  nobody(c, r, t, o) {
    const q = r * .92, n = 11, a = TAU / n, w = Math.sin(t * .9) * .1 + (o.walking ? o.step * .05 * o.dir : 0); for (const [col, lw, e] of [[PAPER, .36, .1], [INK, .13, 0]]) { pen(c, r * lw, col); c.beginPath(); for (let i = 0; i < n; i++) { const b = i * a + w, k = q * (1 + hash(i, 3, boil.f) * .02 * boil.amp); c.moveTo(Math.cos(b) * k, Math.sin(b) * k); c.arc(0, 0, k, b, b + a * .54); } c.stroke(); }
    for (const [x, y, s] of [[-.3 + o.dir * .1, -.12, .36], [.4 + o.dir * .06, -.16, .26]]) { const S = s * r * (o.mood === 'wow' ? 1.2 : 1); if (o.lid > .85) { pen(c, r * .26, PAPER); c.beginPath(); c.arc(x * r, y * r - S * .3, S * .8, .25 * Math.PI, .75 * Math.PI); c.stroke(); } else { c.fillStyle = PAPER; c.beginPath(); c.arc(x * r, y * r, S + r * .12, 0, TAU); c.fill(); } } heroEyes(c, r, o);
    for (const [color, fat] of [[PAPER, .2], [INK, 0]]) mug(c, r, { ...o, lid: 0 }, [], [o.dir * .08, .47, .17], { color, fat });
  },
  // All of it, on two legs.
  inside(c, r, t, o) {
    const B = blob(0, 0, r, { seed: 9, n: 18, amp: .02 }); pen(c, r * .26, PAPER); c.stroke(B); c.fillStyle = COAL; c.fill(B); c.save(); c.clip(B); everything(c, r * 1.01, t * .16 * o.dir + (o.walking ? o.step * .05 * o.dir : 0)); c.restore(); pen(c, r * .1); c.stroke(B);
    for (const [color, fat] of [[COAL, .2], [BONE, 0]]) mug(c, r, { ...o, lid: 0 }, [], [o.dir * .08, .45, .19], { color, fat }); if (o.lid > .85) { pen(c, r * .3, COAL); for (const [x, y, q] of [[-.3 + o.dir * .1, -.12, .36], [.4 + o.dir * .06, -.16, .26]]) { c.beginPath(); c.arc(x * r, (y - q * .3) * r, q * .8 * r, .25 * Math.PI, .75 * Math.PI); c.stroke(); } } heroEyes(c, r, o, BONE);
  },
};
// The hero's eyes without the rest.
function heroEyes(c, r, o, shut = INK) { const k = o.mood === 'wow' ? 1.2 : 1; eye(c, (-.3 + o.dir * .1) * r, -r * .12, r * .36 * k, o.lk, o.lid, '#fff', o.lid > .85 ? shut : INK); eye(c, (.4 + o.dir * .06) * r, -r * .16, r * .26 * k, o.lk, o.lid, '#fff', o.lid > .85 ? shut : INK); }

// ── what is left behind. (ctx, x, y, r, { k, age, t, dir, dark }): one mark, under a foot of size r. Drawn oldest first, up to sixty a frame, so shapes are made once.
// Worlds, papers and the dark are all sorts of colours: every mark brings an edge of its own.
const LEFT = { k: -9 }; // the mark before this one, if somebody is drawing a row of them: threads and ants need to know where they came from
const before = (k, t, x, y, r) => { const b = LEFT.k === k - 1 && LEFT.t === t && Math.hypot(LEFT.x - x, LEFT.y - y) < r * 4 ? { ...LEFT, was: undefined, b: LEFT.was } : null; Object.assign(LEFT, { k, t, x, y, was: b && { x: b.x, y: b.y } }); return b; };
const pop = a => { const q = clamp(a * 26); return 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2; }, gone = (a, from = .72) => 1 - clamp((a - from) / (.985 - from)); // arrive with a jump, leave quietly
const SOLE = once(() => new Path2D('M-1 .02C-1.04-.4-.5-.5-.32-.3C-.1-.24.1-.52.5-.5C1.04-.46 1.1.42.54.46C.16.48-.1.26-.34.32C-.6.5-.98.4-1 .02Z')), SPARK = once(() => { const Q = new Path2D(); for (let i = 0; i < 10; i++) { const a = -TAU / 4 + i / 10 * TAU, q = i % 2 ? .44 : 1; Q.lineTo(Math.cos(a) * q, Math.sin(a) * q); } Q.closePath(); return Q; });
const BLOOM = once(() => [5, 6, 7].map(n => { const Q = new Path2D(); for (let i = 0; i < n; i++) { const a = i / n * TAU; Q.moveTo(Math.cos(a) * .58 + .36, Math.sin(a) * .58); Q.arc(Math.cos(a) * .58, Math.sin(a) * .58, .36, 0, TAU); } return Q; })), LEAF = once(() => new Path2D('M0 0C.5-.5 1.1-.4 1.3-.1C1 .2.4.3 0 0Z'));
const FLOWERS = once(() => Array.from({ length: 21 }, (_, k) => stamp(110, 1.7, c => { // picked once: three kinds, seven colours
  const F = BLOOM()[(k * 5) % 3]; c.fillStyle = '#4fae3a'; pen(c, .13); c.save(); c.rotate(hash(k, 3) * 3); c.stroke(LEAF()); c.fill(LEAF()); if (k % 2) { c.rotate(2.6); c.stroke(LEAF()); c.fill(LEAF()); } c.restore(); pen(c, .24); c.stroke(F); c.fillStyle = ['#ff4f9a', '#fffdf6', '#ff5136', '#b79cff', '#7ed9ff', '#fffdf6', '#ff9326'][k % 7]; c.fill(F); c.fillStyle = k % 7 === 6 ? '#ff4f9a' : '#ffd400'; c.beginPath(); c.arc(0, 0, .3, 0, TAU); c.fill(); pen(c, .1); c.stroke();
})));
const TILES = once(() => [[BLOOD, '#a81f1a'], [BRASS, '#b98400'], [VERDIGRIS, '#0f6f5c'], [LAPIS, '#1c36a0'], [ROSE, '#c9466b']].map(C => stamp(110, 1.4, c => {
  const Q = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU, q = i % 2 ? 1.13 : .9; return [Math.cos(a) * q, Math.sin(a) * q]; }), O = new Path2D('M' + Q.map(p => p.join(' ')).join('L') + 'Z'); pen(c, .34, BONE); c.stroke(O); c.fillStyle = C[0]; c.fill(O); c.fillStyle = C[1]; c.beginPath(); for (let i = 0; i < 6; i += 2) { c.moveTo(0, 0); c.lineTo(...Q[i]); c.lineTo(...Q[i + 1]); c.closePath(); } c.fill(); pen(c, .11, COAL); c.stroke(O); pen(c, .07, COAL); c.beginPath(); for (const p of Q) { c.moveTo(0, 0); c.lineTo(...p); } c.stroke();
})));
export const TRAIL = { __proto__: null,
  prints(c, x, y, r, { k, age, dir }) { const f = gone(age, .5), s = r * .6; if (f <= 0) return; c.globalAlpha *= f; c.translate(x, y + (k % 2 ? .42 : -.34) * r); c.scale(s * dir, s); c.rotate(k % 2 ? .1 : -.1); c.fillStyle = '#ffd400'; c.fill(SOLE()); pen(c, .1, '#a87900'); c.stroke(SOLE()); if (age < .5) { c.fillStyle = '#fff3a8'; c.beginPath(); c.ellipse(.62, -.1, .16, .1, .4, 0, TAU); c.fill(); } if (k % 3 === 0) { c.fillStyle = '#ffd400'; c.beginPath(); c.ellipse(-.3 + hash(k, 2) * .8, (k % 2 ? .9 : -.95), .14, .12, 0, 0, TAU); c.fill(); c.stroke(); } },
  flowers(c, x, y, r, { k, age, t }) {
    const s = r * (.62 + .2 * (hash(k, 1) + 1) / 2) * pop(age) * gone(age, .84), w = Math.sin(t * 1.4 + k) * .12; if (s <= .2) return; c.translate(x + hash(k, 5) * r * .2, y + (k % 2 ? .4 : -.38) * r); c.scale(s, s); c.rotate(k + w); c.drawImage(FLOWERS()[k % 21], -1.7, -1.7, 3.4, 3.4);
  },
  notes(c, x, y, r, { k, age, t }) { // the tune goes up and down, and comes round again
    const n = [0, 2, 4, 2, 5, 4, 2, 1][k % 8], s = r * .52 * pop(age) * gone(age, .55), up = r * (.2 + n * .16 + age * 1.6), two = k % 4 === 2; if (s <= .2) return; c.translate(x + Math.sin(t * 2 + k) * r * .12, y - up); c.rotate(Math.sin(t * 3 + k * .8) * .16); c.scale(s, s);
    for (const [col, w] of [[PAPER, .62], [INK, .2]]) { c.fillStyle = INK; pen(c, w, col); c.beginPath(); c.moveTo(.5, .5); c.lineTo(.5, -1.5); if (two) { c.lineTo(1.9, -1.8); c.lineTo(1.9, .2); } else if (k % 2) c.quadraticCurveTo(.7, -.9, 1.3, -.5); c.stroke(); for (const [u, v] of two ? [[0, .55], [1.4, .25]] : [[0, .55]]) { c.beginPath(); c.ellipse(u, v, .58, .42, -.35, 0, TAU); c.stroke(); c.fillStyle = w < .5 ? [INK, '#ff4f9a', INK, '#3f6bff', INK][k % 5] : INK; c.fill(); } }
  },
  wool(c, x, y, r, { k, age, t }) { // one long thread. Every piece reaches back to the middle of the piece before, so nobody sees where it was joined
    const q = i => ({ x: hash(i, 11) * r * .34, y: hash(i, 12) * r * .42 }), a = q(k), X = x + a.x, Y = y + a.y, B = before(k, t, X, Y, r), w = r * .24 * gone(age, .6); if (w < .1) return; const Q = new Path2D();
    if (!B) { for (let i = 0; i < 16; i++) { const f = i / 15, b = f * 9; Q.lineTo(X + Math.cos(b) * r * .5 * (1 - f), Y + Math.sin(b) * r * .4 * (1 - f)); } } // a little curl where it began, or where it stops being
    else if (B.b) { Q.moveTo((B.b.x + B.x) / 2, (B.b.y + B.y) / 2); Q.quadraticCurveTo(B.x, B.y, (B.x + X) / 2, (B.y + Y) / 2); } else { Q.moveTo(B.x, B.y); Q.lineTo((B.x + X) / 2, (B.y + Y) / 2); }
    pen(c, w + r * .13 * gone(age, .6)); c.lineCap = 'butt'; c.stroke(Q); pen(c, w, '#ff4f6d'); c.stroke(Q); c.setLineDash([r * .07, r * .2]); c.lineCap = 'butt'; pen(c, w * .8, '#b81f45'); c.lineCap = 'butt'; c.stroke(Q); c.setLineDash([]);
  },
  stars(c, x, y, r, { k, age, t }) { const tw = .82 + .22 * Math.sin(t * 5 + k * 2.1), s = r * (.34 + .3 * (hash(k, 4) + 1) / 2) * pop(age) * tw * gone(age, .45), drop = (1 - clamp(age * 14)) ** 2; if (s <= .2) return; c.translate(x + hash(k, 6) * r * .45, y + hash(k, 7) * r * .6 - drop * r * 1.6); c.rotate(k + t * .5 * (k % 2 ? 1 : -1)); c.scale(s, s); pen(c, .5); c.stroke(SPARK()); c.fillStyle = ['#ffd400', '#fffdf6', '#ffd400', '#ff9ac4'][k % 4]; c.fill(SPARK()); },
  ants(c, x, y, r, { k, age, t, dark }) { // in step, one behind the other, from the mark before last to this one: so the column never stops
    const B = before(k, t, x, y, r), A = B?.b, s = r * .36 * gone(age, .8) * clamp(age * 12); if (s < .2 || !A || k % 2) return; const f = (t * .55) % 1, [P0, P1, u] = f < .5 ? [A, B, f * 2] : [B, { x, y }, f * 2 - 1], go = Math.sin(t * 22 + k * 2), col = dark ? BONE : INK; c.translate(lerp(P0.x, P1.x, u), lerp(P0.y, P1.y, u) + Math.sin((k + f * 2) * 1.3) * r * .22); c.rotate(Math.atan2(P1.y - P0.y, P1.x - P0.x)); c.scale(s, s);
    for (const [edge, w] of dark ? [[BONE, .2]] : [[PAPER, .56], [INK, .2]]) { pen(c, w, edge); c.beginPath(); for (const i of [-1, 0, 1]) for (const d of [-1, 1]) { const g = go * d * (i ? 1 : -1) * .28; c.moveTo(i * .3, 0); c.lineTo(i * .55 + g, d * .72); c.lineTo(i * .8 + g * 1.4, d * 1.12); } for (const d of [-1, 1]) { c.moveTo(1.2, d * .15); c.quadraticCurveTo(1.6, d * .2, 1.9, d * (.5 + go * .1)); } c.stroke(); }
    c.fillStyle = col; for (const [u, q] of [[-1.15, .62], [0, .4], [.95, .46]]) { c.beginPath(); c.ellipse(u, 0, q, q * .8, 0, 0, TAU); c.fill(); } if (k % 6 === 0) { c.fillStyle = '#86d63f'; pen(c, .14, dark ? COAL : INK); c.beginPath(); c.ellipse(1.7, -.1, .9, .58, .6, 0, TAU); c.fill(); c.stroke(); } // some of them have brought a piece of something
  },
  sevens(c, x, y, r, { k, age, t }) { // a tile with one corner too many: it buckles, and will not lie down
    const s = r * .82 * pop(age) * gone(age, .6), b = .09 * Math.sin(t * 2.1 + k * 1.3); if (s <= .2) return; c.translate(x, y + (k % 2 ? .16 : -.16) * r); c.scale(s * (1 + b), s * (1 - b)); c.rotate(k * .9 + t * .12); c.drawImage(TILES()[k % 5], -1.4, -1.4, 2.8, 2.8);
  },
};

// ── what the map is drawn on. back(ctx, F, t) runs twelve times a second into a sheet of its own. Nearly all of it never changes, so it is ruled once per
// size of screen, into a few long paths; only somebody small may move. Quiet: a paper is what one does not look at.
const ruled = new Map();
function rule(id, F, make) { const key = [id, F.x, F.y, F.w, F.h].map(v => v.toFixed?.(0) ?? v).join(); let R = ruled.get(key); if (!R) { if (ruled.size > 24) ruled.clear(); R = make(rng(id.length * 7 + 3)); ruled.set(key, R); } return R; }
// And drawn once, into a sheet of its own, whatever it took: after that it is one picture. (font: it may arrive late, and then everything is written again.)
const sheets = new Map();
function still(id, c, F, draw) {
  const m = c.getTransform(), k = Math.max(.2, +Math.hypot(m.a, m.b).toFixed(F.w > 500 ? 4 : 1)), key = [id, k, F.x, F.y, F.w, F.h, document.fonts?.check('20px "Shantell Sans"')].join(); let S = sheets.get(key);
  if (!S) { if (sheets.size > 9) sheets.delete(sheets.keys().next().value); S = document.createElement('canvas'); S.width = Math.ceil(F.w * k); S.height = Math.ceil(F.h * k); const x = S.getContext('2d'), a = boil.amp; x.setTransform(k, 0, 0, k, -F.x * k, -F.y * k); boil.amp = 0; draw(x); boil.amp = a; if (F.w > 500) for (const q of [...sheets.keys()]) if (sheets.get(q).big) sheets.delete(q); S.big = F.w > 500; sheets.set(key, S); }
  c.drawImage(S, F.x, F.y, S.width / k, S.height / k);
}
// A line ruled by hand, not quite straight, not quite even.
function stroke(Q, x0, y0, x1, y1, seed, amp = 1.3, step = 60) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.ceil(L / step)), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, p = i => { const f = i / n, d = hash(seed, i) * amp; return [lerp(x0, x1, f) + nx * d, lerp(y0, y1, f) + ny * d]; }; let a = p(0); Q.moveTo(...a); for (let i = 1; i <= n; i++) { const b = p(i); Q.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); a = b; } Q.lineTo(...a); return Q; }
const ink = (c, Q, col, w) => { pen(c, w, col); c.stroke(Q); }, spots = (F, d, r) => { const L = []; for (let i = 0; i < 400 && L.length < F.w * F.h / d / d * .7; i++) { const p = { x: F.x + Math.min(70, F.w * .1) + r() * (F.w - 2 * Math.min(70, F.w * .1)), y: F.y + 40 + r() * (F.h - 80) }; if (L.every(q => Math.hypot(p.x - q.x, p.y - q.y) > d)) L.push(p); } return L; }; // places, none too near another
// A horse visits every square once (always to the one with the fewest ways on: Warnsdorff, 1823). Tries every corner of the board before it gives up.
export function tour(w, h) {
  const J = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], ok = (S, x, y) => x >= 0 && y >= 0 && x < w && y < h && !S.has(y * w + x); let best = [];
  for (let s = 0; s < w * h && best.length < w * h; s++) for (let v = 0; v < 4 && best.length < w * h; v++) { const S = new Set([s]), L = [s]; let x = s % w, y = Math.floor(s / w); for (;;) { let b = null, q = 9; J.forEach((_, i) => { const [dx, dy] = J[(i * (v % 2 ? 3 : 1) + v) % 8], X = x + dx, Y = y + dy; if (!ok(S, X, Y)) return; const n = J.filter(([a, e]) => ok(S, X + a, Y + e) && (X + a !== x || Y + e !== y)).length; if (n < q) { q = n; b = [X, Y]; } }); if (!b) break; [x, y] = b; S.add(y * w + x); L.push(y * w + x); } if (L.length > best.length) best = L; }
  return best;
}
const KNIGHT = once(() => new Path2D('M-26 40C-26 22-8 14-6-4C-14 2-22 8-30 6C-38 2-38-8-30-14C-20-24-16-34-8-40L-4-50L4-40C28-34 34-2 28 40Z'));
export const PAPERS = { __proto__: null,
  plain: { ground: '#fbf6ea', faint: '#15110d' },
  squared: { ground: '#fafaf3', faint: '#1c2c5a', back(c, F) {
    const R = rule('squared', F, r => { const s = 36, G = new Path2D(), M = new Path2D(), x0 = Math.ceil(F.x / s) * s, y0 = Math.ceil(F.y / s) * s; for (let x = x0, i = 0; x < F.x + F.w; x += s, i++) stroke(G, x, F.y, x, F.y + F.h, i); for (let y = y0, i = 0; y < F.y + F.h; y += s, i++) stroke(G, F.x, y, F.x + F.w, y, i + 200); const m = F.x + Math.min(F.w * .09, s * 2.5); stroke(M, m, F.y, m, F.y + F.h, 5, 1); stroke(M, m + 5, F.y, m + 5, F.y + F.h, 6, 1); const W = [['7×8=54', 0], ['2E=Σd', 1], ['12:0='], ['1+1=1', 0], ['3²+4²=5²', 1], ['x=x', 1], ['13×7=28', 0], ['V−E+F=2', 1], ['½ dot', 0], ['√2=1.4', 0], ['n(n−1)/2'], ['6÷2(1+2)=']]; return { G, M, S: spots(F, 210, r).map((p, i) => ({ x: Math.round(p.x / s) * s, y: (Math.round(p.y / s) + .5) * s, w: W[i % W.length][0], ok: W[i % W.length][1], k: i })) }; });
    still('squared', c, F, c => { ink(c, R.G, '#d9e4ee', 1.6); ink(c, R.M, '#f3c9c6', 2.2);
    for (const s of R.S) { text(c, s.w, s.x, s.y, 25, { color: '#cbd3e0', weight: 500, rot: hash(s.k, 1) * .05 }); const Q = new Path2D(), x = s.x + s.w.length * 7.6 + 12; if (s.ok === undefined) continue; if (s.ok) { Q.moveTo(x, s.y); Q.lineTo(x + 6, s.y + 9); Q.lineTo(x + 19, s.y - 13); } else { Q.moveTo(x, s.y - 9); Q.lineTo(x + 16, s.y + 9); Q.moveTo(x + 16, s.y - 9); Q.lineTo(x, s.y + 8); } ink(c, Q, '#f0c4c0', 3); } });
  } },
  blue: { ground: '#24509f', faint: '#dce9ff', dark: true, back(c, F) {
    const R = rule('blue', F, r => {
      const s = 30, G = new Path2D(), H = new Path2D(), D = new Path2D(), T = [], x0 = Math.ceil(F.x / s), y0 = Math.ceil(F.y / s); for (let i = x0; i * s < F.x + F.w; i++) stroke(i % 5 ? G : H, i * s, F.y, i * s, F.y + F.h, i, .8); for (let i = y0; i * s < F.y + F.h; i++) stroke(i % 5 ? G : H, F.x, i * s, F.x + F.w, i * s, i + 300, .8);
      spots(F, 250, r).forEach((p, i) => { const q = 40 + r() * 34, { x, y } = p, arc = (R, a = 0, b = TAU) => { D.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); D.arc(x, y, R, a, b); }, cross = k => { D.moveTo(x - k, y); D.lineTo(x + k, y); D.moveTo(x, y - k); D.lineTo(x, y + k); };
        if (i % 4 === 0) { arc(q); arc(q * .72); cross(q * 1.25); for (let k = 0; k < 5; k++) { const a = -TAU / 4 + k * TAU / 5; D.moveTo(x + Math.cos(a) * q * .72, y + Math.sin(a) * q * .72); D.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } T.push([x + q * .9, y - q * .9, 'ø 1 dot']); } // a dot, front view
        else if (i % 4 === 1) { arc(6); D.moveTo(x + q * 2 + 6, y); D.arc(x + q * 2, y, 6, 0, TAU); D.moveTo(x + 6, y); D.lineTo(x + q * 2 - 6, y); for (const u of [x, x + q * 2]) { D.moveTo(u, y + 14); D.lineTo(u, y + 38); } D.moveTo(x, y + 30); D.lineTo(x + q * 2, y + 30); for (const [u, k] of [[x, 1], [x + q * 2, -1]]) { D.moveTo(u + 9 * k, y + 25); D.lineTo(u, y + 30); D.lineTo(u + 9 * k, y + 35); } T.push([x + q, y + 46, 'l = ?']); } // a line, to scale
        else if (i % 4 === 2) { const h = q * .8, e = q * .45; D.rect(x - h, y - h + e, h * 1.5, h * 1.5); D.rect(x - h + e, y - h, h * 1.5, h * 1.5); for (const [u, v] of [[-h, e - h], [h * .5, e - h], [-h, e + h * .5], [h * .5, e + h * .5]]) { D.moveTo(x + u, y + v); D.lineTo(x + u + e, y + v - e); } T.push([x, y + q * 1.25, 'inside: see inside']); }
        else { for (let k = 0; k < 3; k++) arc(q * (.5 + k * .3), 3.5 + k * .1, 5.9 - k * .1); D.moveTo(x, y); D.lineTo(x + q, y - q * .8); T.push([x + q * 1.1, y - q * .4, '∠ 7×⅙']); } });
      return { G, H, D, T }; });
    still('blue', c, F, c => { ink(c, R.G, '#2a57a8', 1.4); ink(c, R.H, '#315fb1', 2.2); ink(c, R.D, '#4470bf', 2); for (const [x, y, s] of R.T) text(c, s, x, y, 17, { color: '#5079c4', weight: 500 }); });
  } },
  staves: { ground: '#fdf4df', faint: '#3a2413', back(c, F) {
    const R = rule('staves', F, r => {
      const L = new Path2D(), N = new Path2D(), S = new Path2D(), K = [], gap = 13, every = 150, y0 = F.y + 34, W = (x, k) => Math.sin(x * .006 + k * 1.7) * 7; let note = 2; for (let k = 0, y = y0; y < F.y + F.h + 40; y += every, k++) {
        for (let i = 0; i < 5; i++) { for (let x = F.x - 10, a = 1; x <= F.x + F.w + 20; x += 34, a = 0) { const v = y + i * gap + W(x, k) + hash(k * 9 + i, Math.round(x)) * .5; a ? L.moveTo(x, v) : L.lineTo(x, v); } } K.push([F.x + 46, y + 2 * gap + W(F.x + 46, k)]);
        for (let x = F.x + 110, i = 0; x < F.x + F.w - 20; x += 46 + r() * 22, i++) { note = clamp(note + Math.round((r() - .5) * 5), -1, 9); const v = y + 4 * gap - note * gap / 2 + W(x, k), up = note < 4 ? -1 : 1; if (i % 5 === 4) { S.moveTo(x, y + W(x, k)); S.lineTo(x, y + 4 * gap + W(x, k)); continue; } N.moveTo(x + 9, v); N.ellipse(x, v, 9, 6.6, -.35, 0, TAU); S.moveTo(x - up * 8, v); S.lineTo(x - up * 8, v + up * 42); if (r() < .3) S.quadraticCurveTo(x - up * 8 + 4, v + up * 30, x - up * 8 + 15, v + up * 22); } }
      return { L, N, S, K, y0, every }; });
    still('staves', c, F, c => { ink(c, R.L, '#e6d6b6', 1.8); ink(c, R.S, '#ebdcbf', 2.4); c.fillStyle = '#e8d8b8'; c.fill(R.N);
    for (const [x, y] of R.K) { c.save(); c.translate(x, y); c.scale(1.05, 1.05); ink(c, new Path2D('M-9 38C-2 46 8 40 5 28L-5-26C-8-44 4-52 8-44C12-32-4-20-12-8C-22 6-14 26 2 26C18 26 20 6 6 4C-6 3-8 18 2 20'), '#e2d0ab', 3.4); c.restore(); } });
  } },
  parcel: { ground: '#d9b184', faint: '#3b210d', back(c, F) {
    const R = rule('parcel', F, r => {
      const A = new Path2D(), B = new Path2D(), C = new Path2D(), T = new Path2D(), n = Math.round(F.w * F.h / 900); for (let i = 0; i < n; i++) { const x = F.x + r() * F.w, y = F.y + r() * F.h, l = 4 + r() * 20, a = (r() - .5) * .5, Q = i % 2 ? A : B; Q.moveTo(x, y); Q.quadraticCurveTo(x + l / 2, y + a * 9, x + Math.cos(a) * l, y + Math.sin(a) * l); }
      const fx = F.x + F.w * .37, fy = F.y + F.h * .58; stroke(C, fx, F.y, fx, F.y + F.h, 3, 3); stroke(C, F.x, fy, F.x + F.w, fy, 4, 3); for (let y = F.y - 9, i = 0; y < F.y + F.h; y += 15, i++) { const x = F.x + F.w * .66 + hash(1, i) * 1; T.moveTo(x - 5, y); T.lineTo(x + 5, y + 9); } for (let x = F.x - 9, i = 0; x < F.x + F.w; x += 15, i++) { const y = F.y + F.h * .27 + hash(2, i) * 1; T.moveTo(x, y + 5); T.lineTo(x + 9, y - 5); }
      return { A, B, C, T, P: spots(F, 280, r).map((p, i) => ({ ...p, a: (r() - .5) * .5, k: i })) }; });
    still('parcel', c, F, c => { ink(c, R.A, '#cfa677', 1.5); ink(c, R.B, '#e2be94', 1.5); ink(c, R.C, '#cba172', 5); ink(c, R.C, '#e4c29a', 1.6); const X = F.x + F.w * .66, Y = F.y + F.h * .27;
    for (const p of R.P) { c.save(); c.translate(p.x, p.y); c.rotate(p.a); const col = '#c68f68', k = p.k % 5; pen(c, 3, col); if (k === 0) { c.strokeRect(-92, -26, 184, 52); text(c, 'return to sender', 0, 2, 21, { color: col, weight: 800 }); } else if (k === 1) { for (const q of [44, 33]) { c.beginPath(); c.arc(0, 0, q, 0, TAU); c.stroke(); } text(c, '1736', 0, 1, 19, { color: col, weight: 800 }); c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(46, i * 11); for (let u = 0; u < 5; u++) c.quadraticCurveTo(52 + u * 18, i * 11 + (u % 2 ? 7 : -7), 62 + u * 18, i * 11); } c.stroke(); } else if (k === 2) { for (const u of [-24, 24]) { c.beginPath(); c.moveTo(u, 30); c.lineTo(u, -24); c.moveTo(u - 14, -8); c.lineTo(u, -26); c.lineTo(u + 14, -8); c.stroke(); } c.beginPath(); c.moveTo(-44, 38); c.lineTo(44, 38); c.stroke(); } else if (k === 3) { c.setLineDash([7, 6]); c.strokeRect(-32, -40, 64, 80); c.setLineDash([]); text(c, 'stamp', 0, -8, 16, { color: col }); text(c, 'here', 0, 12, 16, { color: col }); } else { c.beginPath(); c.moveTo(-18, -32); c.lineTo(18, -32); c.quadraticCurveTo(16, 0, 3, 3); c.lineTo(3, 26); c.moveTo(-18, -32); c.quadraticCurveTo(-16, 0, -3, 3); c.lineTo(-3, 26); c.moveTo(-15, 30); c.lineTo(15, 30); c.moveTo(-6, -32); c.lineTo(2, -20); c.lineTo(-5, -12); c.stroke(); } c.restore(); }
    pen(c, 12, '#c89c6c'); c.beginPath(); c.moveTo(X, F.y); c.lineTo(X, F.y + F.h); c.moveTo(F.x, Y); c.lineTo(F.x + F.w, Y); c.stroke(); pen(c, 8, '#ead0ab'); c.stroke(); ink(c, R.T, '#cfa87a', 1.8); // string, and the knot nobody can undo
    c.save(); c.translate(X, Y); for (const [w, col] of [[12, '#c89c6c'], [8, '#ead0ab']]) { pen(c, w, col); c.stroke(new Path2D('M0 0C-20-46-66-44-60-14C-56 10-20 8 0 0C20-46 66-44 60-14C56 10 20 8 0 0M0 0C-8 24-30 34-34 56M0 0C8 24 26 30 38 50')); } c.fillStyle = '#ead0ab'; pen(c, 3, '#c89c6c'); c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill(); c.stroke(); c.restore(); });
  } },
  chess: { ground: '#f4ead2', faint: '#3a2110', back(c, F, t) {
    const R = rule('chess', F, () => { const s = Math.max(88, Math.min(F.w, F.h) / 7), w = Math.max(5, Math.ceil(F.w / s)), h = Math.max(5, Math.ceil(F.h / s)), ox = F.x + (F.w - w * s) / 2, oy = F.y + (F.h - h * s) / 2, D = new Path2D(), W = new Path2D(), e = (i, k) => [ox + i * s + hash(i, k) * 3, oy + k * s + hash(i, k, 2) * 3]; for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) if ((i + k) % 2) { D.moveTo(...e(i, k)); D.lineTo(...e(i + 1, k)); D.lineTo(...e(i + 1, k + 1)); D.lineTo(...e(i, k + 1)); D.closePath(); } const L = tour(w, h).map(v => ({ x: ox + (v % w + .5) * s + hash(v, 5) * s * .08, y: oy + (Math.floor(v / w) + .5) * s + hash(v, 6) * s * .08 })); L.forEach((p, i) => i && stroke(W, L[i - 1].x, L[i - 1].y, p.x, p.y, i, 3)); return { s, D, W, L }; });
    still('chess', c, F, c => { c.fillStyle = '#ecdcb9'; c.fill(R.D); ink(c, R.W, '#e0cb9f', 2.4); for (const p of R.L) { c.fillStyle = '#dfc99c'; c.beginPath(); c.arc(p.x, p.y, 5, 0, TAU); c.fill(); } });
    // and the horse, still at it: a square every three seconds or so
    const n = R.L.length, q = (t / 2.6) % (2 * n - 2), i = Math.floor(q), at = i => R.L[i < n ? i : 2 * n - 2 - i], a = at(i), b = at((i + 1) % (2 * n - 2)), f = clamp((q - i - .72) / .28), k = R.s / 118; c.save(); c.translate(lerp(a.x, b.x, f), lerp(a.y, b.y, f) - Math.sin(f * Math.PI) * R.s * .3); c.scale((b.x < a.x ? 1 : -1) * k, k); c.fillStyle = '#d8bf8c'; c.fill(KNIGHT()); c.fillStyle = '#f4ead2'; c.beginPath(); c.arc(-9, -20, 3.6, 0, TAU); c.fill(); pen(c, 4, '#f4ead2'); c.beginPath(); c.moveTo(-24, 32); c.lineTo(26, 32); c.stroke(); c.restore();
  } },
  night: { ground: '#161b38', faint: '#dfe5ff', dark: true, back(c, F, t) {
    const R = rule('night', F, r => { const S = [new Path2D(), new Path2D()], C = new Path2D(), n = Math.round(F.w * F.h / 5200); for (let i = 0; i < n; i++) { const x = F.x + r() * F.w, y = F.y + r() * F.h, q = .8 + r() ** 3 * 2.6; S[i % 2].moveTo(x + q, y); S[i % 2].arc(x, y, q, 0, TAU); } const E = spots(F, 118, r).map((p, i) => ({ ...p, q: 15 + r() * 17, a: (r() - .5) * .7, k: i })); // eyes, all shut. And between some of them, constellations
      const J = spots(F, 90, r); J.forEach((p, i) => { const near = J.slice(0, i).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (near && Math.hypot(near.x - p.x, near.y - p.y) < 190) stroke(C, near.x, near.y, p.x, p.y, i, 1); C.moveTo(p.x + 4, p.y); C.arc(p.x, p.y, 4, 0, TAU); }); return { S, C, E, m: { x: F.x + F.w * .5, y: F.y + F.h * .5, r: Math.min(F.w, F.h) * .43 } }; }), { m } = R;
    still('night', c, F, c => {
      c.fillStyle = '#1f264c'; c.beginPath(); c.arc(m.x, m.y, m.r, 0, TAU); c.fill(); c.fillStyle = '#192042'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(m.x + hash(i, 1) * m.r * .7, m.y + hash(i, 2) * m.r * .7, m.r * (.06 + .05 * (hash(i, 3) + 1)), m.r * (.05 + .04 * (hash(i, 3) + 1)), .4, 0, TAU); c.fill(); }
      ink(c, R.C, '#232a50', 1.8); c.fillStyle = '#3a4374'; c.fill(R.S[0]); pen(c, 3, '#2e3664'); c.beginPath(); for (const e of R.E) { const C = Math.cos(e.a), S = Math.sin(e.a), P = (u, v) => [e.x + u * C - v * S, e.y + u * S + v * C]; c.moveTo(...P(-e.q, 0)); c.quadraticCurveTo(...P(0, e.q * .9), ...P(e.q, 0)); for (const u of [-.6, -.2, .2, .6]) { const v = .45 * (1 - u * u) * e.q; c.moveTo(...P(u * e.q, v)); c.lineTo(...P(u * e.q * 1.35, v + e.q * .34)); } } c.stroke();
    });
    c.save(); c.globalAlpha *= .55 + .45 * Math.sin(t * 1.1); c.fillStyle = '#3a4374'; c.fill(R.S[1]); c.restore(); // half of the stars breathe
    const up = Math.floor(t / 4), e = R.E[Math.abs(Math.floor(hash(up, 9) * 1e4)) % (R.E.length || 1)], f = t / 4 - up; if (!e || f < .3 || f > .75) return; // now and then one of them cannot sleep
    const o = Math.sin((f - .3) / .45 * Math.PI) ** .4; c.save(); c.translate(e.x, e.y); c.rotate(e.a); c.fillStyle = '#8c97cf'; c.beginPath(); c.moveTo(-e.q, 0); c.quadraticCurveTo(0, -e.q * 1.1 * o, e.q, 0); c.quadraticCurveTo(0, e.q * 1.1 * o, -e.q, 0); c.fill(); c.fillStyle = '#161b38'; c.beginPath(); c.ellipse(Math.sin(t * 2) * e.q * .25, 0, e.q * .3, e.q * .36 * o, 0, 0, TAU); c.fill(); c.restore();
  } },
  // Turned over: black, and everything on it soaked through from the other side, the wrong way round. And something under it is showing.
  under: { ground: '#120e15', faint: BONE, dark: true, back(c, F) {
    const R = rule('under', F, r => {
      const m = { x: F.x + F.w / 2, y: F.y + F.h / 2, r: Math.hypot(F.w, F.h) * .53 }, V = P.weave(6), at = V.map(v => P.flat(v.p)), L = [new Path2D(), new Path2D(), new Path2D()], D = new Path2D(), X = p => m.x + p.x * m.r, Y = p => m.y + p.y * m.r, turn = .22; at.forEach(p => { const { x, y } = p; p.x = x * Math.cos(turn) - y * Math.sin(turn); p.y = x * Math.sin(turn) + y * Math.cos(turn); });
      V.forEach((v, i) => { const a = at[i], s = P.size(a) * m.r; for (const j of v.N) if (j > i) { const q = P.flat(P.between(v.p, V[j].p, .5)), b = at[j], n = { x: q.x * Math.cos(turn) - q.y * Math.sin(turn), y: q.x * Math.sin(turn) + q.y * Math.cos(turn) }, k = P.size(n) > .45 ? 0 : P.size(n) > .14 ? 1 : 2; L[k].moveTo(X(a), Y(a)); L[k].quadraticCurveTo(X({ x: 2 * n.x - (a.x + b.x) / 2 }), Y({ y: 2 * n.y - (a.y + b.y) / 2 }), X(b), Y(b)); } if (s > 9) { const e = Math.min(9, s * .022 + 1); D.moveTo(X(a) + e, Y(a)); D.arc(X(a), Y(a), e, 0, TAU); } });
      return { L, D, B: spots(F, 230, r).map((p, i) => ({ ...p, r: 44 + r() * 58, k: i })) }; });
    still('under', c, F, c => { R.B.forEach(b => { c.fillStyle = ['#1c1220', '#141826', '#1f1414', '#101c1b'][b.k % 4]; c.fill(blob(b.x, b.y, b.r, { shape: ['blob', 'cloud', 'flower'][b.k % 3], seed: b.k, n: 40, amp: .05 })); });
    ['#2c2434', '#261f2d', '#211a27'].forEach((col, i) => ink(c, R.L[i], col, [3, 2, 1.1][i])); c.fillStyle = '#453950'; c.fill(R.D);
    const W = ['hands', 'walk', 'trees', 'tangle', 'a dot', 'sixes', 'paint', 'pairs', 'home']; R.B.forEach(b => { if (b.k % 2) return; c.save(); c.translate(b.x, b.y); c.scale(-1, 1); text(c, W[b.k / 2 % W.length], 0, 0, 30, { color: '#2f2737', weight: 800, rot: hash(b.k, 2) * .2 }); c.restore(); }); });
  } },
};
