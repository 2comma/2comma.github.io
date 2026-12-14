import test from "node:test";
import assert from "node:assert/strict";
import { generate, grade, applyScaffold, problems } from "../js/generators.js";
import { course, playableLessons, trialMinutes, specFor } from "../js/curriculum.js";
import { lessonStatus, starsFor, bossPassed, nextDifficulty, applyResolved, completeLesson, emptyCourse } from "../js/progress.js";
import { missingIcons, hasIcon } from "../js/icons.js";
import { normalize, exportText, importText, createProfile, emptyState } from "../js/store.js";
import { hashString } from "../js/rng.js";

const lessons = playableLessons();

test("every picture used by a generator exists", () => {
  assert.deepEqual(missingIcons(), []);
});

test("trial length is about an hour to two hours at a child pace", () => {
  const minutes = trialMinutes();
  assert.ok(minutes >= 60 && minutes <= 120, "minutes " + minutes);
  assert.equal(lessons.length, 17);
});

test("map follows Dimensions order and locks the rest of the year", () => {
  assert.equal(course.units[0].source, "Dimensions Math KA, Chapter 1");
  assert.equal(course.units[1].source, "Dimensions Math KA, Chapter 2");
  assert.equal(course.units[2].source, "Dimensions Math KA, Chapter 3");
  const soon = course.units.filter((u) => u.status === "soon");
  assert.ok(soon.length >= 12);
  soon.forEach((u) => {
    assert.equal(u.lessons.length, 0);
    assert.ok(u.source);
    assert.ok(u.objective);
  });
  assert.ok(course.units.some((u) => u.title === "Number Bonds" && u.status === "soon"));
  assert.ok(course.units.some((u) => u.title === "Numbers to 100" && u.status === "soon"));
});

test("stickers and skills have art", () => {
  lessons.forEach((l) => assert.ok(hasIcon(l.sticker), l.sticker));
});

test("every lesson generator is valid across seeds and difficulties", () => {
  lessons.forEach((lesson) => {
    const spec = specFor(lesson);
    for (let difficulty = 1; difficulty <= 3; difficulty++) {
      for (let seed = 1; seed <= 40; seed++) {
        const item = generate(spec, seed + difficulty * 1000, difficulty);
        assert.deepEqual(problems(item), [], lesson.id + " d" + difficulty + " s" + seed);
        assert.equal(grade(item, right(item)), true, lesson.id);
        wrongs(item).forEach((bad) => {
          assert.equal(grade(item, bad), false, lesson.id + " accepted " + JSON.stringify(bad));
        });
        const again = generate(spec, seed + difficulty * 1000, difficulty);
        assert.equal(JSON.stringify(again), JSON.stringify(item));
      }
    }
  });
});

test("a scaffold never reveals on the first miss and keeps a distractor", () => {
  lessons.forEach((lesson) => {
    const spec = specFor(lesson);
    for (let seed = 1; seed <= 15; seed++) {
      const item = generate(spec, seed + 77, 3);
      const first = applyScaffold(item, 1);
      assert.equal(first.reveal, false);
      assert.ok(first.hint);
      assert.equal(grade(first.item, right(first.item)), true);
      if (item.type === "pick" || item.type === "pattern") {
        const choices = first.item.choices;
        assert.ok(choices.length >= 2);
        assert.ok(choices.some((c) => c.id !== item.answer));
        assert.ok(choices.some((c) => c.id === item.answer));
      }
      const third = applyScaffold(item, 3);
      assert.equal(third.reveal, true);
      assert.equal(grade(third.item, right(item)), true);
    }
  });
});

test("lesson gates follow mastery, not just completion", () => {
  const ids = lessons.map((l) => l.id);
  let progress = emptyCourse();
  assert.equal(lessonStatus(lessons, progress, ids[0]), "open");
  assert.equal(lessonStatus(lessons, progress, ids[1]), "locked");
  progress = completeLesson(progress, { lessonId: ids[0], stars: 2, sticker: "leaf" });
  assert.equal(lessonStatus(lessons, progress, ids[1]), "open");
  const boss = lessons.find((l) => l.id === "u1-boss");
  const beforeBoss = lessons[lessons.indexOf(boss) - 1];
  lessons.slice(0, lessons.indexOf(boss)).forEach((l) => {
    progress = completeLesson(progress, { lessonId: l.id, stars: 1, sticker: l.sticker });
  });
  assert.equal(lessonStatus(lessons, progress, beforeBoss.id), "done");
  assert.equal(lessonStatus(lessons, progress, "u1-boss"), "open");
  progress = completeLesson(progress, { lessonId: "u1-boss", stars: 2, mastered: false, sticker: "crown" });
  assert.equal(lessonStatus(lessons, progress, "u1-boss"), "retry");
  assert.equal(lessonStatus(lessons, progress, "u2-count"), "locked");
  progress = completeLesson(progress, { lessonId: "u1-boss", stars: 1, mastered: true, sticker: "crown" });
  assert.equal(lessonStatus(lessons, progress, "u2-count"), "open");
  assert.equal(lessonStatus(lessons, progress, "u1-boss"), "mastered");
});

test("a saved seed survives export and import", () => {
  const seed = hashString("attempt:u1-left:0");
  assert.ok(seed > 100000000);
  let state = createProfile(emptyState(), { id: "p1", name: "Fox", avatar: "fox" });
  state.profiles.p1.courses["math-k"].resume = {
    lessonId: "u1-left",
    attemptId: "abc",
    index: 1,
    difficulty: 2,
    diffStreak: 1,
    misses: 1,
    firstCorrect: 1,
    resolved: 1,
    helped: 0,
    seed,
    phase: "play",
    draft: null,
  };
  const again = importText(exportText(state));
  assert.equal(again.profiles.p1.courses["math-k"].resume.seed, seed);
  assert.equal(again.profiles.p1.name, "Fox");
  const dirty = normalize({ version: 1, profiles: { "__proto__": { name: "nope" }, "ok": { name: "<b>Ada" } } });
  assert.equal(Object.hasOwn(dirty.profiles, "__proto__"), false);
  assert.equal(dirty.profiles.ok.name, "bAda");
});

test("stars, boss bar, and difficulty adapt without punishing a retry", () => {
  assert.equal(starsFor(4, 4), 3);
  assert.equal(starsFor(2, 4), 2);
  assert.equal(starsFor(1, 4), 1);
  assert.equal(starsFor(6, 6), 3);
  assert.equal(bossPassed(5, 6), true);
  assert.equal(bossPassed(4, 6), false);
  let step = nextDifficulty(1, 0, true);
  step = nextDifficulty(step.difficulty, step.diffStreak, true);
  assert.equal(step.difficulty, 2);
  step = nextDifficulty(3, 1, false);
  assert.equal(step.difficulty, 2);
  const course = applyResolved(emptyCourse(), { skill: "count-to-5", firstTry: true, helped: false });
  assert.equal(course.skills["count-to-5"].first, 1);
  assert.equal(course.streak, 1);
  const missed = applyResolved(course, { skill: "count-to-5", firstTry: false, helped: true });
  assert.equal(missed.streak, 0);
  assert.equal(missed.skills["count-to-5"].correct, 1);
  assert.equal(missed.skills["count-to-5"].items, 2);
});

function right(item) {
  if (item.type === "frame") return item.target;
  if (item.type === "bond") return item.answer;
  if (item.type === "sort") {
    const map = {};
    item.objects.forEach((o) => { map[o.id] = o.bin; });
    return map;
  }
  return item.answer;
}

function wrongs(item) {
  if (item.type === "pick" || item.type === "pattern") {
    return item.choices.filter((c) => c.id !== item.answer).map((c) => c.id);
  }
  if (item.type === "tap") {
    if (item.mode === "compare") {
      const ids = item.groups.map((g) => g.id).concat(["same"]);
      return ids.filter((id) => id !== item.answer);
    }
    if (item.mode === "match-count") {
      return item.groups.map((g) => g.id).filter((id) => id !== item.answer);
    }
    return item.objects.map((o) => o.id).filter((id) => id !== item.answer);
  }
  if (item.type === "frame") {
    const bad = item.target === 0 ? 1 : item.target - 1;
    return [bad];
  }
  if (item.type === "bond") return [item.answer - 1];
  if (item.type === "sort") {
    const map = {};
    item.objects.forEach((o) => { map[o.id] = o.bin; });
    const a = item.objects[0];
    const b = item.objects.find((o) => o.bin !== a.bin);
    map[a.id] = b.bin;
    return [map];
  }
  return [];
}

test("open line shapes use the stroked class, so they are visible", async () => {
  const { svg } = await import("../js/icons.js");
  const { ICON_IDS } = await import("../js/generators.js");
  ICON_IDS.forEach((id) => {
    const art = svg(id);
    const cuts = art.match(/<path class="cut"[^>]*>/g) || [];
    cuts.forEach((tag) => {
      const d = (tag.match(/ d="([^"]+)"/) || [])[1] || "";
      assert.ok(/[zZ]\s*$/.test(d), id + " has an open cut path that would not draw; use class cl");
    });
  });
});

test("a match question never offers a look-alike partner", () => {
  const spec = { gen: "match", params: { skill: "match-pairs" } };
  for (let seed = 1; seed <= 400; seed++) {
    for (const d of [1, 2, 3]) {
      const item = generate(spec, seed, d);
      assert.deepEqual(problems(item), []);
    }
  }
});
