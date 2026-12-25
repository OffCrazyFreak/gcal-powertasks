#!/usr/bin/env python3
"""Write the sign-in server as one file for Cloudflare Pages: bundle.py <name> <contact> <output>."""
import base64
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
FONTS = HERE / "home" / "fonts"
ASSETS = {
    "/icon.png": HERE.parent / "extension" / "icons" / "icon-128.png",
    "/favicon.ico": HERE.parent / "extension" / "icons" / "icon-48.png",
    "/shot.png": HERE / "shot.png",
    "/figtree.woff2": FONTS / "figtree.woff2",
    "/gabarito.woff2": FONTS / "gabarito.woff2",
    **{f"/logos/{file.name}": file for file in sorted((HERE / "home" / "logos").glob("*.svg"))},
}
IMPORT = re.compile(r'^import .* from "(\.[^"]+)";\n', re.M)


def joined(file, seen):
    """A module and everything it imports as one script, so top-level names must differ between files."""
    if file in seen:
        return ""
    seen.add(file)
    text = file.read_text()
    imported = "".join(joined((file.parent / name).resolve(), seen) for name in IMPORT.findall(text))

    own = re.sub(r"^export (?!default)", "", IMPORT.sub("", text), flags=re.M)
    assert not re.search(r"^import\b", own, re.M), f"{file.name}: write each import on one line"

    return imported + own


def fill(text, empty, value):
    assert text.count(empty) == 1, empty

    return text.replace(empty, value)


def inside(value):
    """Text safe between the double quotes of a script."""
    return json.dumps(value)[1:-1]


def main(name, contact, output):
    base = (HERE / "base.css").read_text()
    parts = {
        "style": base + "".join((HERE / "home" / file).read_text() for file in ("page.css", "stage.css")),
        "script": joined(HERE / "home" / "main.js", set()),
    }
    assert "</" + "script" not in parts["script"].lower()
    assets = {address: base64.b64encode(file.read_bytes()).decode() for address, file in ASSETS.items()}
    worker = joined(HERE / "worker.js", set())
    # The name and address are filled in only here, so they never enter the repository.
    worker = fill(fill(worker, "CONTROLLER-NAME-TO-BE-SET", inside(name)), "CONTACT-ADDRESS-TO-BE-SET", inside(contact))
    worker = fill(worker, 'const PARTS = { style: "", script: "" };', f"const PARTS = {json.dumps(parts)};")
    reading = joined(HERE / "reading.js", set())
    assert "</" + "script" not in reading.lower()
    worker = fill(worker, 'const READING_SCRIPT = "";', f"const READING_SCRIPT = {json.dumps(reading)};")
    worker = fill(worker, 'const LEGAL_STYLE = "";', f"const LEGAL_STYLE = {json.dumps(base + (HERE / 'legal.css').read_text())};")
    worker = fill(worker, "const ASSETS = {};", f"const ASSETS = {json.dumps(assets)};")
    pathlib.Path(output).write_text(worker)


main(*sys.argv[1:])
