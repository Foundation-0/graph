// Everything the dot can wear, hold, be, or be followed by, is drawn once on everybody. While the game runs a drawing that breaks is swallowed, so that nobody stumbles over a hat; the hat is simply not there. Here it is not swallowed.
import './nopage.js';
import test from 'node:test';
import assert from 'node:assert/strict';

// A sheet as strict as a real one, and stricter: only what a canvas can do, only numbers that are numbers, no circle smaller than nothing. It also knows where things end up.
const no = why => assert.fail(why), real = (what, a) => { for (const x of a) if (typeof x === 'number' ? !Number.isFinite(x) : x === undefined || x === null) no(`${what}(${a})`); }, round = (what, a) => { if (what === 'arc' && a[2] < 0 || what === 'ellipse' && (a[2] < 0 || a[3] < 0) || what === 'arcTo' && a[4] < 0) no(`${what} smaller than nothing: ${a}`); }, LINES = ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'closePath'];
globalThis.Path2D = class { constructor(d) { this.n = 0; if (typeof d === 'string') { assert(!/NaN|undefined|Infinity|null/.test(d), d); assert(/^[\s,]*[Mm]/.test(d) && /^[MmLlHhVvCcSsQqTtAaZz\d\s.,+e-]+$/.test(d), d); this.n = d.length; } else if (d) this.n = d.n; } addPath(p) { assert(p instanceof Path2D); this.n += p.n; } };
for (const k of LINES) Path2D.prototype[k] = function (...a) { real(k, a); round(k, a); this.n++; };
class Turn { // the part of a DOMMatrix that is needed
  constructor(...m) { [this.a, this.b, this.c, this.d, this.e, this.f] = m.length ? m : [1, 0, 0, 1, 0, 0]; }
  multiply(o) { const { a, b, c, d, e, f } = this; return new Turn(a * o.a + c * o.b, b * o.a + d * o.b, a * o.c + c * o.d, b * o.c + d * o.d, a * o.e + c * o.f + e, b * o.e + d * o.f + f); }
  inverse() { const { a, b, c, d, e, f } = this, k = a * d - b * c; assert(Math.abs(k) > 1e-12, 'squeezed flat'); return new Turn(d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k); }
  transformPoint({ x, y }) { return { x: this.a * x + this.c * y + this.e, y: this.b * x + this.d * y + this.f }; }
}
function sheet() {
  const kept = [], o = { m: new Turn(), ink: 0, deep: 0, globalAlpha: 1, dash: [] }, turn = (...m) => { real('turn', m); o.m = o.m.multiply(new Turn(...m)); }, mark = p => { if (p !== undefined && typeof p !== 'string') assert(p instanceof Path2D); if (o.globalAlpha > 0) o.ink++; };
  const can = { save() { kept.push({ m: o.m, globalAlpha: o.globalAlpha, dash: o.dash }); o.deep++; }, restore() { assert(kept.length, 'put back more often than taken'); Object.assign(o, kept.pop()); o.deep--; }, translate: (x, y) => turn(1, 0, 0, 1, x, y), scale: (x, y) => turn(x, 0, 0, y, 0, 0), rotate: a => turn(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0), transform: turn, getTransform: () => o.m, setLineDash(d) { real('dash', d); o.dash = d; },
    beginPath() {}, clip() {}, fill: mark, stroke: mark, fillRect(...a) { real('fillRect', a); mark(); }, strokeRect(...a) { real('strokeRect', a); mark(); }, fillText(s, ...a) { real('fillText', a); mark(); }, strokeText(s, ...a) { real('strokeText', a); mark(); }, drawImage(what, ...a) { real('drawImage', a); mark(); }, measureText: s => ({ width: 10 * String(s).length }) };
  for (const k of LINES) can[k] = (...a) => { real(k, a); round(k, a); };
  return new Proxy(o, { get: (_, k) => { if (k in can) return can[k]; if (!(k in o)) no(`a canvas has no ${String(k)}`); return o[k]; }, set: (_, k, v) => { if ((k === 'lineWidth' || k === 'globalAlpha' || k === 'lineDashOffset') && !(Number.isFinite(v) && (k !== 'lineWidth' || v >= 0)) || (k === 'fillStyle' || k === 'strokeStyle') && !(typeof v === 'string' && !/NaN|undefined/.test(v))) no(`${k} ${v}`); o[k] = v; return true; } });
}

const { hero } = await import('../js/critter.js'), { GLASSES, HATS, THINGS, accessories } = await import('../js/closet.js'), { TRAIL, WHO } = await import('../js/wardrobe.js'), { PETS } = await import('../js/pets.js'), { boil } = await import('../js/ink.js'), { load, worlds } = await import('../js/worlds/index.js'), { dig } = await import('../js/deep/index.js');
await load(); await dig(); const MOODS = ['calm', 'happy', 'wow', 'sad', 'sleep'], SIZES = [5, 11, 16, 24, 70], TIMES = [0, .03, 1.7, 3.95, 61.3], all = Object.keys;
// Somebody in all kinds of states. The states go round, so that everything meets everything sooner or later. k: which one it is
const how = k => ({ r: SIZES[k % 5], t: TIMES[(k >> 1) % 5], mood: MOODS[(k + (k / 5 | 0)) % 5], walking: k % 3 === 0, step: k * .7, face: k % 2 ? 1 : -1, look: k % 4 ? { x: k * 31 % 400 - 200, y: k * 17 % 300 - 150 } : undefined });
// wear: what goes to the hero. Every piece is watched: it may not break, has to leave the sheet as it was, and has to leave something on it.
function dress(name, wear, k) {
  const c = sheet(), { r, t, ...o } = how(k), gifts = [...wear.gifts ?? []], bad = [], seen = new Set(), watch = (what, f) => f && ((...a) => { const deep = c.deep, was = c.ink; try { const out = f(...a); seen.add(what); assert.equal(c.deep, deep, 'saved and not restored'); assert(c.ink > was, 'nothing to be seen'); return out; } catch (e) { bad.push(`${what}: ${e.message}`); throw e; } });
  gifts.forEach((f, i) => { gifts[i] = watch(`present ${i}`, f); }); for (const q of ['who', 'hat', 'nose', 'hand']) gifts[q] = watch(q, wear[q]); boil.f = k % 9; hero(c, 40, -20, r, t, { ...o, gifts }); assert.deepEqual(bad, [], `${name}, ${r} large, ${o.mood}, at ${t}`); assert.deepEqual([c.deep, c.globalAlpha, c.dash.length], [0, 1, 0], name);
  for (const q of ['who', 'hat', 'nose', 'hand']) if (wear[q]) assert(seen.has(q), `${name}: ${q} was never drawn`); return c.ink;
}
const bodies = [undefined, ...all(WHO)];

test('everybody can wear every hat and every pair of glasses, and hold everything', () => {
  let k = 0; for (const who of bodies) for (const [kind, L] of Object.entries({ hat: HATS, nose: GLASSES, hand: THINGS })) for (const id of all(L)) for (let n = 0; n < 5; n++, k++) dress(`${who ?? 'the dot'} with ${id}`, { who: WHO[who], ...accessories({ [kind]: id, who }) }, k * 7 + n);
  assert(k > 1000, `${k} pictures`);
});
test('and all of it at once, in every mood, at every size', () => {
  let k = 0; const at = (L, k) => all(L)[k % all(L).length]; for (const who of bodies) for (let n = 0; n < 50; n++, k++) dress(`${who ?? 'the dot'} in everything`, { who: WHO[who], ...accessories({ hat: at(HATS, k), nose: at(GLASSES, k + n), hand: at(THINGS, k * 3), who }) }, n);
});
test('every present of every world fits everybody', () => { let k = 0; const L = Object.values(worlds).filter(w => w.gift); assert(L.length >= 14); for (const w of L) for (const who of bodies) dress(`${who ?? 'the dot'} with the present from ${w.name}`, { who: WHO[who], gifts: [w.gift] }, k++); });
test('whoever holds something has one glove for it: of the pair, half is drawn', () => { const ink = busy => { const c = sheet(); worlds.hands.gift(c, 24, 1.7, [], busy); return c.ink; }; assert(ink(false) > 0); assert.equal(ink(true) * 2, ink(false)); });
test('whoever follows can be seen: the small ones and those from below, standing, walking, and asleep', () => {
  const L = { ...PETS, ...Object.fromEntries(Object.entries(worlds).filter(([, w]) => w.pet).map(([id, w]) => [id, w.pet])) }; assert(all(L).length >= 16, all(L).join()); for (const [id, pet] of Object.entries(L)) for (let k = 0; k < 50; k++) { const c = sheet(), { r, t, mood, walking, face } = how(k); try { pet(c, r, t, { face, mood, walking }); } catch (e) { e.message = `${id}, ${r} large, ${mood}, at ${t}: ${e.message}`; throw e; } assert(c.ink > 0, id); assert.deepEqual([c.deep, c.globalAlpha, c.dash.length], [0, 1, 0], id); }
});
test('and every trail, as a row of marks from the oldest to the newest, on paper and in the dark', () => { // a row, because threads and ants want to know where the last one was
  for (const [id, T] of Object.entries(TRAIL)) for (const t of TIMES) for (const r of [9, 24]) for (const dark of [false, true]) { const c = sheet(); for (let k = 0; k < 60; k++) { c.save(); T(c, k * r * 1.3, Math.sin(k) * r, r, { k, age: 1 - k / 60, t, dir: 1, dark }); c.restore(); } assert.equal(c.deep, 0, id); assert(c.ink > 20, `${id}: ${c.ink} strokes in sixty marks`); }
});
