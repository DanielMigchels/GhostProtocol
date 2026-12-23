import * as T from './vendor/three.module.js';

export const ground = (x, z) =>
  1.65 * Math.sin(x * 0.108) * Math.cos(z * 0.079) + 0.65 * Math.sin(z * 0.15 + x * 0.05);
export const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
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
  part(rifle, 0, -0.067, -0.49, 0.102, 0.125, 0.74, wood);
  part(rifle, 0, -0.055, -0.12, 0.13, 0.18, 0.38, 0x59301e, ball, -0.25);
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
  arm(rifle, -1, -0.06, -0.112, -0.655);
  const wound = part(rifle, -0.127, -0.145, -0.52, 0.071, 0.036, 0.1, 0x762d21, ball);
  const grip = group(rifle);
  arm(grip, 1, 0.035, -0.13, -0.26);
  part(pistol, 0, 0, -0.48, 0.074, 0.091, 0.27, steel);
  part(pistol, 0, -0.102, -0.415, 0.068, 0.16, 0.09, 0x151916, cube, -0.24);
  part(pistol, 0, 0.054, -0.58, 0.016, 0.021, 0.018, 0x141816);
  arm(pistol, 1, 0, -0.108, -0.41);
  root.update = (swap, ads, walk, bob, kick, reload, prone, wounded) => {
    wound.visible = wounded;
    rifle.position.set(
      0.185 * (1 - ads) - 0.49 * swap,
      -0.205 + 0.1 * ads - 0.09 * swap - 0.12 * reload - 0.046 * prone,
      -0.14
    );
    rifle.rotation.set(
      0.13 * kick - 0.35 * swap - 0.49 * reload,
      0.105 * (1 - ads) - 0.35 * swap,
      0.12 * swap - 0.37 * reload
    );
    bolt.position.z = -0.35 + kick * 0.072;
    pistol.position.set(0.155 * (1 - ads), -0.63 + swap * 0.47 + ads * 0.105 - 0.1 * reload, 0);
    pistol.rotation.set(0.16 * kick, 0.17 * (1 - ads), -0.18 * reload);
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
  const geo = new T.PlaneGeometry(span, 124, span, 124);
  geo.rotateX(-Math.PI / 2);
  geo.translate((map.right + map.left) / 2, 0, 0);
  const pos = geo.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    pos.setY(i, ground(x, z));
    const trail = Math.abs(Math.sin(0.16 * x + Math.sin(z * 0.12) * 0.5)) < 0.25;
    const tone = new T.Color(trail ? 0x928062 : 0x666442).multiplyScalar(0.73 + rand() * 0.36);
    colors.push(tone.r, tone.g, tone.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const gravel = grit.clone();
  gravel.repeat.set(span / 9, 13);
  const terrain = new T.Mesh(geo, new T.MeshLambertMaterial({ map: gravel, vertexColors: true }));
  part(scene, 0, -3, 0, 410, 1, 350, 0x514c36).castShadow = false;
  terrain.receiveShadow = true;
  scene.add(terrain);

  const boxes = [],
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
    const color = freight ? (x > 0 ? 0x984f32 : 0x52696a) : crate ? 0x7e693d : 0x939083;
    boxes.push([x, y, z, w, h, d, color]);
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
    for (const side of [-1, 1]) {
      boxes.push([x, top - 0.17, z, w + 0.08, 0.14, d + 0.08, crate ? 0x473f2f : 0x676758]);
      if (crate || freight) boxes.push([x + side * (w / 2 - 0.24), y, z, 0.16, h, d + 0.1, 0x433d30]);
      else {
        boxes.push([x + side * (w / 2 - 0.32), top - 0.66, z, 0.21, 0.73, d + 0.04, 0xcf8734]);
        boxes.push([x, top - 0.84, z + side * (d / 2 + 0.02), w, 0.043, 0.04, 0x484843]);
      }
    }
    if (!crate && rand() < 0.42) {
      poles.push([x, top + 0.72, z, 0.057, 1.8, 0.057, 0x3a372e]);
      flags.push([x, top + 1.41, z]);
    }
  }
  // Fenced perimeter, broken industrial skyline and multiple layers of ridges.
  for (const side of [-1, 1]) {
    for (let x = map.left; x <= map.right; x += 4)
      boxes.push([x, ground(x, side * 50), side * 50, 0.155, 5, 0.15, 0x554c37]);
    for (let z = -50; z <= 50; z += 4) {
      const x = side < 0 ? map.left : map.right;
      boxes.push([x, ground(x, z), z, 0.15, 5, 0.155, 0x554c37]);
    }
    for (const y of [0, 1, 2]) {
      boxes.push([(map.left + map.right) / 2, y, side * 50, map.right - map.left, 0.045, 0.045, 0x423e32]);
      boxes.push([side < 0 ? map.left : map.right, y, 0, 0.045, 0.045, 100, 0x423e32]);
    }
    for (let i = 0; i < 17; i++) {
      const x = rand() * 238 - 119,
        z = side * (64 + rand() * 20),
        h = 5 + rand() * 11;
      boxes.push([x, h / 2 - 3, z, 13, h, 9, 0x635f54]);
      for (let j = 0; j < 5; j++)
        boxes.push([x - 4.8 + 2.4 * j, h - 5, z - side * 4.55, 1.35, 1.5, 0.1, 0x262a25]);
      poles.push([x + 3, h - 1, z, 0.73, 6, 0.73, 0x514939]);
    }
  }
  for (let i = 0; i < 950; i++) {
    const x = rand() * 310 - 155,
      z = rand() * 182 - 91;
    if (x > map.left - 2 && x < map.right + 2 && Math.abs(z) < 53) continue;
    const y = ground(x, z),
      h = 3 + rand() * 14;
    trunks.push([x, y + h * 0.26, z, 0.28, h * 0.68, 0.28, 0x352e22]);
    for (let k = 0; k < 3; k++) {
      const r = h * (0.34 - 0.064 * k);
      trees.push([x, y + h * (0.47 + 0.16 * k), z, r, h * 0.6, r, k === 2 ? 0x414c35 : 0x222f25]);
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
  batch(scene, tube, concrete, poles);
  clusters(scene, cone, concrete, trees);
  clusters(scene, cube, concrete, trunks);
  const fabric = batch(
    scene,
    cube,
    paint(0xed702f),
    flags.map(([x, y, z]) => [x, y, z, 1, 0.19, 0.04, 0xffffff])
  );
  const blades = [];
  for (let i = 0; i < (map.right - map.left) * 72; i++) {
    const x = map.left + rand() * (map.right - map.left),
      z = rand() * 100 - 50;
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
