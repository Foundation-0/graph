// An invented continent: a Voronoi diagram whose borders were drawn on a bumpy bus.
// Two neighbours share the very same border points, so "touching" is geometry, not a list somebody typed.
import { hash, rng } from '../util.js';

const K = 8; // wobbles per border
// Everything happens in the square -1..1; the room stretches it to fit. Returns {n, edges, regions, borders, coast}.
export function makeMap(seed, { sites = 34, land = 12, relax = 2 } = {}) {
  const r = rng(seed), B = 1.75; let P = Array.from({ length: sites }, () => [(r() * 2 - 1) * B, (r() * 2 - 1) * B]);
  const cell = i => { // clip a big box by the halfway line to every other site; remember who made each side
    let C = [[-B, -B, -1], [B, -B, -1], [B, B, -1], [-B, B, -1]]; const [px, py] = P[i];
    P.forEach(([qx, qy], j) => { if (j === i) return; const mx = (px + qx) / 2, my = (py + qy) / 2, dx = qx - px, dy = qy - py, d = p => (p[0] - mx) * dx + (p[1] - my) * dy, out = [];
      C.forEach((a, k) => { const b = C[(k + 1) % C.length], da = d(a), db = d(b); if (da <= 0) out.push(a); if ((da <= 0) !== (db <= 0)) { const f = da / (da - db); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, da <= 0 ? j : a[2]]); } }); C = out; });
    return C; // [x, y, neighbour across the side that starts here]
  };
  const mid = C => { let A = 0, x = 0, y = 0; C.forEach((a, k) => { const b = C[(k + 1) % C.length], c = a[0] * b[1] - b[0] * a[1]; A += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }); return [x / 3 / A, y / 3 / A]; };
  for (let k = 0; k < relax; k++) P = P.map((_, i) => mid(cell(i)));
  const near = P.map((p, i) => [(p[0] ** 4 + p[1] ** 4) ** .25, i]).sort((a, b) => a[0] - b[0]).slice(0, land).map(x => x[1]), ix = new Map(near.map((s, i) => [s, i])), side = new Map();
  const wiggle = (a, b, i, j) => { // the same points whichever side asks
    const flip = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]), [s, e] = flip ? [b, a] : [a, b], lo = Math.min(i, j), hi = Math.max(i, j), L = Math.hypot(e[0] - s[0], e[1] - s[1]), nx = -(e[1] - s[1]), ny = e[0] - s[0], key = lo * 100 + hi, out = [];
    for (let k = 0; k < K; k++) { const f = k / K, m = Math.min(1, L * 3) * Math.sin(f * Math.PI) * (.2 * hash(seed, key) + .075 * hash(seed, key, k) + .1 * Math.sin(f * 9 + key)); out.push([s[0] + (e[0] - s[0]) * f + nx * m, s[1] + (e[1] - s[1]) * f + ny * m, key * 10 + k]); }
    out.push([e[0], e[1], key * 10 + K]); return flip ? out.reverse() : out;
  };
  const regions = near.map(s => { const C = cell(s), pts = []; C.forEach((a, k) => { const b = C[(k + 1) % C.length], j = a[2], w = wiggle(a, b, s, j); pts.push(...w.slice(0, -1)); const id = Math.min(s, j) + ',' + Math.max(s, j), o = side.get(id) ?? { of: [], pts: w, len: Math.hypot(a[0] - b[0], a[1] - b[1]) }; o.of.push(ix.get(s)); side.set(id, o); }); return pts; });
  const all = [...side.values()], borders = all.filter(o => o.of.length === 2).sort((a, b) => a.of[0] - b.of[0] || a.of[1] - b.of[1]);
  return { n: land, regions, borders, coast: all.filter(o => o.of.length === 1), edges: borders.map(o => o.of) };
}
export const within = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
// The roomiest spot in a country: where its face goes. {x, y, r}
export function roomiest(poly) {
  const X = poly.map(p => p.x), Y = poly.map(p => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); let best = { r: -1 };
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const p = { x: x0 + (x1 - x0) * i / 16, y: y0 + (y1 - y0) * j / 16 }; if (!within(p, poly)) continue; let r = Infinity; for (const q of poly) r = Math.min(r, (q.x - p.x) ** 2 + (q.y - p.y) ** 2); if (r > best.r) best = { ...p, r }; }
  return { ...best, r: Math.sqrt(best.r) };
}
