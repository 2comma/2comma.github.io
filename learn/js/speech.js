/** Spoken prompts. Replay always speaks. Auto-play follows the mute switch. */

let muted = false;

export function setSpeechMuted(on) {
  muted = !!on;
  if (muted) cancelSpeech();
}

export function cancelSpeech() {
  try {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  } catch (e) { /* ignore */ }
}

export function speak(text, force) {
  if (!text) return;
  if (muted && !force) return;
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
