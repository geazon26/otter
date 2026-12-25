/* ===== Kotaro, le chapardeur : il vole, éclabousse, et se laisse toujours rattraper ===== */
const K = { state: 'off', o: null, pos: null, yaw: 0, v: 0, t: 0, stam: 1, item: null, heist: false, qi: -1, seen: -1, wait: 6, taunt: 0, mark: null };
const kotaroChasing = () => K.state === 'rush' || K.state === 'flee';

function buildKotaro() {
  const o = K.o = new Otter({ fur: 0x3d332d, cream: 0xd9c5a2, paw: 0x241c18, scarf: 0xb8232f, scale: 1.1 });
  /* sourcils en accent : l'air de préparer un mauvais coup */
  const brow = new THREE.MeshBasicMaterial({ color: 0x120c0a });
  o.eyes.forEach((e, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.095, .022, .022), brow); b.position.set(0, .053, .022); b.rotation.z = i ? .48 : -.48; e.add(b); });
  K.pos = o.group.position; o.group.visible = false; scene.add(o.group);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#e0483c'; g.strokeStyle = '#3a0c08'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.fill(); g.stroke();
  g.font = '64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('😼', 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  K.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); K.mark.scale.setScalar(1.2); K.mark.renderOrder = 21; K.mark.visible = false; fxScene.add(K.mark);
}
const kSay = text => toast('😼 Kotaro : « ' + text + ' »');
/* un endroit où il peut aller */
function kFree(x, z) { return heightAt(x, z) < 6 && Math.abs(x) < 185 && z > -270 && z < 275 && !(!magicOpen() && inMagic(x, z)) && (!K.heist || Math.hypot(x - BASIN.x, z - BASIN.z) < 46); }
function kSpawn(dist) {
  const P = player, wet = groundAt(P.pos.x, P.pos.z) < -.62; let spot = null;
  for (let i = 0; i < 24; i++) {
    const a = P.yaw + Math.PI + (i % 2 ? 1 : -1) * (.5 + (i >> 1) * .24), d = dist * (1 - (i % 5) * .1), x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d;
    if (!kFree(x, z)) continue; spot ||= { x, z }; if ((heightAt(x, z) < -.62) === wet) { spot = { x, z }; break; }
  }
  spot ||= { x: P.pos.x, z: P.pos.z };
  const floor = heightAt(spot.x, spot.z); K.pos.set(spot.x, floor < -.62 ? -.07 : floor, spot.z);
  K.yaw = Math.atan2(P.pos.x - spot.x, P.pos.z - spot.z); K.v = 0; K.t = 0; K.o.group.visible = true;
  if (floor < -.62) { splash(spot.x, spot.z, 1); SFX.splash(); }
}
function kSteal(item, heist) { K.item = item; K.heist = heist; K.state = 'rush'; K.qi = G.qi; K.stam = 1; kSpawn(heist ? 11 : 13); SFX.squeak(.75); }
function kGrab() {
  const k = K.item;
  if (!K.heist) { if (!(G.bag[k] > 0)) { kLeave(); return; } G.bag[k]--; } else G.heist = true;
  K.state = 'flee'; K.t = 0; K.stam = 1; K.taunt = 6; K.o.setFood(k); SFX.bad(); burstAt(K.pos);
  kSay(K.heist ? 'Le Saumon d’Or ? Il est à MOI maintenant !' : pick(['C’est à toi, ça ? Plus maintenant !', 'Merci pour le casse-croûte !', 'Trop lent, moustache molle !']));
  if (K.heist) toast('✨ Rattrape Kotaro ! Aty et Ui sont avec toi.');
  refreshQuest(); save();
}
function catchKotaro() {
  if (K.state !== 'flee' || K.t < 1.3) return;
  const k = K.item;
  if (K.heist) { G.heist = false; G.heistDone = true; } else G.bag[k] = (G.bag[k] || 0) + 1;
  SFX.win(); burstAt(K.pos); splash(K.pos.x, K.pos.z, .4);
  kSay(K.heist ? 'D’accord, d’accord… Gardez-moi au moins l’arête !' : pick(['Aïe ! Bon, bon, je le rends.', 'C’était juste pour voir si tu savais courir…', 'La prochaine fois, tu ne me verras même pas !']));
  toast(`${ITEMS[k].ic} ${ITEMS[k].n} récupéré !`);
  K.item = null; kLeave(); refreshQuest(); save();
}
function kLeave() { K.state = 'leave'; K.t = 0; K.heist = false; K.o.setFood(null); }
function kHide() { K.state = 'off'; K.o.group.visible = false; K.mark.visible = false; K.item = null; K.heist = false; K.o.setFood(null); }
function burstAt(p) { for (let i = 0; i < 30; i++) emit(p.x, p.y + .8, p.z, { spread: 1, vr: 4, vy: 3, g: 7, life: .9, size: .17, color: pick([0xff7a5a, 0xffd479, 0xffffff]) }); }
/* il saute dans le tas et fait fuir les poissons, ou t'arrose en pleine course */
function kSplash(x, z) {
  K.state = 'leave'; K.t = 0; K.qi = G.qi; K.heist = false; K.item = null; K.pos.set(x, -.07, z); K.yaw = Math.atan2(x - player.pos.x, z - player.pos.z); K.v = 7; K.o.group.visible = true;
  splash(x, z, 1.6); SFX.splash(); SFX.squeak(.75);
  for (const f of prey) if (f.alive && f.fish && f.type !== 'dore' && Math.hypot(f.pos.x - x, f.pos.z - z) < 11) { f.stam = 1; f.dodge = .9; f.dodgeYaw = Math.atan2(f.pos.x - x, f.pos.z - z); }
}

/* quand intervient-il ? seulement pendant les pêches en mer (au plus une fois par mission) et pour le Saumon d'Or */
const SEA_CATCH = ['moule', 'algue', 'saumon'];
const seaMission = q => !!q.need && !q.need.dore && Object.keys(q.need).some(k => SEA_CATCH.includes(k));
function kPlan(dt) {
  if (UI.open || G.cine || Den.active) return;
  const q = curQuest(), P = player;
  if (q.type === 'final') {
    if (G.heistDone) return;
    if (G.heist) { kSteal('dore', true); K.state = 'flee'; K.stam = .8; K.o.setFood('dore'); return; }
    if ((K.wait -= dt) <= 0) { K.wait = 8; kSteal('dore', true); }
    return;
  }
  if (!G.active || G.qi === K.qi || !seaMission(q)) return;
  /* il ne rôde qu'au bord de la mer */
  if (P.pos.z < coastZ(P.pos.x) - 25) { K.wait = 6; return; }
  const have = Object.keys(q.need).filter(k => G.bag[k] > 0 && SEA_CATCH.includes(k));
  if (!have.length) {
    /* les saumons : un plongeon dans le tas avant la première prise */
    const t = q.need.saumon && K.seen !== G.qi ? fishTarget() : null;
    if (t && t.type === 'saumon' && t.pos.distanceTo(P.pos) < 9) { K.seen = G.qi; const qi = K.qi; kSplash(t.pos.x, t.pos.z); K.qi = qi; kSay('Oups ! Tes poissons sont partis !'); }
    K.wait = 5; return;
  }
  if (P.lunge > 0 || P.showT > 0 || P.eatT > 0) return;
  if ((K.wait -= dt) <= 0) { K.wait = rr(5, 9); kSteal(pick(have), false); }
}

function updateKotaro(dt, time) {
  const P = player;
  if (K.state === 'off') { kPlan(dt); return; }
  /* il attend poliment pendant une discussion ou un menu */
  if (G.cine || (UI.open && kotaroChasing())) return;
  /* la mission a changé pendant la poursuite : il rend son butin et file */
  if (kotaroChasing() && !K.heist && K.qi !== G.qi) { if (K.state === 'flee') G.bag[K.item] = (G.bag[K.item] || 0) + 1; kLeave(); }
  K.t += dt;
  const d = Math.hypot(P.pos.x - K.pos.x, P.pos.z - K.pos.z), wet = heightAt(K.pos.x, K.pos.z) < -.62;
  let want = K.yaw, sp = 0;
  if (K.state === 'rush') {
    want = Math.atan2(P.pos.x - K.pos.x, P.pos.z - K.pos.z); sp = 13;
    if (d < 1.9) kGrab(); else if (K.t > 6) kHide();
  } else if (K.state === 'flee') {
    K.stam = Math.max(0, K.stam - dt * (K.heist ? .065 : .08));
    for (const id of ['aty', 'ui']) if (NPCS[id].follow && NPCS[id].pos.distanceTo(K.pos) < 4) K.stam = Math.max(0, K.stam - dt * .12);
    const far = d > 24;
    sp = far ? 0 : lerp(wet ? 5 : 3.6, wet ? 10.3 : 8.5, K.stam);
    want = far ? Math.atan2(P.pos.x - K.pos.x, P.pos.z - K.pos.z) : Math.atan2(K.pos.x - P.pos.x, K.pos.z - P.pos.z) + Math.sin(K.t * 2.6) * .9;
    if ((K.taunt -= dt) <= 0) { K.taunt = 9; kSay(far ? 'Alors, on traîne ?' : K.stam < .35 ? 'Pfff… attends… j’ai un point de côté…' : 'Tu ne m’auras pas !'); }
    /* une seconde d'avance, le temps de détaler */
    if (K.t > 1.3 && d < 1.9 && Math.abs(P.pos.y - K.pos.y) < 2.2) { catchKotaro(); return; }
    if (!K.heist && K.t > 45) { kSay('Salut ! Je garde le souvenir.'); toast(`${ITEMS[K.item].ic} Kotaro a filé avec. Il faudra en trouver un autre.`); kLeave(); refreshQuest(); save(); }
  } else {
    want = Math.atan2(K.pos.x - P.pos.x, K.pos.z - P.pos.z); sp = 9;
    if (K.t > 3.5 || d > 40) { kHide(); return; }
  }
  if (sp > 0) {
    const ok = a => kFree(K.pos.x + Math.sin(a) * 3.5, K.pos.z + Math.cos(a) * 3.5);
    if (K.state !== 'rush' && !ok(want)) for (const off of [.7, -.7, 1.4, -1.4, 2.1, -2.1, Math.PI]) if (ok(want + off)) { want += off; break; }
  }
  const yaw0 = K.yaw; K.yaw += angDiff(K.yaw, want) * Math.min(1, dt * 6);
  K.v = damp(K.v, sp, 5, dt);
  const nx = K.pos.x + Math.sin(K.yaw) * K.v * dt, nz = K.pos.z + Math.cos(K.yaw) * K.v * dt;
  if (K.state === 'rush' || kFree(nx, nz)) { K.pos.x = nx; K.pos.z = nz; }
  pushOut(K.pos, .5);
  const floor = groundAt(K.pos.x, K.pos.z), swim = floor < -.62, under = swim && P.mode === 'under' && K.state !== 'leave';
  const ty = swim ? clamp(under ? P.pos.y : -.07, floor + .4, -.07) : floor, vy = ty - K.pos.y;
  K.pos.y = damp(K.pos.y, ty, swim ? 3 : 14, dt);
  K.o.group.rotation.y = K.yaw; K.o.body.rotation.x = damp(K.o.body.rotation.x, swim ? clamp(-vy * .35, -.7, .7) : 0, 6, dt);
  K.o.pose(dt, { turn: angDiff(yaw0, K.yaw) / Math.max(dt, .001), speed: K.v, swim, surface: swim && !under, upright: !swim && K.v < .4 });
  K.o.setFur(camera.position.distanceTo(K.pos) < 22 ? .5 : .25);
  if (swim && !under && K.v > 3 && Math.random() < dt * 9) addRipple(K.pos.x, K.pos.z, 1.7);
  K.mark.visible = kotaroChasing(); K.mark.position.set(K.pos.x, K.pos.y + 2.3 + Math.sin(time * 6) * .15, K.pos.z);
}
