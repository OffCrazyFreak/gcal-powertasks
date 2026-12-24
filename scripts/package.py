#!/usr/bin/env python3
"""Zip the extension for the stores: dist/powertasks-<version>-{chrome,firefox}.zip."""
import json
import pathlib
import subprocess
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True).stdout


def committed(path):
    return git("show", f"HEAD:{path}")


def shipped():
    # Read from the last commit, so a local client, a key or a half-made edit never ships.
    listed = git("ls-tree", "-r", "--name-only", "-z", "HEAD", "extension").decode()

    return sorted(path for path in listed.split("\0") if path and path != "extension/manifest.json")


def build(browser, manifest):
    target = ROOT / "dist" / f"powertasks-{manifest['version']}-{browser}.zip"

    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("manifest.json", json.dumps(manifest, indent=2))
        archive.writestr("LICENSE", committed("LICENSE"))
        for path in shipped():
            archive.writestr(path.removeprefix("extension/"), committed(path))
    print(target.relative_to(ROOT))


def main():
    manifest = json.loads(committed("extension/manifest.json"))
    (ROOT / "dist").mkdir(exist_ok=True)
    # Chrome's and Edge's stores assign their own id; "key" only fixes the id of an unpacked copy.
    chromium = {key: value for key, value in manifest.items() if key != "key"}
    # Edge's store refuses Firefox's "background.scripts".
    chromium["background"] = {key: value for key, value in manifest["background"].items() if key != "scripts"}
    del chromium["sidebar_action"]
    # Firefox has its sidebar instead of a side panel, and warns about the other's keys.
    firefox = {key: value for key, value in manifest.items() if key != "side_panel"}
    firefox["permissions"] = [name for name in manifest["permissions"] if name != "sidePanel"]
    build("chrome", chromium)
    build("firefox", firefox)


main()
