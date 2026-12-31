// Every dot is a note, every line is a string. All sound is made from arithmetic; there are no files.
import { clamp } from './util.js';

const LOUD = .46, MOST = 72; // master level; how many partials may ring at once (a note has three) before the oldest is damped
let ac, out, wet, hiss, muted = false, asked = -1e9, ringing = [];
const strings = new Map(), struck = new Map();

// The room everything rings in: a gentle squeeze so that a crowd is not louder than a soloist, and a soft echo.
function build() {
  const sr = ac.sampleRate, lim = ac.createDynamicsCompressor(), soft = ac.createBiquadFilter(); out = ac.createGain(); out.gain.value = muted ? 0 : LOUD;
  lim.threshold.value = -20; lim.knee.value = 18; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .2; soft.type = 'highshelf'; soft.frequency.value = 4200; soft.gain.value = -5;
  out.connect(soft); soft.connect(lim); lim.connect(ac.destination);
  const n = Math.floor(sr * 1.4), buf = ac.createBuffer(2, n, sr), late = Math.floor(sr * .011); // the echo gets duller as it dies, as in a room with a carpet
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let y = 0; for (let i = late; i < n; i++) { const q = i / n; y += (Math.random() * 2 - 1 - y) * (.5 - .42 * Math.sqrt(q)); d[i] = y * (1 - q) ** 3.4; } }
  const room = ac.createConvolver(); room.buffer = buf; wet = ac.createGain(); wet.gain.value = .2; wet.connect(room); room.connect(out);
  hiss = ac.createBuffer(1, sr * 2, sr); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
}
// A plucked string (Karplus-Strong): a scrap of noise goes round and round, getting smoother. A whole number of samples
// is never quite the right length, so the string is made slightly out of tune and played back at the speed that corrects it.
function string(f) {
  const sr = ac.sampleRate, N = Math.max(4, Math.round(sr / f)), len = Math.floor(sr * 1.6), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), hold = 10 ** (-3 / (f * clamp(330 / f, .75, 1.7) * 1.1)) / 2;
  const x = new Float32Array(N), cut = 1 - Math.exp(-2 * Math.PI * clamp(f * 5, 900, 3400) / sr), nail = Math.max(1, Math.round(N * .28)); let y = 0, mean = 0, peak = 0; // a soft thumb, a little way along the string
  for (let turn = 0; turn < 2; turn++) for (let k = 0; k < N; k++) { y += ((Math.imul(k + 7, 2654435761) >>> 7) % 2000 / 1000 - 1 - y) * cut; x[k] = y; }
  for (let k = 0; k < N; k++) { d[k] = x[k] - x[(k + N - nail) % N]; mean += d[k] / N; } for (let k = 0; k < N; k++) peak = Math.max(peak, Math.abs(d[k] -= mean)); for (let k = 0; k < N; k++) d[k] *= .8 / peak;
  for (let k = N; k < len; k++) d[k] = hold * (d[k - N] + (k > N ? d[k - N - 1] : 0));
  return { b, rate: (N + .5) * f / sr };
}

// Other things a note can be made of. Each gets a pitch, a loudness and a length, and spends at most three or four partials.
const VOICES = { __proto__: null, // its name comes out of a save
  box: (s, f, v, d, at) => { while (f < 620) f *= 2; s.tone(f, v * .8, d * 1.5, at, .002); s.tone(f * 3.01, v * .22, d * .6, at, .001); s.tone(f * 5.4, v * .09, d * .22, at, .001); },
  reed: (s, f, v, d, at) => { s.tone(f, v * .55, d * 1.2 + .15, at, .045, 'triangle'); s.tone(f * 2.004, v * .26, d * 1.1 + .1, at, .06); s.tone(f * 3, v * .1, d + .1, at, .07); },
  bleep: (s, f, v, d, at) => { s.tone(f, v * .3, d * .5, at, .002, 'square'); s.tone(f * 2, v * .12, d * .16, at, .002, 'square'); },
  glass: (s, f, v, d, at) => { while (f < 400) f *= 2; s.tone(f, v * .6, d * 2 + .3, at, .05); s.tone(f * 1.004, v * .5, d * 2 + .3, at, .08); s.tone(f * 2.76, v * .07, d * .9, at, .03); },
  choir: (s, f, v, d, at) => { while (f > 900) f /= 2; for (const [m, k] of [[1, .5], [1.007, .36], [.994, .36], [2.01, .16]]) s.tone(f * m, v * k, d * 1.5 + .3, at, .09, m > 2 ? 'sine' : 'triangle'); },
};

export const sound = {
  scale: [0, 2, 4, 7, 9], root: 50, // each world may change these
  voice: 'wood', // what a note is made of; the player may change this (js/looks.js)
  get muted() { return muted; },
  mute(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : LOUD, ac.currentTime, .03); },
  unlock() { // must be called from a gesture. Phones may also take the sound away later (a call, another tab), so every gesture asks again
    if (!ac) { const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!AC) return; try { ac = new AC(); build(); } catch { ac = null; return; } }
    if (ac.state !== 'running' && ac.state !== 'closed') { asked = performance.now(); ac.resume?.().catch?.(() => {}); }
  },
  rest(away) { if (ac) (away ? ac.suspend?.() : ac.resume?.())?.catch?.(() => {}); }, // the page went out of sight, or came back
  ok() { return ac && !muted && (ac.state === 'running' || performance.now() - asked < 350); }, // the very first touch should sound too: it plays as soon as the room wakes
  freq(i) { const s = this.scale, n = s.length, o = Math.floor(i / n); return 440 * 2 ** ((this.root + s[((i % n) + n) % n] + 12 * o - 69) / 12); },
  // The same note struck twice in one breath is one note.
  twice(key, t) { const was = struck.get(key); if (struck.size > 90) struck.clear(); if (was !== undefined && Math.abs(t - was) < .022) return true; struck.set(key, t); return false; },
  // One voice: up fast, down slowly. hold: stay loud for this long first.
  env(node, vol, dur, at = 0, attack = .004, hold = 0) {
    const g = ac.createGain(), now = ac.currentTime, t = now + at; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); if (hold > attack) g.gain.setValueAtTime(vol, t + hold); g.gain.exponentialRampToValueAtTime(.0004, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .02);
    node.connect(g); g.connect(out); g.connect(wet);
    if (ringing.length >= MOST) { ringing = ringing.filter(v => v.end > now); while (ringing.length >= MOST) { const p = ringing.shift().g.gain; if (p.cancelAndHoldAtTime) { p.cancelAndHoldAtTime(now); p.setTargetAtTime(0, now, .012); } } } ringing.push({ g, end: t + dur }); return g;
  },
  tone(f, vol, dur, at = 0, attack, type = 'sine') { const o = ac.createOscillator(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; this.env(o, vol, dur, at, attack); o.start(t); o.stop(t + dur + .03); },
  // A round marimba note. i walks up the scale. Low bars get more of their octave, or a phone could not say them at all.
  note(i = 0, vol = .3, at = 0, dur = .7) {
    if (!this.ok()) return; const f = this.freq(i); if (!(f > 20 && f < 9000) || this.twice(i, ac.currentTime + at)) return; const low = clamp(Math.log2(560 / f) / 2.2), v = vol * Math.min(1.1, (420 / f) ** .3), V = VOICES[this.voice]; if (V) return V(this, f, v, dur, at);
    this.tone(f, v, dur * (1.1 + .5 * low), at); if (low > .04) this.tone(f * 2, v * .55 * low, dur * .8, at); if (f < 2200) this.tone(f * 4, v * (.12 + .22 * low), dur * .26, at, .002);
  },
  // A plucked string.
  pluck(i = 0, vol = .35, at = 0) {
    if (!this.ok()) return; const f = this.freq(i), key = Math.round(12 * Math.log2(f / 440)); if (!(f > 20 && f < 9000) || this.twice('p' + i, ac.currentTime + at)) return;
    if (!strings.has(key)) { if (strings.size > 60) strings.clear(); strings.set(key, string(f)); }
    const s = ac.createBufferSource(), q = strings.get(key), dur = clamp(1.5 * (300 / f) ** .35, .7, 1.5); s.buffer = q.b; s.playbackRate.value = q.rate; this.env(s, 1.15 * vol * clamp((f / 420) ** .3, .85, 1.35), dur, at, .002); s.start(ac.currentTime + at); s.stop(ac.currentTime + at + dur + .03);
  },
  // A voice that slides through pitches, spending dur on it.
  sweep(a, b, dur = .15, vol = .2, type = 'sine', at = 0) { this.slide([a, b], dur, vol, type, at); },
  slide(F, dur, vol, type = 'sine', at = 0) { if (!this.ok()) return; const o = ac.createOscillator(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(F[0], t); F.slice(1).forEach((f, k) => o.frequency.exponentialRampToValueAtTime(Math.max(20, f), t + dur * (k + 1) / (F.length - 1))); this.env(o, vol * (type[1] === 'q' || type[1] === 'a' ? .55 : 1), dur + .06, at, .004, dur * .45); /* square and sawtooth shout */ o.start(t); o.stop(t + dur + .1); },
  pop(k = 0) { this.sweep(300 + k * 45, 860 + k * 70, .06, .2); },
  tick() { this.sweep(900, 560, .025, .12, 'triangle'); },
  boing() { this.slide([165, 440, 215, 330, 250], .36, .2, 'triangle'); },
  no() { this.sweep(270, 170, .12, .2, 'triangle'); this.sweep(225, 122, .19, .22, 'triangle', .14); },
  snip() { this.noise(.04, 3000, .22); this.noise(.05, 2200, .25, 1500, .055); this.sweep(1300, 520, .045, .1, 'triangle', .055); },
  whoosh(d = .5) { this.noise(d, 380, .34, 1500); },
  noise(dur, f, vol = .2, f2 = f, at = 0) { if (!this.ok()) return; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), t = ac.currentTime + at; s.buffer = hiss; s.loop = true; q.type = 'bandpass'; q.Q.value = .8; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + dur); s.connect(q); this.env(q, vol, dur, at, dur * .2); s.start(t, Math.random()); s.stop(t + dur + .03); },
  // Where home, the third and the fifth are in this world's scale.
  home() { const s = this.scale, at = (...k) => Math.max(0, s.findIndex(x => k.includes(x))); return [0, at(4, 3), at(7)]; },
  // The bell says "nope" in the key of the room.
  bell(at = 0) { if (!this.ok()) return; let f = this.freq(0); while (f < 300) f *= 2; const third = this.scale.includes(4) ? 1.26 : 1.19; for (const [m, v, d] of [[.5, .15, 2.6], [1, .17, 2.2], [1.0035, .13, 2.2], [third, .06, 1.5], [2, .14, 1.5], [3.01, .06, .9], [4.2, .05, .5], [6.7, .02, .2]]) this.tone(f * m, v, d, at, .003); },
  chord(list, gap = .06, vol = .26) { list.forEach((i, k) => this.note(i, vol, k * gap, 1.1)); },
  win() { const n = this.scale.length, [a, b, c] = this.home(); [a, b, c, n + a, n + b, n + c, 2 * n].forEach((i, k) => this.note(i, .26, k * .075, k > 5 ? 1.7 : 1)); this.pluck(0, .3); },
  // A sticker: something small, peeled off and pressed down.
  sticker() { this.noise(.09, 1800, .12, 3800); this.pop(5); const n = this.scale.length, [a, b, c] = this.home(); [n + a, n + b, n + c, 2 * n + b].forEach((i, k) => this.note(i, .16, .1 + k * .07, .9)); },
  drop(k = 0) { this.slide([420 + k * 130, 980 + k * 240, 760 + k * 200], .09, .2); this.note(5 + k * 2, .2, .03, .8); },
  step(k = 0) { this.note(5 + (k % 5), .17, 0, .22); this.noise(.035, 260, .22); },
};
