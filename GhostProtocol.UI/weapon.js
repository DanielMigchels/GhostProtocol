import * as T from './vendor/three.module.js';
import { clamp, random } from './world.js';
import {
  rifle,
  pistol,
  RIFLE,
  PISTOL,
  mat,
  piece,
  model,
  jute,
  tufts,
  rounded,
  tubeAlong,
  lathe
} from './gear.js';

const V = T.Vector3;
const up = new V(0, 1, 0);
const direction = new V();
const mix = T.MathUtils.lerp;
function ramp(t, start, end) {
  const k = clamp((t - start) / (end - start), 0, 1);
  return k * k * (3 - 2 * k);
}

export function between(mesh, from, to) {
  direction.subVectors(to, from);
  mesh.position.copy(from);
  mesh.scale.y = direction.length();
  mesh.quaternion.setFromUnitVectors(up, direction.normalize());
}

// A sleeve or trouser leg runs along local Y from the proximal joint to the distal joint.
export function limb(kind) {
  return model(kind, (g) => {
    const [base, end] = {
      thigh: [0.102, 0.078],
      calf: [0.078, 0.059],
      upper: [0.083, 0.067],
      sleeve: [0.068, 0.045]
    }[kind];
    const rings = [
      [0, -0.15],
      [base * 0.8, -0.08],
      [base, 0.06]
    ];
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      rings.push([mix(base, end, t) * (i % 2 ? 1.035 : 0.96), t]);
    }
    rings.push([end, 0.98], [end * 0.82, 1.05], [0, 1.09]);
    piece(g, lathe(rings, 12, 'y'), 'camo');
    if (kind === 'sleeve' || kind === 'calf')
      piece(g, new T.CylinderGeometry(end, end * 1.16, 0.12, 12), 'webbing', 0, 0.94);
    if (kind === 'sleeve' || kind === 'upper') {
      const rand = random(kind.length);
      const roots = Array.from({ length: 23 }, () => {
        const a = rand() * 6.28,
          t = 0.05 + rand() * 0.65,
          r = mix(base, end, t) * 0.94;
        return [Math.cos(a) * r, t, Math.sin(a) * r, Math.cos(a), 0.25, Math.sin(a)];
      });
      piece(g, jute(tufts(roots, rand, { count: 2, length: 0.056, width: 0.018, spread: 0 })), 'jute');
    }
  });
}

// The local origin is the centre of the object being gripped, not the wrist.
export function glove(side) {
  const hand = model(`glove${side}`, (g) => {
    piece(g, rounded(0.038, 0.079, 0.072, 0.014), 'glove', side * 0.038, -0.005, 0.005);
    piece(g, rounded(0.014, 0.052, 0.044, 0.005), 'webbing', side * 0.055, 0, 0.003);
    const heel = piece(g, new T.SphereGeometry(1, 14, 10), 'glove', side * 0.027, -0.012, 0.031);
    heel.scale.set(0.033, 0.042, 0.034);
    heel.rotation.z = side * 0.42;
    for (let i = 0; i < 4; i++) {
      const y = 0.024 - i * 0.018,
        z = i === 3 ? -0.024 : side === 1 && i === 0 ? -0.041 : -0.031;
      piece(
        g,
        tubeAlong(
          [
            [side * 0.039, y, 0],
            [side * 0.035, y, z],
            [side * 0.015, y, z - 0.009],
            [-side * 0.013, y, z - 0.007],
            [-side * 0.027, y, z + 0.005],
            [-side * 0.028, y, z + 0.017]
          ],
          0.009,
          8,
          7
        ),
        'glove'
      );
      piece(g, new T.SphereGeometry(0.009, 7, 5), 'glove', -side * 0.028, y, z + 0.017);
      piece(g, rounded(0.012, 0.013, 0.016, 0.004, 1), 'boot', side * 0.043, y, z + 0.007);
    }
  });
  const thumb = model(`thumb${side}`, (g) => {
    piece(
      g,
      tubeAlong(
        [
          [0, 0, 0],
          [-side * 0.025, 0.024, 0],
          [-side * 0.054, 0.038, -0.009],
          [-side * 0.064, 0.04, -0.021]
        ],
        0.0105,
        12,
        10
      ),
      'glove'
    );
    piece(g, new T.SphereGeometry(0.0105, 10, 6), 'glove', -side * 0.064, 0.04, -0.021);
  });
  thumb.position.set(side * 0.04, -0.009, 0.044);
  hand.add(thumb);
  hand.thumb = thumb;
  hand.wristOffset = (out) => out.set(side * 0.038, -0.022, 0.051).applyQuaternion(hand.quaternion);
  return hand;
}

const offset = new V(),
  grip = new V(),
  support = new V();
const rest = new V(...RIFLE.forend),
  right = new V(...RIFLE.grip);

// Both views use the same grip points, bolt travel, and magazine path in weapon space.
export function kit(parent, detail) {
  const long = rifle(detail),
    short = pistol(detail);
  const left = glove(-1),
    hand = glove(1);
  parent.add(long.root, short.root, left, hand);
  function hold(target, gun, position) {
    target.quaternion.copy(gun.quaternion);
    target.position.copy(position).applyQuaternion(gun.quaternion).add(gun.position);
  }
  function animate(c, reload, sidearm, swap) {
    const turn = ramp(c, 0.2, 0.32) * (1 - ramp(c, 0.66, 0.78));
    const pull = RIFLE.throw * ramp(c, 0.32, 0.5) * (1 - ramp(c, 0.5, 0.66));
    const angle = mix(RIFLE.handleRest, RIFLE.handleOpen, turn);
    long.handle.rotation.z = angle;
    long.bolt.position.z = pull;
    const reach = ramp(c, 0.07, 0.2) * (1 - ramp(c, 0.78, 0.92));
    grip.set(0.059 * Math.cos(angle) - 0.009, 0.059 * Math.sin(angle), 0.124 + pull).lerp(right, 1 - reach);
    hold(hand, long.root, grip);
    // Rest along the solid stock, then curl the thumb around the bolt or the narrower pistol grip.
    hand.thumb.rotation.y = -1.27 * (1 - reach) * (1 - swap);
    hand.rotateX(mix(-0.31, -0.22, reach));
    if (swap > 0) {
      grip
        .set(...PISTOL.grip)
        .applyQuaternion(short.root.quaternion)
        .add(short.root.position);
      hand.position.lerp(grip, swap);
      hand.quaternion.slerp(short.root.quaternion, swap);
    }
    const t = reload;
    const draw = ramp(t, 0.17, 0.32) * (1 - ramp(t, 0.52, 0.73));
    const away = ramp(t, 0.29, 0.4) * (1 - ramp(t, 0.44, 0.58));
    const gun = sidearm ? short : long;
    const mag = gun.mag;
    long.mag.position.set(...RIFLE.magazine);
    short.mag.position.set(...PISTOL.magazine);
    long.mag.visible = short.mag.visible = true;
    offset.set(-0.17 * away, -0.17 * draw - 0.19 * away, sidearm ? draw * 0.035 : 0);
    mag.position.add(offset);
    mag.visible = t < 0.375 || t > 0.445;
    support.set(...RIFLE.forend);
    if (sidearm && !detail) support.set(-0.03, -0.085, 0.018);
    const grab = ramp(t, 0, 0.17) * (1 - ramp(t, 0.73, 0.91));
    offset.copy(mag.position);
    offset.y -= sidearm ? 0.108 : 0.094;
    offset.z += sidearm ? 0.016 : -0.009;
    if (sidearm && detail) {
      hold(left, long.root, rest);
      offset.applyQuaternion(short.root.quaternion).add(short.root.position);
      left.position.lerp(offset, grab);
      left.quaternion.slerp(short.root.quaternion, grab);
    } else {
      support.lerp(offset, grab);
      hold(left, gun.root, support);
    }
    left.rotateZ((sidearm && !detail ? 0.45 : 1.25) * (1 - grab));
  }
  return { long, short, left, hand, animate };
}

export function weapon() {
  const root = new T.Group();
  const { long, short, left, hand, animate } = kit(root, 1);
  const rifle = long.root,
    pistol = short.root;
  const sleeves = [limb('sleeve'), limb('sleeve')];
  root.add(...sleeves);
  const fabric = sleeves[0].children.find((part) => part.material === mat('camo'));
  const clean = mat('camo'),
    stained = mat('wound');
  const brass = piece(root, new T.CylinderGeometry(0.005, 0.006, 0.051, 12), 'brass');
  const velocity = new V(),
    elbow = new V(),
    wrist = new V(),
    still = new V();
  let age = 2,
    previous = 1;
  root.update = (s) => {
    const swap = s.swap,
      ads = s.ads * (1 - swap),
      t = s.reload;
    const lift = ramp(t, 0, 0.16) * (1 - ramp(t, 0.79, 1));
    const load = s.pistol ? 0 : lift,
      reloadP = s.pistol ? lift : 0;
    const sprint = s.sprint * (1 - s.ads) * (1 - lift);
    const run = sprint * (1 - swap);
    const c = s.pistol ? 1 : s.cycle,
      kick = s.pistol ? 0 : s.kick;
    const work = ramp(c, 0.07, 0.29) * (1 - ramp(c, 0.67, 0.94));
    rifle.position.set(
      0.138 * (1 - ads) - 0.328 * swap - 0.087 * load - 0.085 * run - 0.072 * work,
      -0.148 +
        0.098 * ads -
        0.084 * swap -
        0.046 * run +
        0.058 * load -
        0.013 * s.prone * (1 - ads) +
        0.013 * kick +
        0.031 * work,
      -0.438 + 0.186 * ads + 0.052 * swap - 0.04 * load + 0.024 * kick - 0.054 * work
    );
    rifle.rotation.set(
      0.111 * kick - 0.166 * swap + 0.34 * load + 0.139 * run,
      0.123 * (1 - ads) - 0.14 * swap + 0.35 * load + 0.54 * run,
      0.33 * swap - 0.57 * load + (-0.19 + 0.065 * s.walk) * run + 0.18 * work
    );
    // Let the slung rifle fall out of view while the support hand reloads the pistol.
    rifle.position.y -= reloadP * 0.9;
    pistol.visible = swap > 0.001;
    pistol.position.set(
      0.153 * (1 - s.ads) - 0.048 * reloadP,
      -0.5 + swap * 0.39 + 0.088 * s.ads + 0.036 * reloadP - 0.048 * sprint,
      -0.471 + 0.041 * reloadP
    );
    pistol.rotation.set(
      0.145 * s.kick + 0.19 * reloadP - 0.29 * sprint,
      0.09 * (1 - s.ads) + 0.38 * sprint,
      -0.055 * (1 - s.ads) - 0.46 * reloadP
    );
    short.slide.position.z =
      (s.sidearm === 0 && !(reloadP && t > 0.76) ? 1 : s.pistol ? s.kick ** 4 : 0) * 0.032;
    long.mag.show(!s.pistol && t > 0.41 ? 5 : s.rifle);
    short.mag.show(s.pistol && t > 0.41 ? 10 : s.sidearm);
    animate(c, t, s.pistol, swap);
    for (const [i, glove] of [left, hand].entries()) {
      glove.wristOffset(wrist).add(glove.position);
      elbow.set(i ? 0.31 : -0.211, -0.392, i ? -0.035 : -0.22);
      between(sleeves[i], elbow, wrist);
    }
    fabric.material = s.wounded ? stained : clean;
    if (previous < 0.36 && c >= 0.36 && c < 1) {
      brass.position.set(0.021, 0.008, 0.036).applyQuaternion(rifle.quaternion).add(rifle.position);
      velocity.set(0.88 + Math.random() * 0.28, 1.25 + Math.random() * 0.38, 0.15);
      age = 0;
    }
    previous = c;
    age += s.dt;
    brass.visible = age < 1;
    if (brass.visible) {
      velocity.y -= 9.8 * s.dt;
      brass.position.addScaledVector(velocity, s.dt);
      brass.rotation.set(12 * age, 2 * age, 7 * age);
    }
    const sway = 1 + 1.55 * sprint;
    root.position.set(s.walk * 0.008 * sway, s.bob * 0.009 * sway, 0);
    still.set(...RIFLE.sight).add(rifle.position);
    still.y -= 0.013 * kick;
  };
  root.sight = (actual, rest) => {
    actual
      .set(...RIFLE.sight)
      .applyQuaternion(rifle.quaternion)
      .add(rifle.position)
      .add(root.position);
    rest.copy(still);
  };
  return root;
}
