/* ===== La pêche à deux : Azur plonge dans le banc, le gardon jaillit, la loutre l'attrape au vol ===== */
/* DUO_T : durée du vol du gardon. Autour du bond idéal le temps ralentit : le bouton passe au vert
   et reste vert plus d'une seconde. Un appui trop tôt ne coûte rien. */
const JUMP_T = .22, DUO_T = 1.7, EARLY = .3, LATE = .12;
const duoSlow = c => c.miss > 1 ? .18 : .28;
function duoRing(color, width) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.stroke();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false })); m.renderOrder = 23; m.visible = false; fxScene.add(m); return m;
}
let duoRings = null, duoSilver = null;
const duoSay = text => { $('duoText').textContent = text; };
function duoShout(text) { const m = $('duoMsg'); m.textContent = text; m.classList.add('on'); clearTimeout(duoShout.timer); duoShout.timer = setTimeout(() => m.classList.remove('on'), 850); }
const duoCount = () => { const n = G.bag.gardon || 0, m = azurCount(); $('duoCount').textContent = '🐟'.repeat(Math.min(n, m)) + '○'.repeat(Math.max(0, m - n)); };
/* une place dans l'eau à quelques pas du banc, le plus près possible de la loutre */
function duoSpot(sx, sz) {
  const a0 = Math.atan2(player.pos.x - sx, player.pos.z - sz);
  for (const r of [3.4, 2.8, 4.2]) for (let k = 0; k < 24; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .262, x = sx + Math.sin(a) * r, z = sz + Math.cos(a) * r; if (groundAt(x, z) < -.66) return { x, z }; }
  return null;
}
/* le gros bouton dit quoi faire : attendre (rond qui se referme) ou bondir (vert) */
function duoButton(state, k = 0) {
  const b = $('duoHop'); if (b.dataset.s !== state) { b.dataset.s = state; b.textContent = state === 'go' ? 'Hop !' : 'Attends…'; }
  b.style.setProperty('--k', k.toFixed(3));
}
function startDuo() {
  if (G.cine || !azurNeeded() || !A.target?.alive) return;
  const P = player, sx = A.target.pos.x, sz = A.target.pos.z;
  const spot = duoSpot(sx, sz), a = Math.atan2(P.pos.x - sx, P.pos.z - sz);
  if (!spot && !inWater()) return;
  const O = new THREE.Vector3(spot ? spot.x : P.pos.x, -.07, spot ? spot.z : P.pos.z), S = new THREE.Vector3(sx, -.2, sz);
  if (!spot) S.set(P.pos.x - Math.sin(a) * 3.4, -.2, P.pos.z - Math.cos(a) * 3.4);
  const f = new THREE.Vector3(S.x - O.x, 0, S.z - O.z).normalize();
  const C = new THREE.Vector3(O.x + f.x * 1.15, 1.55, O.z + f.z * 1.15), E = new THREE.Vector3(O.x - f.x * 1.5, -.2, O.z - f.z * 1.5);
  const uc = flatDist(S, C) / flatDist(S, E), H = (C.y + .2) / (4 * uc * (1 - uc));
  /* caméra de profil, du côté le plus dégagé, légèrement derrière la loutre */
  const mid = new THREE.Vector3((S.x + O.x) / 2, 1.1, (S.z + O.z) / 2);
  let side = null, score = 1e9;
  for (const s of [1, -1]) for (const back of [.45, .15, .9]) {
    const dx = -f.z * s - f.x * back, dz = f.x * s - f.z * back, l = Math.hypot(dx, dz); let v = back === .45 ? 0 : .3;
    for (let d = 2; d <= 11; d += 1.5) { const x = mid.x + dx / l * d, z = mid.z + dz / l * d; v += Math.max(0, heightAt(x, z) - .6 - d * .12); for (const b of BLOCKERS) if (Math.hypot(x - b.x, z - b.z) < b.r && Math.abs(b.y - 3) < b.r + 1) v += 1.5; }
    if (v < score) { score = v; side = new THREE.Vector3(dx / l, 0, dz / l); }
  }
  const fish = fishModel('gardon'); fish.scale.setScalar(1.7); fish.visible = false; scene.add(fish);
  /* au soleil, ses écailles d'argent étincellent */
  duoSilver ||= (() => { const m = fishMat.clone(); if (m.emissive) m.emissive.set(0x3d5058); return m; })();
  fish.traverse(m => { if (m.isMesh) m.material = duoSilver; });
  G.cine = { type: 'duo', t: 0, S, O, C, E, f, H, uc, side, mid, fish, phase: 'rise', pt: 0, miss: 0, round: 0, tap: null, mouth: null, hopFrom: new THREE.Vector3(), hopTo: new THREE.Vector3(), from: A.pos.clone() };
  duoRings ||= [duoRing('#ffd153', 10), duoRing('#ffffff', 7)];
  $('hud').classList.add('hidden'); $('joy').classList.add('hidden'); $('prompt').classList.add('hidden'); $('duo').classList.remove('hidden');
  input.clear(); kHide(); P.rest = false; P.lunge = 0; P.speed = 0; P.showT = 0; P.vy = 0; P.mode = 'surface'; P.carry?.removeFromParent(); P.carry = null; lockMark.visible = false; stopEating();
  P.pos.copy(O); P.yaw = Math.atan2(f.x, f.z); P.air = 100;
  duoCount(); duoButton('wait'); duoSay('Quand le bouton passe au vert : Hop !'); azurSay('Regarde bien l’eau…'); updateCamera(.016, 0, true);
}
function duoPhase(c, phase) { c.phase = phase; c.pt = 0; }
function duoTap() {
  const c = G.cine; if (!c || c.type !== 'duo' || c.phase !== 'leap' || c.tap !== null || c.lost || c.pt < c.lock) return;
  const b = $('duoHop'), tPass = c.uc * DUO_T;
  if (c.ft < tPass - EARLY) {
    /* trop tôt : la loutre ne part pas, on attend juste un instant */
    c.lock = c.pt + .25; b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 250); duoSay('Attends le vert…'); SFX.pop(); return;
  }
  c.tap = c.pt; c.ftTap = c.ft; c.perfect = Math.abs(c.ft - tPass) < .08; const o = player.otter; b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 120);
  /* la gueule arrive exactement là où sera le gardon à la fin du bond */
  o.group.position.copy(c.O); o.body.rotation.x = -.85; o.group.updateMatrixWorld(true);
  const m = o.mouth.getWorldPosition(new THREE.Vector3()).sub(o.group.position);
  c.hopFrom.copy(c.O); duoFishAt(c, (c.ftTap + JUMP_T * duoSlow(c)) / DUO_T, c.hopTo).sub(m); SFX.splash(); splash(c.O.x, c.O.z, .9);
}
function duoFishAt(c, u, out) { out.set(lerp(c.S.x, c.E.x, u), -.2 + 4 * c.H * u * (1 - u), lerp(c.S.z, c.E.z, u)); return out; }
function updateDuo(dt) {
  const c = G.cine, P = player, o = P.otter; c.t += dt; c.pt += dt;
  const T = DUO_T, tPass = c.uc * T, open = tPass - EARLY;
  let y = -.07 + Math.sin(c.t * 2.4) * .025, x = c.O.x, z = c.O.z, pitch = 0, hop = false;
  /* Azur : monte, plane au-dessus du banc, pique, puis fait la fête */
  const above = V1.set(c.S.x, 4, c.S.z), up = c.round || c.miss ? .45 : .9;
  if (c.phase === 'rise') {
    const k = smooth(0, 1, c.pt / (up * .8)); A.pos.lerpVectors(c.from, above, k); A.pos.y += Math.sin(c.t * 9) * .06 * k;
    if (Math.random() < dt * 5) addRipple(c.S.x + rr(-.5, .5), c.S.z + rr(-.5, .5), 1.6);
    if (c.pt > up) { duoPhase(c, 'dive'); c.from.copy(A.pos); SFX.chirp(); }
  } else if (c.phase === 'dive') {
    const k = Math.min(1, c.pt / .3); A.pos.set(c.S.x, lerp(c.from.y, -.4, k * k), c.S.z);
    for (let i = 0; i < 3; i++) emit(A.pos.x, A.pos.y + .5, A.pos.z, { spread: .3, vy: .6, life: .55, size: .17, color: pick([0x3fe0e8, 0x9ff4ff, 0xffffff]) });
    if (k >= 1) {
      duoPhase(c, 'leap'); c.tap = null; c.caught = false; c.lost = false; c.ft = 0; c.lock = 0; c.fish.visible = true; SFX.splash(); splash(c.S.x, c.S.z, 1.7);
      for (let i = 0; i < 40; i++) { const q = i / 40 * TAU; emit(c.S.x + Math.cos(q) * .5, .1, c.S.z + Math.sin(q) * .5, { vr: 1.2, vy: 4.6, g: 11, life: .9, size: .17, color: 0xeafcff }); }
    }
  } else {
    const k = 1 - Math.exp(-5 * dt); A.pos.x = lerp(A.pos.x, c.S.x + Math.sin(c.t * 3) * 1.2, k); A.pos.y = lerp(A.pos.y, 3.5 + Math.sin(c.t * 5) * .2, k); A.pos.z = lerp(A.pos.z, c.S.z + Math.cos(c.t * 3) * 1.2, k);
  }
  /* le gardon jaillit en arc, et la loutre bondit */
  if (c.phase === 'leap') {
    /* le temps du gardon : au ralenti tant qu'on peut le saisir */
    if (c.tap !== null) c.ft = c.ftTap + duoSlow(c) * Math.min(c.pt - c.tap, JUMP_T);
    else c.ft += dt * (!c.lost && c.ft >= open ? duoSlow(c) : 1);
    const u = c.ft / T;
    if (c.tap !== null) {
      const k = (c.pt - c.tap) / JUMP_T;
      if (k <= 1) { const e = Math.sin(clamp(k, 0, 1) * Math.PI / 2); x = lerp(c.hopFrom.x, c.hopTo.x, e); y = lerp(c.hopFrom.y, c.hopTo.y, e); z = lerp(c.hopFrom.z, c.hopTo.z, e); pitch = -.85; hop = true; }
      else {
        if (!c.caught) {
          c.caught = true; c.miss = 0; c.round++; G.bag.gardon = (G.bag.gardon || 0) + 1; duoCount();
          const cm = Math.round(rr(17, 30)); if (cm > (G.best.gardon || 0)) G.best.gardon = cm;
          duoShout(c.perfect ? '✨ Parfait !' : 'Attrapé !'); duoSay(c.perfect ? 'Quel saut ! Azur en reste bec ouvert.' : 'Joli ! Un gardon de ' + cm + ' cm.'); SFX.win(); SFX.chirp(); burstAt(c.C);
          c.mouth = fishModel('gardon'); c.mouth.scale.setScalar(.62); c.mouth.rotation.set(0, Math.PI / 2, 0); o.mouth.add(c.mouth); c.fish.visible = false; save();
        }
        const k2 = Math.min(1, (c.pt - c.tap - JUMP_T) / .42); x = lerp(c.hopTo.x, c.O.x, k2); z = lerp(c.hopTo.z, c.O.z, k2); y = lerp(c.hopTo.y, -.07, k2 * k2); pitch = lerp(-.85, .5, k2); hop = k2 < 1;
        if (k2 >= 1 && !c.landed) { c.landed = true; splash(c.O.x, c.O.z, 1.1); SFX.splash(); }
      }
    } else if (c.ft > tPass + LATE && !c.lost) { c.lost = true; c.miss++; duoShout('Il file !'); duoSay('Pas grave, Azur recommence.'); SFX.bad(); }
    if (!c.caught) {
      if (u < 1) {
        duoFishAt(c, u, c.fish.position); duoFishAt(c, u + .03, V2); c.fish.lookAt(V2); c.fish.children[1].rotation.y = Math.sin(c.t * 30) * .6;
        if (Math.random() < dt * 40) emit(c.fish.position.x, c.fish.position.y, c.fish.position.z, { spread: .3, vy: -.3, g: 6, life: .6, size: .1, color: pick([0xffffff, 0xcdeeff, 0xfff2a8]) });
      } else if (c.fish.visible) { c.fish.visible = false; splash(c.E.x, c.E.z, .7); SFX.splash(); }
    }
    const done = c.tap !== null ? c.pt > c.tap + JUMP_T + .8 : c.ft > T + .25;
    if (done) {
      c.mouth?.removeFromParent(); c.mouth = null; c.fish.visible = false; c.tap = null; c.landed = false;
      if (!azurNeeded()) return endDuo(true);
      duoPhase(c, 'rise'); c.from.copy(A.pos); duoSay(c.miss ? 'Touche dès que le bouton devient vert.' : 'Encore un !');
    }
  }
  /* le rond doré marque l'endroit ; le blanc se referme, puis tout passe au vert */
  const [gold, white] = duoRings, live = c.phase === 'leap' && c.tap === null && !c.lost, go = live && c.ft >= open, left = live ? clamp(1 - c.ft / open, 0, 1) : 1;
  gold.visible = c.phase !== 'rise' && !c.caught && !c.lost && c.tap === null; white.visible = live && !go;
  gold.position.copy(c.C); white.position.copy(c.C); gold.material.color.set(go ? 0x8dff6a : 0xffffff);
  gold.scale.setScalar(go ? 1.35 + Math.sin(c.t * 14) * .1 : 1.15); white.scale.setScalar(1.15 + left * 2.5);
  duoButton(go ? 'go' : 'wait', live && !go ? left : 0);
  P.pos.set(x, y, z); o.group.position.copy(P.pos); o.group.rotation.y = P.yaw; o.body.rotation.x = damp(o.body.rotation.x, pitch, 18, dt);
  o.pose(dt, { swim: true, surface: !hop, speed: hop ? 10 : .6 });
  A.yaw = Math.atan2(c.O.x - A.pos.x, c.O.z - A.pos.z); A.g.rotation.y = A.yaw; A.g.visible = true; A.mark.visible = false; azurPose(c.t, c.phase === 'dive' ? 'dive' : 'fly');
  if (c.phase === 'rise') A.body.rotation.x = .35;
}
function duoCamera(dt, snap) {
  const c = G.cine, portrait = camera.aspect < .8, d = portrait ? 11.2 : 8.8;
  camPos.set(c.mid.x + c.side.x * d, portrait ? 3.5 : 2.7, c.mid.z + c.side.z * d); camPos.y = Math.max(camPos.y, heightAt(camPos.x, camPos.z) + .8);
  camTarget.set(c.mid.x, portrait ? 1.35 : 1.8, c.mid.z);
  const fov = portrait ? 56 : 46; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (snap) camera.position.copy(camPos); else camera.position.lerp(camPos, 1 - Math.exp(-4 * dt));
  camera.lookAt(camTarget);
}
function endDuo(done) {
  const c = G.cine; if (!c || c.type !== 'duo') return; G.cine = null;
  c.fish.removeFromParent(); c.mouth?.removeFromParent(); for (const m of duoRings) m.visible = false;
  $('duo').classList.add('hidden'); $('duoMsg').classList.remove('on'); $('hud').classList.remove('hidden'); if (MOBILE) $('joy').classList.remove('hidden');
  player.pos.copy(c.O); player.mode = 'surface'; player.otter.body.rotation.x = 0; cam.yaw = player.yaw + Math.PI; cam.pitch = .3; A.cool = 1; refreshQuest(); save();
  if (done) { A.full = true; SFX.quest(); startPicnic(); } else updateCamera(.016, 0, true);
}
$('duo').addEventListener('pointerdown', e => { if (e.target.id !== 'duoQuit') { e.preventDefault(); duoTap(); } });
$('duoQuit').onclick = () => endDuo(false);
