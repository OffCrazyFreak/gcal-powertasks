#!/usr/bin/env python3
"""Write the sign-in server as one file for Cloudflare Pages: bundle.py <name> <contact> <output>."""
import base64
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
ASSETS = {
    "/icon.png": HERE.parent / "extension" / "icons" / "icon-128.png",
    "/favicon.ico": HERE.parent / "extension" / "icons" / "icon-48.png",
    "/shot.png": HERE / "shot.png",
    "/move.gif": HERE.parent / "docs" / "screenshots" / "move-to-today.gif",
    "/names.gif": HERE.parent / "docs" / "screenshots" / "long-names.gif",
}


def main(name, contact, output):
    # The name and address are filled in only here, so they never enter the repository.
    pages = (HERE / "legal.js").read_text().replace("CONTROLLER-NAME-TO-BE-SET", name)
    pages = pages.replace("CONTACT-ADDRESS-TO-BE-SET", contact).replace("export const", "const")
    worker = re.sub(r'^import .*"./legal.js";\n', "", (HERE / "worker.js").read_text(), flags=re.M)
    assets = {address: base64.b64encode(file.read_bytes()).decode() for address, file in ASSETS.items()}
    assert "const ASSETS = {};" in worker
    worker = worker.replace("const ASSETS = {};", f"const ASSETS = {json.dumps(assets)};")
    pathlib.Path(output).write_text(f"{pages}\n{worker}")


main(*sys.argv[1:])
