/* ===== Le clan : personnages ===== */
const NPCS = {
  nila: { name: 'Mamie Nila', role: 'La doyenne du clan', look: { fur: 0x8a7d72, crown: 0xff8fb3, scale: 1.08 },
    hello: ['Te voilà, ma petite moustache ! La rivière chante bien aujourd’hui.', 'Viens t’asseoir près de moi. Tu as le museau tout mouillé, c’est bon signe.'],
    stories: ['Nous sommes les plus petites loutres du monde. Petites, oui, mais jamais seules : on vit en famille, et chacun veille sur les autres.', 'Regarde tes pattes. Nos griffes sont minuscules, alors nos doigts sentent tout. On trouve un crabe dans la vase les yeux fermés.', 'Quand la lune se lève, les lucioles dansent au-dessus des roseaux. Ta grand-mère disait que ce sont des poissons devenus étoiles.'],
    persona: 'la doyenne sage et tendre du clan, qui appelle le joueur "ma petite moustache"' },
  bako: { name: 'Mister Cat', role: 'Maître pêcheur (les pattes au sec)', look: { species: 'cat', fur: 0x2c2a33, cream: 0xf6f1e6, paw: 0xf2ede2, bowtie: 0xd8313c, iris: 0x8fd14f, scale: 1.12 },
    hello: ['Miaou. Une paire de pattes en plus. L’étang grouille, faut pas traîner.', 'Bien le bonjour. Tu as vu le reflet des carpes ? Moi oui. De loin.'],
    stories: ['Règle numéro un : ne fonce pas droit sur le poisson. Coupe-lui la route, puis bondis.', 'Sous l’eau, garde un œil sur ton souffle. Un pêcheur malin remonte avant d’avoir la tête qui tourne.', 'Un chat dans l’eau ? Quelle horreur. Je suis pêcheur théoricien, et c’est un métier très sérieux.'],
    persona: 'un chat gentleman, pêcheur théoricien qui déteste se mouiller' },
  suri: { name: 'Ana', role: 'Exploratrice des côtes', look: { fur: 0x87705a, scarf: 0xe4573d, scale: .98 },
    hello: ['Tu sens ? Le sel ! La mer commence juste là.', 'Coucou ! J’ai vu un saumon sauter plus haut qu’un héron. Presque.'],
    stories: ['Là où la rivière rencontre la mer, l’eau douce et l’eau salée se mélangent. Il y a toujours quelque chose à grignoter.', 'Les moules se cachent au pied des gros rochers. Plonge jusqu’au fond et regarde ce qui brille.', 'Un jour, je suivrai la côte jusqu’à la prochaine rivière. Tu viendrais avec moi ?'],
    persona: 'une jeune exploratrice enthousiaste qui rêve de voyages' },
  pip: { name: 'Pip', role: 'Loutron intrépide', look: { fur: 0x8f7a68, scarf: 0x3f9fd8, scale: .72, species: 'tripod' },
    hello: ['Iiik ! Tu joues ? Dis oui, dis oui !', 'Regarde-moi ! Je sais faire la planche ET jongler. Presque en même temps.'],
    stories: ['Mon galet préféré, je le range sous mon bras. Les loutres, ça adore jongler avec des cailloux !', 'Il me manque une patte ? Et alors, les trois autres vont très vite !', 'Une fois j’ai mordu la queue de Mister Cat en croyant que c’était une anguille. Chut.'],
    persona: 'un loutron surexcité et joueur qui fait des petits cris "iik"' },
  oru: { name: 'Vieil Oru', role: 'Conteur des marées', look: { fur: 0x918b84, scarf: 0x7462c4, whisker: 0xffffff, scale: 1.12 },
    hello: ['Hmm. La marée m’avait annoncé une visite.', 'Assieds-toi, petit. La mer a tout son temps, et moi aussi.'],
    stories: ['Les rivières propres se font rares pour notre espèce. Celle-ci est précieuse : protège-la.', 'Les saumons remontent le courant pour retrouver l’eau de leur naissance. Têtus comme des loutrons.', 'On dit qu’au fond de l’étang dort un galet qui porte bonheur à qui sait plonger sans peur.'],
    persona: 'un vieux conteur lent et poétique, amoureux de la mer' },
  /* elle ne donne pas de mission : elle cherche les petits jeunes, rien de plus */
  castor: { name: 'Mère Castor', role: 'Voisine de l’étang', look: { species: 'beaver', fur: 0x8a5530, cream: 0xe2bd8e, paw: 0x64432f, scarf: 0x5f9e58, scale: 1.16 }, stay: true,
    ask: 'Ohé ! Dis-moi… où sont les petits jeunes ?' }
};
function buildCast() {
  const spots = {
    pip: { x: 43.5, z: 43 }, bako: findShore(POND.x, POND.z, .55, .85, 2.5), suri: { x: 40, z: coastZ(40) - 9 },
    nila: findShore(26, 12, 1, -.12, 3), castor: findShore(POND.x, POND.z, 1, .05, 2.5), oru: { x: -40, z: coastZ(-40) - 8 }, aty: lostSpot('aty'), ui: lostSpot('ui')
  };
  for (const [id, n] of Object.entries(NPCS)) {
    const s = spots[id]; n.id = id; n.o = new Otter(n.look); n.home = { x: s.x, z: s.z }; n.pos = n.o.group.position; n.pos.set(s.x, heightAt(s.x, s.z), s.z); n.yaw = R() * TAU; n.t = R() * 9; n.goal = null; scene.add(n.o.group);
    const c = document.createElement('canvas'); c.width = c.height = 128;
    n.markCanvas = c; n.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, fog: false })); n.mark.material.map.colorSpace = THREE.SRGBColorSpace; n.mark.renderOrder = 20; n.mark.scale.setScalar(1.3); n.mark.visible = false; fxScene.add(n.mark); n.markCh = '';
  }
}
function setMark(n, ch) {
  if (n.markCh === ch) return; n.markCh = ch; n.mark.visible = !!ch; if (!ch) return;
  const g = n.markCanvas.getContext('2d'); g.clearRect(0, 0, 128, 128);
  g.fillStyle = ch === '?' ? '#9be27e' : '#ffd153'; g.strokeStyle = '#4a2f10'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = '#3b230e'; g.font = '700 80px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70); n.mark.material.map.needsUpdate = true;
}
/* les deux tout-petits qui jouent devant le terrier */
const pups = [];
function buildPups() { for (let i = 0; i < 2; i++) { const o = new Otter({ fur: i ? 0x7f6b59 : 0x968475, scale: .46 }); scene.add(o.group); pups.push({ o, a: i * Math.PI }); } }
const talking0 = n => UI.talkingTo === n;
/* les bébés : de temps en temps, un petit cri dans une bulle quand on passe à côté */
const PEEP = { s: null, c: null, t: 0, wait: 1, who: 0, last: '' };
function pupBubble(text) {
  const c = PEEP.c, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  g.font = '600 52px Fredoka, sans-serif'; const w = Math.min(c.width - 12, g.measureText(text).width + 56), x = (c.width - w) / 2;
  g.beginPath(); if (g.roundRect) g.roundRect(x, 8, w, 84, 42); else g.rect(x, 8, w, 84); g.moveTo(c.width / 2 - 14, 90); g.lineTo(c.width / 2, 116); g.lineTo(c.width / 2 + 14, 90);
  g.fillStyle = 'rgba(255,251,240,.94)'; g.fill(); g.fillStyle = '#4a2f1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 52);
  PEEP.s.material.map.needsUpdate = true;
}
function updatePeeps(dt) {
  if (!PEEP.s) {
    const c = PEEP.c = document.createElement('canvas'); c.width = 384; c.height = 128;
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    PEEP.s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false })); PEEP.s.renderOrder = 22; PEEP.s.visible = false; fxScene.add(PEEP.s);
  }
  const quiet = !G.started || UI.open || G.cine;
  if (PEEP.t > 0) {
    PEEP.t -= dt; const p = pups[PEEP.who].o.group.position, age = 2 - PEEP.t, k = Math.min(1, age * 6) * (1 + Math.sin(age * 14) * .04 * Math.max(0, 1 - age));
    PEEP.s.position.set(p.x, p.y + 1.35 + age * .12, p.z); PEEP.s.scale.set(2.7 * k, .9 * k, 1); PEEP.s.material.opacity = Math.min(1, PEEP.t * 3);
    PEEP.s.visible = !quiet && PEEP.t > 0; return;
  }
  PEEP.wait -= dt;
  if (quiet || PEEP.wait > 0) return;
  let best = -1, bd = 8.5;
  pups.forEach((p, i) => { const d = p.o.group.position.distanceTo(player.pos); if (p.o.group.visible && d < bd) { bd = d; best = i; } });
  if (best < 0) return;
  PEEP.who = best; PEEP.t = 2; PEEP.wait = rr(9, 15);
  PEEP.last = pick(['mimimi', 'momomimo', 'milimomi'].filter(s => s !== PEEP.last)); pupBubble(PEEP.last); SFX.peep();
}
function updateCast(dt, time) {
  for (const n of Object.values(NPCS)) {
    const d = Math.hypot(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
    n.o.group.visible = d < 130 && !n.hidden; if (!n.o.group.visible) { n.mark.visible = false; continue; }
    if (n.comp && (n.follow || G.qi < QUESTS.length)) {
      if (n.follow) updateCompanion(n, dt, time); else updateLost(n, dt, time);
      n.mark.position.set(n.pos.x, n.pos.y + 2.7 * n.o.group.scale.y + .5 + Math.sin(time * 3) * .15, n.pos.z); n.mark.visible = !!n.markCh && !talking0(n); continue;
    }
    n.t -= dt; let speed = 0; const yaw0 = n.yaw;
    const hiding = G.hide && n.id === 'nila', talking = UI.talkingTo === n;
    if (!talking && !hiding && !n.stay && d > 9) {
      if (n.t <= 0) { n.t = rr(4, 11); n.goal = R() < .6 ? { x: n.home.x + rr(-4, 4), z: n.home.z + rr(-4, 4) } : null; if (n.goal && heightAt(n.goal.x, n.goal.z) < .2) n.goal = null; }
      if (n.goal) { const gx = n.goal.x - n.pos.x, gz = n.goal.z - n.pos.z; if (Math.hypot(gx, gz) < .4) n.goal = null; else { speed = n.v = damp(n.v || 0, Math.min(1.9, Math.hypot(gx, gz) * 2), 4, dt); n.yaw += angDiff(n.yaw, Math.atan2(gx, gz)) * Math.min(1, dt * 3.5); n.pos.x += Math.sin(n.yaw) * speed * dt; n.pos.z += Math.cos(n.yaw) * speed * dt; pushOut(n.pos, .5); } }
    } else if (d < 12) n.yaw += angDiff(n.yaw, Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z)) * Math.min(1, dt * 4);
    const floor = heightAt(n.pos.x, n.pos.z), swim = floor < -.6;
    n.pos.y = swim ? -.07 : groundAt(n.pos.x, n.pos.z); n.o.group.rotation.y = n.yaw;
    n.o.pose(dt, { turn: angDiff(yaw0, n.yaw) / Math.max(dt, .001), speed, swim, surface: swim, upright: !swim && !speed && !hiding && (talking || d < 9 || n.t < 2.5), talking: talking && UI.typing });
    n.mark.position.set(n.pos.x, n.pos.y + 2.7 * n.o.group.scale.y + .5 + Math.sin(time * 3) * .15, n.pos.z);
    n.mark.visible = !!n.markCh && !hiding && !talking;
  }
  pups.forEach((p, i) => {
    p.a += dt * .7; const cx = HOME.x - 9, cz = HOME.z + 9, x = cx + Math.cos(p.a) * 2.6, z = cz + Math.sin(p.a * 2) * 1.6;
    const g = p.o.group, dx = x - g.position.x, dz = z - g.position.z, sp = Math.min(5, Math.hypot(dx, dz) / Math.max(dt, .001));
    const rest = Math.sin(time * .23 + i * 2.6) > .55;
    if (!rest) { g.rotation.y = Math.atan2(dx, dz); g.position.set(x, heightAt(x, z), z); } else p.a -= dt * .7;
    g.visible = Math.hypot(player.pos.x - cx, player.pos.z - cz) < 90;
    if (g.visible) p.o.pose(dt, { speed: rest ? 0 : sp, back: rest && i === 1, juggle: rest && i === 1, upright: rest && i === 0, talking: PEEP.t > 1.2 && PEEP.who === i });
  });
  updatePeeps(dt);
}

/* ===== Missions ===== */
const QUESTS = [
  { g: 'pip', t: 'Le premier bain', how: 'Rejoins l’étang à l’ouest et plonge sous l’eau (bouton Plonger ou touche C).', type: 'dive',
    intro: ['Iiik ! Tu es réveillé ! Écoute, écoute, c’est très important.', 'Aty et Ui sont partis chercher le Saumon d’Or, le meilleur saumon du monde, dans la rivière magique. Vous aviez juré de le manger à trois… et ils ne sont pas revenus.', 'Pour les retrouver, il faut devenir une vraie loutre. D’abord, un bain : rejoins l’étang à l’ouest et plonge la tête sous l’eau !'], done: 'Tout ruisselant ! Tu nages déjà comme ta mère. Va donc voir Mister Cat, au bord de l’étang.' },
  { g: 'bako', t: 'La pêche en équipe', how: 'Va voir Azur, le martin-pêcheur. Pêchez 4 gardons à deux, puis dégustez-les ensemble sur la berge.', need: { gardon: 4 }, picnic: true,
    intro: ['Miaou. Pip t’envoie ? Bien. On va voir ce que tu vaux.', 'La rivière est pleine de gardons argentés, mais ils sont devenus méfiants. Tout seul, tu rentreras le ventre vide.', 'Moi, me mouiller ? Jamais. Va voir Azur, le martin-pêcheur, sur son piquet près de la rivière. Pêchez à deux et régalez-vous ensemble !'], done: 'Belle équipe ! Vous m’avez gardé une arête ?' },
  { g: 'pip', t: 'La soupe de crabes', how: 'Ramasse 2 crabes sur les berges et la plage.', need: { crabe: 2 },
    intro: ['J’ai envie de crabe ! Une envie qui me chatouille les moustaches.', 'Ils trottinent sur les berges, les tout rouges. Deux suffiront… trois si tu es très gentil.'], done: 'Croc, croc ! Regarde, j’ai décoré la porte avec les coquillages. Mamie Nila t’attend : elle a une idée.' },
  { g: 'nila', t: 'La course aux anneaux', how: 'Passe à la nage dans les 10 anneaux de fleurs sur la rivière avant la fin du temps.', type: 'rings',
    intro: ['Te voilà, ma petite moustache ! J’ai accroché des anneaux de fleurs sur toute la rivière.', 'À mon âge, je ne les passe plus qu’en rêve. Toi, file dans les dix avant que le sablier soit vide !'], done: 'Tu files comme un martin-pêcheur ! Mister Cat veut te confier quelque chose de plus gros.' },
  { g: 'bako', t: 'Les carpes de l’étang', how: 'Attrape 2 carpes koï dans l’étang.', need: { carpe: 2 },
    intro: ['Les gardons, c’est l’apéritif. Les carpes, là, c’est du sérieux.', 'Plonge dans l’étang et ramène-m’en deux. Elles sont lentes, mais elles voient venir. Je surveille d’ici, au sec.'], done: 'Magnifiques ! J’en ronronne. Mamie Nila a l’air toute triste, va voir ce qu’elle a.' },
  { g: 'nila', t: 'Le galet porte-bonheur', how: 'Plonge au fond de l’étang et retrouve le galet qui scintille.', need: { galet: 1 },
    intro: ['J’ai perdu mon galet… Celui qui brille, celui de ma jeunesse. Il a roulé tout au fond de l’étang.', 'Toi qui plonges bien, tu me le retrouves ?'], done: 'Mon galet ! Tu es un trésor. Regarde comme il brille : ta grand-mère disait qu’il s’allume près de la rivière magique. Vers le nord-est, il clignote !' },
  { g: 'pip', t: 'Un message pour Ana', how: 'Descends la rivière jusqu’à la mer et parle à Ana sur la plage.', type: 'talk', to: 'suri',
    intro: ['Il n’y a plus une seule moule ! Et Ana connaît la mer mieux que personne.', 'Descends la rivière jusqu’à la plage et dis-lui que je lui fais un gros iik !'], done: '', doneBy: 'suri' },
  { g: 'suri', t: 'Les moules des rochers', how: 'Plonge au pied des rochers en mer et récolte 5 moules.', need: { moule: 5 },
    intro: ['Un gros iik de Pip ? C’est qu’il veut des moules !', 'Elles s’accrochent au fond, près des gros rochers. Ramène-en cinq. Surveille ton souffle !'], done: 'Cinq moules bien pleines. Tu apprivoises la mer, toi.' },
  { g: 'suri', t: 'La cueillette d’algues', how: 'Récolte 4 algues claires au fond de la mer.', need: { algue: 4 },
    intro: ['Le nid des petits a besoin d’algues tendres et bien vertes.', 'Cherche les touffes qui scintillent au large. Quatre, et les loutrons dormiront comme des galets.'], done: 'Toutes douces ! Au fait, Mamie Nila te cherche partout… ou plutôt, elle veut que tu la cherches.' },
  { g: 'nila', t: 'Cache-cache', how: 'Mamie Nila est cachée : fouille la bambouseraie à l’ouest de l’étang.', type: 'hide',
    intro: ['Cache-cache ! Eh oui, les mamies aussi savent jouer. Compte jusqu’à… beaucoup.', 'Indice : je serai là où ça fait « toc toc » quand le vent souffle. Pas le droit de regarder !'], done: 'Comment tu m’as trouvée ?! Oru, le vieux des rochers, veut te parler. Il a une voix toute grave.' },
  { g: 'oru', t: 'Les saumons du large', how: 'Attrape 2 saumons à l’embouchure et en mer. Coupe-leur la route en sprintant.', need: { saumon: 2 },
    intro: ['Approche. Tu as grandi, à ce qu’on raconte.', 'Le saumon est rapide et fier. Deux prises, et le clan saura que tu es des nôtres.'], done: 'Deux saumons. La mer t’a adopté. Alors écoute : au nord-est, une brume cache la rivière magique. Elle ne s’ouvre qu’à qui apporte trois fleurs de lotus. Va voir Pip.' },
  { g: 'pip', t: 'La clé de la brume', how: 'Cueille 3 fleurs de lotus sur l’étang : nage dessus, elles brillent de loin.', need: { lotus: 3 },
    intro: ['Oru t’a dit le secret ? Trois lotus, et la brume te laissera passer.', 'Cueille-les sur l’étang : nage juste dessus ! Et reviens me voir, on ne part pas sans un câlin.'], done: 'Les lotus s’illuminent… La brume s’ouvre au nord-est ! Prends cette couronne de Mamie Nila, et ramène-nous Aty et Ui.', crown: true },
  { g: 'pip', t: 'La rivière magique', auto: true, type: 'enter', how: 'Remonte la rivière vers le nord, puis suis à l’est l’eau qui brille.', card: '✨ La rivière magique ! Aty et Ui ne doivent pas être loin.' },
  { g: 'pip', t: 'Retrouver Aty et Ui', auto: true, type: 'find', how: 'Cherche-les autour du bassin lumineux.', card: '💛 La bande des trois est réunie !' },
  { g: 'pip', t: 'Le Saumon d’Or', auto: true, type: 'gold', need: { dore: 1 }, how: 'Plonge dans le bassin et pêche le Saumon d’Or. Aty et Ui le rabattent : bondis quand le repère est vert.', card: '✨ Quelle prise !' },
  { g: 'pip', t: 'Le festin à trois', auto: true, type: 'final', how: 'Rejoins la pierre du festin qui brille, au bord du bassin.' }
];
const DAILY = [
  { need: { gardon: 4 }, t: 'Friture pour le clan' }, { need: { truite: 2 }, t: 'Truites du torrent' }, { need: { grenouille: 3 }, t: 'Concert de grenouilles' },
  { need: { moule: 4, algue: 2 }, t: 'Plateau de la mer' }, { need: { saumon: 2 }, t: 'Retour des saumons' }, { need: { carpe: 2, lotus: 1 }, t: 'Dîner sur l’étang' }, { need: { crabe: 4 }, t: 'Encore des crabes' }
];
const G = { azur: false, heist: false, heistDone: false, found: {}, cine: null, best: {}, fishTip: false, qi: 0, active: false, prog: 0, bag: {}, tod: .33, day: 1, friend: 0, done: 0, hide: false, race: null };
function curQuest() {
  if (G.qi < QUESTS.length) return QUESTS[G.qi];
  const i = (G.qi - QUESTS.length) % DAILY.length, d = DAILY[i], g = ['nila', 'bako', 'suri', 'oru', 'pip'][(G.qi * 3 + 1) % 5];
  return { g, t: d.t, need: d.need, how: 'Demande du jour pour ' + NPCS[g].name + ' : ' + needText(d.need) + '.', intro: ['J’ai une petite envie… ' + needText(d.need) + '. Tu t’en charges ?'], done: 'Parfait, merci ! La rivière est généreuse avec toi.', daily: true };
}
const needText = need => Object.entries(need).map(([k, n]) => n + ' ' + ITEMS[k].n.toLowerCase() + (n > 1 && !ITEMS[k].n.endsWith('s') && !ITEMS[k].n.includes(' ') ? 's' : '')).join(', ');
const hasAll = need => Object.entries(need).every(([k, n]) => (G.bag[k] || 0) >= n);
function questReady() { const q = curQuest(); if (!G.active || q.auto) return false; if (q.need) return hasAll(q.need); if (q.type === 'talk') return false; return G.prog >= 1; }
const turnInNpc = () => { const q = curQuest(); return q.type === 'talk' ? q.to : q.g; };
const rankName = () => G.done >= 13 ? 'Gardien de la rivière' : G.done >= 8 ? 'Explorateur' : G.done >= 4 ? 'Chasseur' : 'Loutron';
function applyRewards() {
  trophies[0].visible = G.done >= 3; trophies[1].visible = G.done >= 6; trophies[2].visible = G.done >= 13;
  if (G.done >= 12 && !player.crowned) { player.crowned = true; player.otter.addCrown(0xff8fb3); }
  $('rank').textContent = rankName();
}
function acceptQuest() {
  const q = curQuest(); G.active = true; G.prog = 0;
  if (q.type === 'rings') startRace();
  if (q.type === 'enter') syncStory();
  if (q.type === 'hide') { G.hide = true; const n = NPCS.nila; n.pos.set(-96, heightAt(-96, 36), 36); n.goal = null; }
  if (q.need && q.need.galet && !G.bag.galet) { const h = harvest.find(h => h.type === 'galet'); h.alive = true; h.m.visible = true; }
  SFX.quest(); toast('📜 Nouvelle mission : ' + q.t); refreshQuest(); save();
}
function completeQuest() {
  const q = curQuest();
  if (q.need) for (const [k, n] of Object.entries(q.need)) G.bag[k] -= n;
  G.active = false; G.prog = 0; G.qi++; G.done++; G.friend += 10; G.hide = false; endRace();
  SFX.win(); toast('✨ Mission réussie : ' + q.t);
  for (let i = 0; i < 60; i++) emit(player.pos.x, player.pos.y + 1.5, player.pos.z, { spread: 1.5, vr: 5, vy: 4, g: 5, life: 1.6, size: .2, color: pick([0xffd479, 0xff8f70, 0x8fd18a, 0x62d0e0, 0xffffff]) });
  G.active = !!curQuest().auto; G.chapter = G.qi; syncStory(); applyRewards(); refreshQuest(); save();
}
/* course aux anneaux */
const ringMeshes = [];
function buildRings() {
  for (let i = 0; i < 10; i++) {
    const t = .7 - i * .033, p = riverCurve.getPointAt(t), tg = riverCurve.getTangentAt(t), side = Math.sin(i * 1.7) * 4;
    const P = [paint(new THREE.TorusGeometry(1.7, .14, 8, 32), 0x4f8f3a)];
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; P.push(ball(.22, [0xff7fa8, 0xffd24a, 0xffffff, 0xff8a54][k % 4], 1, 1, 1, Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0, 8, 6)); }
    const m = new THREE.Mesh(merge(P), new THREE.MeshBasicMaterial({ vertexColors: true })); m.layers.set(0); m.position.set(p.x + tg.z * side, .2, p.z - tg.x * side); m.rotation.y = Math.atan2(tg.x, tg.z); m.visible = false; scene.add(m); ringMeshes.push(m);
  }
}
function startRace() { G.race = { i: 0, time: 0, started: false }; ringMeshes.forEach(m => { m.visible = true; m.scale.setScalar(1); }); toast('🌸 Nage jusqu’au premier anneau : le chrono démarrera là.'); }
function endRace() { G.race = null; ringMeshes.forEach(m => m.visible = false); }
function updateRace(dt) {
  const r = G.race; if (!r) return;
  const m = ringMeshes[r.i]; m.scale.setScalar(1 + Math.sin(performance.now() * .006) * .09);
  if (r.started) { r.time -= dt; if (r.time <= 0) { toast('⌛ Trop tard ! Retourne au premier anneau.'); SFX.bad(); startRace(); return; } }
  if (Math.hypot(player.pos.x - m.position.x, player.pos.z - m.position.z) < 2.6 && player.pos.y < 2.5) {
    if (!r.started) { r.started = true; r.time = 45; }
    m.visible = false; r.i++; SFX.coin(r.i);
    for (let i = 0; i < 24; i++) emit(m.position.x, 1, m.position.z, { spread: 2, vr: 4, vy: 3, g: 6, life: 1, size: .2, color: 0xffd479 });
    if (r.i >= 10) { G.prog = 1; endRace(); toast('🏁 Bravo ! Va le dire à Mamie Nila.'); SFX.win(); refreshQuest(); save(); }
  }
}
function questTarget() {
  if (kotaroChasing()) return K.pos;
  const q = curQuest(), st = storyTarget(); if (st !== undefined) return st;
  const az = azurTarget(); if (az !== undefined) return az;
  if (!G.active || questReady()) { const n = NPCS[G.active ? turnInNpc() : q.g]; return n.pos; }
  if (q.type === 'talk') return NPCS[q.to].pos;
  if (q.type === 'dive') return { x: POND.x + 8, y: 0, z: POND.z + 6 };
  if (q.type === 'rings' && G.race) return ringMeshes[G.race.i].position;
  if (q.type === 'hide') return { x: -82, y: 0, z: 30 };
  if (q.need) {
    let best = null, bd = 1e9;
    for (const [k, n] of Object.entries(q.need)) {
      if ((G.bag[k] || 0) >= n) continue;
      for (const f of [...prey, ...harvest]) if (f.type === k && f.alive) { const d = Math.hypot(f.pos.x - player.pos.x, f.pos.z - player.pos.z); if (d < bd) { bd = d; best = f.pos; } }
    }
    return best;
  }
  return null;
}
function updateGame(dt) {
  const q = curQuest();
  if (G.active && q.type === 'dive' && G.prog < 1 && player.pos.y < -1.2 && Math.hypot(player.pos.x - POND.x, player.pos.z - POND.z) < POND.r + 6) { G.prog = 1; SFX.coin(5); toast('💧 Plouf ! Retourne voir Pip.'); refreshQuest(); save(); }
  updateRace(dt); updateStory(dt, performance.now() / 1000); updateKotaro(dt, performance.now() / 1000); updateAzur(dt, performance.now() / 1000);
  for (const n of Object.values(NPCS)) {
    let mark = '';
    if (!G.active && n.id === q.g) mark = '!';
    else if (G.active && !q.picnic && n.id === turnInNpc() && (questReady() || q.type === 'talk')) mark = '?';
    if (n.comp) mark = G.active && q.type === 'find' && !G.found[n.id] ? '!' : '';
    setMark(n, mark);
  }
}
/* faux en navigation privée ou si le navigateur refuse d'enregistrer */
const STORE_OK = (() => { try { localStorage.setItem('loutres-t', '1'); localStorage.removeItem('loutres-t'); return true; } catch (e) { return false; } })();
function snapshot() {
  /* ce que Kotaro tient n'est pas perdu si on quitte la partie */
  const bag = { ...G.bag }; if (K.state === 'flee' && !K.heist) bag[K.item] = (bag[K.item] || 0) + 1;
  const s = { v: 1, story: 1, azur: G.azur, found: G.found, heist: G.heist, heistDone: G.heistDone, best: G.best, fishTip: G.fishTip, qi: G.qi, active: G.active, prog: G.prog, bag, tod: G.tod, day: G.day, friend: G.friend, done: G.done, x: player.pos.x, z: player.pos.z, food: player.food, energy: player.energy };
  return s;
}
function writeSave(s) { try { localStorage.setItem('loutres-v1', JSON.stringify(s)); } catch (e) { } }
function save() { if (G.started) writeSave(snapshot()); }
/* le code de sauvegarde : la partie en texte, à garder ou à porter sur un autre appareil */
const saveCode = () => 'LOUTRE1-' + btoa(unescape(encodeURIComponent(JSON.stringify({ ...snapshot(), mondes: mondesRead() }))));
function readCode(text) {
  try {
    const m = String(text).replace(/\s+/g, '').match(/LOUTRE1-([A-Za-z0-9+/=]+)/);
    const s = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
    if (s.v !== 1 || !Number.isInteger(s.qi) || s.qi < 0) return null;
    const num = (v, d, a = 0, b = 1e9) => Number.isFinite(v) ? clamp(v, a, b) : d;
    const counts = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => Object.hasOwn(ITEMS, k) && Number.isFinite(v) && v >= 0));
    return { ...s, bag: counts(s.bag), best: counts(s.best), found: { aty: !!s.found?.aty, ui: !!s.found?.ui }, active: !!s.active, prog: num(s.prog, 0), tod: num(s.tod, .66, 0, 1), day: num(s.day, 1, 1), friend: num(s.friend, 0), done: num(s.done, 0), x: num(s.x, HOME.x - 9, -190, 200), z: num(s.z, HOME.z + 3, -270, 225), food: num(s.food, 80, 0, 100), energy: num(s.energy, 80, 0, 100) };
  } catch (e) { return null; }
}
function readSave() { try { const s = JSON.parse(localStorage.getItem('loutres-v1')); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
function loadSave(s) {
  Object.assign(G, { best: s.best || {}, fishTip: !!s.fishTip, qi: s.qi, active: s.active, prog: s.prog, bag: s.bag || {}, tod: s.tod, day: s.day || 1, friend: s.friend || 0, done: s.done || 0 });
  G.azur = !!s.azur; G.found = s.found || {}; G.heist = !!s.heist; G.heistDone = !!s.heistDone;
  /* une partie commencée avant l'arrivée d'Aty et Ui reprend à la rivière magique */
  if (!s.story && G.qi >= 12) { G.qi = 12; G.done = 12; G.active = false; G.prog = 0; }
  player.pos.set(s.x, Math.max(heightAt(s.x, s.z), -.22), s.z); player.food = s.food; player.energy = s.energy;
  if (G.active) { const q = curQuest(); if (q.type === 'rings' && G.prog < 1) startRace(); if (q.type === 'hide') { G.hide = true; NPCS.nila.pos.set(-96, heightAt(-96, 36), 36); } }
  const g = harvest.find(h => h.type === 'galet'); g.alive = !G.bag.galet && G.qi <= 5; g.m.visible = g.alive;
  syncStory(); applyRewards(); refreshQuest();
}
