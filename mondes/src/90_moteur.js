/* ===== Les trois mondes : moteur ===== */
/* Chaque monde (91, 92, 93) décrit son relief, son décor, ses habitants, ses missions et son final.
   Le moteur fournit le reste : loutre, compagnons, missions, mini-jeux, sauvegarde, écran. */
const WORLDS = {};
let W = null;
const G = { started: false, cine: null, qi: 0, active: false, prog: 0, bag: {}, best: {}, tod: .4, todGoal: null, day: 1, fishTip: false, azur: false, fin: false };
const Den = { active: false, look: { yaw: 0, pitch: 0 } };
/* même boîte adoucie qu’au terrier (écharpes, nœuds) */
function box(w, h, d, color, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d, 4, 2, 4), p = g.attributes.position, b = Math.min(w, h, d) * .18;
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], half = [w / 2, h / 2, d / 2]; const edge = v.filter((q, k) => Math.abs(Math.abs(q) - half[k]) < 1e-4).length; if (edge > 1) p.setXYZ(i, ...v.map((q, k) => Math.abs(Math.abs(q) - half[k]) < 1e-4 ? q - Math.sign(q) * b * .4 : q)); }
  g.computeVertexNormals(); g.rotateY(ry); g.translate(x, y, z); const k = rr(.82, 1.12); return paint(g, color, c => c.multiplyScalar(k));
}
const tutoI = -1, tutoNext = () => { }, endTuto = () => { }, openTuto = () => { };
const STORE_OK = (() => { try { localStorage.setItem('loutres-t', '1'); localStorage.removeItem('loutres-t'); return true; } catch (e) { return false; } })();
const player = { otter: null, pos: null, yaw: Math.PI, speed: 0, vy: 0, mode: 'land', food: 80, energy: 100, air: 100, rest: false, lunge: 0, cool: 0, slideT: 0, slideCool: 0, showT: 0, eatT: 0, target: null, dir: new THREE.Vector3(), fly: null, safe: null, hole: null };
const items = [], pads = [], movers = [];
const comps = [], NPCS = {};
let waterU, camBlockers = BLOCKERS;

/* ---------- missions ---------- */
const FREE = { free: true, t: 'Le monde est à toi', how: 'Rencontre les cousines loutres et rejoue auprès de tes amis. Menu ☰ : les autres mondes.' };
const curQuest = () => W.quests[G.qi] || FREE;
const turnInNpc = () => { const q = curQuest(); return q.to || q.g; };
const needText = need => Object.entries(need).map(([k, n]) => `${ITEMS[k].ic} ${ITEMS[k].n} ${Math.min(n, G.bag[k] || 0)}/${n}`).join(' · ');
const hasAll = need => Object.entries(need).every(([k, n]) => (G.bag[k] || 0) >= n);
const questReady = () => { const q = curQuest(); if (!G.active || q.free || q.type === 'talk' || q.type === 'finale') return false; return q.need ? hasAll(q.need) : G.prog >= 1; };
const questNeeds = k => { const q = curQuest(); return !!(G.active && q.need && (G.bag[k] || 0) < (q.need[k] || 0)); };
const threadText = () => `${W.icon} ${W.name} · ${Math.min(G.qi, W.quests.length)}/${W.quests.length}`;

function acceptQuest() {
  const q = curQuest(); G.active = true; G.prog = 0; setupQuest(q);
  SFX.quest(); toast('📜 ' + q.t); refreshQuest(); save();
}
/* remet en place ce dont la mission a besoin (à l'acceptation et au chargement) */
function setupQuest(q) {
  if (q.free) return;
  q.setup?.(q);
  if (q.type === 'race') setupRace(q);
  if (q.type === 'simon') setupSimon(q);
  if (q.type === 'slide') setupPiles(q);
  if (q.type === 'herd') setupHerd(q);
  if (q.tod !== undefined && q.type !== 'jeu') G.todGoal = q.tod;
}
function completeQuest() {
  const q = curQuest();
  if (q.need) for (const [k, n] of Object.entries(q.need)) G.bag[k] -= n;
  G.active = false; G.prog = 0; G.qi++;
  q.cleanup?.(q); endRace(); endHerd(); G.todGoal = W.tod;
  SFX.win(); toast('✨ Mission réussie : ' + q.t);
  if (player.pos) for (let i = 0; i < 50; i++) emit(player.pos.x, player.pos.y + 1.5, player.pos.z, { spread: 1.5, vr: 5, vy: 4, g: 5, life: 1.6, size: .2, color: pick([0xffd479, 0xff8f70, 0x8fd18a, 0x62d0e0, 0xffffff]) });
  const n = curQuest();
  if (n.type === 'finale') { G.active = true; setupQuest(n); setTimeout(() => toast('⭐ ' + n.how), 900); }
  refreshQuest(); save();
}
/* une épreuve est réussie */
function questDone() {
  const q = curQuest(); if (!G.active || G.prog >= 1) return; G.prog = 1;
  if (q.back) { SFX.win(); toast('✅ Retourne voir ' + NPCS[turnInNpc()].name + '.'); refreshQuest(); save(); return; }
  const n = NPCS[q.g], lines = q.done; completeQuest();
  if (lines?.length && n) setTimeout(() => tell(n, lines), 700);
}

/* ---------- dialogues ---------- */
const baseFace = face;
face = n => n.svg || baseFace(n);
function showDialog(n, far) {
  closePanel(); UI.open = true; UI.talkingTo = far ? null : n; input.clear(); player.speed = 0; player.slideT = 0; player.rest = false;
  $('hud').classList.add('talk'); $('dlg').classList.remove('hidden'); $('btns').classList.add('hidden'); $('joy').classList.add('hidden'); $('prompt').classList.add('hidden');
  $('dlgFace').innerHTML = face(n); $('dlgName').textContent = n.name; $('dlgRole').textContent = n.role;
}
/* plusieurs répliques à la suite, puis des choix */
function lines(list, end) {
  let i = 0;
  const next = () => { const last = i === list.length - 1; say(list[i], last ? end : [['Continuer', () => { i++; next(); }, 1]]); };
  next();
}
function tell(n, list) { if (G.cine) return; showDialog(n, true); lines(list, [['D’accord !', closeDialog, 1]]); }
openDialog = n => {
  showDialog(n);
  (n.voice || (() => SFX.squeak(n.pitch || 1)))();
  const dx = n.pos.x - player.pos.x, dz = n.pos.z - player.pos.z;
  if (Math.hypot(dx, dz) > .3) {
    const a = Math.atan2(dx, dz); player.yaw = a; player.otter.group.rotation.y = a;
    const mx = (n.pos.x + player.pos.x) / 2, mz = (n.pos.z + player.pos.z) / 2;
    const cost = s => { let v = Math.abs(angDiff(cam.yaw, s)) * .5; for (let d = 2; d <= 11; d += 1.5) { const h = heightAt(mx + Math.sin(s) * d, mz + Math.cos(s) * d); if (h > player.pos.y + 1.5) v += 3; } return v; };
    const s1 = a + Math.PI / 2, s2 = a - Math.PI / 2; cam.yaw = cost(s1) <= cost(s2) ? s1 : s2; cam.pitch = .22;
  }
  npcHome(n);
};
function npcHome(n, text) {
  if (n.cousine) return cousineTalk(n);
  const q = curQuest();
  if (G.active && q.type === 'talk' && n.id === q.to) { lines(q.done, [['✨ Merci !', () => { completeQuest(); closeDialog(); }, 1]]); return; }
  if (questReady() && n.id === turnInNpc()) { say(q.ready || 'Alors, tu as réussi ? Fais voir…', [['🎁 Voilà !', () => lines(q.done, [['✨ Merci !', () => { completeQuest(); closeDialog(); }, 1]]), 1]]); return; }
  const play = q.type === 'jeu';
  if (!G.active && n.id === q.g) { lines(q.intro, [[play ? 'C’est parti !' : 'J’accepte !', () => { acceptQuest(); closeDialog(); if (play) startJeu(q); }, 1], ['Plus tard', closeDialog]]); return; }
  let t = text || pick(n.hello);
  if (G.active && n.id === q.g && !q.free) t = 'Et notre mission ? ' + q.how;
  const choices = [];
  if (G.active && play && n.id === q.g) choices.push(['▶️ Jouer', () => { closeDialog(); startJeu(q); }, 1]);
  if (G.active && q.type === 'race' && n.id === q.g) choices.push(['↻ Recommencer la course', () => { setupRace(q); closeDialog(); }, 1]);
  if (G.active && q.type === 'simon' && n.id === q.g) choices.push(['↻ Réécouter', () => { closeDialog(); replaySimon(); }, 1]);
  if (n.stories?.length) choices.push(['Raconte-moi', () => say(pick(n.stories), [['Retour', () => npcHome(n)]])]);
  const old = W.quests.filter((x, i) => i < G.qi && x.type === 'jeu' && x.g === n.id);
  if (old.length) choices.push(['🎮 Rejouer un jeu', () => say('Lequel te tente ?', [...old.map(x => [x.t, () => { closeDialog(); startJeu(x, true); }]), ['Retour', () => npcHome(n)]])]);
  choices.push(['À bientôt', closeDialog]);
  say(t, choices);
}

/* ---------- habitants ---------- */
/* def : { name, role, look | make(), x, z, y?, hello, stories, svg?, r?, still?, yaw? } */
function addNpc(id, def) {
  const n = NPCS[id] = { id, t: Math.random() * 9, yaw: def.yaw ?? 0, ...def };
  n.o = def.make ? def.make() : new Otter(def.look);
  n.pos = n.o.group.position; n.pos.set(def.x, def.y ?? floorY(def.x, def.z), def.z); n.home = { x: def.x, z: def.z };
  if (def.yaw === undefined) n.yaw = Math.atan2(W.start.x - def.x, W.start.z - def.z);
  n.o.group.rotation.y = n.yaw; scene.add(n.o.group);
  if (def.solid) addCollider(def.x, def.z, def.solid);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  n.markCanvas = c; n.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, fog: false })); n.mark.material.map.colorSpace = THREE.SRGBColorSpace; n.mark.renderOrder = 20; n.mark.scale.setScalar(1.05); n.mark.visible = false; fxScene.add(n.mark);
  return n;
}
const floorY = (x, z) => { const g = groundAt(x, z); return g < -.6 ? -.07 : g; };
function setMark(n, ch) {
  if (n.markCh === ch) { n.mark.visible = !!ch; return; } n.markCh = ch; n.mark.visible = !!ch; if (!ch) return;
  const g = n.markCanvas.getContext('2d'); g.clearRect(0, 0, 128, 128);
  g.fillStyle = ch === '?' ? '#9be27e' : ch === '✦' ? '#8fe3ff' : '#ffd153'; g.strokeStyle = '#4a2f10'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = '#3b230e'; g.font = '700 80px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70); n.mark.material.map.needsUpdate = true;
}
function updateCast(dt, time) {
  const q = curQuest();
  for (const n of Object.values(NPCS)) {
    const d = Math.hypot(player.pos.x - n.pos.x, player.pos.z - n.pos.z), talking = UI.talkingTo === n;
    n.o.group.visible = d < 130 && !n.hidden; if (!n.o.group.visible) { n.mark.visible = false; continue; }
    const yaw0 = n.yaw;
    if (!n.fixed && (talking || d < 11)) n.yaw += angDiff(n.yaw, Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z)) * Math.min(1, dt * 4);
    n.o.group.rotation.y = n.yaw;
    if (!n.keepY && n.y === undefined) n.pos.y = floorY(n.pos.x, n.pos.z);
    const swim = !n.make && heightAt(n.pos.x, n.pos.z) < -.6;
    n.o.pose(dt, n.state ? { ...n.state, talking: talking && UI.typing } : { turn: angDiff(yaw0, n.yaw) / Math.max(dt, .001), speed: 0, swim, surface: swim, upright: !swim && (talking || d < 9), talking: talking && UI.typing });
    let mark = '';
    if (!G.active && n.id === q.g) mark = '!';
    else if (G.active && n.id === turnInNpc() && (questReady() || q.type === 'talk')) mark = '?';
    if (G.active && q.type === 'jeu' && n.id === q.g) mark = '!';
    if (n.cousine && !carnet()[n.cousine]) mark = '✦';
    setMark(n, talking || G.cine ? '' : mark);
    n.mark.position.set(n.pos.x, n.pos.y + (n.top ?? 2.7 * n.o.group.scale.y) + .5 + Math.sin(time * 3) * .15, n.pos.z);
  }
  for (const m of movers) m(dt, time);
}

/* ---------- Aty et Ui ---------- */
function buildCompanions() {
  const looks = { aty: { fur: 0x9a7f63, scarf: 0xf2b52e, scale: 1.08 }, ui: { fur: 0x6f6258, crown: 0x9fe0ff, scale: 1.02 } };
  for (const id of ['aty', 'ui']) {
    const n = { id, name: id === 'aty' ? 'Aty' : 'Ui', o: new Otter(looks[id]), yaw: player.yaw, v: 0, task: null };
    n.pos = n.o.group.position; scene.add(n.o.group); comps.push(n); resetComp(n);
  }
}
function resetComp(n) {
  const s = n.id === 'aty' ? 1 : -1, P = player;
  n.pos.set(P.pos.x + Math.cos(P.yaw) * s * 2.2, P.pos.y, P.pos.z - Math.sin(P.yaw) * s * 2.2); n.task = null; n.v = 0;
}
function sendComp(item) {
  const n = comps.find(c => c.id === item.by); if (!n || n.task) return;
  n.task = { item, stage: 0, t: 0 }; item.claimed = true; SFX.squeak(item.by === 'ui' ? .85 : 1.3);
  toast(item.by === 'aty' ? '⛏️ Aty creuse !' : '🤸 Ui grimpe !');
}
function updateComp(n, dt, time) {
  const P = player, side = n.id === 'aty' ? 1 : -1, task = n.task;
  let tx, tz, fast = 11;
  if (task) { const p = task.item.pos, a = Math.atan2(n.pos.x - p.x, n.pos.z - p.z); tx = p.x + Math.sin(a) * .7; tz = p.z + Math.cos(a) * .7; fast = 10; }
  else { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); tx = P.pos.x - fx * 2.8 + fz * side * 2.1; tz = P.pos.z - fz * 2.8 - fx * side * 2.1; }
  let dx = tx - n.pos.x, dz = tz - n.pos.z, d = Math.hypot(dx, dz);
  if (d > 40 || Math.abs(n.pos.y - P.pos.y) > 12 && !task) { n.pos.set(tx, P.pos.y, tz); d = 0; dx = dz = 0; }
  if (task && (d < .5 || task.stage > 0)) {
    /* au travail */
    const it = task.item, base = floorY(n.pos.x, n.pos.z); task.stage = 1; task.t += dt; n.v = 0;
    n.yaw = Math.atan2(it.pos.x - n.pos.x, it.pos.z - n.pos.z); n.o.group.rotation.y = n.yaw;
    if (n.id === 'aty') {
      n.pos.y = base; n.o.body.rotation.x = .55 + Math.sin(task.t * 16) * .12;
      if (Math.random() < dt * 40) emit(it.pos.x, base + .2, it.pos.z, { spread: .5, vr: 3, vy: 3, g: 9, life: .7, size: .14, color: W.dirt || 0x9a774b });
      n.o.pose(dt, { speed: 2.5 });
      if (task.t > 1.5) finishTask(n);
    } else {
      const up = Math.min(1, task.t / 1.1), down = clamp((task.t - 1.3) / .7, 0, 1);
      n.pos.y = lerp(base, it.pos.y - .3, smooth(0, 1, up) * (1 - smooth(0, 1, down)));
      n.o.body.rotation.x = down > 0 ? .5 : -.9;
      n.o.pose(dt, { speed: 4 });
      if (task.t > 1.15 && !task.got) { task.got = true; collect(it); }
      if (task.t > 2.1) finishTask(n);
    }
    return;
  }
  const want = d > .8 ? Math.min(fast, d * 1.9) : 0; n.v = damp(n.v || 0, want, 4, dt);
  const yaw0 = n.yaw;
  if (n.v > .25 && d > .1) n.yaw += angDiff(n.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 7); else n.yaw += angDiff(n.yaw, P.yaw) * Math.min(1, dt * 2);
  const nx = n.pos.x + Math.sin(n.yaw) * n.v * dt, nz = n.pos.z + Math.cos(n.yaw) * n.v * dt;
  n.pos.x = nx; n.pos.z = nz; pushOut(n.pos, .5);
  let floor = groundAt(n.pos.x, n.pos.z);
  if (W.voidY !== undefined && floor < W.voidY) floor = P.pos.y;   /* au-dessus du vide, ils volent à côté de toi */
  const swim = floor < -.62, under = swim && P.mode === 'under';
  let ty = swim ? clamp(under ? P.pos.y + side * .25 : -.07, floor + .4, -.07) : floor;
  if (P.fly || (P.mode === 'air' && P.pos.y > ty + 1.2)) ty = P.pos.y + side * .2;
  const vy = ty - n.pos.y; n.pos.y = damp(n.pos.y, ty, P.fly ? 9 : swim ? 3 : 12, dt);
  n.o.group.rotation.y = n.yaw; n.o.body.rotation.x = damp(n.o.body.rotation.x, swim ? clamp(-vy * .35, -.7, .7) : 0, 6, dt);
  const still = n.v < .3;
  n.o.pose(dt, { turn: angDiff(yaw0, n.yaw) / Math.max(dt, .001), speed: n.v, swim, surface: swim && !under, slide: P.slideT > .15 && n.v > 6 && !swim, upright: !swim && still && P.rest, talking: false });
  if (swim && !under && n.v > 3 && Math.random() < dt * 6) addRipple(n.pos.x, n.pos.z, 1.5);
}
function finishTask(n) { const it = n.task.item; if (!n.task.got) collect(it); n.task = null; n.o.body.rotation.x = 0; }

/* ---------- objets à trouver ---------- */
/* opts : { y, by: 'aty'|'ui', auto: ramassé au passage, r, make(): maillage, hidden } */
function addItem(kind, x, z, opts = {}) {
  const make = opts.make || ITEMS[kind].model, m = make();
  const y = opts.y ?? floorY(x, z) + .05; m.position.set(x, y, z); scene.add(m);
  const it = { kind, x, z, m, pos: m.position, y0: y, ...opts };
  if (opts.by === 'aty') { it.m.visible = false; it.mound = W.mound(); it.mound.position.set(x, floorY(x, z), z); scene.add(it.mound); }
  items.push(it); return it;
}
/* les objets d'une mission : on en retire autant qu'il y en a déjà dans la besace */
function spawnNeed(kind, spots, opts) {
  clearItems(kind); const have = G.bag[kind] || 0;
  spots.slice(have).forEach(([x, z, y]) => addItem(kind, x, z, y === undefined ? { ...opts } : { ...opts, y }));
}
function removeItem(it) { it.m.removeFromParent(); it.mound?.removeFromParent(); const i = items.indexOf(it); if (i >= 0) items.splice(i, 1); }
function clearItems(kind) { for (const it of [...items]) if (!kind || it.kind === kind) removeItem(it); }
function collect(it) {
  if (!items.includes(it)) return;
  const k = it.kind; removeItem(it); G.bag[k] = (G.bag[k] || 0) + 1;
  SFX.catch(); toast(`${ITEMS[k].ic} ${ITEMS[k].n} ${curQuest().need?.[k] ? Math.min(G.bag[k], curQuest().need[k]) + '/' + curQuest().need[k] : 'dans la besace !'}`);
  for (let i = 0; i < 12; i++) emit(it.pos.x, it.pos.y + .4, it.pos.z, { spread: .8, vr: 2, vy: 1.5, life: .9, size: .18, color: 0xfff2a8 });
  W.onCollect?.(k, it); refreshQuest(); save();
}
function updateItems(dt, time) {
  const p = player.pos;
  for (const it of [...items]) {
    const d = Math.hypot(it.x - p.x, it.z - p.z);
    if (it.fly) { it.m.position.set(it.x + Math.sin(time * 1.3 + it.z) * .8, it.y0 + Math.sin(time * 2.1 + it.x) * .35, it.z + Math.cos(time * 1.1 + it.x) * .8); }
    else if (it.float) { it.m.position.y = it.y0 + Math.sin(time * 2.2 + it.x) * .14; it.m.rotation.y += dt * 1.3; }
    if (d < 60 && Math.random() < dt * (it.by ? 3 : 2)) emit(it.pos.x, it.pos.y + (it.by === 'aty' ? .5 : .8), it.pos.z, { spread: 1, vy: .6, life: 1.3, size: .15, color: it.by === 'aty' ? 0xffd479 : 0xfff2a8 });
    if (it.auto && Math.hypot(it.pos.x - p.x, it.pos.z - p.z) < (it.r || 1.6) && Math.abs(it.pos.y - p.y - .6) < 2) collect(it);
  }
}
function nearItem() {
  const p = player.pos; let best = null, bd = 1e9;
  for (const it of items) {
    if (it.claimed || it.auto) continue;
    const d = Math.hypot(it.x - p.x, it.z - p.z), r = it.by === 'ui' ? 4.5 : it.by ? 3.5 : it.r || 2.6, dy = Math.abs(it.pos.y - p.y);
    if (d < r && (it.by === 'ui' || dy < 2.6) && d < bd) { bd = d; best = it; }
  }
  return best;
}
/* les animaux attrapés */
function take(t, quiet) {
  const k = t.type; t.alive = false; t.m.visible = false; t.wait = 45; G.bag[k] = (G.bag[k] || 0) + 1;
  SFX.catch(); if (!quiet) toast(`${ITEMS[k].ic} ${ITEMS[k].n} dans la besace !`);
  for (let i = 0; i < 10; i++) emit(t.pos.x, t.pos.y + .4, t.pos.z, { spread: .8, vr: 2, vy: 1.5, life: .9, size: .12, color: 0xfff2a8 });
  refreshQuest(); save();
}
function feed(k) { player.rest = false; player.eatT = 4; player.otter.eatClock = 0; player.otter.setFood(k); }
function stopEating() { player.eatT = 0; player.otter.setFood(null); }

/* ---------- course ---------- */
/* q.rings : [[x, z, y?]] ; q.rival : { name, look, speed } */
const rings = [];
let rival = null;
function setupRace(q) {
  endRace();
  q.rings.forEach(([x, z, y], i) => {
    const next = q.rings[i + 1] || [2 * x - q.rings[i - 1][0], 2 * z - q.rings[i - 1][1]];
    const P = [paint(new THREE.TorusGeometry(1.9, .17, 8, 32), 0xf2dfb4)];
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; P.push(pompom(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0, .3, .3, [0xff7fa8, 0xffd24a, 0x7fd6e8, 0x9be27e][k % 4], 1, 0)); }
    const m = new THREE.Mesh(merge(P), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2a14 }));
    m.position.set(x, y ?? Math.max(floorY(x, z), 0) + 1.1, z); m.rotation.y = Math.atan2(next[0] - x, next[1] - z); scene.add(m); rings.push(m);
  });
  G.race = { i: 0, time: 0, started: false };
  if (q.rival) {
    rival = { o: q.rival.make ? q.rival.make() : new Otter(q.rival.look), d: 0, path: q.rings, speed: q.rival.speed };
    const [x, z] = q.rings[0]; rival.o.group.position.set(x + 2.2, floorY(x + 2.2, z), z); scene.add(rival.o.group);
  }
  toast('🏁 Passe le premier anneau pour lancer la course.');
}
function endRace() { G.race = null; for (const m of rings) m.removeFromParent(); rings.length = 0; if (rival) { rival.o.group.removeFromParent(); rival = null; } }
function updateRace(dt) {
  const r = G.race, q = curQuest(); if (!r) return;
  const m = rings[r.i]; rings.forEach((x, i) => { x.visible = i >= r.i && i < r.i + 3; x.scale.setScalar(i === r.i ? 1 + Math.sin(performance.now() * .006) * .09 : .85); });
  if (rival) {
    let speed = 0;
    if (r.started) {
      rival.d += rival.speed * dt; speed = rival.speed;
      let left = rival.d, i = 0;
      for (; i < rival.path.length - 1; i++) { const l = Math.hypot(rival.path[i + 1][0] - rival.path[i][0], rival.path[i + 1][1] - rival.path[i][1]); if (left <= l) break; left -= l; }
      if (i >= rival.path.length - 1) { toast(`😼 ${q.rival.name} est arrivé avant toi ! On recommence.`); SFX.bad(); setupRace(q); return; }
      const a = rival.path[i], b = rival.path[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = left / l, x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k);
      const y = a[2] !== undefined ? lerp(a[2], b[2], k) - 1 : floorY(x, z);
      rival.o.group.position.set(x + 1.4, y, z); rival.o.group.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
    }
    rival.o.pose(dt, { speed, slide: speed > 0, upright: !speed });
  }
  if (r.started && q.time) { r.time -= dt; if (r.time <= 0) { toast('⌛ Trop tard ! Retourne au premier anneau.'); SFX.bad(); setupRace(q); return; } }
  if (Math.hypot(player.pos.x - m.position.x, player.pos.z - m.position.z) < 2.9 && Math.abs(player.pos.y + .8 - m.position.y) < 3.2) {
    if (!r.started) { r.started = true; r.time = q.time || 0; }
    r.i++; SFX.coin(r.i);
    for (let i = 0; i < 20; i++) emit(m.position.x, m.position.y, m.position.z, { spread: 2, vr: 4, vy: 3, g: 6, life: 1, size: .2, color: 0xffd479 });
    if (r.i >= rings.length) { endRace(); SFX.win(); toast('🏁 Arrivée ! Bravo !'); questDone(); }
  }
}

/* ---------- le jeu des notes : écouter puis rejouer ---------- */
/* q.stones : { at:[x,z], n, make(color), colors, notes, rounds } */
let simon = null;
const stones = [];
function clearStones() { for (const s of stones) s.m.removeFromParent(); stones.length = 0; simon = null; }
function setupSimon(q) {
  clearStones(); const S = q.stones, [cx, cz] = S.at;
  for (let i = 0; i < S.n; i++) {
    const a = i / S.n * TAU + .5, x = cx + Math.sin(a) * S.r, z = cz + Math.cos(a) * S.r, m = S.make(S.colors[i]);
    m.position.set(x, floorY(x, z), z); scene.add(m); stones.push({ m, x, z, i, flash: 0 });
  }
  const r = rng(91); const seq = []; while (seq.length < q.rounds[q.rounds.length - 1]) { const k = r() * S.n | 0; if (k !== seq[seq.length - 1]) seq.push(k); }
  simon = { q, seq, round: 0, at: 0, playing: false, wait: 2.5, step: 0 };
}
function replaySimon() { if (!simon) return; simon.playing = true; simon.step = -1; simon.wait = .8; simon.at = 0; }
function ring1(i) {
  const s = stones[i], f = simon.q.stones.notes[i]; s.flash = .55; SFX.note(f);
  for (let k = 0; k < 14; k++) emit(s.x, s.m.position.y + 1.6, s.z, { spread: 1, vr: 1.5, vy: 2, life: 1, size: .2, color: simon.q.stones.colors[i] });
}
function touchStone(s) {
  if (!simon || simon.playing) return;
  ring1(s.i);
  if (s.i !== simon.seq[simon.at]) { SFX.bad(); toast('🎵 Pas tout à fait… écoute encore.'); replaySimon(); simon.wait = 1.4; return; }
  simon.at++;
  if (simon.at >= simon.q.rounds[simon.round]) {
    simon.round++; simon.at = 0;
    if (simon.round >= simon.q.rounds.length) { simon.playing = true; simon.step = 1e9; setTimeout(() => { questDone(); }, 800); return; }
    SFX.win(); toast(`🎶 Bravo ! Manche ${simon.round + 1}/${simon.q.rounds.length}`); replaySimon(); simon.wait = 1.6;
  }
}
function updateSimon(dt) {
  for (const s of stones) { s.flash = Math.max(0, s.flash - dt); s.m.scale.setScalar(1 + s.flash * .35); }
  if (!simon) return;
  const d = Math.hypot(player.pos.x - simon.q.stones.at[0], player.pos.z - simon.q.stones.at[1]);
  if (!simon.playing) { if (simon.wait > 0 && d < 14) { simon.wait -= dt; if (simon.wait <= 0) { replaySimon(); toast('🎵 Écoute bien, puis touche dans le même ordre.'); } } return; }
  if (simon.step >= 1e9 || (simon.wait -= dt) > 0) return;
  simon.step++; simon.wait = .75;
  if (simon.step >= simon.q.rounds[simon.round]) { simon.playing = false; simon.wait = -1; toast('🐾 À toi !'); return; }
  ring1(simon.seq[simon.step]);
}

/* ---------- glissades dans les tas ---------- */
const piles = [];
function setupPiles(q) {
  for (const p of piles) p.m.removeFromParent(); piles.length = 0;
  for (const [x, z] of q.piles) { const m = W.pile(); m.position.set(x, floorY(x, z), z); scene.add(m); piles.push({ m, x, z }); }
}
function updatePiles() {
  const q = curQuest(); if (!G.active || q.type !== 'slide') return;
  for (const p of [...piles]) if (player.slideT > 0 && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < 2.4) {
    p.m.removeFromParent(); piles.splice(piles.indexOf(p), 1); SFX.pop(); SFX.coin(q.piles.length - piles.length);
    for (let i = 0; i < 60; i++) emit(p.x, p.m.position.y + 1, p.z, { spread: 2, vr: 7, vy: 5, g: 9, life: 1.2, size: .3, color: q.color || 0xffffff });
    refreshQuest(); if (!piles.length) questDone();
  }
}

/* ---------- troupeau à ramener ---------- */
/* q.flock : [[x,z]] ; q.pen : {x,z,r} ; q.animal() : maillage */
const flock = [];
function setupHerd(q) { endHerd(); for (const [x, z] of q.flock) { const m = q.animal(); m.position.set(x, floorY(x, z), z); scene.add(m); flock.push({ m, home: false, follow: false, t: Math.random() * 9, yaw: 0 }); } }
function endHerd() { for (const f of flock) f.m.removeFromParent(); flock.length = 0; }
function updateHerd(dt, time) {
  const q = curQuest(); if (!G.active || q.type !== 'herd') return;
  let order = 0;
  for (const f of flock) {
    f.t += dt; const p = f.m.position;
    const d = Math.hypot(player.pos.x - p.x, player.pos.z - p.z);
    if (!f.follow && !f.home && d < 3.4) { f.follow = true; SFX.peep(); toast('🐑 Il te suit !'); }
    let tx = p.x, tz = p.z, sp = 0;
    if (f.follow) {
      order++;
      tx = player.pos.x - Math.sin(player.yaw) * (1.8 + order * 1.5); tz = player.pos.z - Math.cos(player.yaw) * (1.8 + order * 1.5);
      sp = Math.min(9, Math.hypot(tx - p.x, tz - p.z) * 2);
      if (Math.hypot(p.x - q.pen.x, p.z - q.pen.z) < q.pen.r || (Math.hypot(player.pos.x - q.pen.x, player.pos.z - q.pen.z) < q.pen.r - 1 && d < 14)) {
        f.follow = false; f.home = true; f.spot = { x: q.pen.x + rr(-q.pen.r + 2, q.pen.r - 2), z: q.pen.z + rr(-q.pen.r + 2, q.pen.r - 2) }; SFX.coin(flock.filter(x => x.home).length);
        refreshQuest(); if (flock.every(x => x.home)) setTimeout(questDone, 900);
      }
    } else if (f.home) { tx = f.spot.x; tz = f.spot.z; sp = Math.min(4, Math.hypot(tx - p.x, tz - p.z)); }
    const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz);
    if (l > .2 && sp > .1) { p.x += dx / l * sp * dt; p.z += dz / l * sp * dt; f.yaw = Math.atan2(dx, dz); }
    const g = groundAt(p.x, p.z), base = g < (W.voidY ?? -1e9) ? player.pos.y : g;
    p.y = damp(p.y, base + Math.abs(Math.sin(f.t * (sp > .3 ? 7 : 1.6))) * (sp > .3 ? .5 : .08), 14, dt); f.m.rotation.y = f.yaw;
  }
}

/* ---------- le bon moment (mini-jeu) ---------- */
let hop = null;
function startHop(q) {
  hop = { q, n: 0, t: 0, wait: rr(1, 2), go: 0, msg: 0 }; G.cine = { type: 'hop' }; input.clear(); player.speed = 0;
  $('hud').classList.add('hidden'); $('joy').classList.add('hidden'); $('duo').classList.remove('hidden');
  $('duoText').textContent = q.hop.text; hopCount();
}
const hopCount = () => $('duoCount').textContent = '●'.repeat(hop.n) + '○'.repeat(hop.q.hop.n - hop.n);
function hopMsg(t) { const m = $('duoMsg'); m.textContent = t; m.classList.add('on'); hop.msg = .9; }
function endHop() { $('duo').classList.add('hidden'); $('hud').classList.remove('hidden'); if (MOBILE) $('joy').classList.remove('hidden'); G.cine = null; hop = null; }
function hopPress() {
  if (!hop) return;
  const b = $('duoHop'); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 120);
  if (hop.go > 0) {
    hop.go = 0; hop.n++; hopCount(); SFX.win(); hopMsg(pick(hop.q.hop.yes)); hop.wait = rr(1.2, 2.4);
    hop.q.hop.effect?.(hop.n);
    if (hop.n >= hop.q.hop.n) { const h = hop; setTimeout(() => { if (hop === h) { endHop(); questDone(); } }, 900); hop.wait = 1e9; }
  } else if (hop.wait < 1e8) { hopMsg('Trop tôt !'); SFX.pop(); hop.wait = Math.max(hop.wait, .8); }
}
function updateHop(dt) {
  const h = hop; if (!h) return; h.t += dt;
  if ((h.msg -= dt) <= 0) $('duoMsg').classList.remove('on');
  const b = $('duoHop');
  if (h.go > 0) { h.go -= dt; if (h.go <= 0) { hopMsg('Trop tard…'); SFX.bad(); h.wait = rr(1.2, 2.2); } }
  else if (h.wait < 1e8 && (h.wait -= dt) <= 0) { h.go = 1.15; SFX.chirp(); }
  const s = h.go > 0 ? 'go' : 'wait'; if (b.dataset.s !== s) { b.dataset.s = s; b.textContent = s === 'go' ? h.q.hop.btn : 'Attends…'; b.style.setProperty('--k', 0); }
}
$('duoHop').addEventListener('pointerdown', e => { e.preventDefault(); hopPress(); });
$('duoQuit').addEventListener('pointerdown', e => { e.stopPropagation(); endHop(); });

/* ---------- la scène de fin ---------- */
function startCine(q) {
  const F = W.finale;
  const c = G.cine = { type: 'cine', t: 0, i: -1, lt: 0, F, focus: new THREE.Vector3(q.at.x, floorY(q.at.x, q.at.z), q.at.z) };
  $('hud').classList.add('hidden'); $('joy').classList.add('hidden'); $('cine').classList.remove('hidden'); $('cineEnd').classList.add('hidden'); $('cineBox').classList.remove('hidden');
  input.clear(); player.rest = false; player.lunge = 0; player.slideT = 0; lockMark.visible = false; stopEating();
  c.spin = F.spin ?? Math.atan2(player.pos.x - q.at.x, player.pos.z - q.at.z);
  const seats = [player, comps[0], comps[1]], off = [0, .75, -.75];
  seats.forEach((who, i) => {
    const a = c.spin + off[i], x = q.at.x + Math.sin(a) * (F.seat || 3.4), z = q.at.z + Math.cos(a) * (F.seat || 3.4), o = who === player ? player.otter : who.o;
    who.pos.set(x, floorY(x, z), z); who.yaw = a + Math.PI; who.task = null; o.group.position.copy(who.pos); o.group.rotation.y = who.yaw; o.body.rotation.x = 0;
  });
  player.mode = 'land'; player.speed = 0;
  for (const n of Object.values(NPCS)) n.mark.visible = false;
  F.start?.(c); SFX.quest(); cineNext(); updateCamera(.016, 0, true);
}
function cineNext() {
  const c = G.cine; if (!c) return; if (c.type === 'hop') return hopPress(); if (c.type === 'jeu') return jeuAction();
  c.i++; c.lt = 0;
  if (c.i >= c.F.lines.length) {
    $('cineBox').classList.add('hidden'); const e = $('cineEnd'); e.classList.remove('hidden');
    e.querySelector('h2').textContent = c.F.title; e.querySelector('p').textContent = c.F.end; $('cineBtn').textContent = '🧭 Et maintenant ?'; return;
  }
  const [who, text] = c.F.lines[c.i]; $('cineWho').textContent = who || ''; $('cineText').textContent = text;
  if (who) SFX.squeak(who === 'Ui' ? .8 : 1.25); else SFX.pop();
  c.F.onLine?.(c.i, c);
}
function updateCine(dt, time) {
  const c = G.cine; if (c.type === 'jeu') return updateJeu(dt, time); if (c.type === 'hop') { updateHop(dt); for (const n of comps) n.o.pose(dt, { upright: true }); player.otter.pose(dt, { upright: true }); return; }
  c.t += dt; c.lt += dt;
  for (const who of [player, ...comps]) (who === player ? player.otter : who.o).pose(dt, { upright: true, talking: false });
  c.F.update?.(dt, c);
}
function cineCamera(dt, snap) {
  const c = G.cine, F = c.F, portrait = camera.aspect < .8, d = (F.dist || 9) * (portrait ? 1.3 : 1), a = c.spin + Math.sin(c.t * .14) * .16;
  /* la caméra reste derrière les trois amis */
  camPos.set(c.focus.x + Math.sin(a) * d, c.focus.y + (F.high || 4) + Math.sin(c.t * .13) * .3, c.focus.z + Math.cos(a) * d);
  camPos.y = Math.max(camPos.y, heightAt(camPos.x, camPos.z) + 1);
  camTarget.set(c.focus.x, c.focus.y + (F.look || 1.2), c.focus.z);
  const fov = portrait ? 58 : 46; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (snap) camera.position.copy(camPos); else camera.position.lerp(camPos, 1 - Math.exp(-3 * dt));
  camera.lookAt(camTarget);
}
function endCine() {
  const c = G.cine; if (!c) return; G.cine = null; c.F.stop?.(c);
  $('cine').classList.add('hidden'); $('hud').classList.remove('hidden'); if (MOBILE) $('joy').classList.remove('hidden');
  G.active = false; G.qi = W.quests.length; G.fin = true; player.food = player.energy = 100; refreshQuest(); save();
  setTimeout(() => openWorlds(W.id), 600);
}
$('cineBox').onclick = () => { if (G.cine?.lt > .6) cineNext(); };
$('cineBtn').onclick = endCine;

/* ---------- action ---------- */
function context() {
  if (player.eatT > 0 || player.fly) return null;
  const p = player.pos, q = curQuest();
  if (W.context) { const c = W.context(); if (c) return c; }
  if (G.active && q.type === 'hop' && Math.hypot(q.at.x - p.x, q.at.z - p.z) < (q.at.r || 5)) return { label: q.label, fn: () => startHop(q) };
  if (G.active && q.type === 'finale' && Math.hypot(q.at.x - p.x, q.at.z - p.z) < (q.at.r || 6)) return { label: q.label, fn: () => startCine(q) };
  for (const n of Object.values(NPCS)) if (!n.hidden && Math.hypot(n.pos.x - p.x, n.pos.z - p.z) < (n.r || 3.6) && Math.abs(n.pos.y - p.y) < 3.5) return { label: 'Parler à ' + n.name, fn: () => openDialog(n) };
  if (simon && !simon.playing) { const s = stones.find(s => Math.hypot(s.x - p.x, s.z - p.z) < 2.6); if (s) return { label: '🎵 Toucher', fn: () => touchStone(s) }; }
  const it = nearItem();
  if (it) return { label: it.by === 'aty' ? '⛏️ Aty, creuse !' : it.by === 'ui' ? '🤸 Ui, grimpe !' : 'Ramasser : ' + ITEMS[it.kind].n, fn: () => it.by ? sendComp(it) : collect(it) };
  const fish = fishTarget();
  if (fish) return { label: 'Bondir : ' + ITEMS[fish.type].n, fn: () => startLunge(fish) };
  let best = null, bd = 4.6;
  for (const f of prey) { if (!f.alive || (f.fish && !inWater())) continue; const d = Math.hypot(f.pos.x - p.x, (f.pos.y - p.y) * .9, f.pos.z - p.z); if (d < bd) { bd = d; best = f; } }
  if (best) return { label: 'Attraper : ' + ITEMS[best.type].n, fn: () => startLunge(best) };
  const pad = pads.find(a => a.kind === 'wind' && Math.hypot(a.x - p.x, a.z - p.z) < a.r && Math.abs(a.y - p.y) < 3);
  if (pad) return { label: '🌬️ S’envoler', fn: () => startFly(pad) };
  return null;
}
function doAction() { if (!G.started || UI.open) return; if (G.cine) return cineNext(); const c = context(); if (c) c.fn(); else { SFX.squeak(); for (let i = 0; i < 5; i++) emit(player.pos.x, player.pos.y + 1.8, player.pos.z, { spread: .6, vy: 1.2, life: 1, size: .14, color: 0xffd479 }); } }
function toggleRest() {
  if (UI.open) return; player.rest = !player.rest; if (player.rest) { player.speed = 0; SFX.squeak(1.1); toast(player.mode === 'land' ? '🪨 Tu jongles avec ton galet…' : '🦦 Tu fais la planche.'); }
}
const SLIDE_T = 1.5, SLIDE_CD = 5;
function startSlide() {
  const P = player;
  if (!G.started || UI.open || G.cine || P.fly || P.slideCool > 0 || P.lunge > 0 || P.showT > 0) return;
  if (P.eatT > 0) stopEating();
  P.rest = false; P.slideT = SLIDE_T; P.slideCool = SLIDE_CD; SFX.slide(); SFX.squeak(1.35);
  if (P.mode === 'surface') { splash(P.pos.x, P.pos.z, .7); SFX.splash(); }
}
let slideShown = 0;
function slideButton() {
  const c = Math.ceil(player.slideCool * 20) / 20; if (c === slideShown) return; slideShown = c;
  const b = $('bSlide'); b.classList.toggle('wait', c > 0); b.style.setProperty('--cd', c / SLIDE_CD); b.querySelector('span').textContent = c > 0 ? Math.ceil(c) + ' s' : 'Glisser';
}
/* un courant d'air porte jusqu'à l'île d'en face */
function startFly(pad) {
  const P = player, a = { x: P.pos.x, y: P.pos.y, z: P.pos.z }, b = { x: pad.to.x, z: pad.to.z }; b.y = groundAt(b.x, b.z);
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  P.fly = { t: 0, dur: clamp(d / 17, 1.6, 4.2), a, b, h: 7 + d * .08 }; P.yaw = Math.atan2(b.x - a.x, b.z - a.z); P.rest = false; P.slideT = 0; SFX.slide(); SFX.win();
}

/* ---------- la loutre ---------- */
function updatePlayer(dt, time) {
  if (G.cine) { player.slideT = 0; updateCine(dt, time); return; }
  const P = player, pos = P.pos, o = P.otter;
  P.slideCool = Math.max(0, P.slideCool - dt); slideButton();
  if (P.fly) {
    const f = P.fly; f.t += dt; const k = Math.min(1, f.t / f.dur), s = smooth(0, 1, k);
    pos.set(lerp(f.a.x, f.b.x, s), lerp(f.a.y, f.b.y, s) + Math.sin(k * Math.PI) * f.h, lerp(f.a.z, f.b.z, s));
    P.mode = 'air'; P.speed = 8; o.group.position.copy(pos); o.group.rotation.y = P.yaw; o.body.rotation.x = -Math.cos(k * Math.PI) * .45; o.pose(dt, { slide: true, speed: 8 });
    if (Math.random() < dt * 40) emit(pos.x, pos.y, pos.z, { spread: 2.4, vr: 1, vy: .6, life: .9, size: .2, color: 0xffffff, alpha: .6 });
    if (k >= 1) { P.fly = null; P.mode = 'land'; P.vy = 0; P.speed = 2; SFX.step(); }
    return;
  }
  let ix = 0, iy = 0;
  if (!UI.open) {
    const k = input.keys;
    ix = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + input.joy.x;
    iy = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + input.joy.y;
  }
  if (P.showT > 1) { ix = iy = 0; }
  if (P.eatT > 0) { P.eatT -= dt; if (P.eatT <= 0 || Math.hypot(ix, iy) > .25) stopEating(); }
  let mag = Math.min(1, Math.hypot(ix, iy)); if (mag < .12) mag = 0;
  const up = !UI.open && (input.up || input.keys.has('Space')), down = !UI.open && (input.down || input.keys.has('KeyC') || input.keys.has('ControlLeft'));
  const iced = W.ice?.(pos.x, pos.z), ground = (x, z) => P.mode === 'under' ? heightAt(x, z) : groundAt(x, z);
  const floor = ground(pos.x, pos.z), water = floor < -.62 && floor > (W.voidY ?? -1e9), SURF = -.07;
  if (P.rest && (mag || up || down || P.lunge > 0)) P.rest = false;
  if (P.slideT > 0) { P.slideT -= dt; if (UI.open || down || (input.upTap && !W.slideJump) || P.lunge > 0) P.slideT = 0; }
  const sliding = P.slideT > 0;
  const sprint = (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || Math.hypot(input.joy.x, input.joy.y) > .96) && P.energy > 4 && mag > 0;
  const swimming = P.mode === 'surface' || P.mode === 'under';
  const onIce = iced && P.mode === 'land';
  let top = water ? (sprint ? 10.6 : 6.6) : (sprint ? 9.9 : 5.05); if (P.food < 8) top *= .72;
  let want = P.yaw, turn = 0;
  if (mag) { const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), dx = c * ix - s * iy, dz = -s * ix - c * iy; want = Math.atan2(dx, dz); }
  const lunging = P.lunge > 0 && updateLunge(dt);
  if (!lunging) {
    turn = mag ? angDiff(P.yaw, want) : 0;
    if (sliding) turn = clamp(turn, -.8, .8);
    { const step = turn * Math.min(1, dt * (swimming ? 6 : 9)), max = dt * (swimming ? 6 : 8.5); P.yaw += clamp(step, -max, max); }
    if (!swimming && P.speed > 2) top *= 1 - .4 * Math.min(1, Math.abs(turn) / 2.2);
    P.speed = damp(P.speed, mag * top, swimming ? (mag * top > P.speed ? 3 : 1.1) : onIce ? (mag ? 2.4 : .9) : (mag ? 4.5 : 8), dt);
    if (sliding) P.speed = lerp(7, water ? 15 : onIce ? 19 : 16, smooth(0, 1, P.slideT / SLIDE_T));
    const stroke = swimming && mag && !sliding ? 1 + Math.sin(o.phase * 1.5) * .18 : 1;
    let nx = pos.x + Math.sin(P.yaw) * P.speed * stroke * dt, nz = pos.z + Math.cos(P.yaw) * P.speed * stroke * dt;
    const C = W.center, R0 = W.bounds, dc = Math.hypot(nx - C.x, nz - C.z); if (dc > R0) { nx = C.x + (nx - C.x) / dc * R0; nz = C.z + (nz - C.z) / dc * R0; }
    const nf = ground(nx, nz);
    const overVoid = W.voidY !== undefined && nf < W.voidY;
    if (overVoid ? true : (nf < -.62 || nf - pos.y < (P.mode === 'air' ? .5 : 1.6))) { pos.x = nx; pos.z = nz; } else { P.speed *= .5; P.slideT = Math.min(P.slideT || 0, .15); }
  }
  pushOut(pos, .65);
  let f2 = ground(pos.x, pos.z);
  const empty = W.voidY !== undefined && f2 < W.voidY;
  const w2 = f2 < -.62 && !empty, was = P.mode;
  if (lunging) { }
  else if (P.mode === 'air') {
    P.vy -= 19 * dt;
    /* en maintenant Sauter, on plane */
    if (up && P.vy < -2.4) { P.vy = damp(P.vy, -2.4, 12, dt); if (Math.random() < dt * 14) emit(pos.x, pos.y + .4, pos.z, { spread: 1.6, vy: .5, life: .8, size: .12, color: 0xffffff, alpha: .6 }); }
    pos.y += P.vy * dt;
    if (w2 && pos.y < SURF && P.vy < 0) { splash(pos.x, pos.z, clamp(-P.vy / 7, .5, 1.3)); SFX.splash(); P.mode = 'surface'; if (!down) P.vy *= .3; }
    else if (!w2 && !empty && pos.y <= f2 && P.vy <= 0) { pos.y = f2; P.vy = 0; P.mode = 'land'; SFX.step(); }
  } else if (empty) { P.mode = 'air'; P.vy = Math.min(P.vy, 0); }
  else if (w2) {
    if (was === 'land') { splash(pos.x, pos.z, .7); SFX.splash(); P.mode = 'surface'; P.vy = 0; pos.y = SURF; P.hole = { x: pos.x, z: pos.z }; }
    const gaze = cam.pitch - .24, under = down || was === 'under' || pos.y < -.75;
    if (under) {
      if (was === 'surface' && P.vy >= -.5) { P.vy = -4.6; splash(pos.x, pos.z, .45); burstBubbles(14); SFX.splash(); P.hole = { x: pos.x, z: pos.z }; }
      let vt = .8;
      if (down) vt = -4.4; else if (up) vt = 4.6; else if (mag) vt = Math.abs(gaze) > .12 ? clamp(-(gaze - Math.sign(gaze) * .12) * P.speed * 1.5, -5, 5) : 0;
      if (P.showT > 0) vt = 4.2; if (P.air <= 0) vt = 5;
      P.vy = damp(P.vy, vt, 3.5, dt); pos.y += P.vy * dt;
      /* sous la glace, on ne remonte qu'aux trous */
      if (W.ice?.(pos.x, pos.z) && pos.y > -.95) { pos.y = -.95; P.vy = Math.min(P.vy, 0); }
    } else {
      pos.y = damp(pos.y, SURF + Math.sin(time * 2.4) * .025, 9, dt); P.vy = 0;
      if (input.upTap) { P.vy = 7.2 + P.speed * .15; P.mode = 'air'; splash(pos.x, pos.z, .7); SFX.splash(); pos.y = SURF + .1; }
    }
    if (P.mode !== 'air') { pos.y = clamp(pos.y, f2 + .42, SURF + .04); P.mode = pos.y < -.75 ? 'under' : 'surface'; }
  } else {
    if (pos.y > f2 + .7 && was === 'land') { P.mode = 'air'; P.vy = 0; }
    else {
      P.mode = 'land'; pos.y = damp(pos.y, f2, 18, dt); P.vy = 0;
      if (input.upTap && !UI.open) { P.vy = W.jump || 6.8; P.mode = 'air'; SFX.squeak(1.2); }
    }
  }
  input.upTap = false;
  /* nuages rebondissants */
  for (const a of pads) if (a.kind === 'bounce' && P.vy <= .5 && Math.hypot(a.x - pos.x, a.z - pos.z) < a.r && pos.y < a.y + .5 && pos.y > a.y - 1.2) {
    pos.y = a.y + .5; P.vy = a.v; P.mode = 'air'; P.slideT = 0; SFX.coin(4); SFX.pop(); a.squash = .4;
    for (let i = 0; i < 20; i++) emit(a.x, a.y + .4, a.z, { spread: 2.5, vr: 3, vy: 2, g: 4, life: .9, size: .25, color: 0xffffff });
  }
  /* tombée dans le vide : un courant d'air la ramène */
  if (W.voidY !== undefined && pos.y < W.fall && !P.falling) {
    P.falling = true; fadeThen(() => { const s = P.safe || W.start; pos.set(s.x, groundAt(s.x, s.z), s.z); P.vy = 0; P.speed = 0; P.mode = 'land'; P.falling = false; comps.forEach(resetComp); toast('🌬️ Le vent t’a rattrapée et reposée sur l’île.'); });
  }
  if (P.mode === 'land' && W.voidY !== undefined && [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].every(([a, b]) => groundAt(pos.x + a, pos.z + b) > pos.y - 1)) P.safe = { x: pos.x, z: pos.z };
  const swim = P.mode === 'surface' || P.mode === 'under';
  if (sliding && P.mode === 'land') { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); for (let n = dt * 110; n > 0; n--) { const side = Math.random() < .5 ? -1 : 1, x = pos.x - fx * rr(-.2, 1.3) + fz * side * rr(.25, .7), z = pos.z - fz * rr(-.2, 1.3) - fx * side * rr(.25, .7); emit(x, pos.y + .12, z, { spread: .2, vr: 1.8, vy: rr(.6, 2.2), g: 5, life: rr(.4, .8), size: rr(.05, .11), color: W.spray || 0xffffff, alpha: .85 }); } }
  P.food = Math.max(0, P.food - dt * (sprint ? .2 : .1));
  if (P.rest) P.energy = Math.min(100, P.energy + dt * 9); else if (sprint) P.energy = Math.max(0, P.energy - dt * 4.5); else P.energy = Math.min(100, P.energy + dt * (P.food > 25 ? 2.8 : .8));
  if (P.mode === 'under') {
    const b = P.air; P.air = Math.max(0, P.air - dt * 100 / 40);
    if (b > 25 && P.air <= 25) { toast('🫧 Ton souffle s’épuise, remonte !'); SFX.bad(); }
    if (P.air <= 0 && W.ice?.(pos.x, pos.z) && P.hole && !P.falling) { P.falling = true; fadeThen(() => { pos.set(P.hole.x, SURF, P.hole.z); P.mode = 'surface'; P.air = 100; P.falling = false; toast('🫧 Aty et Ui t’ont tirée jusqu’au trou.'); }); }
  } else P.air = Math.min(100, P.air + dt * 45);
  if (P.mode === 'under' && Math.random() < dt * (4 + P.speed)) emit(pos.x + Math.sin(P.yaw) * 1.1, pos.y + .35, pos.z + Math.cos(P.yaw) * 1.1, { spread: .3, vy: 1.6, life: 2.2, size: .13, color: 0xd8fbff, alpha: .5, water: 'bubble' });
  if (P.mode === 'surface' && P.speed > 1.5) { if ((P.stepT -= dt * P.speed) < 0) { P.stepT = 2.2; addRipple(pos.x - Math.sin(P.yaw), pos.z - Math.cos(P.yaw), 1.7); if (Math.random() < .4) SFX.paddle(); } }
  if (P.mode === 'land' && P.speed > 1) { if ((P.stepT -= dt * P.speed) < 0) { P.stepT = 1.5; SFX.step(); if (sprint) emit(pos.x, pos.y + .1, pos.z, { spread: .6, vy: 1, life: .6, size: .3, color: W.spray || 0xd9c7a0, alpha: .4 }); } }
  o.group.position.copy(pos); o.group.rotation.y = P.yaw;
  const rate = clamp(angDiff(P.lastYaw ?? P.yaw, P.yaw) / Math.max(dt, .001), -8, 8); P.lastYaw = P.yaw;
  if (P.mode === 'land' && (was === 'surface' || was === 'under')) { o.shake = .7; }
  P.pitch = damp(P.pitch || 0, lunging ? clamp(-P.dir.y * 1.2, -1, 1) : P.mode === 'under' ? clamp(Math.atan2(-P.vy, Math.max(P.speed, 3)), -1, 1) : P.mode === 'air' ? clamp(-P.vy * .11, -.8, .8) : 0, 9, dt);
  o.body.rotation.x = P.pitch;
  if (P.eatT > 0) o.pose(dt, { eat: true, upright: true });
  else o.pose(dt, { slide: P.slideT > .15, turn: rate, speed: lunging ? 14 : P.speed, swim: swim || (P.mode === 'air' && water), surface: P.mode === 'surface' && !lunging, back: P.rest && swim, juggle: P.rest, upright: P.rest && !swim });
  if (P.speed > 2.5 && P.lunge <= 0 && P.showT <= 0) for (const f of prey) if (f.alive && (!f.fish || f.stam < .55) && Math.hypot(f.pos.x - pos.x - Math.sin(P.yaw), f.pos.y - pos.y, f.pos.z - pos.z - Math.cos(P.yaw)) < 1.1) catchIt(f);
  updateFishing(dt, time);
}

/* ---------- caméra ---------- */
const camPos = new THREE.Vector3(), camTarget = new THREE.Vector3(), camAim = new THREE.Vector3();
function updateCamera(dt, time, snap) {
  const p = player.pos;
  if (!G.started) {
    const T = W.title, a = T.a + Math.sin(time * .07) * .4;
    camera.position.set(T.x + Math.sin(a) * T.d, T.h + Math.sin(time * .11), T.z + Math.cos(a) * T.d); camera.lookAt(T.x, T.y, T.z); return;
  }
  if (G.cine && G.cine.type === 'cine') { cineCamera(dt, snap); return; }
  if (G.cine && G.cine.type === 'jeu') { jeuCamera(dt, snap); return; }
  cam.idle += dt;
  const wet = player.mode === 'under' || player.mode === 'surface';
  if (cam.idle > 1.2 && player.speed > 2 && !UI.open) { const d = angDiff(cam.yaw, player.yaw + Math.PI); cam.yaw += d * Math.min(1, dt * (wet ? 2 : 1.1)) * clamp((Math.cos(d) + .9), 0, 1); }
  if (player.mode === 'under' && cam.idle > 2.5) cam.pitch = damp(cam.pitch, .22, 1.2, dt);
  cam.close = damp(cam.close || 0, player.showT > 0 || player.eatT > 0 ? 1 : 0, 6, dt);
  if (player.showT > 0) cam.yaw += angDiff(cam.yaw, player.yaw + 2.1) * Math.min(1, dt * 2.6);
  const fov = (camera.aspect < .8 ? 68 : 58) + (player.lunge > 0 || player.slideT > 0 || player.fly ? 10 : wet ? smooth(6, 11, player.speed) * 8 : 0);
  if (Math.abs(camera.fov - fov) > .05) { camera.fov = damp(camera.fov, fov, 6, dt); camera.updateProjectionMatrix(); }
  const under = player.mode === 'under';
  camAim.set(p.x, p.y + (player.mode === 'land' ? 1.2 : .7), p.z);
  if (UI.talkingTo) { camAim.lerp(V1.copy(UI.talkingTo.pos).setY(UI.talkingTo.pos.y + .6), .5); camAim.y -= camera.aspect < 1 ? .9 : .5; }
  camTarget.lerp(camAim, snap ? 1 : 1 - Math.exp(-14 * dt));
  const dist = UI.talkingTo ? (camera.aspect < 1 ? 11.5 : 8) * (UI.talkingTo.wide || 1) : lerp(cam.dist * (under ? .74 : 1) * (player.fly ? 1.4 : 1), 4.4, cam.close);
  camPos.set(camTarget.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * dist, camTarget.y + Math.sin(cam.pitch) * dist, camTarget.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * dist);
  if (under) camPos.y = Math.min(camPos.y, -.45); else if (p.y > -.7 && p.y < 2) camPos.y = Math.max(camPos.y, .65);
  const floorAt = (x, z) => under ? heightAt(x, z) : groundAt(x, z);
  const floor = floorAt(camPos.x, camPos.z); if (camPos.y < floor + .6) camPos.y = floor + .6;
  for (let t = .3; t < 1; t += .14) { const x = lerp(camTarget.x, camPos.x, t), z = lerp(camTarget.z, camPos.z, t), need = floorAt(x, z) + .35, y = lerp(camTarget.y, camPos.y, t); if (y < need) camPos.y += (need - y) / t * .8; }
  let cut = 1;
  for (const b of camBlockers) {
    const dx = camPos.x - camTarget.x, dy = camPos.y - camTarget.y, dz = camPos.z - camTarget.z, ox = camTarget.x - b.x, oy = camTarget.y - b.y, oz = camTarget.z - b.z;
    const A = dx * dx + dy * dy + dz * dz, B = ox * dx + oy * dy + oz * dz, C = ox * ox + oy * oy + oz * oz - b.r * b.r;
    if (C < 0 || A < .01) continue; const D = B * B - A * C; if (D < 0) continue;
    const t = (-B - Math.sqrt(D)) / A; if (t > 0 && t < cut) cut = t;
  }
  if (cut < 1) camPos.lerpVectors(camTarget, camPos, Math.max(cut - .03, .32));
  if (snap) camera.position.copy(camPos); else camera.position.lerp(camPos, 1 - Math.exp(-11 * dt));
  camera.lookAt(camTarget);
}

/* ---------- écran : mission, carte, menu ---------- */
function questTarget() {
  const q = curQuest(); if (q.free) return null;
  if (W.target) { const t = W.target(); if (t) return t; }
  if (!G.active) return NPCS[q.g]?.pos;
  if (questReady()) return NPCS[turnInNpc()]?.pos;
  if (q.type === 'talk') return NPCS[q.to].pos;
  if (q.type === 'jeu') return NPCS[q.g].pos;
  if (q.type === 'race') return rings[G.race?.i]?.position;
  if (q.type === 'simon') return { x: q.stones.at[0], y: 0, z: q.stones.at[1] };
  const near = list => { let best = null, bd = 1e9; for (const t of list) { const d = Math.hypot(t.x - player.pos.x, t.z - player.pos.z); if (d < bd) { bd = d; best = t; } } return best; };
  if (q.type === 'slide') return near(piles.map(p => p.m.position));
  if (q.type === 'herd') { const loose = flock.filter(f => !f.home && !f.follow); return loose.length ? near(loose.map(f => f.m.position)) : { x: q.pen.x, y: floorY(q.pen.x, q.pen.z), z: q.pen.z }; }
  if (q.need) {
    const want = k => (G.bag[k] || 0) < (q.need[k] || 0);
    return near(items.filter(i => want(i.kind)).map(i => i.pos)) || near(prey.filter(f => f.alive && want(f.type)).map(f => f.pos));
  }
  if (q.at) return { x: q.at.x, y: floorY(q.at.x, q.at.z), z: q.at.z };
  return null;
}
refreshQuest = () => {
  if (!W) return;
  const q = curQuest(), box = $('quest');
  let title, how;
  if (q.free) { title = q.t; how = q.how; }
  else if (!G.active) { title = 'Va voir ' + NPCS[q.g].name; how = 'Suis le point orange sur la carte.'; }
  else if (questReady()) { title = '✅ ' + q.t; how = 'Retourne voir ' + NPCS[turnInNpc()].name + '.'; }
  else {
    title = q.t; how = q.how;
    if (q.need) how = needText(q.need) + (q.hint ? '\n' + q.hint : '');
    if (q.type === 'race' && G.race) how = `Anneaux ${G.race.i}/${rings.length}` + (!G.race.started ? ' · rejoins le premier' : q.time ? ` · ⏳ ${Math.ceil(G.race.time)} s` : '');
    if (q.type === 'slide') how = q.how + ` (${q.piles.length - piles.length}/${q.piles.length})`;
    if (q.type === 'herd') how = q.how + ` (${flock.filter(f => f.home).length}/${flock.length})`;
    if (q.type === 'simon' && simon) how = q.how + ` (manche ${Math.min(simon.round + 1, q.rounds.length)}/${q.rounds.length})`;
  }
  box.innerHTML = '<div class="thread"></div><h3></h3><div class="how"></div><div class="dist"></div>';
  box.children[0].textContent = threadText(); box.children[1].textContent = title; box.children[2].textContent = how;
  const bag = Object.entries(G.bag).filter(e => e[1] > 0);
  $('bagSum').textContent = bag.length ? bag.map(([k, v]) => ITEMS[k].ic + v).join(' ') : 'Besace vide';
  $('rank').textContent = G.fin ? 'Héros' : 'Voyageuse';
};
buildMap = () => {
  const N = 384; MAP.c.width = MAP.c.height = N; MAP.size = W.bounds * 2.2; MAP.x0 = W.center.x - MAP.size / 2; MAP.z0 = W.center.z - MAP.size / 2;
  const g = MAP.c.getContext('2d'), img = g.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = MAP.x0 + i / N * MAP.size, z = MAP.z0 + j / N * MAP.size, h = heightAt(x, z), c = W.map(x, z, h), o = (j * N + i) * 4;
    const sh = 1 + clamp((heightAt(x - 2, z - 2) - h) * -.07, -.2, .2);
    img.data[o] = c[0] * sh; img.data[o + 1] = c[1] * sh; img.data[o + 2] = c[2] * sh; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
};
drawMap = (cv, cx, cz, span, labels) => {
  const g = cv.getContext('2d'), Wd = cv.width, s = Wd / span, N = MAP.c.width, k = N / MAP.size;
  g.fillStyle = W.mapBg; g.fillRect(0, 0, Wd, Wd);
  g.drawImage(MAP.c, (cx - span / 2 - MAP.x0) * k, (cz - span / 2 - MAP.z0) * k, span * k, span * k, 0, 0, Wd, Wd);
  const P = (x, z) => [(x - cx) * s + Wd / 2, (z - cz) * s + Wd / 2], u = Wd / 232;
  const dot = (x, z, r, fill, edge) => { let [a, b] = P(x, z); if (!edge && (a < 0 || b < 0 || a > Wd || b > Wd)) return; const dx = a - Wd / 2, dy = b - Wd / 2, d = Math.hypot(dx, dy), m = Wd / 2 - 9 * u; if (edge && d > m) { a = Wd / 2 + dx / d * m; b = Wd / 2 + dy / d * m; } g.beginPath(); g.arc(a, b, r * u, 0, TAU); g.fillStyle = fill; g.fill(); g.lineWidth = 2 * u; g.strokeStyle = 'rgba(30,20,10,.8)'; g.stroke(); };
  for (const a of pads) if (a.kind === 'wind') dot(a.x, a.z, 3.5, '#bff4ff');
  for (const n of Object.values(NPCS)) if (!n.hidden) dot(n.pos.x, n.pos.z, 5, n.markCh ? (n.markCh === '?' ? '#9be27e' : '#ffd153') : '#e8d9b8');
  for (const c of comps) dot(c.pos.x, c.pos.z, 3.5, c.id === 'aty' ? '#f2b52e' : '#9fe0ff');
  const t = questTarget(); if (t) dot(t.x, t.z, 6.5, '#ff6f4f', !labels);
  const [px, pz] = P(player.pos.x, player.pos.z); g.save(); g.translate(px, pz); g.rotate(Math.PI - player.yaw); g.beginPath(); g.moveTo(0, -11 * u); g.lineTo(7 * u, 8 * u); g.lineTo(-7 * u, 8 * u); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#3b230e'; g.lineWidth = 2.5 * u; g.stroke(); g.restore();
  if (labels) { g.font = `600 ${8.5 * u}px Fredoka, sans-serif`; g.textAlign = 'center'; g.lineWidth = 3 * u; g.strokeStyle = 'rgba(12,35,38,.85)'; g.fillStyle = '#fff'; for (const [name, x, z] of W.places) { const [a, b] = P(x, z); g.strokeText(name, a, b); g.fillText(name, a, b); } }
};
openMap = () => openPanel(b => { el('h2', '🗺️ ' + W.name, '', b); const c = el('canvas', '', '', b); c.id = 'bigMap'; c.width = c.height = 700; drawMap(c, W.center.x, W.center.z, MAP.size, true); el('button', 'Fermer', 'pill', b).onclick = closePanel; });
const backHome = () => { save(); let ed = 'v2'; try { ed = localStorage.getItem('loutres-ed') || 'v2'; } catch (e) { } fadeThen(() => location.href = ed === 'v1' ? '../index.html' : '../v2/index.html'); };
openMenu = () => openPanel(b => {
  el('h2', '☰ Pause', '', b);
  el('p', MOBILE ? 'Joystick à gauche (pousse à fond pour sprinter). Glisse à droite pour tourner la caméra. Maintiens Sauter en l’air pour planer.' : 'ZQSD bouger · Maj sprint · Espace sauter (maintenir : planer) · C plonger · E agir · G glisser', '', b);
  el('button', 'Reprendre', 'pill', b).onclick = closePanel;
  el('button', '📜 Journal', 'pill', b).onclick = openJournal;
    el('button', `📖 Carnet des loutres (${carnetCount()}/${CARNET_N})`, 'pill', b).onclick = openCarnet;
  el('button', '🧭 Changer de monde', 'pill', b).onclick = () => openWorlds(W.id);
  el('button', '🏞️ Retour à la vallée', 'pill', b).onclick = backHome;
  el('button', '💾 Ma sauvegarde', 'pill', b).onclick = openSave;
  el('button', SFX.muted ? '🔇 Son coupé' : '🔊 Son activé', 'pill', b).onclick = () => { SFX.toggle(); openMenu(); };
  el('button', '✨ Graphismes : ' + ['légers', 'équilibrés', 'élevés'][Post.quality] + (qualityAuto ? ' (auto)' : ''), 'pill', b).onclick = () => { setQuality((Post.quality + 1) % 3, false); openMenu(); };
  el('button', '↺ Recommencer ce monde', 'pill', b).onclick = () => openPanel(c => {
    el('h2', 'Recommencer ce monde ?', '', c); el('p', 'Les missions de « ' + W.name + ' » repartiront de zéro. La vallée et les autres mondes ne bougent pas.', '', c);
    el('button', 'Non, je continue', 'pill', c).onclick = closePanel;
    el('button', 'Oui, recommencer', 'pill', c).onclick = () => { G.started = false; const m = mondesRead(); delete m.w[W.id]; mondesWrite(m); location.reload(); };
  });
});
function openJournal() {
  openPanel(b => {
    el('h2', '📜 ' + W.chapter, '', b);
    W.quests.forEach((q, i) => el('p', (i < G.qi ? '✅ ' : i === G.qi ? '▶️ ' : '▫️ ') + (i <= G.qi ? q.t : '…'), 'jline' + (i === G.qi ? ' now' : ''), b));
    el('button', 'Fermer', 'pill', b).onclick = closePanel;
  });
}
openSave = () => {
  save();
  openPanel(b => {
    el('h2', '💾 Ma sauvegarde', '', b);
    el('p', STORE_OK ? 'La partie s’enregistre toute seule sur cet appareil. Pour changer d’appareil, copie ce code et colle-le sur l’écran d’accueil de la vallée.' : '⚠️ Ce navigateur n’enregistre rien (navigation privée ?). Copie ce code.', '', b);
    let v = null; try { v = JSON.parse(localStorage.getItem('loutres-v1')); } catch (e) { }
    v ||= { v: 1, story: 1, qi: 0, active: false, prog: 0, bag: {}, tod: .66, day: 1, x: 45, z: 50, food: 80, energy: 100 };
    const t = el('textarea', '', 'code', b); t.readOnly = true; t.rows = 4; t.value = 'LOUTRE1-' + btoa(unescape(encodeURIComponent(JSON.stringify({ ...v, mondes: mondesRead() }))));
    el('button', '📋 Copier le code', 'pill', b).onclick = async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(t.value); ok = true; } catch (e) { t.focus(); t.setSelectionRange(0, t.value.length); try { ok = document.execCommand('copy'); } catch (e2) { } }
      toast(ok ? '✅ Code copié !' : 'Appuie longuement sur le code pour le copier.');
    };
    el('button', 'Fermer', 'pill', b).onclick = closePanel;
  });
};

/* ---------- sauvegarde ---------- */
function save() {
  if (!G.started || !W) return;
  const m = mondesRead(), p = G.cine?.type === 'jeu' ? G.cine.home.pos : player.safe && W.voidY !== undefined ? player.safe : player.pos;
  m.w[W.id] = { v: 2, qi: G.qi, active: G.active, prog: G.prog, bag: G.bag, best: G.best, fin: G.fin, x: +p.x.toFixed(1), z: +p.z.toFixed(1) };
  m.last = W.id; mondesWrite(m);
}
function loadWorld() {
  const s = mondesRead().w[W.id]; if (!s) return false;
  G.fin = !!s.fin;
  if (s.v === 2) { G.qi = clamp(s.qi | 0, 0, W.quests.length); G.active = !!s.active; G.prog = +s.prog || 0; } else if (G.fin) G.qi = W.quests.length;
  G.bag = {}; G.best = { ...s.best };
  if (Number.isFinite(s.x) && groundAt(s.x, s.z) > -.6) player.pos.set(s.x, groundAt(s.x, s.z), s.z);
  return true;
}

/* ---------- boucle ---------- */
let time = 0, last = performance.now(), hudT = 0, saveT = 0, fpsN = 0, fpsT = 0, promptText = '', qualityAuto = true;
function setQuality(q, auto) {
  qualityAuto = auto; Post.quality = q;
  if (grassMesh) grassMesh.geometry.instanceCount = Math.round(grassMesh.geometry.attributes.off.count * [.4, .8, 1][q]);
  pixelRatio = Math.min(devicePixelRatio || 1, [1, MOBILE ? 1.4 : 1.25, MOBILE ? 1.6 : 1.75][q]); renderer.setPixelRatio(pixelRatio); onResize();
  if (!auto) try { localStorage.setItem('loutres-q', q); } catch (e) { }
}
const fogUnder = col(0x0f5a68), arrowV = new THREE.Vector3();
function frame(dt) {
  time += dt; uTime.value = time;
  if (G.todGoal !== null) G.tod = damp(G.tod, G.todGoal, .6, dt);
  const paused = UI.open && !UI.talkingTo;
  if (!paused) {
    if (G.started) updatePlayer(dt, time);
    updatePrey(dt, player, time); updateCast(dt, time);
    if (G.started) { for (const c of comps) if (!G.cine) updateComp(c, dt, time); updateItems(dt, time); updateRace(dt); updateSimon(dt); updatePiles(); updateHerd(dt, time); checkGoals(); }
    updateParticles(dt); updateRipples(dt); W.ambient?.(dt, time);
    for (const a of pads) { a.squash = Math.max(0, (a.squash || 0) - dt); if (a.m && a.kind === 'bounce') a.m.scale.y = 1 - a.squash; if (a.kind === 'wind' && Math.random() < dt * 7 && Math.hypot(a.x - player.pos.x, a.z - player.pos.z) < 60) emit(a.x + rr(-1.5, 1.5), a.y + .2, a.z + rr(-1.5, 1.5), { vr: .6, vy: 3.5, life: 1.6, size: .16, color: 0xe8fdff, alpha: .8 }); }
  }
  updateCamera(dt, time);
  updateSky(G.tod, G.started ? player.pos : V2.set(W.title.x, 0, W.title.z));
  sky.position.copy(camera.position);
  const under = camera.position.y < -.05 && W.voidY === undefined;
  if (under) { scene.fog.color.copy(fogUnder).multiplyScalar(.3 + .7 * uSun.value); scene.fog.density = .032; }
  else { scene.fog.color.copy(fogBase); scene.fog.density = W.fog || .0036; }
  waterU.fogDensity.value = scene.fog.density; sky.visible = !under; scene.background = under ? scene.fog.color : null;
  $('veil').style.opacity = under ? .7 : 0;
  windU.uCam.value.copy(camera.position); if (G.started) windU.uPl.value.copy(player.pos);
  const furAt = d => d < 13 ? (Post.quality > 0 ? 1 : .5) : d < 24 ? .5 : d < 40 ? .25 : 0;
  if (player.otter) player.otter.setFur(furAt(camera.position.distanceTo(player.pos)));
  for (const n of Object.values(NPCS)) n.o.setFur?.(furAt(camera.position.distanceTo(n.pos)));
  for (const c of comps) c.o.setFur(furAt(camera.position.distanceTo(c.pos)));
  player.food = 100;
  if (G.started) updateHud(dt);
  Post.render(waterU, under);
}
/* arrivées à atteindre et zone où il faut marcher sans bruit */
let calm = null;
function checkGoals() {
  const q = curQuest(), P = player; if (!G.active || G.cine) return;
  if (q.type === 'reach' && Math.hypot(P.pos.x - q.at.x, P.pos.z - q.at.z) < (q.at.r || 5) && !P.fly && P.mode !== 'air') questDone();
  if (q.type === 'sneak' && G.prog < 1) {
    if (Math.hypot(P.pos.x - q.at.x, P.pos.z - q.at.z) < (q.at.r || 4)) { questDone(); return; }
    const d = Math.hypot(P.pos.x - q.zone.x, P.pos.z - q.zone.z);
    if (d > q.zone.r) { calm = null; return; }
    if (!calm) { calm = { x: P.pos.x, z: P.pos.z }; const a = Math.atan2(P.pos.x - q.zone.x, P.pos.z - q.zone.z); calm = { x: q.zone.x + Math.sin(a) * (q.zone.r + 1.5), z: q.zone.z + Math.cos(a) * (q.zone.r + 1.5) }; toast('🤫 Doucement… pousse à peine le joystick.'); }
    if (P.speed > 6.2 || P.slideT > 0 || P.mode === 'air') {
      q.noise?.(); SFX.bad(); const c = calm; P.pos.set(c.x, groundAt(c.x, c.z), c.z); P.speed = 0; P.vy = 0; P.slideT = 0; P.mode = 'land'; comps.forEach(resetComp);
    }
  }
}
function updateHud(dt) {
  if (G.cine) { $('prompt').classList.add('hidden'); promptText = ''; $('arrow').style.display = 'none'; return; }
  const P = player, dlg = UI.open;
  const c = dlg ? null : context(), t = c ? c.label : '';
  if (t !== promptText || dlg) { promptText = dlg ? '' : t; const e = $('prompt'); e.classList.toggle('hidden', !promptText); if (promptText) { e.textContent = ''; if (!MOBILE) { const k = document.createElement('kbd'); k.textContent = 'E'; e.append(k, ' '); } e.append(promptText); } }
  const target = questTarget(), a = $('arrow'); let show = false;
  if (target && !dlg) {
    arrowV.set(target.x, (target.y || 0) + 1, target.z).project(camera);
    const behind = arrowV.z > 1; let x = arrowV.x * (behind ? -1 : 1), y = arrowV.y * (behind ? -1 : 1);
    if (behind || Math.abs(x) > .82 || Math.abs(y) > .7) { show = true; const ang = Math.atan2(y, x), ex = innerWidth / 2 + Math.cos(ang) * innerWidth * .4, ey = innerHeight / 2 - Math.sin(ang) * innerHeight * .28; a.style.transform = `translate(${ex - 15}px,${ey - 15}px) rotate(${Math.PI / 2 - ang}rad)`; }
  }
  a.style.display = show ? '' : 'none';
  if ((hudT -= dt) > 0) return; hudT = .12;
  $('bFood').style.width = P.food + '%'; $('bEnergy').style.width = P.energy + '%'; $('bAir').style.width = P.air + '%';
  drawMap($('mm'), P.pos.x, P.pos.z, 110, false);
  $('clock').textContent = W.icon + ' ' + W.short;
  if (G.race?.started) refreshQuest();
  const d = $('quest').querySelector('.dist'); if (d) d.textContent = target ? '➤ à ' + Math.max(1, Math.round(Math.hypot(target.x - P.pos.x, target.z - P.pos.z))) + ' pas' : '';
}
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
  if (window.__hold || document.hidden) return;
  frame(dt);
  SFX.update(time, W.waterSound ?? .4, 0, camera.position.y < 0 && W.voidY === undefined, nightness);
  if (G.started && (saveT += dt) > 5) { saveT = 0; save(); }
  if (raw > .25 || !G.started || time < 5) { fpsN = fpsT = 0; return; }
  fpsN++; fpsT += raw;
  if (fpsT > 4) { const fps = fpsN / fpsT; if (qualityAuto && fps < 25) { if (Post.quality > 0) setQuality(Post.quality - 1, true); else if (pixelRatio > .75) { pixelRatio = Math.max(.75, pixelRatio - .2); renderer.setPixelRatio(pixelRatio); onResize(); } } fpsN = fpsT = 0; }
}

/* ---------- l'identité de chaque monde : sol, ciel, eau, couleurs, interface ---------- */
function dressWorld() {
  if (W.floor) for (const m of scene.children.filter(o => o.isMesh && o.geometry.attributes.splat)) {
    const mat = m.material, prev = mat.onBeforeCompile;
    if (mat.userData.floor) continue; mat.userData.floor = true;
    mat.onBeforeCompile = s => { prev(s); const f = s.fragmentShader, a = f.indexOf('if(vW.y>.12){'), b = f.indexOf('#include <emissivemap_fragment>'); if (a > 0 && b > a) s.fragmentShader = f.slice(0, a) + W.floor + '\n      ' + f.slice(b); };
    mat.needsUpdate = true;
  }
  if (W.skyFx) {
    let f = sky.material.fragmentShader.replace('for(int i=0;i<3;i++){', 'for(int i=0;i<0;i++){');
    sky.material.fragmentShader = f.replace('gl_FragColor=vec4(c,1.);', W.skyFx + '\n    gl_FragColor=vec4(c,1.);'); sky.material.needsUpdate = true;
  }
  if (W.scat) { const w = fxScene.children.find(o => o.isMesh && o.renderOrder === 1).material; w.fragmentShader = w.fragmentShader.replace('vec3 scat=mix(vec3(.016,.105,.075),vec3(.006,.085,.15),sea)', 'vec3 scat=' + W.scat); w.needsUpdate = true; }
  if (W.grade) Post.grade(W.grade);
  if (W.css) document.head.appendChild(document.createElement('style')).textContent = W.css;
}

/* ---------- démarrage ---------- */
document.head.appendChild(document.createElement('style')).textContent = '#bBag,#bagSum,.bar:has(#bFood){display:none!important}';
function start(fresh) {
  if (G.started) return; SFX.start(); SFX.squeak(1.2);
  G.started = true; $('title').classList.add('out'); setTimeout(() => $('title').classList.add('hidden'), 900);
  $('hud').classList.remove('hidden'); if (MOBILE) $('joy').classList.remove('hidden');
  comps.forEach(resetComp);
  if (G.active) setupQuest(curQuest());
  cam.yaw = player.yaw + Math.PI; cam.pitch = .28; camTarget.copy(player.pos); updateCamera(.016, time, true); refreshQuest(); save();
  if (fresh) setTimeout(() => { const n = NPCS[W.quests[0].g]; tell(n, W.welcome); }, 1000);
}
function init() {
  let id = new URLSearchParams(location.search).get('m') || mondesRead().last; if (!WORLDS[id]) id = 'neige';
  W = WORLDS[id]; W.id = id;
  document.title = W.name + ' · La Vallée des Loutres';
  G.tod = W.tod; G.todGoal = W.tod;
  if (W.sky) {   /* le ciel du monde le jour, un crépuscule rose, puis la nuit étoilée */
    const night = [0x0c1438, 0x343f74, 0xa6bcff, 1.0, .7], dusk = [0x54508e, 0xff9f7a, 0xffa25a, 2.2, .75];
    SKY_KEYS.length = 0; SKY_KEYS.push([0, ...night], [.22, ...night], [.3, ...W.sky], [.66, ...W.sky], [.74, ...dusk], [.83, ...night], [1.01, ...night]);
  }
  rawHeight = W.height; terrainColor = W.color; HOME.x = W.title.x; HOME.z = W.title.z;
  const flatGround = groundAt;
  if (W.ground) groundAt = (x, z) => W.ground(x, z, flatGround(x, z));
  Object.assign(ITEMS, W.items); if (W.fish) for (const [k, f] of Object.entries(W.fish)) { FISH[k] = f.look; DRAIN[k] = f.drain; CM[k] = f.cm; }
  buildHeights(); buildTextures(); buildTerrain(); if (W.grass) buildGrass(); waterU = buildWater(); waterU.uMagic.value = 0;
  if (W.grass === false && grassMesh) grassMesh.visible = false;
  try { const q = localStorage.getItem('loutres-q'); if (q !== null) setQuality(+q, false); else setQuality(MOBILE ? 1 : 2, true); } catch (e) { setQuality(1, true); }
  buildHanging();
  player.pos = new THREE.Vector3(W.start.x, floorY(W.start.x, W.start.z), W.start.z); player.yaw = W.start.yaw;
  W.build();
  dressWorld();
  player.otter = new Otter({ fur: 0x7f6d5c, scale: 1.14 }); if (!W.outfit) player.otter.addCrown(0xff8fb3); scene.add(player.otter.group);
  const resumed = loadWorld();
  addCousines(); carnetButton();
  player.otter.group.position.copy(player.pos); player.otter.group.rotation.y = player.yaw; player.otter.pose(.016, {});
  buildCompanions(); buildMap();
  if (W.outfit) { W.outfit(player.otter, 'moi'); for (const n of comps) W.outfit(n.o, n.id); }
  /* écran titre du monde */
  const t = $('title'); t.querySelector('h1').innerHTML = '<span></span>'; const h1 = t.querySelector('h1'); h1.firstChild.textContent = W.chapter; h1.append(W.name);
  t.querySelector('p').textContent = W.blurb;
  $('btnContinue').hidden = true; $('btnCode').hidden = true; $('codeBox').classList.add('hidden');
  const bn = $('btnNew'); bn.disabled = false; bn.textContent = G.fin ? 'Revenir ici' : resumed && G.qi + G.prog + (G.active ? 1 : 0) > 0 ? 'Reprendre' : 'Partir à l’aventure';
  bn.onclick = () => start(G.qi === 0 && !G.active);
  const other = el('button', '🧭 Changer de monde', 'link'), home = el('button', '🏞️ Retour à la vallée', 'link');
  other.onclick = () => openWorlds(W.id); home.onclick = backHome; bn.after(other, home);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { input.clear(); save(); SFX.pause(true); } else { last = performance.now(); SFX.pause(false); } });
  addEventListener('pointerdown', () => { if (G.started) SFX.start(); });
  window.__game = { W, G, player, NPCS, items, pads, comps, prey, stones, rings, piles, flock, frame, start, openDialog: n => openDialog(n), context, doAction, collect, take, completeQuest, acceptQuest, questDone, curQuest, questTarget, input, cam, UI, hopPress, cineNext, endCine, startCine, startJeu, quitJeu, get jeu() { return JEU; }, COUSINES, openCarnet, camera, startSlide, touchStone, replaySimon, sendComp, startFly, closeDialog, closePanel, openMap, openMenu, renderer, camera, get simon() { return simon; }, get hop() { return hop; }, resetComp, groundAt: (x, z) => groundAt(x, z), heightAt };
  requestAnimationFrame(t2 => { last = t2; loop(t2); });
}
