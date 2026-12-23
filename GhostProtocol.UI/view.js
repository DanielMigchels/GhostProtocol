import * as T from './vendor/three.module.js';
import { world, ground, inside, vec, clamp, BOLT, boltCycle } from './world.js';
import { soldier } from './figure.js';
import { weapon } from './weapon.js';
import { clipboard } from './clipboard.js';
import { Ragdolls } from './ragdoll.js';

const $ = (id) => document.getElementById(id);
const zero = new T.Vector3();
const v = new T.Vector3();
const w = new T.Vector3();
const lerp = T.MathUtils.lerp;
const JUMP = 4.6,
  GRAVITY = 12;
// Ground speed for a stance and gait, matching the server.
const pace = (stance, sprint, aim) =>
  (stance === 2 ? 1.9 : stance === 1 ? 3.6 : sprint && !aim ? 8.8 : 5.6) * (aim ? 0.61 : 1);

export class View {
  constructor(maps) {
    this.maps = maps;
    this.renderer = new T.WebGLRenderer({ canvas: $('world'), antialias: !$('low').checked, alpha: false });
    this.renderer.autoClear = false;
    this.renderer.shadowMap.autoUpdate = false;
    this.camera = new T.PerspectiveCamera(55, 1, 0.045, 550);
    this.camera.rotation.order = 'YXZ';
    this.arms = new T.Scene();
    this.handCamera = new T.PerspectiveCamera(62, 1, 0.02, 4);
    this.gun = weapon();
    this.clipboard = clipboard();
    this.boardAmount = 0;
    const light = new T.DirectionalLight(0xffe5bd, 2.5);
    light.position.set(-2, 5, 1);
    this.arms.add(this.gun, this.clipboard, light, new T.HemisphereLight(0xfffae6, 0xb7a48b, 1.5));
    this.figures = [];
    this.impacts = [];
    this.kick = this.ads = this.swap = this.phase = this.sprint = 0;
    this.reloadLeft = this.boltLeft = this.reloadLength = this.dying = 0;
    this.air = false;
    this.vy = this.airTime = 0;
    this.momentum = new T.Vector3();
    this.eye = 1.65;
    this.muzzle = 210;
    this.push = 8;
    this.roll = 0.9;
    this.position = new T.Vector3();
    this.correction = new T.Vector3();
    this.corpse = new T.Vector3();
    this.makeLens();
    this.resize();
    this.select('middle');
  }

  resize() {
    const low = $('low').checked;
    this.renderer.setPixelRatio(low ? 0.7 : Math.min(1.35, devicePixelRatio));
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.renderer.shadowMap.enabled = !low;
    this.renderer.shadowMap.needsUpdate = true;
    this.camera.aspect = this.handCamera.aspect = innerWidth / innerHeight;
    this.handCamera.updateProjectionMatrix();
    this.renderer.getDrawingBufferSize(this.composite.material.uniforms.size.value);
    this.periphery.setSize(Math.ceil(innerWidth * 0.48), Math.ceil(innerHeight * 0.48));
    const n = Math.ceil(Math.min(innerWidth, innerHeight) * (low ? 0.63 : 1));
    this.lens.setSize(n, n);
  }

  makeLens() {
    this.periphery = new T.WebGLRenderTarget(1, 1);
    this.lens = new T.WebGLRenderTarget(1, 1);
    this.flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.composite = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: {
          outer: { value: this.periphery.texture },
          inner: { value: this.lens.texture },
          size: { value: new T.Vector2() },
          shift: { value: new T.Vector2() },
          lensOnly: { value: false }
        },
        depthTest: false,
        depthWrite: false,
        vertexShader: `varying vec2 coord;
        void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `varying vec2 coord;
        uniform vec2 size,shift;
        uniform bool lensOnly;
        uniform sampler2D outer,inner;
        void main(){
          vec2 p=(coord*size-.5*size-shift)/(.72*min(size.x,size.y));
          if(lensOnly != (length(p)<.5)) discard;
          if(lensOnly) gl_FragColor=texture2D(inner,p+.5);
          else {
            vec3 color=vec3(0.);
            for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++)
              color+=texture2D(outer,coord+vec2(float(i),float(j))*2.8/size).rgb;
            gl_FragColor=vec4(color*.028,1.);
          }
          #include <colorspace_fragment>
        }`
      })
    );
    this.composite.frustumCulled = false;
  }

  select(layout) {
    if (this.layout === layout) return;
    this.layout = layout;
    this.map = this.maps[layout];
    if (this.scene) {
      this.ragdolls.dispose();
      this.figures.forEach((obj) => obj.removeFromParent());
      this.scene.dispose();
    }
    this.scene = world(this.map);
    this.ragdolls = new Ragdolls(this.scene, this.map);
    this.figures.forEach((obj) => this.scene.add(obj));
    this.impacts = [];
    this.renderer.shadowMap.needsUpdate = true;
  }

  figure(i) {
    if (!this.figures[i]) {
      const model = soldier();
      this.figures.push(model);
      this.scene.add(model);
    }
    const model = this.figures[i];
    model.visible = true;
    return model;
  }

  impact(point) {
    const dust = new T.Mesh(
      new T.IcosahedronGeometry(0.12, 0),
      new T.MeshBasicMaterial({
        color: 0xc3b294,
        transparent: true,
        depthWrite: false
      })
    );
    dust.position.copy(point);
    this.scene.add(dust);
    this.impacts.push(dust);
  }

  snapshot(state, spawn) {
    const self = state.self,
      target = vec(self.position);
    this.reloadLeft = self.reload;
    this.reloadLength = self.reloadLength;
    this.boltLeft = self.bolt;
    if (spawn || this.position.distanceTo(target) > 2.5) {
      this.position.copy(target);
      this.correction.copy(zero);
      this.ads = this.kick = this.swap = this.sprint = 0;
      this.air = false;
      this.vy = 0;
      this.eye = self.eyeHeight;
    } else {
      this.correction.subVectors(target, this.position);
      this.correction.y = 0;
    }
    if (spawn) {
      this.dying = 0;
      this.ragdolls.hide(this.ownId, false);
    }
  }

  ballistics(speed, push) {
    this.muzzle = speed;
    this.push = push;
  }

  reset() {
    this.ragdolls.clear();
    this.dying = 0;
    this.boardAmount = 0;
    this.clipboard.visible = false;
    this.air = false;
    this.vy = 0;
  }

  // After a rifle shot the sight stays up briefly, then the bolt takes the shooter off the scope.
  bolting(self) {
    return !self.pistol && this.boltLeft > 0 && BOLT.length - this.boltLeft >= BOLT.hold;
  }

  // Take off with the current ground velocity; the keys and the view cannot steer the jump.
  jump(input, self) {
    if (this.air) return false;
    const { forward, right, sprint, yaw } = input;
    const speed = pace(0, sprint, input.aim && !this.bolting(self)) / Math.max(1, Math.hypot(forward, right));
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    this.momentum.set((s * forward + c * right) * speed, 0, (-c * forward + s * right) * speed);
    this.air = true;
    this.vy = JUMP;
    this.airTime = 0;
    return true;
  }

  fall(event, own) {
    this.ragdolls.add(event, own);
    if (own) {
      this.ownId = event.id;
      this.dying = 0;
      this.roll = Math.random() < 0.5 ? -0.9 : 0.9;
      this.corpse.copy(this.camera.position);
    }
  }

  predict(dt, input, self) {
    const { forward, right, sprint, stance, yaw } = input;
    const speed = pace(stance, sprint, input.aim && !this.bolting(self));
    const scale = (speed * dt) / Math.max(1, Math.hypot(forward, right));
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    const p = this.position,
      m = this.map;
    const clear = (x, z) =>
      inside(m, x, z, 0.36) &&
      !m.blocks.some(
        (b) => b.kind !== 'roof' && Math.abs(b.x - x) < b.w / 2 + 0.36 && Math.abs(b.z - z) < b.d / 2 + 0.36
      );
    const fraction = 1 - Math.exp(-dt * 12);
    const dx = this.air ? this.momentum.x * dt : (s * forward + c * right) * scale;
    const dz = this.air ? this.momentum.z * dt : (-c * forward + s * right) * scale;
    const x = p.x + dx + this.correction.x * fraction;
    const z = p.z + dz + this.correction.z * fraction;
    this.correction.multiplyScalar(1 - fraction);
    if (clear(x, p.z)) p.x = x;
    else if (this.air) this.momentum.x = 0;
    if (clear(p.x, z)) p.z = z;
    else if (this.air) this.momentum.z = 0;
    const floor = ground(p.x, p.z);
    if (this.air) {
      this.airTime += dt;
      this.vy -= GRAVITY * dt;
      p.y += this.vy * dt;
      // Land when we touch down, or when the server has already put us back on the ground.
      if (p.y <= floor || (!self.air && this.airTime > 0.5)) {
        p.y = floor;
        this.air = false;
        this.vy = 0;
      }
    } else p.y = floor;
    // Steps per second rise gently with speed: about two at a walk, under three at a sprint.
    if (!this.air && (forward || right)) this.phase += dt * Math.PI * (1.2 + 0.16 * speed);
  }

  menu(time, count) {
    this.figures.forEach((m) => (m.visible = false));
    const cam = this.camera,
      center = (this.map.left + this.map.right) * 0.5;
    const shift = $('reduced').checked ? 0 : Math.sin(time * 0.11);
    const x = center - 4 + shift * 0.45,
      z = 5;
    const y = ground(center - 3, z - 2);
    cam.position.set(x, y + 1.55, z);
    cam.rotation.set(-0.11, -0.035 * shift, 0);
    cam.aspect = innerWidth / innerHeight;
    cam.fov = 49;
    cam.updateProjectionMatrix();
    for (let i = 0; i < count; i++) {
      const model = this.figure(i);
      const dz = 2.2 + Math.floor(i / 2) * 1.05 + (i % 2) * 0.8;
      const px = x + (i % 2 ? 0.25 : 0.32) * cam.aspect * dz;
      model.position.set(px, ground(px, z - dz), z - dz);
      model.pose(
        { eyeHeight: 1.65, pitch: 0.065, yaw: count === 1 ? -0.74 : 2.54, speed: 0, pistol: false },
        time,
        false
      );
      model.rotation.z = 0.012 * Math.sin(time * 1.4 + i);
    }
    this.scene.update(cam, time, 0.64, 0, 155, true);
    this.renderer.clear();
    this.renderer.render(this.scene, cam);
  }

  draw(dt, state, input, rules, me) {
    const cam = this.camera,
      r = this.renderer,
      self = state.self;
    this.predict(Math.min(0.08, dt), input, self);
    const motion = $('reduced').checked ? 0.16 : 1;
    const move = Math.min(1, self.speed / 5) * motion;
    const bob = Math.sin(this.phase * 2) * move,
      walk = Math.cos(this.phase) * move;
    this.kick = Math.max(0, this.kick - dt * 3.6);
    this.reloadLeft = Math.max(0, this.reloadLeft - dt);
    this.boltLeft = Math.max(0, this.boltLeft - dt);
    const reloading = this.reloadLeft > 0;
    const aim = input.aim && !this.bolting(self);
    const running = input.sprint && !aim && self.speed > 4.5 && !self.air;
    this.sprint = clamp(this.sprint + (running ? 1 : -1) * dt * 6, 0, 1);
    // Lower the optic while the rifle is open for a new magazine or the bolt is being worked.
    this.ads = clamp(this.ads + (aim && !(reloading && !self.pistol) ? 1 : -1) * dt * 7, 0, 1);
    this.swap = clamp(this.swap + (self.pistol ? 1 : -1) * dt * 5, 0, 1);
    this.eye += (self.eyeHeight - this.eye) * (1 - Math.exp(-dt * 16));
    this.boardAmount = clamp(this.boardAmount + (input.scoreboard ? 1 : -1) * dt * 7, 0, 1);
    const scoped =
      !input.scoreboard && this.boardAmount === 0 && !self.pistol && this.swap === 0 && this.ads >= 0.98;
    const stride = Math.sin(this.phase * 2) * this.sprint * motion;
    cam.position.copy(this.position);
    cam.position.y += this.eye + stride * 0.03;
    cam.rotation.set(
      input.pitch + self.sway + this.kick * 0.022 * motion + stride * 0.006,
      -(input.yaw + self.swayX),
      Math.cos(this.phase) * 0.012 * this.sprint * motion
    );
    cam.fov = +$('fov').value - (self.pistol ? 10 : 4) * this.ads;
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    this.ragdolls.update(dt);
    const team = state.players.find((p) => p.id === me)?.team;
    this.figures.forEach((m) => (m.visible = false));
    $('friendly').hidden = true;
    state.seen.forEach((p, i) => {
      const model = this.figure(i);
      const friend = rules.mode === 'tdm' && state.players.find((o) => o.id === p.id)?.team === team;
      if (model.userData.id !== p.id) model.position.copy(p.position);
      else model.position.lerp(p.position, 1 - Math.exp(-dt * 26));
      model.userData.id = p.id;
      model.rotation.z = 0;
      model.pose(p, state.time, friend);
      if (friend) {
        const delta = vec(p.position);
        delta.y += p.eyeHeight * 0.78;
        delta.sub(cam.position);
        if (cam.getWorldDirection(v).dot(delta.normalize()) > 0.9998) $('friendly').hidden = false;
      }
    });
    this.impacts = this.impacts.filter((dust) => {
      dust.position.y += dt * 0.56;
      dust.scale.addScalar(dt * 3);
      dust.material.opacity -= dt * 3;
      if (dust.material.opacity > 0) return true;
      dust.removeFromParent();
      dust.geometry.dispose();
      dust.material.dispose();
      return false;
    });
    this.scene.update(cam, state.time, state.wind, state.rain, state.visibility, false);
    const progress = reloading ? clamp(1 - this.reloadLeft / this.reloadLength, 0.001, 1) : 0;
    const cycle = self.pistol ? 1 : boltCycle(this.boltLeft);
    this.gun.update({
      swap: this.swap,
      ads: this.ads,
      walk,
      bob,
      kick: this.kick * motion,
      prone: input.stance === 2 ? 1 : 0,
      sprint: this.sprint * Math.max(motion, 0.4),
      wounded: self.wounded,
      pistol: self.pistol,
      rifle: self.rifle,
      sidearm: self.sidearm,
      reload: progress,
      cycle,
      dt
    });
    this.gun.position.y -= this.boardAmount * 1.1;
    this.clipboard.visible = this.boardAmount > 0;
    this.clipboard.position.y = -0.04 - (1 - this.boardAmount) * 0.8;
    $('scope').hidden = !scoped;
    $('point').hidden = true;
    if (scoped) {
      // The optic rides on the rifle, so it follows the gun model's sway and recoil on screen.
      this.gun.sight(v, w);
      v.project(this.handCamera);
      w.project(this.handCamera);
      const ratio = this.composite.material.uniforms.size.value.x / innerWidth;
      const sx = ((v.x - w.x) * innerWidth) / 2,
        sy = (-(v.y - w.y) * innerHeight) / 2;
      this.composite.material.uniforms.shift.value.set(sx * ratio, -sy * ratio);
      $('scope').style.setProperty('--sx', `${sx.toFixed(1)}px`);
      $('scope').style.setProperty('--sy', `${sy.toFixed(1)}px`);
      r.setRenderTarget(this.periphery);
      r.clear();
      r.render(this.scene, cam);
      cam.fov = 14;
      cam.aspect = 1;
      cam.updateProjectionMatrix();
      r.setRenderTarget(this.lens);
      r.clear();
      r.render(this.scene, cam);
      r.setRenderTarget(null);
      r.clear();
      this.composite.material.uniforms.lensOnly.value = false;
      r.render(this.composite, this.flat);
      if (rules.aid && input.aid) this.aimPoint(state);
    } else {
      r.clear();
      r.render(this.scene, cam);
    }
    r.clearDepth();
    r.render(this.arms, this.handCamera);
    if (scoped) {
      // Mask only the glass, leaving the receiver and bolt below the optic.
      this.composite.material.uniforms.lensOnly.value = true;
      r.render(this.composite, this.flat);
    }
  }

  // Follow the falling body after a kill: tilt, roll and tumble with the head.
  dead(dt, state, input, me) {
    const cam = this.camera,
      r = this.renderer;
    this.dying += dt;
    this.ragdolls.update(dt);
    this.figures.forEach((m) => (m.visible = false));
    $('scope').hidden = $('point').hidden = $('friendly').hidden = true;
    const head = this.ragdolls.headOf(me);
    if (head) this.corpse.lerp(head, 1 - Math.exp(-dt * 24));
    const k = clamp(this.dying / 0.5, 0, 1),
      ease = k * k * (3 - 2 * k);
    cam.position.copy(this.corpse);
    cam.rotation.set(lerp(input.pitch, -0.55, ease), -input.yaw, this.roll * ease);
    cam.fov = +$('fov').value;
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    this.scene.update(cam, state.time, state.wind, state.rain, state.visibility, false);
    r.setRenderTarget(null);
    if (input.scoreboard) {
      // No live world view is exposed while waiting to respawn.
      const color = r.getClearColor(new T.Color()).clone(),
        alpha = r.getClearAlpha();
      r.setClearColor(0x000000, 1);
      r.clear();
      r.setClearColor(color, alpha);
      this.gun.visible = false;
      this.clipboard.visible = true;
      this.clipboard.position.y = -0.04;
      r.clearDepth();
      r.render(this.arms, this.handCamera);
      this.gun.visible = true;
      return;
    }
    r.clear();
    r.render(this.scene, cam);
  }

  // Mark where the round would land: follow its drop and wind drift until it meets ground, a wall or the edge.
  aimPoint(state) {
    const cam = this.camera,
      m = this.map,
      point = w.copy(cam.position),
      velocity = cam.getWorldDirection(v).multiplyScalar(this.muzzle);
    const step = 0.3 / this.muzzle,
      drift = state.wind * this.push * step;
    for (let t = 0; t < 1.25; t += step) {
      velocity.x += drift;
      velocity.y -= 9.8 * step;
      point.addScaledVector(velocity, step);
      const { x, y, z } = point;
      if (
        !inside(m, x, z) ||
        y <= ground(x, z) ||
        m.blocks.some(
          (b) => y >= b.bottom && y <= b.top && Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2
        )
      )
        break;
    }
    point.project(cam);
    // The lens fills the 72 vmin scope, so projected coordinates span half of it each way.
    $('point').style.left = `calc(50% + ${(point.x * 36).toFixed(2)}vmin)`;
    $('point').style.top = `calc(50% - ${(point.y * 36).toFixed(2)}vmin)`;
    $('point').hidden = false;
  }
}
