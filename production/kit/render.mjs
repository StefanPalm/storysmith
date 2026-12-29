// Turns a film.js into pictures. Run it from the StorySmith checkout. A frame number is seconds x 24.
const HELP = `node production/kit/render.mjs <film.js> <one of>
  --sheet all.jpg [--every 12]       the whole film at a glance, with time stamps
  --strips <new folder> [--every 6]  larger sheets of 15 frames and a list of shots: what the critic sees
  --stills 0,40,96 --dir <folder>    full-size frames
  --board <folder> [--only 2,5]      a storyboard made with board.js: one still per cut, board.json and sheet.jpg
  --check                            does a frame look the same when reached out of order?
  --jumps                            does any visible part teleport between two instants?
  --out silent.mp4                   the film, without sound
Optional: --spp <samples per frame, best as a multiple of 12> --from <frame> --to <frame>
          --size 1920x1080 (a board has it already) --cols <n> --width <px> --variant <text the film reads as window.VARIANT>`;
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";
import { finishBoard, still as numbered, tile } from "./tile.mjs";

const FPS = 24;
const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const has = (k) => process.argv.includes("--" + k);
const arg = (k, d) =>
  has(k) ? process.argv[process.argv.indexOf("--" + k) + 1] : d;
const film = process.argv[2];
const mode = [
  "jumps",
  "check",
  "strips",
  "sheet",
  "stills",
  "board",
  "out",
].find(has);
const target = mode && !["jumps", "check"].includes(mode) ? arg(mode) : "none";
if (
  !film ||
  film.startsWith("--") ||
  !mode ||
  !target ||
  target.startsWith("--")
) {
  console.log(HELP);
  process.exit(1);
}
if (
  mode === "strips" &&
  fs.existsSync(target) &&
  fs.readdirSync(target).length
) {
  console.log(
    `${target} already holds files. Use a new folder for each round.`,
  );
  process.exit(1);
}
const size = arg("size", mode === "board" ? "1920x1080" : "1280x720");
const [width, height] = size.split("x").map(Number);
if (!(width >= 16 && height >= 16)) throw Error("--size needs 1920x1080");
const SIZE = { width, height };
const spp = +arg(
  "spp",
  { sheet: 12, strips: 24, stills: 24, board: 120, out: 96 }[mode] || 12,
);
if (!(spp >= 1)) throw Error("--spp needs a number");

const bundle = await build({
  entryPoints: [film],
  bundle: true,
  write: false,
  format: "iife",
  loader: { ".jpg": "dataurl", ".png": "dataurl" },
  nodePaths: [path.join(root, "node_modules")],
});
const js = bundle.outputFiles[0].text;

// The page draws each frame and posts the raw pixels back here.
let sink;
const page = `<!doctype html><body style="margin:0;background:#000"><script>window.SIZE=${JSON.stringify([width, height])};window.VARIANT=${JSON.stringify(arg("variant", "")).replace(/</g, "\\u003c")}</script><script src="/film.js"></script>`;
const server = http.createServer((q, r) => {
  if (q.method === "POST") {
    const parts = [];
    q.on("data", (c) => parts.push(c));
    q.on("end", async () => {
      await sink(Buffer.concat(parts));
      r.end();
    });
  } else if (q.url === "/film.js") {
    r.setHeader("content-type", "text/javascript");
    r.end(js);
  } else {
    r.setHeader("content-type", "text/html");
    r.end(page);
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/`;

const args = ["--enable-gpu", "--ignore-gpu-blocklist"];
if (process.platform === "darwin") args.push("--use-angle=metal");
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args,
});
const pg = await browser.newPage({ viewport: SIZE });
pg.on("console", (m) => {
  if (!/GPU stall/.test(m.text())) console.log("page:", m.text().slice(0, 600));
});
pg.on("pageerror", (e) => {
  console.log("ERR", e.stack.slice(0, 900));
  process.exit(1);
});
await pg.goto(url);
await pg.waitForFunction("window.ready", null, { timeout: 60000 });
const frames = await pg.evaluate("window.frames_");
const from = +arg("from", 0);
const to = Math.min(+arg("to", frames), frames);
const started = Date.now();
const seconds = () => ((Date.now() - started) / 1000).toFixed(0) + "s";

const grab = (n, label) =>
  pg.evaluate(([n, s, u, l]) => window.grab(n, s, u, l), [n, spp, url, label]);
const RAW = [
  "-f",
  "rawvideo",
  "-pix_fmt",
  "rgba",
  "-s",
  `${SIZE.width}x${SIZE.height}`,
];
RAW.push("-r", String(FPS), "-i", "-");
function ffmpeg(a) {
  const p = spawn("ffmpeg", ["-y", "-loglevel", "error", ...a], {
    stdio: ["pipe", "inherit", "inherit"],
  });
  const closed = new Promise((r) => p.on("close", r));
  return {
    write: (b) => new Promise((r) => p.stdin.write(b, r)),
    async end() {
      p.stdin.end();
      if (await closed) throw Error("ffmpeg failed");
    },
  };
}
const name = (dir, n) => path.join(dir, `f${String(n).padStart(4, "0")}.png`);
async function still(n, dir, scale, label) {
  const filter = "vflip" + (scale ? `,scale=${scale}:-1` : "");
  const f = ffmpeg([...RAW, "-vf", filter, "-frames:v", "1", name(dir, n)]);
  sink = f.write;
  await grab(n, label);
  await f.end();
}
async function sheet(file, list, cols) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "frames-"));
  for (const n of list)
    await still(n, dir, arg("width", 640), (n / FPS).toFixed(2));
  tile(
    file,
    list.map((n) => name(dir, n)),
    cols,
  );
  fs.rmSync(dir, { recursive: true });
}
const every = (step) => {
  const list = [];
  for (let n = from; n < to; n += step) list.push(n);
  return list;
};

if (mode === "jumps") {
  const found = await pg.evaluate("window.jumps()");
  for (const [t, n, d, k, w] of found)
    console.log(`${t}s  frame ${n}  ${d} units, ${k} parts, near ${w}`);
  console.log(found.length ? found.length + " jumps" : "OK: nothing teleports");
  if (found.length) process.exitCode = 1;
} else if (mode === "check") {
  // Six frames in a row, two far away, then the sixth again. It must not have changed.
  let last;
  sink = async (b) => {
    last = b;
  };
  const a = Math.floor(frames / 3);
  for (let n = a; n < a + 6; n++) await grab(n);
  const before = last;
  for (const n of [frames - 5, 2, a + 5]) await grab(n);
  let worst = 0;
  for (let i = 0; i < last.length; i += 97)
    worst = Math.max(worst, Math.abs(last[i] - before[i]));
  console.log(
    worst <= 2
      ? "OK: random access matches"
      : `LEAK: frame ${a + 5} differs by ${worst}`,
  );
  if (worst > 2) process.exitCode = 1;
} else if (mode === "stills") {
  const dir = arg("dir", ".");
  fs.mkdirSync(dir, { recursive: true });
  for (const n of target.split(",").map(Number)) await still(n, dir);
} else if (mode === "board") {
  const cuts = await pg.evaluate("window.board");
  if (!cuts) throw Error("This film has no storyboard. Make one with board.js");
  fs.mkdirSync(target, { recursive: true });
  const only = has("only") && arg("only").split(",").map(Number);
  for (let i = 0; i < cuts.length; i++) {
    if (only && !only.includes(i + 1)) continue;
    const jpg = ["-vf", "vflip,format=yuvj444p", "-frames:v", "1", "-q:v", "2"];
    const f = ffmpeg([...RAW, ...jpg, path.join(target, numbered(i))]);
    sink = f.write;
    await grab(i * FPS + FPS / 2);
    await f.end();
  }
  finishBoard(target, cuts);
} else if (mode === "sheet") {
  await sheet(target, every(+arg("every", 12)), +arg("cols", 5));
} else if (mode === "strips") {
  fs.mkdirSync(target, { recursive: true });
  const cuts = [0, ...(await pg.evaluate("window.cuts"))];
  fs.writeFileSync(
    path.join(target, "shots.txt"),
    cuts
      .slice(1)
      .map((c, i) => `shot ${i + 1}: ${cuts[i].toFixed(2)}-${c.toFixed(2)} s\n`)
      .join(""),
  );
  const list = every(+arg("every", 6));
  for (let i = 0; i < list.length; i += 15)
    await sheet(
      path.join(target, `${String(i / 15 + 1).padStart(2, "0")}.jpg`),
      list.slice(i, i + 15),
      +arg("cols", 3),
    );
} else {
  const colour = [
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
  ];
  const filter =
    "vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p";
  const codec = ["-c:v", "libx264", "-preset", "slow", "-crf", "16", ...colour];
  const f = ffmpeg([
    ...RAW,
    "-vf",
    filter,
    ...codec,
    "-movflags",
    "+faststart",
    target,
  ]);
  sink = f.write;
  for (let n = from; n < to; n++) {
    await grab(n);
    if (n % 120 === 0) console.log(n, seconds());
  }
  await f.end();
}
console.log("done", seconds());
await browser.close();
server.close();
