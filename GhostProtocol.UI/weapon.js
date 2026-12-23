import * as T from './vendor/three.module.js';
import { part, group, batch, paint, random, surface, cube, ball, tube } from './world.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);
// Eased 0 to 1 ramp between two times.
const seg = (t, a, b) => smooth(clamp01((t - a) / (b - a)));
const mix = (a, b, t) => a + (b - a) * t;
const ALONG_Z = Math.PI / 2;

// Interpolate a hand path through [time, x, y, z] keys.
function path(keys, t) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const a = keys[i - 1],
        b = keys[i],
        k = smooth((t - a[0]) / (b[0] - a[0]));
      return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
    }
  }
  return keys.at(-1).slice(1);
}

const BRASS = 0xd9a64a,
  BRASS_RIM = 0xa8742f,
  PRIMER = 0xcfc8b4;

// A box magazine with an open back: rows of cartridge heads face the shooter.
function magazine(parent, { x, y, z, w, l, h, count, pitch, radius, zig }) {
  const mag = group(parent, x, y, z);
  const frame = 0x252a2c;
  for (const s of [-1, 1]) {
    part(mag, (s * w) / 2, -h / 2, 0, 0.004, h, l, frame);
    part(mag, (s * w) / 2, -h / 2, l / 2, 0.009, h, 0.008, 0x3d4446);
  }
  part(mag, 0, -h / 2, -l / 2 + 0.002, w, h, 0.004, frame);
  part(mag, 0, -h - 0.004, 0, w + 0.01, 0.009, l + 0.01, 0x14181a);
  part(mag, 0, -0.002, 0, w, 0.004, l, 0x3d4446);
  const rounds = [];
  for (let i = 0; i < count; i++) {
    const round = group(mag, (i % 2 ? 1 : -1) * zig, -h + 0.012 + i * pitch, 0);
    const d = radius * 2;
    part(round, 0, 0, 0, d, l * 0.82, d, BRASS, tube, ALONG_Z);
    part(round, 0, 0, l / 2 - 0.004, d * 1.15, 0.0045, d * 1.15, BRASS_RIM, tube, ALONG_Z);
    part(round, 0, 0, l / 2 - 0.0008, d * 0.46, 0.003, d * 0.46, PRIMER, tube, ALONG_Z);
    rounds.push(round);
  }
  const follower = part(mag, 0, 0, 0, w - 0.006, 0.005, l - 0.014, 0x1b2022);
  mag.show = (n) => {
    rounds.forEach((r, i) => (r.visible = i < n));
    follower.position.y = -h + 0.006 + Math.min(n, count) * pitch;
  };
  return mag;
}

export function weapon() {
  const root = new T.Group(),
    rifle = group(root),
    pistol = group(root);
  const steel = 0x282c2a,
    wood = 0x74412a,
    gunmetal = 0x494e50,
    black = 0x14181a,
    edge = 0x88887a;
  const barrel = (x, y, z, r, l, color) => part(rifle, x, y, z, r, l, r, color, tube, ALONG_Z);
  const walnut = paint(wood);
  walnut.map = surface(random(94));
  walnut.map.repeat.set(0.45, 5);

  // Rifle: stock, action, optic and bolt.
  part(rifle, 0, -0.067, -0.49, 0.102, 0.125, 0.74, wood);
  part(rifle, 0, -0.055, -0.12, 0.13, 0.18, 0.38, wood, ball, -0.25);
  barrel(0, 0, -0.58, 0.066, 0.73, steel);
  barrel(0, 0, -0.97, 0.041, 0.52, steel);
  for (const z of [-0.67, -0.42]) {
    part(rifle, 0, 0.045, z, 0.058, 0.09, 0.05, steel);
    barrel(0, 0.105, z, 0.114, 0.039, 0x171b18);
  }
  barrel(0, 0.105, -0.54, 0.089, 0.49, steel);
  barrel(0, 0.105, -0.78, 0.143, 0.151, 0x181e1b);
  barrel(0, 0.105, -0.31, 0.129, 0.115, 0x242725);
  barrel(0, 0.105, -0.252, 0.105, 0.006, 0x17292d);
  barrel(0, 0.105, -0.247, 0.08, 0.005, 0x374c47);
  for (let j = 0; j < 6; j++) barrel(0, 0.105, -0.28 - j * 0.011, 0.133, 0.004, 0x101210);
  part(rifle, 0, 0.165, -0.54, 0.059, 0.058, 0.059, steel, tube);
  part(rifle, 0.061, 0.105, -0.54, 0.061, 0.058, 0.061, steel, tube, 0, 0, Math.PI / 2);
  barrel(0, 0, -0.285, 0.069, 0.122, gunmetal);
  for (const z of [-0.233, -0.311, -0.339, -0.36]) barrel(0, 0, z, 0.071, 0.004, edge);
  for (let i = 0; i < 11; i++)
    part(
      rifle,
      0,
      -0.022,
      -0.7 - i * 0.019,
      0.111,
      0.119,
      0.012,
      i % 3 === 0 ? 0x515037 : 0x686346,
      cube,
      i * 0.01,
      0,
      i * 0.14
    );
  // Magazine well and trigger guard.
  part(rifle, 0, -0.131, -0.56, 0.062, 0.006, 0.108, steel);
  part(rifle, 0, -0.118, -0.22, 0.012, 0.045, 0.014, steel);
  part(rifle, 0, -0.14, -0.27, 0.012, 0.008, 0.11, steel);
  part(rifle, 0, -0.129, -0.325, 0.012, 0.03, 0.014, steel);
  const rmag = magazine(rifle, {
    x: 0,
    y: -0.105,
    z: -0.56,
    w: 0.054,
    l: 0.092,
    h: 0.15,
    count: 5,
    pitch: 0.0245,
    radius: 0.0112,
    zig: 0.009
  });
  const bolt = group(rifle, 0, 0, -0.35);
  part(bolt, 0, 0, 0, 0.03, 0.12, 0.03, 0x7d7b6d, tube, ALONG_Z);
  const handle = group(bolt, 0.03, 0, 0);
  part(handle, 0.045, 0, 0, 0.09, 0.014, 0.014, 0x8d8a78);
  part(handle, 0.095, 0, 0, 0.042, 0.042, 0.042, steel, ball);

  // The forearm runs from the hand to an elbow offset, so each arm can sweep in its own direction.
  const arm = (g, s, x, y, z, elbow = [s * 0.13, -0.2, 0.5]) => {
    const dir = new T.Vector3(...elbow),
      length = dir.length();
    const sleeve = part(
      g,
      x + elbow[0] * 0.55,
      y + elbow[1] * 0.55 - 0.03,
      z + elbow[2] * 0.55,
      0.16,
      0.175,
      length * 1.2,
      0x505538,
      ball
    );
    sleeve.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir.normalize());
    part(g, x, y, z, 0.135, 0.16, 0.2, 0x2d3026, ball);
    const fibres = [],
      rand = random(32);
    for (let i = 0; i < 120; i++) {
      const k = rand(),
        a = rand() * 6.28;
      fibres.push([
        x + elbow[0] * k + 0.068 * Math.sin(a),
        y + elbow[1] * k + 0.078 * Math.cos(a),
        z + elbow[2] * k,
        0.037,
        0.074,
        0.032,
        i % 2 ? 0x474c30 : 0x686444,
        rand(),
        rand(),
        rand()
      ]);
    }
    batch(g, cube, paint(0xffffff), fibres);
  };
  const lhand = group(rifle);
  arm(lhand, -1, -0.091, -0.13, -0.685, [-0.14, -0.4, 0.34]);
  const wound = part(rifle, -0.154, -0.145, -0.52, 0.071, 0.036, 0.1, 0x762d21, ball);
  const grip = group(rifle);
  arm(grip, 1, 0.035, -0.13, -0.26);

  // Pistol: slide, open-backed grip and a magazine that shows its cartridges.
  const slide = group(pistol);
  part(slide, 0, 0.012, -0.493, 0.079, 0.052, 0.287, gunmetal);
  part(slide, 0, 0.04, -0.493, 0.061, 0.011, 0.283, steel);
  part(slide, 0, 0.012, -0.347, 0.055, 0.042, 0.008, black);
  part(slide, 0, 0.012, -0.342, 0.025, 0.005, 0.004, edge);
  part(slide, 0, 0.044, -0.51, 0.047, 0.005, 0.067, 0x878575);
  part(slide, 0, 0.055, -0.61, 0.011, 0.021, 0.017, black);
  part(slide, 0, 0.059, -0.601, 0.007, 0.007, 0.002, 0xff7949);
  for (const s of [-1, 1]) {
    part(slide, 0.022 * s, 0.055, -0.379, 0.02, 0.021, 0.029, black);
    part(slide, 0.02 * s, 0.057, -0.363, 0.007, 0.007, 0.003, 0xe3eac0);
    for (let j = 0; j < 12; j++) {
      const z = -0.366 - (j > 6 ? 0.131 : 0) - j * 0.01;
      part(slide, 0.04 * s, 0.012, z, 0.004, 0.046, 0.005, black, cube, -0.22);
    }
  }
  part(pistol, 0, -0.031, -0.492, 0.077, 0.033, 0.274, 0x4e5141);
  part(pistol, 0, -0.077, -0.522, 0.021, 0.071, 0.013, black, cube, -0.3);
  part(pistol, 0, -0.105, -0.489, 0.021, 0.012, 0.094, black);
  part(pistol, 0, -0.068, -0.48, 0.012, 0.052, 0.013, gunmetal, cube, 0.18);
  part(pistol, -0.042, -0.03, -0.435, 0.01, 0.014, 0.068, black);
  part(pistol, -0.043, -0.052, -0.444, 0.011, 0.016, 0.016, edge, tube, 0, 0, Math.PI / 2);
  for (let j = 0; j < 5; j++) part(pistol, 0, -0.05, -0.559 - j * 0.014, 0.069, 0.01, 0.009, black);
  const pgrip = group(pistol, 0, -0.045, -0.405);
  pgrip.rotation.x = -0.15;
  for (const s of [-1, 1]) part(pgrip, s * 0.035, -0.07, 0, 0.012, 0.15, 0.098, 0x353a30);
  part(pgrip, 0, -0.07, -0.046, 0.058, 0.15, 0.012, 0x353a30);
  part(pgrip, 0, -0.01, 0.046, 0.058, 0.07, 0.012, 0x353a30);
  part(pgrip, 0, -0.155, 0, 0.086, 0.014, 0.108, black);
  const pmag = magazine(pgrip, {
    x: 0,
    y: -0.012,
    z: 0,
    w: 0.052,
    l: 0.07,
    h: 0.13,
    count: 10,
    pitch: 0.0108,
    radius: 0.0049,
    zig: 0.0036
  });
  const rhandP = group(pistol);
  arm(rhandP, 1, 0.062, -0.1, -0.425);
  for (let i = 0; i < 3; i++)
    part(rhandP, -0.021, -0.082 - i * 0.027, -0.452, 0.094, 0.039, 0.067, 0x444534, ball);
  const lhandP = group(pistol);
  arm(lhandP, -1, -0.04, -0.17, -0.395, [-0.22, -0.3, 0.28]);
  lhandP.visible = false;

  // Spent case flung from the ejection port when the bolt is drawn back.
  const brass = part(root, 0, 0, 0, 0.012, 0.05, 0.012, BRASS, tube);
  brass.visible = false;
  const flight = { age: 9, v: new T.Vector3(), spin: new T.Vector3() };
  let lastCycle = 1;

  const reloadPose = { position: [-0.08, -0.05, 0], rotation: [0.55, 0.1, -0.4] };
  root.reloadPose = reloadPose;
  const still = { position: new T.Vector3(), rotation: new T.Euler() };
  const reachM = [0.091, -0.06, 0.125];
  const offsetM = (dx, dy, dz) => [reachM[0] + dx, reachM[1] + dy, reachM[2] + dz];
  const handKeys = [
    [0, 0, 0, 0],
    [0.16, ...reachM],
    [0.27, ...offsetM(0, -0.2, 0)],
    [0.37, ...offsetM(-0.3, -0.22, 0.04)],
    [0.45, ...offsetM(-0.3, -0.24, 0.04)],
    [0.55, ...offsetM(-0.12, -0.24, 0.02)],
    [0.64, ...offsetM(0, -0.07, 0)],
    [0.72, ...reachM],
    [0.82, 0, 0, 0],
    [1, 0, 0, 0]
  ];
  const pistolKeys = [
    [0.3, 0, -0.26, 0],
    [0.37, -0.14, -0.5, 0],
    [0.52, -0.03, -0.2, 0],
    [0.62, 0, 0, 0]
  ];

  // s: swap, ads, walk, bob, kick, prone, sprint, wounded, pistol, rifle, sidearm,
  //    reload (0 to 1 while reloading, else 0), cycle (0 to 1 during the bolt, else 1), dt
  root.update = (s) => {
    const shoulder = s.ads * (1 - s.swap);
    const sp = s.sprint * (1 - shoulder);
    const rl = s.pistol ? 0 : s.reload;
    const pl = s.pistol ? s.reload : 0;
    wound.visible = s.wounded;

    // Rifle reload: roll the magazine well toward the shooter, swap magazines, bring it back down.
    const lift = rl > 0 ? seg(rl, 0, 0.16) * (1 - seg(rl, 0.8, 0.99)) : 0;
    // With the pistol out the left hand keeps the rifle low on the left; it lets go to seat a pistol magazine.
    const freed = pl > 0 ? seg(pl, 0.26, 0.36) * (1 - seg(pl, 0.8, 0.92)) : 0;
    const rsp = sp * (1 - s.swap);
    const swing = s.walk;
    const [rpx, rpy, rpz] = reloadPose.position,
      [rrx, rry, rrz] = reloadPose.rotation;
    rifle.position.set(
      0.213 * (1 - shoulder) - 0.46 * s.swap + rpx * lift - 0.04 * rsp,
      -0.174 + 0.015 * shoulder - 0.08 * s.swap - 0.06 * freed - 0.02 * s.prone + rpy * lift - 0.075 * rsp,
      -0.185 + 0.19 * shoulder + 0.06 * s.swap + rpz * lift + 0.01 * rsp
    );
    rifle.rotation.set(
      0.13 * s.kick - 0.3 * s.swap - 0.1 * freed + rrx * lift + 0.32 * rsp,
      0.095 * (1 - shoulder) - 0.04 * s.swap + rry * lift + 0.55 * rsp,
      0.55 * s.swap + rrz * lift + (-0.14 + 0.05 * swing) * rsp
    );
    lhand.visible = freed < 0.5;
    still.position.copy(rifle.position);
    still.rotation.copy(rifle.rotation);
    still.rotation.x -= 0.13 * s.kick;
    const hand = rl > 0 ? path(handKeys, rl) : [0, 0, 0];
    lhand.position.set(...hand);
    // The hand cups the front of the magazine so its cartridge heads face the shooter.
    const grab = rl > 0 ? seg(rl, 0.14, 0.26) * (1 - seg(rl, 0.6, 0.72)) : 0;
    const carried = rl > 0.14 && rl < 0.72;
    rmag.position.set(
      carried ? hand[0] - reachM[0] : 0,
      -0.105 - 0.04 * grab + (carried ? hand[1] - reachM[1] : 0),
      -0.56 + 0.11 * grab + (carried ? hand[2] - reachM[2] : 0)
    );
    rmag.show(rl > 0 && rl >= 0.4 ? 5 : s.rifle);
    rmag.visible = !(rl > 0.36 && rl < 0.41);

    // Bolt work after a shot: hand to the handle, lift, draw back, push, lock, return.
    const c = s.pistol ? 1 : s.cycle;
    const turn = c < 1 ? seg(c, 0.2, 0.32) * (1 - seg(c, 0.66, 0.78)) : 0;
    const pull = c < 1 ? 0.085 * seg(c, 0.32, 0.5) * (1 - seg(c, 0.5, 0.66)) : 0;
    const angle = -0.25 + turn;
    handle.rotation.z = angle;
    bolt.position.z = -0.35 + pull + s.kick * 0.012;
    const reachTo = c < 1 ? seg(c, 0.08, 0.2) * (1 - seg(c, 0.78, 0.92)) : 0;
    grip.position.set(
      reachTo * (0.03 + 0.095 * Math.cos(angle) - 0.035),
      reachTo * (0.095 * Math.sin(angle) + 0.13),
      reachTo * (0.26 - 0.35 + pull)
    );
    if (c < 1 && lastCycle < 0.34 && c >= 0.34) {
      brass.position.set(rifle.position.x + 0.07, rifle.position.y + 0.03, rifle.position.z - 0.29);
      flight.age = 0;
      flight.v.set(0.85 + Math.random() * 0.4, 1.2 + Math.random() * 0.5, 0.2 + Math.random() * 0.25);
      flight.spin.set(9 + Math.random() * 6, 2, 7);
    }
    lastCycle = c;
    flight.age += s.dt;
    brass.visible = flight.age < 1;
    if (brass.visible) {
      flight.v.y -= 9.8 * s.dt;
      brass.position.addScaledVector(flight.v, s.dt);
      brass.rotation.x += flight.spin.x * s.dt;
      brass.rotation.z += flight.spin.z * s.dt;
    }
    grip.visible = s.swap < 0.25;

    // Pistol: drop the magazine, seat a fresh one with the left hand.
    const liftP = pl > 0 ? seg(pl, 0, 0.14) * (1 - seg(pl, 0.82, 0.98)) : 0;
    pistol.position.set(
      0.21 * (1 - s.ads) - 0.03 * liftP,
      -0.6 + s.swap * 0.49 + s.ads * 0.05 + 0.04 * liftP - 0.06 * sp,
      -0.185
    );
    pistol.rotation.set(
      0.16 * s.kick + 0.28 * liftP - 0.32 * sp,
      0.1 * (1 - s.ads) + 0.4 * sp,
      -0.1 * (1 - s.ads) - 0.62 * liftP + 0.12 * sp
    );
    let d = [0, 0, 0];
    if (pl > 0) {
      if (pl < 0.3) d = [0, -0.26 * seg(pl, 0.14, 0.3), 0];
      else if (pl < 0.62) d = path(pistolKeys, pl);
    }
    pmag.position.set(d[0], -0.012 + d[1], d[2]);
    pmag.visible = !(pl > 0.3 && pl < 0.36);
    pmag.show(pl > 0.3 ? 10 : s.sidearm);
    lhandP.visible = pl > 0.34 && pl < 0.8;
    const away = pl > 0.62 ? seg(pl, 0.62, 0.76) : 0;
    lhandP.position.set(d[0] - 0.1 * away, d[1] - 0.45 * away, d[2]);
    slide.position.z = (s.sidearm === 0 && !(pl > 0.78) ? 1 : s.kick ** 4) * 0.044;
    pistol.visible = s.swap > 0.01;

    const amplify = 1 + 1.8 * sp + 1.5 * s.ads;
    root.position.set(s.walk * 0.009 * amplify, s.bob * 0.011 * amplify, s.kick * 0.04);
  };
  // Where the optic sits now, and where it would sit without recoil or the carry sway.
  const SIGHT = new T.Vector3(0, 0.105, -0.54);
  root.sight = (actual, rest) => {
    root.updateMatrixWorld(true);
    rifle.localToWorld(actual.copy(SIGHT));
    rest.copy(SIGHT).applyEuler(still.rotation).add(still.position);
  };
  return root;
}
