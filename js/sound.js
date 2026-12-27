// Every dot is a note, every line is a string. All sound is made from arithmetic; there are no files.

let ac, out, wet, muted = false;
const plucks = new Map();
export const sound = {
  scale: [0, 2, 4, 7, 9], root: 50, // each world may change these
  get muted() { return muted; },
  mute(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .5, ac.currentTime, .03); },
  unlock() { // must be called from a gesture
    if (!ac) {
      const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!AC) return;
      try { ac = new AC(); } catch { return; }
      out = ac.createGain(); out.gain.value = muted ? 0 : .5;
      const lim = ac.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 8; out.connect(lim); lim.connect(ac.destination);
      // a small room
      const n = ac.sampleRate * 1.3, buf = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
      const rev = ac.createConvolver(); rev.buffer = buf; wet = ac.createGain(); wet.gain.value = .16; wet.connect(rev); rev.connect(out);
    }
    if (ac.state === 'suspended') ac.resume?.().catch?.(() => {});
  },
  freq(i) { const s = this.scale, n = s.length, o = Math.floor(i / n); return 440 * 2 ** ((this.root + s[((i % n) + n) % n] + 12 * o - 69) / 12); },
  env(node, vol, dur, at = 0, attack = .004) { const g = ac.createGain(), t = ac.currentTime + at; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0004, t + dur); node.connect(g); g.connect(out); g.connect(wet); return g; },
  ok() { return ac && !muted && ac.state === 'running'; },
  // A round marimba note. i walks up the scale.
  note(i = 0, vol = .3, at = 0, dur = .7) {
    if (!this.ok()) return; const f = this.freq(i);
    for (const [m, v, d] of [[1, 1, dur], [3.93, .22, dur * .25]]) { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f * m; this.env(o, vol * v, d, at); o.start(ac.currentTime + at); o.stop(ac.currentTime + at + d + .05); }
  },
  // A plucked string.
  pluck(i = 0, vol = .35, at = 0) {
    if (!this.ok()) return; const f = this.freq(i), key = Math.round(f);
    if (!plucks.has(key)) {
      const N = Math.max(2, Math.round(ac.sampleRate / f)), len = Math.floor(ac.sampleRate * 1.1), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
      for (let k = 0; k < N; k++) d[k] = Math.random() * 2 - 1; for (let k = N; k < len; k++) d[k] = .4975 * (d[k - N] + d[k - N + 1]);
      if (plucks.size > 60) plucks.clear(); plucks.set(key, b);
    }
    const s = ac.createBufferSource(); s.buffer = plucks.get(key); this.env(s, vol, 1, at, .002); s.start(ac.currentTime + at);
  },
  sweep(a, b, dur = .15, vol = .2, type = 'sine', at = 0) { if (!this.ok()) return; const o = ac.createOscillator(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + dur); this.env(o, vol, dur + .06, at); o.start(t); o.stop(t + dur + .1); },
  pop(k = 0) { this.sweep(240 + k * 40, 760 + k * 60, .07, .22); },
  tick() { this.sweep(900, 500, .025, .1, 'triangle'); },
  boing() { this.sweep(130, 420, .11, .22, 'triangle'); this.sweep(420, 190, .2, .16, 'triangle', .1); },
  no() { this.sweep(210, 120, .13, .2, 'triangle'); this.sweep(170, 90, .2, .2, 'triangle', .13); },
  snip() { this.noise(.05, 3500, .25); this.sweep(1500, 600, .05, .1, 'triangle', .03); },
  whoosh(d = .5) { this.noise(d, 700, .22, 2600); },
  noise(dur, f, vol = .2, f2 = f, at = 0) { if (!this.ok()) return; const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), t = ac.currentTime + at; s.buffer = b; q.type = 'bandpass'; q.Q.value = .8; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + dur); s.connect(q); this.env(q, vol, dur, at, dur * .2); s.start(t); },
  bell(at = 0) { if (!this.ok()) return; for (const [m, v] of [[1, .3], [2.76, .18], [5.4, .1], [.5, .2]]) { const o = ac.createOscillator(); o.frequency.value = 392 * m; this.env(o, v, 2.2 / Math.sqrt(m), at); o.start(ac.currentTime + at); o.stop(ac.currentTime + at + 2.4); } },
  chord(list, gap = .06, vol = .26) { list.forEach((i, k) => this.note(i, vol, k * gap, 1.1)); },
  win() { this.chord([0, 2, 4, 5, 7, 9, 10], .07); },
  step(k = 0) { this.note(5 + (k % 5), .2, 0, .25); this.noise(.03, 300, .12); },
};
