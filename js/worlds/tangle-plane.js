// Lines cut the paper into rooms. Finding those rooms, with nothing but angles.
import { TAU, toSegment } from '../util.js';
import { flatRooms } from '../graph.js';

// Half-line 2i runs along line i from a to b, 2i+1 runs back. ang(h) is the direction in which h leaves its dot.
// Keep turning the same way at every dot and you walk once round a room. Works on any surface: it never looks at positions.
export function orbits(n, E, ang) {
  const org = h => E[h >> 1][h & 1], fan = Array.from({ length: n }, () => []); for (let h = 0; h < E.length * 2; h++) fan[org(h)].push(h);
  const at = []; fan.forEach(f => { f.sort((a, b) => ang(a) - ang(b)); f.forEach((h, i) => { at[h] = i; }); });
  const next = h => { const f = fan[org(h ^ 1)]; return f[(at[h ^ 1] + f.length - 1) % f.length]; }, seen = new Set(), out = [];
  for (let h = 0; h < E.length * 2; h++) if (!seen.has(h)) { const L = []; for (let k = h; !seen.has(k); k = next(k)) { seen.add(k); L.push(k); } out.push(L); }
  return out;
}
export const area = P => { let s = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; s += p.x * q.y - q.x * p.y; }); return s / 2; };
export const inside = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
// The rooms of a straight-line drawing in one piece. rooms[0] is always the outside.
export function rooms({ n, edges }, pts) {
  if (!edges.length) return [{ dots: [0], poly: [pts[0]], out: true }];
  const org = h => edges[h >> 1][h & 1], ang = h => { const a = pts[org(h)], b = pts[org(h ^ 1)]; return Math.atan2(b.y - a.y, b.x - a.x); };
  const R = orbits(n, edges, ang).map(L => { const dots = L.map(org), poly = dots.map(i => pts[i]); return { dots, poly, size: area(poly), lines: new Set(L.map(h => h >> 1)) }; });
  R.sort((a, b) => a.size - b.size); R[0].out = true; return R; // walked the other way round, so its area is the negative one
}
// The roomiest spot: {x, y, d}, as far as possible from every wall. ok(p) says whether p belongs to the room.
export function middle(box, ok, walls, like = (p, d) => d) {
  const d = p => { let m = Infinity; for (const [a, b] of walls) m = Math.min(m, toSegment(p, a, b).d); return m; }; let best = null, w = (box.x1 - box.x0) / 2, h = (box.y1 - box.y0) / 2, cx = box.x0 + w, cy = box.y0 + h;
  for (let k = 0; k < 4; k++) { for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const p = { x: cx + i / 6 * w, y: cy + j / 6 * h }; if (p.x < box.x0 || p.x > box.x1 || p.y < box.y0 || p.y > box.y1 || !ok(p)) continue; p.d = d(p); p.s = like(p, p.d); if (!best || p.s > best.s) best = p; } if (!best) return null; cx = best.x; cy = best.y; w /= 4; h /= 4; }
  return best;
}
export const boxOf = P => ({ x0: Math.min(...P.map(p => p.x)), x1: Math.max(...P.map(p => p.x)), y0: Math.min(...P.map(p => p.y)), y1: Math.max(...P.map(p => p.y)) });
// Draw a flat graph flat: {pos: [{x, y}] in the unit circle, rooms: rings of dots without the outside}, or null.
// Nail one room to a circle, stretch a rubber band along every line and from the middle of every other room to its corners, and let go (Tutte, 1963).
// Every room gets a turn at being the outside; the airiest drawing wins.
export function flatPose(g) {
  const R = flatRooms(g); if (!R || new Set(R.flat()).size < g.n) return null; let best = null;
  for (const out of R) { const p = nailed(g, out, R.filter(r => r !== out)); let air = Infinity; for (let i = 0; i < g.n; i++) { for (let j = 0; j < i; j++) air = Math.min(air, Math.hypot(p.pos[i].x - p.pos[j].x, p.pos[i].y - p.pos[j].y) * .6); for (const [a, b] of g.edges) if (a !== i && b !== i) air = Math.min(air, toSegment(p.pos[i], p.pos[a], p.pos[b]).d); } if (!best || air > best.air) best = { ...p, air }; }
  return best;
}
function nailed(g, out, rooms) {
  const pos = Array.from({ length: g.n + rooms.length }, () => ({ x: 0, y: 0 })), pull = pos.map(() => []);
  out.forEach((v, i) => { const a = i / out.length * TAU - TAU / 4; pos[v] = { x: Math.cos(a), y: Math.sin(a) }; }); const link = (a, b) => { pull[a].push(b); pull[b].push(a); }; g.edges.forEach(([a, b]) => link(a, b)); rooms.forEach((r, k) => r.forEach(v => link(v, g.n + k))); const free = pos.map((_, i) => i).filter(i => !out.includes(i));
  for (let k = 0; k < 220; k++) for (const v of free) { let x = 0, y = 0; for (const u of pull[v]) { x += pos[u].x; y += pos[u].y; } pos[v] = { x: x / pull[v].length, y: y / pull[v].length }; }
  return { pos: pos.slice(0, g.n), rooms };
}
