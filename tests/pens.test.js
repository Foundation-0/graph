// Pens draw in place of the usual two strokes. Drawn here on a piece of paper that only writes down what is done to it.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Path2D ??= class { constructor() { this.n = 0; for (const k of ['moveTo', 'lineTo', 'quadraticCurveTo', 'arc', 'rect', 'closePath']) this[k] = (...a) => { for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${k}(${a})`); this.n++; }; } };
const { PENS, take } = await import('../js/pens.js'), { boil, pen, plainly, rope } = await import('../js/ink.js'), { critter } = await import('../js/critter.js'), { LOOKS } = await import('../js/looks.js');
const sheet = () => { const log = [], kept = [], st = { globalAlpha: 1, dash: [], deep: 0 }; return new Proxy(st, { get: (o, k) => k in o ? o[k] : k === 'log' ? log : k === 'setLineDash' ? d => { o.dash = d; for (const x of d) assert.ok(x >= 0 && Number.isFinite(x), `dash ${d}`); } : k === 'save' ? () => { o.deep++; kept.push([o.globalAlpha, o.dash]); } : k === 'restore' ? () => { o.deep--; [o.globalAlpha, o.dash] = kept.pop(); } : (...a) => { for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${String(k)}(${a})`); if (k === 'stroke') log.push(['stroke', o.strokeStyle, o.lineWidth]); if (k === 'fill') log.push(['fill', o.fillStyle]); }, set: (o, k, v) => { o[k] = v; if (k === 'lineWidth') assert.ok(v > 0 && Number.isFinite(v), `lineWidth ${v}`); return true; } }); };
const P = { straight: [{ x: 0, y: 0 }, { x: 200, y: 0 }], bent: [{ x: 0, y: 0 }, { x: 90, y: 80 }, { x: 200, y: 0 }], long: Array.from({ length: 13 }, (_, i) => ({ x: i * 30, y: Math.sin(i) * 40 })), tiny: [{ x: 5, y: 5 }, { x: 6, y: 5 }], nowhere: [{ x: 7, y: 7 }, { x: 7, y: 7 }], still: Array.from({ length: 13 }, () => ({ x: 3, y: 3 })) };

test('every pen in the wardrobe exists, and every pen is in the wardrobe', () => { assert.deepEqual(LOOKS.filter(l => l.kind === 'pen').map(l => l.id).sort(), Object.keys(PENS).sort()); });
test('every pen draws every line in its own colour, and leaves the paper as it found it', () => {
  for (const id of Object.keys(PENS)) for (const [name, pts] of Object.entries(P)) for (const color of ['#ff5136', '#fffdf6', '#15110d', '#ff513688']) for (const w of [3, 7, 19]) {
    take(id); const c = sheet(); rope(c, pts, { color, w, seed: 5 }); assert.ok(c.log.some(l => l[1] === color), `${id}, ${name}, ${w}: ${color} is not in it`); assert.deepEqual([c.globalAlpha, c.dash.length, c.deep], [1, 0, 0], `${id}, ${name}`);
  } take('ink');
});
test('lines that say something by being broken or bare are left alone', () => {
  const draw = (id, o) => { take(id); const c = sheet(); rope(c, P.long, { seed: 2, ...o }); return c.log; };
  for (const id of Object.keys(PENS)) for (const o of [{ dash: [2, 13], w: 5 }, { edge: 0, line: null, color: '#ff4f9a' }]) assert.deepEqual(draw(id, o), draw('ink', o), id); take('ink');
});
test('every pen draws every dot in its own colour, small or large, on paper and in the dark', () => {
  for (const id of Object.keys(PENS)) for (const r of [6, 9, 14, 34, 90]) for (const line of ['#15110d', '#f4ead3']) for (const shape of ['dot', 'square', 'star', undefined]) for (const color of ['#86d63f', 'transparent', '#fff']) { take(id); const c = sheet(); critter(c, { x: 0, y: 0, r, color, seed: 3, shape }, 1, { line }); assert.ok(c.log.some(l => l[1] === color), `${id} ${r} ${shape} ${color}`); assert.deepEqual([c.globalAlpha, c.dash.length, c.deep], [1, 0, 0], id); } take('ink');
});
test('a picture drawn plainly is plain, and the pen is back in the hand afterwards, whatever happens', () => {
  take('chain'); const mine = pen.line; plainly(() => assert.equal(pen.line, null)); assert.equal(pen.line, mine); assert.throws(() => plainly(() => { throw Error('ink on the sleeve'); })); assert.equal(pen.line, mine); plainly(() => assert.equal(pen.line, PENS.gum.line), PENS.gum); take('nobody at all'); assert.deepEqual([pen.line, pen.dot, pen.still], [null, null, false]); assert.equal(boil.amp, 1);
});
