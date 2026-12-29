# The 3D film look

Soft, lit three-dimensional sets with modelled people. It is one of the looks a [storyboard](storyboard.md) can have. Read that first for the cuts, the sheets and the order of work.

It is at its best when a place should draw the listeners in, or when a hand, a back or a thing left behind tells the story. Big round heads can look like toys to a board or to people who have had bad news.

## The scene file

Write `projects/NAME/board.js`. Make the place, cast the people, then describe the pictures.

```js
import { THREE, V, box, std, add } from "../../production/kit/kit.js";
import { mouth } from "../../production/kit/acting.js";
import { face } from "../../production/kit/stage.js";
import { person, jacket } from "../../production/kit/people.js";
import { sit } from "../../production/kit/poses.js";
import { board } from "../../production/kit/board.js";

const ana = person({
  cut: "bob",
  skin: "#e8b592",
  hair: "#5b3524",
  top: "#3c6e71",
});
// ... the room: walls with a real window, a floor, the things people use

board(
  [
    {
      beat: "opening", // the id of the beat in story.json
      line: 1, // the sentence it appears with
      cam: { p: [1.4, 2.4, 4.2], l: [0, 2, 0], f: 34, fo: face(ana), ap: 0.02 },
      light: evening,
      act: () =>
        sit(ana, {
          root: V(0, 0, 0),
          f: 20,
          look: [1, 1.2, 1],
          m: mouth({ smile: -0.2, w: 0.8 }),
        }),
    },
  ],
  { people: [ana] },
);
```

- `root` and `f` (degrees) place a person. They face +z at 0. Moving the puppet's group does nothing.
- An adult's eyes are at about 3 standing and 2.5 on a chair 0.8 high. A table is about 1.5.
- `light` is `{ env, sun, softs, haze }`, or a function that returns it. Every sun and soft light needs a reason in the room. The comments in `stage.js` list the options.
- `show` lists objects that belong to some pictures only. `build(group)` makes things for one picture alone.
- `box`, `cyl` and `capR` return shapes. Put them in the room with `add` or a `THREE.Mesh`.

```sh
node production/kit/render.mjs projects/NAME/board.js --board build/NAME-look --spp 24
node production/kit/render.mjs projects/NAME/board.js --board projects/NAME/looks/film --only 1,3,4,6,7,9
node production/kit/render.mjs projects/NAME/board.js --board projects/NAME/board
```

The first is a quick look. The second makes the story sheet. The third is every cut, with `board.json` for the playback.

## What makes it look like a film

1. **A place, not a stage.** Walls, a floor, a ceiling line or a horizon. Things with wear and use, that belong to these people. Something beyond the window. Give the edges of the frame something to hold.
2. **One light with a cause.** A window, a lamp, a screen. Warm against cool. Let parts fall into shadow. Flat, even light is what makes clay look like a toy.
3. **Three depths.** Something near and soft, the person, something beyond.
4. **People caught in the middle of something.** Weight on one side, a hand doing its job, eyes on what matters to them. Nobody faces the lens with their arms down. Two people never hold the same pose.
5. **Faces that fit adults.** Small changes. A tired lid says more than a big mouth.
6. **Come closer.** If the picture is about a face or a thing, let it fill the frame.

## Work in this order

1. All pictures with simple shapes. Look at the sheet and fix the staging of all of them first.
2. The place, then light, then people and poses, then the small things.
3. Look at every picture at full size. Look at hands, feet on the floor, things that touch.
