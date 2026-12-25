#!/usr/bin/env python3
"""Send the built zips to the Chrome and Edge stores: publish.py <version> [Chrome|Edge]. A store without its keys is skipped."""
import argparse
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

DIST = pathlib.Path(__file__).resolve().parent.parent / "dist"
# Public ids of the store listings.
EDGE = "https://api.addons.microsoftedge.microsoft.com/v1/products/ec642be3-742c-4923-9058-7cd1527ffff1/submissions"
CHROME_ITEM = "publishers/d9c1bb86-2c9a-46c5-9825-6c3312a203f9/items/bgibfkohcdmbiebpfpmjljkenimbklod"
CHROME = "https://chromewebstore.googleapis.com"
NOTES = (
    "No special account is needed: any Google account with Google Tasks works. Press the toolbar icon, then Connect "
    "Google Tasks, and allow access. Google shows an unverified app screen; press Advanced and continue. Open "
    "calendar.google.com: tasks are coloured by their list. The code ships without a build step or minification. "
    "Source: https://github.com/OffCrazyFreak/gcal-powertasks"
)


def call(url, headers, data=None):
    method = "GET" if data is None else "POST"
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=120) as answer:
            body = answer.read()

            return json.loads(body) if body.strip() else {}, answer.headers
    except urllib.error.HTTPError as error:
        raise RuntimeError(f"{url} answered {error.code}: {error.read().decode(errors='replace')[:500]}") from None


def wait_for(read, busy):
    for _ in range(60):
        state = read()
        if state not in busy:
            return state
        time.sleep(10)
    raise RuntimeError("the store did not finish within ten minutes")


def edge(package):
    headers = {"Authorization": f"ApiKey {os.environ['EDGE_API_KEY']}", "X-ClientID": os.environ["EDGE_CLIENT_ID"]}

    def run(url, data, kind):
        _, answer = call(url, {**headers, "Content-Type": kind}, data)
        operation = answer["Location"].rsplit("/", 1)[-1]
        result = {}

        def read():
            result.update(call(f"{url}/operations/{operation}", headers)[0])

            return result["status"]

        if wait_for(read, {"InProgress"}) != "Succeeded":
            raise RuntimeError(result.get("message") or "Edge refused")

    run(f"{EDGE}/draft/package", package.read_bytes(), "application/zip")
    run(EDGE, NOTES.encode(), "text/plain")


def chrome(package):
    fields = {name: os.environ[f"CWS_{name.upper()}"] for name in ("client_id", "client_secret", "refresh_token")}
    form = urllib.parse.urlencode({**fields, "grant_type": "refresh_token"}).encode()
    token = call("https://oauth2.googleapis.com/token", {}, form)[0]["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    upload = call(f"{CHROME}/upload/v2/{CHROME_ITEM}:upload", headers, package.read_bytes())[0]
    state = upload.get("uploadState")

    if state == "IN_PROGRESS":
        state = wait_for(lambda: call(f"{CHROME}/v2/{CHROME_ITEM}:fetchStatus", headers)[0].get("lastAsyncUploadState"), {"IN_PROGRESS"})
    if state != "SUCCEEDED":
        raise RuntimeError(f"Chrome upload ended as {state}")
    call(f"{CHROME}/v2/{CHROME_ITEM}:publish", headers, b"")


STORES = {
    "Edge": (edge, ("EDGE_CLIENT_ID", "EDGE_API_KEY")),
    "Chrome": (chrome, ("CWS_CLIENT_ID", "CWS_CLIENT_SECRET", "CWS_REFRESH_TOKEN")),
}


def main(version, selected):
    failed = []
    for store in [selected] if selected else STORES:
        send, needed = STORES[store]
        if not all(os.environ.get(name) for name in needed):
            if os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch":
                sys.exit(f"{store}: missing store keys")
            print(f"{store}: skipped, its keys are not set")
            continue
        try:
            send(DIST / f"powertasks-{version}-chrome.zip")
            print(f"{store}: submitted")
        # One store's refusal must not stop the others.
        except Exception as error:
            # Only our own messages are printed: others can quote a request header with a key in it.
            print(f"{store}: {error if isinstance(error, RuntimeError) else type(error).__name__}")
            failed.append(store)
    if failed:
        sys.exit(f"Not submitted: {', '.join(failed)}")


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("version")
parser.add_argument("store", nargs="?", choices=STORES)
args = parser.parse_args()
main(args.version, args.store)
