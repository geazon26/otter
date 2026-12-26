/* ===== La loutre cendrée : un seul corps (tools/model.py), squelette et fourrure en couches ===== */
const rimPatch = src => src.replace('#include <dithering_fragment>', `#include <dithering_fragment>
  float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0);
  gl_FragColor.rgb += vec3(0.21,0.16,0.10) * rim;`);
const otterMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const skinMat = new THREE.MeshLambertMaterial({ vertexColors: true });
skinMat.onBeforeCompile = s => { s.fragmentShader = rimPatch(s.fragmentShader); };
const otterEyeM = new THREE.MeshStandardMaterial({ color: 0x0c0603, roughness: .05, metalness: .25 });
const otterNoseM = new THREE.MeshStandardMaterial({ color: 0x3a2a28, roughness: .36 });
const catNoseM = new THREE.MeshStandardMaterial({ color: 0xd9808a, roughness: .42 }), pupilM = new THREE.MeshBasicMaterial({ color: 0x080503 });
const glintM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.3, 1.3) });
function ball(r, color, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0, w = 14, h = 10) { const g = new THREE.SphereGeometry(r, w, h); g.scale(sx, sy, sz); g.translate(x, y, z); return paint(g, color); }
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), ZAXIS = new THREE.Vector3(0, 0, 1);

const SHELLS = MOBILE ? 7 : 12, FUR_LEN = .044;
const furMats = Array.from({ length: SHELLS }, (_, i) => {
  const k = (i + 1) / SHELLS, m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    s.uniforms.uK = { value: k };
    s.vertexShader = 'attribute float aLen; uniform float uK; varying vec3 vFur; varying float vL;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float fl = aLen*${FUR_LEN.toFixed(3)}; transformed += normal*uK*fl; transformed.z -= uK*uK*fl*1.6; transformed.y -= uK*uK*fl*.4; vFur = position; vL = aLen;`);
    s.fragmentShader = rimPatch('uniform float uK; varying vec3 vFur; varying float vL;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q = vFur*vec3(105.,105.,52.); vec3 cell = floor(q);
      float h = fract(sin(dot(cell, vec3(12.9898,78.233,37.719)))*43758.5453);
      vec3 f = fract(q)-.5; f.z *= .45;
      if (vL < .06 || h < uK*.8+.04 || dot(f,f) > .5*(1.15-uK)) discard;
      diffuseColor.rgb *= (.8 + .46*uK) * (.82 + .36*fract(h*13.7));`));
  };
  return m;
});

/* décodage du maillage */
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const otterBases = new Map(), otterGeos = new Map();
function otterBase(species) {
  if (otterBases.has(species)) return otterBases.get(species);
  const D = OTTER_VARIANTS[species] || OTTER_DATA, n = D.n, p16 = new Int16Array(bytes(D.pos).buffer), n8 = new Int8Array(bytes(D.nor).buffer), c8 = bytes(D.col);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), len = new Float32Array(n);
  for (let i = 0; i < n * 3; i++) { pos[i] = p16[i] / 32767 * D.scale; nor[i] = n8[i] / 127; }
  for (let i = 0; i < n; i++) len[i] = c8[i * 4 + 3] / 255;
  const attr = {
    position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 3), aLen: new THREE.BufferAttribute(len, 1),
    skinIndex: new THREE.BufferAttribute(new Uint16Array(bytes(D.si)), 4), skinWeight: new THREE.BufferAttribute(Float32Array.from(bytes(D.sw), v => v / 255), 4)
  };
  const B = { D, attr, index: new THREE.BufferAttribute(new Uint16Array(bytes(D.idx).buffer), 1), col: c8, pink: bytes(D.pink), n };
  otterBases.set(species, B); return B;
}
const BOUNDS = new THREE.Sphere(new THREE.Vector3(0, .5, -.4), 2.3), PINK = new THREE.Color(0xd98d86);
function otterGeo(species, fur, cream, paw) {
  const key = species + fur.getHexString() + cream.getHexString() + paw.getHexString(); if (otterGeos.has(key)) return otterGeos.get(key);
  const B = otterBase(species), g = new THREE.BufferGeometry(), c = new THREE.Color(), out = new Float32Array(B.n * 3), P = B.attr.position.array;
  for (const [name, a] of Object.entries(B.attr)) g.setAttribute(name, a);
  g.setIndex(B.index);
  for (let i = 0; i < B.n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    c.copy(fur).lerp(cream, B.col[i * 4] / 255).lerp(paw, B.col[i * 4 + 1] / 255);
    /* poil poivre et sel, un peu plus chaud sur les flancs */
    const grain = noise(x * 14 + z * 5, y * 14 + z * 9) * .2 + noise(x * 47 - z * 31, y * 53 + z * 23) * .1;
    c.multiplyScalar(B.col[i * 4 + 2] / 255 * (.86 + grain)); if (species !== 'cat') c.r *= 1 + .06 * smooth(.62, .3, y);
    c.lerp(PINK, B.pink[i] / 255 * .85);
    out[i * 3] = c.r; out[i * 3 + 1] = c.g; out[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); g.boundingSphere = BOUNDS; otterGeos.set(key, g); return g;
}

/* longueurs et angles de repos des pattes, relevés sur le squelette */
const LEG = (() => {
  const at = {}; for (const [n, , p] of OTTER_DATA.bones) at[n] = p;
  const leg = (u, l, e) => { const A = at[u], B = at[l], C = at[e]; return { a: Math.hypot(B[1] - A[1], B[2] - A[2]), b: Math.hypot(C[1] - B[1], C[2] - B[2]), r1: Math.atan2(B[2] - A[2], A[1] - B[1]), r2: Math.atan2(C[2] - B[2], B[1] - C[1]), y0: C[1], z0: C[2] }; };
  const front = leg('armL', 'foreL', 'handL'); front.z0 -= .04;
  return { front, back: leg('thighL', 'shinL', 'footL') };
})();
const jawM = new THREE.MeshLambertMaterial({ color: 0x5a2a2a }), morselGold = new THREE.MeshBasicMaterial({ color: 0xffb938 });
class Otter {
  constructor(o = {}) {
    const species = this.species = o.species || 'otter', cat = species === 'cat';
    const fur = col(o.fur || 0x7b6b5d).multiplyScalar(.94), cream = col(o.cream || 0xf0e3c9), paw = col(o.paw || 0x4a3b32);
    const D = OTTER_DATA, V = otterBase(species).D;
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body);
    this.rig = new THREE.Group(); this.body.add(this.rig);
    this.group.scale.setScalar(o.scale || 1); this.furN = -1;
    /* squelette */
    const B = this.bones = {}, list = [], at = {};
    for (const [name, parent, p] of D.bones) {
      const b = new THREE.Bone(); at[name] = p; B[name] = b; list.push(b);
      if (parent) { b.position.set(p[0] - at[parent][0], p[1] - at[parent][1], p[2] - at[parent][2]); B[parent].add(b); } else b.position.set(...p);
      b.userData.rest = b.position.clone();
    }
    B.hips.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(list), geo = otterGeo(species, fur, cream, paw), I = new THREE.Matrix4();
    this.rig.add(B.hips);
    const skin = (mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(skeleton, I); m.boundingSphere = BOUNDS; m.receiveShadow = true; this.rig.add(m); return m; };
    skin(skinMat).castShadow = true;
    /* calque 1 : la fourrure et les détails du visage ne sont pas redessinés dans les reflets */
    this.shells = Array.from({ length: SHELLS }, (_, i) => { const m = skin(furMats[i]); m.renderOrder = i; m.layers.set(1); return m; });

    /* visage, accroché à l'os de la tête */
    const head = this.head = B.head, H = at.head, local = p => new THREE.Vector3(p[0] - H[0], p[1] - H[1], p[2] - H[2]);
    const part = (geo, mat, pos, parent = head) => { const m = new THREE.Mesh(geo, mat); m.position.copy(pos); parent.add(m); return m; };
    const zero = new THREE.Vector3();
    const irisM = cat ? new THREE.MeshStandardMaterial({ color: o.iris || 0x8fd14f, roughness: .12, metalness: .1, emissive: col(o.iris || 0x8fd14f).multiplyScalar(.12) }) : otterEyeM;
    const R0 = cat ? .047 : .045;
    this.eyes = V.eyes.map((p, i) => {
      const s = i ? 1 : -1, dir = new THREE.Vector3(s * (cat ? .4 : .45), cat ? .1 : .18, .88).normalize(), e = new THREE.Group();
      e.position.copy(local(p)).addScaledVector(dir, -R0 * .55); e.lookAt(e.position.clone().add(dir)); head.add(e);
      part(new THREE.SphereGeometry(R0, 20, 16), irisM, zero, e);
      if (cat) part(new THREE.SphereGeometry(R0 * .72, 14, 12).scale(.42, 1, .5), pupilM, new THREE.Vector3(0, 0, R0 * .7), e);
      /* deux reflets : le regard s'allume */
      part(new THREE.SphereGeometry(.0105, 10, 8), glintM, new THREE.Vector3(-.014, .017, R0 * .92), e);
      part(new THREE.SphereGeometry(.0048, 8, 6), glintM, new THREE.Vector3(.016, -.014, R0 * .93), e);
      const lid = part(new THREE.TorusGeometry(R0 * 1.02, .0078, 8, 20, Math.PI * 1.04), new THREE.MeshLambertMaterial({ color: fur.clone().multiplyScalar(.45) }), new THREE.Vector3(0, .002, R0 * .34), e); lid.rotation.z = -.07;
      return e;
    });
    const nr = cat ? .033 : .055, ng = new THREE.SphereGeometry(nr, 22, 16), np = ng.attributes.position;
    for (let i = 0; i < np.count; i++) { const y = np.getY(i) / nr, w = 1.45 - smooth(.3, -1, y) * .75; np.setXYZ(i, np.getX(i) * w, np.getY(i) * .72, np.getZ(i) * .62); }
    ng.computeVertexNormals(); part(ng, cat ? catNoseM : otterNoseM, local(V.nose).add(new THREE.Vector3(0, .002, -.006)));
    for (const s of [-1, 1]) part(new THREE.SphereGeometry(cat ? .006 : .01, 8, 6).scale(1.4, .8, 1), new THREE.MeshBasicMaterial({ color: 0x0a0505 }), local(V.nose).add(new THREE.Vector3(s * (cat ? .019 : .033), -.002, cat ? .014 : .024)));
    const lineM = new THREE.MeshLambertMaterial({ color: 0x4a302a });
    for (const line of V.mouth) head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map(local)), 16, .0052, 5), lineM));
    const wp = [], r = rng(31);
    V.whisk.forEach((p, i) => {
      const root = local(p), s = Math.sign(root.x), long = cat ? 1.6 : 1, end = root.clone().add(new THREE.Vector3(s * (.11 + r() * .13) * long, (.015 - (i % 15) * .006 - r() * .04) * (cat ? .7 : 1), -.01 - r() * .09)), mid = root.clone().lerp(end, .55); mid.y += .025; mid.z += .035;
      const q = new THREE.QuadraticBezierCurve3(root, mid, end).getPoints(5); for (let k = 0; k < 5; k++) wp.push(q[k].x, q[k].y, q[k].z, q[k + 1].x, q[k + 1].y, q[k + 1].z);
    });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
    head.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: o.whisker || 0xfbf4e4, transparent: true, opacity: cat ? .85 : .62 })));
    this.mouth = new THREE.Group(); this.mouth.position.copy(local(V.nose)).add(new THREE.Vector3(0, -.09, -.02)); head.add(this.mouth);
    this.jaw = part(new THREE.SphereGeometry(.035, 14, 10).scale(1.35, .8, .9), jawM, local(V.nose).add(new THREE.Vector3(0, -.082, -.028))); this.jaw.visible = false;

    head.traverse(m => m.layers.set(1));
    /* petits détails invisibles de loin : paupières, narines, bouche, moustaches */
    this.tiny = []; head.traverse(m => { if (m.isLine || m.geometry?.type === 'TubeGeometry' || m.geometry?.type === 'TorusGeometry' || (m.geometry?.parameters?.radius || 1) <= .011) this.tiny.push(m); });
    if (species === 'beaver') {
      /* les deux grandes dents du castor */
      for (const s of [-1, 1]) part(new THREE.BoxGeometry(.044, .082, .022), new THREE.MeshLambertMaterial({ color: 0xffe6a8, emissive: 0x2a2008 }), local(V.nose).add(new THREE.Vector3(s * .025, -.118, .004)));
    }
    if (o.scarf) {
      const a = new THREE.TorusGeometry(.212, .05, 12, 36), b = new THREE.TorusGeometry(.2, .042, 10, 36); b.translate(0, 0, .055);
      const s = new THREE.Mesh(merge([paint(a, o.scarf), paint(b, o.scarf), box(.13, .3, .035, o.scarf, .08, -.3, .06)]), triMat(TEX.cloth, { scale: 3, contrast: .8 }));
      s.position.set(0, .08, .13); if (species === 'beaver') s.scale.setScalar(1.22); s.quaternion.setFromUnitVectors(ZAXIS, V1.set(0, .5, .86).normalize()); s.castShadow = true; B.neck.add(s);
    }
    if (o.bowtie) {
      const ring = new THREE.Mesh(paint(new THREE.TorusGeometry(.184, .016, 8, 36), o.bowtie), otterMat); ring.position.set(0, .06, .11); ring.quaternion.setFromUnitVectors(ZAXIS, V1.set(0, .45, .89).normalize()); B.neck.add(ring);
      const wing = s => { const w = new THREE.ConeGeometry(.058, .105, 14); w.rotateZ(s * Math.PI / 2); w.translate(s * .056, 0, 0); w.scale(1, 1, .45); return paint(w, o.bowtie); };
      const bow = new THREE.Mesh(merge([wing(1), wing(-1), ball(.025, o.bowtie, 1, 1.2, 1, 0, 0, .012)]), otterMat); bow.position.set(0, -.11, .19); bow.rotation.x = .45; B.neck.add(bow);
    }
    if (o.crown) this.addCrown(o.crown);
    if (o.hat) { const a = new THREE.CircleGeometry(.27, 28); a.scale(1, 1.2, 1); a.rotateX(-Math.PI / 2); const p = a.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -p.getX(i) * p.getX(i) * 1.5); a.computeVertexNormals(); a.translate(0, .25, .04); const hat = new THREE.Mesh(paint(a, o.hat, (cc, x, y, z) => { if (Math.abs(x) < .015 || Math.abs(Math.sin((z - Math.abs(x)) * 34)) < .12) cc.multiplyScalar(1.5); }), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); hat.castShadow = true; head.add(hat); }
    this.pebble = new THREE.Mesh(smoothNormals(jitterGeo(new THREE.IcosahedronGeometry(.075, 3), .2, 4)), new THREE.MeshStandardMaterial({ color: 0xc9d4da, roughness: .25, metalness: .15 })); this.pebble.visible = false; this.rig.add(this.pebble);
    this.t = Math.random() * 10; this.phase = 0; this.up = 0; this.swimK = 0; this.backK = 0; this.moveK = 0; this.curlK = 0; this.surfK = 0; this.shake = 0; this.blink = 2; this.stride = 0; this.turnK = 0; this.tailY = 0; this.tailV = 0; this.bob = 0; this.eatK = 0; this.eatClock = 0; this.food = null; this.seed = Math.random() * 20;
    this.pose(0, {});
    this.setFur(.5);
  }
  /* ce qu'elle tient pour manger : un poisson entier ou une petite bouchée */
  setFood(kind) {
    this.food?.removeFromParent(); this.food = null; if (!kind) return;
    if (FISH[kind] && kind !== 'dore') { this.food = fishModel(kind); this.food.scale.setScalar(.5); this.food.rotation.set(0, Math.PI / 2, 0); }
    else { const c = { dore: 0xffb938, crabe: 0xd9552f, moule: 0x2b3968, algue: 0x8ac23a, grenouille: 0x5da83b }[kind] || 0xd8a860; this.food = new THREE.Mesh(new THREE.SphereGeometry(.095, 16, 12).scale(1.45, .75, 1), kind === 'dore' ? morselGold : new THREE.MeshStandardMaterial({ color: c, roughness: .4 })); }
    this.rig.add(this.food);
  }
  /* densité de fourrure : 0 (loin) à 1 (tout près) */
  setFur(f) {
    const n = Math.round(f * SHELLS); if (n === this.furN) return; this.furN = n;
    for (const m of this.tiny) m.visible = f >= .5;
    this.shells.forEach((m, i) => { const step = n ? SHELLS / n : 0; m.visible = n > 0 && Math.floor((i + 1) / step) > Math.floor(i / step); });
  }
  addCrown(color) {
    const P = [];
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * TAU, x = Math.cos(a) * .135, z = Math.sin(a) * .125 + .07, pc = i % 2 ? 0xfff4f4 : color;
      for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; P.push(ball(.023, pc, 1, .5, 1, x + Math.cos(b) * .023, .208, z + Math.sin(b) * .023, 8, 6)); }
      P.push(ball(.016, 0xffd23e, 1, 1, 1, x, .22, z, 8, 6), ball(.034, 0x4f8a34, 1.2, .3, 1.2, Math.cos(a + .28) * .135, .196, Math.sin(a + .28) * .125 + .07, 8, 6));
    }
    this.head.add(new THREE.Mesh(merge(P), otterMat));
  }
  /* s : { speed, swim, surface, upright, back, juggle, curl, look, talking, roll } */
  pose(dt, s) {
    this.t += dt;
    const k = dt || 1, t = this.t, B = this.bones;
    this.swimK = damp(this.swimK, s.swim ? 1 : 0, 9, k);
    this.surfK = damp(this.surfK, s.surface ? 1 : 0, 6, k);
    this.up = damp(this.up, s.upright ? 1 : 0, 6, k);
    this.backK = damp(this.backK, s.back ? 1 : 0, 5, k);
    this.curlK = damp(this.curlK, s.curl ? 1 : 0, 5, k);
    const sp = s.speed || 0; this.moveK = damp(this.moveK, clamp(sp / 3, 0, 1), 8, k);
    this.slideK = damp(this.slideK || 0, s.slide ? 1 : 0, 12, k);
    const sl = this.slideK, sw = this.swimK, mv = this.moveK, up = this.up, bk = this.backK, curl = this.curlK, surf = this.surfK * sw;
    this.phase += dt * (sw > .5 ? 2.6 + sp * 1.05 : 1.5 + sp * 1.5);
    const cat = this.species === 'cat', three = this.species === 'tripod';
    const ph = this.phase, land = (1 - sw) * (1 - up) * (1 - curl) * (1 - sl), gait = smooth(4, 8.4, sp / (this.group.scale.x || 1)), breath = Math.sin(t * (curl > .5 ? 1.5 : 2.4));
    const R = {}; for (const n in B) R[n] = [0, 0, 0];
    const add = (n, w, x = 0, y = 0, z = 0) => { R[n][0] += x * w; R[n][1] += y * w; R[n][2] += z * w; };
    const sides = [['L', -1], ['R', 1]];

    /* torsion dans les virages : le corps se courbe, la queue suit avec retard */
    const turn = clamp((s.turn || 0) / 3.2, -1, 1), h = Math.min(dt, .033);
    this.turnK = damp(this.turnK, turn, 9, k);
    this.tailV += ((-this.turnK * .42 - this.tailY) * 55 - this.tailV * 8) * h; this.tailY += this.tailV * h;
    const bend = this.turnK * (1 - curl) * (1 - bk);
    add('hips', bend, 0, -.1); add('chest', bend, 0, .13); add('neck', bend, 0, .22); add('head', bend, 0, .16);
    for (let i = 1; i <= 4; i++) add('tail' + i, 1 - curl, 0, this.tailY * (.55 + i * .2));

    /* à terre : pas posés au sol (cinématique inverse), trot puis bonds dos rond */
    this.bob = 0; B.hips.position.y = B.hips.userData.rest.y;
    if (land > .001) {
      const v = sp / (this.group.scale.x || 1), freq = clamp(1.5 + v * .39, 1.5, 4.5);
      if (sp > .05) this.stride = (this.stride + dt * freq) % 1;
      const st = this.stride, duty = lerp(.62, .34, gait), travel = v * duty / freq;
      const arch = Math.sin(TAU * (st - .12)) * gait * mv;
      const bounce = gait * mv * Math.pow(Math.max(0, Math.sin(TAU * (st - .08))), 2) * .13 + (1 - gait) * mv * Math.abs(Math.sin(TAU * st * 2)) * .034 + (three ? mv * Math.pow(Math.abs(Math.sin(Math.PI * st * 2)), 2) * .05 : 0);
      this.bob = bounce; const crouch = gait * mv * .045;
      /* au pas, elle se dandine : l'arrière-train balance, l'avant reste droit, la queue suit en retard */
      const waddle = land * mv * (1 - gait), sway = Math.sin(TAU * st - .5);
      add('hips', waddle, 0, sway * .12, sway * .075); add('spine', waddle, 0, -sway * .075, -sway * .03); add('chest', waddle, 0, -sway * .055, -sway * .04); add('head', waddle, 0, sway * .02, -sway * .02);
      for (let i = 1; i <= 3; i++) add('tail' + i, waddle, 0, -Math.sin(TAU * st - .5 - i * .6) * .15);
      add('hips', land, -arch * .13); add('spine', land, arch * .15); add('chest', land, arch * .17);
      add('neck', land, -arch * .2 + gait * mv * .08); add('head', land, -arch * .07 - gait * mv * .08 + Math.sin(TAU * st * 2) * .035 * mv * (1 - gait));
      add('tail1', land, -.05 - arch * .2 + gait * mv * .12); add('tail2', land, -.05 + Math.sin(TAU * (st - .3)) * gait * mv * .16); add('tail3', land, Math.sin(TAU * (st - .42)) * gait * mv * .14);
      /* position des épaules et des hanches après la flexion du dos */
      const rot = (y, z, t) => [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
      const th = R.hips[0], ts = th + R.spine[0], tc = ts + R.chest[0];
      const d1 = rot(.02, .37, th), d2 = rot(.02, .38, ts), d3 = rot(-.04, .12, tc), d4 = rot(-.02, 0, th);
      const shoulder = [.45 - crouch + d1[0] + d2[0] + d3[0], -.55 + d1[1] + d2[1] + d3[1]], hip = [.45 - crouch + d4[0], -.55 + d4[1]];
      B.hips.position.y -= crouch * land;
      for (const [S, side] of sides) for (const front of [1, 0]) {
        const L = front ? LEG.front : LEG.back, root = front ? shoulder : hip, cum = front ? tc : th;
        /* au trot les diagonales vont ensemble ; au galop les deux avant puis les deux arrière */
        const walk = ((side < 0) === !!front ? 0 : .5) + (front ? 0 : three ? -.25 : .06), run = (front ? 0 : .5) + (side > 0 ? .09 : 0);
        const q = (st + lerp(walk, run, gait) + 1) % 1, tr = Math.min(front ? .4 : .56, travel) * mv, soft = (1 - gait * .5) * mv;
        let z = L.z0, y = L.y0, u = 0, toe = 0;
        if (q < duty) {
          const k = q / duty; z += tr * (.5 - k);
          /* patte arrière : le talon se soulève avant de quitter le sol */
          if (!front) { const push = smooth(.6, 1, k) * soft; y += push * .045; toe = push * .55; }
        } else {
          u = (q - duty) / (1 - duty); z += tr * (smooth(0, 1, u) - .5);
          if (front) { y += Math.sin(u * Math.PI) * lerp(.09, .2, gait) * mv; toe = Math.sin(u * Math.PI) * .75 * mv; }
          else {
            /* elle lève vite la patte, la coussinet visible, puis la repose en douceur, orteils relevés */
            y += Math.sin(Math.pow(u, .72) * Math.PI) * lerp(.115, .17, gait) * mv + (1 - smooth(0, .4, u)) * .045 * soft;
            toe = (.55 * (1 - smooth(0, .55, u)) - .26 * Math.sin(Math.PI * smooth(.45, 1, u))) * soft + Math.sin(u * Math.PI) * .3 * gait * mv;
            add('thigh' + S, land, 0, 0, side * .14 * Math.sin(u * Math.PI) * mv * (1 - gait));
          }
        }
        y -= bounce * (q < duty ? 1 : .45);
        const dy = y - root[0], dz = z - root[1], D = clamp(Math.hypot(dy, dz), Math.abs(L.a - L.b) + .02, L.a + L.b - .004);
        const phiT = Math.atan2(dz, -dy), al = Math.acos(clamp((L.a * L.a + D * D - L.b * L.b) / (2 * L.a * D), -1, 1));
        const p1 = phiT + (front ? -al : al);
        const ky = root[0] - L.a * Math.cos(p1), kz = root[1] + L.a * Math.sin(p1);
        const p2 = Math.atan2(root[1] + Math.sin(phiT) * D - kz, -(root[0] - Math.cos(phiT) * D - ky));
        const r1 = L.r1 - p1 - cum, r2 = L.r2 - p2 - cum - r1;
        add((front ? 'arm' : 'thigh') + S, land, r1); add((front ? 'fore' : 'shin') + S, land, r2); add((front ? 'hand' : 'foot') + S, land, -(cum + r1 + r2) + toe);
      }
    }
    /* queue qui ondule au repos, respiration, regard curieux */
    const calm = (1 - sw) * (1 - curl);
    for (let i = 1; i <= 4; i++) add('tail' + i, calm, 0, Math.sin(t * 1.6 - i * .8) * (.09 + mv * .08) * (i / 3));
    const look = s.eat ? 0 : s.look || (Math.sin(t * .63) * .3 + Math.sin(t * 1.7) * .08) * (1 - mv) * calm;
    add('neck', 1 - curl, 0, look * .45); add('head', 1 - curl, 0, look * .7, Math.sin(t * .9) * .07 * (1 - mv) * calm);
    add('chest', 1 - mv, breath * .012);
    /* debout sur les pattes arrière, mains contre la poitrine */
    if (up > .001) {
      const w = up * (1 - curl);
      add('hips', w, -1.3); add('spine', w, -.04); add('neck', w, .55); add('head', w, .72 + Math.sin(t * 1.9) * .03);
      add('tail1', w, 1.08); add('tail2', w, .22); add('tail3', w, .06);
      for (const [S, side] of sides) { add('thigh' + S, w, 1.34); add('arm' + S, w, .95, 0, -side * .2); add('fore' + S, w, -.85 + Math.sin(t * 2.1 + side) * .06); add('hand' + S, w, .35); }
    }
    /* toilette : de temps en temps, debout, elle se frotte le museau */
    const groom = up * (s.eat ? 0 : smooth(.86, .97, Math.sin(t * .37 + this.seed))) * (1 - mv);
    if (groom > .001) {
      add('head', groom, .22 + Math.sin(t * 9) * .05, Math.sin(t * 4.5) * .12); add('neck', groom, .12);
      for (const [S, side] of sides) { const r = Math.sin(t * 9 + side * .8) * .2; add('arm' + S, groom, -.75 + r, 0, side * .1); add('fore' + S, groom, -.65 - r * .6); add('hand' + S, groom, -.2); }
    }
    /* repas : une bouchée entre les mains, puis le museau levé vers le ciel pour mâchonner */
    this.eatK = damp(this.eatK, s.eat ? 1 : 0, 8, k); let munch = 0, bite = 0;
    if (s.eat) this.eatClock += dt; else this.eatClock = 0;
    if (this.eatK > .001) {
      const w = this.eatK, q = (this.eatClock % 2.9) / 2.9; bite = q < .27 ? Math.sin(q / .27 * Math.PI) : 0;
      const high = w * (1 - bite), c = Math.sin(t * 17); munch = high * Math.max(0, c) + w * bite;
      add('neck', w, lerp(-.34, .16, bite)); add('head', high, -.56 + c * .06, Math.sin(t * 1.3 + this.seed) * .14, Math.sin(t * 2.1 + this.seed) * .2); add('head', w * bite, .42);
      add('chest', high, -.07);
      for (const [S, side] of sides) { add('arm' + S, w, -.42 - bite * .3, 0, side * .17); add('fore' + S, w, -.42 - bite * .22); add('hand' + S, w, .1); }
    }
    /* nage : tout le corps ondule de haut en bas, pattes avant plaquées */
    if (sw > .001) {
      const w = sw * (1 - bk), a = .07 + mv * .14, wave = i => Math.sin(ph * 1.5 - i * .85) * a;
      const h = wave(0) * .35, sn = wave(1) * .45, ch = wave(1.6) * .4;
      add('hips', w, h); add('spine', w, -sn); add('chest', w, -ch);
      add('neck', w, -h + sn * .8 + ch * .6 - surf * .42 - (1 - surf) * .06); add('head', w, ch * .4 + surf * .5 + (1 - surf) * .08);
      add('tail1', w, wave(2) * .9); add('tail2', w, wave(3) * 1.3); add('tail3', w, wave(4) * 1.6); add('tail4', w, wave(5) * 1.9);
      const slow = surf * (1 - smooth(3, 7, sp));
      for (const [S, side] of sides) {
        const pad = Math.sin(ph * 1.4 + (side > 0 ? Math.PI : 0));
        add('arm' + S, w, lerp(1.25, .25 + pad * .7, slow), 0, side * .06); add('fore' + S, w, lerp(.2, -.3 + Math.max(0, -pad) * .9, slow)); add('hand' + S, w, lerp(.5, .2, slow));
        const kick = Math.sin(ph * 1.5 - 1.3 + side * .35 * (1 - mv)) * (.18 + mv * .3);
        add('thigh' + S, w, .95 + kick - h, side * .1); add('shin' + S, w, .1 + kick * .5); add('foot' + S, w, .55 + kick * .6);
      }
    }
    /* à plat ventre : museau levé, pattes plaquées vers l'arrière, queue en balancier */
    if (sl > .001) {
      const w = sl * (1 - sw);
      add('neck', w, -.3); add('head', w, .2 + Math.sin(t * 7) * .04);
      for (let i = 1; i <= 4; i++) add('tail' + i, sl, i === 1 ? .1 * (1 - sw) : -.05 * (1 - sw), Math.sin(t * 9 - i * .9) * .12);
      for (const [S, side] of sides) {
        add('arm' + S, w, 1.3 + Math.sin(t * 11 + side) * .05, 0, side * .22); add('fore' + S, w, .15); add('hand' + S, w, .35);
        add('thigh' + S, w, 1.25 + Math.sin(t * 9 + side * 1.4) * .12, 0, side * .16); add('shin' + S, w, .05); add('foot' + S, w, .5);
      }
    }
    /* la planche : sur le dos, la tête relevée, les mains sur le ventre */
    if (bk > .001) {
      add('neck', bk, .62); add('head', bk, .72); add('tail1', bk, .12); add('tail2', bk, .1);
      for (const [S, side] of sides) {
        const wig = s.juggle ? Math.sin(t * 8 + side * 1.6) * .35 : Math.sin(t * 1.4 + side) * .06;
        add('arm' + S, bk, -.15 + wig, 0, -side * .42); add('fore' + S, bk, -1.05 + wig * .5); add('hand' + S, bk, -.2);
        add('thigh' + S, bk, .75 + Math.sin(t * 1.2 + side) * .1); add('foot' + S, bk, .3);
      }
    }
    if (s.juggle && bk < .5) for (const [S, side] of sides) { const wig = Math.sin(t * 8 + side * 1.6); add('arm' + S, 1 - bk, -.45 + wig * .25); add('fore' + S, 1 - bk, -.35 + wig * .2); }
    /* endormie, enroulée nez contre queue */
    if (curl > .001) {
      add('spine', curl, 0, .5); add('chest', curl, 0, .55); add('neck', curl, .12, .7); add('head', curl, .42, .6, .2);
      add('hips', curl, 0, -.1); add('tail1', curl, .08, -.55); add('tail2', curl, .06, -.68); add('tail3', curl, 0, -.7); add('tail4', curl, 0, -.6);
      for (const [S, side] of sides) { add('arm' + S, curl, -1.15); add('fore' + S, curl, -.2); add('thigh' + S, curl, -1.1); add('shin' + S, curl, .5); }
    }
    if (three) { add('thighR', (1 - curl) * (1 - sw), 0, 0, -.1); add('hips', land * mv, 0, 0, -.05); }
    if (cat) {
      const w = (1 - curl) * (1 - up * .75) * (1 - sw * .6), wave = Math.sin(t * 2.2 + this.seed);
      add('tail1', w, .55); add('tail2', w, .5, wave * .08); add('tail3', w, .42, wave * .16); add('tail4', w, .45, wave * .28);
    }
    if (s.talking) R.head[0] += Math.sin(t * 13) * .07;
    let wring = 0;
    if (this.shake > 0) { this.shake -= dt; const f = clamp(this.shake * 2.5, 0, 1); R.head[1] += Math.sin(t * 34) * .3 * f; R.neck[1] += Math.sin(t * 34 - 1) * .18 * f; R.hips[1] += Math.sin(t * 34 - 2.2) * .12 * f * land; R.tail2[1] += Math.sin(t * 34 - 3) * .3 * f; wring = Math.sin(t * 34 - 1.5) * .09 * f; }
    for (const n in B) B[n].rotation.set(R[n][0], R[n][1], R[n][2]);
    const bob = land * this.bob;
    this.body.rotation.z = bk * Math.PI + (s.roll || 0) + wring;
    this.body.position.y = lerp(lerp(lerp(.47, .27, curl), .1, sl), -.04 * surf, sw) + bob + bk * .05;
    this.rig.position.set(-.34 * curl, -.47, .12 * curl);
    this.blink -= dt; if (this.blink < -.12) this.blink = 2 + Math.random() * 3.5;
    const shut = curl > .5 || this.blink < 0; const squint = 1 - this.eatK * (1 - bite) * .65;
    for (const e of this.eyes) e.scale.set(1, shut ? .12 : squint, shut ? .5 : 1);
    this.jaw.visible = this.eatK > .5; this.jaw.scale.set(1, .25 + munch, 1);
    if (this.food) {
      B.handL.getWorldPosition(V1); B.handR.getWorldPosition(V2); this.rig.worldToLocal(V1.add(V2).multiplyScalar(.5));
      this.food.position.set(V1.x, V1.y + .03, V1.z + .15);
    }
    this.pebble.visible = !!s.juggle;
    if (s.juggle) {
      const a = t * 4, px = Math.sin(a) * .15, h = Math.abs(Math.cos(a)) * .22;
      if (s.back) this.pebble.position.set(px, .47 - .34 - h, .36);
      else if (s.upright) this.pebble.position.set(px, 1.0 + h, .02);
      else this.pebble.position.set(px, .28 + h, .82);
    }
  }
}
