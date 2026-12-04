#!/usr/bin/env python3
"""
Composes case-study figures in the Mercado Play figures' style.

Measured off src/images/mercado-play-recommendations/:
  - the figure is 3400 x 2353;
  - two phones of the same size, 862 x 1826 px (78% of the height), 367 px
    apart, centred;
  - the background is the screens themselves, enlarged, heavily blurred and
    darkened (0-70 in brightness), with a grey floor light: it takes its colour
    from the content, it is not a separate tint;
  - complete phones: a dark bezel with a lighter rim and large rounded corners.

  python3 scripts/compose-case-art.py selecao-de-premios <screens-dir> <out-dir>

`<screens-dir>` holds the screens as exported from Figma (r02_1.png ...). Each
figure's screens are in LAYOUTS below. Needs Pillow.
"""
import importlib.util
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

_spec = importlib.util.spec_from_file_location('statusbar', Path(__file__).with_name('statusbar.py'))
statusbar = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(statusbar)

FIGURE = (3400, 2353)
PHONE = (862, 1826)  # outer size of a phone in a two-phone figure
GAP = 367
BEZEL = 30
# The phone's corners, at the 862 px phone, measured off the Mercado Play
# figures: the screen's, the bezel's outer edge and the rim just inside it.
R_IN = 104
R_OUT = 132
R_RIM = 129
# Where the status bar's clock sits, as a fraction of the screen's width from
# the top (its centre). Measured on the Mercado Play figures (the 819 px wide
# screen of 02-recommend): clock centre 7.8% (height 2.9%, from 6.3% of the
# width), icons centre 8.0% (ending 8.7% from the right edge), and the Dynamic
# Island between them, a black pill 30.9% of the width wide and 9.0% tall,
# centred, from 3.4% to 12.5% of the height, its centre (7.9%) in line with the
# clock. Without the island that height reads as too low, so every phone gets
# one (ISLAND). The Figma captures and the 06 recording have their clock at
# about 3.8%, so those start a band lower, in the page's own colour; the 03 and
# 07 recordings have theirs at 7.9%, as it is.
STATUS_BAR_AT = 0.078
FIGMA_BAR = 0.038
# The Dynamic Island: left, top, width and height, as fractions of the screen's
# width.
ISLAND = (0.347, 0.034, 0.309, 0.090)
# A screen with no status bar of its own (one that starts mid-scroll) starts
# below the island, as an app's content does below the safe area.
SAFE_TOP = ISLAND[1] + ISLAND[3] + 0.012


def island_box(iw):
    """The Dynamic Island's (left, top, width, height) in px on a screen `iw`
    wide."""
    l, t, w, h = ISLAND
    return round(iw * l), round(iw * t), round(iw * w), round(iw * h)


def rounded_mask(size, radius, ss=3):
    """An anti-aliased rounded rectangle mask, drawn larger and scaled down."""
    big = Image.new('L', (size[0] * ss, size[1] * ss), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, big.width - 1, big.height - 1), radius * ss, fill=255)
    return big.resize(size, Image.LANCZOS)


# The screenshots exported from Figma carry a light margin around the screen,
# peach or lilac, a few px wide and different on each side. Inside a phone it
# reads as a white border, so it is cut away before anything else.
MARGINS = ((240, 218, 205), (220, 216, 245))


def trim_margin(img, tol=16):
    """Cuts each side inward while most of the line is margin colour."""
    img = img.convert('RGB')
    px = img.load()
    w, h = img.size

    def is_margin(c):
        return any(all(abs(c[i] - m[i]) <= tol for i in range(3)) for m in MARGINS)

    def mostly_margin(points):
        points = list(points)
        return sum(is_margin(px[x, y]) for x, y in points) > 0.5 * len(points)

    left, top, right, bottom = 0, 0, w, h
    while left < w // 4 and mostly_margin((left, y) for y in range(0, h, 4)):
        left += 1
    while right > 3 * w // 4 and mostly_margin((right - 1, y) for y in range(0, h, 4)):
        right -= 1
    while top < h // 4 and mostly_margin((x, top) for x in range(left, right, 2)):
        top += 1
    while bottom > 3 * h // 4 and mostly_margin((x, bottom - 1) for x in range(left, right, 2)):
        bottom -= 1
    # One more pixel on every cut side: the margin's anti-aliased edge.
    return img.crop((left + (left > 0), top + (top > 0), right - (right < w), bottom - (bottom < h)))


def clean_corners(img):
    """The captures' own rounded corners are filled with the margin colour and
    an anti-aliased fringe; the phone has its own corners. Everything outside
    each corner's curve takes one colour, the average of a patch along that
    edge, above the status bar's clock and icons (or below the last content)."""
    px = img.load()
    w, h = img.size
    r = round(w * 0.08)

    def patch(x0, y0):
        region = img.crop((x0, y0, x0 + r, y0 + 8)).resize((1, 1), Image.BOX)
        return region.getpixel((0, 0))

    corners = (
        (r, r, patch(r, 2)), (r, w - r - 1, patch(w - 2 * r, 2)),
        (h - r - 1, r, patch(r, h - 10)), (h - r - 1, w - r - 1, patch(w - 2 * r, h - 10)),
    )
    for cy, cx, fill in corners:
        ys = range(0, cy + 1) if cy < h // 2 else range(cy, h)
        xs = range(0, cx + 1) if cx < w // 2 else range(cx, w)
        for y in ys:
            for x in xs:
                # Outside the curve, with a little room for the fringe.
                if (x - cx) ** 2 + (y - cy) ** 2 > (r - 3) ** 2:
                    px[x, y] = fill
    return img


def fit_screen(img, size, top=0, bar=FIGMA_BAR):
    """The screen at the phone's inner width, cut from `top` to the inner height.
    A screen shorter than the phone is continued with its own bottom colour.

    A screen shown from its top whose status bar sits higher than a phone's
    (`bar`, the clock's centre as a fraction of the width) starts a little
    lower, the band above filled with the colour of its own first rows. One
    without a status bar, or one shown from the middle (`top`), starts below the
    Dynamic Island (SAFE_TOP) so it does not sit under it."""
    img = img.convert('RGB')
    w, h = size
    img = clean_corners(img.resize((w, round(img.height * w / img.width)), Image.LANCZOS))
    # The page colour at the bottom-left corner, clear of any line or button.
    out = Image.new('RGB', size, img.getpixel((4, img.height - 12)))
    if bar is not None and top == 0:
        pad = round(w * (STATUS_BAR_AT - bar))
    else:
        pad = round(w * SAFE_TOP)
    if pad > 0:
        # The colour of the first rows, above the clock, averaged down to one
        # row and softened sideways so the texture does not streak.
        band = img.crop((0, top + 2, w, top + 12)).resize((w, 1), Image.BOX)
        band = band.resize((w // 16, 1), Image.BOX).resize((w, 1), Image.BILINEAR)
        out.paste(band.resize((w, pad), Image.BILINEAR), (0, 0))
    else:
        pad = 0
    out.paste(img.crop((0, top, w, min(img.height, top + h - pad))), (0, pad))
    return out


def phone(screen, outer):
    """A complete phone, RGBA, the size of `outer`; `screen` is fitted inside."""
    ow, oh = outer
    k = ow / PHONE[0]
    bz = round(BEZEL * k)
    inner = (ow - 2 * bz, oh - 2 * bz)
    out = Image.new('RGBA', outer, (0, 0, 0, 0))
    out.paste((70, 70, 76, 255), (0, 0), rounded_mask(outer, round(R_OUT * k)))
    rim = max(2, round(3 * k))
    out.paste(
        (16, 16, 18, 255),
        (rim, rim),
        rounded_mask((ow - 2 * rim, oh - 2 * rim), round(R_RIM * k)),
    )
    shown = fit_screen(screen, inner) if screen.size != inner else screen
    out.paste(statusbar.apply(shown), (bz, bz), rounded_mask(inner, round(R_IN * k)))
    il, it, iw_, ih_ = island_box(inner[0])
    out.paste((0, 0, 0, 255), (bz + il, bz + it), rounded_mask((iw_, ih_), ih_ // 2))
    return out


def ambient(canvas, placed):
    """The background: the screens, enlarged around where they sit, blurred and
    darkened, with a grey floor light — how the Mercado Play figures are lit."""
    bg = Image.new('RGB', canvas, (0, 0, 0))
    for img, (x, y, w, h) in placed:
        big = img.convert('RGB').resize((round(w * 1.7), round(h * 1.25)), Image.LANCZOS)
        bg.paste(big, (x + w // 2 - big.width // 2, y + h // 2 - big.height // 2))
    bg = bg.filter(ImageFilter.GaussianBlur(170))
    bg = ImageEnhance.Brightness(bg).enhance(0.30)
    bg = ImageEnhance.Color(bg).enhance(0.75)

    floor = Image.new('L', canvas, 0)
    ImageDraw.Draw(floor).ellipse((-400, canvas[1] - 520, canvas[0] + 400, canvas[1] + 520), fill=255)
    floor = floor.filter(ImageFilter.GaussianBlur(220)).point(lambda v: int(v * 0.16))
    bg.paste((150, 150, 152), (0, 0), floor)

    # Darker towards the top corners, as on the Mercado Play figures.
    shade = Image.new('L', canvas, 0)
    ImageDraw.Draw(shade).rectangle((0, 0, canvas[0], canvas[1] // 3), fill=255)
    shade = shade.filter(ImageFilter.GaussianBlur(260)).point(lambda v: int(v * 0.55))
    bg.paste((0, 0, 0), (0, 0), shade)
    return bg


def figure(screens, outer=PHONE, gap=GAP, canvas=FIGURE):
    """Phones of one size in a row, centred. `screens` are (image, top, bar)
    triples."""
    n = len(screens)
    total = n * outer[0] + (n - 1) * gap
    x0 = (canvas[0] - total) // 2
    y = (canvas[1] - outer[1]) // 2
    placed = [(img, (x0 + i * (outer[0] + gap), y, outer[0], outer[1])) for i, (img, _, _) in enumerate(screens)]
    board = ambient(canvas, placed)
    k = outer[0] / PHONE[0]
    bz = round(BEZEL * k)
    for (img, top, bar), (_, (x, y, w, h)) in zip(screens, placed):
        inner = (w - 2 * bz, h - 2 * bz)
        p = phone(fit_screen(img, inner, top, bar), outer)
        board.paste(p, (x, y), p)
    return board


# Figure -> screens as (file, top offset in px at the phone's inner width,
# options). Options: `cut_top`, rows of the source to drop (after the margin is
# cut); `bar`, the clock's centre as a fraction of the width, None for a capture
# that does not start with a status bar (the default is the Figma captures').
LAYOUTS = {
    'selecao-de-premios': {
        # The cover (01-main) stays the campaign's own banner, as it is.
        # The campaign home: the spin, the countdown, and the programme sheet.
        # Three phones, so narrower than a pair. The height is where the left
        # capture (the longest) ends cleanly after its card, so the shortest
        # (the middle one, 1524 px at this width) does not leave a blank space
        # under it; the programme sheet's "Ir para Minhas Vantagens" button is
        # still whole. The middle capture is a scrolled crop with no status bar
        # of its own, so it starts below the Dynamic Island.
        '02-campaign-home': {
            'outer': (780, 1713), 'gap': 240,
            'screens': [('r02_3.png', 0), ('r02_2.png', 0, {'bar': None}), ('r02_1.png', 0)],
        },
        # The spin, and the draws a customer is in.
        '03-spin-and-draws': {'screens': [('r03_1.png', 0), ('r03_2.png', 0)]},
        # How the mechanic works, in the flow itself.
        # The second capture starts mid-scroll: its first 22 rows are the
        # bottom of the image above the card, and it has no status bar.
        '04-how-it-works': {'screens': [('r04_4.png', 0), ('r04_3.png', 0, {'cut_top': 22, 'bar': None})]},
        # One long screen shown as its top and its lower half. The second phone
        # starts just above the campaign banner (row 528 of the capture, about
        # 1361 px at the phone's width), so its title is not cut through.
        '05-progression': {'screens': [('r05_1.png', 0), ('r05_1.png', 1361)]},
    },
}


def main():
    case, src, dst = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    dst.mkdir(parents=True, exist_ok=True)
    for name, spec in LAYOUTS[case].items():
        screens = []
        for entry in spec['screens']:
            opts = entry[2] if len(entry) > 2 else {}
            img = trim_margin(Image.open(src / entry[0]))
            if opts.get('cut_top'):
                img = img.crop((0, opts['cut_top'], img.width, img.height))
            screens.append((img, entry[1], opts.get('bar', FIGMA_BAR)))
        out = figure(screens, spec.get('outer', PHONE), spec.get('gap', GAP))
        out.save(dst / f'{name}.jpg', quality=90, optimize=True)
        print(name, out.size)


if __name__ == '__main__':
    main()
