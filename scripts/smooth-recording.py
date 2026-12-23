#!/usr/bin/env python3
"""
Smooth a low-frame-rate screen recording (the console walkthrough, a GIF at
12.5 fps) by making the frames in between, without the ghosting that
motion-interpolating filters leave on text.

  python3 scripts/smooth-recording.py <in.gif> <out.mkv> [factor]

Between two frames that differ, the screen is cut into bands of rows and
each band is looked for in the other frame, higher or lower: that is how far
the page scrolled, and the first band that moved marks where the fixed header
ends. The frames in between move the page part of the way under the header,
as it moved on screen. When nothing scrolled (a fade, a panel dimming) they
are a cross-fade, which for a fade is what happens on screen anyway. Frames that do not change are
repeated. `factor` frames come out for every frame in (default 4: 12.5 to 50
fps). The output is lossless (FFV1), for compose-console-laptop.py. Needs
Pillow, numpy and ffmpeg.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

STILL = 1.0     # mean difference below which two frames are the same
FIT = 6.0       # mean error at or below which a shift explains a band
MAX_SHIFT = 240
BAND = 16       # rows per band
TEXTURE = 6.0   # spread of grey below which a band is flat colour


def band_shifts(src, dst, x0, x1):
    """For each band of rows of `dst`, the vertical offset at which the same
    rows sit in `src`, and how well they match. Measured at half size."""
    s2 = src[::2, x0:x1:2]
    d2 = dst[::2, x0:x1:2]
    h = s2.shape[0]
    b = BAND // 2
    out = []
    for y in range(0, h, b):
        blk = d2[y:y + b]
        if blk.shape[0] < b:
            blk_h = blk.shape[0]
        else:
            blk_h = b
        best = (0, np.abs(s2[y:y + blk_h] - blk).mean())
        for d in range(-MAX_SHIFT // 2, MAX_SHIFT // 2 + 1):
            if d == 0 or y + d < 0 or y + d + blk_h > h:
                continue
            e = np.abs(s2[y + d:y + d + blk_h] - blk).mean()
            if e < best[1]:
                best = (d, e)
        out.append([y * 2, blk_h * 2, best[0] * 2, best[1], blk.std() > TEXTURE])
    # A band of flat colour matches at any offset, so it takes the offset of
    # the nearest band with something in it.
    marked = [i for i, o in enumerate(out) if o[4]]
    for i, o in enumerate(out):
        if not o[4] and marked:
            j = min(marked, key=lambda m: abs(m - i))
            o[2] = out[j][2]
            o[3] = np.abs(src[::2, x0:x1:2][o[0] // 2 + o[2] // 2:o[0] // 2 + o[2] // 2 + o[1] // 2] - dst[::2, x0:x1:2][o[0] // 2:o[0] // 2 + o[1] // 2]).mean() if 0 <= o[0] + o[2] and o[0] + o[2] + o[1] <= src.shape[0] else 99
    return [tuple(o[:4]) for o in out]


def tween(a, b, ga, gb, x0, x1, t):
    """The frame a fraction t of the way from a to b.

    The page scrolls as one piece under a fixed header: the bands of b with
    something in them give one offset for the whole content (their median),
    and the first band that moved by it is where the header ends. Above that
    line the header comes from the nearer frame; below it, the content is a
    moved part of the way, with what it uncovers taken from b. When the
    content does not match at that offset (a fade, a panel dimming, a drawer
    sliding in) the frames are cross-faded, as a fade looks on screen."""
    bands = band_shifts(ga, gb, x0, x1)  # bands of b, found in a
    moved = [d for y, h, d, e in bands if d != 0 and e <= FIT]
    if not moved:
        return a * (1 - t) + b * t
    D = int(np.median(moved))
    tops = [y for y, h, d, e in bands if abs(d - D) <= 2 and e <= FIT]
    if not tops:
        return a * (1 - t) + b * t
    top = min(tops)
    H = a.shape[0]
    if H - top - abs(D) < 40:
        err = np.inf
    elif D > 0:
        err = np.abs(ga[top + D:] - gb[top:H - D]).mean()
    else:
        err = np.abs(ga[top:H + D] - gb[top - D:]).mean()
    if not err <= FIT:
        # A small move that is not a clean scroll (a section header docking
        # under the fixed one) reads better as a step than as a double image.
        if abs(D) <= 24:
            return (a if t < 0.5 else b).copy()
        return a * (1 - t) + b * t
    out = (a if t < 0.5 else b).copy()
    s = int(round(D * t))
    for y in range(top, H):
        ya = y + s
        if top <= ya < H:
            out[y] = a[ya]
        else:
            yb = y + s - D
            out[y] = b[min(max(yb, top), H - 1)]
    return out


def main():
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    k = int(sys.argv[3]) if len(sys.argv) > 3 else 4
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src), '-vsync', '0', str(tmp / 'in%05d.png')], check=True)
        frames = sorted(tmp.glob('in*.png'))
        rgb = [np.asarray(Image.open(f).convert('RGB'), dtype=np.float32) for f in frames]
        out = 0
        kinds = {'still': 0}

        def emit(arr):
            nonlocal out
            Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(tmp / f'out{out:06d}.png')
            out += 1

        for i in range(len(rgb)):
            a = rgb[i]
            b = rgb[(i + 1) % len(rgb)]  # the clip loops: the last frame leads to the first
            emit(a)
            ga, gb = a.mean(2), b.mean(2)
            diff = np.abs(ga - gb)
            if diff.mean() < STILL:
                for _ in range(k - 1):
                    emit(a)
                kinds['still'] += 1
                continue
            cols = np.where(diff.mean(0) > 2)[0]
            x0, x1 = cols.min(), cols.max() + 1
            kinds['moved'] = kinds.get('moved', 0) + 1
            for j in range(1, k):
                emit(tween(a, b, ga, gb, x0, x1, j / k))
        fps = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', str(src)], capture_output=True, text=True, check=True).stdout.strip()
        num, den = (int(x) for x in fps.split('/'))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', f'{num * k}/{den}', '-i', str(tmp / 'out%06d.png'), '-c:v', 'ffv1', '-pix_fmt', 'rgb24', str(dst)], check=True)
    print(dst, kinds, f'{num * k / den:g} fps')


if __name__ == '__main__':
    main()
