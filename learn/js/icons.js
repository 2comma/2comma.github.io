/** Trusted inline art. Every id in ICON_IDS has a picture. No external files. */
import { ICON_IDS } from "./generators.js";

const PATHS = {
  apple: '<circle cx="32" cy="36" r="16"/><path class="cut" d="M32 20c2-8 10-10 12-8-4 2-8 6-8 10z"/><rect class="ink" x="30" y="14" width="4" height="8" rx="2"/>',
  star: '<polygon points="32,8 38,24 56,26 42,36 46,54 32,44 18,54 22,36 8,26 26,24"/>',
  ball: '<circle cx="32" cy="32" r="18"/><path class="cl" d="M14 32h36M32 14c6 6 6 30 0 36M32 14c-6 6-6 30 0 36"/>',
  fish: '<ellipse cx="26" cy="32" rx="18" ry="11"/><polygon points="42,32 58,18 58,46"/><circle class="cut" cx="16" cy="29" r="2.4"/>',
  bird: '<ellipse cx="28" cy="38" rx="19" ry="12"/><circle cx="42" cy="22" r="10"/><polygon points="50,19 62,23 50,27"/><polygon points="12,34 2,26 4,44"/><circle class="cut" cx="44" cy="20" r="2.4"/><path class="cl" d="M20 38c5-6 13-6 18 0"/>',
  flower: '<circle cx="32" cy="18" r="7"/><circle cx="18" cy="32" r="7"/><circle cx="46" cy="32" r="7"/><circle cx="32" cy="46" r="7"/><circle class="cut" cx="32" cy="32" r="6"/>',
  leaf: '<ellipse cx="32" cy="34" rx="12" ry="18" transform="rotate(-30 32 34)"/><path class="cl" d="M24 46c8-8 13-20 16-30"/>',
  bug: '<ellipse cx="32" cy="36" rx="14" ry="10"/><circle cx="32" cy="20" r="7"/><path class="ink" d="M24 16l-8-8M40 16l8-8" fill="none" stroke="currentColor" stroke-width="3"/>',
  heart: '<path d="M32 54C14 40 8 28 14 20c6-8 14-4 18 4 4-8 12-12 18-4 6 8 0 20-18 34z"/>',
  moon: '<path d="M44 6A27 27 0 1 0 58 44 21 21 0 0 1 44 6Z"/>',
  frog: '<ellipse cx="32" cy="38" rx="16" ry="12"/><circle cx="20" cy="22" r="7"/><circle cx="44" cy="22" r="7"/><circle class="cut" cx="20" cy="22" r="3"/><circle class="cut" cx="44" cy="22" r="3"/>',
  cat: '<circle cx="32" cy="36" r="16"/><polygon points="14,28 10,10 26,22"/><polygon points="50,28 54,10 38,22"/><circle class="cut" cx="26" cy="34" r="2"/><circle class="cut" cx="38" cy="34" r="2"/>',
  circle: '<circle cx="32" cy="32" r="18"/>',
  square: '<rect x="14" y="14" width="36" height="36" rx="4"/>',
  triangle: '<polygon points="32,10 56,54 8,54"/>',
  rectangle: '<rect x="8" y="18" width="48" height="28" rx="4"/>',
  hexagon: '<polygon points="32,8 52,20 52,44 32,56 12,44 12,20"/>',
  sock: '<path d="M24 8h16v28l10 8c6 6 2 16-8 16H26c-10 0-16-10-8-16l6-6z"/>',
  shoe: '<path d="M8 36c8-2 16-14 28-14 10 0 16 6 20 10v8H12c-6 0-8-2-4-4z"/>',
  pencil: '<rect x="26" y="8" width="12" height="36" rx="2"/><polygon points="26,44 38,44 32,58"/><rect class="cut" x="26" y="8" width="12" height="6"/>',
  paper: '<rect x="16" y="8" width="32" height="48" rx="3"/><path class="cl" d="M22 20h20M22 28h20M22 36h14"/>',
  nest: '<path d="M8 30h48c0 14-10 24-24 24S8 44 8 30z"/><path class="cl" d="M14 36h36M18 44h28M24 30l4 6M40 30l-4 6"/>',
  bee: '<ellipse cx="32" cy="34" rx="16" ry="12"/><path class="cl" d="M25 24v20M33 22v24M41 24v20"/><ellipse cx="22" cy="20" rx="7" ry="5"/><ellipse cx="42" cy="20" rx="7" ry="5"/><circle class="cut" cx="44" cy="31" r="2"/>',
  cloud: '<circle cx="24" cy="36" r="10"/><circle cx="40" cy="34" r="12"/><circle cx="32" cy="28" r="10"/>',
  umbrella: '<path d="M10 32a22 22 0 0 1 44 0z"/><path class="ink" d="M32 32v16a6 6 0 0 0 12 0" fill="none" stroke="currentColor" stroke-width="4"/>',
  bowl: '<path d="M10 24h44c0 16-10 26-22 26S10 40 10 24z"/>',
  spoon: '<ellipse cx="32" cy="18" rx="10" ry="12"/><rect x="29" y="28" width="6" height="26" rx="3"/>',
  crown: '<path d="M10 46l6-24 16 12 16-12 6 24z"/><rect x="10" y="46" width="44" height="8"/>',
  rainbow: '<path d="M8 44a24 24 0 0 1 48 0" fill="none" stroke="currentColor" stroke-width="6"/><path class="ink2" d="M16 44a16 16 0 0 1 32 0" fill="none" stroke="currentColor" stroke-width="6"/>',
  sun: '<circle cx="32" cy="32" r="12"/><path class="ink" d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6" fill="none" stroke="currentColor" stroke-width="4"/>',
};

export function hasIcon(id) {
  return Object.prototype.hasOwnProperty.call(PATHS, id);
}

export function svg(name) {
  const body = PATHS[name];
  if (!body) return "";
  return '<svg viewBox="0 0 64 64" aria-hidden="true">' + body + "</svg>";
}

export function missingIcons() {
  return ICON_IDS.filter((id) => !hasIcon(id));
}

export function mascot(mood) {
  const mouth = mood === "oops"
    ? "M26 46h12"
    : mood === "cheer"
      ? "M22 40c4 10 16 10 20 0"
      : "M24 42c3 6 13 6 16 0";
  const brows = mood === "think" ? '<path d="M20 26l8 3M44 26l-8 3" fill="none" stroke="var(--on-fill)" stroke-width="2"/>' : "";
  return '<svg viewBox="0 0 80 80" aria-hidden="true">' +
    '<circle cx="40" cy="42" r="28" fill="currentColor"/>' +
    '<circle cx="30" cy="40" r="4" fill="var(--on-fill)"/>' +
    '<circle cx="50" cy="40" r="4" fill="var(--on-fill)"/>' +
    '<path d="' + mouth + '" fill="none" stroke="var(--on-fill)" stroke-width="3" stroke-linecap="round"/>' +
    brows +
    '<path d="M22 24c2-10 8-12 10-4" fill="none" stroke="var(--amber)" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M58 24c-2-10-8-12-10-4" fill="none" stroke="var(--amber)" stroke-width="4" stroke-linecap="round"/>' +
    "</svg>";
}

export function uiIcon(name) {
  const paths = {
    speaker: '<path d="M8 24h10l12-10v36L18 40H8z" fill="currentColor"/><path d="M40 22c6 4 6 16 0 20M46 16c10 8 10 24 0 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    mute: '<path d="M8 24h10l12-10v36L18 40H8z" fill="currentColor"/><path d="M40 24l16 16M56 24L40 40" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    pause: '<rect x="14" y="12" width="10" height="40" rx="2" fill="currentColor"/><rect x="40" y="12" width="10" height="40" rx="2" fill="currentColor"/>',
    play: '<polygon points="18,10 54,32 18,54" fill="currentColor"/>',
    lock: '<rect x="16" y="28" width="32" height="24" rx="4" fill="currentColor"/><path d="M24 28v-6a8 8 0 0 1 16 0v6" fill="none" stroke="currentColor" stroke-width="4"/>',
    star: '<polygon points="32,6 38,24 58,26 42,38 48,56 32,46 16,56 22,38 6,26 26,24" fill="currentColor"/>',
  };
  const body = paths[name] || paths.star;
  return '<svg viewBox="0 0 64 64" aria-hidden="true">' + body + "</svg>";
}

export const AVATARS = ["fox", "owl", "panda", "frog", "cat", "fish", "bee", "turtle"];

export function avatarSvg(id) {
  const art = {
    fox: '<circle cx="32" cy="36" r="16"/><polygon points="12,30 8,10 24,24"/><polygon points="52,30 56,10 40,24"/>',
    owl: '<circle cx="32" cy="34" r="16"/><circle class="cut" cx="24" cy="32" r="6"/><circle class="cut" cx="40" cy="32" r="6"/><polygon points="32,36 28,42 36,42"/>',
    panda: '<circle cx="32" cy="34" r="16"/><circle cx="16" cy="18" r="8"/><circle cx="48" cy="18" r="8"/><circle class="cut" cx="26" cy="34" r="3"/><circle class="cut" cx="38" cy="34" r="3"/>',
    frog: PATHS.frog,
    cat: PATHS.cat,
    fish: PATHS.fish,
    bee: PATHS.bee,
    turtle: '<ellipse cx="32" cy="36" rx="16" ry="12"/><circle cx="48" cy="28" r="6"/><path class="cut" d="M24 30h16M32 24v20"/>',
  };
  const body = art[id] || art.fox;
  return '<svg viewBox="0 0 64 64" aria-hidden="true">' + body + "</svg>";
}
