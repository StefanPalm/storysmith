// Ready poses for people. A hand is given in the person's own space: x to their left, y up, z forwards.
import { V, mkHand } from "./kit.js";
import { base, place, local, mouth } from "./acting.js";
// palm: 0 looks down, 1 looks inwards, -1 looks out. pitch lifts the fingers, in turns them towards the middle, up places the elbow.
export const hand = (x, y, z, side, pose = "flat", o = {}) =>
  Object.assign(
    mkHand(x, y, z, side, pose, {
      ...o,
      pitch: o.pitch ?? 0,
      up: o.up ?? -0.5,
    }),
    { roll: (-side * (o.palm || 0) * Math.PI) / 2 },
  );
// the same hand, placed at a point in the room
export const handAt = (K, root, f, p, side, pose, o) => {
  const q = local(K, root, f, p);
  return hand(q.x, q.y, q.z, side, pose, o);
};
// fingers closed round a mug or a handle: cup(hand(...), side)
export const cup = (h, s) => {
  h.tips = [
    [0.115, -0.085, 0.062 * s],
    [0.15, -0.125, 0.055 * s],
    [0.155, -0.13, 0],
    [0.145, -0.125, -0.055 * s],
  ];
  return h;
};
const calm = () => mouth({ smile: 0.4, w: 1.1 });
// an arm that simply hangs, fingers half curled
const down = (s, y, z = 0) => ({
  ...hand(0.43 * s, y - 1.45, 0.05 + z, s, "fist", {
    to: "flat",
    u: 0.55,
    pitch: -1.35,
    palm: 1,
  }),
  pole: V(s * 0.3, -0.1, -1),
});
// On a seat. h: seat height, lean: forwards, tw: twist, tilt: sideways, fz: how far out the feet are,
// leg: leg length, a little more when the knees must clear a deep seat. Everything base() takes works too.
export const sit = (K, o = {}) => {
  const h = o.h ?? 0.8,
    l = o.lean || 0,
    fz = o.fz ?? 0.62;
  K.legs.o.leg = o.leg ?? 1.2;
  K.legs.o.lap = 1;
  place(
    K,
    () =>
      base({
        tp: V(0, h + 1.15, l * 0.5),
        hp: V(
          o.hx || 0,
          h + 1.67 - Math.abs(l) * 0.08 + (o.hy || 0),
          l + 0.07 + (o.hz || 0),
        ),
        trot: [l * 0.55, o.tw || 0, o.tilt || 0],
        look: [0, h + 1.7, 6],
        m: calm(),
        hands: [1, -1].map((s) =>
          hand(0.27 * s, h + 0.4, 0.57, s, "flat", { pitch: -0.25, up: -1.4 }),
        ),
        feet: [
          { x: 0.22, z: fz, yaw: 0.14 },
          { x: -0.22, z: fz - 0.08, yaw: -0.14 },
        ],
        ...o,
      }),
    0,
  );
};
// On their feet, weight on one leg and arms down, so nobody stands like a pin. weight: 1 their left, -1 their right.
export const stand = (K, o = {}) => {
  const l = o.lean || 0,
    w = o.weight ?? 1,
    leg = (K.legs.o.leg = o.leg ?? 1.24),
    y = 1.18 + leg - 0.025;
  K.legs.o.lap = 0;
  place(
    K,
    () =>
      base({
        tp: V(0.03 * w, y - Math.abs(l) * 0.05, l * 0.5),
        hp: V(
          0.02 * w + (o.hx || 0),
          y + 0.57 - Math.abs(l) * 0.12 + (o.hy || 0),
          l + 0.07 + (o.hz || 0),
        ),
        trot: [l * 0.5, o.tw || 0, o.tilt ?? -0.03 * w],
        look: [0, y + 0.5, 6],
        m: calm(),
        hands: [down(1, y, w > 0 ? 0 : 0.05), down(-1, y, w > 0 ? 0.05 : 0)],
        feet: [
          { x: 0.17, z: w > 0 ? 0 : 0.1, yaw: 0.16 },
          { x: -0.17, z: w > 0 ? 0.1 : 0, yaw: -0.2 },
        ],
        ...o,
      }),
    0,
  );
};
