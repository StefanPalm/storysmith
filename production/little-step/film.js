// The Little Step. Everyone stands on one line, x = .75: the gap between two cakes, so mother and child can always find each other.
import {
  scene,
  V,
  M,
  EASE,
  clamp,
  ss,
  lerp,
  rad,
  mkHand,
  osc,
  jolt,
} from "../kit/kit.js";
import { child, mother, apron } from "../kit/cast.js";
import { film, K as key, at, rack, face } from "../kit/stage.js";
import {
  base,
  rest,
  mouth,
  path,
  attend,
  breathe,
  walk,
  mixH,
  place,
  reach,
  plant,
  hop,
  local,
} from "../kit/acting.js";
import * as B from "./set.js";
const X = 0.75,
  TOP = B.TOP,
  S3 = B.SHELF[2];
const mum = apron(
  mother({
    coat: "#b4513f",
    sleeve: "#b4513f",
    cuff: "#f4e6cd",
    trim: "#f4e6cd",
    hat: null,
    ribbon: "#f4e6cd",
    scarf: null,
    buttons: null,
    legs: { boot: "#5a2f22", col: "#4a2a26" },
  }),
  "#f8efdc",
);
const me = child({
  coat: "#eeb32f",
  trim: "#fbf0d8",
  hat: null,
  ribbon: "#e8432f",
  glove: null,
  scarf: null,
  scale: 0.48,
  legs: { col: "#f2e2c4", boot: "#7a4a2c" },
});
const now = apron(
  mother({
    coat: "#eeb32f",
    sleeve: "#eeb32f",
    cuff: "#fbf0d8",
    trim: "#fbf0d8",
    hat: null,
    ribbon: "#e8432f",
    scarf: null,
    buttons: null,
    legs: { boot: "#7a4a2c", col: "#4a2a26" },
  }),
  "#f8efdc",
);
const kid = child({
  coat: "#3d7ea6",
  trim: "#f6e8cf",
  hat: "#4d8b6b",
  hatRim: "#f6e8cf",
  glove: null,
  scarf: null,
  scale: 0.48,
  legs: { col: "#f6e8cf", boot: "#e0261c" },
  rig: {
    skin: "#f0bd98",
    pink: "#e07858",
    hair: "#a8482a",
    hairSheen: "#ffa050",
    iris: ["#12303c", "#4c93a0"],
  },
});
const both = (a, b) => [a, b];

// ---------- mother ----------
const mumP = (t) => {
  const br = breathe(t);
  if (t < 8.417) {
    // along the bench, up the step, the jar from the top shelf
    const wk = M(t, 0, [[-0.6, 3.1, 1, "io"]]),
      x = lerp(3.2, X, wk),
      d = 3.2 - x,
      f = M(t, -90, [[2.25, 0.5, -180]]),
      up = M(t, 0, [[2.95, 0.55, 1]]),
      z = M(t, -3.18, [[2.9, 0.6, -3.66]]),
      root = V(x, up * 0.5, z),
      w = 1 - ss(2.1, 2.45, t),
      hi = M(t, 0, [[4.9, 0.9, 1, "io"]]),
      took = M(t, 0, [[6.3, 0.5, 1]]);
    const st = [0, 1].map((i) => walk(d, 0.8, i, 0.09)),
      stand = plant(mum, root, f, [
        {
          p: V(
            ...hop(
              t,
              [X + 0.17, 0, -3.2],
              [2.72, 0.42, [X + 0.17, 0.5, -3.6], 0.16],
            ),
          ),
          yaw: -0.12,
        },
        {
          p: V(
            ...hop(
              t,
              [X - 0.17, 0, -3.2],
              [3.3, 0.42, [X - 0.17, 0.5, -3.6], 0.16],
            ),
          ),
          yaw: 0.12,
        },
      ]); // facing away: her left is world right
    const feet =
      t < 2.7
        ? st.map((q, i) => {
            const to = stand[1 - i],
              u = ss(2.1, 2.65, t); // the last stride turns into standing at the step
            return {
              x: lerp(i ? -0.17 : 0.17, to.x, u),
              y: lerp(q.y * w, to.y, u),
              z: lerp(q.z * w, to.z, u),
              yaw: lerp(i ? -0.16 : 0.16, to.yaw, u),
              pitch: q.pitch * w,
            };
          })
        : [stand[1], stand[0]];
    const jx = X + 0.66,
      tipT = hi * (0.1 + 0.03 * Math.sin(t * 7) * (1 - took)),
      jar = V(jx, S3 + 0.1 * took, -4.55 + 0.16 * took),
      a = attend(
        t,
        [
          [0, [X, 1.0, -4]],
          [2.3, [X, 0.5, -3.6], { turn: 0.8 }],
          [3.7, [X + 0.66, S3 + 0.3, -4.6], { turn: 0.75 }],
        ],
        mum,
        root,
        f,
      ),
      h = (i) => {
        const s = i ? -1 : 1,
          swing = rest(s, {
            z: 0.16 + 0.22 * s * Math.sin(d * 6.28) * w,
            x: 0.5,
          }),
          g = i
            ? reach(
                mum,
                root,
                f,
                jar
                  .clone()
                  .add(V(0.05, 0.1 + 0.12 * M(t, 1, [[5.7, 0.4, 0]]), 0.27)),
                s,
                "flat",
                { pitch: 1.15, up: -0.2 },
              )
            : reach(
                mum,
                root,
                f,
                V(X - 0.34, B.SHELF[1] + 0.03, -4.24),
                s,
                "flat",
                { in: 0.1, pitch: 0.1, up: -0.8 },
              );
        return mixH(swing, g, hi);
      };
    return base({
      root,
      f,
      tp: V(0, 1.95 + br + tipT, 0.02 + 0.1 * hi),
      hp: V(0.1 * hi, 2.52 + br + tipT, 0.09 + 0.13 * hi),
      trot: [0.05 + 0.06 * hi, 0, 0.02 * Math.sin(d * 6.28) * w - 0.09 * hi],
      ...a,
      lid: [0.2, 0.2],
      m: mouth({ smile: 0.35 }),
      hands: both(h(0), h(1)),
      feet,
    });
  }
  if (t < 12.2) {
    // on her knees, both hands on the step
    const root = V(X, 0, -2.42),
      f = 0,
      zs = stepZ(t),
      go = ss(9.5, 10.45, t),
      back = ss(10.65, 11.4, t),
      ln = go * (1 - back * 0.7),
      hold = clamp(1 - ss(10.45, 10.75, t));
    const a = attend(
      t,
      [
        [8.4, [X, 0.4, -1.4]],
        [8.95, [X, 0.25, 1.8], { turn: 0.9 }],
        [9.5, [X, 0.4, -0.8], { turn: 0.85, blink: false }],
        [10.5, [X, 0.1, 1.4], { turn: 0.95 }],
      ],
      mum,
      root,
      f,
      2.1,
    );
    const h = (s) => {
      const g = reach(
        mum,
        root,
        f,
        V(X + s * 0.3, 0.47, Math.min(zs, -0.33) - 0.37),
        s,
        "flat",
        { in: 0.25, pitch: -0.05, up: -0.2 },
      );
      return mixH(rest(s, { y: 0.62, z: 0.75, x: 0.5 }), g, Math.max(hold, 0));
    };
    return base({
      root,
      f,
      tp: V(0, 1.5 - 0.1 * ln + br, 0.38 + 0.42 * ln),
      hp: V(0, 2.02 - 0.16 * ln + br, 0.54 + 0.56 * ln),
      trot: [0.42 + 0.22 * ln, 0, 0],
      ...a,
      lid: [0.2, 0.2],
      m: mouth({ smile: 0.4 + 0.25 * go }),
      hands: both(h(1), h(-1)),
      kneel: true,
    });
  }
  // across the counter: go on, then
  const late = t > 16.417,
    root = late ? V(-0.98, 0, -1.1) : V(X, 0, -1.02),
    f = late ? 18 : 0,
    u = ss(12.0, 12.6, t),
    nod = Math.sin(clamp((t - 13.05) / 0.5) * Math.PI) * 9;
  const a = attend(
    t,
    late
      ? [
          [16, [X, 1.8, 1.0]],
          [20.3, [X, 1.75, 1.0], { turn: 0.9, blink: true, dip: 0 }],
        ]
      : [
          [12.2, [X, 0.5, 1.2]],
          [12.55, [X, 1.25, 1.85], { turn: 0.95 }],
          [13.05, [X, 0.5, 1.2], { turn: 0.8 }],
          [13.45, [X, 1.25, 1.85], { turn: 0.95, blink: false }],
        ],
    mum,
    root,
    f,
  );
  const h = (s) =>
    reach(mum, root, f, V(root.x + s * 0.28, TOP + 0.075, -0.4), s, "flat", {
      in: 0.7,
      pitch: 0.02,
      up: -0.5,
    });
  return base({
    root,
    f,
    tp: V(0, 1.9 + br, 0.3),
    hp: V(0, 2.4 + br, 0.5),
    trot: [0.22, 0, 0],
    ...a,
    pitch: a.pitch * 0.9 + nod,
    roll: M(t, 0, [[13.3, 0.5, -7]]),
    lid: [0.24, 0.24],
    squint: 0.25,
    brow: [ss(13.3, 13.6, t) * 0.8, ss(13.3, 13.6, t) * 0.8],
    m: mouth({ smile: 0.8 * u + 0.1 }),
    feet: [
      { x: 0.18, z: -0.26 },
      { x: -0.18, z: -0.26 },
    ],
    hands: both(h(1), h(-1)),
  });
};
// ---------- the step ----------
const slide = (t, a, b, z0, z1, z2) => {
  if (t < a) return z0;
  if (t < b) {
    const u = (t - a) / (b - a);
    return lerp(z0, z1, u * u);
  }
  const v = (2 * (z1 - z0)) / (b - a),
    d = (2 * (z2 - z1)) / v,
    u = clamp((t - b) / d);
  return z1 + (z2 - z1) * (2 * u - u * u);
};
const stepZ = (t) =>
  t < 8.417
    ? -3.66
    : t < 21.333
      ? slide(t, 9.6, 10.5, -1.62, -0.33, 1.15)
      : slide(t, 28.75, 29.35, -1.62, -0.33, 1.15);
// ---------- small people on the far side of the counter: `o` moves the same climb in time ----------
const edge = (K, root, f, s, dx = 0) =>
  reach(K, root, f, V(X - s * 0.15 + dx, TOP + 0.028, 0.615), s, "flat", {
    in: 0.12,
    pitch: -0.12,
    up: -0.8,
  });
const small = (K, t, up, z, o = {}) => {
  // up 0..1 = floor -> step ; crouch lowers the whole face behind the counter
  const cr = o.crouch || 0,
    tip = o.tip || 0,
    root = V(X, up * 0.5 + tip * 0.05, z),
    f = 180,
    br = breathe(t, 2.1, 0.014),
    lean = o.lean || 0;
  return {
    root,
    f,
    tp: V(0, 1.95 + br - cr, 0.03 + lean),
    hp: V(0, 2.5 + br - cr, 0.1 + lean * 1.5),
    trot: [0.04 + lean * 0.6, 0, 0],
  };
};
const meP = (t) => {
  if (t < 8.417) {
    const rch = M(t, 0, [
        [5.3, 0.8, 1],
        [7.0, 0.25, 0.8],
        [7.25, 0.4, 1.08],
      ]),
      tip = 0.25 + 0.75 * rch,
      b = small(me, t, 0, t < 5 ? 1.4 : 1.04, { tip }),
      a = attend(
        t,
        [
          [0, [X, 2.3, -3.6]],
          [5.35, [X, 3.0, -4], { turn: 0.95 }],
          [7.15, [X + 0.05, 3.55, -4.4], { turn: 0.95 }],
          [7.75, [X - 0.05, 3.0, -4.0], { turn: 0.95, blink: true }],
        ],
        me,
        b.root,
        180,
      );
    const wow = ss(7.1, 7.4, t);
    return base({
      ...b,
      ...a,
      lid: [0.1 - 0.06 * wow, 0.1 - 0.06 * wow],
      brow: [0.4 + 0.5 * wow, 0.4 + 0.5 * wow],
      m: mouth({ smile: 0.15, open: 0.22 * wow, w: 0.8 - 0.25 * wow }),
      hands: [1, -1].map((s) =>
        mixH(rest(s), edge(me, b.root, 180, s, -s * 0.13), t < 5 ? 0 : 1),
      ),
      feet: [1, -1].map((s) => ({
        x: s * 0.17,
        y: 0,
        z: 0.02,
        pitch: 0.28 * tip,
      })),
    });
  }
  if (t < 14.083) {
    // the step arrives at her feet
    const hopT = 11.45,
      j = Math.sin(clamp((t - hopT) / 0.3) * Math.PI) * 0.07,
      z = M(t, 1.84, [[hopT, 0.3, 2.02]]),
      b = small(me, t, 0, z),
      root = b.root.clone().add(V(0, j, 0)),
      a = attend(
        t,
        [
          [8, [X, 0.3, 0.4]],
          [11.4, [X, 0.3, 1.15], { turn: 0.95 }],
          [12.7, [X, 2.2, -0.7], { turn: 0.6, dur: 0.6 }],
        ],
        me,
        root,
        180,
      );
    return base({
      ...b,
      root,
      ...a,
      m: mouth({ smile: 0.4 }),
      hands: both(
        rest(1, { y: 1.22, x: 0.52 }),
        rest(-1, { y: 1.22, x: 0.52 }),
      ),
      feet: [1, -1].map((s) => ({ x: s * 0.17, y: 0, z: 0, pitch: j * 3 })),
    });
  }
  // climbing, then looking
  const up = M(t, 0, [[14.75, 0.75, 1]]),
    z = M(t, 2.02, [
      [14.1, 0.5, 1.62],
      [14.75, 0.75, 1.06],
    ]),
    cr = M(t, 0.0, [
      [14.5, 0.3, 0.1],
      [15.55, 0.3, 0.34],
      [16.75, 0.95, 0, "io"],
    ]),
    tip = M(t, 0, [
      [17.7, 0.3, 1],
      [21, 0.3, 0.5],
    ]),
    b = small(me, t, up, z, {
      crouch: cr,
      tip,
      lean: 0.06 + 0.06 * ss(14.2, 14.6, t),
    });
  const ft = [
    hop(
      t,
      [X - 0.085, 0, 2.02],
      [14.0, 0.3, [X - 0.085, 0, 1.74], 0.05],
      [14.42, 0.42, [X - 0.11, 0.5, 1.12], 0.1],
    ),
    hop(
      t,
      [X + 0.085, 0, 2.02],
      [14.18, 0.3, [X + 0.085, 0, 1.76], 0.05],
      [15.05, 0.48, [X + 0.11, 0.5, 1.1], 0.1],
    ),
  ]; // world left/right swap, she faces away
  const feet = plant(me, b.root, 180, [
    { p: V(...ft[0]), pitch: 0.25 * tip },
    { p: V(...ft[1]), pitch: 0.25 * tip },
  ]);
  const a = attend(
      t,
      [
        [14, [X, 0.5, 1.1]],
        [15.6, [X, 1.6, 0]],
        [17.0, [-0.1, 1.75, 0.05], { turn: 0.5, dur: 0.5, blink: false }],
        [17.75, [1.55, 1.75, 0.05], { turn: 0.6, dur: 0.5 }],
        [18.9, [0, 1.8, 0], { turn: 0.6 }],
        [19.6, [-1.4, 1.8, 0], { turn: 0.7 }],
        [20.5, [X, 2.25, -0.8], { turn: 0.9 }],
      ],
      me,
      b.root,
      180,
    ),
    w = ss(16.95, 17.3, t);
  const gr = ss(14.3, 14.7, t);
  return base({
    ...b,
    ...a,
    lid: [0.18 * (1 - w), 0.18 * (1 - w)],
    pupil: 1.05 + 0.15 * w,
    brow: [w, w],
    m: mouth({
      smile: 0.25 + 0.45 * ss(17.9, 18.4, t),
      open: 0.3 * w - 0.12 * ss(18.0, 18.5, t),
      w: 0.85,
    }),
    hands: [1, -1].map((s) =>
      mixH(rest(s, { y: 1.3 }), edge(me, b.root, 180, s), gr),
    ),
    feet,
  });
};
// ---------- this morning ----------
const PULL = 21.95;
const nowP = (t) => {
  const br = breathe(t, 1.6);
  if (t < 23.6) {
    const root = V(-1.36, 0, 4.12),
      f = 0,
      d = M(t, 0, [[PULL, 0.75, 1, "io"]]),
      a = attend(
        t,
        [
          [21, [B.CORDX, 2.4, 4.9]],
          [22.35, [-0.9, 2.5, 8], { turn: 0.8 }],
        ],
        now,
        root,
        f,
      );
    const g = reach(now, root, f, V(B.CORDX, 2.5 - 0.95 * d, 4.72), 1, "fist", {
      pitch: 0.7,
      up: -0.6,
    });
    return base({
      root,
      f,
      tp: V(0, 1.95 + br - 0.05 * d, 0.04),
      hp: V(0, 2.52 + br - 0.05 * d, 0.1),
      trot: [0, 0.12 - 0.2 * d, -0.05 + 0.05 * d],
      ...a,
      m: mouth({ smile: 0.5 }),
      hands: both(g, rest(-1)),
    });
  }
  if (t < 25.167) {
    const root = V(0.02, 0, -1.1),
      f = 0,
      dn = M(t, 0, [[23.55, 0.75, 1, "io"]]),
      off = M(t, 0, [[24.5, 0.4, 1]]),
      y = lerp(0.55, 0, dn),
      a = attend(
        t,
        [
          [23.6, [0, 1.9, 0]],
          [24.55, [0, 2.0, 3], { turn: 0.6 }],
        ],
        now,
        root,
        f,
      );
    const h = (s) =>
      mixH(
        reach(
          now,
          root,
          f,
          V(s * 0.42, TOP + 0.12 + y, 0.02 - 0.06),
          s,
          "flat",
          { in: 0.5, pitch: 0.05, up: -0.7 },
        ),
        reach(now, root, f, V(s * 0.52, TOP + 0.075, -0.42), s, "flat", {
          in: 0.3,
          up: -0.5,
        }),
        off,
      );
    return base({
      root,
      f,
      tp: V(0, 1.93 + br, 0.2 + 0.06 * dn - 0.08 * off),
      hp: V(0, 2.47 + br, 0.34 + 0.08 * dn - 0.12 * off),
      trot: [0.12 + 0.06 * dn - 0.08 * off, 0, 0],
      ...a,
      lid: [0.24, 0.24],
      squint: 0.25 * off,
      m: mouth({ smile: 0.35 + 0.35 * off }),
      hands: both(h(1), h(-1)),
    });
  }
  if (t < 28.5) {
    // she notices: ears first, then eyes, then the rest of her
    const root = V(0.02 + 0.5 * ss(26.05, 26.8, t), 0, -1.1),
      f = 0,
      bend = M(t, 0, [[26.15, 0.75, 0.62]]),
      a = attend(
        t,
        [
          [25, [0, 2.0, 3]],
          [25.55, [1.1, 1.5, 1.4], { turn: 0.12, dur: 0.3 }],
          [25.95, [0.9, 0.6, 1.3], { turn: 0.62, lag: 0.12, dur: 0.5 }],
        ],
        now,
        root,
        f,
      ),
      still = ss(25.5, 25.6, t);
    return base({
      root,
      f,
      tp: V(0, 1.93 + br * (1 - still) - 0.55 * bend, 0.12 + 0.35 * bend),
      hp: V(0, 2.5 + br * (1 - still) - 0.66 * bend, 0.2 + 0.62 * bend),
      trot: [0.04 + 0.5 * bend, 0, 0],
      ...a,
      lid: [0.2 - 0.16 * still, 0.2 - 0.16 * still],
      brow: [0.55 * still, 0.75 * still],
      m: mouth({ smile: 0.6 - 0.25 * still + 0.35 * ss(26.25, 26.6, t) }),
      hands: [1, -1].map((s) =>
        reach(
          now,
          root,
          f,
          V(root.x + s * 0.42, TOP + 0.075, -0.42),
          s,
          "flat",
          { in: 0.3, up: -0.5 },
        ),
      ),
    });
  }
  if (t < 30.6) {
    const root = V(X, 0, -2.42),
      zs = stepZ(t),
      go = ss(28.7, 29.3, t),
      hold = 1 - ss(29.32, 29.55, t),
      ln = go * (1 - 0.6 * ss(29.6, 30.2, t)),
      a = attend(
        t,
        [
          [28, [X, 0.3, 0.2]],
          [29.35, [X, 0.1, 1.4], { turn: 0.95 }],
        ],
        now,
        root,
        0,
        2.1,
      );
    const h = (s) =>
      mixH(
        rest(s, { y: 0.62, z: 0.75, x: 0.5 }),
        reach(
          now,
          root,
          0,
          V(X + s * 0.3, 0.47, Math.min(zs, -0.33) - 0.37),
          s,
          "flat",
          { in: 0.25, pitch: -0.05, up: -0.2 },
        ),
        hold,
      );
    return base({
      root,
      f: 0,
      tp: V(0, 1.5 - 0.1 * ln, 0.38 + 0.42 * ln),
      hp: V(0, 2.02 - 0.16 * ln, 0.54 + 0.56 * ln),
      trot: [0.42 + 0.22 * ln, 0, 0],
      ...a,
      m: mouth({ smile: 0.6 }),
      hands: both(h(1), h(-1)),
      kneel: true,
    });
  }
  const root = V(-0.98, 0, -1.1),
    f = 18,
    a = attend(
      t,
      [
        [30.6, [X, 1.75, 1.0]],
        [33.3, [X, 1.78, 1.0], { turn: 0.95, blink: true, dip: 0 }],
      ],
      now,
      root,
      f,
    ),
    sm = ss(32.7, 33.5, t);
  return base({
    root,
    f,
    tp: V(0, 1.9 + br, 0.3),
    hp: V(0, 2.4 + br, 0.5),
    trot: [0.22, 0, 0],
    ...a,
    roll: M(t, 0, [[32.8, 0.8, -7]]),
    lid: [0.24, 0.24],
    squint: 0.4 * sm,
    brow: [0.5 * ss(31.3, 31.6, t), 0.5 * ss(31.3, 31.6, t)],
    m: mouth({ smile: 0.3 + 0.6 * sm }),
    feet: [
      { x: 0.18, z: -0.26 },
      { x: -0.18, z: -0.26 },
    ],
    hands: [1, -1].map((s) =>
      reach(now, root, f, V(root.x + s * 0.28, TOP + 0.075, -0.4), s, "flat", {
        in: 0.7,
        up: -0.5,
      }),
    ),
  });
};
const kidP = (t) => {
  const HOP = 29.98,
    up = t < 30.6 ? 0 : 1,
    wob = Math.sin(t * 5.2) * 0.5 + 0.5,
    j = Math.sin(clamp((t - HOP) / 0.28) * Math.PI) * 0.07,
    z = up ? 1.06 : t < 28.5 ? 1.02 : M(t, 1.86, [[HOP, 0.28, 2.04]]);
  const cr = up
      ? M(t, 0.95, [
          [30.62, 0.45, 0.58, "io"],
          [31.12, 0.7, 0, "io"],
        ])
      : 0,
    tip = up ? 0.4 : t < 28.5 ? 0.35 + 0.65 * wob : 0,
    b = small(kid, t, up, z, { crouch: cr, tip }),
    root = b.root.clone().add(V(0, j, 0));
  const a = attend(
      t,
      [
        [21, [X, 2, -1]],
        [30.6, [X, 1.6, -1]],
        [31.4, [0.0, 1.8, 0], { turn: 0.5, blink: false }],
        [32.0, [-0.75, 2.35, -0.8], { turn: 0.8 }],
      ],
      kid,
      root,
      180,
    ),
    w = ss(31.4, 31.6, t),
    sm = ss(32.15, 32.5, t);
  const hands = [1, -1].map((s) =>
    up || t < 28.5 ? edge(kid, root, 180, s) : rest(s, { y: 1.22, x: 0.52 }),
  );
  return base({
    ...b,
    root,
    ...a,
    lid: [0.16 - 0.12 * w + 0.12 * sm, 0.16 - 0.12 * w + 0.12 * sm],
    pupil: 1.05 + 0.15 * w,
    brow: [w * (1 - 0.4 * sm), w * (1 - 0.4 * sm)],
    m: mouth({
      smile: 0.2 + 0.7 * sm,
      open: 0.22 * w * (1 - 0.5 * sm),
      w: 0.85 + 0.1 * sm,
    }),
    hands,
    feet: [1, -1].map((s) => ({
      x: s * 0.17,
      y: up ? 0 : 0,
      z: 0.02,
      yaw: s * (0.16 - 0.12 * (t < 28.5 ? wob : 0)),
      pitch: t < 28.5 ? 0.28 * tip + 0.1 : j * 3,
    })),
  });
};
const hide = { hide: true, yaw: 0, pitch: 0, hp: V() };
const HID = () => ({ ...base(), hide: true });

const camP = path([
    [0, 0.55, 2.75, 4.3],
    [1.2, 0.62, 2.62, 2.1],
    [2.4, 0.9, 2.1, -0.3],
    [3.5, 1.55, 0.82, -1.35],
    [5, 1.62, 0.76, -1.55],
  ]),
  camL = path([
    [0, 0.2, 1.75, -1],
    [1.3, 0.3, 1.85, -3.8],
    [2.3, 0.6, 1.2, -3.9],
    [3.3, 0.72, 0.62, -3.7],
    [5, 0.72, 0.8, -3.7],
  ]);
const heroFace = (K) => () => K.head.localToWorld(V(0, 0.02, 0.5));
film({
  frames: 828,
  fadeIn: 14,
  fadeOut: 22,
  grade: { bloom: 0.3, vig: 0.55, sat: 1.05 },
  act: (t) => {
    B.setDust(t);
    const dawn = t >= 21.333,
      open = dawn ? M(t, 0, [[PULL + 0.08, 0.8, 1, "io"]]) : 1;
    B.setBlind(open);
    const cy = dawn ? 2.42 - 0.95 * M(t, 0, [[PULL, 0.75, 1, "io"]]) : 2.3;
    B.G.cord.set(
      [...Array(13).keys()].map((i) =>
        V(
          B.CORDX + 0.01 * Math.sin(i + t * 3) * (dawn ? 1 : 0),
          lerp(3.5, cy - 0.1, i / 12),
          4.7 + 0.15 * (1 - i / 12),
        ),
      ),
      Array(13).fill(0.012),
    );
    B.step.position.set(X, 0, stepZ(t));
    B.step.rotation.y = t < 8.417 ? 0 : 0.02 * Math.sin(stepZ(t) * 4);
    const took = M(t, 0, [[6.3, 0.5, 1]]);
    B.G.jar.position.set(
      X + 0.66,
      S3 + (t < 8.417 ? 0.1 * took : 0),
      -4.55 + (t < 8.417 ? 0.16 * took : 0),
    );
    B.cakes[1].position.y =
      TOP + (dawn ? lerp(0.55, 0, M(t, 0, [[23.55, 0.75, 1, "io"]])) : 0);
    B.cakes[1].visible = !(dawn && t < 23.6);
    B.G.fire.scale.y =
      0.45 + 0.05 * Math.sin(t * 9) + 0.03 * Math.sin(t * 15.3);
    const lit = dawn ? 0 : 1;
    B.G.fireL.intensity =
      (dawn ? 2.2 : 5) *
      (1 + 0.07 * Math.sin(t * 11) + 0.05 * Math.sin(t * 17.7));
    B.G.lamps.forEach(
      (l) => (l.intensity = 3 * (dawn ? (t > 23.6 ? 0.8 : 0) : 1)),
    );
    place(mum, t < 21.333 ? mumP : HID, t);
    place(me, t < 21.333 ? meP : HID, t);
    place(now, dawn && !(t >= 26.9 && t < 28.5) ? nowP : HID, t);
    place(kid, dawn && t >= 26.9 ? kidP : HID, t);
  },
  light: (t) => {
    const dawn = t >= 21.333,
      o = dawn ? ss(PULL + 0.1, PULL + 0.85, t) : 1,
      L = {
        w: 2,
        dist: 4.4,
        at: [0, 1.4, 0],
        from: (a, b) => [-6, 1.5 + a * 2.4, -1.8 + b * 3.6],
        ext: 6,
        color: "#ffe1b8",
        i: dawn ? 0.25 + 0.35 * o : 1.5,
      },
      F = {
        w: 2,
        dist: 4.6,
        at: [0, 1.4, 0.3],
        from: (a, b) => [-2.8 + a * 3.8, 1.3 + b * 2.3, 6],
        ext: 6,
        color: dawn ? "#ffe6c4" : "#ffe9cf",
        i: dawn ? 0.05 + 1.5 * o : 0.7,
      },
      R = {
        w: 1.4,
        dist: 4.3,
        at: [0, 0.8, 0],
        color: "#ffd9b4",
        i: dawn ? 0.1 + 0.45 * o : 0.6,
        ext: 6,
      };
    // our side of the counter, when we look at a child across the cakes
    const N = {
      w: 1.4,
      dist: 3,
      at: [X, 1.6, 0.5],
      from: (a, b) => [X - 1 + a * 2, 2.5 + b * 0.6, -2.4],
      ext: 4,
      color: "#fff0dc",
      i: 1.3,
    };
    // low and from the lens, for the underside of a face
    const P = {
      ...N,
      at: [0.3, 2, -0.8],
      from: (a, b) => [1.4 + a * 1.2, 1.5 + b * 0.6, 1.6],
      i: 1.1,
    };
    return dawn
      ? {
          env: 0.05 + 0.15 * o,
          sun: {
            // higher and from the other side while she listens, or the cake draws a beard on her
            dir: t > 25.167 && t < 26.9 ? [0.5, 0.62, 1] : [-0.24, 0.24, 1],
            color: "#ffd29a",
            i: t < 23.6 ? 8.5 : t < 32.75 ? 6.5 : 3.4,
            size: 0.04,
            at: [0, 1, 0],
            ext: 6,
          },
          softs:
            t > 30.6 && t < 32.75
              ? [F, L, R, N]
              : t > 25.167 && t < 26.9
                ? [F, L, R, P]
                : [F, L, R],
          haze: { k: 0.05, d: 8, color: "#ffe3bb" },
        }
      : {
          env: 0.2,
          sun: {
            dir: [-1, 0.42, 0.12],
            color: "#ffc684",
            i: 9,
            size: 0.045,
            at: [0, 1, 0],
            ext: 6,
          },
          softs: t > 16.417 && t < 18.7 ? [L, F, R, N] : [L, F, R],
          haze: { k: 0.035, d: 8, color: "#ffdfb0" },
        };
  },
  shots: [
    {
      to: 5.0,
      cam: (t) => ({
        p: camP(t).toArray(),
        l: camL(t).toArray(),
        f: 40,
        fo: rack(
          t,
          at(0, 1.8, 0),
          [0.3, 0.9, at(X, 1.5, -3.2)],
          [2.4, 0.9, at(X, 0.5, -3.4)],
        ),
        ap: 0.022,
      }),
      ex: 1,
    },
    {
      to: 6.9,
      cam: (t) => ({
        p: [0.86, 1.72 - 0.02 * (t - 5), 3.55 - 0.1 * (t - 5)],
        l: [0.8, 2.02, -1.2],
        f: 38,
        fo: rack(t, at(X, 1.3, 1.4), [5.2, 0.7, at(X, 3.0, -4.0)]),
        ap: 0.026,
      }),
    },
    {
      to: 8.417,
      cam: (t) => ({
        p: [0.5, 1.98, -0.1 - 0.05 * (t - 6.9)],
        l: [0.75, 1.3, 1.4],
        f: 42,
        fo: heroFace(me),
        ap: 0.018,
      }),
    },
    {
      to: 12.2,
      cam: (t) => {
        const zs = stepZ(t),
          u = ss(9.6, 10.4, t),
          z = lerp(-1.05, zs + 0.12, u);
        return {
          p: [lerp(3.5, 2.2, u), lerp(1.15, 0.42, u), z],
          l: [0.75, lerp(0.98, 0.36, u), lerp(-1.75, zs + 0.26, u)],
          f: 42,
          fo: at(X, 0.4, Math.min(zs, 1.4)),
          ap: 0.022,
        };
      },
    },
    {
      to: 14.083,
      cam: (t) => ({
        p: [1.62 - 0.03 * (t - 12.2), 1.12, 3.75 - 0.08 * (t - 12.2)],
        l: [0.72, 1.5, 0],
        f: 36,
        fo: heroFace(mum),
        ap: 0.03,
      }),
    },
    {
      to: 16.417,
      cam: (t) => ({
        p: [2.0, 0.4 + 0.62 * ss(15.2, 16.4, t), 2.15],
        l: [0.75, 0.34 + 0.62 * ss(15.2, 16.4, t), 1.25],
        f: 40,
        fo: at(X + 0.05, 0.5 + 0.4 * ss(15.2, 16.4, t), 1.2),
        ap: 0.025,
      }),
    },
    {
      to: 18.7,
      cam: (t) => ({
        p: [0.98, 1.8, -1.45 + 0.1 * (t - 16.417)],
        l: [0.75, 1.64, 1.0],
        f: 34,
        fo: rack(t, at(1.3, 1.7, 0), [16.75, 0.5, heroFace(me)]),
        ap: 0.024,
      }),
    },
    {
      to: 21.333,
      cam: (t) => {
        const u = M(t, 0, [[18.6, 2.6, 1, "io"]]);
        return {
          p: [lerp(-1.25, 0.15, u), lerp(1.98, 2.35, u), lerp(1.15, 3.15, u)],
          l: [lerp(-1.4, 0.15, u), lerp(1.8, 1.68, u), lerp(0, -0.2, u)],
          f: 42,
          fo: rack(t, at(-1.5, 1.8, 0.2), [19.0, 1.3, at(0, 1.8, 0.3)]),
          ap: 0.022,
        };
      },
    },
    {
      to: 23.6,
      cam: (t) => ({
        p: [0.35, 2.05, -2.5 + 0.12 * (t - 21.333)],
        l: [-0.55, 1.88, 4],
        f: 42,
        fo: rack(t, at(-1, 2, 4.2), [22.6, 0.6, at(1.4, 1.8, 0)]),
        ap: 0.03,
      }),
      ex: 1,
    },
    {
      to: 25.167,
      cam: (t) => ({
        p: [0.4, 2.8, 3.1 - 0.1 * (t - 23.6)],
        l: [0.1, 2.0, -0.4],
        f: 34,
        fo: rack(t, at(0, 1.8, 0.3), [24.3, 0.4, heroFace(now)]),
        ap: 0.028,
      }),
    },
    {
      to: 26.9,
      cam: (t) => ({
        p: [1.85, 2.42 - 0.1 * ss(26.0, 26.8, t), 1.75],
        l: [0.32, 2.2 - 0.35 * ss(26.0, 26.8, t), -0.9],
        f: 34,
        fo: heroFace(now),
        ap: 0.024,
      }),
    },
    {
      to: 28.5,
      cam: (t) => ({
        p: [0.95, 0.3, -1.18 + 0.1 * (t - 26.9)],
        l: [0.75, 0.27, 1.2],
        f: 32,
        fo: at(X, 0.1, 1.0),
        ap: 0.024,
      }),
    },
    {
      to: 30.6,
      cam: (t) => {
        const zs = stepZ(t),
          u = ss(28.7, 29.3, t),
          z = lerp(-1.05, zs + 0.12, u);
        return {
          p: [lerp(3.5, 2.2, u), lerp(1.15, 0.42, u), z],
          l: [0.75, lerp(0.98, 0.36, u), lerp(-1.75, zs + 0.26, u)],
          f: 42,
          fo: at(X, 0.4, Math.min(zs, 1.4)),
          ap: 0.022,
        };
      },
    },
    {
      to: 32.75,
      cam: (t) => ({
        p: [0.98, 1.8, -1.45 + 0.1 * (t - 30.6)],
        l: [0.75, 1.64, 1.0],
        f: 34,
        fo: rack(t, at(1.3, 1.7, 0), [30.7, 0.5, heroFace(kid)]),
        ap: 0.024,
      }),
    }, // the same frame that held her own first look
    {
      to: 99,
      cam: (t) => ({
        p: [0.15 - 0.05 * (t - 32.5), 2.32, 3.15 + 0.1 * (t - 32.5)],
        l: [0.1, 1.7, -0.2],
        f: 42,
        fo: heroFace(now),
        ap: 0.022,
      }),
    },
  ],
});
