/**
 * Browser checks. Run with Playwright installed:
 *   NODE_PATH=/path/to/node_modules node learn/tests/e2e.mjs
 * Serves nothing by itself; start a static server at the repo root first
 * and set LEARN_URL (default http://127.0.0.1:8765).
 */
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.LEARN_URL || "http://127.0.0.1:8765";
const OUT = process.env.LEARN_SHOTS || "/opt/cursor/artifacts/learn";
const VIEWS = [
  ["light", 390, 844],
  ["dark", 390, 844],
  ["light", 1280, 800],
  ["dark", 1280, 800],
];

const errors = [];
function fail(msg) { errors.push(msg); console.error("FAIL", msg); }
function assert(cond, msg) { if (!cond) fail(msg); }

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const page = await context.newPage();
page.on("pageerror", (e) => fail("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") fail("console: " + m.text()); });
page.on("request", (r) => {
  const u = r.url();
  if (!u.startsWith(BASE) && !u.startsWith("data:")) fail("external request " + u);
});

async function overflow() {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}
async function shoot(name, full) {
  for (const [theme, w, h] of VIEWS) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    await page.waitForTimeout(40);
    const over = await overflow();
    assert(over <= 1, name + " overflows by " + over + " at " + w + " " + theme);
    await page.screenshot({ path: OUT + "/" + name + "-" + theme + "-" + w + ".png", fullPage: !!full });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
}

await page.goto(BASE + "/learn/", { waitUntil: "networkidle" });
await shoot("landing", true);

await page.goto(BASE + "/learn/math/k/", { waitUntil: "networkidle" });
await page.getByTestId("avatar-rat").click();
await page.getByTestId("name").fill("Ada");
await page.getByTestId("play").click();
assert(await page.getByTestId("lesson-u1-left").getAttribute("data-state") === "open", "first lesson closed");
assert(await page.getByTestId("lesson-u1-odd").getAttribute("data-state") === "locked", "second lesson open too soon");
assert(await page.getByTestId("soon-u9").count() === 1, "number bonds missing from the map");
assert(await page.getByTestId("soon-u15").count() === 1, "money missing from the map");

await page.getByTestId("lesson-u1-left").click();
await page.getByTestId("your-turn").click();
const prompt = (await page.getByTestId("prompt").innerText()).trim();
const side = prompt.indexOf("left") >= 0 ? "left" : "right";
const other = side === "left" ? "right" : "left";
await page.locator('button[data-side="' + other + '"]').click();
assert((await page.getByTestId("feedback").innerText()).indexOf("Look again") >= 0, "gentle hint missing");
assert(await page.locator(".is-yes").count() === 0, "first miss revealed the answer");

await page.getByTestId("pause").click();
assert(await page.getByTestId("pause-overlay").isVisible(), "pause overlay hidden");
const during = (await page.getByTestId("prompt").innerText()).trim();
try { await page.locator('button[data-side="' + side + '"]').click({ force: true, timeout: 1000 }); } catch (e) { /* inert */ }
assert((await page.getByTestId("prompt").innerText()).trim() === during, "pause did not freeze the question");
await page.getByTestId("resume").click();
assert(await page.getByTestId("pause-overlay").isHidden(), "pause stayed up");

await page.reload({ waitUntil: "networkidle" });
assert((await page.getByTestId("prompt").innerText()).trim() === prompt, "reload changed the question: " + prompt);
assert((await page.getByTestId("hint").innerText()).trim().length > 0, "reload lost the hint");
assert(await page.locator(".is-yes").count() === 0, "reload revealed the answer");

const TOTAL = await page.locator(".dot").count();
assert(TOTAL === 10, "expected 10 practice dots, got " + TOTAL);
for (let i = 0; i < TOTAL; i++) {
  const text = (await page.getByTestId("prompt").innerText()).trim();
  const pick = text.indexOf("left") >= 0 ? "left" : "right";
  await page.locator('button[data-side="' + pick + '"]').click();
  if (i < TOTAL - 1) {
    await page.waitForFunction(() => {
      const f = document.querySelector('[data-testid="feedback"]');
      return f && f.textContent.indexOf("Yes") >= 0;
    });
    await page.waitForFunction(() => {
      const f = document.querySelector('[data-testid="feedback"]');
      return !f || f.textContent.indexOf("Yes") < 0;
    });
  }
}
await page.waitForSelector('[data-testid="celebrate"]');
const stars = await page.getByTestId("stars").getAttribute("data-stars");
assert(stars === "2" || stars === "3", "unexpected stars " + stars);
await shoot("celebrate", false);

await page.locator('a[href="#/"]').last().click();
await page.waitForSelector('[data-testid="lesson-u1-odd"]');
assert(await page.getByTestId("lesson-u1-left").getAttribute("data-state") === "done", "lesson not saved");
assert(await page.getByTestId("lesson-u1-odd").getAttribute("data-state") === "open", "next lesson stayed locked");
assert(await page.getByTestId("lesson-u2-count").getAttribute("data-state") === "locked", "unit 2 opened without the boss");
await shoot("map", true);

await page.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem("learn-progress-v1"));
  const c = raw.profiles[raw.activeId].courses["math-k"];
  ["u1-left","u1-odd","u1-sort","u1-pattern","u1-match","u1-boss","u2-count","u2-flash","u2-frame","u2-graph","u2-parts","u2-boss","u3-count","u3-frame","u3-order","u3-more","u3-boss","u4-curved","u4-solid","u4-closed","u4-name","u4-where","u4-same","u4-combine","u4-count","u4-boss"].forEach((id) => { c.completed[id] = true; });
  c.mastered["u1-boss"] = true;
  c.mastered["u2-boss"] = true;
  c.mastered["u3-boss"] = true;
  c.mastered["u4-boss"] = true;
  c.resume = null;
  localStorage.setItem("learn-progress-v1", JSON.stringify(raw));
});
await page.reload({ waitUntil: "networkidle" });

async function activity(hash, name) {
  await page.goto(BASE + "/learn/math/k/" + hash, { waitUntil: "networkidle" });
  await page.getByTestId("your-turn").click();
  await shoot(name, false);
}

await activity("#/play/u2-count", "activity-count");
await activity("#/play/u1-sort", "activity-sort");
await activity("#/play/u1-pattern", "activity-pattern");
await activity("#/play/u2-parts", "activity-bond");
await activity("#/play/u4-combine", "activity-combine");
await activity("#/play/u4-same", "activity-same-shape");
await page.goto(BASE + "/learn/math/k/#/", { waitUntil: "networkidle" });
assert(await page.getByTestId("lesson-u6-height").getAttribute("data-state") === "open", "Measure Meadow did not open after the Lake check");
assert(await page.getByTestId("lesson-u6-length").getAttribute("data-state") === "locked", "Measure Meadow opened too far");
assert(await page.getByTestId("soon-u4").count() === 0 && await page.getByTestId("soon-u6").count() === 0, "playable lands still listed as later");
assert(await page.getByTestId("soon-u5").count() === 1, "Pattern Path should stay on the later list");
await page.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem("learn-progress-v1"));
  const c = raw.profiles[raw.activeId].courses["math-k"];
  ["u6-height","u6-length","u6-weight"].forEach((id) => { c.completed[id] = true; });
  localStorage.setItem("learn-progress-v1", JSON.stringify(raw));
});
await page.reload({ waitUntil: "networkidle" });
await activity("#/play/u6-weight", "activity-scale");
await activity("#/play/u6-capacity", "activity-capacity");

await page.goto(BASE + "/learn/math/k/#/play/u1-sort", { waitUntil: "networkidle" });
await page.getByTestId("your-turn").click();
const token = page.locator('[data-testid="tray"] [data-testid="token"]').first();
const bin = page.locator('[data-testid="bin"]').first();
const from = await token.boundingBox();
const to = await bin.boundingBox();
assert(from && to, "drag targets missing");
const client = await context.newCDPSession(page);
const x1 = from.x + from.width / 2;
const y1 = from.y + from.height / 2;
const x2 = to.x + to.width / 2;
const y2 = to.y + 36;
await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x1, y: y1, id: 1 }] });
for (let i = 1; i <= 8; i++) {
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: x1 + (x2 - x1) * i / 8, y: y1 + (y2 - y1) * i / 8, id: 1 }],
  });
}
await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
await page.waitForTimeout(100);
const parked = await page.evaluate(() => {
  const t = document.querySelector('[data-testid="bin"] .token');
  return !!t;
});
assert(parked, "touch drag did not move a token into a bin");

await page.goto(BASE + "/learn/math/k/#/play/u2-flash", { waitUntil: "networkidle" });
await page.getByTestId("your-turn").click();
await page.getByTestId("pause").click();
await page.waitForTimeout(1800);
assert(await page.locator(".flash-hide").count() === 0, "subitize flash ran while paused");
await page.getByTestId("resume").click();
await page.waitForTimeout(1800);
assert(await page.locator(".flash-hide").count() === 1, "subitize did not hide after resume");

await page.goto(BASE + "/learn/math/k/#/parent", { waitUntil: "networkidle" });
const hold = page.getByTestId("hold");
const box = await hold.boundingBox();
await page.mouse.move(box.x + 24, box.y + 20);
await page.mouse.down();
await page.waitForTimeout(3200);
await page.mouse.up();
const q = await page.getByTestId("question").innerText();
const m = q.match(/(\d+)\s*([+−×])\s*(\d+)/);
assert(m, "adult question missing: " + q);
const value = m[2] === "+" ? Number(m[1]) + Number(m[3]) : m[2] === "−" ? Number(m[1]) - Number(m[3]) : Number(m[1]) * Number(m[3]);
await page.getByTestId("adult-answer").fill(String(value));
await page.locator('[data-testid="adult"] button').click();
await page.waitForSelector('[data-testid="parent"]');
assert((await page.getByTestId("time").innerText()).indexOf("Time played") >= 0, "time missing");
assert((await page.getByTestId("export").inputValue()).indexOf('"version":1') >= 0, "export missing");
const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
const bgDark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
assert(bg !== bgDark, "dark theme did not change the background");
await shoot("parent", true);

await browser.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("e2e ok");
