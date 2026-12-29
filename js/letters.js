// An alphabet in which every letter is a graph. Each pair of digits is a dot (column 0-2, row 0-4).
import { INK, PAPER, blob, rope } from './ink.js';
import { hash, ease, clamp } from './util.js';

const F = {
  a: '04-01-10-21-24 02-22', b: '00-04-14-23-12-21-10-00 02-12', c: '20-10-01-03-14-24', d: '00-04-14-23-21-10-00', e: '20-00-02-04-24 02-12', f: '20-00-02-04 02-12',
  g: '20-10-01-03-14-24-22-12', h: '00-02-04 20-22-24 02-22', i: '00-04', j: '20-23-14-03', k: '00-02-04 20-02-24', l: '00-04-24', m: '04-00-12-20-24', n: '04-00-24-20', o: '10-01-03-14-23-21-10',
  p: '04-02-00-10-21-12-02', q: '10-01-03-14-23-21-10 13-24', r: '04-02-00-10-21-12-02 12-24', s: '20-10-01-12-23-14-04', t: '00-10-20 10-14', u: '00-03-14-23-20', v: '00-14-20', w: '00-04-12-24-20',
  x: '00-12-24 20-12-04', y: '00-12-20 12-14', z: '00-20-04-24', 0: '10-01-03-14-23-21-10', 1: '01-10-14', 2: '01-10-21-04-24', 3: '00-20-12-23-14-04', 4: '14-10-03-23', 5: '20-00-02-12-23-14-04', 6: '20-01-03-14-23-12-02', 7: '00-20-14', 8: '10-01-12-21-10 12-03-14-23-12', 9: '14-23-21-10-01-12-22',
  '!': '00-02 04', '?': '01-10-21-12 14', '.': '04', '=': '01-21 03-23', '+': '02-22 11-13', '-': '02-22', "'": '00-01',
};
// Lay text out. Returns {dots: [{x, y, ch}], lines: [[i, j]], w, h}, centred on 0,0. size = letter height.
export function spell(str, size, maxW = Infinity) {
  const u = size / 4, words = str.toLowerCase().split(' ').map(w => {
    const dots = [], lines = []; let x = 0;
    [...w].forEach((ch, k) => {
      const at = new Map(); let W = 0;
      for (const s of (F[ch] ?? '').split(' ')) { let last = -1; for (const p of s.split('-')) { if (!p) continue; if (!at.has(p)) { at.set(p, dots.length); dots.push({ x: x + p[0] * u, y: (p[1] - 2) * u, ch: k }); W = Math.max(W, +p[0]); } const i = at.get(p); if (last >= 0) lines.push([last, i]); last = i; } }
      x += (W + 1.4) * u;
    });
    return { dots, lines, w: Math.max(0, x - 1.4 * u) };
  });
  const rows = [[]]; let w = 0;
  for (const W of words) { if (w && w + u * 2 + W.w > maxW) { rows.push([]); w = 0; } rows[rows.length - 1].push(W); w += (w ? u * 2 : 0) + W.w; }
  const out = { dots: [], lines: [], w: 0, h: rows.length * size + (rows.length - 1) * size * .5 };
  rows.forEach((r, k) => {
    const rw = r.reduce((s, W) => s + W.w, 0) + (r.length - 1) * u * 2; out.w = Math.max(out.w, rw); let x = -rw / 2; const y = -out.h / 2 + size / 2 + k * size * 1.5;
    for (const W of r) { const o = out.dots.length; W.dots.forEach(d => out.dots.push({ x: d.x + x, y: d.y + y, ch: d.ch })); W.lines.forEach(([a, b]) => out.lines.push([a + o, b + o])); x += W.w + u * 2; }
  });
  return out;
}
// Largest size at which text fits a box.
export function fitSpell(str, maxW, maxH, top = 200) {
  let s = top; for (; s > 14; s *= .93) { const L = spell(str, s, maxW); if (L.w <= maxW && L.h <= maxH) return { ...L, size: s }; }
  return { ...spell(str, s, maxW), size: s };
}
// Springy letters: tint[i] colours a line; they shy away from the pointer, and can be plucked.
export class Letters {
  constructor(str, maxW, maxH, { top, color = PAPER, dot = INK, line = INK, from = 1 } = {}) {
    Object.assign(this, fitSpell(str, maxW, maxH, top), { color, dot, line, age: 0 });
    this.dots.forEach((d, i) => { d.hx = d.x; d.hy = d.y; d.vx = d.vy = 0; d.late = i * .012; d.x += hash(i, 1) * 900 * from; d.y += hash(i, 2) * 700 * from; });
  }
  update(dt, p) { // p: pointer relative to the word's centre, or null
    this.age += dt;
    for (const d of this.dots) {
      let ax = (d.hx - d.x) * 90, ay = (d.hy - d.y) * 90;
      if (p) { const dx = d.x - p.x, dy = d.y - p.y, q = Math.hypot(dx, dy) || 1, R = this.size * .7; if (q < R) { ax += dx / q * (R - q) * 130; ay += dy / q * (R - q) * 130; } }
      if (this.age < d.late) continue;
      const k = Math.exp(-9 * dt); d.vx = (d.vx + ax * dt) * k; d.vy = (d.vy + ay * dt) * k; d.x += d.vx * dt; d.y += d.vy * dt;
    }
  }
  draw(ctx, x, y, { alpha = 1, scale = 1 } = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.globalAlpha *= alpha;
    drawSpell(ctx, this, this); ctx.restore();
  }
}
export function drawSpell(ctx, L, { color = PAPER, dot = INK, line = INK, grow = 1 } = {}) {
  const w = L.size * .13, g = ease.back(clamp(grow));
  // edge pass first, then colour, so joins look like one continuous stroke
  for (const pass of [0, 1]) L.lines.forEach(([a, b], i) => { const p = L.dots[a], q = L.dots[b], m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; rope(ctx, [p, m, q], pass ? { color: L.tint?.[i] ?? color, w, edge: 0, line: null, seed: i, amp: w * .12 } : { color: line, w: w + L.size * .07, edge: 0, line: null, seed: i, amp: w * .12 }); });
  L.dots.forEach((d, i) => { ctx.fillStyle = dot; ctx.fill(blob(d.x, d.y, w * 1.02 * g, { n: 10, seed: i, amp: .08 })); });
}
