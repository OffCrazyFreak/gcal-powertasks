#!/usr/bin/env python3
"""Zip the extension for the stores: dist/powertasks-<version>-{chrome,firefox}.zip."""
import json
import pathlib
import subprocess
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = ROOT / "extension"


def tracked():
    # Only committed files ship, so a local client or key lying in the folder never does.
    listed = subprocess.run(["git", "ls-files", "-z", "."], cwd=SOURCE, check=True, capture_output=True, text=True)

    return sorted(name for name in listed.stdout.split("\0") if name and name != "manifest.json")


def build(browser, manifest):
    target = ROOT / "dist" / f"powertasks-{manifest['version']}-{browser}.zip"

    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("manifest.json", json.dumps(manifest, indent=2))
        for name in tracked():
            archive.write(SOURCE / name, name)
    print(target.relative_to(ROOT))


def main():
    manifest = json.loads((SOURCE / "manifest.json").read_text())
    (ROOT / "dist").mkdir(exist_ok=True)
    # Chrome's and Edge's stores assign their own id; "key" only fixes the id of an unpacked copy.
    chromium = {key: value for key, value in manifest.items() if key != "key"}
    # Edge's store refuses Firefox's "background.scripts".
    chromium["background"] = {key: value for key, value in manifest["background"].items() if key != "scripts"}
    build("chrome", chromium)
    build("firefox", manifest)


main()
