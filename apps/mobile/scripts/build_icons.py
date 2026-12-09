# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow==12.0.0"]
# ///
"""Render the app icon, its seven other accents and the splash mark (mockup: StartBezPlanu / Powitanie).

The alternate icons follow the accent of the app (docs/06, appearance.iconFollowsAccent);
colors as in packages/design/src/accents.ts. Usage: uv run build_icons.py <output dir>
"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw

SIZE = 1024
SCALE = 2
WHITE = (0xFF, 0xFF, 0xFF)
INK = (0x0A, 0x0A, 0x0A)
# Name: (accent, glyph). The glyph is the onAccent color, dark on bright accents.
ACCENTS = {
    "blue": ((0x3D, 0x7B, 0xFF), WHITE),
    "pink": ((0xFF, 0x4F, 0x8B), WHITE),
    "purple": ((0x9B, 0x7B, 0xFF), WHITE),
    "indigo": ((0x5E, 0x5C, 0xE6), WHITE),
    "mint": ((0x63, 0xE6, 0xE2), INK),
    "green": ((0x2F, 0xD8, 0xA0), INK),
    "orange": ((0xFF, 0x9F, 0x0A), INK),
    "red": ((0xFF, 0x45, 0x3A), WHITE),
}
DEFAULT = "blue"
HIGHLIGHT_ALPHA = 0.22
HIGHLIGHT_END = 0.6
# Stroke segments of the mockup dumbbell in its 24-unit view box.
SEGMENTS = (
    ((6.5, 6.5), (6.5, 17.5)),
    ((17.5, 6.5), (17.5, 17.5)),
    ((3, 9.5), (3, 14.5)),
    ((21, 9.5), (21, 14.5)),
    ((6.5, 12), (17.5, 12)),
)
STROKE = 2.2
GLYPH_RATIO = 40 / 84


def mix(base: int, alpha: float) -> int:
    return round(base + (255 - base) * alpha)


def background(size: int, accent: tuple[int, int, int]) -> Image.Image:
    image = Image.new("RGB", (size, size))
    draw = ImageDraw.Draw(image)
    for y in range(size):
        alpha = max(0.0, HIGHLIGHT_ALPHA * (1 - y / (size * HIGHLIGHT_END)))
        draw.line(((0, y), (size, y)), fill=tuple(mix(c, alpha) for c in accent))
    return image


def draw_dumbbell(image: Image.Image, glyph: tuple[int, int, int]) -> None:
    draw = ImageDraw.Draw(image)
    unit = image.width * GLYPH_RATIO / 24
    origin = image.width / 2 - 12 * unit
    radius = STROKE * unit / 2
    for start, end in SEGMENTS:
        x0, y0 = (origin + v * unit for v in start)
        x1, y1 = (origin + v * unit for v in end)
        box = (x0 - radius, y0 - radius, x1 + radius, y1 + radius)
        draw.rounded_rectangle(box, radius=radius, fill=glyph)


def render(name: str) -> tuple[Image.Image, Image.Image]:
    accent, glyph = ACCENTS[name]
    large = background(SIZE * SCALE, accent)
    draw_dumbbell(large, glyph)
    return large, large.resize((SIZE, SIZE), Image.Resampling.LANCZOS)


def main(output: Path) -> None:
    large, icon = render(DEFAULT)
    icon.save(output / "icon.png", optimize=True)
    (output / "icons").mkdir(exist_ok=True)
    for name in ACCENTS:
        if name != DEFAULT:
            render(name)[1].save(output / "icons" / f"{name}.png", optimize=True)

    mask = Image.new("L", large.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, *large.size), large.width * 26 / 84, fill=255)
    splash = icon.convert("RGBA")
    splash.putalpha(mask.resize(icon.size, Image.Resampling.LANCZOS))
    splash.resize((336, 336), Image.Resampling.LANCZOS).save(output / "splash.png", optimize=True)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
