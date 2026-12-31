// What lines and dots are drawn with. Names and prices are in js/looks.js; `pen` in js/ink.js is whichever is in the hand just now.
// A pen changes how something is drawn, never what it says: the colour, the width, the outline, whether a line is whole or broken, and the face all stay.
//   line(ctx, P, pts, { color, w, line, edge, seed, amp })   P: the path, already wobbled. pts: the points it came from, not yet. In place of the usual two strokes
//   dot(ctx, B, { r, color, line, lw, seed, shape })    B: the body, round 0,0. The face goes on top
//   still: this one does not wobble
import { TAU, clamp, hash, lerp } from './util.js';
import { INK, PAPER, SHAPES, boil, mix, pen, print } from './ink.js';

// #rgb, #rgba, #rrggbb and #rrggbbaa as [the colour without its alpha, the alpha]. null: not one of those.
const six = c => { if (!/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)) return null; const h = c.length < 6 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c; return [h.slice(0, 7), h.slice(7)]; };
const tint = (a, b, f) => { const h = six(a); return h ? mix(h[0], b, f) + h[1] : a; }, seen = new Map();
const light = c => { if (!seen.has(c)) { const h = six(c)?.[0], [r, g, b] = h ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) : [1, 1, 1]; seen.set(c, .3 * r + .59 * g + .11 * b > .62); } return seen.get(c); };
const stroke = (c, P, color, w, cap = 'round') => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(P); };
const dashes = (c, D, off = 0) => { c.setLineDash(D); c.lineDashOffset = off; }, whole = c => { c.setLineDash([]); c.lineDashOffset = 0; };
const WIDE = 11, plain = (c, P, { color, w, line, edge }) => { stroke(c, P, line, w + edge * 2); stroke(c, P, color, w); }; // wide lines often have something written on them, like arrows: pens with a pattern leave those alone
const faint = (c, a, draw) => { const was = c.globalAlpha; c.globalAlpha = was * a; draw(); c.globalAlpha = was; };

// The same curve as rope() draws, as many short pieces. X, Y: the points, D: how far along each of them is.
const X = [], Y = [], D = []; let N = 0;
function flat(p) {
  const n = p.length; N = 0; const put = (x, y) => { D[N] = N ? D[N - 1] + Math.hypot(x - X[N - 1], y - Y[N - 1]) : 0; X[N] = x; Y[N++] = y; }; put(p[0].x, p[0].y);
  if (n > 8) for (let i = 1; i < n; i++) put(p[i].x, p[i].y); else { for (let i = 1; i < n - 1; i++) { const x0 = X[N - 1], y0 = Y[N - 1], a = p[i], b = p[i + 1], x1 = (a.x + b.x) / 2, y1 = (a.y + b.y) / 2; for (let k = 1; k <= 5; k++) { const u = k / 5, z = 1 - u; put(z * z * x0 + 2 * z * u * a.x + u * u * x1, z * z * y0 + 2 * z * u * a.y + u * u * y1); } } put(p[n - 1].x, p[n - 1].y); }
  return D[N - 1];
}
// The points as P has them just now, for a pen that does not draw P itself.
const shaky = (pts, seed, k) => k ? pts.map((p, i) => ({ x: p.x + k * hash(seed, i * 2, boil.f), y: p.y + k * hash(seed, i * 2 + 1, boil.f) })) : pts;
// Every `step` along it: f(x, y, dx, dy, k), dx and dy being the way it goes there.
function every(step, from, to, f) { let i = 1, k = 0; for (let d = from; d <= to; d += step) { while (i < N - 1 && D[i] < d) i++; const L = D[i] - D[i - 1] || 1, u = (d - D[i - 1]) / L, dx = (X[i] - X[i - 1]) / L, dy = (Y[i] - Y[i - 1]) / L; f(X[i - 1] + dx * L * u, Y[i - 1] + dy * L * u, dx, dy, k++); } }

export const PENS = {
  ink: {},
  // Pressed a little too hard.
  wax: {
    line(c, P, pts, o) {
      if (o.w > WIDE) return plain(c, P, o); const { color, w, line, edge, seed } = o; dashes(c, [5, 6, 2, 7, 9, 5], seed * 13); faint(c, .75, () => stroke(c, P, line, w + edge * 3.4, 'butt')); whole(c); stroke(c, P, line, w + edge * 1.5); stroke(c, P, color, w);
      dashes(c, [9, 5, 3, 8, 14, 6], seed * 7); faint(c, .3, () => stroke(c, P, light(color) ? INK : PAPER, w * .4, 'butt')); whole(c);
    },
    dot(c, B, { r, color, line, lw, seed }) {
      c.fillStyle = color; c.fill(B); const Z = new Path2D(), a = hash(seed, 3) * .5 - .7, x = Math.cos(a), y = Math.sin(a); for (let i = -4; i <= 4; i++) { const v = i / 4.6 * r, h = Math.sqrt(r * r - v * v) * .86 * (i % 2 ? 1 : -1); Z.lineTo(x * h - y * v, y * h + x * v); }
      faint(c, .2, () => stroke(c, Z, INK, r * .14)); dashes(c, [r * .3, r * .12, r * .1, r * .2], seed * 9); faint(c, .75, () => stroke(c, B, line, lw * 2.3, 'butt')); whole(c); stroke(c, B, line, lw * .9);
    },
  },
  // Nothing is sewn on for ever.
  thread: {
    line(c, P, pts, o) { if (o.w > WIDE) return plain(c, P, o); const { color, w, line, edge } = o, W = w + edge * 2, L = [Math.max(7, w * 1.3), W + 4]; stroke(c, P, line, Math.max(3, w * .5)); dashes(c, L); stroke(c, P, line, W); stroke(c, P, color, w); whole(c); },
    dot(c, B, { r, color, line, lw, seed }) { print(c, B, { fill: color, line, lw, off: clamp(r * .09, 0, 4) }); if (r < 14) return; c.save(); c.scale(.8, .8); c.rotate(hash(seed, 2) * .2); dashes(c, [r * .16, r * .17]); stroke(c, B, light(color) ? INK : PAPER, lw * .75); whole(c); c.restore(); },
  },
  // Please stand clear of the doors.
  metro: { still: true,
    line(c, P, pts, o) { if (o.w > WIDE) return plain(c, P, o); const { color, w, line, edge } = o; stroke(c, P, line, w + edge * 2.4); if (!light(color) || light(line)) { stroke(c, P, color, w + edge * .4); return stroke(c, P, light(color) ? INK : PAPER, Math.max(1.4, w * .22)); } dashes(c, [w * 1.9, w * 1.1]); stroke(c, P, color, w * .92, 'butt'); whole(c); }, // thin pale lines are for trains, as on any map.
    dot(c, B, { r, color, line, lw }) { c.fillStyle = color; c.fill(B); stroke(c, B, line, lw * 3.4); stroke(c, B, light(line) ? INK : PAPER, lw * 1.4); },
  },
  // It was only a stick when you got here.
  vine: {
    line(c, P, pts, o) {
      plain(c, P, o); if (o.w > WIDE) return; /* no leaves: they would hang over whatever is written on it */ const { w, line, seed } = o, L = flat(pts), s = 5 + w * .85, Q = new Path2D(); if (L < 70) return;
      every(Math.max(33, w * 3.6), 34 + (seed % 5) * 2, L - 32, (x, y, dx, dy, k) => { const q = k % 2 ? 1 : -1, nx = -dy * q, ny = dx * q, bx = x + nx * w * .4, by = y + ny * w * .4, tx = bx + (nx * .85 + dx * .75) * s * 1.7, ty = by + (ny * .85 + dy * .75) * s * 1.7; Q.moveTo(bx, by); Q.quadraticCurveTo(bx + nx * s * 1.35, by + ny * s * 1.35, tx, ty); Q.quadraticCurveTo(bx + dx * s * 1.25, by + dy * s * 1.25, bx, by); });
      stroke(c, Q, line, 5); c.fillStyle = '#4fae3c'; c.fill(Q);
    },
    dot(c, B, { r, color, line, lw, seed }) {
      if (r > 13) { const Q = new Path2D(), n = 6 + Math.abs(seed) % 3; for (let i = 0; i < n; i++) { const a = i / n * TAU + seed, x = Math.cos(a) * r * .92, y = Math.sin(a) * r * .92; Q.moveTo(x + r * .4, y); Q.arc(x, y, r * .4, 0, TAU); } stroke(c, Q, line, lw * 1.7); c.fillStyle = tint(color, light(color) ? '#ff9326' : PAPER, .5); c.fill(Q); }
      print(c, B, { fill: color, line, lw, off: 0 });
    },
  },
  // Pulled. It will come back.
  gum: {
    line(c, P, pts, { color, w, line, edge, seed, amp }) {
      const L = flat(shaky(pts, seed, amp)) || 1, side = g => { const Q = new Path2D(), W = i => { const u = Math.abs(D[i] / L * 2 - 1); return lerp(w * .2, w * 1.35, u ** 3) + g; }; for (const s of [1, -1]) for (let k = 0; k < N; k++) { const i = s > 0 ? k : N - 1 - k, a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), q = Math.hypot(X[b] - X[a], Y[b] - Y[a]) || 1, h = W(i) * s; Q.lineTo(X[i] - (Y[b] - Y[a]) / q * h, Y[i] + (X[b] - X[a]) / q * h); } Q.closePath(); return Q; };
      c.lineJoin = 'round'; c.fillStyle = line; c.fill(side(edge)); c.fillStyle = color; c.fill(side(0));
    },
    dot(c, B, { r, color, line, lw }) { print(c, B, { fill: color, line, lw, off: 0 }); if (r < 11) return; c.fillStyle = light(color) && !six(color) ? PAPER : tint(color, '#ffffff', .72); c.beginPath(); c.ellipse(-r * .5, -r * .6, r * .24, r * .12, -.7, 0, TAU); c.moveTo(-r * .72, -r * .22); c.arc(-r * .78, -r * .22, r * .07, 0, TAU); c.fill(); },
  },
  // It was 1983 all along.
  pixel: { still: true,
    line(c, P, pts, { color, w, line, edge }) {
      const L = flat(pts), q = 5, a = Math.max(1, Math.round(w / q)) * q, b = a + Math.max(1, Math.round(edge * 1.2 / q)) * q * 2, at = v => Math.round(v / q) * q, A = new Path2D(), I = new Path2D(); let px, py; every(q, 0, L, (x, y) => { x = at(x); y = at(y); if (x === px && y === py) return; px = x; py = y; A.rect(x - b / 2, y - b / 2, b, b); I.rect(x - a / 2, y - a / 2, a, a); }); c.fillStyle = line; c.fill(A); c.fillStyle = color; c.fill(I);
    },
    dot(c, B, { r, color, line, seed, shape }) {
      const q = Math.max(2, Math.round(r / 6)), f = SHAPES[shape] ?? SHAPES.dot, rows = (R, col) => { c.fillStyle = col; c.beginPath(); const n = Math.ceil(R * 1.15 / q); for (let i = -n; i < n; i++) { let l = 0, m = 0; for (let j = -n; j < n; j++) { const x = (j + .5) * q, y = (i + .5) * q; if (Math.hypot(x, y) <= R * f(Math.atan2(y, x), seed)) { l = Math.min(l, j); m = Math.max(m, j + 1); } } if (m > l) c.rect(l * q, i * q, (m - l) * q, q); } c.fill(); };
      rows(r + q * .7, line); rows(r - q * .6, color);
    },
  },
  // As strong as all of them.
  chain: {
    line(c, P, pts, o) { if (o.w > WIDE) return plain(c, P, o); const { color, w, line, edge } = o, L = flat(pts), l = Math.max(9, w * 1.25), step = l * 2.1 + w, n = Math.max(1, Math.round(L / step)), s = L / n, k = Math.max(0, s - w * .55); if (L < step * .8) return plain(c, P, o); /* too short for a link */ dashes(c, [s * .5, s * .5], s * .25); stroke(c, P, line, w * .5 + edge * 1.6); dashes(c, [k * .5, s - k * .5], -(s - k * .5) / 2); stroke(c, P, line, w * 1.5 + edge * 2); stroke(c, P, color, w * 1.5); stroke(c, P, line, w * .42); whole(c); },
    dot(c, B, { r, color, line, lw, seed }) { print(c, B, { fill: color, line, lw: lw * 1.5, off: 0 }); if (r < 15) return; c.fillStyle = light(color) ? INK : PAPER; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, x = Math.cos(a) * r * .8, y = Math.sin(a) * r * .8; c.moveTo(x + r * .055, y); c.arc(x, y, r * .055, 0, TAU); } c.fill(); },
  },
};
export const take = id => { const p = Object.hasOwn(PENS, id) ? PENS[id] : PENS.ink; Object.assign(pen, { line: p.line ?? null, dot: p.dot ?? null, still: !!p.still }); };
