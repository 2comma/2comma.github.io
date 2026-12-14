/** Short tones made in the browser. Nothing is fetched. */

let ctx = null;
let muted = false;

export function setSfxMuted(on) {
  muted = !!on;
}

export function unlockSfx() {
  const c = audio();
  if (c && c.state === "suspended") c.resume().catch(() => {});
}

function audio() {
  if (muted) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    return ctx;
  } catch (e) {
    return null;
  }
}

function tone(freq, t, dur, type, gain) {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || "sine";
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export function playOk() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  tone(523, t, 0.12, "sine", 0.05);
  tone(659, t + 0.1, 0.14, "sine", 0.05);
  tone(784, t + 0.2, 0.18, "sine", 0.04);
}

export function playAgain() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  tone(311, t, 0.12, "triangle", 0.03);
  tone(247, t + 0.1, 0.16, "triangle", 0.025);
}

export function playWin() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.12, 0.2, "sine", 0.05));
}
