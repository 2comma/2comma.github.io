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
  // Solid shapes: a coloured body with a light top face and a darker side, so flat faces and curves read in both themes.
  sphere: '<circle cx="32" cy="32" r="24"/><circle cx="27" cy="27" r="16" fill="#fff" fill-opacity=".2"/><ellipse cx="22" cy="21" rx="7" ry="4.5" transform="rotate(-40 22 21)" fill="#fff" fill-opacity=".55"/>',
  cube: '<polygon points="8,24 22,10 54,10 54,42 40,56 8,56"/><polygon points="8,24 22,10 54,10 40,24" fill="#fff" fill-opacity=".4"/><polygon points="40,24 54,10 54,42 40,56" fill="#000" fill-opacity=".25"/>',
  box: '<polygon points="4,28 18,16 60,16 60,42 46,54 4,54"/><polygon points="4,28 18,16 60,16 46,28" fill="#fff" fill-opacity=".4"/><polygon points="46,28 60,16 60,42 46,54" fill="#000" fill-opacity=".25"/>',
  cylinder: '<path d="M12 16v32a20 7 0 0 0 40 0V16a20 7 0 0 0-40 0z"/><ellipse cx="32" cy="16" rx="20" ry="7" fill="#fff" fill-opacity=".4"/><rect x="17" y="24" width="5" height="28" rx="2.5" fill="#fff" fill-opacity=".3"/><path d="M45 21.5v31a20 7 0 0 0 7-4.5V16c0 2-2.5 4-7 5.5z" fill="#000" fill-opacity=".2"/>',
  cone: '<path d="M32 6L52 50a20 7 0 0 1-40 0z"/><path d="M32 9L19 47l5 3z" fill="#fff" fill-opacity=".35"/><path d="M32 9L52 50a20 7 0 0 1-8 5.2z" fill="#000" fill-opacity=".2"/>',
  house: '<polygon points="6,32 32,8 58,32"/><rect x="14" y="32" width="36" height="24"/><rect class="cut" x="27" y="40" width="10" height="16"/>',
  tree: '<polygon points="32,4 54,42 10,42"/><rect x="27" y="42" width="10" height="16" rx="1"/>',
  scale: '<rect x="29" y="14" width="6" height="38"/><rect x="16" y="52" width="32" height="6" rx="2"/><rect x="6" y="11" width="52" height="5" rx="2.5"/><path d="M9 16L4 31M9 16l5 15M55 16l-5 15M55 16l5 15" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 31H2a11 7 0 0 0 22 0z"/><path d="M62 31H40a11 7 0 0 0 22 0z"/>',
  jar: '<rect x="14" y="7" width="36" height="8" rx="3"/><path d="M17 17h30v4c5 3 8 8 8 14v17c0 4-3 6-7 6H16c-4 0-7-2-7-6V35c0-6 3-11 8-14z"/><rect x="15" y="34" width="34" height="12" rx="2" fill="#fff" fill-opacity=".35"/>',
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


export const AVATARS = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"];
export const AVATAR_NAMES = {
  rat: "Rat", ox: "Ox", tiger: "Tiger", rabbit: "Rabbit", dragon: "Dragon", snake: "Snake",
  horse: "Horse", goat: "Goat", monkey: "Monkey", rooster: "Rooster", dog: "Dog", pig: "Pig",
};
/** The 8 avatar ids used before the zodiac set, each kept as the zodiac animal it most looks like. */
export const LEGACY_AVATARS = { fox: "dog", owl: "rooster", panda: "pig", frog: "snake", cat: "tiger", fish: "dragon", bee: "monkey", turtle: "goat" };
export const DEFAULT_AVATAR = "rat";

export function avatarId(id) {
  if (AVATARS.indexOf(id) >= 0) return id;
  if (Object.prototype.hasOwnProperty.call(LEGACY_AVATARS, id)) return LEGACY_AVATARS[id];
  return DEFAULT_AVATAR;
}

const L = (d, w) => '<path class="ln" d="' + d + '" stroke-width="' + (w || 3) + '"/>';
const F = (d, fill) => '<path d="' + d + '"' + (fill ? ' fill="' + fill + '"' : "") + "/>";
const ZODIAC = {
  // Front view, small ears high on the head, round head, and a very long curling thin tail.
  rat: L("M44 44c12 2 18 10 12 16-4 4-10 2-10-2") +
    '<circle cx="17" cy="15" r="8"/><circle cx="47" cy="15" r="8"/>' +
    '<circle class="cut" cx="17" cy="15" r="4"/><circle class="cut" cx="47" cy="15" r="4"/>' +
    F("M14 28c0-12 8-18 18-18s18 6 18 18c0 8-5 15-12 20-3 2-9 2-12 0C19 43 14 36 14 28z") +
    '<circle class="cut" cx="26" cy="28" r="2.6"/><circle class="cut" cx="38" cy="28" r="2.6"/>' +
    '<circle class="cut" cx="32" cy="47" r="2"/>' +
    L("M26 44l-12-3M26 47l-12 3M38 44l12-3M38 47l12 3", 1.8),
  // Broad head, two horns sweeping out and up, wide muzzle.
  ox: F("M20 18C14 16 8 12 6 6c6 2 12 5 16 8z") + F("M44 18c6-2 12-6 14-12-6 2-12 5-16 8z") +
    '<ellipse cx="13" cy="27" rx="6" ry="3.5" transform="rotate(20 13 27)"/><ellipse cx="51" cy="27" rx="6" ry="3.5" transform="rotate(-20 51 27)"/>' +
    F("M18 22c0-6 6-9 14-9s14 3 14 9v14c0 4-1 6-2 8H20c-1-2-2-4-2-8z") +
    '<rect x="18" y="40" width="28" height="14" rx="7"/>' +
    '<circle class="cut" cx="26" cy="28" r="2.6"/><circle class="cut" cx="38" cy="28" r="2.6"/>' +
    '<ellipse class="cut" cx="26" cy="47" rx="2.2" ry="2.8"/><ellipse class="cut" cx="38" cy="47" rx="2.2" ry="2.8"/>',
  // Round ears, stripe marks across the forehead and cheeks.
  tiger: '<circle cx="18" cy="18" r="7"/><circle cx="46" cy="18" r="7"/>' +
    '<circle class="cut" cx="18" cy="18" r="3.2"/><circle class="cut" cx="46" cy="18" r="3.2"/>' +
    '<circle cx="32" cy="35" r="20"/>' +
    F("M32 16l-3 7h6z", "var(--on-fill)") + F("M24 17l-1 6 4-1z", "var(--on-fill)") + F("M40 17l1 6-4-1z", "var(--on-fill)") +
    F("M12 32l7 2-1 3-6-2zM52 32l-7 2 1 3 6-2z", "var(--on-fill)") +
    '<circle class="cut" cx="25" cy="33" r="2.8"/><circle class="cut" cx="39" cy="33" r="2.8"/>' +
    '<ellipse cx="32" cy="45" rx="9" ry="6" fill="var(--on-fill)" opacity="0.35"/>' +
    F("M28.5 41h7l-3.5 4z", "var(--on-fill)"),
  // Two very long upright ears.
  rabbit: '<ellipse cx="24" cy="17" rx="5" ry="15" transform="rotate(-8 24 17)"/><ellipse cx="40" cy="17" rx="5" ry="15" transform="rotate(8 40 17)"/>' +
    '<ellipse class="cut" cx="24" cy="17" rx="2" ry="10" transform="rotate(-8 24 17)"/><ellipse class="cut" cx="40" cy="17" rx="2" ry="10" transform="rotate(8 40 17)"/>' +
    '<circle cx="32" cy="42" r="16"/>' +
    '<circle class="cut" cx="26" cy="40" r="2.6"/><circle class="cut" cx="38" cy="40" r="2.6"/>' +
    F("M29 46h6l-3 3.5z", "var(--on-fill)"),
  // Side view: long snaking body, horned head with a mane, whiskers.
  dragon: L("M50 50c6 4 4 10-2 10-4 0-6-3-4-6", 5) +F("M22 18l-8-12 12 6z") + F("M42 18l8-12-12 6z") +F("M18 26l-10-4 8 8zM46 26l10-4-8 8z") +F("M32 12c9 0 15 7 15 16v8c0 9-7 16-15 16s-15-7-15-16v-8c0-9 6-16 15-16z") +F("M20 34c-4 4-4 10 0 12l4-6zM44 34c4 4 4 10 0 12l-4-6z") +'<ellipse cx="32" cy="44" rx="12" ry="8" fill="var(--on-fill)" opacity="0.35"/>' +'<ellipse class="cut" cx="27" cy="43" rx="1.8" ry="2.4"/><ellipse class="cut" cx="37" cy="43" rx="1.8" ry="2.4"/>' +'<circle class="cut" cx="25" cy="28" r="3"/><circle class="cut" cx="39" cy="28" r="3"/>' +L("M24 46c-8 2-12 8-10 14", 2) + L("M40 46c8 2 12 8 10 14", 2),
  snake: L("M44 58c-16 2-32-2-32-8 0-5 8-6 16-6 8 0 12-2 12-6s-4-8-8-10", 8) +
    F("M28 23c-4-2-5-7-2-10 3-3 10-3 12 1 2 4 0 8-3 9z") +
    '<circle class="cut" cx="31" cy="18" r="2"/>' +
    L("M26 20h-8m0 0l-4-3m4 3l-4 3", 2),
  // Side view facing left: long muzzle, pointed ear, flowing mane, neck.
  horse: F("M28 8c10-2 18 4 20 12l-2 8 6 6-6 2c0 8-2 16-4 22h-8c1-6 2-12 2-18l-6-6c-6 2-12 2-16 0-4-2-4-7 0-10l8-6c0-4 2-8 6-10z") +
    F("M30 10l-2-8 7 6z") +
    F("M34 8c8 0 14 6 14 14l-6 2c0-6-3-10-8-12z", "var(--on-fill)") +
    '<circle class="cut" cx="26" cy="18" r="2.4"/>' +
    '<circle class="cut" cx="15" cy="27" r="1.8"/>',
  // Two horns curling back and down beside the head, long ears, and a beard.
  goat: F("M24 18C18 8 8 8 6 16c-1 5 3 8 6 6-3-1-3-6 0-8 3-2 8 0 10 6z") + F("M40 18c6-10 16-10 18-2 1 5-3 8-6 6 3-1 3-6 0-8-3-2-8 0-10 6z") +
    '<ellipse cx="13" cy="32" rx="9" ry="3.5" transform="rotate(25 13 32)"/><ellipse cx="51" cy="32" rx="9" ry="3.5" transform="rotate(-25 51 32)"/>' +
    F("M22 20c2-4 6-6 10-6s8 2 10 6l2 12c0 8-5 14-12 14s-12-6-12-14z") +
    F("M27 46h10l-2 12c-1 3-5 3-6 0z") +
    '<circle class="cut" cx="27" cy="30" r="2.6"/><circle class="cut" cx="37" cy="30" r="2.6"/>' +
    '<ellipse class="cut" cx="32" cy="41" rx="2.5" ry="2"/>',
  // Big round ears on the sides and a light face.
  monkey: '<circle cx="13" cy="34" r="8"/><circle cx="51" cy="34" r="8"/>' +
    '<circle cx="32" cy="34" r="19"/>' +
    '<circle cx="32" cy="37" r="13" fill="var(--on-fill)" opacity="0.4"/>' +
    '<ellipse class="cut" cx="26" cy="32" rx="2.6" ry="3.2"/><ellipse class="cut" cx="38" cy="32" rx="2.6" ry="3.2"/>' +
    L("M27 43c3 3 7 3 10 0", 2.5),
  // Tall comb, beak to the side, wattle, and tail feathers.
  rooster: F("M18 16c-2-6 2-9 5-6 1-5 7-6 8-1 2-4 8-3 7 2 3-2 6 1 4 5z") +
    F("M44 34c6-8 12-10 16-8-4 4-6 10-6 16l-8 4z") +
    '<circle cx="30" cy="32" r="15"/>' +
    F("M18 30l-12 4 12 4z", "var(--amber)") +
    F("M18 36c-4 0-5 6-2 9 3-2 4-5 4-7z") +
    '<circle class="cut" cx="27" cy="29" r="3"/>' +
    F("M22 47l-2 10h5l1-9zM34 47l1 10h5l-2-10z"),
  // Long floppy ears hanging down, friendly snout.
  dog: '<ellipse cx="14" cy="34" rx="6" ry="16" transform="rotate(10 14 34)"/><ellipse cx="50" cy="34" rx="6" ry="16" transform="rotate(-10 50 34)"/>' +
    F("M18 24c0-8 6-13 14-13s14 5 14 13v12c0 10-6 17-14 17s-14-7-14-17z") +
    '<circle class="cut" cx="26" cy="30" r="2.8"/><circle class="cut" cx="38" cy="30" r="2.8"/>' +
    '<ellipse cx="32" cy="44" rx="8" ry="6" fill="var(--on-fill)" opacity="0.35"/>' +
    '<ellipse cx="32" cy="41" rx="4" ry="3" fill="var(--on-fill)"/>' +
    F("M30 47c0 4 4 4 4 0z", "var(--down)"),
  // Round ears flopping forward and a big oval snout.
  pig: '<ellipse cx="19" cy="17" rx="8" ry="6" transform="rotate(-30 19 17)"/><ellipse cx="45" cy="17" rx="8" ry="6" transform="rotate(30 45 17)"/>' +
    '<circle cx="32" cy="36" r="20"/>' +
    '<circle class="cut" cx="25" cy="30" r="2.8"/><circle class="cut" cx="39" cy="30" r="2.8"/>' +
    '<ellipse cx="32" cy="43" rx="10" ry="7" fill="var(--on-fill)" opacity="0.45"/>' +
    '<ellipse cx="28" cy="43" rx="2" ry="3" fill="var(--on-fill)"/><ellipse cx="36" cy="43" rx="2" ry="3" fill="var(--on-fill)"/>',
};

export function avatarSvg(id) {
  const key = avatarId(id);
  return '<svg viewBox="0 0 64 64" role="img" aria-label="' + AVATAR_NAMES[key] + '">' + ZODIAC[key] + "</svg>";
}
