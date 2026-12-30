// A living graph you can touch: creatures (nodes) holding strings (edges).
// Levels set the rules through options and `on` callbacks; the Stage does the feeling.
//
// options: move (drag dots) · link (drag dot to dot) · birth (drag into nothing makes a dot) · cut (swipe through lines)
//          walk (the hero walks) · unlink (linking a linked pair lets go; default true) · multi (allow parallel lines)
//          physics: 'jelly' (default: springs back home) · 'free' (stays where dropped) · 'loose' (floats, settles by itself) · or an object
import { TAU, clamp, cross, dist, lerp, toSegment } from './util.js';
import { INK, PAPER, blob, print, rope, text } from './ink.js';
import { critter, hero } from './critter.js';
import { sound } from './sound.js';

const CURVE = Array.from({ length: 13 }, (_, i) => { const f = i / 12, g = 1 - f; return [g * g, 2 * g * f, f * f]; });
const PHYS = {
  jelly: { home: 55, spring: 16, repel: 0, centre: 0, damp: 7, fall: 0 },
  free: { home: 0, spring: 0, repel: 0, centre: 0, damp: 9, fall: 0 },
  loose: { home: 0, spring: 22, len: 150, repel: 900000, centre: 2.2, damp: 5, fall: 0 },
};
let nextId = 1;

export class Stage {
  constructor(g, opts = {}) {
    this.g = g; this.nodes = []; this.edges = []; this.on = {}; this.fx = []; this.walker = null; this.sel = null; this.cursor = null;
    this.hands = [0, 1].map(() => ({ press: null, lastP: null, swipe: [] })); this.by = null; // two people can each hold something. by: whose hand is moving at this moment (js/two.js), null when nobody's is
    this.opts = { move: true, link: false, birth: false, cut: false, walk: false, unlink: true, multi: false, r: 34, ...opts };
    this.phys = typeof opts.physics === 'object' ? { ...PHYS.free, ...opts.physics } : { ...PHYS[opts.physics ?? 'jelly'] };
    this.locked = false; this.edgeStyle = opts.edge ?? {};
  }
  // What a hand is doing. While a hand moves, `press` is what that hand holds; at any other time it is what anybody holds, and nothing held means nobody.
  get press() { const [a, b] = this.hands; return this.by === null ? a.press ?? b.press : this.hands[this.by].press; }
  // by: whose event this is (js/two.js), null outside of one, as in update() or when the bell rings. Letting go then means everybody lets go: that is for when the room is locked or begins again.
  set press(v) { if (this.by !== null) this.hands[this.by].press = v; else { this.hands[0].press = v; if (!v) this.hands[1].press = null; } }
  get lastP() { return this.hands[this.by ?? 0].lastP; } set lastP(v) { this.hands[this.by ?? 0].lastP = v; }
  get swipe() { return this.hands[this.by ?? 0].swipe; } set swipe(v) { this.hands[this.by ?? 0].swipe = v; }
  // ── building
  // Place by u, v in -1..1 of the play area (survives resizing), or x, y in units.
  node(o = {}) {
    const n = { id: o.id ?? 'n' + nextId++, r: this.opts.r, color: this.g.pal.hues[this.nodes.length % this.g.pal.hues.length], seed: this.nodes.length + 1 + (this.g.seed ?? 0), mood: 'calm', vx: 0, vy: 0, squash: 0, sv: 0, hop: 0, hv: 0, born: this.g.t, ...o };
    if (o.u !== undefined) { const p = this.g.place(o.u, o.v); n.x = p.x; n.y = p.y; } else { n.x ??= 0; n.y ??= 0; }
    n.hx = n.x; n.hy = n.y; this.nodes.push(n); return n;
  }
  // a, b: nodes or ids. o: w, color, curve (units sideways), dash, arrow, label, alpha, weight, rest, hidden
  edge(a, b, o = {}) {
    a = this.n(a); b = this.n(b);
    const e = { id: 'e' + nextId++, a, b, w: 7, color: this.g.pal.line ?? PAPER, amp: 0, ph: 0, grow: 1, note: this.edges.length, seed: this.edges.length + 1, ...this.edgeStyle, ...o };
    e.rest ??= Math.hypot(a.hx - b.hx, a.hy - b.hy); this.edges.push(e);
    if (o.curve === undefined) this.fan(a, b); return e;
  }
  fan(a, b) { const L = this.between(a, b); if (L.length > 1) L.forEach((e, i) => { e.curve = (i - (L.length - 1) / 2) * 90 * (e.a === a ? 1 : -1); }); else if (L[0]) L[0].curve = 0; }
  // Whole graph from {n, edges, pos}. scale shrinks it; fit 'square' keeps proportions. Returns the nodes.
  load(G, { scale = 1, dx = 0, dy = 0, fit = 'stretch', node = () => ({}), edge = () => ({}) } = {}) {
    const N = Array.from({ length: G.n }, (_, i) => {
      const [u, v] = G.pos[i]; let p = this.g.place(u * scale + dx, v * scale + dy);
      if (fit === 'square') { const m = Math.min(this.g.hw, this.g.hh); const c = this.g.place(dx, dy); p = { x: c.x + u * scale * m, y: c.y + v * scale * m }; }
      const spot = () => { const c = this.g.place(dx, dy), m = Math.min(this.g.hw, this.g.hh); return fit === 'square' ? { x: c.x + u * scale * m, y: c.y + v * scale * m } : this.g.place(u * scale + dx, v * scale + dy); }; // where it belongs on any screen
      return this.node({ x: p.x, y: p.y, i, spot, sx: p.x, sy: p.y, ...node(i) });
    });
    G.edges.forEach(([a, b, w], i) => this.edge(N[a], N[b], { weight: w, i, ...edge(i) })); return N;
  }
  n(x) { return typeof x === 'object' ? x : this.nodes.find(n => n.id === x); }
  between(a, b) { return this.edges.filter(e => (e.a === a && e.b === b) || (e.a === b && e.b === a)); }
  linked(a, b) { return this.edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a)); }
  around(n) { return this.edges.filter(e => e.a === n || e.b === n); }
  degree(n) { let d = 0; for (const e of this.edges) { if (e.a === n) d++; if (e.b === n) d++; } return d; }
  other(e, n) { return e.a === n ? e.b : e.a; }
  drop(e) { const i = this.edges.indexOf(e); if (i >= 0) { this.edges.splice(i, 1); this.fan(e.a, e.b); } }
  remove(n) { for (const e of this.around(n)) this.drop(e); const i = this.nodes.indexOf(n); if (i >= 0) this.nodes.splice(i, 1); for (const k of ['sel', 'carry', 'cursor']) if (this[k] === n) this[k] = null; for (const h of this.hands) if (h.press?.n === n) h.press = null; }
  // Plain {n, edges} for graph.js. Indices follow this.nodes / this.edges (after the filter).
  graph(filter = () => true) { const ix = new Map(this.nodes.map((n, i) => [n, i])); return { n: this.nodes.length, edges: this.edges.filter(filter).map(e => [ix.get(e.a), ix.get(e.b), e.weight ?? 1]) }; }
  // ── geometry
  // Centre-to-centre curve as points (13 of them)
  pts(e) {
    const { a, b } = e, L = dist(a, b) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
    if (a === b) return Array.from({ length: 13 }, (_, i) => { const q = i / 12 * TAU, R = a.r; return { x: a.x + Math.sin(q) * R, y: a.y - R * .7 - (1 - Math.cos(q)) * R * .8 }; });
    const c = (e.curve ?? 0) + Math.sin(e.ph) * e.amp, cx = (a.x + b.x) / 2 + nx * c * 2, cy = (a.y + b.y) / 2 + ny * c * 2 + (e.sag ?? 0) * 2;
    const P = new Array(13); for (let i = 0; i < 13; i++) { const [u, v, w] = CURVE[i]; P[i] = { x: u * a.x + v * cx + w * b.x, y: u * a.y + v * cy + w * b.y }; } return P;
  }
  at(e, f, from = e.a) { const p = this.pts(e); if (from === e.b && e.a !== e.b) f = 1 - f; const q = clamp(f) * 12, i = Math.min(11, Math.floor(q)); return { x: lerp(p[i].x, p[i + 1].x, q - i), y: lerp(p[i].y, p[i + 1].y, q - i) }; }
  hitNode(p, slop = 1.35) { let best = null, d = Infinity; for (const n of this.nodes) { if (n.ghost) continue; const q = dist(p, n), R = Math.max(n.r * slop, 24 / this.g.s); if (q < R && q < d) { d = q; best = n; } } return best; }
  hitEdge(p, slop) { const amps = this.edges.map(e => e.amp); this.edges.forEach(e => { e.amp = 0; }); const hit = this.nearEdge(p, slop); this.edges.forEach((e, i) => { e.amp = amps[i]; }); return hit; } // aim at the string at rest, not mid-ring
  nearEdge(p, slop) { // when walking, only lines the hero could take count, so crossings are never ambiguous
    slop ??= Math.max(16, 20 / this.g.s); let best = null, d = slop; const at = this.opts.walk && this.walker ? this.walkerAt : null;
    for (const e of this.edges) { if (e.hidden || (at && !(e.a === at || (e.b === at && !e.arrow)))) continue; const P = this.pts(e); for (let i = 0; i < 12; i++) { const q = toSegment(p, P[i], P[i + 1]).d; if (q < d) { d = q; best = e; } } } return best; }
  // ── feelings
  pluck(e, force = 1, quiet = false) { e.amp = Math.min(26, e.amp + 14 * force); e.ph = Math.PI / 2; if (!quiet) sound.pluck(e.note % 15, .28 * clamp(force, .3, 1)); }
  boop(n, k = 1) { n.sv += 3.2 * k; }
  hop(n, v = 260) { if (n.hop <= 0) n.hv = v; }
  shake(n) { n.shakeT = .4; }
  cheer() { this.nodes.forEach((n, i) => { n.mood = 'happy'; this.g.after(i * .04, () => { this.hop(n, 220 + Math.random() * 160); }); }); if (this.walker) this.walker.mood = 'happy'; }
  // ── rules
  tryLink(a, b) {
    const old = this.between(a, b);
    if (old.length && !this.opts.multi) {
      if (!this.opts.unlink || this.on.unlink?.(old[0]) === false) { this.pluck(old[0]); return null; }
      this.snap(old[0]); this.on.change?.(); return null;
    }
    if (this.on.link?.(a, b) === false) { sound.no(); this.shake(a); this.shake(b); return null; }
    const e = this.edge(a, b); this.pluck(e, 1.2); this.boop(a); this.boop(b); this.g.sparks((a.x + b.x) / 2, (a.y + b.y) / 2, 6);
    this.on.linked?.(e); this.on.change?.(); return e;
  }
  // Cut a line with two recoiling halves.
  snap(e, f = .5) {
    const P = this.pts(e), k = clamp(Math.round(f * 12), 2, 10); sound.snip();
    this.fx.push({ t: 0, life: .45, draw: (c, q) => { const o = { color: e.color, w: e.w * (1 - q) }; c.globalAlpha = 1 - q; rope(c, P.slice(0, Math.max(2, Math.round((k + 1) * (1 - q)))), o); rope(c, P.slice(Math.min(11, 12 - Math.round((12 - k) * (1 - q)))), o); c.globalAlpha = 1; } });
    this.drop(e); this.boop(e.a); this.boop(e.b);
  }
  tryCut(e, f = .5) { if (this.on.cut?.(e) === false) { this.pluck(e, 1.3); return false; } this.snap(e, f); this.on.wasCut?.(e); this.on.change?.(); return true; }
  // The hero.
  putWalker(n, o = {}) { this.walker = { node: n, x: n.x, y: n.y, r: 24, face: 1, step: 0, mood: 'calm', queue: [], leg: null, speed: 620, ...o }; return this.walker; }
  get walkerAt() { const w = this.walker; return w.queue.length ? w.queue[w.queue.length - 1].to : w.leg ? w.leg.to : w.node; }
  tryStep(to, trail) {
    const w = this.walker, from = this.walkerAt; if (!w || to === from) return false;
    let L = this.between(from, to).filter(e => !e.arrow || e.a === from).filter(e => !this.on.canWalk || this.on.canWalk(e, from, to) !== false);
    if (!L.length) { sound.no(); this.shake(to); this.on.stuck?.(from, to); return false; }
    if (trail && L.length > 1) { const d = e => { const P = this.pts(e); return Math.min(...trail.map(p => Math.min(...P.slice(3, 10).map(q => dist(p, q))))); }; L = L.slice().sort((a, b) => d(a) - d(b)); }
    return this.stepAlong(L[0], from, to);
  }
  stepAlong(e, from, to) { if (this.on.step?.(e, from, to) === false) { sound.no(); return false; } this.walker.queue.push({ e, from, to, f: 0, P: this.pts(e) }); return true; }
  // ── input, in units
  down(p) {
    if (this.locked) return;
    let n = this.hitNode(p); const o = this.opts, e = n ? null : this.hitEdge(p); if (n?.held && this.hands.some(h => h.press?.n === n)) n = null; // somebody else is carrying it
    this.lastP = p; /* or a quick swipe would begin where the last one ended */ this.press = { n, e, s: p, p, moved: false, trail: [p], ox: n ? n.x - p.x : 0, oy: n ? n.y - p.y : 0 };
    if (n) { this.boop(n, .7); if (!(o.walk && this.walker)) sound.note((n.note ?? this.nodes.indexOf(n)) % 12, .16, 0, .35); if (o.move && !o.link && !n.fixed) n.held = true; }
    this.swipe = [];
  }
  // Where a held dot belongs: touched off-centre it does not jump, but slides under the finger as it is carried.
  grip(p, P = this.press) { const k = P.s ? clamp(1 - dist(P.s, p) / 90) : 0; return this.g.inside({ x: p.x + (P.ox ?? 0) * k, y: p.y + (P.oy ?? 0) * k }); }
  // The finger was taken away, not lifted: a carried dot is put down as usual, anything else is forgotten.
  cancel() { const P = this.press; if (P && !(P.moved && P.n?.held)) { if (P.n) P.n.held = false; this.press = null; this.swipe = []; } }
  move(p) {
    const P = this.press, last = this.lastP ?? p; this.lastP = p; this.hover = this.hitNode(p);
    if (!P) { this.strum(last, p); return; }
    P.p = p; P.trail.push(p); if (P.trail.length > 40) P.trail.shift();
    if (!P.moved && dist(P.s, p) > 9 / this.g.s) P.moved = true;
    if (!P.moved || this.locked) return;
    if (this.opts.walk && this.walker) { const h = this.hitNode(p, 1.1); if (h && h !== P.lastTry && h !== this.walkerAt && (P.n || P.e)) { P.lastTry = h; if (this.tryStep(h, P.trail)) P.trail = [p]; P.walked = true; } else if (!h) P.lastTry = null; }
    if (P.n) { if (P.n.held) this.on.move?.(P.n); }
    else if (this.opts.cut) { this.swipe.push({ ...p, t: this.g.t }); this.slice(last, p); } else this.strum(last, p);
  }
  up(p) {
    const P = this.press; if (!P) return; const at = this.grip(p); this.press = null; if (P.n) P.n.held = false; if (this.locked) return;
    if (P.n && this.opts.link && P.moved) {
      const t = this.hitNode(p);
      if (t && t !== P.n) this.tryLink(P.n, t);
      else if (!t && this.opts.birth) { const q = this.g.inside(p); if (this.on.birth?.(P.n, q) !== false) { const n = this.node({ x: q.x, y: q.y }); n.pop = 0; const e = this.edge(P.n, n); this.pluck(e); sound.pop(this.nodes.length % 8); this.on.born?.(n, e); this.on.change?.(); } }
      return;
    }
    const still = P.moved && !P.walked && dist(P.s, p) < 60 && !(P.e && this.opts.cut) && (P.n ? P.n.fixed || !this.opts.move : P.e) && (P.n ? this.hitNode(p) === P.n : this.hitEdge(p) === P.e); // a sloppy tap: it slid, but nothing could have moved
    if (P.moved && !still) { if (P.n && !this.opts.link && !P.n.fixed && this.opts.move) { const n = P.n; n.x = at.x; n.y = at.y; n.vx = n.vy = 0; } if (P.n) this.on.drop?.(P.n, p); return; } // it lands where the finger is
    this.tap(P.n, P.e, p);
  }
  tap(n, e, p) {
    if (n) {
      if (this.opts.walk && this.walker && n !== this.walkerAt) { this.tryStep(n); return; }
      if (this.opts.link) { if (this.sel && this.sel !== n) { const a = this.sel; this.sel = null; this.tryLink(a, n); return; } this.sel = this.sel === n ? null : n; }
      this.on.tap?.(n);
    } else if (e) {
      if (this.opts.walk && this.walker) { const a = this.walkerAt; if ((e.a === a || (e.b === a && !e.arrow)) && this.on.canWalk?.(e, a, this.other(e, a)) !== false) { this.stepAlong(e, a, this.other(e, a)); return; } }
      this.pluck(e); if (this.opts.cut) this.tryCut(e); else this.on.tapEdge?.(e);
    } else { if (this.sel && this.opts.birth) { const a = this.sel; this.sel = null; this.press = { n: a, moved: true }; this.up(p); return; } this.sel = null; this.on.tapEmpty?.(p); }
  }
  crossed(a, b) { const out = [], x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y); for (const e of this.edges) { if (e.hidden) continue; const A = e.a, B = e.b, far = e.amp + Math.abs(e.curve ?? 0) + Math.abs(e.sag ?? 0) + (A === B ? A.r * 4 : 1); if (Math.max(A.x, B.x) + far < x0 || Math.min(A.x, B.x) - far > x1 || Math.max(A.y, B.y) + far < y0 || Math.min(A.y, B.y) - far > y1) continue; const P = this.pts(e); for (let i = 0; i < 12; i++) if (cross(a, b, P[i], P[i + 1], 1e-6)) { out.push([e, (i + .5) / 12]); break; } } return out; }
  strum(a, b) { if (this.opts.quiet || a === b) return; for (const [e] of this.crossed(a, b)) this.pluck(e, clamp(dist(a, b) / 30, .25, 1)); }
  slice(a, b) { for (const [e, f] of this.crossed(a, b)) if (this.edges.includes(e)) this.tryCut(e, f); }
  // Arrow keys move a cursor; Enter touches. When dots can be dragged, Enter picks up and arrows carry.
  key(k) {
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    const edges = this.opts.cut || this.on.tapEdge ? this.edges.filter(e => !e.hidden) : [], C = this.cursor, P = c => c.a ? this.at(c, .5) : c;
    if (C && !this.nodes.includes(C) && !this.edges.includes(C)) this.cursor = null;
    if (D) {
      if (this.carry) { const n = this.carry; n.x += D[0] * 34; n.y += D[1] * 34; Object.assign(n, this.g.inside(n)); this.on.move?.(n); return true; }
      const from = this.cursor ? P(this.cursor) : this.walker ?? { x: 0, y: 0 }; let best = null, s = Infinity;
      for (const c of [...this.nodes, ...edges]) { if (c === this.cursor || c.ghost) continue; const q = P(c), dx = q.x - from.x, dy = q.y - from.y, along = dx * D[0] + dy * D[1], off = Math.abs(dx * D[1]) + Math.abs(dy * D[0]); if (along > 4 && along + off * 2 < s) { s = along + off * 2; best = c; } }
      if (best) { this.cursor = best; sound.tick(); } else if (!this.cursor) this.cursor = this.nodes.find(n => !n.ghost) ?? null; return true;
    }
    if ((k === 'Enter' || k === ' ') && this.cursor && !this.locked) {
      const c = this.cursor;
      if (this.carry) { this.on.drop?.(this.carry); this.carry = null; } else if (!c.a && this.opts.move && !this.opts.link && !this.opts.walk && !this.on.tap) { this.carry = c; this.boop(c); } else { this.on.keyTap?.(c); this.tap(c.a ? null : c, c.a ? c : null, P(c)); }
      return true;
    }
    if (k === 'Escape' && (this.carry || this.sel || this.cursor)) { this.carry = this.sel = this.cursor = null; return true; }
    return false;
  }
  // ── time
  update(dt) {
    const { phys: F, nodes: N, g } = this;
    for (const n of N) { n.ax = n.ay = 0; if (F.home) { n.ax += (n.hx - n.x) * F.home; n.ay += (n.hy - n.y) * F.home; } if (F.centre) { n.ax -= n.x * F.centre; n.ay -= n.y * F.centre; } n.ay += F.fall; }
    if (F.spring) for (const e of this.edges) { if (e.slack) continue; const { a, b } = e, L = dist(a, b) || 1, k = (L - (F.len ?? e.rest)) * F.spring / L, x = (b.x - a.x) * k, y = (b.y - a.y) * k; a.ax += x; a.ay += y; b.ax -= x; b.ay -= y; }
    if (F.repel) for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const a = N[i], b = N[j], dx = a.x - b.x || .1, dy = a.y - b.y || .1, q = Math.max(900, dx * dx + dy * dy), k = F.repel / q / Math.sqrt(q); a.ax += dx * k; a.ay += dy * k; b.ax -= dx * k; b.ay -= dy * k; }
    const damp = Math.exp(-F.damp * dt), grip = 1 - Math.exp(-dt * 90); if (this.locked) for (const h of this.hands) if (h.press?.n?.held) { h.press.n.held = false; h.press = null; }
    for (const n of N) {
      const P = n.held && this.hands.find(h => h.press?.n === n)?.press; if (!P) n.held = false;
      if (P) { const q = this.grip(P.p, P); n.vx = (q.x - n.x) / Math.max(dt, .008) * .3; n.vy = (q.y - n.y) / Math.max(dt, .008) * .3; n.x += (q.x - n.x) * grip; n.y += (q.y - n.y) * grip; }
      else if (!n.fixed && n !== this.carry && (F.home || F.spring || F.repel || F.centre || F.fall || n.vx || n.vy)) { n.vx = clamp((n.vx + n.ax * dt) * damp, -2500, 2500); n.vy = clamp((n.vy + n.ay * dt) * damp, -2500, 2500); n.x += n.vx * dt; n.y += n.vy * dt; if (!F.unbound) { const q = g.inside(n); if (q.x !== n.x) n.vx *= -.4; if (q.y !== n.y) n.vy *= -.4; n.x = q.x; n.y = q.y; } }
      n.sv += -n.squash * 420 * dt; n.sv *= Math.exp(-8 * dt); n.squash = clamp(n.squash + n.sv * dt, -.4, .4);
      if (n.hop > 0 || n.hv > 0) { n.hop += n.hv * dt; n.hv -= 1500 * dt; if (n.hop <= 0) { n.hop = 0; if (n.hv < -120) n.sv += 2; n.hv = 0; } }
      if (n.shakeT > 0) n.shakeT -= dt;
      if (n.pop !== undefined && n.pop < 1) n.pop = Math.min(1, n.pop + dt * 3);
    }
    for (const e of this.edges) { e.ph += dt * 46; e.amp *= Math.exp(-5 * dt); if (e.amp < .3) e.amp = 0; }
    for (const f of this.fx) f.t += dt; this.fx = this.fx.filter(f => f.t < f.life); for (const h of this.hands) h.swipe = h.swipe.filter(p => g.t - p.t < .16);
    const w = this.walker;
    if (w) {
      if (!w.leg && w.queue.length) { w.leg = w.queue.shift(); w.leg.P = this.pts(w.leg.e); if (w.leg.from === w.leg.e.b && w.leg.e.a !== w.leg.e.b) w.leg.P.reverse(); w.leg.len = w.leg.P.reduce((s, p, i) => i ? s + dist(p, w.leg.P[i - 1]) : 0, 0); this.pluck(w.leg.e, .7); }
      if (w.leg) {
        const L = w.leg; L.f = Math.min(1, L.f + dt * w.speed * (1 + w.queue.length * .6) / Math.max(60, L.len)); const q = L.f * 12, i = Math.min(11, Math.floor(q)), nx = lerp(L.P[i].x, L.P[i + 1].x, q - i), ny = lerp(L.P[i].y, L.P[i + 1].y, q - i);
        if (Math.abs(nx - w.x) > .4) w.face = nx > w.x ? 1 : -1; w.x = nx; w.y = ny; w.step += dt * 16;
        if (L.f >= 1) { w.node = L.to; w.leg = null; w.steps = (w.steps ?? 0) + 1; this.boop(L.to); sound.step(w.steps); this.on.arrive?.(L.to, L.e); }
      } else { w.x += (w.node.x - w.x) * Math.min(1, dt * 20); w.y += (w.node.y - w.y) * Math.min(1, dt * 20); }
    }
  }
  // ── drawing
  draw(ctx) {
    const { g } = this;
    for (const e of this.edges) if (!e.hidden) this.drawEdge(ctx, e);
    for (const { press: P } of this.hands) if (this.opts.link && P?.n && P.moved && !this.locked) { const t = this.hitNode(P.p), q = t && t !== P.n ? t : P.p; rope(ctx, [P.n, { x: (P.n.x + q.x) / 2, y: (P.n.y + q.y) / 2 + 12 }, q], { color: t && t !== P.n && this.linked(P.n, t) ? g.pal.hues[0] : g.pal.line ?? PAPER, w: 7, line: g.pal.ink, amp: 3 }); if (!t) print(ctx, blob(q.x, q.y, this.opts.birth ? 16 : 8, { n: 10 }), { fill: PAPER, line: g.pal.ink, lw: 3.5, off: 2 }); }
    for (const n of this.nodes) if (!n.held) this.drawNode(ctx, n); for (const n of this.nodes) if (n.held) this.drawNode(ctx, n);
    if (this.walker) { const w = this.walker; hero(ctx, w.x, w.y - (w.lift ?? w.node.r * .9 + w.r * .6) * (w.leg ? 1 - Math.sin(w.leg.f * Math.PI) * .55 : 1), w.r, g.t, { step: w.step, walking: !!w.leg, face: w.face, mood: w.mood, look: w.leg ? null : g.pointer, gifts: g.gifts }); }
    for (const f of this.fx) { ctx.save(); f.draw(ctx, f.t / f.life); ctx.restore(); }
    for (const { swipe: W } of this.hands) if (W.length > 1) { ctx.strokeStyle = g.pal.ink; ctx.lineCap = 'round'; for (let i = 1; i < W.length; i++) { ctx.lineWidth = 9 * i / W.length; ctx.beginPath(); ctx.moveTo(W[i - 1].x, W[i - 1].y); ctx.lineTo(W[i].x, W[i].y); ctx.stroke(); } }
    const c = this.cursor; if (c) { const q = c.a ? this.at(c, .5) : c; ctx.strokeStyle = g.pal.ink; ctx.lineWidth = 4; ctx.setLineDash([9, 9]); ctx.lineDashOffset = -g.t * 30; ctx.beginPath(); ctx.arc(q.x, q.y, (c.a ? 22 : c.r + 14) + (this.carry ? 6 : 0), 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  }
  drawEdge(ctx, e) {
    if (this.on.drawEdge?.(ctx, e) === true) return;
    let P = this.pts(e); if (e.grow < 1) P = P.slice(0, Math.max(2, Math.ceil(13 * e.grow)));
    ctx.save(); if (e.alpha !== undefined) ctx.globalAlpha *= e.alpha;
    const ink = e.line ?? this.g.pal.ink;
    if (e.arrow) { // stop at the rim, with a head
      const A = P[P.length - 1], n = e.b, w = e.w, back = n.r + 7; let i = P.length - 1; while (i > 1 && dist(P[i], A) < back + 13) i--;
      const s = P[i], q = Math.atan2(A.y - s.y, A.x - s.x), T = { x: A.x - Math.cos(q) * back, y: A.y - Math.sin(q) * back }, H = w + 13, B = { x: T.x - Math.cos(q) * H * 1.25, y: T.y - Math.sin(q) * H * 1.25 };
      rope(ctx, [...P.slice(0, i), B], { color: e.color, w, line: ink, seed: e.seed, dash: e.dash });
      const head = new Path2D(); head.moveTo(T.x, T.y); head.lineTo(B.x - Math.sin(q) * H * .8, B.y + Math.cos(q) * H * .8); head.lineTo(B.x + Math.sin(q) * H * .8, B.y - Math.cos(q) * H * .8); head.closePath();
      ctx.lineJoin = 'round'; ctx.fillStyle = e.color; ctx.strokeStyle = ink; ctx.lineWidth = 7; ctx.stroke(head); ctx.fill(head);
    } else rope(ctx, P, { color: e.color, w: e.w, line: ink, seed: e.seed, dash: e.dash });
    if (e.label != null) { const m = this.at(e, .5); print(ctx, blob(m.x, m.y, 19, { shape: 'blob', seed: e.seed, n: 12 }), { fill: e.labelColor ?? PAPER, line: ink, lw: 3.5, off: 2 }); text(ctx, String(e.label), m.x, m.y + 1, 22, { color: INK, weight: 800 }); }
    ctx.restore();
  }
  drawNode(ctx, n) {
    if (this.on.drawNode?.(ctx, n) === true) return;
    const sh = n.shakeT > 0 ? Math.sin(n.shakeT * 60) * n.shakeT * 26 : 0, k = n.pop !== undefined ? 1 + (n.pop < 1 ? -Math.pow(1 - n.pop, 2) * Math.cos(n.pop * 9) : 0) : 1;
    const R = this.sel === n ? n.r * 1.12 : n.r;
    if (this.sel === n) { ctx.strokeStyle = this.g.pal.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(n.x, n.y, R + 12 + Math.sin(this.g.t * 6) * 3, 0, TAU); ctx.stroke(); }
    critter(ctx, { ...n, x: n.x + sh, r: Math.max(1, R * k) }, this.g.t, { look: this.g.pointer, line: this.g.pal.ink });
  }
  resize(ow, oh, nw, nh) {
    const f = (nw - 58) / (ow - 58), k = (nh - 58) / (oh - 58); // the same map g.place uses
    for (const n of this.nodes) {
      const x = n.hx * f, y = n.hy * k, q = n.spot && Math.abs(n.hx - n.sx) < 1 && Math.abs(n.hy - n.sy) < 1 ? n.spot() : { x, y }, stray = Math.hypot(n.x - n.hx, n.y - n.hy);
      if (stray < 60) { n.x += q.x - n.hx; n.y += q.y - n.hy; } else { n.x *= f; n.y *= k; }
      n.hx = q.x; n.hy = q.y; if (n.spot) { n.sx = q.x; n.sy = q.y; }
    }
    if (this.walker) { const w = this.walker; w.x = w.node.x; w.y = w.node.y; }
  }
  settle() { for (const e of this.edges) if (!e.keepRest) e.rest = Math.hypot(e.a.hx - e.b.hx, e.a.hy - e.b.hy); } // after any relayout
}
