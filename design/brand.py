"""Use the website's inline artwork for both the toolbar and the README."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = (ROOT / "server" / "brand.js").read_text()
LOGO = SOURCE.split("export const LOGO = `")[1].split("`")[0]
