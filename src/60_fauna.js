/* ===== Proies, cueillette et vie sauvage ===== */
const ITEMS = {
  gardon: { n: 'Gardon', ic: '🐟', food: 16 }, truite: { n: 'Truite', ic: '🐠', food: 22 }, carpe: { n: 'Carpe koï', ic: '🎏', food: 30 },
  saumon: { n: 'Saumon', ic: '🍣', food: 45 }, crabe: { n: 'Crabe', ic: '🦀', food: 18 }, grenouille: { n: 'Grenouille', ic: '🐸', food: 14 },
  moule: { n: 'Moule', ic: '🦪', food: 10 }, algue: { n: 'Algue', ic: '🌿', food: 5 }, lotus: { n: 'Fleur de lotus', ic: '🪷', food: 0 }, dore: { n: 'Saumon d’Or', ic: '✨', food: 0 }, galet: { n: 'Galet porte-bonheur', ic: '💎', food: 0 }
};
const FISH = {
  gardon: { len: .85, h: .27, back: 0x4d6b55, belly: 0xe8efe9, fin: 0xe0693a, speed: 2, flee: 5.2, sense: 6 },
  truite: { len: 1.1, h: .25, back: 0x5c6b3a, belly: 0xf1dfae, fin: 0xb98a3a, spots: 0x2f2a20, speed: 2.6, flee: 6.6, sense: 7 },
  carpe: { len: 1.4, h: .36, back: 0xe8702a, belly: 0xfff0d8, fin: 0xf59a4a, spots: 0xffffff, speed: 1.6, flee: 5.4, sense: 6 },
  saumon: { len: 2, h: .26, back: 0x3d5b72, belly: 0xf3c4b4, fin: 0x5a6f80, spots: 0x1f2a33, speed: 3, flee: 7.4, sense: 8 },
  dore: { len: 2.3, h: .31, back: 0xe8960c, belly: 0xfff0b8, fin: 0xffc93a, spots: 0xfff6cc, speed: 3.4, flee: 7.6, sense: 9 }
};
const prey = [], harvest = [];
function fishModel(k) {
  const d = FISH[k], g = new THREE.Group();
  const body = new THREE.SphereGeometry(.5, 36, 24); const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i) * 2; const t = 1 - .6 * Math.pow(Math.max(0, -z), 1.6); p.setXYZ(i, p.getX(i) * d.h * 1.1 * t, p.getY(i) * d.h * 2 * t, p.getZ(i) * d.len); }
  body.computeVertexNormals();
  const belly = col(d.belly), spots = d.spots !== undefined ? col(d.spots) : null;
  paint(body, d.back, (c, x, y, z) => { c.lerp(belly, smooth(d.h * .35, -d.h * .35, y)); if (spots && noise(z * 9 + 3, y * 11 + x * 5) > (k === 'carpe' ? .6 : .68) && y > -d.h * .2) c.lerp(spots, .85); });
  const eyes = [-1, 1].map(s => ball(.04 * d.len, 0x111111, 1, 1, 1, s * d.h * .38, d.h * .18, d.len * .33, 8, 6));
  const fin = (pts, color) => { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); f.computeVertexNormals(); return paint(f, color); };
  const L = d.len, H = d.h;
  const m = new THREE.Mesh(merge([body, ...eyes, fin([[0, H * .85, L * .12], [0, H * 1.75, -L * .12], [0, H * .7, -L * .25]], d.fin), fin([[H * .5, -H * .4, L * .15], [H * 1.5, -H * .9, -L * .05], [H * .5, -H * .5, 0]], d.fin), fin([[-H * .5, -H * .4, L * .15], [-H * 1.5, -H * .9, -L * .05], [-H * .5, -H * .5, 0]], d.fin)]), fishMat);
  g.add(m);
  const tail = new THREE.Group(); tail.position.z = -L * .45; tail.add(new THREE.Mesh(fin([[0, 0, .05 * L], [0, H * 1.2, -L * .26], [0, 0, -L * .13], [0, 0, .05 * L], [0, 0, -L * .13], [0, -H * 1.2, -L * .26]], d.fin), fishMat)); g.add(tail);
  g.userData.tail = tail; return g;
}
const fishMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .34, metalness: .22, emissive: 0x223430 });
fishMat.onBeforeCompile = s => {
  s.vertexShader = 'varying vec3 vSc;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSc=position;');
  s.fragmentShader = 'varying vec3 vSc;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec2 sc = vec2(vSc.z*17., vSc.y*21.); sc.y += mod(floor(sc.x),2.)*.5; vec2 f = fract(sc)-vec2(.5);
    diffuseColor.rgb *= .84 + .3*smoothstep(.55,.2,length(f+vec2(.18,0.)));`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*.34;');
};
function addFish(kind, hx, hz, r) {
  const m = fishModel(kind), size = rr(.8, 1.35); m.scale.setScalar(size * 1.12); scene.add(m);
  const f = { type: kind, fish: true, m, pos: m.position, home: { x: hx, z: hz, r }, yaw: R() * TAU, alive: true, t: R() * 9, wait: 0, tx: hx, tz: hz, ty: -1.4, jump: 0, speed: 0, size, stam: 1, dodge: 0, dodgeYaw: 0 };
  f.pos.set(hx + rr(-2, 2), Math.max(heightAt(hx, hz) + .8, -1.6), hz + rr(-2, 2)); prey.push(f);
}
function addCritter(type, x, z) {
  const P = [], g = new THREE.Group();
  if (type === 'crabe') {
    P.push(ball(.36, 0xd9552f, 1.25, .55, .9, 0, .24, 0));
    for (const s of [-1, 1]) {
      P.push(ball(.17, 0xe86a3c, .9, .7, 1.2, s * .42, .3, .36), ball(.08, 0xf08a5a, .8, .7, 1.6, s * .4, .36, .55));
      P.push(ball(.05, 0x161010, 1, 1, 1, s * .12, .5, .24, 8, 6), limb(s * .12, .3, .22, s * .12, .48, .24, .025, .025, 0xd9552f));
      for (let i = 0; i < 3; i++) P.push(limb(s * .3, .22, .1 - i * .18, s * .7, .02, .14 - i * .25, .055, .02, 0xb9401f));
    }
  } else {
    P.push(ball(.25, 0x5da83b, 1, .72, 1.25, 0, .22, 0), ball(.18, 0x6dbb45, 1.15, .75, 1, 0, .3, .26), ball(.16, 0xd9e8a0, 1, .5, 1.1, 0, .14, .06));
    for (const s of [-1, 1]) P.push(ball(.075, 0x7cc950, 1, 1, 1, s * .11, .42, .28), ball(.04, 0x14100a, 1, 1, 1, s * .125, .44, .335, 8, 6), limb(s * .17, .18, -.12, s * .42, .04, -.02, .09, .04, 0x4c9232), limb(s * .42, .04, -.02, s * .34, .02, -.34, .04, .02, 0x4c9232));
  }
  const mesh = new THREE.Mesh(merge(P), critterMat); mesh.castShadow = true; g.add(mesh); scene.add(g); g.position.set(x, heightAt(x, z), z);
  prey.push({ type, m: g, pos: g.position, home: { x, z, r: 6 }, yaw: R() * TAU, alive: true, t: R() * 9, wait: 0, hop: 0, speed: 0 });
}
const critterMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 });
function addHarvest(type, x, y, z) {
  const P = []; let mat = critterMat;
  if (type === 'moule') {
    const rock = rockGeo(x, 3); rock.scale(.8, .7, .8); P.push(paint(rock, 0x6d6a66, (c, px, py, pz) => c.multiplyScalar(.75 + noise(px * 6, pz * 6 + py * 4) * .5)));
    for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(.2, 14, 10); g.scale(.55, .5, 1.25); g.rotateX(rr(-.9, -.2)); g.rotateY(R() * TAU); g.translate(rr(-.45, .45), rr(.32, .52), rr(-.45, .45)); P.push(paint(g, 0x1d2a55, (c, px, py, pz) => c.lerp(col(0x7a86b8), noise(px * 14, pz * 14) * .5))); }
  } else if (type === 'algue') {
    const g = kelp(); g.deleteAttribute('sway'); g.scale(.75, .7, .75); P.push(paint(g, 0x9fce3a, (c, px, py) => c.multiplyScalar(.5 + py * .25))); mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x17300a });
  } else if (type === 'lotus') { const g = lotusGeo(); g.scale(1.15, 1.3, 1.15); P.push(g); }
  else { const g = jitterGeo(new THREE.IcosahedronGeometry(.34, 1), .35, 9); g.translate(0, .3, 0); P.push(paint(g, 0x8fe6ff)); mat = new THREE.MeshBasicMaterial({ vertexColors: true }); }
  const m = new THREE.Mesh(merge(P), mat); m.position.set(x, y, z); scene.add(m);
  const h = { type, m, pos: m.position, alive: true, wait: 0 }; harvest.push(h); return h;
}
function deepSpot(cx, cz, r, minDepth) { for (let i = 0; i < 80; i++) { const x = cx + rr(-r, r), z = cz + rr(-r, r); if (heightAt(x, z) < -minDepth) return { x, z }; } return { x: cx, z: cz }; }
function riverSpot(t) { const p = riverCurve.getPointAt(t); return { x: p.x, z: p.z }; }
function buildFauna() {
  for (let i = 0; i < 6; i++) { const s = riverSpot(.34 + i * .085); for (let k = 0; k < 4; k++) addFish('gardon', s.x + rr(-3, 3), s.z + rr(-5, 5), 9); }
  for (const t of [.19, .23, .28, .33]) { const s = riverSpot(t); for (let k = 0; k < 2; k++) addFish('truite', s.x + rr(-3, 3), s.z + rr(-5, 5), 10); }
  for (let i = 0; i < 9; i++) { const s = deepSpot(POND.x, POND.z, 24, 2.5); addFish('carpe', s.x, s.z, 13); }
  for (let i = 0; i < 9; i++) { const s = deepSpot(8 + rr(-30, 30), 228 + rr(-10, 16), 8, 3.5); addFish('saumon', s.x, s.z, 17); }
  for (const t of [.82, .87]) { const s = riverSpot(t); addFish('saumon', s.x, s.z, 14); }
  const shores = [[POND.x, POND.z, -1, .2], [POND.x, POND.z, .2, 1], [POND.x, POND.z, -.3, -1], [20, 60, 1, 0], [10, 110, -1, 0], [20, -20, 1, 0], [20, 140, 1, 0], [-10, 175, -1, .3]];
  for (const [x, z, dx, dz] of shores) { const s = findShore(x, z, dx, dz, 1.5); addCritter('crabe', s.x, s.z); addCritter('crabe', s.x + rr(-4, 4), s.z + rr(-4, 4)); }
  for (const x of [-60, -32, 40, 62, 84]) { const z = coastZ(x) - 8; addCritter('crabe', x, z); }
  for (const [dx, dz] of [[1, .3], [-.4, 1], [-1, -.6], [.5, -1], [-1, .4]]) { const s = findShore(POND.x, POND.z, dx, dz, 1.2); addCritter('grenouille', s.x, s.z); }
  /* moules au pied des rochers marins, algues sur le fond */
  for (const [x, dz] of [[-48, 17], [-55, 27], [-38, 30], [52, 24], [45, 34], [-20, 34], [28, 32], [-10, 52], [62, 40], [-70, 30], [12, 40], [-32, 44]]) { const z = coastZ(x) + dz; addHarvest('moule', x, heightAt(x, z) + .1, z); }
  for (let i = 0; i < 14; i++) { const s = deepSpot(rr(-55, 60), 232 + rr(-14, 24), 10, 3); addHarvest('algue', s.x, heightAt(s.x, s.z) - .05, s.z); }
  for (const [a, r] of [[.3, 24], [1.4, 27], [2.6, 22], [3.7, 26], [4.6, 20], [5.5, 25]]) { let x = POND.x + Math.cos(a) * r, z = POND.z + Math.sin(a) * r; if (heightAt(x, z) > -.8) { x = POND.x + Math.cos(a) * r * .65; z = POND.z + Math.sin(a) * r * .65; } addHarvest('lotus', x, .08, z); }
  buildAmbient();
}

/* ===== Animaux d'ambiance ===== */
const ducks = [], gulls = [], flutter = [];
function buildAmbient() {
  const birdM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const male = i % 2 === 0, g = new THREE.Group();
    const m = new THREE.Mesh(merge([ball(.42, male ? 0xa99c8c : 0x96704a, 1, .72, 1.35, 0, .2, 0), ball(.2, male ? 0x1f6b48 : 0x84603e, 1, 1, 1, 0, .62, .42), ball(.09, 0xf2a922, 1, .5, 1.8, 0, .59, .63), ball(.035, 0x0c0c0c, 1, 1, 1, .15, .69, .52), ball(.035, 0x0c0c0c, 1, 1, 1, -.15, .69, .52), ball(.16, male ? 0x6f665c : 0x6e4f33, .7, .7, 1.6, 0, .3, -.55)]), birdM);
    g.add(m); scene.add(g); ducks.push({ g, a: i * 1.3, r: rr(8, 22), v: rr(.03, .07), cx: POND.x + rr(-5, 5), cz: POND.z + rr(-5, 5) });
  }
  const wingGeo = (w, l, c, tip) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, l, w, 0, 0, 0, 0, -l], 3)); g.computeVertexNormals(); return paint(g, c, (cc, x) => { if (x > w * .7) cc.set(tip); }); };
  const winged = (bodyGeo, w, l, c, tip) => { const g = new THREE.Group(); g.add(new THREE.Mesh(bodyGeo, birdM)); const wg = wingGeo(w, l, c, tip); const a = new THREE.Mesh(wg, birdM), b = new THREE.Mesh(wg, birdM); b.scale.x = -1; g.add(a, b); g.userData = { a, b }; scene.add(g); return g; };
  for (let i = 0; i < 9; i++) { const g = winged(merge([ball(.22, 0xf6f6f2, .8, .8, 2.2), ball(.07, 0xf2a922, 1, 1, 2, 0, 0, .55)]), 1.5, .28, 0xeef0ee, 0x33373c); gulls.push({ g, a: R() * TAU, r: rr(12, 40), cx: rr(-60, 70), cz: rr(195, 250), y: rr(12, 24), v: rr(.18, .32) }); }
  for (let i = 0; i < 26; i++) {
    const dragon = i < 9, c = dragon ? pick([0x58c9e8, 0x6fe0a0]) : pick([0xffd24a, 0xff7fa8, 0xffffff, 0xff8a3a, 0x8fa8ff]);
    const g = winged(dragon ? ball(.06, c, .8, .8, 5) : ball(.04, 0x2a2018, 1, 1, 3), dragon ? .34 : .24, dragon ? .06 : .16, dragon ? 0xd8f6ff : c, dragon ? 0xffffff : 0x2a2018);
    let x, z; if (dragon) { const a = R() * TAU; x = POND.x + Math.cos(a) * rr(10, 36); z = POND.z + Math.sin(a) * rr(10, 36); } else { x = HOME.x + rr(-40, 30); z = HOME.z + rr(-50, 50); }
    flutter.push({ g, x, z, x0: x, z0: z, y: dragon ? .7 : Math.max(heightAt(x, z), 0) + rr(.8, 2), t: R() * 20, dragon });
  }
  /* héron cendré au bord de l'étang */
  const s = findShore(POND.x, POND.z, -.9, .8, -.5), P = [ball(.6, 0x9aa8b6, .7, .8, 1.4, 0, 2, 0), limb(0, 2.2, .6, 0, 3.1, .75, .13, .09, 0xcdd6de), limb(0, 3.1, .75, 0, 3.5, .95, .09, .09, 0xcdd6de), ball(.2, 0xf0f2f4, .9, .9, 1.3, 0, 3.55, 1), limb(0, 3.55, 1.15, 0, 3.4, 1.85, .09, .01, 0xf0a830), ball(.05, 0x111111, 1, 1, 1, .17, 3.6, 1.07), ball(.05, 0x111111, 1, 1, 1, -.17, 3.6, 1.07), limb(0, 3.65, .95, 0, 3.6, .3, .05, .01, 0x1d2430), limb(.15, 0, 0, .2, 1.6, .1, .05, .05, 0xc9973a), limb(-.15, 0, .2, -.2, 1.6, 0, .05, .05, 0xc9973a)];
  const heron = new THREE.Mesh(merge(P), birdM); heron.position.set(s.x, heightAt(s.x, s.z), s.z); heron.rotation.y = Math.atan2(POND.x - s.x, POND.z - s.z); heron.castShadow = true; scene.add(heron);
}

function updatePrey(dt, pl, time) {
  for (const f of prey) {
    if (!f.alive) { if ((f.wait -= dt) <= 0 && Math.hypot(pl.pos.x - f.home.x, pl.pos.z - f.home.z) > 22) { f.alive = true; f.m.visible = true; f.pos.set(f.home.x, f.fish ? -1.5 : heightAt(f.home.x, f.home.z), f.home.z); } continue; }
    const dx = f.pos.x - pl.pos.x, dz = f.pos.z - pl.pos.z, dist = Math.hypot(dx, dz);
    if (dist > 95) { f.m.visible = false; continue; } f.m.visible = true; f.t += dt;
    if (f.fish) {
      const d = FISH[f.type]; let want, sp = d.speed * .55;
      const scared = dist < d.sense && pl.mode !== 'land';
      /* la peur use le souffle : un poisson poursuivi ralentit */
      f.stam = clamp(f.stam + dt * (scared ? -DRAIN[f.type] : .1), 0, 1);
      /* mission d'Azur : les gardons sont toujours frais, donc imprenables à la nage */
      if (f.wary) f.stam = 1;
      if (scared) { want = Math.atan2(dx, dz) + Math.sin(f.t * 2.3) * .9; sp = d.flee * (.42 + .58 * f.stam) * (.85 + .15 * Math.sin(f.t * 1.7)); }
      else {
        if ((f.wait -= dt) <= 0) { f.wait = rr(2, 5); const s = deepSpot(f.home.x, f.home.z, f.home.r, 1.2); f.tx = s.x; f.tz = s.z; f.ty = rr(-3.4, -.8); }
        want = Math.atan2(f.tx - f.pos.x, f.tz - f.pos.z);
        /* les gardons se suivent en banc */
        if (f.type === 'gardon') { const m = f.mate || (f.mate = prey.find(g => g !== f && g.fish && g.type === f.type && g.home.r === f.home.r && Math.hypot(g.home.x - f.home.x, g.home.z - f.home.z) < 9) || f); if (m.alive && m !== f) { const md = Math.hypot(m.pos.x - f.pos.x, m.pos.z - f.pos.z); if (md > 2.2) { want = Math.atan2(m.pos.x - f.pos.x, m.pos.z - f.pos.z); sp *= 1.5; } else if (md > .9) want = m.yaw; } }
      }
      if (Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z) > f.home.r * 1.9) want = Math.atan2(f.home.x - f.pos.x, f.home.z - f.pos.z);
      /* évite les berges */
      const look = 1.8, ok = a => heightAt(f.pos.x + Math.sin(a) * look, f.pos.z + Math.cos(a) * look) < -.95;
      if (!ok(want)) { for (const off of [.7, -.7, 1.5, -1.5, 2.3, -2.3, Math.PI]) if (ok(want + off)) { want += off; break; } }
      f.yaw += angDiff(f.yaw, want) * Math.min(1, dt * (scared ? 6 : 2.5));
      f.speed = damp(f.speed, sp, 3, dt);
      if (f.dodge > 0) { f.dodge -= dt; f.yaw += angDiff(f.yaw, f.dodgeYaw) * Math.min(1, dt * 18); f.speed = 11 * (.5 + .5 * f.stam); }
      const nx = f.pos.x + Math.sin(f.yaw) * f.speed * dt, nz = f.pos.z + Math.cos(f.yaw) * f.speed * dt;
      if (heightAt(nx, nz) < -.8) { f.pos.x = nx; f.pos.z = nz; }
      const floor = heightAt(f.pos.x, f.pos.z);
      let ty = scared ? clamp(f.pos.y - (pl.pos.y - f.pos.y) * .4, -5, -.6) : f.ty;
      if (f.jump > 0) { f.jump += dt * 1.5; f.pos.y = -.6 + Math.sin(Math.min(1, f.jump - 1) * Math.PI) * 2.6; f.m.rotation.x = -Math.cos(Math.min(1, f.jump - 1) * Math.PI) * .9; if (f.jump >= 2) { f.jump = 0; splash(f.pos.x, f.pos.z, .7); } }
      else {
        f.pos.y = damp(f.pos.y, clamp(ty, floor + .4, -.45), 1.4, dt); f.m.rotation.x = 0;
        if (f.type === 'saumon' && !scared && R() < dt * .025 && dist < 60) { f.jump = 1; splash(f.pos.x, f.pos.z, .6); }
      }
      f.m.rotation.y = f.yaw; f.m.userData.tail.rotation.y = Math.sin(f.t * (5 + f.speed * 2.4)) * .45;
    } else {
      const fl = dist < 3.6 && pl.pos.y < 2.5;
      if (f.type === 'crabe') {
        if ((f.wait -= dt) <= 0) { f.wait = rr(.8, 3); f.dir = R() < .5 ? 0 : R() * TAU; }
        if (fl) f.dir = Math.atan2(dx, dz) || 1;
        f.speed = f.dir ? (fl ? 3 : .8) : 0;
        if (f.speed) { const nx = f.pos.x + Math.sin(f.dir) * f.speed * dt, nz = f.pos.z + Math.cos(f.dir) * f.speed * dt; if (heightAt(nx, nz) > -.6 && Math.hypot(nx - f.home.x, nz - f.home.z) < 9) { f.pos.x = nx; f.pos.z = nz; } else f.dir = Math.atan2(f.home.x - f.pos.x, f.home.z - f.pos.z); f.m.rotation.y = f.dir + Math.PI / 2; }
        f.pos.y = heightAt(f.pos.x, f.pos.z) + (f.speed ? Math.abs(Math.sin(f.t * 18)) * .04 : 0);
      } else {
        if (f.hop <= 0 && ((f.wait -= dt) <= 0 || (fl && f.wait < 2))) { f.wait = rr(2.5, 6); f.hop = 1; f.dir = fl ? Math.atan2(dx, dz) + rr(-.5, .5) : R() * TAU; if (Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z) > 6) f.dir = Math.atan2(f.home.x - f.pos.x, f.home.z - f.pos.z); }
        if (f.hop > 0) { f.hop -= dt * 2.6; const nx = f.pos.x + Math.sin(f.dir) * 3.4 * dt, nz = f.pos.z + Math.cos(f.dir) * 3.4 * dt; if (heightAt(nx, nz) > -.3) { f.pos.x = nx; f.pos.z = nz; } f.m.rotation.y = f.dir; }
        f.pos.y = heightAt(f.pos.x, f.pos.z) + Math.sin(clamp(f.hop, 0, 1) * Math.PI) * .7;
      }
    }
  }
  for (const h of harvest) {
    if (!h.alive) { if (h.type !== 'galet' && (h.wait -= dt) <= 0) { h.alive = true; h.m.visible = true; } continue; }
    const d = Math.hypot(h.pos.x - pl.pos.x, h.pos.z - pl.pos.z);
    /* pendant la mission, chaque lotus à cueillir lance une colonne d'étincelles qu'on voit de loin */
    if (h.type === 'lotus' && questNeeds('lotus') && d < 90 && R() < dt * 9) emit(h.pos.x, h.pos.y + .5, h.pos.z, { spread: .5, vy: 2.6, life: 1.7, size: .24, color: 0xffa8dc });
    if (d < 45 && R() < dt * (h.type === 'galet' ? 9 : 1.4)) emit(h.pos.x, h.pos.y + .8, h.pos.z, { spread: 1.1, vy: .5, life: 1.2, size: .14, color: h.type === 'galet' ? 0x9ff4ff : 0xfff2a8 });
  }
}
function updateAmbient(dt, time) {
  for (const d of ducks) { d.a += d.v * dt; d.g.position.set(d.cx + Math.cos(d.a) * d.r, .02 + Math.sin(time * 2 + d.a * 9) * .03, d.cz + Math.sin(d.a) * d.r); d.g.rotation.y = -d.a; if (R() < dt * .7) addRipple(d.g.position.x, d.g.position.z, 1.2); d.g.visible = heightAt(d.g.position.x, d.g.position.z) < -.4; }
  for (const u of gulls) { u.a += u.v * dt; u.g.position.set(u.cx + Math.cos(u.a) * u.r, u.y + Math.sin(u.a * 3) * 1.5, u.cz + Math.sin(u.a) * u.r); u.g.rotation.set(0, -u.a, .25); const f = Math.sin(time * 4 + u.r) * .35; u.g.userData.a.rotation.z = f; u.g.userData.b.rotation.z = -f; }
  for (const b of flutter) {
    b.t += dt; const k = b.dragon ? 1.6 : .5;
    const x = b.x0 + Math.sin(b.t * k) * 3 + Math.sin(b.t * k * 2.3) * 1.2, z = b.z0 + Math.cos(b.t * k * .8) * 3;
    b.g.rotation.y = Math.atan2(x - b.g.position.x, z - b.g.position.z);
    b.g.position.set(x, b.y + Math.sin(b.t * 2.4) * .35, z); b.g.visible = nightness < .5;
    const f = Math.sin(b.t * (b.dragon ? 60 : 16)) * (b.dragon ? .4 : .95); b.g.userData.a.rotation.z = f; b.g.userData.b.rotation.z = -f;
  }
}
