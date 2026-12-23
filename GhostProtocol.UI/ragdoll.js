import * as T from './vendor/three.module.js';
import { ground, inside } from './world.js';
import { soldier } from './figure.js';

const STEP = 1 / 60,
  GRAVITY = 9.8,
  ITERATIONS = 6,
  SLIDE = 0.3,
  SCRAPE = 0.9,
  LIFETIME = 14,
  SINK_AFTER = 10;
// Same joint order as soldier().joints.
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
// How hard a bullet shoves each joint, and how big it is when it touches the world.
const PUSH = [0.9, 1, 1, 0.8, 1, 1, 0.6, 0.6, 0.5, 0.5, 0.5, 0.5, 0.3, 0.3, 0.15, 0.15, 0.4, 0.4];
const SIZE = [
  0.13, 0.1, 0.11, 0.11, 0.09, 0.09, 0.07, 0.07, 0.06, 0.06, 0.09, 0.09, 0.08, 0.08, 0.07, 0.07, 0.05, 0.05
];
const BRACES = [
  [SHL, SHR],
  [HIL, HIR],
  [SHL, ELL],
  [ELL, HAL],
  [SHR, ELR],
  [ELR, HAR],
  [HIL, KNL],
  [KNL, FOL],
  [HIR, KNR],
  [KNR, FOR],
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
  [BUTT, TIP]
];

class Body {
  constructor(map, e) {
    this.map = map;
    this.id = e.id;
    this.life = e.life;
    this.age = this.rest = this.carry = 0;
    this.asleep = false;
    this.moved = 0;
    this.steps = 0;
    this.group = soldier();
    this.group.position.copy(e.position);
    this.group.pose({ speed: 0, ...e }, e.time ?? 0, false);
    this.group.release(e);
    const points = this.group.joints,
      n = (this.n = points.length);
    this.p = new Float64Array(n * 3);
    this.q = new Float64Array(n * 3);
    const lift = e.eyeHeight >= 1.5 ? 1.3 : 0.3;
    points.forEach((p, i) => {
      const { x, y, z } = p.applyQuaternion(this.group.quaternion).add(this.group.position);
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
    this.group.position.set(0, 0, 0);
    this.group.quaternion.identity();
    const links = BRACES.concat(
      e.pistol
        ? [
            [BUTT, PELVIS],
            [TIP, SHL],
            [BUTT, SHR]
          ]
        : [
            [HAR, BUTT],
            [HAL, TIP],
            [ELR, BUTT]
          ]
    );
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
  }

  add(event, own) {
    this.bodies.filter((o) => o.id === event.id).forEach((o) => this.remove(o));
    while (this.bodies.length >= 12) this.remove(this.bodies[0]);
    const body = new Body(this.map, event);
    body.own = own;
    body.group.visible = !own;
    this.root.add(body.group);
    this.bodies.push(body);
    this.sync(body);
  }

  remove(body) {
    body.group.removeFromParent();
    this.bodies.splice(this.bodies.indexOf(body), 1);
  }

  sync(body) {
    body.group.joints.forEach((joint, i) => body.point(i, joint));
    body.group.fall();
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
