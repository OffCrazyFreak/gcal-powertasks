#!/usr/bin/env python3
"""Write extension/config.local.json from the OAuth client file downloaded from Google Cloud."""
import json
import pathlib
import sys

source = pathlib.Path(sys.argv[1]).expanduser()
client = json.loads(source.read_text())["web"]
target = pathlib.Path(__file__).resolve().parent.parent / "extension" / "config.local.json"
target.touch(mode=0o600)
target.write_text(json.dumps({"clientId": client["client_id"], "clientSecret": client["client_secret"]}, indent=2) + "\n")
print(f"wrote {target}")
