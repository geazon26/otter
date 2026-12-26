/* ===== v2 : végétation en pompons et feutrine, sol en patchwork, pierres en laine =====
   Chaque générateur d'origine est d'abord appelé (et son résultat jeté) pour consommer les mêmes tirages :
   arbres, rochers et fleurs restent exactement aux mêmes places que dans la première édition. */
const UP = new THREE.Vector3(0, 1, 0);
function swayAll(g, k) { return setSway(g, (x, y) => typeof k === 'function' ? k(x, y) : k); }
/* boule de laine */
function pompom(x, y, z, rx, ry, color, detail = 2, sway = .45) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = new Float32Array(p.count * 3), seed = cr(0, 40);
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + (noise(a * 3.4 + seed + b * 1.3, c * 3.4 - b * 2.1) - .5) * .34;
    n[i * 3] = a; n[i * 3 + 1] = b; n[i * 3 + 2] = c; p.setXYZ(i, x + a * rx * k, y + b * ry * k, z + c * rx * k);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.deleteAttribute('uv');
  const tone = cr(.82, 1.14);
  paint(g, color, (col2, px, py) => col2.multiplyScalar(tone * (.72 + clamp((py - y) / ry, -1, 1) * .26 + noise(px * 9, py * 9) * .14)));
  return swayAll(g, sway);
}
/* petites feuilles découpées posées sur une boule */
function feltLeaves(x, y, z, rx, ry, n, size, color, sway = .5) {
  const pos = [], nor = [], c = [], sw = [], v = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3(), base = col(color);
  for (let i = 0; i < n; i++) {
    v.set(CR() - .5, CR() - .35, CR() - .5).normalize();
    t.set(CR() - .5, CR() - .5, CR() - .5).cross(v).normalize(); s.crossVectors(v, t);
    const cx = x + v.x * rx * 1.04, cy = y + v.y * ry * 1.04, cz = z + v.z * rx * 1.04, l = size * cr(.8, 1.25), k = base.clone().multiplyScalar(cr(.85, 1.25));
    const P = (a, b, lift) => [cx + t.x * a + s.x * b + v.x * lift, cy + t.y * a + s.y * b + v.y * lift, cz + t.z * a + s.z * b + v.z * lift];
    const q = [P(-l, 0, 0), P(-l * .4, -l * .52, l * .08), P(l * .42, -l * .48, l * .22), P(l, 0, l * .45), P(l * .42, l * .48, l * .22), P(-l * .4, l * .52, l * .08)];
    for (const j of [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]) { pos.push(...q[j]); nor.push(v.x, v.y, v.z); c.push(k.r, k.g, k.b); sw.push(sway); }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a, d] of [['position', pos, 3], ['normal', nor, 3], ['color', c, 3], ['sway', sw, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, d));
  return g;
}
/* feutrine : grain projeté, bord pelucheux et balancement */
function feltMat(color, { wind = .1, glow = .1, scale = .55, side = THREE.FrontSide } = {}) {
  const m = triMat(TEX.felt, { scale, contrast: 1.5, side }), tri = m.onBeforeCompile; m.color.set(color);
  m.onBeforeCompile = s => {
    tri(s); s.uniforms.uTime = uTime; s.uniforms.uSun = uSun;
    s.vertexShader = 'attribute float sway;\nuniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 sp = (instanceMatrix * vec4(position,1.0)).xyz;
      #else
        vec3 sp = (modelMatrix * vec4(position,1.0)).xyz;
      #endif
      float sph = uTime*1.4 + sp.x*0.21 + sp.z*0.17;
      transformed.x += (sin(sph) + 0.4*sin(sph*2.3+sp.y*3.)) * sway * ${wind.toFixed(3)};
      transformed.z += cos(sph*0.8+sp.y*2.) * sway * ${(wind * .7).toFixed(3)};`);
    s.fragmentShader = 'uniform float uSun;\n' + s.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * ${glow.toFixed(3)} * uSun;`)
      .replace('#include <opaque_fragment>', `outgoingLight += (diffuseColor.rgb*.75+vec3(.035,.028,.018)) * pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.2) * (.25+.75*uSun);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'felt' + wind + '_' + glow + '_' + scale + '_' + side;
  return m;
}
const baseCardMat = cardMat;
cardMat = (tex, wind, glow = .12) => {
  if (!wind) return baseCardMat(tex, wind, glow); /* bouquets du terrier : inchangés */
  const color = tex === TEX.leafGreen ? 0x86bd45 : tex === TEX.leafDeep ? 0x3f8f62 : tex === TEX.leafAutumn ? 0xf58b2c : tex === TEX.blossom ? 0xf792bd : tex === TEX.needles ? 0x2f8a74 : 0xaecd52;
  return feltMat(color, { wind, glow: tex === TEX.blossom || tex === TEX.leafAutumn ? .16 : .07, side: THREE.DoubleSide });
};
const trunkParts = (h, r, color) => {
  const P = [limb(0, -.4, 0, .08, h * .5, -.05, r * 1.3, r * .9, color, 10), limb(.08, h * .5, -.05, 0, h, 0, r * .9, r * .65, color, 10)];
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .5; P.push(limb(0, .5, 0, Math.cos(a) * r * 2.5, -.2, Math.sin(a) * r * 2.5, r * .5, r * .2, color, 6)); }
  return P;
};
const baseBroadleaf = broadleaf;
broadleaf = (tint, far) => {
  baseBroadleaf(tint, far);
  const P = trunkParts(3.3, .42, 0xc49a68), C = [], white = col(tint).getHex(), d = far || MOBILE ? 1 : 2;
  const balls = [[0, 4.8, 0, 1.9, 1.55]], leaves = far ? 4 : 9;
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + cr(-.3, .3), r = cr(1.9, 2.5), y = cr(3.7, 4.9); balls.push([Math.cos(a) * r, y, Math.sin(a) * r, cr(1.05, 1.4), cr(.9, 1.15)]); P.push(limb(0, 2.7, 0, Math.cos(a) * r * .8, y - .4, Math.sin(a) * r * .8, .17, .08, 0xc49a68, 6)); }
  balls.push([cr(-.5, .5), 6.2, cr(-.5, .5), 1.15, 1]);
  for (const [x, y, z, rx, ry] of balls) { C.push(pompom(x, y, z, rx, ry, white, d)); C.push(feltLeaves(x, y, z, rx, ry, leaves, far ? .36 : .3, white)); }
  return [merge(P), merge(C)];
};
/* sapins en cônes de feutre festonnés, ourlet cousu */
const basePine = pineTree;
pineTree = far => {
  basePine(far);
  const P = [limb(0, -.4, 0, 0, 3.5, 0, .34, .24, 0xb88c5c), limb(0, 3.5, 0, 0, 6, 0, .24, .1, 0xb88c5c)], C = [], tiers = 5, seg = far ? 12 : 22;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = lerp(1.6, 5.7, t), r = lerp(2.5, 1.05, t), h = lerp(2.3, 1.9, t);
    const g = new THREE.ConeGeometry(r, h, seg, 3, true), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { if (p.getY(k) < -h / 2 + .01) { const a = Math.atan2(p.getZ(k), p.getX(k)), w = Math.abs(Math.sin(a * 5 + i * 1.3)); p.setY(k, p.getY(k) - w * .34); p.setX(k, p.getX(k) * (1 + w * .06)); p.setZ(k, p.getZ(k) * (1 + w * .06)); } }
    g.computeVertexNormals(); g.translate(0, y + h / 2, 0); g.deleteAttribute('uv');
    C.push(swayAll(paint(g, 0xffffff, (c2, x, yy) => c2.multiplyScalar(.6 + t * .3 + clamp((yy - y) / h, 0, 1) * .3)), t * .3));
    if (!far) for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + i, rr2 = r * .9, s = new THREE.BoxGeometry(.17, .045, .045); s.rotateY(-a - Math.PI / 2); s.translate(Math.cos(a) * (rr2 + .03), y + h * .11, Math.sin(a) * (rr2 + .03)); s.deleteAttribute('uv'); C.push(swayAll(paint(s, 0xffffff, c2 => c2.setRGB(3.2, 2, 1.1)), t * .3)); }
  }
  C.push(pompom(0, 7.75, 0, .3, .3, 0xffffff, 1, .3));
  return [merge(P), merge(C)];
};
/* saule : pompons et fils de laine garnis de feuilles */
const baseWillow = willowTree;
willowTree = () => {
  baseWillow();
  const P = trunkParts(3.1, .55, 0xb89064), C = [], H = [];
  for (const [x, y, z, r] of [[0, 5, 0, 1.9], [1.6, 4.4, .6, 1.2], [-1.5, 4.5, .4, 1.25], [.2, 4.4, -1.6, 1.2], [.1, 4.3, 1.5, 1.1]]) { C.push(pompom(x, y, z, r, r * .72, 0xffffff, MOBILE ? 1 : 2, .4)); C.push(feltLeaves(x, y, z, r, r * .72, 8, .3, 0xffffff)); }
  for (let i = 0; i < 46; i++) {
    const a = CR() * TAU, r = Math.sqrt(cr(.3, 1)) * 3, x = Math.cos(a) * r, z = Math.sin(a) * r, top = cr(4.1, 5) - r * .12, len = cr(2, 3.6), fall = y => clamp((top - y) / len, 0, 1) * 1.7;
    H.push(swayAll(paint(new THREE.CylinderGeometry(.018, .018, len, 3, 4, true).translate(x, top - len / 2, z), 0xc8b070), (px, y) => fall(y)));
    for (let k = 1; k < 8; k++) { const y = top - len * k / 8, leaf = new THREE.OctahedronGeometry(.17, 0); leaf.scale(.55, 1.25, .2); leaf.rotateZ(k % 2 ? .7 : -.7); leaf.rotateY(-a); leaf.translate(x + (k % 2 ? .08 : -.08), y, z); H.push(swayAll(paint(leaf, 0xffffff, c2 => c2.multiplyScalar(cr(.8, 1.2))), fall(y))); }
  }
  for (const g of H) g.deleteAttribute('uv');
  return [merge(P), merge(C), merge(H)];
};
const baseBush = bushGeo;
bushGeo = tint => {
  baseBush(tint);
  const C = [], w = col(tint).getHex();
  for (const [x, y, z, r] of [[0, .5, 0, .72], [.6, .34, .2, .46], [-.5, .3, -.3, .5]]) { C.push(pompom(x, y, z, r, r * .82, w, 1, .15)); C.push(feltLeaves(x, y, z, r, r * .82, 6, .2, w, .18)); }
  return merge(C);
};
const baseBamboo = bambooClump;
bambooClump = () => {
  const [stems] = baseBamboo(), C = [];
  for (let i = 0; i < 12; i++) { const x = cr(-1.5, 1.5), z = cr(-1.5, 1.5), h = cr(4.4, 7.4); C.push(feltLeaves(x, h, z, .7, .55, 22, .3, 0xf2ffc8, .9)); }
  return [stems, merge(C)];
};
/* touffes : lanières de feutre à bout rond */
const baseTuft = grassTuft;
grassTuft = (n, h, w, lo, hi) => { const old = baseTuft(n, h, w, lo, hi); if (h > 1.5) return old; return baseTuft.call(null, Math.ceil(n * .6), h * .85, w * 2.6, lo, hi); };
/* fleurs-boutons */
const baseFlower = flower;
flower = () => {
  baseFlower();
  const P = [setSway(limb(0, 0, 0, 0, .46, 0, .022, .018, 0x6c9a3a, 5), (x, y) => y * .5)];
  const disc = (r, t, x, y, z, color) => setSway(paint(new THREE.CylinderGeometry(r, r, t, 12).translate(x, y, z), color), () => .25);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; P.push(disc(.09, .026, Math.cos(a) * .1, .47 + (i % 2) * .006, Math.sin(a) * .1, 0xffffff)); }
  P.push(disc(.07, .045, 0, .5, 0, 0xffc64a));
  for (const [x, z] of [[.022, .022], [-.022, -.022], [.022, -.022], [-.022, .022]]) P.push(disc(.012, .008, x, .526, z, 0x4a2a10));
  return merge(P);
};
/* pierres en laine bouillie de plusieurs teintes */
const YARNS = [[1.02, 1.08, 1.2], [1.24, 1, .86], [1.12, .96, 1.16], [.98, 1.14, .94], [1.22, 1.14, .96]];
const baseRock = rockGeo;
rockGeo = (seed, detail) => {
  const g = baseRock(seed, detail), c = g.attributes.color, k = YARNS[Math.abs(seed | 0) % YARNS.length];
  for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k[0], c.getY(i) * k[1], c.getZ(i) * k[2]);
  return g;
};
/* couleurs du sol plus franches */
const baseTerrainColor = terrainColor, hsl = {};
terrainColor = (x, z, h, sl, out, w) => {
  baseTerrainColor(x, z, h, sl, out, w);
  if (h > 0) { out.getHSL(hsl, THREE.SRGBColorSpace); out.setHSL(hsl.h, Math.min(1, hsl.s * 1.12), Math.min(.92, hsl.l * 1.05), THREE.SRGBColorSpace); }
};
/* sol en patchwork : pièces de feutre assemblées à grands points */
const baseTerrain = buildTerrain;
buildTerrain = () => {
  baseTerrain();
  const mat = scene.children.find(o => o.isMesh && o.geometry.attributes.splat).material, prev = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    prev(s);
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `
      if(vW.y>.12){
        vec2 pq = vW.xz*.19 + (vec2(vn(vW.xz*.13), vn(vW.xz*.13+7.))-.5)*.9; vec2 ci=floor(pq), cf=fract(pq);
        float d1=9., d2=9., id=0.; vec2 r1=vec2(0.), r2=vec2(0.);
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 r=g+vec2(h21(ci+g),h21(ci+g+17.3))*.66+.17-cf; float d=dot(r,r);
          if(d<d1){ d2=d1; r2=r1; d1=d; r1=r; id=h21(ci+g+3.1); } else if(d<d2){ d2=d; r2=r; } }
        vec2 nn=normalize(r2-r1); float edge=dot((r1+r2)*.5,nn);
        float near=1.-smoothstep(26.,60.,length(vViewPosition));
        vec3 tint = id<.33 ? vec3(1.14,1.06,.8) : id<.66 ? vec3(.84,1.,1.04) : vec3(1.,1.,1.);
        diffuseColor.rgb *= tint*(.86+.28*fract(id*7.3));
        diffuseColor.rgb *= 1.-.42*near*(1.-smoothstep(.004,.04,edge));
        float along=dot(pq, vec2(-nn.y,nn.x));
        float st=(1.-smoothstep(.004,.008,abs(edge-.052)))*smoothstep(.36,.44,.66-abs(fract(along*15.)-.5))*near;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74,.62,.4), st*.85);
      }
      #include <emissivemap_fragment>`);
  };
};
/* herbe : moins dense, en brins de feutre larges pour laisser voir le patchwork */
const baseGrass = buildGrass;
buildGrass = () => {
  baseGrass();
  const g = grassMesh.geometry, pos = [], uvb = [];
  for (let b = 0; b < 5; b++) {
    const a = b / 5 * TAU + cr(-.4, .4), rad = cr(.05, .34), bx = Math.cos(a) * rad, bz = Math.sin(a) * rad, hh = cr(.18, .36), lean = cr(.05, .16), face = CR() * TAU, wx = Math.cos(face) * .06, wz = Math.sin(face) * .06, rnd = CR();
    const P = (side, t, width) => [bx + Math.cos(a) * lean * t * t + wx * side * width, hh * t, bz + Math.sin(a) * lean * t * t + wz * side * width, t];
    const rows = [[0, .7], [.45, 1], [.8, .85], [1, .25]];
    for (let k = 0; k < 3; k++) { const [t0, w0] = rows[k], [t1, w1] = rows[k + 1], A = P(-1, t0, w0), B = P(1, t0, w0), C = P(1, t1, w1), D = P(-1, t1, w1); for (const v of [A, B, C, A, C, D]) { pos.push(v[0], v[1], v[2]); uvb.push(v[3], rnd); } }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uvb', new THREE.Float32BufferAttribute(uvb, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((v, i) => i % 3 === 1 ? 1 : 0), 3));
  const off = g.attributes.off.array, keep = [];
  for (let i = 0; i < off.length / 4; i++) if (i * 7 % 10 < 3) keep.push(off[i * 4], off[i * 4 + 1], off[i * 4 + 2], off[i * 4 + 3]);
  g.setAttribute('off', new THREE.InstancedBufferAttribute(new Float32Array(keep), 4)); g.instanceCount = keep.length / 4;
};
