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

attribute vec2  aRef;
attribute float aJitter;
attribute float aPick;   // per particle, from ParticleField: which subset is drawn

varying vec3  vColor;
varying float vSpeed;
varying float vFocus;
varying float vAngle;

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
  vAngle = snoise(p.xyz * 0.3 + 7.0) * 3.14159 + (rnd - 0.5) * 0.18;
  gl_PointSize *= mix(1.0, uLineLen, uLines);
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
