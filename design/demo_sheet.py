"""The SVG file around the scene: its animation rules and its fonts, which GitHub loads from nowhere else."""
import base64
import io
import pathlib
import re

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = pathlib.Path(__file__).resolve().parent.parent / "server" / "home" / "fonts"
WIDTH, HEIGHT = 800, 456
LOOP = 9
# The moment shown to people who asked for less motion, once everything is in place.
STILL = 7.5
ALT = "PowerTasks in Google Calendar: tasks take the colour of their list, unfinished ones move to today, priorities and late flags appear, and a task is added from a web page"


def font_face(family, weight, letters):
    font = TTFont(FONTS / f"{family.lower()}.woff2", recalcTimestamp=False)
    font = instantiateVariableFont(font, {"wght": weight}) if "fvar" in font else font
    options = Options(flavor="woff2", layout_features=["kern"], hinting=False)
    subsetter = Subsetter(options)
    subsetter.populate(text=letters)
    subsetter.subset(font)
    font.flavor = "woff2"
    file = io.BytesIO()
    font.save(file)
    data = base64.b64encode(file.getvalue()).decode()

    return f"@font-face{{font-family:{family};font-weight:{weight};src:url(data:font/woff2;base64,{data})}}"


class Sheet:
    def __init__(self):
        self.names = {}

    def animate(self, *frames):
        """Takes (second, css) pairs and returns the class that plays them; a value holds until the next pair."""
        frames = [(0, frames[0][1]), *frames, (LOOP, frames[-1][1])]
        steps = "".join(f"{second / LOOP * 100:.4g}%{{{css}}}" for second, css in dict(frames).items())
        still = [css for second, css in frames if second <= STILL][-1]

        return self.names.setdefault((steps, still), f"m{len(self.names)}")

    def show(self, start, end, seconds=0.2):
        return self.animate((start, "opacity:0"), (start + seconds, "opacity:1"), (end, "opacity:1"), (end + seconds, "opacity:0"))

    def wrap(self, body):
        letters = "".join(re.findall(r">([^<]+)<", body))
        rules = "".join(f".{name}{{{still};animation-name:{name}}}@keyframes {name}{{{steps}}}" for (steps, still), name in self.names.items())

        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" width="{WIDTH}" height="{HEIGHT}" role="img" aria-label="{ALT}">'
            f'<style>{font_face("Figtree", 600, letters)}{font_face("Gabarito", 700, letters)}'
            "text{font:600 17px Figtree,system-ui,sans-serif}.task{font-size:18px}.big{font:700 28px Gabarito,system-ui,sans-serif}"
            f'[class^="m"]{{animation:{LOOP}s cubic-bezier(.3,.8,.3,1) infinite}}{rules}'
            '@media (prefers-reduced-motion:reduce){[class^="m"]{animation:none}}</style>'
            f"{body}</svg>\n"
        )
