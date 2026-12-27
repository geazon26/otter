# Architecture
`build.py` colle `src/00_page.html` (HTML + CSS) et tous les `src/*.js` par ordre alphabétique dans un seul module → `index.html`. Pas d'import entre fichiers : portée commune, l'ordre compte.

| Fichier | Contenu |
|---|---|
| 10_core | outils, rendu, instancing |
| 15_textures | textures procédurales |
| 20_world | relief, rivière, étang, mer, rivière magique |
| 30_sky_water | jour/nuit, eau, particules |
| 35_post | reflets, halo, étalonnage |
| 40_flora | végétation |
| 45_home | terrier, feu, intérieur |
| 48_otterdata | modèles générés (ne pas éditer) |
| 50_otter | squelette, animations, fourrure |
| 60_fauna | proies, cueillette |
| 70_game | personnages, missions, sauvegarde |
| 72_story | fil rouge, scènes |
| 73_kotaro | le trouble-fête |
| 74_azur | martin-pêcheur, pique-nique |
| 75_fishing | pêche : cible, bond, prise |
| 76_duo | pêche à deux avec Azur |
| 80_ui_audio | interface, clavier, tactile, sons |
| 85_guide | didacticiel, chapitres, journal |
| 90_main | joueur, caméra, boucle |

`v2/index.html` (édition cousue main) = les mêmes fichiers, remplacés ou complétés par `v2/src/`, plus `v2/page.css`. Voir `CLAUDE.md`.

`mondes/index.html` (chapitre 2) = `10` à `80` utiles de `src/`, habillage de `v2/src/`, puis `mondes/src/` : 90_moteur, 91_neige, 92_mangrove, 93_ciel, 94_ambiance, 95_jeux (mini-jeux), 96_cousines (espèces, carnet), 99_boot.

## Tests
Depuis la racine :

```sh
pip install -r tests/requirements.txt && playwright install chromium
npm i --no-save three@0.160.0     # ou variable THREE_JS=/chemin/three.module.min.js
python3 build.py
python3 tests/parcours.py          # histoire complète
python3 tests/mondes.py neige      # un monde entier (neige, mangrove, ciel)
python3 tests/kotaro.py            # où il intervient ou non
python3 tests/peche_a_deux.py 390 720
python3 tests/glissade.py 390 720
python3 tests/ancienne_sauvegarde.py
python3 tests/code_sauvegarde.py 390 720
python3 tests/hasard.py 3          # jeu au hasard, graine 3
```

Les tests lisent `index.html` (ou la variable `PAGE`, ex. `v2/index.html`) en local et écrivent leurs captures dans `tests/shots/` (ignoré par git). `window.__hold=true` avant chargement fige la boucle ; `__game.frame(dt)` avance à la main. Sans GPU, le rendu est lent : couper `renderer.render` pendant les simulations.
Pour voir les visages avec une caméra de test : `cam.layers.enable(1)`.
