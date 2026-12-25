#!/usr/bin/env python3
"""Assemble src/*.js et src/00_page.html en un seul index.html."""
import pathlib
root = pathlib.Path(__file__).parent
page = (root / "src/00_page.html").read_text()
js = "\n".join(p.read_text() for p in sorted((root / "src").glob("*.js")))
(root / "index.html").write_text(page + '\n<script type="module">\n' + js + "\n</script>\n</body>\n</html>\n")
