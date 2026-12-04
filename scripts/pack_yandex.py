"""Zip dist-yandex/ into potion-siege-yandex.zip for the Yandex Games console (the draft's archive).

usage: python scripts/pack_yandex.py [dist dir] [zip file]

Written like scripts/pack_playgama.py (forward-slash paths, files only, index.html at the root),
and checked against Yandex's archive rules: at most 100 MB unpacked, no spaces or Cyrillic (here:
nothing but ASCII letters, digits and ._-/) in names, index.html loading /sdk.js, and no absolute
link to Yandex's SDK servers in the code.
"""
import os
import re
import sys
import zipfile

MAX_UNPACKED = 100 * 2**20
SAFE_NAME = re.compile(r"^[A-Za-z0-9._/-]+$")


def pack(src, out):
    index = os.path.join(src, "index.html")
    if not os.path.isfile(index):
        sys.exit(f"{src}/index.html missing: run the Yandex build first")
    with open(index, encoding="utf-8") as f:
        if '<script src="/sdk.js"></script>' not in f.read():
            sys.exit(f"{index} does not load /sdk.js")
    names = []
    total = 0
    for root, dirs, files in os.walk(src):
        dirs.sort()
        for f in sorted(files):
            path = os.path.join(root, f)
            name = os.path.relpath(path, src).replace(os.sep, "/")
            if not SAFE_NAME.match(name):
                sys.exit(f"{name}: Yandex takes no spaces or non-ASCII letters in file names")
            if name.endswith((".js", ".html")):
                with open(path, encoding="utf-8", errors="replace") as h:
                    if "sdk.games.s3.yandex.net" in h.read():
                        sys.exit(f"{name}: an absolute link to Yandex's SDK host (use /sdk.js)")
            total += os.path.getsize(path)
            names.append((path, name))
    if total > MAX_UNPACKED:
        sys.exit(f"{src}/ is {total / 2**20:.1f} MB unpacked, over Yandex's 100 MB")
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for path, name in names:
            z.write(path, name)
    with zipfile.ZipFile(out) as z:
        listed = z.namelist()
        assert "index.html" in listed and not any("\\" in n or n.endswith("/") for n in listed)
    size = os.path.getsize(out) / 2**20
    print(f"{out}: {len(names)} files from {src}/, {total / 2**20:.1f} MB unpacked, {size:.1f} MB zipped")


if __name__ == "__main__":
    pack(sys.argv[1] if len(sys.argv) > 1 else "dist-yandex", sys.argv[2] if len(sys.argv) > 2 else "potion-siege-yandex.zip")
