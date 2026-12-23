import * as T from './vendor/three.module.js';
import { ground, inside, paint, random, cube, ball, tube } from './world.js';

const STEP = 1 / 60,
  GRAVITY = 9.8,
  ITERATIONS = 6,
  SLIDE = 0.3,
  SCRAPE = 0.9,
  LIFETIME = 14,
  SINK_AFTER = 10;
const Y = new T.Vector3(0, 1, 0);

// Standing pose in body space: [right, up, forward] in metres, for a 1.65 m eye height.
const HEAD = 0,
  NECK = 1,
  CHEST = 2,
  PELVIS = 3,
  SHL = 4,
  SHR = 5,
  ELL = 6,
  ELR = 7,
  HAL = 8,
  HAR = 9,
  HIL = 10,
  HIR = 11,
  KNL = 12,
  KNR = 13,
  FOL = 14,
  FOR = 15,
  BUTT = 16,
  TIP = 17;
const STAND = [
  [0, 1.58, 0.02],
  [0, 1.4, 0],
  [0, 1.2, 0],
  [0, 0.92, 0],
  [-0.22, 1.36, 0],
  [0.22, 1.36, 0],
  [-0.28, 1.12, 0.14],
  [0.28, 1.12, 0.1],
  [-0.12, 1.16, 0.42],
  [0.14, 1.2, 0.2],
  [-0.12, 0.9, 0],
  [0.12, 0.9, 0],
  [-0.12, 0.48, 0.03],
  [0.12, 0.48, 0.03],
  [-0.12, 0.07, 0],
  [0.12, 0.07, 0],
  [0.16, 1.28, -0.1],
  [0.16, 1.21, 0.82]
];
// How hard a bullet shoves each joint, and how big it is when it touches the world.
const PUSH = [0.9, 1, 1, 0.8, 1, 1, 0.6, 0.6, 0.5, 0.5, 0.5, 0.5, 0.3, 0.3, 0.15, 0.15, 0.4, 0.4];
const SIZE = [
  0.13, 0.1, 0.11, 0.11, 0.09, 0.09, 0.07, 0.07, 0.06, 0.06, 0.09, 0.09, 0.08, 0.08, 0.07, 0.07, 0.05, 0.05
];
const SUIT = 0x454934,
  SLEEVE = 0x494a34,
  TROUSER = 0x34392a,
  BOOT = 0x242920,
  WOOD = 0x523824,
  IRON = 0x191b19;
// [from, to, start, end, radius, colour]
const BONES = [
  [NECK, PELVIS, 0, 1, 0.19, SUIT],
  [SHL, SHR, 0, 1, 0.1, SUIT],
  [HIL, HIR, 0, 1, 0.1, TROUSER],
  [SHL, ELL, 0, 1, 0.08, SLEEVE],
  [ELL, HAL, 0, 1, 0.065, SLEEVE],
  [SHR, ELR, 0, 1, 0.08, SLEEVE],
  [ELR, HAR, 0, 1, 0.065, SLEEVE],
  [HIL, KNL, 0, 1, 0.095, TROUSER],
  [KNL, FOL, 0, 1, 0.075, TROUSER],
  [HIR, KNR, 0, 1, 0.095, TROUSER],
  [KNR, FOR, 0, 1, 0.075, TROUSER],
  [FOL, FOL, 0, 0, 0.09, BOOT],
  [FOR, FOR, 0, 0, 0.09, BOOT],
  [HAL, HAL, 0, 0, 0.07, BOOT],
  [HAR, HAR, 0, 0, 0.07, BOOT],
  [BUTT, TIP, 0, 0.42, 0.05, WOOD],
  [BUTT, TIP, 0.42, 1, 0.022, IRON],
  [BUTT, TIP, 0.3, 0.7, 0.045, IRON]
];
const BRACES = [
  [HEAD, NECK],
  [NECK, CHEST],
  [CHEST, PELVIS],
  [NECK, PELVIS],
  [HEAD, CHEST],
  [NECK, SHL],
  [NECK, SHR],
  [CHEST, SHL],
  [CHEST, SHR],
  [PELVIS, SHL],
  [PELVIS, SHR],
  [CHEST, HIL],
  [CHEST, HIR],
  [SHL, HIR],
  [SHR, HIL],
  [HEAD, SHL],
  [HEAD, SHR],
  [PELVIS, HIL],
  [PELVIS, HIR],
  [HAR, BUTT],
  [HAL, TIP],
  [ELR, BUTT],
  [BUTT, TIP]
];
// Ghillie tufts per bone index; the last entry is the head.
const TUFTS = [26, 6, 0, 8, 5, 8, 5, 10, 7, 10, 7];

function layout(eyeHeight) {
  if (eyeHeight < 0.8)
    return STAND.map(([r, u], i) => {
      if (i === BUTT) return [0.12, 0.2, 0.35];
      if (i === TIP) return [0.12, 0.2, 1.25];
      return [r, 0.12 + (i % 3) * 0.015, u * 0.82 - 0.6 + (i >= ELL && i <= HAR ? 0.35 : 0)];
    });
  if (eyeHeight < 1.5)
    return STAND.map(([r, u, f], i) => [r, u * 0.7, f + (i === KNL || i === KNR ? 0.22 : 0)]);
  return STAND;
}

class Body {
  constructor(map, e) {
    this.map = map;
    this.id = e.id;
    this.life = e.life;
    this.age = this.rest = this.carry = 0;
    this.asleep = false;
    this.moved = 0;
    this.steps = 0;
    const points = layout(e.eyeHeight),
      n = (this.n = points.length);
    this.p = new Float64Array(n * 3);
    this.q = new Float64Array(n * 3);
    const sin = Math.sin(e.yaw),
      cos = Math.cos(e.yaw),
      lift = e.eyeHeight >= 1.5 ? 1.3 : 0.3;
    points.forEach(([r, u, f], i) => {
      const x = e.position.x + r * cos + f * sin,
        y = e.position.y + u + 0.03,
        z = e.position.z + r * sin - f * cos;
      const shove = e.force * PUSH[i],
        jitter = () => (Math.random() - 0.5) * 0.9;
      this.p.set([x, y, z], i * 3);
      this.q.set(
        [
          x - (e.velocity.x + e.direction.x * shove + jitter()) * STEP,
          y - (e.velocity.y + e.direction.y * shove + lift * PUSH[i] + jitter() * 0.4) * STEP,
          z - (e.velocity.z + e.direction.z * shove + jitter()) * STEP
        ],
        i * 3
      );
    });
    const links = [...BONES.filter(([a, b]) => a !== b).map(([a, b]) => [a, b]), ...BRACES];
    this.links = links.map(([a, b]) => [a, b, this.distance(a, b)]);
    this.contact = new Uint8Array(n);
    this.normal = new Float64Array(n * 3);
    this.nearby = [];
  }

  distance(a, b) {
    const p = this.p;
    return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
  }

  gather() {
    const p = this.p;
    let x = 0,
      z = 0;
    for (let i = 0; i < this.n; i++) {
      x += p[i * 3];
      z += p[i * 3 + 2];
    }
    x /= this.n;
    z /= this.n;
    this.nearby = this.map.blocks.filter(
      (b) => Math.abs(b.x - x) < b.w / 2 + 6 && Math.abs(b.z - z) < b.d / 2 + 6
    );
  }

  collide(i) {
    const p = this.p,
      r = SIZE[i],
      o = i * 3;
    let x = p[o],
      y = p[o + 1],
      z = p[o + 2];
    for (const b of this.nearby) {
      const hx = b.w / 2 + r,
        hz = b.d / 2 + r;
      const dx = x - b.x,
        dz = z - b.z;
      if (Math.abs(dx) >= hx || Math.abs(dz) >= hz || y <= b.bottom - r || y >= b.top + r) continue;
      const out = [hx - Math.abs(dx), hz - Math.abs(dz), b.top + r - y, y - (b.bottom - r)];
      const least = out.indexOf(Math.min(...out));
      if (least === 0) x = b.x + Math.sign(dx || 1) * hx;
      else if (least === 1) z = b.z + Math.sign(dz || 1) * hz;
      else if (least === 2) {
        y = b.top + r;
        this.contact[i] = 2;
      } else y = b.bottom - r;
    }
    const floor = ground(x, z) + r;
    if (y < floor) {
      // Push out along the slope normal so gravity keeps pulling the body downhill.
      const e = 0.3,
        n = this.normal;
      let nx = ground(x - e, z) - ground(x + e, z),
        nz = ground(x, z - e) - ground(x, z + e);
      const l = Math.hypot(nx, 2 * e, nz),
        push = ((floor - y) * 2 * e) / l;
      nx /= l;
      nz /= l;
      x += nx * push;
      z += nz * push;
      y += ((2 * e) / l) * push;
      n[o] = nx;
      n[o + 1] = (2 * e) / l;
      n[o + 2] = nz;
      if (!this.contact[i]) this.contact[i] = 1;
    }
    if (!inside(this.map, x, z, r * 0.5)) {
      x = this.q[o];
      z = this.q[o + 2];
    }
    p[o] = x;
    p[o + 1] = y;
    p[o + 2] = z;
  }

  step() {
    const { p, q, n } = this;
    if (this.steps++ % 12 === 0) this.gather();
    for (let i = 0; i < n * 3; i++) {
      const v = (p[i] - q[i]) * 0.997;
      q[i] = p[i];
      p[i] += v;
      if (i % 3 === 1) p[i] -= GRAVITY * STEP * STEP;
    }
    this.contact.fill(0);
    for (let k = 0; k < ITERATIONS; k++) {
      for (const [a, b, length] of this.links) {
        const ax = a * 3,
          bx = b * 3;
        const dx = p[bx] - p[ax],
          dy = p[bx + 1] - p[ax + 1],
          dz = p[bx + 2] - p[ax + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6,
          s = ((d - length) / d) * 0.5;
        p[ax] += dx * s;
        p[ax + 1] += dy * s;
        p[ax + 2] += dz * s;
        p[bx] -= dx * s;
        p[bx + 1] -= dy * s;
        p[bx + 2] -= dz * s;
      }
      for (let i = 0; i < n; i++) this.collide(i);
    }
    let moved = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      if (this.contact[i]) {
        // Slide along the surface: drop the part of the velocity that points into it, and scrape off a little.
        let nx = 0,
          ny = 1,
          nz = 0;
        if (this.contact[i] === 1) {
          nx = this.normal[o];
          ny = this.normal[o + 1];
          nz = this.normal[o + 2];
        }
        let vx = p[o] - q[o],
          vy = p[o + 1] - q[o + 1],
          vz = p[o + 2] - q[o + 2];
        const into = vx * nx + vy * ny + vz * nz;
        if (into < 0) ((vx -= nx * into), (vy -= ny * into), (vz -= nz * into));
        // Coulomb friction: a constant drag, so gentle ground holds the body and steep ground lets it run.
        const speed = Math.hypot(vx, vy, vz),
          mu = this.contact[i] === 1 ? SLIDE : SCRAPE;
        const keep = speed > 0 ? Math.max(0, speed - mu * GRAVITY * ny * STEP * STEP) / speed : 0;
        q[o] = p[o] - vx * keep;
        q[o + 1] = p[o + 1] - vy * keep;
        q[o + 2] = p[o + 2] - vz * keep;
      }
      moved += Math.hypot(p[o] - q[o], p[o + 1] - q[o + 1], p[o + 2] - q[o + 2]);
    }
    this.rest = moved < n * 0.0004 ? this.rest + 1 : 0;
    if (this.rest > 45) this.asleep = true;
  }

  point(i, target) {
    return target.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]);
  }
}

export class Ragdolls {
  constructor(scene, map) {
    this.map = map;
    this.root = new T.Group();
    scene.add(this.root);
    this.bodies = [];
    this.a = new T.Vector3();
    this.b = new T.Vector3();
    this.dir = new T.Vector3();
    this.u = new T.Vector3();
    this.w = new T.Vector3();
    this.m = new T.Matrix4();
    this.quat = new T.Quaternion();
    this.size = new T.Vector3();
  }

  add(event, own) {
    this.bodies.filter((o) => o.id === event.id).forEach((o) => this.remove(o));
    while (this.bodies.length >= 12) this.remove(this.bodies[0]);
    const body = new Body(this.map, event);
    body.own = own;
    const rand = random(Math.floor(Math.random() * 1e9));
    body.group = new T.Group();
    body.meshes = BONES.map(([a, b, , , , color]) => {
      const mesh = new T.Mesh(a === b ? ball : tube, paint(color));
      mesh.matrixAutoUpdate = false;
      body.group.add(mesh);
      return mesh;
    });
    body.head = new T.Mesh(ball, paint(0x3b3f2c));
    body.head.matrixAutoUpdate = false;
    body.group.add(body.head);
    const tufts = [];
    const bones = [...BONES.keys()].filter((i) => BONES[i][0] !== BONES[i][1]);
    bones.forEach((bone, k) => {
      for (let i = 0; i < (TUFTS[k] ?? 0); i++)
        tufts.push({ bone, t: rand(), a: rand() * Math.PI * 2, rot: [rand() * 3, rand() * 3, rand() * 3] });
    });
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2,
        y = rand() * 2 - 1,
        r = Math.sqrt(1 - y * y);
      tufts.push({
        bone: -1,
        spot: [r * Math.sin(a), y, r * Math.cos(a)],
        rot: [rand() * 3, rand() * 3, rand() * 3]
      });
    }
    tufts.forEach((t) => {
      t.scale = [0.03 + rand() * 0.05, 0.09 + rand() * 0.16, 0.035];
      t.quat = new T.Quaternion().setFromEuler(new T.Euler(...t.rot));
      t.color = new T.Color(
        [0x56543b, 0x303826, 0x747049, 0x6a623f, 0x3c412c, 0x89805b][Math.floor(rand() * 6)]
      );
    });
    body.tufts = tufts;
    body.fur = new T.InstancedMesh(cube, paint(0xffffff), tufts.length);
    body.fur.frustumCulled = false;
    tufts.forEach((t, i) => body.fur.setColorAt(i, t.color));
    body.group.add(body.fur);
    body.group.visible = !own;
    this.root.add(body.group);
    this.bodies.push(body);
    this.sync(body);
  }

  remove(body) {
    body.group.removeFromParent();
    body.fur.dispose();
    this.bodies.splice(this.bodies.indexOf(body), 1);
  }

  sync(body) {
    const { a, b, dir, u, w, m, quat, size } = this;
    BONES.forEach(([from, to, t0, t1, radius], i) => {
      body.point(from, a);
      body.point(to, b);
      const start = a.clone().lerp(b, t0),
        end = a.clone().lerp(b, t1);
      const length = start.distanceTo(end);
      const mesh = body.meshes[i];
      if (from === to) {
        mesh.position.copy(a);
        mesh.scale.setScalar(radius * 2);
        mesh.quaternion.identity();
      } else {
        dir.subVectors(end, start).normalize();
        mesh.position.addVectors(start, end).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(Y, dir);
        mesh.scale.set(radius * 2, length, radius * 2);
      }
      mesh.updateMatrix();
    });
    body.point(HEAD, a);
    body.head.position.copy(a);
    body.head.scale.setScalar(0.26);
    body.head.updateMatrix();
    body.tufts.forEach((t, i) => {
      if (t.bone < 0) {
        a.copy(body.point(HEAD, a)).add(b.set(...t.spot).multiplyScalar(0.135));
      } else {
        const [from, to, t0, t1, radius] = BONES[t.bone];
        body.point(from, a);
        body.point(to, b);
        dir.subVectors(b, a).normalize();
        if (Math.abs(dir.y) > 0.95) u.set(1, 0, 0);
        else u.set(0, 1, 0);
        u.cross(dir).normalize();
        w.crossVectors(dir, u);
        a.lerp(b, t0 + (t1 - t0) * t.t);
        a.addScaledVector(u, Math.cos(t.a) * radius * 1.05).addScaledVector(w, Math.sin(t.a) * radius * 1.05);
      }
      size.set(...t.scale);
      body.fur.setMatrixAt(i, m.compose(a, t.quat, size));
    });
    body.fur.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    for (const body of [...this.bodies]) {
      body.age += dt;
      if (body.age > LIFETIME) {
        this.remove(body);
        continue;
      }
      if (!body.asleep) {
        body.carry = Math.min(body.carry + dt, STEP * 4);
        while (body.carry >= STEP) {
          body.step();
          body.carry -= STEP;
        }
      }
      body.group.position.y = -Math.max(0, body.age - SINK_AFTER) * 0.3;
      if (!body.asleep || !body.settled) this.sync(body);
      body.settled = body.asleep;
    }
  }

  headOf(id) {
    const body = this.bodies.find((o) => o.id === id);
    return body ? body.point(HEAD, new T.Vector3()).add(body.group.position) : null;
  }

  hide(id, hidden) {
    for (const body of this.bodies) if (body.id === id) body.group.visible = !hidden;
  }

  clear() {
    [...this.bodies].forEach((body) => this.remove(body));
  }

  dispose() {
    this.clear();
    this.root.removeFromParent();
  }
}
