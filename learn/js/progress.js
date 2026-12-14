/** Pure progress rules. The UI saves whatever these return. */

export function emptyCourse() {
  return {
    stars: {},
    completed: {},
    mastered: {},
    skills: {},
    stickers: [],
    streak: 0,
    bestStreak: 0,
    timeMs: 0,
    resume: null,
  };
}

export function starsFor(firstTry, total) {
  if (total <= 0) return 1;
  if (firstTry >= total) return 3;
  if (firstTry * 2 >= total) return 2;
  return 1;
}

/** Mastery gate: at least 75% solved without the answer being shown. */
export function bossPassed(unhelped, total) {
  return total > 0 && unhelped / total >= 0.75;
}

export function nextDifficulty(difficulty, diffStreak, firstTry) {
  let d = clamp(difficulty);
  let s = firstTry ? (diffStreak || 0) + 1 : 0;
  if (!firstTry) d = Math.max(1, d - 1);
  else if (s >= 2) {
    d = Math.min(3, d + 1);
    s = 0;
  }
  return { difficulty: d, diffStreak: s };
}

function clamp(n) {
  const d = n | 0;
  if (d < 1) return 1;
  if (d > 3) return 3;
  return d;
}

/**
 * lessons: playable lessons in order.
 * progress: a course blob.
 * Returns locked | open | done | retry | mastered.
 */
export function lessonStatus(lessons, progress, lessonId) {
  const list = lessons || [];
  const i = list.findIndex((l) => l.id === lessonId);
  if (i < 0) return "locked";
  const lesson = list[i];
  const completed = progress && progress.completed ? progress.completed : {};
  const mastered = progress && progress.mastered ? progress.mastered : {};
  let open = false;
  if (i === 0) open = true;
  else {
    const prev = list[i - 1];
    open = prev.boss ? !!mastered[prev.id] : !!completed[prev.id];
  }
  if (!open) return "locked";
  if (lesson.boss && mastered[lessonId]) return "mastered";
  if (lesson.boss && completed[lessonId]) return "retry";
  if (completed[lessonId]) return "done";
  return "open";
}

export function applyResolved(course, ev) {
  const skills = Object.assign({}, course.skills);
  const prev = skills[ev.skill] || { items: 0, correct: 0, first: 0 };
  skills[ev.skill] = {
    items: prev.items + 1,
    correct: prev.correct + (ev.helped ? 0 : 1),
    first: prev.first + (ev.firstTry ? 1 : 0),
  };
  const streak = ev.firstTry ? (course.streak || 0) + 1 : 0;
  return Object.assign({}, course, {
    skills,
    streak,
    bestStreak: Math.max(course.bestStreak || 0, streak),
  });
}

export function completeLesson(course, ev) {
  const stars = Object.assign({}, course.stars);
  stars[ev.lessonId] = Math.max(stars[ev.lessonId] || 0, ev.stars || 1);
  const completed = Object.assign({}, course.completed);
  completed[ev.lessonId] = true;
  const mastered = Object.assign({}, course.mastered);
  if (ev.mastered) mastered[ev.lessonId] = true;
  const stickers = course.stickers.slice();
  if (ev.sticker && stickers.indexOf(ev.sticker) < 0) stickers.push(ev.sticker);
  return Object.assign({}, course, {
    stars,
    completed,
    mastered,
    stickers,
    resume: null,
  });
}
