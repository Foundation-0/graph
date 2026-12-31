// Pens draw in place of the usual two strokes. Drawn here on a piece of paper that only writes down what is done to it.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Path2D ??= class { constructor() { this.n = 0; this.d = []; for (const k of ['moveTo', 'lineTo', 'quadraticCurveTo', 'arc', 'rect', 'closePath']) this[k] = (...a) => { for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${k}(${a})`); this.n++; this.d.push(k, ...a); }; } };
const { PENS, take } = await import('../js/pens.js'), { INK, PAPER, boil, pen, plainly, rope } = await import('../js/ink.js'), { critter } = await import('../js/critter.js'), { LOOKS } = await import('../js/looks.js');
const sheet = () => { const log = [], kept = [], st = { globalAlpha: 1, dash: [], deep: 0 }; return new Proxy(st, { get: (o, k) => k in o ? o[k] : k === 'log' ? log : k === 'setLineDash' ? d => { o.dash = d; for (const x of d) assert.ok(x >= 0 && Number.isFinite(x), `dash ${d}`); } : k === 'save' ? () => { o.deep++; kept.push([o.globalAlpha, o.dash]); } : k === 'restore' ? () => { o.deep--; [o.globalAlpha, o.dash] = kept.pop(); } : (...a) => { for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${String(k)}(${a})`); if (k === 'stroke') log.push(['stroke', o.strokeStyle, o.lineWidth, a[0]?.d]); if (k === 'fill') log.push(['fill', o.fillStyle, a[0]?.d]); }, set: (o, k, v) => { o[k] = v; if (k === 'lineWidth') assert.ok(v > 0 && Number.isFinite(v), `lineWidth ${v}`); return true; } }); };
const P = { straight: [{ x: 0, y: 0 }, { x: 200, y: 0 }], bent: [{ x: 0, y: 0 }, { x: 90, y: 80 }, { x: 200, y: 0 }], long: Array.from({ length: 13 }, (_, i) => ({ x: i * 30, y: Math.sin(i) * 40 })), tiny: [{ x: 5, y: 5 }, { x: 6, y: 5 }], nowhere: [{ x: 7, y: 7 }, { x: 7, y: 7 }], still: Array.from({ length: 13 }, () => ({ x: 3, y: 3 })) };

test('every pen in the wardrobe exists, and every pen is in the wardrobe', () => { assert.deepEqual(LOOKS.filter(l => l.kind === 'pen').map(l => l.id).sort(), Object.keys(PENS).sort()); });
test('every pen draws every line in its own colour, and leaves the paper as it found it', () => {
  for (const id of Object.keys(PENS)) for (const [name, pts] of Object.entries(P)) for (const color of ['#ff5136', '#fffdf6', '#15110d', '#ff513688']) for (const w of [3, 7, 19]) {
    take(id); const c = sheet(); rope(c, pts, { color, w, seed: 5 }); assert.ok(c.log.some(l => l[1] === color), `${id}, ${name}, ${w}: ${color} is not in it`); assert.deepEqual([c.globalAlpha, c.dash.length, c.deep], [1, 0, 0], `${id}, ${name}`);
  } take('ink');
});
test('lines that say something by being broken or bare are left alone', () => {
  const draw = (id, o) => { take(id); const c = sheet(); rope(c, P.long, { seed: 2, amp: 0, ...o }); return c.log; };
  for (const id of Object.keys(PENS)) for (const o of [{ dash: [2, 13], w: 5 }, { edge: 0, line: null, color: '#ff4f9a' }]) assert.deepEqual(draw(id, o), draw('ink', o), id); take('ink');
});
test('every pen draws every dot in its own colour, small or large, on paper and in the dark', () => {
  for (const id of Object.keys(PENS)) for (const r of [6, 9, 14, 34, 90]) for (const line of ['#15110d', '#f4ead3']) for (const shape of ['dot', 'square', 'star', undefined]) for (const color of ['#86d63f', 'transparent', '#fff']) { take(id); const c = sheet(); critter(c, { x: 0, y: 0, r, color, seed: 3, shape }, 1, { line }); assert.ok(c.log.some(l => l[1] === color), `${id} ${r} ${shape} ${color}`); assert.deepEqual([c.globalAlpha, c.dash.length, c.deep], [1, 0, 0], id); } take('ink');
});
test('a picture drawn plainly is plain, and the pen is back in the hand afterwards, whatever happens', () => {
  take('chain'); const mine = pen.line; plainly(() => assert.equal(pen.line, null)); assert.equal(pen.line, mine); assert.throws(() => plainly(() => { throw Error('ink on the sleeve'); })); assert.equal(pen.line, mine); plainly(() => assert.equal(pen.line, PENS.gum.line), PENS.gum); take('nobody at all'); assert.deepEqual([pen.line, pen.dot, pen.still], [null, null, false]); assert.equal(boil.amp, 1);
});
test('a line wobbles as its dots do: both, or neither', () => {
  const at = (id, f, draw) => { take(id); boil.f = f; const c = sheet(); draw(c); return JSON.stringify(c.log); }, was = boil.f;
  for (const id of Object.keys(PENS)) for (const [what, draw] of [['line', c => rope(c, P.bent, { color: '#ff5136', seed: 5 })], ['long line', c => rope(c, P.long, { color: '#ff5136', seed: 5 })]]) assert.equal(at(id, 1, draw) === at(id, 2, draw), !!PENS[id].still, `${id}, ${what}`);
  boil.f = was; take('ink');
});
test('pens with a pattern leave wide lines alone, whatever their colour', () => {
  const draw = (id, color, w) => { take(id); const c = sheet(); rope(c, P.long, { color, w, seed: 2, amp: 0 }); return c.log; };
  for (const id of ['wax', 'thread', 'metro', 'chain', 'vine']) for (const color of ['#15110d', '#fffdf6', '#ff5136']) { assert.deepEqual(draw(id, color, 19), draw('ink', color, 19), `${id}, ${color}`); assert.notDeepEqual(draw(id, color, 7), draw('ink', color, 7), `${id}, ${color}, thin`); } take('ink');
});
test('a colour is as dark as it is, however it is written', () => {
  const on = color => { take('wax'); const c = sheet(); rope(c, P.long, { color, w: 7, seed: 2 }); return c.log.at(-1)[1]; }; // the wax on top is dark on light colours and light on dark ones
  for (const [dark, light] of [['#ff5136', '#ffd23f'], ['#ff513688', '#ffd23f88'], ['#a21', '#fff'], ['#a218', '#fff8']]) assert.deepEqual([on(dark), on(light)], [PAPER, INK], `${dark}, ${light}`); take('ink');
});
test('a pen that does not exist is ink, even if every object knows its name', () => {
  const chain = PENS.chain.line; for (const id of ['constructor', 'valueOf', '__proto__', 'toString', 'nobody at all', undefined]) { Object.prototype.lost = PENS.chain; try { take(id); assert.equal(pen.line, null, String(id)); take('lost'); assert.equal(pen.line, null, 'lost'); } finally { delete Object.prototype.lost; } take('chain'); assert.equal(pen.line, chain); } take('ink');
});
