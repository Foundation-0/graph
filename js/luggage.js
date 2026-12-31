// The dot's memory, packed for a journey: as a link, or as a file. And what happens when it is unpacked where somebody has been playing already.
// No DOM in here, so that tests can import it.
import { PILE, tidy } from './save.js';
import { dayDrops } from './score.js';
import { alike, thumb } from './worlds/levels.js';

export const TAKE = '#take-', MOST = 1 << 20; // no memory is larger than this. Whatever comes out of a link was written by anybody
const LEFT = ['muted', 'open']; // these belong to the machine, not to the dot
const slim = s => Object.fromEntries(Object.entries(s).filter(([k]) => !LEFT.includes(k)));
const fail = why => { throw Object.assign(Error(why), { why }); }; // why: torn · strange · heavy · newer · old
export const weigh = n => { if (n > MOST) fail('heavy'); };

const to64 = B => { let s = ''; for (let i = 0; i < B.length; i += 8192) s += String.fromCharCode(...B.subarray(i, i + 8192)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const from64 = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
async function through(bytes, way) { // way: a stream that squeezes or unfolds
  const R = new Blob([bytes]).stream().pipeThrough(way).getReader(), out = []; let n = 0;
  for (;;) { const { done, value } = await R.read(); if (done) break; try { weigh(n += value.length); } catch (e) { R.cancel().catch(() => {}); throw e; } out.push(value); }
  const all = new Uint8Array(n); n = 0; for (const p of out) { all.set(p, n); n += p.length; } return all;
}
// The first letter says how it was folded: 1 squeezed (with a checksum, so half a link is noticed), 0 as it is, for browsers that cannot squeeze.
export const pack = save => fold(slim(save));
export const unpack = async code => known(await unfold(code));
async function fold(o) {
  const B = new TextEncoder().encode(JSON.stringify(o));
  return globalThis.CompressionStream ? '1' + to64(await through(B, new CompressionStream('deflate'))) : '0' + to64(B);
}
async function unfold(code) {
  let B; const how = code[0]; weigh(code.length); if (!/^[01][\w-]+$/.test(code)) fail(/^[^\W01][\w-]+$/.test(code) ? 'newer' : 'torn'); // folded in a way nobody here has heard of, or not all there
  try { B = from64(code.slice(1)); } catch { fail('torn'); }
  if (how === '1') { if (!globalThis.DecompressionStream) fail('old'); try { B = await through(B, new DecompressionStream('deflate')); } catch (e) { fail(e.why ?? 'torn'); } }
  try { return JSON.parse(new TextDecoder().decode(B)); } catch { fail('torn'); }
}
// Is this one of ours? A memory from a later game would lose things here, so it is not opened at all.
function known(o) { if (!o || typeof o !== 'object' || !o.done || typeof o.done !== 'object') fail('strange'); const v = o.v ?? 1; if (!/^\d+$/.test(v)) fail('strange'); if (Number(v) > 2) fail('newer'); return tidy(o); }

// A file that people can read, too.
export const toFile = (save, date) => JSON.stringify({ game: 'a dot went for a walk', packed: date, save: slim(save) }, null, 1).replace(/\[[^[\]{}]*\]/g, m => m.replace(/\s*\n\s*/g, ' ').replace('[ ', '[').replace(' ]', ']')) + '\n'; // one list, one line
export async function fromFile(text) {
  weigh(text.length); const link = !/^\s*\{/.test(text) && text.match(/#take-([\w-]+)/); if (link) return unpack(link[1]); // somebody saved the link in a file. fine. (Inside a memory it is only a word)
  let o; try { o = JSON.parse(text); } catch { fail('strange'); } return known(o?.save ?? o);
}

// Levels to give away: one, or a whole shelf of them. What somebody has reached in them stays at home.
export const LEVEL = '#level-';
const bare = L => L.map(({ id, name, goal, code, pots, rev }) => ({ id, name, goal, code, pots, rev }));
const arrived = o => { if (!Array.isArray(o?.levels)) fail('strange'); const L = tidy({ v: 2, made: bare(o.levels.filter(l => l && typeof l === 'object')) }).made; if (!L.length) fail('strange'); return L.map(l => ({ ...l, came: true })); };
export const give = L => fold({ levels: bare(L) });
export const take = async code => arrived(await unfold(code));
export const levelsFile = (L, date) => JSON.stringify({ game: 'a dot went for a walk', packed: date, levels: bare(L) }, null, 1) + '\n';
// Whatever somebody pasted or dropped: {levels} or {save}. A link, wherever in the text it is, or a file.
export async function anything(text) {
  weigh(text.length); const link = !/^\s*\{/.test(text) && text.match(/#level-([\w-]+)/); if (link) return { levels: await take(link[1]) };
  let o = null; try { o = JSON.parse(text); } catch { /* then it is a link, or nothing */ } return Array.isArray(o?.levels) && !o.save ? { levels: arrived(o) } : { save: await fromFile(text) };
}
const least = (a, b) => a == null ? b ?? null : b == null ? a : Math.min(a, b); // 0 is a number like any other
// Two shelves of the same dot. The same level twice: what was reached in it counts from both. One of them grew out of the other: the later one counts.
// But if both were changed, each on its own machine, they are two levels now. One keeps the place, and the other gets a name made from what it is, so that both machines make the same two of them, whoever unpacks first.
const won = L => L.marks & 1 ? L : { best: null, marks: 0 }, later = (a, b) => { const [p, q] = [a, b].map(L => thumb(L) + L.name); return a.rev !== b.rev ? a.rev > b.rev : p > q; }, grew = (old, L) => (L.was ?? []).includes(thumb(old));
export function shelve(here, came) {
  const out = new Map(), lay = L => {
    const a = out.get(L.id); if (!a) return void out.set(L.id, L); const [x, y] = later(L, a) ? [L, a] : [a, L], mine = a.came && L.came;
    if (alike(x, y)) { const was = [...new Set([...x.was ?? [], ...y.was ?? []])]; return void out.set(L.id, { ...x, ...was.length ? { was } : {}, best: least(won(x).best, won(y).best), marks: won(x).marks | won(y).marks, came: mine }); }
    if (grew(y, x) && (x.rev > y.rev || !grew(x, y))) return void out.set(L.id, { ...x, came: mine }); if (grew(x, y) && !grew(y, x)) return void out.set(L.id, { ...y, came: mine });
    out.set(L.id, x); lay({ ...y, id: thumb(y, y.id) });
  };
  for (const L of [...here, ...came]) lay(L); return [...out.values()].slice(0, PILE);
}
// Levels from somebody else. Nothing that stands here is touched: one that was changed on its way comes as another one.
export const welcome = (here, came, name) => { const out = []; for (const b of came) { const a = here.find(x => x.id === b.id); if (!a) out.push(b); else if (!alike(a, b) && !here.some(x => alike(x, b))) out.push({ ...b, id: name() }); } return out; };

// Two memories of the same dot, laid on top of each other. Nothing can be lost: what either of them did is done, and the better one counts.
// Doing it twice changes nothing.
export function merge(here, came) {
  const A = tidy(here), B = tidy(came), late = [A, B].reduce((d, s) => s.day && (!d || s.day > d) ? s.day : d, null);
  for (const s of [A, B]) if (s.day !== late) for (const k of ['done', 'marks', 'best']) delete s[k].day; // yesterday's page is no longer on the wall
  const each = (k, f) => Object.fromEntries([...new Set([...Object.keys(A[k]), ...Object.keys(B[k])])].map(id => { const a = A[k][id] ?? [], b = B[k][id] ?? []; return [id, Array.from({ length: Math.max(a.length, b.length) }, (_, i) => f(a[i], b[i]))]; }));
  const both = k => [...new Set([...A[k], ...B[k]])], days = new Map(); for (const d of both('days')) { const at = d.split(':')[0]; if (!days.has(at) || dayDrops(d) > dayDrops(days.get(at))) days.set(at, d); }
  const plain = tidy({}).look, worn = Object.fromEntries(Object.entries(B.look).filter(([k, v]) => k !== 'off' && v !== plain[k])); // it comes as it was dressed when it left
  return { ...A,
    done: each('done', (a, b) => !!(a || b)), marks: each('marks', (a, b) => (a ?? 0) | (b ?? 0)), best: each('best', least),
    ...Object.fromEntries(['stickers', 'seen', 'trod', 'far', 'words', 'bells', 'woke'].map(k => [k, both(k)])), days: [...days.values()].sort(), made: shelve(A.made, B.made),
    tally: Object.fromEntries([...Object.entries(A.tally), ...Object.entries(B.tally)].map(([k]) => [k, Math.max(A.tally[k] ?? 0, B.tally[k] ?? 0)])),
    look: { ...A.look, ...worn, off: B.look.off.length ? B.look.off : A.look.off }, day: late, fell: A.fell || B.fell, woken: A.woken || B.woken, met: A.met || B.met, at: Object.keys(B.done).length ? B.at : A.at };
}
export const instead = (here, came) => ({ ...tidy(came), muted: here.muted, open: here.open });
export const rooms = s => Object.entries(s.done).reduce((n, [id, v]) => id === 'day' || id === 'mine' ? n : n + v.filter(Boolean).length, 0);
export const blank = s => !rooms(s) && !s.days.length && !s.stickers.length && !s.words.length && !s.made.length;
