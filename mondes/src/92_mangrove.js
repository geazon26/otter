/* ===== Monde 2 : la mangrove — la marée de lumières ===== */
{
  const ISL = [[0, 42, 21, 1.1], [-48, 12, 17, .4], [46, 4, 16, 1.2], [0, -56, 12, .8], [-38, -46, 12, .9], [38, -52, 14, .9], [0, 6, 6, .6]];
  const WAYS = [[[0, 42], [-48, 12]], [[0, 42], [46, 4]], [[46, 4], [38, -52]], [[-48, 12], [-38, -46]], [[0, 42], [0, 6]], [[-38, -46], [0, -56]], [[38, -52], [0, -56]]];
  const LAGOON = { x: 0, z: -90, r: 17 };
  const RACE = [[-37, 19], [-46, 25], [-57, 18], [-60, 7], [-52, -1], [-41, 2], [-33, 16], [-24, 24], [-14, 31], [-5, 37]];
  let tooth = null, croc = null, shake = 0, tide = 0;
  const wayDist = (x, z) => Math.min(...WAYS.map(([a, b]) => segDist(x, z, a[0], a[1], b[0], b[1])[0]));
  const height = (x, z) => {
    const r = Math.hypot(x, z), n = fbm(x * .045, z * .045);
    let h = -2.3 + (n - .5) * 1.8 - smooth(105, 135, r) * 3;
    for (const [cx, cz, cr0, top] of ISL) { const d = Math.hypot(x - cx, z - cz) + (noise(x * .11, z * .11) - .5) * 6; h = Math.max(h, lerp(top + (n - .5) * .5, -2.3, smooth(cr0 - 4, cr0 + 4, d))); }
    h = Math.max(h, lerp(-.2, h, smooth(1.6, 4.5, wayDist(x, z))));
    const dl = Math.hypot(x - LAGOON.x, z - LAGOON.z);
    return lerp(-5.6, h, smooth(LAGOON.r - 6, LAGOON.r + 5, dl));
  };
  const mangrove = v => {
    const P = [], r = rng(70 + v);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * .5, d = 1.1 + r() * .7, mx = Math.cos(a) * d * .65, mz = Math.sin(a) * d * .65; P.push(limb(Math.cos(a) * .12, 1.3 + r() * .7, Math.sin(a) * .12, mx, .9 + r() * .3, mz, .14, .11, 0x8a6246, 6), limb(mx, .9 + r() * .3, mz, Math.cos(a) * d, -1.4, Math.sin(a) * d, .11, .07, 0x7a543c, 6)); }
    P.push(limb(0, 1.1, 0, .15, 3.6, .1, .26, .17, 0x8a6246), limb(.1, 2.7, 0, -1, 3.8, .5, .13, .08, 0x8a6246), limb(.1, 2.5, 0, 1.1, 3.6, -.4, .12, .08, 0x8a6246));
    const g = [0x4f8f45, 0x5fa352, 0x3f7d46, 0x78b552];
    P.push(pompom(.1, 4.3, 0, 1.8, 1.15, g[v % 4], 2, 0), pompom(-1.2, 3.9, .6, 1.2, .85, g[(v + 1) % 4], 2, 0), pompom(1.3, 3.8, -.5, 1.15, .8, g[(v + 2) % 4], 2, 0));
    for (let i = 0; i < 4; i++) { const a = r() * TAU, x = Math.cos(a) * 1.6, z = Math.sin(a) * 1.6; P.push(limb(x, 3.5, z, x, 2.2 + r() * .6, z, .025, .02, 0x6f9a4a, 4)); }
    return merge(P);
  };
  const palm = (x, z, ry) => {
    const P = [limb(0, -.3, 0, .35, 1.9, 0, .26, .19, 0x9a7449), limb(.35, 1.9, 0, 1, 3.9, 0, .19, .14, 0xa88052)];
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; for (let k = 1; k <= 5; k++) { const d = k * .46, y = 4.05 + Math.sin(k / 5 * Math.PI) * .55 - (k / 5) ** 2 * 1.1; P.push(sph(.36, i % 2 ? 0x5fa64a : 0x74b852, 1 + Math.cos(a) * d, y, Math.sin(a) * d, 1.35, .2, .6 - k * .06, 8, 5, 0, -a)); } }
    for (let i = 0; i < 3; i++) P.push(sph(.22, 0x8a5a30, 1 + Math.cos(i * 2.1) * .22, 3.7, Math.sin(i * 2.1) * .22));
    put(P, x, z, { ry, solid: .3 });
  };
  const mangoTree = (x, z) => {
    const P = [limb(0, -.4, 0, 0, 3, 0, .5, .3, 0x7c573c), pompom(0, 4.6, 0, 2.3, 1.7, 0x3f8a3c, 2, 0), pompom(-1.4, 4, .6, 1.4, 1, 0x4f9a44, 2, 0), pompom(1.4, 4.1, -.4, 1.3, 1, 0x57a848, 2, 0)];
    for (let i = 0; i < 9; i++) { const a = i * 2.4; P.push(sph(.24, i % 3 ? 0xffb23a : 0xff8a4a, Math.cos(a) * 1.9, 3.5 + (i % 3) * .35, Math.sin(a) * 1.9, .85, 1.15, .85)); }
    put(P, x, z, { solid: .6 }); BLOCKERS.push({ x, y: heightAt(x, z) + 4.4, z, r: 2.6 });
  };
  const hut = (x, z, ry, roof) => {
    const y = Math.max(heightAt(x, z), .2), P = [];
    for (const [a, b] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) P.push(cyl(.18, .2, 3, 0x7a543c, a, .2, b));
    P.push(boxg(4.8, .3, 4, 0xb98a58, 0, 1.75, 0), boxg(3.8, 2, 3, 0xd9b177, 0, 2.9, 0), boxg(1.1, 1.5, .12, 0x6a432c, 0, 2.65, 1.52), pc(new THREE.ConeGeometry(3.6, 2.1, 12), roof, 0, 4.95, 0), pc(new THREE.ConeGeometry(2.2, 1.3, 12), 0xf0cf8a, 0, 5.75, 0), sph(.25, 0xe2574c, 0, 6.45, 0));
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P.push(sph(.3, roof, Math.cos(a) * 3.45, 3.92, Math.sin(a) * 3.45, 1, .7, 1, 8, 6)); }
    for (let i = 0; i < 4; i++) P.push(boxg(1.4, .18, .4, 0xb98a58, 0, 1.45 - i * .38, 2.3 + i * .38));
    put(P, x, z, { y, ry, solid: 2.5 });
  };
  const hibiscus = () => { const P = [sph(.28, 0x4f9a44, 0, .12, 0, 1.6, .5, 1.6, 8, 6)]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; P.push(sph(.17, 0xf05a78, Math.cos(a) * .2, .36, Math.sin(a) * .2, 1.1, .35, 1.1, 8, 6)); } P.push(sph(.08, 0xffd24a, 0, .42, 0, 1, 1.6, 1, 8, 6)); return merge(P); };
  const lilypad = () => { const P = [pc(new THREE.CylinderGeometry(.9, .9, .06, 18, 1, false, .5, TAU - .8), 0x5fa352, 0, .03, 0)]; return merge(P); };
  const turtle = () => critter(b => {
    const P = [sph(1.05, 0x5d8c4c, 0, .72, -.15, 1.15, .82, 1.3, 24, 18), sph(1.12, 0xc9a86a, 0, .46, -.15, 1.12, .24, 1.28), sph(.48, 0x9cc078, 0, 1.12, 1.35), sph(.3, 0x9cc078, 0, .8, 1.05, 1, 1.1, 1.2)];
    for (const [x, y, z] of [[0, 1.52, -.15], [.62, 1.3, .25], [-.62, 1.3, .25], [.62, 1.28, -.7], [-.62, 1.28, -.7], [0, 1.3, -1.05], [0, 1.34, .7]]) P.push(sph(.3, 0x7aa95c, x, y, z, 1.1, .4, 1.1, 8, 6));
    for (const s of [-1, 1]) P.push(sph(.34, 0x86ab66, s * 1.1, .25, .65, 1.4, .5, .9), sph(.28, 0x86ab66, s * .95, .22, -1.1, 1.2, .5, .9), pc(new THREE.TorusGeometry(.14, .025, 6, 16), 0x6a432c, s * .19, 1.24, 1.8), sph(.09, 0xf0a7a0, s * .3, 1.02, 1.72, 1.2, .7, .4));
    eyes(P, .19, 1.24, 1.76, .07);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; P.push(sph(.11, 0xff9ab8, .3 + Math.cos(a) * .13, 1.6, 1.25 + Math.sin(a) * .13, 1, .5, 1, 8, 6)); }
    P.push(sph(.08, 0xffd24a, .3, 1.63, 1.25));
    b.add(solidMesh(P));
  }, { breathe: .025, speed: 1.4 });
  const skipper = () => critter(b => {
    const P = [sph(.5, 0x9a8450, 0, .45, 0, .95, .8, 2, 20, 14), sph(.4, 0xd9c890, 0, .32, .25, .85, .55, 1.6), pc(new THREE.ConeGeometry(.42, .9, 10), 0xe8884a, 0, .5, -1.3, .15, 1, 1, -Math.PI / 2), pc(new THREE.ConeGeometry(.45, .6, 8), 0xe8884a, 0, 1.0, -.2, .12, 1, 1.4)];
    for (const s of [-1, 1]) P.push(sph(.23, 0x9a8450, s * .2, .92, .62), sph(.15, 0xffffff, s * .22, 1.02, .73), sph(.075, 0x17110c, s * .23, 1.03, .86), sph(.3, 0xb59a5c, s * .55, .14, .4, 1.3, .25, .8), sph(.07, 0x62c8e0, s * .42, .6, -.1), sph(.06, 0x62c8e0, s * .36, .66, .25), sph(.06, 0x62c8e0, s * .36, .58, -.5));
    P.push(pc(new THREE.TorusGeometry(.2, .03, 5, 14, Math.PI), 0x5a3a2a, 0, .48, .97, 1, 1, 1, 0, 0, Math.PI));
    b.add(solidMesh(P));
  }, { breathe: .06, speed: 3 });
  const proboscis = () => critter(b => {
    const P = [sph(.62, 0xc9773a, 0, .75, 0, 1, 1.15, .9), sph(.44, 0xf0d6ac, 0, .68, .3, .95, 1.1, .7), sph(.55, 0xc9773a, 0, 1.85, 0), sph(.4, 0xf2c9a4, 0, 1.78, .25, 1.05, 1, .8), sph(.22, 0xe09a80, 0, 1.62, .68, 1, 1.5, 1.1), sph(.5, 0x8a4a24, 0, 2.16, -.08, 1.05, .6, 1.05)];
    for (const s of [-1, 1]) P.push(sph(.14, 0xf2c9a4, s * .55, 1.9, 0, .6, 1, 1), pc(new THREE.TorusGeometry(.14, .026, 6, 16), 0x3a2416, s * .2, 1.93, .6), limb(s * .48, 1.15, .05, s * .42, .7, .55, .14, .11, 0xc9773a), limb(s * .3, .35, .1, s * .55, .05, .55, .18, .13, 0xb8692f));
    eyes(P, .2, 1.93, .55, .065);
    P.push(boxg(.8, .1, .55, 0x3f6e8c, 0, .72, .72, .5), boxg(.7, .06, .48, 0xfdf6e4, 0, .79, .7, .5), limb(.2, .5, -.5, 1.1, .2, -.9, .09, .06, 0xc9773a));
    b.add(solidMesh(P));
  });
  const makeCroc = () => critter((b, g) => {
    const G1 = 0x5f8f4a, G2 = 0x4d7a3e, C = 0xdcd89a;
    const P = [sph(1.3, G1, 0, .55, -1.3, 1.1, .62, 2.1, 24, 16), sph(1.15, C, 0, .3, -1.2, 1.05, .34, 2.1), sph(.82, G1, 0, .62, 1.5, 1.15, .62, 1.1), sph(.62, G1, 0, .42, 3, .95, .4, 2), sph(.56, C, 0, .28, 3, .92, .25, 2.05), sph(.5, 0xc8605a, 0, .48, 3, .8, .12, 2)];
    for (let i = 0; i < 9; i++) P.push(pc(new THREE.ConeGeometry(.24 - i * .012, .42, 6), G2, 0, 1.33 - (i > 5 ? (i - 5) * .12 : 0), .2 - i * .5));
    for (let i = 0; i < 7; i++) P.push(sph(.75 - i * .09, G1, Math.sin(i * .5) * i * .16, .45 - i * .03, -3.9 - i * .55, 1, .6, 1.2, 12, 8));
    for (const s of [-1, 1]) {
      P.push(sph(.45, G1, s * 1.35, .2, .2, 1.3, .55, 1), sph(.45, G1, s * 1.35, .2, -2.6, 1.3, .55, 1), sph(.3, G1, s * .48, 1.12, 1.55), sph(.21, 0xffe36a, s * .5, 1.2, 1.74), sph(.1, 0x17110c, s * .52, 1.2, 1.93, .5, 1.4, .6), limb(s * .72, 1.42, 1.55, s * .2, 1.52, 1.9, .08, .05, G2), sph(.09, 0x2a3a20, s * .25, .68, 4.1));
      for (let k = 0; k < 6; k++) P.push(pc(new THREE.ConeGeometry(.08, .22, 6), 0xfffdf0, s * (.5 - k * .045), .58, 2.3 + k * .34));
    }
    b.add(solidMesh(P));
    /* la mâchoire du dessus, qui s'ouvre */
    const jaw = new THREE.Group(); jaw.position.set(0, .7, 2); b.add(jaw);
    const U = [sph(.62, G1, 0, .2, 1.1, .95, .42, 2), sph(.5, 0xe8908a, 0, .06, 1.1, .85, .12, 2), sph(.3, G1, 0, .38, 2.1, 1.2, .7, 1)];
    for (const s of [-1, 1]) { U.push(sph(.09, 0x2a3a20, s * .2, .56, 2.25)); for (let k = 0; k < 6; k++) U.push(pc(new THREE.ConeGeometry(.08, .22, 6), 0xfffdf0, s * (.52 - k * .05), -.04, .4 + k * .33, 1, 1, 1, Math.PI)); }
    jaw.add(solidMesh(U)); jaw.rotation.x = -.34; g.userData.jaw = jaw;
  }, { breathe: .03, speed: 1.1 });
  const badTooth = () => { const m = new THREE.Mesh(merge([pc(new THREE.ConeGeometry(.19, .55, 8), 0xe2574c, 0, 0, 0, 1, 1, 1, Math.PI), sph(.12, 0xff9a8a, 0, .28, 0)]), glowM); return m; };
  const gong = c => solidMesh([cyl(.07, .09, 2.2, 0x8a6a3a, -.7, 1.1, 0, 8), cyl(.07, .09, 2.2, 0x8a6a3a, .7, 1.1, 0, 8), cyl(.06, .06, 1.6, 0x8a6a3a, 0, 2.15, 0, 8, 0, 0, Math.PI / 2), cyl(.56, .56, .14, c, 0, 1.35, 0, 24, Math.PI / 2), pc(new THREE.TorusGeometry(.56, .08, 6, 26), 0xf2dfb4, 0, 1.35, 0), sph(.14, 0xf2dfb4, 0, 1.35, .1)]);
  const firefly = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(merge([sph(.17, 0xf6ff7a, 0, 0, 0), sph(.1, 0x5a4a2a, 0, .1, .14), sph(.14, 0xe8fbff, -.17, .12, -.02, 1.2, .18, .7), sph(.14, 0xe8fbff, .17, .12, -.02, 1.2, .18, .7)]), glowM)); return g; };

  WORLDS.mangrove = {
    icon: '🌴', name: 'La Mangrove', short: 'Mangrove', chapter: 'La marée de lumières',
    blurb: 'Les lucioles se sont éteintes et la marée ne revient plus. Avec Aty et Ui, descends la rivière jusqu’au pays où les arbres marchent dans l’eau.',
    center: { x: 0, z: -20 }, bounds: 108, start: { x: 0, z: 54, yaw: Math.PI }, tod: .42, dirt: 0x8d6b4b, spray: 0xd8f6ee, fog: .0055, waterSound: .25,
    sky: [0x3f97c8, 0xffe4bd, 0xffe2ac, 2.5, 1.0],
    title: { x: 0, z: 14, y: 2, h: 20, d: 52, a: .25 },
    height, wayDist,
    color(x, z, h, sl, out, w) {
      const n = noise(x * .1, z * .1);
      if (h < -.35) { out.set(0x8c9a5c).lerp(tc2.set(0x2c5c55), smooth(-.6, -4.5, h)); w[0] = 0; w[1] = .4; w[2] = .5; w[3] = 0; }
      else if (h < .25) { out.set(0xdcc28a).lerp(tc2.set(0x9a7750), smooth(.4, .75, n)); w[0] = .75; w[1] = .25; w[2] = 0; w[3] = 0; }
      else {
        out.set(0x93704c).lerp(tc2.set(0x6ea844), smooth(.38, .6, n + (h - .7) * .25)); w[0] = .9; w[1] = .1; w[2] = 0; w[3] = 0;
        out.lerp(tc2.set(0xd9bd86), (1 - smooth(1, 2.6, wayDist(x, z))) * .7);
      }
      out.multiplyScalar(.93 + noise(x * .55, z * .55) * .12);
    },
    map: (x, z, h) => h < -2.8 ? [34, 100, 112] : h < -.5 ? [66, 140, 128] : h < .25 ? [214, 190, 134] : [112, 154, 74],
    mapBg: '#2a646c',
    places: [['Village', 0, 42], ['Vasières', -48, 12], ['Manguiers', 46, 4], ['Gongs', -38, -46], ['Lucioles', 38, -52], ['Croque', 0, -56], ['Lagon', 0, -90]],
    items: {
      crabe: { n: 'Crabe des vases', ic: '🦀', food: 14 },
      archer: { n: 'Poisson-archer', ic: '🐠', food: 18 },
      mangue: { n: 'Mangue', ic: '🥭', food: 10, model: () => { const g = new THREE.Group(); g.add(solidMesh([sph(.34, 0xffb23a, 0, .4, 0, .9, 1.15, .85), sph(.2, 0xff7a4a, .12, .5, .1), sph(.13, 0x4f9a44, 0, .82, 0, 1.6, .25, .8)])); return g; } },
      coquillage: { n: 'Coquillage chanteur', ic: '🐚', food: 0, model: () => { const g = new THREE.Group(), P = []; for (let i = 0; i < 7; i++) P.push(sph(.3 - i * .034, i % 2 ? 0xffd8c8 : 0xf5a89a, i * .1 - .2, .26 + i * .055, 0, 1, 1, 1, 10, 8)); g.add(solidMesh(P)); return g; } },
      luciole: { n: 'Luciole', ic: '✨', food: 0, model: firefly },
      perle: { n: 'Perle de lune', ic: '🦪', food: 0, model: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(merge([sph(.3, 0xeafcff, 0, .5, 0)]), glowM), solidMesh([sph(.5, 0xb7a3c9, 0, .2, 0, 1.2, .3, 1), sph(.5, 0xc9b6da, 0, .5, -.4, 1.2, 1, .25)])); return g; } }
    },
    fish: { archer: { look: { len: 1.05, h: .27, back: 0x8a9a5a, belly: 0xf2f0d8, fin: 0xe8c24a, spots: 0x2a3a20, speed: 2.4, flee: 5.2, sense: 6 }, drain: .25, cm: [14, 30] } },
    mound: () => solidMesh([sph(.9, 0x9a7750, 0, .08, 0, 1.2, .5, 1.2), sph(.4, 0xb08a60, .5, .14, .4, 1, .6, 1), sph(.14, 0xfff0e8, -.2, .45, .1, 1.2, .5, 1)]),
    pile: () => solidMesh([sph(1.2, 0x8a6a4a, 0, .3, 0, 1.2, .5, 1.2), sph(.7, 0x9a7750, .7, .3, .3)]),
    welcome: ['Ohé, les petites voyageuses… approchez, je marche lentement, moi.', 'Je suis Honu. Depuis cent douze ans, chaque soir, les lucioles s’allument et la mer monte.', 'Depuis trois nuits : rien. Mais on ne réfléchit pas le ventre vide. Vous aimez le crabe ?'],
    build() {
      const keep = [[0, 42, 13], [6, 33, 5], [-42, 19, 6], [-48, 12, 9], [41, 9, 8], [46, 4, 11], [0, -56, 9], [0, -48, 7], [-38, -46, 9], [38, -52, 9], [0, 24, 9], [LAGOON.x, LAGOON.z, LAGOON.r + 2]];
      const free = (x, z) => clear(x, z, keep) && wayDist(x, z) > 4.5 && RACE.every(([a, b]) => Math.hypot(x - a, z - b) > 4);
      const trees = sow(230, (x, z, h) => h < .5 && h > -2 && free(x, z), 41, { x: 0, z: -20, r: 132 });
      for (let v = 0; v < 3; v++) scatter(mangrove(v), feltM, trees.filter((t, i) => i % 3 === v).map(t => ({ ...t, y: Math.max(t.y, -.6), s: .8 + t.k * .5 })), { cast: true, chunk: 70 });
      for (const t of trees) if (Math.hypot(t.x, t.z + 20) < 112) { const s = .8 + t.k * .5; addCollider(t.x, t.z, .4 * s); BLOCKERS.push({ x: t.x, y: 3.6 * s, z: t.z, r: 2 * s }); }
      scatter(hibiscus(), feltM, sow(220, (x, z, h) => h > .35 && wayDist(x, z) > 2.5, 17).map(t => ({ ...t, s: .6 + t.k * .6 })), { chunk: 80 });
      scatter(lilypad(), feltM, sow(150, (x, z, h) => h < -.8 && h > -4, 23).map(t => ({ ...t, y: .02, s: .5 + t.k * .8 })), { chunk: 80 });
      hut(-10, 49, .5, 0xb9493b); hut(11, 50, -.6, 0x3f8a7c); palm(-15, 38, .3); palm(16, 40, 2.6); palm(54, 14, 4); palm(-55, 24, 1.3); palm(-33, -53, 5);
      for (const [x, z] of [[-4, 36], [5, 45], [-2, 25], [41, 14], [-42, -40]]) { put([cyl(.09, .12, 2.1, 0x7a543c, 0, 1.05, 0, 8)], x, z, { solid: .2 }); const l = new THREE.Mesh(merge([sph(.3, 0xffd479, 0, 0, 0, 1, 1.2, 1), cyl(.16, .16, .08, 0x3a2416, 0, .35, 0)]), glowM); l.position.set(x, heightAt(x, z) + 2.35, z); scene.add(l); }
      bunting(-10, 46, 11, 47, 3);
      for (const [x, z] of [[40, -2], [52, 8], [50, -8], [36, 6]]) mangoTree(x, z);
      for (let i = 0; i < 5; i++) addFish('archer', LAGOON.x + Math.sin(i * 1.3) * 8, LAGOON.z + Math.cos(i * 1.3) * 8, 7);
      for (let i = 0; i < 4; i++) addFish('archer', -20 + i * 13, 16 - i * 7, 6);
      for (const [x, z] of [[-6, 46], [8, 30], [-44, 8], [-54, 14], [50, 0], [-36, -42], [34, -48]]) addCritter('crabe', x, z);
      croc = makeCroc(); croc.group.position.set(0, Math.max(heightAt(0, -57), .2), -57); scene.add(croc.group); addCollider(0, -58, 2); addCollider(0, -55, 1.4); addCollider(0, -60.6, 1.5);
      tooth = badTooth(); tooth.position.set(.34, -.14, 1.9); croc.group.userData.jaw.add(tooth);
      movers.push((dt, t) => {
        croc.pose(dt); shake = Math.max(0, shake - dt); croc.body.rotation.z = shake > 0 ? Math.sin(shake * 30) * .08 : 0;
        croc.group.userData.jaw.rotation.x = -.34 - (shake > 0 ? .2 : Math.max(0, Math.sin(t * .7)) * .07);
        tooth.visible = !(G.qi > 7); tooth.scale.setScalar(1 + Math.sin(t * 5) * .12);
      });
      addNpc('honu', { name: 'Grand-mère Honu', role: 'La tortue qui se souvient de tout', make: turtle, x: 6, z: 33, top: 2.1, pitch: .65,
        svg: faceSvg('#cfeadf', '<ellipse cx="30" cy="36" rx="20" ry="19" fill="#9cc078"/><circle cx="23" cy="29" r="7" fill="none" stroke="#6a432c" stroke-width="2"/><circle cx="37" cy="29" r="7" fill="none" stroke="#6a432c" stroke-width="2"/><path d="M30 29h0" stroke="#6a432c"/><path d="M23 44q7 6 14 0" stroke="#4a5a32" stroke-width="2" fill="none"/><circle cx="44" cy="15" r="6" fill="#ff9ab8"/><circle cx="44" cy="15" r="2.4" fill="#ffd24a"/>'),
        hello: ['Doucement, doucement. La vase n’aime pas les gens pressés.', 'Assieds-toi, petite. Enfin… couche-toi.'],
        stories: ['La marée, c’est la mer qui vient dire bonsoir à la rivière. Les lucioles lui montrent le chemin.', 'Autrefois, des perles de lune dormaient au fond du lagon. Elles attiraient l’eau.'] });
      addNpc('kiko', { name: 'Kiko', role: 'Poisson-grenouille, champion de boue', make: skipper, x: -40, z: 16, top: 1.5, pitch: 1.6,
        svg: faceSvg('#d8eede', '<ellipse cx="30" cy="38" rx="20" ry="16" fill="#9a8450"/><circle cx="21" cy="24" r="10" fill="#9a8450"/><circle cx="39" cy="24" r="10" fill="#9a8450"/><circle cx="22" cy="25" r="7" fill="#fff"/><circle cx="38" cy="25" r="7" fill="#fff"/><path d="M19 43q11 9 22 0" stroke="#5a3a2a" stroke-width="2" fill="none"/><circle cx="15" cy="37" r="2" fill="#62c8e0"/><circle cx="45" cy="37" r="2" fill="#62c8e0"/>'),
        hello: ['Plouf, plaf, splotch ! C’est moi, Kiko !', 'Un poisson qui marche, ça te pose un problème ?'], stories: ['Je suis le seul poisson qui préfère être dehors. Ne le dis pas aux autres.'] });
      addNpc('nasique', { name: 'Professeur Nasique', role: 'Savant à grand nez', make: proboscis, x: 43, z: 6, top: 2.9, pitch: .8,
        svg: faceSvg('#d5e6ee', '<circle cx="30" cy="30" r="21" fill="#c9773a"/><ellipse cx="30" cy="35" rx="15" ry="16" fill="#f2c9a4"/><ellipse cx="30" cy="42" rx="6" ry="10" fill="#e09a80"/><circle cx="23" cy="29" r="6" fill="none" stroke="#3a2416" stroke-width="1.8"/><circle cx="37" cy="29" r="6" fill="none" stroke="#3a2416" stroke-width="1.8"/><path d="M11 24q19-22 38 0q-19-8-38 0z" fill="#8a4a24"/>'),
        hello: ['Hmm ! Des spécimens de loutres cendrées. Fascinant.', 'Mon nez me dit que vous avez faim. Mon nez dit beaucoup de choses.'],
        stories: ['J’ai écrit quatorze carnets sur les lucioles. Conclusion : elles brillent.', 'Une mare sans lumière, la mer ne la trouve plus. C’est ma quinzième théorie, la bonne.'] });
      addNpc('croque', { name: 'Monsieur Croque', role: 'Crocodile douillet', make: () => ({ group: new THREE.Group(), pose() { }, setFur() { } }), x: 0, z: -55, fixed: true, yaw: 0, r: 5, top: 3, pitch: .45, wide: 2,
        svg: faceSvg('#d5ecd0', '<path d="M12 22q8-16 18-6q10-10 18 6l-3 24q-15 14-30 0z" fill="#5f8f4a"/><circle cx="21" cy="19" r="7" fill="#ffe36a"/><circle cx="39" cy="19" r="7" fill="#ffe36a"/><path d="M16 39q14 10 28 0l-2 9q-12 8-24 0z" fill="#c8605a"/><path d="M19 41l3 6 3-4 3 5 3-5 3 5 3-6" fill="#fffdf0"/><circle cx="23" cy="20" r="3" fill="#17110c"/><circle cx="37" cy="20" r="3" fill="#17110c"/>'),
        hello: ['Aïe. Ouille. Passez votre chemin, je souffre.', 'Ne me faites pas rire. Ça tire.'], stories: ['Je ne croque personne. Surtout en ce moment.'] });
      addNpc('kotaro', { name: 'Kotaro', role: 'Ne cherche rien du tout', look: KOTARO_LOOK, x: 30, z: -47, pitch: .85,
        hello: ['Je ne chasse pas les lucioles. Je les… surveille.', 'Vous encore ? Le monde est donc si petit ?'], stories: ['Une luciole dans un chapeau, ça fait une très bonne lampe. Théoriquement.'] });
      if (G.fin) tide = 1;
    },
    ambient(dt) {
      const p = player.pos, night = G.tod > .72 || G.tod < .24;
      if (night && Math.random() < dt * 14) emit(p.x + rr(-20, 20), rr(.5, 4), p.z + rr(-20, 20), { vr: .5, vy: .2, life: 3.5, size: .13, color: 0xf6ff7a });
      if (tide && Math.random() < dt * 40) emit(p.x + rr(-24, 24), .06, p.z + rr(-24, 24), { vr: .2, vy: .12, life: 2.6, size: .2, color: pick([0x7af6ff, 0x8fb8ff, 0xc8fff0]) });
      if (!night && Math.random() < dt * 4) emit(p.x + rr(-14, 14), rr(1, 4), p.z + rr(-14, 14), { vr: .8, vy: -.2, life: 3, size: .09, color: pick([0xff9ab8, 0xffd24a]) });
    },
    onCollect(k) { if (k === 'perle') toast('🦪 Elle luit doucement…'); },
    quests: [
      { g: 'honu', t: 'Le goûter de Grand-mère', need: { crabe: 4 }, hint: 'Les crabes trottent sur les îlots de boue.',
        intro: ['Quatre crabes des vases. Pas des pinçus de la mer, hein : des vrais, bien boueux.', 'Ils courent de travers. Visez à côté, ça marche une fois sur deux.'], done: ['Croc, croc. Voilà qui réveille la mémoire.', 'Allez donc voir Kiko, sur les vasières à l’ouest. Il sait tout ce qui se passe au ras du sol.'] },
      { g: 'kiko', t: 'La course de boue', type: 'race', rings: RACE, rival: { name: 'Kiko', make: skipper, speed: 8.3, hop: true }, how: 'Glisse sur la boue et bats Kiko !',
        intro: ['Des infos ? Chez moi, ça se gagne à la course.', 'Tour des vasières, puis la digue jusqu’au village. Sur le ventre, c’est permis !'], done: ['Splotch ! Bien joué.', 'La nuit où tout s’est éteint, j’ai vu le Professeur Nasique noter quelque chose. Allez lui demander.'] },
      { g: 'nasique', t: 'Les mangues du professeur', need: { mangue: 3 }, hint: 'Elles sont tout en haut : appelle Ui.',
        setup() { clearItems('mangue'); [[40, -2], [52, 8], [50, -8]].slice(G.bag.mangue || 0).forEach(([x, z]) => addItem('mangue', x, z + 1.7, { by: 'ui', y: heightAt(x, z) + 3.3 })); },
        intro: ['Mon rapport ? Il est dans ma tête, et ma tête ne fonctionne qu’à la mangue.', 'Trois, bien mûres. Je grimperais bien, mais… le nez gêne.'], done: ['Excellent ! Conclusion : sans coquillages chanteurs, les lucioles perdent le rythme.', 'Honu sait où ils dorment.'] },
      { g: 'honu', t: 'Les coquillages qui chantent', need: { coquillage: 3 }, hint: 'Cachés sous la boue : Aty a le meilleur flair.',
        setup() { clearItems('coquillage'); [[-9, 33], [44, 13], [-42, -50]].slice(G.bag.coquillage || 0).forEach(([x, z]) => addItem('coquillage', x, z, { by: 'aty' })); },
        intro: ['Les coquillages chanteurs ! Je les avais oubliés… ça m’arrive tous les cinquante ans.', 'Il y en a un près d’ici, un chez les manguiers, un près des gongs.'], done: ['Écoutez-les fredonner. Portez la chanson au Professeur.'] },
      { g: 'nasique', t: 'Les lanternes vivantes', need: { luciole: 8 }, hint: 'Saute pour attraper les plus hautes. Elles volettent près du bois aux lucioles.', tod: .82,
        setup() { clearItems('luciole'); [[36, -48], [42, -54], [33, -57], [44, -46], [29, -50], [40, -61], [20, -54], [46, -38], [39, -28], [10, -55]].slice(G.bag.luciole || 0).forEach(([x, z], i) => addItem('luciole', x, z, { fly: true, auto: true, r: 2.1, y: Math.max(heightAt(x, z), 0) + .9 + (i % 3) * .25 })); },
        intro: ['La nuit tombe. Avec la chanson, les lucioles égarées vont se montrer.', 'Attrapez-en huit dans le bois, au nord-est. Tout doux : on ne les écrase pas.'], done: ['Huit ! Elles clignotent… en morse ? Elles disent « gong ».', 'Kiko garde les gongs de roseaux. Enfin, il dort dessus.'] },
      { g: 'kiko', t: 'Les gongs de roseaux', type: 'simon', rounds: [3, 4, 5], how: 'Écoute les gongs puis touche-les dans le même ordre', tod: .72,
        stones: { at: [-38, -46], r: 5, n: 5, colors: [0xffd24a, 0xff8a70, 0x7fd6e8, 0x9be27e, 0xc9a2ff], notes: [262, 294, 330, 392, 440], make: gong },
        intro: ['Les gongs de l’îlot, au nord-ouest, appellent la marée. Faut juste jouer le bon air.', 'Ils le connaissent. Toi, écoute bien.'], done: ['DONG ! Ça, c’est de la musique de boue ! Grand-mère Honu a sûrement senti trembler sa carapace.'] },
      { g: 'honu', t: 'Les perles de lune', need: { perle: 3, archer: 2 }, hint: 'Plonge dans le lagon, tout au nord. Le croco ne mord pas.', tod: .5,
        setup() { clearItems('perle'); [[-6, -88], [7, -93], [0, -99]].slice(G.bag.perle || 0).forEach(([x, z]) => addItem('perle', x, z, { float: true, auto: true, r: 2.2, y: -4.2 })); },
        intro: ['J’ai senti les gongs. La mer écoute, mais il lui faut un chemin.', 'Trois perles de lune au fond du lagon, et deux poissons-archers pour notre dîner. Au nord, passé Monsieur Croque.'], done: ['Elles brillent comme autrefois. Mais le chenal est bouché par ce douillet de Croque…', 'Il a une dent qui lui fait mal. Allez l’aider, il n’osera jamais demander.'] },
      { g: 'croque', t: 'La dent de Monsieur Croque', type: 'hop', at: { x: 0, z: -50.5, r: 3.6 }, label: '🦷 Tirer la dent', how: 'Devant sa gueule, tire quand le bouton devient vert',
        hop: { text: 'Accroche-toi à la dent ! Tire quand Croque dit « vas-y ».', btn: 'Tire !', n: 5, yes: ['Ça bouge !', 'Aïe ! Encore !', 'Ouille… continue', 'Presque !', 'PLOP !'], effect(n) { shake = .7; SFX.pop(); if (n === 5) { const p = croc.group.position; for (let i = 0; i < 40; i++) emit(p.x, p.y + 2, p.z + 4, { spread: 1, vr: 5, vy: 5, g: 8, life: 1.4, size: .22, color: 0xffffff }); } } },
        intro: ['Une dent ? Quelle dent ? Je n’ai mal nulle… AÏE.', 'Bon. Tirez. Mais seulement quand je dis « vas-y ». Et pas un mot à personne.'], done: ['Oh. Oh ! Plus rien ! Je pourrais chanter !', 'Le chenal est à vous. Ce soir, lâchez les lucioles sur la berge du village.'] },
      { g: 'honu', t: 'La marée de lumières', type: 'finale', at: { x: 0, z: 24, r: 8 }, label: '✨ Lâcher les lucioles', how: 'Sur la berge nord du village, lâche les lucioles avec Aty et Ui' }
    ],
    finale: {
      title: 'La marée est revenue', end: 'La mer remonte jusqu’à la rivière, les lucioles dansent, et Monsieur Croque sourit de toutes ses dents (moins une).',
      spin: 0, dist: 11, high: 5.2, look: .8, seat: 3.2,
      lines: [[null, 'La nuit tombe. Aty, Ui et toi ouvrez le panier à lucioles.'], ['Ui', 'Allez, les petites. Rentrez chez vous.'], [null, 'Une lumière. Puis dix. Puis mille.'], ['Grand-mère Honu', 'Les perles, maintenant. Posez-les sur l’eau.'], ['Aty', 'Regarde… l’eau monte ! Elle brille !'], ['Monsieur Croque', 'Plus mal aux dents, et la mer au ventre. Quelle belle soirée.'], ['Kotaro', 'J’en avais gardé une dans mon chapeau. …Bon. Vas-y, petite.'], [null, 'Toute la mangrove scintille. La rivière magique a retrouvé sa mer.']],
      start(c) {
        G.todGoal = .86; tide = 0; c.props = []; c.lights = 0;
        const h = turtle(); h.group.position.set(4, floorY(4, 20), 20); h.group.rotation.y = -.7; scene.add(h.group); c.h = h; c.props.push(h.group);
      },
      onLine(i, c) {
        if (i === 1) c.lights = 6; if (i === 2) { c.lights = 40; SFX.quest(); }
        if (i === 4) { tide = 1; SFX.win(); [392, 494, 587, 784].forEach((f, k) => setTimeout(() => SFX.note(f), k * 260)); }
        if (i === 5) { const k = makeCroc(); k.group.position.set(-3.6, -.4, 11); k.group.rotation.y = .7; scene.add(k.group); c.k = k; c.props.push(k.group); SFX.pop(); }
        if (i === 6) { const k = new Otter(KOTARO_LOOK); k.group.position.set(-3.6, floorY(-3.6, 21), 21); k.group.rotation.y = .7; scene.add(k.group); c.o = k; c.props.push(k.group); }
      },
      update(dt, c) {
        c.h?.pose(dt); c.k?.pose(dt); c.o?.pose(dt, { upright: true });
        for (let i = 0; i < c.lights * dt * 2; i++) emit(c.focus.x + rr(-12, 12), rr(.3, 3), c.focus.z + rr(-24, 4), { vr: .5, vy: rr(.3, .9), life: 3.5, size: .18, color: pick([0xf6ff7a, 0xffe36a]) });
      },
      stop(c) { c.props.forEach(o => o.removeFromParent()); toast('🌴 La mangrove brille chaque soir. Reviens quand tu veux.'); }
    }
  };
}
