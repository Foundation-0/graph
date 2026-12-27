// Small pure helpers. No DOM in here, so tests can import it from node.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, f) => a + (b - a) * f;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const ease = {
  linear: f => f,
  in: f => f * f * f,
  out: f => 1 - (1 - f) ** 3,
  inOut: f => f < .5 ? 4 * f ** 3 : 1 - (-2 * f + 2) ** 3 / 2,
  back: f => 1 + 2.7 * (f - 1) ** 3 + 1.7 * (f - 1) ** 2,
  elastic: f => f <= 0 ? 0 : f >= 1 ? 1 : 2 ** (-10 * f) * Math.sin((f * 10 - .75) * TAU / 3) + 1,
};
// A seeded random stream: rng(5)() is always the same number.
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Stateless noise in -1..1 for a pair or triple of integers.
export function hash(a, b = 0, c = 0) {
  let h = Math.imul((a | 0) + 374761393, 668265263) ^ Math.imul((b | 0) + 1274126177, 2246822519) ^ Math.imul((c | 0) + 974711, 3266489917);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
}
export function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Nearest point on segment ab to p: {d: distance, f: 0..1 along ab, x, y}
export function toSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1e-9;
  const f = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / L);
  const x = a.x + dx * f, y = a.y + dy * f;
  return { d: Math.hypot(p.x - x, p.y - y), f, x, y };
}
// Crossing of segments ab and cd. Returns the point, or null. Merely touching does not count, unless slack > 0.
export function cross(a, b, c, d, slack = 0) {
  const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den;
  const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
  return t > -slack && t < 1 + slack && u > -slack && u < 1 + slack ? { x: a.x + t * rx, y: a.y + t * ry, t, u } : null;
}
// Evenly spaced points on a circle; first one at the top.
export const ring = (n, r = 1, turn = 0) => Array.from({ length: n }, (_, i) => {
  const a = -TAU / 4 + (i + turn) * TAU / n;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
