#!/usr/bin/env python3
"""
Composes the case-study screen recordings in the Mercado Play figures' style:
complete phones on a background made of the screens themselves, blurred and
darkened (see compose-case-art.py, whose artboard and phone are reused here).

The background and the phone frames are still images drawn with Pillow; ffmpeg
plays each recording inside its phone. The output is half the stills' size
(1700 x 1176), which is still twice what the page shows it at.

  python3 scripts/compose-case-video.py uniclass-card-first-acquisition <src-dir> <out-dir>

`<src-dir>` holds the original recordings (01-savings-calculator.mp4 ...). They
are no longer in the tree; they are in git history at the commit before the
composed clips replaced them (git show <commit>^:src/images/<case>/<file>).
Each figure is in LAYOUTS below: which recordings, and where the screen sits in
each (most were captured with the phone centred in a wider black surround).
Needs Pillow and ffmpeg.
"""
import importlib.util
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

_spec = importlib.util.spec_from_file_location('art', Path(__file__).with_name('compose-case-art.py'))
art = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(art)

SCALE = 0.5
CANVAS = (round(art.FIGURE[0] * SCALE), round(art.FIGURE[1] * SCALE) // 2 * 2)
FPS = 30


def probe_duration(path):
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(out.stdout.strip())


def frame_at(path, t, box):
    """One frame of the recording, cut to the screen."""
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / 'f.png'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', str(path), '-frames:v', '1', str(png)], check=True)
        return Image.open(png).convert('RGB').crop(box)


def even(v):
    return int(v) // 2 * 2


def layout(n, outer, gap):
    total = n * outer[0] + (n - 1) * gap
    x0 = (CANVAS[0] - total) // 2
    y = (CANVAS[1] - outer[1]) // 2
    return [(x0 + i * (outer[0] + gap), y) for i in range(n)]


def frames_png(positions, outer, bz, path):
    """The phones' bezels, with the screen cut out, on a transparent layer."""
    layer = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    k = outer[0] / art.PHONE[0]
    inner = (outer[0] - 2 * bz, outer[1] - 2 * bz)
    for x, y in positions:
        ph = Image.new('RGBA', outer, (0, 0, 0, 0))
        ph.paste((70, 70, 76, 255), (0, 0), art.rounded_mask(outer, round(132 * k)))
        rim = max(1, round(3 * k))
        ph.paste((16, 16, 18, 255), (rim, rim), art.rounded_mask((outer[0] - 2 * rim, outer[1] - 2 * rim), round(129 * k)))
        hole = Image.new('L', outer, 255)
        hole.paste(0, (bz, bz), art.rounded_mask(inner, round(104 * k)))
        ph.putalpha(Image.composite(ph.getchannel('A'), Image.new('L', outer, 0), hole))
        layer.alpha_composite(ph, (x, y))
    layer.save(path)


def compose(name, spec, src, dst):
    n = len(spec['screens'])
    outer = (even(spec.get('outer', art.PHONE)[0] * SCALE), even(spec.get('outer', art.PHONE)[1] * SCALE))
    gap = round(spec.get('gap', art.GAP) * SCALE)
    bz = round(art.BEZEL * SCALE * outer[0] / (art.PHONE[0] * SCALE))
    inner = (even(outer[0] - 2 * bz), even(outer[1] - 2 * bz))
    positions = layout(n, outer, gap)

    files = [src / s['file'] for s in spec['screens']]
    durations = [probe_duration(f) for f in files]
    length = max(durations)

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        # The background, from a frame of each recording at its middle.
        placed = [
            (frame_at(f, d / 2, s['box']), (x, y, outer[0], outer[1]))
            for f, d, s, (x, y) in zip(files, durations, spec['screens'], positions)
        ]
        art.ambient(CANVAS, placed).save(tmp / 'bg.png')
        frames_png(positions, outer, bz, tmp / 'frames.png')
        # The screen's own rounded corners: a square screen would poke out past
        # the phone's outer curve at each corner.
        k = outer[0] / art.PHONE[0]
        art.rounded_mask(inner, round(104 * k)).save(tmp / 'mask.png')

        cmd = ['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-i', str(tmp / 'bg.png')]
        for f, d in zip(files, durations):
            # A shorter recording loops until the longest one ends.
            cmd += (['-stream_loop', '-1'] if d < length - 0.05 else []) + ['-i', str(f)]
        cmd += ['-loop', '1', '-i', str(tmp / 'frames.png'), '-loop', '1', '-i', str(tmp / 'mask.png')]

        mask_in = n + 2
        graph = [f'[{mask_in}:v]format=gray,split={n}' + ''.join(f'[m{i}]' for i in range(n)) if n > 1 else f'[{mask_in}:v]format=gray[m0]']
        last = '0:v'
        for i, (s, (x, y)) in enumerate(zip(spec['screens'], positions)):
            bx0, by0, bx1, by1 = s['box']
            # The whole screen, fitted inside the phone without cutting
            # anything: scaled down until both sides fit, then centred on black
            # (these interfaces are dark, and the bezel is too).
            graph.append(
                f'[{i + 1}:v]fps={FPS},crop={bx1 - bx0}:{by1 - by0}:{bx0}:{by0},'
                f'scale={inner[0]}:{inner[1]}:force_original_aspect_ratio=decrease,'
                f"pad={inner[0]}:{inner[1]}:'(ow-iw)/2':'(oh-ih)/2':black,"
                f'setsar=1,format=rgba[r{i}]'
            )
            graph.append(f'[r{i}][m{i}]alphamerge[s{i}]')
            graph.append(f'[{last}][s{i}]overlay={x + bz}:{y + bz}:shortest=0[o{i}]')
            last = f'o{i}'
        graph.append(f'[{last}][{n + 1}:v]overlay=0:0,format=yuv420p[out]')

        out = dst / f'{name}.mp4'
        cmd += [
            '-filter_complex', ';'.join(graph), '-map', '[out]', '-t', f'{length:.2f}', '-r', str(FPS),
            '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', '-an', str(out),
        ]
        subprocess.run(cmd, check=True)

        # The poster: a frame near the end, where every screen has finished
        # building (several open on black or on a blank transition).
        subprocess.run(
            ['ffmpeg', '-v', 'error', '-y', '-ss', f'{length * 0.85:.2f}', '-i', str(out),
             '-frames:v', '1', '-q:v', '3', str(dst / f'{name}.jpg')],
            check=True,
        )
    print(name, CANVAS, f'{length:.1f}s')


# Where the screen sits in each recording, as (left, top, right, bottom).
# The 742-wide captures, phone in a black surround: the screen's exact edges,
# measured off the frames. Nothing is inset; the rounded mask covers the
# source screen's own corners.
SURROUND = (73, 14, 672, 1346)
LAYOUTS = {
    'uniclass-card-first-acquisition': {
        # The landing page leading with the card's benefits, and the panel
        # that adds them up into one monthly figure: one argument, two screens.
        '01-benefits-and-savings': {
            'screens': [
                {'file': '02-benefits-carousel.mp4', 'box': SURROUND},
                {'file': '01-savings-calculator.mp4', 'box': (4, 0, 724, 1394)},
            ],
        },
        # The same landing page in the two directions that went to A/B test.
        '03-walkthroughs': {
            'screens': [
                {'file': '03-walkthrough-a.mp4', 'box': (4, 0, 724, 1562)},
                {'file': '04-walkthrough-b.mp4', 'box': SURROUND},
            ],
        },
        '06-decline-to-signature': {'screens': [{'file': '06-decline-to-signature.mp4', 'box': SURROUND}]},
        '05-black-approval': {'screens': [{'file': '05-black-approval.mp4', 'box': SURROUND}]},
        # Two phones already side by side in one capture: each becomes its own.
        '07-personnalite-studies': {
            'screens': [
                {'file': '07-personnalite-studies.mp4', 'box': (110, 45, 495, 900)},
                {'file': '07-personnalite-studies.mp4', 'box': (594, 45, 979, 900)},
            ],
        },
    },
}


def main():
    case, src, dst = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    dst.mkdir(parents=True, exist_ok=True)
    only = sys.argv[4:]
    for name, spec in LAYOUTS[case].items():
        if not only or name in only:
            compose(name, spec, src, dst)


if __name__ == '__main__':
    main()
