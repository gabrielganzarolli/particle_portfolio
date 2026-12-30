import * as THREE from 'three';

import './styles.css';
import { ParticleField } from './ParticleField.js';
import { Pointer } from './pointer.js';
import { layoutBox, readyFonts } from './textTargets.js';
import { backgroundOf } from './palette.js';
import { hidePreloader, showFatal } from './overlay.js';
import { createScrollWork } from './scrollWork.js';
import { applyHomeLang, attachHomeToggle, onHomeSwitch } from './homeI18n.js';
import { PHRASES as ALL_PHRASES } from './home.pt.js';
import { LEVELS, detectLevel } from './quality.js';
import { createFluid } from './fluid.js';
import { createPost } from './post.js';
import { createDust } from './dust.js';
import { FIELD_DEFAULTS } from './ParticleField.js';
import { readSavedPreset, applyPreset, snapshot } from './tuning.js';
import shippedPreset from './preset.json';
import { attachScrollStops } from './scrollStops.js';

const FOV = 50;
const FIELD_WIDTH = 10;
const FILL = 0.86; // fraction of the viewport width the phrase spans
// The name's hairs in the opening paragraph, against their usual proportion
// to the letters: shorter, so the name reads at the paragraph's size
// (0.45 read cleanly but looked shorn; Gabriel chose 0.75, the fluffier one).
const NAME_STROKE = 0.75;

// Scroll morphs follow the scroll (SCRUB_FOLLOW below): the word changes bit
// by bit as the page moves. The hover on the name and the language switch run
// on their own clock, CHAIN_MS.
const CHAIN_MS = 850;
// How quickly the morph catches up with the scroll (per second).
const SCRUB_FOLLOW = 6;
// Share of a phrase change at which its section's text is let in: well
// before the word is whole. The scroll-linked morph is eased out (easeOut);
// at 0.3 it is about 66% of the way, and the section comes up while the word
// finishes over it. Waiting for 0.9 left a stretch of scroll with WORK alone.
const WORK_SHOWS_AT = 0.3;

// Through a phrase change and for a moment after it lands, the springs firm
// up (uSnap in the velocity shader) so the hairs follow their arc, damped so
// they land without a rebound. It fades out after SNAP_HOLD_MS, so the cursor's push
// on a resting phrase keeps its usual give.
const SNAP_HOLD_MS = 1000;

// Values the tuning panel (#ajuste) can change live, as Gabriel tuned them
// (2026-11-23). The camera no longer drifts with the cursor (parallax removed).
const tune = {
  fluidPointer: 7.5,
  fluidScroll: 0.22,
  dissipation: 0.927,
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
// How much more the letters twist on a phone (see the preset step below).
const PHONE_TWIST = 1.7;

const REST = 0;
const HOVER = 1;
const WORK = 2;
const ABOUT = 3;
// Language is settled before anything is built. The field rasterises each
// phrase into a texture at construction, so picking the wrong set here would
// mean rebuilding it later; reading the stored choice first avoids that
// entirely, and a returning visitor never sees the other language flash past.
// The site is English only; the Portuguese switch was removed.
const lang = 'en';
applyHomeLang(lang);
attachHomeToggle(lang);

const phrasesFor = (l) => [...(ALL_PHRASES[l] ?? ALL_PHRASES.en)];
let PHRASES = ALL_PHRASES[lang] ?? ALL_PHRASES.en;

// The phrases scroll walks through, in order. Scroll position maps to a single
// scalar over this chain: 0..1 is REST -> WORK, 1..2 is WORK -> ABOUT. Because
// consecutive links share a phrase, handing off between them needs no
// unwinding — the end of one link and the start of the next are the same shape.
const CHAIN = [REST, WORK, ABOUT];
const CHAIN_MAX = CHAIN.length - 1;

// How far the particles fade out once the work grid is covering them.
const MAX_DIM = 0.7;

/**
 * easeInOutSine. Gentler than the cubic it replaced: no hard acceleration out
 * of rest and no abrupt deceleration into the end, which is most of what makes
 * a scrubbed morph feel mechanical.
 */
function ease(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

/**
 * easeOutCubic, for the morphs that follow the scroll: the word starts to
 * change with the first pixels of scroll and slows as it lands. The in-out
 * curve above left the name standing still through the first ~300px on a
 * phone, so the scroll seemed to do nothing at first.
 */
function easeOut(t) {
  return 1 - (1 - t) ** 3;
}

/**
 * The height CSS means by 100vh: the viewport with the browser's toolbar
 * collapsed. The runway is sized in vh, so scroll maths and the canvas use this
 * rather than innerHeight, which changes every time a phone's toolbar moves.
 */
function createViewportProbe() {
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText =
    'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  return () => Math.max(probe.offsetHeight, window.innerHeight);
}

async function boot() {
  // Gates the hidden-until-revealed styles. If this module fails to load, the
  // .reveal elements never get opacity: 0 and the page still reads.
  document.documentElement.classList.add('js');

  // The hero is the whole point of the page, so a plain reload starts at the
  // top. A link to a section (#work from a case page) still lands on it: the
  // browser applies the hash after this runs.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash || /^#(nivel|ajuste|jogo)/.test(location.hash)) window.scrollTo(0, 0);

  const canvas = document.getElementById('scene');
  const background = backgroundOf('white');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false, // pointless for points, and it costs real fill rate
    powerPreference: 'high-performance',
  });

  const gl = renderer.getContext();
  if (!gl.getExtension('EXT_color_buffer_float')) {
    throw new Error('This GPU does not support float render targets.');
  }

  let level = detectLevel(renderer);
  let L = LEVELS[level];
  const pixelRatio = () => Math.min(window.devicePixelRatio, L.dprCap);

  const viewportHeight = createViewportProbe();
  let vw = window.innerWidth;
  let vh = viewportHeight();

  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(vw, vh);

  const camera = new THREE.PerspectiveCamera(FOV, vw / vh, 0.1, 200);
  camera.position.set(0, 0, 10);
  let cameraZ = 10;

  await readyFonts();
  PHRASES = phrasesFor(lang);
  // The name is two words of the opening paragraph, set wherever the
  // paragraph puts them (mid-line, or one at a line's end and the other at the
  // next one's start). The fur is drawn from that layout (nameLayout).
  const nameWords = [...document.querySelectorAll('.intro-name > span')];
  const nameLayout = () => {
    const font = parseFloat(getComputedStyle(nameWords[0]).fontSize);
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `800 ${font}px "Archivo", "Helvetica Neue", "Arial Black", Arial, sans-serif`;
    const A = ctx.measureText('GANZAROLLI').fontBoundingBoxAscent ?? font * 0.9;
    const words = nameWords.map((el) => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent, x: r.left, baseline: r.top + window.scrollY + A, width: r.width };
    });
    return { font, words };
  };
  const layoutKey = (l) => JSON.stringify(l.words.map((w) => [Math.round(w.x), Math.round(w.baseline), Math.round(w.width)]));
  let nameKey = '';
  if (nameWords.length) {
    const l = nameLayout();
    PHRASES[REST] = l;
    nameKey = layoutKey(l);
  }

  const fluid = createFluid(renderer, { res: L.fluidRes, iterations: L.fluidIter });

  const field = new ParticleField(renderer, {
    size: L.grid,
    keep: L.keep,
    headroom: /ajuste/.test(location.hash) ? 3 : 1,
    lookSize: L.lookSize,
    glow: L.glow,
    fieldWidth: FIELD_WIDTH,
    phrases: PHRASES,
    palette: 'white',
    reducedMotion,
    fluid,
  });
  field.scene.background = new THREE.Color(background);
  const dust = createDust(L.dust, { fieldWidth: FIELD_WIDTH, reducedMotion });
  dust.material.uniforms.uFluid.value = fluid.texture;
  field.scene.add(dust);
  // The background motes are switched off: the word stands alone on black.
  dust.visible = false;

  const post = createPost(renderer, field.scene, camera, { background, bloomScale: L.bloom });

  // At the top of the page the field rests on the name (the REST/HOVER pair at
  // zero); once scrolling starts it hands over to the scroll chain.
  let pairA = REST;
  let pairB = HOVER;
  field.setPair(pairA, pairB);

  function usePair(a, b) {
    if (a === pairA && b === pairB) return;
    pairA = a;
    pairB = b;
    field.setPair(a, b);
  }

  const scrollWork = createScrollWork();

  const pointer = new Pointer(canvas, camera);
  // Timer, not the deprecated Clock. Core's Timer has no max-delta setting, so
  // the clamp below stays manual.
  const timer = new THREE.Timer();

  function resize() {
    vw = window.innerWidth;
    vh = viewportHeight();

    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(vw, vh);
    post.setSize(vw, vh, pixelRatio());

    camera.aspect = vw / vh;

    // Pull the camera back until the phrase fills FILL of the frame. Check the
    // vertical fit too, otherwise the field overflows on portrait windows.
    const halfFov = THREE.MathUtils.degToRad(FOV) / 2;
    const fieldHeight = FIELD_WIDTH * 0.25;
    const byWidth = FIELD_WIDTH / FILL / (2 * Math.tan(halfFov) * camera.aspect);
    const byHeight = fieldHeight / FILL / (2 * Math.tan(halfFov));
    cameraZ = Math.max(byWidth, byHeight);
    camera.position.z = cameraZ;
    camera.updateProjectionMatrix();
    applyPixelScale();
    placeName();
  }

  // Sets the name's fur onto its words in the opening paragraph, at the
  // paragraph's size: their places at the top of the page, mapped onto the
  // plane the phrases lie in. The canvas is fixed, so the name stays there
  // while the paragraph scrolls away, and WORK forms from it. If the paragraph
  // has reflowed (a resize, a phone turned), the name is drawn again first.
  function placeName() {
    if (!nameWords.length || !nameWords[0].getBoundingClientRect().width) return;
    const layout = nameLayout();
    const key = layoutKey(layout);
    if (key !== nameKey) {
      nameKey = key;
      field.setPhrase(REST, layout);
    }
    const box = layoutBox(layout);
    const k = (2 * Math.tan(THREE.MathUtils.degToRad(FOV) / 2) * cameraZ) / vh; // world units per CSS px
    const base = field.placed?.[REST]?.bounds.letter ?? field.boundsOf(REST).letter;
    field.placePhrase(REST, (layout.font * k) / base, (box.cx - vw / 2) * k, (vh / 2 - box.cy) * k, NAME_STROKE);
  }

  // Stroke and dust sizes are in device pixels; convert world-space size to pixels. From
  // the camera's fov.
  function applyPixelScale() {
    const pixelScale = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    field.setPixelScale(pixelScale, renderer.domElement.width, renderer.domElement.height);
    dust.material.uniforms.uPixelScale.value = pixelScale;
  }

  resize();
  // The field was built on the name at raster size; start it in the slot.
  field.jumpTo(REST);
  // The paragraph can reflow without a window resize (its font arriving).
  if (nameWords.length) new ResizeObserver(() => placeName()).observe(document.querySelector('.intro-text'));

  // A phone's toolbar sliding in or out fires resize with only the height
  // changed. The canvas is already sized to the tall viewport, so that case is
  // ignored; reallocating the drawing buffer on every toolbar move was a visible
  // hitch and nudged the phrase's size.
  window.addEventListener('resize', () => {
    if (window.innerWidth === vw && viewportHeight() === vh) return;
    resize();
  });

  // Screen-space pointer, for the fluid and the parallax. The Pointer class
  // keeps the world-space position the hover test and the repel use.
  let px = null;
  let py = null;
  let lastPx = null;
  let lastPy = null;
  window.addEventListener(
    'pointermove',
    (e) => {
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true }
  );

  // The name holds at the top of the page: no hover or tap turns it into
  // PRODUCT DESIGNER any more. morphT is the raw 0..1 ramp of the current
  // pair; ease() is applied on the way to the shader.
  let morphT = 0;

  // Scroll morph state (see CHAIN_MS above) --------------------------------
  let chainShown = 0; // what the field displays, 0..CHAIN_MAX
  let lastScrollY = window.scrollY;
  let landedAt = -Infinity; // when the field last arrived on a phrase
  let snap = 0;

  // Language switch in place (see homeI18n.js). While `swap` is set the field
  // re-forms the phrase on screen in the new language, on the same clock and
  // with the same landing as every other phrase change.
  let swap = null;
  onHomeSwitch(async (next) => {
    if (swap) return;
    const phrases = phrasesFor(next);
    swap = { phase: 'preparing' };
    const index = field.currentIndex;
    await field.preparePhrases(phrases, [index, pairA, pairB]);
    field.beginSwap(index);
    swap = { phase: 'morphing', index, t: 0, phrases };
  });

  function finishSwap() {
    const { index, phrases } = swap;
    field.endSwap();
    if (reducedMotion) field.jumpTo(index);
    // The field now shows `index` in the new language; put the morph where
    // that is true for the current pair, so nothing moves on the handover.
    if (index === pairA || index === pairB) {
      morphT = index === pairA ? 0 : 1;
      field.setMorph(ease(morphT));
    }
    PHRASES = phrases;
    landedAt = performance.now();
    swap = null;
  }
  const released = { work: reducedMotion, about: reducedMotion };
  if (!reducedMotion) {
    scrollWork.setGate('work', false);
    scrollWork.setGate('about', false);
  }

  /** Opens a section's text (see WORK_SHOWS_AT). */
  function release(name) {
    if (released[name]) return;
    released[name] = true;
    scrollWork.setGate(name, true);
  }

  // Frame probe: steps the quality level down if frames run long ----------
  const probe = [];
  let probing = level > 1 && !/nivel/.test(location.hash);

  function stepDown() {
    level -= 1;
    L = LEVELS[level];
    fluid.iterations = L.fluidIter;
    post.setBloomScale(L.bloom);
    dust.geometry.setDrawRange(0, L.dust);
    resize();
    probe.length = 0;
    probing = level > 1;
  }

  // Frame loop ----------------------------------------------------------
  let elapsed = 0;
  let frames = 0;
  let paused = false;

  function step(dt, now) {
    const { workProgress, aboutProgress, coverage, fade, hidden } = scrollWork.update(vh);

    // Scroll speed, for the push the scroll gives the fluid.
    const sy = window.scrollY;
    const dS = sy - lastScrollY;
    lastScrollY = sy;

    // Nothing of the canvas shows while an opaque section fills the screen, so
    // neither simulate nor draw it. The particles hold their shape and pick up
    // where they were when the gap opens again.
    paused = hidden;
    if (paused) {
      // Forget the pointer's travel while hidden, or the first frame back would
      // push the whole distance moved meanwhile into the fluid at once.
      lastPx = px;
      lastPy = py;
      return;
    }

    elapsed += dt;
    frames++;

    // A median test let a machine sit at 45fps for good, since half its frames
    // still made 60. This steps down when more than a quarter of 150 frames
    // miss 60fps by a clear margin.
    if (probing && frames > 30 && !swap) {
      probe.push(dt);
      if (probe.length >= 150) {
        const slow = probe.filter((d) => d > 0.021).length / probe.length;
        if (slow > 0.25) stepDown();
        else probing = false;
      }
    }

    // Fluid: the pointer stirs it, the scroll pushes it upward or downward.
    const strength = reducedMotion ? 0.4 : 1;
    if (px !== null && lastPx !== null) {
      const dx = (px - lastPx) / vw;
      const dy = -(py - lastPy) / vh;
      if (Math.abs(dx) + Math.abs(dy) > 1e-4) {
        fluid.push(px / vw, 1 - py / vh, dx * tune.fluidPointer * strength, dy * tune.fluidPointer * strength, 0.0016);
      }
    }
    lastPx = px;
    lastPy = py;
    if (!reducedMotion && Math.abs(dS) > 0.5) {
      const v = THREE.MathUtils.clamp(dS / 80, -1, 1);
      fluid.push(Math.random(), 0.2 + Math.random() * 0.6, (Math.random() - 0.5) * 0.1 * Math.abs(v), v * tune.fluidScroll, 0.005);
    }
    fluid.step(dt, tune.dissipation);

    // The camera stays centred: no parallax with the pointer.
    camera.position.set(0, 0, cameraZ);
    camera.lookAt(0, 0, 0);

    camera.updateMatrixWorld();
    field.setCamera(camera);

    pointer.update(dt);
    field.setPointer(pointer);

    const dim = Math.max(coverage * MAX_DIM, fade);
    field.setDim(dim);
    dust.material.uniforms.uOpacity.value = 1 - dim;

    // One clock for every phrase change (CHAIN_MS).
    const rate = dt / (CHAIN_MS / 1000);
    let transitioning = false;

    if (swap?.phase === 'morphing') {
      if (reducedMotion) {
        finishSwap();
      } else {
        swap.t = Math.min(1, swap.t + rate);
        field.setMorph(ease(swap.t));
        transitioning = true;
        if (swap.t === 1) finishSwap();
      }
    } else if (reducedMotion) {
      field.setMorph(0);
    } else {
      // Position along CHAIN. aboutProgress only leaves 0 long after
      // workProgress has reached 1, so this stays monotonic and continuous.
      const mapped = workProgress + aboutProgress;

      // The morph follows the scroll: the word changes bit by bit as the page
      // moves, and stops where the scroll stops. It eases toward the scroll
      // position rather than jumping to it, so a flick still reads as a gust
      // and a wheel's steps don't show; close to a whole phrase it lands on it
      // exactly, so a phrase at rest is always fully formed.
      const target = mapped;
      const before = chainShown;
      const diff = target - chainShown;
      chainShown += diff * (1 - Math.exp(-dt * SCRUB_FOLLOW));
      if (Math.abs(target - chainShown) < 0.002) chainShown = target;
      const whole = Math.round(chainShown);
      if (chainShown === whole && before !== chainShown) landedAt = now;

      const moving = chainShown !== target || chainShown !== whole;
      // Each section's text starts to come in while its word is nearly formed.
      if (chainShown >= WORK_SHOWS_AT) release('work');
      if (chainShown >= 1 + WORK_SHOWS_AT) release('about');

      if (chainShown > 0.0005) {
        const link = Math.min(Math.floor(chainShown), CHAIN_MAX - 1);
        usePair(CHAIN[link], CHAIN[link + 1]);
        morphT = chainShown - link;
        transitioning = moving;
      } else if (pairB !== HOVER) {
        // Leaving the chain for hover mode. Both show REST at zero, so this
        // only has to wait out any residual blend before swapping.
        chainShown = 0;
        const was = morphT;
        morphT = Math.max(morphT - rate, 0);
        if (morphT === 0) usePair(REST, HOVER);
        if (morphT === 0 && was > 0) landedAt = now;
        transitioning = morphT > 0;
      } else {
        const was = morphT;
        morphT = Math.max(morphT - rate, 0);
        if (morphT === 0 && was > 0) landedAt = now;
        transitioning = morphT > 0;
      }

      // The scroll-linked chain moves from its first pixel (easeOut); the
      // hover pair keeps the in-out curve. They meet at 0, so no jump.
      field.setMorph(pairB === HOVER ? ease(morphT) : easeOut(morphT));
    }


    field.setRepelScale(1);

    // Stiffer springs while any phrase change lands, then the usual give.
    const settling = now - landedAt < SNAP_HOLD_MS;
    snap += ((transitioning || settling ? 1 : 0) - snap) * Math.min(1, dt * 5);
    field.setSnap(snap);

    field.update(dt, elapsed);
    dust.material.uniforms.uTime.value = elapsed;
    dust.material.uniforms.uFocus.value = field.material.uniforms.uFocus.value;
    post.render(dt, elapsed);
  }

  renderer.setAnimationLoop((time) => {
    timer.update(time);
    // A backgrounded tab produces one enormous delta on return; unclamped it
    // detonates the field and the spring never pulls it back.
    step(Math.min(timer.getDelta(), 1 / 30), time);
  });

  document.body.style.background = background;
  hidePreloader();
  field.buildRemaining();

  // One strong scroll stops at each section instead of running through the page.
  attachScrollStops();

  // Tuning panel, only with #ajuste in the address.
  const tuningCtx = {
    tune,
    fieldDefaults: FIELD_DEFAULTS,
    field,
    post,
    dust,
    level: () => level,
  };
  // src/preset.json holds the values approved in #ajuste; the saved one on
  // this browser only matters while tuning.
  applyPreset(shippedPreset, tuningCtx);
  tuningCtx.baseline = snapshot(tuningCtx);
  applyPreset(readSavedPreset(), tuningCtx);
  // Phones: the letters twist more, so the small name reads as warped as the
  // desktop's (approved against it at 1.7x; 2.4x starts to blur the letters).
  if (!/ajuste/.test(location.hash) && (coarsePointer || window.innerWidth < 760)) {
    field.velVar.material.uniforms.uTurbulence.value *= PHONE_TWIST;
  }
  if (/ajuste/.test(location.hash)) {
    import('./tuning.js').then(({ attachTuning }) => attachTuning(tuningCtx)).catch(console.warn);
  }

  if (import.meta.env.DEV) {
    const label = (i) =>
      typeof PHRASES[i] === 'string' ? PHRASES[i] : String(i);
    const snapshot = () => ({
      frames,
      level,
      paused,
      morphT: +morphT.toFixed(3),
      chainShown: +chainShown.toFixed(3),
      pair: `${label(pairA)} -> ${label(pairB)}`,
      phrase: label(field.currentIndex),
      probing,
      scrollY: window.scrollY,
    });

    window.__pf = {
      renderer,
      camera,
      field,
      pointer,
      fluid,
      post,
      dust,
      state: snapshot,
    };
  }
}

boot().catch((err) => {
  console.error(err);
  showFatal(err.message ?? 'Failed to start the particle field.');
});
