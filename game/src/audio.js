// Tiny WebAudio synth for Second Glance: no audio files, everything is
// oscillators. Created lazily on the first user gesture.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const ac = ensure();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const start = ac.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

export function sfx(name, combo = 0) {
  if (muted) return;
  if (name === 'find') {
    const base = 523 * Math.pow(1.059, Math.min(combo, 7));
    tone(base, 0, 0.16, 'sine', 0.14);
    tone(base * 1.5, 0.07, 0.22, 'sine', 0.12);
  } else if (name === 'wrong') {
    tone(160, 0, 0.22, 'sawtooth', 0.06);
    tone(120, 0.05, 0.26, 'sawtooth', 0.05);
  } else if (name === 'hint') {
    tone(880, 0, 0.14, 'triangle', 0.1);
    tone(1174, 0.1, 0.2, 'triangle', 0.1);
  } else if (name === 'complete') {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.34, 'triangle', 0.13));
  } else if (name === 'fail') {
    [392, 330, 262].forEach((f, i) => tone(f, i * 0.14, 0.3, 'triangle', 0.1));
  } else if (name === 'click') {
    tone(660, 0, 0.07, 'triangle', 0.07);
  }
}
