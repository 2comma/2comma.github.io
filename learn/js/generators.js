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
  .concat(["sock", "shoe", "pencil", "paper", "nest", "bee", "cloud", "umbrella", "bowl", "spoon", "crown", "rainbow", "sun"]);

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
