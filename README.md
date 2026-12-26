# La Vallée des Loutres

Petit jeu 3D en navigateur : la vie d'une loutre d'Asie à petites griffes. Rivière, étang, mer, missions, pêche et amis. Jouable au téléphone et à l'ordinateur, en français.

**Jouer : https://geazon26.github.io/otter/**
Édition cousue main : https://geazon26.github.io/otter/v2/
Chapitre 2, les trois mondes : https://geazon26.github.io/otter/mondes/ (proposé aussi à la fin du chapitre 1)

## Commandes (ordinateur)
ZQSD / WASD ou flèches : se déplacer · Maj : sprinter · Espace : sauter, remonter · C : plonger · G : glisser sur le ventre · E : agir · B : besace · M : carte · F : se reposer · Échap : menu.
Au téléphone : joystick et boutons à l'écran.

La progression est enregistrée dans le navigateur ; le menu « Ma sauvegarde » donne un code pour la reprendre ailleurs.

## Développer
`index.html` est **généré** : modifier `src/`, puis

```sh
python3 build.py
```

- `src/` code du jeu (Three.js r160 chargé depuis jsdelivr)
- `tools/model.py` génère les modèles 3D (`pip install -r tools/requirements.txt`)
- `tests/` tests automatiques (voir `docs/ARCHI.md`)
- `docs/` architecture, game design, décisions
- `CLAUDE.md` point d'entrée pour reprendre le projet avec Claude
