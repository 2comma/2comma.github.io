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

test("trial length: the first 82 minutes plus about an hour of shapes and measuring", () => {
  const minutes = trialMinutes();
  const sum = (prefix) => lessons.filter((l) => l.unitId === prefix).reduce((n, l) => n + l.minutes, 0);
  assert.equal(sum("u1") + sum("u2") + sum("u3"), 82);
  const added = sum("u4") + sum("u6");
  assert.ok(added >= 50 && added <= 70, "added " + added);
  assert.equal(minutes, 82 + added);
  assert.equal(lessons.length, 31);
});

test("map follows Dimensions order and locks the rest of the year", () => {
  assert.equal(course.units[0].source, "Dimensions Math KA, Chapter 1");
  assert.equal(course.units[1].source, "Dimensions Math KA, Chapter 2");
  assert.equal(course.units[2].source, "Dimensions Math KA, Chapter 3");
  const trial = course.units.filter((u) => u.status === "trial").map((u) => u.source);
  assert.deepEqual(trial, [1, 2, 3, 4, 5].map((n) => "Dimensions Math KA, Chapter " + n));
  const soon = course.units.filter((u) => u.status === "soon");
  assert.ok(soon.length >= 10);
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

test("saved progress from the 17-lesson trial is kept, and the new lands open in order", () => {
  const old = ["u1-left", "u1-odd", "u1-sort", "u1-pattern", "u1-match", "u1-boss", "u2-count", "u2-flash", "u2-frame", "u2-graph", "u2-parts", "u2-boss", "u3-count", "u3-frame", "u3-order", "u3-more", "u3-boss"];
  assert.deepEqual(lessons.slice(0, 17).map((l) => l.id), old);
  let p = emptyCourse();
  old.slice(0, 16).forEach((id) => { p = completeLesson(p, { lessonId: id, stars: 3, sticker: "x", mastered: id.endsWith("boss") }); });
  const saved = JSON.parse(JSON.stringify(p));
  old.slice(0, 16).forEach((id) => assert.notEqual(lessonStatus(lessons, p, id), "locked", id));
  assert.equal(lessonStatus(lessons, p, "u3-boss"), "open");
  assert.equal(lessonStatus(lessons, p, "u4-curved"), "locked");
  p = completeLesson(p, { lessonId: "u3-boss", stars: 2, mastered: false, sticker: "crown" });
  assert.equal(lessonStatus(lessons, p, "u4-curved"), "locked", "a failed Orchard check keeps Shape Lake shut");
  p = completeLesson(p, { lessonId: "u3-boss", stars: 2, mastered: true, sticker: "crown" });
  assert.equal(lessonStatus(lessons, p, "u4-curved"), "open");
  assert.equal(lessonStatus(lessons, p, "u4-solid"), "locked");
  old.forEach((id) => assert.equal(p.stars[id] >= saved.stars[id] || !saved.stars[id], true));
  const u4 = lessons.filter((l) => l.unitId === "u4");
  u4.forEach((l) => { p = completeLesson(p, { lessonId: l.id, stars: 1, sticker: l.sticker, mastered: !!l.boss }); });
  assert.equal(lessonStatus(lessons, p, "u6-height"), "open", "Measure Meadow follows Shape Lake (Dimensions KA Chapter 5)");
  assert.equal(lessonStatus(lessons, p, "u6-length"), "locked");
  const soonIds = course.units.filter((u) => u.status === "soon").map((u) => u.id);
  assert.ok(soonIds.includes("u5"));
  assert.ok(lessons.every((l) => !soonIds.includes(l.unitId)));
});

test("an exported code from before the update still loads with every star", () => {
  let state = createProfile(emptyState(), { id: "p9", name: "Ivy", avatar: "owl" });
  const c = state.profiles.p9.courses["math-k"];
  c.completed = { "u1-left": true, "u3-boss": true };
  c.mastered = { "u3-boss": true };
  c.stars = { "u1-left": 3, "u3-boss": 2 };
  c.resume = { lessonId: "u3-more", attemptId: "q", index: 4, difficulty: 2, diffStreak: 0, misses: 0, firstCorrect: 3, resolved: 4, helped: 0, seed: 12345, phase: "play", draft: null };
  const back = importText(exportText(state)).profiles.p9.courses["math-k"];
  assert.deepEqual(back.stars, { "u1-left": 3, "u3-boss": 2 });
  assert.equal(back.resume.lessonId, "u3-more");
  assert.equal(lessonStatus(lessons, back, "u4-curved"), "open");
});

test("flat shapes are named from their corners and sides, in any size or turn", async () => {
  const { makeGeom, classifyGeom, sameShape } = await import("../js/generators.js");
  for (const rot of [0, 20, 45, 90, 160]) {
    for (const scale of [0.55, 0.65, 0.8, 1]) {
      assert.equal(classifyGeom(makeGeom("square", null, rot, scale)), "square");
      for (const a of [1.6, 1.8, 2.2]) assert.equal(classifyGeom(makeGeom("rectangle", a, rot, scale)), "rectangle");
      for (const t of ["equal", "right", "tall"]) assert.equal(classifyGeom(makeGeom("triangle", t, rot, scale)), "triangle");
      assert.equal(classifyGeom(makeGeom("hexagon", null, rot, scale)), "hexagon");
    }
  }
  assert.equal(classifyGeom(makeGeom("circle", null, 0, 1)), "circle");
  assert.equal(classifyGeom({ t: "poly", pts: [[0, 0], [24, 0], [24, 20], [0, 20]] }), "unclear", "a nearly square rectangle is never used");
  assert.equal(sameShape(makeGeom("rectangle", 1.6, 0, 1), makeGeom("rectangle", 2.2, 0, 1)), false);
  assert.equal(sameShape(makeGeom("rectangle", 1.8, 0, 1), makeGeom("rectangle", 1.8, 90, 0.55)), true);
  assert.equal(sameShape(makeGeom("triangle", "equal", 0, 1), makeGeom("triangle", "right", 0, 1)), false);
});

test("shape and measuring items: one right answer, many seeds", () => {
  const gens = ["curved", "solid", "closed", "flat-shape", "where", "same-shape", "combine", "shape-count", "height", "length", "weight", "capacity"];
  gens.forEach((gen) => {
    const spec = lessons.find((l) => l.gen === gen);
    assert.ok(spec, gen);
    for (let d = 1; d <= 3; d++) {
      for (let seed = 1; seed <= 600; seed++) {
        const item = generate(specFor(spec), seed * 7919 + d, d);
        assert.deepEqual(problems(item), [], gen + " d" + d + " s" + seed);
        if (item.mode === "pictures" && item.ask === "shape") {
          const shown = item.objects.map((o) => o.shape);
          if (item.target === "rectangle") assert.ok(!shown.includes("square"), "a square is also a rectangle");
        }
        if (item.mode === "measure") {
          const vals = item.objects.map((o) => o.value);
          const best = item.ask === "more" ? Math.max.apply(null, vals) : Math.min.apply(null, vals);
          assert.equal(item.objects.find((o) => o.id === item.answer).value, best);
        }
        if (item.presentation === "scale" && item.ask !== "same") {
          const low = item.scene.pans.find((p) => p.side === item.low);
          assert.equal(item.answer === low.id, item.ask === "heavier", "the lower pan is the heavier one");
        }
      }
    }
  });
});
