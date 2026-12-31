// Everything the dot can wear, hold, be, or be followed by, is drawn once on everybody. While the game runs a drawing that breaks is swallowed, so that nobody stumbles over a hat; the hat is simply not there. Here it is not swallowed.
import './nopage.js';
import { sheet } from './sheet.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const { hero } = await import('../js/critter.js'), { GLASSES, HATS, THINGS, accessories } = await import('../js/closet.js'), { TRAIL, WHO } = await import('../js/wardrobe.js'), { PETS } = await import('../js/pets.js'), { boil } = await import('../js/ink.js'), { load, worlds } = await import('../js/worlds/index.js'), { dig } = await import('../js/deep/index.js');
await load(); await dig(); const MOODS = ['calm', 'happy', 'wow', 'sad', 'sleep'], SIZES = [5, 11, 16, 24, 70], TIMES = [0, .03, 1.7, 3.95, 61.3], all = Object.keys;
// Somebody in all kinds of states. The states go round, so that everything meets everything sooner or later. k: which one it is
const how = k => ({ r: SIZES[k % 5], t: TIMES[(k >> 1) % 5], mood: MOODS[(k + (k / 5 | 0)) % 5], walking: k % 3 === 0, step: k * .7, face: k % 2 ? 1 : -1, look: k % 4 ? { x: k * 31 % 400 - 200, y: k * 17 % 300 - 150 } : undefined });
// wear: what goes to the hero. Every piece is watched: it may not break, has to leave the sheet as it was, and has to leave something on it that can be seen.
function dress(name, wear, k) {
  const c = sheet(), { r, t, ...o } = how(k), gifts = [...wear.gifts ?? []], bad = [], seen = new Set(), watch = (what, f) => f && ((...a) => { const deep = c.deep, was = c.ink; try { const out = f(...a); seen.add(what); assert.equal(c.deep, deep, 'saved and not restored'); assert(c.ink > was, 'nothing to be seen'); return out; } catch (e) { bad.push(`${what}: ${e.message}`); throw e; } });
  gifts.forEach((f, i) => { gifts[i] = watch(`present ${i}`, f); }); for (const q of ['who', 'hat', 'nose', 'hand']) gifts[q] = watch(q, wear[q]); boil.f = k % 9; hero(c, 40, -20, r, t, { ...o, gifts }); assert.deepEqual(bad, [], `${name}, ${r} large, ${o.mood}, at ${t}`); assert.deepEqual([c.deep, c.globalAlpha, c.dash.length], [0, 1, 0], name);
  for (const q of ['who', 'hat', 'nose', 'hand']) if (wear[q]) assert(seen.has(q), `${name}: ${q} was never drawn`); return c.ink;
}
const bodies = [undefined, ...all(WHO)];
for (const L of [HATS, GLASSES, THINGS]) for (const [id, f] of Object.entries(L)) L[id] = (c, ...a) => { const was = c.ink; f.call(L, c, ...a); assert(c.ink > was, 'nothing to be seen'); }; // the drawing itself is watched too: whoever holds a thing of which nothing can be seen still shows the glove

test('a drawing of which nothing can be seen is noticed, however busy it was', () => {
  const nothing = { 'nothing at all': () => {}, 'an empty shape': c => c.fill(new Path2D()), 'an empty line': c => c.stroke(new Path2D()), 'an empty way': c => { c.beginPath(); c.fill(); c.stroke(); }, 'a line, filled': c => c.fill(new Path2D('M0 0L9 9L4 4Z')), 'a pen put down and not moved': c => { c.beginPath(); c.moveTo(3, 3); c.lineTo(3, 3); c.stroke(); }, 'a circle of size nought': c => { c.beginPath(); c.arc(0, 0, 0, 0, 7); c.fill(); c.stroke(); }, 'no part of a circle': c => { c.beginPath(); c.arc(0, 0, 9, 1, 1); c.fill(); }, 'a box without a width': c => { c.fillRect(0, 0, 0, 9); const p = new Path2D(); p.rect(1, 1, 9, 0); c.fill(p); }, 'a line without a width': c => { c.lineWidth = 0; c.strokeRect(0, 0, 9, 9); }, 'no words': c => { c.fillText('', 0, 0); c.strokeText(' ', 0, 0); }, 'a picture of size nought': c => c.drawImage({ width: 0, height: 9 }, 0, 0),
    'squeezed flat': c => { c.scale(1, 0); c.fillRect(0, 0, 9, 9); c.strokeRect(0, 0, 9, 9); }, 'see-through': c => { c.globalAlpha = 0; c.fillRect(0, 0, 9, 9); }, 'in no colour': c => { for (const q of ['transparent', '#0000', '#ff000000', 'rgba(1, 2, 3, 0)', 'rgb(1 2 3 / 0%)']) { c.fillStyle = c.strokeStyle = q; c.fillRect(0, 0, 9, 9); c.strokeRect(0, 0, 9, 9); } }, 'cut away': c => { c.clip(new Path2D('M20 20H30V30Z')); c.fillRect(0, 0, 9, 9); c.stroke(new Path2D('M0 0L9 9')); }, 'cut to nothing': c => { c.clip(new Path2D()); c.fillRect(0, 0, 9, 9); }, 'all of it a hole': c => { const p = new Path2D('M0 0H9V9H0ZM0 0H9V9H0Z'); c.fill(p, 'evenodd'); c.fill(new Path2D('M0 0H9V9H0ZM0 0V9H9V0Z')); } };
  const something = { 'a shape': c => c.fill(new Path2D('M0 0L9 9L4 0Z')), 'a line': c => c.stroke(new Path2D('M0 0l9 9')), 'a circle': c => { c.beginPath(); c.arc(0, 0, 2, 0, 7); c.fill(); }, 'two bows that make one': c => c.fill(new Path2D('M-5 0A5 5 0 0 1 5 0A5 5 0 0 1-5 0Z')), 'a ring': c => c.fill(new Path2D('M0 0H9V9H0ZM3 3H6V6H3Z'), 'evenodd'), 'a bow tie': c => c.fill(new Path2D('M0 0L9 9V0L0 9Z')), 'a box': c => c.fillRect(0, 0, 9, 9), 'a word': c => c.fillText('a', 0, 0), 'black': c => { c.fillStyle = 'rgb(0, 0, 0)'; c.fillRect(0, 0, 9, 9); }, 'cut in half': c => { c.clip(new Path2D('M0 0H4V9H0Z')); c.fillRect(0, 0, 9, 9); }, 'see-through, and then no more': c => { c.save(); c.globalAlpha = 0; c.fillStyle = '#0000'; c.clip(new Path2D()); c.restore(); c.fillRect(0, 0, 9, 9); } };
  for (const [what, f] of Object.entries(nothing)) { const c = sheet(); f(c); assert.equal(c.ink, 0, what); for (const q of ['who', 'hat', 'nose', 'hand']) assert.throws(() => dress(what, { [q]: f }, 0), /nothing to be seen/, `${what} as ${q}`); assert.throws(() => dress(what, { gifts: [f] }, 0), /nothing to be seen/, `${what} as a present`); }
  for (const [what, f] of Object.entries(something)) { const c = sheet(); f(c); assert.equal(c.ink, 1, what); dress(what, { hat: f }, 0); }
});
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
