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

# Half the stills' size, unless COMPOSE_SCALE says otherwise (the Uniclass
# cover is shown large on its own and is composed at 1).
SCALE = float(__import__('os').environ.get('COMPOSE_SCALE', 0.5))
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


def erase(png, rects, src=None):
    """Paints out the mouse cursor. Each entry is a rect (left, top, right,
    bottom, in the frame's px), filled row by row from the pixels just outside
    it (invisible on a smooth gradient); or a dict with the `rect` and either
    `from_time` (copied from the same place in the recording at that second,
    where the page is static and the cursor not there yet) or `from_dy` (copied
    from that many rows away in the same frame, where the page is the same)."""
    import numpy as np
    a = np.asarray(Image.open(png).convert('RGB')).astype(float)
    for r in rects:
        if isinstance(r, dict):
            x0, y0, x1, y1 = r['rect']
            if 'from_time' in r:
                with tempfile.TemporaryDirectory() as tmp:
                    other = Path(tmp) / 'o.png'
                    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f"{r['from_time']:.2f}", '-i', str(src), '-frames:v', '1', str(other)], check=True)
                    o = np.asarray(Image.open(other).convert('RGB')).astype(float)
                a[y0:y1 + 1, x0:x1 + 1] = o[y0:y1 + 1, x0:x1 + 1]
            else:
                dy = r['from_dy']
                a[y0:y1 + 1, x0:x1 + 1] = a[y0 + dy:y1 + 1 + dy, x0:x1 + 1].copy()
            continue
        x0, y0, x1, y1 = r
        xl, xr = x0 - 1, x1 + 3
        for y in range(y0, y1 + 1):
            t = (np.arange(x0, x1 + 1) - xl) / (xr - xl)
            a[y, x0:x1 + 1] = a[y, xl] * (1 - t)[:, None] + a[y, xr] * t[:, None]
    Image.fromarray(a.round().astype('uint8')).save(png)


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
        ph.paste((70, 70, 76, 255), (0, 0), art.rounded_mask(outer, round(art.R_OUT * k)))
        rim = max(1, round(3 * k))
        ph.paste((16, 16, 18, 255), (rim, rim), art.rounded_mask((outer[0] - 2 * rim, outer[1] - 2 * rim), round(art.R_RIM * k)))
        hole = Image.new('L', outer, 255)
        hole.paste(0, (bz, bz), art.rounded_mask(inner, round(art.R_IN * k)))
        ph.putalpha(Image.composite(ph.getchannel('A'), Image.new('L', outer, 0), hole))
        # The Dynamic Island, over the screen (black, as on the Mercado Play).
        il, it, iw_, ih_ = art.island_box(inner[0])
        ph.paste((0, 0, 0, 255), (bz + il, bz + it), art.rounded_mask((iw_, ih_), ih_ // 2))
        layer.alpha_composite(ph, (x, y))
    layer.save(path)


def trim_box(sc):
    """The screen's box with the empty rows above a status bar that sits lower
    than art.STATUS_BAR_AT cut away (`bar` is the clock's centre as a fraction
    of the width, measured on the recording)."""
    x0, y0, x1, y1 = sc['box']
    bar = sc.get('bar')
    if bar is not None and bar > art.STATUS_BAR_AT:
        y0 += round((bar - art.STATUS_BAR_AT) * (x1 - x0))
    return (x0, y0, x1, y1)


def top_band(iw, sc):
    """The band above a screen whose status bar sits higher than a phone's
    (`bar`, the clock's centre as a fraction of the width; see
    art.STATUS_BAR_AT), so the clock is where it is on a real phone; or above
    one with no status bar, so it starts below the Dynamic Island."""
    bar = sc.get('bar')
    if bar is None:
        # No status bar of its own: it starts below the Dynamic Island.
        return even(iw * art.SAFE_TOP)
    return even(iw * (art.STATUS_BAR_AT - bar)) if bar < art.STATUS_BAR_AT else 0


def screen_graph(i, sc, inner):
    """ffmpeg filters turning input i into the screen [r{i}], `inner` in size.

    The screen is cut to its box and scaled to the full inner width. The
    capture's own rounded corners (black outside them, `corner` px of radius in
    the source) are painted with the colour just inside the screen, since the
    phone has its corners. A band above (a status bar that sits too high, see
    top_band) and one below (a screen shorter than the phone) take the page's
    colour at the left edge, which is the page behind them."""
    iw, ih = inner
    x0, y0, x1, y1 = trim_box(sc)
    bw, bh = x1 - x0, y1 - y0
    sh = even(bh * iw / bw)
    top = top_band(iw, sc)
    below = ih - top - sh
    f = []
    # `from`: the seconds cut from the recording's start; `to`: where it ends
    # (the rest is cut); `hold`: the seconds
    # its first frame (after the cut) stays still before it plays.
    cut = ''
    if sc.get('from') or sc.get('to'):
        end = f":end={sc['to']:.3f}" if sc.get('to') else ''
        cut += f"trim=start={sc.get('from', 0):.3f}{end},setpts=PTS-STARTPTS,"
    if sc.get('hold'):
        cut += f"tpad=start_duration={sc['hold']:.3f}:start_mode=clone,"
    chain = f'[{i + 1}:v]{cut}fps={FPS},crop={bw}:{bh}:{x0}:{y0},scale={iw}:{sh},format=gbrp'
    r = sc.get('corner', 0)
    if r:
        # The capture's corner, scaled; everything beyond a curve 3 px inside it
        # is painted, so its anti-aliased rim goes too.
        r = max(4, round(r * iw / bw))
        rr = r - 3
        far_x, far_y = iw - 1 - r, sh - 1 - r
        out = f'gt(hypot(X-{r},Y-{r}),{rr})*lt(X,{r})*lt(Y,{r})+gt(hypot(X-{far_x},Y-{r}),{rr})*gt(X,{far_x})*lt(Y,{r})'
        out_bl = f'gt(hypot(X-{r},Y-{far_y}),{rr})*lt(X,{r})*gt(Y,{far_y})'
        out_br = f'gt(hypot(X-{far_x},Y-{far_y}),{rr})*gt(X,{far_x})*gt(Y,{far_y})'
        low = f'min(Y,{sh - 4})'
        # Top corners take the row below them (the status bar's plain band);
        # bottom corners take their own row from just inside the curve, since
        # the page can change colour a few rows from the bottom. The capture's
        # top and bottom 3 rows are its anti-aliased rim: copied from the row
        # just inside.
        e = lambda c: (f"if({out},{c}(X,{r + 2}),if({out_bl},{c}({r},{low}),if({out_br},{c}({far_x},{low}),"
                       f"if(lt(Y,3),{c}(X,3),if(gt(Y,{sh - 4}),{c}(X,{sh - 4}),{c}(X,Y))))))")
        chain += f",geq=g='{e('g')}':b='{e('b')}':r='{e('r')}'"
    if sc.get('bar') is not None:
        # The recording's own clock and icons, painted out frame by frame: at
        # the screen's own height, the band cut away above it or not.
        chain += ',' + art.statusbar.erase_filter(iw, round(iw * min(sc['bar'], art.STATUS_BAR_AT)))
    # Where to sample the page colour: at the top, below the corner's curve
    # and left of the clock; at the bottom, the last rows, just inside the
    # curve and clear of any button (the page can change a few rows up).
    ty, bx = (r + 2, r) if r else (4, 8)
    by = sh - 6
    parts = []
    if top:
        f.append(chain + f',split=2[a{i}][t{i}src]' if not below else chain + f',split=3[a{i}][t{i}src][b{i}src]')
        f.append(f'[t{i}src]crop=6:2:8:{ty},scale=1:1:flags=area,scale={iw}:{top}[t{i}]')
        parts.append(f'[t{i}]')
    elif below:
        f.append(chain + f',split=2[a{i}][b{i}src]')
    else:
        f.append(chain + f'[a{i}]')
    parts.append(f'[a{i}]')
    if below:
        f.append(f'[b{i}src]crop=6:2:{bx}:{by},scale=1:1:flags=area,scale={iw}:{below}[b{i}]')
        parts.append(f'[b{i}]')
    stack = ''.join(parts)
    f.append(f'{stack}vstack=inputs={len(parts)},setsar=1,format=rgba[r{i}]' if len(parts) > 1 else f'{stack}setsar=1,format=rgba[r{i}]')
    return f


def light_segments(f, d, sc, still):
    """When the screen is light where the status bar is, as (from, to) seconds
    (the clock and icons are dark then, white otherwise; a recording can turn
    from one to the other). The page's colour is sampled five times a second
    beside the clock, or in the first rows of a screen with no status bar."""
    x0, y0, x1, y1 = trim_box(sc)
    w = x1 - x0
    bar = sc.get('bar')
    if bar is not None:
        sx, sy = x0 + round(w * 0.335), y0 + round(w * min(bar, art.STATUS_BAR_AT))
    else:
        # No status bar of its own: the band above the screen takes the colour
        # of its corner (see screen_graph).
        sx, sy = x0 + 12, y0 + (sc.get('corner', 0) + 2 if sc.get('corner') else 4)
    if still:
        img = Image.open(f).convert('RGB')
        return [(0, 1e6)] if img.getpixel((sx, sy))[:3] and sum(img.getpixel((sx, sy))) / 3 > 150 else []
    out = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', str(f), '-vf', f'fps=5,crop=4:4:{sx}:{sy},scale=1:1:flags=area,format=gray',
         '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
    # A moving average over 1.4 s, so a photo passing behind the bar does not
    # flip the ink back and forth.
    vals = list(out)
    out = [sum(vals[max(0, i - 3):i + 4]) / len(vals[max(0, i - 3):i + 4]) for i in range(len(vals))]
    segs, start = [], None
    for i, v in enumerate(out):
        if v > 150 and start is None:
            start = i / 5
        if v <= 150 and start is not None:
            segs.append((start, i / 5))
            start = None
    if start is not None:
        segs.append((start, 1e6))
    # Onto the clip's own timeline, after the cut (`from`) and the still
    # opening (`hold`, which has the colour of the frame it holds).
    cut, hold = sc.get('from', 0), sc.get('hold', 0)
    return [(0 if a <= cut else a - cut + hold, min(b - cut + hold, d + 1)) for a, b in segs if b > cut]


def glyph_layer(pos, outer, bz, light, path):
    """One phone's clock and icons, in dark or white ink, on a transparent layer
    the size of the canvas (scripts/statusbar.py)."""
    layer = Image.new('RGBA', CANVAS, (0, 0, 0, 0))
    art.statusbar.draw(layer, (pos[0] + bz, pos[1] + bz), outer[0] - 2 * bz, light)
    layer.save(path)


def compose_frameless(name, spec, src, dst):
    """A still of screens without the phone: each is its frame (cursors erased),
    cut to `crop` (the part that has content, so no empty screen is left over),
    scaled to the width a phone's screen has in the other figures, with rounded
    corners and no edge, centred on the same lit background."""
    iw = even(even(art.PHONE[0] * SCALE) - 2 * round(art.BEZEL * SCALE))
    gap = round(spec.get('gap', 200) * SCALE)
    # Rounder than the 20 px it was, but not the phones' silhouette (66 px here),
    # which read as too round on a screen with no bezel: 40 px.
    corner = round(spec.get('corner', 80) * SCALE)
    tiles = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, sc in enumerate(spec['screens']):
            f = src / sc['file']
            png = Path(tmp) / f'f{i}.png'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f"{sc['at']:.2f}", '-i', str(f), '-frames:v', '1', str(png)], check=True)
            if sc.get('erase'):
                erase(png, sc['erase'])
            x0, y0, x1, y1 = sc['crop']
            img = Image.open(png).convert('RGB').crop((x0, y0, x1, y1))
            img = img.resize((iw, round(img.height * iw / img.width)), Image.LANCZOS)
            tiles.append(img)
    total = sum(t.width for t in tiles) + gap * (len(tiles) - 1)
    x = (CANVAS[0] - total) // 2
    placed = []
    for t in tiles:
        placed.append((t, (x, (CANVAS[1] - t.height) // 2, t.width, t.height)))
        x += t.width + gap
    # `background`: a plain ground (the page's colour) instead of the lit one.
    board = Image.new('RGB', CANVAS, spec['background']) if spec.get('background') else art.ambient(CANVAS, placed)
    for t, (px, py, w, h) in placed:
        mask = art.rounded_mask((w, h), corner)
        board.paste(t, (px, py), mask)
    board.save(dst / f'{name}.jpg', quality=93, optimize=True, subsampling=0)
    print(name, CANVAS, 'still, no frames')


def compose(name, spec, src, dst):
    if spec.get('frameless'):
        return compose_frameless(name, spec, src, dst)
    n = len(spec['screens'])
    width = even(art.PHONE[0] * SCALE)
    gap = round(spec.get('gap', art.GAP) * SCALE)
    bz = round(art.BEZEL * SCALE)
    iw = even(width - 2 * bz)

    # Every screen fills the phone's width. The phone is as tall as the tallest
    # screen needs (at least the Mercado Play phone's height), so nothing is cut
    # and no band is left at the sides; a status bar that sits too high also
    # gets a band above it (see top_band).
    def need(sc):
        x0, y0, x1, y1 = trim_box(sc)
        return even((y1 - y0) * iw / (x1 - x0)) + top_band(iw, sc)

    ih = even(max([even(art.PHONE[1] * SCALE) - 2 * bz] + [need(sc) for sc in spec['screens']]))
    inner = (iw, ih)
    outer = (iw + 2 * bz, ih + 2 * bz)
    positions = layout(n, outer, gap)

    # `still`: one frame of each recording (`at`, in seconds), the mouse cursor
    # painted out (`erase`), composed into a single image instead of a video.
    still = spec.get('still', False)
    files = [src / s['file'] for s in spec['screens']]
    # `hold_end`: the seconds the recording's last frame stays still before it
    # loops again, baked into a copy so every loop keeps the pause.
    held = tempfile.TemporaryDirectory()
    for i, s in enumerate(spec['screens']):
        if s.get('hold_end') and not still:
            out = Path(held.name) / f'held{i}.mp4'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(files[i]), '-vf',
                            f"tpad=stop_duration={s['hold_end']:.3f}:stop_mode=clone",
                            '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', '-an', str(out)], check=True)
            files[i] = out
    durations = [1.0 if still else s.get('to', probe_duration(f)) - s.get('from', 0) + s.get('hold', 0)
                 for f, s in zip(files, spec['screens'])]
    length = max(durations)

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        if still:
            frames = []
            for i, (f, s) in enumerate(zip(files, spec['screens'])):
                png = tmp / f'frame{i}.png'
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f"{s['at']:.2f}", '-i', str(f), '-frames:v', '1', str(png)], check=True)
                if s.get('erase'):
                    erase(png, s['erase'], f)
                frames.append(png)
            files = frames
        # The background, from a frame of each recording at its middle.
        placed = [
            (
                Image.open(f).convert('RGB').crop(s['box']) if still else frame_at(f, d / 2, s['box']),
                (x, y, outer[0], outer[1]),
            )
            for f, d, s, (x, y) in zip(files, durations, spec['screens'], positions)
        ]
        if spec.get('background'):
            # A plain ground instead of the lit one: the page's own colour, for
            # a clip that sits on the page with no backdrop of its own.
            Image.new('RGB', CANVAS, spec['background']).save(tmp / 'bg.png')
        else:
            art.ambient(CANVAS, placed).save(tmp / 'bg.png')
        segs = [light_segments(f, d, s, still) for f, d, s in zip(files, durations, spec['screens'])]
        print(name, 'light on screen at:', segs)
        frames_png(positions, outer, bz, tmp / 'frames.png')
        glyphs = []  # (png, enable expression) for each phone and ink
        for i, (pos, sg, d) in enumerate(zip(positions, segs, durations)):
            for light in (True, False):
                png = tmp / f'g{i}{"L" if light else "D"}.png'
                glyph_layer(pos, outer, bz, light, png)
                runs = sg if light else [(a, b) for a, b in zip([0] + [e for _, e in sg], [st for st, _ in sg] + [1e6]) if b > a]
                if runs:
                    t = f'mod(t,{d:.3f})' if not still and d < length - 0.05 else 't'
                    glyphs.append((png, '+'.join(f'between({t},{a:.2f},{b:.2f})' for a, b in runs)))
        # The screen's own rounded corners: a square screen would poke out past
        # the phone's outer curve at each corner.
        k = outer[0] / art.PHONE[0]
        art.rounded_mask(inner, round(art.R_IN * k)).save(tmp / 'mask.png')

        cmd = ['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-i', str(tmp / 'bg.png')]
        for f, d in zip(files, durations):
            # A shorter recording loops until the longest one ends.
            if still:
                cmd += ['-loop', '1', '-i', str(f)]
            else:
                cmd += (['-stream_loop', '-1'] if d < length - 0.05 else []) + ['-i', str(f)]
        cmd += ['-loop', '1', '-i', str(tmp / 'frames.png'), '-loop', '1', '-i', str(tmp / 'mask.png')]
        for png, _ in glyphs:
            cmd += ['-loop', '1', '-i', str(png)]

        mask_in = n + 2
        graph = [f'[{mask_in}:v]format=gray,split={n}' + ''.join(f'[m{i}]' for i in range(n)) if n > 1 else f'[{mask_in}:v]format=gray[m0]']
        last = '0:v'
        for i, (s, (x, y)) in enumerate(zip(spec['screens'], positions)):
            graph += screen_graph(i, s, inner)
            graph.append(f'[r{i}][m{i}]alphamerge[s{i}]')
            graph.append(f'[{last}][s{i}]overlay={x + bz}:{y + bz}:shortest=0[o{i}]')
            last = f'o{i}'
        graph.append(f'[{last}][{n + 1}:v]overlay=0:0[fr]')
        last = 'fr'
        for j, (_, expr) in enumerate(glyphs):
            graph.append(f"[{last}][{n + 3 + j}:v]overlay=0:0:enable='{expr}'[gl{j}]")
            last = f'gl{j}'
        tight = spec.get('tight')
        if tight is not None:
            # Cut to the phones alone, `tight` px of ground around them.
            px, py = positions[0]
            right = positions[-1][0] + outer[0]
            cw, ch = even(right - px + 2 * tight), even(outer[1] + 2 * tight)
            graph.append(f'[{last}]crop={cw}:{ch}:{px - tight}:{py - tight}[cut]')
            last = 'cut'
        graph.append(f'[{last}]format={"rgb24" if still else "yuv420p"}[out]')

        if still:
            png = tmp / 'still.png'
            cmd += ['-filter_complex', ';'.join(graph), '-map', '[out]', '-frames:v', '1', str(png)]
            subprocess.run(cmd, check=True)
            Image.open(png).convert('RGB').save(dst / f'{name}.jpg', quality=93, optimize=True, subsampling=0)
            print(name, CANVAS, 'still')
            return
        out = dst / f'{name}.mp4'
        cmd += [
            '-filter_complex', ';'.join(graph), '-map', '[out]', '-t', f'{length:.2f}', '-r', str(FPS),
            '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', '-an', str(out),
        ]
        subprocess.run(cmd, check=True)

        # The poster: a frame near the end, where every screen has finished
        # building (several open on black or on a blank transition).
        subprocess.run(
            ['ffmpeg', '-v', 'error', '-y', '-ss', f"{spec.get('poster_at', length * 0.85):.2f}", '-i', str(out),
             '-frames:v', '1', '-q:v', '3', str(dst / f'{name}.jpg')],
            check=True,
        )
    print(name, CANVAS, f'{length:.1f}s')


# Where the screen sits in each recording, as (left, top, right, bottom), and
# `bar` (the status bar's clock centre, as a fraction of the width, when it sits
# higher than art.STATUS_BAR_AT), `corner`
# for the radius of the capture's own rounded corners (in its px).
# The 742-wide captures, phone in a black surround: the screen's exact edges,
# measured off the frames. Nothing is inset; the rounded mask covers the
# source screen's own corners.
SURROUND = (73, 14, 672, 1346)
SURROUND_CORNER = 32  # the source screen's own corner radius, in its px
# The status bar's clock centre in each recording, as a fraction of the
# screen's width (measured on the frames): the 03 version A and 07 recordings
# have it at 7.9% (row 57 of 720 wide; row 30 of 385 wide), 06 at 4%. Against
# art.STATUS_BAR_AT the first are cut above, the other gets a band (`bar`).
BAR_LOW = 0.079
BAR_06 = 0.04
LAYOUTS = {
    'uniclass-card-first-acquisition': {
        # The cover: the live landing page scrolled top to bottom on a phone
        # (an iOS screen recording, the browser's bars already cut away, so the
        # whole capture is the page; it has no status bar of its own).
        # The case's main visual, under the header: the live landing page
        # scrolled top to bottom, beside the approval screen it leads to
        # (which loops in its own phone). The landing page is an iOS screen
        # recording with the browser's bars already cut away and no status bar.
        # No backdrop: the phones alone on the page's colour (--bg in
        # case.css), cut close, so they are as large as the column allows. The
        # poster is both screens' opening. Composed at full size, since it is
        # shown large (COMPOSE_SCALE=1):
        #   COMPOSE_SCALE=1 python3 scripts/compose-case-video.py \
        #     uniclass-card-first-acquisition <src-dir> <out-dir> 00-landing-page
        # then re-encoded at -crf 27 to keep the file small.
        '00-landing-page': {
            'screens': [
                # From 3.5 s: the recording opens with a scroll down and back
                # up (1.7–3.3 s); the clip starts at rest on the top of the
                # page, held 2.5 s in all so it can be read, before the scroll
                # that plays. Its last second (still, on the FAQ) is cut.
                {'file': '00-landing-page.mov', 'box': (0, 0, 554, 1220), 'from': 3.5, 'to': 27.68, 'hold': 1.8},
                # The approval ends on the card and its button: held 3 s more
                # before the screen loops back to black.
                {'file': '05-black-approval.mp4', 'box': SURROUND, 'corner': SURROUND_CORNER, 'hold_end': 3.0},
            ],
            'background': '#07060c', 'tight': 4, 'poster_at': 0.3, 'gap': 320,
        },
        # The same two screens, each in its own phone and its own place on the
        # page, so neither competes with the other: the landing page as the
        # cover, the approval after the overview. Same timing and look as
        # '00-landing-page'; composed with COMPOSE_SCALE=1 and re-encoded at
        # -crf 27 the same way.
        '00a-landing-page': {
            'screens': [
                {'file': '00-landing-page.mov', 'box': (0, 0, 554, 1220), 'from': 3.5, 'to': 27.68, 'hold': 1.8},
            ],
            'background': '#07060c', 'tight': 4, 'poster_at': 0.3,
        },
        '00b-black-approval': {
            'screens': [
                {'file': '05-black-approval.mp4', 'box': SURROUND, 'corner': SURROUND_CORNER, 'hold_end': 3.0},
            ],
            'background': '#07060c', 'tight': 4, 'poster_at': 0.3,
        },
        # The landing page leading with the card's benefits, and the panel
        # that adds them up into one monthly figure: one argument, two screens.
        # A still, not a video: one frame of each recording, with the mouse
        # cursors painted out. The carousel at 4.0 s has the first card and its
        # title complete and no cursor yet; the panel's hand cursor (it sits on
        # the "Minhas Vantagens" chevron in every frame) is erased in two bands,
        # top to bottom, that leave the chevron itself alone: the fingertip
        # beside it, then the rest of the hand.
        # Without the phone: the screens alone, each cut to its content so no
        # empty black is left under the savings panel.
        '01-benefits-and-savings': {
            'frameless': True,
            'screens': [
                {'file': '02-benefits-carousel.mp4', 'at': 4.0, 'crop': (76, 40, 669, 1343)},
                {
                    'file': '01-savings-calculator.mp4', 'at': 1.5, 'crop': (4, 0, 724, 1040),
                    'erase': [(654, 736, 684, 738), (650, 739, 684, 743), (644, 744, 684, 777)],
                },
            ],
        },
        # The opening image: both directions at the moment the carousel on A
        # passes from "Sala VIP" to "Grátis" (5.65 s), B resting on its cards;
        # their mouse cursors painted out: A's hand is copied from where the page
        # is the same at 2 s, B's arrow from the plain page above it.
        '00-walkthroughs': {
            'still': True,
            'screens': [
                {
                    'file': '03-walkthrough-a.mp4', 'box': (4, 0, 724, 1562), 'bar': BAR_LOW, 'at': 5.65,
                    'erase': [{'rect': (506, 1484, 546, 1526), 'from_time': 2.0}],
                },
                {
                    'file': '04-walkthrough-b.mp4', 'box': SURROUND, 'corner': SURROUND_CORNER, 'at': 5.5,
                    'erase': [{'rect': (648, 1186, 674, 1230), 'from_dy': -70}],
                },
            ],
        },
        # The same landing page in the two directions that went to A/B test.
        '03-walkthroughs': {
            'screens': [
                {'file': '03-walkthrough-a.mp4', 'box': (4, 0, 724, 1562), 'bar': BAR_LOW},
                {'file': '04-walkthrough-b.mp4', 'box': SURROUND, 'corner': SURROUND_CORNER},
            ],
        },
        # The same two figures on the page's colour, with no backdrop, for the
        # piece that joins them (06-benefits-and-decline in cases.js).
        '01-benefits-and-savings-plain': {
            'frameless': True, 'background': '#07060c',
            'screens': [
                {'file': '02-benefits-carousel.mp4', 'at': 4.0, 'crop': (76, 40, 669, 1343)},
                {
                    'file': '01-savings-calculator.mp4', 'at': 1.5, 'crop': (4, 0, 724, 1040),
                    'erase': [(654, 736, 684, 738), (650, 739, 684, 743), (644, 744, 684, 777)],
                },
            ],
        },
        '06-decline-plain': {
            'background': '#07060c',
            'screens': [{'file': '06-decline-to-signature.mp4', 'box': SURROUND, 'corner': SURROUND_CORNER, 'bar': BAR_06}],
        },
        '06-decline-to-signature': {'screens': [{'file': '06-decline-to-signature.mp4', 'box': SURROUND, 'corner': SURROUND_CORNER, 'bar': BAR_06}]},
        '05-black-approval': {'screens': [{'file': '05-black-approval.mp4', 'box': SURROUND, 'corner': SURROUND_CORNER}]},
        # Two phones already side by side in one capture: each becomes its own.
        # No backdrop: on the page's colour, cut close to the phones, composed
        # at full size (COMPOSE_SCALE=1) since the cut shows them large.
        '07-personnalite-studies': {
            'background': '#07060c', 'tight': 4, 'gap': 160,
            'screens': [
                {'file': '07-personnalite-studies.mp4', 'box': (110, 47, 495, 898), 'corner': 26, 'bar': BAR_LOW},
                {'file': '07-personnalite-studies.mp4', 'box': (594, 47, 979, 898), 'corner': 26, 'bar': BAR_LOW},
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
