import * as THREE from 'three';

import './styles.css';
import { ParticleField, GAME_PHRASE } from './ParticleField.js';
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
import { clickAction } from './game/clickRules.js';
import { exitLabel } from './game/text.js';

const FOV = 50;
const FIELD_WIDTH = 10;
const FILL = 0.86; // fraction of the viewport width the phrase spans

// Margin around the phrase's own letterforms, in world units — the hover box is
// measured from the glyphs at build time, not from the raster box, which is far
// taller and wider than the word and made the hover trigger from empty space.
const HOVER_MARGIN = 0.12;
// Hysteresis, so a cursor resting on the boundary doesn't chatter.
const HOVER_SLACK = 0.18;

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
// (2026-11-23). Parallax is how far the camera drifts with the cursor, in
// world units.
const tune = {
  parallaxX: 0.46,
  parallaxY: 0.5,
  fluidPointer: 7.5,
  fluidScroll: 0.22,
  dissipation: 0.927,
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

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

// After the name's phrases come the game's two virtual phrases: the game itself and the
// space its score text is built into (src/game). Both are the same in either
// language, so a language switch keeps their destinations.
const SCORE_PLACEHOLDER = '0,0 s';
const phrasesFor = (l) => [...(ALL_PHRASES[l] ?? ALL_PHRASES.en), GAME_PHRASE, SCORE_PLACEHOLDER];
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
  // The game's phrase indices, after the name's phrases.
  const GAME = (ALL_PHRASES[lang] ?? ALL_PHRASES.en).length;
  const SCORE = GAME + 1;

  const fluid = createFluid(renderer, { res: L.fluidRes, iterations: L.fluidIter });

  const field = new ParticleField(renderer, {
    size: L.grid,
    keep: L.keep,
    lookSize: L.lookSize,
    glow: L.glow,
    fieldWidth: FIELD_WIDTH,
    phrases: PHRASES,
    palette: 'white',
    reducedMotion,
    fluid,
  });
  field.scene.background = new THREE.Color(background);
  // The field was built with both game phrases already; this only marks them.
  field.setGame(GAME, SCORE);
  const dust = createDust(L.dust, { fieldWidth: FIELD_WIDTH, reducedMotion });
  dust.material.uniforms.uFluid.value = fluid.texture;
  field.scene.add(dust);
  // The background motes are switched off: the word stands alone on black.
  dust.visible = false;

  const post = createPost(renderer, field.scene, camera, { background, bloomScale: L.bloom });

  // At the top of the page the morph runs REST -> PRODUCT DESIGNER under hover;
  // once scrolling starts it hands over to the scroll chain.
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
  }

  // gl_PointSize is in device pixels; convert world-space size to pixels. From
  // the camera's current fov, which the game widens while it runs.
  function applyPixelScale() {
    const pixelScale = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    field.setPixelScale(pixelScale);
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

  // Hover ---------------------------------------------------------------
  let hovering = false;
  let morphT = 0; // raw 0..1 ramp for hover; ease() is applied on the way to the shader


  /** Is the cursor on the word itself? Tested against its measured ink extent. */
  function pointerOverText() {
    if (!pointer.targetActive || !pointer.hasSample) return false;
    // Widen the box slightly once already inside, so resting on the edge
    // doesn't flip the state every frame.
    const slack = HOVER_MARGIN + (hovering ? HOVER_SLACK : 0);
    const p = pointer.target;
    const restBounds = field.boundsOf(REST);
    return (
      Math.abs(p.x) < restBounds.halfW + slack && Math.abs(p.y) < restBounds.halfH + slack
    );
  }

  const onName = (p) => {
    const b = field.boundsOf(REST);
    return Math.abs(p.x) < b.halfW + HOVER_MARGIN && Math.abs(p.y) < b.halfH + HOVER_MARGIN;
  };

  // Where a click lands on the plane the field lives on. Taken from the click
  // itself: on a touch screen the pointer has already lifted and left by the
  // time the click arrives, so the tracked pointer no longer has a position.
  const clickRay = new THREE.Vector3();
  const clickPoint = new THREE.Vector3();
  function worldAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    clickRay
      .set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    const t = -camera.position.z / clickRay.z;
    return clickPoint.copy(camera.position).addScaledVector(clickRay, t);
  }

  // Clicking the name starts the game. Touch devices have no hover, so a tap
  // anywhere else on the hero still toggles PRODUCT DESIGNER.
  let tapped = false;
  window.addEventListener('click', (e) => {
    // The game handles its own clicks.
    if (game?.active) return;
    if (window.scrollY > 4 || chainShown > 0 || swap) return;
    if (e.target.closest?.('a, button, section, footer')) return;
    const at = worldAt(e.clientX, e.clientY);
    const action = clickAction({ onName: onName(at), reducedMotion, gameActive: false });
    if (action === 'startGame') {
      startGame(REST);
      return;
    }
    if (coarsePointer && !reducedMotion) tapped = !tapped;
  });

  // The game (src/game), loaded on the first click that starts it. Visitors
  // who never click the name never download it.
  let game = null;
  let gameLoad = null;
  let curLang = lang;
  const exitButton = document.querySelector('[data-game-exit]');
  // Disabled while the game runs: CSS only hides it, and a programmatic or
  // assistive-tech click would still switch the page's language mid-game.
  const langToggle = document.querySelector('[data-lang-toggle]');
  // Made inert while the game runs: the keyboard cannot reach the page's links
  // (focusing one would scroll the locked page under the game).
  const pageParts = [document.querySelector('main'), document.querySelector('.overlay')].filter(Boolean);
  let focusBefore = null; // what had the keyboard focus when the game entered
  // Bumped by Esc: a start still loading the game module is dropped.
  let startToken = 0;

  /** Can the game start right now? */
  function canStart() {
    return !(reducedMotion || swap || chainShown > 0 || window.scrollY > 4);
  }

  function startGame(from) {
    if (!canStart()) return;
    const token = ++startToken;
    const wanted = () => token === startToken && canStart();
    gameLoad ??= import('./game/index.js').then(({ createGame }) => {
      game = createGame({
        field,
        camera,
        renderer,
        indices: { REST, GAME, SCORE },
        level: () => level,
        lang: () => curLang,
        // The pose the hero's next frame would set (see step()), read live:
        // cameraZ follows a resize made mid-game.
        heroPose: () => ({ px: camX * tune.parallaxX, py: camY * tune.parallaxY, pz: cameraZ }),
        hooks: { onEnter: onGameEnter, onExited: onGameExited, onRunEnd: onGameRunEnd },
      });
      // From here on CSS alone shows it, while html.game-on is set.
      if (exitButton) exitButton.hidden = false;
      return game;
    });
    gameLoad.then(
      (g) => {
        // The visitor may have moved on while the module (and, on the first
        // start, the game's programs) loaded.
        if (!g.active && wanted()) g.start(from, wanted).catch((err) => console.warn(err));
      },
      (err) => {
        gameLoad = null;
        console.warn(err);
      }
    );
  }

  function onGameEnter() {
    focusBefore = document.activeElement;
    document.documentElement.classList.add('game-on');
    if (langToggle) langToggle.disabled = true;
    for (const el of pageParts) el.inert = true;
    exitButton?.setAttribute('aria-label', exitLabel(curLang));
    // The keyboard starts on the "×": the way out, and nothing to scroll to.
    exitButton?.focus({ preventScroll: true });
    document.body.style.cursor = '';
    cursorHint = false;
    dust.visible = false;
    probingBefore = probing;
    probing = false;
    field.setDim(0);
    field.setSnap(0);
    field.setRepelScale(0);
    post.setBloomScale(L.bloom);
  }

  function onGameExited() {
    document.documentElement.classList.remove('game-on');
    if (langToggle) langToggle.disabled = false;
    for (const el of pageParts) el.inert = false;
    // The focus goes back where it was (the language toggle too, which the
    // game disabled), if that is still in the page; else it rests on body.
    const back = focusBefore;
    focusBefore = null;
    if (document.activeElement === exitButton) exitButton.blur();
    if (back && back !== document.body && back.isConnected && !back.disabled && !back.closest('[inert]')) {
      back.focus({ preventScroll: true });
    }
    // The probe gets back what the game took, unless a stepDown already
    // reached level 1. Samples taken before the game do not count.
    probing = probingBefore && level > 1;
    probe.length = 0;
    camera.fov = FOV;
    camera.updateProjectionMatrix();
    applyPixelScale();
    // Back on the name. Set the pair directly: usePair's cache may already
    // say REST -> HOVER (a game started from the name) while the field is on
    // the game's own pair.
    field.setPair(REST, HOVER);
    pairA = REST;
    pairB = HOVER;
    field.setMorph(0);
    morphT = 0;
    chainShown = 0;
    tapped = false;
  }

  // A run that ran slow steps the quality down; the next run's budget follows.
  function onGameRunEnd({ slow }) {
    if (slow && level > 1) stepDown();
  }

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    startToken++; // drops a start still loading the module
    // While starting, requestExit cancels the start (the hero was never left).
    if (game?.active || game?.starting) game.requestExit();
  });
  exitButton?.addEventListener('click', () => game?.requestExit());

  // The name reads as clickable: the cursor says so.
  let cursorHint = false;
  function updateCursor(atTop) {
    const want = !reducedMotion && atTop && pointerOverText();
    if (want === cursorHint) return;
    cursorHint = want;
    document.body.style.cursor = want ? 'pointer' : '';
  }

  // Scroll morph state (see CHAIN_MS above) --------------------------------
  let chainShown = 0; // what the field displays, 0..CHAIN_MAX
  let lastScrollY = window.scrollY;
  let scrollDir = 1;
  let landedAt = -Infinity; // when the field last arrived on a phrase
  let snap = 0;

  // Language switch in place (see homeI18n.js). While `swap` is set the field
  // re-forms the phrase on screen in the new language, on the same clock and
  // with the same landing as every other phrase change.
  let swap = null;
  onHomeSwitch(async (next) => {
    // The toggle is hidden during the game; the field's phrases stay put.
    if (swap || game?.active) return;
    curLang = next;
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
  let probingBefore = probing; // whether the probe was on when a game entered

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
  let camX = 0;
  let camY = 0;
  let paused = false;

  function step(dt, now) {
    const { workProgress, aboutProgress, coverage, fade, hidden } = scrollWork.update(vh);

    // Track scroll direction and idleness for the morph, even while paused.
    const sy = window.scrollY;
    const dS = sy - lastScrollY;
    if (Math.abs(dS) > 0.5) scrollDir = Math.sign(dS);
    lastScrollY = sy;

    // While the game runs it drives the field and the camera; the hero's own
    // per-frame logic waits. Ahead of the pause below: the page is locked at
    // the top while the game runs, but if anything scrolled it (a focused
    // link, find in page) an opaque section would pause the frame and freeze
    // the game with Esc unable to finish. Back to the top, and play on.
    if (game?.active) {
      paused = false;
      if (window.scrollY !== 0) window.scrollTo(0, 0);
      elapsed += dt;
      frames++;
      game.update(dt, now);
      field.update(dt, elapsed);
      post.render(dt, elapsed);
      // As while paused: the pointer's travel during the game is not a stir.
      lastPx = px;
      lastPy = py;
      return;
    }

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

    // Camera parallax with the pointer.
    if (!reducedMotion && px !== null) {
      const k = 1 - Math.exp(-dt * 2.2);
      camX += ((px / vw) * 2 - 1 - camX) * k;
      camY += (-((py / vh) * 2 - 1) - camY) * k;
    }
    camera.position.set(camX * tune.parallaxX, camY * tune.parallaxY, cameraZ);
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
      const target = chainTarget(mapped);
      const before = chainShown;
      const diff = target - chainShown;
      chainShown += Math.sign(diff) * Math.min(Math.abs(diff), rate);
      if (chainShown === target && before !== target) landedAt = now;

      const moving = chainShown !== target;
      const formed = !moving && now - landedAt > FORMED_MS;
      if (chainShown > 1 || (formed && chainShown === 1)) release('work');
      if (chainShown === 2 && formed) release('about');

      if (chainShown > 0.0005) {
        const link = Math.min(Math.floor(chainShown), CHAIN_MAX - 1);
        usePair(CHAIN[link], CHAIN[link + 1]);
        morphT = chainShown - link;
        hovering = false;
        transitioning = moving;
      } else if (pairB !== HOVER) {
        // Leaving the chain for hover mode. Both show REST at zero, so this
        // only has to wait out any residual blend before swapping.
        chainShown = 0;
        const was = morphT;
        morphT = Math.max(morphT - rate, 0);
        if (morphT === 0) usePair(REST, HOVER);
        if (morphT === 0 && was > 0) landedAt = now;
        hovering = false;
        transitioning = morphT > 0;
      } else {
        hovering = coarsePointer ? tapped : pointerOverText();
        const was = morphT;
        morphT = THREE.MathUtils.clamp(morphT + (hovering ? rate : -rate), 0, 1);
        if (morphT !== was && (morphT === 0 || morphT === 1)) landedAt = now;
        transitioning = morphT > 0 && morphT < 1;
      }

      field.setMorph(ease(morphT));
    }

    updateCursor(!swap && chainShown === 0 && window.scrollY <= 4);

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
  if (/ajuste/.test(location.hash)) {
    import('./tuning.js').then(({ attachTuning }) => attachTuning(tuningCtx)).catch(console.warn);
  }

  // #jogo in the address starts the game from the name, after the first frame.
  if (/jogo/.test(location.hash) && !reducedMotion) {
    requestAnimationFrame(() => requestAnimationFrame(() => startGame(REST)));
  }

  if (import.meta.env.DEV) {
    const label = (i) =>
      typeof PHRASES[i] === 'string' ? PHRASES[i] : i === GAME ? 'GAME' : String(i);
    const snapshot = () => ({
      frames,
      level,
      paused,
      hovering,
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
      get game() {
        return game;
      },
    };
  }
}

boot().catch((err) => {
  console.error(err);
  showFatal(err.message ?? 'Failed to start the particle field.');
});
