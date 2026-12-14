import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { generate, applyScaffold } from "../js/generators.js";
import { playableLessons, specFor } from "../js/curriculum.js";
import { teachSpeech } from "../js/activities.js";
import { clipFor, clipId } from "../js/speech.js";
import { CLIPS } from "../js/voice-clips.js";

const audioDir = new URL("../audio/", import.meta.url);

function spokenLines(seeds) {
  const lines = new Set();
  const add = (t) => { if (t) lines.add(String(t)); };
  for (const lesson of playableLessons()) {
    const spec = specFor(lesson);
    for (let d = 1; d <= 3; d++) {
      for (let i = 0; i < seeds; i++) {
        const item = generate(spec, (i * 2654435761 + d * 97) >>> 0, d);
        add(item.speak); add(item.hint1); add(item.hint2); add(teachSpeech(item));
        for (const m of [1, 2, 3]) add(applyScaffold(item, m).hint);
      }
    }
  }
  const main = readFileSync(new URL("../js/main.js", import.meta.url), "utf8");
  for (const m of main.matchAll(/speak\("([^"]+)"\)/g)) add(m[1]);
  for (const m of main.matchAll(/speak\(\w+ \? "([^"]+)" : "([^"]+)"\)/g)) { add(m[1]); add(m[2]); }
  const fixed = main.match(/FIXED_LINES = \[([^\]]+)\]/);
  for (const m of fixed[1].matchAll(/"([^"]+)"/g)) add(m[1]);
  return lines;
}

test("every line the lessons can speak has a recorded clip", () => {
  const missing = [...spokenLines(1500)].filter((t) => !clipFor(t));
  assert.deepEqual(missing, []);
});

test("every clip id has a file and every file is listed", () => {
  const files = readdirSync(audioDir).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, 8));
  assert.deepEqual([...files].sort(), [...CLIPS].sort());
  for (const id of CLIPS) assert.ok(existsSync(new URL(id + ".mp3", audioDir)), id);
});

test("clip ids are 8 hex digits of the text hash", () => {
  assert.match(clipId("Yes!"), /^[0-9a-f]{8}$/);
  assert.ok(clipFor("Yes!"));
  assert.equal(clipFor("A line nobody recorded."), null);
});
