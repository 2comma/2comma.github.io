/** Profiles live in localStorage. No account, no network. */
import { emptyCourse } from "./progress.js";
import { AVATARS } from "./icons.js";

export const KEY = "learn-progress-v1";

export function emptyState() {
  return { version: 1, activeId: null, profiles: {} };
}

export function cleanName(s) {
  return String(s || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 16);
}

function num(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v < 0) return 0;
  return Math.min(Math.round(v), 1e12);
}

function seedOf(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v < 0) return 0;
  return v >>> 0;
}

function clampDiff(n) {
  const d = n | 0;
  if (d < 1) return 1;
  if (d > 3) return 3;
  return d;
}

function copyFlags(src, dest) {
  if (!src || typeof src !== "object") return;
  Object.keys(src).slice(0, 80).forEach((k) => {
    if (typeof k === "string" && k.length < 40 && src[k]) dest[k] = true;
  });
}

function sanitizeDraft(d) {
  if (!d || typeof d !== "object") return null;
  const out = {};
  if (Number.isInteger(d.placed) && d.placed >= 0 && d.placed <= 10) out.placed = d.placed;
  if (Number.isInteger(d.filled) && d.filled >= 0 && d.filled <= 10) out.filled = d.filled;
  if (d.flashed === true) out.flashed = true;
  if (d.bins && typeof d.bins === "object") {
    const bins = {};
    Object.keys(d.bins).slice(0, 16).forEach((k) => {
      const v = d.bins[k];
      if (typeof k === "string" && k.length < 24 && typeof v === "string" && v.length < 24) bins[k] = v;
    });
    out.bins = bins;
  }
  return out;
}

export function normalize(data) {
  const state = emptyState();
  if (!data || data.version !== 1 || !data.profiles || typeof data.profiles !== "object") return state;
  const profiles = {};
  Object.keys(data.profiles).slice(0, 8).forEach((id) => {
    if (!/^[a-zA-Z0-9_-]{1,24}$/.test(id)) return;
    if (id === "__proto__" || id === "constructor" || id === "prototype") return;
    const src = data.profiles[id];
    if (!src || typeof src !== "object") return;
    const course = emptyCourse();
    const c = src.courses && src.courses["math-k"];
    if (c && typeof c === "object") {
      copyFlags(c.completed, course.completed);
      copyFlags(c.mastered, course.mastered);
      if (c.stars && typeof c.stars === "object") {
        Object.keys(c.stars).slice(0, 80).forEach((k) => {
          const s = c.stars[k] | 0;
          if (s >= 1 && s <= 3) course.stars[k] = s;
        });
      }
      if (Array.isArray(c.stickers)) {
        course.stickers = c.stickers.filter((s) => typeof s === "string" && s.length < 24).slice(0, 40);
      }
      course.streak = num(c.streak);
      course.bestStreak = num(c.bestStreak);
      course.timeMs = num(c.timeMs);
      if (c.skills && typeof c.skills === "object") {
        Object.keys(c.skills).slice(0, 40).forEach((k) => {
          const s = c.skills[k];
          if (!s || typeof s !== "object") return;
          course.skills[k] = { items: num(s.items), correct: num(s.correct), first: num(s.first) };
        });
      }
      if (c.resume && typeof c.resume === "object" && typeof c.resume.lessonId === "string") {
        course.resume = {
          lessonId: c.resume.lessonId.slice(0, 40),
          attemptId: String(c.resume.attemptId || "a").slice(0, 24),
          index: num(c.resume.index),
          difficulty: clampDiff(c.resume.difficulty),
          diffStreak: num(c.resume.diffStreak),
          misses: Math.min(num(c.resume.misses), 3),
          firstCorrect: num(c.resume.firstCorrect),
          resolved: num(c.resume.resolved),
          helped: num(c.resume.helped),
          seed: seedOf(c.resume.seed),
          phase: c.resume.phase === "demo" ? "demo" : "play",
          draft: sanitizeDraft(c.resume.draft),
        };
      }
    }
    profiles[id] = {
      id,
      name: cleanName(src.name) || "Friend",
      avatar: AVATARS.indexOf(src.avatar) >= 0 ? src.avatar : "fox",
      courses: { "math-k": course },
    };
  });
  state.profiles = profiles;
  state.activeId = profiles[data.activeId] ? data.activeId : (Object.keys(profiles)[0] || null);
  return state;
}

export function createProfile(state, input) {
  const id = input && input.id && /^[a-zA-Z0-9_-]{1,24}$/.test(input.id)
    ? input.id
    : "p" + Math.random().toString(36).slice(2, 8);
  const profile = {
    id,
    name: cleanName(input && input.name) || "Friend",
    avatar: input && AVATARS.indexOf(input.avatar) >= 0 ? input.avatar : "fox",
    courses: { "math-k": emptyCourse() },
  };
  return {
    version: 1,
    activeId: id,
    profiles: Object.assign({}, state.profiles, { [id]: profile }),
  };
}

export function loadState() {
  try {
    if (typeof localStorage === "undefined") return emptyState();
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    return normalize(JSON.parse(raw));
  } catch (e) {
    return emptyState();
  }
}

export function saveState(state) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) { /* private mode */ }
}

export function exportText(state) {
  return JSON.stringify(normalize(state));
}

export function importText(text) {
  if (typeof text !== "string" || text.length < 2 || text.length > 200000) {
    throw new Error("That code cannot be used.");
  }
  if (text.indexOf("__proto__") >= 0 || text.indexOf("constructor") >= 0) {
    throw new Error("That code cannot be used.");
  }
  const data = JSON.parse(text);
  const state = normalize(data);
  if (!Object.keys(state.profiles).length) throw new Error("No players were found in that code.");
  return state;
}
