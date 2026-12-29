// A storyboard: one finished still per cut. Used for the playback, where each picture is shown from the sentence it belongs to.
//
//   board(shots, { people, grade })
//   shots   [{ beat: beat id in story.json, line: the sentence it starts on (1), cam: { p, l, f, fo: point in focus, ap }, light, ex,
//             show: [objects seen in this picture], build(group) for things only this picture has, act() to pose everything }]
//   people  every puppet. They are hidden until a picture places them, so act() only mentions who is there.
// Anything never named in a `show` is there in all pictures. Picture i is frame i * 24 + 12.
import { THREE, V, scene } from "./kit.js";
import { film } from "./stage.js";
export function board(shots, { people = [], grade } = {}) {
  const props = new Set(shots.flatMap((s) => s.show || []));
  const built = shots.map((s) => {
    if (!s.build) return null;
    const g = new THREE.Group();
    scene.add(g);
    return g;
  });
  const done = new Set();
  film({
    frames: shots.length * 24,
    fadeIn: 0,
    fadeOut: 0,
    grade: { bloom: 0.3, vig: 0.5, sat: 1.05, ...grade },
    shots: shots.map((s, i) => ({
      i,
      to: i + 1,
      ex: s.ex || 1,
      cam: () => {
        const { fo = s.cam.l } = s.cam;
        const point = typeof fo === "function" ? fo : () => V(...fo);
        return { ap: 0.02, ...s.cam, fo: point };
      },
    })),
    act: (t, { i }) => {
      const s = shots[i];
      props.forEach((o) => (o.visible = !!s.show?.includes(o)));
      built.forEach((g, j) => g && (g.visible = i === j));
      people.forEach((K) => (K.S.visible = false));
      s.act?.(t);
      if (s.build && !done.has(i)) {
        done.add(i);
        s.build(built[i]);
      }
    },
    light: (t, { i }) =>
      typeof shots[i].light === "function" ? shots[i].light() : shots[i].light,
  });
  window.board = shots.map(({ beat, line = 1 }) => ({ beat, line }));
}
