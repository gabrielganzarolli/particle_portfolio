"""
The status bar every phone mockup carries: the clock "9:41" on the left and
the signal, wifi and battery on the right, drawn the way the Mercado Play
figures have them.

The glyphs are cut out of the Mercado Play figure (02-recommend, left phone,
whose screen is 814 px wide) as alpha masks in scripts/statusbar/, so their
shapes are the real ones and are scaled with the screen. Where they sit is
measured on that figure, as fractions of the screen's width:

  clock   left edge 13.9%
  icons   from 72.2% to 91.8%
  both    centred 7.8% from the top, in line with the Dynamic Island

apply() paints out whatever clock and icons the capture had (each row of the
zone takes the page colour from a clear column beside it, between the zone and
the island) and draws these in white, or in near-black on a light screen.
"""
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).with_name('statusbar')
TEMPLATE_W = 814  # width of the Mercado Play screen the glyphs were cut from
TOP = 0.078  # the clock's centre, as a fraction of the screen's width
CLOCK_LEFT = 0.1388
ICONS_LEFT = 0.7224
# The zones painted out, (left, right) as fractions of the width, and the sample
# column each takes its row colour from: just beside the zone, clear of the
# Dynamic Island (0.347 to 0.656). The zones are as narrow as the captures'
# own clocks and icons (about 0.05 to 0.20, and 0.76 to 0.95 of the width) so
# as little as possible of the page under them is touched.
CLOCK_ZONE, CLOCK_SAMPLE = (0.02, 0.26), 0.268
ICONS_ZONE, ICONS_SAMPLE = (0.72, 0.99), 0.712
HALF = 0.036  # half the zones' height, as a fraction of the width
LIGHT = (24, 24, 26)

_cache = {}


def _glyph(name):
    if name not in _cache:
        a = Image.open(HERE / f'{name}.png').convert('L')
        ys, xs = np.where(np.asarray(a) > 60)
        # Cut to the glyph, so it can be placed by its own edges.
        a = a.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        # The figure's JPEG left a faint haze around the glyphs: below 10% is
        # background.
        _cache[name] = a.point(lambda v: 0 if v < 26 else min(255, round((v - 26) * 255 / 229)))
    return _cache[name]


def is_light(img):
    """Whether the screen is light where the status bar is."""
    w, h = img.size
    y = round(w * TOP)
    box = img.crop((round(w * 0.33), y - 2, round(w * 0.34), y + 2)).convert('L').resize((1, 1), Image.BOX)
    return box.getpixel((0, 0)) > 150


def apply(img, light=None):
    """`img`, a screen, with the status bar replaced. Returns a new RGB image."""
    img = img.convert('RGB')
    w, h = img.size
    light = is_light(img) if light is None else light
    px = np.asarray(img).copy()
    cy = round(w * TOP)
    y0, y1 = max(0, cy - round(w * HALF)), min(h, cy + round(w * HALF))
    for (a, b), s in ((CLOCK_ZONE, CLOCK_SAMPLE), (ICONS_ZONE, ICONS_SAMPLE)):
        xa, xb, xs = round(w * a), round(w * b), round(w * s)
        px[y0:y1, xa:xb] = px[y0:y1, xs:xs + 1]
    out = Image.fromarray(px)
    draw(out, (0, 0), w, light)
    return out


def draw(layer, at, w, light):
    """Draws the clock and the icons on `layer` (RGB, or RGBA to draw them on a
    transparent layer), for a screen `w` wide whose top-left is at `at`."""
    ink = LIGHT if light else (255, 255, 255)
    if layer.mode == 'RGBA':
        ink = (*ink, 255)
    k = w / TEMPLATE_W
    cy = round(w * TOP)
    for name, left in (('clock', CLOCK_LEFT), ('icons', ICONS_LEFT)):
        g = _glyph(name)
        size = (max(1, round(g.width * k)), max(1, round(g.height * k)))
        mask = g.resize(size, Image.LANCZOS)
        layer.paste(ink, (at[0] + round(w * left), at[1] + cy - size[1] // 2), mask)


def erase_filter(w, cy):
    """The same erasing as apply() as an ffmpeg `geq` filter for planes g, b, r
    of a screen `w` wide whose status bar is centred `cy` px from the top (for a
    recording, where each frame must be done as it plays). A recording's page
    can scroll under the bar, so each column of a zone is filled from the rows
    just above and below it (mixed by distance) instead of from the side, which
    would drag a line of text across the zone."""
    ya, yb = cy - round(w * HALF), cy + round(w * HALF)
    xa, xb = round(w * CLOCK_ZONE[1]), round(w * ICONS_ZONE[0])
    xl, xr = round(w * CLOCK_ZONE[0]), round(w * ICONS_ZONE[1])

    def plane(c):
        fill = f"({c}(X,{ya - 1})*({yb}-Y)+{c}(X,{yb + 1})*(Y-{ya}))/{yb - ya}"
        return f"if(between(Y,{ya},{yb}),if(between(X,{xl},{xa})+between(X,{xb},{xr}),{fill},{c}(X,Y)),{c}(X,Y))"
    return f"geq=g='{plane('g')}':b='{plane('b')}':r='{plane('r')}'"
