// Your turn: a sheet of paper, a pencil, and a graph that knows itself.
// Tap a face of the portrait and the graph performs that fact (playground-acts.js). The mathematics is in playground-maths.js.
import { TAU, clamp, dist, hash, lerp, ease, rng } from '../util.js';
import { INK, PAPER, blob, boil, print, rope, text } from '../ink.js';
import { critter, hero } from '../critter.js';
import * as G from '../graph.js';
import * as M from './playground-maths.js';
import { ACTS, furthest } from './playground-acts.js';
import { CSS, FACES, HUES, ICON, ORDER, el, fit, fmt, mini } from './playground-ui.js';
import { ATLAS, LINKS } from './index.js';
import { g } from '../game.js';
import { tell } from '../feats.js';
import * as made from '../made.js';

const $ = id => document.getElementById(id), KEY = 'a-dot-went-for-a-walk/playground', MOST = 120, LINE = '#ffd400';
const pal = { ground: '#fffdf6', shade: ['#f3ecdc', '#fff6d6', '#ffeef3'], hues: HUES };
const colour = seed => HUES[seed % 5];
// First visit: someone has been here before you.
const CAT = { pos: [[-.62, -.86], [-.4, -.5], [-.1, -.5], [.12, -.86], [.14, -.2], [-.24, .04], [-.64, -.2], [-.25, -.25], [.46, .02], [.72, .42], [.58, .88], [-.16, .88], [.95, .1], [.98, -.32], [.7, -.5], [-.92, .52], [-.56, .5], [-.74, .86]],
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [7, 1], [7, 2], [7, 5], [4, 8], [8, 9], [9, 10], [10, 11], [11, 5], [9, 12], [12, 13], [13, 14], [15, 16], [16, 17], [17, 15]], n: 18 };
const SHELF = { ...M.specimens, 'this map': () => ({ n: ATLAS.length, edges: LINKS.map(([a, b]) => [a, b].map(i => ATLAS.findIndex(x => x.id === i))), pos: ATLAS.map(a => a.at) }) };
const NAMES = ['path', 'ring', 'star', 'wheel', 'grid', 'binary tree', 'cube', 'octahedron', 'dodecahedron', 'complete five', 'three wells', 'petersen', 'heawood', 'karate club', 'this map', 'random'];
const VOICES = [{ every: 1, hat: '#ff4f9a' }, { every: 2, hat: '#3f6bff' }, { every: 4, hat: '#ff7a1f' }, { every: 3, hat: '#00b8a9' }, { every: 2, off: 1, hat: '#ffd400' }, { every: 8, hat: '#9a5cf0' }];

const scene = {
  hands: true, // with two people here, the arrow keys are somebody's hand (js/two.js)
  // ── coming and going
  enter(w) {
    this.live = true; this.w = w; this.tool = 'pencil'; this.F = {}; this.known = {}; this.job = null; this.act = null; this.last = null; this.past = []; this.next = []; this.song = this.song ?? { bpm: 104, size: 3 }; this.song.on = false; this.want = null; this.fall = []; this.quiet = 0; this.tick = 0; g.setPal(w.pal);
    $('hud').hidden = false; this.was = ['pips', 'b-again', 'b-hint'].map(id => [$(id), $(id).hidden]); this.was.forEach(([e]) => { e.hidden = true; }); this.home = $('b-map').onclick; $('b-map').onclick = () => { g.sound.unlock(); g.sound.tick(); g.toMap('playground'); }; $('foot').classList.add('pg');
    this.build(); const S = this.S = g.newStage({ link: true, birth: true, physics: { home: 60, spring: 9, damp: 7.5, unbound: true } }); this.wire(S); this.setTool('pencil'); this.layout(true);
    const m = location.hash.match(/^#playground-(.+)$/), sent = m && M.decode(m[1]); let kept = null; this.own = false; /* begun on an empty page, by hand, nothing from the shelf */ try { kept = M.decode(localStorage.getItem(KEY) ?? ''); this.own = !sent && localStorage.getItem(KEY + '/own') === '1'; } catch { /* fine */ }
    if (sent || !kept?.dots.length || !this.sheet || localStorage.getItem(KEY) !== this.left) this.sheet = {}; /* the same drawing as when we left is still the same sheet */
    if (sent || kept?.dots.length) this.unpack(sent || kept); else { this.lay({ ...CAT }, { slow: true, seed: 3 }); g.after(2.4, () => { if (!this.past.length && this.act === null && S.nodes.length === 18) g.ghost([{ from: S.nodes[16], to: S.nodes[11] }]); }); }
    if (m && !sent) g.say('that link got smudged.'); else if (!sent && !kept) g.say('yours. draw on it.'); this.hush(6); this.base = this.shot(); if (!sent && location.hash !== '#playground') history.replaceState(null, '', '#playground'); this.sent = !!sent; this.study();
  },
  leave() { this.live = false; this.keep(); this.endAct(); this.song.on = false; this.ui.remove(); this.was.forEach(([e, h]) => { e.hidden = h; }); $('b-map').onclick = this.home; $('foot').classList.remove('pg'); $('foot').style.removeProperty('--pg-foot'); $('c').style.cursor = ''; removeEventListener('pointermove', this.carryMove); g.resize(); },
  // The paper is whatever the buttons leave free. We borrow the engine's own frame so that everything (words, sparks, hands) agrees.
  layout(first) {
    const W = innerWidth, H = innerHeight, r = id => $(id).getBoundingClientRect(), side = r('pg-tools'), column = side.height > side.width, face = r('pg-face'), song = $('pg-song'), low = H < 500;
    const top = Math.max(r('pg-top').bottom, r('pg-make').bottom, song.hidden || column ? 0 : r('pg-song').bottom) + (low ? 2 : 8), foot = H - face.top + (low ? 2 : 6), bot = foot + (low ? 8 : 50), left = column ? side.right + 6 : 6, right = 8, pw = W - left - right, ph = H - top - bot, ow = g.hw, oh = g.hh;
    g.s = clamp(Math.min(pw, ph) / 700, .3, 1.6); g.ox = left + pw / 2; g.oy = top + ph / 2; g.hw = pw / g.s / 2; g.hh = ph / g.s / 2; g.full = { x: -g.ox / g.s, y: -g.oy / g.s, w: W / g.s, h: H / g.s }; $('foot').style.setProperty('--pg-foot', `${foot}px`); if (!first) this.S?.resize(ow, oh, g.hw, g.hh); this.squares = null;
  },
  resize() { if (!this.live || !this.S) return; this.layout(); this.keepIn(); },
  // ── buttons
  build() {
    const b = (id, icon, label, fn, o = {}) => el('button', { id: 'pg-' + id, class: 'b', type: 'button', 'aria-label': label, title: label, html: ICON[icon ?? id], onclick: () => { g.sound.unlock(); fn(); }, ...o }), gap = () => el('span', { class: 'gap' });
    const tools = el('div', { id: 'pg-tools', role: 'toolbar', 'aria-label': 'Tools' }, ...[['pencil', 'Draw'], ['hand', 'Move'], ['scissors', 'Cut']].map(([t, l]) => b(t, t, l, () => { g.sound.tick(); this.endAct(); this.setTool(t); }, { 'aria-pressed': 'false' })), gap(), b('shake', null, 'Shake it into shape', () => this.shake()), b('sing', null, 'Let it sing', () => this.sing(), { 'aria-pressed': 'false' }), gap(), b('shelf', null, 'Famous graphs', () => this.shelf(), { 'aria-expanded': 'false' }));
    const top = el('div', { id: 'pg-top' }, b('undo', null, 'Undo', () => this.undo()), b('redo', null, 'Redo', () => this.redo()), b('clear', null, 'Fresh page', () => this.wipe()), b('share', null, 'Copy a link to this graph', () => this.share()));
    this.faces = ORDER.map(id => { const cv = el('canvas'), e = el('button', { type: 'button', id: 'pg-f-' + id, 'aria-pressed': 'false', onclick: () => { g.sound.unlock(); this.perform(id); } }, cv); e.addEventListener('animationend', () => e.classList.remove('pop')); return { id, cv, e }; });
    const speed = el('input', { type: 'range', id: 'pg-speed', min: 50, max: 200, value: this.song.bpm, 'aria-label': 'Tempo' }); speed.oninput = () => { this.song.bpm = +speed.value; }; const icon = k => { const s = el('span', { html: ICON[k] }).firstChild; return s; };
    this.band = el('canvas', { role: 'img', 'aria-label': 'Walkers' }); const song = el('div', { id: 'pg-song', role: 'group', 'aria-label': 'The tune' }, icon('snail'), speed, icon('hare'), el('button', { type: 'button', 'aria-label': 'One walker fewer', html: ICON.less, onclick: () => this.crowd(-1) }), this.band, el('button', { type: 'button', 'aria-label': 'One more walker', html: ICON.more, onclick: () => this.crowd(1) })); song.hidden = true;
    const land = el('div', { id: 'pg-make' }, el('button', { type: 'button', id: 'pg-level', html: ICON.flag, onclick: () => { g.sound.unlock(); g.sound.tick(); this.pause(); made.make(this.pack(), this.sheet); } }, 'make it a level'), el('button', { type: 'button', id: 'pg-mine', html: ICON.shelf, onclick: () => { g.sound.unlock(); g.sound.tick(); made.shelf(); } }, 'your levels'));
    this.ui = el('div', { id: 'pg' }, el('style', { html: CSS }), land, top, el('div', { id: 'pg-face', role: 'group', 'aria-label': 'What this graph is' }, ...this.faces.map(f => f.e)), tools, song); document.body.append(this.ui);
  },
  setTool(t) { const S = this.S; this.tool = t; for (const k of ['pencil', 'hand', 'scissors']) $('pg-' + k).setAttribute('aria-pressed', String(k === t)); Object.assign(S.opts, { link: t === 'pencil', birth: t === 'pencil', cut: t === 'scissors', move: t === 'hand' }); S.sel = null; if (S.carry) S.key('Enter'); S.on.tap = t === 'scissors' ? n => this.pluckOut(n) : undefined; S.on.tapEdge = t === 'pencil' ? e => this.turn(e) : undefined; $('c').style.cursor = { pencil: 'crosshair', hand: 'grab', scissors: 'cell' }[t]; },
  // ── the rules of the paper
  wire(S) {
    const hit = S.hitEdge.bind(S); S.hitEdge = (p, slop) => { const amps = S.edges.map(e => e.amp); S.edges.forEach(e => { e.amp = 0; }); const e = hit(p, slop ?? Math.max(9, 12 / g.s)); S.edges.forEach((x, i) => { x.amp = amps[i]; }); return e; }; // narrow, so that dots can be dropped near lines; and a ringing line is still where it was
    S.on.birth = (n, q) => { if (dist(n, q) < n.r * 1.7) { if (this.fresh === n) this.commit(); return false; } if (this.full()) return false; const m = this.dot(q); S.edge(n, m); this.joined(S.edges[S.edges.length - 1]); g.sound.pop(S.nodes.length % 8); this.commit(); return false; };
    S.on.linked = e => { this.joined(e); }; S.on.change = () => this.commit();
    S.on.tapEmpty = p => { if (this.tool !== 'pencil' || this.full()) return; const n = this.dot(g.inside(p)); g.sound.note(S.nodes.length % 12, .25); n.sv = 5; this.last = n; this.commit(); };
    S.on.drop = n => { n.hx = n.x; n.hy = n.y; this.settle(); this.commit(true); };
    S.on.drawNode = (c, n) => { if (n.late > g.t) return true; if (S.nodes.length <= 60) return false; const r = n.r * (n.pop ?? 1), y = n.y - n.hop; c.globalAlpha = n.alpha ?? 1; c.fillStyle = n.color; c.beginPath(); c.ellipse(n.x, y, r * (1 + n.squash), r * (1 - n.squash), 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); if (n.glyph === undefined) { c.fillStyle = INK; for (const k of [-.36, .36]) { c.beginPath(); c.arc(n.x + k * r, y - r * .1, r * .17, 0, TAU); c.fill(); } } else { c.font = `800 ${r * 1.1}px "Shantell Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(n.glyph, n.x, y + 1); } c.globalAlpha = 1; return true; };
    S.on.drawEdge = (c, e) => { if (e.grow <= 0 || e.faint) return true; if (e.grow < 1 || (!this.thin && e.wide === undefined)) return false; if (this.thin && !e.show.color && !e.amp && !e.arrow) return true; // already on the paper, in one stroke with the rest
      c.save(); c.globalAlpha *= e.alpha ?? 1; const w = Math.max(3, S.nodes[0].r * .24) * (e.wide ?? 1); rope(c, e.sag ? S.pts(e) : e.amp ? S.pts(e) : [e.a, { x: (e.a.x + e.b.x) / 2, y: (e.a.y + e.b.y) / 2 }, e.b], { color: e.color, w, edge: Math.min(3, w * .5 + .8), dash: e.dashed ? [2, 13] : undefined, line: e.dashed ? null : INK, seed: e.seed }); if (e.arrow) this.barb(c, e); c.restore(); return true; };
    this.shown = S;
  },
  barb(c, e) { const a = Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x), r = e.b.r + 4, k = Math.max(9, e.b.r * .7), x = e.b.x - Math.cos(a) * r, y = e.b.y - Math.sin(a) * r, P = new Path2D(`M${x} ${y}L${x - Math.cos(a - .5) * k} ${y - Math.sin(a - .5) * k}L${x - Math.cos(a + .5) * k} ${y - Math.sin(a + .5) * k}Z`); print(c, P, { fill: e.color, lw: 3, off: 0 }); },
  full() { if (this.S.nodes.length < MOST) return false; g.say(`${MOST} dots. the page is full.`); this.hush(2); g.sound.no(); return true; },
  dot(o) { const S = this.S; let seed = o.seed; if (!seed) { const near = new Set(S.nodes.filter(n => dist(n, o) < 260).map(n => n.base)); for (let k = 0; k < 9; k++) { seed = 1 + Math.floor(Math.random() * 63); if (!near.has(colour(seed))) break; } } const n = S.node({ x: o.x, y: o.y, seed, color: colour(seed), base: colour(seed), show: {}, pop: 0, r: this.size() }); g.sparks(n.x, n.y, 4, [n.base]); return n; },
  size() { return clamp(125 / Math.sqrt(this.S.nodes.length + 5), 11.5, 31); },
  joined(e) { e.show = {}; e.color = LINE; this.last = e.b; e.a.mood = e.b.mood = 'happy'; this.settle(); },
  turn(e) { if (!e.arrow) e.arrow = true; else if (!e.back) { [e.a, e.b] = [e.b, e.a]; e.back = true; } else { e.arrow = e.back = false; } this.S.pluck(e, 1.4, true); g.sound.whoosh(.12); this.commit(); }, // line → arrow → the other way → line
  pluckOut(n) { this.tumble([n]); for (const e of this.S.around(n)) this.S.snap(e); this.S.remove(n); this.commit(); },
  tumble(L) { for (const n of L) this.fall.push({ n: { ...n, mood: 'wow' }, vx: (Math.random() - .5) * 260, vy: -260 - Math.random() * 260, w: (Math.random() - .5) * 7, a: 0 }); g.sound.sweep(620, 140, .5, .14, 'triangle'); },
  settle() { for (const e of this.S.edges) e.rest = Math.hypot(e.a.hx - e.b.hx, e.a.hy - e.b.hy); },
  keepIn() { for (const n of this.S.nodes) { const q = g.inside({ x: n.hx, y: n.hy }); n.hx = q.x; n.hy = q.y; } this.settle(); },
  // ── memory
  // A sheet of paper: {level: which level it became, if any}. Whatever is changed on it, it stays that sheet. Another drawing in its place is another one, and undo gets the old one back, together with what it was.
  shot() { const S = this.S; if (!S.nodes.length) this.own = true; return { own: this.own, sheet: this.sheet, dots: S.nodes.map(n => ({ id: n.id, x: n.hx, y: n.hy, seed: n.seed })), lines: S.edges.map(e => [e.a.id, e.b.id, !!e.arrow]) }; },
  commit(moved = false) { // something changed. moved: only where things are, not what they are
    if (this.S.press && this.tool === 'scissors') { this.dirty = true; return; } // one swipe, one memory
    g.ghost(null); if (!moved) this.endAct(true); this.fresh = null; this.past.push(this.base); if (this.past.length > 120) this.past.shift(); this.next = []; this.base = this.shot(); this.after(moved);
  },
  after(moved) { if (!moved) { this.study(); tell('draw', { own: this.own, graph: this.graph() }); }
    this.quiet = .6; this.buttons(); if (location.hash !== '#playground') { this.sent = false; history.replaceState(null, '', '#playground'); } },
  buttons() { $('pg-undo').disabled = !this.past.length; $('pg-redo').disabled = !this.next.length; $('pg-clear').disabled = !this.S.nodes.length; },
  undo() { if (!this.past.length) return; this.next.push(this.base); this.base = this.past.pop(); this.become(this.base); g.sound.sweep(700, 300, .12, .16); this.after(); },
  redo() { if (!this.next.length) return; this.past.push(this.base); this.base = this.next.pop(); this.become(this.base); g.sound.sweep(300, 700, .12, .16); this.after(); },
  become(st) { // turn into a remembered drawing, keeping whoever is in both
    this.own = st.own; this.sheet = st.sheet; this.endAct(true); const S = this.S, want = new Map(st.dots.map(d => [d.id, d])), gone = S.nodes.filter(n => !want.has(n.id)); if (gone.length) this.tumble(gone); S.sel = null; S.nodes = st.dots.map(d => { let n = S.nodes.find(x => x.id === d.id); if (!n) { n = this.dot({ x: d.x, y: d.y, seed: d.seed }); n.id = d.id; } n.hx = d.x; n.hy = d.y; return n; });
    const old = new Map(S.edges.map(e => [e.a.id + '|' + e.b.id, e])); S.edges = []; for (const [a, b, arrow] of st.lines) { const A = S.n(a), B = S.n(b); let e = old.get(a + '|' + b) ?? old.get(b + '|' + a); if (e) { e.a = A; e.b = B; S.edges.push(e); } else { e = S.edge(A, B); this.dress(e); e.grow = 0; g.tween(e, { grow: 1 }, .25); } e.arrow = arrow; e.back = false; } this.keepIn();
  },
  dress(e) { e.show = {}; e.color = LINE; },
  keep() { if (!this.S) return; try { localStorage.setItem(KEY, this.left = this.pack()); localStorage.setItem(KEY + '/own', +this.own); } catch { /* fine */ } },
  pack() { const S = this.S, ix = new Map(S.nodes.map((n, i) => [n, i])); return M.encode({ dots: S.nodes.map(n => ({ x: n.back ? n.back.u * g.hw : n.hx, y: n.back ? n.back.v * g.hh : n.hy, seed: n.seed })), lines: S.edges.map(e => [ix.get(e.a), ix.get(e.b), !!e.arrow]) }); },
  unpack({ dots, lines }) { // drawn on another screen? turn and shrink it until it fits this one
    const X = dots.map(d => d.x), Y = dots.map(d => d.y), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), w = b - a, h = d - c, W = g.hw * 2 - 44, H = g.hh * 2 - 44, k1 = Math.min(W / Math.max(w, 1), H / Math.max(h, 1)), k2 = Math.min(W / Math.max(h, 1), H / Math.max(w, 1)), out = a < -W / 2 || b > W / 2 || c < -H / 2 || d > H / 2, turn = out && k2 > k1 * 1.25, k = out ? Math.min(1, turn ? k2 : k1) : 1, mx = out ? (a + b) / 2 : 0, my = out ? (c + d) / 2 : 0;
    const N = dots.map(p => { const x = (p.x - mx) * k, y = (p.y - my) * k; return this.dot({ x: turn ? -y : x, y: turn ? x : y, seed: p.seed || 1 }); }); this.wave(N, lines); this.keepIn();
  },
  wave(N, lines, slow) { const S = this.S; N.forEach((n, i) => { n.late = g.t + Math.min(1.2, i * (slow ? .07 : .02)); }); lines.forEach(([a, b, arrow], i) => { const e = S.edge(N[a], N[b]); this.dress(e); e.arrow = !!arrow; e.grow = 0; g.wait(Math.min(1.6, .25 + i * (slow ? .08 : .015))).then(() => { S.pluck(e, .8, !slow); return g.tween(e, { grow: 1 }, .22); }); }); this.resize1(); },
  resize1() { const r = this.size(); this.S.nodes.forEach(n => { n.r = r; }); },
  // Put a specimen down. at: {x, y, k} small, somewhere; otherwise it has the page to itself.
  lay(X, { slow, seed, at } = {}) {
    const S = this.S, P = X.pos, xs = P.map(p => p[0]), ys = P.map(p => p[1]), w = Math.max(.3, Math.max(...xs) - Math.min(...xs)), h = Math.max(.3, Math.max(...ys) - Math.min(...ys)), mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2, turn = !at && g.tall && w > h * 1.2 && !X.up, r = 31, W = (at ? at.k : g.hw - 14) * 2 - r * 2, H = (at ? at.k : g.hh - 14) * 2 - r * 2, kx = W / (turn ? h : w), ky = H / (turn ? w : h), k = Math.min(kx, ky, 420), sx = Math.min(kx, k * 1.3), sy = Math.min(ky, k * 1.3), rnd = rng(seed ?? X.n);
    const N = P.map(([x, y], i) => { let u = x - mx, v = y - my; if (turn) [u, v] = [-v, u]; return this.dot({ ...g.inside({ x: u * sx + (at?.x ?? 0), y: v * sy + (at?.y ?? 0) }), seed: 1 + (Math.floor(rnd() * 12) * 5 + (i * 2 + Math.floor(rnd() * 2))) % 63 }); }); this.wave(N, X.edges, slow); this.keepIn();
  },
  // A drawing from the shelf of levels. What was here can be had back with undo.
  bring(code, level) { const D = M.decode(code), S = this.S; if (!D) return; this.sheet = { level }; this.endAct(); this.tumble(S.nodes); S.nodes = []; S.edges = []; S.sel = this.last = null; this.unpack(D); this.own = false; this.commit(); this.resize1(); g.sound.chord([0, 2, 4, 7], .05, .18); },
  pause() { this.close(); this.endAct(); if (this.song.on) this.sing(false); this.keep(); },
  wipe() { const S = this.S; this.sheet = {}; if (!S.nodes.length) { this.base.sheet = this.sheet; return; } this.endAct(); this.tumble(S.nodes); S.nodes = []; S.edges = []; S.sel = null; this.last = null; g.sound.whoosh(.4); this.commit(); },
  take(name, at) { const X = SHELF[name](name === 'random' ? 1 + Math.floor(Math.random() * 1e6) : undefined), S = this.S; if (name === 'binary tree') X.up = true; this.endAct(); if (at && S.nodes.length + X.n > MOST) return void this.full(); if (!at || !S.nodes.length) this.sheet = {}; if (!at && S.nodes.length) { this.tumble(S.nodes); S.nodes = []; S.edges = []; S.sel = null; } this.lay(X, { at }); this.last = null; this.own = false; this.commit(); g.sound.chord([0, 2, 4, 7], .05, .18); },
  // ── what is known. Worked out a few milliseconds at a time.
  graph() { const S = this.S, ix = new Map(S.nodes.map((n, i) => [n, i])); return { n: S.nodes.length, edges: S.edges.map(e => [ix.get(e.a), ix.get(e.b)]), dir: S.edges.map(e => !!e.arrow) }; },
  study() { this.job = null; this.want = null; this.F = { g: this.graph() }; this.wait = .05; },
  *look(F) {
    const X = F.g; F.n = X.n; F.m = X.edges.length; F.clumps = M.clumps(X); F.dots = F.lines = true; yield; F.loop = M.smallestLoop(X); F.tree = true; yield; F.stroke = M.oneStroke(X); yield; F.camps = X.n ? G.bipartite(X) : { side: [] }; yield; F.far = X.n ? furthest(X) : { x: 0, path: [] }; yield;
    F.flat = M.planar(X); F.rooms = true; yield; F.few = yield* M.fewest(X); yield; F.visit = yield* M.visitAll(X); yield; F.twins = yield* M.twins(X); yield; if (!F.flat) F.knot = yield* M.culprit(X); F.done = true;
  },
  ready(id) { const F = this.F; return { dots: F.dots, lines: F.dots, clumps: F.dots, tree: F.tree, stroke: F.stroke, camps: F.camps, far: F.far, flat: F.flat || F.knot, rooms: F.rooms, colours: F.few, visit: F.visit, twins: F.twins }[id]; },
  // What a face shows, and says to those who cannot see it.
  state(id) {
    const F = this.F, n = F.n, m = F.m; if (id === 'flat' ? F.flat === undefined : !this.ready(id)) return null;
    switch (id) {
      case 'dots': return { x: n, say: n === 1 ? '1 dot' : `${n} dots` }; case 'lines': return { x: m, say: m === 1 ? '1 line' : `${m} lines` }; case 'clumps': return { x: F.clumps.length, say: F.clumps.length === 1 ? 'one clump' : `${F.clumps.length} clumps` };
      case 'tree': return n && m === n - F.clumps.length ? { kind: F.clumps.length > 1 ? 'forest' : 'tree', say: F.clumps.length > 1 ? 'a forest' : 'a tree' } : { kind: n ? 'loop' : 'none', say: n ? 'has loops' : 'nothing yet' };
      case 'stroke': return { yes: !!F.stroke.walk, x: F.stroke.why === 'odd' ? F.stroke.bad.length : 0, say: F.stroke.walk ? 'one stroke draws it' : 'no single stroke draws it' };
      case 'camps': return { yes: !!F.camps.side && m > 0, say: F.camps.side ? 'splits into two camps' : 'does not split into two camps' }; case 'colours': return { x: F.few.k, sure: F.few.sure, say: `needs ${F.few.k} colours` }; case 'flat': return { yes: F.flat, say: F.flat ? 'can lie flat' : 'cannot lie flat' };
      case 'far': return { x: F.far.x, say: F.far.x === Infinity ? 'some dots cannot be reached' : `furthest pair: ${F.far.x} steps` }; case 'rooms': return { x: F.flat ? m - n + 1 + F.clumps.length : null, say: F.flat ? `${m - n + 1 + F.clumps.length} rooms` : 'no rooms' };
      case 'visit': return { kind: F.visit.path ? F.visit.loop ? 'loop' : 'path' : F.visit.sure ? 'none' : 'unsure', say: F.visit.path ? 'a walk can visit every dot once' : F.visit.sure ? 'no walk visits every dot once' : 'too many walks to try' }; case 'twins': return { x: F.twins.count, sure: F.twins.sure, say: F.twins.count > 1 ? `${fmt(F.twins.count) ?? 'countless'} symmetries` : 'no symmetry' };
    }
  },
  // ── performances
  async perform(id) {
    g.ghost(null); if (this.act?.id === id) return this.endAct(); this.close(); if (!this.S.nodes.length) { g.say('draw something first.'); this.hush(2); return; } if (!this.ready(id)) { this.want = id; g.sound.tick(); return; }
    this.want = null; this.endAct(); const S = this.S, me = this.act = { id }, c = Object.assign(me, { g, S, F: this.F, last: this.last, on: () => this.act === me, say: s => g.say(s), beat: s => new Promise(ok => g.wait(s).then(() => { if (this.act === me) ok(); })), to: P => { S.nodes.forEach((n, i) => { const q = g.inside(P[i]); n.hx = q.x; n.hy = q.y; }); this.settle(); this.commit(true); }, lend: P => { S.nodes.forEach((n, i) => { n.back ??= { u: n.hx / g.hw, v: n.hy / g.hh }; const q = g.inside(P[i]); n.hx = q.x; n.hy = q.y; }); this.settle(); } }); S.sel = null; S.press = null;
    S.nodes.forEach(n => { n.show = {}; }); S.edges.forEach(e => { e.show = {}; }); this.faces.find(f => f.id === id).e.setAttribute('aria-pressed', 'true'); g.sound.tick(); await ACTS[id](c);
  },
  endAct(silent) { const S = this.S, was = this.act; this.want = null; if (!was) return; this.act = null; S.walker = null; S.on.arrive = undefined; S.nodes.forEach(n => { n.show = {}; n.mood = 'calm'; if (n.back) { n.hx = n.back.u * g.hw; n.hy = n.back.v * g.hh; n.back = null; } }); this.settle(); S.edges.forEach(e => { e.show = {}; e.sag = 0; e.slack = false; }); if (!silent || g.scene === this) g.say(''); this.faces.forEach(f => f.e.setAttribute('aria-pressed', 'false')); },
  hush(sec) { const at = this.hushing = {}; g.after(sec, () => { if (this.hushing === at && !this.act) g.say(''); }); },
  // ── spells
  shake() { const S = this.S; this.close(); if (!S.nodes.length) return; this.endAct(); this.seed = (this.seed ?? 0) + 1; const P = M.relax(this.graph(), g.hw * 2 - 30, g.hh * 2 - 30, { seed: this.seed, pad: this.size() * 2.4 }); g.sound.boing(); g.sound.noise(.35, 900, .2, 300); S.nodes.forEach((n, i) => { n.vx += (Math.random() - .5) * 2600; n.vy += (Math.random() - .5) * 2600; n.mood = 'dizzy'; g.after(.12 + Math.random() * .1, () => { n.hx = P[i].x; n.hy = P[i].y; n.sv += 4; }); });
    const now = S.nodes.length, id = this.shaking = {}; g.after(.26, () => { if (this.shaking === id && S.nodes.length === now) { this.keepIn(); this.commit(true); } }); g.after(1.1, () => S.nodes.forEach(n => { if (n.mood === 'dizzy') n.mood = 'calm'; })); },
  sing(on = !this.song.on) { const s = this.song; if (on && !this.S.nodes.length) { g.say('draw something first.'); this.hush(2); return; } this.close(); s.on = on; $('pg-sing').setAttribute('aria-pressed', String(on)); const wide = $('pg-song').hidden === on; $('pg-song').hidden = !on; $('pg-make').hidden = on; s.band = []; if (on) { s.beat = 0; s.at = g.t + .15; this.crowd(0); g.say('they walk. it sings.'); this.hush(2.6); } if (wide) this.resize(); },
  crowd(d) { const s = this.song, N = this.S.nodes; g.sound.unlock(); if (d) g.sound.pop(s.size); s.size = clamp(s.size + d, 1, VOICES.length); s.band.length = Math.min(s.band.length, s.size); while (s.band.length < s.size && N.length) { const v = s.band.length, busy = new Set(s.band.map(w => w.at)); let n = this.last && !busy.has(this.last) && d ? this.last : null; for (let k = 0; !n || (k < 8 && busy.has(n)); k++) n = N[Math.floor(Math.random() * N.length)]; s.band.push({ v, at: n, on: n, to: n, t0: g.t, t1: g.t, face: 1 }); } this.band?.setAttribute('aria-label', `${s.size} walkers`); },
  // Height is pitch: a dot always plays its own note, higher up the page is higher.
  pitch(n) { return Math.round(lerp(11, 0, clamp((n.hy + g.hh) / (2 * g.hh)))); },
  play(w, n, at, beat) { const i = this.pitch(n), S = g.sound, hard = beat % 8 === 0 ? 1.25 : beat % 4 === 0 ? 1.1 : beat % 2 ? .8 : .95;
    if (w.v === 0) { S.note(i + 2, .2 * hard, at, 1.1); S.note(i + 7, .035 * hard, at + .012, 1.5); } else if (w.v === 1) S.pluck(i, .24 * hard, at); else if (w.v === 2) { S.note(i % 5 - 5, .34, at, 2.4); S.pluck(i % 5, .1, at); } else if (w.v === 3) S.note(i + 5, .075, at, 1.8); else if (w.v === 4) S.pluck(i + 5, .085, at); else { const L = [n, ...this.S.around(n).map(e => this.S.other(e, n)).slice(0, 3)]; L.forEach((x, k) => S.note(this.pitch(x), .07, at + k * .045, 2.8)); } },
  music() {
    const s = this.song, S = this.S; if (!s.on) return; if (!S.nodes.length) return this.sing(false); if (s.band.length < s.size) this.crowd(0); const T = 30 / s.bpm; if (g.t - s.at > 1) s.at = g.t;
    while (s.at < g.t + .09) { const k = s.beat++, when = s.at + (k % 2 ? T * .13 : 0); s.at += T;
      for (const w of s.band) { const V = VOICES[w.v]; if (w.v === 0 && k % 8 === 7) continue; /* the tune takes a breath */ if (k % V.every !== (V.off ?? 0)) continue; if (!S.nodes.includes(w.to)) w.to = S.nodes[Math.floor(Math.random() * S.nodes.length)]; const from = w.at, at = w.to; this.play(w, at, Math.max(0, when - g.t), k);
        const out = S.edges.filter(e => e.a === at || (e.b === at && !e.arrow)), ways = out.length > 1 ? out.filter(e => S.other(e, at) !== from) : out, e = ways[Math.floor(Math.random() * ways.length)] ?? null; w.to = e ? S.other(e, at) : at; w.soon = { at, on: w.to, e, t0: when, t1: when + V.every * T * (w.v === 0 && k % 8 === 6 ? 2 : 1) }; } }
    for (const w of s.band) if (w.soon && g.t >= w.soon.t0) { Object.assign(w, w.soon); w.soon = null; w.at.sv += 4; w.at.lit = 1; if (w.e) S.pluck(w.e, .45, true); }
  },
  // ── the shelf
  shelf() {
    if (this.drawer) { this.close(); return; } this.endAct(); g.say(''); g.sound.whoosh(.2);
    this.specimens = NAMES.map((name, i) => { const cv = el('canvas'), X = SHELF[name](name === 'random' ? 1 + Math.floor(Math.random() * 1e6) : undefined), e = el('button', { type: 'button', 'aria-label': `Put down: ${name}` }, cv, name); let start = null, ghost = null;
      e.onclick = () => { g.sound.unlock(); if (e.dragged) { e.dragged = false; return; } this.close(); this.take(name); };
      e.onpointerdown = q => { start = { x: q.clientX, y: q.clientY }; e.dragged = false; e.setPointerCapture(q.pointerId); /* now: a quick flick is gone before the first move */ }; e.onpointermove = q => { if (!start) return; if (!ghost && Math.hypot(q.clientX - start.x, q.clientY - start.y) > 14) { ghost = el('canvas', { id: 'pg-carry' }); this.ui.append(ghost); mini(fit(ghost), X, ghost.width, ghost.height, i, 0, 2); this.drawer.style.opacity = .25; } if (ghost) { ghost.style.left = q.clientX + 'px'; ghost.style.top = q.clientY + 'px'; } };
      e.onpointerup = e.onpointercancel = q => { start = null; if (!ghost) return; ghost.remove(); ghost = null; e.dragged = true; this.close(); if (q.type === 'pointerup') { const p = g.unit(q), k = 125; this.take(name, { x: clamp(p.x, -g.hw + k, g.hw - k), y: clamp(p.y, -g.hh + k, g.hh - k), k }); } }; return { name, cv, X, e }; });
    this.drawer = el('div', { id: 'pg-drawer', role: 'group', 'aria-label': 'Famous graphs' }, ...this.specimens.map(s => s.e)); this.ui.append(this.drawer); $('pg-shelf').setAttribute('aria-expanded', 'true');
  },
  close() { const d = this.drawer; this.drawer = null; d?.remove(); $('pg-shelf')?.setAttribute('aria-expanded', 'false'); this.note?.remove(); this.note = null; return !!d; },
  // ── giving it away
  async share() {
    this.close(); this.keep(); const url = `${location.href.split('#')[0]}#playground-${this.pack()}`; let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch { /* not allowed: show it instead */ } if (!this.live) return;
    g.sound.whoosh(.35); g.sound.chord([4, 7, 9]); if (ok) { g.say('link copied. give it away.'); this.hush(3); return; } const f = el('input', { readonly: '', value: url, 'aria-label': 'Link to this graph' }); this.note = el('div', { id: 'pg-link' }, f, el('button', { type: 'button', class: 'b', 'aria-label': 'Close', html: ICON.shut, onclick: () => this.close() })); this.ui.append(this.note); f.focus(); f.select(); f.onclick = () => f.select();
  },
  // ── every frame
  update(dt) {
    const S = this.S, n = S.nodes.length, r = this.size(); this.thin = n > 40 || S.edges.length > 70; this.tick++;
    if (this.quiet > 0 && (this.quiet -= dt) <= 0) this.keep();
    if (this.wait > 0) this.wait -= dt; else if (!this.F.done) { this.job ??= this.look(this.F); const until = performance.now() + 5; let q; do q = this.job.next(); while (!q.done && performance.now() < until); if (this.want && this.ready(this.want)) this.perform(this.want); }
    for (const d of S.nodes) { const s = d.show ??= {}; if (d.late > g.t) d.pop = 0; d.r += (r - d.r) * Math.min(1, dt * 9); d.color = s.color ?? d.base; d.alpha = s.alpha; d.glyph = s.glyph; if (this.act) d.mood = s.mood ?? 'calm'; else if (d.mood === 'happy' && Math.random() < dt * .7) d.mood = 'calm'; else if (n > 1 && (d.mood === 'calm' || d.mood === 'sad')) d.mood = S.degree(d) ? 'calm' : 'sad'; if (d.lit > 0) { d.lit = Math.max(0, d.lit - dt * 4); } const q = g.inside(d); if (!d.held && !this.act) { if (q.x !== d.x) d.vx *= .5; if (q.y !== d.y) d.vy *= .5; d.x = q.x; d.y = q.y; } }
    for (const e of S.edges) { const s = e.show ??= {}; e.color = s.color ?? LINE; e.alpha = s.alpha; e.faint = s.faint; e.w = clamp(r * .27, 3.5, 8); e.wide = s.dash ? s.w ?? .6 : undefined; e.dashed = s.dash; }
    this.act?.tick?.(dt, g.t); this.music(); for (const f of this.fall) { f.vy += 1900 * dt; f.n.x += f.vx * dt; f.n.y += f.vy * dt; f.a += f.w * dt; } this.fall = this.fall.filter(f => f.n.y < g.full.y + g.full.h + 80); if (this.fall.length > 160) this.fall.splice(0, 40); this.portrait();
  },
  portrait() {
    this.faces.forEach((f, i) => { const s = this.state(f.id); if (s) { const q = JSON.stringify([s, s.x === Infinity]); if (q !== f.q) { if (f.q !== undefined) { f.e.classList.remove('pop'); void f.e.offsetWidth; f.e.classList.add('pop'); } f.q = q; f.s = s; f.e.setAttribute('aria-label', s.say); f.e.title = s.say; } }
      if ((this.tick + i) % 4) return; const c = fit(f.cv), k = f.cv.width / 100; c.scale(k, k); FACES[f.s && this.want !== f.id ? f.id : 'think'](c, f.s ?? {}, g.t + i * 1.3); });
    if (this.drawer) this.specimens.forEach((s, i) => { if ((this.tick + i) % 6) return; const c = fit(s.cv); mini(c, s.X, s.cv.width, s.cv.height, i, g.t + i, s.cv.width / 110); });
    if (this.song.on && this.tick % 4 === 0) { const c = fit(this.band), k = this.band.width / 60, m = this.song.size; c.scale(k, k); hero(c, -13, 6, 13, g.t, { gifts: [hat(VOICES[m - 1].hat)], mood: 'happy' }); text(c, m, 15, 3, 30, { weight: 800 }); }
  },
  draw(ctx, t) {
    const S = this.S, F = g.full; if (!this.squares) { const P = this.squares = new Path2D(), step = 58; let k = 0; for (let x = Math.floor(F.x / step) * step; x < F.x + F.w; x += step, k++) { P.moveTo(x + hash(k, 1) * 3, F.y); for (let i = 1; i <= 8; i++) P.lineTo(x + hash(k, i) * 2.6, F.y + F.h * i / 8); } for (let y = Math.floor(F.y / step) * step; y < F.y + F.h; y += step, k++) { P.moveTo(F.x, y + hash(k, 1) * 3); for (let i = 1; i <= 8; i++) P.lineTo(F.x + F.w * i / 8, y + hash(k, i) * 2.6); } }
    const a = boil.amp, R = Math.min(F.w, F.h); boil.amp = 0; ctx.fillStyle = '#fff3c9'; ctx.fill(blob(F.x + F.w * .9, F.y + F.h * .2, R * .42, { shape: 'flower', n: 48, rot: t * .02 })); ctx.fillStyle = '#ffe9f0'; ctx.fill(blob(F.x + F.w * .1, F.y + F.h * .8, R * .46, { shape: 'cloud', n: 48, rot: -t * .02 })); boil.amp = a;
    this.act?.under?.(ctx, t); ctx.strokeStyle = '#1f6fff14'; ctx.lineWidth = 2.6; ctx.stroke(this.squares);
    if (S.edges.some(e => e.faint)) { const P = new Path2D(); for (const e of S.edges) if (e.faint) { P.moveTo(e.a.x, e.a.y); P.lineTo(e.b.x, e.b.y); } ctx.strokeStyle = '#ddd0b8'; ctx.lineWidth = this.thin ? 2.6 : 4.5; ctx.lineCap = 'round'; ctx.stroke(P); }
    if (this.thin && S.edges.length) { const w = Math.max(3, S.nodes[0].r * .24), L = S.edges.filter(e => !e.show.color && !e.amp && !e.arrow && !e.dashed && !e.faint && e.grow >= 1), by = new Map(); for (const e of L) { const q = e.alpha ?? 1; by.has(q) || by.set(q, []); by.get(q).push(e); } ctx.lineCap = 'round'; for (const [q, B] of by) { const P = new Path2D(); for (const e of B) { P.moveTo(e.a.x, e.a.y); P.lineTo(e.b.x, e.b.y); } ctx.globalAlpha = q; ctx.strokeStyle = INK; ctx.lineWidth = w + Math.min(6, w + 1.6); ctx.stroke(P); ctx.strokeStyle = LINE; ctx.lineWidth = w; ctx.stroke(P); } ctx.globalAlpha = 1; }
    for (const n of S.nodes) if (n.lit > 0) { ctx.globalAlpha = n.lit; ctx.fillStyle = n.base; ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (2.6 - n.lit), 0, TAU); ctx.globalAlpha = n.lit * .4; ctx.fill(); ctx.globalAlpha = 1; }
    S.draw(ctx); if (this.song.on) this.song.band.forEach(w => { const f = clamp((g.t - w.t0) / Math.max(.05, w.t1 - w.t0)), A = w.at, B = w.on, q = ease.inOut(f) * .4 + f * .6, r = clamp(A.r * .85, 14, 22), up = Math.sin(f * Math.PI), x = lerp(A.x, B.x, q), y = lerp(A.y, B.y, q); if (B !== A) w.face = B.x > A.x ? 1 : -1; hero(ctx, x + (w.v - 2) * 3, y - A.r - r * 1.1 - up * clamp(dist(A, B) * .3, 26, 90), r, t, { walking: up > .1, step: g.t * 15 + w.v, face: w.face, mood: 'happy', gifts: [hat(VOICES[w.v].hat)] }); });
    this.act?.over?.(ctx, t); for (const f of this.fall) { ctx.save(); ctx.translate(f.n.x, f.n.y); ctx.rotate(f.a); critter(ctx, { ...f.n, x: 0, y: 0, hop: 0 }, t); ctx.restore(); }
  },
  // ── hands
  down(p) { g.ghost(null); if (this.close()) { this.S.press = null; this.dead = true; return; } this.dead = false; const S = this.S, n = S.hitNode(p); if (n) this.last = n; if (this.act) { const id = this.act.id; this.endAct(); if (n && (id === 'far' || id === 'tree') && this.tool !== 'scissors') { this.again = { id, p, n }; } } S.down(p); this.blank = this.tool === 'pencil' && !n ? p : null; if (this.tool === 'hand') $('c').style.cursor = 'grabbing'; },
  move(p) { if (this.dead) return; const S = this.S; if (this.again && dist(p, this.again.p) > 12 / g.s) this.again = null; if (this.blank && S.press && dist(p, this.blank) > 16 / g.s) { const q = this.blank; this.blank = null; if (!this.full()) { const n = this.fresh = this.dot(g.inside(q)); n.pop = .6; g.sound.pop(S.nodes.length % 8); S.press.n = n; S.press.e = null; S.press.moved = true; this.last = n; } } S.move(p); },
  up(p) { if (this.dead) { this.dead = false; return; } const S = this.S, A = this.again; this.again = this.blank = null; if (this.tool === 'hand') $('c').style.cursor = 'grab'; if (A) { S.press = null; this.last = A.n; this.perform(A.id); return; } const had = this.fresh; S.up(p); if (this.dirty) { this.dirty = false; this.commit(); } if (had && this.fresh === had) this.commit(); }, // while it is rippling or hanging, touch another dot to do it from there
  key(k) {
    const S = this.S, C = S.cursor; if (document.activeElement?.tagName === 'INPUT' && k !== 'Escape') return false; if (k === 'Escape') { if (this.close()) return true; if (this.act) { this.endAct(); return true; } if (S.key(k)) return true; g.toMap('playground'); return true; }
    const T = { 1: 'pencil', 2: 'hand', 3: 'scissors' }[k]; if (T) { this.endAct(); this.setTool(T); g.sound.tick(); return true; } if (k === 'z') { this.undo(); return true; } if (k === 'y') { this.redo(); return true; } if (k === 's') { this.shake(); return true; } if (k === 'm') { this.sing(); return true; }
    if (k === 'd' && !this.full()) { this.endAct(); const at = C && !C.a ? C : { x: 0, y: 0 }; let q = null, best = -1; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = C ? 130 : 26 * i, z = g.inside({ x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r }), d = Math.min(130, ...S.nodes.map(n => dist(n, z))); if (d > best) { best = d; q = z; } } const n = this.dot(q); if (C && !C.a) { const e = S.edge(C, n); this.joined(e); } S.cursor = this.last = n; g.sound.pop(3); this.commit(); return true; }
    if ((k === 'Delete' || k === 'Backspace') && C) { this.endAct(); S.cursor = null; if (C.a) S.tryCut(C); else this.pluckOut(C); return true; }
    if (k === 'Enter' || k === ' ') this.endAct(); if (C && !C.a) this.last = C; return S.key(k);
  },
};
for (const k of ['pagehide', 'visibilitychange']) addEventListener(k, () => { if (scene.live && scene.quiet > 0) scene.keep(); }, true); // gone before the ink was dry
const hat = c => (ctx, r) => { print(ctx, new Path2D(`M${-r * .8} ${-r * .55}Q${-r * .3} ${-r * 1.2} ${r * .1} ${-r * 2.1}Q${r * .4} ${-r * 1.2} ${r * .8} ${-r * .55}Z`), { fill: c, lw: Math.max(2, r * .17), off: 0 }); print(ctx, blob(r * .1, -r * 2.1, r * .28, { n: 8 }), { fill: PAPER, lw: Math.max(2, r * .15), off: 0 }); };

export default {
  pal, scene, words: [],
  face(ctx, t) { // a pencil in the middle of a line
    const q = Math.sin(t * 1.6) * 6, A = { x: -52, y: 42 }, B = { x: 26 + q, y: 34 }, C = { x: -34, y: -36 }; rope(ctx, [A, C], { color: '#3f6bff', w: 11, edge: 5 }); rope(ctx, [A, { x: -12, y: 52 }, B], { color: '#ffd400', w: 11, edge: 5, seed: 3 }); critter(ctx, { ...A, r: 23, color: '#ff4f9a', seed: 4, mood: 'happy' }, t); critter(ctx, { ...C, r: 20, color: '#00b8a9', seed: 8 }, t);
    ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(.62 + q * .01); print(ctx, new Path2D('M0 0L-17 -30H17Z'), { fill: '#f6d9a8', lw: 5, off: 0 }); ctx.fillStyle = INK; ctx.fill(new Path2D('M0 2L-7 -11H7Z')); print(ctx, new Path2D('M-17 -30V-92H17V-30Z'), { fill: '#ff7a1f', lw: 5, off: 0 }); print(ctx, new Path2D('M-17 -92Q0 -118 17 -92Z'), { fill: '#ffb0a3', lw: 5, off: 0 }); ctx.restore();
  },
};
