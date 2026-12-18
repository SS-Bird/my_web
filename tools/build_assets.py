"""Build the files the page uses from the originals in assets/.

1. Drawings: Inkscape saves every drawing on a full A4 page, so most of each
   file is empty paper. Each SVG is trimmed to its ink, its numbers rounded,
   and written to assets/cut/ along with pre-baked look variants:

     name.svg         the drawing, trimmed
     name.halo.svg    with a soft paper-coloured halo (project lines)
     name.front.svg   a stronger halo (the name in front)
     name.soft.svg    grey and well blurred (things far back)
     name.mid.svg     slightly blurred (circles)

   The effects are SVG filters inside the files. The browser renders an <img>
   once and then just moves the picture, which is far cheaper than CSS
   `filter`, which it re-runs on every frame while you drag.

2. Fabrics: each photo is cropped and shrunk to the size it is drawn at and
   written to assets/patterns/tiles/. The originals are never touched.

Needs rsvg-convert (brew install librsvg) and Pillow.
Run from the project root after adding or changing a drawing or a fabric:
    python3 tools/build_assets.py
"""

import pathlib
import re
import subprocess
import tempfile

from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "assets"
CUT = SRC / "cut"
TILES = SRC / "patterns" / "tiles"

PX_PER_UNIT = 8  # render resolution for finding the ink: pixels per viewBox unit (mm)
PAD = 4          # room around the ink for halos and blur, in viewBox units

# Palette: white paper and black ink (keep in step with style.css).
PAPER = "#ffffff"
INK = "#000000"      # the drawings are scanned in #2b0000; recoloured to this
GREY = "#2a2a2a"

# The name is the other way round: white ink on a dark halo, so it stands out
# against the dark wash behind it (see .wash in style.css).
NAME_COLOURS = dict(ink="#ffffff", halo="#000000", soft="#000000")
LINE_COLOURS = dict(ink=INK, halo=PAPER, soft=GREY)

# Fabric photos: how much to shrink each one (sets how big the plaid looks on
# screen) and how much to crop off the right edge (tartan_1 has a stock watermark there).
FABRICS = {
    "Ballantrae_Orange_Flat.jpg": dict(scale=0.5),
    "Barraglom_Plaid_Red_Flat.jpg": dict(scale=0.65),
    "CockburnMuted_863_1173_A01_FLAT-Neal-Byrne-Photography.jpg": dict(scale=0.26),
    "Fenwick_Olive_Flat.jpg": dict(scale=0.45),
    "plaid-grey.jpg": dict(scale=0.85),
    "plaid-ochre.jpg": dict(scale=0.95),
    "tartan_1.jpg": dict(scale=0.55, crop_right=0.07),
}

# Filters, in drawing units (mm). Each variant draws the artwork via <use>, so
# the path data is only stored once per file.
def filters(c):
  return {
    "halo": f"""
    <filter id="halo" x="-10%" y="-10%" width="120%" height="120%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="0.9" result="fat"/>
      <feGaussianBlur in="fat" stdDeviation="1" result="soft"/>
      <feFlood flood-color="{c['halo']}"/>
      <feComposite in2="soft" operator="in"/>
    </filter>""",
    "frontHalo": f"""
    <filter id="frontHalo" x="-10%" y="-10%" width="120%" height="120%">
      <feOffset in="SourceAlpha" dx="2" dy="1.4" result="shifted"/>
      <feMerge result="both"><feMergeNode in="SourceAlpha"/><feMergeNode in="shifted"/></feMerge>
      <feMorphology in="both" operator="dilate" radius="1" result="fat"/>
      <feGaussianBlur in="fat" stdDeviation="2.2" result="soft"/>
      <feComponentTransfer in="soft" result="strong"><feFuncA type="linear" slope="1.6"/></feComponentTransfer>
      <feFlood flood-color="{c['halo']}"/>
      <feComposite in2="strong" operator="in"/>
    </filter>""",
    "soft": f"""
    <filter id="soft" x="-15%" y="-15%" width="130%" height="130%">
      <feFlood flood-color="{c['soft']}"/>
      <feComposite in2="SourceAlpha" operator="in"/>
      <feGaussianBlur stdDeviation="2"/>
    </filter>""",
    "mid": """
    <filter id="mid" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="0.6"/>
    </filter>""",
  }

VARIANTS = {
    "halo": ["halo"],                     # halo under the art
    "front": ["frontHalo"],               # stronger halo, then the art
    "soft": ["soft"],                     # only the blurred grey copy
    "mid": ["mid"],                       # only the slightly blurred copy
}


def round_numbers(text):
    """Inkscape writes 6+ decimals; 2 is plenty for millimetres."""
    return re.sub(r"-?\d+\.\d{3,}", lambda m: f"{float(m.group()):.2f}".rstrip("0").rstrip("."), text)


def build_drawing(svg):
    text = svg.read_text()
    vx, vy, vw, vh = (float(v) for v in re.search(r'viewBox="([^"]+)"', text).group(1).split())

    with tempfile.NamedTemporaryFile(suffix=".png") as png:
        subprocess.run(
            ["rsvg-convert", "-w", str(int(vw * PX_PER_UNIT)), "-b", "white", str(svg), "-o", png.name],
            check=True,
        )
        left, top, right, bottom = ImageOps.invert(Image.open(png.name).convert("L")).getbbox()

    x = vx + left / PX_PER_UNIT - PAD
    y = vy + top / PX_PER_UNIT - PAD
    w = (right - left) / PX_PER_UNIT + 2 * PAD
    h = (bottom - top) / PX_PER_UNIT + 2 * PAD

    # Keep only the drawing itself: everything inside <svg>, minus editor metadata.
    body = re.search(r"<svg[^>]*>(.*)</svg>", text, flags=re.S).group(1)
    body = re.sub(r"<sodipodi:namedview.*?(</sodipodi:namedview>|/>)", "", body, flags=re.S)
    body = re.sub(r"<metadata.*?</metadata>", "", body, flags=re.S)
    body = re.sub(r'\s(inkscape|sodipodi):[\w-]+="[^"]*"', "", body)
    colours = NAME_COLOURS if svg.stem.startswith("name") else LINE_COLOURS
    body = round_numbers(body).strip().replace("#2b0000", colours["ink"])
    FILTERS = filters(colours)

    head = (
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
        f'width="{w:.2f}" height="{h:.2f}" viewBox="{x:.2f} {y:.2f} {w:.2f} {h:.2f}">'
    )
    name = svg.stem
    (CUT / f"{name}.svg").write_text(f"{head}\n{body}\n</svg>\n")

    for variant, layers in VARIANTS.items():
        defs = "".join(FILTERS[f] for f in layers)
        uses = "".join(f'\n  <use href="#art" xlink:href="#art" filter="url(#{f})"/>' for f in layers)
        art_visible = variant in ("halo", "front")
        doc = (
            f"{head}\n  <defs>{defs}\n  <g id=\"art\">\n{body}\n  </g>\n  </defs>{uses}"
            + ('\n  <use href="#art" xlink:href="#art"/>' if art_visible else "")
            + "\n</svg>\n"
        )
        (CUT / f"{name}.{variant}.svg").write_text(doc)
    print(f"{svg.name:14s} {w:6.1f} x {h:6.1f} mm")


def build_tiles():
    for fname, opts in FABRICS.items():
        im = Image.open(SRC / "patterns" / fname).convert("RGB")
        crop = opts.get("crop_right", 0)
        if crop:
            im = im.crop((0, 0, round(im.width * (1 - crop)), im.height))
        size = (round(im.width * opts["scale"]), round(im.height * opts["scale"]))
        im = im.resize(size, Image.LANCZOS)
        out = TILES / (pathlib.Path(fname).stem.split("_863")[0] + ".jpg")
        im.save(out, quality=84, optimize=True, progressive=True)
        print(f"{out.name:32s} {size[0]}x{size[1]}  {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    CUT.mkdir(exist_ok=True)
    TILES.mkdir(exist_ok=True)
    for old in CUT.glob("*.svg"):
        old.unlink()
    for svg in sorted(SRC.glob("*.svg")):
        build_drawing(svg)
    build_tiles()
