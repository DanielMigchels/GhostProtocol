import * as T from './vendor/three.module.js';
import { random } from './world.js';

function texture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Draw a shape at every wrapped offset so the texture tiles without seams.
function tiled(w, h, x, y, draw) {
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) draw(x + dx, y + dy);
}

function woodland(stained = false) {
  return texture(256, 256, (g, w, h) => {
    const rand = random(41);
    g.fillStyle = '#77734f';
    g.fillRect(0, 0, w, h);
    for (const [color, count, size] of [
      ['#4c5333', 30, 26],
      ['#5d4a31', 22, 20],
      ['#272a21', 18, 9]
    ])
      for (let i = 0; i < count; i++) {
        const x = rand() * w,
          y = rand() * h,
          r = size * (0.5 + rand()),
          a = rand() * Math.PI;
        g.fillStyle = color;
        for (let k = 0; k < 4; k++) {
          tiled(w, h, x + (rand() - 0.5) * r, y + (rand() - 0.5) * r * 0.6, (px, py) => {
            g.beginPath();
            g.ellipse(px, py, r * 0.7, r * 0.32, a, 0, 7);
            g.fill();
          });
        }
      }
    if (stained) {
      for (let i = 0; i < 320; i++) {
        g.fillStyle = i < 50 ? '#551b12aa' : '#70281a99';
        g.beginPath();
        g.ellipse(
          rand() * w,
          h * (0.32 + (rand() + rand() - 1) * 0.17),
          i < 50 ? 14 : 2,
          2 + rand() * 9,
          rand(),
          0,
          7
        );
        g.fill();
      }
    }
    // Twill weave and wear.
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = `rgba(0,0,0,${0.04 + rand() * 0.05})`;
      g.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(255,240,200,0.07)' : 'rgba(0,0,0,0.08)';
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1);
    }
  });
}

function walnut() {
  return texture(512, 128, (g, w, h) => {
    const rand = random(23);
    g.fillStyle = '#6f4529';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const y0 = rand() * h,
        amp = 2 + rand() * 6,
        freq = 0.004 + rand() * 0.01,
        phase = rand() * 6;
      g.strokeStyle = rand() < 0.7 ? `rgba(38,18,8,${0.15 + rand() * 0.3})` : `rgba(160,110,70,${0.15})`;
      g.lineWidth = 0.6 + rand() * 2.2;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = y0 + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 3.1) * amp * 0.3;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    // Handling wear and scratches through the finish.
    for (let i = 0; i < 24; i++) {
      g.fillStyle = 'rgba(190,140,90,0.08)';
      g.beginPath();
      g.ellipse(rand() * w, rand() * h, 20 + rand() * 50, 6 + rand() * 14, 0, 0, 7);
      g.fill();
    }
    g.strokeStyle = 'rgba(225,190,150,0.35)';
    for (let i = 0; i < 40; i++) {
      const x = rand() * w,
        y = rand() * h;
      g.lineWidth = 0.5 + rand();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rand() - 0.5) * 40, y + (rand() - 0.5) * 6);
      g.stroke();
    }
  });
}

function burlap() {
  return texture(128, 128, (g, w, h) => {
    const rand = random(5);
    g.fillStyle = '#3d3526';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 4) {
      g.fillStyle = `rgb(${130 + rand() * 40},${115 + rand() * 30},${78 + rand() * 25})`;
      g.fillRect(i, 0, 3, h);
    }
    for (let j = 0; j < h; j += 4) {
      g.fillStyle = `rgba(${120 + rand() * 40},${104 + rand() * 30},${70 + rand() * 20},0.85)`;
      for (let i = (j / 4) % 2 ? 0 : 4; i < w; i += 8) g.fillRect(i, j, 4, 3);
    }
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(30,25,15,${rand() * 0.25})`;
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 6, 1);
    }
  });
}

// Face paint and shade cast by the brim.
function facePaint() {
  return texture(128, 64, (g, w, h) => {
    const rand = random(17);
    g.fillStyle = '#94745a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 3 ? '#535738b0' : '#302d2299';
      g.beginPath();
      const x = rand() * w,
        y = h * (0.3 + rand() * 0.5);
      g.ellipse(x, y, 10 + rand() * 18, 3 + rand() * 4, (rand() - 0.5) * 0.8, 0, 7);
      g.fill();
    }
    const shade = g.createLinearGradient(0, 7, 0, 41);
    shade.addColorStop(0, '#100f0be8');
    shade.addColorStop(1, '#100f0b00');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
  });
}

const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

function wear() {
  return once('wear', () =>
    texture(256, 128, (ctx, w, h) => {
      const rand = random(27);
      ctx.fillStyle = '#ececec';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) {
        ctx.fillStyle = i % 2 ? '#0000001d' : '#ffffff44';
        ctx.fillRect(rand() * w, rand() * h, i < 50 ? 6 + rand() * 12 : 1, 1);
      }
    })
  );
}

export function mat(name) {
  return once(`mat:${name}`, () => {
    const S = (o) => new T.MeshStandardMaterial(o);
    switch (name) {
      case 'wood': {
        const map = walnut();
        map.repeat.set(1.6, 6);
        return S({ map, roughness: 0.62 });
      }
      case 'steel':
        return S({ map: wear(), color: 0x5c605d, roughness: 0.46, metalness: 0.32 });
      case 'blued':
        return S({ map: wear(), color: 0x3d4446, roughness: 0.38, metalness: 0.35 });
      case 'bright':
        return S({ color: 0xa5a69d, roughness: 0.32, metalness: 0.45 });
      case 'polymer':
        return S({ color: 0x1d1f1e, roughness: 0.78 });
      case 'rubber':
        return S({ color: 0x141514, roughness: 0.95 });
      case 'glass':
        return S({ color: 0x192e36, roughness: 0.08, metalness: 0.45, emissive: 0x102329 });
      case 'brass':
        return S({ color: 0xdaa64c, roughness: 0.35, metalness: 0.32 });
      case 'primer':
        return S({ color: 0xb8b4a6, roughness: 0.35, metalness: 0.7 });
      case 'burlap': {
        const map = burlap();
        map.repeat.set(2, 0.55);
        return S({ map, color: 0xb6bfaa, roughness: 1, side: T.DoubleSide });
      }
      case 'jute':
        return new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
      case 'camo':
      case 'wound': {
        const map = woodland(name === 'wound');
        map.repeat.set(1.4, 1.1);
        return S({ map, roughness: 0.93 });
      }
      case 'glove':
        return S({ map: wear(), color: 0x4b483b, roughness: 0.82 });
      case 'scarf':
        return S({ map: mat('camo').map, color: 0x9e9c8d, roughness: 1 });
      case 'boot':
        return S({ color: 0x2b2620, roughness: 0.72 });
      case 'webbing':
        return S({ map: wear(), color: 0x55523d, roughness: 0.9 });
      case 'face':
        return S({ map: facePaint(), roughness: 0.6 });
      case 'eye':
        return S({ color: 0x1a1714, roughness: 0.2 });
      case 'marker':
        return S({ color: 0x9ae4c1, roughness: 0.8 });
    }
    throw Error(`Unknown material ${name}`);
  });
}

// Revolve [radius, s] pairs (s rising) around the bore: +s points to the muzzle (-z).
export function lathe(points, segments = 16, axis = 'z') {
  const g = new T.LatheGeometry(
    points.map(([r, s]) => new T.Vector2(Math.max(r, 0), s)),
    segments
  );
  if (axis === 'z') g.rotateX(-Math.PI / 2);
  return g;
}

// A box with rounded edges and corners, centred on the origin.
export function rounded(w, h, d, r, segments = 2) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const iw = w - 2 * r,
    id = d - 2 * r,
    c = Math.min(r * 0.6, iw / 2, id / 2);
  const s = new T.Shape();
  s.moveTo(-iw / 2 + c, -id / 2);
  s.lineTo(iw / 2 - c, -id / 2);
  s.quadraticCurveTo(iw / 2, -id / 2, iw / 2, -id / 2 + c);
  s.lineTo(iw / 2, id / 2 - c);
  s.quadraticCurveTo(iw / 2, id / 2, iw / 2 - c, id / 2);
  s.lineTo(-iw / 2 + c, id / 2);
  s.quadraticCurveTo(-iw / 2, id / 2, -iw / 2, id / 2 - c);
  s.lineTo(-iw / 2, -id / 2 + c);
  s.quadraticCurveTo(-iw / 2, -id / 2, -iw / 2 + c, -id / 2);
  const g = new T.ExtrudeGeometry(s, {
    depth: Math.max(1e-4, h - 2 * r),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: segments,
    curveSegments: segments
  });
  g.rotateX(-Math.PI / 2);
  g.center();
  return g;
}

// Extrude a side profile of [z, y] points (or a ready Shape) across the width of a part.
function profile(points, width, bevel, segments = 2) {
  let shape = points;
  if (Array.isArray(points)) {
    shape = new T.Shape();
    points.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
  }
  const g = new T.ExtrudeGeometry(shape, {
    depth: Math.max(1e-4, width - 2 * bevel),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: segments,
    curveSegments: segments * 3
  });
  g.rotateY(-Math.PI / 2);
  g.translate((width - 2 * bevel) / 2, 0, 0);
  return g;
}

export function tubeAlong(points, radius, segments = 16, radial = 6) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return new T.TubeGeometry(curve, segments, radius, radial, false);
}

// Hanging jute: each strand grows from a surface point along its normal, then droops under its own weight.
// Entries are [x, y, z, nx, ny, nz, length, width, colour, curl].
export function jute(list, segments = 3) {
  const pos = [],
    nor = [],
    col = [],
    idx = [];
  const c = new T.Color(),
    d = new T.Vector3(),
    side = new T.Vector3(),
    n = new T.Vector3(),
    p = new T.Vector3();
  for (const [x, y, z, nx, ny, nz, length, width, color, curl = 0] of list) {
    n.set(nx, ny, nz).normalize();
    d.set(nx * 0.45, ny * 0.55 - 0.32, nz * 0.55).normalize();
    side.crossVectors(d, n);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    const base = pos.length / 3;
    for (let i = 0; i <= segments; i++) {
      const s = i / segments,
        half = width * (0.3 + 0.24 * Math.sin(s * 4)) * (1 - 0.55 * s),
        bend = Math.sin(s * Math.PI) * curl * length * 0.25;
      p.set(x, y, z)
        .addScaledVector(d, length * s)
        .addScaledVector(side, bend);
      p.y -= length * 0.38 * s * s;
      pos.push(p.x - side.x * half, p.y - side.y * half, p.z - side.z * half);
      pos.push(p.x + side.x * half, p.y + side.y * half, p.z + side.z * half);
      c.set(color).multiplyScalar(0.76 + 0.38 * s);
      for (let k = 0; k < 2; k++) {
        nor.push(n.x, 0.55 + n.y * 0.4, n.z);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < segments; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  return g;
}

const JUTE = [0x7d7350, 0x6b6a43, 0x8f8160, 0x5a5a38, 0x4b4a2e, 0x9a8a62, 0x6e5f3c, 0x56583a];

// Tie a few strands of mixed length and colour at each point: [x, y, z, nx, ny, nz].
export function tufts(points, rand, { count = 4, length = 0.16, width = 0.016, spread = 0.012 } = {}) {
  const list = [];
  for (const [x, y, z, nx, ny, nz] of points)
    for (let k = 0; k < count; k++)
      list.push([
        x + (rand() - 0.5) * spread,
        y + (rand() - 0.5) * spread,
        z + (rand() - 0.5) * spread,
        nx + (rand() - 0.5) * 0.7,
        ny + (rand() - 0.5) * 0.7,
        nz + (rand() - 0.5) * 0.7,
        length * (0.45 + rand() * 0.75),
        width * (0.7 + rand() * 0.6),
        JUTE[Math.floor(rand() * JUTE.length)],
        rand() * 2 - 1
      ]);
  return list;
}

// Merge every mesh under a group into one mesh per material, baked relative to the group.
function bake(root) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const byMaterial = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
    if (!g.attributes.uv)
      g.setAttribute(
        'uv',
        new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)
      );
    for (const key of Object.keys(g.attributes))
      if (!['position', 'normal', 'uv', 'color'].includes(key)) g.deleteAttribute(key);
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, []);
    byMaterial.get(o.material).push(g);
  });
  const parts = [];
  for (const [material, list] of byMaterial) {
    const merged = new T.BufferGeometry();
    for (const name of ['position', 'normal', 'uv', 'color']) {
      if (!list[0].attributes[name]) continue;
      const size = list[0].attributes[name].itemSize;
      const total = list.reduce((n, g) => n + g.attributes[name].array.length, 0);
      const array = new Float32Array(total);
      let offset = 0;
      for (const g of list) {
        array.set(g.attributes[name].array, offset);
        offset += g.attributes[name].array.length;
      }
      merged.setAttribute(name, new T.BufferAttribute(array, size));
    }
    merged.computeBoundingSphere();
    parts.push([merged, material]);
  }
  return parts;
}

// Instantiate baked parts as shadow-casting meshes under a new group.
function assemble(parts, parent) {
  const g = new T.Group();
  for (const [geometry, material] of parts) {
    const m = new T.Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  if (parent) parent.add(g);
  return g;
}

export function piece(parent, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(geometry, typeof material === 'string' ? mat(material) : material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const cylinder = (r, h, segments = 12) => new T.CylinderGeometry(r, r, h, segments);

// Bore along -z through the origin at the bolt face, y up, butt toward +z. Points used by hands and the view.
export const RIFLE = {
  sight: [0, 0.05, -0.02],
  butt: [0, -0.074, 0.464],
  grip: [0, -0.081, 0.104],
  forend: [0, -0.04, -0.205],
  muzzle: [0, 0, -0.75],
  magazine: [0, 0, -0.036],
  handleRest: -0.38,
  handleOpen: 0.48,
  throw: 0.088
};

// Spiral of burlap tape around a cross-section given by section(z) => [centre y, half width, half height].
function tape(z0, z1, pitch, width, section, steps) {
  const pos = [],
    nor = [],
    uv = [],
    idx = [];
  const turns = Math.abs(z1 - z0) / pitch,
    n = Math.ceil(turns * steps);
  for (let k = 0; k <= n; k++) {
    const t = k / n,
      a = t * turns * Math.PI * 2,
      z = z0 + (z1 - z0) * t;
    const [cy, rx, ry] = section(z);
    const wrinkle = 1 + 0.024 * Math.sin(a * 2.2) + 0.015 * Math.sin(a * 0.7);
    const c = Math.cos(a),
      s = Math.sin(a);
    const x = rx * c * wrinkle,
      y = cy + ry * s * wrinkle;
    const nx = c / rx,
      ny = s / ry,
      l = Math.hypot(nx, ny);
    for (const side of [-0.5, 0.5]) {
      const lip = 1 + side * 0.07;
      pos.push(x * lip, cy + (y - cy) * lip, z + side * width + Math.sin(a * 0.74) * 0.002);
      nor.push(nx / l, ny / l, 0);
      uv.push(k / steps, side + 0.5);
    }
    if (k < n) {
      const i = k * 2;
      idx.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function cartridge(length, head, neck, bullet, segments) {
  const body = length * 0.72;
  const caseGeo = lathe(
    [
      [0, 0],
      [head, 0],
      [head, length * 0.018],
      [head * 0.86, length * 0.03],
      [head * 0.86, length * 0.05],
      [head, length * 0.065],
      [head * 0.96, body - length * 0.07],
      [neck, body - length * 0.02],
      [neck, body],
      [0, body]
    ],
    segments
  );
  const tip = lathe(
    [
      [0, body - 0.001],
      [bullet, body - 0.001],
      [bullet, body + length * 0.06],
      [bullet * 0.6, length * 0.93],
      [0, length]
    ],
    segments
  );
  const primer = new T.CircleGeometry(head * 0.42, segments);
  primer.translate(0, 0, 0.0002);
  return { caseGeo, tip, primer };
}

// A box magazine with an open back and side windows, so cartridge heads and brass show.
function magazine(parent, { width, height, length, count, pitch, stagger, round, top }) {
  const mag = new T.Group();
  parent.add(mag);
  const t = 0.0012;
  for (const s of [-1, 1]) {
    piece(mag, box(t, height, length * 0.35), 'steel', (s * width) / 2, top - height / 2, -length * 0.325);
    piece(mag, box(t, height, 0.004), 'steel', (s * width) / 2, top - height / 2, length / 2 - 0.002);
    piece(mag, box(t, 0.004, length), 'steel', (s * width) / 2, top - 0.002, 0);
    piece(mag, box(t, 0.006, length), 'steel', (s * width) / 2, top - height + 0.003, 0);
  }
  piece(mag, box(width, height, t), 'steel', 0, top - height / 2, -length / 2);
  piece(mag, rounded(width + 0.006, 0.008, length + 0.008, 0.002, 1), 'polymer', 0, top - height - 0.003, 0);
  const frame = assemble(bake(mag));
  mag.clear().add(frame);
  const rounds = [];
  if (round) {
    const { caseGeo, tip, primer } = round;
    for (let i = 0; i < count; i++) {
      const r = new T.Group();
      r.position.set(
        (i % 2 ? 1 : -1) * stagger,
        top - 0.0045 - (round.head + 0.0005) - i * pitch,
        length / 2 - 0.0035
      );
      piece(r, caseGeo, 'brass');
      piece(r, tip, round.copper);
      piece(r, primer, 'primer');
      mag.add(r);
      rounds.push(r);
    }
  }
  const follower = piece(mag, box(width - 0.004, 0.003, length - 0.01), 'polymer');
  mag.show = (n) => {
    rounds.forEach((r, i) => (r.visible = i < n));
    follower.position.y = top - 0.006 - Math.max(0, n - 1) * pitch - (n && round ? round.head * 2 : 0);
    follower.visible = !!round;
  };
  mag.show(count);
  return mag;
}

const copper = () =>
  once('mat:copper', () => new T.MeshStandardMaterial({ color: 0xa8653a, roughness: 0.35, metalness: 0.7 }));

// The five-round hunting rifle. Detail 1 is the first-person model; 0 is the lighter third-person one.
function buildRifle(detail) {
  const hi = detail > 0,
    seg = hi ? 20 : 9;
  const root = new T.Group(),
    fixed = new T.Group();
  root.add(fixed);
  const rand = random(77);
  piece(
    fixed,
    lathe(
      [
        [0, 0.09],
        [0.0152, 0.09],
        [0.0152, 0.16],
        [0.0112, 0.7],
        [0.0108, 0.745],
        [0.0102, 0.75],
        [0.0042, 0.75],
        [0.0042, 0.744],
        [0, 0.744]
      ],
      seg
    ),
    'blued'
  );
  piece(
    fixed,
    lathe(
      [
        [0, -0.112],
        [0.0165, -0.112],
        [0.0175, -0.104],
        [0.0175, 0.1],
        [0.0168, 0.11],
        [0.0152, 0.112],
        [0, 0.112]
      ],
      seg
    ),
    'blued'
  );
  if (hi) piece(fixed, box(0.0016, 0.013, 0.064), 'polymer', 0.0168, 0.004, 0.026);
  // Scope, rings, bases and turrets.
  const scope = lathe(
    [
      [0, -0.15],
      [0.017, -0.15],
      [0.0176, -0.158],
      [0.0206, -0.156],
      [0.0222, -0.15],
      [0.0222, -0.108],
      [0.0195, -0.1],
      [0.0188, -0.085],
      [0.0176, -0.08],
      [0.015, -0.074],
      [0.015, -0.018],
      [0.0195, -0.014],
      [0.0195, 0.032],
      [0.015, 0.036],
      [0.015, 0.094],
      [0.017, 0.104],
      [0.0278, 0.14],
      [0.0286, 0.176],
      [0.0278, 0.182],
      [0.0246, 0.182],
      [0.024, 0.178],
      [0, 0.178]
    ],
    seg
  );
  scope.translate(0, 0.05, 0);
  piece(fixed, scope, 'blued');
  const ocular = new T.CircleGeometry(0.0168, seg);
  piece(fixed, ocular, 'glass', 0, 0.05, 0.1502);
  const objective = new T.CircleGeometry(0.0238, seg);
  piece(fixed, objective, 'glass', 0, 0.05, -0.1782, 0, Math.PI, 0);
  piece(fixed, cylinder(0.0125, 0.022, seg), 'blued', 0, 0.05 + 0.0195 + 0.01, -0.009);
  piece(fixed, cylinder(0.0125, 0.022, seg), 'blued', 0.0195 + 0.01, 0.05, -0.009, 0, 0, Math.PI / 2);
  if (hi) {
    for (let k = 0; k < 6; k++)
      piece(fixed, cylinder(0.0228, 0.002, seg), 'steel', 0, 0.05, 0.113 + k * 0.005, Math.PI / 2);
    for (const k of [0, 1, 2]) {
      piece(fixed, cylinder(0.0131, 0.0016, seg), 'steel', 0, 0.081 - k * 0.0045, -0.009);
      piece(
        fixed,
        cylinder(0.0131, 0.0016, seg),
        'steel',
        0.031 - k * 0.0045,
        0.05,
        -0.009,
        0,
        0,
        Math.PI / 2
      );
    }
    piece(fixed, cylinder(0.009, 0.012, seg), 'blued', -0.024, 0.05, -0.009, 0, 0, Math.PI / 2);
  }
  for (const z of [0.045, -0.065]) {
    piece(fixed, cylinder(0.0185, 0.014, seg), 'blued', 0, 0.05, z, Math.PI / 2);
    piece(fixed, box(0.022, 0.024, 0.014), 'blued', 0, 0.026, z);
  }
  // Walnut stock with a semi-pistol grip, rubber butt pad, guard and trigger.
  const s = new T.Shape();
  s.moveTo(0.43, -0.014);
  s.lineTo(0.232, -0.008);
  s.quadraticCurveTo(0.178, -0.006, 0.152, -0.028);
  s.quadraticCurveTo(0.14, -0.012, 0.128, -0.007);
  s.lineTo(-0.112, -0.006);
  s.lineTo(-0.385, -0.01);
  s.quadraticCurveTo(-0.405, -0.011, -0.406, -0.03);
  s.quadraticCurveTo(-0.404, -0.05, -0.386, -0.05);
  s.lineTo(-0.12, -0.057);
  s.lineTo(0.022, -0.059);
  s.quadraticCurveTo(0.07, -0.06, 0.08, -0.086);
  s.lineTo(0.09, -0.11);
  s.quadraticCurveTo(0.097, -0.121, 0.118, -0.118);
  s.quadraticCurveTo(0.13, -0.1, 0.152, -0.082);
  s.lineTo(0.444, -0.138);
  s.lineTo(0.43, -0.014);
  piece(fixed, profile(s, 0.042, 0.006, hi ? 3 : 1), 'wood');
  piece(
    fixed,
    profile(
      [
        [0.434, -0.012],
        [0.456, -0.012],
        [0.472, -0.143],
        [0.449, -0.143]
      ],
      0.046,
      0.004,
      hi ? 2 : 1
    ),
    'rubber'
  );
  piece(
    fixed,
    tubeAlong(
      [
        [0, -0.062, 0.018],
        [0, -0.081, 0.026],
        [0, -0.089, 0.05],
        [0, -0.083, 0.072],
        [0, -0.072, 0.081]
      ],
      0.0028,
      hi ? 16 : 6,
      hi ? 6 : 4
    ),
    'steel'
  );
  piece(
    fixed,
    tubeAlong(
      [
        [0, -0.06, 0.052],
        [0, -0.069, 0.05],
        [0, -0.078, 0.055]
      ],
      0.0024,
      hi ? 8 : 3,
      4
    ),
    'steel'
  );
  if (hi) {
    piece(fixed, cylinder(0.0045, 0.012), 'steel', 0, -0.128, 0.36);
  }
  // Burlap tape spiralled round the forend and barrel; the optic, action, magazine and muzzle stay clear.
  piece(
    fixed,
    tape(-0.14, -0.372, 0.028, 0.036, () => [-0.024, 0.032, 0.044], hi ? 22 : 10),
    'burlap'
  );
  const barrelR = (z) => 0.0152 + ((0.0112 - 0.0152) * (-z - 0.16)) / 0.54 + 0.0016;
  piece(
    fixed,
    tape(-0.426, -0.622, 0.026, 0.033, (z) => [0, barrelR(z), barrelR(z)], hi ? 16 : 9),
    'burlap'
  );
  const ties = [];
  for (const side of [-1, 1])
    for (const z of [-0.276, -0.317, -0.36, -0.448, -0.491, -0.56, -0.596]) {
      const a = rand() * 1.4 - 0.65,
        barrel = z < -0.4;
      const nx = side * Math.cos(a),
        ny = Math.sin(a);
      ties.push([
        nx * (barrel ? barrelR(z) - 0.002 : 0.029),
        barrel ? ny * barrelR(z) : -0.024 + ny * 0.041,
        z,
        nx,
        ny,
        0.88
      ]);
    }
  piece(
    fixed,
    jute(tufts(ties, rand, { count: hi ? 4 : 2, length: 0.051, width: 0.015, spread: 0 })),
    'jute'
  );
  // Moving parts: the bolt, its handle and the magazine.
  const bolt = new T.Group();
  root.add(bolt);
  piece(
    bolt,
    lathe(
      [
        [0, -0.158],
        [0.006, -0.158],
        [0.0105, -0.152],
        [0.0118, -0.14],
        [0.0118, -0.112],
        [0, -0.112]
      ],
      seg
    ),
    'blued'
  );
  piece(
    bolt,
    lathe(
      [
        [0, -0.112],
        [0.0092, -0.112],
        [0.0092, 0.02],
        [0, 0.02]
      ],
      seg
    ),
    'bright'
  );
  if (hi) piece(bolt, box(0.0016, 0.009, 0.05), 'bright', 0.017, 0.004, 0.027);
  const handle = new T.Group();
  handle.position.z = 0.098;
  bolt.add(handle);
  piece(handle, box(0.012, 0.012, 0.016), 'blued', 0.017, 0, 0);
  piece(
    handle,
    tubeAlong(
      [
        [0.018, 0, 0],
        [0.04, 0, 0.006],
        [0.056, 0, 0.012]
      ],
      0.0042,
      hi ? 6 : 2,
      hi ? 8 : 5
    ),
    'blued'
  );
  piece(handle, new T.SphereGeometry(0.0092, hi ? 14 : 7, hi ? 10 : 5), 'blued', 0.059, 0, 0.014);
  handle.rotation.z = RIFLE.handleRest;
  const mag = hi
    ? magazine(root, {
        width: 0.031,
        height: 0.073,
        length: 0.08,
        count: 5,
        pitch: 0.012,
        stagger: 0.0054,
        top: -0.042,
        round: { ...cartridge(0.071, 0.006, 0.0044, 0.0039, 12), head: 0.006, copper: copper() }
      })
    : piece(root, rounded(0.032, 0.08, 0.082, 0.003, 1).translate(0, -0.082, 0), 'steel');
  mag.position.z = RIFLE.magazine[2];
  root.remove(fixed);
  assemble(bake(fixed), root);
  return { root, bolt, handle, mag };
}

// Static meshes are shared between soldiers. Only the transforms of moving parts belong to an instance.
function equipment(key, make, detail) {
  if (detail) return make(1);
  const template = once(key, () => {
    const model = make(0);
    for (const [name, node] of Object.entries(model)) node.name = name;
    return model;
  });
  const root = template.root.clone();
  return Object.fromEntries(Object.keys(template).map((name) => [name, root.getObjectByName(name)]));
}

export const rifle = (detail = 1) => equipment('rifle', buildRifle, detail);
export const pistol = (detail = 1) => equipment('pistol', buildPistol, detail);
export const PISTOL = { grip: [0, -0.065, 0.043], magazine: [0, -0.019, 0.034] };

function buildPistol(detail) {
  const root = new T.Group(),
    frame = new T.Group(),
    upper = new T.Group();
  const slideBody = profile(
    [
      [-0.122, -0.01],
      [-0.122, 0.008],
      [-0.117, 0.015],
      [0.068, 0.015],
      [0.074, 0.009],
      [0.074, -0.01]
    ],
    0.031,
    0.0018
  );
  piece(upper, slideBody, 'steel');
  piece(upper, rounded(0.026, 0.004, 0.18, 0.001), 'blued', 0, 0.016, -0.022);
  piece(frame, cylinder(0.0068, 0.147), 'blued', 0, 0.002, -0.052, Math.PI / 2);
  piece(frame, cylinder(0.0048, 0.002), 'rubber', 0, 0.002, -0.126, Math.PI / 2);
  piece(
    frame,
    profile(
      [
        [-0.113, -0.012],
        [0.079, -0.012],
        [0.074, -0.021],
        [0.053, -0.032],
        [-0.019, -0.032],
        [-0.11, -0.027]
      ],
      0.031,
      0.002
    ),
    'polymer'
  );
  piece(
    frame,
    tubeAlong(
      [
        [0, -0.027, -0.032],
        [0, -0.052, -0.026],
        [0, -0.054, 0.007],
        [0, -0.044, 0.022]
      ],
      0.003,
      10
    ),
    'blued'
  );
  piece(
    frame,
    tubeAlong(
      [
        [0, -0.028, 0.003],
        [0, -0.04, -0.002],
        [0, -0.049, 0.002]
      ],
      0.0025,
      6
    ),
    'steel'
  );
  for (const side of [-1, 1]) {
    piece(frame, rounded(0.005, 0.093, 0.044, 0.002), 'glove', side * 0.015, -0.072, 0.045, -0.2);
    piece(upper, box(0.009, 0.006, 0.015), 'polymer', side * 0.008, 0.021, 0.059);
    piece(upper, box(0.0025, 0.0025, 0.001), 'primer', side * 0.007, 0.021, 0.067);
    if (detail) {
      for (let i = 0; i < 11; i++)
        piece(upper, box(0.0015, 0.019, 0.0016), 'blued', side * 0.016, 0.001, 0.063 - i * 0.004, -0.3);
      for (let i = 0; i < 12; i++)
        piece(
          frame,
          box(0.001, 0.0012, 0.032),
          'polymer',
          side * 0.0175,
          -0.046 - i * 0.005,
          0.04 + i * 0.001,
          -0.2
        );
    }
  }
  piece(upper, box(0.004, 0.006, 0.012), 'blued', 0, 0.021, -0.109);
  piece(upper, box(0.002, 0.003, 0.001), 'brass', 0, 0.022, -0.102);
  piece(upper, box(0.019, 0.002, 0.03), 'bright', 0.004, 0.0175, -0.005);
  piece(frame, rounded(0.005, 0.006, 0.036, 0.001), 'steel', -0.017, -0.017, 0.028);
  const slide = assemble(bake(upper), root);
  assemble(bake(frame), root);
  const mag = detail
    ? magazine(root, {
        width: 0.022,
        height: 0.1,
        length: 0.035,
        count: 10,
        pitch: 0.0086,
        stagger: 0.003,
        top: 0,
        round: { ...cartridge(0.029, 0.0049, 0.0046, 0.0045, 8), head: 0.0049, copper: copper() }
      })
    : piece(root, box(0.024, 0.108, 0.037).translate(0, -0.054, 0), 'steel');
  mag.position.set(...PISTOL.magazine);
  mag.rotation.x = -0.2;
  return { root, slide, mag };
}

export function model(key, build) {
  return assemble(
    once(key, () => {
      const group = new T.Group();
      build(group);
      return bake(group);
    })
  );
}
