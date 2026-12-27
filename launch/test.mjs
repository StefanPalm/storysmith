import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import JSZip from "jszip";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(7500);
  await p.context().setOffline(true);
  await p.goto(pathToFileURL("demo/Three-calls.html").href);
  assert(await p.isVisible("#introMovie"));
  const note = p.locator("#welcome .storyWhy");
  assert(!(await note.isVisible()));
  await p.evaluate(() => document.querySelector("#introMovie").play());
  await p.waitForFunction(() => introMovie.currentTime > 0.2);
  await p.evaluate(() => {
    introMovie.currentTime = introMovie.duration - 0.45;
  });
  await p.waitForFunction(() =>
    document.querySelector("#line").textContent.includes("your turn"),
  );
  await note.locator("summary").click();
  assert.match(
    await note.locator("blockquote").innerText(),
    /we answered three calls/,
  );
  const original = await note.locator("img").getAttribute("src");
  await note.locator("button").click();
  assert.match(await note.locator("blockquote").innerText(), /Nora called/);
  assert.notEqual(await note.locator("img").getAttribute("src"), original);
  await p.click("#takeOver");
  assert(!(await note.isVisible()));
  assert.equal(await p.textContent("#chapter"), "The afternoon");
  await p.fill("#words", "I only saw a stopwatch.");
  assert.equal(await p.textContent("#updateVoice"), "Save draft for narration");
  const saved = p.waitForEvent("download");
  await p.click("#updateVoice");
  const draft = JSON.parse(await fs.readFile(await (await saved).path()));
  assert.equal(draft.approved, false);
  assert.equal(draft.why, undefined);
  assert.match(draft.beats[0].spoken, /we answered three calls/);
  assert.equal(draft.beats[2].spoken, "I only saw a stopwatch.");
  await p.click("#share");
  await p.fill("#deckTitle", "One afternoon");
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("#ppt")]);
  const deck = await JSZip.loadAsync(await fs.readFile(await d.path()));
  assert(
    (
      await deck.file("ppt/notesSlides/notesSlide4.xml").async("string")
    ).includes("I only saw a stopwatch."),
  );
  assert(
    (await deck.file("ppt/slides/slide1.xml").async("string")).includes(
      "One afternoon",
    ),
  );
  for (const file of deck.file(/^ppt\/notesSlides\/notesSlide.*xml$/))
    assert(!(await file.async("string")).includes("When should we name Nora"));
  await p.click("#close");
  await p.getByText("Introduction", { exact: true }).click();
  await p.setViewportSize({ width: 375, height: 720 });
  await p.reload();
  await p.getByText("Read the film transcript", { exact: true }).click();
  await note.locator("summary").click();
  await note.locator("button").click();
  await note.locator("button").click();
  assert.equal(await note.locator("img").getAttribute("src"), original);
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log(
    "PASS offline intro, rehearsal handoff, revised deck, return and mobile width",
  );
} finally {
  await b.close();
}
