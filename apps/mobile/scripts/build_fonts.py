# /// script
# requires-python = ">=3.12"
# dependencies = ["fonttools==4.60.1", "brotli==1.2.0", "uharfbuzz==0.52.0"]
# ///
"""Build static Inter fonts with the design's OpenType features baked in.

React Native cannot enable `cv11` (single-storey a), so the glyphs produced by
cv11 + ss01 + tnum become the default ones. Two optical sizes mirror the mockup,
where the browser picks the `opsz` axis from the font size.

Usage: uv run build_fonts.py <InterVariable.woff2> <output dir>
"""

import io
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FEATURES = {"tnum": True, "cv11": True, "ss01": True}
WEIGHTS = {"Regular": 400, "Medium": 500, "SemiBold": 600, "Bold": 700, "ExtraBold": 800}
CUTS = {
    "Inter": (16, WEIGHTS),
    "InterDisplay": (30, {name: WEIGHTS[name] for name in ("SemiBold", "Bold")}),
}
RANGES = ((0x20, 0x17F), (0x2000, 0x206F), (0x20A0, 0x20BF), (0x2190, 0x21FF), (0x2200, 0x22FF))


def bake_features(font: TTFont) -> None:
    buffer = io.BytesIO()
    font.flavor = None
    font.save(buffer)
    shaper = hb.Font(hb.Face(buffer.getvalue()))
    names = font.getGlyphOrder()
    replacements: dict[int, str] = {}
    for codepoint in font.getBestCmap():
        run = hb.Buffer()
        run.add_str(chr(codepoint))
        run.guess_segment_properties()
        hb.shape(shaper, run, FEATURES)
        if len(run.glyph_infos) == 1:
            replacements[codepoint] = names[run.glyph_infos[0].codepoint]
    for table in font["cmap"].tables:
        if table.isUnicode():
            for codepoint in table.cmap:
                table.cmap[codepoint] = replacements.get(codepoint, table.cmap[codepoint])


def subset(font: TTFont) -> None:
    options = Options()
    options.layout_features = ["kern", "mark", "mkmk", "ccmp", "locl"]
    options.name_IDs = ["*"]
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=[c for low, high in RANGES for c in range(low, high + 1)])
    subsetter.subset(font)


def rename(font: TTFont, family: str, style: str) -> None:
    postscript = f"Forma{family}-{style}"
    values = {1: postscript, 2: "Regular", 3: postscript, 4: postscript, 6: postscript}
    table = font["name"]
    for name_id in (16, 17, 21, 22, 25):
        table.removeNames(nameID=name_id)
    for name_id, value in values.items():
        table.removeNames(nameID=name_id)
        table.setName(value, name_id, 3, 1, 0x409)
        table.setName(value, name_id, 1, 0, 0)


def main(source: Path, output: Path) -> None:
    for family, (optical_size, weights) in CUTS.items():
        for style, weight in weights.items():
            font = instantiateVariableFont(TTFont(source), {"wght": weight, "opsz": optical_size})
            bake_features(font)
            subset(font)
            rename(font, family, style)
            target = output / f"Forma{family}-{style}.ttf"
            font.save(target)
            print(target.name, f"{target.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
