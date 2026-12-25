/* ===== Relief : rivière, étang, mer ===== */
const RIVER_PTS = [[40,-380],[10,-290],[58,-200],[25,-115],[-5,-42],[26,24],[0,85],[24,135],[10,190],[4,260]];
const riverCurve = new THREE.CatmullRomCurve3(RIVER_PTS.map(p => new THREE.Vector3(p[0], 0, p[1])));
const RIVER = riverCurve.getSpacedPoints(96);
const POND = { x: -74, z: -34, r: 37 };
const CHANNEL = [[-46,-34],[-26,-48],[-4,-42]];
/* la rivière magique : un bras caché qui part vers l'est et finit en bassin */
const MAGIC_PTS = [[22,-117],[48,-140],[78,-134],[102,-160],[132,-156]], BASIN = { x: 146, z: -150, r: 24 };
function magicDist(x, z) { let d = 1e9; for (let i = 0; i < MAGIC_PTS.length - 1; i++) d = Math.min(d, segDist(x, z, ...MAGIC_PTS[i], ...MAGIC_PTS[i + 1])[0]); return d; }
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az; let t = ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - ax - dx * t, ez = pz - az - dz * t; return [Math.sqrt(ex * ex + ez * ez), t];
}
const coastZ = x => 186 + Math.sin(x * .027) * 13 + (noise(x * .03, 3.3) - .5) * 22 - smooth(20, 70, Math.abs(x - 8)) * 4;
function riverInfo(x, z) {
  let best = 1e9, bi = 0;
  for (let i = 0; i < 96; i++) {
    const a = RIVER[i], b = RIVER[i + 1];
    if (Math.abs((a.z + b.z) / 2 - z) - 14 > best) continue;
    const d = segDist(x, z, a.x, a.z, b.x, b.z)[0]; if (d < best) { best = d; bi = i; }
  }
  const zz = RIVER[bi].z, hw = 11 + smooth(-260, 0, zz) * 3 + smooth(120, 200, zz) * 17;
  return [best - hw, bi];
}
const HOME = { x: 53, z: 34 };
function waterSDF(x, z) {
  const wob = (noise(x * .07, z * .07) - .5) * 5;
  const [riv, ri] = riverInfo(x, z);
  const pond = Math.hypot(x - POND.x, z - POND.z) - POND.r - (noise(x * .05 + 11, z * .05) - .5) * 14;
  const ch = Math.min(segDist(x, z, ...CHANNEL[0], ...CHANNEL[1])[0], segDist(x, z, ...CHANNEL[1], ...CHANNEL[2])[0]) - 6.5;
  const sea = coastZ(x) - z;
  const mg = Math.min(magicDist(x, z) - 7, Math.hypot(x - BASIN.x, z - BASIN.z) - BASIN.r) + wob * .35;
  return { mg, riv: riv + wob * .6, pond, ch: ch + wob * .4, sea: sea + wob * .5, ri };
}
function rawHeight(x, z) {
  const w = waterSDF(x, z);
  const s = Math.min(w.riv, w.pond, w.ch, w.sea, w.mg);
  let h;
  if (s < 0) {
    h = 0;
    if (w.riv < 0) h = Math.min(h, Math.max(-4.6, w.riv * .55));
    if (w.pond < 0) h = Math.min(h, Math.max(-6, w.pond * .34));
    if (w.ch < 0) h = Math.min(h, Math.max(-3.2, w.ch * .55));
    if (w.sea < 0) h = Math.min(h, Math.max(-13, w.sea * .24));
    if (w.mg < 0) h = Math.min(h, Math.max(-4.8, w.mg * .46));
    h += (noise(x * .16, z * .16) - .5) * 1.3 * smooth(0, -6, s) - .05;
  } else {
    const base = 1.2 + fbm(x * .018, z * .018) * 6 - 1.2;
    const edge = smooth(95, 260, Math.abs(x - 10) + (fbm(x * .01, z * .01) - .5) * 60);
    const north = smooth(-190, -330, z);
    const mount = Math.max(edge, north) * (14 + fbm(x * .021 + 4, z * .021) * 44);
    const low = Math.min(s * .17, 1.25) + (noise(x * .2, z * .2) - .5) * .25 * smooth(0, 5, s);
    h = lerp(low, Math.max(1.3, base) + mount * smooth(8, 70, s), smooth(5, 28, s));
    if (w.sea < 40) h = lerp(low * .8, h, smooth(8, 40, w.sea));
  }
  const dh = Math.hypot(x - HOME.x, z - HOME.z);
  if (s > 0 && dh < 24) h = lerp(h, 1.7, (1 - smooth(10, 24, dh)) * smooth(0, 9, s));
  return h;
}
const GX0 = -360, GZ0 = -360, GSTEP = 1.25, GNX = 577, GNZ = 625;
const HG = new Float32Array(GNX * GNZ);
function buildHeights() { for (let j = 0; j < GNZ; j++) for (let i = 0; i < GNX; i++) HG[j * GNX + i] = rawHeight(GX0 + i * GSTEP, GZ0 + j * GSTEP); }
function heightAt(x, z) {
  let fx = (x - GX0) / GSTEP, fz = (z - GZ0) / GSTEP;
  fx = clamp(fx, 0, GNX - 1.001); fz = clamp(fz, 0, GNZ - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * GNX + i;
  return lerp(lerp(HG[k], HG[k + 1], u), lerp(HG[k + GNX], HG[k + GNX + 1], u), v);
}
const slopeAt = (x, z) => Math.hypot(heightAt(x + 1.2, z) - heightAt(x - 1.2, z), heightAt(x, z + 1.2) - heightAt(x, z - 1.2)) / 2.4;
/* sol praticable : relief, plus la terrasse du terrier */
function groundAt(x, z) { const h = heightAt(x, z); if (x > HOME.x - 14 && x < HOME.x - 4.6 && Math.abs(z - HOME.z) < 2.3) return Math.max(h, heightAt(HOME.x, HOME.z) + .25); return h; }
/* Avance depuis (x,z) dans une direction jusqu'à trouver la berge */
function findShore(x, z, dx, dz, margin = 3) { const l = Math.hypot(dx, dz); dx /= l; dz /= l; for (let i = 0; i < 260; i++) { if (heightAt(x, z) > .25 && heightAt(x + dx * margin, z + dz * margin) > .3) return { x: x + dx * margin, z: z + dz * margin }; x += dx; z += dz; } return { x, z }; }

/* couleur du sol + poids des matières (herbe, sable, terre, roche) */
function terrainColor(x, z, h, sl, out, w) {
  const n = noise(x * .09, z * .09), m = noise(x * .025 + 9, z * .025);
  const sea = coastZ(x) - z;
  if (h < -.25) {
    const deep = smooth(-1, -4, h);
    out.set(sea < 4 ? 0xc9b58a : 0x948a64).lerp(tc2.set(0x4d6248), deep * (.4 + n * .5));
    if (sea < 0) out.lerp(tc2.set(0x2f5a62), smooth(-4, -12, h));
    w[0] = 0; w[1] = sea < 4 ? 1 : .35; w[2] = sea < 4 ? 0 : .65; w[3] = n > .66 ? .6 : 0;
  } else {
    out.set(0x527f2c).lerp(tc2.set(0x8ba23a), m).lerp(tc2.set(0x3a6a2c), smooth(.45, .8, n));
    if (noise(x * .05, z * .05 + 40) > .66) out.lerp(tc2.set(0xab9a45), .5);
    out.lerp(tc2.set(0x2f5a2e), smooth(8, 26, h) * .7);
    const beach = smooth(20, 6, sea + n * 6), bank = smooth(.75, .12, h) * (1 - beach * .7), rock = smooth(.55, 1.05, sl) * .9, snow = smooth(38, 50, h + n * 8);
    out.lerp(tc2.set(0xe6cd96), beach);
    out.lerp(tc2.set(0x8d714a), bank);
    out.lerp(tc2.set(0x807a6d), rock);
    out.lerp(tc2.set(0xeef1f2), snow);
    w[1] = beach; w[2] = bank * (1 - beach); w[3] = Math.max(rock, snow * .5); w[0] = Math.max(0, 1 - beach - bank - rock - snow);
  }
  const dh = Math.hypot(x - HOME.x, z - HOME.z), dp = trodden(x, z, dh);
  if (h > 0 && dp > 0) { out.lerp(tc2.set(0x9a774b), dp * .9); w[2] = Math.max(w[2], dp); w[0] *= 1 - dp; }
  out.multiplyScalar(.9 + noise(x * .4, z * .4) * .2);
}
/* terre battue : devant le terrier, sentier, foyer */
const FIRE = { x: 44.5, z: 27 };
function trodden(x, z, dh) {
  let d = 0; const n = noise(x * .5, z * .5);
  if (dh < 11) d = 1 - smooth(4.5, 9.5, dh + n * 3);
  const fd = Math.hypot(x - FIRE.x, z - FIRE.z); if (fd < 6) d = Math.max(d, 1 - smooth(2.2, 4.6, fd + n * 1.6));
  if (z > 36 && z < 66 && x > 40 && x < 56) { const px = HOME.x - 2 - (z - HOME.z - 6) / 1.5 * .5 + Math.sin((z - HOME.z - 6) / 1.5) * 1.2; d = Math.max(d, (1 - smooth(.5, 2, Math.abs(x - px) + n)) * (1 - smooth(52, 62, z))); }
  return d;
}
const tc2 = new THREE.Color();
const windU = { uCam: { value: new THREE.Vector3() }, uPl: { value: new THREE.Vector3() } };
function buildTerrain() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime, uSun, tG: { value: TEX.grass }, tS: { value: TEX.sand }, tD: { value: TEX.dirt }, tR: { value: TEX.rock } });
    s.vertexShader = 'attribute vec4 splat; varying vec4 vS; varying vec3 vW; varying vec3 vWN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz; vS=splat; vWN=normal;');
    s.fragmentShader = `varying vec4 vS; varying vec3 vW; varying vec3 vWN; uniform float uTime; uniform float uSun; uniform sampler2D tG,tS,tD,tR;
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float detail(vec2 p){ vec4 w=vS; float t = w.x+w.y+w.z+w.w + 1e-4; w/=t;
      float g=mix(texture2D(tG,p*.21).g, texture2D(tG,p*.057+.37).g, .4);
      float r=texture2D(tR,p*.11).g; if(abs(vWN.y)<.8) r=texture2D(tR,vec2(p.x+p.y, vW.y)*.12).g;
      return g*w.x + texture2D(tS,p*.23).g*w.y + texture2D(tD,p*.19).g*w.z + r*w.w; }
    ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float dt0 = detail(vW.xz);
      diffuseColor.rgb *= max(.1, 1. + (dt0-.27)*(1.7*vS.x + 1.1*vS.y + 1.9*vS.z + 1.8*vS.w + .2));
      diffuseColor.rgb *= 0.86 + 0.28*vn(vW.xz*.16);
      diffuseColor.rgb *= 1.0 - 0.42*(1.0-smoothstep(0.0,0.45,abs(vW.y-0.02)));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float e=.09; vec3 bump = vec3(dt0-detail(vW.xz+vec2(e,0.)), 0., dt0-detail(vW.xz+vec2(0.,e)));
        normal = normalize(normal + (viewMatrix*vec4(bump*(2.2 + 1.5*vS.z + 2.*vS.w),0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(vW.y<-0.15){ vec2 p=vW.xz*0.55; float a=vn(p+vec2(uTime*0.35,uTime*0.21)); float b=vn(p*1.4-vec2(uTime*0.27,-uTime*0.31));
        float c=pow(1.0-abs(a-b),9.0); totalEmissiveRadiance += vec3(0.55,0.75,0.55)*c*0.34*uSun*smoothstep(-9.0,-0.8,vW.y); }`);
  };
  const STEP = MOBILE ? 2.4 : 1.8, CH = 6, W = 720, D = 780;
  const tmp = new THREE.Color(), wt = [0, 0, 0, 0];
  for (let cz = 0; cz < CH; cz++) for (let cx = 0; cx < CH; cx++) {
    const w = W / CH, d = D / CH, nx = Math.round(w / STEP), nz = Math.round(d / STEP);
    const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2);
    g.translate(GX0 + w * (cx + .5), 0, GZ0 + d * (cz + .5));
    const p = g.attributes.position, c = new Float32Array(p.count * 3), sp = new Float32Array(p.count * 4), nor = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z); p.setY(i, h);
      const e = 1.4, gx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), gz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
      nor.setXYZ(i, -gx / l, 1 / l, -gz / l);
      terrainColor(x, z, h, Math.hypot(gx, gz), tmp, wt); c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b; sp.set(wt, i * 4);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('splat', new THREE.BufferAttribute(sp, 4));
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; scene.add(mesh);
  }
}
/* Herbe dense qui suit la caméra : des touffes replacées en boucle autour de l'observateur */
let grassMesh;
function buildGrass() {
  const data = new Uint16Array(GNX * GNZ * 4), H = THREE.DataUtils.toHalfFloat, tmp = new THREE.Color(), wt = [0, 0, 0, 0];
  for (let j = 0; j < GNZ; j++) for (let i = 0; i < GNX; i++) {
    const k = j * GNX + i, x = GX0 + i * GSTEP, z = GZ0 + j * GSTEP, h = HG[k]; data[k * 4] = H(h);
    if (h > .2 && h < 24 && Math.abs(x) < 240 && z > -320 && z < 240) {
      const sl = slopeAt(x, z); terrainColor(x, z, h, sl, tmp, wt);
      const house = Math.hypot(x - HOME.x, z - HOME.z) < 6.4 || (x > HOME.x - 15 && x < HOME.x - 3 && Math.abs(z - HOME.z) < 3);
      data[k * 4 + 1] = H(house ? 0 : smooth(.35, .9, wt[0]) * smooth(.25, .8, h));
      data[k * 4 + 2] = H(tmp.r); data[k * 4 + 3] = H(tmp.g);
    }
  }
  const tex = new THREE.DataTexture(data, GNX, GNZ, THREE.RGBAFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  /* une touffe : brins courbes à trois segments */
  const pos = [], uvb = [], r = rng(12), BL = 6;
  for (let b = 0; b < BL; b++) {
    const a = r() * TAU, rad = r() * .36, bx = Math.cos(a) * rad, bz = Math.sin(a) * rad, hh = .2 + r() * .27, lean = .07 + r() * .24, face = r() * TAU, wx = Math.cos(face) * .032, wz = Math.sin(face) * .032;
    const P = k => { const t = k / 3; return [bx + Math.cos(a) * lean * t * t, hh * (t - .18 * t * t) * 1.22, bz + Math.sin(a) * lean * t * t, 1 - t * .9, t]; };
    for (let k = 0; k < 3; k++) {
      const A = P(k), B = P(k + 1), L = (v, s) => [v[0] + wx * v[3] * s, v[1], v[2] + wz * v[3] * s, v[4]];
      const q = k < 2 ? [L(A, -1), L(A, 1), L(B, 1), L(A, -1), L(B, 1), L(B, -1)] : [L(A, -1), L(A, 1), [B[0], B[1], B[2], 1]];
      for (const v of q) { pos.push(v[0], v[1], v[2]); uvb.push(v[3], r()); }
    }
  }
  const N = MOBILE ? 11000 : 30000, R0 = MOBILE ? 30 : 42;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uvb', new THREE.Float32BufferAttribute(uvb, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((v, i) => i % 3 === 1 ? 1 : 0), 3));
  const off = new Float32Array(N * 4), side = Math.ceil(Math.sqrt(N));
  for (let i = 0; i < N; i++) { off[i * 4] = ((i % side) + r()) / side * R0 * 2; off[i * 4 + 1] = ((i / side | 0) + r()) / side * R0 * 2; off[i * 4 + 2] = r() * TAU; off[i * 4 + 3] = r(); }
  g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime, tH: { value: tex }, uCam: windU.uCam, uPl: windU.uPl, uSun });
    s.vertexShader = `attribute vec4 off; attribute vec2 uvb; uniform sampler2D tH; uniform float uTime; uniform vec3 uCam,uPl; varying vec3 vG; varying vec3 vGW;
    ` + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.,1.,0.);').replace('#include <begin_vertex>', `
      float R0=${R0.toFixed(1)};
      vec2 w = mod(off.xy - uCam.xz + R0, 2.*R0) - R0 + uCam.xz;
      vec4 tx = texture2D(tH, (w - vec2(${GX0.toFixed(1)},${GZ0.toFixed(1)}))/vec2(${((GNX - 1) * GSTEP).toFixed(1)},${((GNZ - 1) * GSTEP).toFixed(1)}));
      float dist = length(w-uCam.xz);
      float k = smoothstep(.02,.6,tx.g) * (1.-smoothstep(R0*.62,R0*.98,dist)) * step(off.w, tx.g*1.2);
      float ca=cos(off.z), sa=sin(off.z);
      vec3 p = position; p.xz = mat2(ca,sa,-sa,ca)*p.xz; p *= (.65+off.w*.75)*k;
      float t=uvb.x, ph=uTime*1.7+w.x*.23+w.y*.19;
      p.xz += (vec2(sin(ph)+.45*sin(ph*2.4+off.w*9.), cos(ph*.8)) * .11 + vec2(.05)) * t*t*k;
      vec2 away = w - uPl.xz; float d2 = length(away); float push = (1.-smoothstep(.4,1.5,d2))*step(abs(uPl.y-tx.r),1.5);
      p.xz += away/(d2+.001) * push * .5 * t; p.y *= 1. - push*.45;
      vec3 transformed = vec3(w.x + p.x, tx.r - .03 + p.y, w.y + p.z);
      vec3 base = vec3(tx.b, tx.a, tx.b*.25);
      float dry = fract(off.w*7.31);
      vG = base * mix(.7, 1.75, t) * (.85+uvb.y*.1+dry*.2) + vec3(.09,.085,.0)*t*t*(.5+dry);
      vGW = transformed;`);
    s.fragmentShader = 'varying vec3 vG; varying vec3 vGW; uniform float uSun;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vG;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  grassMesh = new THREE.Mesh(g, m); grassMesh.frustumCulled = false; grassMesh.receiveShadow = true; grassMesh.layers.set(1); scene.add(grassMesh);
}
