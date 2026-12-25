/* ===== Guide de départ, cartons de chapitre et journal ===== */
const TUTO_KEY = 'loutres-tuto';
const tutoSeen = () => { try { return !!localStorage.getItem(TUTO_KEY); } catch (e) { return false; } };
/* t : titre, x : texte (tactile), k : texte clavier, at : éléments mis en lumière */
const TUTO = [
  { ic: '🦦', t: 'Bienvenue dans la vallée', x: 'Tu es un petit loutron. Aty et Ui sont partis chercher le Saumon d’Or, le meilleur saumon du monde… et ne sont pas revenus.' },
  { ic: '🎯', t: 'Ton but', x: '1. Réussis les missions du clan pour grandir.\n2. Traverse la brume et retrouve Aty et Ui.\n3. Partagez le Saumon d’Or à trois.\nEt méfie-toi de Kotaro, le chapardeur !' },
  { at: ['quest'], t: 'Ta mission', x: 'Ce qu’il faut faire, et à combien de pas. Les loutres avec un « ! » ont une mission pour toi.' },
  { at: ['mm'], t: 'La carte', x: 'Le point orange est ton objectif. Touche la carte pour l’agrandir.' },
  { at: ['status'], t: 'Tes jauges', x: 'Ventre : mange une prise depuis la besace.\nÉnergie : jongle, fais la planche ou dors au terrier.\nSouffle : remonte avant qu’il soit vide.' },
  { at: ['joy'], t: 'Bouger', x: 'Pose le pouce à gauche et glisse. Pousse à fond pour sprinter.', k: 'ZQSD ou les flèches pour marcher et nager. Maj pour sprinter.' },
  { look: true, t: 'Regarder', x: 'Glisse ailleurs sur l’écran pour tourner la caméra. Pince avec deux doigts pour zoomer.', k: 'Glisse la souris pour tourner la caméra, molette pour zoomer.' },
  { at: ['bAct'], t: 'Action', x: 'Parler, ramasser, bondir sur un poisson. S’il esquive, poursuis-le : quand le repère devient vert, il est fatigué.', k: 'Touche E : parler, ramasser, bondir sur un poisson. Quand le repère devient vert, il est fatigué.' },
  { at: ['bDown', 'bUp', 'bBag', 'bRest', 'bSlide'], t: 'Les autres boutons', x: 'Maintiens Plonger pour descendre, Sauter pour remonter ou bondir. La besace garde tes prises. Le galet te repose. Glisser te lance sur le ventre (recharge : 5 s).', k: 'C pour plonger, Espace pour sauter et remonter, B pour la besace, F pour jongler. G pour glisser sur le ventre.' },
  { at: ['menuBtn'], t: 'Menu', x: 'Pause, son, journal de l’aventure… et ce guide, si tu veux le revoir.' }
];
let tutoI = -1;
function openTuto() {
  closePanel(); if (UI.talkingTo) closeDialog();
  UI.open = true; input.clear(); player.speed = 0; $('help').classList.add('hidden'); $('prompt').classList.add('hidden'); promptText = '';
  $('tuto').classList.remove('hidden'); tutoI = -1; tutoNext();
}
function tutoNext() {
  if (++tutoI >= TUTO.length) return endTuto();
  const s = TUTO[tutoI], last = tutoI === TUTO.length - 1;
  $('tutoIc').textContent = s.ic || ''; $('tutoTitle').textContent = s.t; const text = (!MOBILE && s.k) || s.x; $('tutoText').textContent = text; $('tutoText').classList.toggle('list', text.includes('\n'));
  $('tutoStep').textContent = (tutoI + 1) + ' / ' + TUTO.length;
  $('tutoNext').textContent = last ? 'C’est parti !' : 'Suivant'; $('tutoSkip').hidden = last;
  SFX.ui(); tutoPlace();
}
/* la lumière se pose sur l'élément, la carte se range à côté sans le cacher */
function tutoPlace() {
  if (tutoI < 0 || tutoI >= TUTO.length) return;
  const s = TUTO[tutoI], W = innerWidth, H = innerHeight, hole = $('tutoHole'), card = $('tutoCard'), M = 12;
  let r = null;
  if (s.look && MOBILE) r = { left: W * .5, top: H * .3, right: W * .94, bottom: H * .55 };
  else for (const id of s.at || []) {
    const b = $(id).getBoundingClientRect(); if (!b.width) continue;
    r = r ? { left: Math.min(r.left, b.left), top: Math.min(r.top, b.top), right: Math.max(r.right, b.right), bottom: Math.max(r.bottom, b.bottom) } : { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
  }
  $('tuto').classList.toggle('full', !r); hole.classList.toggle('swipe', !!s.look && MOBILE);
  if (r) Object.assign(hole.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.right - r.left + 12 + 'px', height: r.bottom - r.top + 12 + 'px' });
  const w = card.offsetWidth, h = card.offsetHeight, cx = v => clamp(v, M, W - w - M), cy = v => clamp(v, M, H - h - M);
  let x = (W - w) / 2, y = (H - h) / 2;
  if (r) {
    const mx = (r.left + r.right) / 2 - w / 2, my = (r.top + r.bottom) / 2 - h / 2;
    if (r.bottom + 18 + h <= H - M) { x = mx; y = r.bottom + 18; }
    else if (r.top - 18 - h >= M) { x = mx; y = r.top - 18 - h; }
    else if (r.right + 18 + w <= W - M) { x = r.right + 18; y = my; }
    else { x = r.left - 18 - w; y = my; }
  }
  card.style.left = cx(x) + 'px'; card.style.top = cy(y) + 'px';
}
function endTuto() {
  if (tutoI < 0) return; tutoI = -1; $('tuto').classList.add('hidden'); UI.open = false;
  try { localStorage.setItem(TUTO_KEY, '1'); } catch (e) { }
  refreshQuest(); SFX.squeak(1.2);
  if (G.qi === 0 && !G.active) { toast('🦦 Va voir Pip (le « ! » jaune).'); G.chapter = 0; }
}
$('tutoNext').onclick = tutoNext; $('tutoSkip').onclick = endTuto;
addEventListener('resize', () => tutoPlace());

/* cartons de chapitre : ils attendent que l'écran soit libre */
const CHAPTERS = [[0, 'Chapitre 1', 'Les premières pattes'], [6, 'Chapitre 2', 'L’appel de la mer'], [12, 'Chapitre 3', 'La rivière magique'], [15, 'Dernier chapitre', 'Le festin à trois']];
function updateChapter() {
  if (G.chapter === undefined || G.chapter === null || UI.open || G.cine || Den.active) return;
  const c = CHAPTERS.find(c => c[0] === G.chapter); G.chapter = null; if (!c) return;
  const box = $('chapter'); $('chapterN').textContent = c[1]; $('chapterT').textContent = c[2];
  box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
}

/* le journal : où l'on en est, les indices et les records de pêche */
const CLUES = [[1, 'Azur a vu Aty et Ui filer vers le nord-est.'], [5, 'Le galet de Mamie Nila clignote vers le nord-est, près de la rivière magique.'], [10, 'Oru : la brume s’ouvre à qui apporte trois fleurs de lotus.']];
function openJournal() {
  openPanel(b => {
    el('h2', '📜 Journal', '', b);
    CHAPTERS.forEach(([from, n, title], ci) => {
      const to = ci + 1 < CHAPTERS.length ? CHAPTERS[ci + 1][0] : QUESTS.length;
      el('h3', n + ' · ' + (G.qi >= from ? title : '???'), '', b);
      if (G.qi < from) return;
      for (let i = from; i < to; i++) el('p', (i < G.qi ? '✅ ' : i === G.qi ? '▶️ ' : '▫️ ') + (i <= G.qi ? QUESTS[i].t : '…'), 'jline' + (i === G.qi ? ' now' : ''), b);
    });
    const clues = CLUES.filter(c => G.qi > c[0]);
    if (clues.length) { el('h3', '🔎 Indices sur Aty et Ui', '', b); for (const c of clues) el('p', c[1], 'jline', b); }
    const best = Object.entries(G.best);
    if (best.length) { el('h3', '🏆 Records de pêche', '', b); for (const [k, v] of best) el('p', ITEMS[k].ic + ' ' + ITEMS[k].n + ' : ' + v + ' cm', 'jline', b); }
    el('button', 'Fermer', 'pill', b).onclick = closePanel;
  });
}
