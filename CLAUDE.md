# La Vallée des Loutres — notes projet (garder court)
Jeu 3D navigateur, Three.js r160 (CDN jsdelivr), un seul index.html. Aucune capacité d'artefact (pas de discussion IA, ne pas la remettre ; « Discuter » = questions toutes prêtes).
Docs : `docs/ARCHI.md` (code, tests), `docs/DESIGN.md` (histoire, missions), `docs/DECISIONS.md` (choix à ne pas défaire). Les garder courts.
Deux éditions : `index.html` (première) et `v2/index.html` (« cousue main », style maquette en feutre et carton).
Chapitre 2 : `mondes/index.html`, les trois mondes (voir plus bas).
Publication : `python3 build.py` construit tout, puis commit de `src/`, `v2/`, `mondes/`, `index.html` sur `main` (GitHub Pages sert la racine). Dépôt public : rien de personnel dedans.
Build : `python3 build.py` assemble src/00_page.html + src/*.js (un seul module, ordre alphabétique).
- 10_core outils, rendu, instancing · 20_world relief (rivière/étang/mer), groundAt
- 30_sky_water cycle jour/nuit, shader d'eau, particules · 40_flora végétation, terrier
- 50_otter modèle + animations · 60_fauna proies, cueillette, ambiance
- 70_game PNJ, QUESTS, DAILY, sauvegarde (clé `loutres-v1`, ne pas casser) · 80_ui_audio · 85_guide didacticiel (clé `loutres-tuto`), chapitres, journal · 90_main joueur, caméra, boucle
Test : `window.__hold=true` avant chargement puis `__game.frame(dt)`.
Règles : tout doit rester jouable au tactile (téléphone) ; textes en français ; pas de .zip à la livraison.

## Rendu (refonte « réaliste et cosy »)
- `15_textures.js` textures procédurales (`buildTextures()` avant le terrain) + `triMat`.
- `35_post.js` `Post.render` : décor → reflet plan → eau et particules (`fxScene`, sans lumières : ne pas y mettre de matériaux éclairés) → halo → étalonnage. Qualité 0/1/2, baisse auto si fps < 25.
- `45_home.js` terrier, feu (`FIRE`), intérieur `Den` (scène séparée).
- Modèles : `tools/model.py` → `src/48_otterdata.js` (ne pas éditer à la main ; scikit-image, fast-simplification). Quatre variantes sur le même squelette : `otter`, `tripod` (Pip, sans patte arrière gauche), `cat` (Mister Cat), `beaver` (Mère Castor), choisies par `look.species`.
- `50_otter.js` : SkinnedMesh, os, poses (`pose(dt, s)`), fourrure en coques (`setFur`).
- Pêche : `75_fishing.js` (cible, bond, prise, records `G.best`) ; poissons dans `60_fauna.js` (`stam` : fatigue, `dodge` : esquive).
- Nage : `updatePlayer`. On reste en surface ; seul le bouton Plonger fait descendre (sous l’eau le regard dirige). Ne pas remettre la plongée « au regard » depuis la surface.
- Glissade : `startSlide` (90_main, bouton `bSlide`, touche G), 1,5 s, recharge 5 s ; pose `slide` dans 50_otter.
- La caméra évite les feuillages (`BLOCKERS`).
- Budget téléphone (qualité 1) : ~2 M triangles, ~550 appels. Ne pas alourdir. Calque 1 = ignoré par les reflets (fourrure, visages ; `Den` l'active). Qualité ≤1 : ombres et reflets en alternance.
- Tests : `tests/` ; vérifier portrait, paysage et petit écran après tout changement d'interface.

## Histoire (72_story.js)
- Fil rouge : Aty et Ui, le Saumon d'Or. Indices aux missions 2, 6, 11 ; la brume s'ouvre à qi 12 ; chapitres `auto` 12 à 15 (entrer, retrouver, pêcher `dore`, festin `G.cine`).
- Sauvegarde : `story:1`, `found` ; anciennes parties (qi ≥ 12 sans `story`) reprennent à qi 12.
- Rivière magique : `MAGIC_PTS`, `BASIN` (20_world.js). Menu : « Aller à la rivière magique » si qi < 12.

## Mouvements
- À terre : cinématique inverse (`LEG`, `stride`) ; `pose` reçoit `turn` (rad/s) et `eat`.
- Repas : `feed(k)` / `otter.setFood(k)` + `pose({eat:true, upright:true})` (tête levée, mâchonne) ; besace, terrier, festin.
- Kotaro (73_kotaro.js) : seulement aux missions de pêche en mer (`seaMission`, près de la côte, au plus une fois) et au vol du Saumon d’Or avant le festin. Ne pas l’ajouter ailleurs.

## Azur (74_azur.js) et pêche à deux (76_duo.js)
- Mission 2 (index 1, `picnic:true`) : les gardons `wary` sont imprenables à la nage. « Pêcher à deux » (dans l’eau ou depuis la berge, à portée du banc) lance `G.cine.type==='duo'` : 4 prises puis pique-nique. Le bouton affiche « Attends… » puis « Hop ! » vert (temps ralenti, ~1,4 s) ; un appui trop tôt est sans conséquence. Garder cette tolérance.
- `azurSpot()` choisit la berge (calculé avant la végétation ; `nearPicnic` garde le coin dégagé).

## Personnages (70_game.js)
- Ids internes inchangés : `bako` = Mister Cat (chat), `suri` = Ana. Pip (trois pattes) accueille au terrier et donne la première mission ; Mamie Nila joue à la course, au galet et à cache-cache.
- Bébés loutres : bulles « mimimi / momomimo / milimomi » (`updatePeeps`), rares (9 à 15 s), une à la fois.

## Sauvegarde
- Auto dans `localStorage` (`loutres-v1`) + code `LOUTRE1-…` (menu « Ma sauvegarde », écran titre « J’ai un code ») validé par `readCode`. Pas de serveur.

## Édition cousue main (`v2/`)
- `v2/src/` s'ajoute à `src/` ; un fichier de même nom le remplace (seul `35_post.js` : occlusion ambiante, flou de profondeur). Le reste redéfinit des fonctions (`broadleaf = …`) : tout correctif de jeu va dans `src/` et vaut pour les deux.
- Un générateur redéfini appelle d'abord l'original (mêmes tirages `R()`) : positions des arbres et rochers identiques.
- `16_craft_tex` matières, `41_craft_decor` végétation / sol / herbe, `55_craft_otter` tricot et yeux boutons, `86_craft_scene` ciel, eau, nuages, fanions. CSS : `v2/page.css`.
- Sauvegarde partagée avec la première (même clé). Tests : `PAGE=v2/index.html python3 tests/…`.

## Les trois mondes (`mondes/`)
- Choix à la fin du chapitre 1 (`src/78_portes.js`), dans l'ordre voulu. Adresse directe : `mondes/?m=neige|mangrove|ciel`.
- Page à part : une base de `src/` + le style cousu main de `v2/src/` + `mondes/src/` (liste dans `build.py`).
- `90_moteur.js` moteur ; `91_neige`, `92_mangrove`, `93_ciel` (relief, personnages, missions) ; `94_ambiance` identité visuelle (`sky`, `floor`, `skyFx`, `scat`, `grade`, `css`, `outfit`).
- Un gameplay par monde, dans `95_jeux.js` (`JEUX.piste` glisse et `JEUX.arene` neige, `JEUX.jet` mangrove, `JEUX.vol` ciel) : 6 missions `jeu` puis la finale par monde, ni pêche ni cueillette, pas de faim. Une mission : `game` + `mode` dans le fichier du monde.
- `96_cousines.js` : 12 autres espèces de loutres (3 faits + 1 devinette), Carnet 📖 n/13. Faits vérifiés (UICN) : ne pas en inventer.
- Sauvegarde : clé `loutres-mondes` (avec `carnet`), incluse dans le code `LOUTRE1-…`.
- Test : `python3 tests/mondes.py neige|mangrove|ciel [shots]` (pilote automatique des jeux : `tests/pilote.js`).
