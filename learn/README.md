# TwoComma Learn

Two courses, in the browser: kindergarten math, and **Hangar 9: Aerospace STEM Academy** (Grade 9 · Semester 1). Nothing is loaded from another site, and both use system fonts. Progress stays in `localStorage` on the device.

Open it at [/learn/](./index.html). Kindergarten math is at [/learn/math/k/](./math/k/index.html). Hangar 9 is at [/learn/hangar9/grade-9-s1/](./hangar9/grade-9-s1/index.html).

## Kindergarten math

The first course follows **Singapore Math** kindergarten and is a trial of about **140 minutes** of play (Dimensions Math KA, Chapters 1 to 5).

## What a child can do

- Pick a picture name. Several children can share one device. There is no account.
- Walk a level path. Lessons unlock in order. The next land opens when the unit check is passed (at least 8 of 10 without being shown the answer).
- Hear every prompt in a recorded voice. A speaker button repeats it. A mute button silences auto-speech and sounds. The speaker button still reads the line.
- Pause, leave, and come back. The same question is restored, including a hint already earned. Stars and stickers are kept.
- A grown-up holds the Grown-ups button, then answers an adult arithmetic question. That page shows skill bars, time played, erase, and a JSON code to move progress to another device.

Questions are generated, so a replay is not the same set. A run of first-try answers gets harder. A miss gives a hint and, on the first miss, never shows the answer. After three misses the answer is shown and that item does not count as mastered.

## Layout

| Path | Role |
|---|---|
| `index.html` | Platform home. Math K and Hangar 9 are open. Other subjects are marked soon. |
| `hangar9/grade-9-s1/index.html` | Hangar 9: Aerospace STEM Academy, Grade 9 · Semester 1. Static page with `./styles.css` and `./app.js`. |
| `math/k/index.html` | Kindergarten math. `data-course="math-k"`. |
| `css/base.css` | TwoComma tokens, light and dark, header. System fonts, so it works offline. |
| `css/learn.css` | Kid layout. Colours come from the tokens. |
| `js/registry.js` | Course plug-in list. |
| `js/curriculum.js` | The kindergarten map, lessons, and minute estimates. |
| `js/generators.js` | Pure question generators and the answer check. |
| `js/activities.js` | Renders one question. Pointer events cover mouse and touch. |
| `js/main.js` | Map, play, pause, profiles, grown-up page. |
| `js/store.js` | Profiles, autosave, export and import. |
| `js/progress.js` | Stars, mastery gate, difficulty. |
| `js/speech.js` | Plays the recorded line for a text, one at a time. Device voice only if a line has no clip. |
| `js/voice-clips.js` | Generated list of recorded line ids. |
| `audio/*.mp3` | One clip per spoken line, named by `hashString(text)` as 8 hex digits. |
| `tests/voice.test.mjs` | Every line the lessons can say has a clip, and every clip is listed. |
| `tests/generators.test.mjs` | Node tests. No browser. |
| `tests/e2e.mjs` | Browser tests. Needs Playwright and a local static server. |

## Add a course

1. Add a module that exports `course`, `playableLessons`, `lessonById`, `specFor`, and `SKILLS`, in the same shape as `js/curriculum.js`.
2. Register it in `js/registry.js`.
3. Add a page, for example `learn/math/1/index.html`, copied from `math/k/index.html`, with `data-course` set to the new id.
4. Add a card on `learn/index.html`.
5. New question types go in `js/generators.js` (keep them pure) and `js/activities.js`. `specFor` points a lesson at a generator name. `problems()` must accept every item the generator returns, and `grade()` is the only answer check.

Do not add a CDN, a font host, analytics, or a backend. The work network this site is used on blocks most other domains.

## Trial, about 140 minutes

Every lesson is a short demo, then 10 fresh questions (the unit checks are 10 too), then a sticker. Estimates are a first play at a 5 to 6 year old pace with the voice on: about 14 to 20 seconds for a tap question and 30 to 40 seconds for a drag or fill question, plus 15% for misses and pauses. They are computed in js/curriculum.js (estimateMinutes), not guessed. A retry makes it longer.

### Unit 1. Sort Garden — Match, Sort, and Classify (27 min)

Dimensions Math KA, Chapter 1. Earlybird Kindergarten Mathematics Standards Edition, Book A Unit 1.

| Lesson | Minutes | What the child does |
|---|---|---|
| Left and right | 3 | Tap the picture on the left or the right. |
| Which is different? | 4 | Tap the one that does not match. |
| Sort | 8 | Drag by color, shape, or size. |
| What repeats? | 4 | Finish an AB, ABC, or AABB pattern. Earlybird teaches patterns as Book A Unit 6. This is the first slice. The rest of that unit is still locked. |
| What goes together? | 3 | Pick the partner (sock and shoe, and so on). |
| Garden check | 5 | Mix of the five. Pass to open Five Pond. |

### Unit 2. Five Pond — Numbers to 5 (30 min)

Dimensions Math KA, Chapter 2. Earlybird Book A Unit 2.

| Lesson | Minutes | What the child does |
|---|---|---|
| Count to 5 | 4 | Count a set, including zero, or match a numeral to a group. |
| See it fast | 4 | A short flash, then say how many (subitizing to 5). |
| Five-frame | 6 | Fill a five-frame, or read one. |
| More or fewer | 4 | Picture graph: more, fewer, or the same. |
| Two parts | 7 | A number bond to 5. Concrete preview of Dimensions Math KB Chapter 8. Bonds through 10 stay locked. |
| Pond check | 5 | Pass to open Ten Orchard. |

### Unit 3. Ten Orchard — Numbers to 10 (25 min)

Dimensions Math KA, Chapter 3. Earlybird Book A Unit 3. Ordinals here are the start of Earlybird Book A Unit 4 (Order).

| Lesson | Minutes | What the child does |
|---|---|---|
| Count to 10 | 4 | Count and match numerals through 10. |
| Ten-frame | 6 | Fill a ten-frame, or read one. |
| First, next, last | 5 | Ordinal places from the top, through 10th on harder items. |
| One more | 5 | A picture story, then a hop on a number line. |
| Orchard check | 5 | Mix of the four. |

### Unit 4. Shape Lake — Shapes and Solids (38 min)

Dimensions Math KA, Chapter 4. Earlybird Book A Unit 5.

| Lesson | Minutes | What the child does |
|---|---|---|
| Curved or flat | 4 | Tap the solid with only flat faces (cube or box) or the one curved all over (sphere). Harder items add a cylinder or cone, which have both. |
| Solid shapes | 4 | Tap the sphere, cube, cylinder, or cone. |
| Closed shapes | 4 | Tap the closed shape, or on harder items the open one (a line with a gap). |
| Name the shape | 4 | Tap the circle, triangle, square, rectangle, or hexagon. Harder items turn and resize them. A square is never shown when the question asks for a rectangle, because a square is also a rectangle. |
| Where is it? | 5 | Tap the thing above, below, or next to the box. |
| Same shape | 4 | Find the copy of a shape that is bigger, smaller, or turned (Lesson 9, Sizes and Shapes). The copy is always an exact scaled or turned copy, never a squarer or longer version. |
| Put shapes together | 5 | Which two shapes make the house, tree, ice cream cone, lollipop, square, or rectangle (Lesson 10, Combine Shapes). Distractors that could also build the picture are left out. |
| Count the shapes | 4 | How many triangles (or circles, squares, hexagons) are in a mix. The step before the chapter's shape graph (Lesson 11). |
| Lake check | 4 | Mix of the eight. Pass to open Measure Meadow. |

### Unit 5. Measure Meadow — Compare Height, Length, Weight, and Capacity (20 min)

Dimensions Math KA, Chapter 5. Earlybird Book A Units 7 to 9. No standard units.

| Lesson | Minutes | What the child does |
|---|---|---|
| Taller or shorter | 4 | Two things on one ground line, or three on harder items (tallest, shortest). |
| Longer or shorter | 4 | Pencils or ribbons that start at the same line. |
| Heavier or lighter | 4 | A balance: the lower side is heavier. Harder items add Same, with a level balance. The blocks are the same size, so only the balance tells. |
| Holds more | 4 | Which jar holds more or less (same jar shape, clearly bigger), or which of two identical glasses has more or less water. |
| Meadow check | 4 | Mix of the four. |

**140 minutes** in all (27 + 30 + 25 + 38 + 20). The map keeps the book's land ids, so Measure Meadow is unit u6 in the code and Pattern Path (u5, Earlybird's pattern unit, which Dimensions spreads through other chapters) stays on the later list.

## The rest of the year

Locked on the map. Order is Dimensions Math KA then KB. Earlybird is the crosswalk, not a second sequence.

| Land | Dimensions Math | Earlybird Standards Edition | Ready for |
|---|---|---|---|
| Pattern Path | Patterns are woven through sorting and shapes, not a KA chapter of their own | Book A Unit 6 Patterns | Longer cores and growing patterns. The trial already starts AB patterns |
| Compare Cove | KA Chapter 6 Comparing Numbers Within 10 | Book A Unit 10 Compare Sets, Book B Unit 11 Compare Numbers | Same, more, fewer, less for sets and numerals |
| Twenty Trail | KB Chapter 7 Numbers to 20 | Book B Unit 12 | Ten and some more, 11–20, order, one more and one less |
| Bond Bridge | KB Chapter 8 Number Bonds | Book B Unit 13 | Bonds for 2 through 10. The trial previews bonds to 5 |
| Add Island | KB Chapter 9 Addition | Book B Unit 14 | Put together and count on, within 10 |
| Take-Away Tunnel | KB Chapter 10 Subtraction | Book B Unit 15 | Take away, take apart, count back, within 10 |
| Story Steps | KB Chapter 11 Addition and Subtraction | Book B Unit 16 | Part-whole stories |
| Hundred Hill | KB Chapter 12 Numbers to 100 | Book B Units 17 and 19 (to 30, then to 100) | Tens, fives, and numbers to 100 |
| Clock Cliff | KB Chapter 13 Time | Book B Unit 18 | Day and night, time to the hour |
| Coin Cove | KB Chapter 14 Money | Book B Unit 20 | Penny 1, nickel 5, dime 10, quarter. This is the US-coin chapter in Dimensions Math KB |

Sources checked against the published tables of contents: Dimensions Math Textbook KA and KB (Singapore Math Inc. / Marshall Cavendish; KB ISBN 9781947226036) and Earlybird Kindergarten Mathematics Standards Edition Textbooks A and B (Marshall Cavendish; Book B ISBN 9780761470168).

Finishing the locked lands is what makes a child ready for **Dimensions Math 1A** and **Primary Mathematics 1A**: numbers to 10 and bonds already fluent, addition and subtraction within 10 with stories, then the grade 1 books move on to 20. This trial covers Dimensions Math KA Chapters 1 to 5. It does not by itself finish kindergarten.

The approach in the trial is CPA: objects first, then frames, bonds, and the number line. Part-whole shows up as "two parts" before the plus sign. The plus sign is a later chapter.

## Hangar 9: Aerospace STEM Academy (Grade 9 · Semester 1)

An interactive aerospace STEM course for Mountlake Terrace High School's Grade 9, Semester 1. It is plain HTML, CSS, and JavaScript: no build step, and relative paths (`./styles.css`, `./app.js`). It loads nothing from another site and uses the system font stacks in `hangar9/grade-9-s1/styles.css`. Progress is saved in `localStorage`, and sound effects are optional and made with Web Audio. An optional zero-login cloud sync is available through a Cloudflare Worker + D1 backend (`https://learn.twocommanews.com/api/v1/sync/:code?app=hangar9-g9-s1`), which future `/learn/` apps such as `math-k` can share; `localStorage` stays the primary store, with full offline fallback if sync is unavailable.

Three bays, nine missions, then a checkride:

- **Bay 01 · Design & CAD** (Intro to Engineering Design, IAR115): Bracket Design Sprint, Blueprint Projection Lab, and SOLIDWORKS Parametric CAD & MTHS Fab Shop Router.
- **Bay 02 · Flight Geometry** (Honors Geometry, Semester 1, Chapters 1 to 6): Paine Field Approach Radar, Autopilot Transform Nav, and Wing Truss Inspector.
- **Bay 03 · Orbital Bio-Pod** (Honors Biology, Semester 1): Membrane Airlock & Osmosis Control, Closed-Loop Bio-Reactor, and Radiation Mitosis Scanner.
- **Semester 1 Checkride:** a 6-station Paine Field Flight Readiness Review.

The `/learn/` home links to it from a Hangar 9 card. Later semesters and grades (Grade 9 Semester 2, Grades 10 to 12) are meant to slot in under `hangar9/` the same way.

## Tests

Generators, answer keys, scaffolds, the mastery gate, and export:

```bash
node --test learn/tests/generators.test.mjs learn/tests/voice.test.mjs
```

Each playable lesson is generated 40 times at each of 3 difficulties. The check requires: the answer matches the objects, exactly one choice is right, a distractor never equals the answer, a sort is a real partition, a bond's parts add up, a pattern has one legal next step, and the spoken line does not give away a hidden answer. A first miss must leave a wrong choice on the screen.

Browser, with the repo served at its root and Playwright installed:

```bash
NODE_PATH=/path/to/node_modules node learn/tests/e2e.mjs
```

That test creates a player, misses once without being shown the answer, pauses, reloads onto the same question, finishes the lesson, drags with touch emulation, checks that a subitizing flash stays frozen while paused, opens the grown-up page, and checks that nothing is requested from another host. It also checks that the page does not scroll sideways at 390 and 1280 in light and dark.

## Gaps

- Units after Measure Meadow, and Pattern Path, are on the map and not playable.
- Shape Lake draws solids flat on the screen. The book starts with real objects to hold and roll, which a screen cannot replace.
- Measure Meadow compares pictures only. Comparing ends that are not lined up, and weighing with real objects, are not in the trial.
- Ordinals are practiced from the top so a phone can show a column without sideways scrolling. The books usually show a left-to-right line.
- Money, when it is built, should follow Dimensions Math KB's US coins. A Singapore-coin variant is not in this trial.
- Speech is pre-recorded (voice created with Grok): 559 clips, one per line the trial can say, about 7.6 MB, fetched from this site only, lesson by lesson. A changed or new spoken line needs a new clip. `tests/voice.test.mjs` fails until it has one, and until then the device voice reads it.
- There is no service worker. After the page has loaded it does not call the network. A refresh while offline needs the browser cache.
