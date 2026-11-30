#!/usr/bin/env python3
"""
Composes the case-study figures: phone screens on one shared artboard.

Every figure on the case pages uses the same artboard so the images read as one
set: the page's own background colour (#07060c) with a soft glow behind the
phones and a faint floor light that die out before the edges, and complete
phones (a dark bezel and a shadow). The phones are as large as on the Mercado
Play figures, whose phones fill about 78% of the figure's height.

  python3 scripts/compose-case-art.py selecao-de-premios <screens-dir> <out-dir>

`<screens-dir>` holds the screens as exported from Figma (r02_1.png ...) and, for
the flat pieces, the campaign banner (banner.jpg). The
layout of each figure is in LAYOUTS below: which screens, in what order, the
canvas and the size of the phones, and the glow colour of the case. The screens
are around 500 px wide, so on the 3400 px artboard they are enlarged about 1.6
times; on the page the figure is shown at under 1000 px, so that is not visible.
Needs Pillow.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

FIGURE = (3400, 2353)  # the Mercado Play figures' size
HERO = (3400, 2789)  # and its cover's
PAGE_BG = (7, 6, 11)  # --bg in src/styles.css
FILL = 0.78  # the phones' share of the figure's height, as on Mercado Play


def rounded_mask(size, radius, ss=3):
    """An anti-aliased rounded rectangle mask, drawn larger and scaled down."""
    big = Image.new('L', (size[0] * ss, size[1] * ss), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, big.width - 1, big.height - 1), radius * ss, fill=255)
    return big.resize(size, Image.LANCZOS)


def crop_screen(img, width, max_h, top_px=0, height=None):
    """The screen scaled to `width`, cut to the phone's height from `top_px`."""
    img = img.convert('RGB')
    img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    h = min(height or max_h, max_h, img.height - top_px)
    return img.crop((0, top_px, width, top_px + h))


def phone(screen, u):
    """A complete phone: bezel, screen with rounded corners, soft shadow. `u` is
    the phone's scale, 1.0 at the size of the two-phone figures."""
    w, h = screen.size
    bz = round(28 * u)
    ow, oh = w + 2 * bz, h + 2 * bz
    pad = round(190 * u)  # room for the shadow
    out = Image.new('RGBA', (ow + 2 * pad, oh + 2 * pad), (0, 0, 0, 0))

    outer = rounded_mask((ow, oh), round(124 * u))
    shadow = Image.new('L', out.size, 0)
    shadow.paste(outer.point(lambda v: int(v * 0.75)), (pad, pad + round(56 * u)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(72 * u))
    out.paste((0, 0, 0, 255), (0, 0), shadow)

    out.paste(Image.new('RGBA', (ow, oh), (66, 66, 72, 255)), (pad, pad), outer)
    inset = max(2, round(3 * u))
    out.paste(
        Image.new('RGBA', (ow - 2 * inset, oh - 2 * inset), (17, 17, 19, 255)),
        (pad + inset, pad + inset),
        rounded_mask((ow - 2 * inset, oh - 2 * inset), round(121 * u)),
    )
    out.paste(screen, (pad + bz, pad + bz), rounded_mask((w, h), round(96 * u)))
    return out, pad


def artboard(canvas, glow):
    """The page background with a glow behind the phones and a floor light."""
    flat = Image.new('RGB', canvas, PAGE_BG)
    img = flat.copy()

    def blob(box, blur, color, alpha):
        layer = Image.new('L', canvas, 0)
        ImageDraw.Draw(layer).ellipse(box, fill=255)
        layer = layer.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * alpha))
        img.paste(color, (0, 0), layer)

    cx, cy = canvas[0] // 2, canvas[1] // 2
    blob((cx - 1250, cy - 650, cx + 1250, cy + 650), 380, glow, 0.20)
    blob((cx - 1500, canvas[1] - 420, cx + 1500, canvas[1] + 240), 260, (150, 150, 158), 0.10)
    # The glow dies out before the edges, so the figure has no visible border
    # against the page: at the edge the pixel is exactly the page's colour.
    keep = Image.new('L', canvas, 0)
    ImageDraw.Draw(keep).rectangle((330, 330, canvas[0] - 330, canvas[1] - 330), fill=255)
    keep = keep.filter(ImageFilter.GaussianBlur(170))
    return Image.composite(img, flat, keep)


def card(canvas, img, glow, width):
    """One flat piece (a campaign banner) on the artboard, with rounded corners
    and the same shadow and glow as the phones."""
    board = artboard(canvas, glow)
    img = img.convert('RGB')
    img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    w, h = img.size
    pad = 200
    out = Image.new('RGBA', (w + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
    mask = rounded_mask((w, h), 96)
    shadow = Image.new('L', out.size, 0)
    shadow.paste(mask.point(lambda v: int(v * 0.7)), (pad, pad + 56))
    shadow = shadow.filter(ImageFilter.GaussianBlur(72))
    out.paste((0, 0, 0, 255), (0, 0), shadow)
    out.paste(img, (pad, pad), mask)
    board.paste(out, ((canvas[0] - w) // 2 - pad, (canvas[1] - h) // 2 - pad), out)
    return board


def compose(canvas, phones, glow, u, gap):
    """`phones` is a list of already-cut screens, laid out in a row, centred."""
    board = artboard(canvas, glow)
    made = [phone(p, u) for p in phones]
    widths = [m.width - 2 * pad for m, pad in made]
    total = sum(widths) + gap * (len(made) - 1)
    x = (canvas[0] - total) // 2
    for (m, pad), w in zip(made, widths):
        h = m.height - 2 * pad
        board.paste(m, (x - pad, (canvas[1] - h) // 2 - pad), m)
        x += w + gap
    return board


# Figure -> screens as (file, top offset in px at the phone's width, height).
# `w` is the screen width on the artboard (800 for two phones, less for three);
# `canvas` defaults to FIGURE.
LAYOUTS = {
    'selecao-de-premios': {
        'glow': (255, 112, 28),  # the campaign's orange
        'figures': {
            # The cover: the spin, the campaign's own screen, as the one phone.
            '01-main': {'canvas': HERO, 'w': 820, 'screens': [('r03_1.png',)]},
            # Right after the cover: the campaign's own key visual, large.
            '00-campaign': {'card': 'banner.jpg', 'card_w': 2900},
            # The campaign home: the spin, the countdown, and the programme sheet.
            '02-campaign-home': {'w': 640, 'gap': 200, 'screens': [('r02_3.png',), ('r02_2.png',), ('r02_1.png',)]},
            # The spin, and the draws a customer is in.
            '03-spin-and-draws': {'screens': [('r03_1.png',), ('r03_2.png',)]},
            # How the mechanic works, in the flow itself.
            '04-how-it-works': {'screens': [('r04_4.png',), ('r04_3.png',)]},
            # One long screen shown as its top and its lower half (it is 1300 px
            # at 316 px wide, the lowest-resolution source of the set).
            '05-progression': {'screens': [('r05_1.png', 0), ('r05_1.png', 1560)]},
        },
    },
}


def main():
    case, src, dst = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    spec = LAYOUTS[case]
    dst.mkdir(parents=True, exist_ok=True)
    for name, fig in spec['figures'].items():
        canvas = fig.get('canvas', FIGURE)
        if 'card' in fig:
            out = card(canvas, Image.open(src / fig['card']), spec['glow'], fig['card_w'])
            out.save(dst / f'{name}.jpg', quality=90, optimize=True)
            print(name, out.size)
            continue
        w = fig.get('w', 800)
        u = w / 800
        bz = round(28 * u)
        max_h = round(canvas[1] * FILL) - 2 * bz
        cut = []
        for entry in fig['screens']:
            top = entry[1] if len(entry) > 1 else 0
            cut.append(crop_screen(Image.open(src / entry[0]), w, max_h, top))
        out = compose(canvas, cut, spec['glow'], u, fig.get('gap', 260))
        out.save(dst / f'{name}.jpg', quality=90, optimize=True)
        print(name, out.size)


if __name__ == '__main__':
    main()
