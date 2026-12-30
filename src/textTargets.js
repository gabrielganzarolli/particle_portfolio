import * as THREE from 'three';

// Swap this one line to restyle every phrase. A heavy grotesk is deliberate:
// thin serif strokes don't survive particle sampling — they read as dotted
// scribble rather than letterforms.
export const FONT_FAMILY = '"Archivo", "Helvetica Neue", "Arial Black", Arial, sans-serif';
export const FONT_WEIGHT = 800;

const RASTER_W = 2048;
const RASTER_H = 512;
// The score screen has two panes of several rows each, which a 4:1 band leaves
// small: its raster is twice as tall, so the digits can be twice the size.
const SCORE_H = 768;

/** Ensure the webfont is actually loaded before we rasterize anything. */
export async function readyFonts() {
  const probe = `${FONT_WEIGHT} 100px ${FONT_FAMILY}`;
  try {
    await document.fonts.load(probe, 'GABRIELĂÃO');
  } catch {
    /* falls back to the system stack */
  }
  await document.fonts.ready;
}

// A phrase with "\n" is rows, and one with "\f" is panes side by side (the
// score screen: the player's time on one side, the best times on the other).
// A row may start with "{scale}", "{scale|alpha}" or "{scale|alpha|weight}":
// its size relative to the rest, how dense its ink is (a lower alpha draws
// fewer particles, so it reads dimmer) and its font weight (small rows are set
// lighter: at weight 800 the counters of 0, 6, 8 and 9 fill in and the digits
// blur into each other). A pane that starts with "{<}" has its rows aligned to the
// left edge of the pane's block, so numbers line up; any other pane is centred.
// Each pane is centred vertically in its half of the width, and everything is
// drawn at the largest size at which every pane fits.
function parseRow(raw) {
  const m = /^\{([\d.]+)(?:\|([\d.]+))?(?:\|(\d+))?\}/.exec(raw);
  if (!m) return { text: raw, scale: 1, alpha: 1, weight: FONT_WEIGHT };
  return {
    text: raw.slice(m[0].length),
    scale: Number(m[1]),
    alpha: m[2] === undefined ? 1 : Number(m[2]),
    weight: m[3] === undefined ? FONT_WEIGHT : Number(m[3]),
  };
}

// Tracking, in font sizes: a lighter (small) row is also spaced out, so the
// particles of one digit do not run into the next.
const spacingOf = (r) => (r.weight < FONT_WEIGHT ? 0.07 : 0.02);

function rasterizeRows(phrase) {
  const H = SCORE_H;
  const canvas = document.createElement('canvas');
  canvas.width = RASTER_W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const panes = phrase.split('\f').map((raw) => {
    const left = raw.startsWith('{<}');
    return { left, rows: (left ? raw.slice(3) : raw).split('\n').map(parseRow) };
  });
  const padX = RASTER_W * 0.04;
  const maxW = RASTER_W - padX * 2;
  const paneW = maxW / panes.length;
  const LINE = 1.15; // line height, in font sizes
  const maxH = H * 0.96;

  const ref = 200;
  ctx.font = `${FONT_WEIGHT} ${ref}px ${FONT_FAMILY}`;
  const heightOf = (pane) => pane.rows.reduce((a, r) => a + r.scale, 0) * LINE; // in font sizes
  let size = Math.min(...panes.map((pane) => maxH / heightOf(pane)));
  for (const pane of panes) {
    for (const r of pane.rows) {
      if (r.text) {
        ctx.font = `${r.weight} ${ref}px ${FONT_FAMILY}`;
        ctx.letterSpacing = `${ref * spacingOf(r)}px`;
        size = Math.min(size, ((paneW * 0.92) / (ctx.measureText(r.text).width * r.scale)) * ref);
      }
    }
  }

  ctx.textBaseline = 'middle';
  panes.forEach((pane, p) => {
    const cx = padX + paneW * (p + 0.5);
    // The block's width at the final size, for a left-aligned pane.
    let block = 0;
    for (const r of pane.rows) {
      ctx.font = `${r.weight} ${size * r.scale}px ${FONT_FAMILY}`;
      ctx.letterSpacing = `${size * r.scale * spacingOf(r)}px`;
      block = Math.max(block, ctx.measureText(r.text).width);
    }
    let y = (H - heightOf(pane) * size) / 2;
    for (const r of pane.rows) {
      const fs = size * r.scale;
      const h = fs * LINE;
      if (r.text) {
        ctx.font = `${r.weight} ${fs}px ${FONT_FAMILY}`;
        ctx.letterSpacing = `${fs * spacingOf(r)}px`;
        ctx.fillStyle = `rgba(255,255,255,${r.alpha})`;
        ctx.textAlign = pane.left ? 'left' : 'center';
        ctx.fillText(r.text, pane.left ? cx - block / 2 : cx, y + h / 2);
      }
      y += h;
    }
  });
  return { data: ctx.getImageData(0, 0, RASTER_W, H).data, height: H, letter: size };
}

// The long phrases (the name, PRODUCT DESIGNER) are set as large as the
// longest single word, GANZAROLLI, allows, broken onto lines at their spaces
// and stacked, so they come close to the size of WORK and ABOUT ME instead of
// being squeezed onto one line.
// Rows (\n-separated phrases) keep their own sizing.
const LONGEST_WORD = 'GANZAROLLI';
const WORD_LINE = 1.1; // line height, in font sizes
const isWord = (phrase) => /^[A-ZÀ-Ý ]+$/.test(phrase);
let wordSize = 0;

function sizeForWords(ctx) {
  if (wordSize) return wordSize;
  const ref = 200;
  ctx.font = `${FONT_WEIGHT} ${ref}px ${FONT_FAMILY}`;
  ctx.letterSpacing = `${ref * 0.02}px`;
  const m = ctx.measureText(LONGEST_WORD);
  const refH = (m.actualBoundingBoxAscent || ref * 0.72) + (m.actualBoundingBoxDescent || 0);
  wordSize = Math.min(((RASTER_W * 0.92) / m.width) * ref, ((RASTER_H * 0.62) / refH) * ref);
  return wordSize;
}

/**
 * The letter size, in world units, that the name is rasterised at when it is
 * stacked on two lines. Stroke sizes are tuned relative to it (ParticleField
 * scaleOf), whatever size the name is drawn at on the page.
 */
export function referenceLetter(fieldWidth) {
  return (sizeForWords(document.createElement('canvas').getContext('2d')) * fieldWidth) / RASTER_W;
}

function singleLineSize(phrase) {
  const ctx = document.createElement('canvas').getContext('2d');
  const ref = 200;
  ctx.font = `${FONT_WEIGHT} ${ref}px ${FONT_FAMILY}`;
  const m = ctx.measureText(phrase);
  const refH = (m.actualBoundingBoxAscent || ref * 0.72) + (m.actualBoundingBoxDescent || 0);
  return Math.min(((RASTER_W * 0.92) / m.width) * ref, ((RASTER_H * 0.62) / refH) * ref);
}

function rasterizeWord(phrase) {
  const probe = document.createElement('canvas').getContext('2d');
  const size = sizeForWords(probe);
  probe.font = `${FONT_WEIGHT} ${size}px ${FONT_FAMILY}`;
  probe.letterSpacing = `${size * 0.02}px`;

  // Greedy wrap at spaces, so a line never runs past the width.
  const maxW = RASTER_W * 0.92;
  const lines = [];
  for (const word of phrase.split(' ')) {
    const last = lines[lines.length - 1];
    if (last && probe.measureText(`${last} ${word}`).width <= maxW) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }

  const H = lines.length > 1 ? SCORE_H : RASTER_H;
  const canvas = document.createElement('canvas');
  canvas.width = RASTER_W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.font = `${FONT_WEIGHT} ${size}px ${FONT_FAMILY}`;
  ctx.letterSpacing = `${size * 0.02}px`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  const step = size * WORD_LINE;
  lines.forEach((line, i) => {
    ctx.fillText(line, RASTER_W / 2, H / 2 + (i - (lines.length - 1) / 2) * step);
  });
  return { data: ctx.getImageData(0, 0, RASTER_W, H).data, height: H, letter: size };
}

/**
 * A phrase laid out by the page: words at the places the browser set them, in
 * CSS px. `words` are { text, x, baseline, width }, `font` the font size in
 * px. They are drawn in the same relative places, scaled to fill the raster,
 * each squeezed or stretched to the width the page gave it (canvas tracking
 * is not the page's on every browser). The raster's centre is the centre of
 * the words' box, `centre` below, so a caller can map it back onto the page.
 */
export function layoutBox({ words, font }, ctx = document.createElement('canvas').getContext('2d')) {
  ctx.font = `${FONT_WEIGHT} ${font}px ${FONT_FAMILY}`;
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText('GANZAROLLI');
  const A = m.fontBoundingBoxAscent ?? font * 0.9;
  const D = m.fontBoundingBoxDescent ?? font * 0.25;
  const x0 = Math.min(...words.map((w) => w.x));
  const x1 = Math.max(...words.map((w) => w.x + w.width));
  const y0 = Math.min(...words.map((w) => w.baseline)) - A;
  const y1 = Math.max(...words.map((w) => w.baseline)) + D;
  return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

function rasterizeLayout(layout) {
  const lines = new Set(layout.words.map((w) => Math.round(w.baseline))).size;
  const H = lines > 1 ? SCORE_H : RASTER_H;
  const canvas = document.createElement('canvas');
  canvas.width = RASTER_W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const box = layoutBox(layout, ctx);
  const sc = Math.min((RASTER_W * 0.92) / (box.x1 - box.x0), (H * 0.9) / (box.y1 - box.y0));
  const size = layout.font * sc;
  ctx.font = `${FONT_WEIGHT} ${size}px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';
  for (const w of layout.words) {
    const drawn = ctx.measureText(w.text).width;
    const x = RASTER_W / 2 + (w.x - box.cx) * sc;
    const y = H / 2 + (w.baseline - box.cy) * sc;
    ctx.setTransform((w.width * sc) / drawn, 0, 0, 1, x, y);
    ctx.fillText(w.text, 0, 0);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return { data: ctx.getImageData(0, 0, RASTER_W, H).data, height: H, letter: size };
}

function rasterize(phrase) {
  if (typeof phrase === 'object') return rasterizeLayout(phrase);
  if (/[\n\f]/.test(phrase)) return rasterizeRows(phrase);
  // A word that already fits one line larger than the shared size (WORK,
  // ABOUT ME) keeps its own, larger size; only the long phrases are lifted to
  // the shared size and stacked.
  if (isWord(phrase) && singleLineSize(phrase) < sizeForWords(document.createElement('canvas').getContext('2d'))) {
    return rasterizeWord(phrase);
  }
  const canvas = document.createElement('canvas');
  canvas.width = RASTER_W;
  canvas.height = RASTER_H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const padX = RASTER_W * 0.04;
  const maxW = RASTER_W - padX * 2;
  const maxH = RASTER_H * 0.62;

  // Fit by measuring once at a reference size and scaling — measureText is
  // linear in font size, so a single measurement is enough.
  const ref = 200;
  ctx.font = `${FONT_WEIGHT} ${ref}px ${FONT_FAMILY}`;
  const m = ctx.measureText(phrase);
  const refH = (m.actualBoundingBoxAscent || ref * 0.72) + (m.actualBoundingBoxDescent || 0);
  const size = Math.min((maxW / m.width) * ref, (maxH / refH) * ref);

  ctx.font = `${FONT_WEIGHT} ${size}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${size * 0.02}px`;
  ctx.fillStyle = '#fff';
  ctx.fillText(phrase, RASTER_W / 2, RASTER_H / 2);

  return { data: ctx.getImageData(0, 0, RASTER_W, RASTER_H).data, height: RASTER_H, letter: size };
}

/**
 * Rasterize `phrase` and draw `count` particle destinations from it.
 *
 * Sampling walks a prefix sum over pixel alpha and binary-searches it, which
 * gives ink-weighted coverage in O(count log n) with no unbounded rejection
 * loop — important because at 262k particles a reject-and-retry sampler stalls
 * badly on sparse phrases.
 */
/** Standard normal via Box–Muller, for the dispersed fringe. */
function gaussian() {
  let u = 0;
  while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

function newJob({ data: pixels, height, letter = 0 }, { count, fieldWidth, depth = 0.32, strayRatio = 0 }) {
  return {
    pixels,
    height,
    n: RASTER_W * height,
    cdf: new Float32Array(RASTER_W * height),
    acc: 0,
    count,
    fieldWidth,
    depth,
    strayRatio,
    fieldHeight: (fieldWidth * height) / RASTER_W,
    positions: new Float32Array(count * 4),
    // Per-particle luminance only. Hue is a shader-side function of world
    // position — see createPaletteTexture in palette.js.
    jitter: new Float32Array(count),
    // Extent of the glyphs themselves, strays excluded. Callers use this to
    // hit-test against the word rather than against the raster box, which is
    // much larger than the letterforms.
    // `letter` is the phrase's font size in world units, so the strokes can
    // be scaled to the size of its letters (ParticleField, uScaleA/B).
    bounds: { halfW: 0, halfH: 0, letter: (letter * fieldWidth) / RASTER_W },
  };
}

/** Prefix sum over pixel alpha, for pixels [from, to). */
function accumulate(job, from, to) {
  const { pixels, cdf } = job;
  let acc = job.acc;
  for (let i = from; i < to; i++) {
    acc += pixels[i * 4 + 3] / 255;
    cdf[i] = acc;
  }
  job.acc = acc;
}

function checkInk(job, phrase) {
  if (job.acc <= 0) {
    // Nothing was drawn (missing glyphs). Fail visibly rather than silently
    // emitting a NaN field that takes the whole simulation down.
    throw new Error(`Phrase "${phrase}" rasterized to an empty mask`);
  }
  // Area of the ink in world units², so strokes can be drawn at the same
  // density on every phrase (ParticleField).
  const px = job.fieldWidth / RASTER_W;
  job.bounds.ink = job.acc * px * px;
}

function prepare(phrase, opts) {
  const job = newJob(rasterize(phrase), opts);
  accumulate(job, 0, job.n);
  checkInk(job, phrase);
  return job;
}

function sampleRange(job, from, to) {
  const { n, cdf, acc, fieldWidth, fieldHeight, depth, strayRatio, positions, jitter, bounds } = job;

  for (let p = from; p < to; p++) {
    const target = Math.random() * acc;

    let lo = 0;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < target) lo = mid + 1;
      else hi = mid;
    }

    const px = lo % RASTER_W;
    const py = (lo / RASTER_W) | 0;

    // Jitter inside the pixel so the field isn't visibly gridded.
    const u = (px + Math.random()) / RASTER_W;
    const v = (py + Math.random()) / job.height;

    // A fraction of the field is thrown clear of the glyphs. Without this the
    // phrase sits on the page as a hard-edged block; the reference always has
    // a haze of strays around the dense core.
    const stray = Math.random() < strayRatio;
    const spread = stray ? fieldWidth * 0.028 : 0;

    const i4 = p * 4;
    const x = (u - 0.5) * fieldWidth;
    const y = (0.5 - v) * fieldHeight;

    if (!stray) {
      const ax = Math.abs(x);
      const ay = Math.abs(y);
      if (ax > bounds.halfW) bounds.halfW = ax;
      if (ay > bounds.halfH) bounds.halfH = ay;
    }

    positions[i4 + 0] = x + gaussian() * spread;
    positions[i4 + 1] = y + gaussian() * spread;
    positions[i4 + 2] = (Math.random() - 0.5) * depth;
    positions[i4 + 3] = 1;

    // Speckle comes from luminance variance; the squared random biases toward
    // dim so the bright ones read as sparks rather than as a flat wash.
    const brightness = 0.5 + Math.random() * Math.random() * 0.85;
    jitter[p] = stray ? brightness * 0.55 : brightness; // strays read as atmosphere
  }
}

/**
 * Rasterize `phrase` and draw `count` particle destinations from it.
 *
 * Sampling walks a prefix sum over pixel alpha and binary-searches it, which
 * gives ink-weighted coverage in O(count log n) with no unbounded rejection
 * loop — important because at 262k particles a reject-and-retry sampler stalls
 * badly on sparse phrases.
 */
export function buildTarget(phrase, opts) {
  const job = prepare(phrase, opts);
  sampleRange(job, 0, job.count);
  return job;
}

const nextIdle = () =>
  new Promise((resolve) =>
    window.requestIdleCallback
      ? window.requestIdleCallback(resolve, { timeout: 500 })
      : setTimeout(() => resolve(null), 16)
  );

/**
 * The same result as buildTarget, sampled in slices between frames. Building a
 * whole phrase in one go took 150–230ms, long enough to stutter the opening
 * gather that is playing at the time; slices stay inside each idle period.
 */
export async function buildTargetInSlices(phrase, opts) {
  await nextIdle();
  const job = newJob(rasterize(phrase), opts);

  // Every stage, the prefix sum over a million pixels included, runs in slices
  // that fit the idle time the browser reports, so no frame waits on it.
  const sliced = async (total, step, work) => {
    let i = 0;
    while (i < total) {
      const deadline = await nextIdle();
      const start = performance.now();
      const budget = deadline?.timeRemaining ? Math.max(deadline.timeRemaining() - 1, 4) : 8;
      do {
        const to = Math.min(i + step, total);
        work(i, to);
        i = to;
      } while (i < total && performance.now() - start < budget);
    }
  };

  await sliced(job.n, 65536, (from, to) => accumulate(job, from, to));
  checkInk(job, phrase);
  await sliced(job.count, 4096, (from, to) => sampleRange(job, from, to));
  return job;
}

/** Wrap a positions array from buildTarget in a DataTexture the sim can read. */
export function toDataTexture(positions, size) {
  const tex = new THREE.DataTexture(positions, size, size, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Give every particle the same relative spot in every phrase, so a phrase
 * change moves each hair a short way to the matching place in the next word,
 * the way a pelt is pushed into a new shape, instead of sending every hair
 * across the whole word to a random spot.
 *
 * The samples are ranked into columns of equal count from left to right, and
 * each column from top to bottom. The k-th place of every phrase goes to the
 * same particle, order[k]; order is a fixed random permutation, so the subset
 * drawn as strokes stays spread evenly. Each particle also keeps its own depth
 * (depths), so nothing travels in and out of focus.
 */
const COLUMNS = 256;
const IDX = 2 ** 22;
export function arrange(positions, order, depths) {
  const count = order.length;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < count; i++) {
    const x = positions[i * 4], y = positions[i * 4 + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const sx = (2 ** 20 - 1) / Math.max(maxX - minX, 1e-6);
  const sy = (2 ** 18 - 1) / Math.max(maxY - minY, 1e-6);

  const keys = new Float64Array(count);
  for (let i = 0; i < count; i++) keys[i] = Math.floor((positions[i * 4] - minX) * sx) * IDX + i;
  keys.sort();
  for (let r = 0; r < count; r++) {
    const i = keys[r] % IDX;
    const col = Math.floor((r * COLUMNS) / count);
    keys[r] = (col * 2 ** 18 + Math.floor((maxY - positions[i * 4 + 1]) * sy)) * IDX + i;
  }
  keys.sort();

  const out = new Float32Array(positions.length);
  for (let k = 0; k < count; k++) {
    const i = keys[k] % IDX;
    const p = order[k];
    out[p * 4] = positions[i * 4];
    out[p * 4 + 1] = positions[i * 4 + 1];
    out[p * 4 + 2] = depths[p];
    out[p * 4 + 3] = positions[i * 4 + 3];
  }
  positions.set(out);
  return positions;
}
