// snoise(vec3) is concatenated in ahead of this file.

uniform sampler2D uPositions;
uniform sampler2D uTargetA; // where this hair rests in each phrase of the morph
uniform sampler2D uTargetB;
uniform sampler2D uVelocities; // the simulation's velocity per particle
uniform float uDrag;       // how far a moving hair's tip trails behind its root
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
uniform float uDenseA;     // strokes drawn for each end of the morph, as a multiple of uLineKeep
uniform float uDenseB;
uniform float uGrowA;      // extra stroke size where a level can't draw that many
uniform float uGrowB;
uniform float uLightA;     // light per stroke, so every phrase is as bright per area as WORK
uniform float uLightB;
uniform float uMorph;
uniform float uThick;      // stroke thickness, as in points.frag
uniform vec2  uViewport;   // drawing buffer size in pixels

attribute vec2  aRef;
attribute float aJitter;
attribute float aPick;   // per particle, from ParticleField: which subset is drawn

varying vec3  vColor;
varying float vSpeed;
varying float vFocus;
varying float vAngle;
varying float vLenK;   // this stroke's length, as a share of uLineLen
varying float vCurve;  // this hair's bend, signed
varying vec2  vC;      // where this pixel sits in the stroke's square, -0.5..0.5 (gl_PointCoord - 0.5)
varying float vDiff;   // the hair's light: Kajiya-Kay diffuse and its coat layer
varying float vSpec;   // its sheen
uniform float uSheen;  // strength of the sheen, 0 = none
uniform float uSheenTight; // its exponent: higher, a narrower and glossier highlight
uniform float uUnder;
uniform float uBulge;  // how much the tufts bulge (tilt of the coat's surface)  // brightness of the undercoat against the guard hairs
varying float vWiden;  // how much a sub-pixel hair is widened (its light is divided by as much)

void main() {
  vec4 p = texture2D(uPositions, aRef);

  // Where the hair's look (its color and its direction) is read from. At rest
  // that is where it sits, so the cursor still combs it; while a phrase
  // changes it is the hair's own place, carried smoothly from the old word to
  // the new one, so every hair keeps its structure in flight instead of
  // turning and recoloring as it crosses the noise fields.
  vec3 home = mix(texture2D(uTargetA, aRef).xyz, texture2D(uTargetB, aRef).xyz, uMorph);
  vec3 lp = mix(p.xyz, home, sin(3.14159265 * clamp(uMorph, 0.0, 1.0)));

  // Hue follows world position, so neighbouring particles agree no matter which
  // phrase they are currently spelling. Two octaves: the coarse one sets the
  // color regions, the fine one keeps them from looking airbrushed.
  float n = snoise(lp * uColorScale) * 0.7
          + snoise(lp * uColorScale * 2.4 + 31.7) * 0.3;
  float t = clamp(n * uColorSpread + 0.5, 0.0, 1.0);

  vColor = texture2D(uPalette, vec2(t, 0.5)).rgb * aJitter;
  // A coat is two kinds of hair: long, fine, bright guard hairs over a dense,
  // shorter undercoat that the guard hairs shade, a little warmer and greyer.
  float coatR = fract(sin(dot(aRef, vec2(17.13, 63.71))) * 31871.17);
  float guard = step(0.72, coatR);
  vColor = mix(vColor * vec3(0.93, 0.9, 0.86), vColor, guard);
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
  vFocus = uGlow * mix(min(size * size, 1.0), 1.0, uLines) / (grow * grow);
  float ps = max(size, uMinSize);

  // Strokes: the sprite grows to hold a short line, turned by a slow noise
  // field so neighbours run in the same direction, like hatching, with a
  // little scatter per particle.
  // Strokes scale with the letters of the phrase on screen, so the look tuned
  // on the name holds on the larger WORK and ABOUT ME: longer, thicker hairs
  // and broader regions of shared direction.
  float letterK = mix(uScaleA, uScaleB, uMorph);
  float fs = uFlowScale / max(letterK, 0.2);
  vAngle = snoise(lp * fs + 7.0 + uFlowSeed) * 3.14159 + (rnd - 0.5) * 2.0 * uScatter;
  // Neighbouring hairs bend mostly the same way, with some of their own.
  float rnd2 = fract(rnd * 91.7 + 0.37);
  vCurve = uCurve * (snoise(lp * fs + 31.0 + uFlowSeed) * 0.7 + (rnd2 - 0.5) * 0.6);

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
  // Screen y runs downwards in the stroke's square, the fluid's v upwards.
  vec2 fd = vec2(flow.x, -flow.y) / max(fm, 1e-6);
  vec2 rest = vec2(cos(vAngle), sin(vAngle));
  if (dot(rest, fd) < 0.0) fd = -fd;
  vec2 dir = normalize(mix(rest, fd, bend) + vec2(1e-5, 0.0));
  vAngle = atan(dir.y, dir.x);
  // Inertia: a hair is held only at its root, so when the coat moves the tip
  // lags and the hair bows back against the motion, then straightens as it
  // settles. Screen y runs down.
  vec3 vel = texture2D(uVelocities, aRef).xyz;
  vec2 vs = vec2(vel.x, -vel.y);
  vec2 side = vec2(-dir.y, dir.x);
  vCurve = clamp(vCurve - dot(vs, side) * uDrag * give, -1.2, 1.2);
  // Each stroke has its own length around uLineLen (uLenVar: 1 = from half to
  // one and a half times), so the fur is not uniform. The fragment shader keeps the line
  // equally thin whatever its length (vLenK).
  float lenRnd = fract(sin(dot(aRef, vec2(41.317, 89.051))) * 24634.6345);
  vLenK = (1.0 + (lenRnd - 0.5) * uLenVar) * mix(0.8, 1.3, guard);

  // Hair lighting (Kajiya-Kay): a fibre is lit by how square it lies to the
  // light, and throws its highlight where it lies square to the half vector,
  // so tufts that turn a different way catch the light differently and the
  // sheen slides over the coat as the cursor combs it. The hair rises out of
  // the skin towards the camera by its own angle. Screen y runs down.
  // The coat is not flat: it lies in tufts that bulge, each tilted its own
  // way, which is what gives real fur its sheen and volume.
  vec3 bp = lp * fs * 0.9 + 53.0 + uFlowSeed;
  float h0 = snoise(bp);
  vec3 nrm = normalize(vec3(-(snoise(bp + vec3(0.08, 0.0, 0.0)) - h0),
                            -(snoise(bp + vec3(0.0, 0.08, 0.0)) - h0), 0.08 / uBulge));
  float lift = mix(0.05, 0.4, fract(coatR * 13.7 + rnd));
  vec3 T = vec3(cos(vAngle), -sin(vAngle), 0.0);
  T = normalize(T - nrm * dot(T, nrm));
  T = normalize(T + nrm * lift);
  vec3 L = normalize(vec3(-0.45, 0.6, 0.65));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float tl = dot(T, L);
  float th = dot(T, H);
  float sinTL = sqrt(max(1.0 - tl * tl, 0.0));
  float sinTH = sqrt(max(1.0 - th * th, 0.0));
  // Tufts turned from the light sit in their own shade.
  float facing = mix(0.45, 1.0, clamp(dot(nrm, L) * 0.5 + 0.5, 0.0, 1.0));
  vDiff = mix(0.35, 1.0, sinTL) * facing * mix(uUnder, 1.0, guard);
  vSpec = uSheen * pow(sinTH, uSheenTight) * facing * mix(0.4, 1.0, guard);
  // Strokes take their length from the unclamped size, so they keep the same
  // proportion to the letters on every screen: on a phone the words are the
  // desktop's, scaled down. (Clamping first stretched a phone's strokes 2-3x.)
  // Every phrase is drawn at WORK's density of hairs per letter (uDense);
  // where a level hasn't the particles for it, the hairs grow (uGrow) to
  // cover the same share of the letter.
  float growK = letterK * mix(uGrowA, uGrowB, uMorph);
  ps = mix(ps, size * uLineLen * vLenK * growK, uLines);
  // A stroke k times longer and thicker covers k² the area; its light is
  // spread over it. uLight then evens out the light per area across phrases.
  vFocus *= mix(1.0, mix(uLightA, uLightB, uMorph) / (growK * growK), uLines);
  // Long strokes flung off the plane mid-morph grow several times over; the
  // cap keeps the look these were tuned with.
  ps = min(ps, 256.0);

  // Fewer strokes than dots: a fixed random subset is drawn, the same
  // particles every frame, so nothing flickers.
  if (aPick > mix(1.0, uLineKeep * mix(uDenseA, uDenseB, uMorph), uLines)) {
    vFocus = 0.0;
    ps = 0.0;
  }

  // Each particle is a quad laid along its stroke, not a square point sprite.
  // A sprite is ps x ps pixels however thin the line in it, so its cost grew
  // with the square of the stroke's length; the larger WORK and ABOUT ME made
  // the page stutter. The quad is ps long and only as wide as the hair, its
  // bend and a pixel of soft edge. vC is what gl_PointCoord - 0.5 was at the
  // same pixel, so the fragment shader draws exactly the same hair.
  float wq = ps;
  float thinMax = uThick * 2.2 / max(uLineLen * vLenK, 1.0);
  // A hair under a pixel wide (a phone, the same hair scaled down) would
  // flicker between pixels: it is drawn a pixel wide with its light divided by
  // as much, which is what the scaled-down desktop hair averages to.
  vWiden = max(1.0, 0.5 / max(0.075 * thinMax * ps, 1e-4));
  vWiden = mix(1.0, vWiden, uLines);
  vFocus /= vWiden;
  if (uLines > 0.999) {
    wq = min(ps, 2.0 * ((0.075 * thinMax * vWiden + 0.34 * abs(vCurve)) * ps + 1.5));
  }
  vec2 ax = vec2(cos(vAngle), sin(vAngle));
  vec2 pe = vec2(-ax.y, ax.x);
  vec2 o = ax * position.x * ps + pe * position.y * wq; // pixels, y down
  vC = o / max(ps, 1e-3);
  vec4 clip = projectionMatrix * mv;
  clip.xy += vec2(o.x, -o.y) * 2.0 / uViewport * clip.w;
  gl_Position = clip;
}
