// Artwork often waits for a particular sentence. If the speaker's version has
// fewer, let whatever was waiting arrive when the speaking ends.
function drawScene(c, beat, clock, t) {
  const place = c.getTransform();
  try {
    illustrate(c, beat, clock, t);
  } catch {
    c.reset();
    c.setTransform(place);
    const last = clock.lines.at(-1);
    const rest = { text: "", at: last.at + last.duration, duration: 0 };
    const lines = clock.lines.concat(Array(20).fill(rest));
    illustrate(c, beat, { ...clock, lines }, t);
  }
}
