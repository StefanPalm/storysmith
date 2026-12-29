import { chromium } from "playwright";
import { workbench, revise } from "./studio.mjs";
import { artwork } from "./art.mjs";
import fs from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const source = resolve("launch/calls/story.json");
const before = fs.readFileSync(source, "utf8");
const original = JSON.parse(before);
assert.throws(() => revise(original, []));
assert.throws(() =>
  revise(
    original,
    original.beats.map(() => " "),
  ),
);

const bench = workbench(source);
// Keep whatever the person last chose out of the test, and put it back after.
const saved = join(bench.dir, "words.json");
const kept = fs.existsSync(saved) && fs.readFileSync(saved);
fs.rmSync(saved, { force: true });
const { server, url } = await bench.serve();
const b = await chromium.launch({
  channel: "chrome",
  args: ["--autoplay-policy=no-user-gesture-required"],
});
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const story = () =>
    JSON.parse(fs.readFileSync(join(bench.dir, "story.json"), "utf8"));
  const playing = () => p.waitForSelector("#screen[aria-label=Pause]");
  const stopped = () => p.waitForSelector("#screen[aria-label=Play]");
  const picture = () =>
    p.evaluate(() => document.querySelector("canvas").toDataURL());

  // Watch, with the words lighting up as they are spoken.
  await p.goto(url);
  await p.waitForSelector("#make");
  await p.click("#screen");
  await playing();
  await p.waitForFunction(
    () =>
      document.querySelector(".said")?.textContent ===
      "Each one took less than a minute.",
  );
  assert.equal(await p.locator("ol > li").count(), original.beats.length);

  // Each offered line plays its own scene, then stops there.
  await p.locator(".words").nth(2).click();
  assert.equal(
    await p.locator(".choice[aria-pressed=true] small").innerText(),
    "Suggested",
  );
  for (const [j, { label, spoken }] of original.beats[2].options.entries()) {
    await p
      .locator(".choice")
      .nth(j + 1)
      .click();
    await playing();
    assert.equal(
      await p.locator(".choice[aria-pressed=true] small").innerText(),
      label,
    );
    await stopped();
    assert.equal(story().beats[2].spoken, spoken);
  }
  assert.equal(story().approved, false);
  assert.equal(story().why, undefined);
  assert.equal(story().beats[2].options, undefined);

  // Words in the picture leave with the sentence that said them.
  const full = await picture();
  const mine = "We gave her a few minutes. She gave us her day.";
  await p.getByText("Use my own words").click();
  await p.fill(
    "textarea",
    "  We gave her a few minutes.\n She gave us her day. ",
  );
  await p.getByText("Hear it", { exact: true }).click();
  await p.waitForSelector(
    ".choice[aria-pressed=true] small:text('Your words')",
  );
  await stopped();
  assert.equal(story().beats[2].spoken, mine);
  assert.notEqual(await picture(), full);

  // A reload keeps the words, and the original is one choice away.
  await p.reload();
  await p.waitForSelector("#make");
  assert.equal(await p.locator(".words").nth(2).innerText(), mine);
  await p.locator(".words").nth(2).click();
  await p.locator(".choice").first().click();
  await playing();
  assert.equal(story().beats[2].spoken, original.beats[2].spoken);
  await p.locator(".choice").nth(3).click();
  await playing();

  // The film and the rehearsal player carry the chosen words.
  await p.click("#make");
  const save = p.getByText("Save the film");
  await save.waitFor({ timeout: 300000 });
  const [film] = await Promise.all([p.waitForEvent("download"), save.click()]);
  assert.equal(film.suggestedFilename(), "Three-calls.mp4");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-xerror",
    "-i",
    await film.path(),
    "-f",
    "null",
    "-",
  ]);
  const [player] = await Promise.all([
    p.waitForEvent("popup"),
    p.getByText("Rehearse it").click(),
  ]);
  await player.click("#try");
  await player.locator("#strip button").nth(2).click();
  assert.equal(await player.inputValue("#words"), mine);
  await player.close();
  await p.locator(".choice").first().click();
  await p.waitForSelector("#make");

  await p.setViewportSize({ width: 375, height: 720 });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);

  // Other pages may not use the narrator.
  const refused = await fetch(url + "/hear", {
    method: "POST",
    headers: { origin: "https://example.com" },
    body: "[]",
  });
  assert.equal(refused.status, 403);

  // The single file works alone, with every offered line and nothing to install.
  const file = resolve("build/studio-test.html");
  await bench.portable(file);
  const alone = await b.newContext({ offline: true });
  const q = await alone.newPage();
  q.on("pageerror", (e) => errors.push(e.message));
  await q.goto(pathToFileURL(file).href);
  await q.locator(".words").nth(1).click();
  await q.locator(".choice").nth(1).click();
  await q.waitForSelector("#screen[aria-label=Pause]");
  assert.equal(
    await q.locator(".choice[aria-pressed=true] small").innerText(),
    original.beats[1].options[0].label,
  );
  assert.equal(await q.getByText("Use my own words").count(), 0);
  assert.equal(await q.locator("#make").count(), 0);
  assert.deepEqual(errors, []);

  // A storyboard shows each picture with its sentence, and all of them in the strip.
  const folder = resolve("build/studio-test-board");
  fs.mkdirSync(join(folder, "board"), { recursive: true });
  fs.writeFileSync(join(folder, "story.json"), before);
  const cuts = original.beats.map(({ id }) => ({ beat: id, line: 1 }));
  cuts.splice(1, 0, { beat: cuts[0].beat, line: 2 });
  const reds = cuts.map((cut, i) => {
    cut.image = i + ".png";
    const red = 30 + i * 45;
    execFileSync("ffmpeg", [
      ...["-v", "error", "-y", "-f", "lavfi", "-i"],
      `color=c=0x${red.toString(16)}0000:s=64x36`,
      ...["-frames:v", "1", join(folder, "board", cut.image)],
    ]);
    return red;
  });
  const list = join(folder, "board/board.json");
  fs.writeFileSync(list, JSON.stringify(cuts));
  const boards = resolve("build/studio-test-board.html");
  await workbench(join(folder, "story.json")).portable(boards);
  await q.goto(pathToFileURL(boards).href);
  assert.equal(await q.locator("#bar img").count(), cuts.length);
  for (const n of [1, 3]) {
    await q.locator("#bar button").nth(n).click();
    await q.waitForSelector(`#bar button:nth-child(${n + 1}).current`);
    await q.waitForFunction((red) => {
      const c = document.querySelector("canvas");
      const seen = c.getContext("2d").getImageData(640, 60, 1, 1).data[0];
      return Math.abs(seen - red) < 12;
    }, reds[n]);
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(list, JSON.stringify(cuts.slice(0, -1)));
  assert.throws(() => artwork(join(folder, "story.json")), /no picture for/);

  assert.equal(fs.readFileSync(source, "utf8"), before);
  console.log(
    "PASS words beside the picture, offered lines, own words, return, film, rehearsal, single file and storyboard",
  );
} finally {
  await b.close();
  server.close();
  server.closeAllConnections();
  if (kept) fs.writeFileSync(saved, kept);
  else fs.rmSync(saved, { force: true });
}
