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
