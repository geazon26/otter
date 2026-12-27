/* ===== Les cousines : les autres espèces de loutres =====
   Faits tirés surtout du groupe spécialiste des loutres de l'UICN (otterspecialistgroup.org).
   Chacune raconte trois choses puis pose une devinette ; la bonne réponse la colle dans le Carnet.
   quiz : [question, bonne réponse, mauvaise, mauvaise] */
const COUSINES = {
  erable: { w: 'neige', nom: 'Érable', esp: 'Loutre de rivière d’Amérique du Nord', latin: 'Lontra canadensis', uicn: 'pas menacée', where: 'près de la piste de luge', x: 18, z: -27,
    look: { fur: 0x5a3d2c, cream: 0xc9b9a0, paw: 0x2e2019, scale: 1.32, scarf: 0xc23b30 },
    facts: ['Je reste active tout l’hiver, même quand la neige est très profonde.', 'Je fais un bond, puis une longue glissade sur le ventre : sur la neige dure, je dépasse les 20 km/h !', 'Chez nous, les grands de l’an dernier restent parfois pour aider avec les petits.'],
    quiz: ['À ton avis, pourquoi je glisse sur le ventre ?', 'Pour aller vite sans me fatiguer', 'Pour me gratter le nombril', 'Parce que je ne sais pas marcher'] },
  galet: { w: 'neige', nom: 'Galet', esp: 'Loutre de mer', latin: 'Enhydra lutris', uicn: 'en danger', where: 'sur le lac gelé, dans un trou d’eau', x: -40, z: 16, r: 6, fixed: true, state: { swim: true, surface: true, back: true, juggle: true }, yaw: 2.2, top: 1.7,
    look: { fur: 0x3b2b22, cream: 0x6e5646, paw: 0x241a14, scale: 1.5 }, tint: 'mer',
    facts: ['Je n’ai pas de couche de graisse : c’est ma fourrure qui me tient chaud. C’est la plus épaisse de tous les mammifères !', 'J’ai une poche de peau sous le bras. J’y range mon caillou préféré, pour casser les coquillages sur mon ventre.', 'Pour dormir sans dériver, on se tient la patte, ou on s’enroule dans les grandes algues.'],
    quiz: ['Alors, où est-ce que je range mon caillou ?', 'Dans une poche sous le bras', 'Dans ma joue', 'Sous ma queue'] },
  lucette: { w: 'neige', nom: 'Lucette', esp: 'Loutre d’Europe', latin: 'Lutra lutra', uicn: 'quasi menacée', where: 'à côté de l’auberge', x: 43, z: 21,
    look: { fur: 0x6e543c, cream: 0xe4d6bd, paw: 0x3a2a1e, scale: 1.28, scarf: 0x2f6fb5 },
    facts: ['Ma famille vit de l’Irlande jusqu’à la Chine. Il y en a même en France !', 'Je préfère vivre seule, et je sors surtout la nuit.', 'Mes crottes s’appellent des « épreintes ». Elles sentent plutôt bon, et je les pose bien en vue sur des pierres.'],
    quiz: ['Devine : à quoi me servent mes épreintes ?', 'À dire « ici, c’est chez moi »', 'À faire pousser des fleurs', 'À attirer les papillons'] },

  velours: { w: 'mangrove', nom: 'Velours', esp: 'Loutre à pelage lisse', latin: 'Lutrogale perspicillata', uicn: 'vulnérable', where: 'sur la berge du village', x: -12, z: 50, petits: 2,
    look: { fur: 0x4a3226, cream: 0xbfa98c, paw: 0x2b1d15, scale: 1.35 }, lisse: true,
    facts: ['Mon pelage est court et doux comme du velours.', 'Chez nous, on vit en grande famille et on discute beaucoup.', 'En Inde et au Bangladesh, des pêcheurs s’associent à des loutres comme moi pour rabattre les poissons dans leurs filets.'],
    quiz: ['Comment crois-tu que ma famille pêche ?', 'Tous ensemble, en rabattant les poissons', 'Chacune avec une petite canne', 'En attendant qu’ils sautent'] },
  mousse: { w: 'mangrove', nom: 'Moustache', esp: 'Loutre de Sumatra', latin: 'Lutra sumatrana', uicn: 'en danger', where: 'cachée sur l’îlot du sud-ouest', x: -39, z: -47,
    look: { fur: 0x54392a, cream: 0xcbb598, paw: 0x2a1c13, scale: 1.22 }, tint: 'levre', nezpoilu: true,
    facts: ['Regarde mon nez : il est couvert de poils. Et ma lèvre du dessus est toute blanche.', 'Je suis l’une des loutres les plus rares et les plus discrètes.', 'En 1998, on a annoncé que mon espèce avait disparu. Puis des appareils photo cachés dans la forêt nous ont retrouvées !'],
    quiz: ['En 1998, qu’est-ce qu’on croyait ?', 'Que mon espèce avait disparu', 'Que j’étais un poisson', 'Que je savais voler'] },
  nuage: { w: 'mangrove', nom: 'Mbali', esp: 'Loutre du Congo', latin: 'Aonyx congicus', uicn: 'quasi menacée', where: 'près des vasières de Kiko', x: -46, z: 5,
    look: { fur: 0x473126, cream: 0xf4eee2, paw: 0x2c1f17, scale: 1.48 }, tint: 'congo',
    facts: ['Je viens d’Afrique centrale. J’ai la tête et le cou tout clairs.', 'Contrairement à toi, je passe beaucoup de temps sur la terre ferme, dans les marais et les forêts.', 'Les scientifiques me connaissent très mal : je suis la loutre d’Afrique la moins étudiée.'],
    quiz: ['Dans les marais, où vais-je chercher mon dîner ?', 'En fouillant la vase des berges', 'Dans les nids des oiseaux', 'Au marché'] },

  tupi: { w: 'ciel', nom: 'Tupi', esp: 'Loutre géante', latin: 'Pteronura brasiliensis', uicn: 'en danger', where: 'sur l’île du moulin', x: 55, z: -11,
    look: { fur: 0x5b3a28, cream: 0xf1e3c6, paw: 0x2f1f15, scale: 1.85 }, tint: 'bavette', plate: true,
    facts: ['Je suis la plus grande des loutres : de la truffe à la queue, je peux dépasser un grand humain !', 'Je vis en Amérique du Sud, en famille bruyante : on joue, on pêche et on dort ensemble.', 'Chacune de nous a une tache claire sur la gorge, différente de toutes les autres.'],
    quiz: ['Comment les savants nous reconnaissent-ils une par une ?', 'À la tache sur notre gorge', 'À la couleur de nos yeux', 'À notre prénom brodé'] },
  longue: { w: 'ciel', nom: 'Rio', esp: 'Loutre à longue queue', latin: 'Lontra longicaudis', uicn: 'quasi menacée', where: 'sur la première île', x: 12, z: 3,
    look: { fur: 0x7a5236, cream: 0xe9d3ae, paw: 0x40291a, scale: 1.38 }, queue: true,
    facts: ['On me trouve du Mexique jusqu’en Argentine.', 'Je vis au bord de la mer comme dans les montagnes, jusqu’à près de 3 900 mètres !', 'Mon nom savant, longicaudis, parle d’une partie de mon corps.'],
    quiz: ['À ton avis, que veut dire « longicaudis » ?', 'Longue queue', 'Long museau', 'Longue sieste'] },
  nahuel: { w: 'ciel', nom: 'Nahuel', esp: 'Loutre du Chili (huillín)', latin: 'Lontra provocax', uicn: 'en danger', where: 'sur le petit îlot de l’ouest', x: -37, z: -86,
    look: { fur: 0x4d3628, cream: 0xbca488, paw: 0x271b12, scale: 1.26 },
    facts: ['Je vis au Chili et en Argentine, là où les rives sont pleines de végétation.', 'Je suis très timide : j’évite les villages de pêcheurs.', 'Des saumons venus d’ailleurs ont été relâchés chez moi. Ils prennent la place des petits poissons d’ici.'],
    quiz: ['De quoi ai-je surtout besoin au bord de l’eau ?', 'D’une végétation bien épaisse', 'D’un parasol', 'D’un grand port animé'] },
  chungo: { w: 'ciel', nom: 'Chungo', esp: 'Loutre marine (chungungo)', latin: 'Lontra felina', uicn: 'en danger', where: 'sur le petit îlot de l’est', x: 47, z: -77,
    look: { fur: 0x46332a, cream: 0x8e7660, paw: 0x251a14, scale: 1.18 },
    facts: ['Je vis sur les côtes rocheuses du Pérou et du Chili, avec les grandes vagues.', 'Je fais mon terrier dans des grottes au ras de l’eau, et je ne m’éloigne presque jamais de la mer.', 'Je suis la plus petite loutre du continent américain. En espagnol, on m’appelle « gato marino ».'],
    quiz: ['Que veut dire « gato marino » ?', 'Chat de mer', 'Gâteau marin', 'Gardien du phare'] },
  zuri: { w: 'ciel', nom: 'Zuri', esp: 'Loutre à cou tacheté', latin: 'Hydrictis maculicollis', uicn: 'quasi menacée', where: 'sur les prés, à l’ouest', x: -47, z: -20,
    look: { fur: 0x46291c, cream: 0xf0dfc2, paw: 0x2a1a10, scale: 1.2 }, tint: 'taches',
    facts: ['Je vis en Afrique. J’ai des taches claires sur le cou, comme un collier.', 'Je suis une grande joueuse, et une vraie nageuse aux pattes palmées.', 'Chez nous, les petits peuvent rester avec leur maman jusqu’à deux ans.'],
    quiz: ['Je pêche dans l’eau claire. Comment je repère les poissons ?', 'Avec mes yeux', 'Avec une lampe de poche', 'En les appelant'] },
  kofi: { w: 'ciel', nom: 'Kofi', esp: 'Loutre à joues blanches', latin: 'Aonyx capensis', uicn: 'quasi menacée', where: 'au sommet, tout au bout', x: 8, z: -126,
    look: { fur: 0x54382a, cream: 0xf6f0e4, paw: 0x2d1f16, scale: 1.55 }, tint: 'joues',
    facts: ['Je vis en Afrique, dans les rivières et même au bord de la mer, tant qu’il y a de l’eau douce pas loin.', 'J’ai de grosses dents plates pour broyer les crabes.', 'Dans l’eau trouble, on n’y voit rien. J’ai d’autres moyens !'],
    quiz: ['Dans l’eau trouble, comment je trouve mon repas ?', 'En tâtant avec mes pattes et mes moustaches', 'Avec des lunettes', 'En demandant mon chemin'] }
};
const TOI = { nom: 'Toi !', esp: 'Loutre cendrée, à petites griffes', latin: 'Aonyx cinereus', uicn: 'vulnérable', facts: ['La plus petite de toutes les loutres : quelques kilos seulement.', 'Tes griffes minuscules te font des pattes très adroites, parfaites pour attraper crabes et escargots.', 'Tu vis en famille joueuse. En mangeant les crabes des rizières, ta famille rend service aux cultivateurs.'] };
const SAVAIS = {
  neige: ['La loutre de rivière d’Amérique du Nord laisse de longues traces de glissade dans la neige.', 'La loutre de mer passe beaucoup de temps à se toiletter : une fourrure propre tient chaud.', 'La loutre d’Europe marque son territoire avec ses épreintes.'],
  mangrove: ['Les loutres à pelage lisse chassent souvent en famille.', 'La loutre de Sumatra a été retrouvée grâce à des appareils photo cachés.', 'La loutre cendrée cherche les crabes avec ses pattes, très sensibles.'],
  ciel: ['La loutre géante a la queue aplatie, comme une rame.', 'La loutre à longue queue est active de jour comme de nuit.', 'Il existe plus d’une douzaine d’espèces de loutres dans le monde.']
};

/* ---------- le carnet ---------- */
const carnet = () => mondesRead().carnet || {};
function stamp(id) { const m = mondesRead(); m.carnet = { ...m.carnet, [id]: 1 }; localStorage.setItem('loutres-mondes', JSON.stringify(m)); }
const carnetCount = () => 1 + Object.keys(COUSINES).filter(k => carnet()[k]).length;
const CARNET_N = 1 + Object.keys(COUSINES).length;

/* ---------- les loutres dans le monde ---------- */
/* retouche des couleurs du pelage selon l'espèce (positions du modèle au repos) */
function paintCousin(o, kind) {
  const meshes = o.rig.children.filter(m => m.isSkinnedMesh), old = meshes[0].geometry;
  const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(old.attributes)) g.setAttribute(n, a); g.setIndex(old.index);
  const C = Float32Array.from(old.attributes.color.array); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const P = old.attributes.position, c = new THREE.Color(), t = new THREE.Color();
  const rules = {
    mer: (x, y, z) => [smooth(.55, .8, z) * smooth(.55, .7, y) * .85, 0xd8c4a0],
    congo: (x, y, z) => [smooth(.45, .7, z) * smooth(.5, .66, y) * (z > 1.04 && y > .77 ? .2 : .92), 0xf2ece0],
    joues: (x, y, z) => [smooth(.55, .8, z) * (1 - smooth(.74, .8, y)) * smooth(.3, .45, y), 0xfbf6ea],
    levre: (x, y, z) => [smooth(1.02, 1.1, z) * (1 - smooth(.74, .77, y)), 0xffffff],
    bavette: (x, y, z) => [smooth(.42, .6, z) * (1 - smooth(.66, .74, y)) * smooth(.28, .4, y) * (noise(x * 11 + 3, y * 9 + z * 6) > .38 ? 1 : .15), 0xf8edd0],
    taches: (x, y, z) => [smooth(.45, .6, z) * (1 - smooth(.68, .76, y)) * smooth(.28, .4, y) * (noise(x * 22 + 7, y * 22 + z * 18) > .56 ? 1 : 0), 0xf7ecd6]
  };
  for (let i = 0; i < P.count; i++) {
    const [k, hex] = rules[kind](P.getX(i), P.getY(i), P.getZ(i)); if (k <= 0) continue;
    c.setRGB(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]).lerp(t.set(hex), k); C.set([c.r, c.g, c.b], i * 3);
  }
  for (const m of meshes) m.geometry = g;
}
function makeCousine(d) {
  const o = new Otter(d.look);
  if (d.tint) paintCousin(o, d.tint);
  if (d.lisse) o.setFur(.15);
  if (d.queue) o.bones.tail2.scale.z = 1.45;
  if (d.plate) o.bones.tail2.scale.set(1.7, .7, 1.05);
  if (d.nezpoilu) {
    const n = o.mouth.position, P = [];
    for (let i = 0; i < 26; i++) { const a = -1.4 + (i % 13) * .233, h = .02 + (i / 13 | 0) * .022; P.push(limb(n.x + Math.sin(a) * .055, n.y + .09 + h, n.z + .035, n.x + Math.sin(a) * .095, n.y + .105 + h * 1.6, n.z + .05, .006, .002, 0x3a281c, 4)); }
    const m = new THREE.Mesh(merge(P), otterMat); m.layers.set(1); o.head.add(m);
  }
  return o;
}
function addCousines() {
  for (const [id, d] of Object.entries(COUSINES)) {
    if (d.w !== W.id) continue;
    const n = addNpc('c_' + id, { cousine: id, name: d.nom, role: d.esp, make: () => makeCousine(d), x: d.x, z: d.z, y: d.state?.swim ? -.07 : undefined, r: d.r, yaw: d.yaw, fixed: d.fixed, state: d.state, pitch: 1.25 - d.look.scale * .25, top: d.top ?? 1.5 * d.look.scale,
      svg: faceSvg('#d3ecf6', `<circle cx="14" cy="17" r="6" fill="#${d.look.fur.toString(16).padStart(6, '0')}"/><circle cx="46" cy="17" r="6" fill="#${d.look.fur.toString(16).padStart(6, '0')}"/><ellipse cx="30" cy="33" rx="22" ry="20" fill="#${d.look.fur.toString(16).padStart(6, '0')}"/><ellipse cx="30" cy="42" rx="16" ry="11" fill="#${d.look.cream.toString(16).padStart(6, '0')}"/><circle cx="22" cy="29" r="3.4" fill="#17110c"/><circle cx="38" cy="29" r="3.4" fill="#17110c"/><ellipse cx="30" cy="37" rx="5.5" ry="3.6" fill="#241812"/><path d="M25 44q5 4 10 0" stroke="#3a281c" stroke-width="1.8" fill="none"/>`),
      hello: ['Oh ! Une cousine !'] });
    if (!d.state) addCollider(n.pos.x, n.pos.z, .4 * d.look.scale);
    /* des petits autour (ou sur le ventre) */
    for (let i = 0; i < (d.petits || 0); i++) {
      const k = new Otter({ ...d.look, scale: d.look.scale * .45 }), x = d.x + (i ? -1.9 : 1.9), z = d.z + 1.1 + i * .5; k.group.position.set(x, floorY(x, z), z); k.group.rotation.y = i ? .8 : -.9; scene.add(k.group);
      movers.push(dt => { k.group.visible = Math.hypot(player.pos.x - x, player.pos.z - z) < 70; if (k.group.visible) k.pose(dt, { upright: true }); });
    }
    if (id === 'galet') {
      const k = new Otter({ ...d.look, cream: 0x8a7258, scale: .55 }); scene.add(k.group);
      movers.push((dt, time) => { k.group.visible = n.o.group.visible; if (!k.group.visible) return; const a = n.yaw; k.group.position.set(n.pos.x - Math.sin(a) * .35, .62 + Math.sin(time * 1.6) * .03, n.pos.z - Math.cos(a) * .35); k.group.rotation.y = a + 1.3; k.pose(dt, { curl: true }); });
    }
  }
}
function cousineTalk(n) {
  const id = n.cousine, d = COUSINES[id];
  const quiz = (text) => {
    const [q, ...a] = d.quiz, answers = a.map((t, i) => [t, i === 0]).sort(() => Math.random() - .5);
    say(text || q, answers.map(([t, ok]) => [t, () => {
      if (!ok) return quiz('Hmm, pas tout à fait… ' + q);
      stamp(id); SFX.win(); toast(`📖 Carnet des loutres : ${carnetCount()}/${CARNET_N}`); refreshCarnet();
      say(carnetCount() >= CARNET_N ? 'Bravo ! Et tu as rencontré TOUTES les loutres du monde. Ton carnet est complet !' : 'Bravo, c’est ça ! Je me colle dans ton carnet.', [['📖 Voir le carnet', () => { closeDialog(); openCarnet(); }], ['À bientôt', closeDialog, 1]]);
    }]));
  };
  if (!carnet()[id]) lines([`Oh ! Une cousine ! Moi, c’est ${d.nom}, une ${d.esp.toLowerCase()}.`, d.facts[0], d.facts[1], d.facts[2]], [['❓ La devinette', () => quiz(), 1], ['Plus tard', closeDialog]]);
  else say(pick(['Re-bonjour, cousine !', 'Tu te souviens de moi ?', 'Contente de te revoir !']), [['Raconte-moi encore', () => lines(d.facts, [['Merci !', closeDialog, 1]])], ['📖 Carnet', () => { closeDialog(); openCarnet(); }], ['À bientôt', closeDialog, 1]]);
}

/* ---------- le carnet à l'écran ---------- */
function goSee(d) {
  closePanel();
  fadeThen(() => {
    const dx = W.start.x - d.x, dz = W.start.z - d.z, l = Math.hypot(dx, dz) || 1;
    let x = d.x, z = d.z;
    /* un point de terre ferme juste à côté d'elle */
    for (const [k, a] of [4, 5, 3, 6].flatMap(k => [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, 3.14].map(a => [k, a]))) { const g = Math.atan2(dx, dz) + a, px = d.x + Math.sin(g) * k, pz = d.z + Math.cos(g) * k; if (groundAt(px, pz) > -.2) { x = px; z = pz; break; } }
    Object.assign(player, { speed: 0, vy: 0, fly: null, slideT: 0, mode: 'land' }); player.pos.set(x, floorY(x, z), z); player.yaw = Math.atan2(d.x - x, d.z - z); player.otter.group.rotation.y = player.yaw;
    cam.yaw = player.yaw + Math.PI + .5; cam.pitch = .28; comps.forEach(resetComp); camTarget.copy(player.pos); updateCamera(.016, 0, true);
  });
}
function openCarnet() {
  openPanel(b => {
    el('h2', `📖 Carnet des loutres · ${carnetCount()}/${CARNET_N}`, '', b);
    const got = carnet(), names = { neige: 'Pays des Neiges', mangrove: 'Mangrove', ciel: 'Îles du Ciel' };
    const card = (d, known) => {
      el('h3', `🦦 ${d.esp}`, '', b); el('p', `${d.nom} · ${d.latin} · ${d.uicn === 'pas menacée' ? 'pas menacée' : 'espèce ' + d.uicn} (liste rouge UICN)`, 'jline', b);
      if (known) for (const f of d.facts) el('p', '• ' + f, 'jline', b);
    };
    card(TOI, true);
    for (const w of [W.id, ...Object.keys(names).filter(k => k !== W.id)]) {
      el('h2', names[w], '', b).style.marginTop = '18px';
      for (const [id, d] of Object.entries(COUSINES)) {
        if (d.w !== w) continue;
        if (got[id]) card(d, true);
        else {
          el('h3', '❔ Une cousine inconnue', '', b); el('p', w === W.id ? 'Elle est ' + d.where + '.' : 'À rencontrer : ' + names[w] + '.', 'jline', b);
          if (w === W.id) el('button', '🧭 Aller la voir', 'pill', b).onclick = () => goSee(d);
        }
      }
    }
    el('button', 'Fermer', 'pill', b).onclick = closePanel;
  });
}
function refreshCarnet() { const b = $('bCarnet'); if (b) b.lastElementChild.textContent = `${carnetCount()}/${CARNET_N}`; }
function carnetButton() {
  const b = document.createElement('button'); b.className = 'rb'; b.id = 'bCarnet'; b.type = 'button'; b.innerHTML = '📖<span></span>';
  $('bBag').after(b); b.onclick = openCarnet; refreshCarnet();
}
