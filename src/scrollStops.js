/**
 * One strong scroll never carries the page through more than one section.
 *
 * A "sweep" is one run of scrolling: it starts when scroll input arrives after
 * a quiet moment and ends when input stops, momentum included. While a sweep is
 * running the page cannot cross the next stop in its direction, the Work list
 * or the About text: it is held there until the person scrolls again. Slow
 * scrolling inside a section is untouched, since the stops are only the
 * boundaries between sections. Upwards it works the same way.
 *
 * Only scrolling a person started is held: wheel, touch and keys. A link or
 * script that moves the page (a hash, scrollTo) goes where it was told.
 *
 * A trackpad keeps sending momentum for a second or more after the fingers
 * lift, and a second swipe usually starts before that tail has died out, so
 * the wheel stream never goes quiet. Waiting for quiet alone kept the page
 * pinned to a stop for as long as the person kept swiping. A new swipe is
 * therefore also recognised in the stream itself: the deltas were dying away
 * and suddenly grow again, or they change direction.
 */

const IDLE_MS = 160; // quiet this long and the next movement is a new sweep
const INPUT_MS = 250; // a scroll this soon after an input is the person's
const SCROLL_KEYS = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);

// Where the title of each section sits when the page rests on it, as a share
// of the viewport height from the top.
const TITLE_AT_VH = 0.14;

/** Resting positions of the sections, in document pixels, from the top down. */
function stops() {
  const out = [];
  for (const sel of ['.work-title', '.about-title']) {
    const el = document.querySelector(sel);
    if (!el) continue;
    // offsetTop chain, not the bounding rect: a title waiting to be revealed
    // carries a small offset that goes away once it is shown.
    let top = 0;
    for (let n = el; n; n = n.offsetParent) top += n.offsetTop;
    out.push(Math.round(top - window.innerHeight * TITLE_AT_VH));
  }
  return out;
}

export function attachScrollStops() {
  let lastInput = -Infinity;
  let lastMove = -Infinity;
  let range = null; // [low, high]: what this sweep may reach, or null while idle
  let lastY = window.scrollY;
  let touching = false;

  const markInput = () => {
    lastInput = performance.now();
  };

  // The wheel stream, for spotting a new swipe inside an unbroken run. trough
  // is the smallest delta since the stream started dying away; a swipe on top
  // of a fading tail shows up as a jump well above it.
  let prevDelta = 0;
  let trough = Infinity;
  const onWheel = (e) => {
    markInput();
    const d = e.deltaY;
    const a = Math.abs(d);
    const reversed = d !== 0 && prevDelta !== 0 && Math.sign(d) !== Math.sign(prevDelta);
    const regrew = a > trough * 1.5 + 4;
    if (reversed || regrew) {
      // Start the next sweep from where the page is now, so it can carry on
      // past the stop it was held at.
      range = null;
      lastY = window.scrollY;
      trough = Infinity;
    } else if (a < Math.abs(prevDelta)) {
      trough = Math.min(trough, a);
    }
    if (d !== 0) prevDelta = d;
  };
  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('touchmove', markInput, { passive: true });
  window.addEventListener('touchstart', () => {
    touching = true;
    markInput();
  }, { passive: true });
  window.addEventListener('touchend', () => {
    touching = false;
  }, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (SCROLL_KEYS.has(e.key)) markInput();
  });

  window.addEventListener('scroll', () => {
    const now = performance.now();
    const y = window.scrollY;
    const byPerson = touching || now - lastInput < INPUT_MS;
    const wasIdle = now - lastMove > IDLE_MS;
    lastMove = now;

    if (!byPerson) {
      range = null;
      lastY = y;
      return;
    }

    if (wasIdle || !range) {
      // A new sweep: it may run from the stop at or above where it began to
      // the one below. Starting exactly on a stop, it can go either way.
      const s = stops();
      const from = lastY;
      const below = s.filter((v) => v > from + 1);
      const above = s.filter((v) => v < from - 1);
      range = [above.length ? above[above.length - 1] : -Infinity, below.length ? below[0] : Infinity];
    }

    if (y > range[1] || y < range[0]) {
      const to = y > range[1] ? range[1] : range[0];
      window.scrollTo({ top: to, behavior: 'instant' });
      lastY = to;
      return;
    }
    lastY = y;
  }, { passive: true });
}
