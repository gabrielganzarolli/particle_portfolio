/**
 * Quality levels, the same three-step scheme as the Cream v3 proof.
 *
 * Level 3 is the full look: the 704² field (half a million particles), bloom, the 128² fluid and the most
 * dust. Level 2 keeps every effect at a lower cost. Level 1 drops bloom and
 * halves the field, for phones and weak machines. A frame probe in main.js can
 * still step a level 3 or 2 machine down if it turns out slower than it looked.
 *
 * `#nivel1`, `#nivel2` or `#nivel3` in the address forces a level, for testing.
 */

// Every level draws the same ~37k strokes at the length they were tuned at on
// level 3 (lookSize 704), so the words read the same on a phone as on a
// desktop. Drawing a stroke is cheap since they became thin quads; what a lower
// level saves is the simulation (a smaller grid, more of it drawn), bloom and
// the fluid. Before this, level 1 drew 5k strokes 2.75x longer, and the words
// dissolved into loose fur. Phones render at up to 2x, so the finer hairs of
// the smaller words still resolve.
export const LEVELS = {
  1: { grid: 256, keep: 0.56, lookSize: 704, glow: 0.75, dprCap: 2, bloom: 0, fluidRes: 64, fluidIter: 6, dust: 900 },
  // `glow` is the light each particle carries: with more of them, finer, the
  // name would come out brighter and whiter than the 512² look it was tuned on,
  // so each carries less (measured: the same mean brightness as before).
  2: { grid: 448, keep: 0.185, lookSize: 704, glow: 0.75, dprCap: 1.5, bloom: 0.75, fluidRes: 96, fluidIter: 10, dust: 2200 },
  // 1.5, not 2: measured on an M-series MacBook, the bloom at a full retina
  // buffer dropped the hero to ~50fps; at 1.5 it holds 60 and the difference
  // in the particles is not visible.
  //
  // Only 7.5% of a 704² field is drawn as strokes (~37k), so simulating all of
  // it was mostly waste. Level 3 simulates 448² and draws 37% of it: the same
  // ~74k strokes, sized as on the 704² field, for about 40% of the work.
  3: { grid: 448, keep: 0.185, lookSize: 704, glow: 0.75, dprCap: 1.5, bloom: 1, fluidRes: 128, fluidIter: 14, dust: 4200 },
};

export function detectLevel(renderer) {
  const forced = location.hash.match(/nivel([123])/);
  if (forced) return +forced[1];

  const gl = renderer.getContext();
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 1;

  const touch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;
  const mem = navigator.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;

  if (touch) return mem >= 6 && cores >= 6 ? 2 : 1;
  if (mem < 4 || cores < 4) return 2;
  return 3;
}
