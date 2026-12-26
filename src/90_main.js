/* ===== La loutre du joueur ===== */
const player = { otter: null, pos: null, yaw: -1.9, speed: 0, vx: 0, vz: 0, vy: 0, mode: 'land', food: 80, energy: 100, air: 100, rest: false, lunge: 0, cool: 0, slideT: 0, slideCool: 0, showT: 0, target: null, seen: null, dir: new THREE.Vector3(0, 0, 1), carry: null, carryT: 0, stepT: 0, crowned: false };
function toggleRest() {
  if (UI.open) return; player.rest = !player.rest; if (player.rest) { player.speed = 0; SFX.squeak(1.1); toast(player.mode === 'land' ? '🪨 Tu jongles avec ton galet…' : '🦦 Tu fais la planche. Quel délice.'); }
}
function context() {
  if (player.eatT > 0) return null;
  const p = player.pos, sc = storyContext(); if (sc) return sc;
  for (const n of Object.values(NPCS)) if (!n.hidden && !n.follow && n.pos.distanceTo(p) < 3.6) return { label: G.hide && n.id === 'nila' ? 'Trouvée !' : 'Parler à ' + n.name, fn: () => openDialog(n) };
  /* tant qu'on ne le connaît pas, Azur passe avant tout le reste */
  const az = azurContext(); if (az && azurNeeded() && !G.azur) return az;
  let best = null, bd = 2.9;
  for (const h of harvest) { if (!h.alive) continue; const d = Math.hypot(h.pos.x - p.x, (h.pos.y + .3 - p.y) * .8, h.pos.z - p.z) - (h.type === 'lotus' ? 1.2 : 0); if (d < bd) { bd = d; best = h; } }
  if (best) return { label: 'Ramasser : ' + ITEMS[best.type].n, fn: () => take(best) };
  const fish = fishTarget();
  if (fish) return { label: 'Bondir : ' + ITEMS[fish.type].n, fn: () => startLunge(fish) };
  bd = 4.6;
  for (const f of prey) { if (!f.alive || (f.fish && !inWater())) continue; const d = Math.hypot(f.pos.x - p.x, (f.pos.y - p.y) * .9, f.pos.z - p.z); if (d < bd) { bd = d; best = f; } }
  if (best) return { label: 'Attraper : ' + ITEMS[best.type].n, fn: () => startLunge(best) };
  if (az) return az;
  if (Math.hypot(p.x - (HOME.x - 5.4), p.z - HOME.z) < 3.6) return { label: 'Entrer dans le terrier', fn: openHouse };
  return null;
}
function doAction() { if (!G.started || UI.open || G.cine) return; const c = context(); if (c) c.fn(); else { SFX.squeak(); for (let i = 0; i < 5; i++) emit(player.pos.x, player.pos.y + 1.8, player.pos.z, { spread: .8, vy: 1.2, life: 1, size: .18, color: 0xfff2c8 }); } }
/* manger : assise, la prise entre les mains */
function feed(k) {
  const P = player; P.rest = false; P.speed = 0; P.carry?.removeFromParent(); P.carry = null;
  P.eatT = 6; P.lastBite = 0; P.otter.eatClock = 0; P.otter.setFood(k);
}
function stopEating() { player.eatT = 0; player.otter.setFood(null); }
function take(item, quiet) {
  const k = item.type; item.alive = false; item.m.visible = false; item.wait = 70; G.bag[k] = (G.bag[k] || 0) + 1;
  SFX.catch(); if (!quiet) toast(`${ITEMS[k].ic} ${ITEMS[k].n} dans la besace !`);
  if (item.fish || item.m.isGroup) { player.carry?.removeFromParent(); const c = item.m.clone(); c.visible = true; c.position.set(0, 0, 0); c.rotation.set(0, Math.PI / 2, 0); c.scale.multiplyScalar(.6); player.otter.mouth.add(c); player.carry = c; player.carryT = 2.2; }
  for (let i = 0; i < (item.fish ? 8 : 14); i++) emit(item.pos.x, item.pos.y + .4, item.pos.z, { spread: .8, vr: 2, vy: 1.5, life: .9, size: item.fish ? .09 : .18, color: 0xfff2a8 });
  refreshQuest(); save();
}
/* glissade sur le ventre : un grand élan, puis 5 s de recharge */
const SLIDE_T = 1.5, SLIDE_CD = 5;
function startSlide() {
  const P = player;
  if (!G.started || UI.open || G.cine || P.slideCool > 0 || P.lunge > 0 || P.showT > 0) return;
  if (P.eatT > 0) stopEating();
  P.rest = false; P.slideT = SLIDE_T; P.slideCool = SLIDE_CD;
  SFX.slide(); SFX.squeak(1.35);
  if (P.mode === 'surface') { splash(P.pos.x, P.pos.z, .7); SFX.splash(); }
}
/* le bouton montre la recharge */
let slideShown = 0;
function slideButton() {
  const c = Math.ceil(player.slideCool * 20) / 20; if (c === slideShown) return; slideShown = c;
  const b = $('bSlide'); b.classList.toggle('wait', c > 0); b.style.setProperty('--cd', c / SLIDE_CD); b.querySelector('span').textContent = c > 0 ? Math.ceil(c) + ' s' : 'Glisser';
}
/* gerbe de poudreuse (ou d'eau) sous le ventre */
function slideSpray(dt) {
  const P = player, p = P.pos, land = P.mode === 'land', fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  if (P.mode === 'air' || P.mode === 'under') return;
  for (let n = dt * (land ? 130 : 50); n > 0; n--) {
    if (n < 1 && Math.random() > n) break;
    const side = Math.random() < .5 ? -1 : 1, x = p.x - fx * rr(-.2, 1.3) + fz * side * rr(.25, .7), z = p.z - fz * rr(-.2, 1.3) - fx * side * rr(.25, .7);
    if (land) {
      emit(x, p.y + .12, z, { spread: .2, vr: 1.8, vy: rr(.6, 2.2), g: 5, life: rr(.4, .8), size: rr(.05, .11), color: 0xffffff, alpha: .85 });
      if (Math.random() < .3) emit(x, p.y + .15, z, { spread: .25, vr: .7, vy: .5, life: rr(.7, 1.3), size: rr(.5, .95), color: 0xeef6ff, alpha: .16 });
    }
    else emit(x, .1, z, { spread: .3, vr: 2.2, vy: rr(1, 2.8), g: 10, life: .6, size: rr(.1, .18), color: 0xf0fdff });
  }
}
function updatePlayer(dt, time) {
  if (G.cine) { player.slideT = 0; updateCine(dt, time); return; }
  const P = player, pos = P.pos;
  P.slideCool = Math.max(0, P.slideCool - dt); slideButton();
  let ix = 0, iy = 0;
  if (!UI.open) {
    const k = input.keys;
    ix = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + input.joy.x;
    iy = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + input.joy.y;
  }
  if (P.showT > 1) { ix = iy = 0; }
  if (P.eatT > 0 && (Math.hypot(ix, iy) > .25 || input.upTap || input.down || input.keys.has('KeyC') || P.lunge > 0)) stopEating();
  if (P.eatT > 0) ix = iy = 0;
  let mag = Math.min(1, Math.hypot(ix, iy)); if (mag < .12) mag = 0;
  const up = !UI.open && (input.up || input.keys.has('Space')), down = !UI.open && (input.down || input.keys.has('KeyC') || input.keys.has('ControlLeft'));
  const floor = groundAt(pos.x, pos.z), water = floor < -.62, SURF = -.07;
  if (P.rest && (mag || up || down || P.lunge > 0)) P.rest = false;
  /* sauter, plonger, bondir ou parler arrête la glissade (le saut garde l'élan) */
  if (P.slideT > 0) { P.slideT -= dt; if (UI.open || down || input.upTap || P.lunge > 0) P.slideT = 0; }
  const sliding = P.slideT > 0;
  const sprint = (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || Math.hypot(input.joy.x, input.joy.y) > .96) && P.energy > 4 && mag > 0;
  const swimming = P.mode === 'surface' || P.mode === 'under';
  let top = water ? (sprint ? 10.6 : 6.6) : (sprint ? 9.9 : 5.05); if (P.food < 8) top *= .72;
  let want = P.yaw, turn = 0;
  if (mag) { const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), dx = c * ix - s * iy, dz = -s * ix - c * iy; want = Math.atan2(dx, dz); }
  const lunging = P.lunge > 0 && updateLunge(dt);
  if (!lunging) {
    turn = mag ? angDiff(P.yaw, want) : 0;
    if (sliding) turn = clamp(turn, -.5, .5); /* sur le ventre, on ne fait qu'infléchir la course */
    /* dans l'eau elle vire en arc, à terre elle pivote vite */
    { const step = turn * Math.min(1, dt * (swimming ? 6 : 9)), max = dt * (swimming ? 6 : 8.5); P.yaw += clamp(step, -max, max); }
    if (!swimming && P.speed > 2) top *= 1 - .4 * Math.min(1, Math.abs(turn) / 2.2);
    P.speed = damp(P.speed, mag * top, swimming ? (mag * top > P.speed ? 3 : 1.1) : (mag ? 4.5 : 8), dt);
    if (sliding) P.speed = lerp(7, water ? 15 : 17, smooth(0, 1, P.slideT / SLIDE_T));
    const stroke = swimming && mag && !sliding ? 1 + Math.sin(P.otter.phase * 1.5) * .18 : 1;
    let nx = pos.x + Math.sin(P.yaw) * P.speed * stroke * dt, nz = pos.z + Math.cos(P.yaw) * P.speed * stroke * dt;
    /* courant de la rivière */
    if (water && mag === 0 && !sliding) { const [riv, ri] = riverInfo(pos.x, pos.z); if (riv < -3) { const a = RIVER[ri], b = RIVER[ri + 1], l = Math.hypot(b.x - a.x, b.z - a.z), f = P.rest ? .8 : .35; nx += (b.x - a.x) / l * f * dt; nz += (b.z - a.z) / l * f * dt; } }
    nx = clamp(nx, -190, 200); nz = clamp(nz, -285, 285);
    const nf = groundAt(nx, nz);
    if (nf < 17 && (nf < -.62 || nf - pos.y < 1.6)) { pos.x = nx; pos.z = nz; } else { P.speed *= .5; P.slideT = Math.min(P.slideT || 0, .15); }
  }
  pushOut(pos, .65);
  const f2 = groundAt(pos.x, pos.z), w2 = f2 < -.62, was = P.mode;
  if (lunging) { /* le bond gère la hauteur */ }
  else if (P.mode === 'air') {
    P.vy -= 19 * dt; pos.y += P.vy * dt;
    if (w2 && pos.y < SURF && P.vy < 0) { splash(pos.x, pos.z, clamp(-P.vy / 7, .5, 1.3)); SFX.splash(); P.mode = 'surface'; if (!down) P.vy *= .3; }
    else if (!w2 && pos.y <= f2) { pos.y = f2; P.vy = 0; P.mode = 'land'; SFX.step(); }
  } else if (w2) {
    /* en entrant dans l'eau depuis la berge, on flotte tout de suite */
    if (was === 'land') { splash(pos.x, pos.z, .7); SFX.splash(); P.mode = 'surface'; P.vy = 0; pos.y = SURF; }
    /* on reste en surface : seul le bouton Plonger fait passer sous l'eau (ensuite le regard dirige) */
    const gaze = cam.pitch - .24, under = down || was === 'under' || pos.y < -.75;
    if (under) {
      if (was === 'surface' && P.vy >= -.5) { P.vy = -4.6; splash(pos.x, pos.z, .45); burstBubbles(14); SFX.splash(); }
      let vt = .8;
      if (down) vt = -4.4; else if (up) vt = 4.6; else if (mag) vt = Math.abs(gaze) > .12 ? clamp(-(gaze - Math.sign(gaze) * .12) * P.speed * 1.5, -5, 5) : 0;
      if (P.showT > 0 || P.eatT > 0) vt = 4.2; if (P.air <= 0) vt = 5;
      P.vy = damp(P.vy, vt, 3.5, dt); pos.y += P.vy * dt;
    } else {
      pos.y = damp(pos.y, SURF + Math.sin(time * 2.4) * .025, 9, dt); P.vy = 0;
      if (input.upTap) { P.vy = 7.2 + P.speed * .15; P.mode = 'air'; splash(pos.x, pos.z, .7); SFX.splash(); pos.y = SURF + .1; }
    }
    if (P.mode !== 'air') { pos.y = clamp(pos.y, f2 + .42, SURF + .04); P.mode = pos.y < -.75 ? 'under' : 'surface'; }
  } else {
    P.mode = 'land'; pos.y = pos.y > f2 + .5 ? Math.max(f2, pos.y - 9 * dt) : damp(pos.y, f2, 18, dt); P.vy = 0;
    if (input.upTap && !UI.open) { P.vy = 6.8; P.mode = 'air'; SFX.squeak(1.2); }
  }
  input.upTap = false;
  const swim = P.mode === 'surface' || P.mode === 'under';
  if (sliding) slideSpray(dt);
  /* jauges */
  P.food = Math.max(0, P.food - dt * (sprint ? .28 : .15));
  if (P.rest) P.energy = Math.min(100, P.energy + dt * 9); else if (sprint) P.energy = Math.max(0, P.energy - dt * 5.5); else P.energy = Math.min(100, P.energy + dt * (P.food > 25 ? 2.5 : .6));
  if (P.mode === 'under') { const b = P.air; P.air = Math.max(0, P.air - dt * 100 / 38); if (b > 25 && P.air <= 25) { toast('🫧 Ton souffle s’épuise, remonte !'); SFX.bad(); } } else P.air = Math.min(100, P.air + dt * 70);
  /* effets */
  if (P.mode === 'under' && Math.random() < dt * (4 + P.speed)) { emit(pos.x + Math.sin(P.yaw) * 1.1, pos.y + .35, pos.z + Math.cos(P.yaw) * 1.1, { spread: .3, vy: 1.6, life: 2.2, size: .13, color: 0xd8fbff, alpha: .65, water: 'bubble' }); if (Math.random() < .12) SFX.bubble(); }
  if (P.mode === 'surface' && P.speed > 3 && Math.random() < dt * P.speed * 3) { const side = Math.random() < .5 ? -1 : 1; emit(pos.x + Math.cos(P.yaw) * side * .4, .06, pos.z - Math.sin(P.yaw) * side * .4, { vr: .5, vy: .5, g: 3, life: .7, size: .16, color: 0xf4fdff, alpha: .55 }); }
  if (P.mode === 'surface' && P.speed > 1.5) { if ((P.stepT -= dt * P.speed) < 0) { P.stepT = 2.2; addRipple(pos.x - Math.sin(P.yaw), pos.z - Math.cos(P.yaw), 1.7); if (Math.random() < .4) SFX.paddle(); } if (sprint && Math.random() < dt * 30) emit(pos.x, .08, pos.z, { spread: 1, vr: 2, vy: 2.4, g: 10, life: .5, size: .13, color: 0xf0fdff }); }
  if (P.mode === 'land' && P.speed > 1) { if ((P.stepT -= dt * P.speed) < 0) { P.stepT = 1.5; SFX.step(); if (sprint) emit(pos.x, pos.y + .1, pos.z, { spread: .6, vy: 1, life: .6, size: .3, color: 0xd9cfa8, alpha: .5 }); } }
  const o = P.otter; o.group.position.copy(pos); o.group.rotation.y = P.yaw;
  const rate = clamp(angDiff(P.lastYaw ?? P.yaw, P.yaw) / Math.max(dt, .001), -8, 8); P.lastYaw = P.yaw;
  /* en sortant de l'eau, elle s'ébroue */
  if (P.mode === 'land' && (was === 'surface' || was === 'under')) { P.dripT = 1.4; P.shookIt = false; }
  if (P.dripT > 0) { P.dripT -= dt; if (P.dripT < 1 && !P.shookIt) { P.shookIt = true; o.shake = .7; } if (o.shake > 0 && Math.random() < dt * 50) emit(pos.x, pos.y + .6, pos.z, { spread: .8, vr: 4, vy: 2.5, g: 11, life: .5, size: .09, color: 0xe4f9ff, alpha: .8 }); }
  P.pitch = damp(P.pitch || 0, lunging ? clamp(-P.dir.y * 1.2, -1, 1) : P.mode === 'under' ? clamp(Math.atan2(-P.vy, Math.max(P.speed, 3)), -1, 1) : P.mode === 'air' ? clamp(-P.vy * .11, -.8, .8) : clamp(Math.atan2(groundAt(pos.x - Math.sin(P.yaw) * .8, pos.z - Math.cos(P.yaw) * .8) - groundAt(pos.x + Math.sin(P.yaw) * .8, pos.z + Math.cos(P.yaw) * .8), 1.6), -.6, .6), 8, dt);
  o.body.rotation.x = P.pitch;
  const eating = P.eatT > 0 && P.mode !== 'under';
  /* dans l'eau, elle se redresse : la tête et les mains restent au sec */
  P.dip = damp(P.dip || 0, eating && swim ? .5 : 0, 5, dt); o.group.position.y -= P.dip;
  if (eating) {
    P.eatT -= dt; const up = (o.eatClock % 2.9) / 2.9;
    if (up < P.lastBite) SFX.eat(); P.lastBite = up;
    if (up > .3 && (P.chew = (P.chew || 0) - dt) <= 0) { P.chew = .37; SFX.chew(); o.mouth.getWorldPosition(V1); emit(V1.x, V1.y, V1.z, { spread: .12, vr: .7, vy: .4, g: 6, life: .6, size: .05, color: 0xffd9b0 }); }
    if (P.eatT <= 0) stopEating();
  }
  if (eating) o.pose(dt, { eat: true, upright: true });
  else o.pose(dt, { slide: P.slideT > .15, turn: rate, speed: lunging ? 14 : P.speed, swim: swim || (P.mode === 'air' && water), surface: P.mode === 'surface' && !lunging, back: P.rest && swim, juggle: P.rest, upright: (P.rest && !swim) || (UI.talkingTo && !swim), roll: swim ? clamp(-turn * .8, -.8, .8) * clamp(P.speed / 6, 0, 1) : 0 });
  if (P.carry && (P.carryT -= dt) <= 0) { P.carry.removeFromParent(); P.carry = null; }
  /* attrape automatiquement ce qui passe sous le museau */
  if (P.speed > 2.5 && P.lunge <= 0 && P.showT <= 0) for (const f of prey) if (f.alive && (!f.fish || f.stam < .55) && Math.hypot(f.pos.x - pos.x - Math.sin(P.yaw), f.pos.y - pos.y, f.pos.z - pos.z - Math.cos(P.yaw)) < 1.05) catchIt(f);
  /* les lotus de la mission se cueillent en nageant dessus */
  if (swim && P.speed > .6) for (const h of harvest) if (h.alive && h.type === 'lotus' && questNeeds('lotus') && Math.hypot(h.pos.x - pos.x, h.pos.z - pos.z) < 2.1 && pos.y > -.9) take(h);
  updateFishing(dt, time);
}
const questNeeds = k => { const q = curQuest(); return !!(G.active && q.need && (G.bag[k] || 0) < (q.need[k] || 0)); };
const camPos = new THREE.Vector3(), camTarget = new THREE.Vector3(), camAim = new THREE.Vector3();
function updateCamera(dt, time, snap) {
  const p = player.pos;
  if (!G.started) {
    const a = 2.35 + Math.sin(time * .07) * .55; camera.position.set(HOME.x + Math.sin(a + 2.4) * 27, 9 + Math.sin(time * .11) * 1.5, HOME.z + Math.cos(a + 2.4) * 27);
    camera.lookAt(HOME.x - 8, 2.5, HOME.z); return;
  }
  if (G.cine) { cineCamera(dt, snap); return; }
  cam.idle += dt;
  const wet = player.mode === 'under' || player.mode === 'surface';
  if (cam.idle > 1.2 && player.speed > 2 && !UI.open && player.showT <= 0) { const d = angDiff(cam.yaw, player.yaw + Math.PI); cam.yaw += d * Math.min(1, dt * (wet ? 2 : 1.1)) * clamp((Math.cos(d) + .75), 0, 1); }
  if (player.mode === 'under' && cam.idle > 2.5) cam.pitch = damp(cam.pitch, .22, 1.2, dt);
  /* gros plan sur la prise, champ élargi quand elle fonce */
  cam.close = damp(cam.close || 0, player.showT > 0 || player.eatT > 0 ? 1 : 0, 6, dt);
  if (player.eatT > 0) { cam.yaw += angDiff(cam.yaw, player.yaw + 1.05) * Math.min(1, dt * 3); cam.pitch = damp(cam.pitch, .14, 3, dt); }
  if (player.showT > 0) cam.yaw += angDiff(cam.yaw, player.yaw + 2.1) * Math.min(1, dt * 2.6);
  const fov = (camera.aspect < .8 ? 68 : 58) + (player.lunge > 0 || player.slideT > 0 ? 10 : wet ? smooth(6, 11, player.speed) * 8 : 0);
  if (Math.abs(camera.fov - fov) > .05) { camera.fov = damp(camera.fov, fov, 6, dt); camera.updateProjectionMatrix(); }
  let pitch = cam.pitch;
  const under = player.mode === 'under';
  camAim.set(p.x, p.y + (player.mode === 'land' ? 1.2 : .7), p.z);
  if (UI.talkingTo) { camAim.lerp(V1.copy(UI.talkingTo.pos).setY(UI.talkingTo.pos.y + .6), .5); if (camera.aspect < 1) camAim.y -= .9; else camAim.y -= .5; }
  camTarget.lerp(camAim, snap ? 1 : 1 - Math.exp(-14 * dt));
  const dist = UI.talkingTo ? (camera.aspect < 1 ? 11.5 : 8) : lerp(cam.dist * (under ? .74 : 1), 4.4, cam.close);
  camPos.set(camTarget.x + Math.sin(cam.yaw) * Math.cos(pitch) * dist, camTarget.y + Math.sin(pitch) * dist, camTarget.z + Math.cos(cam.yaw) * Math.cos(pitch) * dist);
  if (under) camPos.y = Math.min(camPos.y, -.45);
  else if (p.y > -.7) camPos.y = Math.max(camPos.y, .65);
  const floor = heightAt(camPos.x, camPos.z); if (camPos.y < floor + .6) camPos.y = floor + .6;
  for (let t = .3; t < 1; t += .14) { const x = lerp(camTarget.x, camPos.x, t), z = lerp(camTarget.z, camPos.z, t), need = heightAt(x, z) + .35, y = lerp(camTarget.y, camPos.y, t); if (y < need) camPos.y += (need - y) / t; }
  const hx = camPos.x - HOME.x, hz = camPos.z - HOME.z, hd = Math.hypot(hx, hz);
  if (hd < 6.6 && camPos.y < house.position.y + 8) { camPos.x = HOME.x + hx / hd * 6.6; camPos.z = HOME.z + hz / hd * 6.6; }
  /* la caméra se rapproche plutôt que d'entrer dans un feuillage */
  let cut = 1;
  for (const b of BLOCKERS) {
    const dx = camPos.x - camTarget.x, dy = camPos.y - camTarget.y, dz = camPos.z - camTarget.z, ox = camTarget.x - b.x, oy = camTarget.y - b.y, oz = camTarget.z - b.z;
    const A = dx * dx + dy * dy + dz * dz, B = ox * dx + oy * dy + oz * dz, C = ox * ox + oy * oy + oz * oz - b.r * b.r;
    if (C < 0 || A < .01) continue; const D = B * B - A * C; if (D < 0) continue;
    const t = (-B - Math.sqrt(D)) / A; if (t > 0 && t < cut) cut = t;
  }
  if (cut < 1) camPos.lerpVectors(camTarget, camPos, Math.max(cut - .03, .32));
  if (snap) camera.position.copy(camPos); else camera.position.lerp(camPos, 1 - Math.exp(-11 * dt));
  camera.lookAt(camTarget);
}
/* ===== Boucle ===== */
let time = 0, last = performance.now(), hudT = 0, saveT = 0, fpsN = 0, fpsT = 0, waterU, promptText = '', qualityAuto = true;
function setQuality(q, auto) {
  qualityAuto = auto; Post.quality = q;
  if (grassMesh) grassMesh.geometry.instanceCount = Math.round(grassMesh.geometry.attributes.off.count * [.4, .8, 1][q]);
  pixelRatio = Math.min(devicePixelRatio || 1, [1, MOBILE ? 1.4 : 1.25, MOBILE ? 1.6 : 1.75][q]); renderer.setPixelRatio(pixelRatio); onResize();
  if (!auto) try { localStorage.setItem('loutres-q', q); } catch (e) { }
}
/* brume légère sur l'eau et feuilles qui tombent */
function ambience(dt, p) {
  if (Math.random() < dt * 5) { const x = p.x + rr(-34, 34), z = p.z + rr(-34, 34); if (heightAt(x, z) < -.6 && Math.hypot(x - p.x, z - p.z) > 12 && (G.tod < .4 || G.tod > .72 || !G.started)) emit(x, .7, z, { vr: .5, vy: .06, life: 7, size: 4.5, color: nightness > .5 ? 0x8fa4c8 : 0xfff0da, alpha: .055 }); }
  if (Math.random() < dt * 4) { const t = LEAF_TREES[Math.random() * LEAF_TREES.length | 0]; if (t && Math.hypot(t.x - p.x, t.z - p.z) < 45) emit(t.x + rr(-2.5, 2.5), t.y + rr(3.5, 5.5) * t.s, t.z + rr(-2.5, 2.5), { vr: 1.6, vy: -.3, g: .3, life: 8, size: .2, color: pick([0xffb03a, 0xe8661f, 0xffd45a]), water: 'float' }); }
  if (Math.random() < dt * 7) emit(FIRE.x, heightAt(FIRE.x, FIRE.z) + 1.4, FIRE.z, { spread: .5, vr: .7, vy: 1.5, life: 2.2, size: .09, color: 0xffa640 });
  if (Math.random() < dt * 2.5) emit(FIRE.x, heightAt(FIRE.x, FIRE.z) + 2.3, FIRE.z, { spread: .3, vr: .5, vy: .9, life: 4, size: 1.1, color: 0xb9ada0, alpha: .16 });
}
const fogUnder = col(0x0f5a68), arrowV = new THREE.Vector3();
function frame(dt) {
  time += dt; uTime.value = time;
  if (Den.active) { updateSky(G.tod, player.pos); Den.update(dt, time); Post.renderInside(Den.scene, Den.camera); return; }
  if (G.started && !(UI.open && !UI.talkingTo)) G.tod += dt / 720;
  if (G.tod >= 1) { G.tod -= 1; G.day++; }
  const paused = UI.open && !UI.talkingTo;
  if (!paused) {
    if (G.started) updatePlayer(dt, time);
    updatePrey(dt, player, time); updateCast(dt, time); updateAmbient(dt, time);
    if (G.started) updateGame(dt);
    updateParticles(dt); updateRipples(dt);
  }
  updateCamera(dt, time);
  /* dans la rivière magique, un crépuscule permanent */
  const tod = G.cine && G.cine.type !== 'duo' ? (G.cine.type ? .68 : .752) : magicK > .001 && G.tod > .24 && G.tod < .83 ? lerp(G.tod, .775, magicK) : G.tod;
  updateSky(G.started ? tod : .715, G.started ? player.pos : V2.set(HOME.x - 10, 0, HOME.z));
  sky.position.copy(camera.position);
  const under = camera.position.y < -.05;
  if (under) { scene.fog.color.copy(fogUnder).multiplyScalar(.3 + .7 * uSun.value); scene.fog.density = .032; }
  else { scene.fog.color.copy(fogBase); scene.fog.density = .0036; }
  waterU.fogDensity.value = scene.fog.density; sky.visible = !under; scene.background = under ? scene.fog.color : null;
  $('veil').style.opacity = under ? .7 : 0;
  const dusk = Math.max(nightness, smooth(.62, .74, G.started ? tod : .72));
  windowMat.color.set(0xffb45a).multiplyScalar(.75 + dusk * 1.5); houseLight.intensity = 4 + dusk * 26; lanternMat.color.set(0xffd08a).multiplyScalar(.9 + dusk * 2); bulbMat.color.set(0xffc474).multiplyScalar(.8 + dusk * 2.4);
  fireLight.intensity = (9 + dusk * 24) * (.82 + noise(time * 7, 1) * .3 + noise(time * 17, 5) * .12);
  windU.uCam.value.copy(camera.position); if (G.started) windU.uPl.value.copy(player.pos);
  /* fourrure détaillée seulement près de la caméra */
  const furAt = d => d < 13 ? (Post.quality > 0 ? 1 : .5) : d < 24 ? .5 : d < 40 ? .25 : 0;
  if (player.otter) player.otter.setFur(furAt(camera.position.distanceTo(player.pos)));
  for (const n of Object.values(NPCS)) n.o.setFur(furAt(camera.position.distanceTo(n.pos)));
  for (const u of pups) u.o.setFur(furAt(camera.position.distanceTo(u.o.group.position)));
  /* lucioles, pétales, fumée */
  const p = camera.position;
  if (!paused) {
    if (nightness > .5 && Math.random() < dt * 14) { const x = p.x + rr(-22, 22), z = p.z + rr(-22, 22); emit(x, Math.max(heightAt(x, z), 0) + rr(.4, 2.5), z, { vr: .6, life: 4, size: .17, color: 0xdfff7a }); }
    if (Math.random() < dt * 8) { const t = PETAL_TREES[Math.random() * PETAL_TREES.length | 0]; if (t && Math.hypot(t.x - p.x, t.z - p.z) < 50) emit(t.x + rr(-2, 2), t.y + rr(4, 6) * t.s, t.z + rr(-2, 2), { vr: 1.4, vy: -.4, g: .35, life: 7, size: .14, color: 0xffc4da, water: 'float' }); }
    if (Math.random() < dt * 3) emit(HOME.x + 2.3, house.position.y + 8.2, HOME.z - 1.7, { spread: .4, vr: .5, vy: 1.1, life: 4, size: .9, color: 0xe8e4da, alpha: .25 });
    ambience(dt, p);
  }
  if (G.started) { updateHud(dt); updateChapter(); }
  Post.render(waterU, under);
}
function updateHud(dt) {
  if (G.cine) { $('prompt').classList.add('hidden'); promptText = ''; $('arrow').style.display = 'none'; return; }
  const P = player, dlg = UI.open;
  const c = dlg ? null : context(), t = c ? c.label : '';
  if (t !== promptText || dlg) { promptText = dlg ? '' : t; const el = $('prompt'); el.classList.toggle('hidden', !promptText); if (promptText) { el.textContent = ''; if (!MOBILE) { const k = document.createElement('kbd'); k.textContent = 'E'; el.appendChild(k); } el.append(promptText); } }
  const target = questTarget(), a = $('arrow');
  let show = false;
  if (target && !dlg && !(curQuest().type === 'hide' && G.active)) {
    arrowV.set(target.x, (target.y || 0) + 1, target.z).project(camera);
    const behind = arrowV.z > 1; let x = arrowV.x * (behind ? -1 : 1), y = arrowV.y * (behind ? -1 : 1);
    if (behind || Math.abs(x) > .82 || Math.abs(y) > .7) {
      show = true; const ang = Math.atan2(y, x), ex = innerWidth / 2 + Math.cos(ang) * innerWidth * .4, ey = innerHeight / 2 - Math.sin(ang) * innerHeight * .28;
      a.style.transform = `translate(${ex - 15}px,${ey - 15}px) rotate(${Math.PI / 2 - ang}rad)`;
    }
  }
  a.style.display = show ? '' : 'none';
  if ((hudT -= dt) > 0) return; hudT = .12;
  $('bFood').style.width = P.food + '%'; $('bEnergy').style.width = P.energy + '%'; $('bAir').style.width = P.air + '%';
  const span = 130; drawMap($('mm'), P.pos.x, P.pos.z, span, false);
  const tod = G.tod; $('clock').textContent = (tod < .23 || tod > .81 ? '🌙 Nuit' : tod < .31 ? '🌅 Aube' : tod < .47 ? '🌤️ Matin' : tod < .62 ? '☀️ Midi' : tod < .72 ? '🌤️ Après-midi' : '🌇 Soir') + ' · J' + G.day;
  if (G.race?.started) refreshQuest();
  const d = $('quest').querySelector('.dist'); if (d) d.textContent = target && !(curQuest().type === 'hide' && G.active) ? '➤ à ' + Math.max(1, Math.round(Math.hypot(target.x - P.pos.x, target.z - P.pos.z))) + ' pas' : '';
}
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
  if (window.__hold || document.hidden) return;
  frame(dt);
  const near = G.started ? clamp(1 - (riverInfo(player.pos.x, player.pos.z)[0]) / 22, 0, 1) : .5;
  SFX.update(time, near, G.started ? smooth(60, 0, coastZ(player.pos.x) - player.pos.z) : 0, camera.position.y < 0, nightness);
  /* ni le retour d'arrière-plan ni le chargement ne doivent faire baisser la qualité */
  if (G.started && !Den.active && (saveT += dt) > 5) { saveT = 0; save(); }
  if (Den.active || raw > .25 || !G.started || time < 5) { fpsN = fpsT = 0; return; }
  /* allège le rendu sur les appareils modestes */
  fpsN++; fpsT += raw;
  if (fpsT > 4) { const fps = fpsN / fpsT; if (qualityAuto && fps < 25) { if (Post.quality > 0) setQuality(Post.quality - 1, true); else if (pixelRatio > .75) { pixelRatio = Math.max(.75, pixelRatio - .2); renderer.setPixelRatio(pixelRatio); onResize(); } } fpsN = 0; fpsT = 0; }
}
function start(save0) {
  if (G.started) return; SFX.start(); SFX.squeak(1.2);
  G.started = true; $('title').classList.add('out'); setTimeout(() => $('title').classList.add('hidden'), 900);
  $('hud').classList.remove('hidden'); if (MOBILE) $('joy').classList.remove('hidden'); else { $('help').classList.remove('hidden'); setTimeout(() => $('help').classList.add('hidden'), 14000); }
  if (save0) loadSave(save0);
  else { try { localStorage.removeItem('loutres-v1'); } catch (e) { } mondesClear(); G.tod = .66; syncStory(); applyRewards(); refreshQuest(); }
  cam.yaw = player.yaw + Math.PI; camTarget.copy(player.pos); updateCamera(.016, time, true); save();
}
function init() {
  buildHeights(); buildTextures(); buildTerrain(); buildGrass(); waterU = buildWater(); buildFlora(); buildHouse(); buildFauna();
  try { const q = localStorage.getItem('loutres-q'); if (q !== null) setQuality(+q, false); else setQuality(MOBILE ? 1 : 2, true); } catch (e) { setQuality(1, true); }
  const gs = deepSpot(POND.x - 6, POND.z - 4, 6, 3); addHarvest('galet', gs.x, heightAt(gs.x, gs.z), gs.z);
  harvest[harvest.length - 1].alive = false; harvest[harvest.length - 1].m.visible = false;
  buildCast(); buildMagic(); buildKotaro(); buildAzur(); buildPups(); buildRings(); buildMap(); syncStory();
  player.otter = new Otter({ fur: 0x7f6d5c, scale: 1.14 }); player.pos = new THREE.Vector3(45, 0, 50); player.pos.y = heightAt(45, 50); player.yaw = Math.PI; scene.add(player.otter.group);
  player.otter.group.position.copy(player.pos); player.otter.group.rotation.y = player.yaw; player.otter.pose(.016, {});
  const saved = readSave(), bn = $('btnNew'), bc = $('btnContinue');
  bn.disabled = false; bn.textContent = saved ? 'Nouvelle partie' : 'Plonger dans l’aventure';
  if (saved) { bc.hidden = false; bn.classList.add('alt'); bc.onclick = () => { start(saved); if (!tutoSeen()) openTuto(); }; }
  /* chapitre 1 terminé : on peut repartir directement vers un autre monde */
  if (saved && saved.qi >= QUESTS.length) { const w = el('button', '🧭 Les trois mondes', 'link'); w.id = 'btnMondes'; bn.after(w); w.onclick = () => openWorlds(); }
  const title = $('title'), codeBtn = $('btnCode'), codeBox = $('codeBox'), msg = $('codeMsg'), load = $('btnLoad');
  const showCode = on => { title.classList.toggle('coding', on); codeBox.classList.toggle('hidden', !on); msg.textContent = ''; load.textContent = 'Reprendre avec ce code'; };
  let replace = !saved;
  codeBtn.hidden = false; codeBtn.onclick = () => showCode(true); $('btnBack').onclick = () => showCode(false);
  $('codeIn').oninput = () => { msg.textContent = ''; };
  load.onclick = () => {
    const s = readCode($('codeIn').value);
    if (!s) { msg.textContent = 'Ce code n’est pas reconnu. Copie-le en entier.'; return; }
    if (!replace) { replace = true; load.textContent = 'Remplacer ma partie ?'; return; }
    $('codeIn').blur(); mondesRestore(s.mondes); delete s.mondes; writeSave(s); start(s); if (!tutoSeen()) openTuto();
  };
  let armed = !saved;
  bn.onclick = () => { if (!armed) { armed = true; bn.textContent = 'Effacer et recommencer ?'; return; } start(null); openTuto(); };
  /* on quitte l'application : on sauvegarde et on coupe le son */
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { input.clear(); save(); SFX.pause(true); } else { last = performance.now(); SFX.pause(false); } });
  window.claude?.hot?.snapshot?.(() => ({ playing: !!G.started }));
  const resume = d => { if (d?.playing && saved) start(saved); };
  window.claude?.hot?.ready ? window.claude.hot.ready(resume) : resume(window.claude?.hot?.data);
  addEventListener('pointerdown', () => { if (G.started) SFX.start(); });
  window.__game = { startSlide, startDuo, duoTap, updateDuo, endDuo, azurContext, pups, PEEP, input, azurSay, updateAzur, A, startPicnic, endPicnic, openTuto, tutoNext, endTuto, openJournal, UI, K, kSteal, catchKotaro, feed, skipToMagic, FEAST, BASIN, getGold: () => goldFish, cineNext, endFinale, refreshQuest, Den, Post, setQuality, Otter, THREE, player, G, cam, NPCS, prey, harvest, frame, start, heightAt, scene, camera, renderer, openDialog, doAction, context, acceptQuest, completeQuest, curQuest, HOME, POND, openMap, closePanel, closeDialog };
  requestAnimationFrame(t => { last = t; loop(t); });
}
setTimeout(init, 60);
