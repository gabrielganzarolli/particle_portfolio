#!/usr/bin/env python3
"""
Cuts each phone out of the composed case figures (compose-case-art.py,
compose-retiree-hub.py and the Mercado Play originals) into its own image with
a transparent surround, so the case page can place the phones on its own
background and move them one by one.

  python3 scripts/extract-phones.py

Reads src/images/<case>/<figure>.jpg and writes
src/images/<case>/<figure>-<n>.webp, n counted from 1, left to right. The
boxes are each phone's outer edge in the 3400 px figure, from the composing
scripts' geometry and checked against the pixels. Needs Pillow.
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent / 'src' / 'images'
R_OUT = 132  # the bezel's outer corner at an 862 px phone (compose-case-art.py)

PAIR = lambda y, h, xs=(654, 1883), w=862: [(x, y, x + w, y + h) for x in xs]

BOXES = {
    'retiree-hub': {
        '06-why-bother': PAIR(231, 1890),
        '07-status-timeline': PAIR(231, 1890),
    },
    'selecao-de-premios': {
        '02-campaign-home': PAIR(320, 1713, xs=(290, 1310, 2330), w=780),
        '03-spin-and-draws': PAIR(263, 1826),
        '04-how-it-works': PAIR(263, 1826),
        '05-progression': PAIR(263, 1826),
    },
    # The originals the other figures were measured from: a hair larger.
    'mercado-play-recommendations': {
        '02-recommend': PAIR(262, 1829, xs=(654, 1880), w=866),
        '03-print-search': PAIR(262, 1829, xs=(654, 1880), w=866),
        '04-feedback': PAIR(262, 1829, xs=(654, 1880), w=866),
        '05-saved-with-origin': PAIR(262, 1829, xs=(654, 1880), w=866),
    },
}


def mask(size, radius, inset=1, ss=4):
    """The phone's outline, anti-aliased, a pixel inside the edge so none of
    the old background comes along."""
    w, h = size
    big = Image.new('L', (w * ss, h * ss), 0)
    ImageDraw.Draw(big).rounded_rectangle(
        (inset * ss, inset * ss, (w - inset) * ss - 1, (h - inset) * ss - 1), radius * ss, fill=255
    )
    return big.resize(size, Image.LANCZOS)


def main():
    for case, figures in BOXES.items():
        for name, boxes in figures.items():
            src = Image.open(ROOT / case / f'{name}.jpg').convert('RGB')
            for i, box in enumerate(boxes, 1):
                phone = src.crop(box).convert('RGBA')
                w = box[2] - box[0]
                # The Mercado Play originals have a rounder corner and a thinner
                # rim that sits right on the edge.
                if case == 'mercado-play-recommendations':
                    phone.putalpha(mask(phone.size, 136, inset=0))
                else:
                    phone.putalpha(mask(phone.size, round(R_OUT * w / 862)))
                out = ROOT / case / f'{name}-{i}.webp'
                phone.save(out, quality=88, method=6)
                print(out.relative_to(ROOT), phone.size, out.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
