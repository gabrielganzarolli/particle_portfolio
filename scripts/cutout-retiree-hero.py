#!/usr/bin/env python3
"""
The Retiree Hub cover without its panel: the phone alone on the page, cut
off at the bottom by a thin white line across the whole figure.

  python3 scripts/cutout-retiree-hero.py <01-hero.jpg> <out.webp>

The source is the composed cover (3400 x 2789, phone on a blurred grey
panel; in git history as src/images/retiree-hub/01-hero.jpg). The
phone's outer edge was measured on it: x 1046 to 2353 from
y 343, corners of about 180px. Everything outside that shape becomes
transparent; the line is LINE px thick on the bottom edge. Needs Pillow.
"""
import sys
from PIL import Image, ImageDraw

BOX = (1046, 343, 2353)  # left, top, right of the phone's outer edge
RADIUS = 180
LINE = 7
SS = 4  # supersampling for the mask's edge


def main():
    src, out = sys.argv[1], sys.argv[2]
    im = Image.open(src).convert('RGB')
    w, h = im.size
    left, top, right = BOX
    big = Image.new('L', (w * SS, h * SS), 0)
    ImageDraw.Draw(big).rounded_rectangle(
        (left * SS, top * SS, right * SS, (h + RADIUS * 2) * SS), RADIUS * SS, fill=255)
    mask = big.resize((w, h), Image.LANCZOS)
    rgba = im.convert('RGBA')
    rgba.putalpha(mask)
    ImageDraw.Draw(rgba).rectangle((0, h - LINE, w, h), fill=(255, 255, 255, 255))
    rgba.save(out, 'WEBP', quality=90, method=6)
    print(out, rgba.size)


if __name__ == '__main__':
    main()
