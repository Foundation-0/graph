// A page just large enough to play on: the real js/game.js with its real listeners, a finger, and a clock that is turned by hand.
// Import this before anything of the game.
import { any } from './nopage.js';

let focused = {}; // where the keys go: to the page, unless a test puts a finger on the tab key (`tab`)
const ears = {}, el = { getContext: () => any, setPointerCapture() {}, focus() { focused = {}; }, style: {}, width: 0, height: 0, addEventListener: (k, f) => (ears[k] ??= []).push(f) }, spoken = { textContent: '', classList: { add() {}, remove() {} }, offsetWidth: 0, offsetTop: 0 }, news = [], status = { now: '', get textContent() { return this.now; }, set textContent(s) { this.now = s; news.push(s); } }, counter = { hidden: true, append() {}, setAttribute() {} };
const win = {}, later = setTimeout; let next = [], now = 0;
globalThis.setTimeout = (...a) => later(...a).unref(); // a sticker may wait for its moment for ever. The test does not
Object.assign(globalThis, { innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, location: { hash: '' }, requestAnimationFrame: f => { next.push(f); }, cancelAnimationFrame() {}, addEventListener: (k, f) => { (win[k] ??= new Set()).add(f); }, removeEventListener: (k, f) => { win[k]?.delete(f); }, document: new Proxy({}, { get: (_, k) => k === 'getElementById' ? id => id === 'c' ? el : id === 'say' ? spoken : id === 'heard' ? status : id === 'pace' ? counter : any : k === 'hidden' ? false : any }) });
const { g, start } = await import('../js/game.js'), { world } = await import('../js/world.js');
let id = 0; const fire = (type, p, extra = {}) => { const q = g.pixel(p); for (const f of ears[type] ?? []) f({ pointerId: id, pointerType: 'touch', button: 0, clientX: q.x, clientY: q.y, preventDefault() {}, ...extra }); };
export const said = () => spoken.textContent, heard = () => status.textContent, told = () => news.splice(0); // heard: what whoever cannot see the screen is told. told: all of it since somebody last asked, also when the same thing was said twice
export const run = async (sec, enough = () => false) => { for (const end = g.t + sec; g.t < end && !enough();) { now += 1000 / 60; const L = next; next = []; for (const f of L) f(now); await new Promise(setImmediate); } }; // frame by frame, and what was waiting for a frame has its turn after it, as in a browser
export const finger = { down(p) { id++; fire('pointerdown', p); }, move: p => fire('pointermove', p), up: p => fire('pointerup', p), lost() { fire('pointercancel', { x: 0, y: 0 }); }, tap(p) { this.down(p); this.up(p); }, drag(a, b, end = 'up') { this.down(a); for (let i = 1; i <= 6; i++) this.move({ x: a.x + (b.x - a.x) * i / 6, y: a.y + (b.y - a.y) * i / 6 }); this[end](b); } };
export const key = k => { const at = focused; let mine = false; for (const f of win.keydown) f({ key: k, target: at, preventDefault() { mine = true; }, stopPropagation() {}, stopImmediatePropagation() {} }); if (!mine && (k === 'Enter' || k === ' ')) at.click?.(); }; // what nobody wants for himself is for the button that has the focus
export const tab = click => { const b = { click, closest: s => s === 'button' ? b : null }; focused = b; }; // on to a button that does this
export const listeners = k => win[k]?.size ?? 0, bubble = (type, p, more = {}) => { const q = g.pixel(p); for (const f of [...win[type] ?? []]) f({ type, pointerId: 77, pointerType: 'mouse', button: 0, buttons: type === 'pointermove' ? 1 : 0, clientX: q.x, clientY: q.y, preventDefault() {}, ...more }); }; // a pointer that began on something of the page, not on the canvas
export const size = (w, h) => { innerWidth = w; innerHeight = h; g.resize(); };
export const enter = async (w, i) => { g.go(world, w, i, { hello: false }); await run(.1); return world.level; };
start(() => { g.setPal({ ground: '#fff', ink: '#000', hues: ['#f00'] }); });
export { g, world };
