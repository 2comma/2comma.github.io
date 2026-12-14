/** Renders one activity. Pointer events cover mouse and touch. */
import { svg, mascot, uiIcon } from "./icons.js";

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

function iconEl(name, color, size) {
  const span = h("span", { class: "icon ink-" + (color || "green") + " sz-" + (size || "md") });
  span.innerHTML = svg(name);
  return span;
}

function blocked(view) {
  return view.watch || view.isPaused() || view.isLocked();
}

function token(icon, color, size, id) {
  const node = h("div", {
    class: "token sz-" + (size || "md"),
    "data-drag": "1",
    "data-testid": "token",
    "data-id": id || "",
  }, iconEl(icon, color, size || "md"));
  return node;
}

function attachToken(tokenNode, view, place) {
  tokenNode.addEventListener("pointerdown", (e) => {
    if (blocked(view)) return;
    if (e.button != null && e.button !== 0) return;
    e.preventDefault();
    tokenNode.setPointerCapture(e.pointerId);
    const rect = tokenNode.getBoundingClientRect();
    const dx = e.clientX - rect.left;
    const dy = e.clientY - rect.top;
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    function move(ev) {
      if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 8) return;
      moved = true;
      tokenNode.classList.add("dragging");
      tokenNode.style.position = "fixed";
      tokenNode.style.left = (ev.clientX - dx) + "px";
      tokenNode.style.top = (ev.clientY - dy) + "px";
      tokenNode.style.width = rect.width + "px";
      tokenNode.style.height = rect.height + "px";
      tokenNode.style.zIndex = "50";
    }
    function up(ev) {
      tokenNode.removeEventListener("pointermove", move);
      tokenNode.removeEventListener("pointerup", up);
      tokenNode.classList.remove("dragging");
      tokenNode.style.position = "";
      tokenNode.style.left = "";
      tokenNode.style.top = "";
      tokenNode.style.width = "";
      tokenNode.style.height = "";
      tokenNode.style.zIndex = "";
      ev.__handled = true;
      if (moved) {
        tokenNode.style.pointerEvents = "none";
        const hit = document.elementFromPoint(ev.clientX, ev.clientY);
        tokenNode.style.pointerEvents = "";
        const zone = hit && hit.closest("[data-drop]");
        if (zone) place(tokenNode, zone);
      } else togglePick(tokenNode);
    }
    tokenNode.addEventListener("pointermove", move);
    tokenNode.addEventListener("pointerup", up);
  });
  tokenNode.setAttribute("tabindex", "0");
  tokenNode.setAttribute("role", "button");
  tokenNode.setAttribute("aria-label", "Piece. Press Enter, then choose where it goes.");
  tokenNode.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    if (blocked(view)) return;
    togglePick(tokenNode);
  });
}

function togglePick(tokenNode) {
  const root = tokenNode.closest(".activity");
  if (!root) return;
  const was = root._picked === tokenNode;
  root.querySelectorAll(".token.is-pick").forEach((n) => n.classList.remove("is-pick"));
  root._picked = null;
  if (!was) {
    tokenNode.classList.add("is-pick");
    root._picked = tokenNode;
  }
}

function zoneTap(zone, view, place) {
  function drop() {
    if (blocked(view)) return;
    const root = zone.closest(".activity");
    const picked = root && root._picked;
    if (!picked) return;
    place(picked, zone);
    picked.classList.remove("is-pick");
    if (root) root._picked = null;
  }
  zone.addEventListener("pointerup", (e) => {
    if (e.__handled) return;
    drop();
  });
  zone.setAttribute("tabindex", "0");
  zone.setAttribute("role", "group");
  zone.addEventListener("keydown", (e) => {
    if (e.target !== zone || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    drop();
  });
}

function objsRow(list, size) {
  return h("div", { class: "objrow" }, list.map((o) => {
    const pic = iconEl(o.icon || o.shape, o.color, o.size || size || "md");
    pic.setAttribute("data-obj", "1");
    pic.setAttribute("data-icon", o.icon || o.shape || "");
    if (o.side) pic.setAttribute("data-side", o.side);
    return pic;
  }));
}

function choiceGrid(item, view) {
  const box = h("div", { class: "choices", "data-testid": "choices" });
  (item.choices || []).forEach((choice) => {
    const b = h("button", { type: "button", class: "choice", "data-choice": choice.id, "data-testid": "choice" });
    if (choice.shape) b.appendChild(iconEl(choice.shape, choice.color, "md"));
    else if (choice.icon) b.appendChild(iconEl(choice.icon, "green", "md"));
    else b.textContent = choice.label || "";
    if ((view.watch || view.reveal) && choice.id === item.answer) b.classList.add("is-yes");
    b.addEventListener("click", () => {
      if (blocked(view)) return;
      view.onAnswer(choice.id);
    });
    box.appendChild(b);
  });
  return box;
}

function mark(el, on) {
  if (on) el.classList.add("is-yes");
}

export function teachSpeech(item) {
  if (!item) return "Watch Pip.";
  if (item.type === "frame") return item.target === 0
    ? "Zero means none. Leave the frame empty, like this."
    : "Put " + item.target + " counters in the frame, like this.";
  if (item.type === "bond") return "The other part is " + item.answer + ".";
  if (item.type === "sort") return "Each one goes in the matching box.";
  if (item.type === "pattern") return "The pattern comes next, like this.";
  if (item.presentation === "story") return "Count them all. There are " + item.answerValue + " now.";
  if (item.presentation === "line") return "One more than " + item.from + " is " + item.answerValue + ".";
  if (item.presentation === "match") return "The " + item.partner + " goes with it.";
  if (item.mode === "position") return "This one is on the " + item.ask + ".";
  if (item.mode === "odd") return "This one is different.";
  if (item.mode === "ordinal") return "Starting from the top, this is the " + item.ordinalWord + " one.";
  if (item.mode === "compare") {
    if (item.ask === "same") return "The sides are the same.";
    return "This side has " + item.ask + ".";
  }
  if (item.mode === "match-count") return "This group has " + item.target + ".";
  if (item.answerValue != null) return "There are " + item.answerValue + ".";
  return "Watch Pip.";
}

export function answerSpeech(item) {
  return teachSpeech(item);
}

export function renderActivity(root, view) {
  const item = view.item;
  root.replaceChildren();
  const activity = h("section", { class: "activity" + (view.watch ? " is-watch" : "") });
  activity.appendChild(playbar(view));
  activity.appendChild(promptRow(item, view));
  if (view.hint) activity.appendChild(h("p", { class: "hint", "data-testid": "hint", text: view.hint }));
  else activity.appendChild(h("p", { class: "hint", "data-testid": "hint" }));
  activity.appendChild(h("p", { class: "feedback", "data-testid": "feedback" }));
  const stage = h("div", { class: "stage", "data-testid": "stage", dir: "ltr" });
  let actions = null;
  const flashLive = item.presentation === "flash" && !view.watch && !view.reveal && !(view.draft && view.draft.flashed);
  if (item.presentation === "line") {
    stage.appendChild(scene(item, view));
  } else if (item.type === "pick" || item.type === "pattern") {
    stage.appendChild(scene(item, view));
    if (item.type === "pattern") stage.appendChild(patternRow(item, view));
    actions = choiceGrid(item, view);
  } else if (item.type === "tap") {
    stage.appendChild(tapStage(item, view));
  } else if (item.type === "frame") {
    actions = frameStage(stage, item, view);
  } else if (item.type === "sort") {
    actions = sortStage(stage, item, view);
  } else if (item.type === "bond") {
    actions = bondStage(stage, item, view);
  }
  activity.appendChild(stage);
  if (actions) activity.appendChild(actions);
  if (flashLive) {
    activity.classList.add("hold-choices");
    if (view.clock) {
      view.clock.after(item.flashMs || 1000, () => {
        activity.classList.remove("hold-choices");
        stage.classList.add("flash-hide");
        view.onDraft({ flashed: true });
      });
    }
  } else if (item.presentation === "flash" && !view.watch && !view.reveal) {
    stage.classList.add("flash-hide");
  }
  if (view.watch) {
    const go = h("button", { type: "button", class: "go", "data-testid": "your-turn", text: "Your turn" });
    go.addEventListener("click", () => view.onYourTurn());
    activity.appendChild(go);
  }
  root.appendChild(activity);
}

function playbar(view) {
  const dots = h("div", { class: "dots", "aria-hidden": "true" });
  if (!view.watch) {
    for (let i = 0; i < view.total; i++) {
      dots.appendChild(h("span", { class: "dot" + (i < view.index ? " did" : i === view.index ? " now" : "") }));
    }
  }
  const streak = view.streak >= 2 ? h("span", { class: "streak", text: String(view.streak) }) : null;
  const pause = h("button", { type: "button", class: "iconbtn", "data-testid": "pause", "aria-label": "Pause" });
  pause.innerHTML = uiIcon("pause");
  pause.addEventListener("click", () => view.onPause());
  return h("div", { class: "playbar" }, pause, dots, streak, view.watch ? h("span", { class: "watchtag", text: "Watch" }) : null);
}

function promptRow(item, view) {
  const pip = h("div", { class: "pip", "aria-hidden": "true" });
  pip.innerHTML = mascot(view.reveal ? "oops" : "happy");
  const say = h("button", { type: "button", class: "iconbtn", "data-testid": "replay", "aria-label": "Hear it again" });
  say.innerHTML = uiIcon("speaker");
  say.addEventListener("click", () => view.onSpeak(view.watch ? teachSpeech(item) : item.speak, true));
  return h("div", { class: "promptrow" }, pip, h("h2", { "data-testid": "prompt", text: item.prompt }), say);
}

function scene(item, view) {
  const scene = item.scene || {};
  if (scene.kind === "objects") return objsRow(scene.objects, "lg");
  if (scene.kind === "anchor") {
    const pic = iconEl(scene.icon, "green", "lg");
    pic.setAttribute("data-icon", scene.icon);
    return h("div", { class: "anchor" }, pic);
  }
  if (scene.kind === "frame") return readFrame(scene);
  if (scene.kind === "story") {
    return h("div", { class: "story" },
      h("div", { class: "storypart" }, objsRow(scene.start, "md")),
      h("div", { class: "plus", text: "+" }),
      h("div", { class: "storypart extra" }, objsRow(scene.extra, "md")));
  }
  if (scene.kind === "line") return line(item, view);
  if (item.type === "pattern") return h("div");
  return h("div");
}

function readFrame(scene) {
  const grid = h("div", { class: "frame", "data-testid": "read-frame" });
  for (let i = 0; i < scene.size; i++) {
    const cell = h("div", { class: "cell" + (i < scene.filled ? " full" : "") });
    if (i < scene.filled) {
      const dot = h("span", { class: "counter", "data-obj": "1" });
      cell.appendChild(dot);
    }
    grid.appendChild(cell);
  }
  return grid;
}

function line(item, view) {
  const row = h("div", { class: "line", "data-testid": "line" });
  (item.scene.points || []).forEach((n) => {
    const b = h("button", { type: "button", class: "choice linept", "data-choice": "n" + n, "data-testid": "choice", text: String(n) });
    if (n === item.from) b.classList.add("is-start");
    if ((view.watch || view.reveal) && n === item.answerValue) b.classList.add("is-yes");
    b.addEventListener("click", () => {
      if (blocked(view)) return;
      view.onAnswer("n" + n);
    });
    row.appendChild(b);
  });
  return row;
}

function patternRow(item, view) {
  const row = h("div", { class: "pattern", "data-testid": "pattern" });
  item.shown.forEach((tok) => {
    const cell = h("div", { class: "pat" });
    cell.appendChild(iconEl(tok.shape, tok.color, "md"));
    cell.setAttribute("data-icon", tok.shape);
    row.appendChild(cell);
  });
  row.appendChild(h("div", { class: "pat blank", "aria-hidden": "true", text: "?" }));
  return row;
}

function tapStage(item, view) {
  if (item.mode === "position") return positionTap(item, view);
  if (item.mode === "odd") return oddTap(item, view);
  if (item.mode === "ordinal") return ordinalTap(item, view);
  if (item.mode === "compare") return compareTap(item, view);
  if (item.mode === "match-count") return matchTap(item, view);
  return h("div");
}

function tapButton(labelNode, id, view, yes) {
  const b = h("button", { type: "button", class: "tapc", "data-choice": id, "data-testid": "choice" }, labelNode);
  if (yes) b.classList.add("is-yes");
  b.addEventListener("click", () => {
    if (blocked(view)) return;
    view.onAnswer(id);
  });
  return b;
}

function positionTap(item, view) {
  const row = h("div", { class: "sides" });
  item.objects.forEach((o) => {
    const pic = iconEl(o.icon, o.color, "lg");
    pic.setAttribute("data-obj", "1");
    pic.setAttribute("data-icon", o.icon);
    pic.setAttribute("data-side", o.side);
    const b = tapButton(pic, o.id, view, (view.watch || view.reveal) && o.id === item.answer);
    b.setAttribute("data-side", o.side);
    row.appendChild(b);
  });
  return row;
}

function oddTap(item, view) {
  const row = h("div", { class: "objrow" });
  item.objects.forEach((o) => {
    const pic = iconEl(o.icon || o.shape, o.color, o.size || "md");
    const b = tapButton(pic, o.id, view, (view.watch || view.reveal) && o.id === item.answer);
    b.classList.add("sz-" + (o.size || "md"));
    row.appendChild(b);
  });
  return row;
}

function ordinalTap(item, view) {
  const list = h("ol", { class: "ord" });
  item.objects.forEach((o) => {
    const pic = iconEl(o.icon, o.color, "md");
    pic.setAttribute("data-obj", "1");
    pic.setAttribute("data-icon", o.icon);
    const b = tapButton(pic, o.id, view, (view.watch || view.reveal) && o.id === item.answer);
    b.setAttribute("data-place", String(o.place));
    list.appendChild(h("li", null, b));
  });
  return list;
}

function compareTap(item, view) {
  const row = h("div", { class: "sides" });
  item.groups.forEach((g) => {
    const stack = objsRow(g.objects, "sm");
    const b = tapButton(stack, g.id, view, (view.watch || view.reveal) && g.id === item.answer);
    b.classList.add("group");
    row.appendChild(b);
  });
  const same = h("button", { type: "button", class: "choice samebtn", "data-choice": "same", "data-testid": "same", text: "Same" });
  if ((view.watch || view.reveal) && item.answer === "same") same.classList.add("is-yes");
  same.addEventListener("click", () => {
    if (blocked(view)) return;
    view.onAnswer("same");
  });
  return h("div", null, row, same);
}

function matchTap(item, view) {
  const num = h("div", { class: "bignum", "data-testid": "shown-number", text: String(item.showNumber) });
  const row = h("div", { class: "sides wrap" });
  item.groups.forEach((g) => {
    const stack = objsRow(g.objects, "sm");
    const b = tapButton(stack, g.id, view, (view.watch || view.reveal) && g.id === item.answer);
    b.classList.add("group");
    row.appendChild(b);
  });
  return h("div", null, num, row);
}

function doneButton(view, read) {
  const b = h("button", { type: "button", class: "go", "data-testid": "done", text: "Done" });
  b.addEventListener("click", () => {
    if (blocked(view)) return;
    view.onAnswer(read());
  });
  return b;
}

function frameStage(stage, item, view) {
  const show = h("div", { class: "bignum", "data-testid": "target", text: String(item.showNumber) });
  stage.appendChild(show);
  if (item.model != null && item.model > 0) {
    const model = h("div", { class: "model" });
    for (let i = 0; i < item.model; i++) {
      const dot = h("span", { class: "counter", "data-obj": "1" });
      model.appendChild(dot);
    }
    stage.appendChild(model);
  }
  const grid = h("div", { class: "frame", "data-testid": "frame" });
  const cells = [];
  for (let i = 0; i < item.frameSize; i++) {
    const cell = h("div", { class: "cell", "data-drop": "cell", "data-testid": "cell" });
    cells.push(cell);
    grid.appendChild(cell);
  }
  const bank = h("div", { class: "bank", "data-drop": "bank", "data-testid": "bank" });
  const tokens = [];
  const pool = view.watch ? item.frameSize : item.bank;
  for (let i = 0; i < pool; i++) {
    const t = token("circle", "green", "sm", "t" + i);
    tokens.push(t);
    bank.appendChild(t);
  }
  const want = view.watch || view.reveal ? item.target : ((view.draft && view.draft.placed) || 0);
  tokens.slice(0, Math.min(want, tokens.length)).forEach((t, i) => cells[i].appendChild(t));
  function place(node, zone) {
    if (zone.dataset.drop === "bank") bank.appendChild(node);
    else if (zone.dataset.drop === "cell" && !zone.querySelector(".token")) zone.appendChild(node);
    view.onDraft({ placed: grid.querySelectorAll(".token").length, flashed: true });
  }
  if (!view.watch) {
    tokens.forEach((t) => attachToken(t, view, place));
    cells.forEach((c) => zoneTap(c, view, place));
    zoneTap(bank, view, place);
  }
  stage.appendChild(grid);
  stage.appendChild(bank);
  if (view.watch || view.reveal) return null;
  const add = h("button", { type: "button", class: "btn", "data-testid": "add-one", text: "Add one" });
  add.addEventListener("click", () => {
    if (blocked(view)) return;
    const loose = bank.querySelector(".token");
    const empty = cells.find((c) => !c.querySelector(".token"));
    if (loose && empty) {
      empty.appendChild(loose);
      view.onDraft({ placed: grid.querySelectorAll(".token").length });
    }
  });
  return h("div", { class: "actions" }, add, doneButton(view, () => grid.querySelectorAll(".token").length));
}

function sortStage(stage, item, view) {
  const tray = h("div", { class: "bank", "data-drop": "tray", "data-testid": "tray" });
  const bins = h("div", { class: "bins" });
  const binNodes = {};
  item.bins.forEach((b) => {
    const face = b.kind === "color"
      ? h("span", { class: "swatch ink-" + b.value })
      : b.kind === "size"
        ? iconEl("circle", "green", b.value === "lg" ? "lg" : "sm")
        : iconEl(b.value, "green", "md");
    const box = h("div", { class: "bin", "data-drop": "bin", "data-testid": "bin", "data-bin": b.id }, face);
    binNodes[b.id] = box;
    bins.appendChild(box);
  });
  const tokens = item.objects.map((o) => {
    const t = token(o.icon, o.color, o.size || "md", o.id);
    t.dataset.objId = o.id;
    return t;
  });
  const draft = view.draft && view.draft.bins;
  tokens.forEach((t) => {
    const obj = item.objects.find((o) => o.id === t.dataset.objId);
    const dest = (view.watch || view.reveal) ? obj.bin : (draft && draft[obj.id]);
    if (dest && binNodes[dest]) binNodes[dest].appendChild(t);
    else tray.appendChild(t);
  });
  function place(node, zone) {
    if (zone.dataset.drop === "tray") tray.appendChild(node);
    else if (zone.dataset.drop === "bin") zone.appendChild(node);
    const binsMap = {};
    Object.keys(binNodes).forEach((id) => {
      binNodes[id].querySelectorAll(".token").forEach((n) => { binsMap[n.dataset.objId] = id; });
    });
    view.onDraft({ bins: binsMap });
  }
  if (!view.watch) {
    tokens.forEach((t) => attachToken(t, view, place));
    Object.keys(binNodes).forEach((id) => zoneTap(binNodes[id], view, place));
    zoneTap(tray, view, place);
  }
  stage.appendChild(tray);
  stage.appendChild(bins);
  if (view.watch || view.reveal) return null;
  return h("div", { class: "actions" }, doneButton(view, () => {
    const binsMap = {};
    Object.keys(binNodes).forEach((id) => {
      binNodes[id].querySelectorAll(".token").forEach((n) => { binsMap[n.dataset.objId] = id; });
    });
    return binsMap;
  }));
}

function bondStage(stage, item, view) {
  const whole = h("div", { class: "bondwhole" }, h("div", { class: "bignum", text: String(item.whole) }));
  const given = h("div", { class: "bondpart locked" });
  for (let i = 0; i < item.given; i++) given.appendChild(h("span", { class: "counter", "data-obj": "1" }));
  const part = h("div", { class: "bondpart", "data-drop": "part", "data-testid": "part" });
  const bank = h("div", { class: "bank", "data-drop": "bank", "data-testid": "bank" });
  const tokens = [];
  for (let i = 0; i < item.bank; i++) {
    const t = token("circle", "blue", "sm", "b" + i);
    tokens.push(t);
    bank.appendChild(t);
  }
  const want = view.watch || view.reveal ? item.answer : ((view.draft && view.draft.filled) || 0);
  tokens.slice(0, Math.min(want, tokens.length)).forEach((t) => part.appendChild(t));
  function place(node, zone) {
    if (zone.dataset.drop === "bank") bank.appendChild(node);
    else if (zone.dataset.drop === "part") part.appendChild(node);
    view.onDraft({ filled: part.querySelectorAll(".token").length });
  }
  if (!view.watch) {
    tokens.forEach((t) => attachToken(t, view, place));
    zoneTap(part, view, place);
    zoneTap(bank, view, place);
  }
  const bond = h("div", { class: "bond" }, whole, h("div", { class: "bondparts" }, given, part));
  stage.appendChild(bond);
  stage.appendChild(bank);
  if (view.watch || view.reveal) return null;
  const add = h("button", { type: "button", class: "btn", "data-testid": "add-one", text: "Add one" });
  add.addEventListener("click", () => {
    if (blocked(view)) return;
    const loose = bank.querySelector(".token");
    if (loose) {
      part.appendChild(loose);
      view.onDraft({ filled: part.querySelectorAll(".token").length });
    }
  });
  return h("div", { class: "actions" }, add, doneButton(view, () => part.querySelectorAll(".token").length));
}

export function setFeedback(root, kind, text) {
  const node = root.querySelector('[data-testid="feedback"]');
  if (!node) return;
  node.textContent = text || "";
  node.className = "feedback" + (kind ? " " + kind : "");
  const pip = root.querySelector(".pip");
  if (pip) pip.innerHTML = mascot(kind === "yes" ? "cheer" : kind === "again" ? "think" : "happy");
}

export function setHint(root, text) {
  const node = root.querySelector('[data-testid="hint"]');
  if (node) node.textContent = text || "";
}
