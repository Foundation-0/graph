// Grains and who passes them on. A dot that holds as many grains as it has lines gives one along each. No drawing in here.

// ── small graphs. Lines are pairs; a dot numbered n or higher is the pit: whatever falls in is gone.
export const heap = (n, lines) => { const near = Array.from({ length: n }, () => []); for (const [a, b] of lines) { if (a < n) near[a].push(b); if (b < n) near[b].push(a); } return { n, near, deg: near.map(L => L.length) }; };
export const full = (H, h) => H.deg.flatMap((d, v) => h[v] >= d ? [v] : []);
export function fire(H, h, v) { h[v] -= H.deg[v]; for (const u of H.near[v]) if (u < H.n) h[u]++; return h; }
// Let it run out. Returns how it ends and how often everybody gave. pick chooses who goes next: it changes nothing, and that is a theorem.
export function settle(H, h, { pick = L => L[0], most = 1e5 } = {}) { h = h.slice(); const gave = h.map(() => 0), story = []; for (let L; (L = full(H, h)).length && story.length < most;) { const v = pick(L, story, h); fire(H, h, v); gave[v]++; story.push(v); } return { h, gave, story }; }
// In how many orders can it run out?
export function orders(H, h, memo = new Map()) { const k = h.join(); if (memo.has(k)) return memo.get(k); const L = full(H, h), n = L.length ? L.reduce((s, v) => s + orders(H, fire(H, h.slice(), v), memo), 0) : 1; memo.set(k, n); return n; }
// Where to put grains, one at a time, until a single one makes everybody give. Shortest way, from here. (A few hundred quiet states: look at all of them.)
export function wakeAll(H, h) { const seen = new Set([h.join()]), Q = [[h, []]]; for (const [s, way] of Q) for (let v = 0; v < H.n; v++) { const q = s.slice(); q[v]++; const e = settle(H, q), go = [...way, v]; if (e.gave.every(x => x)) return go; const k = e.h.join(); if (!seen.has(k)) { seen.add(k); Q.push([e.h, go]); } } return null; }

// The three small graphs of this world: a table with a pit, two of the same, and a wheel with no way out.
export const TABLE = { n: 5, lines: [[0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4], [3, 4], [3, 5], [4, 5]], load: [0, 1, 0, 2, 1] };
export const PAIR = { n: 5, at: [[-.6, -.5], [.6, -.5], [-.6, .46], [.6, .46], [0, -.02]], lines: [[0, 1], [0, 2], [1, 3], [2, 3], [0, 4], [1, 4], [2, 4], [3, 4], [2, 5], [3, 6]], load: [2, 3, 5, 1, 4] };
export const WHEEL = { n: 6, lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5], [1, 5], [2, 5], [3, 5], [4, 5]], load: [3, 1, 2, 2, 1, 6] };

// ── a floor of tiles, W × W. Every tile has four sides; over the edge is the pit. One row of padding all round catches what falls.
export class Floor {
  constructor(W, fill = 0) { this.W = W; this.w = W + 2; this.h = new Int32Array(this.w * this.w); this.wipe(fill); }
  wipe(fill = 0) { const { W, w, h } = this; h.fill(0); if (fill) for (let y = 1; y <= W; y++) h.fill(fill, y * w + 1, y * w + W + 1); this.x0 = this.y0 = W; this.x1 = this.y1 = 1; this.busy = null; return this; }
  i(x, y) { return (y + 1) * this.w + x + 1; }
  tiles() { const { W, w, h } = this, o = new Uint8Array(W * W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) o[y * W + x] = Math.min(255, h[(y + 1) * w + x + 1]); return o; }
  set(T) { const { W, w, h } = this; for (let i = 0; i < T.length; i++) h[(Math.floor(i / W) + 1) * w + i % W + 1] = T[i]; return this; }
  pour(x, y, n) { this.h[this.i(x, y)] += n; const B = [x + 1, y + 1, x + 1, y + 1]; this.touch(...B); this.seen(B); }
  touch(a, b, c, d) { const B = this.busy; this.busy = B ? [Math.min(B[0], a), Math.min(B[1], b), Math.max(B[2], c), Math.max(B[3], d)] : [a, b, c, d]; }
  // One pass over the part that is still moving, there or back. A tile gives as often as it can at once: the order is nobody's business, so take the fastest.
  sweep() {
    if (!this.busy) return 0; const { w, W, h } = this, B = this.busy, L = Math.max(1, B[0]), T = Math.max(1, B[1]), R = Math.min(W, B[2]), D = Math.min(W, B[3]), back = this.back = !this.back; let any = 0, l = w, r = 0, t = w, b = 0;
    for (let k = T; k <= D; k++) { const y = back ? T + D - k : k, o = y * w; let first = 0, last = 0;
      if (back) { for (let i = o + R; i >= o + L; i--) { const v = h[i]; if (v > 3) { const q = v >> 2; h[i] = v & 3; h[i - 1] += q; h[i + 1] += q; h[i - w] += q; h[i + w] += q; any++; last ||= i; first = i; } } }
      else for (let i = o + L; i <= o + R; i++) { const v = h[i]; if (v > 3) { const q = v >> 2; h[i] = v & 3; h[i - 1] += q; h[i + 1] += q; h[i - w] += q; h[i + w] += q; any++; first ||= i; last = i; } }
      if (first) { if (first - o < l) l = first - o; if (last - o > r) r = last - o; if (y < t) t = y; if (y > b) b = y; } }
    if (!any) { this.busy = null; return 0; } this.busy = [l - 1, t - 1, r + 1, b + 1]; this.seen(this.busy); return any;
  }
  // Everybody who can, once, together: slow enough to watch.
  wave() { const { w, W, h } = this, B = this.busy ?? [1, 1, W, W], L = []; for (let y = Math.max(1, B[1]); y <= Math.min(W, B[3]); y++) for (let i = y * w + Math.max(1, B[0]); i <= y * w + Math.min(W, B[2]); i++) if (h[i] > 3) L.push(i); this.busy = null;
    for (const i of L) { h[i] -= 4; h[i - 1]++; h[i + 1]++; h[i - w]++; h[i + w]++; const x = i % w, y = (i - x) / w; this.touch(x - 1, y - 1, x + 1, y + 1); } if (L.length) this.seen(this.busy); return L.length; }
  seen([a, b, c, d]) { this.x0 = Math.min(this.x0, a); this.y0 = Math.min(this.y0, b); this.x1 = Math.max(this.x1, c); this.y1 = Math.max(this.y1, d); }
  rest() { this.touch(1, 1, this.W, this.W); while (this.sweep()); return this; }
}
// What to add to change nothing. Pile up twice what fits, let it run, and take the difference: it is worth zero, but it is not empty.
export function nothing(W) { const a = new Floor(W, 6).rest().tiles(); return new Floor(W).set(a.map(v => 6 - v)).rest().tiles(); }
// Dhar's fire: burn in from the edge; a tile catches when it holds at least as many grains as it has unburnt neighbours. All burnt: a picture that a long rain could have left behind, and only those survive a zero.
export function burns(W, T) { const left = new Uint8Array(W * W).fill(1); for (let any = 1; any;) { any = 0; for (let i = 0; i < left.length; i++) if (left[i]) { const x = i % W, n = (x && left[i - 1]) + (x < W - 1 && left[i + 1]) + (left[i - W] ?? 0) + (left[i + W] ?? 0); if (T[i] >= n) { left[i] = 0; any = 1; } } } return !left.includes(1); }
export const pour = (W, T, Z) => new Floor(W).set(T.map((v, i) => v + Z[i])).rest().tiles();
// The whole avalanche, wave by wave, for watching.
export function film(W, T, Z) { const F = new Floor(W).set(T.map((v, i) => v + Z[i])), out = [F.tiles()]; let fell = 0; for (let n; (n = F.wave());) { fell += n; out.push(F.tiles()); } return { frames: out, gave: fell }; }

// The carpet: a crab, left half and middle; the right half is the left.
const HALF = `33333333 32323333 32123333 32223133 33233033 33233233 33232222 33222222 33322122 32222222 32322211 33332222 33223222 32332333 33333333`.split(' ');
export const SIDE = 15, CRAB = Uint8Array.from(HALF.flatMap(r => [...r, ...[...r].slice(0, 7).reverse()]), Number);
export const ZERO = nothing(SIDE);
export const TRAYS = (() => { const n = SIDE, m = 7, at = f => Uint8Array.from({ length: n * n }, (_, i) => f(Math.abs(i % n - m), Math.abs(Math.floor(i / n) - m), i)); return [
  at((x, y) => x + y < 2 ? 3 : 0), // hardly anything
  at((x, y) => (x + y) % 4 === 0 ? 1 : Math.max(x, y) % 3 === 1 ? 3 : 2), // looks holy
  ZERO,
  at((x, y, i) => ZERO[i] ^ 1), // its twin, and wrong
]; })();
// How to tell them apart without pouring. Whoever falls takes four from a long diagonal, or gives it two, or leaves it alone: it stays odd, or it stays even.
// So whatever changes nothing has an even one, and only the zero has.
export const slant = (W, T) => { let s = 0; for (let i = 0; i < W; i++) s += T[i * W + i]; return s; };
