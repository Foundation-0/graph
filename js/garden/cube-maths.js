// Cubes in any number of directions. A corner is a number: bit i says whether it went along with pull i. Pure arithmetic, no drawing.
export const bits = m => { let k = 0; for (; m; m &= m - 1) k++; return k; };
export const dots = d => 2 ** d, lines = d => d ? d * 2 ** (d - 1) : 0;
export const edges = d => Array.from({ length: d }, (_, i) => Array.from({ length: 2 ** d }, (_, m) => m).filter(m => !(m >> i & 1)).map(m => [m, m | 1 << i, i])).flat(); // from, to, which pull made it
export const rows = (d, top = 0) => Array.from({ length: d + 1 }, (_, j) => Array.from({ length: 2 ** d }, (_, m) => m).filter(m => bits(m ^ top) === j)); // hung up by one corner: who is how many lines below
export const spots = (V, d = V.length) => Array.from({ length: 2 ** d }, (_, m) => V.slice(0, d).reduce((p, v, i) => { const s = m >> i & 1 ? .5 : -.5; return { x: p.x + v.x * s, y: p.y + v.y * s }; }, { x: 0, y: 0 })); // round the middle
export const tight = P => { let b = Infinity; for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) b = Math.min(b, Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y)); return b; };
