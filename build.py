#!/usr/bin/env python3
"""Assemble les deux éditions en un seul fichier chacune :
- index.html    : src/00_page.html + src/*.js
- v2/index.html : la même base, les fichiers de v2/src/ remplaçant ceux de même nom ou s'ajoutant (édition cousue main)."""
import pathlib
root = pathlib.Path(__file__).parent

def files(*dirs):
    found = {}
    for d in dirs:
        for p in sorted((root / d).glob("*.js")):
            found[p.name] = p
    return [found[n] for n in sorted(found)]

def build(out, page, dirs):
    js = "\n".join(p.read_text() for p in files(*dirs))
    (root / out).write_text(page + '\n<script type="module">\n' + js + "\n</script>\n</body>\n</html>\n")

page = (root / "src/00_page.html").read_text()
build("index.html", page, ["src"])

craft = page.replace("</head>", "<style>\n" + (root / "v2/page.css").read_text() + "</style>\n</head>", 1)
craft = craft.replace("<span>Une vie de loutre cendrée</span>", "<span>Édition cousue main</span>", 1)
build("v2/index.html", craft, ["src", "v2/src"])

# les trois mondes : la base utile, l'édition cousue main et leur propre moteur
BASE = ["10_core", "15_textures", "20_world", "30_sky_water", "40_flora", "48_otterdata", "50_otter", "60_fauna", "75_fishing", "78_portes", "80_ui_audio"]
CRAFT = ["16_craft_tex", "35_post", "41_craft_decor", "55_craft_otter", "86_craft_scene"]
parts = sorted([root / "src" / (n + ".js") for n in BASE] + [root / "v2/src" / (n + ".js") for n in CRAFT], key=lambda p: p.name)
parts += sorted((root / "mondes/src").glob("*.js"))
world = craft.replace("<title>La Vallée des Loutres</title>", "<title>La Vallée des Loutres · Les trois mondes</title>", 1)
(root / "mondes/index.html").write_text(world + '\n<script type="module">\n' + "\n".join(p.read_text() for p in parts) + "\n</script>\n</body>\n</html>\n")
