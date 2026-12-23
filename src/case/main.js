import './case.css';
import { attachCompare } from './compare.js';
import { attachVideos } from './video.js';
import { attachLangToggle } from './i18n.js';
import { attachMotion } from './motion.js';

/**
 * Interactive behaviour only. The case text and images are already in the HTML
 * that the server sends — see scripts/build-cases.mjs — so this script adds the
 * scroll reveal and the comparison slider, and nothing else. Nothing here is
 * required to read the page.
 */

// Gate the hidden-until-revealed styles. If this module fails to load or
// throws, `.reveal` never gets its opacity: 0 and the page reads as plain
// content rather than a blank screen.
document.documentElement.classList.add('js');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

attachCompare();

// Reveal on scroll. The home page drives this from its rAF loop because it
// already runs one for the particle field; a content page has no loop to
// piggyback on, so IntersectionObserver is both cheaper and smoother here —
// the browser does the intersection work off the main thread and CSS handles
// the transition.
const targets = Array.from(document.querySelectorAll('.reveal'));
const showAll = () => targets.forEach((t) => t.classList.add('is-in'));

if (reducedMotion || !('IntersectionObserver' in window)) {
  showAll();
} else {
  let fired = false;

  const io = new IntersectionObserver(
    (entries) => {
      fired = true;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target); // reveal once, then stop paying for it
      }
    },
    // Fire a little before the element reaches the bottom edge, so content is
    // already settled by the time it is comfortably in view.
    { rootMargin: '0px 0px -10% 0px', threshold: 0.01 }
  );
  for (const t of targets) io.observe(t);

  // The observer only reports crossings it sees. A jump that carries an element
  // from below the screen to above it in one go (dragging the scrollbar, the
  // End key, a link further down) never crosses, and the element would stay
  // invisible above the reader. On each scroll, anything still waiting that is
  // already above the trigger line is shown.
  let queued = false;
  const catchUp = () => {
    queued = false;
    const line = window.innerHeight * 0.9;
    for (const t of targets) {
      if (t.classList.contains('is-in')) continue;
      if (t.getBoundingClientRect().top < line) {
        t.classList.add('is-in');
        io.unobserve(t);
      }
    }
  };
  window.addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(catchUp);
    },
    { passive: true }
  );

  // Chrome defers IntersectionObserver callbacks while a tab is hidden, and a
  // page loaded in a background tab would otherwise sit at opacity 0 with no
  // way back. An unrevealed page is a far worse failure than an unanimated one,
  // so if nothing has fired shortly after load, just show everything.
  setTimeout(() => {
    if (fired) return;
    showAll();
    io.disconnect();
  }, 1200);
}

// Switching language replaces everything inside #case, which throws away the
// elements the observer above was watching and the handlers the sliders and
// clips were bound to. Rebind them, and show the new content outright rather
// than observing it: the reader is already partway down a page they have read,
// so fading paragraphs back in would animate text that never went away.
attachLangToggle({
  onSwap(root) {
    for (const el of root.querySelectorAll('.reveal')) el.classList.add('is-in');
    attachCompare();
    attachMotion(root);
    attachVideos(root);
  },
});

// After the language switch has kept its copy of the page as served, since
// this moves figures around; and before the videos, as a clip the scroll plays
// must not also be played by time.
attachMotion();
attachVideos();
