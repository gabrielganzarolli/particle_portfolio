#!/usr/bin/env python3
"""
Puts the status bar of scripts/statusbar.py on the phones of figures that were
composed already (compose-case-art.py's layout: phones of one size in a row,
centred on a 3400 x 2353 canvas), without the captures they were cut from.

  python3 scripts/restamp-status-bar.py

Each figure's phones are in FIGURES: (file, phone count, outer size, gap). Only
the band of the screen around the status bar is touched.
"""
import importlib.util
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, HERE / file)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


art = load('art', 'compose-case-art.py')
bar = load('bar', 'statusbar.py')
ROOT = HERE.parent / 'src' / 'images'

FIGURES = [
    ('selecao-de-premios/02-campaign-home.jpg', 3, (780, 1713), 240),
    ('selecao-de-premios/03-spin-and-draws.jpg', 2, art.PHONE, art.GAP),
    ('selecao-de-premios/04-how-it-works.jpg', 2, art.PHONE, art.GAP),
    ('selecao-de-premios/05-progression.jpg', 2, art.PHONE, art.GAP),
]


def restamp(path, n, outer, gap):
    img = Image.open(path).convert('RGB')
    ow, oh = outer
    k = ow / art.PHONE[0]
    bz = round(art.BEZEL * k)
    inner = (ow - 2 * bz, oh - 2 * bz)
    total = n * ow + (n - 1) * gap
    x0 = (img.width - total) // 2
    y = (img.height - oh) // 2
    band = round(inner[0] * 0.16)
    mask = art.rounded_mask(inner, round(art.R_IN * k)).crop((0, 0, inner[0], band))
    for i in range(n):
        at = (x0 + i * (ow + gap) + bz, y + bz)
        screen = img.crop((*at, at[0] + inner[0], at[1] + band))
        img.paste(bar.apply(screen), at, mask)
    img.save(path, quality=90, optimize=True)


def main():
    for rel, n, outer, gap in FIGURES:
        restamp(ROOT / rel, n, outer, gap)
        print(rel)


if __name__ == '__main__':
    main()
