#!/usr/bin/env python3
"""
Composes the case-study figures: phone screens on one shared artboard.

Every figure on the case pages uses the same artboard so the images read as one
set: the page's own background colour (#07060c) with a soft glow behind the
phones and a faint floor light, complete phones (a dark bezel and a shadow), and
the screens at their native width. The Mercado Play figures were made this way
by hand; this makes the same artboard from the screens exported out of Figma.

  python3 scripts/compose-case-art.py selecao-de-premios <screens-dir> <out-dir>

`<screens-dir>` holds the screens as exported from Figma (r02_1.png ...). The
layout of each figure is in LAYOUTS below: which screens, in what order, and the
glow colour of the case. Needs Pillow.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

CANVAS = (3400, 2353)  # the Mercado Play figures' size
PAGE_BG = (7, 6, 11)  # --bg in src/styles.css
PHONE_W = 520  # screen width on the artboard: close to the screens' own size
PHONE_MAX_H = 1120
BEZEL = 18
GAP = 300


def rounded_mask(size, radius, ss=3):
    """An anti-aliased rounded rectangle mask, drawn larger and scaled down."""
    big = Image.new('L', (size[0] * ss, size[1] * ss), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, big.width - 1, big.height - 1), radius * ss, fill=255)
    return big.resize(size, Image.LANCZOS)


def crop_screen(img, top_px=0, height=None):
    """The screen scaled to PHONE_W wide, cut to the phone's height from `top_px`."""
    img = img.convert('RGB')
    scale = PHONE_W / img.width
    img = img.resize((PHONE_W, round(img.height * scale)), Image.LANCZOS)
    h = min(height or PHONE_MAX_H, PHONE_MAX_H, img.height - top_px)
    return img.crop((0, top_px, PHONE_W, top_px + h))


def phone(screen):
    """A complete phone: bezel, screen with rounded corners, soft shadow. RGBA."""
    w, h = screen.size
    ow, oh = w + 2 * BEZEL, h + 2 * BEZEL
    pad = 120  # room for the shadow
    out = Image.new('RGBA', (ow + 2 * pad, oh + 2 * pad), (0, 0, 0, 0))

    outer = rounded_mask((ow, oh), 80)
    shadow = Image.new('L', out.size, 0)
    shadow.paste(outer.point(lambda v: int(v * 0.75)), (pad, pad + 36))
    shadow = shadow.filter(ImageFilter.GaussianBlur(46))
    out.paste((0, 0, 0, 255), (0, 0), shadow)

    rim = Image.new('RGBA', (ow, oh), (66, 66, 72, 255))
    out.paste(rim, (pad, pad), outer)
    inner_outer = rounded_mask((ow - 4, oh - 4), 78)
    body = Image.new('RGBA', (ow - 4, oh - 4), (17, 17, 19, 255))
    out.paste(body, (pad + 2, pad + 2), inner_outer)
    out.paste(screen, (pad + BEZEL, pad + BEZEL), rounded_mask((w, h), 62))
    return out, pad


def artboard(glow):
    """The page background with a glow behind the phones and a floor light."""
    flat = Image.new('RGB', CANVAS, PAGE_BG)
    img = flat.copy()

    def blob(box, blur, color, alpha):
        layer = Image.new('L', CANVAS, 0)
        ImageDraw.Draw(layer).ellipse(box, fill=255)
        layer = layer.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * alpha))
        img.paste(color, (0, 0), layer)

    cx, cy = CANVAS[0] // 2, CANVAS[1] // 2
    blob((cx - 1250, cy - 650, cx + 1250, cy + 650), 380, glow, 0.20)
    blob((cx - 1500, CANVAS[1] - 420, cx + 1500, CANVAS[1] + 240), 260, (150, 150, 158), 0.10)
    # The glow dies out before the edges, so the figure has no visible border
    # against the page: at the edge the pixel is exactly the page's colour.
    keep = Image.new('L', CANVAS, 0)
    ImageDraw.Draw(keep).rectangle((330, 330, CANVAS[0] - 330, CANVAS[1] - 330), fill=255)
    keep = keep.filter(ImageFilter.GaussianBlur(170))
    return Image.composite(img, flat, keep)


def compose(phones, glow):
    """`phones` is a list of already-cut screens, laid out in a row, centred."""
    board = artboard(glow)
    made = [phone(p) for p in phones]
    widths = [m.width - 2 * pad for m, pad in made]
    total = sum(widths) + GAP * (len(made) - 1)
    x = (CANVAS[0] - total) // 2
    for (m, pad), w in zip(made, widths):
        h = m.height - 2 * pad
        board.paste(m, (x - pad, (CANVAS[1] - h) // 2 - pad), m)
        x += w + GAP
    return board


# Figure -> [(screen file, top offset in px at PHONE_W, optional height)]
LAYOUTS = {
    'selecao-de-premios': {
        'glow': (255, 112, 28),  # the campaign's orange
        'figures': {
            # The campaign home: the spin, the countdown, and the programme sheet.
            '02-campaign-home': [('r02_3.png',), ('r02_2.png',), ('r02_1.png',)],
            # The spin, and the draws a customer is in.
            '03-spin-and-draws': [('r03_1.png',), ('r03_2.png',)],
            # How the mechanic works, in the flow itself.
            '04-how-it-works': [('r04_4.png',), ('r04_3.png',)],
            # One long screen shown as its top and its lower half (it is 1300 px
            # at 316 px wide, the lowest-resolution source of the set).
            '05-progression': [('r05_1.png', 0, 1100), ('r05_1.png', 1010, 1100)],
        },
    },
}


def main():
    case, src, dst = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    spec = LAYOUTS[case]
    dst.mkdir(parents=True, exist_ok=True)
    for name, screens in spec['figures'].items():
        cut = []
        for entry in screens:
            file = entry[0]
            top = entry[1] if len(entry) > 1 else 0
            height = entry[2] if len(entry) > 2 else None
            cut.append(crop_screen(Image.open(src / file), top, height))
        out = compose(cut, spec['glow'])
        out.save(dst / f'{name}.jpg', quality=90, optimize=True)
        print(name, out.size)


if __name__ == '__main__':
    main()
