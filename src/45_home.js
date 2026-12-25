/* ===== Le terrier : dehors, le coin du feu et l'intérieur ===== */
const house = new THREE.Group(), windowMat = new THREE.MeshBasicMaterial({ color: 0x7a5a32 }), lanternMat = new THREE.MeshBasicMaterial({ color: 0xffcf7a }), bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd48a });
const houseLight = new THREE.PointLight(0xffa850, 0, 30, 1.7), fireLight = new THREE.PointLight(0xff8a30, 10, 24, 1.6), trophies = [];
let HM; // matières partagées, créées après les textures
function homeMats() {
  HM = {
    wood: triMat(TEX.wood, { scale: .55, contrast: 1.7 }), bark: triMat(TEX.bark, { scale: .8, contrast: 2 }), stone: triMat(TEX.rock, { scale: .6, contrast: 1.6, moss: .55 }),
    plaster: triMat(TEX.plaster, { scale: .4, contrast: 1.1, side: THREE.DoubleSide }), thatch: triMat(TEX.thatch, { scale: .42, contrast: 2, side: THREE.DoubleSide }), cloth: triMat(TEX.cloth, { scale: 1.1, contrast: .9 }),
    plain: vmat(), double: vmat({ side: THREE.DoubleSide })
  };
}
function mesh(parent, geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
/* planche, poutre : boîte aux arêtes adoucies */
function box(w, h, d, color, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d, 4, 2, 4), p = g.attributes.position, b = Math.min(w, h, d) * .18;
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], half = [w / 2, h / 2, d / 2]; const edge = v.filter((q, k) => Math.abs(Math.abs(q) - half[k]) < 1e-4).length; if (edge > 1) p.setXYZ(i, ...v.map((q, k) => Math.abs(Math.abs(q) - half[k]) < 1e-4 ? q - Math.sign(q) * b * .4 : q)); }
  g.computeVertexNormals(); g.rotateY(ry); g.translate(x, y, z); const k = rr(.82, 1.12); return paint(g, color, c => c.multiplyScalar(k));
}
/* coussin moelleux */
function cushion(rx, ry, rz, color, x, y, z, rot = 0) {
  const g = new THREE.SphereGeometry(1, 24, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const s = v => Math.sign(v) * Math.pow(Math.abs(v), .72); p.setXYZ(i, s(p.getX(i)) * rx, s(p.getY(i)) * ry, s(p.getZ(i)) * rz); }
  g.computeVertexNormals(); g.rotateY(rot); g.translate(x, y, z); return paint(g, color);
}
/* flammes : plans croisés animés par un bruit */
const flameM = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime },
  vertexShader: 'varying vec2 vU; varying float vP; void main(){vU=uv; vP=position.x*3.+position.z*5.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float uTime; varying vec2 vU; varying float vP;
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  void main(){ float n=vn(vec2(vU.x*4.+vP, vU.y*3.-uTime*3.2))*.65+vn(vec2(vU.x*9.-vP, vU.y*7.-uTime*5.))*.35;
    float x=abs(vU.x-.5+(n-.5)*.28*vU.y)*2.; float f=smoothstep(.0,.55,(1.-x)*(1.-vU.y)+n*.55-.45);
    vec3 c=mix(vec3(1.,.16,.01), vec3(1.,.72,.22), smoothstep(.25,.9,f*(1.-vU.y*.7)));
    gl_FragColor=vec4(c*f*1.6, f*smoothstep(0.,.06,vU.y));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
});
function flames(parent, x, y, z, s) { const g = new THREE.Group(); g.position.set(x, y, z); for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(s * (i ? .8 : 1.1), s * (i ? 1.1 : 1.6), 1, 1).translate(0, s * (i ? .55 : .8), 0), flameM); p.rotation.y = i / 4 * Math.PI; p.position.set(Math.cos(i * 2.4) * s * .12, 0, Math.sin(i * 2.4) * s * .12); g.add(p); } parent.add(g); return g; }
function hearth(parent, x, y, z, s) {
  const P = [], W = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, g = rockGeo(i + 3, 3); g.scale(.3 * s, .32 * s, .26 * s); g.rotateY(-a); g.translate(x + Math.cos(a) * s, y + .08 * s, z + Math.sin(a) * s); P.push(g); }
  for (let i = 0; i < 5; i++) { const g = logGeo(1.5 * s, .14 * s); g.rotateZ(.32); g.rotateY(i / 5 * TAU); g.translate(x + Math.cos(i / 5 * TAU) * .28 * s, y + .3 * s, z - Math.sin(i / 5 * TAU) * .28 * s); W.push(g); }
  mesh(parent, merge(P), HM.stone); mesh(parent, merge(W), HM.bark);
  mesh(parent, new THREE.SphereGeometry(.42 * s, 14, 8).scale(1, .28, 1).translate(x, y + .08, z), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .55, .08) }), false);
}
/* guirlande : fil pendant entre deux points, ampoules chaudes */
function garland(parent, a, b, sag, n) {
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20, p = V().lerpVectors(a, b, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p); }
  const curve = new THREE.CatmullRomCurve3(pts);
  mesh(parent, new THREE.TubeGeometry(curve, 30, .018, 4), new THREE.MeshLambertMaterial({ color: 0x2c2018 }), false);
  const bulbs = []; for (let i = 0; i < n; i++) { const p = curve.getPointAt((i + .5) / n); bulbs.push(paint(new THREE.SphereGeometry(.045, 10, 8).scale(1, 1.35, 1).translate(p.x, p.y - .08, p.z), 0xffffff)); }
  mesh(parent, merge(bulbs), bulbMat, false);
}
function lantern(parent, x, y, z, post = 1.7) {
  const P = [limb(x, y - .2, z, x, y + post, z, .1, .08, 0x6b4a31), box(.5, .07, .5, 0x3b2a1c, x, y + post, z), box(.56, .07, .56, 0x3b2a1c, x, y + post + .48, z)];
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P.push(box(.045, .48, .045, 0x3b2a1c, x + dx * .2, y + post + .24, z + dz * .2));
  P.push(paint(new THREE.ConeGeometry(.44, .26, 4).rotateY(Math.PI / 4).translate(x, y + post + .65, z), 0x3b2a1c));
  mesh(parent, merge(P), HM.wood);
  mesh(parent, new THREE.BoxGeometry(.3, .36, .3).translate(x, y + post + .24, z), lanternMat, false);
}
function basket(x, y, z, fill) {
  const P = [];
  for (let i = 0; i < 6; i++) { const t = new THREE.TorusGeometry(.42 + i * .022, .045, 6, 28); t.rotateX(Math.PI / 2); t.translate(x, y + .06 + i * .075, z); P.push(paint(t, i % 2 ? 0xb8894f : 0x98693a, (c, px, py, pz) => c.multiplyScalar(.75 + .45 * Math.abs(Math.sin(Math.atan2(pz - z, px - x) * 16))))); }
  P.push(paint(new THREE.CircleGeometry(.42, 24).rotateX(-Math.PI / 2).translate(x, y + .1, z), 0x6e4a28));
  for (let i = 0; i < 9; i++) { const a = R() * TAU, r = R() * .26; if (fill === 'fish') P.push(cushion(.07, .06, .24, pick([0x9fb6bd, 0x87a0a8, 0xd98a4a]), x + Math.cos(a) * r, y + .4 + R() * .1, z + Math.sin(a) * r, R() * TAU)); else P.push(ball(.1, pick([0xa02c3c, 0xc8452c, 0x6b2a62]), 1, 1, 1, x + Math.cos(a) * r, y + .4 + R() * .1, z + Math.sin(a) * r)); }
  return merge(P);
}
function buildHouse() {
  homeMats();
  const y = heightAt(HOME.x, HOME.z), wood = 0x9a6c45, dark = 0x6d4a30;
  house.position.set(HOME.x, y, HOME.z);
  const add = (geo, mat, cast = true) => mesh(house, geo, mat, cast);
  /* soubassement de pierres */
  const stones = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 30; i++) { const a = (i + row * .5) / 30 * TAU, g = rockGeo(row * 31 + i, 2); g.scale(rr(.48, .6), rr(.3, .38), .4); g.rotateY(a); g.translate(Math.sin(a) * (4.65 - row * .08), .12 + row * .34, Math.cos(a) * (4.65 - row * .08)); stones.push(g); }
  add(merge(stones), HM.stone);
  const wall = new THREE.CylinderGeometry(4.3, 4.55, 3, 48, 6, true); wall.translate(0, 1.9, 0);
  add(paint(wall, 0xf3dfb8, (c, x, yy, z) => c.multiplyScalar(.82 + noise(x * 1.4 + z, yy * 1.4) * .26 + smooth(.6, 2, yy) * .06)), HM.plaster);
  const timber = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .26; if (Math.abs(angDiff(a, -Math.PI / 2)) < .42) continue; const sx = Math.sin(a), cz = Math.cos(a); timber.push(limb(sx * 4.6, .7, cz * 4.6, sx * 4.36, 3.45, cz * 4.36, .15, .13, dark)); if (i % 3 === 0) { const b = a + TAU / 12; timber.push(limb(sx * 4.52, .9, cz * 4.52, Math.sin(b) * 4.38, 3.2, Math.cos(b) * 4.38, .09, .09, dark)); } }
  for (const [r, yy, t] of [[4.38, 3.35, .2], [4.56, 1.02, .13]]) { const beam = new THREE.TorusGeometry(r, t, 10, 64); beam.rotateX(Math.PI / 2); beam.translate(0, yy, 0); timber.push(paint(beam, dark)); }
  add(merge(timber), HM.wood);
  /* toit de chaume en couches débordantes */
  const thatch = [];
  const layers = [[6.1, 4.7, 3.05, 4.25], [5.05, 3.55, 3.95, 5.3], [3.9, 2.35, 5.0, 6.4], [2.75, 1.05, 6.05, 7.45], [1.45, .02, 7.1, 8.55]];
  layers.forEach(([rb, rt, y0, y1], li) => {
    const g = new THREE.CylinderGeometry(rt, rb, y1 - y0, 72, 6, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const h = p.getY(i) / (y1 - y0) + .5, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + (noise(a * 9 + li * 7, h * 5) - .5) * .09 + Math.sin(h * Math.PI) * .07; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); if (h < .05) p.setY(i, p.getY(i) - noise(a * 16, li * 3) * .32); }
    g.computeVertexNormals(); g.translate(0, (y0 + y1) / 2, 0);
    thatch.push(paint(g, 0xc79a52, (c, x, yy, z) => { const h = (yy - y0) / (y1 - y0); c.multiplyScalar(.62 + h * .5 + noise(x * 3, z * 3) * .16); c.lerp(col(0x6d8334), smooth(.55, .78, noise(x * .7 + li, z * .7 + yy)) * .8); }));
  });
  add(merge(thatch), HM.thatch);
  add(paint(new THREE.SphereGeometry(.4, 16, 12).translate(0, 8.6, 0), 0xb98a48), HM.thatch);
  /* porte ronde sous un auvent */
  const door = new THREE.Group(); door.position.set(-4.56, 1.45, 0); door.rotation.y = -Math.PI / 2; house.add(door);
  const planks = []; for (let i = 0; i < 8; i++) { const x = -1.14 + i * .325, h = 2 * Math.sqrt(Math.max(.02, 1.32 * 1.32 - x * x)); planks.push(box(.31, h, .14, 0xa5522f, x, 0, .08)); }
  mesh(door, merge(planks), HM.wood);
  const iron = [box(1.5, .1, .05, 0x2a2420, -.45, .55, .18), box(1.5, .1, .05, 0x2a2420, -.45, -.55, .18), paint(new THREE.TorusGeometry(.15, .035, 8, 20).translate(.72, -.1, .22), 0xd8a94a), paint(new THREE.SphereGeometry(.07, 10, 8).translate(.72, .07, .2), 0xd8a94a)];
  mesh(door, merge(iron), HM.plain);
  mesh(door, paint(new THREE.TorusGeometry(1.47, .2, 12, 48).translate(0, 0, .08), dark), HM.wood);
  const arch = []; for (let i = 0; i <= 15; i++) { const a = -.25 + i / 15 * (Math.PI + .5), g = rockGeo(i + 8, 3); g.scale(.3, .3, .25); g.translate(Math.cos(a) * 1.9, Math.sin(a) * 1.9, .05); arch.push(g); }
  mesh(door, merge(arch), HM.stone);
  const awn = new THREE.CylinderGeometry(.2, 2.6, 1.1, 24, 3, true, -Math.PI / 2, Math.PI); awn.scale(1, 1, .62); awn.translate(-4.45, 3.95, 0); awn.rotateY(0);
  { const g = new THREE.CylinderGeometry(.15, 2.45, 1.05, 24, 3, true, Math.PI, Math.PI); g.scale(.6, 1, 1); g.translate(-4.35, 3.82, 0); add(paint(g, 0xc79a52, (c, x, yy) => c.multiplyScalar(.6 + (yy - 3.3) * .4)), HM.thatch); }
  /* fenêtres rondes allumées, volets, jardinières */
  for (const a of [-.95, .95, 2.35, -2.35]) {
    const w = new THREE.Group(), an = -Math.PI / 2 + a; w.position.set(Math.sin(an) * 4.5, 2.15, Math.cos(an) * 4.5); w.rotation.y = an; house.add(w);
    mesh(w, new THREE.CircleGeometry(.6, 28).translate(0, 0, .03), windowMat, false);
    const fr = [paint(new THREE.TorusGeometry(.64, .11, 10, 32).translate(0, 0, .05), dark), box(1.22, .07, .07, dark, 0, 0, .08), box(.07, 1.22, .07, dark, 0, 0, .08), box(1.45, .28, .4, wood, 0, -.86, .2)];
    for (const s of [-1, 1]) fr.push(box(.32, 1.15, .08, 0x3f7f78, s * .95, 0, .06));
    mesh(w, merge(fr), HM.wood);
    const fl = []; for (let i = 0; i < 26; i++) fl.push(ball(rr(.05, .1), pick([0xff6f91, 0xffd24a, 0xfff4f4, 0x5f9a3a, 0x4d8a34, 0x6cae40]), 1, .8, 1, rr(-.66, .66), -.68 + R() * .14, rr(.1, .34), 9, 7));
    mesh(w, merge(fl), HM.plain);
  }
  const ch = []; for (let row = 0; row < 11; row++) for (let i = 0; i < 6; i++) { const a = (i + row * .5) / 6 * TAU, g = rockGeo(row * 7 + i + 40, 2); g.scale(.3, .24, .22); g.rotateY(a); g.translate(2.3 + Math.sin(a) * .48, 4.6 + row * .3, -1.7 + Math.cos(a) * .48); ch.push(g); }
  add(merge(ch), HM.stone);
  /* terrasse, rambarde, ponton */
  const deck = [];
  for (let i = 0; i < 16; i++) deck.push(box(.52, .16, rr(4.5, 4.75), 0xb6875a, -5.3 - i * .55, .17, rr(-.06, .06)));
  let dockLen = 0; while (dockLen < 40 && heightAt(HOME.x - 14 - dockLen, HOME.z) > -1.2) dockLen += .7;
  for (let i = 0; i <= dockLen / .55 + 7; i++) deck.push(box(.5, .14, rr(2.5, 2.7), 0xa87c52, -14.1 - i * .55, Math.max(.17 - i * .035, 0) + Math.min(0, -y + .42), rr(-.05, .05), rr(-.02, .02)));
  for (let i = 0; i < 6; i++) { const x = -14.5 - i * ((dockLen + 3) / 5); for (const z of [-1.35, 1.35]) { deck.push(limb(x, -y - 2.5, z, x, -y + .95, z, .18, .15, dark)); deck.push(paint(new THREE.TorusGeometry(.18, .05, 6, 14).rotateX(Math.PI / 2).translate(x, -y + .7, z), 0xc9a873)); } }
  for (const z of [-2.35, 2.35]) { for (let i = 0; i < 4; i++) deck.push(limb(-6.2 - i * 2.4, 0, z, -6.2 - i * 2.4, 1.05, z, .11, .09, dark)); deck.push(limb(-6.2, 1, z, -13.4, 1, z, .07, .07, wood)); }
  add(merge(deck), HM.wood);
  lantern(house, -6.2, .2, -2.35, 1.5); lantern(house, -6.2, .2, 2.35, 1.5); lantern(house, -14.5 - dockLen - 3, -y + .95, 1.35, .35);
  /* guirlandes */
  const gp = [V(-9, 3.7, -2.35), V(-9, 3.7, 2.35), V(-13.4, 3.5, -2.35), V(-13.4, 3.5, 2.35)];
  add(merge([limb(-9, 0, -2.35, -9, 3.75, -2.35, .09, .07, dark), limb(-9, 0, 2.35, -9, 3.75, 2.35, .09, .07, dark), limb(-13.4, 0, -2.35, -13.4, 3.55, -2.35, .09, .07, dark), limb(-13.4, 0, 2.35, -13.4, 3.55, 2.35, .09, .07, dark)]), HM.wood);
  garland(house, V(-4.9, 4.1, -2.6), gp[0], .4, 13); garland(house, V(-4.9, 4.1, 2.6), gp[1], .4, 13); garland(house, gp[0], gp[2], .3, 12); garland(house, gp[1], gp[3], .3, 12); garland(house, gp[2], gp[3], .35, 13);
  /* vie quotidienne : paniers, séchoir, coussins, tonneaux */
  add(basket(-5.6, .25, -1.85, 'fish'), HM.plain); add(basket(-5.5, .25, 1.9, 'berry'), HM.plain);
  add(merge([cushion(.55, .2, .55, 0xb4503c, -8, .45, 1.6), cushion(.5, .18, .5, 0x3d6f72, -9.1, .43, 1.75, .4), cushion(.46, .18, .46, 0xd9a54a, -7.7, .62, 1.75, -.3)]), HM.cloth);
  const rack = [limb(-2.5, 0, 6.6, -2.9, 2.1, 7, .09, .07, wood), limb(-3.3, 0, 7.4, -2.9, 2.1, 7, .09, .07, wood), limb(1.1, 0, 6.6, .7, 2.1, 7, .09, .07, wood), limb(.3, 0, 7.4, .7, 2.1, 7, .09, .07, wood), limb(-3.1, 2.05, 7, .9, 2.05, 7, .06, .06, wood)];
  add(merge(rack), HM.wood);
  const hung = []; for (let i = 0; i < 6; i++) { const x = -2.4 + i * .56; hung.push(limb(x, 2.05, 7, x, 1.62, 7, .012, .012, 0xc9a873, 4), cushion(.12, .34, .07, pick([0xa8bfc4, 0x8aa4ae, 0xd08a50]), x, 1.3, 7), paint(new THREE.ConeGeometry(.13, .24, 4).scale(1, 1, .4).translate(x, .93, 7), 0x6f8a92)); }
  add(merge(hung), HM.plain);
  for (const [x, z] of [[1.5, -5.6], [2.6, -5]]) { const prof = []; for (let i = 0; i <= 8; i++) prof.push(new THREE.Vector2(.45 + Math.sin(i / 8 * Math.PI) * .14, i * .16)); add(paint(new THREE.LatheGeometry(prof, 24), 0x9a6a3e), HM.wood); house.children.at(-1).position.set(x, 0, z); for (const yy of [.2, 1.08]) { const t = new THREE.TorusGeometry(.5, .035, 6, 28); t.rotateX(Math.PI / 2); t.translate(x, yy, z); add(paint(t, 0x2f2925), HM.plain); } add(paint(new THREE.CircleGeometry(.45, 24).rotateX(-Math.PI / 2).translate(x, 1.28, z), 0x7a5232), HM.wood); addCollider(HOME.x + x, HOME.z + z, .5); }
  houseLight.position.set(-7.5, 2.8, 0); house.add(houseLight);
  /* décorations gagnées au fil des missions */
  const trophy = fn => { const g = new THREE.Group(); fn(g); g.visible = false; house.add(g); trophies.push(g); };
  trophy(g => { const P = []; for (let i = 0; i < 22; i++) { const a = -.4 + i / 21 * (Math.PI + .8); P.push(ball(.14, pick([0xfff0df, 0xf6b79a, 0xbfe3e0]), 1, 1, .6, -4.95, 1.45 + Math.sin(a) * 2.25, Math.cos(a) * 2.25)); } mesh(g, merge(P), HM.plain); });
  trophy(g => { for (const z of [-2.9, 2.9]) { mesh(g, paint(new THREE.CylinderGeometry(.6, .45, .6, 20), 0xc2683f), HM.plaster).position.set(-5.4, .55, z); mesh(g, lotusGeo(), HM.plain).position.set(-5.4, .82, z); } });
  trophy(g => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU; garland(g, V(Math.sin(a) * 6, 3.2, Math.cos(a) * 6), V(Math.sin(b) * 6, 3.2, Math.cos(b) * 6), .55, 9); } });
  scene.add(house);
  addCollider(HOME.x, HOME.z, 4.9); addCollider(HOME.x + 2, HOME.z, 4.2);
  const path = []; for (let i = 0; i < 16; i++) { const x = HOME.x - 2 - i * .5 + Math.sin(i) * 1.2, z = HOME.z + 6 + i * 1.5; path.push({ x, z, y: heightAt(x, z) + .01, sx: rr(.5, .8), sy: .1, sz: rr(.45, .7), ry: R() * TAU }); }
  scatter(rockGeo(77, 3), HM.stone, path);
  /* foyer extérieur, bancs de rondins, marmite */
  const fy = heightAt(FIRE.x, FIRE.z), camp = new THREE.Group(); camp.position.set(FIRE.x, fy, FIRE.z); scene.add(camp);
  hearth(camp, 0, 0, 0, 1); flames(fxScene, FIRE.x, fy + .15, FIRE.z, 1.15);
  const seats = []; for (const [a, d] of [[.5, 2.9], [2.6, 2.8], [4.5, 3]]) { const g = logGeo(2.3, .36); g.rotateY(a + Math.PI / 2); g.translate(Math.cos(a) * d, .3, -Math.sin(a) * d); seats.push(g); addCollider(FIRE.x + Math.cos(a) * d, FIRE.z - Math.sin(a) * d, .55); }
  mesh(camp, merge(seats), HM.bark);
  mesh(camp, merge([limb(-1.1, 0, 0, 0, 2.1, 0, .06, .05, dark), limb(1.1, 0, 0, 0, 2.1, 0, .06, .05, dark), limb(0, 0, -1.1, 0, 2.1, 0, .06, .05, dark), limb(0, 2.1, 0, 0, 1.45, 0, .015, .015, 0x222222)]), HM.wood);
  mesh(camp, merge([paint(new THREE.SphereGeometry(.42, 24, 16, 0, TAU, Math.PI * .3, Math.PI * .7).translate(0, 1.15, 0), 0x34302c), paint(new THREE.TorusGeometry(.35, .045, 8, 28).rotateX(Math.PI / 2).translate(0, 1.4, 0), 0x4a443e), paint(new THREE.CircleGeometry(.33, 24).rotateX(-Math.PI / 2).translate(0, 1.33, 0), 0xc4702a)]), HM.plain);
  fireLight.position.set(FIRE.x, fy + 1.1, FIRE.z); scene.add(fireLight);
  addCollider(FIRE.x, FIRE.z, 1.2);
}

/* ===== Intérieur du terrier ===== */
const Den = (() => {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x140d08);
  const cam2 = new THREE.PerspectiveCamera(50, 1, .1, 60); cam2.layers.enable(1);
  let built = false, active = false, cosyT = 0, mode = 'sit', table, winGlass, fire, L, me, friends = [], eatT = 0;
  const look = { yaw: 0, pitch: .3 };
  function build() {
    built = true;
    const hemiD = new THREE.HemisphereLight(0xf4e2cc, 0x2a1c14, .72); sc.add(hemiD);
    L = new THREE.PointLight(0xff8c3a, 34, 22, 1.7); L.position.set(0, 1.5, -4.6); L.castShadow = !MOBILE; L.shadow.mapSize.setScalar(1024); L.shadow.bias = -.003; L.shadow.radius = 4; sc.add(L);
    const l2 = new THREE.PointLight(0xffd0a0, 8, 14, 1.8); l2.position.set(3.2, 3.4, 1.5); sc.add(l2);
    const l3 = new THREE.PointLight(0xffd0a0, 6, 14, 1.8); l3.position.set(-3.4, 3.4, .5); sc.add(l3);
    const floor = []; for (let i = -12; i <= 12; i++) { const x = i * .56, half = Math.sqrt(Math.max(.1, 46 - x * x)); floor.push(box(.54, .16, half * 2, 0x9c6b42, x, -.08, 0)); }
    mesh(sc, merge(floor), HM.wood, false);
    const wall = new THREE.CylinderGeometry(6.7, 6.9, 4.4, 64, 6, true); wall.translate(0, 2.2, 0);
    mesh(sc, paint(wall, 0xd9b98a, (c, x, y, z) => c.multiplyScalar(.75 + noise(x + z, y * 1.3) * .35 + (y < 1 ? -.12 : 0))), HM.plaster, false);
    const dome = new THREE.SphereGeometry(6.72, 48, 16, 0, TAU, 0, Math.PI / 2); dome.scale(1, .5, 1); dome.translate(0, 4.35, 0);
    mesh(sc, paint(dome, 0x8a6534), HM.thatch, false);
    const beams = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3; beams.push(limb(Math.sin(a) * 6.55, 0, Math.cos(a) * 6.55, Math.sin(a) * 6.55, 4.4, Math.cos(a) * 6.55, .2, .18, 0x70492c)); beams.push(limb(Math.sin(a) * 6.55, 4.35, Math.cos(a) * 6.55, Math.sin(a) * 3.4, 7.2, Math.cos(a) * 3.4, .17, .15, 0x70492c), limb(Math.sin(a) * 3.4, 7.2, Math.cos(a) * 3.4, 0, 7.65, 0, .15, .13, 0x70492c)); }
    for (const yy of [4.4, 1.05]) { const t = new THREE.TorusGeometry(6.6, .14, 8, 72); t.rotateX(Math.PI / 2); t.translate(0, yy, 0); beams.push(paint(t, 0x70492c)); }
    mesh(sc, merge(beams), HM.wood, false);
    /* cheminée en pierres */
    const st = [];
    const stone = (x, y, z, sx, sy, sz, i) => { const g = rockGeo(i, 3); g.scale(sx, sy, sz); g.translate(x, y, z); st.push(g); };
    let k = 0;
    for (let row = 0; row < 7; row++) for (const s of [-1, 1]) for (let c = 0; c < 2; c++) stone(s * (1.45 + c * .55 - (row % 2) * .14), .24 + row * .42, -5.9, .4, .29, .5, k++);
    for (let row = 0; row < 7; row++) for (let c = 0; c < 6; c++) stone(-1.5 + c * .6 + (row % 2) * .2, 2.85 + row * .42, -6.05 - row * .02, .38 - row * .012, .28, .45, k++);
    for (let c = 0; c < 9; c++) stone(-1.7 + c * .425, .05, -4.95, .3, .14, .65, k++);
    mesh(sc, merge(st), HM.stone);
    mesh(sc, new THREE.PlaneGeometry(2.4, 2.6).translate(0, 1.3, -6.25), new THREE.MeshBasicMaterial({ color: 0x1a0c06 }), false);
    mesh(sc, box(4.6, .2, .9, 0x7a4e2e, 0, 2.6, -5.65), HM.wood);
    const logs = []; for (const [x, a, yy] of [[-.25, .35, .28], [.3, -.4, .3], [0, .05, .5]]) { const g = logGeo(1.5, .15); g.rotateY(a); g.translate(x, yy, -5.55); logs.push(g); }
    mesh(sc, merge(logs), HM.bark, false);
    mesh(sc, new THREE.SphereGeometry(.7, 16, 8).scale(1, .2, .5).translate(0, .16, -5.55), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .6, .08) }), false);
    fire = flames(sc, 0, .25, -5.5, 1.35);
    /* bocaux et coquillages sur la cheminée et les étagères */
    const things = [];
    for (let i = 0; i < 9; i++) { const x = -1.9 + i * .48; if (i % 3 === 1) things.push(ball(.16, pick([0xfff0df, 0xf6b79a, 0xbfe3e0]), 1.2, .7, 1, x, 2.82, -5.5)); else { things.push(paint(new THREE.CylinderGeometry(.13, .15, rr(.28, .46), 16).translate(x, 2.9, -5.6), pick([0x4f8a7a, 0xb4653a, 0xd9b56a, 0x6a5a8c]))); } }
    for (const [a, yy] of [[1.05, 2.1], [1.05, 3.1], [-1.05, 2.4]]) { const x = Math.sin(a + Math.PI) * 6.2, z = Math.cos(a + Math.PI) * 6.2, ry = a; things.push(box(2.3, .12, .55, 0x7a4e2e, x, yy, z, ry)); for (let i = -3; i <= 3; i++) { const px = x + Math.cos(ry) * i * .3, pz = z - Math.sin(ry) * i * .3; things.push(i % 2 ? ball(.13, pick([0xfff0df, 0x8fe6ff, 0xf6b79a, 0x9a8f80]), 1, .8, 1, px, yy + .17, pz) : paint(new THREE.CylinderGeometry(.11, .13, rr(.25, .5), 14).translate(px, yy + .25, pz), pick([0x4f8a7a, 0xb4653a, 0xd9b56a, 0x8c3f4a]))); } }
    mesh(sc, merge(things), HM.plain);
    /* herbes qui sèchent, lanternes et guirlandes */
    const herbs = Cards(), c3 = new THREE.Color();
    for (let i = 0; i < 9; i++) { const x = -4.4 + i * 1.1, z = -3.4 - Math.sin(i) * .5; for (let j = 0; j < 4; j++) { const a = j / 4 * Math.PI; c3.set(pick([0xc8d890, 0xe8d8a0, 0xd8b8d8])); herbs.add(V(x, 3.9, z), V(Math.cos(a) * .16, 0, Math.sin(a) * .16), V(0, .45, 0), V(0, .5, .8), c3, 0, 0); } mesh(sc, merge([limb(x, 4.35, z, x, 5.6, z, .012, .012, 0x8a6a44, 4)]), HM.plain, false); }
    mesh(sc, herbs.geo(), cardMat(TEX.willow, 0, .25), false);
    for (const [x, y, z] of [[3.2, 3.5, 1.5], [-3.4, 3.5, .5]]) { mesh(sc, merge([limb(x, 6.4, z, x, y + .35, z, .015, .015, 0x222222, 4), paint(new THREE.ConeGeometry(.36, .24, 16).translate(x, y + .3, z), 0x4a3526), paint(new THREE.CylinderGeometry(.26, .26, .05, 16).translate(x, y - .24, z), 0x4a3526)]), HM.plain, false); mesh(sc, new THREE.SphereGeometry(.2, 16, 12).scale(1, 1.15, 1).translate(x, y, z), lanternMat, false); }
    garland(sc, V(-5.6, 4.1, -2.8), V(0, 4.6, -5.4), .6, 14); garland(sc, V(0, 4.6, -5.4), V(5.6, 4.1, -2.8), .6, 14);
    /* fenêtre ronde sur la nuit ou le jour */
    const wg = new THREE.Group(); wg.position.set(4.75, 2.5, -4.6); wg.rotation.y = -.8; sc.add(wg);
    winGlass = mesh(wg, new THREE.CircleGeometry(.95, 40), new THREE.MeshBasicMaterial({ color: 0x6aa8e0 }), false);
    mesh(wg, merge([paint(new THREE.TorusGeometry(1, .15, 12, 48), 0x6a4226), box(1.9, .09, .09, 0x6a4226, 0, 0, .05), box(.09, 1.9, .09, 0x6a4226, 0, 0, .05), box(2.4, .16, .5, 0x7a4e2e, 0, -1.14, .2)]), HM.wood);
    mesh(wg, merge([cushion(.3, 1.15, .14, 0x9c3b34, -1.35, .02, .12), cushion(.3, 1.15, .14, 0x9c3b34, 1.35, .02, .12)]), HM.cloth);
    /* tapis, lits de mousse, table basse */
    const rug = new THREE.Mesh(new THREE.CircleGeometry(2.9, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: TEX.rug })); rug.position.set(0, .012, -1.4); rug.receiveShadow = true; sc.add(rug);
    const beds = [], covers = [];
    for (const [x, z, a, color] of [[-4, -1.6, .5, 0x3d6f72], [3.9, -.9, -.55, 0xb4503c]]) {
      for (let i = 0; i < 16; i++) { const t = i / 16 * TAU; beds.push(cushion(.44, .26, .44, pick([0x6f8d3c, 0x87a04a, 0x5f7a34]), x + Math.cos(t) * 1.35, .2, z + Math.sin(t) * 1.2)); }
      beds.push(cushion(1.4, .2, 1.25, 0xc9b276, x, .12, z));
      covers.push(cushion(.6, .22, .4, 0xf0e2c4, x - Math.sin(a) * .2, .42, z - .85, a), cushion(.95, .14, .6, color, x, .34, z + .55, a));
    }
    mesh(sc, merge(beds), HM.cloth); mesh(sc, merge(covers), HM.cloth);
    mesh(sc, merge([paint(new THREE.CylinderGeometry(1.05, .98, .16, 36).translate(2.7, .62, 1.7), 0x8a5a34), limb(2.1, 0, 1.3, 2.2, .6, 1.4, .12, .1, 0x6a4226), limb(3.3, 0, 1.3, 3.2, .6, 1.4, .12, .1, 0x6a4226), limb(2.7, 0, 2.4, 2.7, .6, 2.2, .12, .1, 0x6a4226)]), HM.wood);
    table = new THREE.Group(); sc.add(table);
    mesh(sc, basket(-5.1, 0, 1.5, 'berry'), HM.plain); mesh(sc, basket(5.2, 0, 1.3, 'fish'), HM.plain);
    /* la famille */
    const put = (o, x, z, ry) => { o.group.position.set(x, 0, z); o.group.rotation.y = ry; sc.add(o.group); o.setFur(1); return o; };
    friends = [
      { o: put(new Otter(NPCS.nila.look), -1.9, -3.6, 2.5), s: { upright: true } },
      { o: put(new Otter({ fur: 0x968475, scale: .6 }), -1.55, -.5, 1), s: { curl: true } },
      { o: put(new Otter({ fur: 0x7f6b59, scale: .52 }), 1.55, -.15, 3.6), s: { curl: true } },
      { o: put(new Otter(NPCS.pip.look), 2.3, -2.9, -.9), s: { juggle: true, upright: true } }
    ];
    friends[1].o.group.position.y = friends[2].o.group.position.y = .16;
    mesh(sc, merge([cushion(.62, .12, .55, 0x3d6f72, -1.55, .08, -.5), cushion(.56, .12, .5, 0xb4503c, 1.55, .08, -.15)]), HM.cloth);
    me = put(new Otter({ fur: 0x7f6d5c, scale: 1.1 }), 0, -1.6, Math.PI);
  }
  const bar = () => $('den');
  function setTable() {
    for (const c of [...table.children]) { table.remove(c); c.geometry.dispose(); }
    const P = [paint(new THREE.CylinderGeometry(.5, .36, .12, 28).translate(2.7, .76, 1.7), 0xd9c7a0)];
    const n = Math.min(10, Object.entries(G.bag).reduce((s, [k, v]) => s + (ITEMS[k].food ? v : 0), 0) + (G.done >= 13 ? 8 : 0));
    for (let i = 0; i < 3 + n; i++) { const a = i * 2.4, r = .12 + (i % 4) * .1; P.push(i % 3 ? ball(.09, pick([0xa02c3c, 0xc8452c, 0xe0a030]), 1, 1, 1, 2.7 + Math.cos(a) * r, .9 + (i > 6 ? .12 : 0), 1.7 + Math.sin(a) * r) : cushion(.07, .06, .26, 0x9fb6bd, 2.7 + Math.cos(a) * r, .9, 1.7 + Math.sin(a) * r, a)); }
    mesh(table, merge(P), HM.plain);
  }
  return {
    scene: sc, camera: cam2, look,
    get active() { return active; },
    enter() {
      if (!built) build();
      active = true; mode = 'sit'; me.setFood(null); UI.open = true; input.clear(); look.yaw = 0; look.pitch = .3; setTable();
      if (player.crowned && !me.crownDone) { me.crownDone = true; me.addCrown(0xff8fb3); }
      $('hud').classList.add('hidden'); bar().classList.remove('hidden'); $('denMsg').textContent = 'Ça sent la mousse sèche et le feu de bois.';
    },
    leave() { active = false; UI.open = false; bar().classList.add('hidden'); $('hud').classList.remove('hidden'); save(); },
    setMode(m) { if (mode === 'eat') me.setFood(null); mode = m; },
    eat(k) { mode = 'eat'; eatT = 6; me.eatClock = 0; me.setFood(k); },
    update(dt, time) {
      const flick = .82 + noise(time * 7, 1) * .3 + noise(time * 17, 5) * .12;
      L.intensity = 32 * flick; L.position.x = (noise(time * 5, 9) - .5) * .25;
      fire.scale.y = .9 + noise(time * 9, 2) * .28;
      winGlass.material.color.copy(skyU.uTop.value).lerp(skyU.uHor.value, .45).multiplyScalar(.85);
      lanternMat.color.set(0xffd28a).multiplyScalar(2.6); bulbMat.color.set(0xffc978).multiplyScalar(2.4);
      for (const f of friends) f.o.pose(dt, f.s);
      const p = me.group.position;
      if (mode === 'sleep') { p.set(.1, .02, -1); me.group.rotation.y = .9; me.pose(dt, { curl: true }); }
      else if (mode === 'fire') { p.set(.3, 0, -3.1); me.group.rotation.y = Math.PI - .4; me.pose(dt, { upright: true }); cosyT += dt; player.energy = Math.min(100, player.energy + dt * 12); if (Math.random() < dt * 1.5) SFX.crackle(); }
      else if (mode === 'eat') { p.set(.2, 0, -.9); me.group.rotation.y = .85; me.pose(dt, { upright: true, eat: true }); if (Math.random() < dt * 2.4) SFX.chew(); if ((eatT -= dt) <= 0) { mode = 'sit'; me.setFood(null); } }
      else { p.set(.2, 0, -.9); me.group.rotation.y = .25; me.pose(dt, { upright: true }); }
      if (Math.random() < dt * 4) SFX.crackle();
      const a = cam2.aspect = innerWidth / innerHeight; cam2.fov = a < .8 ? 66 : 50; cam2.updateProjectionMatrix();
      const d = a < .8 ? 8.4 : 8, yaw = look.yaw + Math.sin(time * .17) * .025;
      cam2.position.set(Math.sin(yaw) * d * Math.cos(look.pitch), 1.3 + Math.sin(look.pitch) * d, -2.2 + Math.cos(yaw) * d * Math.cos(look.pitch));
      const lim = Math.hypot(cam2.position.x, cam2.position.z); if (lim > 6.3) { cam2.position.x *= 6.3 / lim; cam2.position.z *= 6.3 / lim; }
      cam2.lookAt(0, a < .8 ? .7 : 1.25, -2.6);
    }
  };
})();
