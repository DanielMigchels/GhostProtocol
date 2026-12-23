import * as T from './vendor/three.module.js';

// Darker ground under tall stands, worn earth in the gaps. Sample the same field for both.
export function growthAt(x, z) {
  const drift = Math.sin(x * 0.23 + z * 0.28) + 0.52 * Math.cos(z * 0.91 - x * 0.54);
  return Math.sin(x * 0.61 + Math.cos(z * 0.26) + drift * 0.46) + Math.sin(z * 0.47 + drift * 0.35);
}

function plantTexture(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.scale(size / 512, size / 512);
  draw(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function grasses(ctx, rand) {
  for (let i = 0; i < 108; i++) {
    const x = 256 + (rand() - 0.5) * (i < 75 ? 207 : 416);
    const spread = ((x - 256) * 0.49 + (rand() - 0.5) * 234) * (1 - ((x - 256) / 224) ** 2);
    const height = (87 + rand() * 395) * (1 - 0.0023 * Math.abs(x - 256));
    const w = 1.1 + rand() * 4.3,
      tip = 512 - height;
    const color = ctx.createLinearGradient(x, 512, x, tip);
    color.addColorStop(0, '#3d4020');
    color.addColorStop(0.36, rand() < 0.55 ? '#56622e' : '#847851');
    color.addColorStop(1, rand() < 0.29 ? '#d6c495' : '#9faa6a');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.48, 512);
    const arch = tip + height * 0.19 - Math.abs(spread) * 0.64;
    ctx.quadraticCurveTo(x - w * 1.7 + spread * 0.15, arch, x + spread, tip);
    ctx.quadraticCurveTo(x + w * 1.7 + spread * 0.15, arch + 3, x + w * 0.48, 512);
    ctx.fill();
    if (i % 11 === 0 && height > 270) {
      ctx.fillStyle = '#ccb173';
      for (let n = 0; n < 9; n++) {
        ctx.beginPath();
        ctx.ellipse(
          x + spread + n * spread * 0.012 + (n % 2 ? 2 : -2),
          tip - 3 * n,
          2.2,
          5,
          -0.011 * spread,
          0,
          6.29
        );
        ctx.fill();
      }
    }
  }
}

function bush(ctx, rand) {
  function branch(x, y, a, len, depth) {
    // Turn outer twigs upward before the edge of the texture cuts off the leaves.
    const turn = Math.max(-1.56, Math.min(1.56, a)) * (1 - ((x - 256) / 227) ** 2);
    const u = x + Math.sin(turn) * len,
      v = y - Math.cos(turn) * len * 0.86;
    ctx.lineWidth = depth * 1.65 + 0.9;
    ctx.strokeStyle = '#534530';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
    if (depth > 0) {
      for (const sign of [-1, 1])
        branch(u, v, turn + sign * (0.23 + rand() * 0.54), len * (0.57 + rand() * 0.28), depth - 1);
    }
    if (depth < 2)
      for (let i = 0; i < 16; i++) {
        const t = rand();
        ctx.fillStyle = ['#41492c', '#798046', '#596436', '#9a955c', '#929447'][Math.floor(rand() * 5)];
        ctx.beginPath();
        ctx.ellipse(
          u + (x - u) * t + rand() * 22 - 11,
          v + (y - v) * t + rand() * 18 - 9,
          3 + rand() * 4,
          7 + rand() * 9,
          a + rand() * 2 - 1,
          0,
          6.29
        );
        ctx.fill();
      }
  }
  for (let i = 0; i < 9; i++) branch(256, 520, rand() * 1.75 - 0.875, 88 + rand() * 59, 4);
}

function conifer(ctx, rand) {
  ctx.fillStyle = '#43362a';
  ctx.beginPath();
  ctx.moveTo(244, 512);
  ctx.lineTo(256, 7);
  ctx.lineTo(267, 512);
  ctx.fill();
  for (let j = 0; j < 138; j++) {
    const side = j % 2 ? 1 : -1,
      y = 414 - j * 2.92;
    const reach = side * (0.55 * y) * (0.35 + rand() * 0.68);
    for (let i = 0; i < 36; i++) {
      const t = i / 36,
        x = 256 + reach * t,
        by = y + Math.sin(t * 2.5) * Math.abs(reach) * 0.17;
      ctx.strokeStyle = ['#344438', '#2b392c', '#4d5c3b', '#626d49'][Math.floor(rand() * 4)];
      ctx.lineWidth = 2.5 + rand() * 3;
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.lineTo(
        x + side * rand() * Math.min(y * 0.22, 23),
        by + (rand() - 0.3) * (1 - t) * Math.min(y * 0.52, 55) - 5
      );
      ctx.stroke();
    }
  }
}

// Narrow grass roots and splay the tips out of plane so clumps have depth even when viewed from above.
function cluster(count, grass = false) {
  const pos = [],
    uv = [],
    indices = [];
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI) / count,
      x = Math.cos(a) * 0.5,
      z = Math.sin(a) * 0.5,
      n = i * 4;
    for (const y of [0, 1]) {
      const spread = grass ? (y ? 1.16 : 0.49) : 1;
      const lean = grass ? (y ? 0.41 : 0.07) : 0;
      for (const side of [-1, 1]) pos.push(side * x * spread - z * lean, y, side * z * spread + x * lean);
    }
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function blades(rand) {
  const pos = [],
    colors = [],
    indices = [];
  for (let i = 0; i < 8; i++) {
    const angle = rand() * Math.PI * 2,
      dx = Math.cos(angle),
      dz = Math.sin(angle);
    const base = rand() * 0.185,
      lean = 0.065 + rand() * 0.34,
      height = 0.47 + rand() * 0.54;
    const width = 0.004 + rand() * 0.009;
    for (let n = 0; n <= 3; n++) {
      const f = n / 3,
        r = base + lean * f * f,
        w = width * (1 - f * f);
      const k = pos.length / 3;
      for (const sign of [-1, 1]) {
        pos.push(dx * r - sign * dz * w, height * (f * 1.28 - 0.28 * f * f), dz * r + sign * dx * w);
        colors.push(0.044 + 0.25 * f, 0.049 + 0.27 * f, 0.015 + 0.105 * f);
      }
      if (n < 3) indices.push(k, k + 1, k + 2);
      if (n < 2) indices.push(k + 2, k + 1, k + 3);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function vegetation(scene, map, rand, ground, inside, batch) {
  const gust = { value: 0 },
    clock = { value: 0 };
  function living(texture) {
    const mat = new T.MeshLambertMaterial({
      side: T.DoubleSide,
      map: texture,
      alphaTest: texture ? 0.32 : 0,
      vertexColors: !texture
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.gust = gust;
      shader.uniforms.clock = clock;
      shader.vertexShader =
        'uniform float gust,clock;\n' +
        shader.vertexShader
          .replace(
            '#include <project_vertex>',
            `
        #ifndef USE_MAP
          transformed.y*=1.-smoothstep(7.,12.,distance(cameraPosition,instanceMatrix[3].xyz));
        #endif
        vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
        float wave=sin(clock*2.1+dot(mvPosition.xz,vec2(.72,.35)));
        mvPosition.x+=gust*(.13+.042*wave)*position.y*position.y*min(1.2,instanceMatrix[1].y);
        mvPosition=modelViewMatrix*mvPosition;
        gl_Position=projectionMatrix*mvPosition;`
          )
          .replace(
            '#include <defaultnormal_vertex>',
            `#include <defaultnormal_vertex>
        transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);`
          );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'
        )
        .replace(
          '#include <alphatest_fragment>',
          `
        #ifdef USE_ALPHATEST
          if(diffuseColor.a < mix(alphaTest,.14,smoothstep(12.,60.,vViewPosition.z))) discard;
        #endif`
        );
    };
    return mat;
  }
  const reeds = living(plantTexture(512, (ctx) => grasses(ctx, rand)));
  const bushes = living(plantTexture(512, (ctx) => bush(ctx, rand)));
  const pines = living(plantTexture(768, (ctx) => conifer(ctx, rand)));
  const close = living(null),
    tufts = cluster(2, true),
    pair = cluster(2),
    triple = cluster(3),
    ribbons = blades(rand);
  const patches = new Map(),
    detail = [];
  function cell(x, z, size = 16) {
    const key = Math.floor(x / size) * 100 + Math.floor(z / size);
    if (!patches.has(key)) patches.set(key, { grass: [], shrubs: [], trees: [] });
    return patches.get(key);
  }
  const span = map.right - map.left;
  for (let i = 0; i < span * map.depth * 3.3; i++) {
    const x = map.left + rand() * span,
      z = (2 * rand() - 1) * map.depth;
    if (!inside(map, x, z) || (Math.abs(x + 72) < 17 && Math.abs(z) < 20)) continue;
    const growth = growthAt(x, z);
    if (growth < -0.65 && rand() < 0.52) continue;
    if (map.blocks.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.09 && Math.abs(z - b.z) < b.d / 2 + 0.09))
      continue;
    const patch = cell(x, z),
      y = ground(x, z);
    const tall = growth > 0.92;
    const h = tall ? 0.82 + rand() * 0.58 : 0.14 + rand() * 0.33 + Math.max(0, growth) * 0.25;
    const width = 0.55 + rand() * 0.69 + (tall ? 0.26 : 0);
    const color = rand() < 0.38 ? 0xbfd5ab : growth > 0 ? 0xd9caa1 : 0x9bb28a;
    patch.grass.push([x, y - 0.041, z, width, h, width * (0.55 + rand() * 0.62), color, 0, rand() * Math.PI]);
    if (tall && rand() < 0.056) {
      const size = 0.66 + rand() * 0.69;
      patch.shrubs.push([x, y - 0.067, z, size * 1.27, size, size * 1.27, 0xe1e2c7, 0, rand() * 6]);
    }
  }
  for (let i = 0; i < 1000; i++) {
    const x = rand() * 310 - 155,
      z = (rand() * 2 - 1) * (map.depth + 41);
    if (inside(map, x, z, -4)) continue;
    const y = x < map.left - 10 || x > map.right + 10 || Math.abs(z) > map.depth + 12 ? -2.5 : ground(x, z);
    const height = 4 + rand() * 15,
      width = height * (0.42 + rand() * 0.33);
    cell(x, z, 48).trees.push([
      x,
      y - 0.29,
      z,
      width,
      height,
      width,
      rand() < 0.5 ? 0xcbd8b4 : 0x94a694,
      0,
      rand() * 6
    ]);
  }
  function planted(geometry, material, items) {
    const mesh = batch(scene, geometry, material, items);
    // Shear the footprint onto the local ground tangent without tilting the stems.
    const m = mesh.instanceMatrix.array;
    for (let i = 0; i < m.length; i += 16) {
      const x = m[i + 12],
        z = m[i + 14];
      const dx = ground(x + 0.5, z) - ground(x - 0.5, z);
      const dz = ground(x, z + 0.5) - ground(x, z - 0.5);
      m[i + 1] = m[i] * dx + m[i + 2] * dz;
      m[i + 9] = m[i + 8] * dx + m[i + 10] * dz;
    }
    return mesh;
  }
  for (const { grass, shrubs, trees } of patches.values()) {
    if (grass.length) {
      const main = planted(tufts, reeds, grass);
      const extras = new T.InstancedMesh(ribbons, close, grass.length);
      extras.instanceMatrix = main.instanceMatrix;
      extras.instanceColor = main.instanceColor;
      extras.receiveShadow = true;
      scene.add(extras);
      extras.computeBoundingSphere();
      detail.push(extras);
    }
    if (shrubs.length) planted(triple, bushes, shrubs);
    if (trees.length) batch(scene, pair, pines, trees);
  }
  return {
    update(camera, t, wind) {
      gust.value = wind;
      clock.value = t;
      for (const mesh of detail) mesh.visible = mesh.boundingSphere.distanceToPoint(camera.position) < 13;
    },
    dispose() {
      for (const mat of [reeds, bushes, pines, close]) {
        mat.map?.dispose();
        mat.dispose();
      }
    }
  };
}
