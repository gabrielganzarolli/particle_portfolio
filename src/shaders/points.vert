// snoise(vec3) is concatenated in ahead of this file.

uniform sampler2D uPositions;
uniform sampler2D uPalette;
uniform float uSize;
uniform float uPixelScale; // drawingBufferHeight / (2 * tan(fov/2))
uniform float uColorScale;
uniform float uColorSpread;
uniform float uFocus;      // camera distance to the phrase's plane
uniform float uDof;        // how fast particles off that plane defocus
uniform float uGlow;       // the level's light per particle (finer fields carry more of them)
uniform float uSizeVar;    // random size spread per particle, 0 = all the same, 0.5 = +-50%
uniform float uMinSize;    // smallest point drawn, in device pixels
uniform float uLines;      // 0 = round particles, 1 = short strokes
uniform float uLineLen;    // stroke length, as a multiple of the round sprite
uniform float uLineKeep;   // share of the particles drawn as strokes (fewer, longer)
uniform sampler2D uFluid;  // screen-space velocity the pointer and scroll stir (fluid.js)
uniform float uFur;        // how far a stroke turns into that flow, 0..1
uniform float uFurSens;    // flow speed at which a stroke is fully combed
uniform float uFlowScale;  // size of the regions whose hairs share a direction (higher = smaller)
uniform float uFlowSeed;   // picks another direction field
uniform float uScatter;    // per-hair randomness of direction, radians
uniform float uLenVar;     // spread of hair lengths, 0 = all equal, 1 = 0.5x..1.5x
uniform float uCurve;      // how much hairs bend
uniform float uScaleA;     // stroke scale of each end of the morph (letter size vs the name's)
uniform float uScaleB;
uniform float uMorph;

attribute vec2  aRef;
attribute float aJitter;
attribute float aPick;   // per particle, from ParticleField: which subset is drawn

varying vec3  vColor;
varying float vSpeed;
varying float vFocus;
varying float vAngle;
varying float vLenK;   // this stroke's length, as a share of uLineLen
varying float vCurve;  // this hair's bend, signed

void main() {
  vec4 p = texture2D(uPositions, aRef);

  // Hue follows world position, so neighbouring particles agree no matter which
  // phrase they are currently spelling. Two octaves: the coarse one sets the
  // color regions, the fine one keeps them from looking airbrushed.
  float n = snoise(p.xyz * uColorScale) * 0.7
          + snoise(p.xyz * uColorScale * 2.4 + 31.7) * 0.3;
  float t = clamp(n * uColorSpread + 0.5, 0.0, 1.0);

  vColor = texture2D(uPalette, vec2(t, 0.5)).rgb * aJitter;
  vSpeed = p.w;

  vec4 mv = modelViewMatrix * vec4(p.xyz, 1.0);
  float depth = max(-mv.z, 0.001);

  // Depth of field, as in the Cream v3 proof: a particle away from the
  // phrase's plane grows and loses brightness in proportion, so its light is
  // spread rather than added. At rest the field is within ±0.16 of the plane
  // and stays sharp; mid-morph, particles flung forward turn into bokeh.
  float defocus = abs(depth - uFocus) * uDof;
  float grow = 1.0 + min(defocus, 3.0) * 1.1;

  // Narrow viewports push the camera far enough back that points go sub-pixel,
  // where drivers clamp or drop them and the field turns to faint static, so a
  // point is never drawn under 1px. A particle finer than that keeps the light
  // it would have: its brightness falls with its area, instead of the clamp
  // quietly lifting it. That is what lets the field carry more, finer
  // particles without the phrase getting brighter and blurrier.
  float rnd = fract(sin(dot(aRef, vec2(12.9898, 78.233))) * 43758.5453);
  float size = uSize * (1.0 + (rnd - 0.5) * 2.0 * uSizeVar) * uPixelScale / depth * grow;
  vFocus = uGlow * min(size * size, 1.0) / (grow * grow);
  gl_PointSize = max(size, uMinSize);

  // Strokes: the sprite grows to hold a short line, turned by a slow noise
  // field so neighbours run in the same direction, like hatching, with a
  // little scatter per particle.
  // Strokes scale with the letters of the phrase on screen, so the look tuned
  // on the name holds on the larger WORK and ABOUT ME: longer, thicker hairs
  // and broader regions of shared direction.
  float letterK = mix(uScaleA, uScaleB, uMorph);
  float fs = uFlowScale / max(letterK, 0.2);
  vAngle = snoise(p.xyz * fs + 7.0 + uFlowSeed) * 3.14159 + (rnd - 0.5) * 2.0 * uScatter;
  // Neighbouring hairs bend mostly the same way, with some of their own.
  float rnd2 = fract(rnd * 91.7 + 0.37);
  vCurve = uCurve * (snoise(p.xyz * fs + 31.0 + uFlowSeed) * 0.7 + (rnd2 - 0.5) * 0.6);

  // Fur: where the pointer has stirred the fluid, each stroke is combed
  // towards the flow, and as the fluid settles it springs back to its rest
  // direction. Each hair gives a little differently, so it ruffles rather
  // than turning as one sheet. Strokes have no head or tail, so the flow
  // direction closest to the rest one is used and nothing flips 180°.
  vec4 clipF = projectionMatrix * mv;
  vec2 fuv = clipF.xy / max(clipF.w, 1e-3) * 0.5 + 0.5;
  vec2 inF = step(vec2(0.0), fuv) * step(fuv, vec2(1.0));
  vec2 flow = texture2D(uFluid, fuv).xy * inF.x * inF.y;
  float fm = length(flow);
  float give = 0.65 + 0.7 * fract(rnd * 7.13);
  float bend = clamp(smoothstep(0.0, uFurSens, fm) * uFur * give, 0.0, 1.0);
  // gl_PointCoord runs downwards, the fluid's v upwards.
  vec2 fd = vec2(flow.x, -flow.y) / max(fm, 1e-6);
  vec2 rest = vec2(cos(vAngle), sin(vAngle));
  if (dot(rest, fd) < 0.0) fd = -fd;
  vec2 dir = normalize(mix(rest, fd, bend) + vec2(1e-5, 0.0));
  vAngle = atan(dir.y, dir.x);
  // Each stroke has its own length around uLineLen (uLenVar: 1 = from half to
  // one and a half times), so the fur is not uniform. The fragment shader keeps the line
  // equally thin whatever its length (vLenK).
  float lenRnd = fract(sin(dot(aRef, vec2(41.317, 89.051))) * 24634.6345);
  vLenK = 1.0 + (lenRnd - 0.5) * uLenVar;
  gl_PointSize *= mix(1.0, uLineLen * vLenK * letterK, uLines);
  // A stroke k times longer and thicker covers k² the area; its light is
  // spread over it, so larger words are not brighter than the name.
  vFocus *= mix(1.0, 1.0 / (letterK * letterK), uLines);
  // Long strokes flung off the plane mid-morph grow several times over; past
  // this the square sprite costs far more to fill than the line is worth.
  gl_PointSize = min(gl_PointSize, 256.0);

  // Fewer strokes than dots: a fixed random subset is drawn, the same
  // particles every frame, so nothing flickers.
  if (aPick > mix(1.0, uLineKeep, uLines)) {
    vFocus = 0.0;
    gl_PointSize = 0.0;
  }
  gl_Position = projectionMatrix * mv;
}
