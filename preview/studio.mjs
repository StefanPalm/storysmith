// Watch a story with its words beside it, and hear a line another way.
// The page draws the pictures while it plays, so a new line only needs a voice.
import http from "node:http";
import fs from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { check } from "../skills/story-architecture/scripts/check.mjs";
import { packageCalls } from "../launch/package-calls.mjs";
import { artwork } from "./art.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const calls = join(root, "launch/calls/story.json");
const read = (file) => fs.readFileSync(file, "utf8");
const tidy = (words) => words.trim().replace(/\s+/g, " ");
const hash = (text) => createHash("sha256").update(text).digest("hex");
const RATE = 24000;

// The story as the speaker now tells it. The source file is never touched.
export function revise(project, words) {
  if (
    !Array.isArray(words) ||
    words.length !== project.beats.length ||
    words.some((s) => typeof s !== "string" || !s.trim() || s.length > 10000)
  )
    throw Error("Check the words in each scene.");
  const draft = structuredClone(project);
  draft.beats.forEach((b, j) => {
    if (tidy(b.spoken) === tidy(words[j])) return;
    draft.approved = false;
    delete draft.why;
    delete b.options;
    b.spoken = tidy(words[j]);
    const flag =
      "Review sources, cue and visual timing for revised beat " + b.id;
    if (!draft.open.includes(flag)) draft.open.push(flag);
  });
  check(draft);
  return draft;
}

async function run(cmd, args, env) {
  const child = spawn(cmd, args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: ["ignore", "ignore", "inherit"],
  });
  const code = await new Promise((done) =>
    child.on("error", () => done("missing")).on("exit", done),
  );
  if (code !== 0) throw Error(cmd + " stopped (" + code + ")");
}

export function workbench(source = calls, art) {
  source = resolve(source);
  const pictures = () => artwork(source, art);
  const dir = join(root, "build/studio", basename(dirname(source)));
  const saved = join(dir, "words.json");
  fs.mkdirSync(dir, { recursive: true });

  // Read afresh, so a revision by the coach appears when the page is reloaded.
  function story() {
    const project = JSON.parse(read(source));
    check(project);
    return project;
  }
  function lastWords(project) {
    let kept = {};
    try {
      kept = JSON.parse(read(saved));
    } catch {}
    return project.beats.map((b) =>
      kept[b.id]?.was === b.spoken ? kept[b.id].now : tidy(b.spoken),
    );
  }
  function keep(project, words) {
    const draft = revise(project, words);
    const rows = project.beats.map((b, j) => [
      b.id,
      { was: b.spoken, now: tidy(words[j]) },
    ]);
    fs.writeFileSync(
      saved,
      JSON.stringify(Object.fromEntries(rows), null, 2) + "\n",
    );
    fs.writeFileSync(
      join(dir, "story.json"),
      JSON.stringify(draft, null, 2) + "\n",
    );
    return draft;
  }

  // One run of the narrator, cut back into one clip per scene.
  const clips = new Map();
  const id = (project, beat, spoken) =>
    JSON.stringify([
      project.previewSpeed,
      project.previewGap,
      beat.pause,
      tidy(spoken),
    ]);
  let queue = Promise.resolve();
  function record(project, parts) {
    const job = queue.then(async () => {
      const missing = parts.filter(
        (p) => !clips.has(id(project, p.beat, p.spoken)),
      );
      if (!missing.length) return;
      const { previewSpeed, previewGap } = project;
      const text = JSON.stringify({
        previewSpeed,
        previewGap,
        beats: missing.map(({ beat, spoken }) => ({
          id: beat.id,
          pause: beat.pause,
          spoken: tidy(spoken),
        })),
      });
      const out = join(
        dir,
        hash(text + (process.env.STORY_VOICE || "")).slice(0, 16),
      );
      if (!fs.existsSync(join(out, "timing.json"))) {
        fs.mkdirSync(out, { recursive: true });
        fs.writeFileSync(join(out, "story.json"), text);
        await run(
          "uv",
          ["run", "--python", "3.12", "--with", "soundfile", "--with"].concat(
            "kokoro-onnx",
            "preview/voice.py",
            join(out, "story.json"),
            out,
          ),
          { VOICE_CACHE: join(root, "build/voice-cache") },
        );
      }
      const wav = fs.readFileSync(join(out, "track.wav"));
      const pcm = wav.subarray(wav.indexOf("data") + 8);
      JSON.parse(read(join(out, "timing.json"))).forEach((t, j) => {
        const from = Math.round(t.start * RATE) * 2;
        const sound = pcm.subarray(
          from,
          from + Math.round(t.seconds * RATE) * 2,
        );
        clips.set(id(project, missing[j].beat, missing[j].spoken), {
          seconds: t.seconds,
          lines: t.lines,
          sound: sound.toString("base64"),
        });
      });
    });
    queue = job.catch(() => {});
    return job;
  }
  async function hear(project, words) {
    revise(project, words);
    await record(
      project,
      project.beats.map((beat, j) => ({ beat, spoken: words[j] })),
    );
    keep(project, words);
    return project.beats.map((b, j) => clips.get(id(project, b, words[j])));
  }
  const lines = (beat) => [
    beat.spoken,
    ...(beat.options || []).map((o) => o.spoken),
  ];

  function page(project, words, ready) {
    const data = {
      title: project.title,
      words,
      ready,
      beats: project.beats.map(({ options = [], ...beat }) => ({
        ...beat,
        spoken: tidy(beat.spoken),
        options: [{ label: "Suggested", spoken: beat.spoken }, ...options].map(
          (o) => ({ label: o.label, spoken: tidy(o.spoken) }),
        ),
      })),
    };
    return read(join(root, "preview/studio.html"))
      .replace("/*ART*/", () => pictures().replaceAll("</script", "<\\/script"))
      .replace("/*DRAW*/", () => read(join(root, "preview/draw.js")))
      .replace("/*DATA*/", () =>
        JSON.stringify(data).replaceAll("<", "\\u003c"),
      );
  }

  // A single file for someone without StorySmith. It holds every offered line.
  async function portable(file) {
    const project = story();
    for (const beat of project.beats)
      await record(
        project,
        lines(beat).map((spoken) => ({ beat, spoken })),
      );
    const ready = project.beats.map((beat) =>
      Object.fromEntries(
        lines(beat).map((s) => [tidy(s), clips.get(id(project, beat, s))]),
      ),
    );
    const words = project.beats.map((b) => tidy(b.spoken));
    fs.writeFileSync(file, page(project, words, ready));
  }

  // The film and the rehearsal player, with the words as they are now.
  const films = new Map();
  function film(project, words) {
    const draft = keep(project, words);
    const text = JSON.stringify(draft, null, 2) + "\n";
    const drawn = pictures();
    const key = hash(text + drawn).slice(0, 16);
    if (!films.has(key)) {
      const job = (async () => {
        const out = join(root, "build", "film-" + key);
        if (!fs.existsSync(join(out, "done"))) {
          fs.mkdirSync(out, { recursive: true });
          fs.writeFileSync(join(out, "story.json"), text);
          fs.writeFileSync(join(out, "visuals.js"), drawn);
          await run(process.execPath, [
            "preview/build.mjs",
            join(out, "story.json"),
          ]);
          if (source === calls) packageCalls(join(out, "story.json"), out);
          fs.writeFileSync(join(out, "done"), "");
        }
        return key;
      })();
      films.set(key, job);
      job.catch(() => films.delete(key));
    }
    return films.get(key);
  }

  async function serve(port = 0) {
    story();
    let hosts;
    const server = http.createServer(async (req, res) => {
      const send = (code, type, body, more) => {
        res.writeHead(code, {
          "content-type": type,
          "cache-control": "no-store",
          ...more,
        });
        res.end(body);
      };
      // Only this page may talk to the narrator.
      const from = req.headers.origin?.replace("http://", "");
      if (!hosts.includes(req.headers.host) || (from && !hosts.includes(from)))
        return send(403, "text/plain", "");
      try {
        const html = "text/html; charset=utf-8";
        const project = story();
        if (req.method === "GET" && req.url === "/")
          return send(200, html, page(project, lastWords(project)));
        const made = req.url.match(/^\/(film|rehearse)\/([0-9a-f]{16})$/);
        if (req.method === "GET" && made && films.has(made[2])) {
          const out = join(root, "build", "film-" + (await films.get(made[2])));
          if (made[1] === "rehearse")
            return send(200, html, read(join(out, "StorySmith.html")));
          const name = project.title.replace(/[^\p{L}\p{N}]+/gu, "-");
          return send(
            200,
            "video/mp4",
            fs.readFileSync(join(out, "preview.mp4")),
            {
              "content-disposition":
                "attachment; filename*=UTF-8''" +
                encodeURIComponent(name + ".mp4"),
            },
          );
        }
        if (req.method === "POST" && ["/hear", "/film"].includes(req.url)) {
          let body = "";
          for await (const chunk of req) {
            body += chunk;
            if (body.length > 1e6) return send(413, "text/plain", "");
          }
          const make = req.url === "/hear" ? hear : film;
          const made = await make(project, JSON.parse(body));
          return send(200, "application/json", JSON.stringify(made));
        }
        send(404, "text/plain", "");
      } catch (e) {
        console.error(e.message);
        send(500, "text/plain", "");
      }
    });
    server.listen(port, "127.0.0.1");
    await once(server, "listening");
    port = server.address().port;
    hosts = ["127.0.0.1:" + port, "localhost:" + port];
    // The story first, then the other lines, so choosing one is instant.
    (async () => {
      const project = story();
      await hear(project, lastWords(project));
      for (const beat of project.beats)
        await record(
          project,
          lines(beat).map((spoken) => ({ beat, spoken })),
        );
    })().catch((e) => console.error(e.message));
    return { server, url: "http://127.0.0.1:" + port };
  }
  return { serve, portable, dir };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href
) {
  const args = process.argv.slice(2);
  const at = args.indexOf("--file");
  const [, file] = at < 0 ? [] : args.splice(at, 2);
  const open = !args.includes("--no-open");
  try {
    const bench = workbench(...args.filter((a) => a !== "--no-open"));
    if (at >= 0) {
      if (!file) throw Error("Name the file to write after --file.");
      await bench.portable(resolve(file));
      console.log("Saved", resolve(file));
    } else {
      const { url } = await bench.serve();
      console.log("Your story is open at " + url);
      console.log("Close this window when you’re finished.");
      const opener = { darwin: "open", linux: "xdg-open" }[process.platform];
      if (open && opener)
        spawn(opener, [url], { stdio: "ignore" }).on("error", () => {});
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
