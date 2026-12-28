// The company. Each function builds one full-body puppet from the shared rig; pass overrides to recast it: child({ sweater: '#2f6f9a', hat: '#f0b93e' }).
// Heights in world units: adults about 2.8, children about 2.0. Pose with K.S (position, rotation.y), K.pose(p), K.legs.set(p.feet).
import {
  THREE,
  V,
  C,
  clamp,
  ss,
  lerp,
  rad,
  rnd,
  clayTex,
  knitTex,
  scene,
  std,
  add,
  box,
  Tube,
  capR,
  ik,
  curve3,
  Kid,
  baseHair,
} from "./kit.js";
const wool = (c, k = 5) => {
  const t = knitTex.clone();
  t.repeat.set(26, 20);
  t.needsUpdate = true;
  return std(c, {
    roughness: 1,
    bumpMap: t,
    bumpScale: k,
    sheen: 0.4,
    sheenColor: C(c),
    sheenRoughness: 0.8,
  });
};
const brass = std("#e0a63e", {
  metalness: 0.55,
  roughness: 0.3,
  clearcoat: 0.4,
});

// legs and boots: hip follows the torso, foot is given, the knee bends forward
const ANKLE = [0, 0.22, -0.02];
class Legs {
  constructor(K, o) {
    this.K = K;
    this.o = o;
    const S = K.S,
      m = std(o.col, { roughness: 1, bumpMap: clayTex, bumpScale: 1.2 }),
      b = std(o.boot, { roughness: 0.42, clearcoat: 0.35 }),
      sole = std("#" + C(o.boot).multiplyScalar(0.2).getHexString(), {
        roughness: 0.9,
      }),
      w = o.w || 1;
    this.hips = add(
      K.torso,
      new THREE.SphereGeometry(1, 32, 20),
      o.seat ? std(o.seat) : m,
      [0, o.hipY - 0.02, 0],
    );
    this.hips.scale.set(0.36 * w, 0.2, 0.31 * w);
    this.L = [1, -1].map((s) => {
      const g = new THREE.Group();
      g.rotation.order = "YXZ";
      S.add(g);
      const q = add(
        g,
        new THREE.CapsuleGeometry(0.125, 0.17, 8, 20),
        b,
        [0, 0.115, 0.07],
        [Math.PI / 2, 0, 0],
      );
      q.scale.set(1, 1, 0.82);
      add(
        g,
        new THREE.CylinderGeometry(0.121, 0.12, 0.1, 26),
        b,
        [0, 0.15, -0.02],
      );
      add(g, new THREE.SphereGeometry(0.121, 26, 18), b, [0, 0.2, -0.02]);
      // the shaft hinges at the ankle, so its opening always faces the shin
      const shaft = new THREE.Group();
      shaft.position.set(...ANKLE);
      g.add(shaft);
      add(
        shaft,
        new THREE.CylinderGeometry(0.128, 0.121, 0.1, 26),
        b,
        [0, 0.03, 0],
      );
      add(
        shaft,
        new THREE.TorusGeometry(0.128, 0.022, 10, 28),
        b,
        [0, 0.08, 0],
        [Math.PI / 2, 0, 0],
      );
      const so = add(
        g,
        new THREE.CapsuleGeometry(0.119, 0.172, 8, 24),
        sole,
        [0, 0.03, 0.07],
        [Math.PI / 2, 0, 0],
      );
      so.scale.set(1, 1, 0.235);
      return { s, g, shaft, t: new Tube(18, 18, m, S) };
    });
  }
  set(feet) {
    // feet: [{x, y, z, yaw, pitch}] left/right in the puppet's own space
    const o = this.o,
      w = o.w || 1;
    this.L.forEach((L, i) => {
      const f = feet[i];
      L.g.position.set(f.x, f.y || 0, f.z || 0);
      L.g.rotation.set(f.pitch || 0, f.yaw ?? L.s * 0.16, 0);
      L.g.updateMatrix();
      const hip = V(L.s * 0.18 * w, o.hipY, 0).applyMatrix4(
          this.K.torso.matrix,
        ),
        an = V(0, 0.27, -0.02).applyMatrix4(L.g.matrix);
      const D = hip.distanceTo(an),
        // o.knee caps how far a knee may push forward, so it stays inside a skirt
        bone = (d, l) =>
          Math.max(d * 0.502, Math.min(l, Math.hypot(d / 2, o.knee ?? 9))),
        l = bone(D, o.leg * 0.5);
      const kn = ik(hip, an, l, l, V(L.s * 0.35, 0.2, 1));
      // turn the shaft toward the shin, then let the leg run down inside it
      const shin = curve3(hip, kn, an, 18)[13]
        .clone()
        .sub(an)
        .applyQuaternion(L.g.quaternion.clone().invert())
        .normalize();
      const bend = Math.acos(clamp(shin.y, -1, 1)),
        flat = Math.hypot(shin.x, shin.z) || 1,
        turn = Math.min(bend * 0.95, 0.85) * (1 - ss(1.25, 1.65, bend));
      L.shaft.quaternion.setFromAxisAngle(
        V(shin.z / flat, 0, -shin.x / flat),
        turn,
      );
      const up = V(0, 1, 0).applyQuaternion(L.shaft.quaternion),
        inside = (h) =>
          V(...ANKLE)
            .addScaledVector(up, h)
            .applyMatrix4(L.g.matrix),
        rim = inside(0.075),
        end = inside(0.02),
        l2 = bone(hip.distanceTo(rim), l * 0.93),
        knee = ik(hip, rim, l2, l2, V(L.s * 0.35, 0.2, 1));
      L.t.set(
        [...curve3(hip, knee, rim, 16), rim.clone().lerp(end, 0.5), end],
        Array.from({ length: 19 }, (_, k) => lerp(0.18, 0.115, k / 18) * w),
        V(1, 0, 0),
      );
    });
  }
}
const buttons = (K, m, ys, z0, x = 0) =>
  ys.forEach(([y, z]) => {
    const b = add(
      K.torso,
      new THREE.CylinderGeometry(0.03, 0.03, 0.02, 18),
      m,
      [x, y, z],
      [Math.PI / 2, 0, 0],
    );
  });
const wrapScarf = (K, m, r = 0.2, ends = true) => {
  const pts = [],
    n = 80;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 6.283 * 2.05 + 0.4;
    pts.push(
      V(
        Math.sin(a) * (r + 0.015 * Math.sin(i)),
        0.02 + (0.09 * i) / n + 0.012 * Math.sin(i * 0.9),
        Math.cos(a) * r * 1.0,
      ),
    );
  }
  new Tube(n, 16, m, K.torso, 1, [8, 14]).set(pts, capR(n, 0.085, 0.082));
  if (ends) {
    const T = new Tube(24, 16, m, K.torso, 0.4, [8, 14]),
      q = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      q.push(
        V(
          0.12 + 0.07 * u,
          0.04 - 0.55 * u,
          r + 0.06 + 0.14 * Math.sin(u * 2.4),
        ),
      );
    }
    T.set(q, capR(24, 0.1, 0.12), V(1, 0, 0));
  }
};

// ---------- the keeper ----------
export function keeper(o = {}) {
  const K = new Kid({
    near: 1,
    a: 0.57,
    b: 0.535,
    c: 0.54,
    chub: 0.05,
    eu: 0.3,
    ev: 0.1,
    er: 0.128,
    nv: -0.12,
    nr: 0.115,
    ns: [1.02, 0.92, 1.12],
    earR: 0.15,
    mw: 0.2,
    mv: -0.6,
    bu0: 0.1,
    bu1: 0.5,
    bv: 0.46,
    bk: 1.75,
    hs: 1.12,
    al: 0.62,
    ar: 0.115,
    shX: 0.3,
    shY: -0.19,
    collar: 0.2,
    skin: "#dc9466",
    pink: "#d9694c",
    hair: "#f3ece0",
    hairSheen: "#fff4e0",
    iris: ["#0c2a35", "#3f8f9e"],
    lash: "#7a4a34",
    sweater: "#50663d",
    sleeve: "#efe0c2",
    trim: "#efe0c2",
    cuff: "#e2cfa8",
    stripes: null,
    profile: [
      [0.16, 0.03],
      [0.24, -0.02],
      [0.35, -0.11],
      [0.42, -0.3],
      [0.49, -0.62],
      [0.5, -0.85],
      [0.44, -1.08],
      [0, -1.12],
    ],
    style(K) {
      baseHair(K, (az) => {
        const a = Math.abs(az);
        return a < 1.25 ? 1.6 : lerp(1.6, -0.42, ss(1.25, 1.45, a));
      });
      // bald on top: strip the crown by pulling the shell under the skin
      {
        const p = K.hair.children[0].geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i) / 0.54;
          const k = 1 - 0.1 * ss(0.42, 0.62, y);
          p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
        }
        K.hair.children[0].geometry.computeVertexNormals();
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++) {
          const a = lerp(1.5, 3.05, i / 8) * s;
          K.lock(
            [Math.sin(a), 0.42 - 0.05 * (i % 2), Math.cos(a)],
            [
              Math.sin(a + 0.1 * s),
              -0.42 - 0.1 * (i % 2),
              Math.cos(a + 0.1 * s),
            ],
            0.115,
            {
              k0: 1.0,
              k1: 1.1,
              arch: 0.1,
              flick: [Math.sin(a) * 0.1, 0.05, Math.cos(a) * 0.06],
              flat: 0.75,
            },
          );
        }
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          K.lock(
            [s * 0.92, 0.34 - i * 0.1, 0.22 - i * 0.07],
            [s * 1, 0.02 - i * 0.16, -0.02 - i * 0.1],
            0.1,
            {
              k0: 1.02,
              k1: 1.14,
              arch: 0.08,
              flick: [s * 0.13, 0.05, 0],
              flat: 0.8,
            },
          );
      for (const [x, l, r] of [
        [-0.05, 0.17, 0.35],
        [0.03, 0.22, -0.12],
        [0.1, 0.14, -0.55],
      ]) {
        const g = new THREE.Group();
        g.position.set(x, 0.545, -0.04);
        K.hair.add(g);
        const T = new Tube(12, 8, K.mHair, g),
          p = [],
          q = [];
        for (let i = 0; i <= 12; i++) {
          const u = i / 12;
          p.push(V(Math.sin(u * 2.4) * -r * 0.22, u * l, -0.05 * u * u));
          q.push(0.014 * (1 - u * 0.8));
        }
        T.set(p, q);
        K.tips.push({ g, r: [0, 0, r * 0.3], k: 1.4 });
      }
    },
    ...o,
  });
  K.legs = new Legs(K, {
    hipY: -1.0,
    leg: 0.74,
    col: "#6b4a3c",
    boot: "#7d3f2a",
    w: 1.05,
    ...(o.legs || {}),
  });
  {
    // waistcoat, shirt front, neckerchief, spectacles, moustache
    const T = K.torso,
      sh = wool("#efe0c2", 2);
    const v = add(
      T,
      new THREE.SphereGeometry(1, 40, 28),
      std("#efe0c2", { roughness: 0.95, bumpMap: clayTex, bumpScale: 0.5 }),
      [0, -0.2, 0.115],
    );
    v.scale.set(0.17, 0.3, 0.24);
    buttons(K, brass, [
      [-0.5, 0.405],
      [-0.68, 0.425],
      [-0.86, 0.418],
    ]);
    for (const s of [-1, 1]) {
      const p = add(
        T,
        box(0.17, 0.035, 0.03, 0.012),
        std("#3f5231"),
        [s * 0.24, -0.72, 0.37],
        [0, s * 0.5, 0],
      );
    }
    {
      const pts = [];
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        pts.push(
          V(
            lerp(0.0, 0.27, u),
            -0.68 - 0.1 * Math.sin(u * 3.14),
            lerp(0.44, 0.375, u),
          ),
        );
      }
      new Tube(20, 8, brass, T).set(pts, capR(20, 0.01, 0.01));
    }
    const red = std("#c8402f", {
      roughness: 0.9,
      bumpMap: clayTex,
      bumpScale: 1,
    });
    wrapScarf(K, red, 0.185, false);
    for (const s of [-1, 1]) {
      const t = new Tube(12, 14, red, T, 0.4),
        p = [];
      for (let i = 0; i <= 12; i++) {
        const u = i / 12;
        p.push(
          V(
            s * (0.02 + 0.13 * u),
            0.0 - 0.22 * u,
            0.27 + 0.06 * Math.sin(u * 2),
          ),
        );
      }
      t.set(p, capR(12, 0.05, 0.075), V(1, 0, 0));
    }
    const kn = add(
      T,
      new THREE.SphereGeometry(0.065, 20, 16),
      red,
      [0, 0.01, 0.285],
    );
    const sp = (K.specs = new THREE.Group());
    K.head.add(sp);
    for (const s of [-1, 1]) {
      const e = K.eyes[s < 0 ? 0 : 1].e.position;
      const r = add(
        sp,
        new THREE.TorusGeometry(0.172, 0.014, 12, 48),
        brass,
        [e.x * 1.03, e.y, e.z + 0.085],
        [0, s * 0.3, 0],
      );
      const l = new Tube(14, 8, brass, sp),
        p = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        p.push(
          V(
            s * lerp(0.45, 0.6, Math.sqrt(u)),
            e.y + 0.03,
            lerp(e.z + 0.03, -0.04, u),
          ),
        );
      }
      l.set(p, capR(14, 0.011, 0.011));
    }
    {
      const e = K.eyes[0].e.position,
        p = [];
      const b = new Tube(12, 8, brass, sp);
      for (let i = 0; i <= 12; i++) {
        const u = (i / 12) * 2 - 1;
        p.push(
          V(
            u * 0.115,
            e.y + 0.045 * (1 - u * u) + 0.01,
            e.z + 0.135 + 0.03 * (1 - u * u),
          ),
        );
      }
      b.set(p, capR(12, 0.012, 0.012));
    }
    K.mou = [-1, 1].flatMap((s) =>
      [0, 1, 2, 3, 4].map((i) => ({
        s,
        i,
        T: new Tube(16, 12, K.mHair, K.head, 0.8),
      })),
    );
    const pose = K.pose.bind(K);
    K.pose = (p) => {
      pose(p);
      const mu = p.mo || 0,
        pf = p.mp || 0; // moustache lift, puff
      for (const { s, i, T } of K.mou) {
        const pts = [],
          rs = [],
          w = [0.4, 0.43, 0.37, 0.29, 0.18][i],
          y0 = -0.235 - i * 0.035,
          dr = [0.07, 0.15, 0.22, 0.25, 0.25][i];
        for (let k = 0; k <= 16; k++) {
          const u = k / 16;
          pts.push(
            K.F(
              s * (0.015 + w * u),
              y0 -
                dr * u * u -
                0.05 * Math.sin(u * 3) +
                mu * 0.13 * u * u +
                (i === 0 ? 0.05 * u * u * u : 0),
              1.045 +
                (0.075 + pf * 0.05) *
                  Math.sin(Math.min(1, u * 1.15 + 0.12) * 3.0) +
                0.012 * (4 - i),
            ),
          );
          rs.push(
            0.074 *
              Math.sqrt(clamp(u * 7 + 0.25)) *
              Math.pow(1 - Math.pow(u, 3), 0.8) +
              0.003,
          );
        }
        T.set(pts, rs);
      }
      const sl = p.spec || 0;
      sp.position.set(0, -0.1 * sl, 0.085 * sl);
      sp.rotation.set(0.1 * sl, 0, p.specR || 0);
      if (K.sweat)
        K.sweat.forEach((d, i) => {
          const u = p.sweat ? p.sweat[i] : 0;
          d.visible = u > 0 && u < 1;
          if (d.visible) {
            d.position.copy(
              K.F([0.5, -0.44][i] + 0.08 * u, 0.72 - u * 1.0, 1.02),
            );
            d.scale.set(1, 1.35, 0.8);
          }
        });
    };
    K.sweat = [0, 1].map(() =>
      add(
        K.head,
        new THREE.SphereGeometry(0.026, 16, 12),
        std("#e8f4ff", { roughness: 0.05, clearcoat: 1 }),
      ),
    );
  }
  return K;
}

// ---------- the child in red ----------
export function child(o = {}) {
  const coat = o.coat || "#d8322a",
    hatC = o.hat || "#f0b93e",
    trimC = o.trim || "#f4e6cd",
    glove =
      o.glove === null
        ? undefined
        : std(o.gloveCol || hatC, {
            roughness: 1,
            bumpMap: clayTex,
            bumpScale: 1,
          });
  const K = new Kid({
    near: 1,
    a: 0.57,
    b: 0.52,
    c: 0.54,
    chub: 0.06,
    eu: 0.3,
    ev: 0.02,
    er: 0.142,
    nv: -0.2,
    nr: 0.055,
    earR: 0.1,
    mw: 0.25,
    mv: -0.46,
    bu0: 0.14,
    bu1: 0.46,
    bv: 0.4,
    bk: 0.85,
    hs: 0.98,
    al: 0.56,
    ar: 0.125,
    shX: 0.28,
    shY: -0.17,
    collar: 0.19,
    skin: "#9a5c3a",
    pink: "#b9503a",
    hair: "#2a1a18",
    hairSheen: "#8a5a48",
    iris: ["#1a0c06", "#6b3a18"],
    sweater: coat,
    sleeve: coat,
    trim: trimC,
    cuff: trimC,
    glove,
    stripes: null,
    profile: [
      [0.17, 0.02],
      [0.26, -0.03],
      [0.36, -0.12],
      [0.42, -0.32],
      [0.48, -0.7],
      [0.57, -1.08],
      [0.55, -1.16],
      [0, -1.12],
    ],
    style(K) {
      for (let i = 0; i < 22; i++) {
        const a = lerp(0.95, 5.33, i / 21);
        K.lock(
          [Math.sin(a), 0.32, Math.cos(a)],
          [Math.sin(a + 0.1), -0.45 - 0.12 * rnd(), Math.cos(a + 0.1)],
          0.1,
          {
            k0: 1.0,
            k1: 1.12,
            arch: 0.09,
            flat: 0.9,
            flick: [Math.sin(a) * 0.1, 0.03, Math.cos(a) * 0.1],
          },
        );
      }
      // under a hat these would poke through the knit
      for (let i = 0; i < (o.hat === null ? 6 : 0); i++) {
        const x = lerp(-0.55, 0.55, i / 5);
        K.lock(
          [x, 0.7, 0.7],
          [x * 1.15 + 0.06, 0.42 - 0.05 * (i % 2), 0.9],
          0.075,
          { k0: 1.02, k1: 1.09, arch: 0.05, flat: 0.8 },
        );
      }
      if (o.hat === null) {
        baseHair(K, (az) => {
          const a = Math.abs(az);
          return a < 0.95 ? 0.5 : lerp(0.5, -0.97, ss(0.95, 1.5, a));
        });
        for (let i = 0; i < 15; i++) {
          const a = lerp(1.35, 4.93, i / 14);
          K.lock(
            [Math.sin(a), -0.05, Math.cos(a)],
            [Math.sin(a) * 0.75, -0.9 - 0.1 * (i % 2), Math.cos(a) * 0.75],
            0.13,
            { k0: 1.0, k1: 1.08, arch: 0.08, flat: 0.9 },
          );
        }
        for (let i = 0; i < 9; i++) {
          const a = lerp(-1.1, 1.1, i / 8);
          K.lock(
            [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.25],
            [
              Math.sin(a) * 0.95,
              0.4 + 0.05 * (i % 2),
              Math.cos(a) * 0.95 + 0.1,
            ],
            0.1,
            { k0: 1.04, k1: 1.11, arch: 0.1, flat: 0.9 },
          );
        }
        for (const s of [-1, 1]) {
          const g = new THREE.Group();
          g.position.set(s * 0.54, 0.12, -0.22);
          K.hair.add(g);
          K.tips.push({ g, r: [0, 0, s * 0.22], k: 2.2 });
          const T = new Tube(16, 14, K.mHair, g),
            q = [],
            r = [];
          for (let i = 0; i <= 16; i++) {
            const u = i / 16;
            q.push(V(s * (0.05 + 0.13 * Math.sin(u * 2.4)), -0.52 * u, -0.02));
            r.push(0.115 * Math.sqrt(clamp(u * 6 + 0.2)) * (1 - 0.55 * u * u));
          }
          T.set(q, r);
          add(
            g,
            new THREE.TorusGeometry(0.075, 0.035, 12, 24),
            wool(o.ribbon || "#e8584a", 3),
            [s * 0.06, -0.03, 0],
            [Math.PI / 2, 0, 0],
          );
        }
        return;
      }
      const m = wool(hatC, 6),
        g = new THREE.SphereGeometry(1, 72, 40, 0, 6.2832, 0, 1.42),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i),
          az = Math.atan2(p.getX(i), p.getZ(i));
        const r = 1 + 0.016 * Math.sin(az * 34);
        p.setXYZ(
          i,
          p.getX(i) * 0.635 * r,
          y * 0.56 + 0.1,
          p.getZ(i) * 0.615 * r - 0.02,
        );
      }
      g.computeVertexNormals();
      const h = add(K.hair, g, m, null, [-0.16, 0, 0]);
      const rim = add(
        K.hair,
        new THREE.TorusGeometry(0.6, 0.085, 16, 72),
        wool(o.hatRim || "#f6e8cf", 6),
        [0, 0.19, 0.0],
        [Math.PI / 2 - 0.16, 0, 0],
      );
      rim.scale.set(1.04, 1.0, 1.1);
      const pg = new THREE.Group();
      pg.position.set(0, 0.7, -0.12);
      K.hair.add(pg);
      K.tips.push({ g: pg, r: [0, 0, 0], k: 1 });
      const im = new THREE.InstancedMesh(
          new THREE.ConeGeometry(0.02, 0.1, 5),
          std("#f6e8cf", { roughness: 1 }),
          420,
        ),
        ob = new THREE.Object3D();
      for (let i = 0; i < 420; i++) {
        const y = 1 - (2 * (i + 0.5)) / 420,
          a = i * 2.39996,
          q = Math.sqrt(1 - y * y),
          d = V(Math.cos(a) * q, y, Math.sin(a) * q);
        ob.position.copy(d).multiplyScalar(0.135);
        ob.quaternion.setFromUnitVectors(V(0, 1, 0), d);
        ob.scale.setScalar(0.8 + rnd() * 0.5);
        ob.updateMatrix();
        im.setMatrixAt(i, ob.matrix);
      }
      im.castShadow = true;
      pg.add(im);
      add(
        pg,
        new THREE.SphereGeometry(0.14, 20, 16),
        std("#e6d4b4", { roughness: 1 }),
      );
    },
    ...(o.rig || {}),
  });
  K.legs = new Legs(K, {
    seat: coat,
    hipY: -1.0,
    leg: 0.55,
    col: "#3b4a66",
    boot: "#f0b93e",
    ...(o.legs || {}),
  });
  K.S.scale.setScalar(o.scale || 0.7);
  if (o.scarf !== null) wrapScarf(K, wool(o.scarf || "#f4e6cd"), 0.19);
  buttons(K, std(trimC), [
    [-0.4, 0.37],
    [-0.62, 0.41],
    [-0.84, 0.445],
  ]);
  return K;
}

// ---------- the one who has to go ----------
export function mother(o = {}) {
  const coat = o.coat || "#1f6f6a";
  const K = new Kid({
    near: 1,
    a: 0.49,
    b: 0.55,
    c: 0.5,
    chub: 0.03,
    eu: 0.295,
    ev: 0.05,
    er: 0.138,
    nv: -0.2,
    nr: 0.058,
    earR: 0.1,
    mw: 0.27,
    mv: -0.48,
    bu0: 0.12,
    bu1: 0.47,
    bv: 0.44,
    bk: 0.8,
    hs: 1.05,
    al: 0.66,
    ar: 0.11,
    shX: 0.25,
    shY: -0.19,
    collar: 0.17,
    skin: "#9a5c3a",
    pink: "#b9503a",
    hair: "#2a1a18",
    hairSheen: "#8a5a48",
    iris: ["#1a0c06", "#6b3a18"],
    sweater: coat,
    sleeve: o.sleeve || coat,
    trim: o.trim || "#e9c98c",
    cuff: o.cuff || "#185853",
    stripes: null,
    profile: [
      [0.15, 0.02],
      [0.21, -0.03],
      [0.31, -0.11],
      [0.36, -0.28],
      [0.36, -0.62],
      [0.45, -1.05],
      [0.53, -1.5],
      [0.5, -1.56],
      [0, -1.5],
    ],
    style(K) {
      baseHair(K, (az) => {
        const a = Math.abs(az);
        return a < 0.95 ? 0.56 : lerp(0.56, -0.95, ss(0.95, 1.6, a));
      });
      for (let i = 0; i < 13; i++) {
        const a = lerp(1.75, 4.53, i / 12);
        K.lock(
          [Math.sin(a), -0.25, Math.cos(a)],
          [Math.sin(a) * 0.72, -0.98 - 0.06 * (i % 2), Math.cos(a) * 0.72],
          0.13,
          { k0: 1.0, k1: 1.07, arch: 0.07, flat: 0.9 },
        );
      } // the nape
      for (let i = 0; i < 30; i++) {
        const a = lerp(1.05, 5.23, (i % 15) / 14) + 0.1 * (i > 14),
          y = i > 14 ? 0.25 : -0.2;
        K.lock(
          [Math.sin(a) * 0.8, y + 0.5, Math.cos(a) * 0.8],
          [Math.sin(a), y - 0.5, Math.cos(a)],
          0.12,
          {
            k0: 1.04,
            k1: 1.2,
            arch: 0.13,
            flat: 0.95,
            flick: [Math.sin(a) * 0.08, 0.05, Math.cos(a) * 0.08],
          },
        );
      }
      for (let i = 0; i < 7; i++) {
        const x = lerp(-0.62, 0.62, i / 6);
        K.lock(
          [x * 0.6, 1, 0.2],
          [x + 0.05, 0.5 - 0.05 * (i % 2), 0.86],
          0.095,
          { k1: 1.1, arch: 0.09, flat: 0.9 },
        );
      }
      if (o.hat === null) {
        const bun = add(
          K.hair,
          new THREE.SphereGeometry(0.23, 32, 24),
          K.mHair,
          [0, 0.55, -0.3],
        );
        bun.scale.set(1.05, 0.9, 1);
        add(
          K.hair,
          new THREE.TorusGeometry(0.17, 0.04, 12, 36),
          wool(o.ribbon || "#e9a23b", 3),
          [0, 0.47, -0.22],
          [0.95, 0, 0],
        );
        return;
      }
      const f = wool(o.hat || "#c9612f", 4);
      const b = add(
        K.hair,
        new THREE.SphereGeometry(1, 40, 24),
        f,
        [0.08, 0.53, -0.08],
        [-0.18, 0, -0.24],
      );
      b.scale.set(0.56, 0.17, 0.54);
      add(
        K.hair,
        new THREE.CapsuleGeometry(0.02, 0.05, 6, 10),
        f,
        [0.13, 0.71, -0.1],
        [0, 0, -0.3],
      );
    },
    ...(o.rig || {}),
  });
  K.legs = new Legs(K, {
    hipY: -1.02,
    leg: 0.85,
    knee: 0.08,
    col: coat,
    boot: "#5a2f22",
    w: 0.9,
    ...(o.legs || {}),
  });
  K.S.scale.setScalar(o.scale || 0.92);
  if (o.scarf !== null) wrapScarf(K, wool(o.scarf || "#e9c98c"), 0.18);
  if (o.buttons !== null)
    buttons(K, brass, [
      [-0.45, 0.31],
      [-0.68, 0.325],
      [-0.92, 0.36],
    ]);
  return K;
}
// an apron for anyone with a waist: a skirt panel, a bib, a tie
export function apron(K, c = "#f6ead2", o = {}) {
  const m = std(c, {
      roughness: 0.95,
      side: THREE.DoubleSide,
      bumpMap: clayTex,
      bumpScale: 0.8,
      sheen: 0.3,
    }),
    pr = K.profile,
    R = (y) => {
      for (let i = 0; i < pr.length - 1; i++)
        if (y <= pr[i][1] && y >= pr[i + 1][1])
          return lerp(
            pr[i][0],
            pr[i + 1][0],
            (pr[i][1] - y) / (pr[i][1] - pr[i + 1][1] || 1),
          );
      return pr[0][0];
    },
    y0 = o.y0 ?? -0.3,
    yw = o.yw ?? -0.66,
    y1 = o.y1 ?? -1.36,
    T = K.torso;
  const sheet = (a, b, w0, w1) => {
    const g = new THREE.PlaneGeometry(1, 1, 30, 18),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = 0.5 - p.getY(i),
        y = lerp(a, b, v),
        an = p.getX(i) * 2 * lerp(w0, w1, v),
        r = R(y) + 0.024 + (b < yw ? 0.012 * v * Math.sin(an * 11) : 0);
      p.setXYZ(i, Math.sin(an) * r, y, Math.cos(an) * r * 0.84 + 0.004);
    }
    g.computeVertexNormals();
    return add(T, g, m);
  };
  sheet(y0, yw, 0.52, 0.85);
  sheet(yw, y1, 1.35, 1.25);
  const n = 48,
    pts = [],
    r = R(yw) + 0.03;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 6.2832;
    pts.push(V(Math.sin(a) * r, yw, Math.cos(a) * r * 0.84));
  }
  new Tube(n, 8, m, T, 0.45).set(
    pts,
    pts.map(() => 0.038),
  );
  for (const s of [-1, 1]) {
    const q = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10,
        y = lerp(y0, -0.0, u),
        an = lerp(0.5, 0.85, u);
      q.push(
        V(
          s * Math.sin(an) * (R(y) + 0.03),
          y + 0.03 * u,
          Math.cos(an) * (R(y) + 0.03) * 0.84,
        ),
      );
    }
    new Tube(10, 8, m, T, 0.4).set(
      q,
      q.map(() => 0.032),
    );
  }
  const pk = add(
    T,
    box(0.26, 0.2, 0.02, 0.02),
    m,
    [0, -0.98, (R(-0.98) + 0.035) * 0.84],
    [-0.12, 0, 0],
  );
  return K;
}
export function bag() {
  const bag = new THREE.Group();
  scene.add(bag);
  const m = std("#a5673a", {
      roughness: 0.6,
      bumpMap: clayTex,
      bumpScale: 0.8,
    }),
    d = std("#6d3d20", { roughness: 0.7 });
  add(bag, box(0.85, 0.58, 0.26, 0.06), m, [0, 0.32, 0]);
  for (const x of [-0.25, 0.25])
    add(bag, box(0.07, 0.6, 0.28, 0.02), d, [x, 0.32, 0]);
  const p = [];
  for (let i = 0; i <= 14; i++) {
    const u = (i / 14) * Math.PI;
    p.push(V(-Math.cos(u) * 0.14, 0.6 + Math.sin(u) * 0.11, 0));
  }
  new Tube(14, 10, d, bag).set(p, capR(14, 0.025, 0.025));
  return bag;
}

// ---------- the mooring master ----------
export function master(o = {}) {
  const coat = o.coat || "#2a3a60",
    trimC = o.trim || "#d9a441";
  const K = new Kid({
    near: 1,
    a: 0.5,
    b: 0.56,
    c: 0.51,
    chub: 0.02,
    eu: 0.29,
    ev: 0.07,
    er: 0.125,
    nv: -0.17,
    nr: 0.085,
    ns: [0.9, 1.05, 1.15],
    earR: 0.13,
    mw: 0.22,
    mv: -0.5,
    bu0: 0.12,
    bu1: 0.46,
    bv: 0.4,
    bk: 1.25,
    hs: 1.12,
    al: 0.72,
    ar: 0.115,
    shX: 0.27,
    shY: -0.19,
    collar: 0.18,
    skin: "#eeb08a",
    pink: "#dd6a4c",
    hair: "#b5552a",
    hairSheen: "#ffa050",
    iris: ["#15301c", "#5c8a4a"],
    sweater: coat,
    sleeve: coat,
    trim: trimC,
    cuff: trimC,
    glove: std(o.gloveCol || "#f3efe6", { roughness: 0.95 }),
    stripes: null,
    profile: [
      [0.16, 0.02],
      [0.23, -0.03],
      [0.33, -0.11],
      [0.38, -0.28],
      [0.39, -0.7],
      [0.44, -1.1],
      [0.49, -1.42],
      [0.46, -1.47],
      [0, -1.4],
    ],
    style(K) {
      baseHair(K, (az) => {
        const a = Math.abs(az);
        return a < 1.1 ? 0.7 : lerp(0.7, -0.35, ss(1.1, 1.6, a));
      });
      for (let i = 0; i < 17; i++) {
        const a = lerp(-1.55, 1.55, i / 16);
        K.lock(
          [Math.sin(a) * 0.95, -0.18 - 0.3 * Math.cos(a), Math.cos(a)],
          [Math.sin(a) * 0.7, -1.05 - 0.1 * Math.cos(a), Math.cos(a) * 0.75],
          0.11,
          {
            k0: 1.0,
            k1: 1.12,
            arch: 0.09,
            flat: 0.85,
            flick: [0, -0.05, 0.06],
          },
        );
      }
      if (o.cap === null) {
        baseHair(K, (az) => {
          const a = Math.abs(az);
          return a < 1.1 ? 0.55 : lerp(0.55, -0.35, ss(1.1, 1.6, a));
        });
        for (let i = 0; i < 9; i++) {
          const a = lerp(-1.2, 1.2, i / 8);
          K.lock(
            [Math.sin(a) * 0.3 + 0.2, 1, 0.1],
            [Math.sin(a) * 0.95, 0.45 + 0.06 * (i % 2), Math.cos(a) * 0.9],
            0.12,
            { k0: 1.05, k1: 1.13, arch: 0.11, flat: 0.9 },
          );
        }
        return;
      }
      const n = std(o.cap || "#22304f", { roughness: 0.85 });
      const c = add(
        K.hair,
        new THREE.CylinderGeometry(0.62, 0.54, 0.26, 48),
        n,
        [0, 0.5, -0.03],
        [-0.06, 0, 0],
      );
      add(
        K.hair,
        new THREE.CylinderGeometry(0.545, 0.55, 0.13, 48),
        std("#d9a441", { roughness: 0.6 }),
        [0, 0.36, -0.02],
        [-0.04, 0, 0],
      );
      const v = add(
        K.hair,
        new THREE.CylinderGeometry(0.5, 0.5, 0.035, 40, 1, false, -1.25, 2.5),
        std("#131722", { roughness: 0.2, clearcoat: 1 }),
        [0, 0.29, 0.16],
        [0.2, 0, 0],
      );
      v.scale.set(1.05, 1, 1.05);
      add(
        K.hair,
        new THREE.SphereGeometry(0.07, 20, 14),
        brass,
        [0, 0.47, 0.56],
      ).scale.z = 0.4;
    },
    ...(o.rig || {}),
  });
  K.legs = new Legs(K, {
    hipY: -1.02,
    leg: 0.9,
    col: "#22304f",
    boot: "#1c1a1e",
    w: 0.95,
    ...(o.legs || {}),
  });
  buttons(
    K,
    brass,
    [
      [-0.3, 0.33],
      [-0.55, 0.34],
      [-0.8, 0.355],
    ],
    0,
    0.1,
  );
  buttons(
    K,
    brass,
    [
      [-0.3, 0.33],
      [-0.55, 0.34],
      [-0.8, 0.355],
    ],
    0,
    -0.1,
  );
  return K;
}
export { Legs, buttons, wrapScarf, wool, brass };
