import * as THREE from 'three';
import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js';

import simplex from './shaders/lib/simplex3d.glsl?raw';
import curl from './shaders/lib/curl.glsl?raw';
import simVelocity from './shaders/simVelocity.frag?raw';
import simPosition from './shaders/simPosition.frag?raw';
import pointsVert from './shaders/points.vert?raw';
import pointsFrag from './shaders/points.frag?raw';

import { arrange, buildTarget, buildTargetInSlices, referenceLetter, toDataTexture } from './textTargets.js';
import { createPaletteTexture } from './palette.js';

// No #include preprocessor here — the noise library is just concatenated in.
const VELOCITY_SHADER = `${simplex}\n${curl}\n${simVelocity}`;
const POINTS_VERT = `${simplex}\n${pointsVert}`;

// The damping term works out to c = -60*ln(damping) per second, so critical
// damping sits at spring = (c/2)^2 — about 8.0 at 0.91. Sitting just above it
// gives a soft arrival with the faintest overshoot, settling over ~0.8s. The
// earlier 16/0.88 pair was well above critical and snapped into place.
// Tuned by Gabriel in the #ajuste panel (2026-11-23).
// Share of the particles drawn as strokes, unless the level sets its own
// (quality.js). Only these are put in the geometry, so the tuning panel can
// lower it live (uLineKeep, where STROKE_KEEP means all of them); with #ajuste
// it can raise it up to three times (headroom).
const STROKE_KEEP = 0.075;
// Every phrase is drawn like WORK: as many hairs per letter, and as much light
// per area. WORK's ink area over its letter size squared, and its ink area over
// the field width squared (both depend only on the font; textTargets.js).
const WORK_INK_PER_LETTER2 = 1.285;
const WORK_INK = 0.0604;
// The name has the most letters per ink, and needs about 3.3x WORK's strokes.
const DENSE_MAX = 3.6;

const DEFAULTS = {
  spring: 8.1,
  damping: 0.91,
  // Bigger, slower eddies. Displacement is force/spring, so a softer spring
  // lets the same turbulence loosen the letterforms more.
  turbulence: 0.28,
  noiseScale: 0.28,
  flow: 0.055,
  maxSpeed: 10.0,
  // Equilibrium displacement under the cursor is repel/spring world units:
  // about 0.6 here, spread over a radius of 1.27 — a soft swell rather than a
  // sharp dent.
  repel: 4.8,
  wake: 0.06,
  radius: 1.27,
  // ~2 device pixels per particle. Larger than that and 262k additive sprites
  // overdraw each other into a solid white slab with no letterforms left.
  pointSize: 0.0135,
  // Lower than the 0.62 this ran at before the bloom pass: the field now
  // renders in linear light and is encoded on output, which lifts mid-tones,
  // and the bloom adds its own glow on top.
  opacity: 0.18,
  // Feature size of the hue field, in world units of ~1/colorScale. At 0.34 the
  // whole phrase fell inside one or two patches and read as flat tinting.
  colorScale: 1.1,
  colorSpread: 1.3,
  // Screen-space fluid, in world units of push per texel-per-step of fluid
  // velocity. The springs pull everything back, so this reads as a wave through
  // the letterforms that settles rather than as a smear. Above ~12 a fast swipe
  // tore the phrase apart into bright clumps.
  fluidForce: 7.2,
  // Depth of field. Particles away from the phrase's plane grow and dim, so
  // anything flying in depth during a morph reads as out-of-focus light.
  dof: 0.33,
};


export class ParticleField {
  /**
   * @param {THREE.WebGLRenderer} renderer
   * @param {{ size:number, fieldWidth:number, phrases:string[], palette:string, reducedMotion:boolean }} opts
   */
  constructor(renderer, opts) {
    this.renderer = renderer;
    this.size = opts.size;
    this.count = opts.size * opts.size;
    this.fieldWidth = opts.fieldWidth;
    this.phrases = opts.phrases;
    this.paletteName = opts.palette ?? 'editions';
    this.reducedMotion = !!opts.reducedMotion;
    this.glow = opts.glow ?? 1;
    this.keep = opts.keep ?? STROKE_KEEP;
    // The tuning panel can draw up to this many times more strokes; only then
    // are the extra ones put in the geometry (hidden until asked for).
    this.keepMax = Math.min(1, this.keep * DENSE_MAX * (opts.headroom ?? 1));
    // The grid the stroke size was tuned for. A level can simulate a smaller
    // grid and draw a larger share of it, keeping the same strokes.
    this.lookSize = opts.lookSize ?? opts.size;

    // Which particle takes the k-th place of every phrase, and each particle's
    // own depth (textTargets.arrange). Fixed for the field's life, so a hair
    // keeps its place in the word through every phrase change.
    this.order = new Uint32Array(this.count);
    for (let i = 0; i < this.count; i++) this.order[i] = i;
    for (let i = this.count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = this.order[i];
      this.order[i] = this.order[j];
      this.order[j] = t;
    }
    this.depths = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) this.depths[i] = (Math.random() - 0.5) * 0.32;

    this.scene = new THREE.Scene();

    this.#buildTargets();
    this.#buildCompute(opts.fluid);
    this.#buildPoints();

    // Invariant: at rest, morph is 0 and the field is showing indexA. `settle()`
    // restores that after every transition. Without it, a completed morph left
    // the field displaying indexB while indexA still named the previous phrase,
    // so the next advance() snapped a whole phrase forward and skipped one.
    this.morph = 0;
    this.indexA = 0;
    this.indexB = 0;
    this.#applyTargets();
  }

  // Only the two phrases the top of the page needs are built up front. Each
  // one rasterises a 2048×512 canvas and samples every particle from it, which
  // is roughly 90ms of main thread apiece; building all four before the first
  // frame was a 350ms stall behind the preloader. The rest are built in idle
  // time by buildRemaining(), or on demand if scroll gets there first.
  #buildTargets() {
    this.targets = new Array(this.phrases.length).fill(null);
    this.bounds = new Array(this.phrases.length).fill(null);
    this.jitter = null;

    this.#target(0);
    this.#target(1);

    this.firstPositions = this.targets[0].image.data;
  }

  #target(i) {
    if (this.targets[i]) return this.targets[i];
    const { positions, jitter, bounds } = buildTarget(this.phrases[i], {
      count: this.count,
      fieldWidth: this.fieldWidth,
    });
    this.#store(i, positions, jitter, bounds);
    return this.targets[i];
  }

  #store(i, positions, jitter, bounds) {
    // Brightness is assigned once and travels with the particle. Re-rolling it
    // per phrase would make the whole field flicker on every transition.
    if (!this.jitter) this.jitter = jitter;
    this.targets[i] = toDataTexture(arrange(positions, this.order, this.depths), this.size);
    this.bounds[i] = bounds;
  }

  /**
   * Build the phrases not needed at the top of the page in slices between
   * frames. If scroll reaches one first, #target() builds it on the spot and
   * the slower copy is dropped when it arrives.
   */
  async buildRemaining() {
    const phrases = this.phrases;
    for (let i = 0; i < phrases.length; i++) {
      if (this.targets[i]) continue;
      const { positions, jitter, bounds } = await buildTargetInSlices(phrases[i], {
        count: this.count,
        fieldWidth: this.fieldWidth,
      });
      // A language switch mid-build replaces the phrase set; drop the stale one.
      if (this.phrases !== phrases) return;
      if (!this.targets[i]) this.#store(i, positions, jitter, bounds);
    }
  }

  /**
   * Language switch, step 1: sample the new language's versions of the
   * phrases in `indices` (the one on screen and the two the current pair
   * needs), in slices between frames so the page keeps animating. The rest of
   * the set is built after the switch by buildRemaining(), or on demand if
   * scroll asks for one first.
   */
  async preparePhrases(phrases, indices) {
    const targets = new Array(phrases.length).fill(null);
    const bounds = new Array(phrases.length).fill(null);
    // A phrase that reads the same in both languages (the name) keeps its
    // texture. Resampling it would give every particle a new random spot in
    // the same word, and the whole field would shuffle sideways for nothing.
    for (let i = 0; i < phrases.length; i++) {
      if (phrases[i] === this.phrases[i] && this.targets[i]) {
        targets[i] = this.targets[i];
        bounds[i] = this.bounds[i];
      }
    }
    for (const i of new Set(indices)) {
      if (targets[i]) continue;
      const job = await buildTargetInSlices(phrases[i], { count: this.count, fieldWidth: this.fieldWidth });
      targets[i] = toDataTexture(arrange(job.positions, this.order, this.depths), this.size);
      bounds[i] = job.bounds;
    }
    this.pending = { phrases, targets, bounds };
  }

  /**
   * Step 2: point the field from phrase `index` in the old language to the
   * same phrase in the new one. The caller drives setMorph() from 0 to 1, as
   * for any other transition, then calls endSwap().
   */
  beginSwap(index) {
    const u = this.velVar.material.uniforms;
    u.uTargetA.value = this.#target(index);
    u.uTargetB.value = this.pending.targets[index];
    this.#applyScales(index, index);
    this.setMorph(0);
  }

  /** Step 3: the new set becomes the field's own; the old textures go. */
  endSwap() {
    const { phrases, targets, bounds } = this.pending;
    for (const t of this.targets) if (t && !targets.includes(t)) t.dispose();
    this.phrases = phrases;
    this.targets = targets;
    this.bounds = bounds;
    this.pending = null;
    this.#applyTargets();
    this.buildRemaining();
  }

  /**
   * Put every particle on phrase `index` at once, at rest. Reduced motion uses
   * this for the language switch, where the usual flight across the screen is
   * exactly the movement the visitor asked not to see.
   */
  jumpTo(index) {
    const target = this.#target(index);
    for (const rt of this.posVar.renderTargets) this.gpu.renderTexture(target, rt);
    if (!this.zeroTexture) {
      this.zeroTexture = this.gpu.createTexture();
      this.zeroTexture.image.data.fill(0);
      this.zeroTexture.needsUpdate = true;
    }
    for (const rt of this.velVar.renderTargets) this.gpu.renderTexture(this.zeroTexture, rt);
  }

  #buildCompute(fluid) {
    const gpu = new GPUComputationRenderer(this.size, this.size, this.renderer);
    gpu.setDataType(THREE.FloatType);

    const pos0 = gpu.createTexture();
    const vel0 = gpu.createTexture();

    // The field starts already formed on the first phrase: the site opens on
    // the name, with no gather from a loose cloud.
    pos0.image.data.set(this.firstPositions);
    vel0.image.data.fill(0);

    this.posVar = gpu.addVariable('texturePosition', simPosition, pos0);
    this.velVar = gpu.addVariable('textureVelocity', VELOCITY_SHADER, vel0);

    gpu.setVariableDependencies(this.posVar, [this.posVar, this.velVar]);
    gpu.setVariableDependencies(this.velVar, [this.posVar, this.velVar]);

    const t = this.reducedMotion ? 0.02 : DEFAULTS.turbulence;

    this.posVar.material.uniforms.uDt = { value: 0 };

    const uTime = { value: 0 };

    Object.assign(this.velVar.material.uniforms, {
      uTime,
      uFlowTime: { value: 0 },
      uDt: { value: 0 },
      uMorph: { value: 0 },
      uTargetA: { value: null },
      uTargetB: { value: null },
      uMouse: { value: new THREE.Vector3(1e6, 1e6, 0) },
      uMouseVel: { value: new THREE.Vector3() },
      uMouseActive: { value: 0 },
      uRepel: { value: DEFAULTS.repel },
      uWake: { value: DEFAULTS.wake },
      uRadius: { value: DEFAULTS.radius },
      uSpring: { value: DEFAULTS.spring },
      uDamping: { value: DEFAULTS.damping },
      uTurbulence: { value: t },
      uNoiseScale: { value: DEFAULTS.noiseScale },
      uFlow: { value: DEFAULTS.flow },
      uMaxSpeed: { value: DEFAULTS.maxSpeed },
      uSnap: { value: 0 },
      uSweep: { value: this.fieldWidth },
      uRepelScale: { value: 1 },
      uHeadRot: { value: new THREE.Matrix3() },
      uHeadPivot: { value: new THREE.Vector3() },
      uHeadA: { value: 0 },
      uHeadB: { value: 0 },
      uFluid: { value: fluid?.texture ?? null },
      uFluidForce: { value: fluid ? DEFAULTS.fluidForce : 0 },
      uViewProj: { value: new THREE.Matrix4() },
    });
    this.fluid = fluid ?? null;

    for (const v2 of [this.posVar, this.velVar]) {
      v2.wrapS = THREE.ClampToEdgeWrapping;
      v2.wrapT = THREE.ClampToEdgeWrapping;
      v2.minFilter = THREE.NearestFilter;
      v2.magFilter = THREE.NearestFilter;
    }

    const error = gpu.init();
    if (error !== null) throw new Error(`GPUComputationRenderer: ${error}`);

    this.gpu = gpu;
  }

  #geometryFor(indices, picks) {
    // One quad, drawn once per particle: points.vert lays it along the
    // particle's stroke. Corners run -0.5..0.5 on both axes.
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)
    );
    geometry.setIndex([0, 1, 2, 0, 2, 3]);

    const n = indices.length;
    const refs = new Float32Array(n * 2);
    const jitter = new Float32Array(n);
    indices.forEach((i, k) => {
      jitter[k] = this.jitter[i];
      const x = i % this.size;
      const y = (i / this.size) | 0;
      refs[k * 2 + 0] = (x + 0.5) / this.size;
      refs[k * 2 + 1] = (y + 0.5) / this.size;
    });
    geometry.setAttribute('aRef', new THREE.InstancedBufferAttribute(refs, 2));
    geometry.setAttribute('aJitter', new THREE.InstancedBufferAttribute(jitter, 1));
    geometry.setAttribute('aPick', new THREE.InstancedBufferAttribute(new Float32Array(picks), 1));
    geometry.instanceCount = n;
    return geometry;
  }

  #buildPoints() {

    // Only the particles drawn as strokes go into the geometry. points.vert
    // keeps a fixed random subset (uLineKeep) and hides the rest; handing the
    // GPU the hidden ones too cost ~85% of the vertex work for nothing. The
    // choice is made here and handed over as aPick, so the shader (which can
    // still thin the set further from the tuning panel) agrees with it
    // exactly. The simulation keeps every particle.
    const fract = (v) => v - Math.floor(v);
    const kept = [];
    const picks = [];
    for (let i = 0; i < this.count; i++) {
      const u = ((i % this.size) + 0.5) / this.size;
      const v = (((i / this.size) | 0) + 0.5) / this.size;
      const pick = fract(Math.sin(u * 63.7264 + v * 10.873) * 37812.1458);
      if (pick <= this.keepMax) {
        kept.push(i);
        // Rescaled so uLineKeep always reads as a share of the field the look
        // was tuned on (STROKE_KEEP = every stroke), whatever this level keeps; a
        // saved tuning preset then means the same on every level.
        picks.push((pick * STROKE_KEEP) / this.keep);
      }
    }
    const geometry = this.#geometryFor(kept, picks);

    this.palette = createPaletteTexture(this.paletteName);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uPositions: { value: null },
        uTargetA: this.velVar.material.uniforms.uTargetA,
        uTargetB: this.velVar.material.uniforms.uTargetB,
        uVelocities: { value: null },
        uDrag: { value: 0.18 },
        uPalette: { value: this.palette },
        // Halving the grid quarters the particle count, so each point has to
        // cover four times the area to keep the same coverage — double the
        // diameter. Without this the low-power path renders a threadbare field.
        uSize: { value: DEFAULTS.pointSize * (512 / this.lookSize) },
        uPixelScale: { value: 1 },
        uViewport: { value: new THREE.Vector2(1, 1) },
        uOpacity: { value: DEFAULTS.opacity },
        // Each level's own light per particle: the finer levels draw more of
        // them, so each carries less (see quality.js).
        uGlow: { value: this.glow },
        uSizeVar: { value: 0 },
        uMinSize: { value: 1 },
        uVolume: { value: 0.7 },
        uLines: { value: 1 },
        uLineLen: { value: 22 },
        uLineKeep: { value: STROKE_KEEP },
        uFluid: { value: null },
        // Stroke scale of each end of the morph: its letters' size relative
        // to the name's, so a tuned look carries over to WORK and ABOUT ME.
        uScaleA: { value: 1 },
        uScaleB: { value: 1 },
        uDenseA: { value: 1 },
        uDenseB: { value: 1 },
        uGrowA: { value: 1 },
        uGrowB: { value: 1 },
        uLightA: { value: 1 },
        uLightB: { value: 1 },
        uMorph: this.velVar.material.uniforms.uMorph,
        uFur: { value: 1 },
        uFlowScale: { value: 0.3 },
        uFlowSeed: { value: 0 },
        uScatter: { value: 0.09 },
        uLenVar: { value: 1 },
        uCurve: { value: 0 },
        uThick: { value: 1 },
        uTaper: { value: 0 },
        uFurSens: { value: 0.12 },
        uColorScale: { value: DEFAULTS.colorScale },
        uColorSpread: { value: DEFAULTS.colorSpread },
        uFocus: { value: 10 },
        uDof: { value: this.reducedMotion ? 0 : DEFAULTS.dof },
      },
      vertexShader: POINTS_VERT,
      fragmentShader: pointsFrag,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      // The quads are laid out in screen space, y down; their winding is
      // whatever the stroke's angle makes it.
      side: THREE.DoubleSide,
    });

    this.points = new THREE.Mesh(geometry, this.material);
    // Positions live in a texture, so the CPU-side bounds are meaningless.
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  /**
   * Scale phrase i about its centre by s and move it by (ox, oy), in world
   * units. The home page sets the name this way into its slot in the opening
   * paragraph. Its letters, ink and extents scale with it, so the rest of the
   * look follows its new size. `stroke` shortens its hairs further: at the
   * paragraph's size, hairs in the name's usual proportion blur the letters.
   */
  placePhrase(i, s, ox, oy, stroke = 1) {
    const tex = this.#target(i);
    this.placed ??= [];
    if (!this.placed[i]) {
      this.placed[i] = { data: tex.image.data.slice(), bounds: { ...this.bounds[i] } };
    }
    const { data: base, bounds: b } = this.placed[i];
    const data = tex.image.data;
    for (let k = 0; k < data.length; k += 4) {
      data[k] = base[k] * s + ox;
      data[k + 1] = base[k + 1] * s + oy;
    }
    tex.needsUpdate = true;
    this.bounds[i] = {
      ...b,
      halfW: b.halfW * s,
      halfH: b.halfH * s,
      letter: b.letter * s,
      ink: b.ink * s * s,
      stroke,
    };
    if (i === this.indexA || i === this.indexB) this.#applyScales(this.indexA, this.indexB);
  }

  /**
   * Replace phrase i and rebuild its target now (the home page's name, when
   * the paragraph it sits in reflows).
   */
  setPhrase(i, phrase) {
    this.phrases[i] = phrase;
    this.targets[i]?.dispose();
    this.targets[i] = null;
    this.bounds[i] = null;
    if (this.placed) this.placed[i] = null;
    this.#target(i);
    if (i === this.indexA || i === this.indexB) this.#applyTargets();
  }

  /**
   * Stroke scale of phrase i: its letter size over the name's as it is
   * rasterised on two lines, the size the look was tuned on.
   */
  scaleOf(i) {
    this.refLetter ??= referenceLetter(this.fieldWidth);
    const own = this.bounds[i]?.letter;
    return own ? (own / this.refLetter) * (this.bounds[i].stroke ?? 1) : 1;
  }

  /**
   * How phrase i is drawn to match WORK. dense: strokes, as a multiple of the
   * level's share; grow: extra stroke size where the level hasn't the
   * particles; light: light per stroke, for the same brightness per area.
   */
  densityOf(i) {
    const b = this.bounds[i];
    if (!b?.ink || !b.letter) return { dense: 1, grow: 1, light: 1 };
    const want = b.ink / (b.letter * b.letter) / WORK_INK_PER_LETTER2;
    const dense = Math.min(want, this.keepMax / this.keep);
    const grow = Math.sqrt(want / dense);
    const light = b.ink / (WORK_INK * this.fieldWidth * this.fieldWidth) / dense;
    return { dense, grow, light };
  }

  #applyScales(a, b) {
    const pu = this.material?.uniforms;
    if (!pu) return;
    pu.uScaleA.value = this.scaleOf(a);
    pu.uScaleB.value = this.scaleOf(b);
    const da = this.densityOf(a);
    const db = this.densityOf(b);
    pu.uDenseA.value = da.dense;
    pu.uDenseB.value = db.dense;
    pu.uGrowA.value = da.grow;
    pu.uGrowB.value = db.grow;
    pu.uLightA.value = da.light;
    pu.uLightB.value = db.light;
  }

  #applyTargets() {
    const u = this.velVar.material.uniforms;
    u.uTargetA.value = this.#target(this.indexA);
    u.uTargetB.value = this.#target(this.indexB);
    this.#applyScales(this.indexA, this.indexB);
  }

  /**
   * Pin the two ends of the morph. Unlike advance()/settle(), which walk a
   * cycle forward, this leaves uMorph free to be driven back and forth between
   * a resting phrase (a) and a hover phrase (b).
   */
  setPair(a, b) {
    this.indexA = a;
    this.indexB = b;
    this.#applyTargets();
  }

  /** Begin a transition from the phrase on screen to the next one. */
  advance() {
    if (this.targets.length < 2) return;
    this.indexB = (this.indexA + 1) % this.targets.length;
    this.#applyTargets();
    // Reset the uniform in the same breath as the swap. Leaving it at 1 for
    // even one frame points every particle at the *next* phrase and jerks.
    this.setMorph(0);
  }

  /** Call when a transition completes: B becomes the phrase at rest. */
  settle() {
    this.indexA = this.indexB;
    this.#applyTargets();
    this.setMorph(0);
  }

  /** World-space half-extents of a phrase's letterforms, strays excluded. */
  boundsOf(index) {
    this.#target(index);
    return this.bounds[index];
  }

  /** Index of the phrase currently on screen. */
  get currentIndex() {
    return this.morph >= 0.5 ? this.indexB : this.indexA;
  }

  /** Sets the morph. */
  setMorph(t) {
    this.morph = t;
    this.velVar.material.uniforms.uMorph.value = t;
  }

  setPointer({ position, velocity, active }) {
    const u = this.velVar.material.uniforms;
    u.uMouse.value.copy(position);
    u.uMouseVel.value.copy(velocity);
    u.uMouseActive.value = active;
  }

  /** Pixels per world unit at distance 1, and the drawing buffer's size. */
  setPixelScale(scale, width, height) {
    this.material.uniforms.uPixelScale.value = scale;
    if (width && height) this.material.uniforms.uViewport.value.set(width, height);
  }

  /** Multiplies the cursor's push. */
  setRepelScale(v) {
    this.velVar.material.uniforms.uRepelScale.value = v;
  }

  /** 0..1: how much stiffer the springs are while a scroll morph lands. */
  setSnap(v) {
    this.velVar.material.uniforms.uSnap.value = v;
  }

  /**
   * The camera moves with the pointer now, so the sim needs this frame's
   * view-projection to find each particle on the fluid, and the render pass
   * needs the distance to the phrase's plane to set the focus.
   */
  setCamera(camera, focus) {
    this.velVar.material.uniforms.uViewProj.value.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse
    );
    this.material.uniforms.uFocus.value = focus ?? camera.position.length();
  }

  /** 0..1, relative to the configured base opacity. */
  setDim(amount) {
    this.material.uniforms.uOpacity.value = DEFAULTS.opacity * (1 - amount);
  }

  update(dt, elapsed) {
    const pu = this.posVar.material.uniforms;
    const vu = this.velVar.material.uniforms;

    pu.uDt.value = dt;
    vu.uDt.value = dt;
    vu.uTime.value = elapsed;
    // The swirl's clock: a slow stir at rest, so the fur stays faintly alive
    // (IDLE_FLOW of the speed it used to run at all the time), and fastest
    // mid-flight while a phrase changes.
    const m = Math.min(Math.max(this.morph, 0), 1);
    this.flowClock = (this.flowClock ?? 0) + dt * (IDLE_FLOW + Math.sin(Math.PI * m) * 3);
    vu.uFlowTime.value = this.flowClock;
    if (this.fluid) {
      vu.uFluid.value = this.fluid.texture;
      this.material.uniforms.uFluid.value = this.fluid.texture;
    }

    this.gpu.compute();
    this.material.uniforms.uPositions.value =
      this.gpu.getCurrentRenderTarget(this.posVar).texture;
    this.material.uniforms.uVelocities.value =
      this.gpu.getCurrentRenderTarget(this.velVar).texture;
  }

  /** The current particle positions (xyzw per particle). For checks only. */
  readPositions() {
    const out = new Float32Array(this.count * 4);
    const rt = this.gpu.getCurrentRenderTarget(this.posVar);
    this.renderer.readRenderTargetPixels(rt, 0, 0, this.size, this.size, out);
    return out;
  }

  dispose() {
    this.gpu.dispose();
    this.points.geometry.dispose();
    this.material.dispose();
    for (const t of this.targets) t?.dispose();
    this.palette.dispose();
  }
}

// How fast the fur stirs at rest, as a share of the old constant swirl.
const IDLE_FLOW = 0.4;

export { DEFAULTS as FIELD_DEFAULTS, STROKE_KEEP };
