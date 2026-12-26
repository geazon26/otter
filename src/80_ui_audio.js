/* ===== Sons (entièrement synthétisés) ===== */
const SFX = (() => {
  let ac, master, riverG, seaG, underF, muted = false, nextNote = 0, nextBird = 0, step = 0;
  function noiseBuf() { const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .86 + (Math.random() * 2 - 1) * .14; d[i] = l * 2.6; } return b; }
  function loop(type, f, q) { const s = ac.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(master); s.start(); return g; }
  function tone(f, dur, { type = 'sine', vol = .1, at = 0, slide = 0, attack = .008 } = {}) {
    if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05);
  }
  function burst(dur, f, vol) { if (!ac) return; const s = ac.createBufferSource(); s.buffer = noiseBuf(); const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = .7; const g = ac.createGain(), t = ac.currentTime; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(fl).connect(g).connect(master); s.start(t, Math.random(), dur); }
  const PENTA = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3], CHORDS = [[130.8, 196], [110, 164.8], [87.3, 130.8], [98, 146.8]];
  return {
    start() {
      if (ac) { ac.resume(); return; }
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      underF = ac.createBiquadFilter(); underF.type = 'lowpass'; underF.frequency.value = 16000; master = ac.createGain(); master.gain.value = muted ? 0 : .8; master.connect(underF).connect(ac.destination);
      riverG = loop('bandpass', 750, .5); seaG = loop('lowpass', 520, .3);
    },
    pause(v) { if (ac) v ? ac.suspend() : ac.resume(); },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : .8; return muted; },
    get muted() { return muted; },
    update(t, waterNear, seaNear, under, night) {
      if (!ac) return;
      riverG.gain.value = .02 + waterNear * .09; seaG.gain.value = seaNear * (.16 + .13 * Math.sin(t * .8));
      underF.frequency.value = damp(underF.frequency.value, under ? 650 : 16000, .12, 1);
      if (t > nextBird) {
        nextBird = t + (night > .5 ? .5 : 1.5) + Math.random() * 3.5;
        if (night > .5) for (let i = 0; i < 4; i++) tone(4200 + Math.random() * 200, .04, { vol: .012, at: i * .07 });
        else { const f = 1900 + Math.random() * 1700; for (let i = 0; i < 1 + (Math.random() * 4 | 0); i++) tone(f * (1 + Math.random() * .25), .11, { vol: .022, at: i * .14, slide: (Math.random() - .4) * 900 }); }
      }
      if (t > nextNote) {
        nextNote = t + .42; step++;
        if (step % 16 === 0) for (const f of CHORDS[(step / 16 | 0) % 4]) tone(f, 6, { vol: .035, attack: 1.2, type: 'triangle' });
        if (step % 32 < 22 && Math.random() < (night > .5 ? .18 : .38)) { const f = PENTA[Math.random() * PENTA.length | 0]; tone(f, 1.3, { vol: .045 }); tone(f * 4, .25, { vol: .006 }); }
      }
    },
    squeak(pitch = 1) { for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) tone((900 + Math.random() * 500) * pitch, .13, { type: 'triangle', vol: .08, at: i * .12, slide: 420 }); },
    slide() { burst(1.1, 2400, .2); burst(.7, 700, .14); },
    splash() { burst(.55, 1300, .35); burst(.3, 2800, .15); },
    paddle() { burst(.18, 900, .07); },
    step() { burst(.07, 320, .09); },
    chirp() { for (let i = 0; i < 3; i++) tone(3100 + Math.random() * 500, .09, { vol: .06, at: i * .085, slide: 700 }); },
    note(f) { tone(f, .5, { type: 'triangle', vol: .13 }); tone(f * 2, .35, { vol: .05, at: .02 }); },
    bubble() { tone(300 + Math.random() * 300, .09, { vol: .05, slide: 500 }); },
    catch() { tone(523, .12, { vol: .14, type: 'triangle' }); tone(784, .2, { vol: .14, type: 'triangle', at: .09 }); },
    coin(i) { tone(PENTA[i % 8] * 2, .3, { vol: .12 }); tone(PENTA[i % 8] * 3, .2, { vol: .05, at: .05 }); },
    quest() { [392, 523, 659].forEach((f, i) => tone(f, .35, { vol: .1, at: i * .12, type: 'triangle' })); },
    win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .5, { vol: .11, at: i * .1, type: 'triangle' })); },
    bad() { tone(240, .35, { type: 'triangle', vol: .1, slide: -110 }); },
    eat() { for (let i = 0; i < 3; i++) burst(.07, 1800 - i * 300, .2 - i * .04); },
    peep() { for (let i = 0; i < 3; i++) tone(1750 + Math.random() * 500, .08, { type: 'triangle', vol: .045, at: i * .11, slide: 380 }); },
    meow() { tone(620, .14, { type: 'triangle', vol: .09, slide: 260 }); tone(860, .34, { type: 'triangle', vol: .08, at: .12, slide: -330, attack: .03 }); },
    chew() { burst(.045, 1300 + Math.random() * 900, .09); },
    pop() { burst(.4, 700, .12); },
    ui() { tone(660, .07, { vol: .07 }); },
    crackle() { burst(.015 + Math.random() * .03, 1500 + Math.random() * 3500, .05 + Math.random() * .12); },
    door() { tone(180, .25, { type: 'triangle', vol: .12, slide: -60 }); burst(.2, 500, .1); }
  };
})();

/* ===== Interface ===== */
const UI = { talkingTo: null, typing: false, open: false };
function toast(msg) { const d = document.createElement('div'); d.className = 'toast card'; d.textContent = msg; const box = $('toasts'); box.appendChild(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), 3800); }
function refreshQuest() {
  const q = curQuest(), box = $('quest'), n = NPCS[G.active ? turnInNpc() : q.g];
  let title, how;
  if (!G.active) { title = 'Va voir ' + n.name; how = 'Une mission t’attend (le point jaune sur la carte).'; }
  else if (questReady()) { title = '✅ ' + q.t; how = q.picnic ? 'Va déguster ta pêche avec Azur, sur la berge.' : 'Retourne voir ' + n.name + '.'; }
  else {
    title = q.t; how = q.how;
    if (q.need) how = Object.entries(q.need).map(([k, v]) => `${ITEMS[k].ic} ${ITEMS[k].n} ${Math.min(v, G.bag[k] || 0)}/${v}`).join(' · ');
    if (q.type === 'rings' && G.race) how = `Anneaux ${G.race.i}/10` + (G.race.started ? ` · ⏳ ${Math.ceil(G.race.time)} s` : ' · rejoins le premier');
  }
  if (azurNeeded()) how += '\n' + (G.azur ? 'Rejoins Azur dans l’eau, puis touche « Pêcher à deux ».' : 'Va d’abord voir Azur, à la rivière.');
  if (G.active && q.type === 'find') how += ' ' + ['aty', 'ui'].filter(i => G.found[i]).length + '/2';
  if (G.active && q.type === 'gold') how = q.how;
  if (K.state === 'flee') { title = '😼 Kotaro t’a chipé quelque chose'; how = `Rattrape-le pour récupérer : ${ITEMS[K.item].ic} ${ITEMS[K.item].n}.`; }
  box.innerHTML = '<div class="thread"></div><h3></h3><div class="how"></div><div class="dist"></div>';
  box.children[0].textContent = threadText(); box.children[1].textContent = title; box.children[2].textContent = how;
  const bag = Object.entries(G.bag).filter(e => e[1] > 0);
  $('bagSum').textContent = bag.length ? bag.map(([k, v]) => ITEMS[k].ic + v).join(' ') : 'Besace vide';
}
function face(n) {
  const L = n.look, hex = v => '#' + v.toString(16).padStart(6, '0'), fur = hex(L.fur);
  if (L.species === 'cat') return `<circle cx="30" cy="30" r="30" fill="#bfe3dc"/><path d="M9 28L11 6l15 12zM51 28L49 6 34 18z" fill="${fur}"/><path d="M13 20l1-9 8 8zM47 20l-1-9-8 8z" fill="#d98d86"/><ellipse cx="30" cy="34" rx="22" ry="19" fill="${fur}"/><path d="M30 24q3 10 11 17 1 11-11 11t-11-11q8-7 11-17z" fill="#f6f1e6"/><ellipse cx="20" cy="31" rx="4.6" ry="5" fill="${hex(L.iris)}"/><ellipse cx="40" cy="31" rx="4.6" ry="5" fill="${hex(L.iris)}"/><ellipse cx="20" cy="31" rx="1.5" ry="4.2" fill="#080503"/><ellipse cx="40" cy="31" rx="1.5" ry="4.2" fill="#080503"/><circle cx="21.5" cy="29" r="1.2" fill="#fff"/><circle cx="41.5" cy="29" r="1.2" fill="#fff"/><path d="M27 39h6l-3 4z" fill="#d9808a"/><path d="M30 43q-2 4-6 2M30 43q2 4 6 2" stroke="#4a2a28" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M19 42L3 39M19 45L5 49M41 42l16-3M41 45l14 4" stroke="#fff" stroke-width=".8"/><path d="M30 55l-11-5v10zM30 55l11-5v10z" fill="${hex(L.bowtie)}"/><circle cx="30" cy="55" r="3" fill="${hex(L.bowtie)}"/>`;
  if (L.species === 'beaver') return `<circle cx="30" cy="30" r="30" fill="#bfe3dc"/><circle cx="13" cy="19" r="6" fill="${fur}"/><circle cx="47" cy="19" r="6" fill="${fur}"/><ellipse cx="30" cy="31" rx="22" ry="20" fill="${fur}"/><ellipse cx="30" cy="41" rx="15" ry="10" fill="${hex(L.cream)}"/><ellipse cx="30" cy="35" rx="6" ry="4" fill="#2b2220"/><circle cx="20" cy="27" r="3.6" fill="#140d0a"/><circle cx="40" cy="27" r="3.6" fill="#140d0a"/><circle cx="21.2" cy="25.8" r="1.2" fill="#fff"/><circle cx="41.2" cy="25.8" r="1.2" fill="#fff"/><path d="M25 44h10v9H25z" fill="#ffe6a8"/><path d="M30 44v9" stroke="#b98f50" stroke-width="1"/><path d="M14 52q16 9 32 0l-3 7q-13 6-26 0z" fill="${hex(L.scarf)}"/>`;
  let s = `<circle cx="30" cy="30" r="30" fill="#bfe3dc"/><circle cx="12" cy="22" r="7" fill="${fur}"/><circle cx="48" cy="22" r="7" fill="${fur}"/><ellipse cx="30" cy="33" rx="23" ry="21" fill="${fur}"/><ellipse cx="30" cy="43" rx="17" ry="12" fill="#e4d8c0"/><ellipse cx="30" cy="37" rx="6" ry="4" fill="#2b2220"/><circle cx="20" cy="29" r="4" fill="#140d0a"/><circle cx="40" cy="29" r="4" fill="#140d0a"/><circle cx="21" cy="27.5" r="1.3" fill="#fff"/><circle cx="41" cy="27.5" r="1.3" fill="#fff"/><path d="M24 44q6 5 12 0" stroke="#4a2a28" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M17 40L4 38M17 44L5 46M43 40l13-2M43 44l12 2" stroke="#fff" stroke-width=".8"/>`;
  if (L.scarf) s += `<path d="M13 50q17 11 34 0l-3 9q-14 6-28 0z" fill="${hex(L.scarf)}"/>`;
  if (L.crown) for (let i = 0; i < 5; i++) s += `<circle cx="${15 + i * 7.5}" cy="${15 - Math.sin(i / 4 * Math.PI) * 5}" r="4.2" fill="${i % 2 ? '#fff' : hex(L.crown)}"/>`;
  if (L.hat) s += `<path d="M8 17Q30 -5 52 17Q30 9 8 17z" fill="${hex(L.hat)}"/>`;
  return s;
}
let typer = 0, typing = '';
function say(text, choices) {
  clearInterval(typer); const el = $('dlgText'); el.textContent = ''; let i = 0; UI.typing = true; typing = text;
  /* toucher le texte l'affiche en entier */
  el.onclick = () => { if (UI.typing && typing) { clearInterval(typer); UI.typing = false; el.textContent = typing; } };
  typer = setInterval(() => { i += 2; el.textContent = text.slice(0, i); el.scrollTop = 1e6; if (i >= text.length) { clearInterval(typer); UI.typing = false; } }, 22);
  setChoices(choices);
}
function setChoices(list) {
  const box = $('dlgChoices'); box.textContent = '';
  for (const c of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = c[0]; if (c[2]) b.className = 'go'; b.onclick = () => { SFX.ui(); c[1](); }; box.appendChild(b); }
}
function closeDialog() { clearInterval(typer); UI.typing = false; UI.open = false; UI.talkingTo = null; $('dlg').classList.add('hidden'); $('btns').classList.remove('hidden'); $('hud').classList.remove('talk'); restJoy(); refreshQuest(); }
function openDialog(n) {
  UI.open = true; UI.talkingTo = n; input.clear(); $('hud').classList.add('talk'); if (n.id === 'bako') SFX.meow(); else SFX.squeak(n.id === 'pip' ? 1.5 : n.id === 'oru' || n.id === 'castor' ? .7 : 1);
  { /* plan à deux, de profil */ const dx = n.pos.x - player.pos.x, dz = n.pos.z - player.pos.z; if (Math.hypot(dx, dz) > .3) { const a = Math.atan2(dx, dz); player.yaw = a; const s1 = a + Math.PI / 2, s2 = a - Math.PI / 2; /* du côté où la caméra ne finit ni dans la maison ni dans un feuillage */
    const mx = (n.pos.x + player.pos.x) / 2, mz = (n.pos.z + player.pos.z) / 2, cost = s => { let v = Math.abs(angDiff(cam.yaw, s)) * .5; for (let d = 2; d <= 11; d += 1.5) { const x = mx + Math.sin(s) * d, z = mz + Math.cos(s) * d; v += Math.max(0, 8 - Math.hypot(x - HOME.x, z - HOME.z)) + Math.max(0, heightAt(x, z) - n.pos.y - 1.5 - d * .2); for (const b of BLOCKERS) if (Math.hypot(x - b.x, z - b.z) < b.r && Math.abs(b.y - n.pos.y - 2) < b.r + 1) v += 1.5; } return v; };
    cam.yaw = cost(s1) <= cost(s2) ? s1 : s2; cam.pitch = .22; player.otter.group.rotation.y = a; } }
  $('dlg').classList.remove('hidden'); $('btns').classList.add('hidden'); $('joy').classList.add('hidden'); $('prompt').classList.add('hidden');
  $('dlgFace').innerHTML = face(n); $('dlgName').textContent = n.name; $('dlgRole').textContent = n.role;
  if (n.ask) { say(n.ask, [['Aucune idée !', closeDialog, 1]]); return; }
  if (G.hide && n.id === 'nila') { G.hide = false; G.prog = 1; const q = curQuest(); say(q.done, [['Gagné !', () => { completeQuest(); closeDialog(); }, 1]]); return; }
  if (n.comp && G.active && curQuest().type === 'find' && !G.found[n.id]) { meet(n); return; }
  dialogHome(n);
}
function dialogHome(n, text) {
  const q = curQuest(), base = [['Raconte-moi', () => say(pick(n.stories), [['Encore', () => say(pick(n.stories), [['Retour', () => dialogHome(n)]])], ['Retour', () => dialogHome(n)]])], ['💬 Discuter', () => openChat(n)], ['À bientôt', closeDialog]];
  if (G.active && q.type === 'talk' && n.id === q.to) { say('Un gros iik de la part de Pip ? Attends que je devine… il veut des moules ! Rends-lui son iik. Et reste, j’ai justement du travail pour toi.', [['Avec plaisir', () => { completeQuest(); dialogHome(n); }, 1]]); return; }
  if (G.active && !q.picnic && n.id === q.g && questReady()) { say(q.type === 'hide' ? 'Trouvé !' : 'Alors, tu as réussi ? Fais voir… Oh !', [['🎁 Voilà !', () => { completeQuest(); say(q.done, base.concat()); }, 1], ['Pas encore', closeDialog]]); return; }
  if (!G.active && n.id === q.g) {
    let i = 0; const next = () => { const last = i === q.intro.length - 1; say(q.intro[i], last ? [['J’accepte !', () => { acceptQuest(); closeDialog(); }, 1], ['Plus tard', closeDialog]] : [['Continuer', () => { i++; next(); }, 1], ...base]); };
    next(); return;
  }
  let t = text || pick(n.hello);
  if (n.comp && G.active && curQuest().auto) t = curQuest().type === 'gold' ? 'Fonce, on le rabat vers toi !' : curQuest().type === 'final' ? 'À la pierre du festin ! J’ai le ventre qui chante.' : t;
  if (G.active && n.id === q.g) t = q.type === 'hide' ? 'Cherche-moi !' : 'Et notre mission ? ' + q.how;
  const extra = [];
  if (G.active && q.type === 'rings' && n.id === 'nila') extra.push(['↻ Recommencer la course', () => { startRace(); closeDialog(); }, 1]);
  say(t, extra.concat(base));
}
/* questions toutes prêtes */
const TOPICS = { 'Comment chasser ?': 'Approche sans te presser, puis sprinte et appuie sur Action quand la proie est à portée. Les poissons fuient droit devant : coupe les virages.', 'Où trouver à manger ?': 'Gardons dans la rivière, truites en amont, carpes dans l’étang, saumons à la mer. Crabes sur les berges, moules au pied des rochers marins.', 'Comment me reposer ?': 'Fais la planche et jongle avec un galet pour reprendre des forces. La nuit, dors au terrier.' };
function openChat(n) {
  say('Demande-moi ce que tu veux savoir.', Object.keys(TOPICS).map(k => [k, () => say(TOPICS[k], [['Autre question', () => openChat(n)], ['Retour', () => dialogHome(n)]])]).concat([['Retour', () => dialogHome(n)]]));
}
/* panneaux : besace, menu, terrier, carte */
function openPanel(build) { if (UI.talkingTo) closeDialog(); UI.open = true; input.clear(); const b = $('panelBox'); b.textContent = ''; build(b); $('panel').classList.remove('hidden'); }
function closePanel() { UI.open = false; $('panel').classList.add('hidden'); refreshQuest(); }
const el = (tag, text, cls, parent) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; parent?.appendChild(e); return e; };
function openBag() {
  openPanel(b => {
    el('h2', '🎒 Ta besace', '', b); const list = Object.entries(G.bag).filter(e => e[1] > 0);
    if (!list.length) el('p', 'Elle est vide. La rivière n’attend que toi !', '', b);
    for (const [k, v] of list) {
      const r = el('div', '', 'row', b); el('span', ITEMS[k].ic, 'ic', r); const q = curQuest(), wanted = G.active && q.need?.[k]; el('span', ITEMS[k].n + ' × ' + v + (wanted ? ' · pour la mission' : ''), 'nm', r);
      if (ITEMS[k].food) el('button', 'Manger', 'pill', r).onclick = () => { if (G.bag[k] > 0) { G.bag[k]--; player.food = Math.min(100, player.food + ITEMS[k].food); player.energy = Math.min(100, player.energy + ITEMS[k].food * .5); SFX.eat(); save(); closePanel(); feed(k); } };
    }
    el('button', 'Fermer', 'pill', b).onclick = closePanel;
  });
}
function openMenu() {
  openPanel(b => {
    el('h2', '☰ Pause', '', b);
    el('p', MOBILE ? 'Joystick à gauche pour bouger (pousse à fond pour sprinter). Glisse à droite pour tourner la caméra, pince pour zoomer. Plonger et Sauter/Remonter à maintenir.' : 'ZQSD ou flèches pour bouger, Maj pour sprinter, Espace sauter/remonter, C plonger, E action, B besace, F jongler, M carte. Glisse la souris pour la caméra.', '', b);
    el('p', 'Jour ' + G.day + ' · ' + G.done + ' missions réussies · rang : ' + rankName(), '', b);
    el('button', 'Reprendre', 'pill', b).onclick = closePanel;
    el('button', '📜 Journal', 'pill', b).onclick = openJournal;
    if (G.qi >= QUESTS.length) el('button', '🧭 Les trois mondes', 'pill', b).onclick = () => openWorlds();
    el('button', '💾 Ma sauvegarde', 'pill', b).onclick = openSave;
    el('button', '❓ Revoir le guide', 'pill', b).onclick = openTuto;
    el('button', SFX.muted ? '🔇 Son coupé' : '🔊 Son activé', 'pill', b).onclick = () => { SFX.toggle(); openMenu(); };
    el('button', '✨ Graphismes : ' + ['légers', 'équilibrés', 'élevés'][Post.quality] + (qualityAuto ? ' (auto)' : ''), 'pill', b).onclick = () => { setQuality((Post.quality + 1) % 3, false); openMenu(); };
    el('button', '🏡 Retour au terrier', 'pill', b).onclick = () => { closePanel(); fadeThen(() => { stopEating(); player.pos.set(HOME.x - 9, heightAt(HOME.x - 9, HOME.z + 3), HOME.z + 3); player.vy = player.speed = 0; player.lunge = 0; player.mode = 'land'; player.lastFree = null; camTarget.copy(player.pos); updateCamera(.016, time, true); save(); }); };
    if (G.qi < 12) el('button', '⏩ Aller à la rivière magique', 'pill', b).onclick = () => openPanel(c => {
      el('h2', 'Sauter au dernier chapitre ?', '', c); el('p', 'Les missions d’avant seront considérées comme réussies.', '', c);
      el('button', 'Non, je continue', 'pill', c).onclick = closePanel;
      el('button', 'Oui, rejoindre Aty et Ui', 'pill', c).onclick = () => { closePanel(); skipToMagic(); };
    });
    el('button', 'Effacer la partie', 'pill', b).onclick = () => openPanel(c => {
      el('h2', 'Effacer la partie ?', '', c); el('p', 'Toute ta progression dans ce navigateur sera perdue.', '', c);
      el('button', 'Non, je la garde', 'pill', c).onclick = closePanel;
      el('button', 'Oui, effacer', 'pill', c).onclick = () => { G.started = false; try { localStorage.removeItem('loutres-v1'); } catch (e) { } mondesClear(); location.reload(); };
    });
  });
}
function openSave() {
  save();
  openPanel(b => {
    el('h2', '💾 Ma sauvegarde', '', b);
    el('p', STORE_OK ? 'La partie s’enregistre toute seule sur cet appareil, dans ce navigateur.' : '⚠️ Ce navigateur n’enregistre rien (navigation privée ?). Copie ce code avant de quitter.', '', b);
    el('p', 'Pour la garder en lieu sûr ou changer d’appareil, copie ce code dans tes notes. Sur l’écran d’accueil, « J’ai un code » reprend la partie.', '', b);
    const t = el('textarea', '', 'code', b); t.readOnly = true; t.rows = 4; t.value = saveCode();
    el('button', '📋 Copier le code', 'pill', b).onclick = async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(t.value); ok = true; } catch (e) { t.focus(); t.setSelectionRange(0, t.value.length); try { ok = document.execCommand('copy'); } catch (e2) { } }
      toast(ok ? '✅ Code copié ! Colle-le dans tes notes.' : 'Appuie longuement sur le code pour le copier.');
    };
    el('button', 'Fermer', 'pill', b).onclick = closePanel;
  });
}
let fading = false;
function fadeThen(fn) { if (fading) return; fading = true; const f = $('fadeBlack'); f.style.opacity = 1; f.style.pointerEvents = 'auto'; setTimeout(() => { fading = false; f.style.pointerEvents = 'none'; try { fn(); } finally { f.style.opacity = 0; } }, 1100); }
function openHouse() { SFX.door(); fadeThen(() => Den.enter()); }
const denSay = t => $('denMsg').textContent = t;
$('denSleep').onclick = () => { SFX.ui(); Den.setMode('sleep'); denSay('Tu te roules en boule dans la mousse…'); setTimeout(() => Den.active && fadeThen(() => { if (G.tod > .3) G.day++; G.tod = .3; player.energy = 100; player.food = Math.max(player.food, 45); Den.setMode('sit'); denSay('🌅 Jour ' + G.day + ' : bien reposé !'); save(); }), 2600); };
$('denFire').onclick = () => { SFX.ui(); Den.setMode('fire'); denSay('Tu te réchauffes les pattes près du feu. L’énergie revient.'); };
$('denEat').onclick = () => { const k = Object.keys(G.bag).find(k => G.bag[k] > 0 && ITEMS[k].food && !(curQuest().need && G.active && curQuest().need[k])); if (!k) { denSay('Rien de libre à grignoter : ta besace garde seulement ce qu’il faut pour la mission.'); return; } G.bag[k]--; player.food = Math.min(100, player.food + ITEMS[k].food); SFX.eat(); Den.eat(k); denSay('Miam ! ' + ITEMS[k].ic + ' ' + ITEMS[k].n + ', au chaud.'); save(); };
$('denWait').onclick = () => { SFX.ui(); fadeThen(() => { if (G.tod > .76) G.day++; G.tod = .77; denSay('🌙 Le soir tombe sur la vallée.'); save(); }); };
$('denOut').onclick = () => { SFX.door(); fadeThen(() => Den.leave()); };

/* carte */
const MAP = { x0: -240, z0: -200, size: 480, c: document.createElement('canvas') };
function buildMap() {
  const N = 512; MAP.c.width = MAP.c.height = N; const g = MAP.c.getContext('2d'), img = g.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = MAP.x0 + i / N * MAP.size, z = MAP.z0 + j / N * MAP.size, h = heightAt(x, z), sea = coastZ(x) - z;
    let c = h < -.3 ? (h < -3 ? [34, 112, 140] : [72, 165, 170]) : sea < 14 && h < 1.6 ? [232, 214, 158] : h < .7 ? [185, 172, 118] : h < 8 ? [116, 164, 80] : h < 22 ? [72, 122, 72] : [132, 136, 124];
    const sh = 1 + clamp((heightAt(x - 3, z - 3) - h) * -.05, -.18, .18), o = (j * N + i) * 4;
    img.data[o] = c[0] * sh; img.data[o + 1] = c[1] * sh; img.data[o + 2] = c[2] * sh; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}
function drawMap(cv, cx, cz, span, labels) {
  const g = cv.getContext('2d'), W = cv.width, s = W / span, N = MAP.c.width, k = N / MAP.size;
  g.fillStyle = '#2c6f73'; g.fillRect(0, 0, W, W);
  g.drawImage(MAP.c, (cx - span / 2 - MAP.x0) * k, (cz - span / 2 - MAP.z0) * k, span * k, span * k, 0, 0, W, W);
  const P = (x, z) => [(x - cx) * s + W / 2, (z - cz) * s + W / 2], u = W / 232;
  const dot = (x, z, r, fill, edge) => { const [a, b] = P(x, z); if (!edge && (a < 0 || b < 0 || a > W || b > W)) return; let px = a, py = b; if (edge) { const dx = a - W / 2, dy = b - W / 2, d = Math.hypot(dx, dy), m = W / 2 - 12 * u; if (d > m) { px = W / 2 + dx / d * m; py = W / 2 + dy / d * m; } } g.beginPath(); g.arc(px, py, r * u, 0, TAU); g.fillStyle = fill; g.fill(); g.lineWidth = 2 * u; g.strokeStyle = '#2a1c10'; g.stroke(); };
  const [hx, hz] = P(HOME.x, HOME.z); g.font = `${18 * u}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🏡', hx, hz);
  for (const n of Object.values(NPCS)) if (!n.hidden && !(G.hide && n.id === 'nila')) dot(n.pos.x, n.pos.z, 5, n.markCh ? (n.markCh === '?' ? '#9be27e' : '#ffd153') : '#d9b8a0');
  if (A.pos) dot(A.pos.x, A.pos.z, 4.5, '#35c6e8');
  const t = questTarget(); if (t) dot(t.x, t.z, 6.5, '#ff6f4f', !labels);
  const [px, pz] = P(player.pos.x, player.pos.z); g.save(); g.translate(px, pz); g.rotate(Math.PI - player.yaw); g.beginPath(); g.moveTo(0, -11 * u); g.lineTo(7 * u, 8 * u); g.lineTo(0, 4 * u); g.lineTo(-7 * u, 8 * u); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2 * u; g.strokeStyle = '#2a1c10'; g.stroke(); g.restore();
  if (labels) { g.font = `600 ${8.5 * u}px Fredoka, sans-serif`; g.lineWidth = 3 * u; g.strokeStyle = 'rgba(12,35,38,.85)'; g.fillStyle = '#fff'; const tag = (t, x, z) => { const [a, b] = P(x, z); g.strokeText(t, a, b); g.fillText(t, a, b); }; tag('Étang', POND.x, POND.z - 8); tag('La mer', 0, 250); tag('Rivière', -2, -130); tag('Terrier', HOME.x + 40, HOME.z - 24); tag('Azur', A.home.x - 24, A.home.z - 4); tag('Bambous', -95, 46); tag(magicOpen() ? 'Rivière magique' : '???', 120, -128); for (const n of Object.values(NPCS)) if (!n.hidden && !(G.hide && n.id === 'nila')) tag(n.name, n.pos.x, n.pos.z + 12); }
}
function openMap() { openPanel(b => { el('h2', '🗺️ La vallée', '', b); const c = el('canvas', '', '', b); c.id = 'bigMap'; c.width = c.height = 700; drawMap(c, 0, 40, 440, true); el('button', 'Fermer', 'pill', b).onclick = closePanel; }); }

/* ===== Commandes ===== */
const input = { keys: new Set(), joy: { x: 0, y: 0 }, up: false, down: false, upTap: false, clear() { this.keys.clear(); this.joy.x = this.joy.y = 0; this.up = this.down = this.upTap = false; joyId = null; lookPts.clear(); resetJoy(); for (const b of document.querySelectorAll('.rb.on')) b.classList.remove('on'); } };
function resetJoy() { const j = $('joy'); j.style.left = j.style.top = j.style.bottom = ''; j.firstElementChild.style.transform = ''; }
const cam = { yaw: 2.2, pitch: .3, dist: 8.5, idle: 9 };
let joyId = null, joyO = null; const lookPts = new Map();
addEventListener('keydown', e => {
  if (!G.started || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (G.cine) { if (e.code === 'Space' || e.code === 'Enter' || (e.code === 'KeyE' && G.cine.type === 'duo')) { e.preventDefault(); if (!e.repeat) cineNext(); } return; }
  if (Den.active) { if (e.code === 'Escape') $('denOut').click(); return; }
  if (tutoI >= 0) { if (e.code === 'Escape') endTuto(); else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); if (!e.repeat) tutoNext(); } return; }
  if (e.code === 'Escape') { if (!$('dlg').classList.contains('hidden')) closeDialog(); else if (UI.open) closePanel(); else openMenu(); return; }
  if (UI.open) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  input.keys.add(e.code); if (e.repeat) return;
  if (e.code === 'Space') input.upTap = true;
  if (e.code === 'KeyE' || e.code === 'Enter') doAction();
  if (e.code === 'KeyB' || e.code === 'KeyI') openBag();
  if (e.code === 'KeyM') openMap();
  if (e.code === 'KeyF') toggleRest();
  if (e.code === 'KeyG') startSlide();
});
addEventListener('keyup', e => input.keys.delete(e.code));
addEventListener('blur', () => input.clear());
const cv = $('gl');
cv.addEventListener('pointerdown', e => {
  if (Den.active) { cv.setPointerCapture(e.pointerId); lookPts.set(e.pointerId, { x: e.clientX, y: e.clientY }); return; }
  if (!G.started || UI.open) return; cv.setPointerCapture(e.pointerId);
  if (e.pointerType !== 'mouse' && joyId === null && e.clientX < innerWidth * .45 && e.clientY > innerHeight * .35) {
    joyId = e.pointerId; joyO = { x: e.clientX, y: e.clientY }; const j = $('joy'); j.classList.remove('hidden'); const r = j.offsetWidth / 2 || 60; j.style.left = (e.clientX - r) + 'px'; j.style.top = (e.clientY - r) + 'px'; j.style.bottom = 'auto';
  } else lookPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId === joyId) {
    let dx = e.clientX - joyO.x, dy = e.clientY - joyO.y; const d = Math.hypot(dx, dy), m = 52; if (d > m) { dx *= m / d; dy *= m / d; }
    input.joy.x = dx / m; input.joy.y = -dy / m; $('joy').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
  } else if (lookPts.has(e.pointerId)) {
    const p = lookPts.get(e.pointerId);
    if (Den.active) { Den.look.yaw = clamp(Den.look.yaw - (e.clientX - p.x) * .004, -.75, .75); Den.look.pitch = clamp(Den.look.pitch + (e.clientY - p.y) * .003, .08, .6); }
    else if (lookPts.size === 2) { const o = [...lookPts.entries()].find(k => k[0] !== e.pointerId)[1]; const a = Math.hypot(p.x - o.x, p.y - o.y), b = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (b > 0) cam.dist = clamp(cam.dist * a / b, 4.5, 18); }
    else { cam.yaw -= (e.clientX - p.x) * .0062; cam.pitch = clamp(cam.pitch + (e.clientY - p.y) * .004, -.25, 1.25); cam.idle = 0; }
    p.x = e.clientX; p.y = e.clientY;
  }
});
function endPointer(e) { if (e.pointerId === joyId) { joyId = null; input.joy.x = input.joy.y = 0; $('joy').firstElementChild.style.transform = ''; restJoy(); } lookPts.delete(e.pointerId); }
function restJoy() { resetJoy(); if (MOBILE) $('joy').classList.remove('hidden'); }
cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('wheel', e => { e.preventDefault(); cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .001), 4.5, 18); }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
function holdBtn(id, on, off) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); on(); });
  const end = () => { b.classList.remove('on'); off?.(); };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('contextmenu', e => e.preventDefault());
}
holdBtn('bUp', () => { input.up = true; input.upTap = true; }, () => input.up = false);
holdBtn('bDown', () => input.down = true, () => input.down = false);
holdBtn('bSlide', () => startSlide());
$('bAct').onclick = () => doAction(); $('bBag').onclick = () => openBag(); $('bRest').onclick = () => toggleRest();
$('mm').onclick = () => openMap(); $('menuBtn').onclick = () => openMenu(); $('prompt').onclick = () => doAction();
$('quest').onclick = () => $('quest').classList.toggle('min');
$('panel').onclick = e => { if (e.target === $('panel')) closePanel(); };
