"""Bundle the deck into one self-contained HTML file (fonts, images, three.js and scripts inlined).
Usage: /usr/bin/python3 tools/bundle.py [out.html]"""
import os
import re
import sys

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, "NEXUS32_Pitch_3D.html")
html = open(os.path.join(root, "index.html"), encoding="utf-8").read()


def read(p):
    return open(os.path.join(root, p), encoding="utf-8").read()


html, n = re.subn(r'<link rel="stylesheet" href="([^"]+)">', lambda m: "<style>\n" + read(m.group(1)) + "\n</style>", html)
assert n == 1, n
# a literal "</script" inside inlined code would end the tag early
html, n = re.subn(r'<script src="([^"]+)"></script>', lambda m: "<script>\n" + read(m.group(1)).replace("</script", "<\\/script") + "\n</script>", html)
assert n == 4, n
assert 'src="' not in re.sub(r'src="data:', "", html).replace('data-src="', ""), "an external src is left"
open(out, "w", encoding="utf-8").write(html)
print(out, round(os.path.getsize(out) / 1e6, 2), "MB")
