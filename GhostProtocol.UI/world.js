import * as T from './vendor/three.module.js';

export const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
// Keep prediction and terrain aligned with Arena.Ground and Arena.Inside.
const hill = (x, z, h) => h * Math.max(0, 1 - x * x - z * z) ** 2;
export function ground(x, z) {
  const base = 1.65 * Math.sin(x * 0.108) * Math.cos(z * 0.079) + 0.65 * Math.sin(z * 0.15 + x * 0.05);
  if (x < -36) return base * clamp((Math.max(Math.abs(x + 72), Math.abs(z)) - 19) / 10, 0, 1);
  return (
    base +
    hill(x / 27, z / 33, 16) +
    hill((x - 64) / 26, (z + 13) / 25, 19) +
    hill((x - 85) / 21, (z - 13) / 24, 12) +
    hill((x + 13) / 21, (z + 66) / 18, 7)
  );
}
export const inside = (map, x, z, r = 0) =>
  x >= map.left + r &&
  x <= map.right - r &&
  Math.abs(z) <= map.depth - r &&
  (Math.abs(z) <= 50 - r || Math.abs(x) <= 36 - r);
export const vec = (p) => new T.Vector3(p.x, p.y, p.z);
const cube = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(0.5, 1);
const tube = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const cone = new T.ConeGeometry(0.5, 1, 7);
const materials = new Map();
function paint(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.83 }));
  return materials.get(color);
}
export function part(parent, x, y, z, w, h, d, color, geo = cube, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(geo, paint(color));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// Batch repeated scenery and suit fibres into one draw per geometry.
function batch(parent, geo, material, items) {
  const mesh = new T.InstancedMesh(geo, material, items.length);
  const transform = new T.Object3D();
  items.forEach(([x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0], i) => {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, new T.Color(color));
  });
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function clusters(parent, geo, material, items) {
  const cells = new Map();
  for (const item of items) {
    const key = Math.floor(item[0] / 24) * 100 + Math.floor(item[2] / 24);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(item);
  }
  for (const cell of cells.values()) batch(parent, geo, material, cell);
}

export function soldier() {
  const suit = new T.Group(),
    rand = random(95);
  const gear = group(suit);
  const legs = [-1, 1].map((s) => {
    const leg = group(gear, s * 0.14, 0.79, 0);
    part(leg, 0, -0.37, 0, 0.205, 0.78, 0.26, 0x34392a, ball);
    part(leg, 0, -0.68, -0.04, 0.21, 0.21, 0.37, 0x292720);
    return leg;
  });
  const chest = group(gear, 0, 0.83, 0);
  part(chest, 0, 0.37, 0, 0.68, 0.95, 0.49, 0x454934, ball);
  part(chest, 0, 0.78, 0, 0.47, 0.5, 0.46, 0x55523c, ball);
  part(chest, 0, 0.78, -0.19, 0.29, 0.17, 0.16, 0x171d19, ball);
  part(chest, 0, 0.35, 0.18, 0.45, 0.64, 0.26, 0x454431);
  for (const s of [-1, 1]) {
    part(chest, s * 0.3, 0.43, -0.22, 0.21, 0.24, 0.69, 0x494a34, ball, 0.42);
    part(chest, s * 0.28, 0.39, -0.49, 0.17, 0.18, 0.27, 0x242920, ball);
  }
  const rifle = group(chest, 0.16, 0.58, -0.53);
  part(rifle, 0, 0, 0, 0.1, 0.13, 0.88, 0x523824);
  part(rifle, 0, 0.05, -0.43, 0.045, 0.7, 0.045, 0x191b19, tube, Math.PI / 2);
  part(rifle, 0, 0.14, 0.02, 0.088, 0.36, 0.088, 0x141918, tube, Math.PI / 2);
  const fibers = [],
    tones = [0x56543b, 0x303826, 0x747049, 0x6a623f, 0x3c412c, 0x89805b, 0x51502e];
  for (let i = 0; i < 490; i++) {
    const head = i < 155,
      a = rand() * Math.PI * 2,
      y = rand() * 2 - 1,
      r = Math.sqrt(1 - y * y);
    const x = r * Math.sin(a),
      z = r * Math.cos(a);
    if (head && z < -0.66 && y < 0.36) continue;
    fibers.push([
      x * (head ? 0.246 : 0.4),
      (head ? 0.82 : 0.4) + y * (head ? 0.255 : 0.48),
      z * (head ? 0.24 : 0.345),
      0.023 + rand() * 0.06,
      0.065 + rand() * 0.18,
      0.03,
      tones[Math.floor(rand() * tones.length)],
      -z * 0.57 + rand() * 0.4,
      rand() * 3,
      x * 0.65 + rand() * 0.4
    ]);
  }
  batch(chest, cube, paint(0xffffff), fibers);
  const patch = group(chest);
  for (const z of [-0.31, 0.31]) part(patch, 0, 0.91, z, 0.145, 0.05, 0.055, 0x9ae4c1);
  for (const x of [-0.41, 0.41]) part(patch, x, 0.52, 0, 0.06, 0.075, 0.19, 0x9ae4c1);
  const shadow = part(suit, 0, 0.008, 0, 1.15, 0.025, 0.66, 0x221f19, ball);
  shadow.castShadow = false;
  suit.pose = (o, time, friend) => {
    patch.visible = friend;
    chest.rotation.z = o.flinch ? 0.24 : 0;
    rifle.scale.z = o.pistol ? 0.29 : 1;
    chest.rotation.x = o.eyeHeight < 0.8 ? -1.25 : o.pitch * 0.6;
    gear.scale.y = o.eyeHeight < 0.8 ? 0.45 : o.eyeHeight / 1.65;
    gear.position.y = o.eyeHeight < 0.8 ? -0.045 : 0;
    legs[0].rotation.x = Math.sin(time * 11) * Math.min(0.65, o.speed * 0.09);
    legs[1].rotation.x = -legs[0].rotation.x;
    suit.rotation.y = -o.yaw;
  };
  return suit;
}

export function weapon() {
  const root = new T.Group(),
    rifle = group(root),
    pistol = group(root);
  const steel = 0x282c2a,
    wood = 0x74412a;
  const barrel = (x, y, z, r, l, color) => part(rifle, x, y, z, r, l, r, color, tube, Math.PI / 2);
  const walnut = paint(wood);
  walnut.map = surface(random(94));
  walnut.map.repeat.set(0.45, 5);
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
  const bolt = group(rifle, 0.04, 0, -0.35);
  part(bolt, 0.042, -0.01, 0, 0.1, 0.018, 0.018, 0x898573, cube, 0, 0, -0.25);
  part(bolt, 0.1, -0.028, 0, 0.048, 0.048, 0.048, steel, ball);
  for (let i = 0; i < 11; i++) {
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
  }
  const arm = (g, s, x, y, z) => {
    part(g, x + s * 0.08, y - 0.092, z + 0.28, 0.16, 0.175, 0.63, 0x505538, ball, -0.33, -s * 0.3);
    part(g, x, y, z, 0.135, 0.16, 0.2, 0x2d3026, ball);
    const fibres = [],
      rand = random(32);
    for (let i = 0; i < 120; i++) {
      const k = rand(),
        a = rand() * 6.28;
      fibres.push([
        x + s * k * 0.13 + 0.068 * Math.sin(a),
        y - 0.2 * k + 0.078 * Math.cos(a),
        z + k * 0.5,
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
  arm(rifle, -1, -0.091, -0.13, -0.685);
  const wound = part(rifle, -0.154, -0.145, -0.52, 0.071, 0.036, 0.1, 0x762d21, ball);
  const grip = group(rifle);
  arm(grip, 1, 0.035, -0.13, -0.26);
  const gunmetal = 0x494e50,
    black = 0x14181a,
    edge = 0x88887a;
  barrel(0, 0, -0.285, 0.069, 0.122, gunmetal);
  for (const z of [-0.233, -0.311, -0.339, -0.36]) barrel(0, 0, z, 0.071, 0.004, edge);
  for (const side of [-1, 1]) {
    part(rifle, side * 0.047, -0.016, -0.315, 0.011, 0.026, 0.235, steel);
    for (let i = 0; i < 4; i++)
      part(rifle, side * 0.048, 0.003, -0.25 - i * 0.035, 0.009, 0.006, 0.009, edge, tube);
  }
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
  part(pistol, 0, -0.119, -0.409, 0.078, 0.17, 0.096, steel, cube, -0.15);
  part(pistol, 0, -0.203, -0.396, 0.088, 0.016, 0.107, black);
  part(pistol, 0, -0.077, -0.522, 0.021, 0.071, 0.013, black, cube, -0.3);
  part(pistol, 0, -0.105, -0.489, 0.021, 0.012, 0.094, black);
  part(pistol, 0, -0.068, -0.48, 0.012, 0.052, 0.013, gunmetal, cube, 0.18);
  part(pistol, -0.042, -0.03, -0.435, 0.01, 0.014, 0.068, black);
  part(pistol, -0.043, -0.052, -0.444, 0.011, 0.016, 0.016, edge, tube, 0, 0, Math.PI / 2);
  for (let j = 0; j < 5; j++) part(pistol, 0, -0.05, -0.559 - j * 0.014, 0.069, 0.01, 0.009, black);
  arm(pistol, 1, 0.06, -0.141, -0.431);
  for (let i = 0; i < 3; i++)
    part(pistol, -0.018, -0.118 - i * 0.027, -0.451, 0.094, 0.039, 0.067, 0x444534, ball);

  // Recess the brass cases in a window on the left side of each magazine.
  function magazine(parent, x, y, z, count, pitch, length) {
    const mag = group(parent, x, y, z);
    part(mag, 0.018, 0, 0, 0.044, count * pitch + 0.02, length + 0.014, gunmetal);
    part(mag, -0.005, 0, 0, 0.005, count * pitch, length, black);
    for (const sign of [-1, 1]) {
      part(mag, -0.009, (sign * (count * pitch + 0.013)) / 2, 0, 0.012, 0.009, length + 0.014, steel);
      part(mag, -0.009, 0, (sign * (length + 0.006)) / 2, 0.015, count * pitch, 0.006, steel);
    }
    const cases = [];
    for (let i = 0; i < count; i++) {
      const round = group(mag, -0.011, (count / 2 - i - 0.5) * pitch, 0);
      const diameter = pitch * 0.79;
      part(round, 0, 0, 0, diameter, length * 0.83, diameter, 0xeac368, tube, Math.PI / 2);
      part(
        round,
        0,
        0,
        -length * 0.44,
        diameter * 0.72,
        length * 0.17,
        diameter * 0.72,
        0xbd6a3a,
        tube,
        Math.PI / 2
      );
      part(round, 0, 0, length * 0.43, diameter * 1.05, 0.004, diameter * 1.05, 0xffd986, tube, Math.PI / 2);
      cases.push(round);
    }
    return (remaining, drop) => {
      mag.position.y = y - drop * 0.08;
      cases.forEach((round, i) => (round.visible = i < remaining));
    };
  }
  const rifleMag = magazine(rifle, -0.057, -0.08, -0.477, 5, 0.021, 0.127);
  const pistolMag = magazine(pistol, -0.045, -0.124, -0.39, 10, 0.013, 0.077);
  root.update = (swap, ads, walk, bob, kick, reload, prone, self) => {
    wound.visible = self.wounded;
    rifleMag(self.rifle, self.pistol ? 0 : reload);
    pistolMag(self.sidearm, self.pistol ? reload : 0);
    slide.position.z = (self.sidearm === 0 ? 1 : kick ** 4) * 0.044;
    const shoulder = ads * (1 - swap);
    rifle.position.set(
      0.213 * (1 - shoulder) - 0.49 * swap,
      -0.174 + 0.015 * shoulder - 0.09 * swap - 0.08 * reload - 0.02 * prone,
      -0.185 + 0.19 * shoulder
    );
    rifle.rotation.set(
      0.13 * kick - 0.35 * swap - 0.49 * reload,
      0.095 * (1 - shoulder) - 0.35 * swap,
      0.12 * swap - 0.37 * reload - 0.08 * (1 - shoulder)
    );
    bolt.position.z = -0.35 + kick * 0.072;
    pistol.position.set(0.21 * (1 - ads), -0.6 + swap * 0.49 + ads * 0.05 - 0.06 * reload, -0.185);
    pistol.rotation.set(0.16 * kick, 0.1 * (1 - ads), -0.25 * reload - 0.1 * (1 - ads));
    pistol.visible = swap > 0.01;
    grip.visible = swap < 0.25;
    root.position.set(walk * 0.009, bob * 0.011, kick * 0.04);
  };
  return root;
}

function surface(rand) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#bdbdbd';
  ctx.fillRect(0, 0, 512, 512);
  for (let n = 0; n < 44000; n++) {
    const size = n < 1500 ? rand() * 26 : rand() * 2.5;
    ctx.fillStyle = `rgba(${rand() > 0.42 ? '255,255,255' : '0,0,0'},${n < 1500 ? 0.055 : rand() * 0.31})`;
    ctx.fillRect(rand() * 512, rand() * 512, size, size * 0.72);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function sky(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(470, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { storm: { value: 0 } },
      vertexShader: `varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
      uniform float storm;
      float hash(vec2 p){return fract(sin(dot(p,vec2(51.42,28.2)))*43758.5);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(dir);
        float h=max(0.,d.y);
        vec2 q=d.xz*3./(h+.085);
        float n=noise(q)*.54+noise(q*2.13)*.26+noise(q*5.)*.14+noise(q*12.)*.06;
        float s=max(dot(d,normalize(vec3(.46,.205,-1.))),0.);
        vec3 c=mix(vec3(.85,.65,.445),vec3(.096,.166,.188),smoothstep(0.,.53,h));
        c=mix(c,vec3(.25,.264,.245),smoothstep(.39,.78,n)*min(1.,h*6.));
        c+=vec3(1.,.59,.25)*(pow(s,9.)*.37+pow(s,260.)*.84+smoothstep(.99938,.9995,s));
        gl_FragColor=vec4(mix(c,vec3(.235,.283,.29),storm*.78),1.);
        #include <colorspace_fragment>
      }`
    })
  );
  sky.renderOrder = 99;
  scene.add(sky);
  return sky;
}

// Chip the edges of a subdivided block, keeping broad faces against the collision volume.
function outcrop() {
  const stone = new T.BoxGeometry(1, 1, 1, 4, 6, 4).toNonIndexed();
  const p = stone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const noise = Math.sin(x * 37 + y * 51 + z * 23);
    const edge = (Math.abs(x) + Math.abs(z)) ** 6;
    const bevel = 1 - 0.12 * edge - 0.042 * noise;
    p.setXYZ(i, x * bevel, y - 0.016 * noise - 0.023 * edge, z * bevel);
  }
  stone.computeVertexNormals();
  return stone;
}

export function world(map) {
  const scene = new T.Scene(),
    rand = random(1996),
    dome = sky(scene);
  const sun = new T.DirectionalLight(0xffdfa9, 2.25);
  sun.position.set(42, 54, -65);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -83, right: 83, top: 75, bottom: -75, far: 245 });
  sun.shadow.normalBias = 0.045;
  scene.add(sun, sun.target, new T.HemisphereLight(0xdce9ed, 0x978465, 1.78));
  scene.fog = new T.FogExp2(0xdbc9aa, 0.0105);
  const grit = surface(rand);
  const concrete = new T.MeshLambertMaterial({ map: grit });
  const span = map.right - map.left + 20;
  const length = 2 * map.depth + 24;
  const geo = new T.PlaneGeometry(span, length, span, length);
  geo.rotateX(-Math.PI / 2);
  geo.translate((map.right + map.left) / 2, 0, 0);
  const pos = geo.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    pos.setY(i, ground(x, z));
    const trail = Math.abs(Math.sin(0.16 * x + Math.sin(z * 0.12) * 0.5)) < 0.25;
    const yard = Math.abs(x + 72) < 19 && Math.abs(z) < 21;
    const rock = x > 36 || z < -50 || ground(x, z) > 10;
    const tone = new T.Color(
      yard ? 0x777977 : rock ? (trail ? 0xb39b7c : 0x77726b) : trail ? 0x928062 : 0x666442
    ).multiplyScalar(0.73 + rand() * 0.36);
    colors.push(tone.r, tone.g, tone.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const gravel = grit.clone();
  gravel.repeat.set(span / 9, length / 9);
  const terrain = new T.Mesh(geo, new T.MeshLambertMaterial({ map: gravel, vertexColors: true }));
  part(scene, 0, -3, 0, 410, 1, 350, 0x514c36).castShadow = false;
  terrain.receiveShadow = true;
  scene.add(terrain);

  const boxes = [],
    rocks = [],
    trees = [],
    trunks = [],
    poles = [],
    flags = [];
  for (const b of map.blocks) {
    const { x, z, w, d, bottom, top, kind } = b;
    const h = top - bottom,
      y = (top + bottom) / 2,
      crate = kind === 'crate',
      freight = kind === 'container';
    if (kind === 'rock') {
      rocks.push([x, y, z, w, h, d, rand() < 0.5 ? 0x77726d : 0x696862, 0, rand() < 0.5 ? Math.PI : 0]);
      continue;
    }
    if (kind === 'roof') {
      boxes.push([x, y, z, w, h, d, 0x494f50]);
      for (let i = -18; i <= 18; i += 6) {
        boxes.push([x, bottom - 0.3, z + i, w, 0.6, 0.24, 0x633425]);
        for (const dx of [-9, 9]) boxes.push([x + dx, bottom - 0.65, z + i, 3, 0.09, 0.24, 0xffeac1]);
      }
      continue;
    }
    if (kind === 'factory') {
      boxes.push([x, y, z, w, h, d, 0xab9381]);
      for (const side of [-1, 1]) {
        boxes.push([x + side * (w / 2 - 0.14), y, z, 0.29, h, d + 0.08, 0x4a4440]);
        boxes.push([x, top - 2, z + (side * d) / 2, w, 0.58, 0.09, 0x853c27]);
      }
      for (let k = 1; k < 6; k++) boxes.push([x, k, z, w + 0.02, 0.03, d + 0.02, 0x514843]);
      continue;
    }
    const color = freight ? (x > 0 ? 0x984f32 : 0x52696a) : crate ? 0x7e693d : 0x939083;
    boxes.push([x, y, z, w, h, d, color]);
    if (kind === 'bunker') {
      for (let i = 1; i < 6; i++) {
        boxes.push([x, top - i * 0.93, z, w + 0.02, 0.035, d + 0.02, 0x49493f]);
        for (const side of [-1, 1])
          boxes.push([x + side * w * 0.34, top - i * 0.93 + 0.22, z, 0.09, 0.09, d + 0.04, 0x3a3934]);
      }
    }
    if (crate)
      for (let i = 1; i < 6; i++) boxes.push([x, top - i * 0.31, z, w + 0.02, 0.025, d + 0.02, 0x332e25]);
    if (freight) {
      for (let k = -Math.max(w, d) / 2 + 0.2; k < Math.max(w, d) / 2; k += 0.39)
        boxes.push([
          x + (w > d ? k : 0),
          y,
          z + (d > w ? k : 0),
          w > d ? 0.1 : w + 0.12,
          h,
          d > w ? 0.1 : d + 0.12,
          color
        ]);
    }
    boxes.push([x, top - 0.17, z, w + 0.08, 0.14, d + 0.08, crate ? 0x473f2f : 0x676758]);
    for (const side of [-1, 1]) {
      if (crate || freight) boxes.push([x + side * (w / 2 - 0.24), y, z, 0.16, h, d + 0.1, 0x433d30]);
      else {
        boxes.push([x + side * (w / 2 - 0.32), top - 0.66, z, 0.21, 0.73, d + 0.04, 0xcf8734]);
        boxes.push([x, top - 0.84, z + side * (d / 2 + 0.02), w, 0.043, 0.04, 0x484843]);
      }
    }
    if (!crate && kind !== 'bunker' && rand() < 0.42) {
      poles.push([x, top + 0.72, z, 0.057, 1.8, 0.057, 0x3a372e]);
      flags.push([x, top + 1.41, z]);
    }
  }
  // Fenced perimeter, broken industrial skyline and multiple layers of ridges.
  function fence(x, z, dx, dz) {
    const n = Math.hypot(dx, dz) / 4;
    for (let i = 0; i < n; i++) {
      const a = x + (dx * i) / n,
        b = z + (dz * i) / n;
      const y = ground(a, b),
        rise = ground(a + dx / n, b + dz / n) - y;
      boxes.push([a, y + 0.9, b, 0.14, 3.5, 0.14, 0x544e42]);
      for (const offset of [0.55, 1.5, 2.35])
        boxes.push([
          a + dx / n / 2,
          y + rise / 2 + offset,
          b + dz / n / 2,
          dx ? 4 : 0.045,
          0.045,
          dz ? 4 : 0.045,
          0x38342e,
          dz ? -Math.atan(rise / 4) : 0,
          0,
          dx ? Math.atan(rise / 4) : 0
        ]);
    }
  }
  for (const side of [-1, 1]) {
    fence(side < 0 ? map.left : map.right, -50, 0, 100);
    if (map.depth > 50) {
      fence(map.left, side * 50, 72, 0);
      fence(36, side * 50, 72, 0);
      fence(-36, side * map.depth, 72, 0);
      for (const x of [-36, 36]) fence(x, side < 0 ? -map.depth : 50, 0, map.depth - 50);
    } else fence(map.left, side * 50, map.right - map.left, 0);
    for (let i = 0; i < 17; i++) {
      const x = rand() * 238 - 119,
        z = side * (map.depth + 14 + rand() * 20),
        h = 5 + rand() * 11;
      boxes.push([x, h / 2 - 3, z, 13, h, 9, 0x635f54]);
      for (let j = 0; j < 5; j++)
        boxes.push([x - 4.8 + 2.4 * j, h - 5, z - side * 4.55, 1.35, 1.5, 0.1, 0x262a25]);
      poles.push([x + 3, h - 1, z, 0.73, 6, 0.73, 0x514939]);
    }
  }
  for (let i = 0; i < 950; i++) {
    const x = rand() * 310 - 155,
      z = (rand() * 2 - 1) * (map.depth + 41);
    if (inside(map, x, z, -3)) continue;
    const y = x < map.left - 10 || x > map.right + 10 || Math.abs(z) > map.depth + 12 ? -2.5 : ground(x, z),
      h = 3 + rand() * 14;
    trunks.push([x, y + h * 0.26, z, 0.28, h * 0.68, 0.28, 0x352e22]);
    for (let k = 0; k < 5; k++) {
      const r = h * (0.34 - 0.05 * k);
      trees.push([x, y + h * (0.34 + 0.13 * k), z, r, h * 0.36, r, k > 2 ? 0x414c35 : 0x222f25, 0, i + k]);
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    const ridge = [],
      index = [];
    for (let i = 0; i <= 320; i++) {
      const a = (i * Math.PI) / 160,
        r = 123 + layer * 37 + rand() * 16;
      const y = 10 + layer * 15 + Math.sin(a * 9 + layer) * 9 + Math.sin(a * 19) * 4 + rand() * 7;
      ridge.push(Math.sin(a) * r, -5, Math.cos(a) * r, Math.sin(a) * r, y, Math.cos(a) * r);
      const n = i * 2;
      if (i) index.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
    const cliff = new T.BufferGeometry();
    cliff.setAttribute('position', new T.Float32BufferAttribute(ridge, 3));
    cliff.setIndex(index);
    cliff.computeVertexNormals();
    scene.add(
      new T.Mesh(cliff, new T.MeshLambertMaterial({ color: 0x595748, side: T.DoubleSide, flatShading: true }))
    );
  }
  batch(scene, cube, concrete, boxes).castShadow = true;
  if (rocks.length) batch(scene, outcrop(), concrete, rocks).castShadow = true;
  batch(scene, tube, concrete, poles);
  clusters(scene, cone, concrete, trees);
  clusters(scene, cube, concrete, trunks);
  const rubble = [];
  for (let i = 0; i < (map.right - map.left) * 10; i++) {
    const x = map.left + rand() * (map.right - map.left),
      z = (rand() * 2 - 1) * map.depth;
    if (!inside(map, x, z) || (Math.abs(x + 72) < 18 && Math.abs(z) < 21)) continue;
    const size = 0.07 + rand() ** 3 * (x > 36 ? 0.56 : 0.23);
    rubble.push([
      x,
      ground(x, z),
      z,
      size * 1.4,
      size * 0.58,
      size,
      rand() > 0.5 ? 0x66655c : 0x897d69,
      rand() * 0.5,
      rand() * 6
    ]);
  }
  clusters(scene, new T.IcosahedronGeometry(0.5, 0), concrete, rubble);
  const fabric = batch(
    scene,
    cube,
    paint(0xed702f),
    flags.map(([x, y, z]) => [x, y, z, 1, 0.19, 0.04, 0xffffff])
  );
  const blades = [];
  for (let i = 0; i < ((map.right - map.left) * 72 * map.depth) / 50; i++) {
    const x = map.left + rand() * (map.right - map.left),
      z = (rand() * 2 - 1) * map.depth;
    if (!inside(map, x, z) || (Math.abs(x + 72) < 18 && Math.abs(z) < 21)) continue;
    const tall = Math.sin(x * 0.61 + Math.cos(z * 0.26)) + Math.sin(z * 0.47) > 0.92;
    for (let k = 0; k < (tall ? 13 : 3); k++) {
      const bx = x + rand() - 0.5,
        bz = z + rand() - 0.5,
        h = (0.4 + rand() * 0.65) * (tall ? 1.1 : 0.33);
      blades.push([
        bx,
        ground(bx, bz) + h * 0.41,
        bz,
        0.045 + rand() * 0.075,
        h,
        0.05,
        rand() < 0.5 ? 0x777239 : 0x999054,
        rand() - 0.5,
        rand() * 3,
        rand() - 0.5
      ]);
    }
  }
  const grassMat = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const gust = { value: 0 };
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.gust = gust;
    shader.vertexShader =
      'uniform float gust;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x += gust * (position.y+.5) * 2.;'
      );
  };
  clusters(scene, new T.PlaneGeometry(1, 1), grassMat, blades);
  const drops = new Float32Array(3000);
  for (let i = 0; i < drops.length; i++) drops[i] = rand() * 28 - 14;
  const rainGeo = new T.BufferGeometry();
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3));
  const rain = new T.Points(
    rainGeo,
    new T.PointsMaterial({ color: 0xeeeeee, size: 0.048, transparent: true })
  );
  scene.add(rain);
  const dummy = new T.Object3D();
  scene.update = (camera, t, wind, rainfall, visibility, menu) => {
    dome.position.copy(camera.position);
    dome.material.uniforms.storm.value = rainfall;
    sun.intensity = 2.25 - rainfall * 1.52;
    scene.fog.density = menu ? 0.008 : 1.15 / visibility;
    scene.fog.color.set(0xdbc9aa).lerp(new T.Color(0x8a9ca2), rainfall);
    gust.value = wind * (0.81 + Math.sin(t * 5) * 0.19);
    flags.forEach(([x, y, z], i) => {
      dummy.scale.set(0.15 + Math.abs(wind) * 1.3, 0.18, 0.05);
      dummy.rotation.z = wind * 0.23 * Math.sin(t * 8 + i);
      dummy.position.set(x + Math.sign(wind) * dummy.scale.x * 0.5, y, z);
      dummy.updateMatrix();
      fabric.setMatrixAt(i, dummy.matrix);
    });
    fabric.instanceMatrix.needsUpdate = true;
    rain.visible = rainfall > 0.01;
    if (rain.visible) {
      rain.material.opacity = rainfall * 0.63;
      rain.position.copy(camera.position);
      rain.position.y -= (t * 12) % 7;
    }
  };
  scene.dispose = () => {
    scene.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose();
      if (obj.geometry && ![cube, ball, cone, tube].includes(obj.geometry)) obj.geometry.dispose();
    });
    for (const mat of [concrete, terrain.material, dome.material, grassMat, rain.material]) mat.dispose();
    grit.dispose();
    gravel.dispose();
    sun.shadow.dispose();
  };
  return scene;
}
