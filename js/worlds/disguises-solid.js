// Solid things made of dots and lines, seen by a camera that may come very close. Pure arithmetic, no drawing.
const PHI = (1 + Math.sqrt(5)) / 2, dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, S2 = [-1, 1];
const spin3 = l => l.flatMap(([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]);

// {n, edges, V: corners on the unit sphere, faces: [corner indices in order], N: which way each face looks}
export function solid(kind) {
  const corners = S2.flatMap(x => S2.flatMap(y => S2.map(z => [x, y, z]))), pm = (a, b) => S2.flatMap(s => S2.map(q => [0, s * a, q * b]));
  const V = (kind === 'cube' ? corners : [...corners, ...spin3(pm(1 / PHI, PHI))]).map(unit), N = (kind === 'cube' ? S2.flatMap(s => spin3([[s, 0, 0]])) : spin3(pm(PHI, 1))).map(unit);
  let near = Infinity; const D = (i, j) => Math.hypot(...V[i].map((x, k) => x - V[j][k])), edges = [];
  for (let i = 0; i < V.length; i++) for (let j = 0; j < i; j++) near = Math.min(near, D(i, j));
  for (let i = 0; i < V.length; i++) for (let j = 0; j < i; j++) if (D(i, j) < near * 1.01) edges.push([j, i]);
  const faces = N.map(m => { const top = Math.max(...V.map(v => dot3(v, m))), on = V.map((_, i) => i).filter(i => dot3(V[i], m) > top - 1e-6), a = unit(cross3(m, Math.abs(m[0]) < .9 ? [1, 0, 0] : [0, 1, 0])), b = cross3(m, a), q = i => Math.atan2(dot3(V[i], b), dot3(V[i], a)); return on.sort((i, j) => q(i) - q(j)); });
  return { n: V.length, edges, V, faces, N };
}
export const still = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const turn = (R, v) => R.map(r => dot3(r, v));
// R turned further by angle q around axis u
export function rotate(R, u, q) {
  const [x, y, z] = unit(u), c = Math.cos(q), s = Math.sin(q), k = 1 - c, M = [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
  const T = [0, 1, 2].map(j => [R[0][j], R[1][j], R[2][j]]), O = M.map(r => T.map(col => dot3(r, col)));
  const a = unit(O[0]), b0 = O[1].map((v, i) => v - dot3(O[1], a) * a[i]), b = unit(b0); return [a, b, cross3(a, b)]; // keep it a pure rotation
}
// A step (share f of the way) towards looking straight into the nearest face, with one corner pointing up.
export function faceOn(R, S, f) {
  let best = 0; S.N.forEach((m, i) => { if (turn(R, m)[2] > turn(R, S.N[best])[2]) best = i; });
  const m = turn(R, S.N[best]), q = Math.acos(Math.min(1, m[2])); if (q > 1e-4) R = rotate(R, cross3(m, [0, 0, 1]), q * f);
  const F = S.faces[best], step = Math.PI * 2 / F.length, v = turn(R, S.V[F[0]]), goal = F.length === 4 ? Math.PI / 4 : -Math.PI / 2; let d = (goal - Math.atan2(v[1], v[0])) % step; if (d > step / 2) d -= step; if (d < -step / 2) d += step;
  return { R: rotate(R, [0, 0, 1], d * f), face: best, off: q + Math.abs(d) };
}
// Flat positions seen from a camera at distance D in front. near: 0 far … bigger is closer.
export const look = (R, S, D, k) => S.V.map(v => { const [x, y, z] = turn(R, v), w = 1 / (D - z); return { x: x * w * k, y: y * w * k, w, z }; });
