"""Render the two layers of the website's Rounded Wingtip for the browser toolbar."""
import re
from xml.etree import ElementTree

from PIL import Image, ImageDraw
from brand import LOGO, ROOT

OUT = ROOT / "extension" / "icons"
SCALE = 8


def artwork():
    svg = ElementTree.fromstring(LOGO)
    image = Image.new("RGBA", (100 * SCALE, 100 * SCALE))
    draw = ImageDraw.Draw(image)

    for layer in svg.findall("path"):
        draw.polygon(outline(layer.attrib["d"]), fill=layer.attrib["fill"])

    return image.crop(image.getbbox())


def outline(path):
    # The mark uses absolute lines and quadratic corners only.
    points = []
    for command, args in re.findall(r"([A-Za-z])([^A-Za-z]*)", path):
        values = [int(value) * SCALE for value in args.split()]
        if command in ("M", "L"):
            points.append(tuple(values))
        elif command == "Q":
            start = points[-1]
            control, end = values[:2], values[2:]
            for step in range(1, 17):
                t = step / 16
                points.append(tuple((1 - t)**2 * a + 2 * t * (1 - t) * b + t**2 * c
                                    for a, b, c in zip(start, control, end)))
        elif command != "Z":
            raise ValueError(f"Unsupported SVG command: {command}")
    return points


def on_canvas(art, size, inner):
    canvas = Image.new("RGBA", (size, size))
    ratio = inner / max(art.size)
    scaled = art.resize(tuple(round(length * ratio) for length in art.size), Image.LANCZOS)
    canvas.paste(scaled, tuple((size - length) // 2 for length in scaled.size))
    return canvas


def main():
    OUT.mkdir(exist_ok=True)
    art = artwork()

    # The stores ask for 96 px of artwork inside the 128 px icon.
    for size, inner in ((16, 16), (32, 30), (48, 46), (128, 96)):
        on_canvas(art, size, inner).save(OUT / f"icon-{size}.png")


if __name__ == "__main__":
    main()
