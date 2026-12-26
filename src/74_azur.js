/* ===== Azur, le martin-pêcheur : l'allié de la mission 2 (il repère, pique, étourdit) ===== */
const A = { g: null, pos: null, home: null, state: 'perch', cool: 0, target: null, yaw: 0, mark: null, markCanvas: null, markCh: '', from: new THREE.Vector3(), told: false };
const AZUR_Q = 1; /* index de la mission dans QUESTS */
const azurCount = () => QUESTS[AZUR_Q].need.gardon;
const azurNeeded = () => G.active && G.qi === AZUR_Q && (G.bag.gardon || 0) < azurCount();
const picnicReady = () => G.active && G.qi === AZUR_Q && (G.bag.gardon || 0) >= azurCount();

/* calculé avant la végétation, pour laisser le coin du pique-nique dégagé */
let azurBest = null;
function azurSpot() {
  if (azurBest) return azurBest;
  /* un piquet au bord de la rivière, côté terrier : là où la berge est la plus franche */
  let best = null;
  for (let t = .4; t <= .76; t += .01) {
    const c = riverSpot(t), dx = HOME.x - c.x, dz = HOME.z - c.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
    let d = 0, edge = null, dry = null;
    for (; d < 26 && dry === null; d += .3) { const h = heightAt(c.x + ux * d, c.z + uz * d); if (edge === null && h > -.45) edge = d; if (h > .3) dry = d; }
    if (dry === null || edge === null) continue;
    /* ni sur le ponton du terrier, ni dans le feu de camp */
    const px = c.x + ux * (dry + 1.2), pz = c.z + uz * (dry + 1.2);
    if (Math.abs(pz - HOME.z) < 8.5 || Math.hypot(px - FIRE.x, pz - FIRE.z) < 7) continue;
    /* berge courte, pas trop loin du terrier, et hors de la piste des anneaux */
    const score = (dry - edge) + Math.hypot(c.x + ux * dry - HOME.x, c.z + uz * dry - HOME.z) * .25;
    if (!best || score < best.score) best = { score, c, ux, uz, edge, dry };
  }
  return azurBest = best;
}
function nearPicnic(x, z, r) { const { c, ux, uz, dry } = azurSpot(); return Math.hypot(x - c.x - ux * (dry + .2), z - c.z - uz * (dry + .2)) < r; }
function buildAzur() {
  const { c, ux, uz, edge, dry } = azurSpot(), x = c.x + ux * (edge - .3), z = c.z + uz * (edge - .3);
  const dx = ux, dz = uz, l = 1;
  const base = heightAt(x, z), top = Math.max(base, 0) + 1.5;
  A.home = new THREE.Vector3(x, top + .2, z); A.yaw = Math.atan2(c.x - x, c.z - z);
  const perch = new THREE.Mesh(merge([limb(x, base - .4, z, x, top - .05, z, .16, .11, 0x6b4a30), limb(x - .55, top - .12, z, x + .55, top, z, .07, .06, 0x7d5938), ball(.14, 0x5f8f3a, 1.4, .5, 1, x - .55, top - .08, z), ball(.11, 0x74a648, 1.3, .5, 1, x - .42, top - .2, z + .1)]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  perch.castShadow = true; scene.add(perch);

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x081820 });
  const BLUE = 0x0f8fc4, DEEP = 0x0b5f9a, CYAN = 0x3fe0e8, ORANGE = 0xf2832a, WHITE = 0xf8f4ea, INK = 0x17130f;
  const g = A.g = new THREE.Group(), body = A.body = new THREE.Group(); g.add(body);
  const two = fn => [-1, 1].flatMap(fn);
  const P = [
    ball(.24, ORANGE, .92, .95, 1.35, 0, 0, 0, 18, 14), ball(.22, BLUE, .95, .72, 1.36, 0, .075, -.03, 18, 14), ball(.07, CYAN, .7, .5, 3, 0, .22, -.08),
    ball(.19, DEEP, 1, .95, 1.05, 0, .2, .27, 18, 14), ball(.11, WHITE, .9, .55, 1, 0, .07, .36),
    ...two(s => [ball(.075, ORANGE, .5, .7, 1.2, s * .15, .19, .36), ball(.065, WHITE, .5, .8, 1.1, s * .155, .18, .2), ball(.036, INK, 1, 1, 1, s * .155, .25, .38, 10, 8), ball(.011, 0xffffff, 1, 1, 1, s * .185, .262, .395, 6, 5)]),
    limb(0, .21, .4, 0, .17, .86, .062, .006, INK), ball(.1, BLUE, .9, .3, 2.1, 0, .03, -.45),
    ...two(s => [limb(s * .08, -.16, .02, s * .09, -.27, .06, .025, .02, 0xe8502a)])
  ];
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .03 + (i % 5) * .028; P.push(ball(.018, CYAN, 1, .6, 1, Math.cos(a) * r, .375 - r * r * 3, .26 + Math.sin(a) * r, 6, 5)); }
  const bm = new THREE.Mesh(merge(P), mat); bm.castShadow = true; body.add(bm);
  const wing = merge([ball(.2, BLUE, 1.5, .14, .72, .25, 0, -.02, 16, 10), ball(.14, DEEP, 1.7, .13, .55, .48, -.008, -.08, 14, 8), ball(.04, CYAN, 3, .6, 1, .24, .025, .05)]);
  A.wings = [1, -1].map(s => { const w = new THREE.Mesh(wing, mat); w.position.set(s * .16, .1, .04); w.scale.x = s; body.add(w); return w; });
  g.scale.setScalar(1.35); g.position.copy(A.home); g.rotation.y = A.yaw; scene.add(g); A.pos = g.position;
  azurPose(0, 'perch');

  /* la table du pique-nique : sur la berge, une grande feuille et un galet plat pour Azur */
  const u = A.u = new THREE.Vector3(dx / l, 0, dz / l), sx = c.x + ux * (dry + 1.2), sz = c.z + uz * (dry + 1.2);
  A.seat = new THREE.Vector3(sx, heightAt(sx, sz), sz);
  const bx = sx + u.z * 1.35 - u.x * .3, bz = sz - u.x * 1.35 - u.z * .3, by = heightAt(bx, bz); A.stone = new THREE.Vector3(bx, by + .34, bz);
  const stone = jitterGeo(new THREE.IcosahedronGeometry(.42, 2), .12, 7); stone.scale(1.1, .55, 1);
  const sm = new THREE.Mesh(smoothNormals(stone), new THREE.MeshLambertMaterial({ color: 0x9a948a })); sm.position.set(bx, by + .06, bz); sm.receiveShadow = true; scene.add(sm);

  const cv2 = A.markCanvas = document.createElement('canvas'); cv2.width = cv2.height = 128;
  A.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv2), depthTest: false, transparent: true, fog: false })); A.mark.material.map.colorSpace = THREE.SRGBColorSpace; A.mark.renderOrder = 20; A.mark.scale.setScalar(1.2); A.mark.visible = false; fxScene.add(A.mark);
}
/* ailes repliées, battantes ou plaquées pour le piqué */
function azurPose(time, mode) {
  const [r, l] = A.wings, fold = mode === 'perch' ? 1.38 : mode === 'dive' ? 1.15 : 0, beat = mode === 'fly' ? Math.sin(time * 26) * .85 : 0;
  r.rotation.set(0, fold, beat - (mode === 'perch' ? .5 : 0)); l.rotation.set(0, -fold, -beat + (mode === 'perch' ? .5 : 0));
  A.body.rotation.x = mode === 'perch' ? -.55 + (Math.sin(time * 1.7) > .93 ? .25 : 0) : mode === 'dive' ? 1.25 : -.12;
}
const chirp = () => SFX.chirp();
function azurSay(text) { toast('🐦 Azur : « ' + text + ' »'); chirp(); }

const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function azurContext() {
  if (picnicReady()) return Math.hypot(player.pos.x - A.seat.x, player.pos.z - A.seat.z) < 6 ? { label: '🍽️ Déguster avec Azur', fn: startPicnic } : null;
  /* pas besoin d'être pile sous lui : à portée du banc, dans l'eau ou depuis la berge */
  if (azurNeeded() && G.azur && A.state === 'fly' && A.target?.alive && flatDist(A.target.pos, player.pos) < (inWater() ? 18 : 16)
    /* depuis la berge, sans masquer la conversation avec un voisin */
    && (inWater() || (!Object.values(NPCS).some(n => !n.hidden && n.pos.distanceTo(player.pos) < 3.6) && duoSpot(A.target.pos.x, A.target.pos.z)))) return { label: '🐦 Pêcher à deux !', fn: startDuo, duo: true };
  if (A.state !== 'perch' || Math.hypot(player.pos.x - A.home.x, player.pos.z - A.home.z) > 4.8) return null;
  return { label: 'Parler à Azur', fn: azurTalk };
}
function azurTalk() {
  const first = !G.azur && G.active && G.qi === AZUR_Q;
  UI.open = true; UI.talkingTo = A; input.clear(); $('hud').classList.add('talk'); chirp();
  $('dlg').classList.remove('hidden'); $('btns').classList.add('hidden'); $('joy').classList.add('hidden'); $('prompt').classList.add('hidden');
  { const dx = A.pos.x - player.pos.x, dz = A.pos.z - player.pos.z, a = Math.atan2(dx, dz); player.yaw = a; player.otter.group.rotation.y = a; const s1 = a + Math.PI / 2, s2 = a - Math.PI / 2; cam.yaw = Math.abs(angDiff(cam.yaw, s1)) < Math.abs(angDiff(cam.yaw, s2)) ? s1 : s2; cam.pitch = .2; }
  $('dlgFace').innerHTML = '<circle cx="30" cy="30" r="30" fill="#cdeeff"/><path d="M9 42Q8 12 32 13q18 1 19 20 0 17-21 19-15 1-21-10z" fill="#0f7fb8"/><path d="M14 40q9-8 22-4l12 4q-6 11-20 11-10 0-14-11z" fill="#f2832a"/><ellipse cx="24" cy="45" rx="9" ry="4" fill="#f8f4ea"/><path d="M40 29l19 7-20 3z" fill="#17130f"/><circle cx="33" cy="27" r="4" fill="#17130f"/><circle cx="34.3" cy="25.6" r="1.3" fill="#fff"/><g fill="#3fe0e8"><circle cx="22" cy="20" r="1.8"/><circle cx="29" cy="17" r="1.6"/><circle cx="17" cy="27" r="1.6"/><circle cx="36" cy="19" r="1.3"/></g>';
  $('dlgName').textContent = 'Azur'; $('dlgRole').textContent = 'Le martin-pêcheur';
  const lines = first
    ? ['Tchiiit ! Moi, c’est Azur. D’en haut, je vois tout ce qui nage.', 'Ces gardons-là se méfient : tout seul, tu ne les auras jamais.', 'Marché conclu : je plonge dans le banc, les gardons sautent hors de l’eau… et toi, hop ! tu les attrapes au vol.', 'Quatre, et on se régale ensemble. Rejoins-moi dans l’eau, puis touche « Pêcher à deux » !']
    : azurNeeded() ? ['Saute à l’eau, rejoins-moi, et touche « Pêcher à deux » !'] : [pick(['Tchiiit ! Belle journée pour pêcher.', 'D’ici, je surveille la rivière. Rien ne m’échappe !', 'Toi et moi, on fait une sacrée équipe.'])];
  let i = 0; const next = () => say(lines[i], [[i < lines.length - 1 ? 'Continuer' : first ? 'Ça marche !' : 'À bientôt', () => { if (++i < lines.length) { chirp(); next(); } else { if (first) { G.azur = true; save(); } closeDialog(); } }, 1]]); next();
}
/* où envoyer le joueur pendant la mission (undefined : laisser la règle générale) */
function azurTarget() { if (picnicReady()) return A.seat; if (!azurNeeded()) return undefined; if (!G.azur) return A.home; return A.target?.alive ? A.target.pos : A.pos; }

/* vol vers un point, en regardant où il va */
function azurFly(x, y, z, speed, dt, face) {
  const dx = x - A.pos.x, dy = y - A.pos.y, dz = z - A.pos.z, d = Math.hypot(dx, dy, dz), k = d > .001 ? Math.min(1, speed * dt / d) : 0;
  A.pos.x += dx * k; A.pos.y += dy * k; A.pos.z += dz * k;
  const h = Math.hypot(dx, dz), want = h > 1 ? Math.atan2(dx, dz) : face ?? A.yaw; A.yaw += angDiff(A.yaw, want) * Math.min(1, dt * 8);
  return d;
}

function updateAzur(dt, time) {
  if (!A.g || G.cine) return;
  if (picnicReady()) { if (!A.full) { A.full = true; azurSay('Assez pour un régal ! Retrouve-moi sur la berge.'); } } else A.full = false;
  const need = azurNeeded(), P = player.pos;
  for (const f of prey) if (f.type === 'gardon') { f.wary = need; }
  setMark(A, need && !G.azur ? '!' : picnicReady() ? '?' : ''); A.mark.position.set(A.pos.x, A.pos.y + 1.5 + Math.sin(time * 3) * .12, A.pos.z); const md = camera.position.distanceTo(A.pos); A.mark.scale.setScalar(clamp(md * .09, .5, 1.2)); A.mark.visible = !!A.markCh && UI.talkingTo !== A && md > 4.5;
  const helping = G.azur && need;
  if (helping && Math.hypot(P.x - A.home.x, P.z - A.home.z) < 130) {
    A.state = 'fly';
    /* Azur suit le banc le plus proche du joueur (avec une marge, pour ne pas hésiter entre deux) */
    let t = null, bd = 1e9; for (const f of prey) if (f.alive && f.type === 'gardon') { const d = flatDist(f.pos, P); if (d < bd) { bd = d; t = f; } }
    if (A.target?.alive && flatDist(A.target.pos, P) < bd + 5) t = A.target; A.target = t;
    if (t) {
      azurFly(t.pos.x + Math.sin(time * 1.6) * .5, 3.2 + Math.sin(time * 5) * .12, t.pos.z + Math.cos(time * 1.6) * .5, 14, dt, Math.atan2(P.x - A.pos.x, P.z - A.pos.z));
      /* il montre le banc par des ronds dans l'eau */
      if (flatDist(t.pos, A.pos) < 1.6 && Math.random() < dt * 2.5) addRipple(t.pos.x, t.pos.z, 2.6);
    }
  } else if (A.state !== 'perch') {
    A.state = 'home'; A.target = null;
    if (azurFly(A.home.x, A.home.y, A.home.z, 13, dt) < .15) { A.state = 'perch'; A.pos.copy(A.home); }
  } else { A.pos.copy(A.home); A.yaw += angDiff(A.yaw, Math.hypot(P.x - A.home.x, P.z - A.home.z) < 14 ? Math.atan2(P.x - A.home.x, P.z - A.home.z) : A.yaw) * Math.min(1, dt * 3); }

  A.g.rotation.y = A.yaw; azurPose(time, A.state === 'perch' ? 'perch' : 'fly');
  A.g.visible = Math.hypot(P.x - A.pos.x, P.z - A.pos.z) < 120;
}

/* ===== La dégustation à deux ===== */
const PICNIC = [
  [null, 'Sur la berge, la pêche se partage : les beaux gardons pour toi, le plus petit pour Azur.'],
  ['Azur', 'Tchiiit ! Le meilleur morceau, c’est celui qu’on a attrapé à deux.'],
  ['Azur', 'Au fait… la nuit de leur départ, j’ai vu deux loutres filer vers le nord-est. Aty et Ui, j’en suis sûr !'],
  [null, 'Ventre plein, moustaches brillantes. Et Pip parlait d’une soupe de crabes…']
];
function startPicnic() {
  if (!picnicReady() || G.cine) return;
  const c = G.cine = { type: 'picnic', t: 0, i: -1, lt: 0, props: [] };
  $('hud').classList.add('hidden'); $('joy').classList.add('hidden'); $('cine').classList.remove('hidden'); $('cineEnd').classList.add('hidden'); $('cineBox').classList.remove('hidden');
  input.clear(); kHide(); player.rest = false; player.lunge = 0; player.speed = 0; player.showT = 0; player.carry?.removeFromParent(); player.carry = null; lockMark.visible = false; stopEating();
  const u = A.u, o = player.otter, face = Math.atan2(-u.x, -u.z);
  player.pos.copy(A.seat); player.yaw = face + .25; player.mode = 'land'; o.group.position.copy(A.seat); o.group.position.y += 0; o.group.rotation.y = player.yaw; o.body.rotation.x = 0;
  o.setFood('gardon'); o.eatClock = 0;
  /* Azur se pose sur son galet, un tout petit gardon dans le bec */
  A.state = 'perch'; A.target = null; A.pos.copy(A.stone); A.pos.y += .12; A.yaw = face - .55; A.g.rotation.y = A.yaw; A.g.visible = true; A.mark.visible = false; azurPose(0, 'perch');
  const bite = c.bite = fishModel('gardon'); bite.scale.setScalar(.3); bite.position.set(0, .18, .78); bite.rotation.set(0, Math.PI / 2, 0); A.body.add(bite);
  /* le reste de la prise, sur une grande feuille */
  const lx = A.seat.x - u.x * 1.15 + u.z * .2, lz = A.seat.z - u.z * 1.15 - u.x * .2, ly = heightAt(lx, lz);
  const leaf = new THREE.Mesh(new THREE.CircleGeometry(.62, 20).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4f8f3a })); leaf.position.set(lx, ly + .06, lz); leaf.scale.z = .75; scene.add(leaf); c.props.push(leaf);
  for (let i = 0; i < 3; i++) { const f = fishModel('gardon'); f.scale.setScalar(.55); f.position.set(lx + u.z * (i - 1) * .24 - u.x * (i - 1) * .06, ly + .13, lz - u.x * (i - 1) * .24 - u.z * (i - 1) * .06); f.rotation.set(0, Math.atan2(u.z, -u.x) + (i - 1) * .25, Math.PI / 2); scene.add(f); c.props.push(f); }
  SFX.quest(); picnicNext(); updateCamera(.016, 0, true);
}
function picnicNext() {
  const c = G.cine; c.i++; c.lt = 0;
  if (c.i >= PICNIC.length) return endPicnic();
  const [who, text] = PICNIC[c.i]; $('cineWho').textContent = who || ''; $('cineText').textContent = text; if (who) chirp(); else SFX.pop();
}
function updatePicnic(dt) {
  const c = G.cine; c.t += dt; c.lt += dt; if (c.lt > 6) { picnicNext(); if (!G.cine) return; }
  player.otter.pose(dt, { upright: true, eat: true });
  /* Azur renverse la tête pour avaler */
  const gulp = Math.max(0, Math.sin(c.t * 3.1)); A.body.rotation.x = -.55 - gulp * .45; c.bite.scale.setScalar(.3 * clamp(1 - (c.t - 6) / 10, .25, 1));
  if (Math.random() < dt * 2.5) SFX.eat();
  if (Math.random() < dt * 4) emit(A.seat.x, A.seat.y + 1.2, A.seat.z, { spread: 2.2, vy: .7, life: 2, size: .13, color: pick([0xffd479, 0x9ff0ff, 0xffffff]) });
}
function picnicCamera(dt, snap) {
  const c = G.cine, u = A.u, portrait = camera.aspect < .8, d = portrait ? 6.4 : 5, a = Math.atan2(-u.x, -u.z) + .12 + Math.sin(c.t * .2) * .08;
  const mx = (A.seat.x * 1.25 + A.stone.x * .75) / 2, mz = (A.seat.z * 1.25 + A.stone.z * .75) / 2;
  camPos.set(mx + Math.sin(a) * d, A.seat.y + 2.5, mz + Math.cos(a) * d); camPos.y = Math.max(camPos.y, heightAt(camPos.x, camPos.z) + .8, .9);
  camTarget.set(mx, A.seat.y + (portrait ? .35 : .65), mz);
  const fov = portrait ? 52 : 44; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (snap) camera.position.copy(camPos); else camera.position.lerp(camPos, 1 - Math.exp(-4 * dt));
  camera.lookAt(camTarget);
}
function endPicnic() {
  const c = G.cine; if (!c) return; G.cine = null; c.bite.removeFromParent(); for (const m of c.props) m.removeFromParent(); player.otter.setFood(null);
  $('cine').classList.add('hidden'); $('hud').classList.remove('hidden'); if (MOBILE) $('joy').classList.remove('hidden');
  player.food = 100; player.energy = Math.min(100, player.energy + 40); A.state = 'home'; A.full = false;
  completeQuest();
}
