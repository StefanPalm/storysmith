// The pictures of a story, as one script that provides illustrate().
// A storyboard (board/board.json with its stills) comes first. visuals.js is the drawn fallback.
import fs from "node:fs";
import { dirname, join, resolve } from "node:path";

export function find(source, art) {
  if (art) return resolve(art);
  const board = join(dirname(resolve(source)), "board/board.json");
  return fs.existsSync(board) ? board : join(dirname(board), "../visuals.js");
}

export function artwork(source, art) {
  const file = find(source, art);
  if (!file.endsWith(".json")) return fs.readFileSync(file, "utf8");
  const cuts = JSON.parse(fs.readFileSync(file, "utf8"));
  const { beats } = JSON.parse(fs.readFileSync(source, "utf8"));
  for (const { id } of beats)
    if (!cuts.some((c) => c.beat === id))
      throw Error("The storyboard has no picture for " + id + ".");
  const order = cuts.map((c) => beats.findIndex((b) => b.id === c.beat));
  if (order.some((n, i) => n < 0 || n < order[i - 1]))
    throw Error("Put the storyboard in the order the story is told.");
  const board = cuts.map(({ image, beat, line = 1 }) => {
    const type = image.endsWith(".png") ? "png" : "jpeg";
    const data = fs.readFileSync(join(dirname(file), image), "base64");
    return { beat, line, src: `data:image/${type};base64,${data}` };
  });
  return (
    "const board = " +
    JSON.stringify(board).replaceAll("<", "\\u003c") +
    ";\n" +
    fs.readFileSync(new URL("board.js", import.meta.url), "utf8")
  );
}
