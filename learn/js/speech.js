/**
 * Spoken prompts. Every line the lessons say has a pre-recorded clip in learn/audio/,
 * named by hashString(text) as 8 hex digits. The device voice is only a fallback for a
 * line with no clip (logged as a warning on localhost).
 * Replay always speaks. Auto-play follows the mute switch. Only one clip plays at a time.
 */
import { hashString } from "./rng.js";
import { CLIPS } from "./voice-clips.js";

let muted = false;
let current = null;
let token = 0;
const cache = new Map();
const log = [];
const DEV = typeof location !== "undefined" &&
  (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /[?&]voicedev=1/.test(location.search));
if (typeof window !== "undefined") window.__learnVoice = { log, clips: CLIPS.size };

export function clipId(text) {
  return hashString(String(text)).toString(16).padStart(8, "0");
}

export function clipFor(text) {
  if (!text) return null;
  const id = clipId(text);
  return CLIPS.has(id) ? new URL("../audio/" + id + ".mp3", import.meta.url).href : null;
}

function audioFor(url) {
  let a = cache.get(url);
  if (!a) {
    a = new Audio();
    a.preload = "auto";
    a.src = url;
    cache.set(url, a);
  }
  return a;
}

/** Start fetching the clips for lines that may be spoken soon. */
export function preloadSpeech(texts) {
  if (typeof Audio === "undefined") return;
  (texts || []).forEach((t) => {
    const url = clipFor(t);
    if (url) audioFor(url);
  });
}

export function setSpeechMuted(on) {
  muted = !!on;
  if (muted) cancelSpeech();
}

export function cancelSpeech() {
  token++;
  if (current) {
    try { current.pause(); current.currentTime = 0; } catch (e) { /* ignore */ }
    current = null;
  }
  try {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  } catch (e) { /* ignore */ }
}

function deviceVoice(text) {
  try {
    if (typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = "en-US";
    u.rate = 0.92;
    u.pitch = 1.05;
    speechSynthesis.speak(u);
  } catch (e) { /* ignore */ }
}

export function speak(text, force) {
  if (!text) return;
  if (muted && !force) return;
  cancelSpeech();
  const mine = token;
  const url = typeof Audio === "undefined" ? null : clipFor(text);
  const entry = { text: String(text), clip: url, at: Date.now() };
  log.push(entry);
  if (log.length > 400) log.shift();
  if (!url) {
    entry.fallback = "no-clip";
    if (DEV) console.warn("[voice] no clip for:", String(text));
    deviceVoice(text);
    return;
  }
  const a = audioFor(url);
  current = a;
  try { a.currentTime = 0; } catch (e) { /* ignore */ }
  let p;
  try { p = a.play(); } catch (e) { p = Promise.reject(e); }
  if (p && p.catch) {
    p.catch((err) => {
      if (mine !== token) return;
      const name = err && err.name;
      if (name === "NotAllowedError" || name === "AbortError") return;
      entry.fallback = "load-failed";
      if (DEV) console.warn("[voice] clip failed:", url, name);
      cache.delete(url);
      current = null;
      deviceVoice(text);
    });
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancelSpeech(); });
  window.addEventListener("pagehide", () => cancelSpeech());
}
