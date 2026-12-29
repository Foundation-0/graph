// Somebody with six legs, everything they own, and small pictures of things. Drawing only, no rules.
import { TAU, clamp, dist, lerp } from '../util.js';
import { INK, PAPER, blob, print, rope } from '../ink.js';
import { critter } from '../critter.js';

// An arrow you can read from anywhere along it: chevrons march the way it goes.
export function march(c, P, t, { color = PAPER, w = 15, ink = INK, from = 0, to = 0, speed = 46, gap = 30, still = false } = {}) {
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + dist(P[i], P[i - 1])); const L = S[S.length - 1], at = s => { let i = 1; while (i < P.length - 1 && S[i] < s) i++; const f = clamp((s - S[i - 1]) / (S[i] - S[i - 1] || 1)); return { x: lerp(P[i - 1].x, P[i].x, f), y: lerp(P[i - 1].y, P[i].y, f), a: Math.atan2(P[i].y - P[i - 1].y, P[i].x - P[i - 1].x) }; };
  rope(c, P, { color, w, edge: 3.5, seed: Math.round(P[0].x) }); c.strokeStyle = ink; c.lineWidth = Math.max(2.5, w * .26); c.lineCap = c.lineJoin = 'round'; c.beginPath(); const h = w * .3;
  for (let s = from + 8 + (still ? gap / 2 : t * speed % gap); s < L - to - 4; s += gap) { const p = at(s), x = Math.cos(p.a), y = Math.sin(p.a); c.moveTo(p.x - x * h + y * h, p.y - y * h - x * h); c.lineTo(p.x + x * h * .5, p.y + y * h * .5); c.lineTo(p.x - x * h - y * h, p.y - y * h + x * h); } c.stroke();
}

const LEGS = [0, 1, 2, 3, 4, 5].map(i => -118 + i * 40), SKIN = '#ff9ac4';
const cuffs = (top, y, w) => new Path2D(`M-148 ${top}H108V112` + [...LEGS].reverse().map(x => `H${x + w}V${y}H${x - w}V112`).join('') + 'H-148Z'); // everything that has six leg holes
const arms = (t, w) => [[{ x: 50, y: -40 }, { x: 8, y: -20 }, { x: -22 + w, y: 22 }], [{ x: 96, y: -40 }, { x: 140, y: -30 }, { x: 152 - w, y: -84 }]];
const sleeve = (c, a, color, w) => { rope(c, a, { color, w, edge: 4, cap: 'butt' }); const [, p, q] = a, L = Math.hypot(q.x - p.x, q.y - p.y), x = -(q.y - p.y) / L * (w / 2 + 2), y = (q.x - p.x) / L * (w / 2 + 2); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(q.x - x, q.y - y); c.lineTo(q.x + x, q.y + y); c.stroke(); };
export const COLOURS = { pants: PAPER, trousers: '#3b55e6', socks: '#ffd400', shoes: '#ff4f5e', shirt: '#b7f0d4', tie: '#ff7a3d', jacket: '#7a45e0', hat: '#15110d' };
// Each piece as it sits on the body. fat: worn over something it should be under.
const WEAR = {
  pants(c) { const P = cuffs(66, 124, 17); print(c, P, { fill: COLOURS.pants }); c.save(); c.clip(P); c.fillStyle = '#ff4f5e'; for (let i = 0; i < 14; i++) { const x = -138 + i * 19, y = 82 + i % 2 * 20; c.beginPath(); c.arc(x - 3, y, 4, 0, TAU); c.arc(x + 3, y, 4, 0, TAU); c.moveTo(x - 7, y + 2); c.lineTo(x, y + 10); c.lineTo(x + 7, y + 2); c.fill(); } c.restore(); },
  trousers(c) { const P = cuffs(52, 168, 16); print(c, P, { fill: COLOURS.trousers }); c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(-146, 64); c.lineTo(106, 64); c.stroke(); c.setLineDash([]); },
  socks(c, t, fat) { const k = fat ? 1.35 : 1; for (const x of LEGS) { const P = new Path2D(`M${x - 11 * k} 140H${x + 11 * k}V${180 - (k - 1) * 14}C${x + 34 * k} ${176 - (k - 1) * 20} ${x + 36 * k} 200 ${x + 20 * k} 200H${x - 4}Q${x - 12 * k} 200 ${x - 11 * k} 186Z`); print(c, P, { fill: COLOURS.socks, off: 0 }); c.save(); c.clip(P); c.strokeStyle = '#ff4f5e'; c.lineWidth = 6; for (const y of [148, 162, 176]) { c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x + 20, y); c.stroke(); } c.restore(); } },
  shoes(c) { for (const x of LEGS) { print(c, new Path2D(`M${x - 15} 176Q${x} 184 ${x + 12} 178Q${x + 42} 184 ${x + 38} 204H${x - 16}Z`), { fill: COLOURS.shoes, off: 0 }); c.strokeStyle = PAPER; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 8, 188); c.lineTo(x + 16, 182); c.stroke(); } },
  shirt(c, t) { for (const a of arms(t, 12)) sleeve(c, a, COLOURS.shirt, 30); const P = new Path2D('M40 -70Q73 -54 106 -70L116 62Q74 76 28 62Z'); print(c, P, { fill: COLOURS.shirt }); c.save(); c.clip(P); c.strokeStyle = '#00a58e'; c.lineWidth = 4; for (let x = 36; x < 116; x += 14) { c.beginPath(); c.moveTo(x, -80); c.lineTo(x, 80); c.stroke(); } c.restore(); print(c, new Path2D('M52 -72L72 -52L62 -36L44 -58ZM94 -72L74 -52L84 -36L102 -58Z'), { fill: PAPER, off: 0 }); },
  tie(c, t) { const w = Math.sin(t * 2) * 4; print(c, new Path2D(`M62 -56H84L80 -38L${92 + w} 58L${73 + w} 84L${54 + w} 58L66 -38Z`), { fill: COLOURS.tie }); c.fillStyle = PAPER; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(73 + w * i / 4, -20 + i * 24, 5, 0, TAU); c.fill(); } },
  jacket(c, t) { for (const a of arms(t, 4)) sleeve(c, a, COLOURS.jacket, 38); print(c, new Path2D('M36 -74L60 -66L56 -10L62 88Q36 94 16 86ZM110 -74L88 -66L92 -10L88 88Q110 94 130 86Z'), { fill: COLOURS.jacket }); c.fillStyle = '#ffd400'; for (const y of [12, 36, 60]) { c.beginPath(); c.arc(48, y, 5, 0, TAU); c.fill(); } },
  hat(c, t) { c.save(); c.translate(74, -166); c.rotate(.12 + Math.sin(t * 2.2) * .05); print(c, new Path2D('M-38 0C-42 -58 42 -58 38 0Z'), { fill: '#2a2430', off: 0 }); c.fillStyle = '#ff4f5e'; c.fillRect(-37, -13, 74, 12); print(c, blob(0, 2, 62, { sy: .16, n: 16 }), { fill: '#2a2430', off: 0 }); c.restore(); },
};
// worn: [{id, t, fat?}] in the order it was put on. Later goes over earlier, whatever sense that makes.
export function somebody(c, worn, t, mood) {
  for (const x of LEGS) { rope(c, [{ x, y: 92 }, { x: x + Math.sin(t * 2 + x) * 1.5, y: 140 }, { x, y: 190 }, { x: x + 19, y: 192 }], { color: SKIN, w: 13, edge: 4 }); }
  for (const a of arms(t, 0)) { rope(c, a, { color: SKIN, w: 16, edge: 4 }); print(c, blob(a[2].x, a[2].y, 13, { n: 9 }), { fill: SKIN, off: 0 }); }
  print(c, new Path2D('M36 40V-62Q74 -88 110 -62V88Q110 114 84 114H-124Q-152 114 -152 78Q-152 40 -120 40Z'), { fill: SKIN, lw: 5, off: 5 }); c.fillStyle = INK; c.beginPath(); c.arc(74, 34, 3.5, 0, TAU); c.fill();
  rope(c, [{ x: -148, y: 62 }, { x: -176, y: 40 + Math.sin(t * 5) * 8 }, { x: -170, y: 10 + Math.sin(t * 5 + 1) * 12 }], { color: SKIN, w: 9, edge: 4 });
  critter(c, { x: 74, y: -116, r: 54, color: SKIN, seed: 21, shape: 'dot', mood }, t);
  for (const w of worn) { const k = Math.min(1, w.t * 3.4), s = 1 + .18 * Math.sin(k * 9) * (1 - k); c.save(); c.translate(0, 40); c.scale(s, 2 - s); c.translate(0, -40); WEAR[w.id](c, t, w.fat); c.restore(); }
}
// ── small pictures, about 30 units across, centred
const P = d => new Path2D(d), S = (c, d, w = 4, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(P(d)); }, F = (c, d, fill, lw = 3.5) => print(c, P(d), { fill, lw, off: 1.5 });
export const ICON = {
  pants(c) { F(c, 'M-22 -12H22L24 6L8 12L4 4H-4L-8 12L-24 6Z', PAPER); c.fillStyle = '#ff4f5e'; for (const [x, y] of [[-13, -3], [0, -5], [13, -3]]) { c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.fill(); } },
  trousers(c) { F(c, 'M-20 -22H20L24 22H13L10 -2H7L6 22H-6L-7 -2H-10L-13 22H-24Z', COLOURS.trousers); },
  socks(c) { F(c, 'M-12 -24H6V2Q22 6 20 16Q18 22 6 22H-6Q-12 20 -12 10Z', COLOURS.socks); S(c, 'M-10 -14H5M-10 -5H5', 4, '#ff4f5e'); },
  shoes(c) { F(c, 'M-22 -8Q-8 0 0 -8Q8 4 20 4Q26 8 25 16H-22Z', COLOURS.shoes); S(c, 'M3 -1L9 -6M10 3L15 -2', 3, PAPER); },
  shirt(c) { F(c, 'M-10 -20Q0 -12 10 -20L27 -8L20 4L14 0V22H-14V0L-20 4L-27 -8Z', COLOURS.shirt); S(c, 'M-6 -4V18M6 -4V18', 3, '#00a58e'); },
  tie(c) { F(c, 'M-7 -24H7L4 -13L11 12L0 25L-11 12L-4 -13Z', COLOURS.tie); },
  jacket(c) { F(c, 'M-10 -22L0 2L10 -22L27 -10L22 8L16 4V22H1V6H-1V22H-16V4L-22 8L-27 -10Z', COLOURS.jacket); },
  hat(c) { F(c, 'M-15 6C-18 -24 18 -24 15 6Z', '#2a2430'); c.fillStyle = '#ff4f5e'; c.fillRect(-14, -3, 28, 7); print(c, blob(0, 9, 26, { sy: .2, n: 12 }), { fill: '#2a2430', off: 0, lw: 3 }); },
  // kitchen
  slippers(c) { F(c, 'M-25 6Q-24 -8 -10 -8Q-4 -8 -2 2Q14 2 22 8Q26 16 20 16H-22Q-26 14 -25 6Z', '#ff8fd0'); print(c, blob(-13, -8, 6, { n: 8 }), { fill: PAPER, off: 0, lw: 3 }); },
  bread(c) { F(c, 'M-20 20V-4Q-28 -20 -8 -20H10Q28 -20 20 -4V20Z', '#ffe0a3'); S(c, 'M-9 -6V9M2 -6V9M12 -6V9', 3, '#c98a3d'); },
  toast(c) { F(c, 'M-24 20V-2Q-24 -8 -16 -8H16Q24 -8 24 -2V20Z', '#ff4f5e'); F(c, 'M-13 -8V-22Q0 -28 13 -22V-8Z', '#d99a4e'); S(c, 'M-14 6H8', 3.5, PAPER); },
  glasses(c) { c.fillStyle = '#dff5ff'; c.strokeStyle = INK; c.lineWidth = 5; for (const x of [-13, 13]) { c.beginPath(); c.arc(x, 2, 11, 0, TAU); c.fill(); c.stroke(); } S(c, 'M-24 0L-28 -8M24 0L28 -8M-3 0Q0 -4 3 0', 4.5); },
  kettle(c) { S(c, 'M-12 -10Q0 -30 12 -10', 5); F(c, 'M-16 18Q-22 -10 0 -12Q22 -10 16 18ZM15 6L27 -8L24 -12L13 -4Z', '#00b8a9'); },
  coffee(c, t = 0) { F(c, 'M-18 -4H14V10Q12 20 -2 20Q-18 20 -18 8Z', PAPER); S(c, 'M14 0Q26 0 22 8Q20 14 13 12', 4.5); c.fillStyle = '#7a4a21'; c.fillRect(-16, -3, 28, 5); const w = Math.sin(t * 4) * 3; S(c, `M-9 -10Q${-14 + w} -16 -9 -22M2 -10Q${-3 + w} -16 2 -22`, 3); },
  awake(c, t = 0) { c.fillStyle = '#fff'; F(c, 'M-26 2Q0 -26 26 2Q0 24 -26 2Z', '#fff'); c.fillStyle = INK; c.beginPath(); c.arc(Math.sin(t) * 5, 0, 9, 0, TAU); c.fill(); S(c, 'M-20 -12L-25 -19M0 -17V-26M20 -12L25 -19', 4); },
  egg(c) { print(c, blob(0, 4, 25, { shape: 'cloud', seed: 4 }), { fill: PAPER, off: 1, lw: 3.5 }); print(c, blob(2, 2, 10, { n: 10 }), { fill: '#ffd400', off: 0, lw: 3 }); },
  bag(c) { S(c, 'M-8 -10V-18H8V-10', 4.5); F(c, 'M-25 -10H25V18H-25Z', '#b5713a'); S(c, 'M-25 2H25', 3); c.fillStyle = '#ffd400'; c.fillRect(-4, -2, 8, 8); },
};
export const cake = (c, x, y, k, t = 0) => { c.save(); c.translate(x, y); c.scale(k, k); F(c, 'M-26 18V-4Q0 -12 26 -4V18Q0 26 -26 18Z', '#ff8fd0'); F(c, 'M-26 -4Q-20 8 -14 0Q-8 12 -2 1Q5 13 11 1Q18 9 26 -4Q0 -14 -26 -4Z', PAPER); print(c, blob(0, -14, 7, { n: 9 }), { fill: '#ff4f5e', off: 0, lw: 3.5 }); S(c, `M0 -21Q${3 + Math.sin(t * 3)} -28 7 -30`, 3); c.restore(); };
export const house = (c, x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); F(c, 'M-30 30V-6L0 -36L30 -6V30Z', PAPER, 4); F(c, 'M-38 -2L0 -40L38 -2L30 4L0 -26L-30 4Z', '#ff4f5e', 4); F(c, 'M-9 30V8H9V30Z', '#3b55e6'); c.restore(); };
