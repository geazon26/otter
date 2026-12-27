/* ===== Les jeux : un genre par monde =====
   neige : la descente (piste) et l'arène (boules de neige, pingouins)
   mangrove : le jet d'eau (on touche pour viser)
   ciel : le vol
   Une quête de type 'jeu' donne { jeu, o } ; le cadre ci-dessous fait le reste. */
const JEUX = {};
let JEU = null;

/* ---------- l'écran de jeu ---------- */
document.head.appendChild(document.createElement('style')).textContent = `
#jeu{position:fixed;inset:0;z-index:40;touch-action:none;-webkit-user-select:none;user-select:none}
#jeu.hidden,#jeu .hidden{display:none}
#jeuTop{position:absolute;left:50%;top:calc(var(--st) + 10px);transform:translateX(-50%);width:min(92%,420px);padding:8px 14px 10px;text-align:center;pointer-events:none}
#jeuTop b{display:block;color:var(--gold);font-size:13px;font-weight:600}
#jeuTop span{font-size:17px;font-weight:600;white-space:pre-line}
#jeuBar{height:7px;border-radius:5px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:6px}
#jeuBar s{display:block;height:100%;background:linear-gradient(90deg,#8fe3ff,#ffe27a)}
#jeuMsg{position:absolute;left:8px;right:8px;top:27%;text-align:center;font-size:27px;font-weight:700;color:#fff6d8;text-shadow:0 2px 0 #3a2a12,0 0 18px rgba(0,0,0,.65);pointer-events:none;opacity:0;transition:opacity .2s}
#jeuMsg.on{opacity:1}
#jeuNeige{position:absolute;left:0;right:0;bottom:0;height:42%;pointer-events:none;opacity:.12;background:radial-gradient(60% 45% at 15% 100%,#fff 60%,transparent),radial-gradient(55% 55% at 55% 104%,#eef6ff 60%,transparent),radial-gradient(60% 48% at 90% 100%,#fff 60%,transparent),linear-gradient(transparent 30%,rgba(255,255,255,.75))}
#jeuAct{position:absolute;right:calc(var(--sr,0px) + 20px);bottom:calc(var(--sb) + 28px);width:112px;height:112px;border-radius:50%;border:4px solid #fff3c4;background:radial-gradient(circle at 35% 30%,#ffe9a0,#f0a233);color:#4a2a0a;font:700 21px Fredoka,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.4)}
#jeuAct:active,#jeuAct.on{transform:scale(.92)}
#jeuQuit{position:absolute;left:calc(var(--sl,0px) + 10px);bottom:calc(var(--sb) + 10px);opacity:.85;font-size:13px}
#jeuCard{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88%,380px);padding:18px 18px 14px;text-align:center}
#jeuCard h3{color:var(--gold);font-size:21px;margin-bottom:8px}
#jeuCard p{font-size:15px;line-height:1.45;margin-bottom:12px;white-space:pre-line}
#jeuCard button{margin:4px}
#jeuCard p.savais{font-size:13px;opacity:.85}
#jeuStick{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:rgba(255,255,255,.14);pointer-events:none}
#jeuStick i{position:absolute;left:34px;top:34px;width:44px;height:44px;border-radius:50%;background:rgba(255,245,220,.9)}
#jeuArrow{position:absolute;left:0;top:0;width:34px;height:34px;pointer-events:none;font-size:30px;line-height:34px;text-align:center;color:#ffe27a;text-shadow:0 0 8px #000}`;
const jeuEl = document.createElement('div'); jeuEl.id = 'jeu'; jeuEl.className = 'hidden';
jeuEl.innerHTML = '<div id="jeuTop" class="card"><b></b><span></span><div id="jeuBar"><s></s></div></div><div id="jeuArrow" class="hidden">➤</div><div id="jeuMsg"></div><div id="jeuStick" class="hidden"><i></i></div><button id="jeuAct" class="hidden" type="button"></button><button id="jeuQuit" class="pill" type="button">✕ Quitter</button><div id="jeuCard" class="card hidden"></div>';
document.body.appendChild(jeuEl);
const jq = s => jeuEl.querySelector(s);

/* clavier */
const jKeys = new Set();
addEventListener('keydown', e => { if (!JEU) return; jKeys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat && (e.code === 'Space' || e.code === 'KeyE')) e.preventDefault(); });
addEventListener('keyup', e => jKeys.delete(e.code));
const keyAxis = (plus, minus) => (plus.some(k => jKeys.has(k)) ? 1 : 0) - (minus.some(k => jKeys.has(k)) ? 1 : 0);
const keyX = () => keyAxis(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']);
const keyY = () => keyAxis(['ArrowUp', 'KeyW', 'KeyZ'], ['ArrowDown', 'KeyS']);

/* manche qui apparaît sous le doigt */
function makeStick() {
  let id = null, ox = 0, oy = 0;
  const v = { x: 0, y: 0 }, el_ = jq('#jeuStick'), knob = el_.firstElementChild;
  const reset = () => { id = null; v.x = v.y = 0; el_.classList.add('hidden'); };
  return {
    v, reset,
    ptr(type, x, y, pid) {
      if (type === 'down' && id === null) { id = pid; ox = x; oy = y; el_.style.left = x + 'px'; el_.style.top = y + 'px'; el_.classList.remove('hidden'); knob.style.transform = ''; }
      else if (pid !== id) return;
      else if (type === 'move') { let dx = x - ox, dy = y - oy; const d = Math.hypot(dx, dy), m = 52; if (d > m) { dx *= m / d; dy *= m / d; } v.x = dx / m; v.y = -dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; }
      else if (type === 'up') reset();
    },
    get() { return { x: clamp(v.x + keyX(), -1, 1), y: clamp(v.y + keyY(), -1, 1) }; }
  };
}

for (const [ev, type] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'up']]) jeuEl.addEventListener(ev, e => {
  if (!JEU || e.target.closest('button,#jeuCard')) return;
  e.preventDefault(); if (type === 'down') { SFX.start(); try { jeuEl.setPointerCapture(e.pointerId); } catch (x) { } }
  if (JEU.state === 'play') JEU.ptr?.(type, e.clientX, e.clientY, e.pointerId);
});
jeuEl.addEventListener('contextmenu', e => e.preventDefault());
jq('#jeuAct').addEventListener('pointerdown', e => { e.preventDefault(); jeuAction(); });
jq('#jeuQuit').onclick = () => quitJeu();

function jeuCard(title, text, buttons, savais) {
  const c = jq('#jeuCard'); c.textContent = ''; el('h3', title, '', c); el('p', text, '', c);
  if (savais) el('p', '💡 Le savais-tu ? ' + pick(SAVAIS[W.id]), 'savais', c);
  for (const [label, fn, main] of buttons) { const b = el('button', label, main ? 'big' : 'pill', c); b.onclick = fn; }
  c.classList.remove('hidden');
}
const hideCard = () => jq('#jeuCard').classList.add('hidden');
let msgT = 0, hudKey = '';
function jeuMsg(text, t = 1.3) { const m = jq('#jeuMsg'); m.textContent = text; m.classList.add('on'); msgT = t; }
/* compteur en haut : texte et jauge de 0 à 1 */
function jeuHud(text, k) {
  const key = text + '|' + Math.round((k ?? -1) * 100); if (key === hudKey) return; hudKey = key;
  jq('#jeuTop span').textContent = text; jq('#jeuBar').classList.toggle('hidden', k === undefined); if (k !== undefined) jq('#jeuBar s').style.width = clamp(k, 0, 1) * 100 + '%';
}
function jeuButton(label) { const b = jq('#jeuAct'); b.textContent = label || ''; b.classList.toggle('hidden', !label); }
function jeuAction() {
  if (!JEU || JEU.state !== 'play') return;
  const b = jq('#jeuAct'); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110);
  JEU.act?.();
}
/* flèche vers le prochain but, quand il sort de l'écran */
const arrowP = new THREE.Vector3();
function jeuArrow(target) {
  const a = jq('#jeuArrow'); let show = false;
  if (target && JEU.state === 'play') {
    camera.updateMatrixWorld(); arrowP.copy(target).project(camera);
    const behind = arrowP.z > 1, x = arrowP.x * (behind ? -1 : 1), y = arrowP.y * (behind ? -1 : 1);
    if (behind || Math.abs(x) > .85 || Math.abs(y) > .75) { show = true; const g = Math.atan2(y, x); a.style.transform = `translate(${innerWidth / 2 + Math.cos(g) * innerWidth * .4 - 17}px,${innerHeight / 2 - Math.sin(g) * innerHeight * .3 - 17}px) rotate(${-g}rad)`; }
  }
  a.classList.toggle('hidden', !show);
}

/* ---------- lancer, finir, quitter ---------- */
function startJeu(q, replay, skipIntro) {
  if (G.cine || !JEUX[q.jeu]) return;
  if (UI.talkingTo) closeDialog(); if (!$('panel').classList.contains('hidden')) closePanel();
  input.clear(); Object.assign(player, { speed: 0, slideT: 0, rest: false, lunge: 0, fly: null }); stopEating(); lockMark.visible = false;
  const home = { pos: player.pos.clone(), yaw: player.yaw, tod: G.todGoal, mode: player.mode };
  G.cine = { type: 'jeu', home };
  $('hud').classList.add('hidden'); $('joy').classList.add('hidden'); $('prompt').classList.add('hidden'); $('arrow').style.display = 'none';
  jKeys.clear(); hudKey = ''; msgT = 0; jq('#jeuMsg').classList.remove('on'); jeuEl.classList.remove('hidden'); jq('#jeuTop b').textContent = q.t;
  JEU = { q, replay, state: 'intro', t: 0, root: new THREE.Group(), stick: makeStick() };
  JEU.stick.reset(); scene.add(JEU.root);
  if (q.tod !== undefined) { G.tod = G.todGoal = q.tod; }
  jeuButton(null); jeuHud('', undefined);
  JEUX[q.jeu](JEU, q.o || {});
  const go = () => { hideCard(); JEU.state = 'play'; jKeys.clear(); SFX.quest(); };
  if (skipIntro) go(); else jeuCard(q.t, JEU.help, [['C’est parti !', go, 1], ['Plus tard', quitJeu]]);
  jeuCamera(.016, true);
}
function finJeu(win, text) {
  if (!JEU || JEU.state !== 'play') return; JEU.state = 'end'; JEU.stick.reset(); jeuButton(null); jq('#jeuArrow').classList.add('hidden');
  const { q, replay } = JEU;
  if (win) { SFX.win(); jeuCard('Bravo !', text, [['Continuer', () => { quitJeu(); if (!replay) questDone(); }, 1]], true); }
  else { SFX.bad(); jeuCard('Presque !', text, [['↻ Réessayer', () => { quitJeu(); startJeu(q, replay, true); }, 1], ['Plus tard', quitJeu]]); }
}
function quitJeu() {
  if (!JEU) return; const h = G.cine.home, J = JEU;
  J.stop?.(); J.root.removeFromParent(); JEU = null; G.cine = null; jeuEl.classList.add('hidden'); hideCard();
  $('hud').classList.remove('hidden'); if (MOBILE) $('joy').classList.remove('hidden');
  player.pos.copy(h.pos); player.yaw = h.yaw; player.mode = h.mode === 'under' ? 'surface' : h.mode; player.speed = 0; player.vy = 0;
  const g = player.otter.group; g.position.copy(player.pos); g.rotation.set(0, h.yaw, 0); player.otter.body.rotation.set(0, 0, 0);
  G.todGoal = h.tod; if (h.tod !== null) G.tod = h.tod;
  for (const c of comps) { resetComp(c); c.o.group.rotation.set(0, player.yaw, 0); c.o.body.rotation.set(0, 0, 0); c.o.group.position.copy(c.pos); }
  cam.yaw = player.yaw + Math.PI; cam.pitch = .28; camTarget.copy(player.pos); updateCamera(.016, 0, true); refreshQuest(); save();
}
function updateJeu(dt, time) {
  const J = JEU; if (!J) return;
  if (J.state === 'play') J.t += dt;
  if ((msgT -= dt) <= 0) jq('#jeuMsg').classList.remove('on');
  J.update(dt, time);
}
function jeuCamera(dt, snap) {
  if (!JEU) return;
  JEU.camera(camPos, camTarget);
  const fov = camera.aspect < .8 ? (JEU.fov || 66) : 52; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (snap) { camera.position.copy(camPos); JEU.look = camTarget.clone(); }
  else { camera.position.lerp(camPos, 1 - Math.exp(-(JEU.follow || 8) * dt)); JEU.look.lerp(camTarget, 1 - Math.exp(-(JEU.follow || 8) * dt)); }
  camera.lookAt(JEU.look); camera.updateMatrixWorld();
}

/* ---------- petits outils ---------- */
const jMesh = (parts, mat = feltM, cast = true) => solidMesh(parts, mat, cast);
/* place une loutre du jeu et l'anime */
function pose3(o, x, y, z, yaw, pitch, state, dt, roll = 0) {
  o.group.position.set(x, y, z); o.group.rotation.set(0, yaw, 0); o.body.rotation.x = pitch; o.pose(dt, { ...state, roll });
}
const burst = (p, n, color, o = {}) => { for (let i = 0; i < n; i++) emit(p.x, p.y, p.z, { spread: 1, vr: 5, vy: 3, g: 8, life: .9, size: .22, color, ...o }); };

/* ============================================================
   LA DESCENTE (neige) : on glisse, on vise une voie, on saute
   o.mode : flocons | course | castors | avalanche
   ============================================================ */
JEUX.piste = (J, o) => {
  const mode = o.mode, L = { flocons: 380, course: 420, castors: 470, avalanche: 450 }[mode];
  const O = { x: 900, y: 92, z: 0 }, W2 = 7.5, SL = .16;
  const cx = s => O.x + 9 * Math.sin(s * .021) + 4 * Math.sin(s * .047 + 1);
  const bank = u => { const a = Math.abs(u); return a < W2 ? 0 : a < 15 ? (a - W2) ** 2 * .09 : 5.06 - (a - 15) * .75; };
  const gy = s => O.y - s * SL;
  const at = (s, u, h = 0) => new THREE.Vector3(cx(s) + u, gy(s) + bank(u) + h, O.z - s);
  /* le couloir de neige */
  {
    const us = [-46, -30, -15, -13, -11, -9, -7.5, -5, -2.5, 0, 2.5, 5, 7.5, 9, 11, 13, 15, 30, 46], pos = [], colr = [], idx = [], c = new THREE.Color();
    const S0 = -40, S1 = L + 130, ST = 2.5, NS = Math.ceil((S1 - S0) / ST) + 1;
    for (let i = 0; i < NS; i++) {
      const s = S0 + i * ST;
      for (const u of us) {
        const p = at(s, u); pos.push(p.x, p.y, p.z);
        const a = Math.abs(u); c.set(a < W2 ? 0xf4f9ff : a <= 15 ? 0xdbe8fa : 0xb4c8ea);
        if (a < W2 && (Math.floor(s / 5) & 1)) c.multiplyScalar(.93);
        if (a === 7.5) c.set(0x8fc4f0);
        colr.push(c.r, c.g, c.b);
      }
    }
    const n = us.length;
    for (let i = 0; i < NS - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; J.root.add(m);
  }
  const r = rng(mode.length * 31 + 7);
  /* sapins, fanions de départ et d'arrivée */
  {
    const list = [];
    for (let s = -30; s < L + 110; s += 3.4) for (const side of [-1, 1]) { const u = side * (11 + r() * 16), p = at(s + r() * 3, u, -.2); list.push({ x: p.x, y: p.y, z: p.z, ry: r() * TAU, s: .7 + r() * .7 }); }
    for (const m of scatter(WORLDS.neige.fir(true), feltM, list, { cast: false, chunk: 80 })) J.root.add(m);
    for (const s of [0, L]) {
      const a = at(s, -W2), b = at(s, W2), P = [limb(a.x, a.y - .3, a.z, a.x, a.y + 5, a.z, .22, .18, 0x7a5338), limb(b.x, b.y - .3, b.z, b.x, b.y + 5, b.z, .22, .18, 0x7a5338)];
      for (let i = 0; i < 15; i++) P.push(pc(new THREE.ConeGeometry(.45, .9, 4), [0xe2574c, 0xf2b63d, 0x4aa3a0][i % 3], lerp(a.x, b.x, (i + .5) / 15), lerp(a.y, b.y, (i + .5) / 15) + 4.4, a.z, 1, 1, .2, Math.PI));
      P.push(boxg(b.x - a.x, .14, .14, 0xf2dfb4, (a.x + b.x) / 2, a.y + 4.9, a.z));
      J.root.add(jMesh(P));
    }
  }
  /* obstacles, flocons, petits castors */
  const obst = [], flakes = [], kids = [];
  const rockG = merge([sph(.95, 0x7f8aa6, 0, .45, 0, 1.2, .8, 1, 10, 8), sph(.7, 0xf6faff, 0, .95, 0, 1.3, .45, 1.1, 10, 8)]);
  const logG = merge([cyl(.42, .42, 4.4, 0x8a5a34, 0, .45, 0, 10, 0, 0, Math.PI / 2), cyl(.3, .3, 4.45, 0xc9995e, 0, .45, 0, 10, 0, 0, Math.PI / 2), sph(.34, 0xf6faff, 0, .86, 0, 6, .5, 1.1, 10, 8)]);
  const manG = merge([sph(.85, 0xf6faff, 0, .7, 0), sph(.6, 0xf6faff, 0, 1.75, 0), pc(new THREE.ConeGeometry(.12, .55, 8), 0xf08a35, 0, 1.75, .75, 1, 1, 1, Math.PI / 2), sph(.08, 0x20160f, -.2, 1.95, .52), sph(.08, 0x20160f, .2, 1.95, .52), cyl(.3, .3, .5, 0x35506b, 0, 2.45, 0), cyl(.55, .55, .07, 0x35506b, 0, 2.2, 0), pc(new THREE.TorusGeometry(.55, .13, 8, 20), 0xd94f43, 0, 1.3, 0, 1, 1, 1, Math.PI / 2)]);
  const lanes = [-4.8, 0, 4.8];
  const addObst = (s, u, kind) => {
    const m = new THREE.Mesh(kind === 'log' ? logG : kind === 'man' ? manG : rockG, feltM); m.castShadow = true; m.position.copy(at(s, u)); J.root.add(m);
    obst.push({ s, u, kind, m, w: kind === 'log' ? 2.5 : 1.2, hit: false });
  };
  const flakeG = merge([0, 1, 2].map(i => pc(new THREE.BoxGeometry(1.1, .14, .14), 0xffffff, 0, 0, 0, 1, 1, 1, 0, 0, i * Math.PI / 3)).concat(sph(.2, 0xfff2a8, 0, 0, 0)));
  const addFlake = (s, u) => { const m = new THREE.Mesh(flakeG, glowM); m.position.copy(at(s, u, 1.1)); J.root.add(m); flakes.push({ s, u, m, got: false }); };
  let prevFree = 1;
  for (let s = 45; s < L - 20; s += 15) {
    let free = r() * 3 | 0; if (Math.abs(free - prevFree) > 1) free = 1; prevFree = free;
    const lane = r() * 3 | 0, k = r();
    if (s > 60 && k < .2) addObst(s + 6, lanes[free] * .4, 'log');
    else for (let i = 0; i < 3; i++) if (i !== free && r() < (mode === 'avalanche' ? .72 : .6)) addObst(s + 6 + r() * 3, lanes[i] + (r() - .5), r() < .3 ? 'man' : 'rock');
    for (let i = 0; i < 4; i++) addFlake(s - 3 + i * 2.6, lanes[free] + (lanes[lane] - lanes[free]) * 0);
  }
  const NEED = 35;
  if (mode === 'castors') for (let i = 0; i < 5; i++) {
    const k = new Otter({ species: 'beaver', fur: 0x9a6438, cream: 0xeacb98, paw: 0x64432f, scale: .6 }); J.root.add(k.group);
    kids.push({ k, s: 75 + i * 80, u: lanes[(i * 2 + 1) % 3], got: false, lost: false });
  }
  /* les personnages */
  let ko = null; const foe = { s: 0, u: 3.5, v: 0 };
  if (mode === 'course') { ko = new Otter(KOTARO_LOOK); J.root.add(ko.group); }
  let wall = null;
  if (mode === 'avalanche') {
    const P = []; for (let i = 0; i < 46; i++) { const u = -13 + (i % 16) * 1.75 + r(), h = (i / 16 | 0) * 1.5; P.push(sph(1.2 + r() * 1.1, i % 3 ? 0xf6faff : 0xd5e6fa, u, h + r(), r() * 2 - 1, 1, 1, 1, 10, 8)); }
    wall = jMesh(P, feltM, false); J.root.add(wall);
    /* la neige qui remonte sur l'écran quand elle se rapproche */
    const veil = document.createElement('div'); veil.id = 'jeuNeige'; jeuEl.prepend(veil); J.stop = () => veil.remove();
  }
  const P = { s: 0, u: 0, tu: 0, h: 0, vy: 0, v: 12, inv: 0, got: 0, gap: 24, n: 0 };
  let px = null, pid = null;
  J.fov = 68; J.follow = 9;
  J.help = 'Glisse ton doigt à gauche et à droite pour te diriger.\nTouche « Sauter » pour passer les troncs.\n' + ({
    flocons: `Attrape ${NEED} flocons avant l’arrivée.`, course: 'Arrive en bas avant Kotaro. Les flocons te font aller plus vite.',
    castors: 'Récupère au moins 4 petits castors sur la pente.', avalanche: 'Ne te cogne pas : l’avalanche est derrière toi !'
  })[mode];
  jeuButton('Sauter');
  J.act = () => { if (P.h <= .01) { P.vy = 8.6; SFX.squeak(1.3); } };
  J.ptr = (type, x, y, id) => {
    if (type === 'down') { pid = id; px = x; }
    else if (id !== pid) return;
    else if (type === 'move') { P.tu = clamp(P.tu + (x - px) * 19 / Math.min(innerWidth, 520), -8.4, 8.4); px = x; }
    else pid = null;
  };
  J.input = P;
  J.obst = obst; J.flakes = flakes; J.kids = kids;
  J.update = (dt, time) => {
    const play = J.state === 'play';
    if (play) {
      P.tu = clamp(P.tu + keyX() * 15 * dt, -8.4, 8.4);
      if (keyY() > 0) J.act();
      const max = 20.5 + (mode === 'course' ? Math.min(3, P.n * .12) : 0);
      P.v = damp(P.v, max, .8, dt); P.s += P.v * dt; P.inv -= dt;
    } else if (J.state === 'end') { P.v = damp(P.v, 0, 1.5, dt); P.s += P.v * dt; }
    const u0 = P.u; P.u = damp(P.u, P.tu, 9, dt);
    P.vy -= 24 * dt; P.h = Math.max(0, P.h + P.vy * dt); if (P.h <= 0) P.vy = 0;
    const lean = (P.u - u0) / Math.max(dt, .001);
    const head = s => Math.atan2(cx(s + 2) - cx(s - 2), -4);
    const me = at(P.s, P.u, P.h);
    player.pos.copy(me);
    pose3(player.otter, me.x, me.y, me.z, head(P.s) - clamp(lean * .045, -.5, .5), P.h > .05 ? -.1 - P.vy * .02 : .16, { slide: true, speed: P.v }, dt, P.inv > .5 ? (P.inv - .5) * 10 : 0);
    comps.forEach((c, i) => { const s = P.s - 4.5 - i, u = clamp(P.u * .6 + (i ? -3.2 : 3.2), -9, 9), p = at(s, u); c.pos.copy(p); pose3(c.o, p.x, p.y, p.z, head(s), .16, { slide: true, speed: P.v }, dt); });
    if (play && P.h < .1 && Math.random() < dt * 60) emit(me.x + rr(-.6, .6), me.y + .1, me.z + 1, { vr: 2, vy: 1.6, g: 5, life: .7, size: .35, color: 0xffffff, alpha: .6 });
    for (const q of obst) {
      if (!play || q.hit || Math.abs(q.s - P.s) > 1.1 || Math.abs(q.u - P.u) > q.w || (q.kind === 'log' && P.h > .75) || (q.kind !== 'log' && P.h > 2)) continue;
      q.hit = true; if (P.inv > 0) continue;
      P.v = 7.5; P.inv = 1.2; SFX.bad(); burst(me, 30, 0xffffff, { size: .35 }); jeuMsg(pick(['Ouf !', 'Boum !', 'Aïe aïe !']), .8);
      if (q.kind !== 'log') q.m.visible = false;
    }
    for (const f of flakes) {
      if (f.got) continue; f.m.rotation.y = time * 2.5 + f.s;
      if (play && Math.abs(f.s - P.s) < 1.4 && Math.abs(f.u - P.u) < 1.7 && P.h < 2.4) { f.got = true; f.m.visible = false; P.n++; SFX.coin(P.n % 6); burst(f.m.position, 6, 0xfff2a8, { g: 3, size: .14 }); }
    }
    for (const q of kids) {
      if (q.got) continue;
      const p = at(q.s, q.u); pose3(q.k, p.x, p.y, p.z, 0, 0, { upright: true }, dt);
      if (!q.lost && Math.random() < dt * 8) emit(p.x, p.y + 2, p.z, { spread: .8, vy: 1, life: .8, size: .18, color: 0xffd479 });
      if (play && Math.abs(q.s - P.s) < 1.8 && Math.abs(q.u - P.u) < 2.3) { q.got = true; q.k.group.visible = false; P.got++; SFX.peep(); jeuMsg('🦫 Je te tiens !', 1); }
      else if (play && !q.lost && P.s > q.s + 2) { q.lost = true; jeuMsg('Oh, raté un petit !', 1); }
    }
    if (ko) {
      if (play) { foe.v = 19.4 + Math.sin(J.t * .7) * 1.2 + (foe.s < P.s - 18 ? 2.2 : foe.s > P.s + 22 ? -2 : 0); foe.s += foe.v * dt; }
      const s = Math.max(0, foe.s), u = 3.5 * Math.cos(s * .06), p = at(s, u);
      pose3(ko.group ? ko : ko, p.x, p.y, p.z, head(s), .16, { slide: play, speed: foe.v, upright: !play }, dt);
    }
    if (wall) {
      if (play) { P.gap = Math.min(27, P.gap + (P.v - 18.6) * dt); jq('#jeuNeige').style.opacity = clamp((22 - P.gap) / 16, .12, 1); }
      const s = P.s - P.gap, p = at(s, 0); wall.position.set(p.x, p.y - .5 + Math.sin(time * 11) * .2, p.z); wall.rotation.x = Math.sin(time * 6) * .06;
      if (play) for (let i = 0; i < 3; i++) emit(p.x + rr(-12, 12), p.y + rr(1, 6), p.z - 1, { vr: 4, vy: 3, g: 6, life: .9, size: .9, color: 0xffffff, alpha: .5 });
    }
    if (!play) return;
    const k = P.s / L;
    if (mode === 'flocons') jeuHud(`❄️ ${P.n}/${NEED}`, k);
    else if (mode === 'castors') jeuHud(`🦫 ${P.got}/5`, k);
    else if (mode === 'course') jeuHud(P.s >= foe.s ? '🥇 Tu es devant !' : `😼 Kotaro a ${Math.round(foe.s - P.s)} pas d’avance`, k);
    else {
      jeuHud(P.gap < 11 ? '⚠️ L’avalanche est tout près !' : '🏔️ Fonce !', k);
      if (P.gap < 2.5) return finJeu(false, 'L’avalanche t’a rattrapée. Évite les rochers pour garder ta vitesse.');
    }
    if (ko && foe.s >= L && P.s < L) return finJeu(false, 'Kotaro est arrivé avant toi. Ramasse des flocons pour accélérer.');
    if (P.s >= L) {
      if (mode === 'flocons') finJeu(P.n >= NEED, P.n >= NEED ? `${P.n} flocons ! Quelle descente.` : `${P.n} flocons sur ${NEED}. Encore une fois !`);
      else if (mode === 'castors') finJeu(P.got >= 4, P.got >= 4 ? `${P.got} petits castors au chaud contre toi.` : `Seulement ${P.got}. Il en faut 4 !`);
      else finJeu(true, mode === 'course' ? 'Kotaro est arrivé… deuxième.' : 'Tu as semé l’avalanche !');
    }
  };
  J.camera = (pos, look) => {
    const back = wall ? 13 : 9.5, s = P.s;
    pos.set(cx(s - back) + P.u * .7, gy(s - back) + (wall ? 7.5 : 5.4) + bank(P.u) * .7, O.z - s + back);
    look.set(cx(s + 9) + P.u * .75, gy(s + 9) + .6 + P.h * .3, O.z - s - 9);
  };
};

/* ============================================================
   L'ARÈNE (neige) : rouler des boules de neige, ou les lancer
   o.mode : bonhomme | bataille
   ============================================================ */
JEUX.arene = (J, o) => {
  const C = new THREE.Vector3(900, 30, 320), R0 = 17, battle = o.mode === 'bataille', r = rng(12);
  {
    J.root.add(jMesh([cyl(R0 + 2, R0 - 3, 5, 0xeef5ff, C.x, C.y - 2.5, C.z, 48), cyl(60, 40, 2, 0xc4d6f2, C.x, C.y - 6, C.z, 40)], feltM, false));
    const walls = []; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; walls.push(sph(1.3, i % 2 ? 0xf6faff : 0xdce9fb, C.x + Math.cos(a) * (R0 + 1), C.y + .1, C.z + Math.sin(a) * (R0 + 1), 1.2, .7, 1.1, 10, 8)); }
    J.root.add(jMesh(walls, feltM, false));
    const list = []; for (let i = 0; i < 110; i++) { const a = r() * TAU, d = R0 + 6 + r() * 26; if (Math.sin(a) > .75 && d < R0 + 22) continue; list.push({ x: C.x + Math.cos(a) * d, y: C.y - 5.2, z: C.z + Math.sin(a) * d, ry: r() * TAU, s: .9 + r() * .9 }); }
    for (const m of scatter(WORLDS.neige.fir(true), feltM, list, { cast: false, chunk: 90 })) J.root.add(m);
  }
  const me = new THREE.Vector3(C.x, C.y, C.z + 8); let yaw = Math.PI, speed = 0;
  const move = (dt, lock) => {
    const s = lock ? { x: 0, y: 0 } : J.stick.get(); let m = Math.min(1, Math.hypot(s.x, s.y)); if (m < .12) m = 0;
    speed = damp(speed, m * 9.5, 9, dt);
    if (m) yaw += angDiff(yaw, Math.atan2(s.x, -s.y)) * Math.min(1, dt * 11);
    me.x += Math.sin(yaw) * speed * dt; me.z += Math.cos(yaw) * speed * dt;
    const dx = me.x - C.x, dz = me.z - C.z, d = Math.hypot(dx, dz); if (d > R0 - 1) { me.x = C.x + dx / d * (R0 - 1); me.z = C.z + dz / d * (R0 - 1); }
  };
  const draw = (dt, extra = {}) => {
    player.pos.copy(me); pose3(player.otter, me.x, me.y, me.z, yaw, 0, { speed, ...extra }, dt);
    comps.forEach((c, i) => { const s = i ? -1 : 1, x = C.x + s * (R0 - 3.5), z = C.z + 7; c.pos.set(x, C.y, z); pose3(c.o, x, C.y, z, Math.atan2(me.x - x, me.z - z), 0, { upright: true }, dt); });
  };
  J.ptr = (type, x, y, id) => J.stick.ptr(type, x, y, id);
  J.me = me; J.C = C; J.fov = 66; J.follow = 6;
  J.camera = (pos, look) => { const p = camera.aspect < .8; pos.set(C.x + (me.x - C.x) * .6, C.y + (p ? 20 : 16), C.z + (me.z - C.z) * .45 + (p ? 20 : 16)); look.set(C.x + (me.x - C.x) * .65, C.y, C.z + (me.z - C.z) * .45 - 1); };

  if (!battle) {
    /* ----- le bonhomme de neige géant ----- */
    const SPOT = new THREE.Vector3(C.x, C.y, C.z - 7), need = [2.0, 1.45, 1.0], names = ['le ventre', 'le buste', 'la tête'];
    const geo = new THREE.IcosahedronGeometry(1, 3);
    { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (noise(p.getX(i) * 4 + p.getZ(i) * 3, p.getY(i) * 4) - .5) * .12; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } }
    const ballG = paint(geo, 0xf8fbff, (c, x, y, z) => { if (noise(x * 3, z * 3 + y * 2) > .62) c.set(0xc8dcf5); });
    ballG.computeVertexNormals();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, .16, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffd479 })); ring.rotation.x = Math.PI / 2; ring.position.copy(SPOT).y += .15; J.root.add(ring);
    const puddles = [[-8, 1], [7.5, -1], [0, 9]].map(([x, z]) => { const p = new THREE.Vector3(C.x + x, C.y + .05, C.z + z); J.root.add(jMesh([cyl(2.2, 2.2, .1, 0x7fd0e8, p.x, p.y, p.z, 28), pc(new THREE.TorusGeometry(2.25, .25, 6, 28), 0x8d8a92, p.x, p.y, p.z, 1, 1, 1, Math.PI / 2)], feltM, false)); return p; });
    let ball = null, br = .5, step = 0, stackY = 0, warn = 0, vx = 0, vz = 0;
    const newBall = () => { ball = new THREE.Mesh(ballG, feltM); ball.castShadow = true; br = .5; const a = r() * Math.PI; ball.position.set(C.x + Math.cos(a) * 9, C.y + br, C.z + 3 + Math.sin(a) * 6); ball.scale.setScalar(br); J.root.add(ball); vx = vz = 0; };
    newBall();
    J.help = 'Pose ton doigt et glisse pour courir.\nPousse la boule : plus elle roule, plus elle grossit.\nAmène-la dans le cercle doré. Les sources chaudes la font fondre !';
    J.ball = () => ball; J.spot = SPOT; J.need = () => need[step]; J.radius = () => br;
    J.update = (dt, time) => {
      const play = J.state === 'play'; warn -= dt;
      move(dt, !play);
      if (play && ball) {
        const p = ball.position; let dx = p.x - me.x, dz = p.z - me.z; const d = Math.hypot(dx, dz) || 1e-3, min = br + .9;
        if (d < min) { const push = min - d; p.x += dx / d * push; p.z += dz / d * push; vx = dx / d * speed * .5; vz = dz / d * speed * .5; }
        const ox = p.x, oz = p.z; p.x += vx * dt; p.z += vz * dt; vx *= Math.exp(-4 * dt); vz *= Math.exp(-4 * dt);
        const rx = p.x - C.x, rz = p.z - C.z, dd = Math.hypot(rx, rz); if (dd > R0 - br - .4) { p.x = C.x + rx / dd * (R0 - br - .4); p.z = C.z + rz / dd * (R0 - br - .4); }
        const moved = Math.min(.4, Math.hypot(p.x - (J.lx ?? ox), p.z - (J.lz ?? oz)));
        if (moved > .002) { ball.rotateOnWorldAxis(V1.set(p.z - (J.lz ?? oz), 0, -(p.x - (J.lx ?? ox))).normalize(), moved / br); br = Math.min(2.5, br + moved * .034); if (Math.random() < dt * 14) emit(p.x, C.y + .2, p.z, { spread: br, vy: 1, life: .6, size: .25, color: 0xffffff, alpha: .6 }); }
        if (puddles.some(q => Math.hypot(p.x - q.x, p.z - q.z) < 2.2)) { br = Math.max(.5, br - dt * .7); emit(p.x, C.y + .3, p.z, { spread: br, vy: 1.6, life: 1, size: .6, color: 0xffffff, alpha: .35 }); if (warn <= 0) { warn = 2; jeuMsg('♨️ Ça fond !'); } }
        J.lx = p.x; J.lz = p.z; ball.scale.setScalar(br); p.y = C.y + br * .92;
        if (Math.hypot(p.x - SPOT.x, p.z - SPOT.z) < 2.2) {
          if (br >= need[step] - .03) {
            const s = need[step]; stackY += step ? s * .85 : s * .9; const m = ball; m.scale.setScalar(s); m.position.set(SPOT.x, SPOT.y + stackY, SPOT.z); stackY += s * .75; step++; ball = null; J.lx = J.lz = undefined; SFX.win(); burst(m.position, 40, 0xffffff, { size: .3 });
            if (step < 3) { jeuMsg(['Le ventre est posé !', 'Maintenant, la tête !'][step - 1], 1.6); newBall(); }
            else {
              const y = m.position.y, z = SPOT.z, x = SPOT.x;
              J.root.add(jMesh([pc(new THREE.ConeGeometry(.2, 1, 8), 0xf08a35, x, y, z + 1.3, 1, 1, 1, Math.PI / 2), sph(.13, 0x20160f, x - .35, y + .35, z + .88), sph(.13, 0x20160f, x + .35, y + .35, z + .88), cyl(.55, .55, .8, 0x35506b, x, y + 1.25, z), cyl(.95, .95, .12, 0x35506b, x, y + .85, z), pc(new THREE.TorusGeometry(.95, .22, 8, 22), 0xd94f43, x, y - .8, z, 1, 1, 1, Math.PI / 2)]));
              finJeu(true, 'Le plus beau bonhomme de neige de la montagne !');
            }
          } else if (warn <= 0) { warn = 2.2; jeuMsg(`Trop petite pour ${names[step]} !`); }
        }
        if (ball) { const k = (br - .5) / (need[step] - .5); jeuHud(`⛄ ${names[step][0].toUpperCase() + names[step].slice(1)}${k >= 1 ? ' : prête, au cercle !' : ''}`, k); }
      }
      draw(dt);
    };
  } else {
    /* ----- la bataille contre les pingouins ----- */
    const GOAL = 12;
    const pingouin = () => {
      const g = new THREE.Group(), P = [sph(.7, 0x232c44, 0, .95, 0, .95, 1.3, .9, 16, 12), sph(.55, 0xfbfdff, 0, .85, .25, .85, 1.25, .75, 14, 10), sph(.5, 0x232c44, 0, 2.0, .05), sph(.2, 0xfbfdff, -.16, 2.05, .4), sph(.2, 0xfbfdff, .16, 2.05, .4), sph(.08, 0x17110c, -.15, 2.07, .58), sph(.08, 0x17110c, .15, 2.07, .58), pc(new THREE.ConeGeometry(.15, .42, 8), 0xf59a2a, 0, 1.9, .65, 1, .8, 1, Math.PI / 2), sph(.25, 0xf59a2a, -.3, .08, .3, 1, .3, 1.4), sph(.25, 0xf59a2a, .3, .08, .3, 1, .3, 1.4)];
      for (const s of [-1, 1]) P.push(sph(.4, 0x232c44, s * .7, 1.1, 0, .25, 1.2, .7, 10, 8, 0, 0, s * .35));
      P.push(pc(new THREE.TorusGeometry(.45, .11, 8, 20), [0xe2574c, 0x4aa3a0, 0xf2b63d][r() * 3 | 0], 0, 1.62, .03, 1, 1, 1, Math.PI / 2));
      g.add(jMesh(P)); return g;
    };
    const posts = [[-9, -6], [-3, -10], [4, -9], [10, -5], [-12, 2], [12, 2], [0, -3], [-6, 0], [7, 1]].map(([x, z]) => {
      const p = new THREE.Vector3(C.x + x, C.y, C.z + z);
      J.root.add(jMesh([sph(1, 0xf4f9ff, p.x, p.y + .4, p.z + .9, 1.5, .85, .6, 12, 8), sph(.7, 0xdce9fb, p.x - 1.1, p.y + .2, p.z + 1, 1, .8, .8), sph(.7, 0xdce9fb, p.x + 1.1, p.y + .2, p.z + 1, 1, .8, .8)], feltM, false));
      return { p, busy: false };
    });
    const peng = [0, 1, 2, 3, 4].map(i => { const g = pingouin(); g.visible = false; J.root.add(g); return { g, post: null, t: i * .7 + .4, up: 0, threw: false, hit: 0 }; });
    const balls = [], ballG = new THREE.IcosahedronGeometry(.42, 1), white = new THREE.MeshLambertMaterial({ color: 0xffffff }), blue = new THREE.MeshLambertMaterial({ color: 0xbfe0ff, emissive: 0x2a5a8a });
    const marks = [];
    let score = 0, lives = 5, cool = 0, inv = 0;
    const lob = (from, to, T, mine) => {
      const m = new THREE.Mesh(ballG, mine ? white : blue); m.position.copy(from); J.root.add(m);
      const b = { m, mine, T, t: 0, from: from.clone(), to: to.clone() }; balls.push(b);
      if (!mine) { const mk = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.35, 28), new THREE.MeshBasicMaterial({ color: 0xff4f4f, transparent: true, opacity: .85, side: THREE.DoubleSide })); mk.rotation.x = -Math.PI / 2; mk.position.set(to.x, C.y + .12, to.z); J.root.add(mk); b.mk = mk; }
    };
    J.help = `Pose ton doigt et glisse pour courir.\nTouche « Lancer » pour viser le pingouin le plus proche.\nQuitte les cercles rouges ! Touche ${GOAL} pingouins.`;
    jeuButton('Lancer');
    J.act = () => {
      if (cool > 0) return; cool = .42;
      let best = null, bd = 1e9;
      for (const q of peng) { if (!q.g.visible || q.hit > 0 || q.up < .35) continue; const dx = q.g.position.x - me.x, dz = q.g.position.z - me.z, d = Math.hypot(dx, dz) + Math.abs(angDiff(yaw, Math.atan2(dx, dz))) * 2; if (d < bd) { bd = d; best = q; } }
      const to = best ? V1.copy(best.g.position).setY(C.y + 1.4) : V1.set(me.x + Math.sin(yaw) * 10, C.y, me.z + Math.cos(yaw) * 10);
      if (best) yaw = Math.atan2(to.x - me.x, to.z - me.z);
      lob(V2.copy(me).setY(C.y + 1.3), to, clamp(Math.hypot(to.x - me.x, to.z - me.z) / 26, .25, .8), true); SFX.pop();
    };
    J.peng = peng; J.balls = balls;
    J.update = (dt, time) => {
      const play = J.state === 'play'; cool -= dt; inv -= dt;
      move(dt, !play);
      if (play && (jKeys.has('Space') || jKeys.has('KeyE'))) J.act();
      for (const q of peng) {
        if (!play) continue;
        if (!q.post) { if ((q.t -= dt) <= 0) { const free = posts.filter(p => !p.busy && Math.hypot(p.p.x - me.x, p.p.z - me.z) > 4.5); if (free.length) { q.post = pick(free); q.post.busy = true; q.t = 0; q.up = 0; q.threw = false; q.hit = 0; q.g.visible = true; q.g.position.copy(q.post.p); } } continue; }
        q.t += dt;
        if (q.hit > 0) { q.hit -= dt; q.g.rotation.y += dt * 16; q.up = Math.max(0, q.up - dt * 2.5); }
        else {
          q.g.rotation.y = Math.atan2(me.x - q.g.position.x, me.z - q.g.position.z);
          q.up = q.t < 3.1 ? Math.min(1, q.up + dt * 3) : Math.max(0, q.up - dt * 3);
          const when = score > 5 ? .8 : 1.15;
          if (!q.threw && q.t > when) { q.threw = true; const lead = score > 6 ? speed * .45 : 0; lob(V1.copy(q.g.position).setY(C.y + 2.2), V2.set(me.x + Math.sin(yaw) * lead, C.y + .4, me.z + Math.cos(yaw) * lead), 1.35, false); SFX.chirp(); }
        }
        q.g.position.y = C.y - 1.7 * (1 - q.up);
        if (q.up <= 0 && (q.t > 3.1 || q.hit <= 0 && q.t > 1)) { if (q.t > 3.1 || q.g.rotation.y) { q.g.visible = false; q.post.busy = false; q.post = null; q.t = .5 + r() * 1.2; } }
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i]; b.t += dt; const k = b.t / b.T;
        b.m.position.lerpVectors(b.from, b.to, k).y += Math.sin(Math.min(1, k) * Math.PI) * (b.mine ? 1 : 4.5);
        if (b.mk) b.mk.scale.setScalar(1.35 - .35 * k);
        let done = k >= 1;
        if (b.mine) for (const q of peng) { if (q.g.visible && q.hit <= 0 && q.up > .3 && b.m.position.distanceTo(V1.copy(q.g.position).setY(q.g.position.y + 1.3)) < 1.45) { q.hit = .7; q.t = 3.2; score++; SFX.coin(score % 6); SFX.squeak(1.6); burst(b.m.position, 24, 0xffffff, { size: .3 }); done = true; break; } }
        else if (done && play && inv <= 0 && Math.hypot(b.to.x - me.x, b.to.z - me.z) < 1.35) { lives--; inv = 1; SFX.bad(); jeuMsg('Plouf, en pleine truffe !', .9); burst(V1.copy(me).setY(C.y + 1), 26, 0xffffff, { size: .35 }); }
        if (done) { if (k >= 1) burst(b.m.position, 8, 0xffffff, { size: .25 }); b.m.removeFromParent(); b.mk?.removeFromParent(); balls.splice(i, 1); }
      }
      draw(dt);
      if (!play) return;
      jeuHud(`🐧 ${score}/${GOAL}   ${'❤️'.repeat(Math.max(0, lives))}`, score / GOAL);
      if (score >= GOAL) finJeu(true, 'Les pingouins lèvent la nageoire : ils se rendent !');
      else if (lives <= 0) finJeu(false, 'Trop de boules de neige ! Bouge dès qu’un cercle rouge apparaît.');
    };
  }
};

/* ============================================================
   LE JET D'EAU (mangrove) : on touche l'écran, la loutre crache
   o.mode : carapace | duel | mangues | crabes | dent | lanternes
   ============================================================ */
JEUX.jet = (J, o) => {
  const mode = o.mode, B = new THREE.Vector3(0, 0, -84), r = rng(mode.length * 17 + 3);
  const targets = [], drops = [], ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), aim = new THREE.Vector3(), mouth = new THREE.Vector3();
  const dropG = new THREE.SphereGeometry(.2, 8, 6), dropM = new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: .92 });
  let held = null, cool = 0, water = 1, yaw = Math.PI, shot = 0;
  const api = { score: 0, fail: 0 };
  /* une cible : { m, r, c?: centre relatif, on(), alive } */
  const add = (m, rad, on, up = 0) => { const t = { m, r: rad, on, up, alive: true, last: new THREE.Vector3(), vel: new THREE.Vector3(), pos: new THREE.Vector3() }; t.pos.copy(m.position).y += up; t.last.copy(t.pos); targets.push(t); if (!m.parent) J.root.add(m); return t; };
  const kill = t => { t.alive = false; const i = targets.indexOf(t); if (i >= 0) targets.splice(i, 1); };
  const world = (t, out) => { t.m.getWorldPosition(out); out.y += t.up; return out; };
  const aimAt = (sx, sy) => {
    ndc.set(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2); ray.setFromCamera(ndc, camera);
    let best = null, bd = 1e9;
    for (const t of targets) { if (t.shield?.()) continue; world(t, V1); const d = ray.ray.distanceToPoint(V1) / (t.r * 1.35 + .25); if (d < 1 && d < bd) { bd = d; best = t; } }
    if (best) { world(best, aim); const T = aim.distanceTo(mouth) / 34; aim.addScaledVector(best.vel, T); return; }
    const o_ = ray.ray.origin, d = ray.ray.direction; let k = 30;
    if (d.y < -.01) k = Math.min(k, -o_.y / d.y);
    aim.copy(o_).addScaledVector(d, k);
  };
  const spit = () => {
    const T = clamp(aim.distanceTo(mouth) / 34, .12, .8), G0 = 9;
    const m = new THREE.Mesh(dropG, dropM); m.position.copy(mouth); J.root.add(m);
    const v = aim.clone().sub(mouth).divideScalar(T); v.y += G0 * T / 2;
    drops.push({ m, v, t: 0, max: T + .3, g: G0 }); if (shot++ % 3 === 0) SFX.paddle();
  };
  J.ptr = (type, x, y, id) => {
    if (type === 'down' && !held) held = { id, x, y };
    else if (held?.id === id) { if (type === 'move') { held.x = x; held.y = y; } else if (type === 'up') held = null; }
  };
  J.tap = (x, y) => { held = x === null ? null : { id: -1, x, y }; };
  J.targets = targets; J.screen = t => { world(t, V1).project(camera); return [(V1.x + 1) / 2 * innerWidth, (1 - V1.y) / 2 * innerHeight]; };
  J.fov = 68; J.follow = 5;
  J.camera = (pos, look) => { const p = camera.aspect < .8; pos.set(B.x, p ? 7 : 5.6, B.z + (p ? 9.5 : 7.5)); look.set(B.x, p ? 1.6 : 1.4, B.z - 13); };
  /* un radeau sous la loutre */
  { const P = []; for (let i = 0; i < 7; i++) P.push(cyl(.34, .34, 3.4, i % 2 ? 0xa8743f : 0x8a5a34, B.x - 2 + i * .66, -.08, B.z, 9, Math.PI / 2)); J.root.add(jMesh(P)); }

  const G_ = {};
  G_.carapace = () => {
    const h = WORLDS.mangrove.turtle(); h.group.scale.setScalar(3.1); h.group.position.set(0, -.9, -100.5); h.group.rotation.y = Math.PI / 2; J.root.add(h.group);
    const center = new THREE.Vector3(0, 1.35, -100.5), N = 16;
    for (let i = 0; i < N; i++) {
      const a = -1.05 + (i % 6) * .42 + (r() - .5) * .2, b = .12 + (i / 6 | 0) * .36 + r() * .14;
      const p = new THREE.Vector3(Math.sin(a) * Math.cos(b) * 4.2, Math.sin(b) * 2.95, Math.cos(a) * Math.cos(b) * 3.95).add(center);
      const m = jMesh([sph(.6, 0x6a4a2c, 0, 0, 0, 1.2, 1, .7, 10, 8), sph(.34, 0x7a5a36, .5, .18, .1, 1, 1, .7, 8, 6), sph(.28, 0x573a20, -.4, -.3, .1, 1, 1, .7, 8, 6)]); m.position.copy(p); m.lookAt(p.clone().multiplyScalar(2).sub(center));
      let hp = 5; add(m, .65, t => { hp--; m.scale.multiplyScalar(.86); burst(m.position, 6, 0x7a5a36, { size: .2 }); if (hp <= 0) { m.visible = false; kill(t); api.score++; SFX.coin(api.score % 6); burst(m.position, 14, 0xeafcff, { g: 2, size: .2 }); if (api.score === 8) jeuMsg('« Oh, ça fait du bien… »', 2); } });
    }
    J.help = 'Touche l’écran et la loutre crache de l’eau.\nReste appuyée pour arroser.\nEnlève toute la boue de la carapace de Grand-mère !';
    return dt => { h.pose(dt); jeuHud(`🐢 Boue enlevée ${api.score}/${N}`, api.score / N); if (api.score >= N) finJeu(true, 'La carapace brille comme à ses vingt ans.'); };
  };
  G_.duel = () => {
    const GOAL = 20; let kiko = 0, next = .4, kt = 2.6;
    const k = WORLDS.mangrove.skipper(); k.group.scale.setScalar(1.7); k.group.position.set(3.6, .1, -86.5); k.group.rotation.y = Math.PI * .9; J.root.add(k.group);
    const coco = gold => jMesh([sph(.72, gold ? 0xffd23e : 0x8a5a30, 0, 0, 0), pc(new THREE.TorusGeometry(.5, .1, 8, 20), 0xfff6e0, 0, 0, .55), sph(.2, 0xe2574c, 0, 0, .66, 1, 1, .5), sph(.3, 0x4f9a44, 0, .75, 0, 1.6, .25, .8)], gold ? glowM : feltM);
    J.help = `Touche les noix de coco avant Kiko !\nLes dorées valent 3 points. Premier à ${GOAL}.`;
    return (dt, time) => {
      k.pose(dt, { talking: kt < .3 });
      if ((next -= dt) <= 0 && targets.length < 4) {
        next = .55 + r() * .5; const gold = r() < .12, m = coco(gold), x = -6 + r() * 12, z = -94 - r() * 9; m.position.set(x, -1, z);
        const t = add(m, .8, tt => { kill(tt); m.visible = false; api.score += gold ? 3 : 1; SFX.coin(api.score % 6); splash(m.position.x, m.position.z, .8); burst(m.position, 14, gold ? 0xffd23e : 0xfff6e0); });
        t.age = 0; t.life = gold ? 2.1 : 3; t.y1 = .5 + r() * 2.4; t.gold = gold;
      }
      for (const t of [...targets]) { t.age += dt; const up = smooth(0, .35, t.age) * (1 - smooth(t.life - .35, t.life, t.age)); t.m.position.y = lerp(-1, t.y1 + Math.sin(time * 3 + t.m.position.x) * .25, up); t.m.rotation.y = Math.sin(time * 2 + t.m.position.z) * .4; if (t.age > t.life) { t.m.removeFromParent(); kill(t); } }
      if ((kt -= dt) <= 0) {
        kt = 2.3 + r() * 1.1; const list = targets.filter(t => t.age > .9 && t.age < t.life - .4);
        if (list.length) { const t = pick(list); kiko += t.gold ? 3 : 1; const from = V1.copy(k.group.position).setY(1.6); for (let i = 0; i <= 10; i++) emit(lerp(from.x, t.m.position.x, i / 10), lerp(from.y, t.m.position.y, i / 10) + Math.sin(i / 10 * Math.PI), lerp(from.z, t.m.position.z, i / 10), { life: .35, size: .25, color: 0xc9b060 }); splash(t.m.position.x, t.m.position.z, .6); t.m.removeFromParent(); kill(t); jeuMsg('Kiko : « Splotch ! »', .7); }
      }
      jeuHud(`🥥 Toi ${api.score}  ·  Kiko ${kiko}`, api.score / GOAL);
      if (api.score >= GOAL) finJeu(true, '« D’accord, d’accord. Tu craches mieux que moi. »'); else if (kiko >= GOAL) finJeu(false, 'Kiko a gagné. Vise les dorées !');
    };
  };
  G_.mangues = () => {
    const GOAL = 22, TIME = 45; let left = TIME;
    J.root.add(jMesh([limb(-8, -2, -99, -7.4, 8.6, -99, .5, .34, 0x7c573c), limb(8, -2, -99, 7.4, 8.6, -99, .5, .34, 0x7c573c), limb(-7.6, 8.3, -99, 7.6, 8.3, -99, .3, .3, 0x7c573c), pompom(-7.4, 9, -99, 2.4, 1.5, 0x3f8a3c, 2, 0), pompom(0, 9.2, -99.6, 3.4, 1.3, 0x57a848, 2, 0), pompom(7.4, 9, -99, 2.4, 1.5, 0x4f9a44, 2, 0)]));
    const falling = [];
    const slots = []; for (let i = 0; i < 12; i++) slots.push({ x: -5.6 + (i % 6) * 2.24, len: 1.6 + (i / 6 | 0) * 2.7 + (i % 2) * .7, z: -99 + (i / 6 | 0) * 1.2, wait: 0, t: null, ph: r() * TAU, amp: .16 + r() * .2 });
    const hang = s => {
      const g = new THREE.Group(), x = r(), kind = x < .14 ? 'nid' : x < .24 ? 'or' : 'mangue';
      const body = kind === 'nid' ? jMesh([sph(.6, 0x8a7a5a, 0, 0, 0, 1, 1.25, 1), sph(.18, 0x20160f, 0, -.1, .55), sph(.12, 0xffd23e, .7, .2, .1), sph(.12, 0xffd23e, -.6, -.4, .3)]) : jMesh([sph(.55, kind === 'or' ? 0xfff06a : 0xff9a2a, 0, 0, 0, .9, 1.2, .85), sph(.3, kind === 'or' ? 0xffd23e : 0xff5f3a, .2, .2, .25), sph(.2, 0x4f9a44, 0, .75, 0, 1.6, .25, .8)], kind === 'or' ? glowM : feltM);
      body.position.y = -s.len; g.add(body, jMesh([cyl(.035, .035, s.len, 0x6f9a4a, 0, -s.len / 2, 0, 5)], feltM, false)); g.position.set(s.x, 8.3, s.z); J.root.add(g);
      s.g = g; s.kind = kind;
      s.t = add(body, .62, t => {
        kill(t); s.t = null; s.wait = 1.1; body.getWorldPosition(V1); g.removeFromParent();
        if (kind === 'nid') { left -= 4; SFX.bad(); jeuMsg('🐝 Le nid ! −4 s', 1); burst(V1, 30, 0xffd23e, { g: 0, vr: 7, size: .15 }); return; }
        api.score += kind === 'or' ? 3 : 1; SFX.coin(api.score % 6); burst(V1, 10, 0xffb23a);
        body.position.copy(V1); body.rotation.set(0, 0, 0); J.root.add(body); falling.push({ m: body, v: 0 });
      });
    };
    slots.forEach(hang);
    J.help = `Vise les mangues qui se balancent : ${GOAL} en ${TIME} secondes.\nLes dorées valent 3. Ne touche pas les nids de guêpes !`;
    J.skip = t => slots.some(s => s.t === t && s.kind === 'nid');
    return (dt, time) => {
      left -= dt;
      for (const s of slots) { if (!s.t) { if ((s.wait -= dt) <= 0) hang(s); continue; } s.g.rotation.z = Math.sin(time * 1.7 + s.ph) * s.amp; }
      for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i]; f.v -= 20 * dt; f.m.position.y += f.v * dt; f.m.rotation.z += dt * 4; if (f.m.position.y < 0) { splash(f.m.position.x, f.m.position.z, .7); f.m.removeFromParent(); falling.splice(i, 1); } }
      jeuHud(`🥭 ${api.score}/${GOAL}  ·  ⏳ ${Math.ceil(Math.max(0, left))} s`, api.score / GOAL);
      if (api.score >= GOAL) finJeu(true, 'Une montagne de mangues pour le professeur !'); else if (left <= 0) finJeu(false, `${api.score} mangues sur ${GOAL}. Encore un essai !`);
    };
  };
  G_.crabes = () => {
    const TOTAL = 22; let spawned = 0, next = 1, cakes = 3;
    const crab = big => {
      const s = big ? 1.5 : 1, c = big ? 0xb8321f : 0xe2572f, P = [sph(.6, c, 0, .5, 0, 1.4, .7, 1), sph(.13, 0xffffff, -.25, 1.05, .35), sph(.13, 0xffffff, .25, 1.05, .35), sph(.07, 0x17110c, -.25, 1.07, .47), sph(.07, 0x17110c, .25, 1.07, .47), limb(-.25, .6, .35, -.25, 1, .35, .05, .05, c), limb(.25, .6, .35, .25, 1, .35, .05, .05, c)];
      for (const k of [-1, 1]) { P.push(sph(.3, c, k * 1.05, .7, .45, 1.1, .9, .8)); for (let i = 0; i < 3; i++) P.push(limb(k * .6, .45, -.3 + i * .3, k * 1.25, .02, -.45 + i * .4, .09, .05, c)); }
      const m = jMesh(P); m.scale.setScalar(s); return m;
    };
    const table = jMesh([cyl(1.5, 1.6, .5, 0xa8743f, 0, .1, -89.6, 24)]); J.root.add(table);
    const cakeM = [-.8, 0, .8].map(x => { const m = jMesh([cyl(.36, .36, .4, 0xf2c14a, 0, .2, 0, 16), sph(.36, 0xff8ab0, 0, .42, 0, 1, .45, 1), sph(.1, 0xe2364a, 0, .66, 0)]); m.position.set(x, .35, -89.6); J.root.add(m); return m; });
    J.help = `Les crabes veulent les ${cakes} gâteaux de Grand-mère !\nArrose-les pour les repousser. Tiens bon jusqu’au dernier des ${TOTAL}.\nSurveille ta réserve d’eau.`;
    return (dt, time) => {
      if (spawned < TOTAL && (next -= dt) <= 0) {
        spawned++; next = Math.max(.55, 2.1 - spawned * .085); const big = spawned % 7 === 0, m = crab(big);
        m.position.set(-6.5 + r() * 13, .0, -104 - r() * 4);
        let hp = big ? 6 : 2;
        const t = add(m, big ? 1.2 : .85, tt => { hp--; m.position.z -= .8; splash(m.position.x, m.position.z, .4); if (hp <= 0) { kill(tt); m.removeFromParent(); api.score++; SFX.pop(); SFX.coin(api.score % 6); burst(m.position, 16, 0xff7a4a); } }, .6);
        t.speed = (big ? 1.25 : 1.9) + spawned * .045;
        if (spawned === 8 || spawned === 16) jeuMsg('Une nouvelle vague !', 1.4);
      }
      for (const t of [...targets]) {
        const p = t.m.position, dx = -p.x * .0 - p.x, dz = -89.6 - p.z, d = Math.hypot(dx, dz);
        p.x += dx / d * t.speed * dt; p.z += dz / d * t.speed * dt; p.y = Math.abs(Math.sin(time * 9 + p.x)) * .18; t.m.rotation.y = Math.atan2(dx, dz) + Math.sin(time * 7 + p.z) * .25;
        if (Math.random() < dt * 4) addRipple(p.x, p.z, 1);
        if (d < 1.7) { kill(t); t.m.removeFromParent(); cakes--; if (cakeM[cakes]) cakeM[cakes].visible = false; SFX.bad(); jeuMsg('Un gâteau en moins !', 1.2); api.score++; }
      }
      jeuHud(`🦀 ${api.score}/${TOTAL}  ·  ${'🍰'.repeat(Math.max(0, cakes))}`, api.score / TOTAL);
      if (cakes <= 0) finJeu(false, 'Les crabes ont tout mangé. Repousse d’abord les plus proches !'); else if (api.score >= TOTAL) finJeu(true, 'Les gâteaux sont sauvés. On en partage un ?');
    };
  };
  G_.dent = () => {
    const N = 10;
    const k = WORLDS.mangrove.croc(); k.group.scale.setScalar(1.8); k.group.position.set(0, -.55, -103); J.root.add(k.group);
    const jaw = k.group.userData.jaw; let cyc = 0, open = 1, warned = 0;
    for (let i = 0; i < N; i++) {
      const side = i % 2 ? 1 : -1, j = i / 2 | 0;
      const m = jMesh([sph(.42, 0x9a4ad0, 0, 0, 0), sph(.18, 0x7a2ab0, .3, .25, 0), sph(.16, 0x7a2ab0, -.32, .15, .1), sph(.13, 0xffffff, -.14, .12, .36), sph(.13, 0xffffff, .14, .12, .36), sph(.06, 0x17110c, -.14, .12, .48), sph(.06, 0x17110c, .14, .12, .48)]);
      m.position.set(side * (1.15 - j * .11), .85, -103 + (2.35 + j * .42) * 1.8);
      let hp = 5; const t = add(m, .45, tt => { hp--; m.scale.multiplyScalar(.88); burst(m.position, 6, 0xc98aff, { size: .18 }); if (hp <= 0) { m.visible = false; kill(tt); api.score++; SFX.coin(api.score % 6); SFX.pop(); } });
      t.base = m.position.clone(); t.ph = r() * TAU; t.shield = () => open < .45;
    }
    J.help = `Brosse les microbes des dents de Monsieur Croque !\nVise quand sa gueule est ouverte.\nQuand il la referme, l’eau rebondit.`;
    J.shut = () => open < .45;
    return (dt, time) => {
      cyc += dt; const c = cyc % 5.6; open = damp(open, c < 4 ? 1 : 0, 9, dt);
      k.pose(dt); jaw.rotation.x = -.04 - open * 1.02;
      if (c > 3.3 && c < 4 && warned < (cyc / 5.6 | 0) + 1) { warned++; jeuMsg('« Je fatigue… je referme ! »', 1); }
      for (const t of targets) { t.m.visible = open > .3; t.m.position.y = t.base.y + Math.abs(Math.sin(time * 3 + t.ph)) * .2; }
      jeuHud(`🦷 Microbes ${api.score}/${N}`, api.score / N);
      if (api.score >= N) finJeu(true, '« Aaaah. Des dents toutes neuves ! »');
    };
  };
  G_.lanternes = () => {
    const spots = [[-5.4, -94], [-2, -92], [2.2, -93], [5.6, -95], [-4, -101], [0, -103], [4.2, -101]], N = spots.length, TIME = 11;
    const list = spots.map(([x, z], i) => {
      const g = new THREE.Group(), h = i < 4 ? 1.3 + (i % 2) * .4 : 4.6;
      g.add(jMesh([cyl(.08, .12, h + 1, 0x4f8a44, 0, h / 2 - .5, 0, 7), pc(new THREE.CylinderGeometry(1, 1, .08, 16), 0x3f8a5a, 0, .04, 0)]));
      const off = jMesh([sph(.62, 0x5a4a7a, 0, h, 0, 1, 1.2, 1), cyl(.3, .3, .14, 0x3a2416, 0, h + .75, 0)]);
      const on = new THREE.Mesh(merge([sph(.68, 0xffd479, 0, h, 0, 1, 1.2, 1), cyl(.3, .3, .14, 0x3a2416, 0, h + .8, 0)]), glowM); on.visible = false; g.add(off, on); g.position.set(x, 0, z); J.root.add(g);
      const q = { on, off, left: 0, x, z, h };
      add(g, .75, () => { if (q.left <= 0) { SFX.note(330 + i * 55); burst(V1.set(x, h, z), 16, 0xfff2a8, { g: 1 }); } q.left = TIME; }, h).q = q;
      return q;
    });
    J.help = `Allume les ${N} lanternes d’un jet d’eau : elles sont magiques.\nChacune s’éteint au bout de ${TIME} secondes.\nIl faut qu’elles brillent toutes en même temps !`;
    return dt => {
      let lit = 0;
      for (const q of list) { q.left -= dt; const on = q.left > 0; q.on.visible = on && (q.left > 2.5 || Math.sin(q.left * 16) > 0); q.off.visible = !q.on.visible; if (on) { lit++; if (Math.random() < dt * 2) emit(q.x, q.h, q.z, { spread: 2, vy: .7, life: 2, size: .16, color: 0xf6ff7a }); } }
      jeuHud(`🏮 ${lit}/${N} allumées`, lit / N);
      if (lit >= N) finJeu(true, 'Toute la mare s’illumine. Les lucioles accourent !');
    };
  };

  const step = G_[mode]();
  J.state_ = api;
  J.update = (dt, time) => {
    const play = J.state === 'play';
    /* la loutre sur son radeau, tournée vers ce qu'elle vise */
    mouth.set(B.x + Math.sin(yaw) * 1.5, 1.35, B.z + Math.cos(yaw) * 1.5);
    if (held) { aimAt(held.x, held.y); yaw = Math.PI + clamp(angDiff(Math.PI, Math.atan2(aim.x - B.x, aim.z - B.z)), -.8, .8); }
    player.pos.set(B.x, .25, B.z);
    pose3(player.otter, B.x, .25, B.z, yaw, held ? clamp(-(aim.y - 1.3) * .03, -.3, .1) : 0, { upright: false, talking: !!held }, dt);
    comps.forEach((c, i) => { const x = i ? -3.6 : 3.6, z = -83.4; c.pos.set(x, -.1, z); pose3(c.o, x, -.1 + Math.sin(time * 2 + i) * .04, z, Math.PI + (i ? .25 : -.25), 0, { swim: true, surface: true }, dt); });
    cool -= dt;
    if (play && held && cool <= 0 && water > .03) { cool = .11; water -= .022; spit(); if (water <= .03) jeuMsg('Plus d’eau ! Lâche pour remplir.', 1.2); }
    if (!held) water = Math.min(1, water + dt * .75); else water = Math.min(1, water + dt * .06);
    jeuEl.style.setProperty('--eau', water);
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.t += dt; let done = d.t > d.max;
      const n = 3;
      for (let k = 0; k < n && !done; k++) {
        d.v.y -= d.g * dt / n; d.m.position.addScaledVector(d.v, dt / n);
        for (const t of targets) { if (t.shield?.()) continue; if (d.m.position.distanceTo(world(t, V1)) < t.r + .22) { burst(d.m.position, 4, 0xdff8ff, { size: .14, vy: 2 }); t.on(t); done = true; break; } }
        if (d.m.position.y < 0) { addRipple(d.m.position.x, d.m.position.z, .8); done = true; }
      }
      if (Math.random() < dt * 30) emit(d.m.position.x, d.m.position.y, d.m.position.z, { life: .25, size: .16, color: 0xdff8ff, alpha: .7 });
      if (done) { d.m.removeFromParent(); drops.splice(i, 1); }
    }
    for (const t of targets) { world(t, V1); if (dt > 0) t.vel.copy(V1).sub(t.last).divideScalar(dt).clampLength(0, 8); t.last.copy(V1); }
    if (play) { step(dt, time); jq('#jeuEau s').style.width = water * 100 + '%'; }
  };
  const gauge = document.createElement('div'); gauge.id = 'jeuEau'; gauge.innerHTML = '<span>💧</span><i><s></s></i>'; jeuEl.appendChild(gauge);
  J.stop = () => gauge.remove();
};
document.head.appendChild(document.createElement('style')).textContent = `#jeuEau{position:absolute;left:50%;bottom:calc(var(--sb) + 16px);transform:translateX(-50%);display:flex;gap:6px;align-items:center;pointer-events:none}
#jeuEau i{width:150px;height:12px;border-radius:8px;background:rgba(0,0,0,.4);overflow:hidden;border:1px solid rgba(255,255,255,.5)}#jeuEau s{display:block;height:100%;background:linear-gradient(90deg,#4fd0f0,#c8f6ff)}`;

/* ============================================================
   LE VOL (ciel) : on vole entre les îles
   o.mode : anneaux | moutons | poste | course | etoiles | constellation
   ============================================================ */
JEUX.vol = (J, o) => {
  const mode = o.mode, r = rng(mode.length * 13 + 5);
  const P = { p: new THREE.Vector3(0, 7, 18), yaw: Math.PI, vy: 0, v: 13, boost: 0, bank: 0 };
  const fwd = new THREE.Vector3(), trail = [];
  const floorAt = (x, z) => { const h = heightAt(x, z); return h > -10 ? h : -14; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const ringMesh = (p, color) => {
    const G1 = [paint(new THREE.TorusGeometry(2.5, .22, 8, 36), color)];
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; G1.push(sph(.34, k % 2 ? 0xffffff : color, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0, 1, 1, 1, 8, 6)); }
    const m = new THREE.Mesh(merge(G1), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6a4a2a })); m.position.copy(p); J.root.add(m); return m;
  };
  let target = null, step = () => { };
  const G_ = {};
  const rings_ = (pts, cols) => pts.map((p, i) => { const m = ringMesh(p, cols[i % cols.length]); const n = pts[i + 1] || p.clone().multiplyScalar(2).sub(pts[i - 1]); m.rotation.y = Math.atan2(n.x - p.x, n.z - p.z); return m; });
  G_.anneaux = () => {
    const pts = [V3(0, 7, 2), V3(4, 9, -18), V3(14, 12, -34), V3(14, 15, -52), V3(6, 19, -70), V3(-10, 17, -82), V3(-30, 13, -80), V3(-46, 10, -62), V3(-56, 8, -36), V3(-50, 8, -14), V3(-32, 8, -2), V3(-12, 7, 8)];
    const list = rings_(pts, [0xff7fa8, 0xffd24a, 0x7fd6e8, 0x9be27e]); let i = 0;
    J.help = `Ton doigt dirige : gauche, droite, monter, descendre.\n« Ailes » donne un coup d’accélérateur.\nPasse dans les ${pts.length} anneaux.`;
    J.next = () => pts[i];
    return () => {
      list.forEach((m, k) => { m.visible = k >= i && k < i + 3; m.scale.setScalar(k === i ? 1 + Math.sin(J.t * 6) * .07 : .8); });
      target = pts[i];
      if (target && P.p.distanceTo(target) < 3.4) { burst(target, 24, 0xffd479, { vr: 7 }); i++; SFX.coin(i % 6); if (i >= pts.length) { list.forEach(m => m.visible = false); finJeu(true, `Tu voles ! ${Math.round(J.t)} secondes pour ton premier tour.`); } }
      jeuHud(`⭕ ${i}/${pts.length}`, i / pts.length);
    };
  };
  G_.course = () => {
    const pts = [V3(8, 8, -4), V3(34, 10, -18), V3(56, 9, -28), V3(56, 14, -56), V3(46, 16, -76), V3(28, 20, -90), V3(12, 24, -110), V3(-10, 26, -122), V3(-26, 18, -100), V3(-18, 16, -72), V3(8, 16, -70), V3(8, 12, -42), V3(0, 7, -8)];
    const list = rings_(pts, [0xffd24a, 0xc9a2ff]); let i = 0;
    const k = new Otter(KOTARO_LOOK); J.root.add(k.group);
    const path = [P.p.clone().add(V3(4, 0, 0)), ...pts]; let kd = 0, kseg = 0; const kp = path[0].clone();
    J.help = 'Course d’anneaux contre Kotaro !\nTouche « Ailes » dès que tu peux pour aller plus vite.';
    J.next = () => pts[i];
    return dt => {
      list.forEach((m, n) => { m.visible = n >= i && n < i + 3; m.scale.setScalar(n === i ? 1 + Math.sin(J.t * 6) * .07 : .8); });
      target = pts[i];
      if (J.t > .8) { let move = (J.t < 25 ? 12.3 : 12.9) * dt; while (move > 0 && kseg < path.length - 1) { const l = path[kseg].distanceTo(path[kseg + 1]), rest = l - kd; if (move < rest) { kd += move; move = 0; } else { move -= rest; kd = 0; kseg++; } } }
      if (kseg < path.length - 1) kp.lerpVectors(path[kseg], path[kseg + 1], kd / path[kseg].distanceTo(path[kseg + 1]));
      const n = path[Math.min(kseg + 1, path.length - 1)];
      pose3(k, kp.x + 1.8, kp.y - .6, kp.z, Math.atan2(n.x - kp.x, n.z - kp.z), 0, { slide: true, speed: 12 }, dt);
      if (Math.random() < dt * 20) emit(kp.x + 1.8, kp.y, kp.z, { spread: .6, life: .8, size: .2, color: 0xc9a2ff });
      if (target && P.p.distanceTo(target) < 3.4) { burst(target, 24, 0xffd479, { vr: 7 }); i++; SFX.coin(i % 6); if (i >= pts.length) return finJeu(true, '« Le vent était contre moi. Il est toujours contre moi. »'); }
      if (kseg >= path.length - 1) return finJeu(false, 'Kotaro a fini avant toi. Utilise tes coups d’ailes !');
      jeuHud(`⭕ ${i}/${pts.length}  ·  😼 ${Math.min(kseg, pts.length)}`, i / pts.length);
    };
  };
  G_.moutons = () => {
    const spots = [V3(-20, 7, -2), V3(-40, 9, 6), V3(-66, 7, -2), V3(-72, 10, -28), V3(-48, 12, -38), V3(-22, 11, -30), V3(2, 9, -26), V3(20, 8, -4)];
    const PEN_ = V3(-58, 6, -16), sheep = spots.map(p => { const m = WORLDS.ciel.sheep(); m.scale.setScalar(1.6); m.position.copy(p); J.root.add(m); return { m, home: p.clone(), follow: false, done: false }; });
    const pen = ringMesh(PEN_, 0x9be27e); pen.scale.setScalar(1.7); pen.rotation.y = Math.PI / 2;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x9be27e, transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false })); beam.position.copy(PEN_).y += 22; J.root.add(beam);
    P.p.set(-6, 9, 8); P.yaw = -Math.PI / 2;
    let done = 0;
    J.help = `Les moutons-nuages se sont éparpillés !\nTouche-les en volant : ils te suivent.\nRamène-les dans le grand anneau vert. Il y en a ${spots.length}.`;
    J.next = () => { const loose = sheep.filter(s => !s.done && !s.follow); if (!loose.length || trail.length >= 4) return PEN_; return loose.reduce((a, b) => a.m.position.distanceTo(P.p) < b.m.position.distanceTo(P.p) ? a : b).m.position; };
    return dt => {
      for (const s of sheep) {
        if (s.done) { s.m.position.lerp(V1.copy(PEN_).add(V2.set(Math.sin(s.k * 2.4) * 4, -3.6, Math.cos(s.k * 2.4) * 4)), 1 - Math.exp(-3 * dt)); continue; }
        if (!s.follow) { s.m.position.y = s.home.y + Math.sin(J.t * 2 + s.home.x) * .5; s.m.rotation.y += dt * .5; if (P.p.distanceTo(s.m.position) < 3.6) { s.follow = true; trail.push(s); SFX.peep(); jeuMsg('🐑 Bêê !', .7); } }
      }
      let prev = P.p;
      for (const s of trail) { V1.copy(s.m.position).sub(prev); const d = V1.length(); if (d > 2.6) s.m.position.addScaledVector(V1, -(d - 2.6) / d * Math.min(1, dt * 8)); s.m.rotation.y = P.yaw; prev = s.m.position; }
      if (P.p.distanceTo(PEN_) < 5.2 && trail.length) { for (const s of trail) { s.done = true; s.follow = false; s.k = done++; } trail.length = 0; SFX.win(); burst(PEN_, 40, 0xffffff, { vr: 8, size: .35 }); jeuMsg('Au bercail !', 1.2); }
      target = J.next(); beam.visible = trail.length > 0;
      jeuHud(`🐑 ${done}/${sheep.length}${trail.length ? `  ·  ${trail.length} te suivent` : ''}`, done / sheep.length);
      if (done >= sheep.length) finJeu(true, 'Tous les moutons sont rentrés. Nimbus peut dormir.');
    };
  };
  G_.poste = () => {
    const spots = [[16, 8], [-58, -8], [-36, -84], [8, -70], [46, -76], [56, -20]], TIME = 100;
    const boxes = spots.map(([x, z]) => {
      const y = floorAt(x, z), m = jMesh([cyl(.18, .18, 2, 0x7a5338, 0, 1, 0), boxg(1.6, 1.2, 1.1, 0xe2483c, 0, 2.4, 0), cyl(.55, .55, 1.6, 0xe2483c, 0, 3, 0, 16, 0, 0, Math.PI / 2), boxg(.9, .1, .1, 0xfff2c8, 0, 2.6, .58), boxg(.1, .9, .1, 0xffd23e, .9, 3.2, 0), boxg(.6, .4, .06, 0xffd23e, 1.15, 3.5, 0)]); m.position.set(x, y, z); J.root.add(m);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 30, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(x, y + 18, z); J.root.add(beam);
      return { p: V3(x, y + 2.8, z), beam, done: false };
    });
    const clouds = [[-20, 10, -14], [-44, 11, -46], [-14, 13, -68], [26, 15, -76], [44, 13, -48], [30, 9, -12]].map(([x, y, z], i) => {
      const m = jMesh([sph(2.4, 0x4a4468, 0, 0, 0, 1.3, .8, 1, 14, 10), sph(1.8, 0x5a547a, 2.2, -.3, .4), sph(1.6, 0x3a3456, -2.3, -.2, -.3), sph(1.5, 0x5a547a, .4, 1.3, 0), pc(new THREE.ConeGeometry(.35, 2, 4), 0xffe27a, .5, -2.4, .6, 1, 1, .4, Math.PI, 0, .3)], feltM, false); J.root.add(m); return { m, x, y, z, i, cd: 0 };
    });
    let n = 0, left = TIME;
    J.help = `Porte le courrier dans les ${spots.length} boîtes aux lettres des îles.\nDescends en piqué sur chacune.\nContourne les nuages d’orage. Tu as ${TIME} secondes.`;
    J.next = () => { const l = boxes.filter(b => !b.done); return l.length ? l.reduce((a, b) => a.p.distanceTo(P.p) < b.p.distanceTo(P.p) ? a : b).p : null; };
    return dt => {
      left -= dt;
      for (const c of clouds) {
        c.m.position.set(c.x + Math.sin(J.t * .5 + c.i * 2) * 9, c.y + Math.sin(J.t + c.i) * 1.5, c.z + Math.cos(J.t * .4 + c.i) * 6); c.cd -= dt;
        if (c.cd <= 0 && P.p.distanceTo(c.m.position) < 4.2) { c.cd = 2.5; P.v = 3; P.vy = -7; P.boost = 0; left -= 4; SFX.bad(); jeuMsg('⚡ Bzzt ! −4 s', 1); burst(P.p, 30, 0xffe27a, { vr: 9 }); }
        if (Math.random() < dt * 3) emit(c.m.position.x + rr(-3, 3), c.m.position.y - 2, c.m.position.z + rr(-2, 2), { vy: -5, life: .7, size: .14, color: 0x9fc8ff });
      }
      for (const b of boxes) if (!b.done && Math.hypot(P.p.x - b.p.x, P.p.z - b.p.z) < 3.4 && P.p.y - b.p.y < 3.6 && P.p.y - b.p.y > -3) { b.done = true; b.beam.visible = false; n++; SFX.coin(n); jeuMsg('✉️ Livré !', 1); burst(b.p, 24, 0xfff2c8, { vr: 6 }); }
      target = J.next();
      jeuHud(`✉️ ${n}/${spots.length}  ·  ⏳ ${Math.ceil(Math.max(0, left))} s`, n / spots.length);
      if (n >= spots.length) finJeu(true, 'Tout le ciel a reçu son courrier.'); else if (left <= 0) finJeu(false, `${n} lettres sur ${spots.length}. Vise d’abord les îles voisines.`);
    };
  };
  G_.etoiles = () => {
    const GOAL = 14, TIME = 70; let n = 0, left = TIME, next = 0;
    const shapeG = merge([0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU; return pc(new THREE.ConeGeometry(.45, 1.3, 4), 0xfff2a8, Math.sin(a) * .7, Math.cos(a) * .7, 0, 1, 1, .5, 0, 0, -a); }).concat(sph(.55, 0xffffff, 0, 0, 0, 1, 1, .6)));
    const stars = [];
    P.p.set(0, 14, 0);
    J.help = `Les étoiles filantes pleuvent !\nAttrapes-en ${GOAL} en ${TIME} secondes avant qu’elles filent.`;
    J.next = () => stars.length ? stars.reduce((a, b) => a.m.position.distanceTo(P.p) < b.m.position.distanceTo(P.p) ? a : b).m.position : null;
    return dt => {
      left -= dt;
      if ((next -= dt) <= 0 && stars.length < 5) {
        next = .7; const a = P.yaw + (r() - .5) * 1.5, d = 26 + r() * 16, m = new THREE.Mesh(shapeG, glowM);
        const x = P.p.x + Math.sin(a) * d, z = P.p.z + Math.cos(a) * d; m.position.set(x, clamp(P.p.y + (r() - .5) * 12, 6, 34), z); J.root.add(m);
        stars.push({ m, v: V3((r() - .5) * 5, -.6 - r(), (r() - .5) * 5), life: 11 });
      }
      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i]; s.life -= dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.z += dt * 3; s.m.rotation.y = P.yaw;
        if (Math.random() < dt * 25) emit(s.m.position.x, s.m.position.y, s.m.position.z, { spread: .5, life: 1, size: .22, color: 0xffe27a });
        const got = P.p.distanceTo(s.m.position) < 3.2;
        if (got) { n++; SFX.coin(n % 6); SFX.note(440 + n * 30); burst(s.m.position, 20, 0xfff2a8, { vr: 7 }); }
        if (got || s.life <= 0 || s.m.position.distanceTo(P.p) > 70) { s.m.removeFromParent(); stars.splice(i, 1); }
      }
      target = J.next();
      jeuHud(`🌠 ${n}/${GOAL}  ·  ⏳ ${Math.ceil(Math.max(0, left))} s`, n / GOAL);
      if (n >= GOAL) finJeu(true, 'Tes poches brillent : quatorze étoiles !'); else if (left <= 0) finJeu(false, `${n} étoiles sur ${GOAL}. Encore !`);
    };
  };
  G_.constellation = () => {
    /* une grande étoile tracée d'un seul coup d'aile, vue du dessus */
    const c = V3(0, 24, -52), R1 = 34, pts = [];
    const tip = i => V3(c.x + Math.sin(i * TAU / 5) * R1, c.y, c.z - Math.cos(i * TAU / 5) * R1);
    [0, 2, 4, 1, 3, 0].forEach((k, i, a) => { pts.push(tip(k)); if (i < a.length - 1) pts.push(tip(k).lerp(tip(a[i + 1]), .5)); });
    const orbs = pts.map(p => { const m = new THREE.Mesh(merge([sph(.9, 0xfff2a8, 0, 0, 0)]), glowM); m.position.copy(p); J.root.add(m); return m; });
    const lineM = new THREE.MeshBasicMaterial({ color: 0xffe9a0 }); let i = 0, show = 0;
    P.p.set(0, 24, -6);
    J.help = 'Dessine dans le ciel la maison de la petite étoile.\nSuis les lumières une à une : derrière toi, un trait d’or apparaît.';
    J.next = () => pts[i];
    return dt => {
      target = pts[i];
      orbs.forEach((m, k) => { m.scale.setScalar(k === i ? 1.5 + Math.sin(J.t * 6) * .3 : k < i ? .8 : .55); m.visible = k <= i + 2 || k < i; });
      if (target && P.p.distanceTo(target) < 4) {
        burst(target, 30, 0xfff2a8, { vr: 9 }); SFX.note(330 * Math.pow(1.06, i * 2));
        if (i > 0) { const a = pts[i - 1], b = pts[i], m = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, a.distanceTo(b), 8), lineM); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); J.root.add(m); }
        i++; if (i >= pts.length) { J.shown = true; finJeu(true, 'Regarde… son étoile brille en entier !'); }
      }
      jeuHud(`✨ ${i}/${pts.length}`, i / pts.length);
    };
  };

  step = G_[mode]();
  J.P = P; J.fov = 68; J.follow = 7;
  J.ptr = (type, x, y, id) => J.stick.ptr(type, x, y, id);
  jeuButton('Ailes');
  let flapT = 0;
  J.act = () => { if (flapT > 0) return; flapT = 1.3; P.boost = 1; SFX.slide(); burst(P.p, 16, 0xffffff, { g: 0, vr: 4, vy: .5, size: .3 }); };
  J.update = (dt, time) => {
    const play = J.state === 'play'; flapT -= dt;
    const s = play ? J.stick.get() : { x: 0, y: 0 };
    if (play && (jKeys.has('Space') || jKeys.has('KeyE'))) J.act();
    jq('#jeuAct').style.opacity = flapT > 0 ? .5 : 1;
    P.boost = Math.max(0, P.boost - dt * .8);
    P.v = damp(P.v, play ? 13 + P.boost * 9 : J.state === 'intro' ? 0 : 6, 2.5, dt);
    P.yaw -= s.x * 2.1 * dt; P.vy = damp(P.vy, s.y * 9.5, 6, dt);
    /* trop loin : le vent ramène vers les îles */
    const dx = -P.p.x, dz = -58 - P.p.z; if (Math.hypot(dx, dz) > 96) P.yaw += clamp(angDiff(P.yaw, Math.atan2(dx, dz)), -1, 1) * 2.4 * dt;
    P.bank = damp(P.bank, s.x * .5, 6, dt);
    fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    P.p.addScaledVector(fwd, P.v * dt); P.p.y += P.vy * dt;
    const low = floorAt(P.p.x, P.p.z) + 1.2; if (P.p.y < low) { P.p.y = damp(P.p.y, low, 12, dt); P.vy = Math.max(0, P.vy); }
    P.p.y = clamp(P.p.y, -9, 40);
    player.pos.copy(P.p);
    pose3(player.otter, P.p.x, P.p.y, P.p.z, P.yaw, -P.vy * .05, { slide: true, speed: P.v }, dt, P.bank);
    comps.forEach((c, i) => { const k = i ? -1 : 1; V1.copy(P.p).addScaledVector(fwd, -4.2 - i * .8); V1.x += fwd.z * k * 3; V1.z -= fwd.x * k * 3; V1.y += .4 + Math.sin(time * 2 + i * 2) * .4; c.pos.lerp(V1, c.pos.distanceTo(V1) > 30 ? 1 : 1 - Math.exp(-5 * dt)); pose3(c.o, c.pos.x, c.pos.y, c.pos.z, P.yaw, -P.vy * .04, { slide: true, speed: 10 }, dt, P.bank * .8); });
    if (play && Math.random() < dt * 30) emit(P.p.x - fwd.x * 1.4, P.p.y + .2, P.p.z - fwd.z * 1.4, { spread: .8, life: .8 + P.boost, size: .16 + P.boost * .15, color: pick([0xffffff, 0xfff2a8, 0xc9a2ff]), alpha: .7 });
    if (play) step(dt, time);
    jeuArrow(play ? target : null);
  };
  J.camera = (pos, look) => {
    if (J.shown) { pos.set(0, 120, -20); look.set(0, 20, -53); return; }
    fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    pos.copy(P.p).addScaledVector(fwd, -10.5); pos.y += 4.2 - P.vy * .12;
    look.copy(P.p).addScaledVector(fwd, 7); look.y += .6 + P.vy * .25;
  };
};
