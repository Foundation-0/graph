// What is on the wall, and what lies on the floor. Every one fills a box x0, y0, x1, y1 in the home's own measure. ground: the colour from far away.
import { TAU, hash } from '../util.js';
const each = (a, b, s, f) => { for (let v = Math.floor(a / s) * s; v < b; v += s) f(v, Math.round(v / s)); }, disc = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
const paint = (c, col, f) => { c.beginPath(); f(); c.fillStyle = col; c.fill(); }, draw = (c, col, w, f) => { c.beginPath(); f(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
export const WALLS = {
  plain: { ground: '#ffe3b8', draw() {} },
  stripes: { ground: '#ffd9e6', draw(c, a, b, d, e) { paint(c, '#ffc2d8', () => each(a, d, 90, x => c.rect(x, b, 45, e - b))); } },
  dots: { ground: '#c9efe6', draw(c, a, b, d, e) { paint(c, '#a5dfd2', () => each(b, e, 52, (y, j) => each(a, d, 74, x => disc(c, x + (j % 2) * 37, y + 26, 11)))); } },
  leaves: { ground: '#dff0b4', draw(c, a, b, d, e) { each(b, e, 70, (y, j) => each(a, d, 96, (x, i) => { const X = x + (j % 2) * 48 + 30, Y = y + 34, r = hash(i, j) * 1.2; c.save(); c.translate(X, Y); c.rotate(r); paint(c, '#b7d876', () => { c.moveTo(0, -24); c.quadraticCurveTo(17, 0, 0, 24); c.quadraticCurveTo(-17, 0, 0, -24); }); draw(c, '#dff0b4', 3, () => { c.moveTo(0, -14); c.lineTo(0, 30); }); c.restore(); })); } },
  night: { ground: '#33306b', dark: true, draw(c, a, b, d, e, t) { each(b, e, 62, (y, j) => each(a, d, 80, (x, i) => { const r = (3 + 3 * (hash(i, j) + 1)) * (1 + .25 * Math.sin(t * 1.5 + i * 3 + j)), X = x + 40 + hash(i, j, 2) * 30, Y = y + 30 + hash(i, j, 3) * 22; paint(c, (i + j) % 5 ? '#7d79c9' : '#ffe08a', () => { for (let k = 0; k < 8; k++) { const q = k / 8 * TAU, s = k % 2 ? r * .4 : r * 1.4; c[k ? 'lineTo' : 'moveTo'](X + Math.cos(q) * s, Y + Math.sin(q) * s); } }); })); } },
  waves: { ground: '#b5dcff', draw(c, a, b, d, e) { draw(c, '#8dc3f5', 9, () => each(b, e, 44, (y, j) => { c.moveTo(a, y + 22); each(a, d, 60, x => { c.quadraticCurveTo(x + 15, y + 22 + (j % 2 ? 22 : -22), x + 30, y + 22); c.quadraticCurveTo(x + 45, y + 22 + (j % 2 ? -22 : 22), x + 60, y + 22); }); })); } },
  squares: { ground: '#fffdf6', draw(c, a, b, d, e) { draw(c, '#cfe0ee', 2.5, () => { each(a, d, 40, x => { c.moveTo(x, b); c.lineTo(x, e); }); each(b, e, 40, y => { c.moveTo(a, y); c.lineTo(d, y); }); }); } },
};
// The floor is seen from the front: rows come closer towards the wall.
const rows = (b, e, n, f) => { const y = i => b + (e - b) * (i / n) ** 1.35; for (let i = 0; i < n; i++) f(y(i), y(i + 1), i); };
export const FLOORS = {
  boards: { ground: '#d99a58', draw(c, a, b, d, e) { draw(c, '#b87a3c', 4, () => rows(b, e, 5, (y0, y1, i) => { c.moveTo(a, y1); c.lineTo(d, y1); each(a, d, 260, x => { c.moveTo(x + i * 97 % 260, y0); c.lineTo(x + i * 97 % 260, y1); }); })); } },
  checks: { ground: '#fffdf6', draw(c, a, b, d, e) { const m = (a + d) / 2; paint(c, '#3b3547', () => rows(b, e, 5, (y0, y1, j) => { const s = i => 70 + i * 26, w0 = s((y0 - b) / 46), w1 = s((y1 - b) / 46), n = Math.ceil((d - a) / 2 / 70) + 1; for (let i = -n; i < n; i++) if ((i + j) & 1) { c.moveTo(m + i * w0, y0); c.lineTo(m + (i + 1) * w0, y0); c.lineTo(m + (i + 1) * w1, y1); c.lineTo(m + i * w1, y1); c.closePath(); } })); } },
  carpet: { ground: '#e0567f', draw(c, a, b, d, e) { paint(c, '#c9406a', () => rows(b, e, 9, (y0, y1, j) => each(a, d, 64, x => disc(c, x + j % 2 * 32, (y0 + y1) / 2, 2.5 + j * .5)))); } },
  tiles: { ground: '#bfe3e0', draw(c, a, b, d, e) { const k = .5, r = 46, h = r * Math.sqrt(3) / 2; const C = ['#9fd0cc', '#d9f2ef', '#86bfba']; each(b, e + h, h * 2 * k, (y, j) => each(a, d + r * 3, r * 3, x => { for (const o of [0, 1]) { const X = x + o * r * 1.5, Y = y + o * h * k; paint(c, C[((o - j) % 3 + 3) % 3], () => { for (let s = 0; s < 6; s++) { const q = s / 6 * TAU; c[s ? 'lineTo' : 'moveTo'](X + Math.cos(q) * r * .97, Y + Math.sin(q) * r * .97 * k); } }); } })); } },
  grass: { ground: '#7cc85a', draw(c, a, b, d, e, t) { draw(c, '#4f9e3a', 4, () => rows(b, e, 7, (y0, y1, j) => each(a, d, 46, (x, i) => { const X = x + hash(i, j) * 18 + j % 2 * 23, w = Math.sin(t * 1.3 + X * .01) * 4; for (const s of [-1, 0, 1]) { c.moveTo(X + s * 5, y1); c.quadraticCurveTo(X + s * 6, y1 - 9, X + s * 11 + w, y1 - 15 - (s ? 0 : 5)); } }))); } },
};
// What a home is papered with. A name nobody knows here (from a later game, or made up) stays written down, and looks like the first one.
export const paper = (kind, id) => { const P = kind === 'wall' ? WALLS : FLOORS; return Object.hasOwn(P, id) ? P[id] : Object.values(P)[0]; };
