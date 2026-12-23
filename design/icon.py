"""Draws the chosen icon (design 53): four arcs in Google colours around a blue tick."""
import pathlib
from math import cos, radians, sin

from PIL import Image, ImageDraw

OUT = pathlib.Path(__file__).resolve().parent.parent / "extension" / "icons"
BLUE, GREEN, YELLOW, RED = "#4285f4", "#34a853", "#fbbc04", "#ea4335"
SCALE = 8
RADIUS, WIDTH, TICK = 50, 18, 16


def dot(draw, x, y, size, colour):
    draw.ellipse([(x - size / 2) * SCALE, (y - size / 2) * SCALE, (x + size / 2) * SCALE, (y + size / 2) * SCALE], fill=colour)


def artwork():
    image = Image.new("RGBA", (128 * SCALE, 128 * SCALE))
    draw = ImageDraw.Draw(image)
    outer = RADIUS + WIDTH / 2
    box = [(64 - outer) * SCALE, (64 - outer) * SCALE, (64 + outer) * SCALE, (64 + outer) * SCALE]

    for index, colour in enumerate((BLUE, GREEN, YELLOW, RED)):
        # Pillow counts degrees from three o'clock, so the first quarter starts at -90.
        start, end = index * 90 - 75, index * 90 - 15
        draw.arc(box, start, end, fill=colour, width=WIDTH * SCALE)
        for angle in (start, end):
            dot(draw, 64 + RADIUS * cos(radians(angle)), 64 + RADIUS * sin(radians(angle)), WIDTH, colour)

    points = [(40, 66), (57, 83), (89, 47)]
    draw.line([(x * SCALE, y * SCALE) for x, y in points], fill=BLUE, width=TICK * SCALE, joint="curve")
    for x, y in points:
        dot(draw, x, y, TICK, BLUE)

    return image.crop(image.getbbox())


def on_canvas(art, size, inner):
    canvas = Image.new("RGBA", (size, size))
    offset = (size - inner) // 2
    canvas.paste(art.resize((inner, inner), Image.LANCZOS), (offset, offset))

    return canvas


def main():
    OUT.mkdir(exist_ok=True)
    art = artwork()

    # Toolbar sizes fill their square; the 128 store image keeps 96 px of art, as the stores ask.
    for size, inner in ((16, 16), (32, 30), (48, 46), (128, 96)):
        on_canvas(art, size, inner).save(OUT / f"icon-{size}.png")


main()
