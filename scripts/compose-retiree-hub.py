#!/usr/bin/env python3
"""
Recomposes the Retiree Hub figures in the Mercado Play figures' style
(compose-case-art.py): complete phones with the Dynamic Island and the status
bar where a phone has it, on a background made of the screens themselves.

The screens are cut out of the figures that were there before (flat grey
background, phones with a pale frame, no island): each screen is a complete
capture about 880 px wide, so nothing is lost. The hero (01) is a single large
phone, as on 01-home of the Mercado Play case.

  python3 scripts/compose-retiree-hub.py <old-figures-dir> <out-dir>

`<old-figures-dir>` holds 01-hero.jpg, 02-step-by-step.jpg, 03-multi-select.jpg
and 06-why-bother.jpg as they were before this script (see git history); the
screens are regrouped (FIGURES below) and 07-status-timeline.jpg is new.
Needs Pillow and numpy.
"""
import importlib.util
import sys
from pathlib import Path

from PIL import Image

_spec = importlib.util.spec_from_file_location('art', Path(__file__).with_name('compose-case-art.py'))
art = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(art)

# Each screen's rectangle (left, top, right, bottom) in the old figure, measured
# on the white screen against the dark page. 02's right screen runs off the
# bottom of its figure (a long page): only its first rows are used.
SCREENS = {
    '02-step-by-step': [(629, 191, 1508, 2150), (1894, 194, 2770, 2352)],
    '03-multi-select': [(629, 194, 1505, 2141), (1894, 194, 2766, 2137)],
    '06-why-bother': [(629, 191, 1507, 2144), (1894, 201, 2770, 2134)],
}
INSET = 3  # px cut off each side: the captures' anti-aliased edge
# A little taller than the Mercado Play phone (1826): the screens are 2.22 times
# as tall as wide and move down a band so the status bar sits level with the
# island, which would cut the buttons at the bottom of every screen.
PHONE_OUTER = (art.PHONE[0], 1890)

# The hero: one phone, as large as on the Mercado Play's 01-home (1310 px wide,
# its top at 343 px, cut by the bottom of the canvas).
HERO_CANVAS = (3400, 2789)
HERO_OUTER = (1310, 2773)
HERO_AT = (1045, 343)
HERO_SCREEN = (1082, 389, 2300, 2789)


# The figures, each as the screens it shows, (old figure, 0 = left / 1 = right):
# regrouped so every figure shows what its chapter is about.
#   02  the field that asks for the benefit number + the step-by-step for finding
#       it (chapter 1, "A number nobody has memorised")
#   03  the multi-select picker + a benefit's details, with the last payment and
#       the beneficiary (chapter 2, "Nobody has exactly one benefit")
#   06  why link a benefit (before the chapters, after the overview)
#   07  the status timeline (chapter 3, "Saying 'wait' without losing anyone")
FIGURES = {
    '02-step-by-step': [('06-why-bother', 1), ('02-step-by-step', 1)],
    '03-multi-select': [('03-multi-select', 0), ('02-step-by-step', 0)],
    '06-why-bother': [('06-why-bother', 0)],
    '07-status-timeline': [('03-multi-select', 1)],
}


def figure(old, shots, name):
    screens = []
    for src, side in FIGURES[name]:
        x0, y0, x1, y1 = SCREENS[src][side]
        screens.append((shots[src].crop((x0 + INSET, y0 + INSET, x1 - INSET, y1 - INSET)), 0, art.FIGMA_BAR))
    return art.figure(screens, outer=PHONE_OUTER)


def hero(old):
    """The single large phone. The old capture has its own island, drawn over
    the screen, and its status bar sits under it (about 13% of the width from
    the top); the island is painted out, and the clock and the icons are moved
    up to where the status bar is on a phone, level with the island that
    art.phone() draws."""
    shot = Image.open(old / '01-hero.jpg').convert('RGB')
    scr = shot.crop(HERO_SCREEN)
    w, h = scr.size
    px = scr.load()

    def clear(box):
        # Each row of the box takes the page colour from a clear column of the
        # same row (x = 250: between the clock and the island).
        x0, y0, x1, y1 = box
        for y in range(y0, y1):
            c = px[250, y]
            for x in range(x0, x1):
                px[x, y] = c

    clock, icons = (50, 140, 190, 186), (1020, 140, 1195, 186)
    pieces = [(scr.crop(b), b) for b in (clock, icons)]
    clear((455, 36, 807, 150))  # the island
    clear(clock)
    clear(icons)
    shift = round(w * art.STATUS_BAR_AT) - (clock[1] + clock[3]) // 2
    for piece, (x0, y0, _, _) in pieces:
        scr.paste(piece, (x0, y0 + shift))

    inner = (HERO_OUTER[0] - 2 * round(art.BEZEL * HERO_OUTER[0] / art.PHONE[0]), HERO_OUTER[1] - 2 * round(art.BEZEL * HERO_OUTER[0] / art.PHONE[0]))
    screen = art.fit_screen(scr, inner, 0, art.STATUS_BAR_AT)
    board = art.ambient(HERO_CANVAS, [(screen, (*HERO_AT, *HERO_OUTER))])
    ph = art.phone(screen, HERO_OUTER)
    board.paste(ph, HERO_AT, ph)
    return board


def main():
    old, dst = Path(sys.argv[1]), Path(sys.argv[2])
    dst.mkdir(parents=True, exist_ok=True)
    shots = {n: Image.open(old / f'{n}.jpg').convert('RGB') for n in SCREENS}
    for name in FIGURES:
        out = figure(old, shots, name)
        out.save(dst / f'{name}.jpg', quality=90, optimize=True)
        print(name, out.size)
    out = hero(old)
    out.save(dst / '01-hero.jpg', quality=90, optimize=True)
    print('01-hero', out.size)


if __name__ == '__main__':
    main()
