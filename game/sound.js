// Aurora Sheet — tiny synthesized rink sounds, no audio files.

let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!enabled) return;
  try {
    const ac = audio();
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    amp.gain.setValueAtTime(gain, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch { /* sound is decoration only */ }
}

export function playRelease() { tone(180, 0.22, "sine", 0.12, 90); }
export function playHit(strength) { tone(900 + strength * 700, 0.09, "triangle", 0.16, 500); }
export function playSweep() { tone(2400, 0.05, "sawtooth", 0.015, 1800); }
export function playScore() { tone(523, 0.16, "sine", 0.12); setTimeout(() => tone(784, 0.24, "sine", 0.12), 130); }
export function playBlank() { tone(330, 0.2, "sine", 0.09, 262); }
