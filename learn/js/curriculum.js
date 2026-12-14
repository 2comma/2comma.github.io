/**
 * Kindergarten map.
 * Spine: Dimensions Math KA/KB (Singapore Math Inc.).
 * Crosswalk: Earlybird Kindergarten Mathematics Standards Edition.
 * Trial lessons are the opening of KA (chapters 1–3). See estimateMinutes() for the length.
 */

/**
 * Honest first-play estimate for a 5 to 6 year old with the voice on.
 * Seconds per practice item by generator: reading the prompt aloud, thinking, tapping or dragging.
 * Misses, pauses, and the Done button add a 15% allowance. A demo and a celebration are added once.
 */
const SECONDS_PER_ITEM = {
  position: 14, odd: 16, sort: 40, pattern: 18, match: 14,
  count: 16, subitize: 16, frame: 27, compare: 18, bond: 32,
  ordinal: 20, "one-more": 20,
};
const DEMO_SECONDS = 25;
const CELEBRATE_SECONDS = 15;
const ALLOWANCE = 1.15;
export const PRACTICE_ITEMS = 10;

export function estimateMinutes(gens, practice) {
  const per = gens.reduce((sum, g) => sum + SECONDS_PER_ITEM[g], 0) / gens.length;
  return Math.round(((DEMO_SECONDS + practice * per) * ALLOWANCE + CELEBRATE_SECONDS) / 60);
}

const position = { gen: "position", params: { skill: "position-left-right" } };
const odd = { gen: "odd", params: { skill: "same-different" } };
const sort = { gen: "sort", params: { skill: "sort" } };
const pattern = { gen: "pattern", params: { skill: "pattern" } };
const match = { gen: "match", params: { skill: "match-pairs" } };
const count5 = { gen: "count", params: { min: 0, max: 5, allowZero: true, allowMatch: true, skill: "count-to-5" } };
const flash = { gen: "subitize", params: { max: 5, skill: "subitize-to-5" } };
const frame5 = { gen: "frame", params: { size: 5, skill: "five-frame" } };
const graph = { gen: "compare", params: { max: 5, skill: "compare-sets" } };
const bond = { gen: "bond", params: { max: 5, skill: "compose-to-5" } };
const count10 = { gen: "count", params: { min: 0, max: 10, allowZero: true, allowMatch: true, skill: "count-to-10" } };
const frame10 = { gen: "frame", params: { size: 10, skill: "ten-frame" } };
const ordinal = { gen: "ordinal", params: { skill: "ordinal" } };
const more = { gen: "one-more", params: { max: 10, skill: "one-more" } };

export const SKILLS = [
  { id: "position-left-right", label: "Left and right" },
  { id: "same-different", label: "Same and different" },
  { id: "sort", label: "Sort by color, shape, or size" },
  { id: "pattern", label: "Repeating patterns" },
  { id: "match-pairs", label: "Things that go together" },
  { id: "count-to-5", label: "Count and read 0 to 5" },
  { id: "subitize-to-5", label: "See a small group without counting" },
  { id: "five-frame", label: "Five-frame" },
  { id: "compare-sets", label: "More, fewer, and same" },
  { id: "compose-to-5", label: "Parts of numbers to 5" },
  { id: "count-to-10", label: "Count and read 0 to 10" },
  { id: "ten-frame", label: "Ten-frame" },
  { id: "ordinal", label: "Ordinal numbers" },
  { id: "one-more", label: "One more" },
];

export const course = {
  id: "math-k",
  subject: "Math",
  grade: "K",
  title: "Kindergarten Math",
  ready: "Ready for Dimensions Math 1A and Primary Mathematics 1A",
  units: [
    {
      id: "u1",
      title: "Match, Sort, and Classify",
      kid: "Sort Garden",
      status: "trial",
      accent: "mon",
      source: "Dimensions Math KA, Chapter 1",
      earlybird: "Earlybird A, Unit 1",
      objective: "Left and right, same and different, sorting, partners, and a first repeating pattern.",
      lessons: [
        lesson("u1-left", "Left and right", "leaf", "Concrete", position),
        lesson("u1-odd", "Which is different?", "bug", "Concrete", odd),
        lesson("u1-sort", "Sort", "flower", "Concrete", sort),
        lesson("u1-pattern", "What repeats?", "rainbow", "Pictorial", pattern, "First AB patterns. Earlybird teaches patterns fully in Book A Unit 6; that land is still ahead."),
        lesson("u1-match", "What goes together?", "bee", "Concrete", match),
        boss("u1-boss", "Garden check", "crown", [position, odd, sort, pattern, match]),
      ],
    },
    {
      id: "u2",
      title: "Numbers to 5",
      kid: "Five Pond",
      status: "trial",
      accent: "tue",
      source: "Dimensions Math KA, Chapter 2",
      earlybird: "Earlybird A, Unit 2",
      objective: "Count, read, and show 0 to 5, including zero, five-frames, picture graphs, and parts.",
      lessons: [
        lesson("u2-count", "Count to 5", "apple", "Concrete", count5),
        lesson("u2-flash", "See it fast", "star", "Concrete", flash),
        lesson("u2-frame", "Five-frame", "ball", "Pictorial", frame5),
        lesson("u2-graph", "More or fewer", "fish", "Pictorial", graph),
        lesson("u2-parts", "Two parts", "heart", "Pictorial", bond, "Concrete number bonds to 5. The full bonds chapter is Dimensions Math KB Chapter 8."),
        boss("u2-boss", "Pond check", "moon", [count5, flash, frame5, graph, bond]),
      ],
    },
    {
      id: "u3",
      title: "Numbers to 10",
      kid: "Ten Orchard",
      status: "trial",
      accent: "wed",
      source: "Dimensions Math KA, Chapter 3",
      earlybird: "Earlybird A, Unit 3 (ordinals begin Earlybird A Unit 4)",
      objective: "Count and read to 10, ten-frames, ordinals from the top, and one more with stories and a number line.",
      lessons: [
        lesson("u3-count", "Count to 10", "cat", "Concrete", count10),
        lesson("u3-frame", "Ten-frame", "frog", "Pictorial", frame10),
        lesson("u3-order", "First, next, last", "bird", "Concrete", ordinal),
        lesson("u3-more", "One more", "sun", "Abstract", more),
        boss("u3-boss", "Orchard check", "crown", [count10, frame10, ordinal, more]),
      ],
    },
    soon("u4", "Shapes and Solids", "Shape Lake", "thu",
      "Dimensions Math KA, Chapter 4",
      "Earlybird A, Unit 5",
      "Curved and flat, solids, rectangles, squares, circles, triangles, hexagons, where things are, and putting shapes together."),
    soon("u5", "Patterns", "Pattern Path", "fri",
      "Earlybird A, Unit 6",
      "Woven through Dimensions sorting and shapes, not its own KA chapter",
      "Longer cores, ABC patterns, and growing patterns. The trial already starts AB patterns in Sort Garden."),
    soon("u6", "Length, Height, Weight, and Capacity", "Measure Meadow", "sat",
      "Dimensions Math KA, Chapter 5",
      "Earlybird A, Units 7 to 9",
      "Compare height, length, weight, and how much a container holds. No standard units yet."),
    soon("u7", "Comparing Numbers Within 10", "Compare Cove", "sun",
      "Dimensions Math KA, Chapter 6",
      "Earlybird A Unit 10 and Book B Unit 11",
      "Same and more, more and fewer, more and less, for sets and for numerals to 10."),
    soon("u8", "Numbers to 20", "Twenty Trail", "mon",
      "Dimensions Math KB, Chapter 7",
      "Earlybird B, Unit 12",
      "Ten and some more, 11 to 20, number order, and one more or one less."),
    soon("u9", "Number Bonds", "Bond Bridge", "tue",
      "Dimensions Math KB, Chapter 8",
      "Earlybird B, Unit 13",
      "Number bonds for 2 through 10. The trial previews parts of numbers to 5."),
    soon("u10", "Addition", "Add Island", "wed",
      "Dimensions Math KB, Chapter 9",
      "Earlybird B, Unit 14",
      "Put together and count on to add within 10."),
    soon("u11", "Subtraction", "Take-Away Tunnel", "thu",
      "Dimensions Math KB, Chapter 10",
      "Earlybird B, Unit 15",
      "Take away, take apart, and count back within 10."),
    soon("u12", "Addition and Subtraction", "Story Steps", "fri",
      "Dimensions Math KB, Chapter 11",
      "Earlybird B, Unit 16",
      "Part-whole stories: add to, take away, put together, and take apart."),
    soon("u13", "Numbers to 100", "Hundred Hill", "sat",
      "Dimensions Math KB, Chapter 12",
      "Earlybird B, Units 17 and 19 (to 30, then to 100)",
      "Count by tens and fives, and read numbers to 100."),
    soon("u14", "Time", "Clock Cliff", "sun",
      "Dimensions Math KB, Chapter 13",
      "Earlybird B, Unit 18",
      "Day and night, and time to the hour."),
    soon("u15", "Money", "Coin Cove", "mon",
      "Dimensions Math KB, Chapter 14",
      "Earlybird B, Unit 20",
      "Name coins and know that a penny is 1, a nickel is 5, a dime is 10, and meet the quarter."),
  ],
};

function lesson(id, title, sticker, cpa, spec, note) {
  return {
    id,
    title,
    minutes: estimateMinutes([spec.gen], PRACTICE_ITEMS),
    sticker,
    cpa,
    practice: PRACTICE_ITEMS,
    gen: spec.gen,
    params: spec.params,
    skill: spec.params.skill,
    note: note || "",
  };
}

function boss(id, title, sticker, mix) {
  return {
    id,
    title,
    minutes: estimateMinutes(mix.map((m) => m.gen), PRACTICE_ITEMS),
    sticker,
    cpa: "Review",
    practice: PRACTICE_ITEMS,
    boss: true,
    mix,
    note: "Pass with at least 8 of 10 to open the next land. You can try again.",
  };
}

function soon(id, title, kid, accent, source, earlybird, objective) {
  return { id, title, kid, status: "soon", accent, source, earlybird, objective, lessons: [] };
}

export function playableLessons() {
  const out = [];
  course.units.forEach((unit) => {
    if (unit.status !== "trial") return;
    unit.lessons.forEach((lesson) => {
      out.push(Object.assign({ unitId: unit.id, unitTitle: unit.title, accent: unit.accent }, lesson));
    });
  });
  return out;
}

export function lessonById(id) {
  return playableLessons().find((l) => l.id === id) || null;
}

export function trialMinutes() {
  return playableLessons().reduce((sum, l) => sum + l.minutes, 0);
}

export function specFor(lesson) {
  if (lesson.mix) return { mix: lesson.mix };
  return { gen: lesson.gen, params: lesson.params };
}
