import { getCourse } from "./registry.js";
import { generate, grade, applyScaffold } from "./generators.js";
import { lessonStatus, starsFor, bossPassed, nextDifficulty, applyResolved, completeLesson, emptyCourse } from "./progress.js";
import { loadState, saveState, createProfile, exportText, importText } from "./store.js";
import { renderActivity, setFeedback, teachSpeech, answerSpeech } from "./activities.js";
import { svg, mascot, uiIcon, avatarSvg, AVATARS, AVATAR_NAMES, DEFAULT_AVATAR, avatarId } from "./icons.js";
import { createClock } from "./clock.js";
import { speak, cancelSpeech, setSpeechMuted, preloadSpeech } from "./speech.js";
import { playOk, playAgain, playWin, setSfxMuted, unlockSfx } from "./sfx.js";
import { hashString } from "./rng.js";

const pack = getCourse(document.body.dataset.course || "math-k");
const { course, playableLessons, lessonById, specFor, SKILLS } = pack;
const screen = document.getElementById("app");
let state = loadState();
let session = null;
let overlay = null;
let tickAt = performance.now();

function h(tag, attrs) {
  const n = document.createElement(tag);
  const kids = [];
  for (let i = 2; i < arguments.length; i++) kids.push(arguments[i]);
  if (attrs) {
    Object.keys(attrs).forEach((k) => {
      const v = attrs[k];
      if (v == null) return;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else n.setAttribute(k, String(v));
    });
  }
  kids.flat().forEach((kid) => {
    if (kid == null || kid === false) return;
    n.appendChild(typeof kid === "string" ? document.createTextNode(kid) : kid);
  });
  return n;
}

function profile() {
  return state.activeId ? state.profiles[state.activeId] : null;
}
function courseState() {
  const p = profile();
  return p ? p.courses["math-k"] : null;
}
function setCourse(c) {
  profile().courses["math-k"] = c;
}
function persist() {
  saveState(state);
}

function snapshot() {
  return {
    lessonId: session.lesson.id,
    attemptId: session.attemptId,
    index: session.index,
    difficulty: session.difficulty,
    diffStreak: session.diffStreak,
    misses: session.misses,
    firstCorrect: session.firstCorrect,
    resolved: session.resolved,
    helped: session.helped,
    seed: session.seed,
    phase: session.phase,
    draft: session.draft,
  };
}

function saveResume() {
  if (!session || session.savedDone) return;
  const c = courseState();
  if (!c) return;
  c.resume = snapshot();
  persist();
}

function loadItem() {
  const item = generate(specFor(session.lesson), session.seed >>> 0, session.difficulty);
  if (session.misses > 0) {
    const sc = applyScaffold(item, session.misses);
    session.item = sc.item;
    session.hint = sc.hint;
    session.reveal = false;
  } else {
    session.item = item;
    session.hint = null;
    session.reveal = false;
  }
}

function view() {
  return {
    item: session.item,
    hint: session.hint,
    reveal: session.reveal,
    watch: session.phase === "demo",
    index: session.index,
    total: session.lesson.practice,
    streak: (courseState() && courseState().streak) || 0,
    draft: session.draft,
    clock: session.clock,
    isPaused: () => !!(session && session.paused),
    isLocked: () => !!(session && session.locked),
    onAnswer: submit,
    onDraft: (d) => {
      if (!session || session.savedDone) return;
      session.draft = Object.assign({}, session.draft || {}, d);
      saveResume();
    },
    onPause: () => setPaused(true),
    onYourTurn: beginPractice,
    onSpeak: (text, force) => speak(text, !!force),
  };
}

function renderPlay() {
  if (session && session.clock) session.clock.clear();
  hideOverlay();
  renderActivity(screen, view());
  preloadLines();
  if (session.phase === "demo") speak(teachSpeech(session.item));
  else if (!session.misses) speak(session.item.speak);
}

const FIXED_LINES = ["Yes!", "This one.", "Look again.", "You did it!", "Nice try. You can play it again."];

function itemLines(item) {
  if (!item) return [];
  return [item.speak, teachSpeech(item), item.hint1, item.hint2];
}

/** Fetch this item's clips and the next item's, so the voice starts without a wait. */
function preloadLines() {
  const lines = FIXED_LINES.concat(itemLines(session.item));
  try {
    const nextIndex = session.phase === "demo" ? 0 : (session.index | 0) + 1;
    if (nextIndex < session.lesson.practice) {
      const seed = hashString(session.attemptId + ":" + session.lesson.id + ":" + nextIndex);
      lines.push.apply(lines, itemLines(generate(specFor(session.lesson), seed >>> 0, session.difficulty)));
    }
  } catch (e) { /* preload is best effort */ }
  preloadSpeech(lines);
}

function hideOverlay() {
  if (overlay) overlay.hidden = true;
  const act = screen.querySelector(".activity");
  if (act) act.inert = false;
}

function setPaused(on) {
  if (!session) return;
  session.paused = on;
  if (on) {
    session.clock.pause();
    cancelSpeech();
    showOverlay();
    const act = screen.querySelector(".activity");
    if (act) act.inert = true;
  } else {
    session.clock.resume();
    hideOverlay();
    const line = session.phase === "demo" ? teachSpeech(session.item) : (session.hint || session.item.speak);
    speak(line, true);
  }
  saveResume();
}

function showOverlay() {
  if (!overlay) {
    overlay = h("div", { class: "overlay", "data-testid": "pause-overlay", role: "dialog", "aria-label": "Paused" });
    document.body.appendChild(overlay);
  }
  overlay.replaceChildren(
    h("div", { class: "overlay-card" },
      pip("think"),
      h("h2", { text: "Paused" }),
      h("button", { type: "button", class: "go", "data-testid": "resume", text: "Continue" }),
      h("a", { class: "btn", href: "#/", text: "Map" }),
      h("button", { type: "button", class: "btn", "data-testid": "restart", text: "Start over" })
    )
  );
  overlay.hidden = false;
  overlay.querySelector('[data-testid="resume"]').addEventListener("click", () => setPaused(false));
  overlay.querySelector('[data-testid="restart"]').addEventListener("click", () => {
    const id = session.lesson.id;
    session.paused = false;
    startLesson(id, true);
  });
}

function beginPractice() {
  if (!session) return;
  session.phase = "play";
  session.index = 0;
  session.misses = 0;
  session.draft = null;
  session.hint = null;
  session.reveal = false;
  session.paused = false;
  session.locked = false;
  session.seed = hashString(session.attemptId + ":" + session.lesson.id + ":0");
  loadItem();
  saveResume();
  renderPlay();
}

function settle(firstTry) {
  session.pending = nextDifficulty(session.difficulty, session.diffStreak, firstTry);
}

function commitProgress() {
  const c = courseState();
  const next = snapshot();
  if (session.resolved >= session.lesson.practice) {
    commitDone();
    return;
  }
  const pending = session.pending || { difficulty: session.difficulty, diffStreak: session.diffStreak };
  next.index = session.resolved;
  next.misses = 0;
  next.draft = null;
  next.hint = null;
  next.phase = "play";
  next.difficulty = pending.difficulty;
  next.diffStreak = pending.diffStreak;
  next.seed = hashString(session.attemptId + ":" + session.lesson.id + ":" + next.index);
  c.resume = next;
  persist();
}

function commitDone() {
  if (session.savedDone) return;
  session.savedDone = true;
  const total = session.lesson.practice;
  const stars = starsFor(session.firstCorrect, total);
  const mastered = !!(session.lesson.boss && bossPassed(session.resolved - session.helped, total));
  setCourse(completeLesson(courseState(), {
    lessonId: session.lesson.id,
    stars,
    mastered,
    sticker: session.lesson.sticker,
  }));
  session.result = { stars, mastered };
  persist();
}

function advance() {
  if (!session || session.savedDone) {
    if (session && session.savedDone) renderCelebrate();
    return;
  }
  const pending = session.pending;
  if (pending) {
    session.difficulty = pending.difficulty;
    session.diffStreak = pending.diffStreak;
    session.pending = null;
  }
  session.index = session.resolved;
  session.misses = 0;
  session.draft = null;
  session.hint = null;
  session.reveal = false;
  session.locked = false;
  session.phase = "play";
  session.seed = hashString(session.attemptId + ":" + session.lesson.id + ":" + session.index);
  loadItem();
  saveResume();
  renderPlay();
}

function submit(response) {
  if (!session || session.paused || session.locked || session.phase !== "play") return;
  session.locked = true;
  session.clock.clear();
  const original = generate(specFor(session.lesson), session.seed >>> 0, session.difficulty);
  const correct = grade(original, response);
  if (correct) {
    const firstTry = session.misses === 0;
    if (firstTry) session.firstCorrect++;
    session.resolved++;
    setCourse(applyResolved(courseState(), { skill: original.skill, firstTry, helped: false }));
    settle(firstTry);
    commitProgress();
    setFeedback(screen, "yes", "Yes!");
    playOk();
    speak("Yes!");
    session.clock.after(700, () => advance());
    return;
  }
  session.misses++;
  courseState().streak = 0;
  const sc = applyScaffold(original, session.misses);
  playAgain();
  if (sc.reveal) {
    session.helped++;
    session.resolved++;
    setCourse(applyResolved(courseState(), { skill: original.skill, firstTry: false, helped: true }));
    settle(false);
    session.reveal = true;
    session.item = original;
    session.hint = "This one.";
    commitProgress();
    renderPlay();
    setFeedback(screen, "again", "This one.");
    speak(answerSpeech(original));
    session.clock.after(1400, () => advance());
    return;
  }
  session.item = sc.item;
  session.hint = sc.hint;
  session.locked = false;
  saveResume();
  renderPlay();
  setFeedback(screen, "again", "Look again.");
  speak(sc.hint || "Look again.");
}

function startLesson(id, fresh) {
  const lesson = lessonById(id);
  const c = courseState();
  if (!lesson || !c) return showMap();
  const status = lessonStatus(playableLessons(), c, id);
  if (status === "locked") return showMap();
  if (session && session.clock) session.clock.clear();
  const saved = !fresh && c.resume && c.resume.lessonId === id ? c.resume : null;
  session = {
    lesson,
    attemptId: saved ? saved.attemptId : Math.random().toString(36).slice(2, 8),
    index: saved ? saved.index : 0,
    difficulty: saved ? saved.difficulty : ((c.streak || 0) >= 4 ? 2 : 1),
    diffStreak: saved ? saved.diffStreak || 0 : 0,
    misses: saved ? saved.misses || 0 : 0,
    firstCorrect: saved ? saved.firstCorrect || 0 : 0,
    resolved: saved ? saved.resolved || 0 : 0,
    helped: saved ? saved.helped || 0 : 0,
    seed: saved ? saved.seed : hashString(lesson.id + ":demo"),
    phase: saved ? saved.phase : "demo",
    draft: saved ? saved.draft : null,
    paused: false,
    locked: false,
    hint: null,
    reveal: false,
    pending: null,
    savedDone: false,
    result: null,
    clock: createClock(),
    item: null,
  };
  if (session.phase === "demo") {
    session.seed = hashString(lesson.id + ":demo");
    session.item = generate(specFor(lesson), session.seed, 1);
  } else {
    if (session.resolved >= lesson.practice) {
      session.phase = "demo";
      session.index = 0;
      session.resolved = 0;
      session.helped = 0;
      session.firstCorrect = 0;
      session.misses = 0;
      session.seed = hashString(lesson.id + ":demo");
      session.item = generate(specFor(lesson), session.seed, 1);
    } else loadItem();
  }
  saveResume();
  renderPlay();
}

function renderCelebrate() {
  if (session && session.clock) session.clock.clear();
  hideOverlay();
  const result = session.result || { stars: 1, mastered: false };
  const next = nextOpen();
  const again = session.lesson.boss && !result.mastered;
  const card = h("section", { class: "celebrate", "data-testid": "celebrate" },
    pip("cheer"),
    h("h2", { text: again ? "Nice try" : "You did it!" }),
    stars(result.stars),
    h("div", { class: "stickerpop" }, iconEl(session.lesson.sticker)),
    h("p", { class: "kidline", text: again ? "Play the check again to open the next land." : "A sticker for you." }),
    again
      ? h("button", { type: "button", class: "go", "data-testid": "again", text: "Try again" })
      : null,
    next && !again ? h("a", { class: "go", href: "#/play/" + next, "data-testid": "next", text: "Next" }) : null,
    h("a", { class: "btn", href: "#/", text: "Map" })
  );
  screen.replaceChildren(card);
  const againBtn = card.querySelector('[data-testid="again"]');
  if (againBtn) againBtn.addEventListener("click", () => startLesson(session.lesson.id, true));
  burst(card);
  playWin();
  speak(again ? "Nice try. You can play it again." : "You did it!");
}

function nextOpen() {
  const list = playableLessons();
  const i = list.findIndex((l) => l.id === session.lesson.id);
  if (i < 0 || i + 1 >= list.length) return null;
  const id = list[i + 1].id;
  return lessonStatus(list, courseState(), id) === "locked" ? null : id;
}

function stars(n) {
  const row = h("div", { class: "starrow", "data-testid": "stars", "data-stars": String(n) });
  for (let i = 0; i < 3; i++) {
    const s = h("span", { class: "star" + (i < n ? " on" : "") });
    s.innerHTML = uiIcon("star");
    row.appendChild(s);
  }
  return row;
}

function burst(parent) {
  const layer = h("div", { class: "confetti", "aria-hidden": "true" });
  for (let i = 0; i < 18; i++) {
    const bit = h("i", { class: "cf cf-" + (i % 6) });
    bit.style.left = (8 + (i * 5) % 84) + "%";
    bit.style.animationDelay = (i * 0.04) + "s";
    layer.appendChild(bit);
  }
  parent.appendChild(layer);
}

function showMap() {
  dropSession();
  const p = profile();
  const c = courseState();
  const list = playableLessons();
  const resume = c && c.resume && lessonById(c.resume.lessonId);
  const top = h("div", { class: "who" },
    h("button", { type: "button", class: "avatar", "data-testid": "switch" }, avatarEl(p.avatar)),
    h("div", null, h("strong", { text: p.name }), h("div", { class: "small", text: "Kindergarten Math" }))
  );
  top.querySelector("button").addEventListener("click", () => { location.hash = "#/profiles"; });
  const trail = h("ol", { class: "trail" });
  course.units.forEach((unit) => {
    if (unit.status !== "trial") return;
    trail.appendChild(h("li", { class: "ubanner ac-" + unit.accent }, h("h2", { text: unit.kid })));
    unit.lessons.forEach((lesson) => {
      const full = list.find((l) => l.id === lesson.id);
      const status = lessonStatus(list, c, lesson.id);
      const open = status !== "locked";
      const node = open
        ? h("a", { class: "node " + status, href: "#/play/" + lesson.id, "data-testid": "lesson-" + lesson.id, "data-state": status })
        : h("div", { class: "node locked", "data-testid": "lesson-" + lesson.id, "data-state": "locked" });
      const mark = h("span", { class: "mark" });
      mark.innerHTML = svg(lesson.sticker);
      node.appendChild(mark);
      node.appendChild(h("span", { class: "ntitle", text: lesson.title }));
      if (c.stars[lesson.id]) node.appendChild(stars(c.stars[lesson.id]));
      if (!open) {
        const lock = h("span", { class: "lock", "aria-hidden": "true" });
        lock.innerHTML = uiIcon("lock");
        node.appendChild(lock);
      }
      trail.appendChild(h("li", null, node));
    });
  });
  const later = h("section", { class: "later" }, h("h2", { text: "Later this year" }));
  course.units.filter((u) => u.status === "soon").forEach((unit) => {
    const card = h("article", { class: "soon ac-" + unit.accent, "data-testid": "soon-" + unit.id },
      h("h3", { text: unit.kid }),
      h("p", { class: "small", text: unit.title })
    );
    const lock = h("span", { class: "lock", "aria-hidden": "true" });
    lock.innerHTML = uiIcon("lock");
    card.appendChild(lock);
    later.appendChild(card);
  });
  const cont = resume
    ? h("a", { class: "go", href: "#/play/" + resume.id, "data-testid": "continue", text: "Continue" })
    : null;
  const tools = h("div", { class: "maptools" },
    h("a", { class: "btn", href: "#/stickers", text: "Stickers" }),
    h("a", { class: "btn", href: "#/parent", "data-testid": "grownups", text: "Grown-ups" })
  );
  screen.replaceChildren(h("div", { class: "map" }, top, cont, trail, later, tools));
}

function showStickers() {
  dropSession();
  const c = courseState();
  const owned = {};
  (c.stickers || []).forEach((id) => { owned[id] = true; });
  const grid = h("div", { class: "stickers" });
  const seen = {};
  playableLessons().forEach((l) => {
    if (seen[l.sticker]) return;
    seen[l.sticker] = true;
    const cell = h("div", { class: "sticker" + (owned[l.sticker] ? " got" : "") });
    cell.appendChild(iconEl(l.sticker));
    grid.appendChild(cell);
  });
  screen.replaceChildren(h("section", { class: "sheet" },
    h("a", { class: "btn", href: "#/", text: "Map" }),
    h("h2", { text: "Stickers" }),
    grid
  ));
}

function showProfiles() {
  dropSession();
  const wrap = h("section", { class: "sheet", "data-testid": "profiles" });
  wrap.appendChild(h("h2", { text: "Who is playing?" }));
  const grid = h("div", { class: "faces" });
  Object.keys(state.profiles).forEach((id) => {
    const p = state.profiles[id];
    const b = h("button", { type: "button", class: "face", "data-testid": "profile-" + id }, avatarEl(p.avatar), h("span", { text: p.name }));
    b.addEventListener("click", () => {
      state.activeId = id;
      persist();
      if ((location.hash || "#/") !== "#/") location.hash = "#/";
      else showMap();
    });
    grid.appendChild(b);
  });
  wrap.appendChild(grid);
  if (Object.keys(state.profiles).length < 6) wrap.appendChild(newFace());
  screen.replaceChildren(wrap);
}

function newFace() {
  let avatar = DEFAULT_AVATAR;
  const box = h("form", { class: "newface" });
  const faces = h("div", { class: "faces" });
  AVATARS.forEach((id) => {
    const b = h("button", { type: "button", class: "face" + (id === avatar ? " on" : ""), "data-testid": "avatar-" + id, "aria-label": AVATAR_NAMES[id], "aria-pressed": id === avatar ? "true" : "false" });
    b.appendChild(avatarEl(id));
    b.addEventListener("click", () => {
      avatar = id;
      faces.querySelectorAll(".face").forEach((n) => { n.classList.remove("on"); n.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      b.classList.add("on");
    });
    faces.appendChild(b);
  });
  const name = h("input", { class: "name", "data-testid": "name", maxlength: "16", "aria-label": "Name", placeholder: "Name" });
  const go = h("button", { type: "submit", class: "go", "data-testid": "play", text: "Play" });
  box.appendChild(faces);
  box.appendChild(name);
  box.appendChild(go);
  box.addEventListener("submit", (e) => {
    e.preventDefault();
    const picked = avatarId(avatar);
    const label = name.value.trim() || picked.charAt(0).toUpperCase() + picked.slice(1);
    state = createProfile(state, { name: label, avatar: picked });
    persist();
    if ((location.hash || "#/") !== "#/") location.hash = "#/";
    else showMap();
  });
  return box;
}

function showGate() {
  dropSession();
  const wrap = h("section", { class: "sheet", "data-testid": "gate" });
  wrap.appendChild(h("a", { class: "btn", href: "#/", text: "Map" }));
  wrap.appendChild(h("h2", { text: "Grown-ups" }));
  wrap.appendChild(h("p", { class: "kidline", text: "Hold the button." }));
  const bar = h("div", { class: "holdbar", "aria-hidden": "true" }, h("span"));
  const hold = h("button", { type: "button", class: "go hold", "data-testid": "hold", text: "Hold" });
  wrap.appendChild(bar);
  wrap.appendChild(hold);
  screen.replaceChildren(wrap);
  pressAndHold(hold, bar.querySelector("span"), 3000, () => askAdult(wrap));
}

function askAdult(wrap) {
  const q = adultQuestion();
  wrap.replaceChildren(
    h("a", { class: "btn", href: "#/", text: "Map" }),
    h("h2", { text: "Grown-ups" }),
    h("p", { "data-testid": "question", text: q.text }),
    h("form", { class: "adult", "data-testid": "adult" },
      h("input", { "data-testid": "adult-answer", inputmode: "numeric", "aria-label": "Answer", autocomplete: "off" }),
      h("button", { type: "submit", class: "go", text: "Enter" })
    )
  );
  const form = wrap.querySelector("form");
  let misses = 0;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const value = Number(form.querySelector("input").value);
    if (value === q.value) showParent();
    else {
      misses++;
      form.querySelector("input").value = "";
      if (misses >= 3) showMap();
    }
  });
}

function adultQuestion() {
  const kind = Math.floor(Math.random() * 3);
  if (kind === 0) {
    const a = 11 + Math.floor(Math.random() * 30);
    const b = 8 + Math.floor(Math.random() * 20);
    return { text: "What is " + a + " + " + b + "?", value: a + b };
  }
  if (kind === 1) {
    const lo = 8 + Math.floor(Math.random() * 20);
    const hi = lo + 12 + Math.floor(Math.random() * 20);
    return { text: "What is " + hi + " − " + lo + "?", value: hi - lo };
  }
  const a = 6 + Math.floor(Math.random() * 4);
  const b = 6 + Math.floor(Math.random() * 4);
  return { text: "What is " + a + " × " + b + "?", value: a * b };
}

function showParent() {
  const p = profile();
  const c = courseState();
  const rows = SKILLS.map((s) => {
    const stat = (c.skills && c.skills[s.id]) || { items: 0, correct: 0, first: 0 };
    const pct = stat.items ? Math.round((stat.correct / stat.items) * 100) : 0;
    return h("div", { class: "skill" },
      h("div", { class: "skillh" }, h("span", { text: s.label }), h("span", { text: stat.items ? pct + "%" : "Not yet" })),
      h("div", { class: "holdbar" }, h("span", { style: "width:" + pct + "%" }))
    );
  });
  const minutes = Math.floor((c.timeMs || 0) / 60000);
  const seconds = Math.floor((c.timeMs || 0) / 1000) % 60;
  const time = minutes ? minutes + " min" : seconds + " sec";
  const exp = h("textarea", { "data-testid": "export", readonly: "readonly" });
  exp.value = exportText(state);
  const imp = h("textarea", { "data-testid": "import", "aria-label": "Progress code" });
  const note = h("p", { class: "small", "data-testid": "import-note" });
  const load = h("button", { type: "button", class: "btn", "data-testid": "load", text: "Load code" });
  load.addEventListener("click", () => {
    try {
      state = importText(imp.value);
      persist();
      note.textContent = "Loaded.";
      showParent();
    } catch (e) {
      note.textContent = "That code cannot be used.";
    }
  });
  const reset = h("button", { type: "button", class: "btn danger", "data-testid": "reset", text: "Erase progress" });
  reset.addEventListener("click", () => confirmReset());
  screen.replaceChildren(h("section", { class: "sheet", "data-testid": "parent" },
    h("a", { class: "btn", href: "#/", text: "Map" }),
    h("h2", { text: p.name }),
    h("p", { "data-testid": "time", text: "Time played: " + time }),
    h("p", { class: "small", text: "Best streak " + (c.bestStreak || 0) + ". Stars stay when a lesson is replayed." }),
    h("div", { class: "skills" }, rows),
    h("h3", { text: "Move to another device" }),
    exp,
    imp,
    load,
    note,
    reset
  ));
}

function confirmReset() {
  const wrap = h("section", { class: "sheet", "data-testid": "reset-confirm" });
  wrap.appendChild(h("h2", { text: "Erase progress?" }));
  wrap.appendChild(h("p", { text: "Hold to erase this player's lessons. This cannot be undone." }));
  const bar = h("div", { class: "holdbar" }, h("span"));
  const hold = h("button", { type: "button", class: "go danger", "data-testid": "hold-reset", text: "Hold to erase" });
  const back = h("button", { type: "button", class: "btn", text: "Back" });
  back.addEventListener("click", () => showParent());
  wrap.appendChild(bar);
  wrap.appendChild(hold);
  wrap.appendChild(back);
  screen.replaceChildren(wrap);
  pressAndHold(hold, bar.querySelector("span"), 3000, () => {
    profile().courses["math-k"] = emptyCourse();
    persist();
    showParent();
  });
}

function pressAndHold(button, bar, ms, done) {
  let running = false;
  let start = 0;
  let raf = 0;
  function frame(t) {
    if (!running) return;
    const p = Math.min(1, (t - start) / ms);
    bar.style.width = (p * 100) + "%";
    if (p >= 1) { running = false; done(); return; }
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    bar.style.width = "0%";
  }
  button.addEventListener("pointerdown", (e) => {
    if (e.button != null && e.button !== 0) return;
    running = true;
    start = performance.now();
    try { button.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    raf = requestAnimationFrame(frame);
  });
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointercancel", stop);
}

function dropSession() {
  if (session && session.clock) session.clock.clear();
  session = null;
  hideOverlay();
  cancelSpeech();
}

function pip(mood) {
  const node = h("div", { class: "pip big" });
  node.innerHTML = mascot(mood);
  return node;
}

function iconEl(name) {
  const span = h("span", { class: "icon ink-green sz-lg" });
  span.innerHTML = svg(name);
  return span;
}

function avatarEl(id) {
  const span = h("span", { class: "icon ink-green sz-lg" });
  span.innerHTML = avatarSvg(id);
  return span;
}

function route() {
  if (!profile()) return showProfiles();
  const hash = location.hash || "#/";
  if (hash.indexOf("#/play/") === 0) return startLesson(decodeURIComponent(hash.slice(7)), false);
  dropSession();
  if (hash === "#/stickers") return showStickers();
  if (hash === "#/parent") return showGate();
  if (hash === "#/profiles") return showProfiles();
  showMap();
}

function wireMute() {
  const button = document.getElementById("mute");
  if (!button) return;
  function on() {
    try { return localStorage.getItem("learn-mute") === "1"; } catch (e) { return false; }
  }
  function paint() {
    const muted = on();
    setSfxMuted(muted);
    setSpeechMuted(muted);
    button.innerHTML = uiIcon(muted ? "mute" : "speaker");
    button.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
    button.setAttribute("aria-pressed", muted ? "true" : "false");
  }
  paint();
  button.addEventListener("click", () => {
    try { localStorage.setItem("learn-mute", on() ? "0" : "1"); } catch (e) { /* ignore */ }
    if (!on()) cancelSpeech();
    paint();
  });
}

document.addEventListener("pointerdown", () => unlockSfx(), { once: false });
wireMute();
setInterval(() => {
  const now = performance.now();
  const dt = now - tickAt;
  tickAt = now;
  if (!session || session.paused || session.savedDone || document.hidden) return;
  const c = courseState();
  if (!c) return;
  c.timeMs = (c.timeMs || 0) + dt;
}, 1000);
window.addEventListener("hashchange", route);
route();
