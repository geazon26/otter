import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
/* ===== Outils communs ===== */
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(20261224);
const rr = (a, b) => a + R() * (b - a);
const pick = a => a[Math.floor(R() * a.length)];
const NP = new Uint8Array(512); { const r = rng(7); for (let i = 0; i < 256; i++) NP[i] = i; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [NP[i], NP[j]] = [NP[j], NP[i]]; } for (let i = 0; i < 256; i++) NP[i + 256] = NP[i]; }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = NP[NP[X] + Y], b = NP[NP[X + 1] + Y], c = NP[NP[X] + Y + 1], d = NP[NP[X + 1] + Y + 1];
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) / 255;
}
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 5, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 9) * .15;
const col = h => new THREE.Color(h);
const MOBILE = matchMedia('(pointer: coarse)').matches;

/* ===== Rendu ===== */
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 1.75);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
/* plan de coupe toujours actif (évite de recompiler les matériaux pour les reflets) */
const clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6);
renderer.clippingPlanes = [clipPlane];
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xbfdfe6, .0032);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .2, 1600);
camera.layers.enable(1); // calque 1 : détails ignorés par les reflets
const fxScene = new THREE.Scene(); // eau, particules, repères : dessinés après le décor
fxScene.fog = scene.fog;
function onResize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < .8 ? 68 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', onResize); onResize();
const uTime = { value: 0 }, uSun = { value: 1 };

/* ===== Géométrie : fusion et coloration ===== */
function paint(geo, color, fn) {
  if (geo.index) geo = geo.toNonIndexed();
  const p = geo.attributes.position, c = new Float32Array(p.count * 3), base = col(color), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) { tmp.copy(base); if (fn) fn(tmp, p.getX(i), p.getY(i), p.getZ(i), i); c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
function setSway(geo, fn) {
  const p = geo.attributes.position, s = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) s[i] = fn(p.getX(i), p.getY(i), p.getZ(i), i);
  geo.setAttribute('sway', new THREE.BufferAttribute(s, 1));
  return geo;
}
function merge(list) {
  const geos = list.map(g => g.index ? g.toNonIndexed() : g);
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['sway', 1], ['uv', 2]]) {
    if (!geos.some(g => g.attributes[name])) continue;
    const a = new Float32Array(n * size); let o = 0;
    for (const g of geos) { if (g.attributes[name]) a.set(g.attributes[name].array, o); o += g.attributes.position.count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(a, size));
  }
  return out;
}
/* Matériau à couleurs par sommet, avec balancement au vent (attribut "sway") */
function vmat(opts = {}, wind = 0) {
  const m = new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, opts));
  if (wind) {
    m.onBeforeCompile = s => {
      s.uniforms.uTime = uTime;
      s.vertexShader = 'attribute float sway;\nuniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wp = (instanceMatrix * vec4(position,1.0)).xyz;
      #else
        vec3 wp = (modelMatrix * vec4(position,1.0)).xyz;
      #endif
      float ph = uTime*1.6 + wp.x*0.21 + wp.z*0.17;
      transformed.x += (sin(ph) + 0.4*sin(ph*2.3)) * sway * ${wind.toFixed(3)};
      transformed.z += cos(ph*0.8) * sway * ${(wind * .7).toFixed(3)};`);
      if (opts.side === THREE.DoubleSide) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'wind' + wind + (opts.side || 0);
    m.customProgramCacheKey = () => 'wind' + wind;
  }
  return m;
}
/* Instances regroupées par secteurs pour ne dessiner que ce qui est visible */
const dummy = new THREE.Object3D();
function scatter(geo, mat, items, { cast = false, receive = true, chunk = 90 } = {}) {
  const buckets = new Map();
  for (const it of items) { const k = Math.floor(it.x / chunk) + ',' + Math.floor(it.z / chunk); (buckets.get(k) || buckets.set(k, []).get(k)).push(it); }
  const meshes = [];
  for (const list of buckets.values()) {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      dummy.scale.set(it.sx || it.s || 1, it.sy || it.s || 1, it.sz || it.s || 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
      if (it.c) m.setColorAt(i, it.c);
    });
    m.castShadow = cast; m.receiveShadow = receive; m.computeBoundingSphere(); scene.add(m); meshes.push(m);
  }
  return meshes;
}
/* Obstacles circulaires */
const colliders = new Map();
function addCollider(x, z, r) { const k = Math.floor(x / 8) + ',' + Math.floor(z / 8); (colliders.get(k) || colliders.set(k, []).get(k)).push({ x, z, r }); }
function pushOut(pos, rad) {
  const cx = Math.floor(pos.x / 8), cz = Math.floor(pos.z / 8);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of colliders.get((cx + i) + ',' + (cz + j)) || []) {
    const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad;
    if (d < m && d > 1e-4) { pos.x = c.x + dx / d * m; pos.z = c.z + dz / d * m; }
  }
}
