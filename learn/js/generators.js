/**
 * Activity generators for Kindergarten Math.
 * Every item must satisfy problems(). grade() is the only answer check.
 * Scaffolds never remove the last wrong choice and never reveal before the third miss.
 */
import { rngFrom, int, pick, shuffle } from "./rng.js";

export const COLORS = ["red", "blue", "yellow", "green", "orange", "purple"];
export const SHAPES = ["circle", "square", "triangle", "rectangle", "hexagon"];
export const COUNT_IDS = ["apple", "star", "ball", "fish", "bird", "heart", "moon", "frog", "cat"];
export const THINGS = [
  { id: "apple", one: "apple", many: "apples" },
  { id: "star", one: "star", many: "stars" },
  { id: "ball", one: "ball", many: "balls" },
  { id: "fish", one: "fish", many: "fish" },
  { id: "bird", one: "bird", many: "birds" },
  { id: "flower", one: "flower", many: "flowers" },
  { id: "leaf", one: "leaf", many: "leaves" },
  { id: "bug", one: "bug", many: "bugs" },
  { id: "heart", one: "heart", many: "hearts" },
  { id: "moon", one: "moon", many: "moons" },
  { id: "frog", one: "frog", many: "frogs" },
  { id: "cat", one: "cat", many: "cats" },
];
export const PAIRS = [
  ["sock", "shoe"],
  ["pencil", "paper"],
  ["bird", "nest"],
  ["bee", "flower"],
  ["cloud", "umbrella"],
  ["bowl", "spoon"],
];
// Things a child could reasonably pair with the picture even though the book does not.
const BLOCKED_WITH = {
  bee: ["nest", "bird"],
  bird: ["flower", "bee"],
  flower: ["bird", "nest", "cloud"],
  nest: ["bee", "flower", "cloud"],
  cloud: ["flower", "bird", "bee", "nest"],
  umbrella: ["bird", "bee"],
};
const ORDINAL = [
  "",
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
];
const RULES = {
  AB: "ABABAB",
  ABC: "ABCABC",
  AABB: "AABBAABB",
};

export const ICON_IDS = []
  .concat(THINGS.map((t) => t.id))
  .concat(SHAPES)
  .concat(["sock", "shoe", "pencil", "paper", "nest", "bee", "cloud", "umbrella", "bowl", "spoon", "crown", "rainbow", "sun"])
  .concat(["sphere", "cube", "box", "cylinder", "cone", "house", "tree", "scale", "jar"]);

function noun(thing, n) {
  return n === 1 ? thing.one : thing.many;
}

function other(rng, arr, not) {
  let v = pick(rng, arr);
  let guard = 0;
  while (v === not && guard++ < 12) v = pick(rng, arr);
  if (v === not) {
    for (let i = 0; i < arr.length; i++) if (arr[i] !== not) return arr[i];
  }
  return v;
}

function choiceSet(rng, answer, lo, hi, difficulty) {
  let poolLo = lo;
  let poolHi = hi;
  if (difficulty <= 1) {
    poolLo = Math.max(lo, answer - 3);
    poolHi = Math.min(hi, answer + 3);
  }
  const pool = [];
  for (let n = poolLo; n <= poolHi; n++) if (n !== answer) pool.push(n);
  if (!pool.length) {
    for (let n = lo; n <= hi; n++) if (n !== answer) pool.push(n);
  }
  const dir = difficulty <= 1 ? -1 : 1;
  pool.sort((a, b) => (Math.abs(a - answer) - Math.abs(b - answer)) * dir);
  const want = difficulty <= 1 ? 1 : difficulty === 2 ? 2 : 3;
  const picked = pool.slice(0, Math.min(want, pool.length));
  if (!picked.length) throw new Error("no distractor for " + answer);
  return shuffle(rng, [answer].concat(picked)).map((v) => ({
    id: "n" + v,
    value: v,
    label: String(v),
    dist: Math.abs(v - answer),
  }));
}

function objs(n, icon, color) {
  const list = [];
  for (let i = 0; i < n; i++) list.push({ id: "o" + i, icon, color, size: "md" });
  return list;
}

function countBounds(params, difficulty) {
  const max = params.max;
  const min = params.allowZero ? 0 : Math.max(1, params.min || 1);
  if (difficulty <= 1) return [min, Math.min(max, Math.max(min, 3))];
  if (difficulty === 2) return [min, max];
  return [Math.max(min, max - 3), max];
}

function base(skill, prompt, speak, hints) {
  return {
    skill,
    prompt,
    speak,
    hint1: hints[0],
    hint2: hints[1],
    secretNumber: null,
    spokenOK: [],
    mustMention: [],
  };
}

function genCount(rng, difficulty, params) {
  const [lo, hi] = countBounds(params, difficulty);
  const n = int(rng, lo, hi);
  const thing = pick(rng, THINGS.filter((t) => COUNT_IDS.indexOf(t.id) >= 0));
  const color = pick(rng, COLORS);
  if (params.allowMatch && n >= 1 && rng() < 0.4) {
    return genMatchCount(rng, difficulty, params, n, thing);
  }
  return Object.assign(base(params.skill, "How many?", "How many " + thing.many + "?", [
    "Count each one.",
    "Point to each one.",
  ]), {
    type: "pick",
    presentation: "static",
    scene: { kind: "objects", objects: objs(n, thing.id, color) },
    choices: choiceSet(rng, n, 0, params.max, difficulty),
    answer: "n" + n,
    answerValue: n,
    secretNumber: n,
  });
}

function genMatchCount(rng, difficulty, params, n, thing) {
  const colors = shuffle(rng, COLORS);
  const groupCount = difficulty <= 1 ? 2 : 3;
  const pool = [];
  for (let c = 1; c <= params.max; c++) if (c !== n) pool.push(c);
  const distractors = shuffle(rng, pool).slice(0, groupCount - 1);
  const counts = [n].concat(distractors);
  const groups = counts.map((c, i) => ({
    id: "g" + i,
    color: colors[i],
    objects: objs(c, thing.id, colors[i]),
  }));
  return Object.assign(base(params.skill, "Tap the group", "Tap the group of " + n + " " + noun(thing, n) + ".", [
    "Count each group.",
    "Find the group that matches the number.",
  ]), {
    type: "tap",
    mode: "match-count",
    target: n,
    showNumber: n,
    groups: shuffle(rng, groups),
    answer: "g0",
    mustMention: [n],
  });
}

function genSubitize(rng, difficulty, params) {
  const max = Math.min(5, params.max || 5);
  let lo = 1;
  let hi = max;
  if (difficulty <= 1) hi = Math.min(3, max);
  else if (difficulty >= 3) lo = Math.min(4, max);
  const n = int(rng, lo, hi);
  const thing = pick(rng, THINGS.filter((t) => COUNT_IDS.indexOf(t.id) >= 0));
  const color = pick(rng, COLORS);
  const flashMs = difficulty <= 1 ? 1600 : difficulty === 2 ? 1100 : 750;
  return Object.assign(base(params.skill, "How many?", "How many did you see?", [
    "Look carefully.",
    "Picture them in your mind.",
  ]), {
    type: "pick",
    presentation: "flash",
    flashMs,
    scene: { kind: "objects", objects: objs(n, thing.id, color) },
    choices: choiceSet(rng, n, 0, max, difficulty),
    answer: "n" + n,
    answerValue: n,
    secretNumber: n,
  });
}

function genFrame(rng, difficulty, params) {
  const size = params.size === 10 ? 10 : 5;
  let lo = 0;
  let hi = size;
  if (difficulty <= 1) hi = Math.min(size, 3);
  else if (difficulty >= 3) lo = Math.max(1, size - 4);
  const n = int(rng, lo, hi);
  const read = rng() < 0.45;
  if (read) {
    return Object.assign(base(params.skill, "How many?", "How many counters are in the frame?", [
      "Count the filled boxes.",
      "Point to each filled box.",
    ]), {
      type: "pick",
      presentation: "frame",
      scene: { kind: "frame", size, filled: n },
      choices: choiceSet(rng, n, 0, size, difficulty),
      answer: "n" + n,
      answerValue: n,
      secretNumber: n,
    });
  }
  const speak = n === 0
    ? "Put 0 counters in the frame. Zero means none, so leave it empty and tap Done."
    : n === 1 ? "Put 1 counter in the frame." : "Put " + n + " counters in the frame.";
  const hints = n === 0
    ? ["Zero means none.", "Leave every box empty, then tap Done."]
    : ["One counter in each box.", "Count the boxes you filled."];
  return Object.assign(base(params.skill, "Fill the frame", speak, hints), {
    type: "frame",
    frameSize: size,
    target: n,
    bank: size,
    model: difficulty === 1 ? n : null,
    showNumber: n,
    mustMention: [n],
  });
}

function genCompare(rng, difficulty, params) {
  const cap = params.max;
  const roll = rng();
  let ask = "more";
  if (difficulty <= 1) ask = roll < 0.75 ? "more" : "same";
  else ask = roll < 0.4 ? "more" : roll < 0.75 ? "fewer" : "same";
  let a;
  let b;
  if (ask === "same") {
    a = int(rng, 1, Math.min(cap, 4));
    b = a;
  } else {
    a = int(rng, 0, cap);
    b = int(rng, 0, cap);
    if (a === b) b = a === cap ? a - 1 : a + 1;
    const gap = difficulty >= 3 ? 1 : 2;
    if (Math.abs(a - b) < gap) {
      if (a + gap <= cap) b = a + gap;
      else if (a - gap >= 0) b = a - gap;
    }
    if (a === b) b = a === 0 ? 1 : 0;
  }
  const thing = pick(rng, THINGS.filter((t) => COUNT_IDS.indexOf(t.id) >= 0));
  const colors = shuffle(rng, COLORS);
  let groups = [
    { id: "g1", color: colors[0], objects: objs(a, thing.id, colors[0]) },
    { id: "g2", color: colors[1], objects: objs(b, thing.id, colors[1]) },
  ];
  groups = shuffle(rng, groups);
  const c0 = groups[0].objects.length;
  const c1 = groups[1].objects.length;
  let answer = "same";
  if (ask === "more") answer = c0 > c1 ? groups[0].id : groups[1].id;
  else if (ask === "fewer") answer = c0 < c1 ? groups[0].id : groups[1].id;
  const prompt = ask === "more" ? "Which has more?" : ask === "fewer" ? "Which has fewer?" : "Same number?";
  const speak = ask === "more"
    ? "Which side has more?"
    : ask === "fewer"
      ? "Which side has fewer?"
      : "Are the sides the same? Tap Same if they match.";
  return Object.assign(base(params.skill, prompt, speak, [
    "Count each side.",
    "Point as you count both sides.",
  ]), {
    type: "tap",
    mode: "compare",
    ask,
    groups,
    answer,
  });
}

function genBond(rng, difficulty, params) {
  const maxW = params.max || 5;
  let whole = maxW;
  if (difficulty <= 1) whole = int(rng, 2, Math.min(4, maxW));
  else if (difficulty === 2) whole = int(rng, 3, maxW);
  const given = int(rng, 1, whole - 1);
  const answer = whole - given;
  return Object.assign(base(params.skill, "Make the other part", "The whole is " + whole + ". One part is " + given + ". Make the other part.", [
    "Both parts make the whole.",
    "Look at the part that is already filled.",
  ]), {
    type: "bond",
    whole,
    given,
    answer,
    bank: whole,
    secretNumber: answer,
    spokenOK: [whole, given],
    mustMention: [whole, given],
  });
}

function genSort(rng, difficulty, params) {
  let attribute = "color";
  if (difficulty === 2) attribute = "shape";
  else if (difficulty >= 3) attribute = rng() < 0.5 ? "size" : "color";
  const bins = [];
  const objects = [];
  if (attribute === "color") {
    const cols = shuffle(rng, COLORS).slice(0, difficulty >= 3 ? 3 : 2);
    const shape = "circle";
    cols.forEach((c) => {
      bins.push({ id: "b-" + c, value: c, label: c, kind: "color" });
      const count = 2;
      for (let i = 0; i < count; i++) {
        objects.push({ id: c + i, color: c, shape, size: "md", bin: "b-" + c, icon: shape });
      }
    });
  } else if (attribute === "shape") {
    const shapes = shuffle(rng, SHAPES).slice(0, 2);
    const color = pick(rng, COLORS);
    shapes.forEach((s) => {
      bins.push({ id: "b-" + s, value: s, label: s, kind: "shape" });
      for (let i = 0; i < 2; i++) {
        objects.push({ id: s + i, color, shape: s, size: "md", bin: "b-" + s, icon: s });
      }
    });
  } else {
    const shape = pick(rng, SHAPES);
    const color = pick(rng, COLORS);
    [["sm", "small"], ["lg", "large"]].forEach(([value, label]) => {
      bins.push({ id: "b-" + value, value, label, kind: "size" });
      for (let i = 0; i < 2; i++) {
        objects.push({ id: value + i, color, shape, size: value, bin: "b-" + value, icon: shape });
      }
    });
  }
  const speak = attribute === "color"
    ? "Sort by color."
    : attribute === "shape"
      ? "Sort by shape."
      : "Sort by size.";
  return Object.assign(base(params.skill, "Sort", speak, [
    "Match what you see.",
    "Look at the box, then the piece.",
  ]), {
    type: "sort",
    attribute,
    bins,
    objects: shuffle(rng, objects),
  });
}

function genOdd(rng, difficulty, params) {
  const n = difficulty >= 3 ? 4 : 3;
  const shape = pick(rng, SHAPES);
  const color = pick(rng, COLORS);
  const size = "md";
  const attr = difficulty === 1 ? "color" : difficulty === 2 ? "shape" : "size";
  const oddIndex = int(rng, 0, n - 1);
  const objects = [];
  for (let i = 0; i < n; i++) {
    const o = { id: "o" + i, shape, color, size, icon: shape };
    if (i === oddIndex) {
      if (attr === "color") o.color = other(rng, COLORS, color);
      if (attr === "shape") {
        o.shape = other(rng, SHAPES, shape);
        o.icon = o.shape;
      }
      if (attr === "size") o.size = "lg";
    }
    objects.push(o);
  }
  return Object.assign(base(params.skill, "Which is different?", "Tap the one that is different.", [
    "Find the one that does not match.",
    "Look at color, shape, and size.",
  ]), {
    type: "tap",
    mode: "odd",
    attribute: attr,
    objects,
    answer: "o" + oddIndex,
  });
}

function genPosition(rng, difficulty, params) {
  const side = rng() < 0.5 ? "left" : "right";
  const a = pick(rng, THINGS);
  let b = pick(rng, THINGS);
  let guard = 0;
  while (b.id === a.id && guard++ < 12) b = pick(rng, THINGS);
  const leftThing = side === "left" ? a : b;
  const rightThing = side === "left" ? b : a;
  const objects = [
    { id: "L", icon: leftThing.id, side: "left", color: pick(rng, COLORS), size: "lg" },
    { id: "R", icon: rightThing.id, side: "right", color: pick(rng, COLORS), size: "lg" },
  ];
  const target = side === "left" ? objects[0] : objects[1];
  const name = (side === "left" ? leftThing : rightThing).one;
  return Object.assign(base(params.skill, "Tap the " + side, "Tap the " + name + " on the " + side + ".", [
    "Look across the screen.",
    "One is on the left. One is on the right.",
  ]), {
    type: "tap",
    mode: "position",
    ask: side,
    targetIcon: target.icon,
    objects,
    answer: target.id,
  });
}

function genMatch(rng, difficulty, params) {
  const pair = pick(rng, PAIRS);
  const flip = rng() < 0.5;
  const anchor = flip ? pair[1] : pair[0];
  const partner = flip ? pair[0] : pair[1];
  const blocked = BLOCKED_WITH[anchor] || [];
  const pool = shuffle(rng, PAIRS.flat().filter((id) => id !== anchor && id !== partner && blocked.indexOf(id) < 0));
  const want = difficulty <= 1 ? 1 : difficulty === 2 ? 2 : 3;
  const others = pool.slice(0, want);
  const choiceIds = shuffle(rng, [partner].concat(others));
  return Object.assign(base(params.skill, "What goes together?", "What goes with the " + anchor + "?", [
    "Think about its partner.",
    "Which one belongs with it?",
  ]), {
    type: "pick",
    presentation: "match",
    anchor,
    partner,
    scene: { kind: "anchor", icon: anchor },
    choices: choiceIds.map((id) => ({ id: "c-" + id, icon: id, label: id })),
    answer: "c-" + partner,
  });
}

function genOrdinal(rng, difficulty, params) {
  const n = difficulty <= 1 ? 4 : difficulty === 2 ? int(rng, 4, 6) : int(rng, 6, 10);
  const kMax = difficulty <= 1 ? Math.min(3, n) : n;
  const k = int(rng, 1, kMax);
  const things = shuffle(rng, THINGS).slice(0, n);
  const objects = things.map((t, i) => ({
    id: "o" + i,
    icon: t.id,
    place: i + 1,
    color: COLORS[i % COLORS.length],
    size: "md",
  }));
  const word = ORDINAL[k];
  return Object.assign(base(params.skill, "The " + word, "Starting from the top, tap the " + word + " one.", [
    "Start at the top.",
    "Count down from the top.",
  ]), {
    type: "tap",
    mode: "ordinal",
    k,
    from: "top",
    ordinalWord: word,
    objects,
    answer: "o" + (k - 1),
  });
}

function genPattern(rng, difficulty, params) {
  const names = difficulty <= 1 ? ["AB"] : difficulty === 2 ? ["AB", "ABC"] : ["AB", "ABC", "AABB"];
  const rule = pick(rng, names);
  const full = RULES[rule];
  const sequence = full.slice(0, 5);
  const next = full[5];
  const shapes = shuffle(rng, SHAPES);
  const colors = shuffle(rng, COLORS);
  const letters = ["A", "B", "C", "D"];
  const tokens = {};
  letters.forEach((L, i) => {
    tokens[L] = { shape: shapes[i], color: colors[i] };
  });
  const shown = sequence.split("").map((L) => ({ letter: L, shape: tokens[L].shape, color: tokens[L].color }));
  const wrongLetters = shuffle(rng, letters.filter((L) => L !== next));
  const choiceLetters = shuffle(rng, [next].concat(wrongLetters.slice(0, 2)));
  return Object.assign(base(params.skill, "What comes next?", "What comes next in the pattern?", [
    "Say the pattern.",
    "Look at what repeats.",
  ]), {
    type: "pattern",
    rule,
    sequence,
    next,
    tokens,
    shown,
    choices: choiceLetters.map((L) => ({
      id: "p-" + L,
      letter: L,
      shape: tokens[L].shape,
      color: tokens[L].color,
    })),
    answer: "p-" + next,
  });
}

function linePoints(from) {
  let start = from - 2;
  if (start < 0) start = 0;
  if (start + 4 > 10) start = 6;
  const pts = [];
  for (let i = 0; i < 5; i++) pts.push(start + i);
  return pts;
}

function genOneMore(rng, difficulty, params) {
  const cap = params.max || 10;
  const useLine = difficulty >= 3 || (difficulty === 2 && rng() < 0.55);
  if (!useLine) {
    const hi = Math.min(cap - 1, difficulty <= 1 ? 3 : cap - 1);
    const n = int(rng, 0, hi);
    const thing = pick(rng, THINGS.filter((t) => COUNT_IDS.indexOf(t.id) >= 0));
    const color = pick(rng, COLORS);
    const answer = n + 1;
    const speak = (n === 1 ? "There is 1 " + thing.one : "There are " + n + " " + thing.many) +
      ". One more " + thing.one + " comes. How many " + thing.many + " now?";
    return Object.assign(base(params.skill, "How many now?", speak, [
      "Count them all.",
      "Count the first group, then the new one.",
    ]), {
      type: "pick",
      presentation: "story",
      scene: {
        kind: "story",
        start: objs(n, thing.id, color),
        extra: [{ id: "x0", icon: thing.id, color, size: "md" }],
      },
      choices: choiceSet(rng, answer, 0, cap, difficulty),
      answer: "n" + answer,
      answerValue: answer,
      secretNumber: answer,
      mustMention: [n],
    });
  }
  const fromHi = difficulty >= 3 ? Math.min(9, cap - 1) : Math.min(4, cap - 1);
  const from = int(rng, 0, fromHi);
  const answer = from + 1;
  const points = linePoints(from);
  return Object.assign(base(params.skill, "One more", "What is one more than " + from + "? Tap the next number.", [
    "Hop one step forward.",
    "Start at the first number, then one hop.",
  ]), {
    type: "pick",
    presentation: "line",
    from,
    scene: { kind: "line", from, points },
    choices: shuffle(rng, points).map((v) => ({
      id: "n" + v,
      value: v,
      label: String(v),
      dist: Math.abs(v - answer),
    })),
    answer: "n" + answer,
    answerValue: answer,
    secretNumber: answer,
    mustMention: [from],
  });
}

/* ---------- Shape Lake: Dimensions Math KA Chapter 4, Earlybird A Unit 5 ---------- */

export const SOLIDS = ["sphere", "cube", "box", "cylinder", "cone"];
const NAMED_SOLIDS = ["sphere", "cube", "cylinder", "cone"];
const SOLID_HINT = {
  sphere: "A sphere is round like a ball.",
  cube: "A cube looks like a block.",
  cylinder: "A cylinder looks like a can.",
  cone: "A cone has a point at the top.",
};
const ONLY_FLAT = ["cube", "box"];
const CURVED_ALL_OVER = ["sphere"];
export const FLAT_SHAPES = ["circle", "triangle", "square", "rectangle", "hexagon"];
const FLAT_HINT = {
  circle: "A circle is round. It has no corners.",
  triangle: "A triangle has 3 sides.",
  square: "A square has 4 sides, all the same length.",
  rectangle: "A rectangle has 4 sides and 4 square corners.",
  hexagon: "A hexagon has 6 sides.",
};
const TRIANGLES = {
  equal: [[0, -1], [0.866, 0.5], [-0.866, 0.5]],
  right: [[-1, -1], [1, 1], [-1, 1]],
  tall: [[0, -1], [0.42, 0.8], [-0.42, 0.8]],
};
export const OUTLINES = {
  circle: "M32 8a24 24 0 1 1 0 48a24 24 0 1 1 0-48",
  triangle: "M32 8L57 54H7L32 8",
  square: "M11 11H53V53H11V11",
  hexagon: "M32 7L54 19.5V44.5L32 57L10 44.5V19.5L32 7",
  blob: "M32 8C48 8 58 20 52 34C46 48 54 58 36 56C18 54 6 46 10 30C13 18 20 8 32 8",
};

function r1(v) {
  return Math.round(v * 10) / 10;
}

function rawPoints(shape, variant) {
  if (shape === "square") return [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  if (shape === "rectangle") {
    const a = variant || 1.8;
    return [[-a, -1], [a, -1], [a, 1], [-a, 1]];
  }
  if (shape === "hexagon") return [0, 1, 2, 3, 4, 5].map((i) => [Math.cos((Math.PI / 3) * i), Math.sin((Math.PI / 3) * i)]);
  if (shape === "triangle") return TRIANGLES[variant || "equal"];
  throw new Error("no points for " + shape);
}

/** A flat shape in a 64 box: the art is drawn from these numbers, and problems() re-measures them. */
export function makeGeom(shape, variant, rot, scale) {
  const size = 54 * (scale || 1);
  if (shape === "circle") return { t: "circle", cx: 32, cy: 32, r: r1(size / 2) };
  const th = ((rot || 0) * Math.PI) / 180;
  const pts = rawPoints(shape, variant).map(([x, y]) => [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min.apply(null, xs);
  const maxX = Math.max.apply(null, xs);
  const minY = Math.min.apply(null, ys);
  const maxY = Math.max.apply(null, ys);
  const k = size / Math.max(maxX - minX, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return { t: "poly", pts: pts.map(([x, y]) => [r1(32 + (x - cx) * k), r1(32 + (y - cy) * k)]) };
}

function dist2(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function near(a, b, tol) {
  return Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b));
}

function sidesOf(pts) {
  return pts.map((p, i) => dist2(p, pts[(i + 1) % pts.length]));
}

/** Names a flat shape from its numbers alone: circle, triangle, square, rectangle, hexagon, or unclear. */
export function classifyGeom(g) {
  if (!g) return "unclear";
  if (g.t === "circle") return g.r > 4 ? "circle" : "unclear";
  const pts = g.pts || [];
  const s = sidesOf(pts);
  if (s.some((v) => v < 4)) return "unclear";
  if (pts.length === 3) {
    const area = Math.abs((pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1])) / 2;
    return area > 60 ? "triangle" : "unclear";
  }
  if (pts.length === 6) return s.every((v) => near(v, s[0], 0.03)) ? "hexagon" : "unclear";
  if (pts.length === 4) {
    const d1 = dist2(pts[0], pts[2]);
    const d2 = dist2(pts[1], pts[3]);
    if (!near(s[0], s[2], 0.03) || !near(s[1], s[3], 0.03) || !near(d1, d2, 0.03)) return "unclear";
    const ratio = Math.max(s[0], s[1]) / Math.min(s[0], s[1]);
    if (ratio < 1.04) return "square";
    if (ratio > 1.4) return "rectangle";
    return "unclear";
  }
  return "unclear";
}

/** Same shape in the strict sense: one is a turned, bigger, or smaller copy of the other. */
export function sameShape(a, b) {
  const ka = classifyGeom(a);
  if (ka === "unclear" || ka !== classifyGeom(b)) return false;
  if (ka === "circle" || ka === "square" || ka === "hexagon") return true;
  const norm = (g) => {
    const s = sidesOf(g.pts).slice().sort((x, y) => x - y);
    return s.map((v) => v / s[s.length - 1]);
  };
  const na = norm(a);
  const nb = norm(b);
  return na.every((v, i) => near(v, nb[i], 0.03));
}

// A square is also a rectangle, so the two are never set against each other.
function crossed(a, b) {
  return (a === "square" && b === "rectangle") || (a === "rectangle" && b === "square");
}

function genSolid(rng, difficulty, params) {
  const n = difficulty <= 1 ? 2 : difficulty === 2 ? 3 : 4;
  const target = pick(rng, NAMED_SOLIDS);
  const others = shuffle(rng, NAMED_SOLIDS.filter((s) => s !== target)).slice(0, n - 1);
  const colors = shuffle(rng, COLORS);
  const objects = shuffle(rng, [target].concat(others)).map((s, i) => ({ id: "o" + i, icon: s, solid: s, color: colors[i] }));
  return Object.assign(base(params.skill, "Tap the " + target, "Tap the " + target + ".", [SOLID_HINT[target], "Look at each shape."]), {
    type: "tap",
    mode: "pictures",
    ask: "solid",
    target,
    objects,
    answer: objects.find((o) => o.solid === target).id,
    teach: "This is the " + target + ".",
  });
}

function genCurved(rng, difficulty, params) {
  const ask = rng() < 0.5 ? "flat" : "curved";
  const n = difficulty <= 1 ? 2 : difficulty === 2 ? 3 : 4;
  const right = ask === "flat" ? pick(rng, ONLY_FLAT) : "sphere";
  let others;
  if (difficulty <= 1) others = [ask === "flat" ? "sphere" : pick(rng, ONLY_FLAT)];
  else {
    const pool = ask === "flat" ? ["sphere", "cylinder", "cone"] : ["cube", "box", "cylinder", "cone"];
    const first = pick(rng, ["cylinder", "cone"]);
    others = [first].concat(shuffle(rng, pool.filter((s) => s !== first)).slice(0, n - 2));
  }
  const colors = shuffle(rng, COLORS);
  const objects = shuffle(rng, [right].concat(others)).map((s, i) => ({ id: "o" + i, icon: s, solid: s, color: colors[i] }));
  const flat = ask === "flat";
  return Object.assign(base(params.skill,
    flat ? "Only flat faces" : "Curved all over",
    flat ? "Tap the one that has only flat faces." : "Tap the one that is curved all over.",
    flat ? ["A flat face is like a table top.", "Look for a shape with no curves."] : ["A ball is curved all over.", "Look for a shape with no flat part."]), {
    type: "tap",
    mode: "pictures",
    ask,
    objects,
    answer: objects.find((o) => o.solid === right).id,
    teach: flat ? "This one has only flat faces." : "This one is curved all over.",
  });
}

function genClosed(rng, difficulty, params) {
  const ask = difficulty <= 1 ? "closed" : rng() < 0.6 ? "closed" : "open";
  const n = difficulty <= 1 ? 2 : difficulty === 2 ? 3 : 4;
  const kinds = shuffle(rng, Object.keys(OUTLINES)).slice(0, n);
  const rightIndex = int(rng, 0, n - 1);
  const colors = shuffle(rng, COLORS);
  const objects = kinds.map((k, i) => ({
    id: "o" + i,
    outline: k,
    closed: i === rightIndex ? ask === "closed" : ask !== "closed",
    gap: pick(rng, [0, 30, 55]),
    color: colors[i],
  }));
  const closed = ask === "closed";
  return Object.assign(base(params.skill,
    closed ? "Tap the closed shape" : "Tap the open shape",
    closed ? "Tap the closed shape." : "Tap the open shape.",
    closed ? ["A closed shape has no gap.", "Trace each line with your finger."] : ["An open shape has a gap.", "Look for the gap."]), {
    type: "tap",
    mode: "pictures",
    ask,
    objects,
    answer: "o" + rightIndex,
    teach: closed ? "This shape is closed." : "This shape is open.",
  });
}

function flatGeom(rng, shape, difficulty) {
  if (difficulty <= 1) return makeGeom(shape, shape === "rectangle" ? 1.8 : "equal", 0, 1);
  const variant = shape === "triangle" ? pick(rng, ["equal", "right", "tall"]) : shape === "rectangle" ? pick(rng, [1.6, 1.8, 2.2]) : null;
  let rot = 0;
  if (difficulty === 2) {
    if (shape === "rectangle") rot = pick(rng, [0, 90]);
    else if (shape === "triangle") rot = pick(rng, [0, 0, 90, 180]);
  } else if (shape !== "circle") rot = pick(rng, [0, 20, 45, 90, 160]);
  return makeGeom(shape, variant, rot, pick(rng, [0.65, 0.8, 1]));
}

function genFlat(rng, difficulty, params) {
  const n = difficulty <= 1 ? 2 : difficulty === 2 ? 3 : 4;
  const target = pick(rng, FLAT_SHAPES);
  const others = shuffle(rng, FLAT_SHAPES.filter((s) => s !== target && !(target === "rectangle" && s === "square"))).slice(0, n - 1);
  const colors = shuffle(rng, COLORS);
  const objects = shuffle(rng, [target].concat(others)).map((s, i) => ({ id: "o" + i, shape: s, geom: flatGeom(rng, s, difficulty), color: colors[i] }));
  return Object.assign(base(params.skill, "Tap the " + target, "Tap the " + target + ".", [FLAT_HINT[target], "Look at each shape."]), {
    type: "tap",
    mode: "pictures",
    ask: "shape",
    target,
    objects,
    answer: objects.find((o) => o.shape === target).id,
    teach: "This is the " + target + ".",
  });
}

function genSameShape(rng, difficulty, params) {
  const n = difficulty <= 1 ? 2 : difficulty === 2 ? 3 : 4;
  const shape = pick(rng, FLAT_SHAPES);
  const variant = shape === "triangle" ? pick(rng, ["equal", "right", "tall"]) : shape === "rectangle" ? pick(rng, [1.6, 1.8, 2.2]) : null;
  const anchor = makeGeom(shape, variant, 0, 0.8);
  const rot = difficulty <= 1 || shape === "circle" ? 0 : pick(rng, [20, 45, 90, 160]);
  const twin = makeGeom(shape, variant, rot, pick(rng, [0.55, 1]));
  const others = shuffle(rng, FLAT_SHAPES.filter((s) => s !== shape && !crossed(s, shape))).slice(0, n - 1);
  const colors = shuffle(rng, COLORS);
  const list = [{ shape, geom: twin }].concat(others.map((s) => ({ shape: s, geom: flatGeom(rng, s, Math.max(2, difficulty)) })));
  const objects = shuffle(rng, list).map((o, i) => ({ id: "o" + i, shape: o.shape, geom: o.geom, color: colors[i + 1] }));
  return Object.assign(base(params.skill, "Same shape", "Tap the same shape. It can be bigger or smaller.", [
    "Look at the sides and corners.",
    "Size and color do not matter.",
  ]), {
    type: "tap",
    mode: "pictures",
    ask: "same",
    anchor: { shape, geom: anchor, color: colors[0] },
    objects,
    answer: objects.find((o) => o.geom === twin).id,
    teach: "This one is the same shape.",
  });
}

const WHERE_HINT = {
  above: "Above means higher up.",
  below: "Below means lower down.",
  "next to": "Next to means right beside it.",
};

function genWhere(rng, difficulty, params) {
  const spots = difficulty <= 1 ? ["above", "below"] : ["above", "below", rng() < 0.5 ? "left" : "right"];
  const things = shuffle(rng, THINGS).slice(0, spots.length);
  const colors = shuffle(rng, COLORS);
  const objects = spots.map((pos, i) => ({ id: "o" + i, icon: things[i].id, name: things[i].one, pos, color: colors[i] }));
  const askPos = pick(rng, spots);
  const ask = askPos === "left" || askPos === "right" ? "next to" : askPos;
  const label = ask.charAt(0).toUpperCase() + ask.slice(1);
  return Object.assign(base(params.skill, label + " the box", "Tap the one " + ask + " the box.", ["Find the box first.", WHERE_HINT[ask]]), {
    type: "tap",
    mode: "where",
    ask,
    ref: "box",
    objects: shuffle(rng, objects),
    answer: objects.find((o) => o.pos === askPos).id,
    teach: "This one is " + ask + " the box.",
  });
}

// Pictures made of two flat shapes, in a 100 box. Each piece is drawn from these numbers.
export const FIGURES = {
  house: {
    say: "the house",
    teach: "The house is made of a square and a triangle.",
    pieces: [
      { shape: "square", geom: { t: "poly", pts: [[28, 50], [72, 50], [72, 94], [28, 94]] } },
      { shape: "triangle", geom: { t: "poly", pts: [[20, 50], [50, 14], [80, 50]] } },
    ],
    distract: [["circle", "triangle"], ["circle", "square"], ["circle", "rectangle"], ["circle", "circle"]],
  },
  tree: {
    say: "the tree",
    teach: "The tree is made of a triangle and a rectangle.",
    pieces: [
      { shape: "triangle", geom: { t: "poly", pts: [[50, 6], [82, 64], [18, 64]] } },
      { shape: "rectangle", geom: { t: "poly", pts: [[42, 64], [58, 64], [58, 96], [42, 96]] } },
    ],
    distract: [["circle", "rectangle"], ["circle", "triangle"], ["circle", "square"], ["square", "square"]],
  },
  icecream: {
    say: "the ice cream cone",
    teach: "The ice cream cone is made of a circle and a triangle.",
    pieces: [
      { shape: "triangle", geom: { t: "poly", pts: [[28, 46], [72, 46], [50, 96]] } },
      { shape: "circle", geom: { t: "circle", cx: 50, cy: 30, r: 22 } },
    ],
    distract: [["square", "triangle"], ["circle", "square"], ["square", "rectangle"], ["square", "square"]],
  },
  lollipop: {
    say: "the lollipop",
    teach: "The lollipop is made of a circle and a rectangle.",
    pieces: [
      { shape: "rectangle", geom: { t: "poly", pts: [[45, 50], [55, 50], [55, 96], [45, 96]] } },
      { shape: "circle", geom: { t: "circle", cx: 50, cy: 30, r: 24 } },
    ],
    distract: [["circle", "triangle"], ["square", "triangle"], ["triangle", "triangle"]],
  },
  twoTriangles: {
    say: "this square",
    teach: "This square is made of two triangles.",
    pieces: [
      { shape: "triangle", geom: { t: "poly", pts: [[14, 14], [86, 14], [14, 86]] } },
      { shape: "triangle", geom: { t: "poly", pts: [[86, 14], [86, 86], [14, 86]] } },
    ],
    distract: [["circle", "circle"], ["circle", "triangle"], ["square", "circle"]],
  },
  twoSquares: {
    say: "this rectangle",
    teach: "This rectangle is made of two squares.",
    pieces: [
      { shape: "square", geom: { t: "poly", pts: [[8, 30], [50, 30], [50, 72], [8, 72]] } },
      { shape: "square", geom: { t: "poly", pts: [[50, 30], [92, 30], [92, 72], [50, 72]] } },
    ],
    distract: [["circle", "circle"], ["circle", "square"], ["circle", "triangle"]],
  },
};

function pairKey(pair) {
  return pair.slice().sort().join("+");
}

function genCombine(rng, difficulty, params) {
  const name = pick(rng, Object.keys(FIGURES));
  const fig = FIGURES[name];
  const want = difficulty <= 1 ? 1 : difficulty === 2 ? 2 : 3;
  const answerPair = fig.pieces.map((p) => p.shape);
  const pairs = [answerPair].concat(shuffle(rng, fig.distract).slice(0, want));
  const colors = shuffle(rng, COLORS);
  return Object.assign(base(params.skill, "Which two shapes?", "Which two shapes make " + fig.say + "?", [
    "Look at each part.",
    "Find the line between the parts.",
  ]), {
    type: "pick",
    presentation: "combine",
    figure: name,
    scene: { kind: "combine", pieces: fig.pieces.map((p, i) => ({ shape: p.shape, geom: p.geom, color: colors[i] })) },
    choices: shuffle(rng, pairs).map((pair) => ({ id: "c-" + pairKey(pair), pair: pair.slice().sort(), dist: 1 })),
    answer: "c-" + pairKey(answerPair),
    teach: fig.teach,
  });
}

const COUNT_SHAPES = ["circle", "triangle", "square", "hexagon"];
const SHAPE_PLURAL = { circle: "circles", triangle: "triangles", square: "squares", hexagon: "hexagons" };

function genShapeCount(rng, difficulty, params) {
  const target = pick(rng, COUNT_SHAPES);
  const range = difficulty <= 1 ? [1, 3] : difficulty === 2 ? [2, 5] : [3, 6];
  const n = int(rng, range[0], range[1]);
  const others = shuffle(rng, COUNT_SHAPES.filter((s) => s !== target)).slice(0, difficulty <= 1 ? 1 : 2);
  const list = [];
  for (let i = 0; i < n; i++) list.push(target);
  others.forEach((s) => {
    const c = int(rng, 1, difficulty <= 1 ? 2 : 3);
    for (let i = 0; i < c; i++) list.push(s);
  });
  const objects = shuffle(rng, list).map((s, i) => ({ id: "o" + i, icon: s, color: pick(rng, COLORS), size: "md" }));
  return Object.assign(base(params.skill, "How many " + SHAPE_PLURAL[target] + "?", "How many " + SHAPE_PLURAL[target] + "?", [
    "Find each " + target + ".",
    "Touch each " + target + " as you count.",
  ]), {
    type: "pick",
    presentation: "shapecount",
    target,
    scene: { kind: "shapes", objects },
    choices: choiceSet(rng, n, 1, 8, difficulty),
    answer: "n" + n,
    answerValue: n,
    secretNumber: n,
    teach: n === 1 ? "There is 1 " + target + "." : "There are " + n + " " + SHAPE_PLURAL[target] + ".",
  });
}

/* ---------- Measure Meadow: Dimensions Math KA Chapter 5, Earlybird A Units 7 to 9 ---------- */

function spaced(rng, count, lo, hi, gap) {
  if (count === 2) {
    const a = int(rng, lo, hi - gap);
    return [a, int(rng, a + gap, hi)];
  }
  const a = int(rng, lo, hi - 2 * gap);
  const b = int(rng, a + gap, hi - gap);
  return [a, b, int(rng, b + gap, hi)];
}

// Word for each comparison: [two things, three things].
const MEASURE_WORDS = {
  height: { more: ["taller", "the tallest"], less: ["shorter", "the shortest"] },
  length: { more: ["longer", "the longest"], less: ["shorter", "the shortest"] },
  jar: { more: ["more", "the most"], less: ["less", "the least"] },
  water: { more: ["more water", "the most water"], less: ["less water", "the least water"] },
};
export const MEASURE_GAP = { height: 15, length: 15, jar: 20, water: 15 };

function measureItem(rng, difficulty, params, measure, values, kind, hints) {
  const three = values.length === 3;
  const ask = rng() < 0.5 ? "more" : "less";
  const word = MEASURE_WORDS[measure][ask][three ? 1 : 0];
  const colors = shuffle(rng, COLORS);
  const objects = shuffle(rng, values).map((v, i) => ({ id: "o" + i, kind, value: v, color: measure === "water" ? "blue" : colors[i] }));
  const best = objects.reduce((a, b) => ((ask === "more" ? b.value > a.value : b.value < a.value) ? b : a));
  let prompt;
  let speak;
  let teach;
  if (measure === "height" || measure === "length") {
    prompt = "Which is " + word.replace("the ", "") + "?";
    speak = "Which one is " + word + "?";
    teach = "This one is " + word + ".";
  } else if (measure === "jar") {
    prompt = "Which holds " + word + "?";
    speak = "Which jar holds " + word + "?";
    teach = "This jar holds " + word + ".";
  } else {
    prompt = "Which has " + word + "?";
    speak = "Which glass has " + word + "?";
    teach = "This glass has " + word + ".";
  }
  return Object.assign(base(params.skill, prompt, speak, hints[ask]), {
    type: "tap",
    mode: "measure",
    measure,
    ask,
    word,
    objects,
    answer: best.id,
    teach,
  });
}

function genHeight(rng, difficulty, params) {
  const values = difficulty <= 1 ? [int(rng, 28, 42), int(rng, 78, 96)] : spaced(rng, difficulty >= 3 ? 3 : 2, 28, 96, difficulty >= 3 ? 18 : 22);
  return measureItem(rng, difficulty, params, "height", values, pick(rng, ["tower", "flower", "pencil"]), {
    more: ["Look at the tops.", "They stand on the same line. Which top is higher?"],
    less: ["Look at the tops.", "They stand on the same line. Which top is lower?"],
  });
}

function genLength(rng, difficulty, params) {
  const values = difficulty <= 1 ? [int(rng, 28, 42), int(rng, 78, 96)] : spaced(rng, difficulty >= 3 ? 3 : 2, 28, 96, difficulty >= 3 ? 18 : 22);
  return measureItem(rng, difficulty, params, "length", values, pick(rng, ["pencil", "ribbon"]), {
    more: ["They all start at the same line.", "Look where each one ends."],
    less: ["They all start at the same line.", "Look where each one ends."],
  });
}

function genCapacity(rng, difficulty, params) {
  if (rng() < 0.5) {
    const values = difficulty <= 1 ? [int(rng, 50, 58), int(rng, 92, 100)]
      : difficulty === 2 ? spaced(rng, 2, 50, 100, 30) : spaced(rng, 3, 50, 100, 22);
    return measureItem(rng, difficulty, params, "jar", values, "jar", {
      more: ["A bigger jar holds more.", "Look at the size of each jar."],
      less: ["A smaller jar holds less.", "Look at the size of each jar."],
    });
  }
  const values = difficulty <= 1 ? [int(rng, 15, 30), int(rng, 75, 90)]
    : difficulty === 2 ? spaced(rng, 2, 15, 90, 25) : spaced(rng, 3, 15, 90, 20);
  return measureItem(rng, difficulty, params, "water", values, "glass", {
    more: ["The glasses are the same. Look at the water.", "Which water is higher?"],
    less: ["The glasses are the same. Look at the water.", "Which water is lower?"],
  });
}

export const BLOCK_SHAPES = ["circle", "square", "triangle", "hexagon"];

function genWeight(rng, difficulty, params) {
  const roll = rng();
  const ask = difficulty <= 1 ? (roll < 0.5 ? "heavier" : "lighter") : roll < 0.4 ? "heavier" : roll < 0.8 ? "lighter" : "same";
  const shapes = shuffle(rng, BLOCK_SHAPES);
  const colors = shuffle(rng, COLORS);
  const low = ask === "same" ? "level" : rng() < 0.5 ? "left" : "right";
  const pans = ["left", "right"].map((side, i) => ({
    id: "w-" + side,
    side,
    shape: shapes[i],
    color: colors[i],
    weight: low === side ? 2 : 1,
  }));
  const heavy = pans.find((p) => p.side === low);
  const light = pans.find((p) => p.side !== low);
  const answer = ask === "same" ? "same" : ask === "heavier" ? heavy.id : light.id;
  const choices = pans.map((p) => ({ id: p.id, shape: p.shape, color: p.color, dist: 1 }));
  if (difficulty >= 2) choices.push({ id: "same", label: "Same", dist: 2 });
  const prompt = ask === "heavier" ? "Which is heavier?" : ask === "lighter" ? "Which is lighter?" : "Same weight?";
  const speak = ask === "same" ? "Do they weigh the same? Tap Same if they do." : "Look at the scale. Which one is " + ask + "?";
  const hints = ask === "heavier" ? ["The heavier side goes down.", "Look for the lower side."]
    : ask === "lighter" ? ["The lighter side goes up.", "Look for the higher side."]
      : ["When things weigh the same, the scale is level.", "Is one side lower?"];
  return Object.assign(base(params.skill, prompt, speak, hints), {
    type: "pick",
    presentation: "scale",
    ask,
    low,
    scene: { kind: "scale", low, pans },
    choices,
    answer,
    teach: ask === "heavier" ? "This one is heavier. Its side went down."
      : ask === "lighter" ? "This one is lighter. Its side went up." : "They weigh the same. The scale is level.",
  });
}

const GENERATORS = {
  count: genCount,
  subitize: genSubitize,
  frame: genFrame,
  compare: genCompare,
  bond: genBond,
  sort: genSort,
  odd: genOdd,
  position: genPosition,
  match: genMatch,
  ordinal: genOrdinal,
  pattern: genPattern,
  "one-more": genOneMore,
  solid: genSolid,
  curved: genCurved,
  closed: genClosed,
  "flat-shape": genFlat,
  where: genWhere,
  "same-shape": genSameShape,
  combine: genCombine,
  "shape-count": genShapeCount,
  height: genHeight,
  length: genLength,
  weight: genWeight,
  capacity: genCapacity,
};

export function generate(spec, seed, difficulty) {
  const diff = difficulty < 1 ? 1 : difficulty > 3 ? 3 : difficulty | 0;
  const rng = rngFrom(seed >>> 0);
  let entry = spec;
  if (spec.mix && spec.mix.length) entry = spec.mix[Math.floor(rng() * spec.mix.length)];
  const gen = GENERATORS[entry.gen];
  if (!gen) throw new Error("unknown generator " + entry.gen);
  const item = gen(rng, diff, entry.params || {});
  item.gen = entry.gen;
  item.difficulty = diff;
  const probs = problems(item);
  if (probs.length) {
    const err = new Error(entry.gen + " invalid: " + probs.join("; "));
    err.problems = probs;
    throw err;
  }
  return item;
}

export function grade(item, response) {
  if (!item) return false;
  if (item.type === "sort") {
    if (!response || typeof response !== "object") return false;
    return item.objects.every((o) => response[o.id] === o.bin);
  }
  if (item.type === "frame") return response === item.target;
  if (item.type === "bond") return response === item.answer;
  return response === item.answer;
}

export function applyScaffold(item, misses) {
  const n = misses | 0;
  if (n <= 0) return { item, reveal: false, hint: null };
  if (n >= 3) return { item, reveal: true, hint: item.hint2 || null };
  const hint = n === 1 ? item.hint1 : item.hint2;
  if ((item.type === "pick" || item.type === "pattern") && item.choices && item.choices.length > 2) {
    const wrong = item.choices.filter((c) => c.id !== item.answer);
    if (wrong.length >= 2) {
      const ranked = wrong.slice().sort((a, b) => (b.dist || 0) - (a.dist || 0));
      const drop = ranked[0].id;
      const choices = item.choices.filter((c) => c.id !== drop);
      const stillWrong = choices.filter((c) => c.id !== item.answer);
      if (stillWrong.length >= 1 && choices.some((c) => c.id === item.answer)) {
        return { item: Object.assign({}, item, { choices }), reveal: false, hint };
      }
    }
  }
  return { item, reveal: false, hint };
}

function mentions(text, num) {
  if (text == null || num == null) return false;
  return new RegExp("(?:^|\\D)" + num + "(?!\\d)").test(String(text));
}

function knownIcon(id) {
  return ICON_IDS.indexOf(id) >= 0;
}

export function problems(item) {
  const p = [];
  if (!item || typeof item !== "object") return ["empty"];
  if (!item.type) p.push("type");
  if (!item.skill) p.push("skill");
  if (!item.prompt || !item.speak) p.push("prompt");
  if (item.speak && item.speak.length > 180) p.push("speak long");
  if (item.secretNumber != null) {
    const ok = new Set(item.spokenOK || []);
    ["speak", "prompt", "hint1", "hint2"].forEach((field) => {
      if (item[field] && mentions(item[field], item.secretNumber) && !ok.has(item.secretNumber)) {
        p.push(field + " reveals " + item.secretNumber);
      }
    });
  }
  (item.mustMention || []).forEach((num) => {
    if (!mentions(item.speak, num)) p.push("speak missing " + num);
  });
  if (item.type === "pick" || item.type === "pattern") checkChoices(item, p);
  if (item.type === "pick") checkPick(item, p);
  if (item.type === "tap") checkTap(item, p);
  if (item.type === "frame") checkFrame(item, p);
  if (item.type === "sort") checkSort(item, p);
  if (item.type === "bond") checkBond(item, p);
  if (item.type === "pattern") checkPattern(item, p);
  return p;
}

function checkChoices(item, p) {
  const choices = item.choices || [];
  if (choices.length < 2) p.push("too few choices");
  const ids = choices.map((c) => c.id);
  if (new Set(ids).size !== ids.length) p.push("dup choice id");
  const correct = choices.filter((c) => c.id === item.answer);
  if (correct.length !== 1) p.push("answer not unique");
  if (choices.every((c) => typeof c.value === "number")) {
    const values = choices.map((c) => c.value);
    if (new Set(values).size !== values.length) p.push("dup value");
    if (item.answerValue != null) {
      const by = choices.filter((c) => c.value === item.answerValue);
      if (by.length !== 1 || by[0].id !== item.answer) p.push("value mismatch");
    }
    choices.forEach((c) => {
      if (c.id !== item.answer && c.value === item.answerValue) p.push("distractor equals answer");
    });
  }
}

function checkPick(item, p) {
  const scene = item.scene || {};
  if (item.presentation === "combine") return checkCombine(item, p);
  if (item.presentation === "scale") return checkScale(item, p);
  if (item.presentation === "shapecount") {
    const objs = scene.objects || [];
    if (COUNT_SHAPES.indexOf(item.target) < 0) p.push("count shape");
    if (objs.filter((o) => o.icon === item.target).length !== item.answerValue) p.push("shape count");
    if (item.answerValue < 1) p.push("no target");
    objs.forEach((o) => { if (!knownIcon(o.icon) || COUNT_SHAPES.indexOf(o.icon) < 0) p.push("icon " + o.icon); });
    return;
  }
  if (item.presentation === "static" || item.presentation === "flash") {
    const n = (scene.objects || []).length;
    if (n !== item.answerValue) p.push("object count " + n + " != " + item.answerValue);
    scene.objects.forEach((o) => { if (!knownIcon(o.icon)) p.push("icon " + o.icon); });
    if (item.presentation === "flash" && item.answerValue < 1) p.push("empty flash");
  } else if (item.presentation === "frame") {
    if (!scene || scene.filled !== item.answerValue) p.push("filled");
    if (scene.filled > scene.size || scene.filled < 0) p.push("fill range");
  } else if (item.presentation === "story") {
    const start = (scene.start || []).length;
    const extra = (scene.extra || []).length;
    if (extra !== 1) p.push("extra");
    if (start + extra !== item.answerValue) p.push("story count");
    if (item.answerValue !== start + 1) p.push("not one more");
    scene.start.concat(scene.extra).forEach((o) => { if (!knownIcon(o.icon)) p.push("icon"); });
  } else if (item.presentation === "line") {
    if (item.answerValue !== item.from + 1) p.push("hop");
    const pts = scene.points || [];
    if (pts.indexOf(item.from) < 0 || pts.indexOf(item.answerValue) < 0) p.push("points");
    if (new Set(pts).size !== pts.length) p.push("dup points");
    const cv = (item.choices || []).map((c) => c.value).slice().sort((a, b) => a - b);
    const pv = pts.slice().sort((a, b) => a - b);
    if (cv.join(",") !== pv.join(",")) p.push("line choices");
    if (item.from < 0 || item.answerValue > 10) p.push("line range");
  } else if (item.presentation === "match") {
    const pair = PAIRS.find((ab) => ab.indexOf(item.anchor) >= 0 && ab.indexOf(item.partner) >= 0);
    if (!pair) p.push("not a pair");
    const icons = (item.choices || []).map((c) => c.icon);
    if (icons.filter((id) => id === item.partner).length !== 1) p.push("partner choices");
    if (icons.indexOf(item.anchor) >= 0) p.push("anchor is a choice");
    if ((BLOCKED_WITH[item.anchor] || []).some((id) => icons.indexOf(id) >= 0)) p.push("confusable distractor");
    if (!knownIcon(item.anchor) || !knownIcon(item.partner)) p.push("pair icon");
    const low = (item.speak || "").toLowerCase();
    if (low.indexOf(item.partner) >= 0) p.push("speak names partner");
  } else p.push("presentation");
}

function checkTap(item, p) {
  if (item.mode === "pictures") return checkPictures(item, p);
  if (item.mode === "where") return checkWhere(item, p);
  if (item.mode === "measure") return checkMeasure(item, p);
  if (item.mode === "odd") {
    const objects = item.objects || [];
    if (objects.length < 3) p.push("odd size");
    const ans = objects.find((o) => o.id === item.answer);
    const others = objects.filter((o) => o.id !== item.answer);
    if (!ans || !others.length) { p.push("odd answer"); return; }
    const key = (o) => o.shape + "|" + o.color + "|" + o.size;
    if (new Set(others.map(key)).size !== 1) p.push("others differ");
    if (key(ans) === key(others[0])) p.push("not different");
    let diffs = 0;
    ["shape", "color", "size"].forEach((attr) => { if (ans[attr] !== others[0][attr]) diffs++; });
    if (diffs !== 1) p.push("diff count " + diffs);
    objects.forEach((o) => { if (!knownIcon(o.icon)) p.push("icon"); });
  } else if (item.mode === "position") {
    const objects = item.objects || [];
    const onSide = objects.filter((o) => o.side === item.ask);
    if (onSide.length !== 1) p.push("side");
    else if (onSide[0].id !== item.answer) p.push("side answer");
    else if (onSide[0].icon !== item.targetIcon) p.push("target icon");
    if (!objects.some((o) => o.side === "left") || !objects.some((o) => o.side === "right")) p.push("both sides");
    if (new Set(objects.map((o) => o.icon)).size !== objects.length) p.push("same icons");
    objects.forEach((o) => { if (!knownIcon(o.icon)) p.push("icon"); });
    if ((item.speak || "").indexOf(item.ask) < 0) p.push("speak side");
  } else if (item.mode === "ordinal") {
    const objects = item.objects || [];
    if (item.k < 1 || item.k > objects.length) p.push("k");
    if (item.from !== "top") p.push("direction");
    const target = objects[item.k - 1];
    if (!target || target.id !== item.answer) p.push("ordinal index");
    if (objects.some((o, i) => o.place !== i + 1)) p.push("places");
    if (new Set(objects.map((o) => o.icon)).size !== objects.length) p.push("dup ordinal icons");
    if (item.ordinalWord !== ORDINAL[item.k]) p.push("word");
    if ((item.speak || "").indexOf("top") < 0) p.push("speak top");
    objects.forEach((o) => { if (!knownIcon(o.icon)) p.push("icon"); });
  } else if (item.mode === "compare") {
    const groups = item.groups || [];
    if (groups.length !== 2) { p.push("groups"); return; }
    const ca = groups[0].objects.length;
    const cb = groups[1].objects.length;
    if (item.ask === "same") {
      if (ca !== cb) p.push("not same");
      if (item.answer !== "same") p.push("same answer");
    } else if (item.ask === "more") {
      if (ca === cb) p.push("tie");
      const win = ca > cb ? groups[0].id : groups[1].id;
      if (item.answer !== win) p.push("more");
      const winnerCount = ca > cb ? ca : cb;
      const loserCount = ca > cb ? cb : ca;
      if (!(winnerCount > loserCount)) p.push("more strict");
    } else if (item.ask === "fewer") {
      if (ca === cb) p.push("tie");
      const win = ca < cb ? groups[0].id : groups[1].id;
      if (item.answer !== win) p.push("fewer");
    } else p.push("ask");
    groups.forEach((g) => g.objects.forEach((o) => { if (!knownIcon(o.icon)) p.push("icon"); }));
  } else if (item.mode === "match-count") {
    const groups = item.groups || [];
    if (groups.length < 2) p.push("groups");
    const winners = groups.filter((g) => g.objects.length === item.target);
    if (winners.length !== 1) p.push("winners " + winners.length);
    else if (winners[0].id !== item.answer) p.push("match answer");
    if (item.showNumber !== item.target) p.push("show number");
    const lens = groups.map((g) => g.objects.length);
    if (new Set(lens).size !== lens.length) p.push("equal groups");
    groups.forEach((g) => g.objects.forEach((o) => { if (!knownIcon(o.icon)) p.push("icon"); }));
  } else p.push("tap mode");
}

function checkFrame(item, p) {
  if (item.frameSize !== 5 && item.frameSize !== 10) p.push("frame size");
  if (!Number.isInteger(item.target) || item.target < 0 || item.target > item.frameSize) p.push("target");
  if (!(item.bank >= item.target)) p.push("bank");
  if (item.model != null && item.model !== item.target) p.push("model");
}

function checkSort(item, p) {
  const bins = item.bins || [];
  const objects = item.objects || [];
  if (bins.length < 2) p.push("bins");
  const values = bins.map((b) => b.value);
  if (new Set(values).size !== values.length) p.push("dup bins");
  bins.forEach((b) => {
    if (!objects.some((o) => o.bin === b.id)) p.push("empty bin");
  });
  objects.forEach((o) => {
    const matches = bins.filter((b) => b.value === o[item.attribute]);
    if (matches.length !== 1) p.push("ambiguous");
    else if (matches[0].id !== o.bin) p.push("bin link");
    if (!knownIcon(o.icon)) p.push("icon");
  });
}

function checkBond(item, p) {
  if (!Number.isInteger(item.whole) || !Number.isInteger(item.given) || !Number.isInteger(item.answer)) p.push("ints");
  if (item.given + item.answer !== item.whole) p.push("sum");
  if (item.given < 1 || item.answer < 1 || item.whole < 2 || item.whole > 10) p.push("range");
  if (item.bank < item.answer) p.push("bond bank");
}

function checkPattern(item, p) {
  const full = RULES[item.rule];
  if (!full) { p.push("rule"); return; }
  if (item.sequence !== full.slice(0, 5) || item.next !== full[5]) p.push("sequence");
  const letters = Object.keys(item.tokens || {});
  const seen = {};
  letters.forEach((L) => {
    const t = item.tokens[L];
    const key = t.shape + "|" + t.color;
    if (seen[key]) p.push("token clash");
    seen[key] = true;
    if (!knownIcon(t.shape)) p.push("shape");
  });
  if ((item.shown || []).length !== 5) p.push("shown");
  (item.shown || []).forEach((tok, i) => {
    if (tok.letter !== item.sequence[i]) p.push("shown letter");
    const src = item.tokens[tok.letter];
    if (!src || src.shape !== tok.shape || src.color !== tok.color) p.push("shown token");
  });
  const nextChoices = (item.choices || []).filter((c) => c.letter === item.next);
  if (nextChoices.length !== 1 || nextChoices[0].id !== item.answer) p.push("pattern answer");
  (item.choices || []).forEach((c) => {
    const src = item.tokens[c.letter];
    if (!src || src.shape !== c.shape || src.color !== c.color) p.push("choice token");
  });
}

function checkPictures(item, p) {
  const objects = item.objects || [];
  if (objects.length < 2 || objects.length > 4) p.push("picture count");
  const ids = objects.map((o) => o.id);
  if (new Set(ids).size !== ids.length) p.push("dup ids");
  let fits;
  if (item.ask === "solid") {
    if (NAMED_SOLIDS.indexOf(item.target) < 0) p.push("solid target");
    fits = (o) => o.solid === item.target;
    if (new Set(objects.map((o) => o.solid)).size !== objects.length) p.push("dup solids");
  } else if (item.ask === "shape") {
    objects.forEach((o) => { if (classifyGeom(o.geom) !== o.shape) p.push("geom is not a " + o.shape); });
    fits = (o) => classifyGeom(o.geom) === item.target;
    if (item.target === "rectangle" && objects.some((o) => classifyGeom(o.geom) === "square")) p.push("square is also a rectangle");
  } else if (item.ask === "flat" || item.ask === "curved") {
    fits = (o) => (item.ask === "flat" ? ONLY_FLAT : CURVED_ALL_OVER).indexOf(o.solid) >= 0;
    objects.forEach((o) => { if (SOLIDS.indexOf(o.solid) < 0 || o.icon !== o.solid) p.push("solid"); });
  } else if (item.ask === "closed" || item.ask === "open") {
    fits = (o) => o.closed === (item.ask === "closed");
    objects.forEach((o) => { if (!OUTLINES[o.outline]) p.push("outline"); });
  } else if (item.ask === "same") {
    const a = item.anchor || {};
    if (classifyGeom(a.geom) !== a.shape) p.push("anchor geom");
    objects.forEach((o) => {
      if (classifyGeom(o.geom) !== o.shape) p.push("geom is not a " + o.shape);
      if (!sameShape(o.geom, a.geom) && (o.shape === a.shape || crossed(o.shape, a.shape))) p.push("near twin");
    });
    fits = (o) => sameShape(o.geom, a.geom);
  } else {
    p.push("ask");
    return;
  }
  const yes = objects.filter(fits);
  if (yes.length !== 1) p.push("fits " + yes.length);
  else if (yes[0].id !== item.answer) p.push("picture answer");
  objects.forEach((o) => { if (o.icon && !knownIcon(o.icon)) p.push("icon " + o.icon); });
}

function checkWhere(item, p) {
  const objects = item.objects || [];
  const pos = objects.map((o) => o.pos);
  if (new Set(pos).size !== pos.length) p.push("dup spots");
  if (new Set(objects.map((o) => o.icon)).size !== objects.length) p.push("dup icons");
  if (pos.indexOf("left") >= 0 && pos.indexOf("right") >= 0) p.push("two next to");
  const match = (o) => (item.ask === "next to" ? o.pos === "left" || o.pos === "right" : o.pos === item.ask);
  const yes = objects.filter(match);
  if (yes.length !== 1) p.push("where " + yes.length);
  else if (yes[0].id !== item.answer) p.push("where answer");
  if ((item.speak || "").indexOf(item.ask + " the box") < 0) p.push("speak where");
  if (!knownIcon(item.ref)) p.push("ref icon");
  objects.forEach((o) => { if (!knownIcon(o.icon)) p.push("icon"); });
}

function checkMeasure(item, p) {
  const objects = item.objects || [];
  if (objects.length !== 2 && objects.length !== 3) { p.push("measure count"); return; }
  const words = MEASURE_WORDS[item.measure];
  if (!words) { p.push("measure"); return; }
  const v = objects.map((o) => o.value).slice().sort((a, b) => a - b);
  for (let i = 1; i < v.length; i++) if (v[i] - v[i - 1] < MEASURE_GAP[item.measure]) p.push("too close");
  const target = item.ask === "more" ? v[v.length - 1] : v[0];
  const yes = objects.filter((o) => o.value === target);
  if (yes.length !== 1 || yes[0].id !== item.answer) p.push("measure answer");
  if (item.word !== words[item.ask][objects.length === 3 ? 1 : 0]) p.push("word");
  if ((item.speak || "").indexOf(item.word) < 0) p.push("speak word");
  if (v[0] < 10 || v[v.length - 1] > 100) p.push("range");
  if (item.measure === "water" && new Set(objects.map((o) => o.kind)).size !== 1) p.push("glasses differ");
}

function checkScale(item, p) {
  const pans = (item.scene && item.scene.pans) || [];
  if (pans.length !== 2) { p.push("pans"); return; }
  const [a, b] = pans;
  if (a.side !== "left" || b.side !== "right") p.push("pan sides");
  const low = a.weight === b.weight ? "level" : a.weight > b.weight ? "left" : "right";
  if (low !== item.scene.low || low !== item.low) p.push("tilt");
  if (a.shape === b.shape || a.color === b.color) p.push("blocks look alike");
  let want = "same";
  if (item.ask === "heavier") want = a.weight > b.weight ? a.id : b.id;
  else if (item.ask === "lighter") want = a.weight < b.weight ? a.id : b.id;
  if (item.ask !== "same" && low === "level") p.push("level but asks " + item.ask);
  if (item.ask === "same" && low !== "level") p.push("same but tilted");
  if (item.answer !== want) p.push("scale answer");
  pans.forEach((pan) => {
    if (!knownIcon(pan.shape)) p.push("icon");
    const c = (item.choices || []).find((x) => x.id === pan.id);
    if (!c || c.shape !== pan.shape || c.color !== pan.color) p.push("choice does not match pan");
  });
  if (item.ask === "same" && !(item.choices || []).some((c) => c.id === "same")) p.push("no same");
}

function checkCombine(item, p) {
  const fig = FIGURES[item.figure];
  if (!fig) { p.push("figure"); return; }
  const pieces = (item.scene && item.scene.pieces) || [];
  if (pieces.length !== 2) p.push("pieces");
  pieces.forEach((pc) => { if (classifyGeom(pc.geom) !== pc.shape) p.push("piece is not a " + pc.shape); });
  if (pieces.length === 2 && pieces[0].color === pieces[1].color) p.push("pieces same color");
  const truth = "c-" + pairKey(pieces.map((pc) => classifyGeom(pc.geom)));
  if (item.answer !== truth) p.push("combine answer");
  const allowed = fig.distract.map((d) => "c-" + pairKey(d));
  (item.choices || []).forEach((c) => {
    if (c.id !== "c-" + pairKey(c.pair)) p.push("pair id");
    if (c.id !== truth && allowed.indexOf(c.id) < 0) p.push("distractor not allowed");
    c.pair.forEach((s) => { if (!knownIcon(s)) p.push("icon"); });
  });
}
