// The dot's memory, packed for a journey: as a link, or as a file. And what happens when it is unpacked where somebody has been playing already.
// No DOM in here, so that tests can import it.
import { key, tidy } from './save.js';
import { dayDrops } from './score.js';

export const TAKE = '#take-';
// How heavy a memory can be: so many bytes, written down without a space too many. It is weighed the same way whether it comes in, goes out, or two of them are laid together. So whatever leaves here can be unpacked again, however it was folded.
// WRAPPED is for what it arrives in, before anybody has looked inside: a link that is not squeezed takes four letters for three bytes. Whatever comes out of a link was written by anybody.
export const MOST = 1 << 20, WRAPPED = MOST * 1.5;
const LEFT = ['muted', 'open']; // these belong to the machine, not to the dot
const slim = s => Object.fromEntries(Object.entries(s).filter(([k]) => !LEFT.includes(k)));
const fail = why => { throw Object.assign(Error(why), { why }); }; // why: torn · strange · heavy · newer · old
export const weigh = (n, most = MOST) => { if (n > most) fail('heavy'); };
const bytes = o => new TextEncoder().encode(JSON.stringify(o)), load = o => { const B = bytes(o); weigh(B.length); return B; };
export const light = s => { load(slim(s)); return s; };

const to64 = B => { let s = ''; for (let i = 0; i < B.length; i += 8192) s += String.fromCharCode(...B.subarray(i, i + 8192)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const from64 = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
async function through(B, way) { // way: a stream that squeezes or unfolds
  const R = new Blob([B]).stream().pipeThrough(way).getReader(), out = []; let n = 0;
  for (;;) { const { done, value } = await R.read(); if (done) break; try { weigh(n += value.length, WRAPPED); } catch (e) { R.cancel().catch(() => {}); throw e; } out.push(value); }
  const all = new Uint8Array(n); n = 0; for (const p of out) { all.set(p, n); n += p.length; } return all;
}
// The first letter says how it was folded: 1 squeezed (with a checksum, so half a link is noticed), 0 as it is, for browsers that cannot squeeze.
export const pack = save => fold(slim(save));
export const unpack = async code => known(await unfold(code));
async function fold(o) {
  const B = load(o);
  return globalThis.CompressionStream ? '1' + to64(await through(B, new CompressionStream('deflate'))) : '0' + to64(B);
}
async function unfold(code) {
  let B; const how = code[0]; weigh(code.length, WRAPPED); if (!/^[01][\w-]+$/.test(code)) fail(/^[^\W01][\w-]+$/.test(code) ? 'newer' : 'torn'); // folded in a way nobody here has heard of, or not all there
  try { B = from64(code.slice(1)); } catch { fail('torn'); }
  if (how === '1') { if (!globalThis.DecompressionStream) fail('old'); try { B = await through(B, new DecompressionStream('deflate')); } catch (e) { fail(e.why ?? 'torn'); } }
  try { return JSON.parse(new TextDecoder().decode(B)); } catch { fail('torn'); }
}
// Is this one of ours? A memory from a later game would lose things here, so it is not opened at all.
function known(o) { if (!o || typeof o !== 'object' || !o.done || typeof o.done !== 'object') fail('strange'); const v = o.v ?? 1; if (!/^\d+$/.test(v)) fail('strange'); if (Number(v) > 2) fail('newer'); return light(tidy(light(o))); /* as it came, and with everything it did not say */ }

// A file that people can read, too. If it is so long that nobody would, it does without the spaces: they can weigh more than what is written.
const paper = (core, what, date) => { const n = load(core).length /* the same thing a link would carry, so both are too heavy at once */, o = { game: 'a dot went for a walk', packed: date, ...what }; return (n > MOST / 8 ? JSON.stringify(o) : JSON.stringify(o, null, 1).replace(/\[[^[\]{}]*\]/g, m => m.replace(/\s*\n\s*/g, ' ').replace('[ ', '[').replace(' ]', ']'))) + '\n'; }; // one list, one line
export const toFile = (save, date) => { const s = slim(save); return paper(s, { save: s }, date); };
export async function fromFile(text) {
  weigh(text.length, WRAPPED); const link = !/^\s*\{/.test(text) && text.match(/#take-([\w-]+)/); if (link) return unpack(link[1]); // somebody saved the link in a file. fine. (Inside a memory it is only a word)
  let o; try { o = JSON.parse(text); } catch { fail('strange'); } return known(o?.save ?? o);
}

// Levels to give away: one, or a whole shelf of them. What somebody has reached in them stays at home.
export const LEVEL = '#level-';
const bare = L => L.map(({ id, name, goal, code, pots, rev }) => ({ id, name, goal, code, pots, rev }));
const arrived = o => { if (!Array.isArray(o?.levels)) fail('strange'); load({ levels: o.levels }); /* as heavy as what may leave, whatever it was wrapped in */ const L = tidy({ v: 2, made: bare(o.levels.filter(l => l && typeof l === 'object')) }).made; if (!L.length) fail('strange'); load({ levels: bare(L) }); /* and with everything it did not say: what comes in can leave again */ return L.map(l => ({ ...l, came: true })); };
export const give = L => fold({ levels: bare(L) });
export const take = async code => arrived(await unfold(code));
export const levelsFile = (L, date) => { const o = { levels: bare(L) }; return paper(o, o, date); };
// Whatever somebody pasted or dropped: {levels} or {save}. A link, wherever in the text it is, or a file.
export async function anything(text) {
  weigh(text.length, WRAPPED); const link = !/^\s*\{/.test(text) && text.match(/#level-([\w-]+)/); if (link) return { levels: await take(link[1]) };
  let o = null; try { o = JSON.parse(text); } catch { /* then it is a link, or nothing */ } return Array.isArray(o?.levels) && !o.save ? { levels: arrived(o) } : { save: await fromFile(text) };
}
const slot = s => s.split(':').slice(0, 2).join(':'); // 'mouse:cap:wool' → the head of the mouse
const least = (a, b) => a == null ? b ?? null : b == null ? a : Math.min(a, b); // 0 is a number like any other
// Shelves of the same dot. The same level twice (see key in js/save.js): what was reached in it counts from both, and the later name.
// If somebody changed it on one machine only, both of them stay, the old one and the new one. A memory may come from anybody, and whatever it says about which level grew out of which, nobody's level is dropped because of that, nor because there are many. It also makes no difference who meets whom first. Only the order on the shelf does: whatever stood there stays where it is, and the others come after it.
const won = L => L.marks & 1 ? L : { best: null, marks: 0 }, later = (a, b) => a.rev === b.rev ? a.name > b.name : a.rev > b.rev;
export function shelve(...shelves) {
  const out = new Map(); for (const L of shelves.flat()) { const k = key(L), a = out.get(k); out.set(k, a ? { ...later(L, a) ? L : a, best: least(won(a).best, won(L).best), marks: won(a).marks | won(L).marks, came: a.came && L.came } : L); }
  return [...out.values()];
}
// Levels from somebody else. Nothing that stands here is touched: one that was changed on its way comes as another one.
export const welcome = (here, came) => { const had = new Set(here.map(key)); return came.filter(L => !had.has(key(L))); };

// Two memories of the same dot, laid on top of each other. Nothing can be lost: what either of them did is done, and the better one counts.
// Doing it twice changes nothing. Each of the two may be light enough, and both together too heavy: whoever wants to keep the result asks light() first.
export function merge(here, came) {
  const A = tidy(here), B = tidy(came), late = [A, B].reduce((d, s) => s.day && (!d || s.day > d) ? s.day : d, null);
  for (const s of [A, B]) if (s.day !== late) for (const k of ['done', 'marks', 'best']) delete s[k].day; // yesterday's page is no longer on the wall
  const each = (k, f) => Object.fromEntries([...new Set([...Object.keys(A[k]), ...Object.keys(B[k])])].map(id => { const a = A[k][id] ?? [], b = B[k][id] ?? []; return [id, Array.from({ length: Math.max(a.length, b.length) }, (_, i) => f(a[i], b[i]))]; }));
  const both = k => [...new Set([...A[k], ...B[k]])], days = new Map(); for (const d of both('days')) { const at = d.split(':')[0]; if (!days.has(at) || dayDrops(d) > dayDrops(days.get(at))) days.set(at, d); }
  const plain = tidy({}), worn = Object.fromEntries(Object.entries(B.look).filter(([k, v]) => k !== 'off' && v !== plain.look[k])); // it comes as it was dressed when it left
  return { ...A,
    done: each('done', (a, b) => !!(a || b)), marks: each('marks', (a, b) => (a ?? 0) | (b ?? 0)), best: each('best', least),
    ...Object.fromEntries(['stickers', 'seen', 'trod', 'far', 'dug', 'finds', 'words', 'bells', 'woke'].map(k => [k, both(k)])), days: [...days.values()].sort(), made: shelve(A.made, B.made),
    tally: Object.fromEntries([...Object.entries(A.tally), ...Object.entries(B.tally)].map(([k]) => [k, Math.max(A.tally[k] ?? 0, B.tally[k] ?? 0)])),
    home: { at: { ...A.home.at, ...B.home.at }, wall: B.home.wall !== plain.home.wall ? B.home.wall : A.home.wall, floor: B.home.floor !== plain.home.floor ? B.home.floor : A.home.floor }, // what stood in both homes stands where the one that came along had it
    dress: [...B.dress, ...A.dress.filter(s => !B.dress.some(q => slot(q) === slot(s)))], look: { ...A.look, ...worn, off: B.look.off.length ? B.look.off : A.look.off }, day: late, fell: A.fell || B.fell, woken: A.woken || B.woken, sown: A.sown || B.sown, met: A.met || B.met, at: Object.keys(B.done).length ? B.at : A.at };
}
export const instead = (here, came) => ({ ...tidy(came), muted: here.muted, open: here.open });
export const rooms = s => Object.entries(s.done).reduce((n, [id, v]) => id === 'day' || id === 'mine' ? n : n + v.filter(Boolean).length, 0);
export const blank = s => !rooms(s) && !s.days.length && !s.stickers.length && !s.words.length && !s.made.length;
