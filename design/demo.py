"""Draws the looping picture in the README, dark and light: one calendar showing several features at once."""
import pathlib

from demo_scene import scene
from demo_sheet import Sheet

OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "demo"

THEMES = {
    "dark": {"page": "#0b1428", "edge": "#24304a", "text": "#eef3ff", "dim": "#a9b7d3", "today": "#7fb0ff", "panel": "#1a2540", "line": "#2b3854", "picked": "#2f4a7d"},
    "light": {"page": "#f7f9fd", "edge": "#d5dcea", "text": "#0f1a30", "dim": "#50607d", "today": "#1f5fc4", "panel": "#ffffff", "line": "#d5dcea", "picked": "#c6dbff"},
}


def main():
    OUT.mkdir(exist_ok=True)

    for name, theme in THEMES.items():
        sheet = Sheet()
        (OUT / f"powertasks-{name}.svg").write_text(sheet.wrap(scene(sheet, theme)))


main()
