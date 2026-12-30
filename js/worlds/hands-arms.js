// Rubber-hose arms with white gloves. A line, looked at closely, is two hands holding: one from each end.
import { TAU, clamp, dist, lerp } from '../util.js';
import { INK, PAPER, rope } from '../ink.js';

// Fat strokes in two passes, ink then white, so a glove always reads as one clean shape.
const mitt = (c, L) => { c.lineCap = 'round'; for (const pass of [0, 1]) { c.strokeStyle = pass ? PAPER : INK; for (const [a, b, d, e, w] of L) { c.lineWidth = w + (pass ? 0 : 6.5); c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } } };
const POSE = {
  open: [[4, -6, 19, -14, 9], [6, 0, 25, -2, 9.5], [4, 6, 20, 11, 9], [-4, -6, 1, -21, 9], [-5, 0, 3, 0, 21]],
  grab: [[4, -7, 15, -11, 9], [6, 0, 18, 0, 9.5], [4, 7, 15, 10, 9], [-3, -6, 10, -17, 9], [-5, 0, 3, 0, 21]],
};
// One glove. x, y is the palm, a the way the fingers point.
export function glove(c, x, y, a, s = 1, { pose = 'open', flip = 1 } = {}) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s * flip); mitt(c, [[-15, -7, -15, 7, 7]]); mitt(c, POSE[pose]);
  c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); for (const y of [-4, 2]) { c.moveTo(-5, y); c.lineTo(3, y); } c.stroke(); c.restore();
}
// Two gloves, one grip.
export function clasp(c, x, y, a, s = 1) {
  c.save(); c.translate(x, y); c.rotate(a); if (Math.cos(a) < 0) c.rotate(Math.PI); c.scale(s, s);
  mitt(c, [[-23, -7, -23, 7, 7], [23, -7, 23, 7, 7]]); mitt(c, [[-10, 1, 4, 1, 21], [10, 1, -4, 1, 21]]);
  mitt(c, [[-8, -8, 5, -14, 8]]); for (const k of [0, 1, 2]) mitt(c, [[8 - k, -5 + k * 6.6, -5 - k * .5, -3 + k * 6.6, 4.6]]); c.restore();
}

// Everybody's hands. n.want = how many a creature has; `open` = they grow a hand whenever they need one.
export class Arms {
  constructor(g, S, { open = false, len = 34 } = {}) {
    Object.assign(this, { g, S, open, len, all: [], calm: false, grabs: [null, null] }); // grabs: the glove each of two people is pulling (js/two.js)
    S.opts.link = true; S.opts.move = false; S.on.drawEdge = () => true;
    const hitNode = S.hitNode, hitEdge = S.hitEdge, draw = S.draw;
    S.hitNode = (p, slop) => { // a glove counts as its owner
      const n = hitNode.call(S, p, slop); if (n && dist(p, n) < n.r * 1.05) return n; let best = n, d = n ? dist(p, n) : Math.max(24, 21 / g.s); for (const h of this.all) { const q = dist(p, h); if (!h.e && !h.gone && !this.grabs.includes(h) && !S.hands.some(x => x.press?.n === h.n) && q < d) { d = q; best = h.n; } } return best; };
    S.hitEdge = (p, slop) => { let best = null, d = Math.max(28, 24 / g.s); for (const h of this.all) if (h.e) { const q = dist(p, h); if (q < d) { d = q; best = h.e; } } return best ?? hitEdge.call(S, p, slop); };
    S.draw = c => { S.opts.link = false; draw.call(S, c); S.opts.link = true; }; // the stage's own string stays in its box: we have arms
    S.on.link = (a, b) => (open || (this.free(a).length > 0 && this.free(b).length > 0)) && !this.shut;
    S.on.unlink = e => { this.letGo(e); return false; }; S.on.tapEdge = e => this.letGo(e);
    S.on.linked = e => { this.hold(e); this.onhold?.(e); };
  }
  of(n) { return this.all.filter(h => h.n === n && !h.gone); }
  free(n) { return this.all.filter(h => h.n === n && !h.e && !h.gone); }
  get idle() { return this.all.filter(h => !h.e && !h.gone).length; }
  grow(n, k = 1, late = 0) { for (let i = 0; i < k; i++) { const a = -TAU / 4 + (this.of(n).length % 2 ? 1 : -1) * (.4 + this.of(n).length * .5) + n.seed; const h = { n, a, av: 0, x: n.x, y: n.y, vx: 0, vy: 0, size: 0, ph: n.seed * 1.7 + i * 2.1, wait: late + i * .12, flip: i % 2 ? 1 : -1 }; this.all.push(h); } n.want = this.of(n).length; }
  shrink(h) { h.gone = true; }
  near(n, p) { const F = this.free(n).sort((a, b) => dist(a, p) - dist(b, p)); return F.find(h => !this.grabs.includes(h)) ?? F[0]; } // rather one that nobody is pulling
  hold(e) {
    for (const [n, m] of [[e.a, e.b], [e.b, e.a]]) { let h = this.grabs.find(x => x?.n === n && !x.e) ?? this.near(n, m); if (!h || h.e) { this.grow(n); h = this.all[this.all.length - 1]; h.wait = 0; h.a = Math.atan2(m.y - n.y, m.x - n.x); } h.e = e; h.wait = 0; const L = dist(n, m) || 1; n.vx += (m.x - n.x) / L * 330; n.vy += (m.y - n.y) / L * 330; }
    this.grabs = this.grabs.map(h => h?.e ? null : h); e.curve = this.around(e); this.g.sound.noise(.05, 1100, .3);
  }
  around(e) { // bow out if somebody is standing in the way
    const { a, b } = e, L = Math.hypot(b.hx - a.hx, b.hy - a.hy) || 1, nx = -(b.hy - a.hy) / L, ny = (b.hx - a.hx) / L; let c = 0;
    for (const m of this.S.nodes) if (m !== a && m !== b) { const u = ((m.hx - a.hx) * (b.hx - a.hx) + (m.hy - a.hy) * (b.hy - a.hy)) / L / L, off = (m.hx - a.hx) * nx + (m.hy - a.hy) * ny; if (u > .1 && u < .9 && Math.abs(off) < m.r + 16) c = (off > 0 ? -1 : 1) * (m.r + 34 - Math.abs(off)) / (4 * u * (1 - u)); } return c; }
  letGo(e, quiet) {
    if (this.shut && !quiet) return; for (const h of this.all) if (h.e === e) { h.e = null; const L = dist(h, h.n) || 1; h.vx = (h.n.x - h.x) / L * 500 + (Math.random() - .5) * 500; h.vy = (h.n.y - h.y) / L * 500 - 200; h.a = Math.atan2(h.y - h.n.y, h.x - h.n.x); if (this.open) this.shrink(h); }
    this.S.drop(e); this.S.boop(e.a, .8); this.S.boop(e.b, .8); if (!quiet) { this.g.sound.boing(); this.S.on.change?.(); }
  }
  update(dt) {
    const { g, S } = this, t = g.t, p = S.press?.p ?? g.pointer, len = this.len, pulls = [];
    S.hands.forEach(({ press: P }, k) => {
      const pull = P?.n && P.moved && !S.locked ? P.n : null, spare = () => { const h = this.near(pull, P.s); return this.grabs.includes(h) ? null : h ?? null; };
      if (pull && !this.grabs[k]) { let h = spare(); if (!h && this.open) { this.grow(pull); this.all[this.all.length - 1].wait = 0; h = spare(); } this.grabs[k] = h; if (h) g.sound.sweep(180, 330, .08, .12, 'triangle'); else if (!P.tired) { P.tired = true; S.shake(pull); g.sound.no(); } }
      if (!pull && this.grabs[k]) { const h = this.grabs[k]; this.grabs[k] = null; if (!h.e) { if (this.open) this.shrink(h); else g.sound.boing(); } }
      if (pull && this.grabs[k]) pulls.push({ n: pull, p: P.p, h: this.grabs[k], meet: S.hitNode(P.p) });
    });
    const eager = pulls.length ? pulls : S.sel ? [{ n: S.sel, p }] : [];
    for (const n of S.nodes) {
      const H = this.of(n), up = Math.hypot(n.hx, n.hy) > 60 ? Math.atan2(n.y, n.x) : -TAU / 4;
      for (const h of H) if (!h.e && !this.grabs.includes(h)) { let f = Math.sin(up - h.a) * 1.2; for (const x of eager) if (x.n !== n && x.p) f += Math.sin(Math.atan2(x.p.y - n.y, x.p.x - n.x) - h.a) * 9; for (const o of H) if (o !== h) { let d = h.a - o.a; d -= Math.round(d / TAU) * TAU; f += (d >= 0 ? 1 : -1) * 6 / (Math.abs(d) + .25); } h.av = (h.av + f * 5 * dt) * Math.exp(-6 * dt); h.a += h.av * dt; }
    }
    for (const h of this.all) {
      const n = h.n; if (h.wait > 0) { h.wait -= dt; h.x = n.x; h.y = n.y; if (h.wait <= 0) g.sound.pop(h.ph % 7 | 0); continue; }
      h.size += ((h.gone ? 0 : 1) - h.size) * Math.min(1, dt * (h.gone ? 9 : 12)); let q, k = 260, z = 15;
      if (h.at) { q = h.at; k = 150; z = 17; } // on loan to somebody's proof
      else if (h.e) { q = S.at(h.e, .5); k = 520; z = 26; h.a = Math.atan2(h.y - n.y, h.x - n.x); }
      else if (this.grabs.includes(h)) { q = pulls.find(x => x.h === h).p; k = 900; z = 40; h.a = Math.atan2(h.y - n.y, h.x - n.x); }
      else {
        const joy = this.calm ? .06 : .2, a = h.a + Math.sin(t * (h.lone ? 9 : 2.6) + h.ph) * (h.lone ? .4 : joy); let R = h.gone ? 0 : n.r + (len + Math.sin(t * 2 + h.ph) * 4) * h.size; if (eager.some(x => x.n !== n)) R += 12; q = { x: n.x + Math.cos(a) * R, y: n.y - (n.hop ?? 0) + Math.sin(a) * R };
        const met = pulls.find(x => x.meet === n && this.near(n, x.p) === h);
        if (met) { const { p } = met, d = dist(n, p) || 1, f = Math.min(1, (n.r + 60) / d); q = { x: lerp(n.x, p.x, Math.min(f, .9)), y: lerp(n.y, p.y, Math.min(f, .9)) }; if (dist(n, p) < n.r) q = this.mouthward(n, met.n); }
        else if (p && !this.calm && !S.locked) { const d = dist(h, p); if (d < 230 && d > 1) { const f = (1 - d / 230) * 34; q.x += (p.x - h.x) / d * f; q.y += (p.y - h.y) / d * f; } }
      }
      h.vx = (h.vx + (q.x - h.x) * k * dt) * Math.exp(-z * dt); h.vy = (h.vy + (q.y - h.y) * k * dt) * Math.exp(-z * dt); h.x += h.vx * dt; h.y += h.vy * dt;
    }
    this.all = this.all.filter(h => !(h.gone && h.size < .06));
  }
  mouthward(n, from) { const d = dist(n, from) || 1, R = n.r + 24; return { x: n.x + (from.x - n.x) / d * R, y: n.y + (from.y - n.y) / d * R }; }
  scale(n) { return clamp(n.r / 40, .5, 1.1); }
  under(c) {
    const { S, g } = this;
    for (const h of this.all) { if (h.wait > 0 || h.size < .05) continue; const n = h.n, s = this.scale(n), o = { color: n.color, w: 8.5 * s, edge: 3.4, amp: .8, seed: h.ph * 9 | 0 }; if (h.loose) continue;
      if (h.e) { let P = S.pts(h.e); if (h.e.b === n) P = P.reverse(); const m = P[6]; rope(c, P.slice(0, 7).filter((_, i) => i % 2 === 0).map((p, i) => ({ x: p.x + (h.x - m.x) * i / 3, y: p.y + (h.y - m.y) * i / 3 })), o); continue; }
      const L = dist(n, h) || 1, a = Math.atan2(h.y - n.y, h.x - n.x), b = Math.sin(g.t * 2.6 + h.ph) * 9 + h.flip * clamp(90 - L * .4, 0, 12), w = 14 * s; if (L < n.r * .8) continue;
      rope(c, [n, { x: (n.x + h.x) / 2 - Math.sin(a) * b * 1.6, y: (n.y + h.y) / 2 + Math.cos(a) * b * 1.6 }, { x: h.x - Math.cos(a) * w, y: h.y - Math.sin(a) * w }], o); }
  }
  over(c) {
    const { S, g } = this, done = new Set(), t = g.t;
    for (const h of this.all) { if (h.wait > 0 || h.away) continue; const s = (h.loose || this.scale(h.n)) * h.size; if (s < .08) continue;
      if (h.e) { if (done.has(h.e)) continue; done.add(h.e); const o = this.all.find(x => x !== h && x.e === h.e); if (o && dist(o, h) < 16) { const f = S.at(h.e, .42), q = S.at(h.e, .58); clasp(c, h.x, h.y, Math.atan2(q.y - f.y, q.x - f.x), s * (1 + h.e.amp * .012)); } else for (const k of [h, o]) if (k) glove(c, k.x, k.y, k.a, s, { pose: 'grab', flip: k.flip }); continue; }
      const a = h.turn !== undefined ? h.turn + (h.lone ? Math.sin(t * 9) * .5 : 0) : Math.atan2(h.y - h.n.y, h.x - h.n.x) + Math.sin(t * (h.lone ? 11 : 4) + h.ph) * (this.calm ? .08 : .22); glove(c, h.x, h.y, a, s, { pose: h === this.grabbed ? 'grab' : 'open', flip: h.flip }); }
  }
}

// ── the arithmetic of hands
// Lines that would fill every remaining hand exactly, or null. need[i] = empty hands, has = lines already there.
export function fill(need, has = []) {
  const n = need.length, d = need.slice(), on = new Set(has.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))), out = [];
  const go = () => {
    let v = -1; for (let i = 0; i < n; i++) if (d[i] > 0 && (v < 0 || d[i] > d[v])) v = i; if (v < 0) return true;
    const can = []; for (let u = 0; u < n; u++) if (u !== v && d[u] > 0 && !on.has(Math.min(u, v) * n + Math.max(u, v))) can.push(u); if (can.length < d[v]) return false; can.sort((a, b) => d[b] - d[a]);
    const k = d[v], pick = (i, left) => { if (!left) { d[v] = 0; const ok = go(); d[v] = k; return ok; } for (let j = i; j <= can.length - left; j++) { const u = can[j], q = Math.min(u, v) * n + Math.max(u, v); d[u]--; on.add(q); out.push([v, u]); if (pick(j + 1, left - 1)) return true; out.pop(); on.delete(q); d[u]++; } return false; };
    return pick(0, k);
  };
  return d.some(x => x < 0) || d.reduce((s, x) => s + x, 0) % 2 || !go() ? null : out;
}
