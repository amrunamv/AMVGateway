#!/usr/bin/env python3
"""Build script to package AMV CLI into a standalone zipapp (public/amv.pyz)."""

import os
import shutil
import stat
import subprocess
import sys
import tempfile
import zipapp


ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC_AMV = os.path.join(ROOT, "public", "amv")
OUT_PYZ = os.path.join(ROOT, "public", "amv.pyz")
CLI_SRC = os.path.join(ROOT, "cli_src")


def build() -> str:
    subprocess.run([sys.executable, "-m", "py_compile", PUBLIC_AMV], check=True)
    for fn in sorted(os.listdir(CLI_SRC)):
        if fn.endswith(".py"):
            subprocess.run([sys.executable, "-m", "py_compile", os.path.join(CLI_SRC, fn)], check=True)
    with tempfile.TemporaryDirectory() as tmp:
        pkg_dir = os.path.join(tmp, "cli_src")
        shutil.copytree(CLI_SRC, pkg_dir)
        shutil.copy2(PUBLIC_AMV, os.path.join(pkg_dir, "amv_core.py"))
        shutil.copy2(os.path.join(CLI_SRC, "__main__.py"), os.path.join(tmp, "__main__.py"))
        zipapp.create_archive(
            tmp,
            target=OUT_PYZ,
            interpreter="/usr/bin/env python3",
            compressed=True,
        )
    st = os.stat(OUT_PYZ)
    os.chmod(OUT_PYZ, st.st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    return OUT_PYZ


if __name__ == "__main__":
    out = build()
    print(f"Built {out} ({os.path.getsize(out)} bytes)")
