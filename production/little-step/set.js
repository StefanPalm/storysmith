// The bakery. Customer side +z, baker side -z, counter top y = 1.42, step top y = .50.
import {
  THREE,
  V,
  C,
  lerp,
  rad,
  rnd,
  canvasTex,
  blobs,
  clayTex,
  crustTex,
  knitTex,
  woodTex,
  scene,
  std,
  add,
  box,
  Tube,
  capR,
  curve3,
  bake,
  ss,
  clamp,
} from "../kit/kit.js";
import { point } from "../kit/stage.js";
import { brass } from "../kit/cast.js";
export const TOP = 1.42,
  G = {};
const TAU = Math.PI * 2,
  st = new THREE.Group();
scene.add(st);
const tx = (t, x, y) => {
  const q = t.clone();
  q.repeat.set(x, y);
  q.needsUpdate = true;
  return q;
};
const oakT = woodTex("#c98a4e", "#6b3417", 3),
  walT = woodTex("#8a5232", "#3a1a10", 4);
const oak = std("#fff", {
    map: oakT,
    roughness: 0.42,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
    bumpMap: clayTex,
    bumpScale: 0.4,
  }),
  walnut = std("#fff", {
    map: walT,
    roughness: 0.55,
    bumpMap: clayTex,
    bumpScale: 0.6,
  });
const plaster = std("#f1cf9f", {
    roughness: 0.95,
    bumpMap: tx(clayTex, 3, 2),
    bumpScale: 1.6,
  }),
  teal = std("#1f6467", {
    roughness: 0.5,
    clearcoat: 0.15,
    bumpMap: tx(clayTex, 2, 2),
    bumpScale: 0.8,
  }),
  tealD = std("#174b50", { roughness: 0.55 }),
  cream = std("#f7e8cc", { roughness: 0.35, clearcoat: 0.5 }),
  creamIn = std("#f3e6cb", { roughness: 0.8, side: THREE.DoubleSide }),
  iron = std("#2b2326", { roughness: 0.55, metalness: 0.4 }),
  copper = std("#c86f3f", { metalness: 0.75, roughness: 0.28 });
const cyl = (p, r0, r1, h, m, pos, rot, n = 40) =>
  add(p, new THREE.CylinderGeometry(r1, r0, h, n), m, pos, rot);
const ball = (p, m, pos, s, n = 24) => {
  const b = add(p, new THREE.SphereGeometry(1, n, Math.round(n * 0.7)), m, pos);
  b.scale.set(...(Array.isArray(s) ? s : [s, s, s]));
  return b;
};
const lathe = (p, prof, m, pos, n = 48) =>
  add(
    p,
    new THREE.LatheGeometry(
      prof.map((q) => new THREE.Vector2(...q)),
      n,
    ),
    m,
    pos,
  );

// ---------- floor: worn tiles, each a hair different ----------
{
  const g = box(0.6, 0.1, 0.6, 0.014),
    cols = [
      ["#c06a42", "#b2603c", "#cc7850"],
      ["#f0d3a4", "#ead0a6", "#f5dcb4"],
    ].map((L) =>
      L.map((c) =>
        std(c, {
          roughness: 0.38,
          clearcoat: 0.22,
          clearcoatRoughness: 0.5,
          bumpMap: tx(clayTex, 0.7, 0.7),
          bumpScale: 1.1,
        }),
      ),
    );
  for (let x = -9; x <= 9; x++)
    for (let z = -10; z <= 10; z++)
      add(
        st,
        g,
        cols[(x + z) & 1][Math.floor(rnd() * 3)],
        [x * 0.612, -0.05 + (rnd() - 0.5) * 0.006, z * 0.612],
        [(rnd() - 0.5) * 0.006, 0, (rnd() - 0.5) * 0.006],
      );
  add(
    st,
    new THREE.PlaneGeometry(20, 20),
    std("#8a5a3c", { roughness: 1 }),
    [0, -0.03, 0],
    [-Math.PI / 2, 0, 0],
  );
}
// ---------- walls with real holes, so the sun has to find its way in ----------
const X0 = -4.5,
  X1 = 4.5,
  Z0 = -5.0,
  Z1 = 5.0,
  CH = 4.5;
function wall(len, holes, place) {
  // length along local x, holes [x0, x1, y0, y1]
  const g = new THREE.Group();
  place(g);
  st.add(g);
  const s = new THREE.Shape();
  s.moveTo(-len / 2, 0);
  s.lineTo(len / 2, 0);
  s.lineTo(len / 2, CH);
  s.lineTo(-len / 2, CH);
  for (const [a, b, c, d] of holes) {
    const h = new THREE.Path();
    h.moveTo(a, c);
    h.lineTo(a, d);
    h.lineTo(b, d);
    h.lineTo(b, c);
    s.holes.push(h);
  }
  const e = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false });
  {
    const p = e.attributes.position,
      uv = e.attributes.uv;
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, p.getX(i) * 0.3, p.getY(i) * 0.3);
  }
  add(g, e, plaster, [0, 0, -0.22]);
  const run = (a, b) => {
    if (b - a < 0.1) return;
    add(g, box(b - a, 0.98, 0.06, 0.01), teal, [(a + b) / 2, 0.49, 0.03]);
    add(g, box(b - a, 0.07, 0.12, 0.02), oak, [(a + b) / 2, 1.0, 0.05]);
    add(g, box(b - a, 0.16, 0.1, 0.02), tealD, [(a + b) / 2, 0.08, 0.05]);
    for (let x = a + 0.2; x < b; x += 0.34)
      add(g, box(0.028, 0.74, 0.02, 0.008), tealD, [x, 0.56, 0.062]);
  };
  const low = holes.filter((h) => h[2] < 0.5).sort((a, b) => a[0] - b[0]);
  let c = -len / 2;
  for (const h of low) {
    run(c, h[0]);
    c = h[1];
  }
  run(c, len / 2);
  return g;
}
function win(g, [a, b, c, d], nx, ny) {
  const w = b - a,
    h = d - c,
    mx = (a + b) / 2,
    my = (c + d) / 2;
  for (let i = 0; i <= nx; i++) {
    const e = i === 0 || i === nx;
    add(g, box(e ? 0.12 : 0.05, h, e ? 0.3 : 0.08, 0.012), oak, [
      a + (w * i) / nx,
      my,
      -0.1,
    ]);
  }
  for (let i = 0; i <= ny; i++) {
    const e = i === 0 || i === ny;
    add(g, box(w + 0.1, e ? 0.12 : 0.05, e ? 0.3 : 0.08, 0.012), oak, [
      mx,
      c + (h * i) / ny,
      -0.1,
    ]);
  }
  add(g, box(w + 0.4, 0.08, 0.42, 0.02), oak, [mx, c - 0.05, 0.08]);
}
const LW = [-1.9, 1.7, 1.25, 3.7],
  FW = [-1.0, 2.8, 1.15, 3.55],
  DR = [-3.35, -1.95, 0, 3.05];
const gl = wall(10, [LW], (g) => {
  g.position.set(X0, 0, 0);
  g.rotation.y = Math.PI / 2;
});
win(gl, LW, 4, 3);
const gf = wall(9, [FW, DR], (g) => {
  g.position.set(0, 0, Z1);
  g.rotation.y = Math.PI;
});
win(gf, FW, 4, 2);
wall(10, [], (g) => {
  g.position.set(X1, 0, 0);
  g.rotation.y = -Math.PI / 2;
});
const gb = wall(9, [], (g) => {
  g.position.set(0, 0, Z0);
});
for (const [w, d, x, z] of [
  [9, 0.2, 0, Z0 + 0.08],
  [9, 0.2, 0, Z1 - 0.08],
  [0.2, 10, X0 + 0.08, 0],
  [0.2, 10, X1 - 0.08, 0],
]) {
  add(st, box(w, 0.22, d, 0.04), oak, [x, CH - 0.09, z]);
  add(st, box(w + 0.3, 0.5, d + 0.3, 0.02), plaster, [x, CH + 0.2, z]);
}
for (const x of [X0, X1])
  for (const z of [Z0, Z1])
    add(st, box(0.34, CH + 0.3, 0.34, 0.03), plaster, [x, CH / 2, z]);
add(st, box(9.4, 0.2, 10.4, 0.01), std("#e6c08e", { roughness: 1 }), [
  0,
  CH + 0.1,
  0,
]);
for (let z = -4; z <= 4; z += 2)
  add(st, box(9, 0.24, 0.22, 0.03), walnut, [0, CH - 0.1, z]);
// door: a glazed frame, a bell, a sign that turns
{
  const [a, b, , d] = DR,
    mx = (a + b) / 2,
    w = b - a;
  for (const x of [a + 0.09, b - 0.09])
    add(gf, box(0.18, d, 0.12, 0.02), teal, [x, d / 2, -0.08]);
  add(gf, box(w, 0.2, 0.12, 0.02), teal, [mx, d - 0.1, -0.08]);
  add(gf, box(w - 0.3, 1.1, 0.08, 0.02), teal, [mx, 0.56, -0.08]);
  add(gf, box(w, 0.1, 0.12, 0.02), oak, [mx, 1.13, -0.08]);
  ball(gf, brass, [b - 0.2, 1.25, 0.03], 0.06);
  const bell = (G.bell = new THREE.Group());
  gf.add(bell);
  bell.position.set(b - 0.45, d - 0.05, 0.16);
  lathe(
    bell,
    [
      [0.015, 0],
      [0.05, -0.02],
      [0.075, -0.1],
      [0.105, -0.17],
      [0.1, -0.175],
    ],
    brass,
    [0, 0, 0],
  );
  ball(bell, brass, [0, -0.18, 0], 0.025);
}
const signT = canvasTex(
  256,
  128,
  (g, w, h) => {
    g.fillStyle = "#f7ead0";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#1f6467";
    g.lineWidth = 9;
    g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = "#c8402f";
    g.font = "bold 66px Georgia";
    g.textAlign = "center";
    g.fillText("OPEN", w / 2, 86);
  },
  true,
);
// the gilded name on the glass, read backwards from in here
{
  const t = canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#fff";
    g.font = "italic bold 170px Georgia";
    g.textAlign = "center";
    g.fillText("Bakery", w / 2, 178);
  });
  add(
    gf,
    new THREE.PlaneGeometry(2.3, 0.575),
    new THREE.MeshBasicMaterial({
      color: "#7a4a1e",
      alphaMap: t,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    [0.9, 3.05, -0.12],
    null,
    false,
  ).scale.x = -1;
}
// outside: a street that is only ever out of focus
{
  const m = canvasTex(
    1024,
    512,
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, "#fbe3bd");
      q.addColorStop(0.55, "#ffeccb");
      q.addColorStop(1, "#d9b48c");
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      const L = ["#d59a6c", "#c67f5c", "#e3b98a", "#9fb3a0", "#d8a27c"];
      for (let i = 0; i < 9; i++) {
        const x = i * 120 - 30,
          hh = 190 + rnd() * 120;
        g.fillStyle = L[i % 5];
        g.fillRect(x, h - 90 - hh, 112, hh + 10);
        g.beginPath();
        g.moveTo(x - 8, h - 90 - hh);
        g.lineTo(x + 56, h - 150 - hh);
        g.lineTo(x + 120, h - 90 - hh);
        g.fill();
        g.fillStyle = "#fff3cf";
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 4; b++)
            g.fillRect(x + 16 + a * 32, h - 70 - hh + b * 50, 18, 28);
      }
      g.fillStyle = "#b98f6d";
      g.fillRect(0, h - 90, w, 90);
      g.fillStyle = "#6f8a5a";
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.arc(70 + i * 150, h - 150, 46, 0, 7);
        g.fill();
        g.fillRect(66 + i * 150, h - 130, 8, 50);
      }
    },
    true,
  );
  const mk = (p, r) => {
    const q = add(
      st,
      new THREE.PlaneGeometry(16, 8),
      new THREE.MeshBasicMaterial({ map: m }),
      p,
      r,
      false,
    );
    q.receiveShadow = false;
    return q;
  };
  G.streets = [
    mk([0, 2.6, 10], [0, Math.PI, 0]),
    mk([-9.6, 2.6, 0], [0, Math.PI / 2, 0]),
  ];
}

// ---------- the counter ----------
{
  const g = st;
  add(g, box(5.5, 0.1, 1.26, 0.035), oak, [0, TOP - 0.05, 0]);
  add(g, box(5.2, 0.66, 1.04, 0.02), teal, [0, 1.03, 0]);
  for (const s of [-1, 1]) {
    for (const x of [-2.45, 2.45])
      add(g, box(0.2, 0.74, 0.2, 0.03), walnut, [x, 0.35, s * 0.4]);
    for (let x = -2.4; x <= 2.41; x += 0.3)
      add(g, box(0.026, 0.52, 0.02, 0.008), tealD, [x, 1.03, s * 0.528]);
    for (const y of [0.735, 1.33])
      add(g, box(5.24, 0.05, 0.05, 0.012), brass, [0, y, s * 0.53]);
  }
}
// ---------- shelves, jars, bread ----------
export const SHELF = [1.55, 2.42, 3.42];
const jarCol = [
  "#3f7f86",
  "#d98f55",
  "#f3e3c5",
  "#b7543c",
  "#e2b352",
  "#6e8f74",
];
function jar(p, x, y, z, h, r, c, lab = true) {
  const m = std(c, {
    roughness: 0.28,
    clearcoat: 0.7,
    clearcoatRoughness: 0.2,
    bumpMap: clayTex,
    bumpScale: 0.3,
  });
  lathe(
    p,
    [
      [0, 0],
      [r * 0.86, 0],
      [r, 0.03],
      [r * 1.02, h * 0.5],
      [r * 0.94, h * 0.85],
      [r * 0.74, h * 0.97],
      [r * 0.74, h],
    ],
    m,
    [x, y, z],
  );
  cyl(p, r * 0.8, r * 0.8, 0.06, oak, [x, y + h + 0.02, z]);
  ball(p, brass, [x, y + h + 0.085, z], 0.038);
  if (lab)
    add(
      p,
      box(r * 1.0, h * 0.3, 0.02, 0.01),
      std("#fbf1da", { roughness: 0.8 }),
      [x, y + h * 0.45, z + r * 1.01],
    );
}
function loaf(p, x, y, z, l, r, ry = 0, c = "#c9813e") {
  const g = new THREE.Group();
  g.position.set(x, y + r * 0.8, z);
  g.rotation.y = ry;
  p.add(g);
  const m = std(c, {
    roughness: 0.75,
    bumpMap: crustTex,
    bumpScale: 3,
    sheen: 0.3,
    sheenColor: C("#ffb060"),
  });
  const b = add(g, new THREE.CapsuleGeometry(r, l, 12, 28), m, null, [
    0,
    0,
    Math.PI / 2,
  ]);
  b.scale.z = 1;
  for (let i = -1; i <= 1; i++) {
    const s = add(
      g,
      new THREE.CapsuleGeometry(r * 0.16, r * 1.0, 6, 12),
      std("#f0cd92", { roughness: 0.9, bumpMap: crustTex, bumpScale: 2 }),
      [i * l * 0.42, r * 0.9, 0],
      [Math.PI / 2, 0, 0.6],
    );
    s.scale.y = 1;
  }
}
function bun(p, x, y, z, r, c = "#c67b38") {
  const b = ball(
    p,
    std(c, {
      roughness: 0.45,
      clearcoat: 0.35,
      bumpMap: crustTex,
      bumpScale: 1.6,
    }),
    [x, y + r * 0.55, z],
    [r, r * 0.72, r],
  );
  for (let i = 0; i < 9; i++) {
    const a = rnd() * TAU,
      q = rnd() * r * 0.6;
    ball(
      p,
      std("#fff2d5", { roughness: 0.7 }),
      [
        x + Math.cos(a) * q,
        y + r * 0.55 + r * 0.7 * Math.sqrt(1 - (q / r) ** 2),
        z + Math.sin(a) * q,
      ],
      [0.016, 0.01, 0.01],
      8,
    );
  }
  return b;
}
function basket(p, x, y, z, w, d, h) {
  const m = std("#b27a44", {
    roughness: 0.9,
    bumpMap: tx(knitTex, 14, 3),
    bumpScale: 7,
  });
  const g = new THREE.CylinderGeometry(1, 0.86, h, 48, 1, true),
    b = add(p, g, m, [x, y + h / 2, z]);
  b.scale.set(w, 1, d);
  m.side = THREE.DoubleSide;
  const r = add(
    p,
    new THREE.TorusGeometry(1, 0.045 / w, 10, 60),
    m,
    [x, y + h, z],
    [Math.PI / 2, 0, 0],
  );
  r.scale.set(w, d, 1);
  cyl(p, 1, 1, 0.02, m, [x, y + 0.02, z]).scale.set(w * 0.85, 1, d * 0.85);
}
for (let i = 0; i < 3; i++) {
  const y = SHELF[i];
  add(st, box(5.6, 0.08, 0.66, 0.02), walnut, [0, y - 0.04, -4.62]);
  for (const x of [-2.3, 0, 2.3]) {
    add(st, box(0.06, 0.34, 0.06, 0.01), walnut, [x, y - 0.22, -4.86]);
    add(st, box(0.06, 0.06, 0.4, 0.01), walnut, [x, y - 0.11, -4.7]);
  }
}
{
  let k = 0;
  for (const [i, xs] of [
    [2, [-2.35, -1.8, -1.2, -0.62, -0.05, 0.5, 1.75, 2.3]],
    [1, [-2.3, -1.75, -1.2, 0.95, 1.5, 2.1]],
    [0, [1.6, 2.2]],
  ])
    for (const x of xs)
      jar(
        st,
        x,
        SHELF[i],
        -4.6,
        0.32 + 0.2 * rnd(),
        0.17 + 0.05 * rnd(),
        jarCol[k++ % 6],
      );
  G.jar = new THREE.Group();
  scene.add(G.jar);
  jar(G.jar, 0, 0, 0, 0.38, 0.19, "#e2b352", true);
  for (let i = 0; i < 3; i++)
    loaf(
      st,
      -0.55 + i * 0.5,
      SHELF[1],
      -4.6,
      0.3,
      0.15,
      1.2 + rnd() * 0.5,
      ["#c9813e", "#b56c30", "#d9954c"][i],
    );
  basket(st, -1.55, SHELF[0], -4.55, 0.62, 0.28, 0.22);
  for (let i = 0; i < 6; i++)
    loaf(
      st,
      -1.95 + i * 0.17,
      SHELF[0] + 0.2 + 0.03 * (i % 2),
      -4.56,
      0.42,
      0.085,
      1.3 + 0.3 * rnd(),
      i % 2 ? "#d49450" : "#bd7434",
    );
  basket(st, 0.35, SHELF[0], -4.55, 0.55, 0.28, 0.18);
  for (let i = 0; i < 8; i++)
    bun(
      st,
      0.02 + (i % 4) * 0.22,
      SHELF[0] + 0.17 + (i > 3 ? 0.07 : 0),
      -4.66 + (i > 3 ? 0.2 : 0),
      0.13,
      i % 3 ? "#c67b38" : "#d9954c",
    );
}
// work bench under the shelves: flour, a pin, a scale, a bowl
{
  add(st, box(5.6, 0.08, 0.9, 0.02), oak, [0, 1.02, -4.5]);
  add(st, box(5.5, 0.98, 0.78, 0.02), walnut, [0, 0.49, -4.55]);
  for (let i = 0; i < 4; i++) {
    add(st, box(1.26, 0.72, 0.03, 0.02), oak, [-2.05 + i * 1.37, 0.5, -4.15]);
    ball(st, brass, [-2.05 + i * 1.37, 0.72, -4.11], 0.035);
  }
  const pin = new THREE.Group();
  st.add(pin);
  pin.position.set(-1.7, 1.14, -4.32);
  pin.rotation.y = 0.3;
  cyl(pin, 0.08, 0.08, 0.7, oak, null, [0, 0, Math.PI / 2]);
  for (const s of [-1, 1])
    cyl(pin, 0.03, 0.035, 0.16, walnut, [s * 0.43, 0, 0], [0, 0, Math.PI / 2]);
  lathe(
    st,
    [
      [0, 0],
      [0.14, 0],
      [0.26, 0.12],
      [0.32, 0.28],
      [0.3, 0.28],
      [0.24, 0.13],
      [0, 0.03],
    ],
    cream,
    [1.0, 1.06, -4.4],
  );
  const sack = lathe(
    st,
    [
      [0, 0],
      [0.26, 0],
      [0.33, 0.12],
      [0.32, 0.38],
      [0.22, 0.56],
      [0.16, 0.6],
      [0.22, 0.7],
      [0.2, 0.7],
      [0, 0.6],
    ],
    std("#e9d8b6", {
      roughness: 1,
      bumpMap: tx(knitTex, 18, 14),
      bumpScale: 3,
    }),
    [2.3, 1.06, -4.45],
  );
  for (let i = 0; i < 24; i++)
    ball(
      st,
      std("#fffaf0", { roughness: 1 }),
      [2.0 + rnd() * 0.5, 1.062, -4.25 + rnd() * 0.2],
      [0.03 + rnd() * 0.05, 0.008, 0.03 + rnd() * 0.04],
      10,
    );
}
// copper pans on the right, a little brick oven with its fire
{
  add(st, box(0.05, 0.05, 2.2, 0.01), iron, [4.36, 3.05, -1.9]);
  for (let i = 0; i < 4; i++) {
    const z = -2.7 + i * 0.52,
      r = 0.24 - i * 0.03;
    const p = new THREE.Group();
    st.add(p);
    p.position.set(4.3, 3.0, z);
    p.rotation.y = -Math.PI / 2;
    cyl(p, 0.02, 0.02, 0.34, iron, [0, -0.17, 0]);
    const q = lathe(
      p,
      [
        [0, 0],
        [r * 0.94, 0],
        [r, 0.09],
        [r * 1.02, 0.09],
        [r * 0.97, -0.015],
        [0, -0.02],
      ],
      copper,
      [0, -0.34 - r, 0],
    );
    q.rotation.x = Math.PI / 2;
  }
  const br = canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#7b5140";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < 12; y++)
        for (let x = -1; x < 7; x++) {
          g.fillStyle = ["#b9654a", "#a8553d", "#c5745a", "#b05c44"][
            Math.floor(rnd() * 4)
          ];
          g.fillRect(x * 86 + (y % 2) * 43 + 3, y * 43 + 3, 80, 37);
        }
    },
    true,
  );
  const bm = std("#fff", {
    map: br,
    roughness: 0.95,
    bumpMap: br,
    bumpScale: 3,
  });
  const ov = new THREE.Group();
  st.add(ov);
  ov.position.set(3.95, 0, -3.55);
  ov.rotation.y = -Math.PI / 2;
  const s = new THREE.Shape();
  s.moveTo(-1.1, 0);
  s.lineTo(1.1, 0);
  s.lineTo(1.1, 1.7);
  s.absarc(0, 1.7, 1.1, 0, Math.PI);
  s.lineTo(-1.1, 0);
  const h = new THREE.Path();
  h.moveTo(-0.5, 1.05);
  h.lineTo(-0.5, 1.45);
  h.absarc(0, 1.45, 0.5, Math.PI, 0, true);
  h.lineTo(0.5, 1.05);
  s.holes.push(h);
  const e = new THREE.ExtrudeGeometry(s, {
    depth: 0.8,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    curveSegments: 32,
  });
  {
    const p = e.attributes.position,
      uv = e.attributes.uv;
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, p.getX(i) * 0.55 + p.getZ(i) * 0.55, p.getY(i) * 0.55);
  }
  add(ov, e, bm, [0, 0, -0.5]);
  add(
    ov,
    box(1.25, 0.09, 0.3, 0.02),
    std("#8d7a6c", { roughness: 0.9 }),
    [0, 1.02, 0.42],
  );
  G.fire = add(
    st,
    new THREE.SphereGeometry(0.4, 20, 14),
    new THREE.MeshBasicMaterial({ color: C("#ff8a30").multiplyScalar(1.8) }),
    [4.25, 1.2, -3.55],
    null,
    false,
  );
  G.fire.scale.set(0.3, 0.45, 0.9);
  G.fireL = point("#ff7a30", 5, [3.35, 1.4, -3.55], 7);
}
// pendant lamps
for (const x of [-1.6, 1.6]) {
  cyl(st, 0.012, 0.012, 1.25, iron, [x, CH - 0.6, -0.2]);
  lathe(
    st,
    [
      [0.05, 0.22],
      [0.1, 0.2],
      [0.34, 0.02],
      [0.36, 0],
      [0.35, 0.004],
    ],
    teal,
    [x, 3.22, -0.2],
  );
  lathe(
    st,
    [
      [0.345, 0.002],
      [0.32, 0.016],
      [0.09, 0.185],
      [0.03, 0.19],
    ],
    creamIn,
    [x, 3.22, -0.2],
  );
  const b = ball(
    st,
    new THREE.MeshBasicMaterial({ color: C("#ffdf9c").multiplyScalar(1.7) }),
    [x, 3.24, -0.2],
    0.085,
  );
  b.castShadow = false;
}
G.lamps = [-1.6, 1.6].map((x) => point("#ffb566", 3.0, [x, 3.05, -0.2], 6));
// customers' side: a chair, a crate of apples
{
  for (const [x, z, r] of [[-3.5, 3.6, 0.7]]) {
    const c = new THREE.Group();
    st.add(c);
    c.position.set(x, 0, z);
    c.rotation.y = r;
    add(c, box(0.75, 0.07, 0.7, 0.03), oak, [0, 0.72, 0]);
    for (const a of [-0.3, 0.3])
      for (const b of [-0.28, 0.28])
        add(c, box(0.07, b < 0 ? 1.6 : 0.72, 0.07, 0.02), walnut, [
          a,
          b < 0 ? 0.8 : 0.36,
          b,
        ]);
    for (const y of [1.1, 1.4])
      add(c, box(0.6, 0.12, 0.04, 0.02), oak, [0, y, -0.29]);
  }
}

// ---------- three cakes ----------
export const cakes = [-1.5, 0, 1.5].map((x, i) => {
  const p = new THREE.Group();
  scene.add(p);
  p.position.set(x, TOP, 0.05);
  const s = new THREE.Group();
  p.add(s);
  s.scale.setScalar(0.8);
  const body = ["#4a2019", "#ffe2b4", "#e79a2a"][i],
    ice = ["#5a271b", "#f58d92", "#ffd95e"][i],
    h = [0.42, 0.52, 0.36][i],
    cr = std("#fff3dc", {
      roughness: 0.38,
      clearcoat: 0.3,
      sheen: 0.3,
      bumpMap: clayTex,
      bumpScale: 0.6,
    }),
    gz = std(ice, { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }),
    sp = std(body, {
      roughness: 0.95,
      bumpMap: tx(crustTex, 3, 1),
      bumpScale: 4,
    });
  lathe(
    s,
    [
      [0, 0.02],
      [0.26, 0.02],
      [0.28, 0.0],
      [0.3, 0.02],
      [0.1, 0.06],
      [0.07, 0.13],
      [0.12, 0.19],
      [0.54, 0.205],
      [0.57, 0.225],
      [0.57, 0.24],
      [0.52, 0.232],
      [0, 0.232],
    ],
    i === 1 ? brass : cream,
    [0, 0, 0],
    64,
  );
  const y = 0.235;
  {
    const n = 32;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      ball(
        s,
        std("#fffaf0", { roughness: 0.9 }),
        [Math.cos(a) * 0.5, y, Math.sin(a) * 0.5],
        [0.045, 0.006, 0.045],
        12,
      );
    }
  }
  cyl(s, 0.44, 0.44, h, sp, [0, y + h / 2, 0], null, 64);
  for (const k of [1, 2])
    add(
      s,
      new THREE.TorusGeometry(0.438, 0.022, 12, 72),
      i === 1 ? std("#c62b37", { roughness: 0.25, clearcoat: 1 }) : cr,
      [0, y + (h * k) / 3, 0],
      [Math.PI / 2, 0, 0],
    );
  // icing: one lathe whose lower edge runs down in drips
  {
    const g = new THREE.SphereGeometry(1, 96, 30, 0, TAU, 0, Math.PI / 2),
      P = g.attributes.position;
    for (let k = 0; k < P.count; k++) {
      const X = P.getX(k),
        Y = P.getY(k),
        Z = P.getZ(k),
        a = Math.atan2(Z, X),
        rr = Math.hypot(X, Z),
        dr =
          0.05 +
          0.1 *
            Math.pow(
              0.5 + 0.5 * Math.sin(a * 11 + Math.sin(a * 3 + i) * 1.4),
              3,
            ) +
          0.05 * Math.sin(a * 5 + i * 2);
      const e = Math.pow(rr, 22);
      const R = 0.472 * Math.pow(rr, 0.7);
      P.setXYZ(
        k,
        Math.cos(a) * R * (1 + 0.012 * Math.sin(a * 11)),
        0.055 * Math.sqrt(Math.max(0, 1 - rr ** 6)) - (dr + 0.02) * e,
        Math.sin(a) * R * (1 + 0.012 * Math.sin(a * 11)),
      );
    }
    g.computeVertexNormals();
    add(s, g, gz, [0, y + h, 0]);
  }
  // piped cream, then fruit
  const T0 = y + h + 0.05,
    swirl = (X, Z, r) => {
      const pts = [],
        rs = [],
        n = 34;
      for (let k = 0; k <= n; k++) {
        const u = k / n,
          a = u * TAU * 2.4,
          q = r * (1 - u) * 0.8;
        pts.push(V(X + Math.cos(a) * q, T0 + u * r * 1.5, Z + Math.sin(a) * q));
        rs.push(r * 0.46 * (1 - u * 0.85));
      }
      new Tube(n, 10, cr, s).set(
        pts,
        capR(n, 1, 1).map((c, k) => c * rs[k]),
      );
    };
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU;
    swirl(Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.075);
  }
  if (i === 0)
    for (let k = 0; k < 10; k++) {
      const a = ((k + 0.5) / 10) * TAU;
      if (k % 2) {
        ball(
          s,
          std("#8e0f1a", { roughness: 0.08, clearcoat: 1 }),
          [Math.cos(a) * 0.22, T0 + 0.06, Math.sin(a) * 0.22],
          0.07,
        );
        new Tube(8, 6, std("#45602c"), s).set(
          curve3(
            V(Math.cos(a) * 0.22, T0 + 0.12, Math.sin(a) * 0.22),
            V(Math.cos(a) * 0.24, T0 + 0.2, Math.sin(a) * 0.22),
            V(Math.cos(a) * 0.19, T0 + 0.26, Math.sin(a) * 0.2),
            8,
          ),
          capR(8, 0.008, 0.01),
        );
      }
    }
  if (i === 1) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.3,
        r = k ? 0.17 : 0.17;
      const b = lathe(
        s,
        [
          [0, 0],
          [0.05, 0.01],
          [0.085, 0.06],
          [0.07, 0.12],
          [0.03, 0.165],
          [0, 0.175],
        ],
        std("#d6202c", {
          roughness: 0.22,
          clearcoat: 0.8,
          bumpMap: tx(crustTex, 2, 1),
          bumpScale: 2.5,
        }),
        [Math.cos(a) * r, T0, Math.sin(a) * r],
      );
      b.rotation.set(0.18 * Math.sin(a), 0, -0.18 * Math.cos(a));
      for (let q = 0; q < 5; q++) {
        const l = ball(
          s,
          std("#4f8a3a", { roughness: 0.7 }),
          [
            Math.cos(a) * r * 1.12 + Math.cos(q * 1.256) * 0.03,
            T0 + 0.172,
            Math.sin(a) * r * 1.12 + Math.sin(q * 1.256) * 0.03,
          ],
          [0.032, 0.006, 0.014],
          10,
        );
        l.rotation.y = -q * 1.256;
      }
    }
    swirl(0, 0, 0.12);
  }
  if (i === 2)
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU,
        g = new THREE.Group();
      s.add(g);
      g.position.set(Math.cos(a) * 0.2, T0 + 0.05, Math.sin(a) * 0.2);
      g.rotation.set(0.7 * Math.sin(a), 0, -0.7 * Math.cos(a));
      cyl(
        g,
        0.105,
        0.105,
        0.022,
        std("#f08a1c", { roughness: 0.35 }),
        null,
        null,
        32,
      );
      cyl(
        g,
        0.094,
        0.094,
        0.026,
        std("#ffc04d", { roughness: 0.2, clearcoat: 1 }),
        null,
        null,
        32,
      );
      for (let q = 0; q < 8; q++) {
        const w = add(g, box(0.075, 0.004, 0.008, 0.002), std("#fff0c8"), [
          Math.cos(q * 0.785) * 0.045,
          0.0135,
          Math.sin(q * 0.785) * 0.045,
        ]);
        w.rotation.y = -q * 0.785;
      }
    }
  const hold = new THREE.Group();
  p.updateMatrixWorld(true);
  bake(s, hold);
  hold.children.forEach((m) =>
    m.geometry.applyMatrix4(p.matrixWorld.clone().invert()),
  );
  p.add(hold);
  return p;
});
// ---------- the step ----------
export const step = new THREE.Group();
scene.add(step);
{
  const w = new THREE.Group();
  step.add(w);
  add(w, box(1.02, 0.09, 0.62, 0.028), oak, [0, 0.455, 0]);
  for (const s of [-1, 1]) {
    const m = add(
      w,
      box(0.09, 0.44, 0.54, 0.02),
      walnut,
      [s * 0.39, 0.215, 0],
      [0, 0, s * 0.12],
    );
    add(w, box(0.76, 0.12, 0.05, 0.012), oak, [0, 0.35, s * 0.235]);
    for (const x of [-0.26, 0.26])
      ball(w, brass, [x, 0.35, s * 0.262], 0.014, 12);
  }
  const worn = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    for (const x of [82, 172]) {
      const q = g.createRadialGradient(x, 64, 4, x, 64, 48);
      q.addColorStop(0, "rgba(255,255,255,.75)");
      q.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = "rgba(255,255,255,.35)";
      g.beginPath();
      const x = rnd() * w,
        y = rnd() * h;
      g.moveTo(x, y);
      g.lineTo(x + 14 * rnd(), y + 3);
      g.stroke();
    }
  });
  add(
    w,
    new THREE.PlaneGeometry(0.96, 0.56),
    std("#f3cf97", {
      alphaMap: worn,
      transparent: true,
      roughness: 0.8,
      depthWrite: false,
    }),
    [0, 0.5012, 0],
    [-Math.PI / 2, 0, 0],
    false,
  );
}
// ---------- the blind (front window) and dust in the light ----------
export const blind = new THREE.Group();
scene.add(blind);
{
  const c = std("#efd9ae", {
    roughness: 1,
    side: THREE.DoubleSide,
    bumpMap: tx(knitTex, 40, 30),
    bumpScale: 2,
    emissive: C("#ffcf8a"),
    emissiveIntensity: 0.16,
  });
  const w = FW[1] - FW[0];
  G.blindCloth = add(blind, new THREE.BoxGeometry(w - 0.06, 1, 0.02), c, [
    -(FW[0] + FW[1]) / 2,
    0,
    Z1 - 0.02,
  ]);
  G.blindBar = add(blind, box(w, 0.06, 0.06, 0.02), oak, [
    -(FW[0] + FW[1]) / 2,
    0,
    Z1 - 0.03,
  ]);
  add(
    blind,
    new THREE.CylinderGeometry(0.07, 0.07, w, 20),
    oak,
    [-(FW[0] + FW[1]) / 2, FW[3] + 0.02, Z1 - 0.06],
    [0, 0, Math.PI / 2],
  );
  G.cord = new Tube(12, 8, std("#c8402f"), blind);
}
export const setBlind = (u) => {
  const h = Math.max(0.04, (FW[3] - FW[2]) * (1 - u)),
    y = FW[3];
  G.blindCloth.scale.y = h;
  G.blindCloth.position.y = y - h / 2;
  G.blindBar.position.y = y - h;
  G.barY = y - h;
};
export const CORDX = -(FW[0] + FW[1]) / 2;
const dN = 160,
  dP = Array.from({ length: dN }, () => [
    rnd() * 7 - 3.5,
    0.3 + rnd() * 3.4,
    rnd() * 8 - 4,
    rnd() * 6,
  ]);
const dust = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.0055, 6, 4),
  new THREE.MeshBasicMaterial({
    color: C("#ffe9bd").multiplyScalar(1.1),
    transparent: true,
    opacity: 0.35,
  }),
  dN,
);
dust.frustumCulled = false;
scene.add(dust);
const dO = new THREE.Object3D();
export const setDust = (t) => {
  dP.forEach(([x, y, z, p], i) => {
    dO.position.set(
      x + 0.25 * Math.sin(t * 0.22 + p),
      y + 0.12 * Math.sin(t * 0.31 + p * 2),
      z + 0.2 * Math.cos(t * 0.19 + p),
    );
    dO.updateMatrix();
    dust.setMatrixAt(i, dO.matrix);
  });
  dust.instanceMatrix.needsUpdate = true;
};
{
  const hold = new THREE.Group();
  scene.add(hold);
  G.bell.removeFromParent();
  const w = new THREE.Vector3();
  gf.updateMatrixWorld(true);
  gf.localToWorld(w.copy(G.bell.position));
  G.bell.position.copy(w);
  scene.add(G.bell);
  G.fire.removeFromParent();
  scene.add(G.fire);
  bake(st, hold);
}
scene.background = C("#f6dcae");
export {
  signT,
  ball,
  cyl,
  lathe,
  oak,
  walnut,
  teal,
  cream,
  loaf,
  bun,
  basket,
  jar,
};
