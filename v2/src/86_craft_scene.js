/* ===== v2 : décor de maquette — ciel peint, nuages sur fils, fanions, pelotes, coutures sur l'eau ===== */
/* lumière de studio : chaude et contrastée */
for (const k of SKY_KEYS) if (k[0] > .25 && k[0] < .8) { k[4] *= 1.1; k[5] *= .86; }
/* un reflet d'ambiance pour les matières brillantes (boutons, truffes) */
{
  const env = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=mix(vec3(.16,.11,.07),vec3(.55,.7,.85),smoothstep(-.2,.6,d.y)); c+=vec3(3.,2.4,1.7)*pow(max(dot(d,normalize(vec3(.5,.7,.4))),0.),40.); gl_FragColor=vec4(c,1.); }' }));
  env.add(dome); const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(env, .02).texture; pm.dispose();
  for (const m of [buttonM, otterNoseM, catNoseM, otterEyeM]) { m.envMap = tex; m.envMapIntensity = 1.1; }
}
/* ciel en papier peint : plus de nuages peints, des collines de carton cousues à l'horizon */
sky.material.fragmentShader = sky.material.fragmentShader
  .replace('float cl=smoothstep(.57,.86,fb(p));', 'float cl=0.;')
  .replace('gl_FragColor=vec4(c,1.);', `
    float an=atan(d.z,d.x);
    for(int i=0;i<3;i++){ float f=float(i);
      float hh=.2-.062*f+.028*sin(an*(5.+f*3.)+f*2.1)+.016*sin(an*(13.+f*4.)+f);
      if(d.y<hh){ vec3 hill=mix(uHor, i==0?vec3(.2,.33,.42):i==1?vec3(.2,.4,.27):vec3(.34,.42,.13), .42+.2*f)*(1.-uNight*.72);
        c=hill*(.9+.16*vn(vec2(an*190.,d.y*260.))) * (.86+.14*smoothstep(0.,.03,hh-d.y));
        if(abs(hh-d.y-.008)<.0017 && fract(an*46.)<.56) c=mix(c,vec3(.95,.82,.55),.8*(1.-uNight*.7)); } }
    c*=.95+.1*vn(vec2(an*120.,d.y*120.));
    gl_FragColor=vec4(c,1.);`);
/* eau : liseré cousu le long des berges */
const baseWaterB = buildWater;
buildWater = () => {
  const u = baseWaterB(), m = fxScene.children.find(o => o.isMesh && o.renderOrder === 1).material;
  m.fragmentShader = m.fragmentShader.replace('c=mix(back0.rgb,c,', `
        float sd=(1.-smoothstep(.035,.06,abs(depth+fn*.07-.34)))*step(fract((vW.x-vW.z)*1.35+fn*.4),.55)*(1.-smoothstep(24.,55.,vD));
        c=mix(c,vec3(1.,.93,.74)*(.3+.7*uSun),sd*.9);
        c=mix(back0.rgb,c,`);
  return u;
};
/* nuages de coton et étoiles de carton suspendus */
const hanging = new THREE.Group(), stars = new THREE.Group();
function thread(list, x, y, z) { list.push(x, y, z, x, y + 120, z); }
function starGeo(r) {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, k = i % 2 ? r * .45 : r; i ? s.lineTo(Math.cos(a) * k, -Math.sin(a) * k) : s.moveTo(Math.cos(a) * k, -Math.sin(a) * k); }
  return new THREE.ExtrudeGeometry(s, { depth: .25, bevelEnabled: false });
}
function buildHanging() {
  const clouds = [], wires = [], sw = [];
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU * 2.6, r = 45 + (i * 37 % 110), x = Math.cos(a) * r, z = Math.sin(a) * r - 40, y = cr(30, 52), s = cr(1.6, 3);
    for (const [dx, dy, k] of [[0, 0, 1.25], [1.35, -.2, .9], [-1.35, -.25, .95], [.6, .65, .85], [-.65, .55, .75]]) clouds.push(pompom(x + dx * s, y + dy * s, z, k * s, k * s * .8, 0xffffff, 2, 0));
    thread(wires, x, y + s, z);
  }
  const cm = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a4440 });
  hanging.add(new THREE.Mesh(merge(clouds), cm));
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  const wm = new THREE.LineBasicMaterial({ color: 0xe9dcc0, transparent: true, opacity: .55 });
  hanging.add(new THREE.LineSegments(wg, wm));
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.35, .45), fog: false });
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39996, r = 30 + i * 6, x = Math.cos(a) * r, z = Math.sin(a) * r - 40, y = cr(26, 44), m = new THREE.Mesh(starGeo(cr(.8, 1.5)), gold);
    m.position.set(x, y, z); m.rotation.y = CR() * TAU; stars.add(m); thread(sw, x, y + 1, z);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sw, 3)); stars.add(new THREE.LineSegments(sg, wm));
  scene.add(hanging, stars);
}
/* guirlandes de fanions entre deux piquets */
function bunting(ax, az, bx, bz, h = 2.6) {
  const ay = heightAt(ax, az), by = heightAt(bx, bz), a = new THREE.Vector3(ax, ay + h, az), b = new THREE.Vector3(bx, by + h, bz), n = Math.max(5, Math.round(a.distanceTo(b) / .55));
  const P = [limb(ax, ay - .2, az, ax, ay + h + .15, az, .09, .07, 0xb88c5c), limb(bx, by - .2, bz, bx, by + h + .15, bz, .09, .07, 0xb88c5c)];
  const at = t => new THREE.Vector3().lerpVectors(a, b, t).setY(lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * .55);
  const cols = [0xe2574c, 0xf2b63d, 0x4aa3a0, 0xf59ac0, 0x8bbf4a, 0x6f8fd6], pos = [], c = [], side = new THREE.Vector3().subVectors(b, a).setY(0).normalize();
  for (let i = 0; i < n; i++) {
    const p = at((i + .15) / n), q = at((i + .85) / n), m = at((i + .5) / n); m.y -= .5; const k = col(cols[i % cols.length]);
    for (const v of [p, q, m]) { pos.push(v.x, v.y, v.z); c.push(k.r, k.g, k.b); }
    const p2 = at(i / n), q2 = at((i + 1) / n); P.push(limb(p2.x, p2.y, p2.z, q2.x, q2.y, q2.z, .016, .016, 0xf2dfb4, 4));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const flags = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x1a120c })); flags.castShadow = true;
  const posts = new THREE.Mesh(merge(P.map(x => { x.deleteAttribute('uv'); return x; })), vmat()); posts.castShadow = true;
  scene.add(flags, posts);
}
/* pelotes et gros boutons oubliés dans l'herbe, fondus en deux maillages */
const YARN = [], BUTTONS = [];
function place(list, g, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  g.deleteAttribute('uv'); g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); list.push(paint(g, color));
}
function yarnBall(x, z, r, color) {
  const y = heightAt(x, z) + r * .85; place(YARN, new THREE.SphereGeometry(r * .9, 18, 12), color, x, y, z);
  for (let i = 0; i < 13; i++) place(YARN, new THREE.TorusGeometry(r * (.9 + (i % 3) * .025), r * .065, 5, 24), color, x, y, z, CR() * TAU, CR() * TAU, CR() * TAU);
  addCollider(x, z, r);
}
function groundButton(x, z, r, color) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(cr(-.12, .12), CR() * TAU, cr(-.12, .12))), y = heightAt(x, z) + r * .09;
  const add = (g, c, p = [0, 0, 0]) => { g.deleteAttribute('uv'); g.translate(...p); g.applyQuaternion(q); g.translate(x, y, z); BUTTONS.push(paint(g, c)); };
  add(new THREE.CylinderGeometry(r, r, r * .22, 20), color);
  add(new THREE.TorusGeometry(r * .86, r * .11, 6, 24).rotateX(Math.PI / 2), color, [0, r * .11, 0]);
  for (const [dx, dz] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) add(new THREE.CylinderGeometry(r * .11, r * .11, .02, 8), 0x3a2416, [dx * r * .2, r * .115, dz * r * .2]);
}
const baseFauna = buildFauna;
buildFauna = () => {
  baseFauna();
  buildHanging();
  bunting(FIRE.x - 7, FIRE.z - 5, FIRE.x + 2, FIRE.z - 7);
  bunting(HOME.x - 12, HOME.z + 8, HOME.x - 3, HOME.z + 11);
  bunting(HOME.x - 12, HOME.z - 8, HOME.x - 4, HOME.z - 11);
  const dry = (x, z) => heightAt(x, z) > .6 && Math.hypot(x - HOME.x, z - HOME.z) > 7.5 && Math.hypot(x - FIRE.x, z - FIRE.z) > 4;
  const cols = [0xe2574c, 0xf2b63d, 0x4aa3a0, 0xb47fd1, 0x6f8fd6];
  for (let i = 0, n = 0; i < 400 && n < 46; i++) { const x = HOME.x + cr(-48, 30), z = HOME.z + cr(-45, 40); if (dry(x, z)) { groundButton(x, z, cr(.22, .55), cpick(cols)); n++; } }
  for (let i = 0, n = 0; i < 300 && n < 4; i++) { const x = HOME.x + cr(-16, 10), z = HOME.z + cr(8, 18) * (CR() < .5 ? -1 : 1); if (dry(x, z)) { yarnBall(x, z, cr(.45, .7), cols[n]); n++; } }
  for (const list of [YARN, BUTTONS]) { const m = new THREE.Mesh(merge(list), vmat()); m.castShadow = list === YARN; m.receiveShadow = true; scene.add(m); }
};
/* les nuages se balancent doucement ; les étoiles sortent le soir */
const baseSky = updateSky;
updateSky = (tod, focus) => {
  baseSky(tod, focus);
  hanging.position.x = Math.sin(uTime.value * .12) * 3;
  stars.visible = nightness > .25 || (tod > .7 && tod < .8);
};
