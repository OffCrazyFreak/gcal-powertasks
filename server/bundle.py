#!/usr/bin/env python3
"""Write the sign-in server as one file for Cloudflare Pages: bundle.py <contact> <output>."""
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent


def main(contact, output):
    # The contact address is filled in only here, so it never enters the repository.
    page = (HERE / "privacy.js").read_text().replace("CONTACT-ADDRESS-TO-BE-SET", contact).replace("export const", "const")
    worker = (HERE / "worker.js").read_text().replace('import { PRIVACY_PAGE } from "./privacy.js";\n', "")
    pathlib.Path(output).write_text(f"{page}\n{worker}")


main(*sys.argv[1:])
