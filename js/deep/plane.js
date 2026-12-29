// A plane with more room in it than there is room. Seven triangles meet at every dot, where flat paper has space for six,
// so the paper buckles and there is ever more of it the further out you go (Lobachevsky, Bolyai; Escher drew it as Circle Limit).
// Dots live on one sheet of x² + y² - w² = -1. A frame is a 3×3 matrix that carries the middle, facing right, to a dot and its first line.
// No drawing in here, so tests can import it.
import { TAU } from '../util.js';

export const HANDS = 7, STEP = 2 * Math.acosh(Math.cos(Math.PI / 3) / Math.sin(Math.PI / HANDS)); // the length of every line
export const mul = (A, B) => { const M = new Array(9); for (let r = 0; r < 9; r += 3) for (let c = 0; c < 3; c++) M[r + c] = A[r] * B[c] + A[r + 1] * B[c + 3] + A[r + 2] * B[c + 6]; return M; };
export const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const turn = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
export const slide = d => { const c = Math.cosh(d), s = Math.sinh(d); return [c, 0, s, 0, 1, 0, s, 0, c]; };
// Slide the middle straight to a point given as x, y, w; and its undoing.
export const to = ([x, y, w]) => { const a = Math.atan2(y, x), d = Math.acosh(Math.max(1, w)); return mul(mul(turn(a), slide(d)), turn(-a)); };
export const from = ([x, y, w]) => to([-x, -y, w]);
export const at = M => [M[2], M[5], M[8]]; // where a frame sits
export const move = (M, [x, y, w]) => [M[0] * x + M[1] * y + M[2] * w, M[3] * x + M[4] * y + M[5] * w, M[6] * x + M[7] * y + M[8] * w];
export const far = ([a, b, c], [x, y, w]) => Math.acosh(Math.max(1, c * w - a * x - b * y)); // distance
export const flat = ([x, y, w]) => ({ x: x / (1 + w), y: y / (1 + w) }); // onto a disc of radius 1; angles stay true, the rim is infinitely far away
export const lift = ({ x, y }) => { const q = Math.min(.9995, Math.hypot(x, y)), k = q > 0 ? q / Math.hypot(x, y) : 0, d = 1 - q * q; return [2 * x * k / d, 2 * y * k / d, (1 + q * q) / d]; }; // and back
export const size = p => 1 - p.x * p.x - p.y * p.y; // how small things are drawn there, 1 in the middle
export const between = (p, q, f) => { const d = far(p, q); if (d < 1e-9) return p; const a = Math.sinh((1 - f) * d) / Math.sinh(d), b = Math.sinh(f * d) / Math.sinh(d); return p.map((v, i) => a * v + b * q[i]); };
// Rounding errors would slowly bend a frame out of shape. Straighten it.
export function tidy(M) { const p = at(M), w = Math.sqrt(1 + p[0] ** 2 + p[1] ** 2), T = to([p[0], p[1], w]), R = mul(from([p[0], p[1], w]), M); return mul(T, turn(Math.atan2(R[3], R[0]))); }

// Which way is each neighbour, seen from a frame. Turned round on arrival, so that line 0 always leads back where you came from.
const WAY = Array.from({ length: HANDS }, (_, k) => mul(mul(turn(k * TAU / HANDS), slide(STEP)), turn(Math.PI)));
// Every dot within `deep` steps of the middle: [{M, p, d, N: [neighbours, in order], up}]. 1, 7, 21, 56, 147, 385, 1008: every other Fibonacci number, seven times.
export function weave(deep) {
  const V = [{ M: ONE, p: [0, 0, 1], d: 0, N: [], up: -1 }]; V.seen = new Map([['0,0', 0]]); for (let i = 0; i < V.length; i++) hands(V, i, V[i].d < deep); return V;
}
const hands = (V, i, fresh) => { for (let k = 0; k < HANDS; k++) { const M = mul(V[i].M, WAY[k]), key = Math.round(M[2] * 20) + ',' + Math.round(M[5] * 20); let j = V.seen.get(key); if (j === undefined) { if (!fresh) continue; j = V.length; V.seen.set(key, j); V.push({ M, p: at(M), d: V[i].d + 1, N: [], up: i, key }); } V[i].N.push(j); } };
// The weaving stops somewhere; the plane does not. more: give a dot at the edge the hands it lacks, and say how many there were before. less: forget everybody after the first n.
export function more(V, i) { const n = V.length, v = V[i]; v.few ??= v.N; v.N = []; hands(V, i, true); for (let j = n; j < V.length; j++) hands(V, j, false); return n; }
export function less(V, n) { for (const v of V.splice(n)) V.seen.delete(v.key); for (const v of V) if (v.few) { v.N = v.few; delete v.few; delete v.cell; } }
// Follow directions from the middle: [2, 3, 4] is the third line, then nearly straight on, then nearly straight on.
export const follow = (V, way) => { let M = ONE; for (const k of way) M = mul(M, WAY[k]); const p = at(M); let b = 0, q = Infinity; V.forEach((v, i) => { const d = far(v.p, p); if (d < q) { q = d; b = i; } }); return b; };
