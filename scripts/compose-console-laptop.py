#!/usr/bin/env python3
"""
The Minhas Vantagens console walkthrough inside a laptop, in the style of the
other composed figures (compose-case-video.py): the recording plays inside a
complete laptop on a background made of the screen itself, blurred and
darkened. The output is 1700 x 1176, a clip plus its poster.

  python3 scripts/compose-console-laptop.py <console.gif|smoothed.mkv> <out-dir> [--plain]
      [--scale=2] [--fps=50] [--crf=20]

As on the page: the GIF smoothed to 50 fps first (smooth-recording.py),
then --plain --scale=2 --fps=50 --crf=20.

`--plain`: no backdrop and no shadow. The laptop sits on the page's colour
(PLAIN_BG, --bg in case.css), cut close to it (PLAIN_MARGIN px around).

`<console.gif>` is the original recording (999 x 737, in git history at
src/images/minhas-vantagens-console/console.gif before this script replaced
it). Needs Pillow and ffmpeg.
"""
import importlib.util
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

_spec = importlib.util.spec_from_file_location('art', Path(__file__).with_name('compose-case-art.py'))
art = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(art)

def _arg(name, default):
    for a in sys.argv[3:]:
        if a.startswith(f'--{name}='):
            return float(a.split('=', 1)[1])
    return default


# --scale=2 draws everything twice as large (sharper on a 2x screen);
# --fps sets the output rate (50 for a recording smoothed by
# smooth-recording.py). The figures below are at scale 1.
K = _arg('scale', 1)
FPS = int(_arg('fps', 25))
S = lambda v: int(round(v * K))  # noqa: E731

CANVAS = (S(1700), S(1176))
# The recording's screen inside its black border and rounded corners.
CROP = (12, 12, 987, 725)
SCREEN_W = S(1160)
SCREEN_H = round(SCREEN_W * (CROP[3] - CROP[1]) / (CROP[2] - CROP[0]))
BEZEL_TOP, BEZEL_SIDE, BEZEL_BOTTOM = S(22), S(18), S(24)
LID = (SCREEN_W + 2 * BEZEL_SIDE, SCREEN_H + BEZEL_TOP + BEZEL_BOTTOM)
LID_RADIUS, SCREEN_RADIUS = S(26), S(8)
BASE = (S(1330), S(22))
PLAIN_BG = '#07060c'
PLAIN_MARGIN = S(4)


def even(v):
    return int(v) // 2 * 2


def layout():
    """Where the lid and the base sit: the laptop, lid and base together,
    centred on the canvas."""
    total = LID[1] + BASE[1]
    top = (CANVAS[1] - total) // 2
    left = (CANVAS[0] - LID[0]) // 2
    return left, top


def laptop_png(path, shadow_on=True):
    """The laptop on a transparent layer, the screen cut out."""
    left, top = layout()
    layer = Image.new('RGBA', CANVAS, (0, 0, 0, 0))

    # A soft shadow on the table, under the base.
    if shadow_on:
        shadow = Image.new('L', CANVAS, 0)
        by = top + LID[1] + BASE[1]
        ImageDraw.Draw(shadow).ellipse(((CANVAS[0] - BASE[0]) // 2 - S(30), by - S(8), (CANVAS[0] + BASE[0]) // 2 + S(30), by + S(34)), fill=140)
        shadow = shadow.filter(ImageFilter.GaussianBlur(14 * K))
        layer.paste((0, 0, 0, 255), (0, 0), shadow)

    # The base: a slab slightly wider than the lid, lighter at the top edge,
    # with the thumb notch in the middle of its top.
    bx = (CANVAS[0] - BASE[0]) // 2
    by0 = top + LID[1]
    slab = Image.new('RGBA', BASE, (0, 0, 0, 0))
    grad = Image.new('RGB', BASE)
    gd = ImageDraw.Draw(grad)
    for y in range(BASE[1]):
        t = y / (BASE[1] - 1)
        c = round(150 - 62 * t)
        gd.line((0, y, BASE[0], y), fill=(c, c, c + 4))
    mask = Image.new('L', BASE, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, -S(20), BASE[0] - 1, BASE[1] - 1), S(16), fill=255)
    slab.paste(grad, (0, 0), mask)
    notch = Image.new('L', BASE, 0)
    ImageDraw.Draw(notch).rounded_rectangle((BASE[0] // 2 - S(90), -S(12), BASE[0] // 2 + S(90), S(9)), S(10), fill=255)
    slab.paste((78, 78, 84), (0, 0), notch)
    layer.alpha_composite(slab, (bx, by0))

    # The lid: bezel, rim, camera, with the screen cut out.
    lid = Image.new('RGBA', LID, (0, 0, 0, 0))
    lid.paste((70, 70, 76, 255), (0, 0), art.rounded_mask(LID, LID_RADIUS))
    lid.paste((16, 16, 18, 255), (S(2), S(2)), art.rounded_mask((LID[0] - S(4), LID[1] - S(4)), LID_RADIUS - S(2)))
    cam = Image.new('L', (S(40), S(40)), 0)
    ImageDraw.Draw(cam).ellipse((S(12), S(12), S(27), S(27)), fill=255)
    lid.paste((34, 36, 44, 255), (LID[0] // 2 - S(20), BEZEL_TOP // 2 - S(20) + S(2)), cam)
    hole = Image.new('L', LID, 255)
    hole.paste(0, (BEZEL_SIDE, BEZEL_TOP), art.rounded_mask((SCREEN_W, SCREEN_H), SCREEN_RADIUS))
    lid.putalpha(Image.composite(lid.getchannel('A'), Image.new('L', LID, 0), hole))
    layer.alpha_composite(lid, (left, top))
    layer.save(path)


def main():
    gif, dst = Path(sys.argv[1]), Path(sys.argv[2])
    plain = '--plain' in sys.argv[3:]
    dst.mkdir(parents=True, exist_ok=True)
    left, top = layout()
    sx, sy = left + BEZEL_SIDE, top + BEZEL_TOP
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(gif)], capture_output=True, text=True, check=True)
        length = float(probe.stdout.strip())

        mid = tmp / 'mid.png'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{length / 2:.2f}', '-i', str(gif), '-frames:v', '1', str(mid)], check=True)
        shot = Image.open(mid).convert('RGB').crop(CROP)
        if plain:
            Image.new('RGB', CANVAS, PLAIN_BG).save(tmp / 'bg.png')
        else:
            art.ambient(CANVAS, [(shot, (left, top, LID[0], LID[1]))]).save(tmp / 'bg.png')
        laptop_png(tmp / 'laptop.png', shadow_on=not plain)
        art.rounded_mask((SCREEN_W, SCREEN_H), SCREEN_RADIUS).save(tmp / 'mask.png')

        x0, y0, x1, y1 = CROP
        graph = (
            f'[1:v]fps={FPS},crop={x1 - x0}:{y1 - y0}:{x0}:{y0},scale={SCREEN_W}:{SCREEN_H}:flags=lanczos,unsharp=5:5:0.6,format=rgba[v];'
            f'[3:v]format=gray[m];[v][m]alphamerge[s];'
            f'[0:v][s]overlay={sx}:{sy}:shortest=0[o];'
            f'[o][2:v]overlay=0:0'
        )
        if plain:
            # The laptop's box (the base is wider than the lid), plus a margin.
            bx = (CANVAS[0] - BASE[0]) // 2 - PLAIN_MARGIN
            by = top - PLAIN_MARGIN
            cw = even(BASE[0] + 2 * PLAIN_MARGIN)
            ch = even(LID[1] + BASE[1] + 2 * PLAIN_MARGIN)
            graph += f',crop={cw}:{ch}:{bx}:{by}'
        graph += ',format=yuv420p[out]'
        out = dst / 'console-laptop.mp4'
        subprocess.run(
            ['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-i', str(tmp / 'bg.png'), *(['-ignore_loop', '0'] if gif.suffix == '.gif' else []), '-i', str(gif),
             '-loop', '1', '-i', str(tmp / 'laptop.png'), '-loop', '1', '-i', str(tmp / 'mask.png'),
             '-filter_complex', graph, '-map', '[out]', '-t', f'{length:.2f}', '-r', str(FPS),
             '-c:v', 'libx264', '-preset', 'slow', '-crf', str(int(_arg('crf', 24))), '-movflags', '+faststart', '-an', str(out)],
            check=True,
        )
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '2.4', '-i', str(out), '-frames:v', '1', '-q:v', '3', str(dst / 'console-laptop.jpg')], check=True)
    print('console-laptop', CANVAS, f'{length:.1f}s')


if __name__ == '__main__':
    main()
