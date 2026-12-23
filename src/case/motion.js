/**
 * Scroll motion for the case figures — a prototype with several versions,
 * picked with ?motion=N in the address. With no parameter nothing changes.
 *
 *   1  settle    each figure grows from 90% and rises into place as it enters
 *   2  scrub     the cover is pinned and the landing page plays with the scroll
 *   3  zoom      the approval is pinned, starts close on "Parabéns" and pulls
 *                back to the whole phone as its clip plays with the scroll
 *   4  depth     figures drift slower than the page and lean toward the pointer
 *   5  all       2 and 3 on their clips, 1 and 4 on every other figure
 *
 * Only transforms and a video's currentTime change, so the page background and
 * the figures' own panels stay exactly as they are. Under reduced motion
 * nothing here runs.
 */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);

export function attachMotion() {
  const v = Number(new URLSearchParams(location.search).get('motion'));
  if (!v || v < 1 || v > 5) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.dataset.motion = String(v);

  const figures = Array.from(document.querySelectorAll('.case-figure, .compare'));
  const media = (f) => f.querySelector(':scope > video, :scope > img, :scope > picture, :scope > .compare-frame') || f.firstElementChild;

  const byClip = (name) => figures.find((f) => f.querySelector(`[data-media^="${name}"]`));
  const cover = byClip('00a-landing-page');
  const approval = byClip('00b-black-approval');

  const pinned = new Map(); // figure -> { el, video, mode }
  const pin = (fig, mode, height) => {
    if (!fig) return;
    const video = fig.querySelector('video');
    const el = media(fig);
    fig.classList.add('is-pinned');
    fig.style.setProperty('--pin-height', height);
    if (video) {
      // The scrub encode has a keyframe every few frames, so seeking follows
      // the scroll without stalling.
      video.dataset.scrub = '1';
      video.pause();
      video.removeAttribute('autoplay');
      video.loop = false;
      video.preload = 'auto';
      video.src = video.src.replace(/\.mp4$/, '-scrub.mp4');
      video.load();
    }
    pinned.set(fig, { el, video, mode });
  };

  if (v === 2 || v === 5) pin(cover, 'scrub', '260vh');
  if (v === 3 || v === 5) pin(approval, 'zoom', '240vh');

  const free = figures.filter((f) => !pinned.has(f)).map((f) => ({ fig: f, el: media(f) }));
  const settle = v === 1 || v === 5;
  const depth = v === 4 || v === 5;

  // Pointer lean, desktop only.
  let px = 0, py = 0, tx = 0, ty = 0;
  if (depth && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  const frame = () => {
    const vh = innerHeight;
    px += (tx - px) * 0.08;
    py += (ty - py) * 0.08;

    for (const { fig, el } of free) {
      if (!el) continue;
      const r = fig.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      let s = 1, y = 0, rx = 0, ry = 0;
      if (settle) {
        // 0 when the figure's top meets the bottom of the screen, 1 when it is
        // 40% of the way up.
        const t = ease(clamp((vh - r.top) / (vh * 0.6)));
        s = 0.9 + 0.1 * t;
        y = (1 - t) * 80;
      }
      if (depth) {
        // Distance of the figure's centre from the screen's centre, -1..1.
        const c = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
        y += c * 60;
        rx = -py * 3;
        ry = px * 4;
      }
      el.style.transform = `perspective(1600px) translate3d(0, ${y.toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(4)})`;
    }

    for (const [fig, { el, video, mode }] of pinned) {
      const r = fig.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const p = clamp(-r.top / (r.height - vh));
      if (video && video.duration) {
        // Leave the last stretch of the scroll on the final frame.
        const t = clamp(p / 0.85) * (video.duration - 0.05);
        if (Math.abs(video.currentTime - t) > 0.03) video.currentTime = t;
      }
      if (mode === 'zoom' && el) {
        // From 2.4x on the message at the top of the screen to the whole
        // phone, finished by 70% of the way through.
        const z = ease(clamp(p / 0.7));
        const s = 2.4 - 1.4 * z;
        el.style.transformOrigin = '50% 26%';
        el.style.transform = `scale(${s.toFixed(4)})`;
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
