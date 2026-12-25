/* ===== La pêche : repérer, poursuivre, fatiguer, bondir ===== */
const DRAIN = { gardon: .3, truite: .23, carpe: .2, saumon: .16, dore: .085 };
const CM = { gardon: [14, 30], truite: [24, 46], carpe: [34, 72], saumon: [52, 94], dore: [118, 132] };
const inWater = () => player.mode === 'surface' || player.mode === 'under';
/* le poisson le mieux placé devant le museau */
function fishTarget() {
  if (!inWater()) return null;
  const p = player.pos, fx = Math.sin(player.yaw), fz = Math.cos(player.yaw); let best = null, bs = 1e9;
  for (const f of prey) {
    if (!f.alive || !f.fish) continue; const dx = f.pos.x - p.x, dy = f.pos.y - p.y, dz = f.pos.z - p.z, d = Math.hypot(dx, dy, dz); if (d > 12) continue;
    const s = d * (1.6 - (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1) * .6) * (f === player.seen ? .75 : 1) * (f.type === 'dore' ? .45 : 1); if (s < bs) { bs = s; best = f; }
  }
  return best;
}
function startLunge(t) {
  const P = player; if (P.lunge > 0 || P.cool > 0 || P.showT > .6) return;
  P.rest = false; P.target = t; P.lunge = t.fish ? .36 : .45;
  const d = Math.hypot(t.pos.x - P.pos.x, t.pos.y - P.pos.y, t.pos.z - P.pos.z);
  P.dir.set(t.pos.x - P.pos.x, t.pos.y - P.pos.y, t.pos.z - P.pos.z).normalize();
  if (inWater()) { SFX.paddle(); burstBubbles(10); }
  /* un poisson encore frais esquive d'un coup de queue */
  /* le Saumon d'Or ne se laisse prendre qu'une fois fatigué */
  if (t.fish && t.stam > .55 && d > 1.3 && (t.type === 'dore' || t.wary || Math.random() < .9)) { t.dodge = .5; t.dodgeYaw = P.yaw + (Math.random() < .5 ? 1.35 : -1.35); }
}
function burstBubbles(n) { for (let i = 0; i < n; i++) emit(player.pos.x, player.pos.y + .1, player.pos.z, { spread: .7, vr: 1.4, vy: 1.2, life: 1.2, size: .075, color: 0xd8fbff, alpha: .55, water: player.mode === 'under' ? 'bubble' : undefined }); }
/* renvoie true tant que le bond conduit la loutre */
function updateLunge(dt) {
  const P = player, pos = P.pos, t = P.target;
  P.lunge -= dt;
  const water = inWater() || groundAt(pos.x, pos.z) < -.62;
  V1.set(t.pos.x - pos.x, t.pos.y - pos.y, t.pos.z - pos.z); const d = V1.length();
  V2.set(pos.x + Math.sin(P.yaw) * .95, pos.y, pos.z + Math.cos(P.yaw) * .95); const dm = V2.distanceTo(t.pos);
  if (t.alive && !((t.type === 'dore' || t.wary) && t.stam >= .55) && (dm < (t.fish ? (t.stam < .55 ? 1.25 : .8) : 1.6) || d < (t.fish ? (t.stam < .55 ? 1.4 : .85) : 2))) { P.lunge = 0; catchIt(t); return false; }
  P.dir.lerp(V1.normalize(), Math.min(1, dt * (t.fish && t.stam > .55 ? 2 : 8))).normalize();
  const sp = t.fish ? 14 : 12, nx = pos.x + P.dir.x * sp * dt, nz = pos.z + P.dir.z * sp * dt;
  if (!water || groundAt(nx, nz) < -.5) { pos.x = nx; pos.z = nz; }
  if (water) pos.y = clamp(pos.y + P.dir.y * sp * dt, groundAt(pos.x, pos.z) + .35, -.05);
  P.yaw = Math.atan2(P.dir.x, P.dir.z); P.speed = sp * .6; P.vy = water ? P.dir.y * sp * .4 : 0;
  if (water) { P.mode = pos.y < -.75 ? 'under' : 'surface'; if (Math.random() < dt * 40) burstBubbles(1); }
  if (P.lunge <= 0) {
    P.cool = .45; if (t.fish) { t.stam = Math.max(0, t.stam - .22); P.energy = Math.max(0, P.energy - 2.5); toast(t.wary ? (G.azur ? '💨 Trop méfiant ! Touche « Pêcher à deux » avec Azur.' : '💨 Trop méfiant ! Va voir Azur, le martin-pêcheur.') : t.stam > .55 ? '💨 Raté ! Poursuis-le, il va se fatiguer.' : '💨 De peu ! Il fatigue : le repère est vert.'); }
    SFX.bad();
  }
  return true;
}
function catchIt(t) {
  if (!t.fish) return take(t);
  const k = t.type, [a, b] = CM[k], cm = Math.round(a + (b - a) * clamp((t.size - .8) / .55 + rr(-.06, .06), 0, 1));
  const best = G.best[k] || 0, record = cm > best; if (record) G.best[k] = cm;
  take(t, true);
  const P = player; P.showT = 1.9; P.otter.shake = .9; burstBubbles(18);
  const el = $('catchCard'); el.innerHTML = ''; const h = document.createElement('b'), s = document.createElement('span');
  h.textContent = `${ITEMS[k].ic} ${ITEMS[k].n} · ${cm} cm`; s.textContent = record ? (best ? '🏆 Nouveau record !' : 'Belle prise !') : 'Record : ' + best + ' cm';
  el.append(h, s); el.classList.add('on'); clearTimeout(catchIt.timer); catchIt.timer = setTimeout(() => el.classList.remove('on'), 2300);
}
/* repère autour du poisson visé */
const lockMark = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round';
  for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(64, 64, 52, i * Math.PI / 2 + .35, i * Math.PI / 2 + 1.22); x.stroke(); }
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, fog: false }));
  m.renderOrder = 19; m.visible = false; fxScene.add(m); return m;
})();
let riseT = 0;
function updateFishing(dt, time) {
  const P = player; P.cool = Math.max(0, P.cool - dt); P.showT = Math.max(0, P.showT - dt);
  const t = P.showT > 0 || UI.open ? null : (P.lunge > 0 ? (P.target.fish ? P.target : null) : fishTarget()); P.seen = t;
  lockMark.visible = !!t;
  if (t) {
    lockMark.position.copy(t.pos); const tired = t.stam < .55;
    lockMark.material.color.set(tired ? 0x8dff6a : 0xfff3cf); lockMark.material.opacity = tired ? 1 : .7;
    lockMark.material.rotation = time * (tired ? 2.4 : .8);
    lockMark.scale.setScalar((tired ? 1.25 + Math.sin(time * 9) * .12 : 1.45) * clamp(camera.position.distanceTo(t.pos) / 9, .7, 1.6));
  }
  if (inWater() && !G.fishTip && t) { G.fishTip = true; toast('🐟 Vise un poisson et touche « Bondir ». S’il esquive, poursuis-le : il se fatigue.'); }
  /* les poissons trahissent leur présence en crevant la surface */
  if ((riseT -= dt) <= 0) {
    riseT = .5;
    const near = prey.filter(f => f.fish && f.alive && Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < 45);
    const f = near[Math.random() * near.length | 0]; if (f) addRipple(f.pos.x, f.pos.z, 2.2);
  }
}
