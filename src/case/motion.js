/**
 * Phones held beside the text, on a wide screen.
 *
 * A figure of phones shares its stretch of the page with a section of text:
 * the phones stay on the left while the text passes on the right. A figure
 * takes the text it was placed after, or, when that is taken or there is none,
 * the text after it. A figure of several phones shows them one at a time, the
 * next rising in as the text moves on; a single recording of a phone standing
 * upright is played by the scroll instead of by time.
 *
 * Below 1001px wide, and under reduced motion, nothing here runs: the figures
 * stay where the page puts them (phones side by side, or sideways on a narrow
 * screen), and the clips play by themselves.
 *
 * Switching language rebuilds the page, so this runs again then; each run
 * undoes the last one's loop first.
 */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

let stop = null;

export function attachMotion(root = document) {
  stop?.();
  stop = null;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(min-width: 1001px)').matches) return;

  const used = new Set();
  const isText = (el) =>
    el &&
    !used.has(el) &&
    el.matches('section.chapter, section.row:not(.row-more)') &&
    el.querySelector('.prose');

  const held = [];
  const figures = Array.from(root.querySelectorAll('.case-figure'));
  for (const fig of figures) {
    const phones = fig.matches('.phones-figure') ? fig.querySelector('.phones') : null;
    const clip = phones ? null : fig.querySelector(':scope > video');
    if (!phones && !(clip && clip.width / clip.height < 0.8)) continue;

    const before = fig.previousElementSibling;
    const after = fig.nextElementSibling;
    const text = isText(before) ? before : isText(after) ? after : null;
    if (!text) continue;
    used.add(text);

    const pair = document.createElement('div');
    pair.className = 'pin-pair';
    const side = document.createElement('div');
    side.className = 'pin-pair-media';
    fig.replaceWith(pair);
    pair.append(side, text);

    if (phones) {
      const list = Array.from(phones.children);
      side.append(phones);
      const caption = fig.querySelector('figcaption');
      if (caption) side.append(caption);
      // Room for each phone to be seen before the next comes in.
      pair.style.setProperty('--n', String(list.length));
      held.push({ pair, list });
    } else {
      side.append(clip);
      // The recording landing page scrolls down to its FAQ by 14s and then
      // back up; the scroll plays only the way down.
      const end = /00a-landing-page/.test(clip.src) ? 14 : null;
      clip.dataset.scrub = '1';
      clip.pause();
      clip.removeAttribute('autoplay');
      clip.loop = false;
      clip.preload = 'auto';
      // The scrub encode has a keyframe every few frames, so seeking follows
      // the scroll without stalling.
      clip.src = clip.src.replace(/\.mp4$/, '-scrub.mp4');
      clip.load();
      held.push({ pair, clip, end });
    }
  }
  if (!held.length) return;

  let raf = 0;
  const frame = () => {
    const vh = innerHeight;
    for (const { pair, list, clip, end } of held) {
      const r = pair.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const p = clamp(-r.top / (r.height - vh));

      if (clip && clip.duration) {
        // The last stretch of the scroll rests on the final frame.
        const t = clamp(p / 0.85) * (end ?? clip.duration - 0.05);
        if (Math.abs(clip.currentTime - t) > 0.03) clip.currentTime = t;
      }

      if (list) {
        // Which phone is showing, as a number from 0 to n - 1 that holds on
        // each whole number and moves on in between.
        const n = list.length;
        const raw = clamp(p / 0.9) * (n - 1);
        const k = Math.min(n - 2, Math.floor(raw));
        const at = n === 1 ? 0 : k + smooth(clamp((raw - k - 0.3) / 0.4));
        list.forEach((el, i) => {
          const d = clamp(i - at, -1, 1);
          el.style.opacity = (1 - Math.abs(d)).toFixed(3);
          el.style.transform = `translateY(${(d * 14).toFixed(2)}%) scale(${(1 - Math.abs(d) * 0.06).toFixed(4)})`;
          el.style.zIndex = String(n - Math.round(Math.abs(d) * n));
        });
      }
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  stop = () => cancelAnimationFrame(raf);
}
