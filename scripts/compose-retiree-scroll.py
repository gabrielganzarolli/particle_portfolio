#!/usr/bin/env python3
"""
The Retiree Hub step-by-step page scrolling up and down for ever inside a phone,
in the style of the other composed clips (compose-case-video.py): the Mercado
Play phone, its status bar held in place while the page moves under it, on a
background made of the page itself, blurred and darkened. 1700 x 1176, a loop
that ends where it starts, plus a poster.

  python3 scripts/compose-retiree-scroll.py <page.png> <out-dir>

`<page.png>` is the whole page, exported from Figma at 4x (1032 x 3544): the
three steps and the button, not just the first screen. The bar with the button
stays at the bottom of the screen while the steps scroll above it. Needs Pillow, numpy and
ffmpeg.
"""
import importlib.util
import math
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, HERE / file)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


art = load('art', 'compose-case-art.py')
vid = load('vid', 'compose-case-video.py')

CANVAS = vid.CANVAS  # 1700 x 1176
FPS = 30
PAUSE, SWEEP = 1.4, 4.6  # seconds held at each end, seconds per pass: 12 s loop
LOOP = 2 * (PAUSE + SWEEP)
OUTER = (502, 1100)  # the phone: as tall as the canvas allows, with air above and below


def ease(u):
    return u * u * (3 - 2 * u)


def progress(t):
    """0 at the top, 1 at the bottom of the page, for a time in the loop."""
    t %= LOOP
    if t < PAUSE:
        return 0.0
    t -= PAUSE
    if t < SWEEP:
        return ease(t / SWEEP)
    t -= SWEEP
    if t < PAUSE:
        return 1.0
    return 1.0 - ease((t - PAUSE) / SWEEP)


def main():
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    dst.mkdir(parents=True, exist_ok=True)
    k = OUTER[0] / art.PHONE[0]
    bz = round(art.BEZEL * k)
    inner = (OUTER[0] - 2 * bz, OUTER[1] - 2 * bz)
    x, y = (CANVAS[0] - OUTER[0]) // 2, (CANVAS[1] - OUTER[1]) // 2

    page = Image.open(src).convert('RGB')
    # The button's bar stays where it is while the page scrolls: it is cut from
    # the divider line (row 3240 of the 4x export) to just under the button; the
    # export's own grey shading and shadow below it are left out.
    # White is added under the button, as much as there is between the divider and
    # the button plus the room the phone's rounded corners take, so the button is
    # not squeezed against the bottom edge.
    DIVIDER, BUTTON_END, AIR = 3240, 3462, 150
    footer = Image.new('RGB', (page.width, BUTTON_END - DIVIDER + AIR), (255, 255, 255))
    footer.paste(page.crop((0, DIVIDER, page.width, BUTTON_END)), (0, 0))
    footer.paste((255, 255, 255), (0, 3456 - DIVIDER, footer.width, footer.height))  # under the button's border
    page = page.crop((0, 0, page.width, DIVIDER))
    scale = inner[0] / page.width
    page = page.resize((inner[0], round(page.height * scale)), Image.LANCZOS)
    footer = footer.resize((inner[0], round(footer.height * scale)), Image.LANCZOS)
    window = inner[1] - footer.height  # the part of the screen the page scrolls in
    travel = page.height - window
    # The band the fixed status bar sits in: white, like the page behind it.
    band = round(inner[0] * (art.statusbar.TOP + art.statusbar.HALF + 0.012))
    screen_mask = art.rounded_mask(inner, round(art.R_IN * k))

    # The background: the page's top screen and its end, large and blurred.
    top = Image.new('RGB', inner, (255, 255, 255))
    top.paste(page.crop((0, 0, inner[0], window)), (0, 0))
    top.paste(footer, (0, window))
    # Made at twice the canvas, as the stills are (art.ambient is tuned for 3400 px).
    big = (OUTER[0] * 2, OUTER[1] * 2)
    board = art.ambient((CANVAS[0] * 2, CANVAS[1] * 2), [
        (top, ((CANVAS[0] * 2 - big[0]) // 2, (CANVAS[1] * 2 - big[1]) // 2, big[0], big[1])),
    ])
    board = board.resize(CANVAS, Image.LANCZOS)

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        vid.frames_png([(x, y)], OUTER, bz, tmp / 'frame.png')
        vid.glyph_layer((x, y), OUTER, bz, True, tmp / 'glyphs.png')
        frame = Image.open(tmp / 'frame.png')
        glyphs = Image.open(tmp / 'glyphs.png')
        n = round(LOOP * FPS)
        for i in range(n):
            off = round(progress(i / FPS) * travel)
            scr = Image.new('RGB', inner, (255, 255, 255))
            scr.paste(page.crop((0, off, inner[0], off + window)), (0, 0))
            scr.paste(footer, (0, window))
            scr.paste((255, 255, 255), (0, 0, inner[0], band))
            f = board.copy()
            f.paste(scr, (x + bz, y + bz), screen_mask)
            f = f.convert('RGBA')
            f.alpha_composite(glyphs)
            f.alpha_composite(frame)
            f.convert('RGB').save(tmp / f'{i:04d}.png')
        out = dst / 'step-by-step-scroll.mp4'
        subprocess.run(
            ['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', str(tmp / '%04d.png'),
             '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', str(out)],
            check=True,
        )
        Image.open(tmp / f'{round((PAUSE + SWEEP * 0.5) * FPS):04d}.png').save(dst / 'step-by-step-scroll.jpg', quality=88)
    print('step-by-step-scroll', CANVAS, f'{LOOP:.0f}s loop', f'travel {travel}px')


if __name__ == '__main__':
    main()
