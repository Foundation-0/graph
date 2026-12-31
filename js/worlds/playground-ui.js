// Everything on the playground that is not paper: buttons, the portrait's twelve faces, the specimen shelf.
import { TAU, clamp, lerp } from '../util.js';
import { INK, PAPER, blob, eye, print, rope, text } from '../ink.js';
import { hero } from '../critter.js';

export const HUES = ['#ff4f9a', '#3f6bff', '#ffd400', '#00b8a9', '#ff7a1f'];
export const PAINT = ['#ff4f9a', '#3f6bff', '#ffd400', '#00b8a9', '#ff7a1f', '#9a5cf0', '#86d63f', '#ffb0a3', '#8fc0ff', '#b98a5a'];
const svg = d => `<svg viewBox="0 0 40 40" aria-hidden="true">${d}</svg>`;
export const ICON = {
  pencil: svg('<path d="M7 33l3-10L27 6l7 7-17 17ZM22 11l7 7M10 23l7 7"/>'),
  hand: svg('<path d="M12 24V11a2.6 2.6 0 0 1 5 0v8M17 18V7.500a2.600 2.600 0 0 1 5 0V18M22 18V9.500a2.600 2.600 0 0 1 5 0V20M27 19v-4a2.500 2.500 0 0 1 5 0v10c0 7-4 10-10 10-7 0-9-4-14-11-2-4 2-6 4-3l2 3"/>'),
  scissors: svg('<path d="M14 25 31 6M26 25 9 6"/><path d="M5.500 29.500a4.700 4.700 0 1 0 9.400 0a4.700 4.700 0 1 0-9.400 0M25 29.500a4.700 4.700 0 1 0 9.400 0a4.700 4.700 0 1 0-9.400 0"/>'),
  sing: svg('<path d="M14 29V9l17-4v20"/><path d="M14 15l17-4"/><circle cx="10" cy="29" r="5"/><circle cx="27" cy="25" r="5"/>'),
  shake: svg('<path d="M13 13 27 11 29 26 15 28Z"/><path d="M8 9Q4 14 7 19M4 6Q-1 14 4 23M33 20q4 4 1 10M37 17q5 7 0 16"/><circle cx="18" cy="17" r="2"/><circle cx="24" cy="22" r="2"/>'),
  shelf: svg('<path d="M4 34h32M4 20h32M9 20v-8h7v8M22 20l4-10 5 10M8 34l3-8h6l2 8M25 34v-7h8v7"/>'),
  undo: svg('<path d="M14 7 6 15l8 8M7 15h16a9 9 0 0 1 0 18H13"/>'),
  redo: svg('<path d="M26 7l8 8-8 8M33 15H17a9 9 0 0 0 0 18h10"/>'),
  clear: svg('<path d="M9 5h15l8 8v22H9ZM24 5v8h8"/>'),
  share: svg('<path d="M4 19 36 5 26 34 18 23ZM18 23 36 5M18 23v11l4-6"/>'),
  flag: svg('<path d="M10 36V5M10 7c8-5 12 4 21 0v14c-9 4-13-5-21 0"/>'), bin: svg('<path d="M7 12h26M15 12V7h10v5M11 12l2 22h14l2-22M18 18v10M23 18v10"/>'),
  snail: svg('<path d="M4 31h27c5 0 4-9 4-13M35 18l-3-6M35 18l3-6M8 31c-5-10 2-19 10-18 8 0 11 9 6 14-5 4-12 0-10-5 2-4 7-2 6 1"/>'),
  hare: svg('<path d="M23 16 15 3c-4 1-2 9 4 14M26 16 24 3c4-1 6 8 5 14M19 17c-9 0-15 6-14 15h20c9-1 12-6 10-11-2-3-5-4-8-4"/><circle cx="28" cy="22" r="1.800"/>'),
  less: svg('<path d="M9 20h22"/>'), more: svg('<path d="M9 20h22M20 9v22"/>'), shut: svg('<path d="M10 10l20 20M30 10 10 30"/>'),
};
export const CSS = `
#pg { position: fixed; inset: 0; pointer-events: none; z-index: 4; }
#pg button, #pg input { pointer-events: auto; font: inherit; color: inherit; touch-action: manipulation; }
#pg .b { position: relative; }
#pg .b[aria-pressed=true], #pg .b[aria-expanded=true] { background: var(--hot); transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
#pg .b:disabled { opacity: .32; cursor: default; box-shadow: none; transform: none; }
#pg-top { position: absolute; top: 10px; right: 72px; display: flex; gap: 8px; }
#pg-make { position: absolute; top: 10px; left: 72px; display: flex; gap: 8px; }
#pg-make button { display: flex; align-items: center; gap: 6px; height: 48px; padding: 0 16px 2px 10px; border: 3px solid var(--ink); border-radius: 24px 20px 26px 18px / 20px 26px 18px 24px; background: var(--paper); box-shadow: 3px 3px 0 var(--ink); font-size: 18px; font-weight: 700; white-space: nowrap; cursor: pointer; transition: transform .12s; }
#pg-make button:first-child { background: var(--hot); } #pg-make button:hover { transform: rotate(-1.5deg) scale(1.03); } #pg-make button:active { transform: translate(3px, 3px); box-shadow: 0 0 0 var(--ink); }
#pg-make svg { width: 27px; height: 27px; fill: none; stroke: var(--ink); stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round; }
#pg-tools { position: absolute; left: 12px; top: 50%; transform: translateY(-54%); display: flex; flex-direction: column; gap: 9px; }
#pg-tools .gap { height: 9px; }
#pg-tools .b { width: 54px; height: 54px; }
#pg-face { position: absolute; left: 0; right: 0; bottom: 8px; display: flex; justify-content: center; gap: 4px; }
#pg-face button { flex: 0 1 78px; aspect-ratio: 1; min-width: 44px; padding: 0; border: 0; background: none; cursor: pointer; transition: transform .14s; border-radius: 40%; }
#pg-face canvas { width: 100%; height: 100%; display: block; pointer-events: none; }
#pg-face button:hover { transform: translateY(-6px) rotate(-3deg); }
#pg-face button:active { transform: scale(.9); }
#pg-face button[aria-pressed=true] { transform: translateY(-9px) scale(1.08); }
#pg-face .pop { animation: pg-pop .5s cubic-bezier(.2, 1.9, .5, 1); }
@keyframes pg-pop { from { transform: scale(.55) rotate(-14deg); } }
#pg-song { position: absolute; top: 9px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 6px; padding: 0 8px; height: 50px; background: var(--hot); border: 3px solid var(--ink); border-radius: 26px 20px 28px 18px; box-shadow: 3px 3px 0 var(--ink); pointer-events: auto; }
#pg-song svg { fill: none; stroke: var(--ink); stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round; } #pg-song svg circle { fill: var(--ink); stroke: none; }
#pg-song > svg { width: 30px; height: 30px; flex: none; }
#pg-song button { width: 44px; height: 44px; border: 0; background: none; padding: 10px; cursor: pointer; }
#pg-song canvas { width: 48px; height: 44px; margin: 0 -7px; }
#pg-song input { -webkit-appearance: none; appearance: none; width: 128px; height: 44px; background: none; margin: 0; cursor: pointer; }
#pg-song input::-webkit-slider-runnable-track { height: 5px; background: var(--ink); border-radius: 3px; } #pg-song input::-moz-range-track { height: 5px; background: var(--ink); border-radius: 3px; }
#pg-song input::-webkit-slider-thumb { -webkit-appearance: none; width: 26px; height: 26px; margin-top: -11px; border: 3px solid var(--ink); background: #ff4f9a; border-radius: 46% 54% 50% 50%; } #pg-song input::-moz-range-thumb { width: 20px; height: 20px; border: 3px solid var(--ink); background: #ff4f9a; border-radius: 50%; }
#pg button:focus-visible, #pg input:focus-visible { outline: 4px dashed var(--ink); outline-offset: 3px; }
#pg-link input:focus-visible { outline: none !important; }
#pg-drawer { position: absolute; left: 82px; top: 50%; transform: translateY(-54%); width: 484px; padding: 12px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #ffb0a3; border: 3.5px solid var(--ink); border-radius: 30px 22px 34px 20px / 22px 32px 20px 30px; box-shadow: 6px 6px 0 var(--ink); pointer-events: auto; animation: pg-slide .32s cubic-bezier(.2, 1.4, .5, 1); }
@keyframes pg-slide { from { transform: translateY(-54%) translateX(-60px) scale(.85); opacity: 0; } }
#pg-drawer button { padding: 0 0 5px; border: 3px solid var(--ink); background: var(--paper); border-radius: 20px 15px 22px 14px / 15px 22px 14px 20px; cursor: grab; font-size: 14px; line-height: 1; touch-action: none; min-width: 0; }
#pg-drawer button:nth-child(3n) { transform: rotate(1.3deg); } #pg-drawer button:nth-child(4n+1) { transform: rotate(-1.4deg); }
#pg-drawer button:hover { background: var(--hot); transform: rotate(-2deg) scale(1.05); }
#pg-drawer canvas { display: block; width: 100%; aspect-ratio: 1.25; pointer-events: none; }
#pg-carry { position: fixed; width: 150px; height: 120px; margin: -60px 0 0 -75px; pointer-events: none; }
#pg-link { position: absolute; top: 66px; right: 12px; left: 12px; margin-left: auto; max-width: 420px; display: flex; gap: 8px; align-items: center; padding: 8px 8px 8px 14px; background: var(--hot); border: 3px solid var(--ink); border-radius: 22px 18px 26px 16px; box-shadow: 4px 4px 0 var(--ink); pointer-events: auto; }
#pg-link input { flex: 1; min-width: 0; height: 44px; border: 3px solid var(--ink); border-radius: 12px; background: var(--paper); padding: 0 10px; font-size: 16px; -webkit-user-select: text; user-select: text; }
#foot.pg { bottom: var(--pg-foot, 100px); min-height: 0; padding: 0 12px; z-index: 5; }
@media (max-width: 640px) and (min-height: 501px) {
  #pg-top { top: 8px; right: 60px; gap: 6px; } #pg-make { top: 60px; left: 8px; right: 8px; justify-content: center; } #pg-make button { height: 44px; padding: 0 clamp(8px, 4vw - 5px, 16px) 2px 8px; gap: 5px; font-size: clamp(15.5px, 4.4vw, 17px); }
  #pg-tools { left: 0; right: 0; top: auto; bottom: max(8px, env(safe-area-inset-bottom)); transform: none; flex-direction: row; justify-content: center; gap: 8px; } #pg-tools .b { width: 48px; height: 48px; } #pg-tools .gap { width: 4px; height: 0; }
  #pg-face { bottom: calc(max(8px, env(safe-area-inset-bottom)) + 56px); display: grid; grid-template-columns: repeat(6, minmax(44px, 58px)); gap: 0 clamp(0px, 1vw - .5px, 4px); }
  #pg-song { top: 59px; } #pg-song input { width: 116px; }
  #pg-drawer { left: 8px; right: 8px; width: auto; top: auto; bottom: 66px; transform: none; gap: 7px; padding: 10px; animation-name: pg-up; } #pg-drawer button { font-size: 11.5px; padding-bottom: 5px; letter-spacing: -.2px; }
}
@media (max-width: 350px) { #pg-make svg { display: none; } }
@keyframes pg-up { from { transform: translateY(80px) scale(.9); opacity: 0; } }
@media (max-height: 500px) { #pg-top { top: 5px; } #pg-tools { transform: none; top: 56px; flex-flow: column wrap; height: calc(100vh - 60px); gap: 5px 5px; } #pg-tools .gap { display: none; } #pg-tools .b { width: 44px; height: 44px; } #pg-face { bottom: 3px; left: 62px; right: 4px; gap: 0; } #pg-face button { flex: 0 1 50px; min-width: 44px; } #pg-song { top: 4px; } #pg-drawer { grid-template-columns: repeat(8, 1fr); width: auto; right: 12px; left: 64px; padding: 8px; gap: 5px; } #pg-drawer button { font-size: 9px; } }
@media (max-width: 380px) { #pg-drawer button { font-size: 9px; overflow: hidden; } #pg-tools { gap: 4px !important; } #pg-tools .b { width: 44px; height: 44px; } #pg-tools .gap { width: 0 !important; } }
@media (max-height: 353px) { #pg-face { left: 110px; } #pg-drawer { left: 112px; } }
@media (max-width: 1000px) and (min-width: 641px) { #pg-face { padding: 0 8px; } }
`;

// ── the portrait: twelve little faces that say what the graph is ──────────
export const fmt = x => x < 10000 ? String(x) : x < 1e6 ? Math.floor(x / 1000) + 'k' : x < 1e9 ? Math.floor(x / 1e6) + 'M' : null; // null: more than anyone wants to read
const OFF = '#f1eadb', num = (c, x, y = 14, size = 44, color = INK) => { const s = fmt(x); if (s === null) { text(c, '10', -7, y, size * .74, { weight: 800, color }); text(c, Math.floor(Math.log10(x)), 21, y - 15, size * .46, { weight: 800, color }); } else text(c, s, 0, y, s.length > 2 ? size * (s.length > 3 ? .62 : .76) : size, { weight: 800, color }); };
const body = (c, fill, seed, shape = 'blob') => print(c, blob(0, 0, 42, { shape, seed, n: 26 }), { fill, lw: 4, off: 3 });
const dot = (c, x, y, r, fill, lw = 3) => print(c, blob(x, y, r, { n: 10, seed: Math.round(x + y * 3) }), { fill, lw, off: 1 });
const eyes = (c, y, r, t, gap = 13, lid) => { const l = { x: Math.sin(t * .7), y: Math.cos(t * .9) * .5 }, b = lid ?? ((t + gap) % 4.1 < .14 ? 1 : 0); eye(c, -gap, y, r, l, b); eye(c, gap, y, r * .8, l, b); };
// s: what is known, see state() in playground.js
export const FACES = {
  dots(c, s, t) { body(c, HUES[0], 3, 'dot'); eyes(c, -17, 9.5, t); num(c, s.x, 15, 42); },
  lines(c, s, t) { const q = Math.sin(t * 5) * 5, P = [{ x: -35, y: -17 }, { x: 0, y: -2 + q }, { x: 35, y: -17 }]; rope(c, P, { color: HUES[2], w: 7, edge: 3.5 }); dot(c, -35, -18, 11, HUES[1]); dot(c, 35, -18, 11, HUES[4]); text(c, fmt(s.x), 0, 25, 38, { weight: 800 }); },
  clumps(c, s, t) { const k = Math.min(5, s.x), one = k < 2; body(c, one ? '#b9ecff' : '#d9f5ff', 5, 'cloud'); if (one) { eyes(c, -14, 10, t); num(c, s.x, 17, 36); return; } for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * (k > 3 ? 15 : 20); dot(c, x, -15 + Math.sin(t * 3 + i * 2) * 3, k > 3 ? 7 : 9.5, HUES[i % 5]); } num(c, s.x, 17, 36); },
  tree(c, s, t) { const lit = s.kind === 'tree' || s.kind === 'forest'; body(c, lit ? '#a4e85c' : s.kind === 'loop' ? '#ffd9b8' : OFF, 7, lit ? 'cloud' : 'blob'); const w = Math.sin(t * 1.8) * 3;
    if (lit) { const P = [[0, -26], [-15, -3], [15, -3], [-24 + w, 20], [-6 + w, 20], [16 + w, 20]], E = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]]; c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); for (const [a, b] of E) { c.moveTo(...P[a]); c.lineTo(...P[b]); } c.stroke(); P.forEach(([x, y], i) => dot(c, x, y, i ? 6.5 : 8, PAPER)); }
    else { const k = 5, a0 = t * .6; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.stroke(); for (let i = 0; i < k; i++) dot(c, Math.cos(a0 + i * TAU / k) * 21, Math.sin(a0 + i * TAU / k) * 21, 7, i ? PAPER : '#ff5136'); } },
  stroke(c, s, t) { body(c, s.yes ? '#7be0d6' : OFF, 11, 'egg'); const shoe = (x, y, r, f) => { c.save(); c.translate(x, y); c.rotate(r); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, -6); c.lineTo(-6, -20); c.stroke(); print(c, new Path2D('M-13 8V-5Q-6 -9 0 -3Q12 -3 15 8Z'), { fill: f, lw: 3.6, off: 0 }); c.restore(); };
    if (s.yes) { const a = t * 6; shoe(-13, 14 - Math.max(0, Math.sin(a)) * 13, Math.sin(a) * .3, '#ff5136'); shoe(15, 14 - Math.max(0, -Math.sin(a)) * 13, -Math.sin(a) * .3, '#ff5136'); } else { shoe(-17, 17, 0, '#d9cfbb'); if (s.x > 2) { dot(c, 13, -4, 21, '#ff5136', 3.6); text(c, s.x, 13, -2, s.x > 99 ? 18 : 28, { color: '#fff', weight: 800 }); } else shoe(14, 15, 2.6, '#d9cfbb'); } },
  camps(c, s, t) { const P = blob(0, 0, 42, { seed: 6, n: 26 }); if (s.yes) { c.save(); c.translate(3, 3); c.clip(P); c.fillStyle = HUES[0]; c.fillRect(-60, -60, 120, 120); c.fillStyle = HUES[1]; c.fillRect(0, -60, 60, 120); c.fillStyle = PAPER; c.beginPath(); for (let i = 0; i <= 10; i++) c.lineTo(-6 + Math.sin(i + t * 3) * 3, -50 + i * 10); for (let i = 10; i >= 0; i--) c.lineTo(6 + Math.sin(i + t * 3) * 3, -50 + i * 10); c.fill(); c.restore(); print(c, P, { lw: 4 }); eye(c, -23, -4, 9, { x: 1, y: 0 }); eye(c, 23, -4, 9, { x: -1, y: 0 }); }
    else { print(c, P, { fill: OFF, lw: 4 }); c.strokeStyle = INK; c.lineWidth = 4.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -20); c.lineTo(22, 17); c.lineTo(-22, 17); c.closePath(); c.stroke(); dot(c, -22, 17, 11, HUES[0]); dot(c, 22, 17, 11, HUES[1]); const q = Math.sin(t * 5) > 0; dot(c, Math.sin(t * 22) * 1.5, -20, 12, q ? HUES[0] : HUES[1]); } },
  colours(c, s, t) { const k = Math.min(PAINT.length, s.x), R = 31; body(c, PAPER, 9, 'egg'); for (let i = 0; i < k; i++) { const a = -TAU / 4 + (i + .5 * (k === 1)) * TAU / k + Math.sin(t * .8) * .2; dot(c, Math.cos(a) * R, Math.sin(a) * R, k > 6 ? 8 : 10.5, PAINT[i]); } num(c, s.x, 1, 36); if (!s.sure) text(c, '?', 34, -32, 26, { weight: 800, color: '#ff5136' }); },
  flat(c, s, t) { if (s.yes) { c.save(); c.translate(0, 10); print(c, blob(0, 6, 44, { sy: .5, seed: 2, n: 26 }), { fill: '#e8a35c', lw: 4, off: 2 }); print(c, blob(0, -2, 42, { sy: .46, seed: 3, n: 26 }), { fill: '#ffdf8a', lw: 4, off: 0 }); c.restore(); c.save(); c.translate(0, 3); c.scale(1, .8); eyes(c, 0, 9, t, 12); c.restore(); const y = -28 + Math.sin(t * 2) * 2; print(c, new Path2D(`M-10 ${y}L6 ${y - 5}L13 ${y + 3}L-3 ${y + 9}Z`), { fill: '#fff3a0', lw: 3, off: 1 }); }
    else { body(c, OFF, 4, 'cloud'); const P = (a, b) => rope(c, a, { color: b, w: 6, edge: 3, amp: 1.6 }); P([{ x: -25, y: -20 }, { x: 0, y: 4 }, { x: 25, y: 22 }], HUES[4]); P([{ x: 26, y: -21 }, { x: 0, y: -2 }, { x: -25, y: 22 }], HUES[2]); const r = 11 + Math.sin(t * 6) * 2; c.strokeStyle = '#ff5136'; c.lineWidth = 4.5; c.beginPath(); c.arc(0, 1, r + 3, 0, TAU); c.stroke(); } },
  far(c, s, t) { body(c, s.x === Infinity ? OFF : '#9fc0ff', 12, 'dot'); c.save(); c.clip(blob(0, 0, 40, { seed: 12 })); c.lineWidth = 3.4; for (let i = 0; i < 3; i++) { const r = ((t * 14 + i * 16) % 48); c.strokeStyle = s.x === Infinity ? '#d9cfbb' : '#fff'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } c.restore(); if (s.x === Infinity) { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, k = 1 + Math.sin(a) ** 2; c.lineTo(24 * Math.cos(a) / k, 24 * Math.sin(a) * Math.cos(a) / k * 1.5); } c.stroke(); } else num(c, s.x, 2, 42); },
  rooms(c, s, t) { const yes = s.x !== null, H = new Path2D('M-33 38V-8L0 -40L33 -8V38Z'); print(c, H, { fill: yes ? '#ffb0a3' : OFF, lw: 4.500, off: 3 }); if (yes) num(c, s.x, 12, 38); else { eyes(c, 0, 9, t, 13, 1); text(c, 'z', 17 + Math.sin(t * 2) * 2, 20, 20, { weight: 800 }); } },
  visit(c, s, t) { const lit = s.kind === 'loop' || s.kind === 'path'; body(c, lit ? (s.kind === 'loop' ? '#ff9ec4' : '#ffd0e2') : OFF, 10, 'flower'); const k = 6, P = Array.from({ length: k }, (_, i) => { const a = -TAU / 4 + i * TAU / k; return [Math.cos(a) * 25, Math.sin(a) * 25]; }), n = s.kind === 'loop' ? 6 : s.kind === 'path' ? 5 : 4; c.strokeStyle = INK; c.lineWidth = 4.5; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(...P[i % k]); c.stroke(); P.forEach(([x, y], i) => dot(c, x, y, 6, i > n && !lit ? '#ff5136' : PAPER, 2.6));
    if (s.kind === 'unsure') { text(c, '?', 0, 2, 36, { weight: 800 }); return; } if (!lit) return; let q = (t * 2) % (s.kind === 'loop' ? n : n * 2); let f = 1; if (q > n) { q = n * 2 - q; f = -1; } const i = Math.min(n - 1, Math.floor(q)), a = P[i], b = P[(i + 1) % k]; hero(c, lerp(a[0], b[0], q - i), lerp(a[1], b[1], q - i) - 11, 9, t, { walking: true, step: t * 11, face: (b[0] >= a[0] ? 1 : -1) * f }); },
  twins(c, s, t) { const yes = s.x > 1, b = Math.sin(t * 2) * 2; for (const k of [-1, 1]) { c.save(); c.scale(k, 1); print(c, new Path2D(`M4 -34Q${40 + b} -38 40 -6Q${38 - b} 18 4 14Z`), { fill: yes ? (k < 0 ? '#c8a8ff' : '#c8a8ff') : k < 0 ? OFF : '#ffd9b8', lw: 4, off: 0 }); eye(c, 18, -12, yes || k < 0 ? 8 : 5, { x: Math.sin(t), y: 0 }); c.restore(); } if (!yes) print(c, new Path2D('M12 -36L20 -50L27 -35Z'), { fill: HUES[2], lw: 3.5, off: 0 }); c.save(); c.translate(0, 31); c.scale(.9, .9); s.x > 1 || s.sure ? num(c, s.x, 0, 34) : text(c, '?', 0, 0, 34, { weight: 800 }); c.restore(); },
  think(c, s, t) { body(c, OFF, 8, 'dot'); for (let i = 0; i < 3; i++) { c.fillStyle = INK; c.beginPath(); c.arc((i - 1) * 17, Math.sin(t * 7 - i) * 6, 5.5, 0, TAU); c.fill(); } },
};
export const ORDER = ['dots', 'lines', 'clumps', 'far', 'tree', 'stroke', 'visit', 'camps', 'colours', 'flat', 'rooms', 'twins'];

// ── drawings of drawings, for the shelf
export function mini(c, g, w, h, seed, t, k = 1) {
  const s = Math.min(w, h * 1.15) * .37, q = Math.min(1.3, w / h), P = g.pos.map(([x, y], i) => ({ x: x * s * q + Math.sin(t * 2 + i * 1.7) * 1.1, y: y * s * .96 + Math.cos(t * 1.7 + i * 2.1) * 1.1 })), r = clamp(26 / Math.sqrt(g.n + 2), 2.4, 7.5) * k;
  c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = g.edges.length > 50 ? 1 : 2; c.beginPath(); for (const [a, b] of g.edges) { c.moveTo(P[a].x, P[a].y); c.lineTo(P[b].x, P[b].y); } c.stroke();
  P.forEach((p, i) => { c.fillStyle = HUES[(i + seed) % 5]; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.lineWidth = g.n > 20 ? 1.2 : 1.8; c.stroke(); });
}
// A canvas that knows its own size.
export function fit(cv) { const d = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.translate(cv.width / 2, cv.height / 2); return c; }
export const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const k in o) k === 'html' ? e.innerHTML = o[k] : k.startsWith('on') ? e[k] = o[k] : e.setAttribute(k, o[k]); e.append(...kids); return e; };
