// The shelf: levels one has made oneself, or been given. A drawing from “your turn” becomes a level by saying what somebody should do with it.
// They live in the same memory as everything else (save.made), so the suitcase carries them too. One of them, or all, can be given away as a link or a file.
// What a level is: js/worlds/levels.js. The rooms they are played in: js/worlds/level-rooms.js.
import { g, drift } from './game.js';
import { sound } from './sound.js';
import { PAPER, print, rope, text } from './ink.js';
import { critter } from './critter.js';
import { SHELF, key, save, keep, url } from './save.js';
import { LEVEL, WRAPPED, anything, give, levelsFile, shelve, take, weigh, welcome } from './luggage.js';
import { passFile, passLink, picker } from './handover.js';
import { today } from './day.js';
import { world } from './world.js';
import { worlds } from './worlds/index.js';
import { GOALS, POTS, change, christen, crowded, fresh, know, place, read, unfit } from './worlds/levels.js';
import { room } from './worlds/level-rooms.js';
import { ICON, el, fit } from './worlds/playground-ui.js';
import * as suitcase from './suitcase.js';

const $ = id => document.getElementById(id), UNDER = ['pg', 'maphud', 'c', 'hud', 'foot'], some = (n, one) => `${n} ${n === 1 ? one : one + 's'}`;
const OOPS = { torn: 'a piece of it is missing. copy the whole link, or use the file.', strange: 'there is no level in that.', heavy: 'that is far too heavy. levels weigh next to nothing.', newer: 'it was made by a newer game than this one. reload the page and try again.', old: 'this browser is too old for the link. the file will work.' };
const good = L => { const X = read(L); return !!GOALS[L.goal] && !unfit(L.goal, X); }, find = k => save.made.find(l => key(l) === k), pal = goal => GOALS[goal] && worlds[goal]?.pal, ground = goal => pal(goal)?.ground ?? '#ffd400'; // what somebody is asked to do may be anything a link says
const put = L => { save.made = L; keep(); };
let A = null; // while it is open

// ── playing one. A world with a single room in it. What was reached in it is lent to the engine under the name “mine”, where nobody writes it down, and comes back into the level
function alone(L) {
  const w = worlds[L.goal]; for (const [k, v] of [['done', !!(L.marks & 1)], ['marks', L.marks], ['best', L.best]]) Object.defineProperty(save[k], 'mine', { value: [v], enumerable: false, configurable: true, writable: true });
  return { id: 'mine', hash: `#mine-${key(L)}`, name: '', title: L.name, guest: true, drops: true, pal: w.pal, scale: w.scale, root: w.root, words: [], rooms: [room(L)], notes: [[GOALS[L.goal].ask, GOALS[L.goal].why]],
    backdrop(c, F, t) { drift(c, F, t, w.pal, L.goal.length); text(c, L.name, F.x + F.w / 2, F.y + F.h * .5, Math.min(F.h * .3, F.w * 1.55 / Math.max(5, L.name.length)), { color: '#15110d17', weight: 800, rot: -.04 }); }, // its name, on the ground
    won(marks) { const me = find(key(L)); if (me) { me.marks |= marks; me.best = save.best.mine[0]; keep(); } }, home: () => { g.iris(0, 0, worlds.playground.pal.ground, () => shelf({ at: key(L) })); } };
}
export function play(k) { const L = find(k); if (!L || !good(L)) return false; const w = alone(L); if (A) { url(w.hash, true); close(false); $('c').focus({ preventScroll: true }); } g.veil = null; g.iris(0, 0, w.pal.ground, () => g.go(world, w, 0, { hello: false })); return true; }
// #mine: the shelf. #mine-abcd1-…: one of the levels on it, by its key. If it is not there any more, the shelf.
export function route(which) { g.veil = null; const L = which && find(which); if (L && good(L)) { close(false); return void g.go(world, alone(L), 0, { hello: false }); } if (!A) shelf(); }

// ── a level, small
export function picture(cv, L) {
  const c = fit(cv), X = read(L), W = cv.width, H = cv.height; if (!X || !W) return; const m = Math.min(W, H) * .14, P = place(X.dots, { x: 0, y: 0, w: W - 2 * m, h: H - 2 * m }), r = Math.min(H * .085, Math.max(H * .03, crowded(P) * .34)), hues = pal(L.goal)?.hues ?? ['#ff4f9a', '#3f6bff', '#ffd400', '#00b8a9', '#ff7a1f'];
  X.edges.forEach(([a, b], i) => { const p = P[a], q = P[b]; rope(c, [p, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, q], { color: PAPER, w: r * .42, edge: Math.max(1.5, r * .16), seed: i });
    if (X.dir[i]) { const t = Math.atan2(q.y - p.y, q.x - p.x), x = q.x - Math.cos(t) * r * 1.1, y = q.y - Math.sin(t) * r * 1.1, k = r * 1.1; print(c, new Path2D(`M${x} ${y}L${x - Math.cos(t - .5) * k} ${y - Math.sin(t - .5) * k}L${x - Math.cos(t + .5) * k} ${y - Math.sin(t + .5) * k}Z`), { fill: PAPER, lw: r * .16, off: 0 }); } });
  P.forEach((p, i) => critter(c, { ...p, r, color: hues[X.dots[i].seed % hues.length], seed: X.dots[i].seed || 1, mood: 'calm' }, i));
}

// ── the page itself
const press = (txt, fn, o = {}) => el('button', { type: 'button', onclick: e => { sound.unlock(); sound.tick(); fn(e.currentTarget); }, ...o }, txt), sign = (icon, label, fn) => press('', fn, { class: 'b', 'aria-label': label, title: label, html: ICON[icon] });
function open(cls, title, kids) { // the same sheet for the shelf and for making one. A null among the kids: here is where things are said. Otherwise at the bottom of the screen
  const box = $('made'), first = !A, back = sign('shut', 'Back to the drawing', () => close()); back.classList.add('close');
  if (first) { A = { was: UNDER.map(id => $(id)?.inert), from: document.activeElement }; worlds.playground.scene.pause?.(); sound.whoosh(.3); g.ghost(null); } for (const id of UNDER) if ($(id)) $(id).inert = true;
  const note = A.note = el('div', { class: 'note', role: 'status' }); box.className = cls; box.setAttribute('aria-label', title); box.replaceChildren(back, el('div', { class: 'in' }, el('h1', {}, title), ...kids.map(k => k ?? note)), ...kids.includes(null) ? [] : [note]); box.hidden = false; box.scrollTop = 0; back.focus({ preventScroll: true }); draw(); return A;
}
export const isOpen = () => !!A;
export function close(focus = true) {
  if (!A) return; const { was, from } = A; A = null; $('made').hidden = true; $('made').replaceChildren(); UNDER.forEach((id, i) => { if ($(id)) $(id).inert = !!was[i]; });
  if (focus) { sound.whoosh(.2); url('#playground'); (from?.isConnected && from !== document.body ? from : $('c')).focus({ preventScroll: true }); }
}
const said = (str, ...kids) => { const n = A?.note; if (!n) return; n.replaceChildren(el('p', {}, str), ...kids); n.classList.remove('in'); void n.offsetWidth; n.classList.add('in'); }, hush = () => A?.note.replaceChildren();
const draw = () => { const M = new Map(A && save.made.map(l => [key(l), l])); if (A) for (const cv of $('made').querySelectorAll('canvas[data-id]')) { const L = cv.dataset.id === 'draft' ? A.draft : M.get(cv.dataset.id); if (L) picture(cv, L); } for (const cv of A ? $('made').querySelectorAll('canvas[data-goal]') : []) { const c = fit(cv), k = cv.width / 190; c.scale(k, k); try { worlds[cv.dataset.goal].face(c, 1.3); } catch { /* shy */ } } };
addEventListener('resize', () => A && requestAnimationFrame(draw));

const page = () => { if (g.scene !== worlds.playground.scene) g.open('playground'); }; // the shelf stands in front of the paper
// at: the level to look at first. news: levels that have just arrived. Both by their key: two on the shelf may come from the same one, and have its id.
// A memory may bring any number of them, and each one is a picture. So only MANY stand in the light, and the rest wait behind them.
export const MANY = 200;
export function shelf({ at, news = [], say = '' } = {}) {
  page(); const all = save.made, full = all.length > 0, theirs = all.filter(l => l.came).length, lit = new Set([...new Set([...all.filter(l => key(l) === at || news.includes(key(l))), ...all])].slice(0, MANY)), L = all.filter(l => lit.has(l));
  const card = l => {
    const ok = good(l), k = key(l), solved = l.marks & 1, seen = `${GOALS[l.goal]?.name ?? 'something new'}${!solved ? '. not solved yet' : l.best != null ? `. your best: ${l.best} ${l.best === 1 ? 'touch' : 'touches'}` : '. solved'}`;
    return el('article', { 'data-id': k, class: [isNew(l) && 'new', solved && 'solved'].filter(Boolean).join(' '), style: `--w: ${ground(l.goal)}` },
      ok ? press('', () => play(k), { class: 'play', 'aria-label': `Play ${l.name || 'this level'}` }) : el('div', { class: 'play' }), el('h2', {}, l.name || 'no name'), el('p', {}, ok ? seen : 'made by a newer game. reload the page.'),
      el('div', { class: 'tools' }, ...ok ? [sign('pencil', `Change ${l.name}`, () => alter(k)), sign('share', `Give ${l.name} away`, () => pass([l], 'copied. whoever opens it can play it.'))] : [], sign('bin', `Throw ${l.name} away`, () => bin(k)))); };
  const isNew = l => news.includes(key(l)), cards = [...L.filter(isNew), null, ...L.filter(l => !isNew(l))].map(l => { if (!l) return press('draw a new one', () => { close(); worlds.playground.scene.wipe(); }, { class: 'more', html: ICON.more }); const c = card(l); c.querySelector('.play').append(el('canvas', { 'data-id': key(l), 'aria-hidden': 'true' })); return c; });
  const field = el('input', { type: 'text', placeholder: 'paste a link here', 'aria-label': 'Paste a link to a level', autocomplete: 'off', spellcheck: 'false', oninput: () => { if (field.value.trim().length > 6) bring(field.value); } }), file = picker(async f => { try { weigh(f.size, WRAPPED); bring(await f.text()); } catch (e) { oops(e); } });
  open('shelf', news.length ? news.length > 1 ? 'somebody sent you levels.' : 'somebody sent you a level.' : 'your levels.', [
    el('p', {}, full ? `${some(all.length, 'level')}${theirs ? `, ${theirs === all.length ? '' : theirs + ' '}from somebody else` : ''}.${all.length > MANY ? ` ${MANY} of them fit here. throw one away, and the next one comes up.` : ''}` : 'nothing here yet. draw something, and say what somebody should do with it.'),
    el('div', { class: 'all' }, ...cards),
    el('div', { class: 'low' }, el('p', {}, 'did somebody give you one?'), el('div', { class: 'row' }, field, press('open a file', () => file.click()), file), ...full ? [el('p', {}, 'keep them somewhere, or give them all away.'), el('div', { class: 'row' }, press('copy a link to all', () => pass(save.made, 'copied. it holds all of them.')), press('save a file', () => { let text; try { text = levelsFile(save.made, today()); } catch { return loads(); } passFile(text, `levels-${today()}.json`); said('saved. open it here again, or anywhere else.'); }))] : [])]);
  url('#mine'); if (say) said(say); const first = $('made').querySelector(`[data-id="${CSS.escape(at ?? news[0] ?? '')}"]`); if (first) { if (!news.length) first.scrollIntoView({ block: 'center' }); first.querySelector('button')?.focus({ preventScroll: true }); }
}
const loads = () => { sound.no(); said('that is too much for one trip. give them away one by one.'); };
async function pass(L, copied) { if (!A) return; const me = A; let link; try { link = await give(L); } catch { return me === A && loads(); } const how = await passLink(location.href.split('#')[0] + LEVEL + link, $('made').querySelector('.low')); if (me === A && how) said({ shared: 'off it goes.', copied, shown: 'copy this. whoever opens it can play.' }[how]); }
function bin(k) { const n = save.made.findIndex(l => key(l) === k), L = save.made[n]; if (!L) return; put(save.made.filter(l => l !== L)); sound.whoosh(.3); const to = save.made[Math.min(n, save.made.length - 1)]; shelf({ at: to && key(to) }); said('gone.', press('put it back', () => { const M = save.made.filter(l => key(l) !== k); M.splice(n, 0, L); put(M); shelf({ at: k }); })); }
function alter(k) { const L = find(k), D = L && read({ ...L, goal: 'walk' }); if (!D) return; close(); worlds.playground.scene.bring(L.code, k); g.say('change it. then make it a level again.'); }

// ── bringing some in: a link, a file, something pasted or dropped
const oops = e => { sound.no(); if (!A) shelf(); said(OOPS[e.why] ?? OOPS.strange); };
export function arrived(L) {
  const come = welcome(save.made, L.filter(l => !GOALS[l.goal] || good(l))), free = Math.max(0, SHELF - save.made.length), news = come.slice(0, free); /* a question only a newer game knows is kept, too */ if (news.length) { put([...save.made, ...news]); sound.chord([0, 2, 4, 7], .06); } else sound.no();
  const here = new Set(save.made.map(key)), had = L.map(key).find(k => here.has(k)); shelf({ news: news.map(key), at: news[0] ? key(news[0]) : had, say: come.length > free ? `the shelf is full. after ${SHELF} it takes no more.` : news.length ? '' : had ? 'you have that one already.' : OOPS.strange });
}
async function bring(text) { try { const o = await anything(text); if (o.levels) arrived(o.levels); else if (o.save) { close(false); suitcase.open({ came: o.save, from: $('c') }); } } catch (e) { oops(e); } }
export async function arrive(hash) { history.replaceState(null, '', '#map'); page(); /* unfolding takes a moment, and there has to be something to see meanwhile */ try { arrived(await take(hash.slice(LEVEL.length))); } catch (e) { oops(e); } }
addEventListener('paste', e => { if (!A || $('made').className !== 'shelf' || e.target.matches?.('input')) return; const s = e.clipboardData?.getData('text'); if (s) { e.preventDefault(); bring(s); } });
addEventListener('dragover', e => { if (A && e.dataTransfer?.types.includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
addEventListener('drop', async e => { const f = A && e.dataTransfer?.files[0]; if (!f) return; e.preventDefault(); try { weigh(f.size, WRAPPED); bring(await f.text()); } catch (x) { oops(x); } });

// ── making one: what should somebody do with this drawing?
// sheet: what it is drawn on. It knows which level it became, if any (js/worlds/playground.js). If that one is not on the shelf any more, because it was thrown away or changed on another sheet, the drawing becomes a new level. Whatever else comes from the same place is another level, with a best of its own, and nobody asked to replace it.
export function make(code, sheet = {}) {
  const old = find(sheet.level), D = { name: old?.name ?? christen(save.made.map(l => l.name)), goal: old?.goal, code, pots: old?.pots }, X = goal => read({ goal, code }), all = Object.keys(GOALS), no = Object.fromEntries(all.map(k => [k, unfit(k, X(k))]));
  if (all.every(k => no[k])) { sound.no(); return g.say(no.visits); } if (no[D.goal] !== '') D.goal = null;
  const cards = all.map(k => { const b = press('', () => { if (no[k]) { sound.no(); return said(no[k]); } D.goal = k; D.pots = undefined; look(); }, { 'data-goal': k, style: `--w: ${ground(k)}`, 'aria-disabled': String(!!no[k]) }); b.append(el('canvas', { 'data-goal': k, 'aria-hidden': 'true' }), el('b', {}, GOALS[k].name), el('small', {}, no[k])); return b; });
  const pic = el('canvas', { class: 'draft', 'data-id': 'draft', 'aria-hidden': 'true' }), pots = el('div', { class: 'pots', role: 'group', 'aria-label': 'How many colours' }), name = el('input', { type: 'text', maxlength: 24, 'aria-label': 'What is it called?', autocomplete: 'off', spellcheck: 'false', oninput: () => { D.name = name.value; } }); name.value = D.name;
  const done = as => { const clean = { name: D.name.replace(/\s+/g, ' ').trim() || christen(save.made.map(l => l.name)), goal: D.goal, code, pots: D.goal === 'paint' ? D.pots : undefined }, was = as && find(as); if (!was && save.made.length >= SHELF) { sound.no(); return said(`the shelf is full. after ${SHELF} it takes no more.`); }
    const L = was ? change(was, clean) : { id: fresh(), rev: 0, best: null, marks: 0, came: false, ...clean }; put(shelve(was ? save.made.map(l => l === was ? L : l) : [...save.made, L])); /* changed into one that stands here already: then it is that one */ sheet.level = key(L); sound.win(); shelf({ at: sheet.level, say: 'there it stands. try it yourself.' }); };
  const go = [press(old ? 'put it back on the shelf' : 'put it on the shelf', () => done(old && key(old)), { class: 'yes' }), ...old ? [press('make it another one', () => done(null))] : []];
  const look = () => { // what somebody gets to do, and whether it can be done at all
    const K = D.goal && know(D.goal, X(D.goal), D.pots); if (K?.pots) D.pots = K.pots; cards.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.goal === D.goal))); pots.hidden = D.goal !== 'paint'; go.forEach(b => { b.disabled = !K || K.truth === null; });
    pots.replaceChildren(sign('less', 'One colour fewer', () => { D.pots = Math.max(2, D.pots - 1); look(); }), el('b', {}, D.pots ? some(D.pots, 'colour') : ''), sign('more', 'One more colour', () => { D.pots = Math.min(POTS, D.pots + 1); look(); })); A.draft = { ...D, goal: D.goal ?? '' }; draw();
    if (!K) hush(); else said(K.truth ? `${GOALS[D.goal].ask} it can be done.` : K.truth === false ? `${GOALS[D.goal].ask} it cannot be done, so the bell is the right answer.` : 'nobody here can tell whether that works. a few lines less, maybe.'); };
  open('make', 'what should somebody do with it?', [pic, el('div', { class: 'goals' }, ...cards), pots, null, el('div', { class: 'row name' }, el('label', {}, el('span', {}, 'it is called '), name), sign('shake', 'Another name', () => { D.name = name.value = christen([D.name, ...save.made.map(l => l.name)]); })), el('div', { class: 'row go' }, ...go)]); look();
}

// While it is open nobody else hears the keys.
addEventListener('keydown', e => {
  if (!A) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); return close(); }
  if (e.key === 'Tab') { const L = [...$('made').querySelectorAll('button:not(:disabled), input:not([hidden])')].filter(b => b.offsetParent), out = e.shiftKey ? L[0] : L[L.length - 1]; if (document.activeElement === out || !$('made').contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? L[L.length - 1] : L[0]).focus(); } }
}, true);
