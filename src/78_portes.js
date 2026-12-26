/* ===== Les portes des mondes : choisir sa direction, garder la progression ===== */
const MONDES_KEY = 'loutres-mondes';
const PORTES = [
  { id: 'neige', ic: '❄️', dir: 'Au nord', n: 'Le Pays des Neiges', c: 'La source gelée', x: 'La rivière magique s’est arrêtée. Là-haut, quelque chose éternue de la glace.' },
  { id: 'mangrove', ic: '🌴', dir: 'Au sud', n: 'La Mangrove', c: 'La marée de lumières', x: 'Les lucioles se sont éteintes et la marée ne revient plus.' },
  { id: 'ciel', ic: '☁️', dir: 'Vers le haut', n: 'Les Îles du Ciel', c: 'L’étoile tombée', x: 'Une toute petite étoile est tombée dans la rivière. Elle veut rentrer chez elle.' }
];
function mondesRead() { try { const m = JSON.parse(localStorage.getItem(MONDES_KEY)); return m && m.w ? m : { v: 1, w: {} }; } catch (e) { return { v: 1, w: {} }; } }
function mondesWrite(m) { try { localStorage.setItem(MONDES_KEY, JSON.stringify(m)); } catch (e) { } }
function mondesClear() { try { localStorage.removeItem(MONDES_KEY); } catch (e) { } }
/* un code de sauvegarde ramène aussi la progression des mondes */
function mondesRestore(o) { if (o && o.w && typeof o.w === 'object') mondesWrite({ v: 1, last: o.last, w: o.w }); else mondesClear(); }
function goWorld(id) {
  const here = location.pathname;
  if (!here.includes('/mondes/')) try { localStorage.setItem('loutres-ed', here.includes('/v2/') ? 'v2' : 'v1'); } catch (e) { }
  const base = here.includes('/mondes/') ? 'index.html' : here.includes('/v2/') ? '../mondes/index.html' : 'mondes/index.html';
  fadeThen(() => { location.href = base + '?m=' + id + '&go=1'; });
}
/* le carrefour : trois directions, à suivre dans l'ordre qu'on veut */
function openWorlds(here) {
  openPanel(b => {
    const m = mondesRead();
    el('h2', '🧭 Où va-t-on ?', '', b);
    el('p', 'Aty et Ui sont prêts. Choisis une direction : les autres t’attendront.', '', b);
    for (const p of PORTES) {
      const s = m.w[p.id], btn = el('button', '', 'porte' + (p.id === here ? ' ici' : ''), b);
      el('span', p.ic, 'ic', btn);
      const t = el('span', '', 't', btn);
      el('small', p.dir + (s?.fin ? ' · ✅ terminé' : s?.qi ? ' · en cours' : '') + (p.id === here ? ' · tu y es' : ''), '', t);
      el('b', p.n, '', t); el('em', '« ' + p.c + ' » — ' + p.x, '', t);
      btn.onclick = () => { if (p.id === here) closePanel(); else { closePanel(); goWorld(p.id); } };
    }
    el('button', here ? 'Rester ici' : 'Rester dans la vallée', 'pill', b).onclick = closePanel;
  });
}
