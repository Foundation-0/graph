// A sheet of paper for tests, as strict as a real canvas, and stricter: only what a canvas can do, only numbers that are numbers, no circle smaller than nothing. And it knows ink from no ink: a call that leaves nothing to be seen does not count.
import { any } from './nopage.js';
import assert from 'node:assert/strict';

const no = why => assert.fail(why), { abs, cos, sin, hypot, min, max, PI } = Math, TAU = 2 * PI, THIN = .01, PALE = .5 / 255; // what is thinner than that, in pixels, or paler, nobody sees
const LINES = ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'closePath'];
const real = (what, a) => { for (const x of a) if (typeof x === 'number' ? !Number.isFinite(x) : x === undefined || x === null) no(`${what}(${a})`); };
const large = (what, a) => { if (what === 'arc' && a[2] < 0 || what === 'ellipse' && (a[2] < 0 || a[3] < 0) || what === 'arcTo' && a[4] < 0) no(`${what} smaller than nothing: ${a}`); };

// A way is a list of rows of points: one row for every time the pen was put down. Of a curve there are a few points, enough to tell a shape from a line and a line from nothing.
const pairs = a => Array.from({ length: a.length >> 1 }, (_, i) => [a[2 * i], a[2 * i + 1]]), box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const bend = B => [.25, .5, .75, 1].map(t => { let Q = B; while (Q.length > 1) Q = Q.slice(1).map((q, i) => [Q[i][0] + (q[0] - Q[i][0]) * t, Q[i][1] + (q[1] - Q[i][1]) * t]); return Q[0]; });
const around = (x, y, rx, ry, tilt, from, to, back) => { const s = back ? -1 : 1, d = (to - from) * s, all = d >= TAU ? TAU : (d % TAU + TAU) % TAU || (d ? TAU : 0); return Array.from({ length: 13 }, (_, i) => { const a = from + s * all * i / 12, u = rx * cos(a), v = ry * sin(a); return [x + u * cos(tilt) - v * sin(tilt), y + u * sin(tilt) + v * cos(tilt)]; }); };
function go(way, k, a, f = p => p) { // f: where a point really is, once the sheet is turned
  const on = (...P) => { if (!way.length) way.push([]); way.at(-1).push(...P); }, start = way.at(-1)?.[0];
  if (k === 'closePath') { if (start) { on(start); way.push([start]); } } else if (k === 'rect' || k === 'roundRect') way.push(box(...a).map(f), [f([a[0], a[1]])]);
  else if (k === 'arc') { const [x, y, r, ...more] = a; on(...around(x, y, r, r, 0, ...more).map(f)); } else if (k === 'ellipse') on(...around(...a).map(f));
  else { const P = pairs(a).map(f); if (k === 'moveTo') way.push(P); else if (k === 'lineTo' || k === 'arcTo') on(...P); else { if (!start) on(P[0]); on(...bend([way.at(-1).at(-1), ...P])); } }
}
const TAKES = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
function read(d) { // the same from a line of letters. A letter with too few numbers is where a browser stops drawing, without a word
  assert(!/NaN|undefined|Infinity|null/.test(d), d); assert(/^[\s,]*[Mm]/.test(d) && /^[MmLlHhVvCcSsQqTtAaZz\d\s.,+e-]+$/.test(d), d);
  const way = []; let p = [0, 0], start = p, h = p, was = ''; for (const [, c, rest] of d.matchAll(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/gi)) {
    const C = c.toUpperCase(), n = TAKES[C], N = rest.match(/[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/gi)?.map(Number) ?? [], [ox, oy] = c === C ? [0, 0] : [1, 1]; assert(n ? N.length && N.length % n === 0 : !N.length, `${c}${rest} in ${d}`);
    for (let i = 0; i < max(1, N.length / (n || 1)); i++) {
      let a = N.slice(i * n, i * n + n); const [x, y] = [ox * p[0], oy * p[1]], old = p, swing = L => L.includes(was) ? [2 * old[0] - h[0], 2 * old[1] - h[1]] : old;
      if (C === 'Z') { go(way, 'closePath', []); p = h = start; } else if (C === 'A') { const [rx, ry, tilt, big, cw] = a, q = p = [a[5] + x, a[6] + y]; for (const P of arch(old, q, abs(rx), abs(ry), tilt * PI / 180, big, cw)) go(way, 'lineTo', P); h = p; }
      else { a = C === 'H' ? [a[0] + x, p[1]] : C === 'V' ? [p[0], a[0] + y] : a.map((v, j) => v + (j % 2 ? y : x)); if (C === 'S' || C === 'T') a.unshift(...swing(C === 'S' ? 'CS' : 'QT')); p = a.slice(-2); h = a.length > 2 ? a.slice(-4, -2) : p; go(way, C === 'M' && !i ? 'moveTo' : a.length === 2 ? 'lineTo' : a.length === 4 ? 'quadraticCurveTo' : 'bezierCurveTo', a); if (C === 'M' && !i) start = p; }
      was = C;
    }
  } return way;
}
function arch([x1, y1], [x2, y2], rx, ry, tilt, big, cw) { // from here to there on an ellipse: squeezed to a circle of size one, where the middle is easy to find
  if (!rx || !ry) return [[x2, y2]]; const c = cos(tilt), s = sin(tilt), flat = (x, y) => [(x * c + y * s) / rx, (y * c - x * s) / ry], [ax, ay] = flat(x1, y1), [bx, by] = flat(x2, y2), d = hypot(bx - ax, by - ay); if (!d) return []; const k = max(1, d / 2), up = Math.sqrt(max(0, k * k - d * d / 4)) * (!big === !cw ? 1 : -1), mx = (ax + bx) / 2 + up * (by - ay) / d, my = (ay + by) / 2 - up * (bx - ax) / d;
  return around(mx, my, k, k, 0, Math.atan2(ay - my, ax - mx), Math.atan2(by - my, bx - mx), !cw).map(([u, v]) => [u * rx * c - v * ry * s, u * rx * s + v * ry * c]);
}
globalThis.Path2D = class { constructor(d) { this.way = typeof d === 'string' ? read(d) : d ? d.way.map(P => [...P]) : []; } addPath(p, ...more) { assert(p instanceof Path2D && !more.length); this.way.push(...p.way.map(P => [...P])); } };
for (const k of LINES) Path2D.prototype[k] = function (...a) { real(k, a); large(k, a); go(this.way, k, a); };

// What can be seen of it. A shape is cut across a few times: between two of its edges it is filled, or it is not. A line has to get from one place to another.
const edges = (way, y) => way.flatMap(P => P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return a[1] <= y === b[1] <= y ? [] : [[a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]), a[1] <= y ? 1 : -1]]; }));
const full = (n, rule) => rule === 'evenodd' ? n % 2 !== 0 : n !== 0, within = ([x, y], [way, rule]) => full(edges(way, y).reduce((n, [at, s]) => at > x ? n + s : n, 0), rule);
function* filled(way, rule) {
  const Y = way.flat().map(p => p[1]), lo = min(...Y), high = max(...Y) - lo; if (!(high > THIN)) return;
  for (const k of [.5, .3, .7, .1, .9, .2, .8, .4, .6, .03, .97]) { const y = lo + high * k, X = edges(way, y).sort((a, b) => a[0] - b[0]); let n = 0; for (let i = 0; i < X.length - 1; i++) { n += X[i][1]; const x = X[i][0], w = X[i + 1][0] - x; if (full(n, rule) && w > THIN) for (const q of [.5, .1, .9]) yield [x + w * q, y]; } }
}
function* drawn(way) { for (const P of way) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]]; if (hypot(b[0] - a[0], b[1] - a[1]) > THIN) for (const q of [.5, .1, .9]) yield [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; } }
const solid = colour => { // how much of what is behind it a colour hides
  if (colour === 'transparent') return 0; const [, a, b, c, d] = /^#...(.)$|^#.{6}(..)$|^\w+\((?:[^,/]+,){3}([^,]+)\)$|\/([^/]+)\)$/.exec(colour) ?? [], q = c ?? d; return a ? parseInt(a, 16) / 15 : b ? parseInt(b, 16) / 255 : q ? parseFloat(q) / (q.includes('%') ? 100 : 1) : 1;
};

class Turn { // the part of a DOMMatrix that is needed
  constructor(...m) { [this.a, this.b, this.c, this.d, this.e, this.f] = m.length ? m : [1, 0, 0, 1, 0, 0]; }
  get size() { return abs(this.a * this.d - this.b * this.c); }
  multiply(o) { const { a, b, c, d, e, f } = this; return new Turn(a * o.a + c * o.b, b * o.a + d * o.b, a * o.c + c * o.d, b * o.c + d * o.d, a * o.e + c * o.f + e, b * o.e + d * o.f + f); }
  inverse() { const { a, b, c, d, e, f } = this, k = a * d - b * c; assert(abs(k) > 1e-12, 'squeezed flat'); return new Turn(d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k); }
  transformPoint({ x, y }) { return { x: this.a * x + this.c * y + this.e, y: this.b * x + this.d * y + this.f }; }
}
// A picture drawn beforehand: a sheet with edges, to be laid on another one. It knows where on it there is something to be seen. A new size wipes it clean, as it does in a browser.
export class Picture {
  #size = { width: 300, height: 150 }; #sheet; spots = [];
  get width() { return this.#size.width; } set width(v) { this.#cut('width', v); } get height() { return this.#size.height; } set height(v) { this.#cut('height', v); }
  #cut(k, v) { assert(Number.isInteger(v) && v > 0, `a picture with a ${k} of ${v}`); this.#size[k] = v; this.spots = []; this.wipe?.(); }
  getContext(kind) { assert.equal(kind, '2d'); return this.#sheet ??= sheet(this); }
}
globalThis.document = new Proxy({}, { get: (_, k) => k === 'createElement' ? kind => kind === 'canvas' ? new Picture() : any : any });
const ONLY = { globalCompositeOperation: 'source-over', filter: 'none' }; // with anything else nobody here could tell what is still to be seen
// ink: how many calls have left something to be seen. deep: how often the sheet was saved and not put back. on: the picture this is the sheet of, if it is one
export function sheet(on) {
  const fresh = () => ({ m: new Turn(), dash: [], clips: [], globalAlpha: 1, ...ONLY, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, lineDashOffset: 0, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', direction: 'inherit', shadowBlur: 0, shadowColor: 'transparent', shadowOffsetX: 0, shadowOffsetY: 0, imageSmoothingEnabled: true }); let way = [], s = fresh(), ink = 0; const kept = []; if (on) on.wipe = () => { way = []; s = fresh(); ink = kept.length = 0; };
  const at = ([x, y]) => { const p = s.m.transformPoint({ x, y }); return [p.x, p.y]; }, turn = (...m) => { real('turn', m); s.m = s.m.multiply(new Turn(...m)); }, which = a => { const p = a[0] === undefined || typeof a[0] === 'string' ? null : a.shift(); assert(!p || p instanceof Path2D); return [p ? p.way.map(P => P.map(at)) : way, a[0]]; };
  const see = (spots, colour) => { const q = s.globalAlpha * solid(colour); if (!(q > PALE && s.m.size > 0)) return; let n = 0; for (const p of spots) if (q * (p[2] ?? 1) > PALE && s.clips.every(c => within(p, c)) && (!on || p[0] > 0 && p[0] < on.width && p[1] > 0 && p[1] < on.height)) { n++; if (!on) break; on.spots.push([p[0], p[1], q * (p[2] ?? 1)]); } /* of a spot on a picture it is known how pale it is, and a pale picture drawn palely is gone */ if (n) ink++; }, fill = (w, rule) => see(filled(w, rule), s.fillStyle), stroke = w => { if (s.lineWidth * s.m.size ** .5 > THIN) see(drawn(w), s.strokeStyle); }, square = (...a) => [box(...a).map(at)], word = (t, x, y) => String(t).trim() ? square(x, y - 10, 10 * String(t).length, 10) : [];
  const lay = (what, u, v, a, b, x, y, w, h) => { // of a picture, what is on the part that was asked for
    const spots = what.spots.filter(p => p[0] > u && p[0] < u + a && p[1] > v && p[1] < v + b); assert(spots.length, 'a picture with nothing to be seen on it'); if (!filled(square(x, y, w, h)).next().done) see(spots.map(p => [...at([x + (p[0] - u) / a * w, y + (p[1] - v) / b * h]), p[2]]), '#000');
  };
  const can = { save() { kept.push({ ...s }); }, restore() { assert(kept.length, 'put back more often than taken'); s = kept.pop(); }, translate: (x, y) => turn(1, 0, 0, 1, x, y), scale: (x, y) => turn(x, 0, 0, y, 0, 0), rotate: a => turn(cos(a), sin(a), -sin(a), cos(a), 0, 0), transform: turn, getTransform: () => s.m, setLineDash(d) { real('dash', d); s.dash = d; },
    beginPath() { way = []; }, clip(...a) { const [w, rule] = which(a); s.clips = [...s.clips, [w.map(P => [...P]), rule]]; }, fill: (...a) => fill(...which(a)), stroke: (...a) => stroke(which(a)[0]), fillRect(...a) { real('fillRect', a); fill(square(...a)); }, strokeRect(...a) { real('strokeRect', a); stroke(square(...a)); },
    fillText(t, ...a) { real('fillText', a); fill(word(t, ...a)); }, strokeText(t, ...a) { real('strokeText', a); stroke(word(t, ...a)); }, measureText: t => ({ width: 10 * String(t).length }), drawImage(what, ...a) { real('drawImage', a); assert(what instanceof Picture && [2, 4, 8].includes(a.length), 'drawImage'); lay(what, ...a.length === 8 ? a : [0, 0, what.width, what.height, a[0], a[1], a[2] ?? what.width, a[3] ?? what.height]); } };
  if (on) can.setTransform = (...m) => { real('setTransform', m); s.m = new Turn(...m); }; // on a sheet of its own. On everybody's it would lose the place
  for (const k of LINES) can[k] = (...a) => { real(k, a); large(k, a); go(way, k, a, at); };
  return new Proxy({}, { get: (_, k) => { if (k in can) return can[k]; if (k === 'ink') return ink; if (k === 'deep') return kept.length; if (!(k in s)) no(`a canvas has no ${String(k)}`); return s[k]; }, set: (_, k, v) => { if (!(k in s)) no(`a canvas has no ${String(k)}`); if (k in ONLY && v !== ONLY[k]) no(`${k} ${v}: this sheet cannot tell what that leaves`); if (typeof s[k] === 'number' && !(Number.isFinite(v) && (k !== 'lineWidth' || v >= 0)) || (k === 'fillStyle' || k === 'strokeStyle') && !(typeof v === 'string' && !/NaN|undefined/.test(v))) no(`${k} ${v}`); s[k] = v; return true; } });
}
