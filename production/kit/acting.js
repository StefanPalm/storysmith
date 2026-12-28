// Acting helpers. The order matters more than the pose: the eyes go first, then the head follows in a small dip, and a blink hides the turn.
import {
  V,
  clamp,
  ss,
  lerp,
  rad,
  EASE,
  M,
  blinkAt,
  mkHand,
  withLag,
} from "./kit.js";
export const TAU = Math.PI * 2,
  Y = V(0, 1, 0);
export const mouth = (o = {}) => ({
  x: 0,
  y: 0,
  w: 0.8,
  smile: 0.2,
  open: 0,
  pucker: 0,
  skew: 0,
  ...o,
});
export const rest = (s, o = {}) =>
  mkHand(s * (o.x ?? 0.46), o.y ?? 1.3, o.z ?? 0.2, s, "fist", {
    to: "flat",
    u: o.u ?? 0.45,
    in: 0.1,
    pitch: 0.2,
    up: -0.5,
  });
export const base = (o = {}) => ({
  tp: V(0, 1.95, 0),
  hp: V(0, 2.52, 0.07),
  trot: [0, 0, 0],
  pitch: 0,
  yaw: 0,
  roll: 0,
  breath: 0,
  look: [0, 2.4, 6],
  lid: [0.22, 0.22],
  squint: 0,
  lidTilt: 0,
  pupil: 1.05,
  brow: [0, 0],
  browA: 0,
  puff: [0, 0],
  m: mouth(),
  hands: [rest(1), rest(-1)],
  feet: [
    { x: 0.18, z: 0.03 },
    { x: -0.18, z: 0 },
  ],
  root: V(),
  f: 0,
  ...o,
});
export const path = (K) => (t) => {
  // Catmull-Rom through [t, x, y, z] with uneven spacing
  const n = K.length,
    D = K[0].length - 1,
    ax = [...Array(D).keys()],
    o = (a) => (D === 3 ? V(...a) : a);
  if (t <= K[0][0]) return o(K[0].slice(1));
  if (t >= K[n - 1][0]) return o(K[n - 1].slice(1));
  let i = 0;
  while (K[i + 1][0] < t) i++;
  const tan = (j) => {
      const a = K[Math.max(0, j - 1)],
        b = K[Math.min(n - 1, j + 1)];
      return ax.map((k) => (b[k + 1] - a[k + 1]) / (b[0] - a[0]));
    },
    a = K[i],
    b = K[i + 1],
    d = b[0] - a[0],
    u = (t - a[0]) / d,
    m0 = tan(i),
    m1 = tan(i + 1),
    u2 = u * u,
    u3 = u2 * u;
  return o(
    ax.map(
      (k) =>
        (2 * u3 - 3 * u2 + 1) * a[k + 1] +
        (u3 - 2 * u2 + u) * d * m0[k] +
        (3 * u2 - 2 * u3) * b[k + 1] +
        (u3 - u2) * d * m1[k],
    ),
  );
};
// a point in the world, in the puppet's own space
export const local = (K, root, f, p) =>
  (p.isVector3 ? p.clone() : V(...p))
    .sub(root)
    .applyAxisAngle(Y, -rad(f))
    .divideScalar(K.S.scale.x);
// attend(t, keys, K, root, f): keys [[time, [x,y,z] world, { turn: 0..1 how much the head follows, lag, dur, blink }], ...]
export function attend(t, keys, K, root, f, eyeY = 2.55) {
  const E = V(0, eyeY, 0.3),
    ang = (p) => {
      const q = local(K, root, f, p).sub(E);
      return [
        Math.atan2(q.x, q.z) * 57.3,
        Math.atan2(-q.y, Math.hypot(q.x, q.z)) * 57.3,
      ];
    };
  let look = V(...keys[0][1]),
    h = ang(look).map((a) => a * (keys[0][2]?.turn ?? 0.7)),
    dip = 0,
    bl = 0;
  for (let i = 1; i < keys.length; i++) {
    const [s, p, o = {}] = keys[i];
    if (t < s) break;
    const tgt = V(...p),
      a = ang(tgt),
      tr = o.turn ?? 0.7,
      lag = o.lag ?? 0.09,
      d = o.dur ?? 0.38;
    look = look.clone().lerp(tgt, EASE.out(clamp((t - s) / 0.1)));
    const u = clamp((t - s - lag) / d),
      e = EASE.io(u),
      big = Math.abs(a[0] * tr - h[0]);
    dip =
      Math.max(0, dip * (1 - u)) +
      Math.sin(Math.PI * u) * Math.min(7, big * 0.14) * (o.dip ?? 1);
    h = [lerp(h[0], a[0] * tr, e), lerp(h[1], a[1] * tr, e)];
    if (o.blink ?? big > 18) bl = Math.max(bl, blinkAt(t, [s + 0.05]));
  }
  return { look: look.toArray(), yaw: h[0], pitch: h[1] + dip, blink: bl };
}
export const breathe = (t, r = 1.7, a = 0.012) => a * Math.sin(t * r);
// one stride cycle; d = distance walked, s = stride length, i = 0 | 1
export const walk = (d, s, i, lift = 0.16) => {
  const u = (((d / s + i * 0.5) % 1) + 1) % 1;
  // on the ground the foot lands on its heel, lies flat, then rolls up over the toes ; `ground` keeps heel or toe on the floor
  const ground = (a) => (a > 0 ? 0.24 : -0.1) * Math.sin(a);
  if (u < 0.5) {
    const v = u * 2,
      pitch =
        v < 0.2 ? lerp(-0.35, 0, v / 0.2) : 0.7 * clamp((v - 0.7) / 0.3) ** 2;
    return { z: lerp(0.25, -0.25, v) * s, y: ground(pitch), pitch };
  }
  const v = (u - 0.5) * 2,
    pitch = lerp(0.7, -0.35, v);
  return {
    z: lerp(-0.25, 0.25, EASE.io(v)) * s,
    y: Math.sin(v * Math.PI) * lift + ground(pitch),
    pitch,
  };
};
// blend two hands (made by mkHand) so a reach can start and end in different hand shapes
export const mixH = (a, b, u) => ({
  ...b,
  p: a.p.clone().lerp(b.p, u),
  yaw: lerp(a.yaw, b.yaw, u),
  pitch: lerp(a.pitch, b.pitch, u),
  roll: lerp(a.roll || 0, b.roll || 0, u),
  tips: b.tips.map((v, i) => v.map((x, k) => lerp(a.tips[i][k], x, u))),
  pole: a.pole.clone().lerp(b.pole, u),
});
// place(K, poseFn, t): the hair lags, the puppet stands at p.root facing p.f degrees, legs follow ; p.kneel hides the legs under the skirt and leaves the boots behind it, toes on the floor
const KNEEL = [1, -1].map((s) => ({
  x: s * 0.2,
  y: 0.27,
  z: -0.8,
  yaw: 0,
  pitch: 1.25,
}));
export function place(K, fn, t) {
  const p = withLag(fn, t);
  K.S.visible = p.hide !== true;
  if (p.hide) return p;
  K.S.position.copy(p.root);
  K.S.rotation.y = rad(p.f);
  K.S.updateMatrixWorld(true);
  p.lid = p.lid.map((l) => Math.max(l, p.blink || 0));
  K.pose(p);
  K.legs.set(p.kneel ? KNEEL : p.feet);
  for (const L of K.legs.L) L.t.mesh.visible = !p.kneel;
  return p;
}
// a hand placed at a point in the world ; feet given in the world, for climbing and anything that must stay planted
export const reach = (K, root, f, p, side, pose = "flat", o = {}) => {
  const q = local(K, root, f, p);
  return mkHand(q.x, q.y, q.z, side, pose, o);
};
export const plant = (K, root, f, feet) =>
  feet.map(({ p, ...o }) => {
    const q = local(K, root, f, p);
    return { x: q.x, y: q.y, z: q.z, ...o };
  });
// a point that lifts, travels and lands: hop(t, from, [start, dur, to, lift], ...)
export const hop = (t, a, ...m) => {
  let p = a;
  for (const [s, d, to, h = 0.1] of m) {
    if (t < s) break;
    const u = clamp((t - s) / d),
      e = EASE.io(u);
    p = p.map((x, i) =>
      lerp(x, to[i], i === 1 && to[1] > p[1] ? EASE.out(u) : e),
    );
    p[1] += Math.sin(Math.PI * u) * h;
  }
  return p;
};
