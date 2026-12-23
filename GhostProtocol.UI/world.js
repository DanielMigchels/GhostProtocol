import * as T from './vendor/three.module.js';
import { growthAt, vegetation } from './vegetation.js';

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
// Rifle bolt timing, matching the server: the sight stays up briefly, then the bolt is worked off the scope.
export const BOLT = { hold: 0.18, cycle: 0.8, length: 0.98 };
// 0 to 1 through the bolt work from the seconds of bolt left, 0 while the sight is still up, 1 when done.
export const boltCycle = (left) =>
  left > 0 ? clamp((BOLT.length - left - BOLT.hold) / BOLT.cycle, 0, 1) : 1;
const cube = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const materials = new Map();
function paint(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.83 }));
  return materials.get(color);
}
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// Batch repeated scenery into one draw per geometry.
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

function clusters(parent, geo, material, items, castShadow = false) {
  const cells = new Map();
  for (const item of items) {
    const key = Math.floor(item[0] / 24) * 100 + Math.floor(item[2] / 24);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(item);
  }
  for (const cell of cells.values()) batch(parent, geo, material, cell).castShadow = castShadow;
}

function surface(rand) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(512, 512);
  const values = new Float32Array(512 * 512);
  // Periodic value noise at several scales, from broad damp stains down to aggregate.
  for (let cells = 4; cells <= 512; cells *= 2) {
    const field = Float32Array.from({ length: cells * cells }, () => rand() - 0.5);
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        const u = (x * cells) / 512,
          v = (y * cells) / 512,
          i = Math.floor(u),
          j = Math.floor(v);
        const a = i + 1 === cells ? 0 : i + 1,
          b = (j + 1) % cells;
        const first = T.MathUtils.lerp(field[j * cells + i], field[j * cells + a], u - i);
        const last = T.MathUtils.lerp(field[b * cells + i], field[b * cells + a], u - i);
        values[y * 512 + x] += T.MathUtils.lerp(first, last, v - j) * (cells > 128 ? 43 : 32);
      }
  }
  for (let i = 0; i < values.length; i++) {
    const v = 186 + values[i];
    image.data.set([v, v, v, 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  for (let n = 0; n < 4100; n++) {
    const size = 0.25 + rand() ** 4 * 2.9;
    ctx.fillStyle = rand() > 0.48 ? '#31281861' : '#fff9db51';
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, size, size * 0.58, rand() * Math.PI, 0, 6.29);
    ctx.fill();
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
  const stone = new T.BoxGeometry(1, 1, 1, 9, 12, 9);
  const p = stone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const noise = Math.sin(x * 14 + y * 34 + z * 13) * 0.48 + Math.sin(x * 37 + y * 51 + z * 23) * 0.23;
    const edge = (Math.abs(x) + Math.abs(z)) ** 5;
    const bevel = 1 - 0.185 * edge + 0.046 * noise - Math.max(0, y - 0.37) * 0.66;
    p.setXYZ(i, x * bevel, y - 0.017 * noise - 0.028 * edge, z * bevel);
  }
  stone.computeVertexNormals();
  return stone;
}

// Wall panels and joinery are dressed in local coordinates along the long axis of a cover block.
function dressBlock(b, boxes, panels, rand) {
  const { x, z, w, d, top, bottom, kind } = b;
  const along = w >= d,
    width = Math.max(w, d),
    depth = Math.min(w, d);
  const h = top - bottom,
    y = (top + bottom) / 2;
  const exposed = top - ground(x, z) + 1;
  function trim(u, v, f, a, height, c, tint, angle = 0) {
    boxes.push(
      along
        ? [x + u, v, z + f, a, height, c, tint, 0, 0, angle]
        : [x + f, v, z + u, c, height, a, tint, -angle]
    );
  }
  const iron = 0x403d35,
    rust = 0x85472f;
  if (kind === 'roof') {
    boxes.push([x, y, z, w, h, d, 0x424d4b]);
    for (let i = -18; i <= 18; i += 6) {
      for (const level of [0.06, 0.57]) boxes.push([x, bottom - level, z + i, w, 0.09, 0.24, iron]);
      for (let j = -16; j < 17; j += 2)
        boxes.push([x + j, bottom - 0.32, z + i, 2.08, 0.075, 0.105, rust, 0, 0, j % 4 ? -0.255 : 0.255]);
      for (const dx of [-9, 9]) {
        boxes.push([x + dx, bottom - 0.68, z + i, 2.45, 0.14, 0.39, 0x42413b]);
        boxes.push([x + dx, bottom - 0.766, z + i, 2.32, 0.042, 0.29, 0xffedc1]);
      }
    }
    for (const s of [-1, 1]) {
      boxes.push([x, top - 0.19, z + (s * d) / 2, w, 0.38, 0.1, rust]);
      boxes.push([x + (s * w) / 2, top - 0.19, z, 0.1, 0.38, d, rust]);
    }
    return;
  }
  if (kind === 'factory') {
    boxes.push([x, y, z, w, h, d, 0xaa8a72]);
    trim(0, 0.51, 0, width + 0.04, 1.02, depth + 0.05, 0x575950);
    trim(0, 1.13, 0, width + 0.045, 0.17, depth + 0.062, 0xc3914c);
    if (width > 3) {
      const bays = Math.round(width / 4),
        step = width / bays;
      for (let i = 0; i <= bays; i++) {
        const u = ((i - bays / 2) * (width - 0.21)) / bays;
        trim(u, top / 2, 0, 0.205, top, depth + 0.14, iron);
        trim(u, 0.64, 0, 0.28, 1.28, depth + 0.18, 0x464338);
      }
      for (const side of [-1, 1]) {
        const f = (side * depth) / 2;
        for (let i = 0; i < bays; i++) {
          const u = (i + 0.5 - bays / 2) * step;
          trim(u, 4.88, f, step - 0.4, 1.95, 0.095, iron);
          for (let j = 0; j < 5; j++)
            for (let k = 0; k < 2; k++) {
              const pane = (step - 0.5) / 5;
              trim(
                u + (j - 2) * pane,
                4.43 + 0.9 * k,
                f + side * 0.05,
                pane - 0.044,
                0.849,
                0.022,
                rand() < 0.17 ? 0x333c3b : k ? 0x647372 : 0x495855
              );
            }
          trim(u, 3.86, f, step - 0.27, 0.092, 0.28, 0x4f4338);
          for (let j = 0; j < 7; j++) trim(u + ((j - 3) * step) / 8, 2.52, f, 0.031, 2.43, 0.059, 0x776552);
        }
        trim(0, 6.19, f, width, 0.23, 0.15, rust);
        trim(0, 3.55, f, width, 0.14, 0.09, rust);
      }
    }
    return;
  }
  const freight = kind === 'container',
    crate = kind === 'crate';
  if (freight) {
    const tint = x > 0 ? 0x93503a : 0x476665;
    boxes.push([x, y, z, w, h, d, tint]);
    for (let u = -width / 2 + 0.22; u < width / 2 - 0.12; u += 0.315)
      trim(u, y, 0, 0.125, h - 0.14, depth + 0.075, x > 0 ? 0x7d4233 : 0x385452);
    for (const s of [-1, 1]) {
      trim(s * (width / 2 - 0.072), y, 0, 0.145, h, depth + 0.12, iron);
      for (const k of [-1, 1]) {
        trim(s * (width / 2 + 0.014), y, k * depth * 0.25, 0.035, h - 0.15, depth * 0.5 - 0.06, tint);
        for (const n of [0.12, 0.38]) {
          trim(s * (width / 2 + 0.054), y, k * depth * n, 0.045, h - 0.18, 0.046, 0x9a9381);
          trim(s * (width / 2 + 0.082), top - 1.88, k * depth * n, 0.027, 0.053, 0.31, iron);
        }
      }
      trim(-width * 0.31, top - 0.53, s * (depth / 2 + 0.045), 0.56, 0.29, 0.018, 0xd9bf83);
    }
    trim(0, top - 0.075, 0, width + 0.09, 0.15, depth + 0.1, iron);
    return;
  }
  if (crate) {
    boxes.push([x, y, z, w, h, d, 0x856743]);
    const rows = Math.ceil(width / 1.6),
      step = width / rows;
    for (let i = 0; i <= rows; i++)
      trim(((i - rows / 2) * (width - 0.1)) / rows, y, 0, 0.105, h, depth + 0.094, 0x493e2f);
    for (let i = 0; i < rows; i++) {
      const u = (i + 0.5 - rows / 2) * step;
      for (const s of [-1, 1]) {
        trim(
          u,
          top - 0.68,
          s * (depth / 2 + 0.024),
          Math.hypot(step - 0.16, 1.09),
          0.09,
          0.044,
          0xb69361,
          (i % 2 ? 1 : -1) * Math.atan2(1.09, step - 0.16)
        );
      }
    }
    for (let i = 0; i * 0.24 < exposed; i++)
      trim(0, top - 0.24 * i - 0.06, 0, width + 0.01, 0.018, depth + 0.014, iron);
    for (let i = 0; i <= 2; i++)
      trim(0, top - 1.29 * i - 0.066, 0, width + 0.064, 0.112, depth + 0.107, 0x665032);
    for (const s of [-1, 1])
      for (let i = -depth / 2 + 0.09; i < depth / 2; i += 1.4)
        trim(s * (width / 2 + 0.022), y, i, 0.05, h, 0.11, 0x493e2f);
    return;
  }
  panels.push([x, y, z, w, h, d, rand() < 0.5 ? 0xa8a596 : 0x918f82]);
  trim(0, top - 0.092, 0, width + 0.085, 0.158, depth + 0.075, 0x69695c);
  const n = Math.ceil(width / 2.35);
  for (let i = 1; i < n; i++) trim((i / n - 0.5) * width, y, 0, 0.023, h - 0.03, depth + 0.016, 0x555648);
  for (let i = 1; i * 0.91 < exposed; i++) {
    trim(0, top - i * 0.91, 0, width + 0.014, 0.019, depth + 0.014, 0x585849);
    for (let j = 0; j < n; j++)
      trim(((j + 0.5) / n - 0.5) * width, top - i * 0.91 + 0.16, 0, 0.049, 0.049, depth + 0.016, 0x434436);
  }
  for (const side of [-1, 1])
    trim(side * (width / 2 - 0.2), top - 0.56, 0, 0.128, 0.69, depth + 0.021, 0xb78749);
}

// Cull terrain outside the view (especially the narrow lens pass) without seams at tile boundaries.
function terrainTiles(scene, grid, material) {
  const { widthSegments: width, heightSegments: height } = grid.parameters;
  const vertex = new T.Vector3();
  for (let z = 0; z < height; z += 48) {
    for (let x = 0; x < width; x += 48) {
      const tile = new T.BufferGeometry();
      for (const [name, attribute] of Object.entries(grid.attributes)) tile.setAttribute(name, attribute);
      const endX = Math.min(x + 48, width),
        endZ = Math.min(z + 48, height);
      const indices = [];
      const bounds = new T.Box3();
      for (let row = z; row <= endZ; row++) {
        const start = 6 * (row * width + x);
        if (row < endZ) indices.push(...grid.index.array.subarray(start, start + 6 * (endX - x)));
        for (let col = x; col <= endX; col++) {
          const i = row * (width + 1) + col;
          bounds.expandByPoint(vertex.fromBufferAttribute(grid.attributes.position, i));
        }
      }
      tile.setIndex(indices);
      tile.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
      const mesh = new T.Mesh(tile, material);
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }
}

export function world(map) {
  const scene = new T.Scene(),
    rand = random(1996),
    dome = sky(scene);
  const sun = new T.DirectionalLight(0xffdfa9, 2.25);
  const center = (map.left + map.right) / 2;
  sun.position.set(center + 65, 93, -109);
  sun.target.position.x = center;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const radius = map.depth > 50 ? 133 : map.right - map.left > 72 ? 93 : 69;
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, far: 320 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.045;
  scene.add(sun, sun.target, new T.HemisphereLight(0xdce9ed, 0x978465, 1.78));
  scene.fog = new T.FogExp2(0xdbc9aa, 0.0105);
  const grit = surface(rand);
  const concrete = new T.MeshLambertMaterial({ map: grit });
  // Keep the grain in world metres instead of stretching a single tile over the entire building.
  concrete.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      vec3 n=abs(normal);
      vMapUv=(n.y>0.6?p.xz:n.x>0.6?p.zy:p.xy)*.38;`
    );
  };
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
    const growth = growthAt(x, z);
    const yard = Math.abs(x + 72) < 19 && Math.abs(z) < 21;
    const rock = x > 36 || z < -50 || ground(x, z) > 10;
    const tone = new T.Color(yard ? 0x898b89 : rock ? 0x827c74 : 0x62633d);
    if (!yard) {
      const worn = 0.24 - 0.46 * growth + Math.sin(x * 0.17 + z * 0.09) * 0.17;
      tone.lerp(new T.Color(0x9b856b), clamp(worn + rand() * 0.23, 0, 1));
      tone.multiplyScalar(1 - 0.39 * clamp(growth, 0, 1));
    }
    const shade = map.blocks.some(
      (b) => b.kind !== 'roof' && Math.abs(b.x - x) < b.w / 2 + 0.7 && Math.abs(b.z - z) < b.d / 2 + 0.7
    );
    tone.multiplyScalar((shade ? 0.48 : 0.78) + rand() * 0.28);
    colors.push(tone.r, tone.g, tone.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const gravel = grit.clone();
  gravel.repeat.set(span / 4.2, length / 4.2);
  const soil = new T.MeshStandardMaterial({
    map: gravel,
    bumpMap: gravel,
    bumpScale: 0.016,
    vertexColors: true
  });
  terrainTiles(scene, geo, soil);
  const horizon = new T.Mesh(cube, paint(0x514c36));
  horizon.position.y = -3;
  horizon.scale.set(410, 1, 350);
  scene.add(horizon);

  const boxes = [],
    rocks = [],
    panels = [],
    poles = [],
    flags = [];
  for (const b of map.blocks) {
    const { x, z, w, d, bottom, top, kind } = b;
    const h = top - bottom,
      y = (top + bottom) / 2,
      freight = kind === 'container';
    if (kind === 'rock') {
      rocks.push([x, y, z, w, h, d, rand() < 0.5 ? 0x77726d : 0x696862, 0, rand() < 0.5 ? Math.PI : 0]);
      continue;
    }
    dressBlock(b, boxes, panels, rand);
    if ((freight || kind === 'wall') && rand() < 0.42) {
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
  const ridgeMaterial = new T.MeshLambertMaterial({ color: 0x64675e, side: T.DoubleSide });
  for (let layer = 0; layer < 3; layer++) {
    const ridge = [],
      index = [];
    for (let i = 0; i <= 768; i++) {
      const a = (i * Math.PI) / 384,
        r = 135 + layer * 37 + Math.sin(a * 22 + layer) * 8;
      const y =
        10 +
        layer * 15 +
        Math.sin(a * 9 + layer) * 9 +
        Math.sin(a * 19) * 4 +
        Math.sin(56 * a) * 2 +
        rand() * 1.5;
      ridge.push(Math.sin(a) * r, -5, Math.cos(a) * r, Math.sin(a) * r, y, Math.cos(a) * r);
      const n = i * 2;
      if (i) index.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
    const cliff = new T.BufferGeometry();
    cliff.setAttribute('position', new T.Float32BufferAttribute(ridge, 3));
    cliff.setIndex(index);
    cliff.computeVertexNormals();
    scene.add(new T.Mesh(cliff, ridgeMaterial));
  }
  const cement = new T.MeshStandardMaterial({ map: grit, bumpMap: grit, bumpScale: 0.009, roughness: 0.93 });
  cement.onBeforeCompile = (shader) => {
    concrete.onBeforeCompile(shader);
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvBumpMapUv=vMapUv;'
    );
  };
  batch(scene, cube, cement, panels).castShadow = true;
  clusters(scene, cube, concrete, boxes, true);
  if (rocks.length) batch(scene, outcrop(), concrete, rocks).castShadow = true;
  batch(scene, tube, concrete, poles);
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
  const plants = vegetation(scene, map, random(738), ground, inside, batch);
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
    plants.update(camera, t, wind);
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
    const geometries = new Set();
    scene.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose();
      if (obj.geometry && obj.geometry !== cube && obj.geometry !== tube) geometries.add(obj.geometry);
    });
    for (const geometry of geometries) geometry.dispose();
    plants.dispose();
    for (const mat of [concrete, cement, ridgeMaterial, soil, dome.material, rain.material]) mat.dispose();
    grit.dispose();
    gravel.dispose();
    sun.shadow.dispose();
  };
  return scene;
}
