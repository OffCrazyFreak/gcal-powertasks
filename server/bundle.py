#!/usr/bin/env python3
"""Write the sign-in server as one file for Cloudflare Pages: bundle.py <name> <contact> <output>."""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent


def main(name, contact, output):
    # The name and address are filled in only here, so they never enter the repository.
    pages = (HERE / "legal.js").read_text().replace("CONTROLLER-NAME-TO-BE-SET", name)
    pages = pages.replace("CONTACT-ADDRESS-TO-BE-SET", contact).replace("export const", "const")
    worker = re.sub(r'^import .*"./legal.js";\n', "", (HERE / "worker.js").read_text(), flags=re.M)
    pathlib.Path(output).write_text(f"{pages}\n{worker}")


main(*sys.argv[1:])
