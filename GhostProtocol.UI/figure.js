import * as T from './vendor/three.module.js';
import { boltCycle, clamp, ground, random } from './world.js';
import { jute, tufts, model, piece, rounded, lathe, RIFLE } from './gear.js';
import { kit, limb, between } from './weapon.js';

const V = T.Vector3;
const up = new V(),
  right = new V(),
  back = new V(),
  bend = new V();
const frame = new T.Matrix4();
const turn = new T.Quaternion();
const muzzle = new V(...RIFLE.muzzle).sub(new V(...RIFLE.butt)).normalize();
const shadowGeometry = new T.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
const shadowColor = new Float32Array(shadowGeometry.attributes.position.count * 4);
shadowColor[3] = 0.55;
shadowGeometry.setAttribute('color', new T.BufferAttribute(shadowColor, 4));
const shadowMaterial = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });

function oval(g, material, x, y, z, w, h, d) {
  const mesh = piece(g, new T.SphereGeometry(0.5, 12, 9), material, x, y, z);
  mesh.scale.set(w, h, d);
  return mesh;
}

function jacket(g) {
  const body = lathe(
    [
      [0, -0.09],
      [0.14, -0.07],
      [0.18, 0.02],
      [0.153, 0.16],
      [0.192, 0.33],
      [0.214, 0.442],
      [0.187, 0.51],
      [0.085, 0.555],
      [0, 0.56]
    ],
    18,
    'y'
  );
  body.scale(1, 1, 0.68);
  piece(g, body, 'camo');
  piece(
    g,
    lathe(
      [
        [0, 0.43],
        [0.137, 0.482],
        [0.128, 0.537],
        [0.1, 0.55],
        [0.104, 0.585],
        [0.087, 0.627],
        [0, 0.64]
      ],
      16,
      'y'
    ),
    'camo',
    0,
    0,
    -0.016
  );
  piece(g, rounded(0.32, 0.065, 0.244, 0.019), 'boot', 0, 0.094);
  piece(g, rounded(0.286, 0.346, 0.142, 0.045), 'webbing', 0, 0.291, 0.132);
  for (const s of [-1, 1]) {
    piece(g, rounded(0.062, 0.4, 0.05, 0.012), 'webbing', s * 0.115, 0.319, -0.096, -0.05, 0, -s * 0.09);
    piece(g, rounded(0.068, 0.052, 0.054, 0.007), 'boot', s * 0.118, 0.366, -0.099);
    piece(g, rounded(0.105, 0.139, 0.11, 0.021), 'webbing', s * 0.16, 0.079, 0.026);
    piece(g, rounded(0.108, 0.049, 0.116, 0.012), 'camo', s * 0.16, 0.117, 0.026);
  }
  for (let i = -1; i <= 1; i++) {
    piece(g, rounded(0.083, 0.14, 0.068, 0.014), 'webbing', i * 0.087, 0.242, -0.129);
    piece(g, rounded(0.084, 0.057, 0.076, 0.011), 'camo', i * 0.087, 0.29, -0.129);
    piece(g, rounded(0.024, 0.073, 0.008, 0.002), 'boot', i * 0.087, 0.266, -0.168);
  }
  const rand = random(51),
    roots = [];
  for (let i = 0; i < 102; i++) {
    const a = rand() * Math.PI * 2,
      x = Math.cos(a),
      z = Math.sin(a);
    roots.push([x * 0.196, 0.425 + rand() * 0.072, z * 0.124, x, 0.18, z]);
    if (z > 0) roots.push([x * 0.13, 0.21 + rand() * 0.23, 0.184, x, -0.12, z]);
  }
  piece(g, jute(tufts(roots, rand, { count: 3, length: 0.116, width: 0.026, spread: 0.005 })), 'jute');
}

function hood(g) {
  // Sculpt the bridge, eye sockets and brow into a continuous face under the brim.
  const face = lathe(
    [
      [0, -0.117],
      [0.04, -0.11],
      [0.069, -0.076],
      [0.077, -0.036],
      [0.081, -0.021],
      [0.082, -0.012],
      [0.082, 0],
      [0.083, 0.01],
      [0.083, 0.018],
      [0.084, 0.028],
      [0.084, 0.036],
      [0.083, 0.051],
      [0.077, 0.079],
      [0.052, 0.11],
      [0, 0.123]
    ],
    40,
    'y'
  );
  const p = face.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)),
      y = p.getY(i),
      z = p.getZ(i);
    if (z >= 0) continue;
    const bridge = Math.exp(-((x / 0.014) ** 2) - ((y + 0.012) / 0.031) ** 2);
    const brow = Math.exp(-(((y - 0.034 - x * 0.12) / 0.011) ** 2));
    const socket = Math.exp(-(((x - 0.032) / 0.023) ** 2) - ((y - 0.018) / 0.011) ** 2);
    p.setZ(i, z * 1.16 - 0.023 * bridge - 0.006 * brow + 0.006 * socket);
  }
  face.computeVertexNormals();
  piece(g, face, 'face', 0, 0, -0.021);
  oval(g, 'camo', 0, 0.013, 0.026, 0.219, 0.277, 0.231);
  oval(g, 'camo', 0, 0.089, -0.022, 0.22, 0.12, 0.241);
  oval(g, 'webbing', 0, 0.058, -0.108, 0.203, 0.014, 0.153).rotation.x = -0.13;
  const gaiter = lathe(
    [
      [0, -0.175],
      [0.108, -0.154],
      [0.095, -0.133],
      [0.103, -0.111],
      [0.093, -0.098],
      [0.096, -0.079],
      [0.087, -0.059],
      [0.091, -0.048],
      [0.086, -0.028],
      [0.088, -0.019],
      [0.074, -0.017],
      [0, -0.02]
    ],
    22,
    'y'
  );
  gaiter.scale(1, 1, 1.27);
  const cloth = gaiter.attributes.position;
  for (let i = 0; i < cloth.count; i++) {
    const x = cloth.getX(i),
      y = cloth.getY(i),
      z = cloth.getZ(i);
    const peak = Math.max(0, (-z - 0.075) * 0.44) * Math.max(0, 1 + y * 9);
    cloth.setXYZ(i, x, y + peak + x * Math.sin(77 * y) * 0.08, z - peak - 0.023 - y * 0.13);
  }
  gaiter.computeVertexNormals();
  piece(g, gaiter, 'scarf');
  for (const s of [-1, 1]) {
    oval(g, 'camo', s * 0.083, 0, -0.023, 0.046, 0.213, 0.149);
    oval(g, 'boot', s * 0.032, 0.034, -0.113, 0.049, 0.007, 0.007).rotation.set(0, -s * 0.46, s * 0.12);
    oval(g, 'eye', s * 0.032, 0.017, -0.105, 0.031, 0.008, 0.01).rotation.y = -s * 0.46;
  }
  const rand = random(43),
    roots = [];
  for (let i = 0; i < 95; i++) {
    const a = rand() * 6.28,
      x = Math.cos(a),
      z = Math.sin(a),
      y = rand();
    if (z < -0.62 && y < 0.84) continue;
    const radius = 0.104 * Math.sqrt(1 - y * y);
    roots.push([x * radius, 0.018 + y * 0.122, z * radius + 0.009, x, 0.38 * y, z]);
  }
  piece(g, jute(tufts(roots, rand, { count: 3, length: 0.079, width: 0.02, spread: 0.004 })), 'jute');
}

function boot(g) {
  piece(g, rounded(0.121, 0.092, 0.268, 0.032), 'boot', 0, -0.006, -0.052);
  piece(g, rounded(0.126, 0.035, 0.282, 0.014), 'rubber', 0, -0.057, -0.052);
  oval(g, 'boot', 0, 0.043, -0.012, 0.13, 0.179, 0.174);
  for (let i = 0; i < 4; i++)
    piece(g, rounded(0.081, 0.008, 0.012, 0.003, 1), 'glove', 0, 0.061 + i * 0.012, -0.088 + i * 0.008);
}

function elbow(shoulder, wrist, out, side, prone) {
  up.subVectors(wrist, shoulder);
  const d = up.length();
  up.normalize();
  bend.set(side * 0.55, -1, prone ? 0.2 : 0.33);
  bend.addScaledVector(up, -bend.dot(up)).normalize();
  out
    .lerpVectors(shoulder, wrist, 0.52)
    .addScaledVector(bend, Math.sqrt(Math.max(0, 0.315 ** 2 - (d * d) / 4)));
}

// Live and fallen figures use the same joints and meshes. Local forward is -Z.
export function soldier() {
  const suit = new T.Group();
  const shadow = new T.Mesh(shadowGeometry, shadowMaterial);
  suit.add(shadow);
  const torso = model('jacket', jacket),
    head = model('hood', hood);
  const patch = model('shoulder patches', (g) => {
    for (const s of [-1, 1]) {
      piece(g, rounded(0.017, 0.041, 0.075, 0.004), 'marker', s * 0.251, 0.446, 0);
      piece(g, rounded(0.12, 0.038, 0.013, 0.003), 'marker', 0, 0.443, s > 0 ? 0.21 : -0.14);
    }
  });
  const hoodPatch = model('hood patch', (g) => {
    for (const s of [-1, 1])
      piece(g, rounded(0.076, 0.019, 0.012, 0.003), 'marker', 0, 0.088, s > 0 ? 0.117 : -0.143);
  });
  torso.add(patch);
  head.add(hoodPatch);
  const legs = [-1, 1].map(() => [limb('thigh'), limb('calf'), model('boot', boot)]);
  const arms = [-1, 1].map(() => [limb('upper'), limb('sleeve')]);
  suit.add(torso, head, ...legs.flat(), ...arms.flat());
  const { long, short, left, hand, animate } = kit(suit, 0);
  const rifle = long.root,
    pistol = short.root;
  const joints = Array.from({ length: 18 }, () => new V());
  suit.joints = joints;
  const [skull, neck, chest, pelvis] = joints;
  // The world uses cached static shadows. Never bake a moving figure into that map.
  suit.traverse((node) => {
    node.castShadow = false;
  });
  function dress() {
    up.subVectors(neck, pelvis).normalize();
    right.subVectors(joints[5], joints[4]).normalize();
    back.crossVectors(right, up).normalize();
    right.crossVectors(up, back);
    torso.position.copy(pelvis);
    torso.quaternion.setFromRotationMatrix(frame.makeBasis(right, up, back));
    head.position.copy(skull);
    for (let i = 0; i < 2; i++) {
      const [thigh, calf, foot] = legs[i],
        [upper, sleeve] = arms[i];
      between(thigh, joints[10 + i], joints[12 + i]);
      between(calf, joints[12 + i], joints[14 + i]);
      foot.position.copy(joints[14 + i]);
      between(upper, joints[4 + i], joints[6 + i]);
      between(sleeve, joints[6 + i], joints[8 + i]);
    }
  }
  let bind;
  suit.release = (pose) => {
    if (pose.reloadProgress > 0.22 && pose.reloadProgress < 0.66)
      left.attach(pose.pistol ? short.mag : long.mag);
    if (pose.pistol) hand.attach(pistol);
    // Preserve the pose's twist when the joints switch from local animation to world-space physics.
    turn.copy(torso.quaternion).invert();
    bind = [head, legs[0][2], legs[1][2], left, hand, rifle].map((part) => [
      part,
      part.quaternion.clone().premultiply(turn)
    ]);
    shadow.visible = false;
  };
  suit.fall = () => {
    dress();
    for (const [part, rotation] of bind) part.quaternion.multiplyQuaternions(torso.quaternion, rotation);
    left.position.copy(joints[8]).sub(left.wristOffset(bend));
    hand.position.copy(joints[9]).sub(hand.wristOffset(bend));
    right.copy(muzzle).applyQuaternion(rifle.quaternion);
    rifle.quaternion.premultiply(
      turn.setFromUnitVectors(right, bend.subVectors(joints[17], joints[16]).normalize())
    );
    rifle.position.copy(joints[16]).sub(bend.set(...RIFLE.butt).applyQuaternion(rifle.quaternion));
  };
  suit.pose = (o, time, friend) => {
    suit.rotation.y = -o.yaw;
    const prone = o.eyeHeight < 0.8,
      low = o.eyeHeight < 1.5;
    const pace = Math.min(1, o.speed / 5),
      phase = time * (o.speed > 6 ? 8.2 : 6.6);
    const bob = o.air ? 0 : pace * 0.026 * Math.sin(phase * 2);
    const eye = o.eyeHeight + bob,
      pitch = clamp(o.pitch, -0.94, 0.94);
    const cycle = boltCycle(o.bolt),
      reload = o.reloadProgress || 0;
    const lift = Math.sin(Math.PI * reload);
    const aim = o.aiming && !reload,
      run = o.speed > 6 && !aim;
    patch.visible = hoodPatch.visible = friend;
    const sin = Math.sin(o.yaw),
      cos = Math.cos(o.yaw),
      floorY = ground(suit.position.x, suit.position.z);
    const terrain = (x, z) =>
      o.air ? 0 : ground(suit.position.x + x * cos - z * sin, suit.position.z + z * cos + x * sin) - floorY;
    // Shorten the horizontal footprint on a slope rather than stretching the spine and legs.
    const slope = prone ? Math.atan(terrain(0, 1)) : 0;
    const reach = Math.cos(slope);
    shadow.visible = !o.air;
    shadow.scale.set(0.55, 1, prone ? 1.06 : 0.47);
    shadow.position.set(0, 0.025, prone ? 0.43 : 0);
    shadow.position.y += terrain(0, shadow.position.z);
    shadow.rotation.set(
      -Math.atan(terrain(0, 0.5) - terrain(0, -0.5)),
      0,
      Math.atan(terrain(0.5, 0) - terrain(-0.5, 0))
    );
    skull.set(aim ? 0.046 : 0, eye - 0.018, prone ? -0.125 : -0.065);
    head.rotation.set(pitch * 0.75, 0, aim ? -0.115 : 0);
    neck.set(0, eye - 0.155, prone ? 0.015 : 0.011);
    if (prone) {
      const angle = slope - 0.365 * reach;
      pelvis.set(0, neck.y + 0.54 * Math.sin(angle), neck.z + 0.54 * Math.cos(angle));
    } else pelvis.set(0, eye - 0.694, low ? 0.153 : 0.065);
    chest.lerpVectors(pelvis, neck, 0.58);
    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1,
        stride = side * Math.sin(phase) * pace;
      const hip = joints[10 + i],
        knee = joints[12 + i],
        foot = joints[14 + i];
      joints[4 + i].set(side * 0.189, neck.y - 0.048, neck.z + 0.062 * side);
      hip.copy(pelvis);
      hip.x = side * 0.103;
      const x = side * (prone ? 0.258 : 0.153);
      const z = prone
        ? pelvis.z + reach * (0.82 + 0.07 * stride)
        : low
          ? side * 0.28 + 0.14 - stride * 0.12
          : 0.06 + side * 0.09 - stride * 0.287;
      const floor = terrain(x, z);
      foot.set(
        x,
        0.077 + floor + (o.air ? 0.17 + side * 0.07 : Math.max(0, side * Math.cos(phase)) * 0.113 * pace),
        z
      );
      knee.lerpVectors(hip, foot, 0.5);
      if (prone) knee.y = 0.117 + terrain(knee.x, knee.z);
      else {
        const length = hip.distanceTo(foot);
        const f = Math.sqrt(Math.max(0.001, 0.447 ** 2 - length * length * 0.25));
        bend.set(side * (low ? 0.45 : 0.14), hip.z - foot.z, foot.y - hip.y).normalize();
        knee.addScaledVector(bend, f);
      }
      legs[i][2].rotation.set(prone ? -1.05 - slope : o.air ? -0.44 : 0, -side * 0.13, 0);
    }
    pistol.visible = o.pistol;
    if (o.pistol) {
      rifle.position
        .copy(chest)
        .add(bend.set(-0.025, prone ? 0.24 * reach : 0.048, prone ? -0.22 * Math.sin(slope) : 0.254));
      rifle.rotation.set(prone ? 0.39 - slope : 1.57, 0, 0.63, 'ZYX');
      pistol.rotation.set(pitch + 0.22 * lift, 0, -0.45 * lift);
      pistol.position.set(0.067, eye - (aim ? 0.027 : 0.218), -0.595 + 0.146 * lift);
      pistol.position.y += Math.sin(pitch) * 0.51;
      pistol.position.z += 0.51 * (1 - Math.cos(pitch));
    } else {
      const angle = Math.max(
        prone ? Math.atan(terrain(0, -1)) - 0.16 : -1.48,
        pitch + (run ? -0.27 : aim ? 0 : -0.085) + lift * 0.37
      );
      rifle.rotation.set(angle, run ? 0.54 : 0, (run ? -0.2 : 0) - lift * 0.58, 'YXZ');
      rifle.position.set(0.083, eye - (aim ? 0.124 : prone ? 0.171 : 0.275), prone ? 0.026 : 0.004);
      rifle.position.sub(bend.set(...RIFLE.butt).applyQuaternion(rifle.quaternion));
    }
    animate(cycle, reload, o.pistol, o.pistol ? 1 : 0);
    left.wristOffset(joints[8]).add(left.position);
    hand.wristOffset(joints[9]).add(hand.position);
    elbow(joints[4], joints[8], joints[6], -1, prone);
    elbow(joints[5], joints[9], joints[7], 1, prone);
    if (prone)
      for (const joint of [joints[6], joints[7]])
        joint.y = Math.max(joint.y, 0.07 + terrain(joint.x, joint.z));
    joints[16]
      .set(...RIFLE.butt)
      .applyQuaternion(rifle.quaternion)
      .add(rifle.position);
    joints[17]
      .set(...RIFLE.muzzle)
      .applyQuaternion(rifle.quaternion)
      .add(rifle.position);
    dress();
    if (o.flinch) torso.rotateZ(0.13);
  };
  return suit;
}
