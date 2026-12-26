/* ===== Monde 3 : les îles dans le ciel — l'étoile tombée ===== */
{
  /* [x, z, rayon, hauteur] */
  const HUB = [0, 0, 25, 1.2, 0xf2a3c8, 0xe88ab8], MILL = [56, -20, 14, 1.2, 0xb9a4f0, 0x9f8ae0], MEAD = [-58, -16, 17, 1.2, 0x8fe3cf, 0x6fd0c4], OBS = [8, -70, 15, 10, 0x8fc4f5, 0x77a8ea], STA = [-36, -84, 8.5, 6, 0xffd98a, 0xf5be72], STB = [46, -76, 8.5, 8, 0xffb0a0, 0xf29494], TOP = [0, -122, 15, 18, 0xb9b0d4, 0x9a93c0];
  const ISL = [HUB, MILL, MEAD, OBS, STA, STB, TOP];
  const POND = [-11, 6, 7.5];
  const RACE = [[8, -60, 11.6], [7, -51, 10.6], [5, -42, 8.6], [3, -33, 6.4], [1, -24, 4], [-4, -14, 2.6], [-12, -8, 2.4]];
  const PEN = { x: -62, z: -20, r: 5.5 };
  /* courants d'air : [départ x, z, arrivée x, z] */
  const WINDS = [[20, -8, 48, -17], [46, -13, 17, -3], [-20, -8, -46, -14], [-45, -9, -17, -1], [4, -19, 8, -62], [13, -62, 7, -17], [-2, -77, -34, -81], [-31, -82, 1, -73], [19, -74, 43, -76], [42, -73, 15, -69], [8, -80, 2, -113], [-6, -116, 4, -76]];
  const inPond = (x, z) => Math.hypot(x - POND[0], z - POND[1]) < POND[2] + 1.6;
  const height = (x, z) => {
    let h = -60;
    for (const [cx, cz, r, top] of ISL) {
      const d = Math.hypot(x - cx, z - cz) + (noise(x * .13, z * .13) - .5) * 2.6;
      if (d < r + 1) h = Math.max(h, top + (fbm(x * .07, z * .07) - .5) * .5 - smooth(r - 2.2, r + 1, d) * .9);
    }
    const dp = Math.hypot(x - POND[0], z - POND[1]);
    if (h > -10 && inPond(x, z)) h = lerp(-2, h, smooth(POND[2] - 2, POND[2] + 1.6, dp));
    return h;
  };
  const star = (r, color, depth = .3) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, d = i % 2 ? r * .5 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: r * .14, bevelSize: r * .1, bevelSegments: 3 }); g.translate(0, 0, -depth / 2); return pc(g.toNonIndexed(), color);
  };
  const starCritter = () => critter(b => {
    b.add(new THREE.Mesh(merge([star(.85, 0xffe58a)]), glowM));
    const P = []; eyes(P, .2, .08, .34, .09);
    for (const s of [-1, 1]) P.push(sph(.1, 0xff9a9a, s * .36, -.13, .33, 1.3, .7, .4));
    P.push(pc(new THREE.TorusGeometry(.11, .025, 6, 14, Math.PI), 0x8a4a2a, 0, -.12, .37, 1, 1, 1, 0, 0, Math.PI));
    b.add(solidMesh(P, feltM, false));
  }, { breathe: .05, speed: 2.6 });
  const owl = () => critter(b => {
    const P = [sph(.8, 0x8a6248, 0, .9, 0, 1, 1.2, .9), sph(.55, 0xe8cfa6, 0, .75, .42, 1, 1.2, .6), sph(.62, 0x8a6248, 0, 1.95, 0, 1.1, .95, .95), pc(new THREE.ConeGeometry(.14, .3, 8), 0xf2a93b, 0, 1.82, .66, 1, 1, 1, Math.PI * .6)];
    for (const s of [-1, 1]) P.push(sph(.3, 0xf6e6c4, s * .27, 2.02, .44, 1, 1, .5), sph(.17, 0xf2a93b, s * .27, 2.02, .58, 1, 1, .5), sph(.1, 0x17110c, s * .27, 2.02, .67), sph(.03, 0xffffff, s * .3, 2.07, .76), pc(new THREE.ConeGeometry(.16, .5, 8), 0x6f4c36, s * .48, 2.55, 0, 1, 1, .6, 0, 0, -s * .5), sph(.42, 0x6f4c36, s * .72, .95, -.05, .45, 1.35, .9), sph(.14, 0xf2a93b, s * .28, .08, .35, 1, .5, 1.6));
    for (let i = 0; i < 9; i++) P.push(sph(.07, 0x8a6248, -.24 + (i % 3) * .24, .5 + Math.floor(i / 3) * .28, .74, 1.4, .7, .4, 8, 6));
    P.push(pc(new THREE.ConeGeometry(.45, .75, 16), 0x3d4f9a, 0, 2.82, 0), star(.13, 0xffe58a, .05).translate(0, 2.75, .34), pc(new THREE.TorusGeometry(.43, .06, 6, 20), 0x5668b8, 0, 2.48, 0, 1, 1, 1, Math.PI / 2));
    b.add(solidMesh(P));
  }, { breathe: .03, speed: 1.6 });
  const rabbit = () => critter(b => {
    const P = [sph(.62, 0xf4e8da, 0, .65, 0, 1, 1.05, .95), sph(.48, 0xf9f0e6, 0, 1.55, .08), sph(.07, 0xe8808a, 0, 1.5, .55, 1.3, .8, .8), pc(new THREE.TorusGeometry(.4, .1, 8, 22), 0x6fb3d9, 0, 1.16, .03, 1, 1, 1, Math.PI / 2), boxg(.18, .5, .08, 0x6fb3d9, .22, .9, .55, .2), sph(.2, 0xffffff, 0, .45, -.62)];
    for (const s of [-1, 1]) P.push(sph(.16, 0xf4e8da, s * .2, 2.3, -.02, .85, 3, .6), sph(.1, 0xf5b8c0, s * .2, 2.32, .07, .75, 3, .35), sph(.26, 0xf4e8da, s * .3, .08, .3, 1, .5, 1.6), sph(.11, 0xf5b8c0, s * .26, 1.46, .46, 1.2, .7, .4));
    eyes(P, .18, 1.66, .5, .07);
    P.push(cyl(.05, .05, 2.2, 0x8a6246, .75, 1.1, .2), pc(new THREE.TorusGeometry(.2, .05, 6, 14, Math.PI * 1.4), 0x8a6246, .6, 2.2, .2));
    b.add(solidMesh(P));
  });
  const sheep = () => {
    const g = new THREE.Group(), P = [];
    for (const [x, y, z, r] of [[0, .85, 0, .62], [.35, .8, .3, .4], [-.35, .8, .3, .4], [.35, .82, -.35, .42], [-.35, .82, -.35, .42], [0, 1.2, -.1, .42], [0, .8, -.6, .34]]) P.push(sph(r, 0xfdfbff, x, y, z, 1, .92, 1, 14, 10));
    P.push(sph(.32, 0x6a5a78, 0, 1.05, .72, .9, 1, .9), sph(.2, 0xfdfbff, 0, 1.36, .68, 1.3, .8, 1));
    for (const s of [-1, 1]) { P.push(sph(.1, 0x6a5a78, s * .34, 1.1, .68, 1.7, .6, .8), cyl(.08, .08, .5, 0x6a5a78, s * .28, .22, .28), cyl(.08, .08, .5, 0x6a5a78, s * .28, .22, -.32)); }
    eyes(P, .12, 1.1, .99, .055);
    g.add(solidMesh(P)); return g;
  };
  const cloud = (r = 1) => merge([sph(1.1, 0xffffff, 0, 0, 0, 1.3, .7, 1.1), sph(.8, 0xf6f8ff, 1.1, -.05, .3, 1.1, .7, 1), sph(.85, 0xfdfdff, -1.1, -.02, -.2, 1.1, .7, 1), sph(.7, 0xffffff, .2, .3, -.6), sph(.65, 0xeef2ff, -.3, -.1, .85, 1.2, .65, 1)].map(g => g.scale(r, r, r)));
  const windTex = () => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineCap = 'round'; const r = rng(5);
    for (let i = 0; i < 16; i++) { const x = r() * 128, y = r() * 256; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 14, y - 14, x + 24, y - 30, x + 30, y - 52); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  /* champignons géants à pois */
  const roundTree = (x, z, color, s = 1) => {
    const P = [limb(0, -.3, 0, .15, 3, 0, .55, .36, 0xfff1dc, 12), pc(new THREE.SphereGeometry(2.1, 24, 10, 0, TAU, 0, Math.PI * .5), color, .15, 2.85, 0, 1, .82, 1), cyl(2.08, .5, .35, 0xffe6c8, .15, 2.72, 0, 24)];
    for (let i = 0; i < 11; i++) { const a = i * 2.4, b = .35 + (i % 4) * .26; P.push(sph(.24 + (i % 3) * .06, 0xffffff, .15 + Math.cos(a) * Math.sin(b) * 2.08, 2.85 + Math.cos(b) * 1.72, Math.sin(a) * Math.sin(b) * 2.08, 1, .5, 1, 8, 6)); }
    put(P, x, z, { solid: .6, s }); BLOCKERS.push({ x, y: heightAt(x, z) + 3.5 * s, z, r: 2.2 * s });
  };
  const crystalTree = (x, z) => {
    put([limb(0, -.3, 0, .1, 2.2, 0, .34, .2, 0x7a6a9a), limb(.1, 2.2, 0, -.5, 3.4, .2, .2, .1, 0x7a6a9a), limb(.1, 2, 0, .9, 3.1, -.2, .17, .09, 0x7a6a9a)], x, z, { solid: .45 });
    const c = new THREE.Mesh(merge([pc(new THREE.OctahedronGeometry(.45), 0x9ee8ff, -.5, 3.7, .2, .7, 1.5, .7), pc(new THREE.OctahedronGeometry(.36), 0xffb8e8, .95, 3.35, -.2, .7, 1.5, .7), pc(new THREE.OctahedronGeometry(.3), 0xfff2a8, 0, 2.9, .4, .7, 1.5, .7)]), glowM); c.position.set(x, heightAt(x, z), z); scene.add(c);
  };
  const windmill = (x, z) => {
    const y = heightAt(x, z);
    put([cyl(1.5, 2.1, 6, 0xf2e2c4, 0, 3, 0, 18), pc(new THREE.ConeGeometry(2.1, 2.2, 18), 0xd0574a, 0, 7.1, 0), boxg(1, 1.7, .2, 0x7a543c, 0, .85, 1.98, -.06), cyl(.45, .45, .15, 0x7fc4e0, 0, 4, 1.72, 18, Math.PI / 2)], x, z, { solid: 2.2 });
    const blades = new THREE.Group(), P = [sph(.35, 0x7a543c, 0, 0, .1)];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; P.push(boxg(.14, 4.2, .1, 0x7a543c, -Math.sin(a) * 2.1, Math.cos(a) * 2.1, 0, 0, 0, a), boxg(1, 3.1, .06, [0xf2b63d, 0x4aa3a0, 0xe2574c, 0xb47fd1][i], -Math.sin(a) * 2.5 + Math.cos(a) * .55, Math.cos(a) * 2.5 + Math.sin(a) * .55, 0, 0, 0, a)); }
    blades.add(solidMesh(P)); blades.position.set(x, y + 5.6, z + 2.1); scene.add(blades);
    movers.push(dt => { blades.rotation.z += dt * (G.qi > 2 ? 1.1 : .06); });
    BLOCKERS.push({ x, y: y + 5, z, r: 2.6 });
  };
  /* la constellation : trois loutres dans le ciel */
  const constellation = () => {
    const shape = [[-2.4, .2], [-1.4, .5], [0, .55], [1.3, .9], [1.9, 1.7], [2.6, 1.6], [2.4, 1], [1.5, -.2], [.8, -.9], [-.8, -.8], [-1.5, -.1]];
    const g = new THREE.Group(), P = [], line = [];
    for (const [ox, oy, s, flip] of [[-7.5, 0, 1, 1], [0, 3.6, 1.25, 1], [7.5, -.4, 1, -1]]) {
      shape.forEach(([x, y], i) => { const [nx, ny] = shape[(i + 1) % shape.length]; P.push(star(.26 * s, i % 3 ? 0xfff6c0 : 0xbfe8ff, .08).translate(ox + x * s * flip, oy + y * s, 0)); line.push(ox + x * s * flip, oy + y * s, 0, ox + nx * s * flip, oy + ny * s, 0); });
      P.push(star(.2 * s, 0xffffff, .08).translate(ox + 2.1 * s * flip, oy + 1.4 * s, 0));
    }
    const m = new THREE.Mesh(merge(P), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0 }));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
    const l = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xbfd8ff, fog: false, transparent: true, opacity: 0 }));
    g.add(m, l); g.userData.fade = k => { m.material.opacity = k; l.material.opacity = k * .7; }; return g;
  };
  const tsukiSpot = () => G.qi >= 7 ? [0, -127, 18] : [5, 4, 1.2];
  let sky3 = null;

  WORLDS.ciel = {
    icon: '☁️', name: 'Les Îles du Ciel', short: 'Îles du Ciel', chapter: 'L’étoile tombée',
    blurb: 'Une toute petite étoile est tombée dans la rivière. Avec Aty et Ui, monte sur le plus gros nuage et ramène-la chez elle.',
    center: { x: 0, z: -55 }, bounds: 108, start: { x: 2, z: 15, yaw: Math.PI }, tod: .63, dirt: 0xc8a878, spray: 0xffffff, fog: .0038, waterSound: .1,
    voidY: -20, fall: -14, jump: 8, sky: [0x5a7ed8, 0xffd9d0, 0xffe0c0, 2.5, 1.05],
    title: { x: 0, z: -40, y: 6, h: 30, d: 84, a: .5 },
    height,
    ground: (x, z, h) => h < -.62 && !inPond(x, z) ? -60 : h,
    color(x, z, h, sl, out, w) {
      const n = noise(x * .09, z * .09), top = x * x + (z + 122) ** 2 < 260;
      if (h < -.2 && inPond(x, z)) { out.set(0x9fc4b0).lerp(tc2.set(0x3f7f8a), smooth(-.4, -1.8, h)); w[0] = 0; w[1] = .7; w[2] = .2; w[3] = 0; }
      else {
        let I = HUB, bd = 1e9; for (const i of ISL) { const d = Math.hypot(x - i[0], z - i[1]) - i[2]; if (d < bd) { bd = d; I = i; } }
        out.set(I[4]).lerp(tc2.set(I[5]), smooth(.3, .7, n)); w[0] = .9; w[1] = .1; w[2] = 0; w[3] = 0;
        if (top) { out.set(0xb9b0d4).lerp(tc2.set(0x9a93c0), n); w[0] = 0; w[3] = .7; w[1] = .3; }
        out.lerp(tc2.set(0xa8905e), smooth(.9, 1.6, sl) * .7);
              }
      out.multiplyScalar(.95 + noise(x * .5, z * .5) * .1);
    },
    map: (x, z, h) => h < -20 ? [196, 214, 244] : h < -.5 ? [84, 156, 176] : h > 14 ? [162, 150, 196] : h > 7 ? [104, 168, 92] : [140, 194, 104],
    mapBg: '#c4d6f4',
    places: [['Mare', -10, 6], ['Moulin', 56, -20], ['Prés', -58, -16], ['Observatoire', 8, -70], ['Îlot', -36, -84], ['Îlot', 46, -76], ['Sommet', 0, -122]],
    items: {
      voile: { n: 'Voile de moulin', ic: '🪁', food: 0, model: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(merge([pc(new THREE.OctahedronGeometry(.6), 0xf2b63d, 0, .3, 0, 1, 1.4, .12), pc(new THREE.OctahedronGeometry(.3), 0xe2574c, 0, .3, .06, 1, 1.4, .12)]), glowM)); return g; } },
      volant: { n: 'Poisson volant', ic: '🐟', food: 20 },
      poussiere: { n: 'Poussière d’étoile', ic: '🌟', food: 0, model: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(merge([star(.32, 0xfff2a8, .1).translate(0, .45, 0), star(.18, 0xbfe8ff, .08).translate(.35, .2, .1), star(.15, 0xffc8e8, .08).translate(-.3, .25, .15)]), glowM)); return g; } }
    },
    fish: { volant: { look: { len: 1.05, h: .22, back: 0x4a78c8, belly: 0xeef6ff, fin: 0x9fe0ff, spots: 0xffffff, speed: 2.6, flee: 5.6, sense: 6 }, drain: .24, cm: [18, 36] } },
    mound: () => solidMesh([sph(.9, 0xd8c8f0, 0, .06, 0, 1.2, .45, 1.2), sph(.4, 0xe8dcfa, .5, .12, .4, 1, .6, 1), sph(.14, 0xfff2a8, -.2, .42, .1)]),
    pile: () => solidMesh([sph(1.2, 0xffffff, 0, .4, 0, 1.2, .7, 1.2)]),
    welcome: ['Bonjour… enfin, bonne nuit. Je m’appelle Tsuki. J’habitais là-haut.', 'Je me suis penchée pour regarder la rivière, et plouf. Il faut que je rentre avant que la lune me cherche.', 'La Chouette saura quoi faire. Elle vit à l’observatoire. D’abord, allons voir le moulin !'],
    build() {
      /* le ciel n'a pas de collines, et l'eau n'existe que dans la mare */
      const water = fxScene.children.find(o => o.isMesh && o.renderOrder === 1);
      const disc = new THREE.RingGeometry(.05, POND[2] + 1.2, 48, 10); disc.rotateX(-Math.PI / 2); disc.translate(POND[0], 0, POND[1]); water.geometry.dispose(); water.geometry = disc; water.frustumCulled = false;
      /* on découpe le sol : seules les îles restent */
      for (const m of scene.children.filter(o => o.isMesh && o.geometry.attributes.splat)) {
        const g = m.geometry, p = g.attributes.position, idx = g.index ? Array.from(g.index.array) : [...Array(p.count).keys()], keep = [];
        for (let i = 0; i < idx.length; i += 3) if (p.getY(idx[i]) > -10 && p.getY(idx[i + 1]) > -10 && p.getY(idx[i + 2]) > -10) keep.push(idx[i], idx[i + 1], idx[i + 2]);
        g.setIndex(keep); g.computeBoundingSphere();
      }
      /* le dessous rocheux des îles et la lisière d'herbe */
      for (const [x, z, r, top, c0, c1] of ISL) {
        const H = r * 1.25, c = new THREE.ConeGeometry(r + .2, H, 28, 7), p = c.attributes.position;
        for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > H / 2 - .1 ? 1 : 1 + (noise(p.getX(i) * .25 + x, y * .35 + p.getZ(i) * .25) - .5) * .5; p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); }
        c.computeVertexNormals(); c.rotateX(Math.PI); c.translate(x, top - 1 - H / 2, z); c.deleteAttribute('uv');
        const under = paint(c, 0x9a7a62, (k, px, py) => { k.lerp(col(0x6a5478), smooth(top - 2, top - H, py)); k.multiplyScalar(.85 + noise(px * .5, py * 1.4) * .35); });
        const edge = [under];
        for (let i = 0; i < r * 4.2; i++) { const a = i / (r * 4.2) * TAU; edge.push(sph(.85, i % 3 ? c1 : c0, x + Math.cos(a) * (r - .15), top - 1.15 + (i % 2) * .12, z + Math.sin(a) * (r - .15), 1, .65, 1, 8, 6)); }
        const m = solidMesh(edge, feltM, false); scene.add(m);
        /* quelques cristaux sous l'île */
        const cr3 = []; for (let i = 0; i < 4; i++) { const a = i * 1.7 + x; cr3.push(pc(new THREE.OctahedronGeometry(r * .09), [0x9ee8ff, 0xffb8e8, 0xfff2a8, 0xc9a2ff][i], x + Math.cos(a) * r * .55, top - r * .62, z + Math.sin(a) * r * .55, .7, 2, .7)); }
        scene.add(new THREE.Mesh(merge(cr3), glowM));
      }
      /* la mer de nuages */
      const rc = rng(12), puffs = [];
      for (let i = 0; i < 150; i++) puffs.push({ x: rc() * 460 - 230, y: -30 - rc() * 8, z: rc() * 400 - 250, ry: rc() * TAU, s: 4 + rc() * 8 });
      scatter(cloud(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x8a86b0 }), puffs, { receive: false, chunk: 150 });
      /* les courants d'air */
      const tex = windTex(), wm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide });
      for (const [x, z, tx, tz] of WINDS) {
        const y = heightAt(x, z), m = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.2, 6, 20, 1, true), wm); m.position.set(x, y + 3, z); fxScene.add(m);
        put([pc(new THREE.TorusGeometry(1.5, .22, 8, 28), 0xf2dfb4, 0, .12, 0, 1, 1, 1, Math.PI / 2), ...[0, 1, 2, 3, 4, 5].map(i => sph(.2, [0x7fd6e8, 0xffffff][i % 2], Math.cos(i) * 1.5, .28, Math.sin(i) * 1.5, 1, .7, 1, 8, 6))], x, z, { cast: false });
        pads.push({ kind: 'wind', x, y, z, r: 3, to: { x: tx, z: tz }, m });
      }
      movers.push(dt => { tex.offset.y -= dt * .9; tex.offset.x += dt * .15; });
      /* les nuages rebondissants */
      const bm = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x565a78 });
      for (const [x, z] of [[47, -26], [62, -28], [63, -14], [-8, -10], [14, -74]]) {
        const y = heightAt(x, z) + .5, m = new THREE.Mesh(cloud(.95), bm); m.position.set(x, y, z); scene.add(m);
        pads.push({ kind: 'bounce', x, y, z, r: 2.1, v: 15, m });
      }
      /* le décor des îles */
      windmill(56, -23);
      for (const [x, z, c, s] of [[-19, -9, 0xd9417a, 1.2], [15, 12, 0x6a55d8, 1.35], [-4, 20, 0xf08a3c, .85], [20, -2, 0x2fa8b8, 1], [-70, -10, 0xd9417a, 1.2], [-50, -30, 0xf2b63d, 1], [-64, -2, 0x6a55d8, 1.3], [63, -10, 0x2fa8b8, 1.1], [-4, -62, 0xd9417a, 1], [19, -66, 0xf08a3c, 1.15]]) roundTree(x, z, c, s);
      crystalTree(-52, -5); crystalTree(52, -11);
      bunting(-12, 19, 12, 19, 3);
      /* le parc aux moutons */
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; if (i === 2 || i === 3) continue; put([cyl(.12, .14, 1, 0xf2dfb4, 0, .5, 0, 8), boxg(2, .14, .1, 0xf2dfb4, 0, .72, 0)], PEN.x + Math.sin(a) * (PEN.r + .4), PEN.z + Math.cos(a) * (PEN.r + .4), { ry: a, solid: .2 }); }
      /* l'observatoire et sa lunette */
      put([cyl(2.4, 2.7, 3, 0xf2e2c4, 0, 1.5, 0, 20), pc(new THREE.SphereGeometry(2.5, 24, 12, 0, TAU, 0, Math.PI / 2), 0x4a5ca8, 0, 3, 0), cyl(.35, .5, 3, 0xf2b63d, 0, 4.6, 1.2, 14, .9), boxg(.9, 1.5, .2, 0x7a543c, 0, .75, 2.6), pc(new THREE.TorusGeometry(2.45, .14, 8, 36), 0xf2dfb4, 0, 3, 0, 1, 1, 1, Math.PI / 2)], -1, -76, { solid: 2.6 });
      BLOCKERS.push({ x: -1, y: 13.5, z: -76, r: 2.8 });
      /* l'arc-en-ciel */
      [0xff8f8f, 0xffc978, 0xfff29a, 0xa8e8a0, 0x9fd4ff, 0xc8b0ff].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(46 - i * 1.1, .55, 6, 80, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .42, depthWrite: false })); m.position.set(12, -12, -150); fxScene.add(m); });
      /* le sommet : un cercle de pierres levées */
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .35; if (Math.cos(a) > .8) continue; const x = TOP[0] + Math.sin(a) * 11.5, z = TOP[1] + Math.cos(a) * 11.5; put([sph(.8, 0x8f86b4, 0, 1.2, 0, .9, 2.1, .7, 10, 8)], x, z, { ry: a, solid: .8 }); const s = new THREE.Mesh(merge([star(.34, 0xfff2a8, .08)]), glowM); s.position.set(x, heightAt(x, z) + 3.4, z); s.rotation.y = a + Math.PI; scene.add(s); }
      for (let i = 0; i < 5; i++) addFish('volant', POND[0], POND[1], 5.5);
      /* les habitants */
      const [tx, tz] = tsukiSpot();
      addNpc('tsuki', { name: 'Tsuki', role: 'La petite étoile', make: starCritter, x: tx, z: tz, keepY: true, fixed: false, top: 1.3, pitch: 2,
        svg: '<circle cx="30" cy="30" r="30" fill="#4a5ca8"/><path d="M30 5l7 16 17 2-13 11 4 17-15-9-15 9 4-17L6 23l17-2z" fill="#ffe58a" stroke="#ffe58a" stroke-width="4" stroke-linejoin="round"/><circle cx="24" cy="28" r="2.8" fill="#17110c"/><circle cx="36" cy="28" r="2.8" fill="#17110c"/><path d="M25 35q5 4 10 0" stroke="#8a4a2a" stroke-width="2" fill="none"/>',
        hello: ['Tu brilles un peu, toi aussi, tu sais ?', 'D’ici, la maison a l’air toute petite.'], stories: ['Là-haut, chaque étoile veille sur une rivière.', 'La nuit, on se raconte ce qu’on a vu. Je leur parlerai de vous.'] });
      addNpc('nimbus', { name: 'Nimbus', role: 'Berger des moutons-nuages', make: rabbit, x: -54, z: -14, top: 2.9, pitch: 1.4,
        svg: faceSvg('#cfe0f6', '<ellipse cx="20" cy="14" rx="5" ry="13" fill="#f9f0e6"/><ellipse cx="40" cy="14" rx="5" ry="13" fill="#f9f0e6"/><ellipse cx="20" cy="15" rx="2.4" ry="9" fill="#f5b8c0"/><ellipse cx="40" cy="15" rx="2.4" ry="9" fill="#f5b8c0"/><circle cx="30" cy="36" r="17" fill="#f9f0e6"/><ellipse cx="30" cy="39" rx="3.4" ry="2.4" fill="#e8808a"/><path d="M26 44q4 3 8 0" stroke="#6a432c" stroke-width="1.6" fill="none"/><path d="M15 50q15 9 30 0l-2 7q-13 6-26 0z" fill="#6fb3d9"/>'),
        hello: ['Chhht. Je compte mes moutons. Un, deux… zzz.', 'Un mouton qui s’envole, ça fait de la pluie.'], stories: ['Mes moutons aiment les gens qui marchent devant eux. Ils suivent tout ce qui a une queue.'] });
      addNpc('chouette', { name: 'Maîtresse Chouette', role: 'Astronome', make: owl, x: 9, z: -74, top: 3.3, pitch: .9,
        svg: faceSvg('#d8d4f0', '<path d="M9 8l13 12h16l13-12-3 24a20 22 0 1 1-36 0z" fill="#8a6248"/><circle cx="21" cy="29" r="10" fill="#f6e6c4"/><circle cx="39" cy="29" r="10" fill="#f6e6c4"/><circle cx="23" cy="29" r="6" fill="#f2a93b"/><circle cx="37" cy="29" r="6" fill="#f2a93b"/><path d="M26 37h8l-4 8z" fill="#f2a93b"/>'),
        hello: ['Hou-hou. Qui monte si haut avec des pattes si courtes ?', 'Ne touche pas à la lunette. Enfin, pas avec la truffe.'], stories: ['Le sommet est la marche la plus haute. De là, on peut souffler une étoile jusque chez elle.'] });
      addNpc('kotaro', { name: 'Kotaro', role: 'Amateur de lampes', look: KOTARO_LOOK, x: 60, z: -16, pitch: .85,
        hello: ['Une étoile ? Quelle jolie lampe de chevet.', 'Je n’ai pas le vertige. C’est l’île qui bouge.'], stories: ['Chez moi, il fait très noir, la nuit. C’est tout ce que je dis.'] });
      const tsuki = NPCS.tsuki;
      sky3 = constellation(); sky3.position.set(0, 33, -156); fxScene.add(sky3); sky3.visible = false;
      if (G.fin) { tsuki.hidden = true; sky3.visible = true; sky3.userData.fade(1); G.todGoal = G.tod = .88; }
      let t = 0;
      movers.push(dt => {
        t += dt; if (G.cine?.type === 'cine') return;
        const [x, z] = tsukiSpot(); if (Math.hypot(tsuki.pos.x - x, tsuki.pos.z - z) > 1) { tsuki.pos.x = x; tsuki.pos.z = z; }
        tsuki.pos.y = heightAt(x, z) + 1.5 + Math.sin(t * 1.8) * .2;
        if (!tsuki.hidden && Math.random() < dt * 5) emit(tsuki.pos.x, tsuki.pos.y, tsuki.pos.z, { spread: 1.4, vy: .5, life: 1.4, size: .14, color: 0xfff2a8 });
      });
    },
    ambient(dt) {
      const p = player.pos;
      if (Math.random() < dt * 9) emit(p.x + rr(-20, 20), p.y + rr(-2, 8), p.z + rr(-20, 20), { vr: 1.6, vy: .1, life: 3.5, size: .1, color: pick([0xffffff, 0xfff2a8, 0xffc8e8]) });
      if (Math.hypot(p.x - POND[0], p.z - POND[1]) < 30 && Math.random() < dt * 2) emit(POND[0] + rr(-6, 6), .2, POND[1] + rr(-6, 6), { vy: .8, life: 1.8, size: .12, color: 0xbfe8ff });
    },
    onCollect(k) { if (k === 'voile') toast('🪁 Le moulin en sera ravi !'); },
    quests: [
      { g: 'tsuki', t: 'Le premier courant d’air', type: 'reach', at: { x: 56, z: -18, r: 9 }, how: 'Entre dans le courant d’air à l’est et touche « S’envoler »',
        intro: ['Ici, on ne nage pas d’une île à l’autre : on s’envole.', 'Entre dans un cercle de vent et laisse-toi porter. Essayons jusqu’au moulin !'], done: ['Waouh, tu voles mieux que moi ! Enfin… mieux que moi en ce moment.', 'Sur les prés, à l’ouest, un berger pourra nous aider.'] },
      { g: 'nimbus', t: 'Les moutons-nuages', type: 'herd', pen: PEN, animal: sheep, flock: [[-48, -8], [-66, -7], [-49, -27], [-70, -20], [-57, -2]], how: 'Approche les moutons : ils te suivent. Ramène-les dans l’enclos',
        intro: ['Mes cinq moutons se sont éparpillés. Ramène-les à l’enclos, à l’ouest du pré.', 'Marche près d’eux, ils te suivront.'], done: ['Cinq ! Ou six ? Non, cinq. Merci.', 'Pour monter à l’observatoire, il faut que le moulin tourne. Et il a perdu ses voiles…'] },
      { g: 'nimbus', t: 'Les voiles du moulin', need: { voile: 3 }, hint: 'Saute sur les nuages moelleux près du moulin : ils rebondissent !',
        setup() { clearItems('voile'); [[47, -26], [62, -28], [63, -14]].slice(G.bag.voile || 0).forEach(([x, z]) => addItem('voile', x, z, { float: true, auto: true, r: 2.4, y: heightAt(x, z) + 6 })); },
        intro: ['Trois voiles se sont accrochées au-dessus du moulin, bien haut.', 'Les nuages moelleux font rebondir. Saute dessus !'], done: ['Le moulin tourne ! Le vent monte jusqu’à l’observatoire.', 'Attention à un matou tout noir là-bas. Il lorgne votre amie.'] },
      { g: 'kotaro', t: 'La course arc-en-ciel', type: 'race', rings: RACE, rival: { name: 'Kotaro', look: KOTARO_LOOK, speed: 7.2 }, how: 'Depuis l’observatoire : joystick à fond, saute et maintiens Sauter pour planer',
        intro: ['Votre étoile ferait une lampe magnifique. Si je gagne, je la garde une nuit.', 'Rendez-vous à l’observatoire, premier anneau au bord. On plane jusqu’en bas !'], done: ['…J’ai fermé les yeux tout du long.', 'Gardez-la. De toute façon elle m’empêcherait de dormir. La Chouette vous attend là-haut.'] },
      { g: 'chouette', t: 'Le dîner de la Chouette', need: { volant: 3 }, hint: 'Les poissons volants sautent dans la mare de la première île.',
        intro: ['Hou-hou. Une étoile égarée. Cela se soigne, mais pas le ventre vide.', 'Trois poissons volants de la mare, en bas. Planer, c’est permis.'], done: ['Délicieux. Maintenant je réfléchis.', 'Voilà : Tsuki a oublié sa chanson. Les cloches du vent la connaissent.'] },
      { g: 'chouette', t: 'Les cloches du vent', type: 'simon', rounds: [3, 4, 5], how: 'Écoute les cloches puis touche-les dans le même ordre', tod: .72,
        stones: { at: [12, -68], r: 4.6, n: 5, colors: [0xffd24a, 0xff9ab8, 0x8fe6ff, 0xa8f0a0, 0xc9a2ff], notes: [523, 587, 659, 784, 880], make: c => { const g = new THREE.Group(); g.add(solidMesh([cyl(.07, .07, 2.2, 0xf2dfb4, -.6, 1.1, 0, 8), cyl(.05, .05, .7, 0xf2dfb4, -.3, 2.15, 0, 8, 0, 0, Math.PI / 2)]), new THREE.Mesh(merge([pc(new THREE.ConeGeometry(.55, .9, 18, 1, true), c, 0, 1.55, 0), pc(new THREE.TorusGeometry(.55, .08, 6, 22), c, 0, 1.1, 0, 1, 1, 1, Math.PI / 2), sph(.16, c, 0, .95, 0)]), glowM)); return g; } },
        intro: ['Les cloches, ici, sur la terrasse. Écoute-les jusqu’au bout.', 'Si tu te trompes, on recommence. Les étoiles ont tout leur temps. Enfin, presque.'], done: ['La voilà, sa chanson ! Tsuki, tu t’en souviens ?'] },
      { g: 'tsuki', t: 'La poussière d’étoile', need: { poussiere: 5 }, hint: 'Trois sont enfouies (Aty), deux pendent aux arbres de cristal (Ui).',
        setup() { clearItems('poussiere'); [[-36, -84, 'aty'], [46, -76, 'aty'], [8, 17, 'aty'], [-52, -5, 'ui'], [52, -11, 'ui']].slice(G.bag.poussiere || 0).forEach(([x, z, by]) => addItem('poussiere', x, by === 'ui' ? z + 1.6 : z, by === 'ui' ? { by, y: heightAt(x, z) + 3 } : { by })); },
        intro: ['Je m’en souviens ! Mais je n’ai plus assez de lumière pour monter.', 'En tombant, j’en ai semé partout : sur les petits îlots, et dans les arbres de cristal.'], done: ['Regardez, je brille ! Rendez-vous au sommet, tout là-haut.', 'La Chouette sait comment me lancer.'] },
      { g: 'chouette', t: 'Le grand souffle', type: 'hop', at: { x: 0, z: -117, r: 5 }, label: '🌬️ Souffler tous ensemble', how: 'Au sommet, souffle quand le bouton devient vert',
        hop: { text: 'Avec Aty et Ui : soufflez tous ensemble sous Tsuki !', btn: 'Souffle !', n: 5, yes: ['Elle décolle !', 'Plus haut !', 'Ensemble !', 'Encore un !', 'Ça y est !'], effect() { SFX.pop(); for (let i = 0; i < 50; i++) emit(0, 19 + rr(0, 3), -127, { spread: 2, vr: 2, vy: 6, life: 1.8, size: .2, color: pick([0xfff2a8, 0xbfe8ff, 0xffffff]) }); } },
        intro: ['Hou. Le sommet, par le dernier courant d’air de l’observatoire.', 'Là-haut, soufflez tous les trois en même temps, cinq fois. Au bon moment !'], done: ['Elle flotte ! Il ne reste plus qu’à lui dire au revoir.'] },
      { g: 'tsuki', t: 'La constellation', type: 'finale', at: { x: 0, z: -119, r: 7 }, label: '🌟 Dire au revoir à Tsuki', how: 'Au sommet, dis au revoir à Tsuki avec Aty et Ui' }
    ],
    finale: {
      title: 'Trois loutres dans le ciel', end: 'Tsuki est rentrée chez elle. Et chaque soir, au-dessus de la rivière, trois petites loutres brillent côte à côte.',
      spin: 0, dist: 12, high: 2.6, look: 6.5, seat: 3.4,
      lines: [['Tsuki', 'C’est ici que je vous laisse.'], ['Aty', 'Tu vas nous manquer, petite lumière.'], ['Tsuki', 'Alors regardez bien le ciel. Je vous ai fait une surprise.'], [null, 'L’étoile monte, monte, et le soir tombe d’un seul coup.'], [null, 'Une étoile s’allume. Puis dix. Puis trois loutres entières !'], ['Ui', 'C’est nous ! C’est nous trois !'], ['Kotaro', 'Il manque un chat. …Ah. Elle m’en a mis une petite, là, dans le coin.'], [null, 'Depuis, quand on lève la tête au bord de la rivière, on les voit veiller.']],
      start(c) {
        const t = NPCS.tsuki; t.pos.set(0, 20, -127); c.y = 20; c.rise = 0; c.show = 0; G.todGoal = .9; c.props = []; sky3.visible = true; sky3.userData.fade(0);
      },
      onLine(i, c) {
        if (i === 3) { c.rise = 1; SFX.quest(); }
        if (i === 4) { c.show = 1; [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => SFX.note(f), k * 280)); }
        if (i === 6) {
          const k = new Otter(KOTARO_LOOK); k.group.position.set(-5.2, heightAt(-5.2, -123), -123); k.group.rotation.y = 2.5; scene.add(k.group); c.o = k; c.props.push(k.group);
          const s = new THREE.Mesh(merge([star(.4, 0xc9a2ff, .08)]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); s.position.set(10, 27, -155); fxScene.add(s); c.props.push(s); SFX.pop();
        }
      },
      update(dt, c) {
        const t = NPCS.tsuki, k = c.rise;
        if (k) { c.y += dt * (1 + c.y * .12); t.pos.y = Math.min(c.y, 40); t.pos.z -= dt * 2.5; t.o.group.scale.setScalar(Math.max(.01, 1 - (c.y - 20) / 22)); }
        t.o.pose(dt, {}); emit(t.pos.x, t.pos.y, t.pos.z, { spread: 1, vr: 1, vy: -.4, life: 1.6, size: .2, color: 0xfff2a8 });
        if (c.show) { c.glow = Math.min(1, (c.glow || 0) + dt * .5); sky3.userData.fade(c.glow); }
        c.o?.pose(dt, { upright: true });
      },
      stop(c) { c.props.forEach(o => o.removeFromParent()); NPCS.tsuki.hidden = true; NPCS.tsuki.o.group.visible = false; sky3.userData.fade(1); G.todGoal = .88; toast('☁️ Les îles restent à toi. Lève la tête de temps en temps.'); }
    }
  };
}
