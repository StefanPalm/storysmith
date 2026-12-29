// Puts pictures side by side in one image.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

export function tile(file, images, cols, first = "") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sheet-"));
  const index = path.join(dir, "list.txt");
  fs.writeFileSync(
    index,
    images
      .map((f) => `file '${f.replaceAll("'", "'\\''")}'\nduration 1`)
      .join("\n"),
  );
  const grid = `${first}tile=${cols}x${Math.ceil(images.length / cols)}:padding=6`;
  const input = ["-f", "concat", "-safe", "0", "-i", index, "-vf", grid];
  const output = ["-frames:v", "1", "-q:v", "3", "-update", "1", file];
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...input, ...output]);
  fs.rmSync(dir, { recursive: true });
}

// The list the playback reads, and a sheet of the pictures made so far.
export function finishBoard(folder, cuts) {
  const list = cuts.map((c, i) => ({ image: still(i), ...c }));
  fs.writeFileSync(
    path.join(folder, "board.json"),
    JSON.stringify(list, null, 2) + "\n",
  );
  const made = list
    .map((c) => path.resolve(folder, c.image))
    .filter((f) => fs.existsSync(f));
  tile(path.join(folder, "sheet.jpg"), made, 3, "scale=800:-1,");
}
export const still = (i) => String(i + 1).padStart(2, "0") + ".jpg";
