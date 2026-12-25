/* ===== Le fil rouge : Aty, Ui et le Saumon d'Or ===== */
NPCS.aty = { name: 'Aty', role: 'De la bande des trois', comp: true, look: { fur: 0x9a7f63, scarf: 0xf2b52e, scale: 1.08 },
  hello: ['À trois, plus rien ne nous arrête !', 'Tu sens ce parfum ? La rivière magique sent le miel.'],
  stories: ['La première nuit, les champignons se sont allumés un par un, comme pour nous montrer le chemin.', 'Je t’ai gardé la meilleure place au bord du bassin. Enfin… la deuxième meilleure.', 'Le Saumon d’Or saute à minuit. Il faut voir ça : on dirait un morceau de soleil.'],
  persona: 'membre de la bande des trois avec Ui et le joueur ; caractère vif, courageux et gourmand' };
NPCS.ui = { name: 'Ui', role: 'De la bande des trois', comp: true, look: { fur: 0x6f6258, crown: 0x9fe0ff, scale: 1.02 },
  hello: ['Hmm… encore cinq petites minutes de planche.', 'Te revoilà dans mes rêves. Ah non, c’est pour de vrai !'],
  stories: ['Quand on dort sur l’eau, on se tient la patte. Comme ça, personne ne dérive.', 'J’ai compté les lucioles du bassin. Je me suis arrêté à beaucoup.', 'Le meilleur saumon, ce n’est pas le plus gros. C’est celui qu’on partage.'],
  persona: 'membre de la bande des trois avec Aty et le joueur ; caractère rêveur, doux et drôle' };

const FEAST = { x: 0, z: 0, y: 0 };
const magicOpen = () => G.qi >= 12;
const inMagic = (x, z) => Math.min(magicDist(x, z), Math.hypot(x - BASIN.x, z - BASIN.z) - BASIN.r + 7) < 17 && x > 38;
const mist = [], motes = [];
let magicK = 0, goldFish = null, mistToast = 0, feastGlow = null, feastLight = null;

function glowSprite(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, `rgba(${rgb},.85)`); r.addColorStop(.5, `rgba(${rgb},.35)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function buildMagic() {
  Object.assign(FEAST, findShore(BASIN.x, BASIN.z, -.2, 1, 5.5)); FEAST.y = heightAt(FEAST.x, FEAST.z);
  const r = rng(77), glowM = new THREE.MeshBasicMaterial({ vertexColors: true });
  /* champignons lumineux et cristaux le long des berges */
  const P = [], tint = [0x5ff2d8, 0xc58cff, 0xff8fd0, 0x7fc8ff, 0xffd97a];
  let n = 0;
  for (let i = 0; i < 2600 && n < 130; i++) {
    const x = 36 + r() * 140, z = -190 + r() * 80, w = waterSDF(x, z).mg; if (w < .5 || w > 8) continue;
    const h = heightAt(x, z); if (h < .15 || Math.hypot(x - FEAST.x, z - FEAST.z) < 4.5) continue; n++;
    const c = tint[n % tint.length];
    if (n % 4 === 0) { for (let k = 0; k < 3; k++) { const g = new THREE.OctahedronGeometry(.3, 0), s = .6 + r() * 1.1; g.scale(.55 * s, 1.7 * s, .55 * s); g.rotateZ((r() - .5) * .8); g.translate(x + (r() - .5), h + .35 * s, z + (r() - .5)); P.push(paint(g, c)); } }
    else for (let k = 0; k < 2 + (r() * 3 | 0); k++) {
      const s = .35 + r() * .8, px = x + (r() - .5) * 1.4, pz = z + (r() - .5) * 1.4, ph = heightAt(px, pz);
      P.push(limb(px, ph - .05, pz, px, ph + .6 * s, pz, .07 * s, .05 * s, 0xe8f4e8, 6));
      const cap = new THREE.SphereGeometry(.3 * s, 12, 7, 0, TAU, 0, Math.PI * .55); cap.scale(1, .75, 1); cap.translate(px, ph + .55 * s, pz);
      P.push(paint(cap, c, (cc, a, b) => cc.lerp(col(0xffffff), clamp((b - ph - .55 * s) * 2 / s, 0, .5))));
    }
  }
  scene.add(new THREE.Mesh(merge(P), glowM));
  /* grands lotus de lumière sur l'eau */
  const lm = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffd8f4, side: THREE.DoubleSide });
  const lg = lotusGeo();
  for (let i = 0, k = 0; i < 400 && k < 16; i++) {
    const a = r() * TAU, d = 8 + r() * 15, x = BASIN.x + Math.cos(a) * d, z = BASIN.z + Math.sin(a) * d; if (heightAt(x, z) > -1) continue; k++;
    const m = new THREE.Mesh(lg, lm); m.position.set(x, .08, z); m.scale.setScalar(.8 + r() * 1.1); m.rotation.y = r() * TAU; scene.add(m);
  }
  /* le grand arbre aux lanternes, au fond du bassin */
  const tp = findShore(BASIN.x, BASIN.z, 1, -.25, 4), ty = heightAt(tp.x, tp.z) - .3;
  const [trunk, leaves] = broadleaf(0xd9b4ff, false);
  for (const [g, m] of [[trunk, triMat(TEX.bark, { scale: .55, contrast: 2.2 })], [leaves, cardMat(TEX.blossom, .1, .55)]]) { const mesh = new THREE.Mesh(g, m); mesh.position.set(tp.x, ty, tp.z); mesh.scale.setScalar(2.5); mesh.castShadow = true; scene.add(mesh); }
  BLOCKERS.push({ x: tp.x, y: ty + 11, z: tp.z, r: 7 }); addCollider(tp.x, tp.z, 1.4);
  const L = [];
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 2 + r() * 6, y = ty + 5 + r() * 5, x = tp.x + Math.cos(a) * d, z = tp.z + Math.sin(a) * d; L.push(ball(.22, pick([0xffe08a, 0xffb0d8, 0x9ff0ff]), 1, 1.35, 1, x, y, z, 10, 8), limb(x, y + .25, z, x, y + 1.1, z, .015, .015, 0x5a4636, 4)); }
  scene.add(new THREE.Mesh(merge(L), glowM));
  /* la pierre du festin */
  const slab = jitterGeo(new THREE.IcosahedronGeometry(1.25, 2), .1, 21); slab.scale(1, .16, 1);
  const st = new THREE.Mesh(smoothNormals(slab), new THREE.MeshLambertMaterial({ color: 0x9d968a })); st.position.set(FEAST.x, FEAST.y + .06, FEAST.z); st.receiveShadow = true; scene.add(st);
  feastGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite('255,214,110'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); feastGlow.position.set(FEAST.x, FEAST.y + 1.1, FEAST.z); feastGlow.scale.setScalar(4); feastGlow.visible = false; fxScene.add(feastGlow);
  feastLight = new THREE.PointLight(0xffc98a, 0, 18, 1.1); feastLight.position.set(FEAST.x, FEAST.y + 4, FEAST.z); scene.add(feastLight);
  /* le rideau de brume qui ferme le passage */
  const tex = glowSprite('232,226,255');
  for (let i = 0; i < 44; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: .7 }));
    const u = r(), x = 40 + r() * 8, z = -135 + (u - .5) * 30 - 3; s.position.set(x, 1 + r() * 6, z); s.scale.setScalar(8 + r() * 7); s.userData = { x, z, p: r() * TAU }; fxScene.add(s); mist.push(s);
  }
}

/* le Saumon d'Or */
let goldMat = null;
function spawnGold() {
  if (goldFish) return;
  addFish('dore', BASIN.x - 4, BASIN.z, 17); goldFish = prey[prey.length - 1]; goldFish.size = 1.1; goldFish.m.scale.setScalar(1.25);
  goldMat ||= goldMaterial();
  goldFish.m.traverse(o => { if (o.isMesh) o.material = goldMat; });
}
function goldMaterial() { const m = fishMat.clone(); m.onBeforeCompile = fishMat.onBeforeCompile; m.emissive.set(0x8a5600); m.metalness = .5; m.roughness = .28; return m; }
function removeGold() { if (!goldFish) return; goldFish.m.removeFromParent(); prey.splice(prey.indexOf(goldFish), 1); goldFish = null; }

/* remet le monde en accord avec l'avancée de l'histoire */
function syncStory() {
  const q = curQuest();
  if (q.auto) G.active = true;
  if (G.active && q.type === 'gold' && !G.bag.dore) spawnGold(); else if (!goldFish?.alive) removeGold();
  if (feastGlow) feastGlow.visible = q.type === 'final' && G.heistDone;
  const done = G.qi >= QUESTS.length;
  for (const id of ['aty', 'ui']) {
    const n = NPCS[id]; n.hidden = !magicOpen(); n.follow = magicOpen() && !done && !!G.found[id];
    if (done) n.home = { x: id === 'aty' ? 49 : 41, z: 50 };
    if (done && Math.hypot(n.pos.x - n.home.x, n.pos.z - n.home.z) > 20 && !G.cine) n.pos.set(n.home.x, heightAt(n.home.x, n.home.z), n.home.z);
    n.o.group.visible = !n.hidden; if (n.hidden) n.mark.visible = false;
  }
}
function threadText() {
  if (G.qi >= QUESTS.length) return '💛 Aty, Ui et toi : ensemble';
  if (magicOpen()) return '✨ Aty & Ui : la brume est ouverte';
  return '✨ Aty & Ui : indices ' + [1, 5, 10].filter(i => G.qi > i).length + '/3';
}
/* les étapes de la fin s'enchaînent sans passer par un personnage */
function advanceStory() {
  const q = curQuest(); if (q.need) for (const [k, n] of Object.entries(q.need)) if (k !== 'dore') G.bag[k] -= n;
  G.qi++; G.done++; G.friend += 10; G.active = !!curQuest().auto; G.chapter = G.qi;
  SFX.win(); toast(q.card || ('✨ ' + q.t));
  for (let i = 0; i < 60; i++) emit(player.pos.x, player.pos.y + 1.5, player.pos.z, { spread: 1.5, vr: 5, vy: 4, g: 5, life: 1.6, size: .2, color: pick([0xffd479, 0xff8fd0, 0x9ff0ff, 0xc58cff, 0xffffff]) });
  syncStory(); applyRewards(); refreshQuest(); save();
}
function meet(n) {
  G.found[n.id] = true; n.follow = true; SFX.win();
  const other = n.id === 'aty' ? 'ui' : 'aty', both = G.found[other];
  const lines = n.id === 'aty'
    ? ['Tu es là ! Je savais que tu viendrais nous chercher.', 'Le Saumon d’Or tourne dans le bassin, mais il est bien trop vif pour une loutre seule.', both ? 'Ui est déjà avec toi ? Alors à l’eau, tous les trois !' : 'Trouve Ui : ça doit faire la planche quelque part sur le bassin.']
    : ['Hmm… je rêvais d’un saumon. Et de toi !', 'Tu as traversé la brume pour nous ?', both ? 'Aty est là aussi ? Alors on le coince à trois. Allons-y !' : 'Aty est resté près des champignons. Sans nous trois, pas de Saumon d’Or.'];
  let i = 0; const next = () => say(lines[i], [[i < lines.length - 1 ? 'Continuer' : 'En route !', () => { if (++i < lines.length) next(); else { closeDialog(); if (both) advanceStory(); else { refreshQuest(); save(); } } }, 1]]); next();
}
/* Aty et Ui nagent et trottent avec toi, et rabattent le Saumon d'Or */
function updateCompanion(n, dt, time) {
  const P = player, side = n.id === 'aty' ? 1 : -1, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  let tx = P.pos.x - fx * 2.8 + fz * side * 2.1, tz = P.pos.z - fz * 2.8 - fx * side * 2.1, hunting = false;
  const g = goldFish;
  if (g?.alive && P.mode !== 'land' && Math.hypot(g.pos.x - P.pos.x, g.pos.z - P.pos.z) < 22) {
    const a = Math.atan2(g.pos.x - P.pos.x, g.pos.z - P.pos.z) + side * 1.15; tx = g.pos.x + Math.sin(a) * 4; tz = g.pos.z + Math.cos(a) * 4; hunting = true;
    if (Math.hypot(g.pos.x - n.pos.x, g.pos.z - n.pos.z) < 7) g.stam = Math.max(0, g.stam - dt * .025);
  }
  let dx = tx - n.pos.x, dz = tz - n.pos.z, d = Math.hypot(dx, dz);
  if (d > 45) { n.pos.x = tx; n.pos.z = tz; d = 0; dx = dz = 0; }
  const want = d > .8 ? Math.min(hunting ? 9.5 : 11, d * 1.8) : 0; n.v = damp(n.v || 0, want, 4, dt);
  const yaw0 = n.yaw;
  if (n.v > .25 && d > .1) n.yaw += angDiff(n.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 6); else n.yaw += angDiff(n.yaw, P.yaw) * Math.min(1, dt * 2);
  const nx = n.pos.x + Math.sin(n.yaw) * n.v * dt, nz = n.pos.z + Math.cos(n.yaw) * n.v * dt;
  if (heightAt(nx, nz) < 6) { n.pos.x = nx; n.pos.z = nz; }
  pushOut(n.pos, .5);
  const floor = groundAt(n.pos.x, n.pos.z), swim = floor < -.62, under = swim && P.mode === 'under';
  const ty = swim ? clamp(under ? P.pos.y + side * .25 : -.07, floor + .4, -.07) : floor;
  const vy = (ty - n.pos.y); n.pos.y = swim ? damp(n.pos.y, ty, 3, dt) : damp(n.pos.y, ty, 14, dt);
  n.o.group.rotation.y = n.yaw; n.o.body.rotation.x = damp(n.o.body.rotation.x, swim ? clamp(-vy * .35, -.7, .7) : 0, 6, dt);
  const still = n.v < .3;
  n.o.pose(dt, { turn: angDiff(yaw0, n.yaw) / Math.max(dt, .001), speed: n.v, swim, surface: swim && !under, back: swim && !under && still && P.rest, upright: !swim && still && (P.rest || UI.talkingTo === n), talking: UI.talkingTo === n && UI.typing });
  if (swim && !under && n.v > 3 && Math.random() < dt * 6) addRipple(n.pos.x, n.pos.z, 1.5);
}
/* Aty et Ui avant qu'on les retrouve : l'une ou l'autre à sa place */
function updateLost(n, dt, time) {
  const floor = heightAt(n.pos.x, n.pos.z), swim = floor < -.6, d = Math.hypot(player.pos.x - n.pos.x, player.pos.z - n.pos.z), talking = UI.talkingTo === n;
  if (talking || d < 10) n.yaw += angDiff(n.yaw, Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z)) * Math.min(1, dt * 3);
  n.pos.y = swim ? -.07 : groundAt(n.pos.x, n.pos.z); n.o.group.rotation.y = n.yaw; n.o.body.rotation.x = 0;
  n.o.pose(dt, { speed: 0, swim, surface: swim, back: swim && !talking && d > 4, upright: !swim, talking: talking && UI.typing });
  if (Math.random() < dt * 3 && d < 60) emit(n.pos.x, n.pos.y + 1, n.pos.z, { spread: 2, vy: .7, life: 2, size: .15, color: n.id === 'aty' ? 0xffd479 : 0x9fe0ff });
}

function storyContext() {
  if (picnicReady() || azurNeeded()) { const c = azurContext(); if (c && (c.duo || picnicReady())) return c; }
  if (kotaroChasing() && K.state === 'flee' && K.t > 1.3 && K.pos.distanceTo(player.pos) < 3.8) return { label: '✋ Reprendre à Kotaro', fn: catchKotaro };
  if (curQuest().type === 'final' && G.heistDone && !G.cine && Math.hypot(player.pos.x - FEAST.x, player.pos.z - FEAST.z) < 4.5) return { label: '🍣 Partager le Saumon d’Or', fn: startFinale };
  return null;
}
function storyTarget() {
  const q = curQuest(); if (!G.active) return undefined;
  if (q.type === 'enter') return player.pos.x < 40 ? { x: 30, y: 0, z: -122 } : { x: BASIN.x - 20, y: 0, z: BASIN.z - 4 };
  if (q.type === 'find') { const l = ['aty', 'ui'].filter(i => !G.found[i]).map(i => NPCS[i].pos).sort((a, b) => a.distanceTo(player.pos) - b.distanceTo(player.pos)); return l[0] || null; }
  if (q.type === 'gold') return goldFish?.pos || null;
  if (q.type === 'final') return FEAST;
  return undefined;
}

function updateStory(dt, time) {
  const q = curQuest(), P = player.pos;
  /* la brume : un mur tant que les trois lotus manquent */
  if (!magicOpen() && inMagic(P.x, P.z)) {
    if (player.lastFree) P.copy(player.lastFree); else P.x = 36; player.speed = 0; player.lunge = 0;
    if ((mistToast -= dt) <= 0) { mistToast = 6; toast('🌫️ Une brume épaisse te repousse… Il te manque encore le secret pour la traverser.'); }
  } else (player.lastFree ||= new THREE.Vector3()).copy(P);
  mistToast -= dt;
  const open = magicOpen();
  feastLight.intensity = damp(feastLight.intensity, G.cine ? 6 : curQuest().type === 'final' ? 4 : 0, 2, dt);
  for (const s of mist) {
    const u = s.userData; s.position.x = u.x + Math.sin(time * .2 + u.p) * 2.5; s.position.z = u.z + Math.cos(time * .17 + u.p) * 2;
    s.material.opacity = damp(s.material.opacity, open ? 0 : .72, .9, dt); s.visible = s.material.opacity > .02;
  }
  const near = inMagic(P.x, P.z) || (P.x > 30 && magicDist(P.x, P.z) < 30);
  magicK = damp(magicK, near && open ? 1 : 0, .8, dt);
  if (open && Math.hypot(P.x - 110, P.z + 150) < 110) for (let i = 0; i < 2; i++) if (Math.random() < dt * 16) { const x = camera.position.x + rr(-24, 24), z = camera.position.z + rr(-24, 24); if (magicDist(x, z) < 22 || Math.hypot(x - BASIN.x, z - BASIN.z) < 38) emit(x, rr(.3, 6), z, { vr: .5, vy: .25, life: 4.5, size: .16, color: pick([0x9ff0ff, 0xffb0e8, 0xffe38a, 0xc9a0ff]) }); }
  if (q.type === 'enter' && G.active && Math.hypot(P.x - BASIN.x, P.z - BASIN.z) < 52) advanceStory();
  if (q.type === 'gold' && G.active) { if (G.bag.dore) { goldFish.wait = 1e9; advanceStory(); toast('✨ Le Saumon d’Or est à vous ! Rapportez-le à la pierre du festin.'); } else if (!goldFish) spawnGold(); }
  if (goldFish?.alive && Math.random() < dt * 14) emit(goldFish.pos.x, goldFish.pos.y, goldFish.pos.z, { spread: 1.6, vy: .5, life: 1.3, size: .13, color: 0xffd96a });
  if (goldFish && !goldFish.alive) removeGold();
  if (feastGlow?.visible) { feastGlow.scale.setScalar(4 + Math.sin(time * 3) * .5); if (Math.random() < dt * 8) emit(FEAST.x, FEAST.y + .4, FEAST.z, { spread: 1.8, vy: 1.6, life: 1.8, size: .16, color: 0xffd479 }); }
}

/* ===== La scène finale ===== */
const CINE = [
  [null, 'Le soir tombe sur la rivière magique. Le Saumon d’Or brille sur la pierre.'],
  ['Aty', 'Tu as traversé toute la vallée pour nous.'],
  ['Ui', 'On avait juré : le meilleur saumon, à trois ou pas du tout.'],
  [null, 'Première bouchée. Silence. Même la rivière écoute.'],
  ['Aty', 'C’est le meilleur saumon du monde !'],
  ['Ui', 'Non. C’est le meilleur parce qu’on le mange ensemble.'],
  [null, 'Dans les roseaux, Kotaro fait semblant de bouder. On lui gardera l’arête.'],
  [null, 'Au loin, Mamie Nila allume les lanternes. Vous rentrerez tous les trois.']
];
function startFinale() {
  const c = G.cine = { t: 0, i: -1, lt: 0, spin: 0 };
  $('hud').classList.add('hidden'); $('joy').classList.add('hidden'); $('cine').classList.remove('hidden'); $('cineEnd').classList.add('hidden'); $('cineBox').classList.remove('hidden');
  input.clear(); player.rest = false; player.lunge = 0; player.carry?.removeFromParent(); player.carry = null; lockMark.visible = false; G.bag.dore = 0;
  /* la caméra reste côté bassin, les trois convives en face d'elle */
  c.spin = Math.atan2(BASIN.x - FEAST.x, BASIN.z - FEAST.z);
  const seats = [[player, c.spin + Math.PI], [NPCS.aty, c.spin + Math.PI + .88], [NPCS.ui, c.spin + Math.PI - .88]];
  for (const [who, a] of seats) {
    const x = FEAST.x + Math.sin(a) * 1.55, z = FEAST.z + Math.cos(a) * 1.55, o = who === player ? player.otter : who.o;
    who.pos.set(x, Math.max(heightAt(x, z), FEAST.y - .1), z); who.yaw = a + Math.PI; o.group.position.copy(who.pos); o.group.rotation.y = who.yaw; o.body.rotation.x = 0; o.group.visible = true;
  }
  player.mode = 'land'; player.speed = 0; NPCS.aty.mark.visible = NPCS.ui.mark.visible = false;
  c.fish = fishModel('saumon'); c.fish.traverse(o => { if (o.isMesh) o.material = goldMat || (goldMat = goldMaterial()); });
  c.fish.position.set(FEAST.x, FEAST.y + .5, FEAST.z); c.fish.rotation.order = 'YXZ'; c.fish.rotation.set(0, c.spin + Math.PI / 2, 1.2); scene.add(c.fish);
  feastGlow.visible = true;
  /* Kotaro n'est pas invité, mais il regarde de loin */
  { const a = c.spin + Math.PI + .28, x = FEAST.x + Math.sin(a) * 6, z = FEAST.z + Math.cos(a) * 6; kHide(); K.pos.set(x, Math.max(heightAt(x, z), -.07), z); K.o.group.rotation.y = a + Math.PI; K.o.body.rotation.x = 0; K.o.group.visible = true; }
  SFX.quest(); cineNext(); updateCamera(.016, 0, true);
}
function cineNext() {
  const c = G.cine; if (!c) return; if (c.type === 'picnic') return picnicNext(); if (c.type === 'duo') return duoTap(); c.i++; c.lt = 0;
  if (c.i >= CINE.length) { $('cineBox').classList.add('hidden'); $('cineEnd').classList.remove('hidden'); return; }
  const [who, text] = CINE[c.i]; $('cineWho').textContent = who || ''; $('cineText').textContent = text;
  if (who) SFX.squeak(who === 'Ui' ? .8 : 1.25); else SFX.pop();
  if (c.i === 4) SFX.win();
}
function updateCine(dt, time) {
  const c = G.cine; if (c.type === 'picnic') return updatePicnic(dt); if (c.type === 'duo') return updateDuo(dt); c.t += dt; c.lt += dt; feastLight.intensity = damp(feastLight.intensity, 6, 3, dt); if (c.lt > 5.5 && c.i < CINE.length) cineNext();
  for (const who of [player, NPCS.aty, NPCS.ui]) { const o = who === player ? player.otter : who.o; if (c.i >= 3 && !o.food) { o.setFood('dore'); o.eatClock = who === player ? 0 : who === NPCS.aty ? .9 : 1.9; } o.pose(dt, { upright: true, eat: c.i >= 3 }); }
  K.o.pose(dt, { upright: true });
  const left = clamp(1 - (c.t - 16) / 22, .35, 1); c.fish.scale.setScalar(1.35 * left); feastGlow.scale.setScalar(1.9 + Math.sin(c.t * 3) * .15); feastGlow.position.y = FEAST.y + .45; feastGlow.material.opacity = .35;
  if (c.i >= 3 && Math.random() < dt * 4) SFX.eat();
  if (Math.random() < dt * 9) emit(FEAST.x, FEAST.y + .6, FEAST.z, { spread: 3.5, vy: .8, life: 2.5, size: .15, color: pick([0xffd479, 0xffb0e8, 0x9ff0ff]) });
  if (c.i >= 4 && Math.random() < dt * 3) { const x = FEAST.x + rr(-12, 12), z = FEAST.z + rr(-12, 12), y = rr(6, 12), k = pick([0xffd479, 0xff8fd0, 0x9ff0ff, 0xc58cff]); for (let i = 0; i < 34; i++) emit(x, y, z, { vr: 7, vy: (Math.random() - .5) * 7, g: 2.5, life: 1.6, size: .26, color: k }); SFX.pop(); }
}
function cineCamera(dt, snap) {
  if (G.cine.type === 'picnic') return picnicCamera(dt, snap);
  if (G.cine.type === 'duo') return duoCamera(dt, snap);
  const c = G.cine, portrait = camera.aspect < .8, d = portrait ? 7.6 : 6, a = c.spin + Math.sin(c.t * .16) * .07;
  camPos.set(FEAST.x + Math.sin(a) * d, FEAST.y + 3.5 + Math.sin(c.t * .13) * .3, FEAST.z + Math.cos(a) * d);
  camPos.y = Math.max(camPos.y, heightAt(camPos.x, camPos.z) + .8);
  camTarget.set(FEAST.x, FEAST.y + (portrait ? .45 : .6), FEAST.z);
  const fov = portrait ? 55 : 44; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (snap) camera.position.copy(camPos); else camera.position.lerp(camPos, 1 - Math.exp(-4 * dt));
  camera.lookAt(camTarget);
}
function endFinale() {
  const c = G.cine; if (!c) return; G.cine = null; c.fish.removeFromParent(); kHide(); for (const o of [player.otter, NPCS.aty.o, NPCS.ui.o]) o.setFood(null); removeGold(); feastGlow.material.opacity = 1; feastGlow.position.y = FEAST.y + 1.1;
  $('cine').classList.add('hidden'); $('hud').classList.remove('hidden'); if (MOBILE) $('joy').classList.remove('hidden');
  player.food = 100; player.energy = 100; G.active = false; G.qi++; G.done++;
  syncStory(); applyRewards(); refreshQuest(); save();
  toast('💛 Aty et Ui t’attendent près du terrier. La vallée reste à vous.');
}
$('cineBox').onclick = () => { if (G.cine?.lt > .6) cineNext(); };
$('cineBtn').onclick = endFinale;
/* menu : rejoindre directement le dernier chapitre */
function skipToMagic() {
  G.qi = 12; G.done = 12; G.active = true; G.prog = 0; G.found = {}; G.heist = false; G.heistDone = false; kHide(); K.wait = 6; G.hide = false; endRace(); G.bag.dore = 0; removeGold();
  player.pos.set(24, -.07, -100); player.yaw = 2.6; player.lastFree = null; player.mode = 'surface'; cam.yaw = player.yaw + Math.PI;
  for (const id of ['aty', 'ui']) { const n = NPCS[id]; placeLost(n); }
  G.chapter = 12; syncStory(); applyRewards(); refreshQuest(); save(); camTarget.copy(player.pos); updateCamera(.016, 0, true);
  toast('✨ La brume s’ouvre : remonte vers le nord et suis l’eau qui brille.');
}
function lostSpot(id) { return id === 'aty' ? findShore(108, -156, .35, -1, 2.6) : { x: BASIN.x + 7, z: BASIN.z - 9 }; }
function placeLost(n) { const s = lostSpot(n.id); n.home = { x: s.x, z: s.z }; n.pos.set(s.x, heightAt(s.x, s.z) < -.6 ? -.07 : heightAt(s.x, s.z), s.z); n.v = 0; }
