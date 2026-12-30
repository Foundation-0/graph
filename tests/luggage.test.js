import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, fromFile, instead, merge, pack, rooms, toFile, unpack } from '../js/luggage.js';
import { before, keep, save, swap, tidy } from '../js/save.js';

const full = () => tidy({ v: 2, done: { dot: [true, true, false, true], walk: [true], day: [true] }, marks: { dot: [7, 1, 0, 3], walk: [5], day: [3] }, best: { dot: [4, 9, null, 2], walk: [8], day: [1] }, stickers: ['line', 'fell'], seen: ['trail:prints'], trod: ['dot-hands'], far: ['egg'], days: ['2027-01-01:2', '2027-01-02:1'], tally: { steps: 51, streak: 3 }, look: { who: 'cat', paper: 'blue', pet: 'lamps', off: ['walk'] }, day: '2027-01-02', fell: true, met: true, words: ['graph', 'euler'], bells: ['walk-3'], woke: ['hands'], muted: true, open: true, at: 'walk' });
const why = w => e => e.why === w;

test('what goes into the suitcase comes out of it: rooms, drops, stickers, words, clothes', async () => {
  const s = full(), want = { ...s, muted: false, open: false }, code = await pack(s); // sound and the key stay with the machine
  assert.match(code, /^1[\w-]+$/); assert.deepEqual(await unpack(code), want); assert.deepEqual(await fromFile(toFile(s, '2027-01-02')), want); assert.deepEqual(await fromFile(`here you go: https://example.org/#take-${code} bye`), want); assert.deepEqual(await fromFile(JSON.stringify(s)), s, 'the bare memory, out of the browser itself');
});
test('a browser that cannot squeeze can still pack, and be unpacked elsewhere', async () => {
  const C = globalThis.CompressionStream, D = globalThis.DecompressionStream, tight = await pack(full()); let code;
  try { delete globalThis.CompressionStream; code = await pack(full()); assert.equal(code[0], '0'); delete globalThis.DecompressionStream; assert.equal(rooms(await unpack(code)), 4); await assert.rejects(unpack(tight), why('old')); } finally { globalThis.CompressionStream = C; globalThis.DecompressionStream = D; } assert.equal(rooms(await unpack(code)), 4);
});
test('half a link is noticed, wherever it was torn, and so is one wrong letter', async () => {
  const code = await pack(full()); for (let n = 1; n < code.length; n += 7) await assert.rejects(unpack(code.slice(0, n)), e => ['torn', 'newer'].includes(e.why), `cut at ${n}`);
  for (let i = 6; i < code.length; i += 11) { const bad = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1); await assert.rejects(unpack(bad).then(s => assert.deepEqual(s, null)), `letter ${i}`); } await assert.rejects(unpack(''), why('torn')); await assert.rejects(unpack('7abc'), why('newer'));
});
test('other files, later games and bombs are not opened', async () => {
  for (const x of ['', 'hello', '7', 'null', '[]', '{}', '{"save":3}', '{"done":5}', '{"name":"package"}']) await assert.rejects(fromFile(x), why('strange'), x);
  await assert.rejects(fromFile('{"v":3,"done":{}}'), why('newer')); await assert.rejects(fromFile(JSON.stringify({ v: 2, done: {}, x: 'a'.repeat(2e6) })), why('strange'));
  const { deflateSync } = await import('node:zlib'), bomb = deflateSync(Buffer.alloc(5e7, 32)).toString('base64url'); await assert.rejects(unpack('1' + bomb), why('strange'));
});
test('strange things inside a good link do no harm', async () => {
  const s = await fromFile('{"v":2,"done":{"dot":[true,"yes",1],"__proto__":[true]},"marks":{"dot":[99,-1]},"look":{"who":{"a":1},"off":[1,"dot"]},"words":["a",{}],"tally":{"steps":"x","__proto__":4},"days":["2027-01-01:9"]}');
  assert.deepEqual(s.done.dot, [true, false, false]); assert.deepEqual(s.words, ['a']); assert.equal({}.steps, undefined); const m = merge(full(), s); assert.equal(Object.getPrototypeOf(m.tally), Object.prototype); assert.equal(m.done.dot[0], true);
});
test('a save from before the late rooms moves along when it is unpacked', async () => { assert.deepEqual((await fromFile('{"done":{"trees":[true,true]}}')).done.trees, [true, false, true]); });
test('laid on top of each other, nothing is lost and the better one counts', () => {
  const a = full(), b = tidy({ v: 2, done: { dot: [true, false, true], hands: [true], day: [true] }, marks: { dot: [2, 0, 5], hands: [1], day: [7] }, best: { dot: [9, null, 6], hands: [20], day: [2] }, stickers: ['nope', 'line'], days: ['2027-01-01:3', '2027-01-03:3'], tally: { steps: 7, wolf: 2 }, look: { who: 'dot', trail: 'ants' }, day: '2027-01-03', words: ['graph', 'loop'], woken: true, at: 'hands' }), m = merge(a, b);
  assert.deepEqual(m.done, { dot: [true, true, true, true], walk: [true], hands: [true], day: [true] }); assert.deepEqual(m.marks, { dot: [7, 1, 5, 3], walk: [5], hands: [1], day: [7] }); assert.deepEqual(m.best, { dot: [4, 9, 6, 2], walk: [8], hands: [20], day: [2] }, 'the page of an earlier day is no longer on the wall');
  assert.deepEqual(m.stickers, ['line', 'fell', 'nope']); assert.deepEqual(m.words, ['graph', 'euler', 'loop']); assert.deepEqual(m.days, ['2027-01-01:3', '2027-01-02:1', '2027-01-03:3']); assert.deepEqual(m.tally, { steps: 51, streak: 3, wolf: 2 });
  assert.deepEqual(m.look, { who: 'cat', trail: 'ants', paper: 'blue', voice: 'wood', pet: 'lamps', off: ['walk'] }); assert.deepEqual([m.fell, m.met, m.woken, m.muted, m.open, m.at, m.day], [true, true, true, true, true, 'hands', '2027-01-03']);
  assert.deepEqual(merge(m, b), m, 'twice is once'); assert.deepEqual(merge(a, a), a); assert.deepEqual(merge(a, tidy({})), a, 'an empty suitcase'); assert.deepEqual({ ...merge(tidy({}), a), muted: true, open: true }, a, 'an empty house'); assert.deepEqual(tidy(m), m, 'and it can be written down');
});
test('nobody home?', () => { assert.equal(blank(tidy({})), true); assert.equal(blank(full()), false); assert.equal(rooms(full()), 4); assert.deepEqual([instead(full(), tidy({})).muted, instead(full(), tidy({})).open, rooms(instead(full(), tidy({})))], [true, true, 0]); });
test('what was here is put aside, and nobody writes over what came', () => {
  const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  try { save.words.push('mine'); assert.equal(before(), null); assert.equal(swap(full()), true); save.words.push('late'); keep(); assert.deepEqual(JSON.parse(store['a-dot-went-for-a-walk']), full()); assert.deepEqual(before().words, ['mine']); } finally { delete globalThis.localStorage; }
  assert.equal(swap(full()), false, 'a browser without a memory');
});
