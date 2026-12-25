/* ===== Végétation et décor naturel ===== */
function jitterGeo(g, amt, seed = 1) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + (noise(x * 3.1 + seed + y * 1.7, z * 3.1 + y * 2.3) - .5) * amt; p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
function limb(x0, y0, z0, x1, y1, z1, r0, r1, color, sides = 8) {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, sides, 1, true);
  g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(x0, y0, z0);
  return setSway(paint(g, color, (c, x, y) => c.multiplyScalar(.85 + noise(x * 7, y * 3) * .3)), () => 0);
}
/* panneaux de feuillage texturés */
function Cards() {
  const pos = [], nor = [], colr = [], uv = [], sw = [];
  return {
    /* centre, demi-axes droite et haut, normale douce, couleur, balancement bas/haut */
    add(c, r, u, n, color, sb = .5, st = .5) {
      const q = [[-1, -1, 0, 0, sb], [1, -1, 1, 0, sb], [1, 1, 1, 1, st], [-1, 1, 0, 1, st]];
      for (const k of [0, 1, 2, 0, 2, 3]) { const [a, b, tu, tv, s] = q[k]; pos.push(c.x + r.x * a + u.x * b, c.y + r.y * a + u.y * b, c.z + r.z * a + u.z * b); nor.push(n.x, n.y, n.z); colr.push(color.r, color.g, color.b); uv.push(tu, tv); sw.push(s); }
    },
    geo() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', colr, 3], ['uv', uv, 2], ['sway', sw, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g; }
  };
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/* grappe : cartes orientées au hasard sur une coquille, ombrées vers le cœur */
function canopy(C, center, rx, ry, count, size, tint, sway = .45) {
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const v = V(R() - .5, R() - .5, R() - .5).normalize(), rad = rr(.45, 1);
    const p = V(center.x + v.x * rx * rad, center.y + v.y * ry * rad, center.z + v.z * rx * rad);
    const face = V(v.x + rr(-.6, .6), v.y + rr(-.3, .9), v.z + rr(-.6, .6)).normalize();
    const r = V(0, 1, 0).cross(face).normalize(); if (r.lengthSq() < .1) r.set(1, 0, 0);
    const u = face.clone().cross(r).normalize(), spin = rr(-1.3, 1.3), cs = Math.cos(spin), sn = Math.sin(spin), s = size * rr(.75, 1.2) / 2;
    const r2 = r.clone().multiplyScalar(cs).addScaledVector(u, sn).multiplyScalar(s), u2 = u.clone().multiplyScalar(cs).addScaledVector(r, -sn).multiplyScalar(s);
    const light = clamp(.62 + v.y * .28 + (rad - .7) * .6 + rr(-.08, .08), .35, 1.12);
    c.set(tint).multiplyScalar(light);
    C.add(p, r2, u2, V(v.x * .7, v.y * .7 + .55, v.z * .7).normalize(), c, sway, sway);
  }
}
function cardMat(tex, wind, glow = .12) {
  const m = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide, alphaTest: .42 });
  m.alphaToCoverage = true;
  m.onBeforeCompile = s => {
    s.uniforms.uTime = uTime; s.uniforms.uSun = uSun;
    s.vertexShader = 'attribute float sway;\nuniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wp = (instanceMatrix * vec4(position,1.0)).xyz;
      #else
        vec3 wp = (modelMatrix * vec4(position,1.0)).xyz;
      #endif
      float ph = uTime*1.5 + wp.x*0.21 + wp.z*0.17;
      transformed.x += (sin(ph) + 0.4*sin(ph*2.3+wp.y*3.)) * sway * ${wind.toFixed(3)};
      transformed.z += cos(ph*0.8+wp.y*2.) * sway * ${(wind * .7).toFixed(3)};`);
    s.fragmentShader = 'uniform float uSun;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 tc = vMapUv*512.; float mip = max(0., .5*log2(max(dot(dFdx(tc),dFdx(tc)), dot(dFdy(tc),dFdy(tc))))); diffuseColor.a *= 1. + mip*.3; }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.15,1.,.65) * ${glow.toFixed(3)} * uSun;`);
  };
  m.customProgramCacheKey = () => 'card' + wind + '_' + glow;
  return m;
}
/* tronc et branches ; renvoie les extrémités où poser le feuillage */
function skeleton(parts, h, r0, color, n, spread, rise) {
  const top = V(rr(-.25, .25), h, rr(-.25, .25)), mid = V(top.x * .3 + rr(-.15, .15), h * .5, top.z * .3);
  parts.push(limb(0, -.4, 0, mid.x, mid.y, mid.z, r0 * 1.25, r0 * .85, color, 10), limb(mid.x, mid.y, mid.z, top.x, top.y, top.z, r0 * .85, r0 * .6, color, 10));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rr(-.3, .3); parts.push(limb(0, .45, 0, Math.cos(a) * r0 * 2.6, -.25, Math.sin(a) * r0 * 2.6, r0 * .55, r0 * .15, color, 5)); }
  const tips = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rr(-.4, .4), from = i % 3 === 0 ? mid : top;
    const e = V(from.x + Math.cos(a) * spread * rr(.6, 1.1), h + rise * rr(.2, 1), from.z + Math.sin(a) * spread * rr(.6, 1.1));
    const k = V().lerpVectors(from, e, .55); k.y += .35;
    parts.push(limb(from.x, from.y - .2, from.z, k.x, k.y, k.z, r0 * .45, r0 * .26, color, 7), limb(k.x, k.y, k.z, e.x, e.y, e.z, r0 * .26, r0 * .07, color, 6));
    const tw = a + rr(-1.2, 1.2); parts.push(limb(k.x, k.y, k.z, k.x + Math.cos(tw) * .9, k.y + rr(.4, 1.1), k.z + Math.sin(tw) * .9, r0 * .16, r0 * .04, color, 5));
    tips.push(e);
  }
  tips.push(V(top.x, h + rise * 1.25, top.z));
  return tips;
}
function broadleaf(tint, far) {
  const P = [], C = Cards(), tips = skeleton(P, 3.3, .42, 0x8a6a50, 6, 2.2, 1.7);
  for (const t of tips) canopy(C, t, 1.45, 1.05, far ? 9 : 27, far ? 2.3 : 1.35, tint);
  canopy(C, V(0, 4.6, 0), 2.1, 1.5, far ? 12 : 40, far ? 2.4 : 1.5, tint, .3);
  return [merge(P), C.geo()];
}
function willowTree() {
  const P = [], C = Cards(), H = Cards(), tips = skeleton(P, 3.1, .55, 0x80664a, 7, 2.1, 1.7), c = new THREE.Color();
  for (const t of tips) canopy(C, t, 1.25, .8, 16, 1.2, 0xe8f0c0);
  for (let i = 0; i < 120; i++) {
    const a = R() * TAU, r = Math.sqrt(rr(.15, 1)) * 3.1, x = Math.cos(a) * r, z = Math.sin(a) * r, top = rr(3.9, 5.2) - r * .12, len = rr(2.2, 3.8), t = a + rr(-.5, .5) + Math.PI / 2;
    c.set(0xffffff).multiplyScalar(rr(.68, 1.08));
    H.add(V(x, top - len / 2, z), V(Math.cos(t) * .42, 0, Math.sin(t) * .42), V(0, len / 2, 0), V(Math.cos(a) * .5, .8, Math.sin(a) * .5).normalize(), c, 1.9, .1);
  }
  return [merge(P), C.geo(), H.geo()];
}
function pineTree(far) {
  const P = [limb(0, -.4, 0, 0, 3.5, 0, .34, .2, 0x6e503a), limb(0, 3.5, 0, 0, 7.6, 0, .2, .04, 0x6e503a)], C = Cards(), c = new THREE.Color();
  const tiers = far ? 6 : 11;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = lerp(1.7, 7.2, t), len = lerp(2.6, .7, t), n = far ? 5 : 8;
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU + i * 1.7 + rr(-.2, .2), dir = V(Math.cos(a), -.34 + t * .3, Math.sin(a)).normalize(), side = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(len * (far ? .55 : .4));
      c.set(0xffffff).multiplyScalar(.62 + t * .4 + rr(-.08, .08));
      C.add(V(dir.x * len * .5, y + dir.y * len * .5, dir.z * len * .5), side, dir.clone().multiplyScalar(len * .55), V(dir.x * .5, .9, dir.z * .5).normalize(), c, .05, .35);
    }
  }
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI; c.set(0xffffff); C.add(V(0, 7.5, 0), V(Math.cos(a) * .55, 0, Math.sin(a) * .55), V(0, .8, 0), V(0, 1, 0), c, .1, .4); }
  return [merge(P), C.geo()];
}
function bambooClump() {
  const P = [], C = Cards(), c = new THREE.Color();
  for (let i = 0; i < 12; i++) {
    const x = rr(-1.3, 1.3), z = rr(-1.3, 1.3), h = rr(4.5, 7.5), lx = x * .25, lz = z * .25, green = pick([0x9fb556, 0xb3bd5c, 0x87a548]);
    for (let k = 0; k < 6; k++) { const a = k / 6, b = (k + 1) / 6; P.push(setSway(limb(x + lx * a * a, h * a, z + lz * a * a, x + lx * b * b, h * (b - .008), z + lz * b * b, .105, .097, green, 6), (px, py) => Math.pow(clamp(py / 7, 0, 1), 2))); const ring = new THREE.TorusGeometry(.108, .016, 3, 7); ring.rotateX(Math.PI / 2); ring.translate(x + lx * b * b, h * b, z + lz * b * b); P.push(setSway(paint(ring, 0x66742f), () => b * b)); }
    canopy(C, V(x + lx, h, z + lz), .85, .7, 14, .95, 0xf2ffc8, .9);
    canopy(C, V(x + lx * .6, h * .74, z + lz * .6), .65, .45, 7, .75, 0xd8eda8, .7);
  }
  return [merge(P), C.geo()];
}
function bushGeo(tint) { const C = Cards(); canopy(C, V(0, .45, 0), .85, .55, 26, .85, tint, .18); canopy(C, V(rr(-.5, .5), .3, rr(-.5, .5)), .55, .38, 9, .65, tint, .12); return C.geo(); }
function grassTuft(n, h, w, lo, hi) {
  const pos = [], nor = [], c = [], sw = [], a = col(lo), b = col(hi);
  for (let i = 0; i < n; i++) {
    const an = R() * TAU, r = R() * .42, x = Math.cos(an) * r, z = Math.sin(an) * r, hh = h * rr(.55, 1.15), lean = rr(.1, .45), t = R() * TAU, wx = Math.cos(t) * w, wz = Math.sin(t) * w;
    const mx = x + Math.cos(an) * lean * .35, mz = z + Math.sin(an) * lean * .35, ex = x + Math.cos(an) * lean, ez = z + Math.sin(an) * lean;
    const Vx = [[x - wx, 0, z - wz, 0], [x + wx, 0, z + wz, 0], [mx + wx * .7, hh * .65, mz + wz * .7, .6], [mx - wx * .7, hh * .65, mz - wz * .7, .6], [ex, hh * .92, ez, 1]];
    for (const k of [0, 1, 2, 0, 2, 3, 3, 2, 4]) { const v = Vx[k]; pos.push(v[0], v[1], v[2]); nor.push(0, 1, 0); const cc = a.clone().lerp(b, v[3]); c.push(cc.r, cc.g, cc.b); sw.push(v[3] * v[3] * h); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(sw, 1));
  return g;
}
function cattails() {
  const P = [grassTuft(13, 1.8, .035, 0x46682c, 0xbcc468)];
  for (let i = 0; i < 4; i++) {
    const x = rr(-.35, .35), z = rr(-.35, .35), h = rr(1.6, 2.35);
    P.push(setSway(limb(x, 0, z, x, h + .32, z, .018, .008, 0x99a04c, 5), (a, y) => Math.pow(y / 2.4, 2)));
    const g = new THREE.CapsuleGeometry(.055, .3, 2, 7); g.translate(x, h, z); P.push(setSway(paint(g, 0x74461f, (c, px, py, pz) => c.multiplyScalar(.75 + noise(py * 40, px * 40 + pz * 30) * .55)), () => h * h / 6));
  }
  return merge(P);
}
function flower() {
  const P = [setSway(limb(0, 0, 0, 0, .5, 0, .016, .012, 0x5d8a3a, 3), (x, y) => y * .5)];
  for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(.1, 5, 3); g.scale(1, .14, .46); g.translate(.1, 0, 0); g.rotateZ(.28); g.rotateY(i / 9 * TAU); g.translate(0, .5, 0); P.push(setSway(paint(g, 0xffffff, (c, x, y, z) => c.multiplyScalar(.7 + Math.min(.4, Math.hypot(x, z) * 2.6))), () => .25)); }
  const h = new THREE.SphereGeometry(.052, 7, 4); h.scale(1, .7, 1); h.translate(0, .53, 0); P.push(setSway(paint(h, 0xf0a817, (c, x, y, z) => c.multiplyScalar(.7 + noise(x * 90, z * 90) * .6)), () => .25));
  return merge(P);
}
function mushrooms() {
  const P = [];
  for (const [x, z, s, color] of [[0, 0, 1, 0xc23b22], [.32, .1, .62, 0xc23b22], [-.2, .28, .45, 0xd8a060]]) {
    P.push(paint(new THREE.CylinderGeometry(.06 * s, .09 * s, .34 * s, 10).translate(x, .17 * s, z), 0xf1e6cf));
    const cap = new THREE.SphereGeometry(.2 * s, 16, 10, 0, TAU, 0, Math.PI * .55); cap.scale(1, .8, 1); cap.translate(x, .3 * s, z); P.push(paint(cap, color, (c, px, py, pz) => { if (color === 0xc23b22 && noise(px * 34, pz * 34 + py * 20) > .72) c.set(0xfff4e0); }));
    const gill = new THREE.CircleGeometry(.19 * s, 16); gill.rotateX(Math.PI / 2); gill.translate(x, .275 * s, z); P.push(paint(gill, 0xe9d5b0));
  }
  return merge(P);
}
function rockGeo(seed, detail = 5) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = fbm(x * 1.4 + seed + y * .9, z * 1.4 - y * .7), ridge = 1 - Math.abs(noise(x * 3 + seed, z * 3 + y * 2.6) * 2 - 1);
    const k = .66 + n * .62 + ridge * .09 + noise(x * 8 + y * 5, z * 8 - seed) * .05;
    p.setXYZ(i, x * k * 1.05, y * k * .72, z * k);
  }
  smoothNormals(g);
  return paint(g, 0x8b857a, (c, x, y, z) => { c.multiplyScalar(.82 + noise(x * 2.4 + seed, z * 2.4 + y) * .34); c.lerp(col(0x9a8d72), noise(y * 5 + seed, x * 2) * .35); });
}
function kelp() {
  const P = [];
  for (let k = 0; k < 7; k++) {
    const x = rr(-.6, .6), z = rr(-.6, .6), h = rr(1.6, 3.4), a = R() * TAU, wx = Math.cos(a) * .1, wz = Math.sin(a) * .1;
    const pos = [], nor = [], c = [], sw = [];
    for (let i = 0; i < 12; i++) {
      const u0 = i / 12, u1 = (i + 1) / 12, o0 = Math.sin(u0 * 9 + k) * .16, o1 = Math.sin(u1 * 9 + k) * .16, s0 = Math.sin(u0 * 3.1) * .8 + .5 + Math.sin(u0 * 40) * .14, s1 = Math.sin(u1 * 3.1) * .8 + .2 + Math.sin(u1 * 40) * .14;
      const q = [[x + o0 - wx * s0, h * u0, z - wz * s0, u0], [x + o0 + wx * s0, h * u0, z + wz * s0, u0], [x + o1 + wx * s1, h * u1, z + wz * s1, u1], [x + o1 - wx * s1, h * u1, z - wz * s1, u1]];
      for (const j of [0, 1, 2, 0, 2, 3]) { const v = q[j]; pos.push(v[0], v[1], v[2]); nor.push(-wz * 4, .7, wx * 4); const cc = col(0x1e5c3c).lerp(col(0x9aa838), v[3]); c.push(cc.r, cc.g, cc.b); sw.push(v[3] * 2.2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(sw, 1)); P.push(g);
  }
  return merge(P);
}
function lilyPad() {
  const g = new THREE.RingGeometry(.02, 1, 36, 5, .3, TAU - .42); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, r > .92 ? .035 : Math.sin(Math.atan2(z, x) * 9) * .006 * r); }
  g.computeVertexNormals();
  return paint(g, 0x4c8c3c, (c, x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); c.lerp(col(0x86b54a), smooth(.5, 1, r) * .45); if (Math.abs(Math.sin(a * 7)) < .18) c.lerp(col(0xa9cf6c), .45 * (1 - r * .5)); c.multiplyScalar(.85 + noise(x * 7, z * 7) * .3); if (r > .95) c.lerp(col(0x8a5a30), .4); });
}
function lotusGeo() {
  const P = [];
  for (let ring = 0; ring < 4; ring++) { const n = 11 - ring * 1; for (let i = 0; i < n; i++) {
    const g = new THREE.SphereGeometry(.34, 10, 6); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const z = p.getZ(k) / .34, x = p.getX(k); p.setXYZ(k, x * .4 * (1 - .65 * Math.max(0, z) ** 2), p.getY(k) * .08 + x * x * .7 + Math.max(0, z) ** 2 * .05, p.getZ(k) * .95); }
    g.computeVertexNormals(); g.translate(0, 0, .3 - ring * .05); g.rotateX(-.16 - ring * .36); g.rotateY(i / n * TAU + ring * .55); g.translate(0, .08 + ring * .045, 0);
    P.push(paint(g, ring === 3 ? 0xfff0f5 : ring === 2 ? 0xffcadd : 0xf590b8, (c, x, y, z) => c.lerp(col(0xfff6f8), smooth(.34, .1, Math.hypot(x, z)) * .8)));
  } }
  const h = new THREE.CylinderGeometry(.1, .06, .15, 14); h.translate(0, .29, 0); P.push(paint(h, 0xf4c52c));
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P.push(limb(Math.cos(a) * .08, .24, Math.sin(a) * .08, Math.cos(a) * .17, .4, Math.sin(a) * .17, .008, .012, 0xffd94a, 4)); }
  return merge(P);
}
const waterDist = (x, z) => { const w = waterSDF(x, z); return Math.min(w.riv, w.pond, w.ch, w.sea, w.mg); };
const PETAL_TREES = [], LEAF_TREES = [], BLOCKERS = [];
/* feuillages que la caméra évite de traverser */
const block = (items, h, r) => { for (const t of items) BLOCKERS.push({ x: t.x, y: t.y + h * t.s, z: t.z, r: r * t.s }); };
function freeSpot(x, z) { return Math.hypot(x - HOME.x, z - HOME.z) > 17 && !nearPicnic(x, z, 7); }
function placeMany(n, test, make, tries = 30) {
  const out = [];
  for (let i = 0; i < n; i++) for (let t = 0; t < tries; t++) {
    const x = rr(-190, 200), z = rr(-270, 225), h = heightAt(x, z);
    if (test(x, z, h)) { out.push(make(x, z, h)); break; }
  }
  return out;
}
function buildFlora() {
  const treeItem = (cr, s0, s1) => (x, z, h) => { const s = rr(s0, s1); if (Math.abs(x) < 130 && z > -200) addCollider(x, z, cr * s); return { x, z, y: h - .15, s, ry: R() * TAU, c: new THREE.Color().setHSL(rr(.08, .2), .5, rr(.8, .97)) }; };
  const land = min => (x, z, h) => h > min && h < 30 && freeSpot(x, z) && slopeAt(x, z) < .8;
  const barkM = triMat(TEX.bark, { scale: .55, contrast: 2.2 });
  const near = it => Math.abs(it.x - 5) < 95 && it.z > -180;
  const plant = (make, items, leafM, cast = true) => {
    block(items, make === pineTree ? 3.6 : 4.4, make === pineTree ? 2 : 2.9);
    for (const hi of [true, false]) {
      const sub = items.filter(it => near(it) === hi); if (!sub.length) continue;
      const geos = make(!hi);
      scatter(geos[0], barkM, sub, { cast: hi && cast, chunk: 80 });
      scatter(geos[1], leafM, sub, { cast, chunk: 80 });
    }
  };
  const greenM = cardMat(TEX.leafGreen, .1), deepM = cardMat(TEX.leafDeep, .1, .08), autumnM = cardMat(TEX.leafAutumn, .1, .18), pineM = cardMat(TEX.needles, .07, .05), blossomM = cardMat(TEX.blossom, .1, .2);
  const forest = (x, z, h) => land(1.3)(x, z, h) && waterDist(x, z) > 7 && (noise(x * .03 + 3, z * .03) > .48 || Math.abs(x) > 90);
  plant(far => broadleaf(0xffffff, far), placeMany(150, forest, treeItem(.55, .85, 1.45)), greenM);
  plant(far => broadleaf(0xf2f6ee, far), placeMany(110, forest, treeItem(.55, .9, 1.55)), deepM);
  plant(pineTree, placeMany(MOBILE ? 300 : 420, (x, z, h) => h > 4 && h < 34 && (Math.abs(x) > 70 || z < -150) && slopeAt(x, z) < 1.1, treeItem(.45, .9, 1.9), 60), pineM);
  /* érables dorés près du terrier */
  const maples = placeMany(16, (x, z, h) => land(1)(x, z, h) && waterDist(x, z) > 6 && Math.hypot(x - HOME.x, z - HOME.z) < 60, treeItem(.55, .7, 1.05), 500);
  maples.push(treeItem(.55, 1.05, 1.1)(HOME.x + 13, HOME.z - 6, heightAt(HOME.x + 13, HOME.z - 6)));
  LEAF_TREES.push(...maples); plant(far => broadleaf(0xffffff, far), maples, autumnM);
  /* cerisiers en fleurs */
  const cherry = placeMany(30, (x, z, h) => land(1)(x, z, h) && waterDist(x, z) > 5 && (Math.hypot(x - HOME.x, z - HOME.z) < 52 || Math.hypot(x - POND.x, z - POND.z) < 66), treeItem(.55, .75, 1.1), 400);
  cherry.push(treeItem(.55, 1.2, 1.25)(HOME.x + 9, HOME.z + 13, heightAt(HOME.x + 9, HOME.z + 13)));
  PETAL_TREES.push(...cherry); plant(far => broadleaf(0xffffff, far), cherry, blossomM);
  /* saules pleureurs */
  const willows = placeMany(40, (x, z, h) => { const d = waterDist(x, z); return d > 2.5 && d < 7 && z < 160 && freeSpot(x, z) && Math.hypot(x - HOME.x, z - HOME.z) > 32; }, treeItem(.7, .85, 1.25), 300);
  block(willows, 3.4, 3.5);
  { const [t, c, h] = willowTree(); scatter(t, barkM, willows, { cast: true }); scatter(c, greenM, willows, { cast: true }); scatter(h, cardMat(TEX.willow, .13, .14), willows, { cast: true }); }
  const bam = placeMany(55, (x, z, h) => land(1)(x, z, h) && waterDist(x, z) > 7 && (Math.hypot(x + 80, z - 30) < 45 || Math.hypot(x - 70, z + 90) < 45), treeItem(.75, .8, 1.15), 500);
  { const [t, c] = bambooClump(); scatter(t, vmat({}, .11), bam, { cast: true }); scatter(c, greenM, bam, { cast: true }); }

  /* buissons, touffes hautes */
  const bushItem = (x, z, h) => ({ x, z, y: h - .12, s: rr(.6, 1.35), ry: R() * TAU });
  scatter(bushGeo(0xffffff), greenM, placeMany(MOBILE ? 260 : 420, (x, z, h) => h > .9 && h < 18 && Math.abs(x) < 140 && z > -220 && z < 180 && waterDist(x, z) > 3 && Math.hypot(x - HOME.x, z - HOME.z) > 13 && Math.hypot(x - FIRE.x, z - FIRE.z) > 7, bushItem), { cast: true, chunk: 60 });
  scatter(bushGeo(0xe0ecd8), deepM, placeMany(MOBILE ? 180 : 300, (x, z, h) => h > 1 && h < 24 && Math.abs(x) < 160 && z > -230 && waterDist(x, z) > 6 && freeSpot(x, z), bushItem), { cast: true, chunk: 60 });
  const grassM = vmat({ side: THREE.DoubleSide }, .14);
  const gItem = (x, z, h) => ({ x, z, y: h - .04, s: rr(.75, 1.3), ry: R() * TAU });
  for (const m of scatter(grassTuft(14, .7, .022, 0x4a7a2a, 0xc8d870), grassM, placeMany(MOBILE ? 500 : 1100, (x, z, h) => h > .7 && h < 14 && Math.abs(x) < 130 && z > -200 && waterDist(x, z) < 12 && Math.hypot(x - HOME.x, z - HOME.z) > 13, gItem, 60), { chunk: 60 })) m.layers.set(1);
  scatter(cattails(), grassM, placeMany(360, (x, z, h) => h > -.75 && h < .35 && coastZ(x) - z > 20 && Math.hypot(x - HOME.x, z - HOME.z) > 24, gItem, 260), { chunk: 70 });
  const fcols = [0xffffff, 0xffd84d, 0xff8fb4, 0xc6a2ff, 0xff9c66, 0x9fd0ff].map(col);
  const flowers = [];
  for (let k = 0; k < (MOBILE ? 120 : 190); k++) {
    let cx, cz, t = 0;
    do { cx = k < 30 ? HOME.x + rr(-16, 18) : rr(-140, 140); cz = k < 30 ? HOME.z + rr(-20, 22) : rr(-200, 170); } while (heightAt(cx, cz) < .8 && t++ < 20);
    const c = pick(fcols);
    for (let i = 0; i < 12; i++) { const x = cx + rr(-2.6, 2.6), z = cz + rr(-2.6, 2.6), h = heightAt(x, z); if (h > .7 && h < 14 && Math.hypot(x - HOME.x, z - HOME.z) > 7 && trodden(x, z, Math.hypot(x - HOME.x, z - HOME.z)) < .1) flowers.push({ x, z, y: h - .03, s: rr(.6, 1.05), ry: R() * TAU, c }); }
  }
  for (const m of scatter(flower(), vmat({ side: THREE.DoubleSide, emissive: 0x141008 }, .1), flowers, { chunk: 70 })) m.layers.set(1);
  const mush = [];
  for (let i = 0; i < 60; i++) { const t = i < 24 ? pick(maples.concat(cherry)) : { x: rr(-130, 130), z: rr(-190, 160), s: 1 }; const x = t.x + rr(-2.2, 2.2), z = t.z + rr(-2.2, 2.2), h = heightAt(x, z); if (h > .8 && Math.hypot(x - HOME.x, z - HOME.z) > 7) mush.push({ x, z, y: h - .03, s: rr(.7, 1.4), ry: R() * TAU }); }
  for (const m of scatter(mushrooms(), vmat({ emissive: 0x160c08 }), mush, { cast: true })) m.layers.set(1);

  /* rochers moussus */
  const rockM = triMat(TEX.rock, { scale: .42, contrast: 1.7, moss: .92 });
  for (let v = 0; v < 3; v++) {
    const items = placeMany(120, (x, z, h) => h > -1.4 && h < .7 && freeSpot(x, z), (x, z, h) => { const s = R() < .09 ? rr(1.5, 2.7) : rr(.25, .9); if (s > 1.2) addCollider(x, z, s * .85); return { x, z, y: h, s, ry: R() * TAU, rz: rr(-.15, .15) }; }, 160);
    items.push(...placeMany(100, (x, z, h) => h < -1.2, (x, z, h) => ({ x, z, y: h, s: rr(.3, 1.1), ry: R() * TAU }), 100));
    items.push(...placeMany(34, land(5), (x, z, h) => ({ x, z, y: h, s: rr(.8, 2.6), ry: R() * TAU }), 100));
    scatter(rockGeo(v * 9 + 2, MOBILE ? 2 : 3), rockM, items, { cast: true });
  }
  const seaRocks = [];
  for (const [x, dz, s] of [[-52, 8, 4.5], [-60, 20, 3], [-45, 24, 2.2], [48, 16, 3.8], [58, 30, 5], [40, 38, 2.4], [-90, 40, 6], [100, 45, 7], [-14, 55, 2.5], [70, 6, 2.6]]) {
    const z = coastZ(x) + dz; seaRocks.push({ x, z, y: Math.max(heightAt(x, z), -2.5) + s * .25, s, sy: s * 1.15, ry: R() * TAU }); addCollider(x, z, s * .9);
  }
  scatter(rockGeo(31, 7), rockM, seaRocks, { cast: true });
  const pebbles = placeMany(MOBILE ? 700 : 1600, (x, z, h) => h > -1.6 && h < .35 && Math.abs(x) < 130 && z > -200, (x, z, h) => ({ x, z, y: h + .02, sx: rr(.07, .22), sy: rr(.04, .12), sz: rr(.07, .2), ry: R() * TAU, c: new THREE.Color().setHSL(rr(.06, .12), rr(.05, .3), rr(.6, 1.1)) }), 40);
  for (const m of scatter(rockGeo(55, 1), triMat(TEX.rock, { scale: 1.4, contrast: 1.2 }), pebbles)) m.layers.set(1);

  const kelpM = vmat({ side: THREE.DoubleSide, emissive: 0x071a0c }, .2);
  scatter(kelp(), kelpM, placeMany(460, (x, z, h) => h < -3.6 || (h < -2.2 && coastZ(x) < z), (x, z, h) => ({ x, z, y: h - .1, s: Math.min(rr(.6, 1.25), -h / 3), ry: R() * TAU }), 120), { chunk: 70 });
  scatter(grassTuft(14, 1, .04, 0x2c6042, 0x83b963), kelpM, placeMany(800, (x, z, h) => h < -1 && h > -6, (x, z, h) => ({ x, z, y: h - .05, s: rr(.6, 1.1), ry: R() * TAU }), 80), { chunk: 70 });

  const pads = [], lot = [];
  for (let i = 0; i < 120; i++) {
    const a = R() * TAU, r = rr(14, 34), x = POND.x + Math.cos(a) * r, z = POND.z + Math.sin(a) * r;
    if (heightAt(x, z) > -.6) continue;
    const s = rr(.45, 1.2); pads.push({ x, z, y: .055 + R() * .02, s, ry: R() * TAU });
    if (lot.length < 16 && R() < .2) lot.push({ x: x + .3, z, y: .07, s: rr(.8, 1.15), ry: R() * TAU });
  }
  scatter(lilyPad(), vmat({ side: THREE.DoubleSide, emissive: 0x0a1406 }), pads);
  scatter(lotusGeo(), vmat({ emissive: 0x241018 }), lot);

  /* plage : coquillages, étoiles de mer, bois flotté */
  const beach = (x, z, h) => h > .1 && h < 1.4 && coastZ(x) - z < 14 && coastZ(x) - z > 0;
  const shell = new THREE.SphereGeometry(.22, 28, 8, 0, TAU, 0, Math.PI / 2); { const p = shell.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.abs(Math.sin(a * 9)) * .08; p.setXYZ(i, p.getX(i) * k, p.getY(i) * .45 * k, p.getZ(i) * .8 * k); } shell.computeVertexNormals(); }
  const shellM = vmat({ side: THREE.DoubleSide });
  scatter(paint(shell, 0xfff0df, (c, x, y, z) => c.lerp(col(0xf0a988), Math.abs(Math.sin(Math.atan2(z, x) * 9)) * .8)), shellM, placeMany(160, beach, (x, z, h) => ({ x, z, y: h, s: rr(.5, 1.2), ry: R() * TAU }), 200));
  const star = []; for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(.12, .5, 10, 4); g.rotateZ(-Math.PI / 2); g.translate(.25, 0, 0); g.rotateY(i / 5 * TAU); g.scale(1, .5, 1); star.push(paint(g, 0xf4824a, (c, x, y, z) => c.multiplyScalar(.8 + noise(x * 40, z * 40) * .5))); }
  scatter(merge(star), shellM, placeMany(45, beach, (x, z, h) => ({ x, z, y: h + .05, s: rr(.7, 1.3), ry: R() * TAU }), 300));
  const logs = [];
  for (const [x, z, ry, s] of [[30, 58, .4, 1], [-20, 8, 1.9, 1.1], [-30, coastZ(-30) - 7, 2.6, .9], [66, coastZ(66) - 6, .9, 1.2], [-104, -8, .2, 1.3], [44, -70, 1.2, 1]]) {
    const p = findShore(x, z, 1, .1, 1); logs.push({ x: p.x, z: p.z, y: heightAt(p.x, p.z) + .25, s, ry }); addCollider(p.x, p.z, .8);
  }
  scatter(logGeo(4.2, .46), triMat(TEX.bark, { scale: .8, contrast: 2, moss: .6 }), logs, { cast: true });
}
/* rondin couché avec ses cernes aux extrémités */
function logGeo(len, rad) {
  const lg = new THREE.CylinderGeometry(rad * .92, rad, len, 20, 10); const p = lg.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (Math.abs(y) < len / 2 - .01) { const k = 1 + (noise(y * 4, Math.atan2(p.getZ(i), p.getX(i)) * 3) - .5) * .18; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
  lg.computeVertexNormals(); lg.rotateZ(Math.PI / 2);
  return paint(lg, 0x80603f, (c, x, y, z) => { if (Math.abs(x) > len / 2 - .01) { c.set(0xd0a870); c.multiplyScalar(Math.sin(Math.hypot(y, z) * 70) > .5 ? .72 : 1); } });
}
