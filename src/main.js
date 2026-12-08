import * as THREE from 'three';

import './styles.css';
import { ParticleField } from './ParticleField.js';
import { Pointer } from './pointer.js';
import { readyFonts } from './textTargets.js';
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
import { WORK_V, CASE_MODE, CASE_PHRASES, setupWorkVariant } from './workVariants.js';

const FOV = 50;
const FIELD_WIDTH = 10;
const FILL = 0.86; // fraction of the viewport width the phrase spans

// Scroll-triggered morph. Scroll decides which phrase should be showing; the
// change itself runs on its own clock. A morph that tracked the scroll
// position finished only when the scroll did, and the particles need about a
// second after that to land, so at any brisk pace the section arrived over a
// half-formed word. Now a morph starts once the visitor is SCROLL_COMMIT of
// the way into it and runs at CHAIN_MS per phrase whatever the scroll does,
// and it reverses the same way when they scroll back.
// Every phrase change on the page runs on this one clock: the scroll morphs,
// the hover on the name and the language switch. It used to be 1300ms for the
// hover and scroll-tracked for the rest, so the same particles moved at three
// different speeds depending on what set them off.
const CHAIN_MS = 550;
const SCROLL_COMMIT = 0.03;

// After a scroll morph lands, the springs stiffen for a moment (uSnap in the
// velocity shader) so the letters settle in about half the time. It fades
// out after SNAP_HOLD_MS, so the cursor's push on a resting phrase keeps its
// usual give.
const SNAP_HOLD_MS = 1000;

// Each section's text waits until its phrase has settled this long, so the
// title and the list never come in over a word still forming. Scrolling past
// a phrase without stopping releases its section anyway.
const FORMED_MS = 400;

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

// SPIKE (workVariants.js): with ?v=b or ?v=c the field also spells the cases.
const CASE_BASE = 4;
const phrasesFor = (l) => [...(ALL_PHRASES[l] ?? ALL_PHRASES.en), ...(CASE_MODE ? CASE_PHRASES : [])];
let PHRASES = phrasesFor(lang);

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

  const activeCase = setupWorkVariant({ coarsePointer });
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
  }

  // Stroke and dust sizes are in device pixels; convert world-space size to pixels. From
  // the camera's fov.
  function applyPixelScale() {
    const pixelScale = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    field.setPixelScale(pixelScale, renderer.domElement.width, renderer.domElement.height);
    dust.material.uniforms.uPixelScale.value = pixelScale;
  }

  resize();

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
  // SPIKE: while the chain rests on WORK, the field can spell a case instead
  // (caseShown), morphing to caseTo over caseT. The chain's middle phrase is
  // whatever caseShown is, so leaving for ABOUT ME needs no detour via WORK.
  let caseShown = WORK;
  let caseTo = WORK;
  let caseT = 0;
  let lastScrollY = window.scrollY;
  let scrollDir = 1;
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

  /** Which phrase the scroll asks for, given which way the visitor is going. */
  function chainTarget(mapped) {
    const link = Math.min(Math.floor(mapped), CHAIN_MAX - 1);
    const f = mapped - link;
    if (f <= 0.0005 || f >= 0.9995) return Math.round(mapped);
    if (scrollDir > 0) return link + (f > SCROLL_COMMIT ? 1 : 0);
    return link + (f < 1 - SCROLL_COMMIT ? 0 : 1);
  }

  /** Opens a section's text once its phrase has formed, or been passed. */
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

    // Track scroll direction and idleness for the morph, even while paused.
    const sy = window.scrollY;
    const dS = sy - lastScrollY;
    if (Math.abs(dS) > 0.5) scrollDir = Math.sign(dS);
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

      // A fixed-rate ramp rather than exponential smoothing: the shader staggers
      // each particle over smoothstep(s, s + 0.45, uMorph) with s up to 0.55, so
      // the last particles only land when uMorph reaches exactly 1. An
      // asymptotic approach would leave the phrase permanently half-formed.
      let target = chainTarget(mapped);
      // A case morph in progress finishes before the chain moves on.
      if (CASE_MODE && caseTo !== caseShown) target = 1;
      const before = chainShown;
      const diff = target - chainShown;
      chainShown += Math.sign(diff) * Math.min(Math.abs(diff), rate);
      if (chainShown === target && before !== target) landedAt = now;

      const moving = chainShown !== target;
      const formed = !moving && now - landedAt > FORMED_MS;
      if (chainShown > 1 || (formed && chainShown === 1)) release('work');
      if (chainShown === 2 && formed) release('about');

      const chain = [REST, caseShown, ABOUT];
      if (CASE_MODE && chainShown === 1 && target === 1) {
        const c = activeCase(vh);
        const want = c === null ? WORK : CASE_BASE + c;
        if (caseTo === caseShown && want !== caseShown) {
          caseTo = want;
          caseT = 0;
        }
        if (caseTo !== caseShown) {
          caseT = Math.min(1, caseT + rate);
          usePair(caseShown, caseTo);
          morphT = caseT;
          transitioning = true;
          if (caseT === 1) {
            caseShown = caseTo;
            caseT = 0;
            landedAt = now;
            usePair(caseShown, ABOUT);
            morphT = 0;
          }
        } else {
          usePair(caseShown, ABOUT);
          morphT = 0;
        }
      } else if (chainShown > 0.0005) {
        const link = Math.min(Math.floor(chainShown), CHAIN_MAX - 1);
        usePair(chain[link], chain[link + 1]);
        morphT = chainShown - link;
        transitioning = moving;
      } else if (pairB !== HOVER) {
        // Leaving the chain for hover mode. Both show REST at zero, so this
        // only has to wait out any residual blend before swapping.
        chainShown = 0;
        caseShown = caseTo = WORK;
        caseT = 0;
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

      field.setMorph(ease(morphT));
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
