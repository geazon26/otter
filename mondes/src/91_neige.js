/* ===== Outils de décor communs aux trois mondes ===== */
function pc(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  geo.deleteAttribute('uv'); geo.scale(sx, sy, sz);
  if (rx || ry || rz) geo.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)));
  geo.translate(x, y, z); return paint(geo, color);
}
const sph = (r, color, x, y, z, sx, sy, sz, w = 16, h = 12, rx, ry, rz) => pc(new THREE.SphereGeometry(r, w, h), color, x, y, z, sx, sy, sz, rx, ry, rz);
const cyl = (r0, r1, h, color, x, y, z, seg = 14, rx, ry, rz) => pc(new THREE.CylinderGeometry(r0, r1, h, seg), color, x, y, z, 1, 1, 1, rx, ry, rz);
const boxg = (w, h, d, color, x, y, z, rx, ry, rz) => pc(new THREE.BoxGeometry(w, h, d), color, x, y, z, 1, 1, 1, rx, ry, rz);
const feltM = new THREE.MeshLambertMaterial({ vertexColors: true });
const glowM = new THREE.MeshBasicMaterial({ vertexColors: true });
function solidMesh(parts, mat = feltM, cast = true) { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = cast; m.receiveShadow = true; return m; }
function put(parts, x, z, o = {}) {
  const m = solidMesh(parts, o.mat, o.cast ?? true); m.position.set(x, o.y ?? heightAt(x, z), z); m.rotation.y = o.ry || 0; if (o.s) m.scale.setScalar(o.s); scene.add(m);
  if (o.solid) addCollider(x, z, o.solid * (o.s || 1)); return m;
}
/* sème des éléments là où le test est bon */
function sow(n, test, seed, area) {
  const r = rng(seed), out = [], C = area || { x: W.center.x, z: W.center.z, r: W.bounds + 45 };
  for (let i = 0; i < n * 14 && out.length < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * C.r, x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d, h = heightAt(x, z);
    if (test(x, z, h)) out.push({ x, y: h - .1, z, ry: r() * TAU, s: .75 + r() * .7, k: r() });
  }
  return out;
}
const clear = (x, z, list, pad = 0) => list.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r + pad);
function pathDist(x, z, pts) { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(x, z, ...pts[i], ...pts[i + 1])[0]); return d; }
/* petite créature cousue : un groupe qui respire */
function critter(build, { breathe = .035, speed = 2 } = {}) {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body); build(body, group);
  let t = Math.random() * 9;
  return { group, body, setFur() { }, pose(dt, s = {}) { t += dt; body.scale.y = 1 + Math.sin(t * speed) * breathe; body.rotation.z = s.talking ? Math.sin(t * 11) * .05 : 0; body.position.y = s.talking ? Math.abs(Math.sin(t * 9)) * .06 : 0; } };
}
const eyes = (parts, x, y, z, r = .09) => { for (const s of [-1, 1]) parts.push(sph(r, 0x17110c, s * x, y, z), sph(r * .34, 0xffffff, s * x + r * .25, y + r * .35, z + r * .85)); };
const faceSvg = (bg, inner) => `<circle cx="30" cy="30" r="30" fill="${bg}"/>${inner}<circle cx="23" cy="29" r="3" fill="#17110c"/><circle cx="37" cy="29" r="3" fill="#17110c"/>`;
const KOTARO_LOOK = { fur: 0x3d332d, cream: 0xd9c5a2, paw: 0x241c18, scale: 1.1 };

/* ===== Monde 1 : le Pays des Neiges — la source gelée ===== */
{
  const RIV = [[0, -72], [-12, -42], [6, -12], [-6, 24], [10, 60], [-4, 100], [6, 150]];
  const LAKE = { x: -48, z: 8, r: 24 }, SPRING = { x: 55, z: -40, r: 9 }, DEN = { x: 0, z: -100 }, CAVE = { x: -58, z: -58 }, INN = { x: 36, z: 30 };
  const HOLES = [[-52, 2], [-40, 16], [-57, 19], [1, 16]];
  const SLED = [[48, -78], [39, -62], [27, -50], [22, -32], [31, -14], [27, 6], [17, 18], [17, 36]];
  let melted = false, ice = null, bear = null, steamT = 0;
  const flats = [[INN.x, INN.z, 13, 1.2], [DEN.x, DEN.z, 18, 2], [CAVE.x, CAVE.z, 11, 1.6], [28, 37, 6, 1.1]];
  const frozen = (x, z) => Math.min(pathDist(x, z, RIV) - 7, Math.hypot(x - LAKE.x, z - LAKE.z) - LAKE.r - (noise(x * .08, z * .08) - .5) * 7);
  const height = (x, z) => {
    const r = Math.hypot(x, z), s = frozen(x, z), sp = Math.hypot(x - SPRING.x, z - SPRING.z) - SPRING.r;
    let h = 1.1 + (fbm(x * .03, z * .03) - .5) * 4 + 7.5 * Math.exp(-((x - 54) ** 2 + (z + 86) ** 2) / 900);
    h = Math.max(h, .7);
    h += smooth(122, 165, r + (noise(x * .02, z * .02) - .5) * 40) * (14 + fbm(x * .03 + 3, z * .03) * 40);
    for (const [fx, fz, fr, fy] of flats) h = lerp(h, fy, 1 - smooth(fr * .6, fr, Math.hypot(x - fx, z - fz)));
    if (s < 6) h = lerp(.25, h, smooth(0, 6, s));
    if (s < 0) h = Math.max(-5.5, s * .55) - .1;
    if (sp < 3) h = lerp(.3, h, smooth(0, 3, sp));
    if (sp < 0) h = Math.max(-1.6, sp * .6) - .1;
    return h;
  };
  const inHole = (x, z) => HOLES.some(([a, b]) => Math.hypot(x - a, z - b) < 2.7);
  const kid = () => { const o = new Otter({ species: 'beaver', fur: 0x9a6438, cream: 0xeacb98, paw: 0x64432f, scale: .55 }); o.pose(.016, {}); return o; };
  const followers = [];
  const trail = dt => followers.forEach((f, i) => {
    const P = player, tx = f.stay ? f.stay.x : P.pos.x - Math.sin(P.yaw) * (3.6 + i * 1.4), tz = f.stay ? f.stay.z : P.pos.z - Math.cos(P.yaw) * (3.6 + i * 1.4), p = f.o.group.position;
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), sp = Math.min(10, d * 2);
    if (d > 30) p.set(tx, P.pos.y, tz); else if (d > .3) { p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; f.o.group.rotation.y = Math.atan2(dx, dz); }
    p.y = damp(p.y, floorY(p.x, p.z), 12, dt); f.o.pose(dt, { speed: d > .3 ? sp : 0, upright: d < .3 });
  });
  const follow = (o, at) => { o.group.position.set(at.x, floorY(at.x, at.z), at.z); scene.add(o.group); followers.push({ o }); };
  const fir = (snow) => {
    const P = [limb(0, -.3, 0, 0, 1.6, 0, .32, .22, 0x7a5338)];
    for (let i = 0; i < 4; i++) {
      const r = 2.3 - i * .46, y = 1.7 + i * 1.15;
      P.push(pc(new THREE.ConeGeometry(r, 1.7, 9), i % 2 ? 0x3f7561 : 0x366955, 0, y, 0, 1, 1, 1, 0, i * .7, 0));
      for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + i; if (snow || k % 2) P.push(sph(.3, 0xf4f9ff, Math.cos(a) * r * .82, y - .66, Math.sin(a) * r * .82, 1.25, .65, 1.25, 8, 6)); }
      P.push(pc(new THREE.ConeGeometry(r * .5, .72, 9), 0xf4f9ff, 0, y + .55, 0));
    }
    P.push(sph(.3, 0xf4f9ff, 0, 6.1, 0, 1, 1.1, 1, 8, 6));
    return merge(P);
  };
  const bigFir = (x, z) => { BLOCKERS.push({ x, y: heightAt(x, z) + 3, z, r: 2.4 }); return put([fir(true)], x, z, { solid: .5, s: 1.15 }); };
  const snowman = (x, z, ry) => put([sph(1, 0xf6faff, 0, .8, 0), sph(.68, 0xf6faff, 0, 1.98, 0), sph(.48, 0xf6faff, 0, 2.86, 0), pc(new THREE.ConeGeometry(.1, .5, 8), 0xf08a35, 0, 2.86, .66, 1, 1, 1, Math.PI / 2), sph(.07, 0x20160f, -.17, 3.02, .43), sph(.07, 0x20160f, .17, 3.02, .43), pc(new THREE.TorusGeometry(.52, .13, 8, 22), 0xd94f43, 0, 2.48, 0, 1, 1, 1, Math.PI / 2), boxg(.24, .7, .1, 0xd94f43, .3, 2.15, .55, .25), cyl(.34, .34, .45, 0x35506b, 0, 3.47, 0), cyl(.55, .55, .07, 0x35506b, 0, 3.25, 0), sph(.09, 0x35506b, 0, 1.9, .67), sph(.09, 0x35506b, 0, 1.55, .9), limb(-.6, 2.1, 0, -1.55, 2.6, 0, .07, .04, 0x6b4a30), limb(.6, 2.1, 0, 1.5, 2.45, .2, .07, .04, 0x6b4a30)], x, z, { ry, solid: .9 });
  const lantern = (x, z) => {
    put([cyl(.1, .14, 2.3, 0x6b4a30, 0, 1.15, 0), boxg(.9, .1, .1, 0x6b4a30, .3, 2.3, 0)], x, z, { solid: .25 });
    const l = new THREE.Mesh(merge([sph(.3, 0xff8a4a, 0, 0, 0, 1, 1.2, 1), cyl(.17, .17, .09, 0x3a2416, 0, .36, 0), cyl(.17, .17, .09, 0x3a2416, 0, -.36, 0)]), glowM); l.position.set(x + .65, heightAt(x, z) + 1.85, z); scene.add(l);
  };
  const inn = () => {
    const { x, z } = INN, y = heightAt(x, z);
    const P = [boxg(8, 3.4, 6, 0xa9653f, 0, 1.7, 0), boxg(8.2, .35, 6.2, 0x7d4a30, 0, .18, 0)];
    for (let i = -3; i <= 3; i++) P.push(boxg(.12, 3.3, .1, 0x7d4a30, i * 1.3, 1.7, 3.04));
    for (const s of [-1, 1]) {
      P.push(boxg(9.6, .28, 4.4, 0xb9493b, 0, 4.35, s * 1.85, s * .55), boxg(9.7, .34, 3.6, 0xf4f9ff, 0, 4.66, s * 1.6, s * .55));
      for (let i = 0; i < 12; i++) P.push(sph(.24, 0xf4f9ff, -4.4 + i * .8, 3.35, s * 3.75, 1, .8, 1, 8, 6));
      P.push(boxg(.25, 2.2, 3.4, 0xa9653f, s * 4, 3.7, 0));
    }
    P.push(sph(.55, 0xf4f9ff, 0, 5.62, 0, 9, .55, 1), boxg(1.6, 2.4, .16, 0x5c3522, 0, 1.2, 3.06), sph(.1, 0xf4c95a, .5, 1.2, 3.18), boxg(.9, 2.4, .9, 0x8a6a5a, 2.6, 5.4, -1), boxg(1.1, .3, 1.1, 0xf4f9ff, 2.6, 6.7, -1));
    put(P, x, z, { y, solid: 0 }); addCollider(x - 2.6, z, 2.9); addCollider(x + 2.6, z, 2.9);
    const win = new THREE.Mesh(merge([boxg(1.4, 1.2, .12, 0xffcf7a, -2.5, 1.9, 3.08), boxg(1.4, 1.2, .12, 0xffcf7a, 2.5, 1.9, 3.08)]), glowM); win.position.set(x, y, z); scene.add(win);
    put([boxg(1.5, .12, .16, 0x5c3522, -2.5, 1.9, 3.15), boxg(.12, 1.3, .16, 0x5c3522, -2.5, 1.9, 3.15), boxg(1.5, .12, .16, 0x5c3522, 2.5, 1.9, 3.15), boxg(.12, 1.3, .16, 0x5c3522, 2.5, 1.9, 3.15), boxg(3, .5, .2, 0xf2dfb4, 0, 3, 3.15)], x, z, { y });
    lantern(x - 5.4, z + 5); lantern(x + 4, z + 5.2); bunting(x - 6, z + 7, x + 5, z + 7.6, 3);
  };
  const monkey = (hat) => critter(b => {
    const P = [sph(.62, 0xa79d94, 0, .35, 0, 1, 1.05, .9), sph(.55, 0xb3a9a0, 0, 1.18, .05), sph(.34, 0xe0857a, 0, 1.13, .37, 1.05, 1, .7), sph(.13, 0xa79d94, -.56, 1.25, 0), sph(.13, 0xa79d94, .56, 1.25, 0), sph(.05, 0x8a3b35, 0, 1.06, .61, 1.4, .7, 1), limb(-.45, .6, .1, -.3, .1, .6, .16, .13, 0xa79d94), limb(.45, .6, .1, .3, .1, .6, .16, .13, 0xa79d94)];
    eyes(P, .12, 1.21, .57, .05);
    if (hat) P.push(sph(.46, 0xf6faff, 0, 1.62, -.02, 1.1, .45, 1.1), cyl(.05, .05, 1.8, 0x6b4a30, .8, .8, .2), sph(.13, 0x8fd18a, .8, 1.75, .2), sph(.16, 0xf2ece0, 0, .83, .5, 1.3, 1, .6));
    b.add(solidMesh(P));
  });
  const makeBear = () => critter((b, g) => {
    const P = [sph(2.4, 0x7a533b, 0, 1.7, -.6, 1.25, .85, 1.05, 28, 20), sph(1.35, 0x845a40, 0, 1.55, 1.75, 1.05, .95, .95, 24, 18), sph(.62, 0xd9b58c, 0, 1.2, 2.9, 1.15, .85, .9), sph(.24, 0x2a1a12, 0, 1.42, 3.45, 1.3, .9, .8)];
    for (const s of [-1, 1]) P.push(sph(.45, 0x6b4733, s * 1.02, 2.65, 1.5, 1, 1, .55), sph(.27, 0xd9b58c, s * 1.02, 2.65, 1.72, 1, 1, .4), pc(new THREE.TorusGeometry(.2, .045, 6, 14, Math.PI), 0x2a1a12, s * .52, 1.85, 2.93, 1, 1, 1, 0, 0, Math.PI), sph(.7, 0x6b4733, s * 1.9, .55, 1.3, 1, .7, 1.45), sph(.35, 0xd9b58c, s * 1.9, .55, 2.25, 1, .8, .35), sph(.16, 0xf0a7a0, s * .85, 1.35, 2.75, 1.3, .7, .4));
    b.add(solidMesh(P));
  }, { breathe: .06, speed: 1.3 });
  const blanket = () => {
    const P = [], cols = [0xe2574c, 0xf2b63d, 0x4aa3a0, 0xb47fd1, 0x8bbf4a];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const u = (i - 3) / 3.2, v = (j - 2) / 2.6, y = 3.95 - u * u * 1.9 - v * v * .5; P.push(boxg(.95, .14, .92, cols[(i * 3 + j) % 5], u * 3, y, v * 2.3 - .7, v * .45, 0, -u * .75)); }
    return solidMesh(P);
  };
  const buildIce = () => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#cfeaf6'; g.fillRect(0, 0, 256, 256); const r = rng(4);
    for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(255,255,255,${r() * .2})`; g.beginPath(); g.arc(r() * 256, r() * 256, 3 + r() * 22, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4;
    for (let i = 0; i < 26; i++) { let x = r() * 256, y = r() * 256, a = r() * TAU; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { a += (r() - .5) * 1.3; x += Math.cos(a) * 13; y += Math.sin(a) * 13; g.lineTo(x, y); } g.stroke(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const pos = [], uv = [], colr = [], S = 1.1, deep = col(0x8cc4e0), shore = col(0xf2faff), t = new THREE.Color();
    for (let x = -80; x < 45; x += S) for (let z = -80; z < 150; z += S) {
      if (frozen(x + S / 2, z + S / 2) > .7 || inHole(x + S / 2, z + S / 2)) continue;
      for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const px = x + a * S, pz = z + b * S; pos.push(px, .08, pz); uv.push(px * .09, pz * .09); t.copy(shore).lerp(deep, smooth(0, -7, frozen(px, pz))); colr.push(t.r, t.g, t.b); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); geo.computeVertexNormals();
    ice = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: .16, metalness: .05, side: THREE.DoubleSide })); ice.receiveShadow = true; scene.add(ice);
    for (const [x, z] of HOLES) { const P = []; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; P.push(sph(.5, 0xf4f9ff, Math.cos(a) * 3, .12, Math.sin(a) * 3, 1.3, .45, 1.1, 8, 6)); } const m = solidMesh(P, feltM, false); m.position.set(x, 0, z); m.name = 'hole'; scene.add(m); movers.push(() => m.visible = !melted); }
  };
  const melt = () => { melted = true; if (ice) ice.userData.melt = 1; };

  WORLDS.neige = {
    icon: '❄️', name: 'Le Pays des Neiges', short: 'Pays des Neiges', chapter: 'La source gelée',
    blurb: 'La rivière magique s’est arrêtée de couler, et un flocon s’est posé sur ton nez. Avec Aty et Ui, remonte derrière la cascade jusqu’à la montagne blanche.',
    center: { x: 0, z: -15 }, bounds: 112, start: { x: 14, z: 62, yaw: Math.PI }, tod: .4, dirt: 0xf4f9ff, spray: 0xffffff, fog: .0052, waterSound: .1,
    sky: [0x6f9fd8, 0xdcecf6, 0xfff0d8, 2.3, 1.02],
    title: { x: 14, z: 6, y: 3, h: 24, d: 58, a: .35 },
    height,
    color(x, z, h, sl, out, w) {
      const n = noise(x * .08, z * .08);
      if (h < -.15) { out.set(0x8aa9b8).lerp(tc2.set(0x2e5a70), smooth(-.5, -4, h)); w[0] = 0; w[1] = .7; w[2] = 0; w[3] = .2; }
      else {
        out.set(0xe6eef8).lerp(tc2.set(0xcfdcf0), smooth(.35, .75, n));
        out.lerp(tc2.set(0x8d96a8), smooth(.75, 1.35, sl) * .85); out.lerp(tc2.set(0xf6faff), smooth(20, 34, h));
        const path = Math.min(pathDist(x, z, [[14, 62], [28, 38], [12, 18], [2, -30], [0, -80]]), pathDist(x, z, SLED) + 1);
        out.lerp(tc2.set(0xbccadf), (1 - smooth(1.2, 3.2, path + (noise(x * .4, z * .4) - .5) * 1.5)) * .65);
        w[0] = 0; w[1] = .55; w[2] = .1; w[3] = smooth(.75, 1.35, sl) * .8;
      }
      out.multiplyScalar(.95 + noise(x * .5, z * .5) * .08);
    },
    ground: (x, z, h) => !melted && frozen(x, z) < .7 && !inHole(x, z) ? Math.max(h, .08) : h,
    ice: (x, z) => !melted && frozen(x, z) < .5 && !inHole(x, z),
    map: (x, z, h) => h < -.1 ? (frozen(x, z) < .7 ? [168, 212, 236] : [70, 140, 176]) : h > 16 ? [150, 160, 182] : [236, 242, 250],
    mapBg: '#97a2bd',
    places: [['Auberge', 36, 30], ['Lac gelé', -48, 8], ['Source chaude', 55, -40], ['Grotte', -58, -58], ['Tanière', 0, -100], ['Piste de luge', 48, -80]],
    items: {
      omble: { n: 'Omble des glaces', ic: '🐟', food: 20 },
      petit: { n: 'Petit castor', ic: '🦫', food: 0, model: () => { const o = kid(); o.group.userData.kid = o; return o.group; } },
      baie: { n: 'Baie d’hiver', ic: '🫐', food: 6, model: () => { const g = new THREE.Group(); g.add(solidMesh([sph(.22, 0xd8364a, 0, .35, 0), sph(.19, 0xe2475a, .26, .24, .1), sph(.18, 0xc22a44, -.2, .22, .16), sph(.2, 0x5f9a58, 0, .55, -.1, 1.6, .3, 1)])); return g; } },
      mousse: { n: 'Mousse douce', ic: '🌿', food: 0, model: () => { const g = new THREE.Group(); g.add(solidMesh([pompom(0, .3, 0, .42, .28, 0x7fb04a, 2, 0), pompom(.35, .2, .15, .28, .2, 0x97c45c, 2, 0), pompom(-.3, .2, -.1, .25, .2, 0x6c9a3e, 2, 0)])); return g; } },
      miel: { n: 'Pot de miel', ic: '🍯', food: 0, model: () => { const g = new THREE.Group(); g.add(solidMesh([sph(.42, 0xf2a93b, 0, .38, 0, 1, .95, 1), cyl(.26, .26, .2, 0x8a5a32, 0, .82, 0), cyl(.32, .32, .08, 0xf2dfb4, 0, .72, 0)])); return g; } },
      laine: { n: 'Touffe de laine', ic: '🧶', food: 0, model: () => { const g = new THREE.Group(), P = [sph(.36, 0xf3b9c8, 0, .4, 0)]; for (let i = 0; i < 7; i++) P.push(pc(new THREE.TorusGeometry(.36, .035, 5, 20), 0xfbd3dc, 0, .4, 0, 1, 1, 1, i * .9, i * 1.7, i * .4)); g.add(solidMesh(P)); return g; } }
    },
    fish: { omble: { look: { len: 1.2, h: .26, back: 0x35607a, belly: 0xf6c9b0, fin: 0xe4734a, spots: 0xfff0e0, speed: 2.2, flee: 5.4, sense: 6 }, drain: .26, cm: [26, 54] } },
    mound: () => solidMesh([sph(.9, 0xf4f9ff, 0, .1, 0, 1.2, .55, 1.2), sph(.4, 0xf4f9ff, .5, .15, .4, 1, .6, 1), limb(0, .3, 0, .1, 1.1, 0, .04, .03, 0x6b4a30)]),
    pile: () => solidMesh([sph(1.2, 0xfbfdff, 0, .5, 0, 1.1, .85, 1.1), sph(.8, 0xfbfdff, .8, .3, .3), sph(.65, 0xfbfdff, -.8, .3, -.2), cyl(.05, .05, 1.2, 0x6b4a30, 0, 1.7, 0), boxg(.6, .4, .05, 0xe2574c, .32, 2.05, 0)]),
    welcome: ['Oh ! Des visiteurs ! Entrez vite, vous avez les moustaches gelées.', 'Je suis Momiji, je tiens l’auberge. Depuis trois jours, tout gèle : la source, le lac, même ma soupe.', 'On dit que ça vient de la tanière, tout au nord. Mais d’abord, il faut vous apprendre la neige !'],
    build() {
      buildIce(); inn();
      const keep = [[INN.x, INN.z, 14], [DEN.x, DEN.z, 17], [CAVE.x, CAVE.z, 10], [SPRING.x, SPRING.z, 13], [48, -78, 7], [14, 62, 8], [28, 38, 8], [20, 50, 14], [18, 50, 3], [26, 52, 3], [-16, 44, 3], [-30, -20, 4]];
      const ok = (x, z, h) => h > .5 && frozen(x, z) > 3.5 && clear(x, z, keep) && pathDist(x, z, SLED) > 4.5 && pathDist(x, z, [[14, 62], [28, 38], [12, 18], [2, -30], [0, -80]]) > 4;
      const trees = sow(330, ok, 31);
      for (const [snow, list] of [[true, trees.filter(t => t.k < .55)], [false, trees.filter(t => t.k >= .55)]]) scatter(fir(snow), feltM, list, { cast: true, chunk: 70 });
      for (const t of trees) if (Math.hypot(t.x, t.z + 15) < 118) { addCollider(t.x, t.z, .45 * t.s); BLOCKERS.push({ x: t.x, y: t.y + 2.6 * t.s, z: t.z, r: 2.1 * t.s }); }
      const rock = paint(rockGeo(8, 3), 0x8791a6, (c, x, y) => { if (y > .18) c.set(0xf4f9ff); }); rock.deleteAttribute('uv');
      scatter(rock, feltM, sow(70, ok, 55).map(t => ({ ...t, s: .5 + t.k * 1.2 })), { cast: true, chunk: 90 });
      for (let i = 0; i < 6; i++) addFish('omble', LAKE.x, LAKE.z, 14);
      addFish('omble', 0, 14, 5); addFish('omble', 8, 56, 5);
      snowman(27, 47, .2); snowman(-19, -28, 1.2); snowman(40, -4, -1.2);
      /* source chaude */
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = SPRING.x + Math.cos(a) * 10.4, z = SPRING.z + Math.sin(a) * 10.4; if (k % 7 === 3) continue; put([sph(1.1, k % 2 ? 0x8d8a92 : 0x7f7c86, 0, .2, 0, 1.2, .75, 1, 10, 8), sph(.7, 0xf4f9ff, .1, .75, 0, 1.2, .35, 1, 8, 6)], x, z, { ry: a, s: .8 + (k % 3) * .2 }); }
      [[52, -43, 0], [58, -37, 0], [57, -44, 0]].forEach(([x, z], i) => { const m = monkey(); m.group.position.set(x, -.62, z); m.group.rotation.y = i * 2.3 - 1; scene.add(m.group); movers.push(dt => { m.pose(dt); }); });
      /* grotte de cristal */
      for (let k = 0; k < 12; k++) { const a = -.5 + k / 12 * TAU * .8 + 2.6, x = CAVE.x + Math.cos(a) * 9.5, z = CAVE.z + Math.sin(a) * 9.5; put([sph(1.7, 0x6d7390, 0, 1, 0, 1, 1.5 + (k % 3) * .4, 1, 9, 7), sph(1.2, 0xf4f9ff, 0, 3 + (k % 3) * .6, 0, 1.1, .45, 1.1, 8, 6)], x, z, { solid: 1.5 }); const c = new THREE.Mesh(merge([pc(new THREE.OctahedronGeometry(.6), [0x8fe6ff, 0xc9a2ff, 0xffa8dc][k % 3], 0, 1, 0, .6, 1.8, .6, 0, k, .3)]), glowM); c.position.set(CAVE.x + Math.cos(a) * 7.6, heightAt(x, z), CAVE.z + Math.sin(a) * 7.6); scene.add(c); }
      /* tanière */
      for (let k = 0; k <= 12; k++) { const a = Math.PI * .08 - k / 12 * Math.PI * 1.16, x = DEN.x + Math.cos(a) * 11, z = DEN.z + Math.sin(a) * 9; put([sph(2.6, k % 2 ? 0x6f6e80 : 0x7a7788, 0, 1.3, 0, 1, 1.4, 1, 10, 8), sph(1.8, 0xf4f9ff, 0, 4.4, 0, 1.15, .45, 1.15, 10, 8)], x, z, { solid: 2.3 }); }
      put([cyl(5.5, 5.8, .18, 0xc9a86a, 0, .08, 0, 28)], DEN.x, DEN.z, { y: 2, cast: false });
      bear = makeBear(); bear.group.position.set(DEN.x, 2.1, DEN.z - 2); scene.add(bear.group); addCollider(DEN.x, DEN.z - 2.5, 2.8); addCollider(DEN.x, DEN.z + .4, 1.5);
      let sneeze = 0, zzz = 0;
      movers.push(dt => {
        bear.pose(dt); sneeze = Math.max(0, sneeze - dt); bear.body.rotation.x = sneeze > 0 ? Math.sin(sneeze * 22) * .09 : 0;
        if (sneeze > 0) for (let i = 0; i < 6; i++) emit(DEN.x, 3.4, DEN.z + 1.6, { spread: 1, vr: 9, vy: 1, life: 1.2, size: .35, color: 0xdff4ff, alpha: .8 });
        if ((zzz -= dt) <= 0) { zzz = .7; emit(DEN.x + 1.4, 5.2, DEN.z, { spread: .4, vr: .5, vy: 1, life: 2, size: .28, color: 0xbfe0ff }); }
      });
      WORLDS.neige.sneeze = () => { sneeze = 1.2; SFX.bad(); toast('🤧 ATCHOUM ! Le souffle t’a repoussée. Plus doucement !'); };
      /* sapins et ruche des missions */
      for (const [x, z] of [[22, -58], [-24, 30], [-34, -30], [-30, 46]]) bigFir(x, z);
      put([sph(.55, 0xd9a441, 0, 0, 0, 1, 1.25, 1), pc(new THREE.TorusGeometry(.52, .07, 6, 20), 0xb47f28, 0, .15, 0, 1, 1, 1, Math.PI / 2), pc(new THREE.TorusGeometry(.5, .07, 6, 20), 0xb47f28, 0, -.2, 0, 1, 1, 1, Math.PI / 2), sph(.16, 0x3a2416, 0, -.1, .52)], -30, 48.1, { y: heightAt(-30, 46) + 4.6 });
      /* les habitants */
      addNpc('momiji', { name: 'Momiji', role: 'Panda roux, aubergiste', look: { species: 'cat', fur: 0xc4562c, cream: 0xfbf1e2, paw: 0x3a241a, scarf: 0x5b8c5a, iris: 0x7a4a20, scale: 1.05 }, x: 28, z: 38, pitch: 1.1,
        svg: faceSvg('#cfe4d8', '<circle cx="12" cy="17" r="8" fill="#c4562c"/><circle cx="48" cy="17" r="8" fill="#c4562c"/><circle cx="12" cy="17" r="4" fill="#fbf1e2"/><circle cx="48" cy="17" r="4" fill="#fbf1e2"/><ellipse cx="30" cy="33" rx="22" ry="20" fill="#c4562c"/><ellipse cx="18" cy="37" rx="7" ry="6" fill="#fbf1e2"/><ellipse cx="42" cy="37" rx="7" ry="6" fill="#fbf1e2"/><ellipse cx="30" cy="41" rx="10" ry="8" fill="#fbf1e2"/><ellipse cx="30" cy="37" rx="4" ry="3" fill="#2b1a14"/><path d="M25 44q5 4 10 0" stroke="#4a2a28" stroke-width="1.5" fill="none"/><path d="M16 52q14 9 28 0l-2 7q-12 5-24 0z" fill="#5b8c5a"/>'),
        hello: ['Une soupe ? Ah non, pas avant que les poissons soient pêchés.', 'Essuyez vos pattes, les petites loutres.'],
        stories: ['L’hiver, ici, c’est doux d’habitude. On se baigne avec les singes et on fait de la luge.', 'Un jour, un ours a dormi si fort que la neige est tombée du toit. Il s’appelle Bō.'] });
      addNpc('saru', { name: 'Sensei Saru', role: 'Le sage des bains chauds', make: () => monkey(true), x: 43.5, z: -34, top: 2.2, pitch: .7,
        svg: faceSvg('#bfdcee', '<circle cx="30" cy="33" r="21" fill="#b3a9a0"/><ellipse cx="30" cy="34" rx="13" ry="13" fill="#e0857a"/><path d="M13 20q17-17 34 0q-17-6-34 0z" fill="#f6faff"/><path d="M25 41q5 3 10 0" stroke="#8a3b35" stroke-width="2" fill="none"/>'),
        hello: ['Hou hou. L’eau est bonne. Le reste du monde, moins.', 'Qui court trop vite glisse. Qui glisse bien arrive le premier.'],
        stories: ['Bō est le gardien de la source. Quand il dort bien, elle coule. Quand il ne dort pas…', 'Il éternue. Et ses éternuements sont en glace.'] });
      addNpc('kotaro', { name: 'Kotaro', role: 'Frileux, mais fier', look: KOTARO_LOOK, x: 45.5, z: -76, pitch: .85, stories: ['Je ne tremble pas. Je danse sur place.', 'Si tu répètes que je t’ai aidée, je nie.'], hello: ['B-b-brr. J’ai pas froid. Pas du tout.', 'Tiens, les trois inséparables. Vous me suivez ?'] });
      if (G.fin) melt();
    },
    ambient(dt, t) {
      const c = camera.position;
      if (Math.random() < dt * 46) for (let i = 0; i < 2; i++) emit(c.x + rr(-22, 22), c.y + rr(-2, 8), c.z + rr(-22, 22), { vr: 1, vy: -1.1, life: 4.5, size: .085, color: 0xffffff, alpha: .85 });
      if ((steamT -= dt) <= 0) { steamT = .09; emit(SPRING.x + rr(-8, 8), .4, SPRING.z + rr(-8, 8), { vr: .5, vy: .8, life: 3, size: 1.3, color: 0xffffff, alpha: .16 }); if (Math.random() < .4) emit(INN.x + 2.6, heightAt(INN.x, INN.z) + 7.2, INN.z - 1, { spread: .3, vr: .4, vy: 1.1, life: 3.5, size: .8, color: 0xe8e4da, alpha: .28 }); }
      if (ice?.userData.melt > 0) { ice.userData.melt = Math.max(0, ice.userData.melt - dt * .3); ice.material.transparent = true; ice.material.opacity = ice.userData.melt; }
      else if (ice && melted) ice.visible = false;
      trail(dt);
    },
    onCollect(k, it) { if (k === 'petit') { const o = it.m.userData.kid; follow(o, it); SFX.peep(); toast('🦫 « Maman nous cherche ? » Le petit te suit !'); } },
    quests: [
      { g: 'momiji', t: 'Les premiers flocons', type: 'slide', piles: [[18, 50], [27, 53], [-16, 44]], how: 'Glisse sur le ventre (bouton Glisser) à travers les 3 tas de neige à drapeau',
        intro: ['La neige, ça ne se marche pas : ça se glisse !', 'J’ai planté trois drapeaux dans des tas de poudreuse. Fonce dedans sur le ventre.'], done: ['Pouf, pouf, pouf ! Vous avez ça dans le sang.'] },
      { g: 'momiji', t: 'La soupe qui réchauffe', need: { omble: 3 }, hint: 'Saute dans un trou du lac gelé et nage sous la glace.',
        intro: ['Il me faut trois ombles des glaces pour la soupe.', 'Le lac est gelé, à l’ouest. Plongez par un trou… et n’oubliez pas par où vous êtes entrées !'], done: ['Trois beaux ombles. La soupe sera prête quand vous reviendrez… enfin, quand le feu reprendra.', 'Au fait, un grognon tout noir vous attend en haut de la piste de luge.'] },
      { g: 'kotaro', t: 'La grande luge', type: 'race', rings: SLED, rival: { name: 'Kotaro', look: KOTARO_LOOK, speed: 8.6 }, how: 'Fais la course sur le ventre !',
        intro: ['Vous ? En Pays des Neiges ? Pfff. Je parie que vous ne savez même pas glisser.', 'Premier arrivé en bas. Si je gagne, je garde la place près du feu.'], done: ['…J’avais une crampe. Et de la neige dans l’œil.', 'Bon. J’ai vu deux petits castors pleurnicher vers le nord. Demandez à la dame de l’auberge.'] },
      { g: 'momiji', t: 'Les petits de Mère Castor', need: { petit: 2 }, hint: 'L’un est sous la neige (Aty creuse), l’autre dans un sapin (Ui grimpe).',
        setup() { followers.splice(0).forEach(f => f.o.group.removeFromParent()); clearItems('petit'); const have = G.bag.petit || 0; for (let i = 0; i < have; i++) follow(kid(), player.pos);
          [[-30, -20, undefined, 'aty'], [22, -56.4, 'top', 'ui']].slice(have).forEach(([x, z, y, by]) => addItem('petit', x, z, { by, y: y ? heightAt(22, -58) + 4.2 : undefined })); },
        cleanup() { followers.splice(0).forEach(f => f.o.group.removeFromParent()); },
        intro: ['Deux petits castors ? Ceux de votre voisine de l’étang, qui demande toujours où ils sont !', 'Ils ont dû suivre les flocons. Retrouvez-les : Aty a le meilleur flair, et Ui grimpe comme personne.'], done: ['Les voilà bien au chaud. Mère Castor va pouvoir respirer.', 'Allez voir Sensei Saru aux bains chauds, à l’est. Il sait tout sur Bō.'] },
      { g: 'saru', t: 'La grotte qui chante', type: 'simon', rounds: [3, 4, 5], how: 'Écoute les cristaux puis touche-les dans le même ordre',
        stones: { at: [CAVE.x, CAVE.z], r: 4.6, n: 5, colors: [0x8fe6ff, 0xc9a2ff, 0xffa8dc, 0xffd97a, 0x9bf0b0], notes: [392, 440, 523, 587, 659], make: c => solidMesh([pc(new THREE.OctahedronGeometry(.7), c, 0, 1.3, 0, .75, 1.7, .75), sph(.6, 0x6d7390, 0, .15, 0, 1.2, .5, 1.2)], glowM, false) },
        intro: ['Hou. Pour endormir un ours, il faut une berceuse. Je l’ai oubliée.', 'Mais la grotte de cristal, au nord-ouest, s’en souvient. Écoutez-la.'], done: ['Hou hou ! C’est ça, la berceuse ! Gardez-la bien au chaud dans vos oreilles.'] },
      { g: 'saru', t: 'Le goûter des singes', need: { baie: 4 }, hint: 'Deux au sol, deux en haut des sapins (Ui).',
        setup() { clearItems('baie'); const have = G.bag.baie || 0; [[8, -34], [-14, 4], [-24, 31.6, 'ui'], [-34, -28.4, 'ui']].slice(have).forEach(([x, z, by]) => addItem('baie', x, z, by ? { by, y: heightAt(x, z - 1.6) + 4 } : {})); },
        intro: ['Un secret, ça se raconte le ventre plein.', 'Quatre baies d’hiver, et je vous dis pourquoi Bō ne dort plus.'], done: ['Miam. Voici le secret : son nid est tout plat. Un ours sur la pierre, ça ne dort pas.'] },
      { g: 'saru', t: 'Un lit douillet', need: { mousse: 2, miel: 1, laine: 2 }, hint: 'Mousse sous la neige (Aty), miel dans la ruche (Ui), laine près des rochers.',
        setup() { clearItems('mousse'); clearItems('miel'); clearItems('laine');
          [[-38, -38], [44, 8]].slice(G.bag.mousse || 0).forEach(([x, z]) => addItem('mousse', x, z, { by: 'aty' }));
          if (!G.bag.miel) addItem('miel', -30, 47.6, { by: 'ui', y: heightAt(-30, 46) + 3.4 });
          [[-20, -26], [38, -6]].slice(G.bag.laine || 0).forEach(([x, z]) => addItem('laine', x, z)); },
        intro: ['Il lui faut de la mousse, pour le dos. De la laine, pour les pieds. Et une cuillère de miel, pour les rêves.'], done: ['Parfait. Ça fait un beau baluchon. Momiji vous montrera le chemin de la tanière.'] },
      { g: 'momiji', t: 'Chut !', type: 'sneak', zone: { x: DEN.x, z: DEN.z + 8, r: 17 }, at: { x: DEN.x, z: DEN.z + 3.6, r: 3.4 }, noise: () => WORLDS.neige.sneeze(), how: 'Approche l’ours sans courir ni glisser : pousse à peine le joystick',
        intro: ['La tanière est tout au nord, en remontant la rivière gelée.', 'Attention : pas de course, pas de glissade, pas de bond. Il a le sommeil très fragile.'], done: ['Le lit est glissé sous son dos. Il ne manque que la berceuse…'] },
      { g: 'momiji', t: 'La berceuse', type: 'finale', at: { x: DEN.x, z: DEN.z + 5, r: 7 }, label: '🎵 Chanter la berceuse', how: 'Chante la berceuse à l’ours, avec Aty et Ui' }
    ],
    finale: {
      title: 'La source coule à nouveau', end: 'Bō dort, les petits castors rentrent chez leur maman, et la rivière magique brille de plus belle.',
      spin: 0, dist: 11, high: 4.6, look: 1.6, seat: 4.6,
      lines: [[null, 'Dans la tanière, Aty étale la mousse et Ui pose le miel.'], ['Aty', 'À trois. Tout doucement.'], ['Ui', '« Dors, gros nuage, dors, la rivière veille sur toi… »'], [null, 'L’ours bâille. Un dernier éternuement… tout petit.'], ['Bō', 'Mmmh… merci, les petites loutres… zzz…'], [null, 'La glace craque, puis chante. La source se remet à couler !'], ['Kotaro', 'Je ne pleure pas. C’est le froid. Et… merci pour l’écharpe.'], [null, 'Loin en bas, la rivière magique brille à nouveau.']],
      start(c) { const b = blanket(); b.position.copy(bear.group.position); scene.add(b); c.props = [b]; G.todGoal = .73; },
      onLine(i, c) {
        if (i === 2) [523, 440, 392, 440, 523, 659].forEach((f, k) => setTimeout(() => SFX.note(f), k * 420));
        if (i === 5) { melt(); SFX.win(); }
        if (i === 6) { NPCS.kotaro.hidden = true; const k = new Otter({ ...KOTARO_LOOK, scarf: 0xb8232f }); k.group.position.set(DEN.x + 5.2, 2.1, DEN.z + 4); k.group.rotation.y = -.6; scene.add(k.group); c.kotaro = k; c.props.push(k.group); }
      },
      update(dt, c) {
        c.kotaro?.pose(dt, { upright: true });
        if (Math.random() < dt * 8) emit(c.focus.x, c.focus.y + 3, c.focus.z - 4, { spread: 7, vy: .9, life: 2.5, size: .16, color: pick([0xffd479, 0x9ff0ff, 0xc9a2ff]) });
      },
      stop(c) { NPCS.kotaro.hidden = false; c.kotaro?.group.removeFromParent(); toast('❄️ La neige reste douce. Tu peux explorer autant que tu veux.'); }
    }
  };
}
